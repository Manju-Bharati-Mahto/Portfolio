"use client";

import { Suspense, memo, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { motion } from "framer-motion";
import { Rnd, type RndDragEvent } from "react-rnd";
import { apps, type AppId, type DialogSpec } from "@/config/apps.registry";
import { cn } from "@/lib/cn";
import { MIN_H, MIN_W, TASKBAR, resolve, restoreUnder, snapZone, type Rect, type Size, type Snap } from "@/lib/geometry";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { selectActiveId, selectIsCovered, useWindowStore } from "@/store/useWindowStore";
import { Icon, Ring } from "./Icons";
import { WindowErrorBoundary } from "./WindowErrorBoundary";
import { useContent } from "@/store/useContent";

const redrawn = new Set<AppId>(["projects", "project", "journey", "skills", "personality", "content", "goals", "resume", "recycle"]);

/** Where a window shrinks to: its own taskbar button. */
function towardsTaskbar(id: string, r: Rect, viewport: Size) {
  const b = document.querySelector(`[data-task="${CSS.escape(id)}"]`)?.getBoundingClientRect();
  const tx = b ? b.left + b.width / 2 : viewport.w / 2;
  return { x: tx - (r.x + r.w / 2), y: viewport.h - TASKBAR / 2 - (r.y + r.h / 2) };
}

const pointOf = (e: RndDragEvent) => ("touches" in e ? (e.touches[0] ?? e.changedTouches[0]) : e);

/**
 * A closed window stays on screen for its exit animation, after the store has
 * already dropped it. This keeps the last state it had.
 */
function useWindow(id: string) {
  const live = useWindowStore((s) => s.windows[id]);
  const [last, setLast] = useState(live);
  if (live && live !== last) setLast(live);
  return live ?? last;
}

/** The app itself. It re-renders when its own inputs change, never because its frame moved. */
const WindowContent = memo(function WindowContent({ id, app, title, param, dialog }: { id: string; app: AppId; title: string; param?: string; dialog?: DialogSpec }) {
  const App = apps[app].component;
  return (
    <WindowErrorBoundary title={title} onClose={() => useWindowStore.getState().close(id)}>
      <Suspense fallback={<div className="grid h-full place-items-center"><Ring size={34} /></div>}>
        <App windowId={id} param={param} dialog={dialog} />
      </Suspense>
    </WindowErrorBoundary>
  );
});

export const WindowFrame = memo(function WindowFrame({ id }: { id: string }) {
  const win = useWindow(id);
  const active = useWindowStore((s) => selectActiveId(s) === id);
  const viewport = useSystemStore((s) => s.viewport);
  // Windows that only read the content draw again when it changes. The ones that
  // edit it, or hold state worth keeping such as a web page, follow it themselves.
  const rev = useContent((s) => (redrawn.has(win.app) ? s.rev : 0));
  const mobile = useSystemStore(selectIsMobile);
  const hidden = useWindowStore((s) => mobile && selectIsCovered(s, id)) && win.app !== "dialog";
  const panel = useRef<HTMLElement>(null);
  const zone = useRef<Snap>(null);
  const { close, focus, minimize, setRect, setSnap, setSnapPreview } = useWindowStore.getState();

  const { icon, resizable } = apps[win.app];
  const isDialog = win.app === "dialog";
  const full = mobile && !isDialog;
  const maximized = full || win.snap === "max";
  const rect = resolve(win, viewport, full);
  const floating = !full && !win.snap && !win.minimized;

  useEffect(() => {
    if (active && !panel.current?.contains(document.activeElement)) panel.current?.focus({ preventScroll: true });
  }, [active]);

  /** Pull a snapped window off its edge: restore it under the cursor, then let react-rnd take over. */
  const startUnsnap = (e: ReactPointerEvent<HTMLElement>) => {
    if (!win.snap || full || e.button !== 0 || e.pointerType !== "mouse" || (e.target as Element).closest("button")) return;
    const header = e.currentTarget;
    const { clientX, clientY } = e;
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < 4) return;
      stop();
      flushSync(() => {
        setSnap(id, null);
        setRect(id, { w: win.w, h: win.h, x: restoreUnder(ev.clientX, rect, win.w), y: ev.clientY - clientY });
      });
      header.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, clientX: ev.clientX, clientY: ev.clientY, view: window }));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const toggleMax = () => setSnap(id, win.snap === "max" ? null : "max");

  return (
    <Rnd
      bounds="parent"
      size={{ width: rect.w, height: rect.h }}
      position={{ x: rect.x, y: rect.y }}
      minWidth={isDialog || full ? undefined : MIN_W}
      minHeight={isDialog || full ? undefined : MIN_H}
      dragHandleClassName="window-title"
      cancel="button"
      disableDragging={!floating}
      enableResizing={floating && resizable}
      resizeHandleWrapperClass="pointer-events-auto"
      style={{ display: hidden ? "none" : "inline-block", zIndex: win.z, cursor: "inherit", pointerEvents: "none" }}
      onDragStart={() => {
        zone.current = null;
      }}
      onDrag={(e) => {
        const p = pointOf(e);
        zone.current = resizable && p ? snapZone(p.clientX, p.clientY, viewport) : null;
        setSnapPreview(zone.current);
      }}
      onDragStop={(_, d) => {
        setSnapPreview(null);
        if (zone.current) setSnap(id, zone.current);
        else if (d.x !== rect.x || d.y !== rect.y) setRect(id, { ...rect, x: d.x, y: d.y });
      }}
      onResizeStart={() => {
        if (!active) focus(id);
      }}
      onResizeStop={(_, __, el, ___, p) => setRect(id, { x: p.x, y: p.y, w: el.offsetWidth, h: el.offsetHeight })}
    >
      <motion.section
        ref={panel}
        role={isDialog ? "alertdialog" : "dialog"}
        aria-labelledby={`title-${id}`}
        tabIndex={-1}
        data-window={id}
        data-active={active}
        data-full={maximized}
        className={cn("window glass absolute inset-0 flex flex-col outline-none", win.minimized ? "pointer-events-none" : "pointer-events-auto")}
        initial={{ opacity: 0, scale: 0.92, x: 0, y: 0 }}
        animate={
          win.minimized
            ? { opacity: 0, scale: 0.25, ...towardsTaskbar(id, rect, viewport), transitionEnd: { visibility: "hidden" } }
            : { opacity: 1, scale: 1, x: 0, y: 0, visibility: "visible" }
        }
        exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.13, ease: "easeOut" } }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        onPointerDown={() => !active && focus(id)}
        onKeyDown={(e) => isDialog && e.key === "Escape" && close(id)}
      >
        <header
          className={cn("window-title relative flex shrink-0 select-none items-center gap-1.5 pl-2", full ? "h-11" : "h-[29px] touch-none")}
          onPointerDown={startUnsnap}
          onDoubleClick={(e) => resizable && !full && !(e.target as Element).closest("button") && toggleMax()}
        >
          {full && (
            <button aria-label="Back to desktop" onClick={() => close(id)} className="grid size-9 shrink-0 place-items-center rounded-full border border-[#1c4d7c] bg-[linear-gradient(#b9dcf5,#4f97d1_48%,#1d63a5_50%,#5cb6ea)] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.5)]">
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3L3 8l5 5M3.500 8H13" /></svg>
            </button>
          )}
          {!isDialog && <Icon name={icon} size={full ? 22 : 16} className="shrink-0" />}
          <h2 id={`title-${id}`} className="title-glow min-w-0 flex-1 truncate text-black">{win.title}</h2>
          <div className="caption mr-1.5 self-start">
            {!isDialog && (
              <>
                <button aria-label="Minimize" onClick={() => minimize(id)}>
                  <svg width="12" height="10" aria-hidden="true"><path d="M1 6h10v3H1z" fill="#fff" /></svg>
                </button>
                {!full && resizable && (
                  <button aria-label={maximized ? "Restore" : "Maximize"} onClick={toggleMax}>
                    {maximized ? (
                      <svg width="13" height="11" aria-hidden="true"><path d="M4 1h8v6h-2M1 4h8v6H1z" fill="none" stroke="#fff" strokeWidth="1.800" /></svg>
                    ) : (
                      <svg width="12" height="10" aria-hidden="true"><path d="M1.500 2h9v7h-9z" fill="none" stroke="#fff" strokeWidth="2" /></svg>
                    )}
                  </button>
                )}
              </>
            )}
            <button aria-label="Close" className="close" onClick={() => close(id)}>
              <svg width="12" height="10" aria-hidden="true"><path d="M2 1l8 8M10 1L2 9" stroke="#fff" strokeWidth="2.400" /></svg>
            </button>
          </div>
        </header>
        <div className={cn("relative min-h-0 flex-1 overflow-hidden", !maximized && "mx-[6px] mb-[6px] border border-black/50 shadow-[0_0_0_1px_rgba(255,255,255,0.5)]", win.app !== "goals" && "bg-white")}>
          <WindowContent key={rev} id={id} app={win.app} title={win.title} param={win.param} dialog={win.dialog} />
        </div>
      </motion.section>
    </Rnd>
  );
});
