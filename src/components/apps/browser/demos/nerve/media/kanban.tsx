"use client";

import { useState, type ReactNode } from "react";
import { Ic } from "./icons";
import { k, useM, type MenuRow } from "./media-context";
import { MenuB, opens } from "./ui";

export interface Column { id: string; head: ReactNode; name: string; limit?: number; what?: string }
interface Props<T> {
  columns: Column[];
  items: T[];
  columnOf: (item: T) => string;
  idOf: (item: T) => number;
  titleOf: (item: T) => string;
  /** Whether this person may move this card at all */
  movable: (item: T) => boolean;
  drop: (item: T, column: string) => void;
  moves: (item: T) => MenuRow[];
  open: (item: T) => void;
  /** The move button is passed in so each board can place it */
  card: (item: T, move: ReactNode) => ReactNode;
}
/** The app's board: drag between columns, or use the ⋯ menu on a card. On a phone one column shows at a time. */
export function Kanban<T>({ columns, items, columnOf, idOf, titleOf, movable, drop, moves, open, card }: Props<T>) {
  const { phone } = useM();
  const [held, setHeld] = useState<number | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [shown, setShown] = useState(() => columns.find((c) => items.some((x) => columnOf(x) === c.id))?.id ?? columns[0].id);
  return (
    <>
      {phone && <div className={k("kb-switch")} role="tablist" aria-label="Columns">{columns.map((c) => <button key={c.id} type="button" role="tab" aria-selected={shown === c.id} className={k(`kbs ${shown === c.id ? "on" : ""}`)} onClick={() => setShown(c.id)}>{c.name} <span className={k("kbs-c")}>{items.filter((x) => columnOf(x) === c.id).length}</span></button>)}</div>}
      <div className={k(`kb ${phone ? "kb-switched" : ""}`)}>
        {columns.filter((c) => !phone || c.id === shown).map((c) => {
          const list = items.filter((x) => columnOf(x) === c.id), says = c.limit ? `${list.length} ${c.what ?? "cards"} — limit ${c.limit}` : undefined;
          return (
            <section key={c.id} className={k(`kb-col ${over === c.id ? "over" : ""}`)} aria-label={`${c.name}, ${list.length}`}
              onDragOver={(e) => { if (held !== null) { e.preventDefault(); if (over !== c.id) setOver(c.id); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}
              onDrop={(e) => { e.preventDefault(); const x = items.find((y) => idOf(y) === held); setOver(null); setHeld(null); if (x && columnOf(x) !== c.id) drop(x, c.id); }}>
              <div className={k("kb-col-head")}><span className={k("kt")}>{c.head}</span><span className={k(`kc ${c.limit && list.length > c.limit ? "wip-over" : ""}`)} title={says} aria-label={says}>{list.length}{c.limit ? `/${c.limit}` : ""}</span></div>
              <div className={k("kb-cards")}>{list.map((x) => {
                const can = movable(x), id = idOf(x);
                return <div key={id} className={k(`kb-card ${held === id ? "dragging" : ""}`)} draggable={can || undefined} onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(id)); e.dataTransfer.effectAllowed = "move"; setHeld(id); }} onDragEnd={() => { setHeld(null); setOver(null); }} {...opens(() => open(x))} aria-label={`Open ${titleOf(x)}`}>
                  {card(x, can ? <MenuB cls="icon-btn kc-move m-only" label={`Move ${titleOf(x)}`} rows={() => moves(x)}><Ic n="dots" /></MenuB> : null)}
                </div>;
              })}</div>
            </section>
          );
        })}
      </div>
    </>
  );
}
