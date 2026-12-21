"use client";

import { useCheckpoint, useRound } from "../useRound";

import { outfitScore, compare, ITEMS, newLook, SHADES, SHOP, type PalaceLevel } from "@/lib/games/palace";
import { newSeed } from "@/lib/games/random";
import { soundManager } from "@/lib/soundManager";
import { GameOver, GameShell } from "../GameShell";
import type { ModeProps } from "../PurplePalace";
import { Guest, ItemArt, PAINT } from "./art";

const fresh = (level: PalaceLevel, id: number) => ({ id, secret: newLook(level, newSeed()), look: ITEMS[level].map(() => null) as (number | null)[], tries: [] as number[][] });

export function DressUp({ windowId, level, commands, settings, onHome, onWin, next }: ModeProps) {
  const [g, setG] = useRound(`palace/DressUp-${level}`, () => fresh(level, 0));
  const { secret, look, tries } = g;
  const items = ITEMS[level];
  const rules = SHOP[level];
  const latest = tries[tries.length - 1];
  const won = !!latest && compare(latest, secret).exact === items.length;
  const score = outfitScore(level, tries.length, won);
  const over = won || (rules.tries !== null && tries.length >= rules.tries);
  useCheckpoint(`palace/DressUp-${level}`, over ? null : g);
  const ready = !look.includes(null) && !over;
  const restart = () => setG((x) => fresh(level, x.id + 1));
  const wear = (i: number, c: number) => {
    if (over) return;
    soundManager.play("bubble");
    setG({ ...g, look: look.map((v, n) => (n === i ? c : v)) });
  };
  const guess = () => {
    if (!ready) return;
    soundManager.play("card");
    setG({ ...g, tries: [...tries, look as number[]] });
  };
  const outfit = (colors: (number | null)[]) => Object.fromEntries(items.map((f, i) => [f, colors[i]]));

  return (
    <GameShell
      game="palace"
      windowId={windowId}
      table="linear-gradient(#ffcf34, #ffa337 36%, #8ee1f7 37%, #8ee1f7 39%, transparent 40%), repeating-conic-gradient(#764d83 0 25%, #eac9f4 0 50%) 0 0 / 110px 90px"
      commands={commands(restart)}
      settings={settings}
      help={["Someone is hiding behind the curtain. Dress your guest to look exactly the same.", "On the first two levels, each guess tells you which items are right.", "On Advanced you only get numbers: how many are right, and how many colours belong on a different item."]}
      readouts={[rules.tries === null ? `Guesses: ${tries.length}` : `Guesses left: ${rules.tries - tries.length}`, `${items.length} items, ${rules.shades} colours each`, `Available: ${outfitScore(level, tries.length + 1, true)} pts`]}
    >
      <div className="purble-shop">
        <div className="wardrobe flex flex-col justify-center gap-1.5">
          {items.map((f, i) => (
            <fieldset key={f} className="shelf flex items-end gap-1 px-1.5 pt-1">
              <legend className="sr-only">{f}</legend>
              {Array.from({ length: rules.shades }, (_, c) => (
                <button key={c} data-item={`${f}-${c}`} aria-label={`${SHADES[c]} ${f}`} aria-pressed={look[i] === c} className="shelf-item" onClick={() => wear(i, c)}><ItemArt feature={f} shade={c} /></button>
              ))}
            </fieldset>
          ))}
        </div>

        <Guest look={outfit(look)} className="shop-player" />
        <div className="shop-booth" data-revealed={over}>
          <Guest look={over ? outfit(secret) : { hat: 0 }} className="h-full w-full" />
          <div className="curtain absolute inset-0" data-open={over} aria-hidden="true"><i /><i />{!over && <b>?</b>}</div>
        </div>
        <button className="shop-check" aria-label="Check the outfit" title="Check the outfit" disabled={!ready} onClick={guess}>✓</button>
        <div className="shop-clues scroll">
            {!tries.length && <p className="text-[#555]">Choose {items.length} items from the shelves, then check the outfit.</p>}
            <ol className="space-y-1.5" aria-live="polite">
              {tries.slice().reverse().map((t, index) => {
                const n = tries.length - 1 - index;
                const { exact, near } = compare(t, secret);
                return (
                  <li key={n} data-try={n} className="border-b border-hair pb-1.5">
                    <span className="flex gap-1">
                      {t.map((c, i) => {
                        const right = rules.tells === "which" && c === secret[i];
                        return <span key={i} role="img" aria-label={`${SHADES[c]} ${items[i]}${rules.tells === "which" ? (right ? ", right" : ", wrong") : ""}`} className="relative h-8 flex-1 rounded border p-0.5" style={{ borderColor: rules.tells === "which" ? (right ? "#1f8a3a" : "#c9b9a0") : PAINT[c], background: right ? "#dff5d8" : "#fff" }}><ItemArt feature={items[i]} shade={c} />{right && <span className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-[#1f8a3a] text-[10px] text-white" aria-hidden="true">✓</span>}</span>;
                      })}
                    </span>
                    <span>{rules.tells === "which" ? `${exact} of ${items.length} right` : <><b>{exact}</b> right, <b>{near}</b> misplaced</>}</span>
                  </li>
                );
              })}
            </ol>
        </div>
      </div>
      {over && (
        <GameOver onWin={onWin} key={g.id} game="palace" score={score} won={won} title={won ? "A perfect outfit!" : "Out of guesses"} actions={[...(won && next ? [next] : []), { label: "Play again", run: restart }, { label: "Back to town", run: onHome }]}>
          <div className="flex items-center gap-3"><Guest look={outfit(secret)} className="h-28" /><p>{won ? `You got it in ${tries.length} ${tries.length === 1 ? "guess" : "guesses"}.` : `It was ${items.map((o, i) => `${SHADES[secret[i]]} ${o}`).join(", ")}.`}</p></div>
          <p>Score {score}</p>
        </GameOver>
      )}
    </GameShell>
  );
}
