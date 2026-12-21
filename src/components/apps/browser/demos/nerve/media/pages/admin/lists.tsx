"use client";

import { useState } from "react";
import { fmt, plural } from "@/lib/demos/nerve-media";
import { dropRow, iconChoices, saveRow, setRow, slugOf, type ListField, type ListRow, type LookupList } from "@/lib/demos/nerve-media-admin";
import { tagKinds } from "@/lib/demos/nerve-media-casting";
import { k, useM, useTab } from "../../media-context";
import type { MediaData } from "../../store";
import { B, Chip, Confirm, Dialog, Field, MenuB } from "../../ui";
import { ExportForm } from "../../forms";
import { GearPermissions } from "../equipment/forms";

type Values = ListRow["values"];
const name: ListField = { key: "name", label: "Name", need: true };
/** Casting tags, collections and holidays live with the pages that use them, so editing one here shows there straight away. */
const linked = (d: MediaData): LookupList[] => {
  const row = (id: number, used: number, values: Values): ListRow => ({ id, used, values, state: "active", added: "", by: "Nisha Pillai" });
  return [
    { key: "casting_tags", label: "Casting tags", fields: [name, { key: "kind", label: "Kind" }], rows: d.casting.tags.map((t) => row(t.id, d.casting.records.filter((r) => r.tags.includes(t.id)).length, { name: t.name, kind: tagKinds[t.kind] })) },
    { key: "casting_collections", label: "Casting collections", fields: [name, { key: "about", label: "Description", type: "area" }], rows: d.casting.colls.map((t) => row(t.id, d.casting.records.filter((r) => r.colls.includes(t.id)).length, { name: t.name, about: t.about })) },
    { key: "holidays", label: "Holidays", fields: [name, { key: "date", label: "Date", need: true }], rows: d.holidays.map((h, i) => row(i + 1, 0, { name: h.name, date: h.date })) },
  ];
};
const kindKey = (label: string) => (Object.keys(tagKinds) as (keyof typeof tagKinds)[]).find((x) => tagKinds[x] === label) ?? "other";
const write = (d: MediaData, key: string, v: Values, by: string, id?: number): Partial<MediaData> => {
  const text = String(v.name).trim();
  if (key === "casting_tags") { const t = { id: id ?? d.casting.next, name: text, kind: kindKey(String(v.kind)) }; return { casting: { ...d.casting, next: d.casting.next + 1, tags: id ? d.casting.tags.map((x) => (x.id === id ? t : x)) : [...d.casting.tags, t] } }; }
  if (key === "casting_collections") { const t = { id: id ?? d.casting.next, name: text, about: String(v.about ?? "") }; return { casting: { ...d.casting, next: d.casting.next + 1, colls: id ? d.casting.colls.map((x) => (x.id === id ? t : x)) : [...d.casting.colls, t] } }; }
  if (key === "holidays") { const h = { name: text, date: String(v.date) }; return { holidays: (id ? d.holidays.map((x, i) => (i === id - 1 ? h : x)) : [...d.holidays, h]).sort((a, b) => a.date.localeCompare(b.date)) }; }
  return { admin: saveRow(d.admin, key, { ...v, name: text }, by, d.today, id) };
};
const remove = (d: MediaData, key: string, id: number): Partial<MediaData> =>
  key === "casting_tags" ? { casting: { ...d.casting, tags: d.casting.tags.filter((t) => t.id !== id) } } : key === "casting_collections" ? { casting: { ...d.casting, colls: d.casting.colls.filter((t) => t.id !== id) } }
    : key === "holidays" ? { holidays: d.holidays.filter((_, i) => i !== id - 1) } : { admin: dropRow(d.admin, key, id) };
const own = (key: string) => !["casting_tags", "casting_collections", "holidays"].includes(key);
const PER = 12;
const Cell = ({ f, v }: { f: ListField; v: Values[string] | undefined }) => v === undefined || v === "" ? <span className={k("mut3")}>—</span> : f.type === "switch" ? (v ? <span className={k("yes")}>✓</span> : <span className={k("mut3")}>—</span>) : f.type === "color" ? <Chip><span className={k("dot")} style={{ background: String(v) }} />{String(v)}</Chip> : f.key === "code" ? <span className={k("mono small")}>{String(v)}</span> : f.key === "date" ? <>{fmt(String(v))}</> : <>{String(v)}</>;

/** One table for every list an Admin can edit. `only` shows a single list on its own tab. */
export function Lists({ only }: { only?: string }) {
  const { d, modal, change } = useM();
  const all = [...d.admin.lists, ...linked(d)], [asked, setAsked] = useTab(all.map((l) => l.key), only ?? "project_types", "m");
  const list = all.find((l) => l.key === (only ?? asked))!;
  const [f, setF] = useState({ q: "", state: "active", by: "", from: "" }), [sort, setSort] = useState({ by: "", up: true }), [page, setPage] = useState(1), [sel, setSel] = useState<number[]>([]);
  const creators = [...new Set(list.rows.map((r) => r.by))];
  const rows = list.rows.filter((r) => (f.state === "all" || r.state === f.state) && (!f.by || r.by === f.by) && (!f.from || r.added >= f.from) && Object.values(r.values).join(" ").toLowerCase().includes(f.q.trim().toLowerCase()))
    .sort((a, b) => { if (!sort.by) return 0; const x = a.values[sort.by], y = b.values[sort.by]; return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * (sort.up ? 1 : -1); });
  const pages = Math.max(1, Math.ceil(rows.length / PER)), at = Math.min(page, pages), shown = rows.slice((at - 1) * PER, at * PER), label = list.label.toLowerCase();
  const switchTo = (key: string) => { setAsked(key); setSel([]); setPage(1); setF({ q: "", state: "active", by: "", from: "" }); setSort({ by: "", up: true }); };
  const state = (ids: number[], to: ListRow["state"]) => { setSel([]); change((now) => ({ admin: setRow(now.admin, list.key, ids, to) }), `${plural(ids.length, "record")} ${to === "active" ? "enabled" : to}`, { kind: "other", what: `set ${plural(ids.length, "record")} in ${label} to ${to}` }); };
  const drop = (ids: number[]) => modal(<Confirm danger title={`Delete ${plural(ids.length, "record")}?`} sub="Records that something still uses are kept. Archive those instead." yes="Delete" run={() => { setSel([]); const free = ids.filter((id) => !list.rows.find((r) => r.id === id)?.used); change((now) => free.sort((a, b) => b - a).reduce<MediaData>((x, id) => ({ ...x, ...remove(x, list.key, id) }), now), free.length === ids.length ? "Deleted" : `${free.length} deleted, ${ids.length - free.length} kept because they are in use`, { kind: "other", what: `deleted ${plural(free.length, "record")} from ${label}` }); }} />, "small");
  const set = (x: Partial<typeof f>) => { setF({ ...f, ...x }); setPage(1); };
  return (
    <>
      {!only && <div className={k("note mb3 f wrap ac gap2")}><span><b>Inventories have moved.</b> Inventories, their custodians and equipment access are now managed together on the Equipment page, under Permissions.</span><B cls="xs ml-auto" icon="shield" onClick={() => modal(<GearPermissions />)}>Open Equipment permissions</B></div>}
      {!only && <div className={k("f wrap gap2 mb3")}>{all.map((l) => <button key={l.key} type="button" aria-pressed={l.key === list.key} className={k(`chip ${l.key === list.key ? "sel" : ""}`)} onClick={() => switchTo(l.key)}>{l.label}</button>)}</div>}
      <div className={k("card")}>
        <div className={k("card-head")}><h3>{list.label}</h3><div className={k("ca f gap2 ac wrap")}>
          <input className={k("inp")} style={{ height: 32, maxWidth: 220 }} aria-label={`Search ${label}`} placeholder={`Search ${label}…`} value={f.q} onChange={(e) => set({ q: e.target.value })} />
          <select className={k("inp")} style={{ height: 32, width: "auto" }} aria-label="Status" value={f.state} onChange={(e) => set({ state: e.target.value })}>{["active", "disabled", "archived", "all"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
          <select className={k("inp hide-sm")} style={{ height: 32, width: "auto", maxWidth: 150 }} aria-label="Created by" value={f.by} onChange={(e) => set({ by: e.target.value })}><option value="">Any creator</option>{creators.map((c) => <option key={c} value={c}>{c.split(" ")[0]}</option>)}</select>
          <input className={k("inp hide-sm")} type="date" style={{ height: 32, width: "auto" }} aria-label="Created on or after" title="Created on or after" value={f.from} onChange={(e) => set({ from: e.target.value })} />
          <B cls="sm primary" icon="plus" onClick={() => modal(<RowForm list={list} />, "wide")}>New</B>
        </div></div>
        {!!sel.length && <div className={k("card-body tight")} style={{ background: "var(--surface-2)" }}><div className={k("f gap2 ac wrap")}><span className={k("small b")}>{sel.length} selected</span>{own(list.key) && <><B cls="xs" onClick={() => state(sel, "active")}>Enable</B><B cls="xs" onClick={() => state(sel, "disabled")}>Disable</B><B cls="xs" onClick={() => state(sel, "archived")}>Archive</B></>}<B cls="xs danger" onClick={() => drop(sel)}>Delete</B><B cls="xs" icon="download" onClick={() => modal(<ExportForm what={label} rows={sel.length} />)}>Export</B><B cls="xs ghost ml-auto" onClick={() => setSel([])}>Clear</B></div></div>}
        <div className={k("card-body flush")}><div className={k("tbl-wrap")} tabIndex={0} role="region" aria-label={list.label}><table className={k("tbl")}>
          <thead><tr><th style={{ width: 34 }}><input type="checkbox" aria-label="Select all" checked={!!shown.length && shown.every((r) => sel.includes(r.id))} onChange={(e) => setSel(e.target.checked ? shown.map((r) => r.id) : [])} /></th>{list.fields.map((x) => <th key={x.key} aria-sort={sort.by === x.key ? (sort.up ? "ascending" : "descending") : undefined}><button type="button" className={k("th-sort")} onClick={() => setSort({ by: x.key, up: sort.by === x.key ? !sort.up : true })}>{x.label}{sort.by === x.key ? (sort.up ? " ↑" : " ↓") : ""}</button></th>)}<th>Status</th><th /></tr></thead>
          <tbody>
            {shown.map((r) => <tr key={r.id}>
              <td><input type="checkbox" aria-label={`Select ${r.values.name}`} checked={sel.includes(r.id)} onChange={() => setSel(sel.includes(r.id) ? sel.filter((x) => x !== r.id) : [...sel, r.id])} /></td>
              {list.fields.map((x) => <td key={x.key}><Cell f={x} v={r.values[x.key]} /></td>)}
              <td>{r.state === "active" ? <Chip cls="sel">● Active</Chip> : r.state === "archived" ? <Chip>⛁ Archived</Chip> : <Chip>○ Disabled</Chip>}</td>
              <td className={k("num nowrap")}><B cls="xs" onClick={() => modal(<RowView list={list} row={r} />, "wide")}>View</B> <B cls="xs" onClick={() => modal(<RowForm list={list} row={r} />, "wide")}>Edit</B> <MenuB cls="btn xs" label={`More for ${r.values.name}`} rows={() => [
                { label: "View", icon: "eye", run: () => modal(<RowView list={list} row={r} />, "wide") }, { label: "Edit", icon: "edit", run: () => modal(<RowForm list={list} row={r} />, "wide") }, { label: "Duplicate", icon: "copy", run: () => modal(<RowForm list={list} start={{ ...r.values, name: `${r.values.name} copy` }} />, "wide") }, { line: true },
                ...(own(list.key) ? [{ label: r.state === "active" ? "Disable" : "Enable", icon: r.state === "active" ? "pause" : "check", run: () => state([r.id], r.state === "active" ? "disabled" : "active") }, { label: r.state === "archived" ? "Restore" : "Archive", icon: "archive", run: () => state([r.id], r.state === "archived" ? "active" : "archived") }] : []),
                { label: "Delete", icon: "trash", danger: true, off: !!r.used, hint: r.used ? "in use" : undefined, run: () => drop([r.id]) }]}>⋯</MenuB></td>
            </tr>)}
            {!shown.length && <tr><td colSpan={list.fields.length + 3} className={k("tbl-empty")}>No {label} match.</td></tr>}
          </tbody>
        </table></div></div>
        <div className={k("card-foot")}><div className={k("between")}><span className={k("small mut3")}>{plural(rows.length, "record")} · page {at} of {pages}</span><span className={k("f gap2")}><B cls="xs" disabled={at <= 1} onClick={() => setPage(at - 1)}>← Prev</B><B cls="xs" disabled={at >= pages} onClick={() => setPage(at + 1)}>Next →</B></span></div></div>
      </div>
      <div className={k("note mt3")}>Every list on this screen works the same way: search, filters, sorting, create and edit forms, duplicate, enable or disable, archive, dependency-checked delete, bulk actions and audit history.</div>
    </>
  );
}
function RowView({ list, row }: { list: LookupList; row: ListRow }) {
  const { d } = useM();
  const [tab, setTab] = useState("general"), about = d.log.filter((l) => l.what.includes(String(row.values.name)));
  const facts = <>{list.fields.map((f) => <span key={f.key} style={{ display: "contents" }}><dt>{f.label}</dt><dd><Cell f={f} v={row.values[f.key]} /></dd></span>)}</>;
  return (
    <Dialog plain title={String(row.values.name)} sub={list.label}>
      <div className={k("tabs")} role="tablist">{[["general", "General"], ["config", "Configuration"], ["deps", "Dependencies"], ["audit", "Audit History"]].map(([key, l]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={k(tab === key ? "on" : "")} onClick={() => setTab(key)}>{l}</button>)}</div>
      {tab === "general" ? <dl className={k("kv")}>{facts}<dt>Status</dt><dd>{row.state[0].toUpperCase() + row.state.slice(1)}</dd><dt>Created by</dt><dd>{row.by}</dd><dt>Created</dt><dd>{fmt(row.added)}</dd><dt>Usage count</dt><dd>{plural(row.used, "reference")}</dd></dl>
        : tab === "config" ? <dl className={k("kv")}>{facts}</dl>
          : tab === "deps" ? (row.used ? <><div className={k("between mb2")}><span>Records that use it</span><Chip>{row.used}</Chip></div><div className={k("note warn mt3")}>This record is referenced {plural(row.used, "time")}. It cannot be deleted, only archived.</div></> : <div className={k("note")}>Not referenced anywhere. Safe to delete.</div>)
            : about.length ? about.map((l) => <div key={l.id} className={k("list-row")} style={{ cursor: "default" }}><span className={k("mono small")}>{fmt(l.date)}, {l.time}</span><span className={k("lr-main")}><b>{l.what}</b></span></div>) : <div className={k("note")}>No changes recorded since it was created.</div>}
    </Dialog>
  );
}
const colors = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `var(--cat-${n})`);
function RowForm({ list, row, start }: { list: LookupList; row?: ListRow; start?: Values }) {
  const { d, me, change, closeModal } = useM();
  const [v, setV] = useState<Values>(row?.values ?? start ?? Object.fromEntries(list.fields.map((f) => [f.key, f.type === "switch" ? false : f.type === "number" ? 1 : f.type === "color" ? colors[0] : f.type === "icon" ? iconChoices[0] : f.key === "kind" ? "Other" : f.key === "date" ? d.today : ""]))), [tried, setTried] = useState(false);
  const put = (key: string, x: Values[string]) => setV({ ...v, [key]: x, ...(key === "name" && "code" in v && !row ? { code: slugOf(String(x)) } : {}) });
  const save = (close: boolean) => { setTried(true); if (!String(v.name).trim()) return; change((now) => write(now, list.key, v, me.name, row?.id), "Saved", { kind: "other", what: `${row ? "edited" : "added"} ${String(v.name).trim()} in ${list.label.toLowerCase()}` }); if (close || !row) closeModal(); };
  return (
    <Dialog title={`${row ? "Edit" : "New"} — ${list.label}`} foot={<>{row && <B onClick={() => save(false)}>Save</B>}<B cls="primary" onClick={() => save(true)}>Save &amp; Close</B></>}>
      {list.fields.map((f) => f.type === "switch" ? <div key={f.key} className={k("field")}><label className={k("chk")}><input type="checkbox" checked={!!v[f.key]} onChange={(e) => put(f.key, e.target.checked)} /> {f.label}</label></div>
        : f.type === "icon" || f.type === "color" ? <div key={f.key} className={k("field")}><span className={k("lbl")}>{f.label}</span><div className={k("f wrap gap2")}>{(f.type === "icon" ? [...new Set([String(v[f.key]), ...iconChoices])].filter(Boolean) : colors).map((x, i) => <button key={x} type="button" aria-label={f.type === "icon" ? `Icon ${x}` : `Colour ${i + 1}`} aria-pressed={v[f.key] === x} className={k(`chip ${v[f.key] === x ? "sel" : ""}`)} onClick={() => put(f.key, x)}>{f.type === "icon" ? x : <span className={k("dot")} style={{ background: x }} />}</button>)}</div></div>
          : <Field key={f.key} label={f.label} need={f.need} error={tried && f.need && !String(v[f.key] ?? "").trim() ? `${f.label} is required` : null}>{f.key === "kind" ? <select className={k("inp")} value={String(v.kind)} onChange={(e) => put("kind", e.target.value)}>{Object.values(tagKinds).map((x) => <option key={x}>{x}</option>)}</select> : f.type === "area" ? <textarea className={k("inp")} value={String(v[f.key] ?? "")} onChange={(e) => put(f.key, e.target.value)} /> : <input className={k("inp")} type={f.type === "number" ? "number" : f.key === "date" ? "date" : "text"} value={String(v[f.key] ?? "")} onChange={(e) => put(f.key, f.type === "number" ? Number(e.target.value) : e.target.value)} />}</Field>)}
    </Dialog>
  );
}
