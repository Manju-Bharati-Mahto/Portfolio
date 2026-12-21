"use client";

import { timedScore } from "@/lib/games/klondike";
import { useCheckpoint, useRound } from "./useRound";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { bestTarget, canFinish, findHint, last, RANKS, SUIT_NAMES, type Card, type CardRules, type CardState, type Hint } from "@/lib/games/cards";
import { newSeed } from "@/lib/games/random";
import type { Size } from "@/lib/geometry";
import { soundManager } from "@/lib/soundManager";
import { useSize } from "@/lib/useSize";
import type { GameId } from "@/config/games";
import { CardFace } from "./CardFace";
import { GameOver, GameShell, clock, setting, useIsActive, useSeconds } from "./GameShell";
import { WinCascade } from "./WinCascade";

export interface PatienceSetup {
  game: GameId;
  rules: CardRules;
  columns: number;
  /** Which column each top-row pile sits in. Fractions overlap piles. */
  top: Record<string, number>;
  options?: { label: string; start: number; choices: { value: number; label: string }[] };
  help: string[];
}

interface Game {
  seed: number;
  state: CardState;
  past: CardState[];
  /** Cards that just moved are drawn above the rest while they travel. */
  moved: ReadonlySet<number>;
  /** Card ids in the order they were dealt. Elements keep this order, because moving one in the page would cut its glide short. */
  order: number[];
}

function start(rules: CardRules, seed: number, option: number): Game {
  const state = rules.deal(seed, option);
  return { seed, state, past: [], moved: new Set(), order: Object.keys(state.piles).sort().flatMap((id) => state.piles[id].map((c) => c.id)) };
}

/** Which cards changed pile or turned over between two states. */
function changed(a: CardState, b: CardState): ReadonlySet<number> {
  const was = new Map<number, string>();
  for (const [id, pile] of Object.entries(a.piles)) for (const c of pile) was.set(c.id, id + c.up);
  const out = new Set<number>();
  for (const [id, pile] of Object.entries(b.piles)) for (const c of pile) if (was.get(c.id) !== id + c.up) out.add(c.id);
  return out;
}

interface Place {
  x: number;
  y: number;
}

/** Works out where every card goes. Long columns are squeezed so that they always fit. */
function arrange(setup: PatienceSetup, s: CardState, { w, h }: Size) {
  const n = setup.columns;
  const classic = setup.game === "solitaire";
  const cw = classic ? Math.min(w / 11, h * .15) : Math.min((w - 12) / (n * 1.09), h * 0.205, 118);
  const ch = cw * 1.4;
  const step = Math.min((w - 12) / n, cw * (classic ? 1.48 : 1.28));
  const left = (w - step * n + (step - cw)) / 2;
  const tableY = classic ? ch + h * .10 : ch + Math.max(14, h * 0.03);
  const spots: Record<string, Place> = {};
  const places = new Map<number, Place>();
  for (const [id, pile] of Object.entries(s.piles)) {
    const tableau = id[0] === "t";
    const spot = { x: left + step * (tableau ? Number(id.slice(1)) : setup.top[id]), y: tableau ? tableY : classic ? h * .04 : 8 };
    spots[id] = spot;
    const gaps = pile.map((c) => (c.up ? cw * 0.36 : cw * (classic ? .08 : .14)));
    const total = gaps.slice(0, -1).reduce((a, b) => a + b, 0);
    const squeeze = tableau && total ? Math.min(1, (h - tableY - ch - 8) / total) : 1;
    let y = spot.y;
    const fan = id === "w" && s.option === 3 ? Math.max(0, pile.length - 3) : pile.length;
    pile.forEach((c, i) => {
      places.set(c.id, { x: spot.x + Math.max(0, i - fan) * cw * 0.3, y });
      if (tableau) y += gaps[i] * squeeze;
    });
  }
  return { cw, ch, spots, places };
}

/** The card table: one component plays Solitaire, Spider and FreeCell from their rules alone. */
export function Patience({ setup, windowId }: { setup: PatienceSetup; windowId: string }) {
  const { rules, game: id, options } = setup;
  const [game, setGame, elapsed] = useRound(id, () => start(rules, newSeed(), options?.start ?? 0));
  const [hint, setHint] = useState<Hint | "draw" | "none" | null>(null);
  const [celebrated, setCelebrated] = useState(false);
  const [table, size] = useSize<HTMLDivElement>();
  const active = useIsActive(windowId);
  const drag = useRef<{ from: string; index: number; x: number; y: number; moved: boolean; els: HTMLElement[] } | null>(null);

  const { state, past } = game;
  const option = state.option;
  const won = rules.won(state);
  const seconds = useSeconds(game.seed, active && !won && past.length > 0, elapsed);
  useCheckpoint(id, won ? null : game, seconds);
  const score = id === "solitaire" ? timedScore(state.score, seconds, won) : state.score;
  const finishing = !won && past.length > 0 && canFinish(rules, state);

  const commit = (next: CardState) => {
    if (next === state) return;
    soundManager.play("card");
    setHint(null);
    setGame((g) => ({ ...g, state: next, past: [...g.past.slice(-99), g.state], moved: changed(g.state, next) }));
  };
  const undo = () => {
    const before = past[past.length - 1];
    if (!before || won) return;
    soundManager.play("card");
    setHint(null);
    setGame((g) => ({ ...g, state: before, past: g.past.slice(0, -1), moved: changed(g.state, before) }));
  };
  const deal = (seed: number, opt = option) => {
    soundManager.play("card");
    setHint(null);
    setCelebrated(false);
    setGame(start(rules, seed, opt));
  };
  const send = (from: string, index: number) => {
    const to = bestTarget(rules, state, from, index);
    if (to) commit(rules.move(state, from, index, to));
  };
  const draw = () => rules.draw && commit(rules.draw(state));

  // Once every card is in order the rest plays itself.
  useEffect(() => {
    if (!finishing) return;
    const next = findHint(rules, state, true);
    if (!next) return;
    const timer = setTimeout(() => {
      const after = rules.move(state, next.from, next.index, next.to);
      soundManager.play("card");
      setGame((g) => (g.state === state ? { ...g, state: after, past: [...g.past, state], moved: changed(state, after) } : g));
    }, 90);
    return () => clearTimeout(timer);
  }, [finishing, rules, state, setGame]);

  const onPointerDown = (e: ReactPointerEvent, from: string, index: number) => {
    if (e.button !== 0 || !e.isPrimary || !rules.canPick(state, from, index)) return;
    const els = state.piles[from].slice(index).map((c) => table.current?.querySelector<HTMLElement>(`[data-card="${c.id}"]`)).filter((el) => !!el);
    drag.current = { from, index, x: e.clientX, y: e.clientY, moved: false, els };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    d.moved = true;
    // Straight to the DOM: a drag should not re-render the table sixty times a second.
    for (const el of d.els) {
      el.dataset.drag = "true";
      el.style.setProperty("--dx", `${dx}px`);
      el.style.setProperty("--dy", `${dy}px`);
    }
  };
  const drop = (e: ReactPointerEvent, cancelled = false) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    for (const el of d.els) {
      delete el.dataset.drag;
      el.style.removeProperty("--dx");
      el.style.removeProperty("--dy");
    }
    if (cancelled || !view) return;
    if (!d.moved) {
      if (e.pointerType !== "mouse") send(d.from, d.index);
      return;
    }
    // Of the legal piles the card overlaps, take the one it covers most.
    const grabbed = view.places.get(state.piles[d.from][d.index].id)!;
    const x = grabbed.x + e.clientX - d.x;
    const y = grabbed.y + e.clientY - d.y;
    let best: { to: string; area: number } | null = null;
    for (const [to, spot] of Object.entries(view.spots)) {
      const top = last(state.piles[to]);
      const at = (top && view.places.get(top.id)) || spot;
      const area = Math.max(0, view.cw - Math.abs(x - at.x)) * Math.max(0, view.ch * 1.3 - Math.abs(y - at.y));
      if (area > (best?.area ?? 0) && rules.canDrop(state, d.from, d.index, to)) best = { to, area };
    }
    if (best) commit(rules.move(state, d.from, d.index, best.to));
  };

  const view = size && arrange(setup, state, size);
  const hinted = hint && typeof hint === "object" ? state.piles[hint.from].slice(hint.index).map((c) => c.id) : [];
  const cellFree = Object.entries(state.piles).some(([p, cards]) => p[0] === "c" && !cards.length);
  const note = hint === "none" ? (cellFree ? "Nothing obvious. Try parking a card in a free cell." : "No useful moves left. Try Undo or a new game.") : hint === "draw" ? "Try turning over the next card." : null;

  const located = new Map(Object.entries(state.piles).flatMap(([pile, cards]) => cards.map((c, i) => [c.id, { pile, cards, c, i }] as const)));
  const describe = (c: Card) => (c.up ? `${RANKS[c.rank]} of ${SUIT_NAMES[c.suit]}` : "Face-down card");

  return (
    <GameShell
      game={id}
      windowId={windowId}
      help={[...setup.help, "Drag cards with the mouse, or double-click one to send it where it fits best. On a phone, just tap it."]}
      table={id === "spider"
        ? "radial-gradient(ellipse at 50% 30%, #369989, #115950 68%, #06342d)"
        : id === "freecell"
          ? "radial-gradient(ellipse at 50% 35%, #499964, #16613d 68%, #05361f)"
          : "radial-gradient(ellipse at 50% 30%, #078937, #006428 65%, #003d1b)"}
      commands={[
        { label: "New game", keys: "F2", run: () => deal(newSeed()) },
        { label: "Restart this game", run: () => deal(game.seed), disabled: !past.length },
        { label: "Undo", keys: "Ctrl+Z", run: undo, disabled: !past.length || won || finishing },
        { label: "Hint", keys: "H", disabled: won || finishing, run: () => setHint(findHint(rules, state) ?? (rules.draw && rules.draw(state) !== state ? "draw" : "none")) },
      ]}
      settings={options && [setting(options.label, option, options.choices, (v) => { deal(newSeed(), v); })]}
      readouts={[`Time: ${clock(seconds)}`, `Moves: ${state.moves}`, `Score: ${score}`]}
    >
      <div
        ref={table}
        className="absolute inset-1.5"
      >
        {view && (
          <>
            {Object.entries(view.spots).map(([pile, spot]) => (
              <div
                key={pile}
                data-pile={pile}
                data-hint={!!hint && typeof hint === "object" && hint.to === pile && !state.piles[pile].length}
                className="card-slot absolute left-0 top-0 rounded-[6%]"
                style={{ width: view.cw, height: view.ch, transform: `translate(${spot.x}px, ${spot.y}px)`, visibility: pile[0] === "f" && id === "spider" ? "hidden" : undefined }}
              />
            ))}
            {rules.draw && (state.piles.s.length > 0 || state.piles.w?.length > 0) && (
              <button
                aria-label={state.piles.s.length ? `Deal, ${state.piles.s.length} cards left` : "Turn the pile over"}
                data-hint={hint === "draw"}
                className="card-slot absolute left-0 top-0 z-[900] grid place-items-center rounded-[6%] !border-transparent !bg-transparent text-white/80"
                style={{ width: view.cw, height: view.ch, transform: `translate(${view.spots.s.x}px, ${view.spots.s.y}px)` }}
                onClick={draw}
              >
                {!state.piles.s.length && <svg viewBox="0 0 24 24" className="w-1/2" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.500-5.400M17 2v5h-5" /></svg>}
              </button>
            )}
            {game.order.map((cardId) => {
              const { pile, cards, c, i } = located.get(cardId)!;
              const at = view.places.get(c.id)!;
              const usable = !won && rules.canPick(state, pile, i);
              const style = { width: view.cw, height: view.ch, "--x": `${at.x}px`, "--y": `${at.y}px`, zIndex: (game.moved.has(c.id) ? 300 : 1) + i } as CSSProperties;
              return (
                <button
                  key={c.id}
                  data-card={c.id}
                  data-up={c.up}
                  data-buried={pile[0] !== "t" && i < cards.length - 3}
                  data-hint={hinted.includes(c.id) || (!!hint && typeof hint === "object" && hint.to === pile && i === cards.length - 1)}
                  aria-label={describe(c)}
                  tabIndex={usable ? 0 : -1}
                  className="card"
                  style={style}
                  onPointerDown={(e) => onPointerDown(e, pile, i)}
                  onPointerMove={onPointerMove}
                  onPointerUp={(e) => drop(e)}
                  onPointerCancel={(e) => drop(e, true)}
                  onDoubleClick={() => send(pile, i)}
                  onClick={(e) => e.detail === 0 && send(pile, i)}
                >
                  {c.up && <CardFace rank={c.rank} suit={c.suit} plain={view.cw < 62} />}
                </button>
              );
            })}
          </>
        )}
        {note && <p role="status" className="absolute inset-x-0 bottom-2 z-[1000] mx-auto w-fit rounded bg-black/65 px-3 py-1 text-white">{note}</p>}
      </div>
      {won && !celebrated && view && <WinCascade width={view.cw} from={["f0", "f1", "f2", "f3"].map((f) => view.spots[f])} onDone={() => setCelebrated(true)} />}
      {won && celebrated && (
        <GameOver game={id} won score={score} title="Congratulations, you won!" actions={[{ label: "Play again", run: () => deal(newSeed()) }]}>
          <p>Score {score}, in {state.moves} moves and {clock(seconds)}.</p>
        </GameOver>
      )}
    </GameShell>
  );
}
