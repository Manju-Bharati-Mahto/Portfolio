"use client";

import { useCheckpoint, useRound } from "./useRound";

import { useEffect, useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import type { Card } from "@/lib/games/cards";
import { newSeed } from "@/lib/games/random";
import { bid, chooseBid, chooseSpade, dealSpades, legalSpades, playSpade, takeSpades, trickWinner } from "@/lib/games/spades";
import { soundManager } from "@/lib/soundManager";
import { GameOver, GameShell, Panel, useIsActive } from "./GameShell";
import { followHint, SEATS, TrickTable } from "./TrickTable";

const TEAMS = ["You and North", "West and East"];
const bidName = (n: number | null) => (n === null ? "to bid" : n === 0 ? "nil" : `bid ${n}`);

export default function Spades({ windowId }: AppProps) {
  const [s, setS] = useRound("Spades", () => dealSpades(newSeed()));
  useCheckpoint("Spades", s.phase === "over" ? null : s);
  const [gameNo, setGameNo] = useState(0);
  const active = useIsActive(windowId);

  const waiting = s.phase === "trick" || ((s.phase === "play" || s.phase === "bid") && s.turn !== 0);
  useEffect(() => {
    if (!active || !waiting) return;
    const timer = setTimeout(() => {
      if (s.phase === "bid") {
        soundManager.play("click");
        setS(bid(s, chooseBid(s.hands[s.turn])));
        return;
      }
      soundManager.play("card");
      setS(s.phase === "trick" ? takeSpades(s) : playSpade(s, chooseSpade(s)));
    }, s.phase === "trick" ? 1000 : s.phase === "bid" ? 650 : 420);
    return () => clearTimeout(timer);
  }, [active, waiting, s, setS]);

  const restart = () => {
    setGameNo((n) => n + 1);
    setS(dealSpades(newSeed()));
  };
  const mine = s.phase === "play" && s.turn === 0;
  const bidding = s.phase === "bid" && s.turn === 0;
  const legal = mine ? legalSpades(s, 0) : [];
  const advice = bidding ? chooseBid(s.hands[0]) : 0;
  const onCard = (c: Card) => {
    if (!legal.includes(c)) return;
    soundManager.play("card");
    setS(playSpade(s, c));
  };

  const taker = s.phase === "trick" ? trickWinner(s.trick).seat : 0;
  const prompt = bidding ? (
    <div className="mx-auto w-fit max-w-full rounded-md border border-black/40 bg-[#f4f7fb] p-2 text-ink shadow-[0_3px_12px_rgba(0,0,0,0.45)] [text-shadow:none]">
      <p role="status" className="mb-1.5">How many tricks will you take?</p>
      <div className="flex flex-wrap justify-center gap-1">
        {Array.from({ length: 14 }, (_, n) => <button key={n} aria-label={n ? `Bid ${n}` : "Bid nil"} className={`btn !min-w-0 !px-2 max-md:!w-10 ${n === advice ? "btn-default" : ""}`} onClick={() => { soundManager.play("click"); setS(bid(s, n)); }}>{n || "Nil"}</button>)}
      </div>
    </div>
  ) : (
    <p role="status">{mine ? followHint(s.trick, legal) : s.phase === "trick" ? `${SEATS[taker]} ${taker ? "takes" : "take"} the trick` : s.phase === "bid" ? `${SEATS[s.turn]} is bidding…` : s.phase === "play" ? `${SEATS[s.turn]} is playing…` : ""}</p>
  );

  const scores = (
    <table className="w-full text-left tabular-nums">
      <thead><tr className="border-b border-hair text-[#555]">{["Team", "Hand", "Bags", "Total"].map((h) => <th key={h} className="py-1 font-normal">{h}</th>)}</tr></thead>
      <tbody>{TEAMS.map((t, i) => <tr key={t}><td className="py-0.5">{t}</td><td>{s.last[i]}</td><td>{s.bags[i]}</td><td>{s.scores[i]}</td></tr>)}</tbody>
    </table>
  );
  const won = s.scores[0] > s.scores[1];

  return (
    <GameShell
      game="spades"
      windowId={windowId}
      table="radial-gradient(circle at 50% 45%, #3f7fa8, #1d4c74 62%, #0b2744)"
      commands={[{ label: "New game", keys: "F2", run: restart }]}
      help={["You and North play as partners. Everyone says how many tricks they will take, and your two bids are added together.", "Follow the suit that was led if you can. Spades beat every other suit, but can't be led until one has been played.", "Making the bid scores 10 a trick. Extra tricks are bags worth 1 each, and every tenth bag costs 100. A nil bid wins or loses 100. First team to 500 wins."]}
      readouts={[`${TEAMS[0]}: ${s.scores[0]}`, bidding || s.bids[0] === null ? "Bidding" : `You ${bidName(s.bids[0])}, won ${s.won[0]}`, `${TEAMS[1]}: ${s.scores[1]}`]}
    >
      <TrickTable hands={s.hands} trick={s.trick} turn={s.phase === "play" || s.phase === "bid" ? s.turn : null} usable={legal} dim={mine} note={(i) => `${bidName(s.bids[i])}${s.bids[i] === null ? "" : `, won ${s.won[i]}`}`} prompt={prompt} onCard={onCard} />
      {s.phase === "hand" && <Panel title="End of the hand" actions={[{ label: "Next hand", run: () => setS(dealSpades(newSeed(), s)) }]}>{scores}<p className="text-[#555]">The first team to 500 wins.</p></Panel>}
      {s.phase === "over" && <GameOver key={gameNo} game="spades" won={won} score={s.scores[0]} title={won ? "You and North win!" : "West and East win"} actions={[{ label: "Play again", run: restart }]}>{scores}</GameOver>}
    </GameShell>
  );
}
