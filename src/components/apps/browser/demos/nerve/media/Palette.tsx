"use client";

import { useEffect, useRef, useState } from "react";
import { delivStatus, equipStatus, projStatus, type NavEntry } from "@/lib/demos/nerve-media-config";
import { dtypeOf, equipCategory, projectOf, typeOf, visibleProjects } from "@/lib/demos/nerve-media";
import { DeliverableDrawer } from "./drawers";
import { SubmitReport } from "./forms";
import { k, useM } from "./media-context";
import { creatorNav } from "./pages/creator/nav";
import { Dialog, Mark } from "./ui";

interface Item { group: string; icon: string; title: string; sub: string; run: () => void }
type Act = Record<"task" | "project" | "booking" | "leave" | "kiosk" | "theme" | "keys", () => void>;

export function Palette({ start, items, act, close }: { start: string; items: NavEntry[]; act: Act; close: () => void }) {
  const { d, me, go, drawer, modal, path } = useM();
  const [text, setText] = useState(start);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  useEffect(() => { const before = document.activeElement as HTMLElement | null; input.current?.focus({ preventScroll: true }); return () => { if (before?.isConnected) before.focus({ preventScroll: true }); }; }, []);
  useEffect(() => { list.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }, [at]);
  const q = text.toLowerCase().trim(), has = (s: string) => s.toLowerCase().includes(q);

  const actions = ([
    ["Log a task", "edit", "Create a task log for today", act.task], ["New project", "folder", "Create or propose a project", act.project], ["Book equipment", "camera", "Reserve gear for a date range", act.booking],
    ["Request leave", "umbrella", "Submit a leave request", act.leave], ["Submit today’s report", "upload", "Review and submit accumulated tasks", () => modal(<SubmitReport />, "wide")],
    ["Open kiosk mode", "kiosk", "Equipment kiosk for the cupboard tablet", act.kiosk], ["Toggle dark mode", "moon", "Switch the theme", act.theme], ["Keyboard shortcuts", "help", "Show the shortcuts for your account", act.keys],
  ] as [string, string, string, () => void][]).filter((a) => has(a[0]) || has(a[2])).slice(0, q ? 6 : 5).map(([title, icon, sub, run]): Item => ({ group: "Actions", icon, title, sub, run }));
  const pages = path.startsWith("/media/creator")
    ? creatorNav.flatMap((g) => g.items.map((i) => ({ icon: i.icon, label: i.label, to: `/media/creator/${i.key}`, sub: g.group })))
    : items.map((i) => ({ icon: i.icon, label: i.label, to: `/media/${i.key}`, sub: "Go to page" }));
  const people = me.role === "employee" || me.role === "coordinator" ? [] : d.users;
  const found: Item[] = [
    ...actions,
    ...pages.filter((i) => has(i.label)).slice(0, q ? 5 : 4).map((i) => ({ group: "Navigate", icon: i.icon, title: i.label, sub: i.sub, run: () => go(i.to) })),
    ...(q ? [
      ...visibleProjects(d, me).filter((p) => has(p.name) || has(p.code)).slice(0, 6).map((p) => ({ group: "Projects", icon: typeOf(p.type).icon, title: p.name, sub: `${p.code} · ${projStatus[p.status].l}`, run: () => go(`/media/projects/${p.id}`) })),
      ...d.deliverables.filter((x) => has(x.title) && visibleProjects(d, me).some((p) => p.id === x.project)).slice(0, 6).map((x) => ({ group: "Deliverables", icon: dtypeOf(x.type).icon, title: projectOf(d, x.project)?.name ?? "", sub: `${x.title} · ${delivStatus[x.status].l}`, run: () => drawer(<DeliverableDrawer id={x.id} />) })),
      ...people.filter((u) => has(u.name)).slice(0, 5).map((u) => ({ group: "People", icon: "user", title: u.name, sub: u.job, run: () => go(`/media/team/${u.id}`) })),
      ...d.gear.filter((g) => has(`${g.make} ${g.model} ${g.tag}`)).slice(0, 6).map((g) => ({ group: "Equipment", icon: equipCategory(g.category).icon, title: `${g.make} ${g.model}`, sub: `${g.tag} · ${equipStatus[g.status].l}`, run: () => go(`/media/equipment/${g.tag}`) })),
    ] : []),
  ];
  const on = Math.min(at, Math.max(0, found.length - 1));
  const pick = (i: Item) => { close(); i.run(); };
  return (
    <div className={k("id-palette on")} onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={k("pal")} role="dialog" aria-modal="true" aria-label="Command palette">
        <div className={k("pal-inp")}><span aria-hidden><Mark of="search" /></span>
          <input ref={input} value={text} placeholder="Search or type a command…" aria-label="Search or type a command" role="combobox" aria-expanded aria-controls="mo-pal" aria-activedescendant={found.length ? `mo-pal-${on}` : undefined}
            onChange={(e) => { setText(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (found.length) setAt((on + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length); }
              if (e.key === "Enter" && found[on]) { e.preventDefault(); pick(found[on]); }
            }} /><span className={k("kbd")}>esc</span></div>
        <div ref={list} className={k("pal-list")} id="mo-pal" role="listbox" aria-label="Results">
          {found.map((i, n) => (
            <div key={`${i.group}${i.title}${i.sub}${n}`} style={{ display: "contents" }}>
              {i.group !== found[n - 1]?.group && <div className={k("pal-group")}>{i.group}</div>}
              <button type="button" id={`mo-pal-${n}`} role="option" aria-selected={n === on} tabIndex={-1} className={k(`pal-item ${n === on ? "on" : ""}`)} onMouseEnter={() => setAt(n)} onClick={() => pick(i)}><span className={k("pi")} aria-hidden><Mark of={i.icon} /></span><span className={k("pt")}><b>{i.title}</b><span>{i.sub}</span></span></button>
            </div>
          ))}
          {!found.length && <div className={k("empty")} style={{ padding: 32 }}><p>No matches.</p></div>}
        </div>
        <div className={k("pal-foot")}><span><span className={k("kbd")}>↑↓</span> navigate</span><span><span className={k("kbd")}>↵</span> open</span><span><span className={k("kbd")}>esc</span> close</span></div>
      </div>
    </div>
  );
}

export function Shortcuts({ items }: { items: NavEntry[] }) {
  const part = (title: string, rows: [string, string][]) => (
    <>
      <tr><td colSpan={2} className={k("mut3")} style={{ paddingTop: 14, fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase" }}>{title}</td></tr>
      {rows.map(([key, label]) => <tr key={key}><td style={{ width: 170 }}><span className={k("kbd")}>{key}</span></td><td>{label}</td></tr>)}
    </>
  );
  return (
    <Dialog plain title="Keyboard shortcuts" sub="What is on this list is what your account can actually do, here in Media Ops. Power users never touch the mouse; every action also has a tap alternative for touch and accessibility.">
      <table className={k("matrix")}><tbody>
        {part("General", [["⌘K / Ctrl K", "Command palette"], ["/", "Focus global search"], ["D", "Toggle dark mode"], ["T", "Happening today"], ["?", "This dialog"], ["Esc", "Close drawer / modal / palette"]])}
        {part("Actions", [["L", "Log a task"], ["P", "New project"], ["B", "Book equipment"]])}
        {part("Go to", items.flatMap((i) => (i.letter ? [[`G then ${i.letter.toUpperCase()}`, i.label] as [string, string]] : [])))}
      </tbody></table>
    </Dialog>
  );
}
