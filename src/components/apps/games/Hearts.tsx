"use client";

import { useCheckpoint, useRound } from "./useRound";

import { useEffect, useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import type { Card } from "@/lib/games/cards";
import { chooseCard, dealHearts, legalCards, PASS, passCards, playCard, takeTrick, winnerOf } from "@/lib/games/hearts";
import { newSeed } from "@/lib/games/random";
import { soundManager } from "@/lib/soundManager";
import { GameOver, GameShell, Panel, useIsActive } from "./GameShell";
import { followHint, SEATS, TrickTable } from "./TrickTable";

const TO = ["", "West", "North", "East"];

export default function Hearts({ windowId }: AppProps) {
  const [s, setS] = useRound("Hearts", () => dealHearts(newSeed()));
  useCheckpoint("Hearts", s.phase === "over" ? null : s);
  const [picked, setPicked] = useState<number[]>([]);
  const [gameNo, setGameNo] = useState(0);
  const active = useIsActive(windowId);

  const waiting = (s.phase === "play" && s.turn !== 0) || s.phase === "trick";
  // The others take their time, and wait while this window is not in front.
  useEffect(() => {
    if (!active || !waiting) return;
    const timer = setTimeout(() => {
      soundManager.play("card");
      setS(s.phase === "trick" ? takeTrick(s) : playCard(s, chooseCard(s)));
    }, s.phase === "trick" ? 1000 : 420);
    return () => clearTimeout(timer);
  }, [active, waiting, s, setS]);

  const restart = () => {
    setPicked([]);
    setGameNo((n) => n + 1);
    setS(dealHearts(newSeed()));
  };

  const passing = s.phase === "pass";
  const mine = s.phase === "play" && s.turn === 0;
  const legal = mine ? legalCards(s, 0) : [];
  const onCard = (c: Card) => {
    if (passing) {
      soundManager.play("click");
      setPicked((p) => (p.includes(c.id) ? p.filter((id) => id !== c.id) : p.length < 3 ? [...p, c.id] : p));
    } else if (legal.includes(c)) {
      soundManager.play("card");
      setS(playCard(s, c));
    }
  };

  const target = TO[PASS[s.round % 4]];
  const prompt = passing
    ? `Choose three cards to pass to ${target}`
    : mine
      ? s.tricks === 0 && !s.trick.length
        ? "You have the 2 of Clubs, so you start"
        : followHint(s.trick, legal)
      : s.phase === "trick"
        ? `${SEATS[winnerOf(s.trick)]} ${winnerOf(s.trick) === 0 ? "take" : "takes"} the trick`
        : s.phase === "play"
          ? `${SEATS[s.turn]} is playing…`
          : "";

  const ended = s.phase === "hand" || s.phase === "over";
  const best = Math.min(...s.totals);

  const scores = (
    <table className="w-full text-left tabular-nums">
      <thead><tr className="border-b border-hair text-[#555]"><th className="py-1 font-normal">Player</th><th className="font-normal">This hand</th><th className="font-normal">Total</th></tr></thead>
      <tbody>{SEATS.map((n, i) => <tr key={n} className={s.totals[i] === best ? "text-[#1f6b34]" : ""}><td className="py-0.5">{n}</td><td>{s.taken[i]}</td><td>{s.totals[i]}</td></tr>)}</tbody>
    </table>
  );

  return (
    <GameShell
      table="radial-gradient(circle at 50% 45%, #3c8f4c, #1b6231 62%, #0c421f)"
      game="hearts"
      windowId={windowId}
      commands={[{ label: "New game", keys: "F2", run: restart }]}
      help={["Avoid points: every heart is worth one, and the Queen of Spades thirteen. The lowest score wins when someone reaches 100.", "Follow the suit that was led if you can. Take every point in a hand, and everyone else gets 26 instead."]}
      readouts={SEATS.map((n, i) => `${n}: ${s.totals[i]}${s.taken[i] && !ended ? ` (+${s.taken[i]})` : ""}`)}
    >
      <TrickTable
        hands={s.hands}
        trick={s.trick}
        turn={s.phase === "play" ? s.turn : null}
        usable={passing ? s.hands[0] : legal}
        dim={mine}
        picked={passing ? picked : undefined}
        onCard={onCard}
        prompt={
          <p role="status">
            {prompt}
            {passing && <button className="btn btn-default ml-3 [text-shadow:none]" disabled={picked.length !== 3} onClick={() => { soundManager.play("card"); setS(passCards(s, s.hands[0].filter((c) => picked.includes(c.id)))); setPicked([]); }}>Pass</button>}
          </p>
        }
      />
      {s.phase === "hand" && (
        <Panel title={s.taken.includes(26) && s.taken.includes(0) && s.taken.reduce((a, b) => a + b) === 78 ? `${SEATS[s.taken.indexOf(0)]} shot the moon!` : "End of the hand"} actions={[{ label: "Next hand", run: () => setS(dealHearts(newSeed(), s.totals, s.round + 1)) }]}>
          {scores}
          <p className="text-[#555]">The lowest score wins when someone reaches 100.</p>
        </Panel>
      )}
      {s.phase === "over" && (
        <GameOver key={gameNo} game="hearts" won={s.totals[0] === best} score={s.totals[0]} lowerIsBetter title={s.totals[0] === best ? "You win!" : `${SEATS[s.totals.indexOf(best)]} wins this one`} actions={[{ label: "Play again", run: restart }]}>
          {scores}
        </GameOver>
      )}
    </GameShell>
  );
}
