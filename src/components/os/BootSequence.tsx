"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { portfolio } from "@/config/portfolio.data";
import { orb } from "@/lib/geometry";
import { preloadApps } from "@/config/apps.registry";
import { soundManager } from "@/lib/soundManager";
import { useSystemStore, type Phase } from "@/store/useSystemStore";
import { Avatar } from "./Avatar";
import { Flag, Ring } from "./Icons";

const SWIRL_MS = 2300;

/** Where each orb lands: the middle of its pane, in units of the flag's size. */
const ORBS = [
  { rgb: "255,84,36", pane: [-0.2, -0.21], start: Math.PI * 1.25 },
  { rgb: "140,214,40", pane: [0.23, -0.17], start: Math.PI * 1.75 },
  { rgb: "52,164,255", pane: [-0.26, 0.17], start: Math.PI * 0.75 },
  { rgb: "255,204,40", pane: [0.18, 0.21], start: Math.PI * 0.25 },
] as const;

const TRAIL = 22;

/** Draws the four orbs. Every frame is a pure function of time, so nothing can drift. */
function Orbs({ size }: { size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { innerWidth: W, innerHeight: H } = window;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    c.scale(dpr, dpr);
    const radius = Math.min(W, H) * 0.52;

    // One glow sprite per colour: drawing an image is far cheaper than a gradient.
    const sprites = ORBS.map(({ rgb }) => {
      const s = document.createElement("canvas");
      s.width = s.height = 128;
      const g = s.getContext("2d")!;
      const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      fill.addColorStop(0, "rgba(255,255,255,1)");
      fill.addColorStop(0.12, `rgba(${rgb},0.95)`);
      fill.addColorStop(0.4, `rgba(${rgb},0.28)`);
      fill.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = fill;
      g.fillRect(0, 0, 128, 128);
      return s;
    });

    let frame = 0;
    const began = performance.now();
    const draw = (now: number) => {
      const t = (now - began) / SWIRL_MS;
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = "lighter";
      const fadeOut = Math.max(0, 1 - Math.max(0, t - 1) * 2.6);
      ORBS.forEach((o, i) => {
        for (let k = TRAIL; k >= 0; k--) {
          const at = t - k * 0.011;
          if (at < 0) continue;
          const p = orb(at, o.start, 1.35);
          const cx = W / 2 + o.pane[0] * size + p.x * radius;
          const cy = H * 0.42 + o.pane[1] * size + p.y * radius;
          const head = 1 - k / (TRAIL + 1);
          const r = (26 + 44 * Math.min(1, Math.max(0, at))) * (0.35 + 0.65 * head);
          c.globalAlpha = Math.min(1, at * 6) * head ** 2 * fadeOut * (k ? 0.5 : 1);
          c.drawImage(sprites[i], cx - r, cy - r, r * 2, r * 2);
        }
      });
      if (fadeOut > 0) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [size]);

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
  // The chime must start inside this click: browsers only allow sound from a real gesture.
  const powerOn = (phase: Phase) => {
    soundManager.play("startup");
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

function Starting() {
  const reduced = useReducedMotion();
  const flagAt = reduced ? 0.1 : SWIRL_MS / 1000 - 0.25;
  useEffect(() => {
    const id = setTimeout(() => useSystemStore.getState().setPhase("welcome"), reduced ? 1200 : 4600);
    return () => clearTimeout(id);
  }, [reduced]);

  return (
    <div className="on-dark absolute inset-0 bg-black text-white">
      {!reduced && <Orbs size={110} />}
      <motion.div
        className="absolute left-1/2 top-[42%] -ml-[55px] -mt-[55px]"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: flagAt, duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="flag-pulse absolute -inset-16 rounded-full bg-[radial-gradient(circle,rgba(150,220,255,0.55),rgba(80,160,255,0.16)_45%,transparent_70%)]" />
        <Flag size={110} className="relative" />
      </motion.div>
      <motion.p
        className="absolute inset-x-0 top-[66%] text-center text-[21px] font-light"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        role="status"
      >
        Starting Windows
      </motion.p>
      <Skip onSkip={() => useSystemStore.getState().setPhase("desktop")} />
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
    const skip = (e: KeyboardEvent) => e.key === "Escape" && setPhase("desktop");
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [phase, setPhase]);

  if (phase === "off") return <PowerOn />;
  if (phase === "starting") return <Starting />;
  if (phase === "welcome") return <BlueScreen key="welcome" user message="Welcome" ms={1900} onDone={() => setPhase("desktop")} />;
  if (phase === "shutdown")
    return <BlueScreen key="bye" message={restarting ? "Restarting..." : "Shutting down..."} ms={2000} onDone={() => setPhase(restarting ? "starting" : "off")} />;
  return null;
}
