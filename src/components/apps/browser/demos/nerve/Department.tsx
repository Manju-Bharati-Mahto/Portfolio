"use client";

import { useState } from "react";
import { BRANDING_TYPES, DEPARTMENTS, type Entry } from "@/lib/demos/nerve-main";
import type { AppProps } from "../kit";
import { today, uid } from "../session";
import { edit, useMain } from "./main/store";
import { Logo } from "./main/shell/Logo";
import { paint, useLook } from "./main/shell/theme";
import css from "./main/nerve.module.css";
import { L } from "./main/ui";

export default function Department({ account, signOut }: AppProps) {
  const { primary, resolved } = useLook();
  const data = useMain(s => s.data);
  const brand = account.start.startsWith("/branding/");
  const [filter, setFilter] = useState("");
  const [highlights, setHighlights] = useState(false);
  const [compose, setCompose] = useState(false);
  const entries = data.entries.filter(e =>
    (!brand || e.author_name === account.name) &&
    (!highlights || e.priority === "Key highlight") &&
    [e.title,e.dept,e.body,e.author_name].join(" ").toLowerCase().includes(filter.trim().toLowerCase())
  );

  function submit(form: FormData) {
    const field = (key: string) => String(form.get(key) ?? "").trim();
    if (!field("title") || !field("body")) return;
    const entry: Entry = {
      id: uid(), title: field("title"), body: field("body"), dept: field("department"), type: field("type"),
      priority: "Normal", entry_date: today(), created_at: new Date().toISOString(),
      author_name: account.name, created_by: data.users.find(u => u.full_name === account.name)?.id ?? null,
      tags: [field("type").toLowerCase()], academic_year: data.entries[0]?.academic_year ?? "",
      external_link: "", collaborating_org: "", attachments: [], student_count: null,
    };
    edit(d => ({ ...d, entries: [entry, ...d.entries] }));
    setCompose(false);
    setFilter("");
  }

  return (
    <div data-mode={resolved} style={paint(primary, resolved === "dark")} className={`${css.root} min-h-0 flex-1 overflow-auto bg-(--nv-canvas) text-(--nv-text)`}>
      <header className="flex flex-wrap items-center gap-4 border-b border-black/10 px-5 py-4">
        <Logo className="mr-auto w-28" />
        <div>{account.name}<div className={L.pageSub}>{account.role}</div></div>
        <button className={L.btn} onClick={signOut}>Sign out</button>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 p-5">
        <h1 className={L.greeting}>{brand ? "Brand workspace" : "Content review"}</h1>
        {brand && <>
          <h2 className="font-semibold">Recent designs</h2>
          <div className="grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-3">
            {data.branding.recent_designs.map(d => <article key={d.id} className={`${L.card} p-4`}>
              <strong>{d.title}</strong>
              <p className={L.pageSub}>{d.uploader_name} · {d.upvotes} upvotes</p>
            </article>)}
          </div>
        </>}
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto font-semibold">{brand ? "My updates" : "Department updates"} ({entries.length})</h2>
          {brand ? <button className={`${L.btn} ${L.btnPrimary}`} onClick={() => setCompose(!compose)}>{compose ? "Cancel" : "New update"}</button>
            : <label><input type="checkbox" checked={highlights} onChange={e => setHighlights(e.target.checked)} /> Highlights only</label>}
        </div>
        {compose && brand && <form action={submit} className={`${L.card} space-y-3 p-4`}>
          <input className={L.input} name="title" aria-label="Title" placeholder="Title" required pattern=".*\S.*" />
          <select className={L.input} name="department" aria-label="Department">{DEPARTMENTS.map(d => <option key={d}>{d}</option>)}</select>
          <select className={L.input} name="type" aria-label="Type">{BRANDING_TYPES.map(t => <option key={t}>{t}</option>)}</select>
          <textarea className={L.input} name="body" required aria-label="Update" placeholder="What happened?" />
          <button className={`${L.btn} ${L.btnPrimary}`}>Submit to Content</button>
        </form>}
        <input type="search" className={L.input} placeholder="Search updates" aria-label="Search updates" value={filter} onChange={e => setFilter(e.target.value)} />
        {!entries.length && <p className={L.pageSub}>{brand && !filter ? "Your updates will appear here and in Content review." : "No matching updates."}</p>}
        {entries.map(e => <article key={e.id} className={`${L.card} space-y-2 p-4`}>
          <p className={L.pageSub}>{e.dept} · {e.author_name} · {e.entry_date}</p>
          <h3 className="font-semibold">{e.title}</h3><p>{e.body}</p>
          {brand ? <span className={L.pageSub}>{e.priority}</span> :
            <button className={L.btn} aria-pressed={e.priority === "Key highlight"} onClick={() => edit(d => ({
              ...d, entries: d.entries.map(item => item.id === e.id ? {...item, priority: item.priority === "Key highlight" ? "Normal" : "Key highlight"} : item)
            }))}>{e.priority === "Key highlight" ? "Remove highlight" : "Mark as highlight"}</button>}
        </article>)}
      </main>
    </div>
  );
}
