"use client";

import { useCheckpoint, useRound } from "./useRound";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { AppProps } from "@/config/apps.registry";
import { chord, count, dig, LEVELS, newField, toggleFlag, type Field, type Level } from "@/lib/games/minesweeper";
import { newSeed } from "@/lib/games/random";
import { soundManager } from "@/lib/soundManager";
import { useSize } from "@/lib/useSize";
import { useGameStats } from "@/store/useGameStats";
import { useWindowStore } from "@/store/useWindowStore";
import { Sprite } from "./Sprite";
import { GameOver, GameShell, setting, useIsActive, useSeconds } from "./GameShell";

const DIGITS = ["", "#1d4fd0", "#1f7a1f", "#c21807", "#14206e", "#7a1010", "#0f7f86", "#222", "#666"];

const Mine = () => <Sprite sheet="mines" name="mine" className="h-[88%] w-[88%]" />;
const FlagMark = () => <Sprite sheet="mines" name="flag" className="h-[84%] w-[84%]" />;

const ClockMark = () => (
  <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#eef5fb" stroke="#35618f" strokeWidth="2.400" /><path d="M12 6v6l4 3" fill="none" stroke="#26323f" strokeWidth="2.200" strokeLinecap="round" /></svg>
);
/** The little readouts under the original board. */
const Counter = ({ name, value, children }: { name: string; value: number; children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5"><span className="grid size-4 place-items-center" aria-hidden="true">{children}</span><span className="sr-only">{name}: </span><span className="min-w-12 border border-[#7b93ad] bg-[linear-gradient(#17385c,#2b6299)] px-1.5 text-center font-semibold text-white">{value}</span></span>
);

export default function Minesweeper({ windowId }: AppProps) {
  const [level, setLevel] = useRound<Level>("Minesweeper-level", () => "beginner");
  useCheckpoint("Minesweeper-level", level);
  const [round, setRound, elapsed] = useRound("Minesweeper", () => ({ seed: newSeed(), field: newField(LEVELS.beginner) }));
  const [flagging, setFlagging] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [table, size] = useSize<HTMLDivElement>();
  const grid = useRef<HTMLDivElement>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; done: boolean } | null>(null);
  const active = useIsActive(windowId);

  const { field, seed } = round;
  const ended = field.status === "won" || field.status === "lost";
  const seconds = useSeconds(seed, active && field.status === "playing", elapsed);
  useCheckpoint("Minesweeper", ended ? null : round, seconds);
  const best = useGameStats((s) => s.games.minesweeper?.best);

  const start = (next: Level = level) => {
    setLevel(next);
    setCursor(0);
    setRound({ seed: newSeed(), field: newField(LEVELS[next]) });
    // Advanced is wide: make room for it. The frame keeps any size on screen.
    const { windows, setRect } = useWindowStore.getState();
    const win = windows[windowId];
    if (next === "advanced" && win && !win.snap && win.w < 880) setRect(windowId, { x: Math.max(0, win.x - (880 - win.w) / 2), y: win.y, w: 880, h: Math.max(win.h, 580) });
  };
  const apply = (next: Field) => {
    if (next === field) return;
    soundManager.play(next.open.some((open, i) => open && !field.open[i]) ? "sweep" : "click");
    setRound({ seed, field: next });
  };
  const flag = (i: number) => apply(toggleFlag(field, i));
  const act = (i: number) => {
    setCursor(i);
    if (field.open[i]) apply(chord(field, i));
    else if (flagging) flag(i);
    else apply(dig(field, i, seed));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -field.w, ArrowDown: field.w }[e.key];
    if (step) {
      const next = cursor + step;
      const wraps = Math.abs(step) === 1 && Math.floor(next / field.w) !== Math.floor(cursor / field.w);
      if (next >= 0 && next < field.w * field.h && !wraps) {
        setCursor(next);
        grid.current?.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus();
      }
      e.preventDefault();
    } else if (e.key.toLowerCase() === "f") flag(cursor);
  };

  const cell = size ? Math.max(23, Math.min(42, Math.floor(Math.min((size.w - 16) / field.w, (size.h - 16) / field.h)))) : 0;
  const label = (i: number) => {
    const at = `Row ${Math.floor(i / field.w) + 1}, column ${(i % field.w) + 1}`;
    if (field.open[i]) return `${at}: ${field.mined[i] ? "mine" : count(field, i) || "clear"}`;
    return `${at}: ${field.flags[i] ? "flagged" : "covered"}`;
  };

  return (
    <GameShell
      table="linear-gradient(135deg, #dbe8f5, #9dbbd9)"
      game="minesweeper"
      windowId={windowId}
      help={["Open every square that doesn't hide a mine. A number tells you how many mines touch that square.", "Right-click to plant a flag, or press and hold on a phone. Click a number whose flags are all placed to open the squares around it."]}
      commands={[
        { label: "New game", keys: "F2", run: () => start() },
        { label: "Flag mode", on: flagging, run: () => setFlagging(!flagging) },
      ]}
      settings={[setting("Level", level, (Object.keys(LEVELS) as Level[]).map((v) => ({ value: v, label: LEVELS[v].label })), start)]}
      readouts={[<Counter key="t" name="Time" value={seconds}><ClockMark /></Counter>, <Counter key="m" name="Mines" value={field.mines - field.flags.filter(Boolean).length}><Mine /></Counter>]}
    >
      <div ref={table} className="scroll absolute inset-0 grid p-2">
        {cell > 0 && (
          <div
            ref={grid}
            role="grid"
            aria-label="Minefield"
            className="m-auto grid border-2 border-[#4d6a8a] bg-[#4d6a8a] shadow-[0_3px_14px_rgba(0,0,0,0.35)]"
            style={{ gridTemplateColumns: `repeat(${field.w}, ${cell}px)`, fontSize: cell * 0.62 }}
            onKeyDown={onKeyDown}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            {field.open.map((open, i) => {
              const bomb = field.mined[i] && (open || field.status === "lost") && !field.flags[i];
              const wrong = field.status === "lost" && field.flags[i] && !field.mined[i];
              const n = open && !field.mined[i] ? count(field, i) : 0;
              return (
                <button
                  key={i}
                  data-cell={i}
                  role="gridcell"
                  aria-label={label(i)}
                  tabIndex={i === cursor ? 0 : -1}
                  data-open={open || bomb}
                  data-hit={field.hit === i}
                  className="mine-cell"
                  style={{ height: cell, color: DIGITS[n], "--shade": `${((i % field.w) + Math.floor(i / field.w)) / (field.w + field.h)}` } as CSSProperties}
                  onClick={() => {
                    if (press.current?.done) press.current = null;
                    else if (!ended) act(i);
                  }}
                  onAuxClick={(e) => e.button === 1 && apply(chord(field, i))}
                  onPointerDown={(e) => {
                    press.current = null;
                    if (e.button === 2) return flag(i);
                    if (e.pointerType === "mouse") return;
                    // Touch: hold to plant a flag.
                    const held = { done: false, timer: setTimeout(() => { held.done = true; flag(i); }, 380) };
                    press.current = held;
                  }}
                  onPointerUp={() => clearTimeout(press.current?.timer)}
                  onPointerLeave={() => clearTimeout(press.current?.timer)}
                  onPointerCancel={() => clearTimeout(press.current?.timer)}
                >
                  {bomb ? <Mine /> : field.flags[i] ? <span className="relative grid h-full w-full place-items-center"><FlagMark />{wrong && <span className="absolute text-[1.3em] leading-none text-[#b00]">×</span>}</span> : n || null}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {ended && (
        <GameOver key={seed} game="minesweeper" won={field.status === "won"} score={seconds} lowerIsBetter title={field.status === "won" ? "You cleared the field!" : "Boom. That was a mine."} actions={[{ label: "Play again", run: () => start() }]}>
          <p>Time: {seconds} seconds{best != null && `. Best: ${best}`}</p>
        </GameOver>
      )}
    </GameShell>
  );
}
