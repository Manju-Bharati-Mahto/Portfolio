"use client";

import { useCheckpoint, useRound } from "./useRound";
import { useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import { advance, PAIRS, BAKES, SHOP, PALACE_LEVELS, type Progress, type PalaceLevel } from "@/lib/games/palace";
import { useWindowStore } from "@/store/useWindowStore";
import { Panel, type Command, type Setting } from "./GameShell";
import { Cakes } from "./palace/Cakes";
import { DressUp } from "./palace/DressUp";
import { Pairs } from "./palace/Pairs";
import { Town } from "./palace/Town";

export type Mode = "pairs" | "cakes" | "dress";
export interface ModeProps {
  windowId: string;
  level: PalaceLevel;
  commands: (restart: () => void) => Command[];
  settings: Setting[];
  onWin: () => void;
  next?: Command;
  onHome: () => void;
}
const GAMES = { pairs: Pairs, cakes: Cakes, dress: DressUp };

export default function PurplePalace({ windowId }: AppProps) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [level, setLevel] = useRound<PalaceLevel>("palace-level", () => 0);
  useCheckpoint("palace-level", level);
  const [progress, setProgress] = useRound<Progress>("palace-progress", () => {
    const highest = (activity: string) => {
      try {
        for (const n of [2, 1] as const)
          if (localStorage.getItem(`portfolio.round.v1.palace/${activity}-${n}`)) return Math.max(n, level) as PalaceLevel;
      } catch { /* Storage is optional. */ }
      return level;
    };
    return { pairs: highest("Pairs"), cakes: highest("Cakes"), dress: highest("DressUp") };
  });
  useCheckpoint("palace-progress", progress);
  const [choosing, choose] = useState<Mode | null>(null);
  const home = () => { setMode(null); choose(null); };
  const labels = { pairs: "Purble Pairs", cakes: "Comfy Cakes", dress: "Purble Shop" };
  const play = (activity: Mode, n: PalaceLevel) => {
    if (n > progress[activity]) return;
    setLevel(n);
    setMode(activity);
    choose(null);
  };
  if (!mode) {
    const visit = (m: Mode): Command => ({ label: labels[m], run: () => choose(m), menuOnly: true });
    return <div className="relative h-full">
      <div className="h-full" inert={!!choosing}>
        <Town windowId={windowId} level={level} settings={[]} commands={[visit("pairs"), visit("cakes"), visit("dress")]} onGo={choose} onExit={() => useWindowStore.getState().close(windowId)} />
      </div>
      {choosing && <Panel title={labels[choosing]} actions={[{ label: "Back to town", run: home }]}>
        <p>Choose a level. Win to unlock the next one.</p>
        {PALACE_LEVELS.map((name, i) => {
          const locked = i > progress[choosing];
          const details = choosing === "pairs" ? `${PAIRS[i].size} × ${PAIRS[i].size} tiles · ${PAIRS[i].boards} board(s)` :
            choosing === "cakes" ? `${BAKES[i].orders} orders · up to ${BAKES[i].layers[1]} layers` :
            `${SHOP[i].items} features · ${SHOP[i].shades} colours`;
          return <button key={name} data-level={i} disabled={locked} onClick={() => play(choosing, i as PalaceLevel)}
            className="block w-full rounded-md border border-[#82b3d9] bg-linear-to-b from-white to-[#d5ebff] px-3 py-2 text-left enabled:hover:to-[#a2d8ff] disabled:grayscale disabled:opacity-60">
            <strong>{name}</strong> {locked && `· Win ${PALACE_LEVELS[i-1]} first`}<br />{details}
          </button>;
        })}
      </Panel>}
    </div>;
  }
  const Game = GAMES[mode];
  const next = level < 2 ? { label: PALACE_LEVELS[level + 1], run: () => play(mode, (level + 1) as PalaceLevel) } : undefined;
  return <Game key={`${mode}-${level}`} windowId={windowId} level={level} settings={[]} onHome={home}
    onWin={() => setProgress(old => advance(old, mode, level))} next={next}
    commands={(restart) => [{ label: "New game", keys: "F2", run: restart }, { label: "Level", run: () => { setMode(null); choose(mode); } }, { label: "Back to town", run: home }]} />;
}
