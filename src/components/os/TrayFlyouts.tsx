"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { apps, type AppId } from "@/config/apps.registry";
import { portfolio } from "@/config/portfolio.data";
import { visit } from "@/lib/actions";
import { soundManager } from "@/lib/soundManager";
import { useNow } from "@/lib/useNow";
import { useSystemStore } from "@/store/useSystemStore";
import { useWindowStore } from "@/store/useWindowStore";
import { Icon, SpeakerGlyph } from "./Icons";
import { EditorPanel } from "./OwnerMode";

export const Panel = ({ label, className, children }: { label: string; className: string; children: ReactNode }) => (
  <motion.div
    role="dialog"
    aria-label={label}
    data-flyout
    className={`window glass absolute bottom-12 z-60 p-[6px] ${className}`}
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 8, transition: { duration: 0.1 } }}
    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
  >
    <div className="border border-black/40 bg-white text-black">{children}</div>
  </motion.div>
);

function Volume() {
  const volume = useSystemStore((s) => s.volume);
  const muted = useSystemStore((s) => s.muted);
  const { setVolume, toggleMute } = useSystemStore.getState();
  return (
    <Panel label="Volume" className="right-24 w-24 max-md:right-2">
      <div className="flex flex-col items-center gap-3 py-4">
        <input
          type="range"
          min={0}
          max={100}
          value={muted ? 0 : Math.round(volume * 100)}
          aria-label="Volume"
          className="h-28 w-5 accent-[#2b86c6] [direction:rtl] [writing-mode:vertical-lr]"
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          onPointerUp={() => soundManager.play("ding")}
        />
        <span className="tabular-nums">{muted ? 0 : Math.round(volume * 100)}</span>
        <button className="btn !min-w-0 !px-2.5 text-[#23517a]" aria-pressed={muted} aria-label={muted ? "Turn sound on" : "Mute"} onClick={toggleMute}>
          <SpeakerGlyph muted={muted} volume={volume} />
        </button>
      </div>
    </Panel>
  );
}

function Network() {
  return (
    <Panel label="Network" className="right-20 w-72">
      <p className="px-4 pb-1 pt-3">Currently connecting to:</p>
      <p className="px-4 pb-3 font-semibold">{portfolio.name} <span className="block font-normal text-[#555]">Internet access</span></p>
      <p className="border-t border-hair px-4 pb-1 pt-2.5 text-heading">Find me online</p>
      <ul className="px-2 pb-2">
        {portfolio.socials.map((s) => (
          <li key={s.id}>
            <button className="item flex w-full items-center justify-between gap-3 px-2 py-1.5 text-left" onClick={() => visit(s.label, s.url)}>
              <span>{s.label}</span>
              <span className="truncate text-[#555]">{s.handle}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Overflow() {
  const open = useWindowStore.getState().open;
  return (
    <Panel label="Hidden icons" className="right-36">
      <div className="flex gap-1 p-2.5">
        {(["goals", "journey", "personality", "personalize"] as AppId[]).map((id) => (
          <button key={id} className="item grid size-9 place-items-center" aria-label={apps[id].label} title={apps[id].label} onClick={() => open(id)}>
            <Icon name={apps[id].icon} size={22} />
          </button>
        ))}
      </div>
    </Panel>
  );
}

function Calendar() {
  const now = useNow(1000);
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const gridStart = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
  const turn = (deg: number, length: number, width: number, color: string) => (
    <line x1="50" y1="54" x2="50" y2={50 - length} stroke={color} strokeWidth={width} strokeLinecap="round" transform={`rotate(${deg} 50 50)`} />
  );
  const [h, m, s] = [now.getHours(), now.getMinutes(), now.getSeconds()];
  return (
    <Panel label="Date and time" className="right-2 w-[min(370px,calc(100vw-16px))]">
      <p className="py-3 text-center text-heading">{now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
      <div className="flex items-center gap-4 px-4 pb-4">
        <div className="flex-1">
          <div className="mb-1 flex items-center justify-between">
            <button className="item px-2 py-0.5" aria-label="Previous month" onClick={() => setOffset(offset - 1)}>◂</button>
            <button className="link" onClick={() => setOffset(0)}>{first.toLocaleDateString([], { month: "long", year: "numeric" })}</button>
            <button className="item px-2 py-0.5" aria-label="Next month" onClick={() => setOffset(offset + 1)}>▸</button>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] tabular-nums">
            {days.slice(0, 7).map((d) => <span key={d.getDay()} className="border-b border-hair pb-0.5">{d.toLocaleDateString([], { weekday: "short" }).slice(0, 2)}</span>)}
            {days.map((d) => {
              const today = d.toDateString() === now.toDateString();
              return <span key={d.toISOString()} aria-current={today ? "date" : undefined} className={`border py-px ${today ? "border-[#2b86c6] bg-[#e3f2fd] text-link" : "border-transparent"} ${d.getMonth() === first.getMonth() ? "" : "text-[#8a8a8a]"}`}>{d.getDate()}</span>;
            })}
          </div>
        </div>
        <div className="w-28 text-center">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <defs><radialGradient id="clk" cx=".4" cy=".3"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d7e6f2" /></radialGradient></defs>
            <circle cx="50" cy="50" r="46" fill="url(#clk)" stroke="#7f95a8" strokeWidth="4" />
            {Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="9" x2="50" y2={i % 3 ? 13 : 17} stroke="#33485a" strokeWidth={i % 3 ? 1.5 : 3} transform={`rotate(${i * 30} 50 50)`} />)}
            {turn((h % 12) * 30 + m / 2, 22, 4, "#22313d")}
            {turn(m * 6 + s / 10, 34, 2.6, "#22313d")}
            {turn(s * 6, 37, 1, "#c8321c")}
            <circle cx="50" cy="50" r="3" fill="#22313d" />
          </svg>
          <p className="mt-1 tabular-nums">{now.toLocaleTimeString()}</p>
        </div>
      </div>
    </Panel>
  );
}

export function TrayFlyouts() {
  const flyout = useSystemStore((s) => s.flyout);
  return (
    <AnimatePresence>
      {flyout === "volume" && <Volume key="volume" />}
      {flyout === "network" && <Network key="network" />}
      {flyout === "overflow" && <Overflow key="overflow" />}
      {flyout === "clock" && <Calendar key="clock" />}
      {flyout === "editor" && <EditorPanel key="editor" />}
    </AnimatePresence>
  );
}
