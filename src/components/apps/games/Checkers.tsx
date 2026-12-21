"use client";

import { useCheckpoint, useRound } from "./useRound";

import { useEffect, useState, type CSSProperties } from "react";
import type { AppProps } from "@/config/apps.registry";
import { draughtsResult, hop, hops, isKing, setUp, teamOf, thinkHop, type Draughts, type Hop, type Man } from "@/lib/games/checkers";
import { squareName } from "@/lib/games/chess";
import { soundManager } from "@/lib/soundManager";
import { useSize } from "@/lib/useSize";
import { Sprite } from "./Sprite";
import { GameOver, GameShell, setting, useIsActive } from "./GameShell";

const LEVELS = [
  { value: 1, label: "Beginner", depth: 1, ms: 40 },
  { value: 2, label: "Intermediate", depth: 4, ms: 80 },
  { value: 3, label: "Advanced", depth: 9, ms: 130 },
];

const Disc = ({ man }: { man: Man }) => (
  <Sprite sheet="pieces" name={`${isKing(man) ? "king" : "man"}-${teamOf(man) === "w" ? "white" : "red"}`} className="piece h-full w-full" />
);

interface Game {
  id: number;
  now: Draughts;
  past: Draughts[];
  last: Hop | null;
}
const fresh = (id: number): Game => ({ id, now: setUp(), past: [], last: null });

export default function Checkers({ windowId }: AppProps) {
  const [level, setLevel] = useRound<number>("Checkers-level", () => 2);
  useCheckpoint("Checkers-level", level);
  const [game, setGame] = useRound("Checkers", () => fresh(0));
  /** The man being moved, and the squares it has landed on so far this turn. */
  const [walk, setWalk] = useState<{ from: number; trail: number[] } | null>(null);
  const [plan, setPlan] = useState<Hop | null>(null);
  const [table, size] = useSize<HTMLDivElement>();
  const active = useIsActive(windowId);

  const { now, past, last } = game;
  const ending = draughtsResult(now);
  useCheckpoint("Checkers", ending ? null : game);
  const yours = now.turn === "w" && !ending;
  const all = ending ? [] : hops(now);
  const options = walk ? all.filter((h) => h.from === walk.from && walk.trail.every((sq, i) => h.path[i] === sq)) : [];
  const targets = yours && walk ? options.map((h) => h.path[walk.trail.length]) : [];

  const commit = (h: Hop) => {
    setWalk(null);
    setPlan(null);
    setGame((g) => (g.now === now ? { ...g, now: hop(now, h), past: [...g.past, now], last: h } : g));
  };
  const landOn = (from: number, trail: number[], h: Hop) => {
    soundManager.play(h.taken.length ? "hit" : "wood");
    if (trail.length === h.path.length) commit(h);
    else setWalk({ from, trail });
  };

  // The computer thinks, then makes its jumps one at a time so you can follow them.
  useEffect(() => {
    if (!active || ending || now.turn === "w") return;
    const timer = setTimeout(() => {
      if (!plan) {
        const { depth, ms } = LEVELS[level - 1];
        return setPlan(thinkHop(now, depth, ms, Math.random));
      }
      landOn(plan.from, plan.path.slice(0, (walk?.trail.length ?? 0) + 1), plan);
    }, plan ? (walk ? 340 : 60) : 420);
    return () => clearTimeout(timer);
  });

  const onSquare = (i: number) => {
    if (!yours) return;
    if (walk && targets.includes(i)) {
      const trail = [...walk.trail, i];
      landOn(walk.from, trail, options.find((h) => h.path[walk.trail.length] === i)!);
    } else if (!walk?.trail.length) setWalk(i !== walk?.from && all.some((h) => h.from === i) ? { from: i, trail: [] } : null);
  };
  const restart = () => {
    setWalk(null);
    setPlan(null);
    setGame((g) => fresh(g.id + 1));
  };
  const back = past.findLastIndex((p) => p.turn === "w");
  const undo = () => {
    setWalk(null);
    setPlan(null);
    setGame((g) => ({ id: ending ? g.id + 1 : g.id, now: past[back], past: past.slice(0, back), last: null }));
  };

  const q = size ? Math.floor((Math.min(size.w, size.h) - 16) / 8.6) : 0;
  // While a chain of jumps is under way, show it as it stands.
  const standing = walk?.trail.length ? walk.trail[walk.trail.length - 1] : null;
  const jumped = standing === null ? [] : (plan ?? options[0])?.taken.slice(0, walk!.trail.length) ?? [];
  const manAt = (i: number) => (standing === null ? now.board[i] : i === standing ? now.board[walk!.from] : i === walk!.from ? null : now.board[i]);
  const landed = standing ?? last?.to;
  const source = standing === null ? (last ? (last.path[last.path.length - 2] ?? last.from) : -1) : (walk!.trail[walk!.trail.length - 2] ?? walk!.from);
  const count = (t: "w" | "r") => now.board.filter((m) => m && teamOf(m) === t).length;
  const must = yours && all[0]?.taken.length > 0;
  const status = ending ? "Game over" : yours ? (must ? "You must jump" : "Your move") : "Computer is thinking…";

  return (
    <GameShell
      game="checkers"
      windowId={windowId}
      table="radial-gradient(circle at 50% 40%, #6d8a5e, #3c5a35 65%, #20361d)"
      commands={[{ label: "New game", keys: "F2", run: restart }, { label: "Undo", keys: "Ctrl+Z", run: undo, disabled: back < 0 }]}
      settings={[setting("Level", level, LEVELS, setLevel)]}
      help={["You play white and move up the board, one square diagonally. Red goes first.", "Jump over a red piece to take it. If you can jump you must, and you keep jumping while you can.", "Reach the far row to be crowned. A king moves both ways. You win when red has no pieces left or can't move."]}
      readouts={[<span key="s" role="status">{status}</span>, `White: ${count("w")}`, `Red: ${count("r")}`]}
    >
      <div ref={table} className="absolute inset-0 grid place-items-center">
        {q > 0 && (
          <div role="grid" aria-label="Checkers board" className="checker-board grid" style={{ padding: q * 0.3, gridTemplateColumns: `repeat(8, ${q}px)` }}>
            {now.board.map((_, i) => {
              const man = manAt(i);
              const target = targets.includes(i);
              const style = i === landed && source >= 0 ? ({ "--fx": `${((source & 7) - (i & 7)) * q}px`, "--fy": `${((source >> 3) - (i >> 3)) * q}px` } as CSSProperties) : undefined;
              return (
                <button
                  key={i}
                  role="gridcell"
                  data-square={squareName(i)}
                  data-dark={((i & 7) + (i >> 3)) % 2 === 1}
                  data-picked={walk?.from === i && standing === null}
                  data-movable={must && !walk && all.some((h) => h.from === i)}
                  aria-label={`${squareName(i)}${man ? `, ${teamOf(man) === "w" ? "white" : "red"} ${isKing(man) ? "king" : "piece"}` : ""}${target ? ", can move here" : ""}`}
                  className="chess-square wood-square"
                  style={{ width: q, height: q }}
                  onClick={() => onSquare(i)}
                >
                  {man && <span key={style ? `${past.length}-${walk?.trail.length ?? 0}` : "still"} className={`${style ? "chess-arrive" : ""} transition-opacity ${jumped.includes(i) ? "opacity-25" : ""}`} style={style}><Disc man={man} /></span>}
                  {target && <i className="chess-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {ending && (
        <GameOver key={game.id} game="checkers" won={ending === "w"} title={ending === "w" ? "You win!" : ending === "r" ? "Red wins" : "A draw"} actions={[{ label: "Play again", run: restart }, ...(back < 0 ? [] : [{ label: "Undo", run: undo }])]}>
          <p>{ending === "draw" ? "Forty moves each without a capture." : ending === "w" ? "Red has no move left." : "You have no move left."}</p>
        </GameOver>
      )}
    </GameShell>
  );
}
