"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { RANKS, type Suit } from "@/lib/games/cards";
import { COURTS, SUIT_PATHS, suitColor } from "./CardFace";

/** The famous ending: each card leaps off its pile and bounces away, leaving a trail. Click to skip. */
export function WinCascade({ width, from, onDone }: { width: number; from: { x: number; y: number }[]; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useEffectEvent(onDone);
  // Read once: resizing half way through should not restart it.
  const begin = useEffectEvent(() => ({ width, from }));

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext("2d");
    if (!el || !g || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const now = setTimeout(done, 0);
      return () => clearTimeout(now);
    }
    const { width: cw, from: starts } = begin();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const W = el.clientWidth;
    const H = el.clientHeight;
    const ch = cw * 1.4;
    el.width = W * ratio;
    el.height = H * ratio;
    g.scale(ratio, ratio);
    const shapes = SUIT_PATHS.map((d) => new Path2D(d));

    const courts = new Image();
    courts.src = COURTS.src;

    const paint = (x: number, y: number, rank: number, suit: Suit) => {
      g.fillStyle = "#fff";
      g.strokeStyle = "#555";
      g.beginPath();
      g.roundRect(x, y, cw, ch, cw * 0.06);
      g.fill();
      g.stroke();
      g.fillStyle = suitColor(suit);
      g.font = `700 ${cw * 0.3}px Tahoma, sans-serif`;
      g.fillText(RANKS[rank], x + cw * 0.07, y + cw * 0.32);
      if (rank > 10 && courts.complete && courts.naturalWidth) g.drawImage(courts, (rank - 11) * COURTS.w, suit * COURTS.h, COURTS.w, COURTS.h, x + cw * 0.2, y + cw * 0.2, cw * 0.62, cw);
      g.save();
      g.translate(x + cw * (rank > 10 ? 0.06 : 0.24), y + cw * (rank > 10 ? 0.38 : 0.55));
      g.scale(cw * (rank > 10 ? 0.006 : 0.022), cw * (rank > 10 ? 0.006 : 0.022));
      g.fill(shapes[suit]);
      g.restore();
    };

    let n = 0;
    let ball: { x: number; y: number; vx: number; vy: number; rank: number; suit: Suit } | null = null;
    const launch = () => {
      const suit = (n % 4) as Suit;
      const at = starts[suit];
      const speed = (cw / 90) * (2 + Math.random() * 4);
      ball = { x: at.x + 6, y: at.y + 6, vx: Math.random() < 0.7 ? -speed : speed, vy: -Math.random() * 4, rank: 13 - Math.floor(n / 4), suit };
      n++;
    };
    launch();
    let frame = 0;
    let before = performance.now();
    let owed = 0;
    const step = (now: number) => {
      // Fixed steps, so it looks the same on a 60Hz and a 120Hz screen.
      owed = Math.min(50, owed + now - before);
      before = now;
      while (owed >= 4 && ball) {
        owed -= 4;
        ball.x += ball.vx * 0.5;
        ball.vy += 0.2;
        ball.y += ball.vy * 0.5;
        if (ball.y + ch > H) {
          ball.y = H - ch;
          ball.vy *= -0.82;
        }
        paint(ball.x, ball.y, ball.rank, ball.suit);
        if (ball.x < -cw || ball.x > W) {
          ball = null;
          if (n < 52) launch();
        }
      }
      if (ball) frame = requestAnimationFrame(step);
      else done();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <button aria-label="Skip the animation" className="absolute inset-0 z-[2000]" onClick={onDone}>
      <canvas ref={canvas} className="h-full w-full" />
    </button>
  );
}
