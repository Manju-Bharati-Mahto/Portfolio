"use client";

import { useState } from "react";
import { ageGroups, castAvail, castCategories, cleared, type Age, type Avail, type Cast } from "@/lib/demos/nerve-media-casting";
import { plural } from "@/lib/demos/nerve-media";
import { k, useM } from "../../media-context";
import { andList, B, Chip, Kpi, Live, matches, opens, PageHero, Pill } from "../../ui";
import { CastDrawer, managesCasting } from "./drawers";
import { CastRequestForm } from "./forms";

const none = { q: "", category: "", age: "", avail: "", language: "", coll: 0 };
export default function CastingPage() {
  const { d, me, go, modal } = useM();
  const [f, setF] = useState(none);
  const c = d.casting, all = cleared(c), count = (a: Avail) => all.filter((r) => r.avail === a).length, colls = c.colls.filter((x) => all.some((r) => r.colls.includes(x.id)));
  const list = all.filter((r) => matches(f.q, r.name, r.code, r.profession, r.category, r.place, castAvail[r.avail].l, ageGroups[r.age], r.languages.join(" "), ...r.tags.map((t) => c.tags.find((x) => x.id === t)?.name), ...r.colls.map((t) => c.colls.find((x) => x.id === t)?.name)) && (!f.category || r.category === f.category) && (!f.age || r.age === f.age) && (!f.avail || r.avail === f.avail) && (!f.language || r.languages.includes(f.language)) && (!f.coll || r.colls.includes(f.coll)));
  const pick = (key: keyof typeof none, v: string | number, label: string) => <button key={`${key}${v}`} type="button" aria-pressed={f[key] === v} className={k(`chip ${f[key] === v ? "sel" : ""}`)} onClick={() => setF({ ...f, [key]: f[key] === v ? none[key] : v })}>{label}</button>;
  const ask = () => modal(<CastRequestForm />, "wide"), stat = (a: Avail) => <Kpi key={a} label={castAvail[a].l} value={count(a)} tone={f.avail === a ? "sel" : ""} onClick={() => setF({ ...f, avail: f.avail === a ? "" : a })} />;
  const dirty = JSON.stringify(f) !== JSON.stringify(none);
  return (
    <>
      <PageHero icon="clapper" group="Casting" title="Casting Preview" tag="Find the right face" live={count("available") ? <Live>{count("available")} available now</Live> : <Live tone="neutral" still>No one available right now</Live>}
        sub={<>Find people and casting references for upcoming productions: {andList([<><b>{plural(all.length, "person", "people")}</b> cleared for production</>, <><b>{count("available")}</b> available</>, <><b>{plural(colls.length, "collection")}</b> to browse</>])}.</>}
        actions={<><B cls="primary" icon="plus" onClick={ask}>Request casting</B>{managesCasting(me) && <B icon="layers" onClick={() => go("/media/casting-admin")}>Casting Management</B>}</>}
        kpis={[<Kpi key="all" label="Cleared for production" value={all.length} meta="consent confirmed" />, stat("available"), stat("limited"), stat("unavailable"), <Kpi key="colls" label="Collections" value={colls.length} meta="curated sets" />]} />
      <div className={k("cast-bar")}><div className={k("search-wrap cast-search")}><input type="search" className={k("inp")} aria-label="Search casting" placeholder="Search people, professions, tags, categories…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <div className={k("f wrap gap1")}>{pick("category", "", "All categories")}{castCategories.filter((x) => all.some((r) => r.category === x)).map((x) => pick("category", x, x))}</div></div>
      <div className={k("f wrap gap1 mb3")}>{(Object.keys(ageGroups) as Age[]).filter((a) => all.some((r) => r.age === a)).map((a) => pick("age", a, ageGroups[a]))}{(["available", "limited", "unavailable"] as const).filter(count).map((a) => pick("avail", a, castAvail[a].l))}{[...new Set(all.flatMap((r) => r.languages))].sort().map((l) => pick("language", l, l))}{colls.map((x) => pick("coll", x.id, x.name))}{dirty && <button type="button" className={k("chip")} onClick={() => setF(none)}>✕ Clear filters</button>}</div>
      {list.length ? <div className={k("grid g3")}>{list.map((r) => <CastCard key={r.id} r={r} />)}</div> : <div className={k("card")}><div className={k("empty")} style={{ padding: 34 }}><div className={k("e-ico")}>◎</div><h4>No matching casting found</h4><p>Nothing in the library matches that search. Tell the Casting Manager what you need and they will look.</p><B cls="primary mt3" onClick={ask}>Request casting</B></div></div>}
    </>
  );
}
function CastCard({ r }: { r: Cast }) {
  const { d, drawer } = useM();
  const open = () => drawer(<CastDrawer id={r.id} />);
  return (
    <div className={k("card cast-card")} style={{ cursor: "pointer" }} {...opens(open)}><div className={k("card-body")}>
      <div className={k("cast-thumb")}>{r.drive === "ok" ? <span className={k("cast-ph")}>⛁<span>Media in Drive</span></span> : <span className={k("cast-ph mut")}>◌<span>No preview</span></span>}</div>
      <div className={k("between mt3")}><b className={k("trunc")} style={{ fontSize: 14.5 }}>{r.name}</b><Pill s={castAvail[r.avail]} /></div>
      <div className={k("f wrap gap1 mt1")}><span className={k("code")}>{r.code}</span><Chip>{r.category}</Chip><Chip>{ageGroups[r.age]}</Chip></div>
      {r.profession && <div className={k("small mut mt2")}>{r.profession}</div>}
      {r.tags.length > 0 && <div className={k("f wrap gap1 mt2")}>{r.tags.slice(0, 3).map((t) => <span key={t} className={k("tag")}>{d.casting.tags.find((x) => x.id === t)?.name}</span>)}{r.tags.length > 3 && <span className={k("tag mut3")}>+{r.tags.length - 3}</span>}</div>}
      <div className={k("divider")} /><div className={k("between")}><span className={k("small mut3")}>{r.languages.join(", ") || "—"}</span><B cls="xs" onClick={open}>View casting</B></div>
    </div></div>
  );
}
