"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Color, Piece } from "@/lib/games/chess";
import { squareName } from "@/lib/games/chess";
import { ChessScene, type Look, type Marks } from "@/lib/games/chessScene";
import type { Size } from "@/lib/geometry";

interface Props {
  board: (Piece | null)[];
  moved: { from: number; to: number } | null;
  marks: Marks;
  side: Color;
  look: Look;
  size: Size;
  still: boolean;
  label: (i: number) => string;
  onSquare: (i: number) => void;
  /** No WebGL here: the caller shows the flat board instead. */
  onFail: () => void;
}

export default function Chess3D({ board, moved, marks, side, look, size, still, label, onSquare, onFail }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<ChessScene | null>(null);
  const press = useEffectEvent((i: number) => onSquare(i));
  const fail = useEffectEvent(onFail);

  useEffect(() => {
    let made: ChessScene | null = null;
    // Built a moment later, so React's development double run doesn't make two.
    const timer = setTimeout(() => {
      try {
        made = new ChessScene(canvas.current!, grid.current!, (i) => press(i), still);
        setScene(made);
      } catch {
        fail();
      }
    });
    return () => {
      clearTimeout(timer);
      made?.dispose();
    };
  }, [still]);

  const { from, check } = marks;
  const targets = marks.targets.join();
  const last = marks.last.join();
  useEffect(() => scene?.resize(size.w, size.h), [scene, size]);
  useEffect(() => scene?.dress(look), [scene, look]);
  useEffect(() => scene?.seat(side), [scene, side]);
  useEffect(() => {
    scene?.show(board, moved);
    // Only a new board moves the pieces.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, board]);
  useEffect(() => {
    const list = (s: string) => (s ? s.split(",").map(Number) : []);
    scene?.mark({ from, check, targets: list(targets), last: list(last) });
  }, [scene, board, from, check, targets, last]);

  return (
    <div className="absolute inset-0" data-ready={!!scene}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" style={{ width: size.w, height: size.h }} />
      <div ref={grid} role="grid" aria-label="Chess board" className="pointer-events-none absolute inset-0">
        {board.map((_, i) => <button key={i} role="gridcell" data-square={squareName(i)} data-picked={from === i} aria-label={label(i)} className="absolute rounded-sm" onClick={() => onSquare(i)} />)}
      </div>
    </div>
  );
}
