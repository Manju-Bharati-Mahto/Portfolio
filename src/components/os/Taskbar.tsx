"use client";

import { memo, useRef } from "react";
import { apps, pinnedApps, type AppId } from "@/config/apps.registry";
import { useNow } from "@/lib/useNow";
import { selectIsMobile, useSystemStore, type Flyout } from "@/store/useSystemStore";
import { selectActiveId, useWindowStore } from "@/store/useWindowStore";
import { Flag, Icon, SpeakerGlyph } from "./Icons";
import { OwnerTrayButton } from "./OwnerMode";

function Clock() {
  const now = useNow(1000);
  return (
    <>
      <span>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
      <span className="max-md:hidden">{now.toLocaleDateString()}</span>
    </>
  );
}

/** One button, subscribed to one window. Focusing a window re-renders two of these and nothing else. */
const TaskButton = memo(function TaskButton({ id, pinned }: { id: string; pinned?: AppId }) {
  const app = useWindowStore((s) => s.windows[id]?.app) ?? pinned;
  const title = useWindowStore((s) => s.windows[id]?.title);
  const isOpen = useWindowStore((s) => id in s.windows);
  const active = useWindowStore((s) => selectActiveId(s) === id);
  if (!app) return null;
  const label = title ?? apps[app].label;
  return (
    <button
      data-task={id}
      data-open={isOpen}
      data-active={active}
      aria-label={label}
      aria-pressed={isOpen ? active : undefined}
      className="task group shrink-0"
      onClick={() => (isOpen ? useWindowStore.getState().toggleFromTaskbar(id) : useWindowStore.getState().open(app))}
    >
      <Icon name={apps[app].icon} size={28} />
      <span className="pointer-events-none absolute bottom-[calc(100%+7px)] left-1/2 w-max max-w-56 -translate-x-1/2 truncate rounded-[3px] border border-[#767676] bg-[linear-gradient(#fff,#e4e5f0)] px-2 py-1 text-[#333] opacity-0 shadow-[2px_2px_4px_rgba(0,0,0,0.35)] transition-opacity delay-0 duration-100 group-hover:opacity-100 group-hover:delay-300 max-md:hidden">
        {label}
      </span>
    </button>
  );
});

export function Taskbar() {
  const order = useWindowStore((s) => s.order);
  const flyout = useSystemStore((s) => s.flyout);
  const muted = useSystemStore((s) => s.muted);
  const volume = useSystemStore((s) => s.volume);
  const mobile = useSystemStore(selectIsMobile);
  const { setPeek, showDesktop } = useWindowStore.getState();
  const toggleFlyout = useSystemStore.getState().toggleFlyout;
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined);

  const pins = mobile ? [] : pinnedApps;
  const others = order.filter((id) => !id.startsWith("dialog:") && !pins.includes(id as AppId));
  const tray = (id: Flyout, label: string) => ({
    className: "tray",
    "aria-label": label,
    title: label,
    "aria-expanded": flyout === id,
    "data-flyout": true,
    onClick: () => toggleFlyout(id),
  });

  return (
    <nav aria-label="Taskbar" className="taskbar on-dark absolute inset-x-0 bottom-0 z-50 flex h-10 items-center text-white">
      <button
        aria-label="Start"
        title="Start"
        aria-expanded={flyout === "start"}
        data-flyout
        className="orb mx-1.5 grid shrink-0 -translate-y-px place-items-center"
        onClick={() => toggleFlyout("start")}
      >
        <Flag size={27} className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]" />
      </button>

      <div className="flex h-full min-w-0 flex-1 gap-[3px] py-px max-md:overflow-x-auto">
        {pins.map((app) => <TaskButton key={app} id={app} pinned={app} />)}
        {others.map((id) => <TaskButton key={id} id={id} />)}
      </div>

      <div className="flex h-full shrink-0 items-center">
        {!mobile && (
          <>
            <button {...tray("overflow", "Show hidden icons")}>
              <svg width="10" height="6" fill="currentColor" aria-hidden="true"><path d="M5 0l5 6H0z" /></svg>
            </button>
            <button {...tray("network", "Network: find me online")}>
              <svg width="18" height="15" fill="currentColor" aria-hidden="true">{[3, 6, 9, 12, 15].map((h, i) => <rect key={h} x={i * 3.7} y={15 - h} width="2.600" height={h} />)}</svg>
            </button>
          </>
        )}
        <OwnerTrayButton />
        <button {...tray("volume", muted ? "Sound is off" : `Volume: ${Math.round(volume * 100)}%`)}>
          <SpeakerGlyph muted={muted} volume={volume} />
        </button>
        <button {...tray("clock", "Date and time")} className="tray !h-full !w-auto min-w-[68px] content-center px-2 text-center leading-[15px]">
          <Clock />
        </button>
        {!mobile && (
          <button
            aria-label="Show desktop"
            title="Show desktop"
            className="ml-1 h-full w-[15px] border-l border-black/60 bg-[linear-gradient(100deg,rgba(255,255,255,0.42),rgba(255,255,255,0.08)_55%,rgba(255,255,255,0.25))] shadow-[inset_1px_0_0_rgba(255,255,255,0.5)] transition-colors hover:bg-white/40"
            onPointerEnter={() => (hover.current = setTimeout(() => setPeek(true), 350))}
            onPointerLeave={() => {
              clearTimeout(hover.current);
              setPeek(false);
            }}
            onClick={() => {
              clearTimeout(hover.current);
              showDesktop();
            }}
          />
        )}
      </div>
    </nav>
  );
}
