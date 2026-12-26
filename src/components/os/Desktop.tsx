"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { apps, desktopApps, type AppId } from "@/config/apps.registry";
import { confirmEmptyBin } from "@/lib/actions";
import { cn } from "@/lib/cn";
import { TASKBAR, overlaps, snapRect, spanRect } from "@/lib/geometry";
import { iconSizes, selectIsMobile, sortOrders, useSystemStore, type IconSize } from "@/store/useSystemStore";
import { useContent } from "@/store/useContent";
import { useWindowStore } from "@/store/useWindowStore";
import { ContextMenu, type MenuItem } from "./ContextMenu";
import { Icon } from "./Icons";
import { StartMenu } from "./StartMenu";
import { Taskbar } from "./Taskbar";
import { LiveContent } from "./OwnerMode";
import { Tour } from "./Tour";
import { TrayFlyouts } from "./TrayFlyouts";
import { Wallpaper } from "./Wallpaper";
import { WindowFrame } from "./WindowFrame";

const SIZES: Record<IconSize, { icon: number; cell: string }> = {
  small: { icon: 32, cell: "w-[76px] min-h-[68px]" },
  medium: { icon: 48, cell: "w-[88px] min-h-[88px]" },
  large: { icon: 80, cell: "w-[116px] min-h-[122px]" },
};

function Icons({ onMenu }: { onMenu: (e: MouseEvent, id: AppId) => void }) {
  const size = useSystemStore((s) => s.iconSize);
  const sortBy = useSystemStore((s) => s.sortBy);
  const binEmpty = useSystemStore((s) => s.binEmpty);
  const refreshKey = useSystemStore((s) => s.refreshKey);
  const mobile = useSystemStore(selectIsMobile);
  const box = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<AppId[]>([]);

  const sorted = useMemo(() => {
    const by = (key: "label" | "type") => [...desktopApps].sort((a, b) => apps[a][key].localeCompare(apps[b][key]) || apps[a].label.localeCompare(apps[b].label));
    return sortBy === "default" ? desktopApps : by(sortBy === "name" ? "label" : "type");
  }, [sortBy]);

  /** Drag on empty desktop to draw the classic blue selection box. */
  const startMarquee = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.button !== 0) return;
    setSelected([]);
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const { clientX, clientY, pointerId } = e;
    const icons = [...el.querySelectorAll<HTMLElement>("[data-icon]")].map((n) => {
      const b = n.getBoundingClientRect();
      return { id: n.dataset.icon as AppId, x: b.x, y: b.y, w: b.width, h: b.height };
    });
    el.setPointerCapture(pointerId);
    let last = "";
    const move = (ev: PointerEvent) => {
      const r = spanRect(clientX, clientY, ev.clientX, ev.clientY);
      Object.assign(box.current!.style, { display: "block", transform: `translate(${r.x}px, ${r.y}px)`, width: `${r.w}px`, height: `${r.h}px` });
      const hit = icons.filter((i) => overlaps(i, r)).map((i) => i.id);
      if (hit.join() !== last) {
        last = hit.join();
        setSelected(hit);
      }
    };
    const end = () => {
      box.current!.style.display = "none";
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  };

  const open = useWindowStore.getState().open;
  return (
    <>
      <div
        data-desktop
        className={cn("absolute inset-x-0 top-0 p-1.5", mobile ? "scroll grid auto-rows-min grid-cols-[repeat(auto-fill,minmax(82px,1fr))] justify-items-center gap-y-3 pt-4" : "flex flex-col flex-wrap content-start gap-1")}
        style={{ bottom: TASKBAR }}
        onPointerDown={startMarquee}
      >
        {sorted.map((id) => {
          const app = apps[id];
          return (
            <button
              key={`${id}-${refreshKey}`}
              data-icon={id}
              data-selected={selected.includes(id)}
              aria-label={`${app.label}: ${app.hint}`}
              className={cn("desk-icon blink-in flex shrink-0 flex-col items-center gap-1 px-1 pb-1 pt-1.5 text-center leading-[1.25] max-md:text-[13px]", SIZES[size].cell)}
              onClick={(e) => {
                const touch = (e.nativeEvent as unknown as PointerEvent).pointerType === "touch";
                // detail 0 means the keyboard pressed it.
                if (touch || mobile || e.detail === 0) open(id);
                else setSelected(e.ctrlKey || e.metaKey ? (s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]);
              }}
              onDoubleClick={() => !mobile && open(id)}
              onContextMenu={(e) => {
                setSelected([id]);
                onMenu(e, id);
              }}
            >
              <Icon name={id === "recycle" && binEmpty ? "bin" : app.icon} size={SIZES[size].icon} className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]" />
              <span className="line-clamp-2 w-full break-words">{app.label}</span>
            </button>
          );
        })}
      </div>
      <div ref={box} className="pointer-events-none absolute left-0 top-0 hidden border border-[#3399ff] bg-[#3399ff]/30" />
    </>
  );
}

/** Shows where a window will land while it is dragged to an edge. */
function SnapGhost() {
  const snap = useWindowStore((s) => s.snapPreview);
  const viewport = useSystemStore((s) => s.viewport);
  const r = snap && snapRect(snap, viewport);
  return (
    <AnimatePresence>
      {r && (
        <motion.div
          key={snap}
          className="glass absolute z-[9] rounded-lg border border-white/70 shadow-[0_0_18px_rgba(0,0,0,0.4)]"
          style={{ left: r.x + 6, top: r.y + 6, width: r.w - 12, height: r.h - 12 }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        />
      )}
    </AnimatePresence>
  );
}

/** Subscribes to which windows exist, not to what they are doing. */
function Windows() {
  const order = useWindowStore((s) => s.order);
  const peek = useWindowStore((s) => s.peek);
  return (
    // This box is react-rnd's "parent": it ends where the taskbar begins.
    <div className={cn("pointer-events-none absolute inset-x-0 top-0", peek && "peek")} style={{ bottom: TASKBAR }}>
      <SnapGhost />
      <AnimatePresence>
        {order.map((id) => (
          <WindowFrame key={id} id={id} />
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Desktop() {
  const wallpaper = useSystemStore((s) => s.wallpaper);
  const tint = useSystemStore((s) => s.tint);
  const intensity = useSystemStore((s) => s.intensity);
  const transparency = useSystemStore((s) => s.transparency);
  const busy = useSystemStore((s) => s.busy);
  const iconSize = useSystemStore((s) => s.iconSize);
  const sortBy = useSystemStore((s) => s.sortBy);
  const binEmpty = useSystemStore((s) => s.binEmpty);
  // New content redraws the desktop, its note and the Start menu.
  useContent((s) => s.rev);
  const [menu, setMenu] = useState<{ x: number; y: number; icon?: AppId } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && useSystemStore.getState().setFlyout(null);
    // Clicking anywhere outside an open flyout closes it.
    const onDown = (e: PointerEvent) => {
      const s = useSystemStore.getState();
      if (s.flyout && !(e.target as Element).closest?.("[data-flyout]")) s.setFlyout(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  const items = useMemo<MenuItem[]>(() => {
    const { open } = useWindowStore.getState();
    const { refresh, setPreferences } = useSystemStore.getState();
    if (menu?.icon) {
      const id = menu.icon;
      const list: MenuItem[] = [{ label: "Open", bold: true, onSelect: () => open(id) }];
      if (id === "recycle") list.push({ separator: true }, { label: "Empty Recycle Bin", disabled: binEmpty, onSelect: confirmEmptyBin });
      return list;
    }
    return [
      {
        label: "View",
        submenu: iconSizes.map((v) => ({ label: `${v[0].toUpperCase()}${v.slice(1)} icons`, chosen: iconSize === v, onSelect: () => setPreferences({ iconSize: v }) })),
      },
      {
        label: "Sort by",
        submenu: sortOrders.map((v) => ({ label: v === "default" ? "Default order" : v === "name" ? "Name" : "Item type", chosen: sortBy === v, onSelect: () => setPreferences({ sortBy: v }) })),
      },
      { label: "Refresh", onSelect: refresh },
      { separator: true },
      { label: "About me", onSelect: () => open("about") },
      { separator: true },
      { label: "Personalize", onSelect: () => open("personalize") },
    ];
  }, [menu, iconSize, sortBy, binEmpty]);

  const onDesktopMenu = (e: MouseEvent) => {
    if (!(e.target as Element).closest("[data-desktop]")) return;
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };

  return (
    <div
      className={cn("fixed inset-0 select-none overflow-clip", busy && "busy", !transparency && "opaque")}
      style={{ "--tint": tint, "--tint-alpha": `${intensity}%` } as CSSProperties}
      onContextMenu={onDesktopMenu}
    >
      <Wallpaper id={wallpaper} />
      <Icons
        onMenu={(e, icon) => {
          e.preventDefault();
          e.stopPropagation();
          setMenu({ x: e.clientX, y: e.clientY, icon });
        }}
      />
      <Windows />
      <StartMenu />
      <TrayFlyouts />
      <Taskbar />
      <Tour />
      <LiveContent />
      {menu && <ContextMenu x={menu.x} y={menu.y} items={items} onClose={closeMenu} />}
    </div>
  );
}
