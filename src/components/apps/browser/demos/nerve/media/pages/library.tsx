"use client";

import { useState } from "react";
import { delivStatus, deliverableTypes, projectTypes, units, type DelivStatus } from "@/lib/demos/nerve-media-config";
import { academicYear, dtypeOf, liveDeliverables, plural, projectOf, shortName, typeOf, userOf } from "@/lib/demos/nerve-media";
import type { Deliverable, Project } from "@/lib/demos/nerve-media-types";
import { DeliverableDrawer } from "../drawers";
import { ExportForm } from "../forms";
import { k, useM, useTab } from "../media-context";
import { Av, B, Card, Empty, Group, Kpi, Live, opens, PageHero, Pill, Search, TableWrap } from "../ui";
import { coverOf, unitName } from "./projects";

type Facet = "year" | "ptype" | "unit" | "dtype" | "status" | "owner";
const facets: [Facet, string][] = [["year", "Academic year"], ["ptype", "Project type"], ["unit", "Academic unit"], ["dtype", "Deliverable type"], ["status", "Status"], ["owner", "Owner"]];
/** Everything ever made, searchable by what it was, who made it and for which unit. */
export default function LibraryPage() {
  const { d, modal, drawer, go, say } = useM();
  const [mode, setMode] = useTab(["table", "gallery"] as const, "table", "view");
  const [q, setQ] = useState("");
  const [on, setOn] = useState<Partial<Record<Facet, string[]>>>({});
  const rows = d.deliverables.filter((x) => x.status !== "cancelled").flatMap((x) => { const p = projectOf(d, x.project); return p ? [{ x, p }] : []; });
  type Line = (typeof rows)[number];
  const value = (f: Facet, { x, p }: Line) => f === "year" ? academicYear(p.start) : f === "ptype" ? String(p.type) : f === "unit" ? String(p.unit) : f === "dtype" ? String(x.type) : f === "status" ? x.status : String(x.owner);
  const label = (f: Facet, v: string) => f === "ptype" ? projectTypes.find((t) => t.id === Number(v))!.name : f === "unit" ? units.find((u) => u.id === Number(v))!.name : f === "dtype" ? deliverableTypes.find((t) => t.id === Number(v))!.name : f === "status" ? delivStatus[v as DelivStatus].l : f === "owner" ? userOf(d, Number(v)).name : v;
  // unit:engineering narrows one field, plain words search everything
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (l: Line) => words.every((w) => { const [key, v] = w.includes(":") ? w.split(":") : ["", w]; const f = ({ unit: "unit", type: "dtype", year: "year", owner: "owner", status: "status" } as Record<string, Facet>)[key]; return f ? label(f, value(f, l)).toLowerCase().replace(/\s+/g, "").includes(v.replace(/\s+/g, "")) : `${l.p.name} ${l.p.code} ${l.x.title} ${l.p.about} ${dtypeOf(l.x.type).name} ${unitName(l.p.unit)}`.toLowerCase().includes(w); });
  const list = rows.filter((l) => hit(l) && facets.every(([f]) => !on[f]?.length || on[f]!.includes(value(f, l)))), shown = new Map<number, { p: Project; work: Deliverable[] }>();
  for (const { x, p } of list) shown.set(p.id, { p, work: [...(shown.get(p.id)?.work ?? []), x] });
  const toggle = (f: Facet, v: string) => setOn({ ...on, [f]: on[f]?.includes(v) ? on[f]!.filter((y) => y !== v) : [...(on[f] ?? []), v] });
  const picked = Object.values(on).some((v) => v?.length), done = rows.filter((l) => l.x.status === "delivered").length, linksOf = (l: Line) => d.links.filter((y) => y.deliverable === l.x.id).length + l.x.versions.length;
  const panel = <>{facets.map(([f, name]) => { const counts = new Map<string, number>(); for (const l of rows) if (hit(l) && facets.every(([o]) => o === f || !on[o]?.length || on[o]!.includes(value(o, l)))) counts.set(value(f, l), (counts.get(value(f, l)) ?? 0) + 1); return (
    <div key={f} className={k("facet")}><div className={k("facet-h")}>{name}</div>{[...counts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v, n]) => <label key={v} className={k("facet-opt")}><input type="checkbox" checked={!!on[f]?.includes(v)} onChange={() => toggle(f, v)} /><span className={k("fn")}>{label(f, v)}</span><span className={k("fq")}>{n}</span></label>)}</div>); })}<div className={k("xsmall mut3")} style={{ padding: "10px 14px" }}>AND across facets, OR within.{picked && <> <button type="button" className={k("btn xs ghost")} onClick={() => setOn({})}>Clear all</button></>}</div></>;
  return (
    <>
      <PageHero icon="gallery" group="Assets" title="Media Library" tag="Everything we’ve made" live={<Live>{done} delivered</Live>} sub={<>Every deliverable across <b>{plural(new Set(rows.map((l) => l.p.id)).size, "project")}</b>, searchable by unit, type, year and owner.</>}
        actions={<><Group label="View" options={[{ key: "table", label: "Table", icon: "table" }, { key: "gallery", label: "Gallery", icon: "gallery" }]} on={mode} set={setMode} /><B icon="download" onClick={() => modal(<ExportForm what="library" rows={list.length} />)}>Export {list.length} rows</B></>}
        kpis={[<Kpi key="a" label="Deliverables" value={rows.length} />, <Kpi key="b" label="Delivered" value={done} />, <Kpi key="c" label="Projects" value={new Set(rows.map((l) => l.p.id)).size} />, <Kpi key="d" label="Drive links" value={d.links.length + rows.reduce((n, l) => n + l.x.versions.length, 0)} />, <Kpi key="e" label="Showing" value={list.length} meta={picked || q ? "filtered" : "everything"} />]} />
      <Card body="tight" cls="mb4"><div className={k("f wrap gap2 ac")}><Search value={q} set={setQ} placeholder="Search projects, deliverables and notes" width={420} /><span className={k("small b")}>{plural(list.length, "result")}</span><span className={k("xsmall mut3")}>unit:engineering · type:aftermovie · year:{academicYear(d.today)} · owner:{userOf(d, 4).name.split(" ")[0].toLowerCase()}</span></div></Card>
      <div className={k("lib-grid")}>
        <div className={k("card facets hide-m")} style={{ alignSelf: "start" }}>{panel}</div>
        <details className={k("card m-only")}><summary className={k("card-head")} style={{ cursor: "pointer" }}><h3>Filters</h3></summary>{panel}</details>
        <div style={{ minWidth: 0 }}>{!list.length ? <div className={k("card")}><Empty title="Nothing matches">Try fewer words, or clear a filter.</Empty></div> : mode === "gallery" ? (
          <div className={k("gal")}>{[...shown.values()].map(({ p, work }) => { const t = typeOf(p.type), all = liveDeliverables(d, p.id); return <button key={p.id} type="button" className={k("gal-card")} style={{ textAlign: "left" }} onClick={() => go(`/media/projects/${p.id}`)}><div className={k("gal-cover")} style={coverOf(t.color)}>{t.icon}</div><div className={k("gal-body")}><h4>{p.name}</h4><div className={k("f wrap gap2 mb2")}><span className={k("tag")}>{academicYear(p.start)}</span><span className={k("tag")}>{t.name}</span></div><span className={k("xsmall mut3")}>{plural(work.length, "match", "matches")} · {all.filter((x) => x.status === "delivered").length}/{all.length} delivered</span></div></button>; })}</div>
        ) : <Card body="flush"><TableWrap cls="m-cards" label="Library" head={<><th>Project</th><th>Deliverable</th><th>Type</th><th>Academic Unit</th><th>Year</th><th>Owner</th><th>Status</th><th>Links</th></>}>{list.slice(0, 80).map((l) => { const { x, p } = l, n = linksOf(l); return <tr key={x.id} className={k("click")} {...opens(() => drawer(<DeliverableDrawer id={x.id} />))}><td data-m="title"><div className={k("t-main")}>{p.name}</div><div className={k("t-sub code")}>{p.code}</div></td><td data-m="meta" className={k("small")}>{x.title}</td><td data-m="hide"><span className={k("tag")}>{dtypeOf(x.type).name}</span></td><td data-m="hide" className={k("small")}>{unitName(p.unit)}</td><td data-m="hide" className={k("small nowrap")}>{academicYear(p.start)}</td><td data-m="meta"><span className={k("f ac gap2 small nowrap")}><Av id={x.owner} cls="xs" />{shortName(userOf(d, x.owner).name)}</span></td><td data-m="aside"><Pill s={delivStatus[x.status]} /></td><td data-m="actions" className={k("nowrap")}>{n ? <B cls="xs" title={plural(n, "link")} onClick={() => say("Link copied. This is a demo, so it points nowhere.")}>⧉ Copy</B> : <span className={k("mut3")}>—</span>}</td></tr>; })}</TableWrap>{list.length > 80 && <div className={k("card-foot")}>Showing the first 80 of {list.length}. Narrow the search to see the rest.</div>}</Card>}</div>
      </div>
    </>
  );
}
