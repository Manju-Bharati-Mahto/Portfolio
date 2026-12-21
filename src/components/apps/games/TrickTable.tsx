"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { RANKS, SUIT_NAMES, type Card } from "@/lib/games/cards";
import { useSize } from "@/lib/useSize";
import { CardFace } from "./CardFace";

export const SEATS = ["You", "West", "North", "East"];
/** Which way each seat's card sits from the middle of the table. */
const SIDE = [[0, 1], [-1, 0], [0, -1], [1, 0]];

/** The line of advice above your hand, for any game where you follow suit. */
export const followHint = (trick: { card: Card }[], legal: Card[]) =>
  !trick.length ? "Your lead" : legal.some((c) => c.suit === trick[0].card.suit) ? `Follow with a ${SUIT_NAMES[trick[0].card.suit].slice(0, -1).toLowerCase()}` : "You can play anything you like";

interface Props {
  hands: Card[][];
  trick: { seat: number; card: Card }[];
  /** The seat everyone is waiting for */
  turn: number | null;
  usable: Card[];
  /** Darkens the cards you can't play */
  dim: boolean;
  /** Cards you have lifted. Leave out when cards are played straight away. */
  picked?: number[];
  note?: (seat: number) => string;
  prompt: ReactNode;
  onCard: (c: Card) => void;
}

/** Four hands around a table: the board for Hearts and Spades. */
export function TrickTable({ hands, trick, turn, usable, dim, picked, note, prompt, onCard }: Props) {
  const [table, size] = useSize<HTMLDivElement>();
  const cw = size ? Math.min(92, size.w / 7.4, size.h / 5.6) : 0;
  const ch = cw * 1.4;
  const hand = hands[0];
  const spread = size ? Math.min(cw * 0.62, (size.w - cw - 12) / Math.max(1, hand.length - 1)) : 0;

  return (
    <div ref={table} className="absolute inset-1.5">
      {size && (
        <>
          {[1, 2, 3].map((seat) => (
            <div key={seat} className={cn("absolute flex flex-col items-center gap-1 text-center text-white", seat === 2 ? "left-1/2 top-0 -translate-x-1/2" : "top-[36%] -translate-y-1/2", seat === 1 && "left-0", seat === 3 && "right-0")}>
              <div className="relative" style={{ width: cw * 0.6 + Math.max(0, hands[seat].length - 1) * 2, height: ch * 0.6 }} aria-hidden="true">
                {hands[seat].map((c, i) => <span key={c.id} className="card-back absolute top-0 rounded-[4px]" style={{ left: i * 2, width: cw * 0.6, height: ch * 0.6 }} />)}
              </div>
              <span className={cn("rounded px-1.5", turn === seat && "bg-white/25")}>{SEATS[seat]} <span className="sr-only">has {hands[seat].length} cards</span>{note && <span className="block text-[11px] opacity-90">{note(seat)}</span>}</span>
            </div>
          ))}
          {trick.map(({ seat, card }) => {
            const x = size.w / 2 - cw / 2 + SIDE[seat][0] * cw * 0.72;
            const y = size.h * 0.41 - ch / 2 + SIDE[seat][1] * ch * 0.36;
            const style = { width: cw, height: ch, "--x": `${x}px`, "--y": `${y}px`, "--fx": `${SIDE[seat][0] * size.w * 0.3}px`, "--fy": `${SIDE[seat][1] * size.h * 0.35}px` } as CSSProperties;
            return <div key={card.id} data-up="true" className="card card-played" role="img" aria-label={`${SEATS[seat]}: ${RANKS[card.rank]} of ${SUIT_NAMES[card.suit]}`} style={style}><CardFace rank={card.rank} suit={card.suit} plain={cw < 62} /></div>;
          })}
          <div className="absolute inset-x-0 text-center text-[13px] text-white [text-shadow:0_1px_2px_#000]" style={{ bottom: ch * 1.2 + 14 }}>{prompt}</div>
          {hand.map((c, i) => {
            const lifted = !!picked?.includes(c.id);
            const ok = usable.includes(c);
            const x = (size.w - cw - spread * (hand.length - 1)) / 2 + spread * i;
            const y = size.h - ch - 4 - (lifted ? ch * 0.18 : 0);
            return (
              <button
                key={c.id}
                data-up="true"
                data-card={c.id}
                aria-label={`${RANKS[c.rank]} of ${SUIT_NAMES[c.suit]}`}
                aria-pressed={picked && lifted}
                aria-disabled={!ok}
                className={cn("card hand-card", dim && !ok && "brightness-[0.72]")}
                style={{ width: cw, height: ch, "--x": `${x}px`, "--y": `${y}px`, zIndex: i + 10 } as CSSProperties}
                onClick={() => onCard(c)}
              >
                <CardFace rank={c.rank} suit={c.suit} plain={cw < 62} />
              </button>
            );
          })}
        </>
      )}
    </div>
  );
}
