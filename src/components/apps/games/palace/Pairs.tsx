"use client";

import { useCheckpoint, useRound } from "../useRound";

import { useEffect, useState, type CSSProperties } from "react";
import { pairsScore, cleared, CLOCK_BONUS, flip, pairBoard, PAIRS, type PairBoard, type PalaceLevel } from "@/lib/games/palace";
import { newSeed } from "@/lib/games/random";
import { soundManager } from "@/lib/soundManager";
import { clock, GameOver, GameShell, useIsActive, useSeconds } from "../GameShell";
import type { ModeProps } from "../PurplePalace";
import { faceName, TileArt } from "./art";

const SAY: Partial<Record<NonNullable<PairBoard["event"]>, string>> = {
  match: "A match!",
  miss: "Not a pair",
  peek: "You found a peek coin!",
  clock: `${CLOCK_BONUS} more seconds!`,
  batter: "The tiles got mixed up!",
  chef: "The chef took every cake!",
};
interface Game {
  id: number;
  board: PairBoard;
  no: number;
  coins?: number;
  flips?: number;
  turns: number;
  bonus: number;
}
const fresh = (level: PalaceLevel, id: number): Game => ({ id, board: pairBoard(level, newSeed()), no: 1, coins: 2, flips: 0, turns: 0, bonus: 0 });

export function Pairs({ windowId, level, commands, settings, onHome, onWin, next }: ModeProps) {
  const rules = PAIRS[level];
  const [g, setG, elapsed] = useRound(`palace/Pairs-${level}`, () => fresh(level, 0));
  const [tips, showTips] = useState(true);
  const coins = g.coins ?? 2;
  const [peeking, setPeeking] = useState(false);
  const [reward, highlight] = useState<number[]>([]);
  useEffect(() => {
    if (!reward.length) return;
    const timer = setTimeout(() => highlight([]), 520);
    return () => clearTimeout(timer);
  }, [reward]);
  const active = useIsActive(windowId);
  const { board } = g;
  const done = cleared(board);
  const won = done && g.no === rules.boards;

  const [celebrated, setCelebrated] = useState<number | null>(null);
  const celebrating = won && celebrated !== g.id;
  const bursting = celebrating && !reward.length;
  useEffect(() => {
    if (!bursting) return;
    soundManager.play("clovers");
    const timer = setTimeout(() => setCelebrated(g.id), 2850);
    return () => {
      clearTimeout(timer);
      soundManager.stop("clovers");
    };
  }, [bursting, g.id]);

  const spent = useSeconds(g.id, active && !won && !done, elapsed);
  const left = rules.seconds === null ? null : Math.max(0, rules.seconds + g.bonus - spent);
  const lost = left === 0 && !won;
  useCheckpoint(`palace/Pairs-${level}`, won || lost ? null : g, spent);

  // Two that don't match stay up for a moment, long enough to remember.
  useEffect(() => {
    if (board.open.length < 2) return;
    const timer = setTimeout(() => setG((x) => (x.board === board ? { ...x, board: { ...board, open: [] } } : x)), 900);
    return () => clearTimeout(timer);
  }, [board, setG]);
  useEffect(() => {
    if (!peeking) return;
    const timer = setTimeout(() => setPeeking(false), 200);
    return () => clearTimeout(timer);
  }, [peeking]);
  useEffect(() => {
    if (!done || won) return;
    const timer = setTimeout(() => setG((x) => ({ ...x, board: pairBoard(level, newSeed()), no: x.no + 1 })), 900);
    return () => clearTimeout(timer);
  }, [done, won, level, setG]);

  const restart = () => {
    highlight([]);
    setPeeking(false);
    setG((x) => fresh(level, x.id + 1));
  };
  const peek = () => {
    if (!coins || peeking || lost || done || board.open.length === 2 || reward.length) return;
    showTips(false);
    soundManager.play("bubble");
    setG({ ...g, coins: coins - 1 });
    setPeeking(true);
  };
  const turn = (i: number) => {
    if (peeking || lost) return;
    const next = flip(board, i, Math.random);
    if (next === board) return;
    const { event } = next;
    soundManager.play(event === "flip" || event === "miss" ? "bubble" : event === "batter" ? "hit" : "ding");
    showTips(false);
    if (event === "peek" && coins === 3) setPeeking(true);
    highlight(next.gone.flatMap((gone, n) => gone && !board.gone[n] ? [n] : []));
    setG({ ...g, board: next, flips: (g.flips ?? 0) + 1, coins: event === "peek" ? Math.min(3, coins + 1) : coins, turns: g.turns + (event === "flip" || event === "peek" ? 0 : 1), bonus: g.bonus + (event === "clock" ? CLOCK_BONUS : 0) });
  };

  const remaining = board.gone.filter((x) => !x).length;
  const score = pairsScore(level, g.no * rules.size ** 2 - remaining, g.turns);
  return (
    <GameShell
      game="palace"
      windowId={windowId}
      table="#d38ac7"
      commands={commands(restart)}
      settings={settings}
      help={["Turn over two tiles at a time and find every matching pair.", "Click a gold coin below the jar to reveal all remaining tiles for 0.2 seconds. The marked clover adds a coin, or gives an instant peek when all three slots are full. A jester matches anything.", "A pair of clocks adds time, a pair of mixing bowls shuffles the board, and a pair of chefs collects all the cakes."]}
      readouts={[rules.boards > 1 ? `Board ${g.no} of ${rules.boards}` : `Tiles left: ${remaining}`, left === null ? "No time limit" : <span key="t" className={left <= 30 ? "font-bold text-[#b3180a]" : ""}>Time left: {clock(left)}</span>, `Tiles turned: ${g.flips ?? 0}`, `Score: ${score}`]}
    >
      <div className="pairs-room" data-peeking={peeking} data-burst={bursting} data-empty={won && !celebrating}>
        <div className="pair-instruments">
          <div className="pair-meter"><div style={{ height: `${100 * remaining / board.tiles.length}%` }} /></div>
          <div className="pair-jar" aria-hidden="true">{Array.from({length: Math.min(12,Math.ceil((board.tiles.length-remaining)/2))},(_,i) =>
            <span key={i} style={{left:`${4+i%4*22}%`,bottom:`${5+Math.floor(i/4)*17}%`,transform:`rotate(${i*43}deg)`,
              "--delay": `${(11-i)*78}ms`,
              "--mouth": `${128 - (i%4)*81}%`,
              "--travel": `${16 + (i*19)%58}cqw`,
              "--rise": `-${37 + (i*13)%26}cqh`,
              "--spin": `${i%2 ? -1 : 1}turn`,
            } as CSSProperties}><TileArt face="clover"/></span>)}</div>
          <div className="pair-coins">{[0,1,2].map(i =>
            <button key={i} title={i < coins ? "Peek for 0.2 seconds" : "Empty coin slot"}
              aria-label={i < coins ? `Peek for 0.2 seconds, ${coins} coins left` : "Empty coin slot"}
              disabled={i >= coins || peeking || lost || done || board.open.length === 2 || !!reward.length}
              onClick={peek}>{i < coins && <TileArt face="peek"/>}</button>)}</div>
        </div>
        <div className="chalkboard" style={{ gridTemplateColumns: `repeat(${rules.size}, minmax(0,1fr))` }}>
              {board.tiles.map((face, i) => {
                const matched = reward.includes(i);
                const open = matched || (peeking && !board.gone[i]) || board.open.includes(i);
                const gone = board.gone[i];
                return (
                  <button key={`${g.id}-${g.no}-${i}`} data-tile={i} data-face={face} data-open={open} data-gone={gone && !matched} data-reward={matched} disabled={gone} aria-label={gone ? "Cleared" : open ? faceName(face) : face === "peek" ? "Collect peek coin" : `Tile ${i + 1}`} className="pair-card" onClick={() => turn(i)}>
                    {(!gone || matched) && <TileArt face={open ? face : "clover"} />}
                    {face === "peek" && !gone && !open && <span className="pair-token"><TileArt face="peek"/></span>}
                    {matched && <i><TileArt face="sparkle"/></i>}
                  </button>
                );
              })}
        </div>
        <aside className="pair-progress" aria-label={`Board ${g.no} of ${rules.boards}`}>
          {(["clover",5,9,"gumdrops"] as const).map((symbol,i) =>
            <div key={i} style={{opacity:i < g.no ? 1 : .24}}><TileArt face={symbol}/></div>)}
        </aside>
        <button className="pair-professor" aria-label="Professor's tips" aria-expanded={tips} onClick={() => showTips(!tips)} />
        {tips && <div className="professor-tip">
          <button aria-label="Dismiss tips" onClick={() => showTips(false)}>×</button>
          <strong>How to Play</strong>
          Turn over two clovers to find a pair. Click a gold coin below the jar for a 0.2-second peek. Find the marked clover to earn another coin!
        </div>}
        <button className="pair-home" aria-label="Back to town" title="Back to town" onClick={onHome}>↶</button>
        <span className="sr-only" role="status">{peeking ? "Sneak peek!" : done && !won ? "Next board!" : (board.event && SAY[board.event]) || "Find the pairs"}</span>
      </div>
      {(won || lost) && (
        <GameOver celebration={won ? celebrating ? "playing" : "finished" : undefined} onWin={onWin} key={g.id} game="palace" score={score} won={won} title={won ? "Every pair found!" : "Time's up"} actions={[...(won && next ? [next] : []), { label: "Play again", run: restart }, { label: "Back to town", run: onHome }]}>
          <p>{won ? `You cleared ${rules.boards === 1 ? "the board" : `${rules.boards} boards`} in ${g.turns} turns.` : `You reached board ${g.no} of ${rules.boards}, with ${remaining} tiles left.`}</p>
          <p>Score {score}</p>
        </GameOver>
      )}
    </GameShell>
  );
}
