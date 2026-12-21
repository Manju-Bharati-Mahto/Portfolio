import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { areas, canal, fit, houses, labels, project, railway, river, roads, streets, unproject, zoomScale, type Area, type Camera, type Point, type RoadClass, type XY } from "@/lib/demos/curo-map";
import { cn } from "@/lib/cn";
import { useSize } from "@/lib/useSize";
import s from "./curo.module.css";
import { C, mix } from "./ui";
import { Icon } from "./icons";

/** A street map drawn from stored roads, so it works without fetching map pictures. */
const d = (line: readonly Point[], close = false) => line.map((p, i) => { const { x, y } = project(p); return `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`; }).join("") + (close ? "Z" : "");
const areaFill: Record<Area["kind"], string> = { farm: "#eef0d5", works: "#ebdbe8", airport: "#e9e7e2", campus: "#f0efc9", park: "#c8facc", water: "#aad3df" };
const areaPaths = (Object.keys(areaFill) as Area["kind"][]).map((kind) => ({ kind, path: areas.filter((a) => a.kind === kind).map((a) => d(a.shape, true)).join("") }));
const roadPaths = (["minor", "main", "trunk", "motorway"] as RoadClass[]).map((kind) => ({ kind, path: roads.filter((r) => r.kind === kind).map((r) => d(r.line)).join("") }));
const roadLook: Record<RoadClass, { fill: string; edge: string; wide: number }> = { minor: { fill: "#ffffff", edge: "#c8c4bd", wide: 3.4 }, main: { fill: "#f7fabf", edge: "#b9bb7c", wide: 4.6 }, trunk: { fill: "#fcd6a4", edge: "#d3a159", wide: 5.6 }, motorway: { fill: "#e892a2", edge: "#c24e6b", wide: 6.4 } };
const [riverPath, canalPath, railPath] = [d(river), d(canal), d(railway)];

interface ArtProps {
  zoom: number;
  south: number;
  west: number;
  north: number;
  east: number;
}
/** The ground. Redrawn only when the zoom step or the area in view changes, not on every move. */
const Art = memo(function Art({ zoom, south, west, north, east }: ArtProps) {
  const small = useMemo(() => {
    const join = (list: [Point, Point][]) => list.map((l) => d(l)).join("");
    return { wide: zoom >= 12.5 ? join(streets(south, west, north, east, 0.006, 1)) : "", narrow: zoom >= 14.5 ? join(streets(south, west, north, east, 0.0016, 7)) : "", homes: zoom >= 16 ? houses(south, west, north, east, 0.0004).map((h) => d(h, true)).join("") : "" };
  }, [zoom, south, west, north, east]);
  // Roads widen as you zoom in, like on a real map
  const k = 0.42 * 1.36 ** (zoom - 11);
  const streetWide = Math.min(13, 2.4 * 1.5 ** (zoom - 14));
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {areaPaths.map((a) => <path key={a.kind} d={a.path} fill={areaFill[a.kind]} />)}
      <path d={riverPath} stroke="#aad3df" strokeWidth={Math.max(1.5, 3.4 * k)} />
      <path d={canalPath} stroke="#aad3df" strokeWidth={Math.max(1, 1.7 * k)} />
      {small.homes && <path d={small.homes} fill="#d9d0c9" stroke="#c6b9ae" strokeWidth=".8" />}
      {small.narrow && <><path d={small.narrow} stroke="#cfcac3" strokeWidth={streetWide * 0.72 + 1.4} /><path d={small.narrow} stroke="#fff" strokeWidth={streetWide * 0.72} /></>}
      {small.wide && <><path d={small.wide} stroke="#c8c4bd" strokeWidth={streetWide + 1.6} /><path d={small.wide} stroke="#fff" strokeWidth={streetWide} /></>}
      {roadPaths.map((r) => <path key={r.kind} d={r.path} stroke={roadLook[r.kind].edge} strokeWidth={Math.max(1.2, roadLook[r.kind].wide * k) + 1.6} />)}
      {roadPaths.map((r) => <path key={r.kind} d={r.path} stroke={roadLook[r.kind].fill} strokeWidth={Math.max(1.2, roadLook[r.kind].wide * k)} />)}
      <path d={railPath} stroke="#8d8d8d" strokeWidth={Math.max(1.4, 1.5 * k)} />
      <path d={railPath} stroke="#fff" strokeWidth={Math.max(0.7, 0.8 * k)} strokeDasharray="7 7" strokeLinecap="butt" />
    </g>
  );
});

export interface Line {
  points: readonly Point[];
  color: string;
  wide: number;
  /** White edge around the line */
  edge?: boolean;
}
interface MapProps {
  label: string;
  /** Null keeps `show` in view until the person moves the map */
  camera: Camera | null;
  show: readonly Point[];
  pad?: number;
  onMove?: (c: Camera) => void;
  lines?: Line[];
  /** Pins. `at` turns a place into a spot on the screen. */
  children?: (at: (p: Point) => XY, view: { w: number; h: number; camera: Camera }) => ReactNode;
  onTap?: (p: Point) => void;
  min?: number;
  max?: number;
  className?: string;
  height?: number;
}
const step = (v: number, size: number, up: number) => (Math.floor(v / size) + up) * size;

export function StreetMap({ label, camera, show, pad = 40, onMove, lines = [], children, onTap, min = 9, max = 18, className, height }: MapProps) {
  const [box, size] = useSize<HTMLDivElement>();
  const { w, h } = size ?? { w: 360, h: 200 };
  const view = camera ?? (show.length > 1 ? fit(show, w, h, pad) : { at: show[0], zoom: 14 });
  const scale = zoomScale(view.zoom);
  const mid = project(view.at);
  const at = (p: Point): XY => { const q = project(p); return { x: (q.x - mid.x) * scale + w / 2, y: (q.y - mid.y) * scale + h / 2 }; };
  const placeAt = (x: number, y: number): Point => unproject({ x: mid.x + (x - w / 2) / scale, y: mid.y + (y - h / 2) / scale });

  const [north, west] = placeAt(0, 0);
  const [south, east] = placeAt(w, h);
  const cell = view.zoom >= 14.5 ? 0.008 : view.zoom >= 12.5 ? 0.03 : 1;

  /** Zoom so the place under (x, y) stays under it. */
  const zoomAt = (zoom: number, x: number, y: number, from = view): Camera => {
    const next = Math.max(min, Math.min(max, zoom));
    const [a, b, m] = [zoomScale(from.zoom), zoomScale(next), project(from.at)];
    const [dx, dy] = [x - w / 2, y - h / 2];
    return { at: unproject({ x: m.x + dx / a - dx / b, y: m.y + dy / a - dy / b }), zoom: next };
  };
  const pan = (dx: number, dy: number, from = view): Camera => {
    const m = project(from.at);
    const k = zoomScale(from.zoom);
    const [lat, lng] = unproject({ x: m.x - dx / k, y: m.y - dy / k });
    // There is only a map of the city, so stay near it
    return { at: [Math.max(22.17, Math.min(22.42, lat)), Math.max(73.07, Math.min(73.43, lng))], zoom: from.zoom };
  };

  const fingers = useRef(new Map<number, XY>());
  const moved = useRef(0);
  const [drag, setDrag] = useState(false);
  const spot = (e: { clientX: number; clientY: number }): XY => {
    const b = box.current!.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const down = (e: PointerEvent) => {
    if (!onMove) return;
    if (!fingers.current.size) moved.current = 0;
    fingers.current.set(e.pointerId, spot(e));
  };
  const slide = (e: PointerEvent) => {
    const before = fingers.current.get(e.pointerId);
    if (!before || !onMove) return;
    const now = spot(e);
    moved.current += Math.hypot(now.x - before.x, now.y - before.y);
    // A shaky tap on a pin is still a tap
    if (moved.current < 5) return;
    if (!drag) {
      setDrag(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, now);
    if (!other) return onMove(pan(now.x - before.x, now.y - before.y));
    const [was, is] = [Math.hypot(before.x - other.x, before.y - other.y), Math.hypot(now.x - other.x, now.y - other.y)];
    const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    onMove(pan((now.x - before.x) / 2, (now.y - before.y) / 2, zoomAt(view.zoom + Math.log2(Math.max(is, 1) / Math.max(was, 1)), middle.x, middle.y)));
  };
  const up = (e: PointerEvent) => {
    const had = fingers.current.delete(e.pointerId);
    if (!fingers.current.size) setDrag(false);
    if (had && e.type === "pointerup" && moved.current < 5 && onTap && !(e.target as Element).closest("button")) {
      const p = spot(e);
      onTap(placeAt(p.x, p.y));
    }
  };
  const key = (e: KeyboardEvent) => {
    if (!onMove || e.target !== e.currentTarget) return;
    const by: Record<string, () => Camera> = { ArrowLeft: () => pan(70, 0), ArrowRight: () => pan(-70, 0), ArrowUp: () => pan(0, 70), ArrowDown: () => pan(0, -70), "+": () => zoomAt(view.zoom + 0.5, w / 2, h / 2), "=": () => zoomAt(view.zoom + 0.5, w / 2, h / 2), "-": () => zoomAt(view.zoom - 0.5, w / 2, h / 2) };
    if (!by[e.key]) return;
    e.preventDefault();
    onMove(by[e.key]());
  };
  // The wheel must be able to stop the page scrolling, which React's own handler cannot
  const wheel = useRef<(e: WheelEvent) => void>(undefined);
  useEffect(() => {
    wheel.current = (e) => {
      if (!onMove) return;
      e.preventDefault();
      const p = spot(e);
      onMove(zoomAt(view.zoom - Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.006, p.x, p.y));
    };
  });
  useEffect(() => {
    const el = box.current;
    const turn = (e: WheelEvent) => wheel.current?.(e);
    el?.addEventListener("wheel", turn, { passive: false });
    return () => el?.removeEventListener("wheel", turn);
  }, [box]);

  const shown = labels.filter((l) => view.zoom >= l.from && (l.tone !== "area" || view.zoom < 16.5)).map((l) => ({ ...l, ...at(l.at) })).filter((l) => l.x > -60 && l.x < w + 60 && l.y > -10 && l.y < h + 10);
  return (
    <div
      ref={box}
      tabIndex={onMove ? 0 : undefined}
      role="group"
      aria-label={onMove ? `${label}. Drag to move, scroll or press plus and minus to zoom, arrow keys also move.` : label}
      data-drag={drag}
      className={cn("relative isolate overflow-hidden bg-[#f2efe9]", onMove && s.map, className)}
      style={{ height }}
      onPointerDown={down}
      onPointerMove={slide}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={(e) => { if (!onMove || (e.target as Element).closest("button")) return; const p = spot(e); onMove(zoomAt(view.zoom + 1, p.x, p.y)); }}
      onKeyDown={key}
    >
      <svg width={w} height={h} className={cn("absolute inset-0 block", s.map)} style={{ pointerEvents: "none" }} aria-hidden="true">
        <g transform={`translate(${w / 2 - mid.x * scale} ${h / 2 - mid.y * scale}) scale(${scale})`}>
          <Art zoom={Math.round(view.zoom * 4) / 4} south={step(south, cell, 0)} west={step(west, cell, 0)} north={step(north, cell, 1)} east={step(east, cell, 1)} />
          {lines.map((l, i) => (
            <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round">
              {l.edge && <path d={d(l.points)} stroke="#fff" strokeWidth={l.wide + 3} />}
              <path d={d(l.points)} stroke={l.color} strokeWidth={l.wide} />
            </g>
          ))}
        </g>
        {shown.map((l) => (
          <text key={l.name} x={l.x} y={l.y} textAnchor="middle" fontSize={l.tone === "area" ? (l.name === "Vadodara" ? 14 : 12) : 10.5} fontWeight={l.tone === "area" ? 600 : 400} fill={l.tone === "water" ? "#4a80a0" : l.tone === "park" ? "#2f7d43" : l.tone === "area" ? "#5d5a6d" : "#7a5c3a"} stroke="#fff" strokeWidth="3" strokeOpacity=".85" paintOrder="stroke" strokeLinejoin="round">{l.name}</text>
        ))}
      </svg>
      {children?.(at, { w, h, camera: view })}
    </div>
  );
}

/* ── Pins ──────────────────────────────────────────────────────────────── */

/** Puts something on the map. `foot` says which part of it touches the place: its middle or its bottom. */
export const Pin = ({ at, foot, children, z = 1 }: { at: XY; foot?: "bottom"; children: ReactNode; z?: number }) => (
  <div className="absolute left-0 top-0" style={{ zIndex: z, transform: `translate(${at.x}px, ${at.y}px) translate(-50%, ${foot ? "-100%" : "-50%"})` }}>{children}</div>
);
export const PickupDot = () => <span className="block size-7 rounded-full border-[3px] border-white bg-[#4d7c0f] shadow-[0_0_4px_rgba(0,0,0,0.3)]" />;
export const FlagDot = () => <span className="grid size-7 place-items-center rounded-full border-[3px] border-white bg-[#4a2c0f] text-white shadow-[0_0_4px_rgba(0,0,0,0.3)]"><Icon name="flag" size={14} /></span>;
export const CarPin = ({ emoji, size = 44, on = false }: { emoji: string; size?: number; on?: boolean }) => (
  <span className="grid place-items-center rounded-full border-[3px] bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]" style={{ width: size, height: size, fontSize: size / 2, lineHeight: 1, borderColor: on ? C.accent : C.primary }}>{emoji}</span>
);
export const MeDot = ({ color = "#1a73e8" }: { color?: string }) => (
  <span className="relative grid size-11 place-items-center"><span className={cn("absolute inset-0 rounded-full", s.pulse)} style={{ background: mix(color, 40) }} /><span className="relative size-[18px] rounded-full border-[3px] border-white shadow-[0_1px_4px_rgba(0,0,0,0.35)]" style={{ background: color }} /></span>
);
export const Live = ({ small }: { small?: boolean }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-full bg-white font-extrabold tracking-[0.5px] text-[#b91c1c] shadow-[0_2px_6px_rgba(0,0,0,0.12)]", small ? "px-2 py-[3px] text-[10px]" : "px-2.5 py-1 text-[11px]")}><span className={cn("size-[7px] rounded-full bg-[#b91c1c]", s.blink)} />LIVE</span>
);
