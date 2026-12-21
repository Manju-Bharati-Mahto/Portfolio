"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { portfolio } from "@/config/portfolio.data";
import { firefly } from "@/lib/geometry";
import { preloadApps } from "@/config/apps.registry";
import { soundManager } from "@/lib/soundManager";
import { useSystemStore, type Phase } from "@/store/useSystemStore";
import { Avatar } from "./Avatar";
import { Flag, Ring } from "./Icons";

/** The lights meet here, the flash peaks, and the flag grows out of it. */
const MEET_MS = 3100;
const BOOT_MS = 6900;
const FLAG = 124;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Four lights, in flag order. Each drifts in after its own delay, yet all arrive together. */
const LIGHTS = [
  { rgb: "255,78,30", start: Math.PI * 1.15, delay: 0, tilt: 0.74 },
  { rgb: "128,220,40", start: Math.PI * 1.72, delay: 260, tilt: 0.6 },
  { rgb: "48,150,255", start: Math.PI * 0.7, delay: 480, tilt: 0.66 },
  { rgb: "255,200,36", start: Math.PI * 0.22, delay: 700, tilt: 0.8 },
] as const;

const TRAIL = 64;
const TRAIL_STEP_MS = 7;

/** A soft round glow, drawn once and stamped many times: far cheaper than a live gradient. */
function glow(stops: [number, string][]) {
  const s = document.createElement("canvas");
  s.width = s.height = 128;
  const g = s.getContext("2d");
  if (g) {
    const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, color] of stops) fill.addColorStop(at, color);
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 128);
  }
  return s;
}

/** The lights and the flash. Every frame is a pure function of time, so nothing can drift. */
function Lights() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { innerWidth: W, innerHeight: H } = window;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    c.scale(dpr, dpr);
    const [cx, cy] = [W / 2, H * 0.42];
    const radius = Math.min(400, Math.min(W, H) * 0.44);

    const sprites = LIGHTS.map(({ rgb }) => ({
      core: glow([[0, "rgba(255,255,255,1)"], [0.16, "rgba(255,255,255,0.85)"], [0.3, `rgba(${rgb},0.75)`], [0.6, `rgba(${rgb},0.16)`], [1, `rgba(${rgb},0)`]]),
      halo: glow([[0, `rgba(${rgb},0.6)`], [0.35, `rgba(${rgb},0.2)`], [1, `rgba(${rgb},0)`]]),
    }));
    const white = glow([[0, "rgba(255,255,255,1)"], [0.22, "rgba(225,245,255,0.8)"], [0.55, "rgba(120,195,255,0.22)"], [1, "rgba(80,160,255,0)"]]);
    const stamp = (img: HTMLCanvasElement, x: number, y: number, r: number, alpha: number) => {
      if (alpha <= 0.003) return;
      c.globalAlpha = Math.min(1, alpha);
      c.drawImage(img, x - r, y - r, r * 2, r * 2);
    };

    let frame = 0;
    const began = performance.now();
    const draw = (now: number) => {
      const ms = now - began;
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = "lighter";
      const after = Math.max(0, (ms - MEET_MS) / 420);

      LIGHTS.forEach((light, i) => {
        const { core, halo } = sprites[i];
        for (let k = TRAIL; k >= 0; k--) {
          const t = (ms - light.delay - k * TRAIL_STEP_MS) / (MEET_MS - light.delay);
          if (t <= 0) continue;
          const p = firefly(t, light.start, 1.9, light.tilt);
          const head = 1 - k / (TRAIL + 1);
          const near = 1 + 0.35 * p.depth;
          // Fades in from nothing, flickers a little like a real firefly, fades out into the flash.
          const alive = Math.min(1, t * 5) * Math.max(0, 1 - after) * (0.9 + 0.1 * Math.sin(ms / 70 + i * 2));
          const [x, y] = [cx + p.x * radius, cy + p.y * radius];
          if (k === 0) stamp(halo, x, y, (46 + 40 * Math.min(1, t)) * near, 0.95 * alive);
          stamp(k === 0 ? core : halo, x, y, (k === 0 ? 17 : 15 * head + 2) * near, (k === 0 ? 1 : 0.34 * head ** 1.6) * alive);
        }
      });

      // Builds as the lights close in, peaks when they meet, then lets go slowly.
      const f = (ms - MEET_MS) / 1000;
      const flash = f < 0 ? Math.max(0, 1 + f / 0.4) ** 3 : Math.max(0, 1 - f / 1.1) ** 2;
      stamp(white, cx, cy, 70 + 190 * Math.max(0, Math.min(1, (f + 0.4) / 0.9)), flash);

      if (f < 1.1) frame = requestAnimationFrame(draw);
      else c.clearRect(0, 0, W, H);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}

const Skip = ({ label = "Skip", onSkip }: { label?: string; onSkip: () => void }) => (
  <button
    className="absolute bottom-5 right-5 z-10 rounded px-4 py-2.5 text-[13px] text-white/75 hover:text-white"
    onClick={(e) => {
      e.stopPropagation();
      onSkip();
    }}
  >
    {label} <span aria-hidden="true">›</span>
  </button>
);

function PowerOn() {
  const powerOn = (phase: Phase) => {
    // Sound has to start inside this click. A full boot only cues it, for the Welcome screen.
    if (phase === "desktop") soundManager.play("startup");
    else soundManager.cue("startup");
    preloadApps();
    useSystemStore.getState().setPhase(phase);
  };
  return (
    <div className="on-dark absolute inset-0 grid place-items-center bg-black text-white" onClick={() => powerOn("starting")}>
      <div className="flex flex-col items-center gap-7 px-6 text-center">
        <button
          autoFocus
          aria-label="Start Windows"
          className="group grid size-24 place-items-center rounded-full border border-white/15 bg-[radial-gradient(circle_at_50%_20%,#3b4148,#101214_65%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_0_6px_#0a0b0c,0_0_46px_rgba(70,170,255,0.3)] transition-[transform,box-shadow] duration-150 ease-out hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_0_6px_#0a0b0c,0_0_70px_rgba(90,190,255,0.7)] active:scale-[0.97]"
        >
          <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="#9edcff" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 3v9M7 6.200a8 8 0 1 0 10 0" />
          </svg>
        </button>
        <div>
          <h1 className="text-[19px] font-light">{portfolio.name}</h1>
          <p className="mt-1.5 text-[13px] text-white/70">Press Power, or click anywhere, to start Windows</p>
        </div>
      </div>
      <Skip label="Skip to desktop" onSkip={() => powerOn("desktop")} />
    </div>
  );
}

/** Release is a no-op if the logo already played the chime. Handle early skips too. */
function finishBoot(next: Phase) {
  soundManager.release();
  useSystemStore.getState().setPhase(next);
}

function Starting() {
  const reduced = useReducedMotion();
  const flagAt = reduced ? 0.1 : MEET_MS / 1000 - 0.05;
  useEffect(() => {
    const chime = setTimeout(() => soundManager.release(), reduced ? 100 : MEET_MS);
    const id = setTimeout(() => finishBoot("welcome"), reduced ? 1200 : BOOT_MS);
    return () => { clearTimeout(chime); clearTimeout(id); };
  }, [reduced]);

  return (
    <div className="on-dark absolute inset-0 overflow-hidden bg-black text-white">
      <motion.div
        className="absolute left-1/2 top-[42%]"
        style={{ width: FLAG, height: FLAG, marginLeft: -FLAG / 2, marginTop: -FLAG / 2 }}
        initial={{ opacity: 0, scale: reduced ? 1 : 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: flagAt, duration: 0.9, ease: EASE_OUT, opacity: { delay: flagAt, duration: 0.3 } }}
      >
        <div className="flag-aura absolute -inset-24" />
        <Flag size={FLAG} className="relative" />
        {/* A brighter copy fades in and out on top, so the panes seem lit from inside. */}
        <Flag size={FLAG} className="flag-lit absolute inset-0" />
      </motion.div>
      {!reduced && <Lights />}
      <motion.p
        className="absolute inset-x-0 top-[68%] text-center text-[22px] font-light text-[#f0f0f0]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        role="status"
      >
        Starting Windows
      </motion.p>
      <p className="absolute inset-x-0 bottom-7 text-center text-[12px] text-[#9a9a9a]">© {portfolio.name}</p>
      <Skip onSkip={() => finishBoot("desktop")} />
    </div>
  );
}

/** The blue screen shared by "Welcome" and "Shutting down". */
function BlueScreen({ message, ms, onDone, user }: { message: string; ms: number; onDone: () => void; user?: boolean }) {
  useEffect(() => {
    const id = setTimeout(onDone, ms);
    return () => clearTimeout(id);
    // The timer belongs to this screen, not to the identity of onDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms]);

  return (
    <motion.div
      className="on-dark busy absolute inset-0 grid place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#3f9fd6,#1c66a8_45%,#0a3468_85%)] text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full opacity-40" aria-hidden="true">
        <g fill="none" stroke="#bfeaff">
          <path d="M-50 700C350 480 700 860 1100 520s420-260 560-250" strokeWidth="2" opacity=".6" />
          <path d="M-50 730C350 510 700 890 1100 550s420-260 560-250" strokeWidth="26" opacity=".15" />
          <path d="M-50 260C400 420 700 60 1050 240s420 220 600 150" strokeWidth="2" opacity=".4" />
        </g>
      </svg>
      <div className="relative flex flex-col items-center gap-5">
        {user && (
          <>
            <Avatar size={128} />
            <p className="text-[22px] [text-shadow:0_1px_4px_rgba(0,0,0,0.5)]">{portfolio.name}</p>
          </>
        )}
        <p className="flex items-center gap-3 text-[18px] [text-shadow:0_1px_3px_rgba(0,0,0,0.5)]" role="status">
          <Ring size={26} /> {message}
        </p>
      </div>
      <p className="absolute bottom-8 flex items-center gap-2 text-[20px] font-light">
        <Flag size={30} /> Portfolio<span className="-ml-0.5 font-semibold">7</span>
      </p>
    </motion.div>
  );
}

export function BootSequence({ phase }: { phase: Phase }) {
  const restarting = useSystemStore((s) => s.restarting);
  const setPhase = useSystemStore((s) => s.setPhase);

  useEffect(() => {
    if (phase !== "starting" && phase !== "welcome") return;
    const skip = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (phase === "starting") finishBoot("desktop");
      else setPhase("desktop");
    };
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [phase, setPhase]);

  if (phase === "off") return <PowerOn />;
  if (phase === "starting") return <Starting />;
  if (phase === "welcome") return <BlueScreen key="welcome" user message="Welcome" ms={2600} onDone={() => setPhase("desktop")} />;
  if (phase === "shutdown")
    return <BlueScreen key="bye" message={restarting ? "Restarting..." : "Shutting down..."} ms={2000} onDone={() => setPhase(restarting ? "starting" : "off")} />;
  return null;
}
