"use client";

import { useState } from "react";
import { PALACE_LEVELS, type PalaceLevel } from "@/lib/games/palace";
import { soundManager } from "@/lib/soundManager";
import type { Mode } from "../PurplePalace";
import { GameShell, type Command, type Setting } from "../GameShell";

/** x, y, width and height of each building on the 860 x 540 picture. */
const PLACES: { id: Mode; name: string; hint: string; box: [number, number, number, number] }[] = [
  { id: "pairs", name: "Pairs", hint: "Match the pictures at the schoolhouse", box: [31, 119, 179, 202] },
  { id: "dress", name: "Dress-Up", hint: "Guess the secret outfit at the shop", box: [539, 162, 304, 234] },
  { id: "cakes", name: "Cake Shop", hint: "Fill the orders at the bakery", box: [211, 197, 269, 206] },
];

interface Props {
  windowId: string;
  level: PalaceLevel;
  commands: Command[];
  settings: Setting[];
  onGo: (m: Mode) => void;
  onExit: () => void;
}

/** The front door: a little town with a game in each building. */
export function Town({ windowId, level, commands, settings, onGo, onExit }: Props) {
  const [hot, setHot] = useState<Mode | null>(null);
  const pct = ([x, y, w, h]: number[]) => ({ left: `${x / 8.6}%`, top: `${y / 5.4}%`, width: `${w / 8.6}%`, height: `${h / 5.4}%` });
  return (
    <GameShell game="palace" windowId={windowId} table="linear-gradient(rgb(90 40 140 / 0.45), rgb(20 60 20 / 0.45)), url(/games/hills.png) center / cover" commands={commands} settings={settings} help={["Choose a building to play the game inside it.", "Pairs: find matching pictures. Cake Shop: bake what each customer ordered. Dress-Up: work out a secret outfit."]} readouts={[PLACES.find((p) => p.id === hot)?.hint ?? "Choose a building", PALACE_LEVELS[level]]}>
      <div className="grid h-full place-items-center [container-type:size]">
        <div className="town relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- one local picture, already the right size */}
          <img src="/games/hills.png" alt="" draggable={false} className="absolute inset-0 h-full w-full shadow-[0_0_40px_rgba(40,10,70,0.5)]" />
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 860 540" preserveAspectRatio="none">
            <text x="430" y="117" textAnchor="middle" fontSize="46" fill="#2877da" style={{ filter: "drop-shadow(2px 3px 1px #7f456899)" }}>PURBLE PLACE</text>
          </svg>
          {PLACES.map((p) => (
            <button key={p.id} data-place={p.id} aria-label={`${p.name}: ${p.hint}`} className="town-door absolute cursor-pointer rounded-xl" title={p.name} style={pct(p.box)} onPointerEnter={() => setHot(p.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(p.id)} onBlur={() => setHot(null)} onClick={() => { soundManager.play("bubble"); onGo(p.id); }} />
          ))}
          <button aria-label="Exit" title="Exit" className="absolute bottom-[5%] left-[1%] h-[19%] w-[11%] cursor-pointer hover:brightness-125 active:scale-95" onClick={onExit}>
            <svg viewBox="0 0 100 110" className="h-full w-full drop-shadow-lg" aria-hidden="true">
              <path d="M21 25L76 85M72 16L23 92" stroke="#830b09" strokeWidth="29" strokeLinecap="round"/>
              <path d="M21 21L76 81M72 12L23 88" stroke="#ed2520" strokeWidth="24" strokeLinecap="round"/>
              <path d="M16 16L36 37M68 7L55 28" stroke="#ff9480" strokeWidth="6" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>
    </GameShell>
  );
}
