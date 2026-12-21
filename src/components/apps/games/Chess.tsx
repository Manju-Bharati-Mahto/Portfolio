"use client";

import { useCheckpoint, useRound } from "./useRound";

import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import type { AppProps } from "@/config/apps.registry";
import { fromFen, inCheck, legalMoves, other, play, result, signature, squareName, START, think, type Color, type Kind, type Move, type Piece, type Position } from "@/lib/games/chess";
import { soundManager } from "@/lib/soundManager";
import { useSize } from "@/lib/useSize";
import type { Look } from "@/lib/games/chessScene";
import { GameOver, GameShell, setting } from "./GameShell";

const Chess3D = lazy(() => import("./Chess3D"));
/** Named here too, so that three.js only loads with the 3D board. */
const LOOKS: Look[] = ["Porcelain", "Wood", "Frosted glass"];

const LEVELS = [
  { value: 1, label: "Beginner", depth: 1, ms: 300 },
  { value: 2, label: "Casual", depth: 2, ms: 700 },
  { value: 3, label: "Strong", depth: 5, ms: 1800 },
];
const NAMES: Record<Kind, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const ORDER: Kind[] = ["q", "r", "b", "n", "p"];

const base = <path d="M11 40c0-4 3-5 6-6h11c3 1 6 2 6 6z" />;
/** Original pieces on a 45x45 grid. */
const SHAPES: Record<Kind, ReactNode> = {
  p: <>{base}<path d="M17 34c3-4 3-9 2-12h7c-1 3-1 8 2 12z" /><circle cx="22.500" cy="15.500" r="5.800" /><path d="M16.500 21.500h12" /></>,
  r: <>{base}<path d="M15.500 34l1.500-17h11l1.500 17z" /><path d="M13 17V8h4.500v3.500h3V8h4v3.500h3V8H32v9z" /><path d="M15.500 29.500h14" /></>,
  n: <>{base}<path d="M15 34c-1-7 5-10 5.500-14-3 1.500-5 4-8 3.500-2-.4-2.500-3-1-5 2.500-3 4-7 8-9L20 6l4.500 3C32 11 34 21 31 34z" /><circle cx="19.500" cy="14.500" r="1.100" className="mark" /><path d="M25.500 12c4 4 4.500 11 3.500 18" /></>,
  b: <>{base}<path d="M17 34c2-3 2.500-6 2.500-9h6c0 3 .5 6 2.500 9z" /><path d="M22.500 8c6 4.500 8 9 6.500 13-1 2.800-12 2.800-13 0C14.500 17 16.500 12.500 22.500 8z" /><circle cx="22.500" cy="6.200" r="2" /><path d="M24.500 12.500l-3 6M16.500 25.200h12" /></>,
  q: <>{base}<path d="M15.500 34c1-4 0-8-1.500-11h17c-1.500 3-2.500 7-1.500 11z" /><path d="M13.500 23L9.500 11.500l6.500 6 2.500-9 4 8.500 4-8.500 2.500 9 6.500-6L31.500 23z" /><circle cx="9.500" cy="10.500" r="1.700" /><circle cx="18.500" cy="7.500" r="1.700" /><circle cx="26.500" cy="7.500" r="1.700" /><circle cx="35.500" cy="10.500" r="1.700" /><path d="M15 29.500h15" /></>,
  k: <>{base}<path d="M15.500 34c1-3 .5-6-.5-9h15c-1 3-1.500 6-.5 9z" /><path d="M22.500 25C14 25 9.500 21 11.500 16.500c2-4 8.500-3 11 1.500 2.500-4.500 9-5.500 11-1.500C35.500 21 31 25 22.500 25z" /><path d="M22.500 14.500v-10M19 7.500h7" strokeWidth="2.600" /><path d="M15 29.500h15" /></>,
};

const Man = ({ piece }: { piece: Piece }) => (
  <svg viewBox="0 0 45 45" className={`chess-${piece[0]} h-full w-full`} aria-hidden="true" focusable="false">{SHAPES[piece[1] as Kind]}</svg>
);

interface Game {
  id: number;
  position: Position;
  past: { position: Position; move: Move; taken: Piece | null }[];
}
const fresh = (id: number): Game => ({ id, position: fromFen(START), past: [] });

/** Asks the worker for a move. If workers are unavailable, thinks briefly on the spot instead. */
function useOpponent(position: Position | null, level: number, seen: string[], onMove: (m: Move) => void) {
  const latest = useRef({ onMove, seen });
  useEffect(() => {
    latest.current = { onMove, seen };
  });
  useEffect(() => {
    if (!position) return;
    const { depth, ms } = LEVELS[level - 1];
    let live = true;
    const begun = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Even an instant reply waits a moment, so you can see what happened.
    const reply = (move: Move | null) => {
      timer = setTimeout(() => live && move && latest.current.onMove(move), Math.max(0, 450 - (performance.now() - begun)));
    };
    const fallback = () => live && reply(think(position, Math.min(depth, 2), 300, Math.random, latest.current.seen));
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL("../../../lib/games/chess.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (e: MessageEvent<{ move: Move | null }>) => reply(e.data.move);
      worker.onerror = fallback;
      worker.postMessage({ position, depth, ms, seen: latest.current.seen });
    } catch {
      fallback();
    }
    return () => {
      live = false;
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [position, level]);
}

export default function Chess({ windowId }: AppProps) {
  const [side, setSide] = useRound<Color>("Chess-side", () => "w");
  useCheckpoint("Chess-side", side);
  const [level, setLevel] = useRound<number>("Chess-level", () => 2);
  useCheckpoint("Chess-level", level);
  const [solid, setSolid] = useState(true);
  const [look, setLook] = useState<Look>("Porcelain");
  const still = !!useReducedMotion();
  const [game, setGame] = useRound("Chess", () => fresh(0));
  const [from, setFrom] = useState<number | null>(null);
  const [promoting, setPromoting] = useState<Move | null>(null);
  const [table, size] = useSize<HTMLDivElement>();

  const { position, past } = game;
  const seen = past.map((p) => signature(p.position));
  const ending = result(position, [...seen, signature(position)]);
  useCheckpoint("Chess", ending ? null : game);
  const mine = position.turn === side && !ending;
  const moves = mine ? legalMoves(position) : [];
  const targets = from === null ? [] : moves.filter((m) => m.from === from);
  const recent = past[past.length - 1];
  const check = inCheck(position);

  const make = (m: Move) => {
    const taken = position.board[m.to] ?? (position.board[m.from]![1] === "p" && m.to === position.enPassant ? (`${other(position.turn)}p` as Piece) : null);
    soundManager.play(taken ? "hit" : "wood");
    setFrom(null);
    setPromoting(null);
    setGame((g) => (g.position === position ? { ...g, position: play(position, m), past: [...g.past, { position, move: m, taken }] } : g));
  };
  useOpponent(!ending && position.turn !== side ? position : null, level, seen, make);

  const restart = (as: Color = side) => {
    setSide(as);
    setFrom(null);
    setPromoting(null);
    setGame((g) => fresh(g.id + 1));
  };
  // Back to your previous turn: usually two half-moves.
  const undo = () => {
    const at = past.findLastIndex((p) => p.position.turn === side);
    if (at < 0) return;
    setFrom(null);
    setPromoting(null);
    setGame((g) => ({ ...g, id: ending ? g.id + 1 : g.id, position: past[at].position, past: past.slice(0, at) }));
  };

  const onSquare = (i: number) => {
    if (!mine || promoting) return;
    const hit = targets.find((m) => m.to === i);
    if (hit?.promotion) setPromoting(hit);
    else if (hit) make(hit);
    else setFrom(position.board[i]?.[0] === side && i !== from ? i : null);
  };

  const label = (i: number) => {
    const piece = position.board[i];
    return `${squareName(i)}${piece ? `, ${piece[0] === "w" ? "white" : "black"} ${NAMES[piece[1] as Kind]}` : ""}${targets.some((m) => m.to === i) ? ", can move here" : ""}`;
  };
  const q = size ? Math.floor((Math.min(size.w, size.h - 8) - 16) / 8) : 0;
  const squares = side === "w" ? [...Array(64).keys()] : [...Array(64).keys()].reverse();
  const flip = side === "w" ? 1 : -1;
  /** How far, in squares, the piece that just landed here has come. */
  const travel = (i: number): CSSProperties | undefined => {
    if (!recent) return undefined;
    const { from: a, to: b } = recent.move;
    let source = i === b ? a : -1;
    if (recent.position.board[a]?.[1] === "k" && Math.abs(a - b) === 2 && i === (a + b) / 2) source = b > a ? a + 3 : a - 4;
    if (source < 0) return undefined;
    return { "--fx": `${((source % 8) - (i % 8)) * flip * q}px`, "--fy": `${((source >> 3) - (i >> 3)) * flip * q}px` } as CSSProperties;
  };
  const captured = (by: Color) => past.flatMap((p) => (p.taken && p.taken[0] !== by ? [p.taken] : [])).sort((a, b) => ORDER.indexOf(a[1] as Kind) - ORDER.indexOf(b[1] as Kind));

  const status = ending ? { checkmate: "Checkmate", stalemate: "Stalemate", draw: "Draw" }[ending] : mine ? (check ? "Check! Your move" : "Your move") : "Computer is thinking…";
  const won = ending === "checkmate" && position.turn !== side;

  return (
    <GameShell
      game="chess"
      windowId={windowId}
      table="radial-gradient(ellipse at 20% 0%,#87eef6,transparent 60%), linear-gradient(155deg,#3686aa,#071d40 70%,#155139)"
      commands={[
        { label: "New game", keys: "F2", run: () => restart() },
        { label: "Undo", keys: "Ctrl+Z", run: undo, disabled: !past.some((p) => p.position.turn === side) },
        { label: "Switch sides", run: () => restart(other(side)) },
      ]}
      settings={[setting("Level", level, LEVELS, setLevel), setting("View", solid, [{ value: true, label: "3D" }, { value: false, label: "Flat" }], setSolid), ...(solid ? [setting("Pieces", look, LOOKS.map((l) => ({ value: l, label: l })), setLook)] : [])]}
      help={["Choose a piece to see where it can go, then choose a square. You win by attacking the king so that it can't escape.", "All the rules are here: castling, promotion, en passant, and draws by repetition or fifty quiet moves.", "Hold the right mouse button and drag to turn the board."]}
      readouts={[<span key="s" role="status">{status}</span>, `Move ${Math.floor(past.length / 2) + 1}`, LEVELS[level - 1].label]}
    >
      <div ref={table} className="absolute inset-0 grid place-items-center">
        {solid && size && (
          <Suspense fallback={<p className="text-white">Setting up the board…</p>}>
            <Chess3D board={position.board} moved={recent?.move ?? null} marks={{ from, targets: targets.map((m) => m.to), last: recent ? [recent.move.from, recent.move.to] : [], check: check ? position.board.indexOf(`${position.turn}k`) : -1 }} side={side} look={look} size={size} still={still} label={label} onSquare={onSquare} onFail={() => setSolid(false)} />
          </Suspense>
        )}
        {!solid && q > 0 && (
          <div className="relative">
            <div role="grid" aria-label="Chess board" className="grid border-[6px] border-[#4a2f1b] shadow-[0_6px_20px_rgba(0,0,0,0.5)]" style={{ gridTemplateColumns: `repeat(8, ${q}px)` }}>
              {squares.map((i) => {
                const piece = position.board[i];
                const dark = ((i & 7) + (i >> 3)) % 2 === 1;
                const target = targets.some((m) => m.to === i);
                return (
                  <button
                    key={i}
                    role="gridcell"
                    data-square={squareName(i)}
                    data-dark={dark}
                    data-last={recent && (recent.move.from === i || recent.move.to === i)}
                    data-picked={from === i}
                    data-check={check && piece === `${position.turn}k`}
                    aria-label={label(i)}
                    className="chess-square"
                    style={{ width: q, height: q }}
                    onClick={() => onSquare(i)}
                  >
                    {piece && <span key={recent && travel(i) ? past.length : "still"} className={travel(i) ? "chess-arrive" : undefined} style={travel(i)}><Man piece={piece} /></span>}
                    {target && <i className={piece ? "chess-take" : "chess-dot"} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            {size && size.w > q * 8 + 130 && ([other(side), side] as const).map((c, i) => (
              <div key={c} className={`absolute left-full ml-3 flex w-12 flex-wrap ${i ? "bottom-0 content-end" : "top-0"}`} aria-hidden="true">
                {captured(c).map((p, n) => <span key={n} className="size-6"><Man piece={p} /></span>)}
              </div>
            ))}
          </div>
        )}
      </div>
      {promoting && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-black/35">
          <div role="dialog" aria-label="Choose a piece" className="flex gap-1 border border-black/60 bg-white p-2">
            {(["q", "r", "b", "n"] as const).map((k) => <button key={k} autoFocus={k === "q"} aria-label={NAMES[k]} className="item size-14" onClick={() => make({ ...promoting, promotion: k })}><Man piece={`${side}${k}`} /></button>)}
          </div>
        </div>
      )}
      {ending && (
        <GameOver key={game.id} game="chess" won={won} title={won ? "Checkmate. You win!" : ending === "checkmate" ? "Checkmate. The computer wins." : `${status}. Nobody wins.`} actions={[{ label: "Play again", run: () => restart() }, { label: "Undo", run: undo }]}>
          <p>{ending === "stalemate" ? "The player to move has no legal move, but is not in check." : `The game took ${Math.ceil(past.length / 2)} moves.`}</p>
        </GameOver>
      )}
    </GameShell>
  );
}
