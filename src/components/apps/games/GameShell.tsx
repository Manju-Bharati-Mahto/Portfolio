"use client";

import { Fragment, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { selectActiveId, useWindowStore } from "@/store/useWindowStore";
import type { GameId } from "@/config/games";
import { useGameStats } from "@/store/useGameStats";
import { soundManager } from "@/lib/soundManager";

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const onVisibility = (notify: () => void) => {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
};

/** False while another window is in front or the tab is hidden, so nothing runs behind your back. */
export function useIsActive(windowId: string) {
  const front = useWindowStore((s) => selectActiveId(s) === windowId);
  const visible = useSyncExternalStore(onVisibility, () => !document.hidden, () => true);
  return front && visible;
}

/** Seconds played. Give it a new `key` value per game to start again from zero. */
export function useSeconds(key: unknown, running: boolean, initial = 0) {
  const [at, setAt] = useState({ key, seconds: initial });
  if (at.key !== key) setAt({ key, seconds: 0 });
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setAt((a) => ({ ...a, seconds: a.seconds + 1 })), 1000);
    return () => clearInterval(timer);
  }, [running, key]);
  return at.seconds;
}

export interface Command {
  label: string;
  run: () => void;
  disabled?: boolean;
  /** Shown as a tick */
  on?: boolean;
  /** Leaves out the phone button, for anything the game already shows on screen. */
  menuOnly?: boolean;
  /** "F2", "H" or "Ctrl+Z" */
  keys?: string;
}

/** A group of choices in the Game menu, such as the level. */
export interface Setting {
  label: string;
  items: { label: string; selected: boolean; pick: () => void }[];
}
export const setting = <T,>(label: string, value: T, options: readonly { value: T; label: string }[], onChange: (v: T) => void): Setting => ({
  label,
  items: options.map((o) => ({ label: o.label, selected: o.value === value, pick: () => onChange(o.value) })),
});

const pressed = (e: globalThis.KeyboardEvent, keys: string) => {
  const ctrl = keys.startsWith("Ctrl+");
  return (e.ctrlKey || e.metaKey) === ctrl && !e.altKey && e.key.toLowerCase() === keys.replace("Ctrl+", "").toLowerCase();
};

/** The classic menu bar. Opens on click; once one menu is open, hovering moves between them. */
function MenuBar({ menus }: { menus: { name: string; sections: (Command[] | Setting)[] }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    bar.current?.querySelector<HTMLElement>('[role="menu"] button:not(:disabled)')?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    const items = [...(bar.current?.querySelectorAll<HTMLElement>('[role="menu"] button:not(:disabled)') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      setOpen(null);
      bar.current?.querySelector<HTMLElement>(`[data-menu="${open}"]`)?.focus();
    } else if (e.key === "ArrowDown") items[(at + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(at - 1 + items.length) % items.length]?.focus();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") setOpen(menus[(menus.findIndex((m) => m.name === open) + 1) % menus.length].name);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const choose = (run: () => void) => {
    setOpen(null);
    run();
  };

  return (
    <div ref={bar} role="menubar" className="flex" onKeyDown={onKeyDown}>
      {menus.map((m) => (
        <div key={m.name} className="relative">
          <button role="menuitem" data-menu={m.name} aria-haspopup="menu" aria-expanded={open === m.name} className="menu-name" onClick={() => setOpen(open === m.name ? null : m.name)} onPointerEnter={() => open && setOpen(m.name)}>
            {m.name}
          </button>
          {open === m.name && (
            <div role="menu" aria-label={m.name} className="menu absolute left-0 top-full z-[4000] w-max min-w-52 p-[3px]">
              {m.sections.map((section, i) => (
                <div key={i} role="group" aria-label={Array.isArray(section) ? undefined : section.label} className={i ? "mt-[3px] border-t border-[#e2e3e3] pt-[3px]" : ""}>
                  {Array.isArray(section)
                    ? section.map((c) => (
                        <button key={c.label} role={c.on === undefined ? "menuitem" : "menuitemcheckbox"} aria-checked={c.on} disabled={c.disabled} className="item game-item" onClick={() => choose(c.run)}>
                          <span className="w-7 text-center" aria-hidden="true">{c.on ? "✓" : ""}</span>
                          <span className="flex-1">{c.label}</span>
                          <kbd aria-hidden="true">{c.keys?.replace("ArrowLeft", "←").replace("ArrowRight", "→")}</kbd>
                        </button>
                      ))
                    : section.items.map((o) => (
                        <button key={o.label} role="menuitemradio" aria-checked={o.selected} className="item game-item" onClick={() => choose(o.pick)}>
                          <span className="w-7 text-center text-[8px]" aria-hidden="true">{o.selected ? "●" : ""}</span>
                          <span className="flex-1"><span className="text-[#666]">{section.label}: </span>{o.label}</span>
                        </button>
                      ))}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** A small window inside the game's window: help, statistics, results. */
export function Panel({ title, children, actions, alert }: { title: string; children: ReactNode; actions: Command[]; alert?: boolean }) {
  return (
    <div className="absolute inset-0 z-[3000] grid place-items-center bg-black/35 p-3 [text-shadow:none]">
      <motion.div
        role={alert ? "alertdialog" : "dialog"}
        aria-label={title}
        className="scroll max-h-full w-[min(360px,100%)] border border-black/60 bg-white text-left text-ink shadow-[0_8px_28px_rgba(0,0,0,0.5)]"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="space-y-2 p-4">
          <h3 className="text-[16px] text-heading">{title}</h3>
          {children}
        </div>
        <div className="flex justify-end gap-2 border-t border-[#dfdfdf] bg-[#f0f0f0] px-3 py-2.5">
          {actions.map((a, i) => <button key={a.label} autoFocus={i === 0} className={`btn ${i === 0 ? "btn-default" : ""}`} onClick={a.run}>{a.label}</button>)}
        </div>
      </motion.div>
    </div>
  );
}

function Statistics({ game, onClose }: { game: GameId; onClose: () => void }) {
  const s = useGameStats((x) => x.games[game]);
  const rows = [["Games played", s?.played ?? 0], ["Games won", s?.won ?? 0], ["Win percentage", `${s?.played ? Math.round((s.won / s.played) * 100) : 0}%`], ["Best result", s?.best ?? "None yet"]];
  return (
    <Panel title="Statistics" actions={[{ label: "Close", run: onClose }, { label: "Reset", run: () => useGameStats.getState().reset(game) }]}>
      <dl className="grid grid-cols-2 gap-y-1 tabular-nums">{rows.map(([k, v]) => <Fragment key={k}><dt className="text-[#555]">{k}</dt><dd>{v}</dd></Fragment>)}</dl>
    </Panel>
  );
}

interface ShellProps {
  game: GameId;
  windowId: string;
  /** The first one starts a new game. On a phone the others also get a button of their own. */
  commands: Command[];
  settings?: Setting[];
  help: string[];
  /** Any CSS background */
  table: string;
  readouts: ReactNode[];
  children: ReactNode;
}

/** Menu bar on top, table in the middle, status bar along the bottom: the frame every game shares. */
export function GameShell({ game, windowId, commands, settings = [], help, table, readouts, children }: ShellProps) {
  const [dialog, setDialog] = useState<"help" | "statistics" | null>(null);
  const active = useIsActive(windowId);
  const close = () => setDialog(null);
  const more: Command[] = [{ label: "Statistics", keys: "F4", run: () => setDialog("statistics") }];
  const how: Command[] = [{ label: "How to play", keys: "F1", run: () => setDialog("help") }];

  const onShortcut = useEffectEvent((e: globalThis.KeyboardEvent) => {
    if (e.defaultPrevented || (e.target as Element).closest?.("input, textarea, select, [role=menu]")) return;
    const hit = [...commands, ...more, ...how].find((c) => c.keys && pressed(e, c.keys));
    if (!hit) return;
    e.preventDefault();
    if (!hit.disabled) hit.run();
  });
  useEffect(() => {
    if (!active) return;
    const listen = (e: globalThis.KeyboardEvent) => onShortcut(e);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [active]);

  return (
    <div className="flex h-full select-none flex-col">
      <div className="menu-bar flex shrink-0 items-stretch justify-between">
        <MenuBar menus={[{ name: "Game", sections: [commands, ...settings, more, [{ label: "Exit", run: () => useWindowStore.getState().close(windowId) }]] }, { name: "Help", sections: [how] }]} />
        <div className="flex md:hidden">
          {commands.slice(1).filter((c) => !c.menuOnly).map((c) => <button key={c.label} className="menu-name text-link disabled:opacity-40" disabled={c.disabled} aria-pressed={c.on} onClick={c.run}>{c.label}</button>)}
        </div>
      </div>
      <div className="on-dark relative min-h-0 flex-1 overflow-hidden" data-table={game} style={{ background: table }}>
        {children}
        {dialog === "statistics" && <Statistics game={game} onClose={close} />}
        {dialog === "help" && <Panel title="How to play" actions={[{ label: "OK", run: close }]}>{help.map((h) => <p key={h}>{h}</p>)}</Panel>}
      </div>
      <div className="status-bar">
        {readouts.map((r, i) => <span key={i}>{r}</span>)}
      </div>
    </div>
  );
}

/** Shown once a game ends. Records the result exactly once, when it appears. */
export function GameOver({ game, won, score, lowerIsBetter, title, children, actions, onWin, celebration }: { celebration?: "playing" | "finished"; onWin?: () => void; game: GameId; won: boolean; score?: number; lowerIsBetter?: boolean; title: string; children?: ReactNode; actions: Command[] }) {
  const stats = useGameStats((s) => s.games[game]);
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    useGameStats.getState().record(game, won, score, lowerIsBetter);
    if (won) onWin?.();
    if (!celebration) soundManager.play(won ? "win" : "lose");
    // The result is fixed by the time this mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (celebration === "playing") return null;
  return (
    <Panel alert title={title} actions={actions}>
      {children}
      {stats && <p className="text-[#555]">{stats.won} won of {stats.played} played</p>}
    </Panel>
  );
}
