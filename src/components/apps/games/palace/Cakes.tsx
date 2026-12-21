"use client";

import { useCheckpoint, useRound } from "../useRound";

import { useState } from "react";
import { recipe, workingCake, undoIngredient, BAKERY, BAKES, bakeryResult, bakeryScore, onBelt, openBakery, runBelt, ship, SHIP, showing, stationOf, STATIONS, applyStation, type Station } from "@/lib/games/palace";
import { newSeed } from "@/lib/games/random";
import { soundManager } from "@/lib/soundManager";
import { GameOver, GameShell } from "../GameShell";
import type { ModeProps } from "../PurplePalace";
import { Sprite } from "../Sprite";
import { CakeArt, describe, UseArt } from "./art";

const NAMES: Record<Station, string> = { pan: "Pan", batter: "Batter", filling: "Filling", icing: "Icing", topping: "Topping", finish: "Finish" };
export function Cakes({ windowId, level, commands, settings, onHome, onWin, next }: ModeProps) {
  const [g, setG] = useRound(`palace/Cakes-${level}`, () => ({ id: 0, b: openBakery(level, newSeed()) }));
  const [verdict, setVerdict] = useState<{ n: number; good: boolean } | null>(null);
  const { b } = g;
  const rules = BAKES[level];
  const result = bakeryResult(b);
  useCheckpoint(`palace/Cakes-${level}`, result ? null : g);

  const restart = () => {
    setVerdict(null);
    setG((x) => ({ id: x.id + 1, b: openBakery(level, newSeed()) }));
  };
  const run = (step: 1 | -1) => {
    const next = runBelt(b, step);
    if (next === b || result) return;
    setVerdict(null);
    soundManager.play("conveyor");
    setG({ ...g, b: next });
  };
  const work = (station: Station, n: number) => {
    const next = applyStation(b, station, n);
    if (!next || result) return;
    setVerdict(null);
    if (next.belt !== b.belt) soundManager.play("conveyor");
    soundManager.play(station === "icing" ? "frost" : station === "pan" ? "ivory" : "bubble");
    setG({ ...g, b: next });
  };
  const send = () => {
    const next = ship(b);
    if (!next || result) return;
    const good = next.good > b.good;
    soundManager.play(good ? "ding" : "close");
    setVerdict({ n: b.shipped, good });
    setG({ ...g, b: next });
  };

  const undo = () => {
    if (result) return;
    setVerdict(null);
    soundManager.play("click");
    setG({ ...g, b: undoIngredient(b) });
  };
  const cakes = onBelt(b);
  const oldest = stationOf(b, b.shipped);
  const order = b.orders[b.shipped];
  const expected = order ? recipe(order) : [];
  const actual = order ? recipe(workingCake(b, b.shipped)) : [];
  const wrong = actual.findIndex((part, i) => part.station !== expected[i]?.station || part.option !== expected[i]?.option);
  const correction = wrong >= 0 ? expected[wrong] : undefined;
  const editable = correction?.station === "icing" || correction?.station === "topping";
  const step = editable ? correction : expected[actual.length];
  const target = step ? STATIONS.indexOf(step.station) : SHIP;
  const direction = target < oldest ? "◀ " : target > oldest ? "▶ " : "";
  const hint = wrong >= 0 && !editable ? "Recipe mismatch. Undo the last ingredient to correct it."
    : direction + (step ? NAMES[step.station] + " · " + BAKERY[step.station][step.option] : "Ship the cake");
  return (
    <GameShell
      game="palace"
      windowId={windowId}
      table="url(/games/factory.webp) center / 100% 100%, #f7b5d0"
      commands={[...commands(restart), { label: "Undo ingredient", keys: "Ctrl+Z", menuOnly: true, run: undo, disabled: !actual.length || !!result }, { label: "Belt back", keys: "ArrowLeft", menuOnly: true, run: () => run(-1), disabled: oldest <= 0 }, { label: "Belt on", keys: "ArrowRight", menuOnly: true, run: () => run(1), disabled: oldest >= SHIP }]}
      settings={settings}
      help={["Each screen shows an order. Run the belt with the arrow buttons or the arrow keys, and use each station to build exactly that cake.", "Skip filling on one-layer cakes. After each filling, go back to Batter for another sponge. Click icing or a topping to move a ready cake to that station. Choose another flavour or decoration to replace it. Ctrl+Z removes the last ingredient on the first order. Some cakes have no icing, or nothing on top.", "Run the finished cake into the box and ship it. Get too many orders wrong and the shop closes."]}
      readouts={[`Cakes: ${b.good} of ${rules.orders}`, `Mistakes: ${b.bad} of ${rules.mistakes}`, `Score: ${bakeryScore(b)}`]}
    >
      <div className="factory scroll flex h-full flex-col justify-between gap-2 p-2 text-ink [text-shadow:none] md:p-3">
        <div className="flex min-h-16 flex-1 items-start justify-start gap-2 md:gap-4">
          {showing(b).map((k, i) => (
            <figure key={k} data-order={k} title={describe(b.orders[k])} role="img" aria-label={`Order ${k + 1}: ${describe(b.orders[k])}`} className={`tv flex h-full max-h-36 min-w-0 flex-col items-center p-1.5 ${i ? "flex-[0.700]" : "flex-1"} max-w-[16%]`}>
              <CakeArt cake={b.orders[k]} className="min-h-0 w-full flex-1" />
              <figcaption className="text-[11px] text-white">Order {k + 1}</figcaption>
            </figure>
          ))}
        </div>
        <div className="order-guide">
          <span role="status">{verdict ? (verdict.good ? "Perfect! " : "Wrong order. ") : ""}{hint}</span>
          <button className="btn" disabled={!actual.length || !!result} onClick={undo}>Undo</button>
        </div>
        <div className="flex shrink-0 flex-col">
          <div className="grid grid-cols-7 gap-1">
            {STATIONS.map((station) => {
              const here = cakes.some((k) => stationOf(b, k) === STATIONS.indexOf(station));
              return (
                <div key={station} role="group" aria-label={NAMES[station]} className="machine flex flex-col items-center gap-1 p-1" data-on={here}>
                  <span className="text-[11px] font-bold md:text-[12px]">{NAMES[station]}</span>
                  {BAKERY[station].map((label, n) => (
                    <button key={label} data-use={`${station}-${n}`} data-needed={(wrong < 0 || editable) && (oldest === target || station === "icing" || station === "topping") && step?.station === station && step.option === n} title={label} aria-label={`${NAMES[station]}: ${label.toLowerCase()}`} disabled={!applyStation(b, station, n) || !!result} className="machine-button" onClick={() => work(station, n)}><UseArt station={station} n={n} /></button>
                  ))}
                </div>
              );
            })}
            <div className="machine flex flex-col items-center gap-1 p-1" data-on={oldest === SHIP}>
              <span className="text-[11px] font-bold md:text-[12px]">Box</span>
              <Sprite sheet="use" name="box" className="min-h-0 w-full max-w-24 flex-1" />
              <button data-ship className="btn btn-default !min-w-0 w-full !px-1 max-md:min-h-11" disabled={oldest !== SHIP || !!result} onClick={send}>Ship</button>
            </div>
          </div>
          <div className="relative order-first mb-1 h-24 md:h-28">
            <div className="belt absolute inset-x-0 bottom-0 h-12" style={{ backgroundPositionX: `${b.belt * 64}px` }} />
            {cakes.map((k) => <div key={`${g.id}-${k}`} data-cake={k} title={b.cakes[k].pan === null ? "Empty plate" : describe(b.cakes[k])} className="absolute bottom-4 w-[14.280%] transition-[left] duration-300 ease-out" style={{ left: `${(stationOf(b, k) / (SHIP + 1)) * 100}%` }}><CakeArt cake={b.cakes[k]} className="mx-auto w-full max-h-28" />{b.cakes[k].pan === null && <span className="absolute inset-x-0 bottom-2 mx-auto h-2 w-3/5 rounded-full bg-black/25" />}</div>)}
          </div>
          <div className="mt-1 flex justify-center gap-3">
            <button aria-label="Run the belt back" className="nav-orb !size-11" disabled={oldest <= 0 || !!result} onClick={() => run(-1)}><svg viewBox="0 0 16 16" className="size-5" fill="currentColor" aria-hidden="true"><path d="M11 2v12L3 8z" /></svg></button>
            <button aria-label="Run the belt on" className="nav-orb !size-11" disabled={oldest >= SHIP || !!result} onClick={() => run(1)}><svg viewBox="0 0 16 16" className="size-5" fill="currentColor" aria-hidden="true"><path d="M5 2v12l8-6z" /></svg></button>
          </div>
        </div>
      </div>
      {result && (
        <GameOver onWin={onWin} key={g.id} game="palace" score={bakeryScore(b)} won={result === "won"} title={result === "won" ? "Every order filled!" : "The shop is closed"} actions={[...(result === "won" && next ? [next] : []), { label: "Play again", run: restart }, { label: "Back to town", run: onHome }]}>
          <p>You sent out {b.good} perfect {b.good === 1 ? "cake" : "cakes"} and scored {bakeryScore(b)}.</p>
        </GameOver>
      )}
    </GameShell>
  );
}
