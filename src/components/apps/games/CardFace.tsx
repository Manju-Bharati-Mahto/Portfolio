import { memo, type ReactNode } from "react";
import { RANKS, type Suit } from "@/lib/games/cards";

/** Spades, hearts, clubs, diamonds, each on a 24x24 grid. Also used by the win animation. */
export const SUIT_PATHS = [
  "M12 1.500C16 7 22 10.500 22 15.200a4.600 4.600 0 0 1-8.500 2.500c.2 2.100 1 3.500 2.500 4.800H8c1.500-1.300 2.300-2.700 2.500-4.800A4.600 4.600 0 0 1 2 15.200C2 10.500 8 7 12 1.500z",
  "M12 22C5.500 16 2 12.200 2 8a5.300 5.300 0 0 1 5.300-5.500C9.300 2.500 11 3.600 12 5.400c1-1.800 2.700-2.900 4.700-2.900A5.300 5.300 0 0 1 22 8c0 4.200-3.500 8-10 14z",
  "M12 1.500a4.800 4.800 0 0 1 4.300 7 4.900 4.900 0 1 1-2.800 8.800c.2 2.300 1 3.800 2.500 5.200H8c1.500-1.400 2.300-2.900 2.500-5.200a4.900 4.900 0 1 1-2.800-8.800 4.800 4.800 0 0 1 4.300-7z",
  "M12 1.200L20.500 12 12 22.800 3.500 12z",
];
export const suitColor = (suit: Suit) => (suit % 2 ? "#c8102e" : "#16181c");

const L = 32;
const M = 50;
const R = 68;
/** Pip centres on a 100x140 card. Anything in the lower half is drawn upside down. */
const PIPS: Record<number, [number, number][]> = {
  2: [[M, 30], [M, 110]],
  3: [[M, 30], [M, 70], [M, 110]],
  4: [[L, 30], [R, 30], [L, 110], [R, 110]],
  5: [[L, 30], [R, 30], [M, 70], [L, 110], [R, 110]],
  6: [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]],
  7: [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [L, 110], [R, 110]],
  8: [[L, 30], [R, 30], [M, 50], [L, 70], [R, 70], [M, 90], [L, 110], [R, 110]],
  9: [[L, 30], [R, 30], [L, 57], [R, 57], [M, 70], [L, 83], [R, 83], [L, 110], [R, 110]],
  10: [[L, 30], [R, 30], [M, 43], [L, 57], [R, 57], [L, 83], [R, 83], [M, 97], [L, 110], [R, 110]],
};

const Pip = ({ suit, x, y, size, flip }: { suit: Suit; x: number; y: number; size: number; flip?: boolean }) => (
  <path d={SUIT_PATHS[suit]} transform={`translate(${x} ${y}) scale(${size / 24}) ${flip ? "rotate(180)" : ""} translate(-12 -12)`} />
);

/** Traditional English court cards: three across, one row for each suit. */
export const COURTS = { src: "/games/court.webp", w: 280, h: 452 };
const Court = ({ rank, suit }: { rank: number; suit: Suit }) => (
  <svg x="18.500" y="18.500" width="63" height="103" viewBox={`${(rank - 11) * COURTS.w} ${suit * COURTS.h} ${COURTS.w} ${COURTS.h}`} preserveAspectRatio="none" overflow="hidden">
    <image href={COURTS.src} width={COURTS.w * 3} height={COURTS.h * 4} />
  </svg>
);

const half = (art: ReactNode) => (
  <>
    {art}
    <g transform="rotate(180 50 70)">{art}</g>
  </>
);

/** `plain` swaps the fine detail for one big symbol, which reads better on a phone. */
export const CardFace = memo(function CardFace({ rank, suit, plain }: { rank: number; suit: Suit; plain: boolean }) {
  return (
    <svg viewBox="0 0 100 140" className="block h-full w-full" aria-hidden="true" focusable="false" fill={suitColor(suit)}>
      {plain ? (
        <>
          <text x="6" y="43" fontSize={rank === 10 ? 40 : 46} fontWeight="700" letterSpacing={rank === 10 ? -4 : 0}>{RANKS[rank]}</text>
          <Pip suit={suit} x={76} y={27} size={32} />
          <Pip suit={suit} x={50} y={92} size={62} />
        </>
      ) : (
        <>
          {rank > 10 && <Court rank={rank} suit={suit} />}
          {half(
            <>
              <text x="10.500" y="21" textAnchor="middle" fontSize="20" fontWeight="700" letterSpacing={rank === 10 ? -2 : 0}>{RANKS[rank]}</text>
              <Pip suit={suit} x={10.5} y={32} size={14} />
            </>,
          )}
          {rank === 1 && <Pip suit={suit} x={50} y={70} size={50} />}
          {PIPS[rank]?.map(([x, y]) => <Pip key={`${x},${y}`} suit={suit} x={x} y={y} size={21} flip={y > 70} />)}
        </>
      )}
    </svg>
  );
});
