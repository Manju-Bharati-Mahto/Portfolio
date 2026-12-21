"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import { ballX, ballY, ballZ, newMatch, REACH, serve, server, tick, winner, type Rally } from "@/lib/games/pingpong";
import { soundManager } from "@/lib/soundManager";
import { useSize } from "@/lib/useSize";
import { SHEETS } from "./sheets";
import { GameOver, GameShell, setting, useIsActive } from "./GameShell";

/** Table coordinates to the screen. `y` runs away from you, `z` is height. */
function project(W: number, H: number) {
  const far = Math.min(W * 0.19, H * 0.36);
  const near = Math.min(W * 0.43, H * 0.82);
  const yNear = H * 0.86;
  const yFar = H * 0.34;
  return (x: number, y: number, z = 0) => {
    // True perspective: depth shrinks with 1/distance, so the far half looks shorter.
    const k = near / far;
    const scale = 1 / (1 + y * (k - 1));
    const t = (1 - scale) / (1 - 1 / k);
    const half = near * scale;
    return { x: W / 2 + x * half, y: yNear + (yFar - yNear) * t - z * half * 0.75, s: half };
  };
}

function paint(g: CanvasRenderingContext2D, W: number, H: number, s: Rally, bats: HTMLImageElement) {
  const at = project(W, H);
  const quad = (pts: [number, number, number][], fill: string) => {
    g.beginPath();
    for (const p of pts) {
      const { x, y } = at(...p);
      g.lineTo(x, y);
    }
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  g.clearRect(0, 0, W, H);
  // Legs, the near edge, then the playing surface and its lines.
  for (const x of [-0.8, 0.8]) quad([[x - 0.05, 0.05, 0], [x + 0.05, 0.05, 0], [x + 0.04, 0.05, -0.6], [x - 0.04, 0.05, -0.6]], "#26323f");
  quad([[-1, 0, 0], [1, 0, 0], [1, 0, -0.07], [-1, 0, -0.07]], "#0c3a63");
  quad([[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]], "#1b67a8");
  quad([[-1, 0.5, 0], [1, 0.5, 0], [1, 1, 0], [-1, 1, 0]], "#1a609d");
  const line = "#eef6fc";
  quad([[-0.008, 0, 0], [0.008, 0, 0], [0.008, 1, 0], [-0.008, 1, 0]], "rgb(238 246 252 / .75)");
  for (const x of [-1, 0.97]) quad([[x, 0, 0], [x + 0.03, 0, 0], [x + 0.03, 1, 0], [x, 1, 0]], line);
  for (const y of [0, 0.985]) quad([[-1, y, 0], [1, y, 0], [1, y + 0.015, 0], [-1, y + 0.015, 0]], line);

  const bat = (x: number, y: number, side: 0 | 1) => {
    if (!bats.complete || !bats.naturalWidth) return;
    const p = at(x, y, 0.2);
    // On the sheet the blade is a circle of radius 133 centred on 150, 150.
    const k = (REACH * p.s * 0.82) / 133;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(x * 0.35);
    g.drawImage(bats, side * SHEETS.bats.w, 0, SHEETS.bats.w, SHEETS.bats.h, -150 * k, -150 * k, SHEETS.bats.w * k, SHEETS.bats.h * k);
    g.restore();
  };
  const net = () => {
    quad([[-1.08, 0.5, 0], [1.08, 0.5, 0], [1.08, 0.5, 0.16], [-1.08, 0.5, 0.16]], "rgb(235 242 248 / .32)");
    quad([[-1.08, 0.5, 0.145], [1.08, 0.5, 0.145], [1.08, 0.5, 0.17], [-1.08, 0.5, 0.17]], "#fff");
  };
  const ball = () => {
    const mine = s.phase === "serve" && server(s.score) === 0;
    const [x, y, z] = s.phase === "rally" ? [ballX(s), ballY(s), ballZ(s)] : mine ? [s.you, 0.02, 0.2] : [s.cpu, 0.98, 0.2];
    const floor = at(x, y);
    const p = at(x, y, z);
    const r = p.s * 0.045;
    g.fillStyle = "rgb(0 0 0 / .28)";
    g.beginPath();
    g.ellipse(floor.x, floor.y, r * 1.1, r * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    const shine = g.createRadialGradient(p.x - r * 0.3, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    shine.addColorStop(0, "#fff");
    shine.addColorStop(1, "#ffb03a");
    g.fillStyle = shine;
    g.beginPath();
    g.arc(p.x, p.y, r, 0, Math.PI * 2);
    g.fill();
  };
  bat(s.cpu, 1, 1);
  const beyond = s.phase === "rally" ? ballY(s) > 0.5 : server(s.score) === 1;
  if (beyond) ball();
  net();
  if (!beyond) ball();
  g.globalAlpha = 0.9;
  bat(s.you, 0, 0);
  g.globalAlpha = 1;
}

export default function PingPong({ windowId }: AppProps) {
  const [level, setLevel] = useState(0.4);
  const [match, setMatch] = useState(0);
  const [shown, setShown] = useState<Pick<Rally, "score" | "phase" | "hits">>({ score: [0, 0], phase: "serve", hits: 0 });
  const [longest, setLongest] = useState(0);
  const [table, size] = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const rally = useRef<Rally>(newMatch());
  const aim = useRef(0);
  const keys = useRef(new Set<string>());
  const active = useIsActive(windowId);

  const settle = (next: Rally) => {
    if (next.event === "hit") soundManager.play("hit");
    if (next.event === "point") soundManager.play(next.score[0] > rally.current.score[0] ? "ding" : "close");
    if (next.event || next.phase !== rally.current.phase) {
      setShown({ score: next.score, phase: next.phase, hits: next.hits });
      setLongest((n) => Math.max(n, next.hits));
    }
    rally.current = next;
  };
  const start = () => server(rally.current.score) === 0 && settle(serve(rally.current, Math.random));
  const advance = useEffectEvent((seconds: number) => {
    const push = (keys.current.has("ArrowRight") ? 1 : 0) - (keys.current.has("ArrowLeft") ? 1 : 0);
    aim.current = Math.max(-1, Math.min(1, aim.current + push * 2.1 * seconds));
    settle(tick(rally.current, seconds, aim.current, level, Math.random));
  });
  const serveBack = useEffectEvent(() => settle(serve(rally.current, Math.random)));

  // The loop only runs while this window is in front.
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext("2d");
    if (!size || !el || !g) return;
    const bats = new Image();
    bats.onload = () => paint(g, size.w, size.h, rally.current, bats);
    bats.src = "/games/bats.webp";
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    el.width = size.w * ratio;
    el.height = size.h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint(g, size.w, size.h, rally.current, bats);
    if (!active) return;
    let before = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      advance((now - before) / 1000);
      before = now;
      paint(g, size.w, size.h, rally.current, bats);
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [size, active, match]);

  const theirs = shown.phase === "serve" && server(shown.score) === 1;
  useEffect(() => {
    if (!theirs || !active) return;
    const timer = setTimeout(serveBack, 900);
    return () => clearTimeout(timer);
  }, [theirs, active, shown]);

  const restart = () => {
    rally.current = newMatch();
    keys.current.clear();
    setLongest(0);
    setShown({ score: [0, 0], phase: "serve", hits: 0 });
    setMatch((n) => n + 1);
  };
  const champion = winner(shown.score);

  return (
    <GameShell
      table="linear-gradient(#37475a, #6d5a48 38%, #8f6f4f 70%, #6f5338)"
      game="pingpong"
      windowId={windowId}
      commands={[{ label: "New match", keys: "F2", run: restart }]}
      help={["Move the mouse, drag a finger or use the arrow keys to move your bat. Click, tap or press Space to serve.", "Hit the ball off-centre to send it wide. First to 11 wins, with a lead of two."]}
      settings={[setting("Level", level, [{ value: 0.1, label: "Easy" }, { value: 0.4, label: "Medium" }, { value: 0.85, label: "Hard" }], setLevel)]}
      readouts={[`You: ${shown.score[0]}`, `Computer: ${shown.score[1]}`, `Longest rally: ${longest}`]}
    >
      <div
        ref={table}
        role="application"
        aria-label="Table tennis. Left and right arrows move your bat, Space serves."
        tabIndex={0}
        autoFocus
        className="absolute inset-0 cursor-none touch-none outline-none"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          aim.current = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width - 0.5) * 2.5));
        }}
        onPointerDown={start}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") keys.current.add(e.key);
          else if (e.key === " " || e.key === "Enter") start();
          else return;
          e.preventDefault();
        }}
        onKeyUp={(e) => keys.current.delete(e.key)}
        onBlur={() => keys.current.clear()}
      >
        <canvas ref={canvas} className="h-full w-full" aria-hidden="true" />
        <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-[34px] font-semibold tabular-nums text-white [text-shadow:0_2px_6px_rgba(0,0,0,0.6)] max-md:text-[28px]" aria-live="polite">{shown.score[0]} <span className="opacity-60">-</span> {shown.score[1]}</p>
        {shown.phase === "serve" && <p className="pointer-events-none absolute inset-x-0 top-[58%] text-center text-[15px] text-white [text-shadow:0_1px_3px_#000]">{theirs ? "The computer is serving" : "Click, tap or press Space to serve"}</p>}
        {!active && shown.phase !== "over" && <p className="pointer-events-none absolute inset-x-0 top-[46%] text-center text-[15px] text-white [text-shadow:0_1px_3px_#000]">Paused. Click to carry on.</p>}
      </div>
      {champion !== null && (
        <GameOver key={match} game="pingpong" won={champion === 0} title={champion === 0 ? "You win the match!" : "The computer wins"} actions={[{ label: "Play again", run: restart }]}>
          <p>{shown.score[0]} to {shown.score[1]}. Your longest rally was {longest} hits.</p>
        </GameOver>
      )}
    </GameShell>
  );
}
