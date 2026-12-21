"use client";

import { useCheckpoint, useRound } from "./useRound";

import { useEffect, useState, type CSSProperties } from "react";
import type { AppProps } from "@/config/apps.registry";
import { gamePoints, apply, backgammonWinner, barPoint, chooseTurn, diceOf, opening, pips, turns, type Side, type Step, type Table } from "@/lib/games/backgammon";
import { soundManager } from "@/lib/soundManager";
import { Art } from "./Sprite";
import { GameOver, GameShell, setting, useIsActive } from "./GameShell";

const LEVELS = [{ value: 0.2, label: "Beginner" }, { value: 0.7, label: "Intermediate" }, { value: 1, label: "Advanced" }];
const die = () => 1 + Math.floor(Math.random() * 6);

interface Match {
  id: number;
  table: Table;
  side: Side;
  /** Null until this turn's dice are thrown */
  rolled: [number, number] | null;
  left: number[];
  /** Earlier states of this turn, for Undo */
  back: { table: Table; left: number[] }[];
  last: Step | null;
  moves: number;
  first: boolean;
}
/** Each side throws one die. The higher one starts, and plays both numbers. */
function fresh(id: number): Match {
  const you = die();
  let them = die();
  while (them === you) them = die();
  return { id, table: opening(), side: you > them ? 0 : 1, rolled: [you, them], left: diceOf(you, them), back: [], last: null, moves: 0, first: true };
}

/* The board is 740 x 470. Your home is the bottom right. */
const W = 740;
const H = 470;
const D = 42;
const column = (c: number) => 22 + c * 50 + (c > 5 ? 44 : 0);
const pointX = (at: number) => column(at < 12 ? 11 - at : at - 12) + 25;
const BAR_X = 344;
const TRAY_X = 702;

/** Where the nth man on a point is drawn. Tall stacks squeeze up. */
function place(at: number, side: Side, n: number, total: number) {
  if (at === barPoint(side)) return { x: BAR_X, y: side === 0 ? 262 + n * 24 : 208 - n * 24 };
  const gap = Math.min(D - 1, 176 / Math.max(1, total - 1));
  return { x: pointX(at), y: at < 12 ? H - 24 - D / 2 - n * gap : 24 + D / 2 + n * gap };
}
const outside = (side: Side) => ({ x: TRAY_X, y: side === 0 ? 360 : 110 });

const Disc = ({ x, y, side, from, label }: { x: number; y: number; side: Side; from?: { x: number; y: number }; label?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className={from && "chess-arrive"} style={from && ({ "--fx": `${from.x - x}px`, "--fy": `${from.y - y}px` } as CSSProperties)}>
      <ellipse cx="1.500" cy="4" rx={D / 2 - 0.5} ry={D / 2 - 1} opacity=".32" />
      <Art sheet="pieces" name={side === 0 ? "man-white" : "man-red"} x={-D / 2} y={-D / 2} width={D} height={D} />
      {label && <text textAnchor="middle" dy="5" fontSize="15" fontWeight="700" fill={side ? "#fff" : "#222"}>{label}</text>}
    </g>
  </g>
);

const DOTS: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const Die = ({ n, x, y, used, side }: { n: number; x: number; y: number; used: boolean; side: Side }) => (
  <g transform={`translate(${x} ${y})`} opacity={used ? 0.45 : 1}>
    <g className="die">
      <rect x="-17" y="-15" width="34" height="34" rx="7" fill="#0006" />
      <rect x="-17" y="-17" width="34" height="34" rx="7" fill={side === 0 ? "url(#bgm-ivory)" : "url(#bgm-ink)"} stroke={side === 0 ? "#a39a80" : "#000"} />
      {DOTS[n].map(([a, b]) => <circle key={`${a}${b}`} cx={a * 9} cy={b * 9} r="3.200" fill={side === 0 ? "#22262b" : "#ffe14d"} />)}
    </g>
  </g>
);

export default function Backgammon({ windowId }: AppProps) {
  const [level, setLevel] = useRound<number>("Backgammon-level", () => 0.7);
  useCheckpoint("Backgammon-level", level);
  const [m, setM] = useRound<Match | null>("Backgammon", () => null);
  const [from, setFrom] = useState<number | null>(null);
  const [plan, setPlan] = useState<Step[] | null>(null);
  const active = useIsActive(windowId);

  // The first throw is random, so it waits until the window is on screen.
  const match = m ?? { ...fresh(0), table: opening(), rolled: null, side: 0 as Side, left: [] };
  const { table, side, rolled, left, last } = match;
  const winner = backgammonWinner(table);
  useCheckpoint("Backgammon", winner !== null ? null : m);
  const choices = rolled && winner === null ? turns(table, side, left) : [];
  const next = side === 0 ? choices.map((c) => c.steps[0]).filter((s, i, all) => all.findIndex((o) => o.from === s.from && o.to === s.to) === i) : [];
  const starts = new Set(next.map((s) => s.from));
  // With a man on the bar there is only one place to start from.
  const chosen = from !== null && starts.has(from) ? from : starts.has(24) ? 24 : null;
  const targets = next.filter((s) => s.from === chosen);
  const stuck = !!rolled && winner === null && !choices.length;

  const take = (s: Step) => {
    soundManager.play(s.to >= 0 && s.to < 24 && Math.sign(table.points[s.to]) === (side === 0 ? -1 : 1) ? "hit" : "wood");
    setFrom(null);
    const i = left.indexOf(s.die);
    setM({ ...match, table: apply(table, side, s), left: left.filter((_, n) => n !== i), back: [...match.back, { table, left }], last: s, moves: match.moves + 1 });
  };
  const roll = () => {
    const [a, b] = [die(), die()];
    soundManager.play("dice");
    setM({ ...match, rolled: [a, b], left: diceOf(a, b), back: [], first: false });
  };
  const pass = () => {
    setPlan(null);
    setFrom(null);
    setM({ ...match, side: side === 0 ? 1 : 0, rolled: null, left: [], back: [], first: false });
  };

  useEffect(() => {
    if (!active || winner !== null) return;
    let act: (() => void) | null = null;
    let wait = 600;
    if (!m) act = () => setM(fresh(1));
    else if (stuck) {
      act = pass;
      wait = left.length && left.length === diceOf(...rolled!).length ? 1500 : 700;
    } else if (side === 1) {
      if (!rolled) act = roll;
      else if (!plan) {
        act = () => setPlan(chooseTurn(table, 1, left, level, Math.random));
        wait = match.first ? 1500 : 500;
      } else if (plan.length) {
        act = () => {
          take(plan[0]);
          setPlan(plan.slice(1));
        };
        wait = 480;
      }
    }
    if (!act) return;
    const timer = setTimeout(act, wait);
    return () => clearTimeout(timer);
  });

  const restart = () => {
    setPlan(null);
    setFrom(null);
    setM(fresh(match.id + 1));
  };
  const undo = () => {
    const b = match.back[match.back.length - 1];
    setFrom(null);
    setM({ ...match, table: b.table, left: b.left, back: match.back.slice(0, -1), last: null });
  };
  const onPoint = (at: number) => {
    const s = targets.find((t) => t.to === at);
    if (s) take(s);
    else setFrom(starts.has(at) && at !== chosen ? at : null);
  };
  const bearOff = targets.find((t) => t.to < 0);

  const status = winner !== null ? "Game over" : !rolled ? (side === 0 ? (m ? "Roll the dice" : "Setting up…") : "Computer is rolling…") : stuck && left.length ? (side === 0 ? "You can't move" : "The computer can't move") : match.first ? `${rolled[0]} to ${rolled[1]}: ${side === 0 ? "you start" : "computer starts"}` : side === 0 ? (table.bar[0] ? "Bring your man in from the bar" : "Your move") : "Computer is playing…";
  const used = (n: number) => {
    if (!rolled) return false;
    if (rolled[0] === rolled[1]) return left.length <= (n === 0 ? 2 : 0);
    return !left.includes(rolled[n]);
  };

  const stacks = table.points.flatMap((n, at) => (n ? [{ at, side: (n > 0 ? 0 : 1) as Side, total: Math.abs(n) }] : []));
  for (const s of [0, 1] as const) if (table.bar[s]) stacks.push({ at: barPoint(s), side: s, total: table.bar[s] });
  const moved = (at: number, s: Side) => {
    if (!last || last.to !== at || s !== side) return undefined;
    return last.from === barPoint(s) ? place(last.from, s, 0, 1) : place(last.from, s, Math.abs(table.points[last.from]), Math.abs(table.points[last.from]) + 1);
  };
  const pct = (x: number, y: number, w: number, h: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });

  return (
    <GameShell
      game="backgammon"
      windowId={windowId}
      table="radial-gradient(circle at 50% 40%, #7d8fa3, #43566b 65%, #253242)"
      commands={[{ label: "New game", keys: "F2", run: restart }, { label: "Roll", keys: "R", menuOnly: true, run: roll, disabled: side !== 0 || !!rolled || winner !== null || !m }, { label: "Undo", keys: "Ctrl+Z", run: undo, disabled: side !== 0 || !match.back.length }]}
      settings={[setting("Level", level, LEVELS, setLevel)]}
      help={["Bring all fifteen of your white men round to the bottom right, then take them off. The first to take off all fifteen wins.", "Each die moves one man that many points. A double is played four times. You can't land where the computer has two or more men.", "Land on a man standing alone and it goes to the bar. It must come back in before its owner can move anything else.", "Each side throws one die to see who starts. The numbers along the bottom show how many points each side still has to travel."]}
      readouts={[<span key="s" role="status">{status}</span>, `You: ${pips(table, 0)}`, `Computer: ${pips(table, 1)}`]}
    >
      <div className="grid h-full place-items-center p-2 [container-type:size]">
        <div className="relative aspect-[740/470] w-[min(100cqw,157.4cqh)]">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.5)]" aria-hidden="true">
            <defs>
              <linearGradient id="bgm-ivory" x2="0" y2="1"><stop stopColor="#fffef6" /><stop offset="1" stopColor="#d9d0b4" /></linearGradient>
              <linearGradient id="bgm-ink" x2="0" y2="1"><stop stopColor="#4a5058" /><stop offset="1" stopColor="#121417" /></linearGradient>
              <radialGradient id="bgm-man-0" cx=".36" cy=".26" r=".85"><stop stopColor="#fff" /><stop offset=".6" stopColor="#ece5d0" /><stop offset="1" stopColor="#b5a984" /></radialGradient>
              <radialGradient id="bgm-man-1" cx=".36" cy=".26" r=".85"><stop stopColor="#c86a58" /><stop offset=".5" stopColor="#8a1f14" /><stop offset="1" stopColor="#470b05" /></radialGradient>
            </defs>
            <image href="/games/backgammon.webp" width={W} height={H} />
            {([0, 1] as const).map((s) => Array.from({ length: table.off[s] }, (_, n) => <rect key={`${s}${n}`} x="684" y={s === 0 ? 436 - n * 12.6 : 24 + n * 12.6} width="36" height="11" rx="2" fill={`url(#bgm-man-${s})`} stroke="#0006" />))}
            {stacks.map(({ at, side: s, total }) =>
              Array.from({ length: total }, (_, n) => {
                const top = n === total - 1;
                const origin = top ? moved(at, s) : undefined;
                return <Disc key={`${at}-${n}-${origin ? match.moves : ""}`} {...place(at, s, n, total)} side={s} from={origin} label={top && total > 5 ? total : undefined} />;
              }),
            )}
            {last && last.to < 0 && <Disc key={`off-${match.moves}`} {...outside(0)} side={0} from={moved(last.to, 0)} />}
            {rolled && (match.first && left.length === 2 ? <g key="first"><Die n={rolled[0]} x={516} y={235} used={false} side={0} /><Die n={rolled[1]} x={172} y={235} used={false} side={1} /></g> : <g key={`${match.id}-${rolled}-${side}`}>{rolled.map((n, i) => <Die key={i} n={n} x={(side === 0 ? 494 : 150) + i * 44} y={235} used={used(i)} side={side} />)}</g>)}
          </svg>
          {Array.from({ length: 24 }, (_, at) => {
            const n = table.points[at];
            const x = pointX(at);
            return <button key={at} className="bg-point" data-point={at} data-target={targets.some((t) => t.to === at)} data-start={starts.has(at)} data-picked={chosen === at} aria-label={`Point ${at + 1}${n ? `, ${Math.abs(n)} ${n > 0 ? "white" : "red"}` : ""}${targets.some((t) => t.to === at) ? ", can move here" : ""}`} style={pct(x - 25, at < 12 ? 240 : 20, 50, 210)} onClick={() => onPoint(at)} />;
          })}
          {bearOff && <button className="bg-point" data-target="true" data-point="off" aria-label="Take the man off" style={pct(680, 250, 44, 200)} onClick={() => take(bearOff)} />}
          {side === 0 && !rolled && m && winner === null && <button autoFocus className="btn btn-default absolute -translate-x-1/2 -translate-y-1/2 !px-5 !py-1.5 text-[14px]" style={{ left: `${(516 / W) * 100}%`, top: "50%" }} onClick={roll}>Roll</button>}
        </div>
      </div>
      {winner !== null && (
        <GameOver key={match.id} game="backgammon" score={gamePoints(table)} won={winner === 0} title={winner === 0 ? "You win!" : "The computer wins"} actions={[{ label: "Play again", run: restart }]}>
          <p>{["", "Single", "Gammon", "Backgammon"][gamePoints(table)]} · {gamePoints(table)} {gamePoints(table) === 1 ? "point" : "points"}</p>
        </GameOver>
      )}
    </GameShell>
  );
}
