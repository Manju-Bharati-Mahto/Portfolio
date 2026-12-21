"use client";
import { useState } from "react";
import { Clock, Filter, Search, ThumbsDown, ThumbsUp, Upload } from "lucide-react";
import { findAssets, isLead, tally, undoLeft, type DesignAsset } from "@/lib/demos/nerve-dept-design";
import { cx } from "../../main/ui";
import { Picture } from "./art";
import { Avatar, C, Field, many, useData, useMe, useNames, useNow } from "./bits";
import { Lightbox, UploadDialog } from "./GalleryDialogs";
import { change } from "./store";

export const countdown = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
export function Artwork({ asset, className }: { asset: DesignAsset; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a picture the visitor picked, held in memory
  return asset.image_url ? <img src={asset.image_url} alt="" className={className} /> : <Picture art={asset.art} className={className} />;
}
export function Votes({ asset, light }: { asset: DesignAsset; light?: boolean }) {
  const me = useMe();
  const mine = asset.votes[me.id];
  function vote(kind: "up" | "down") {
    const votes = { ...asset.votes };
    if (mine === kind) delete votes[me.id]; else votes[me.id] = kind;
    change((d) => ({ ...d, assets: d.assets.map((a) => (a.id === asset.id ? { ...a, votes } : a)) }));
  }
  const on = { up: "border-green-300 bg-green-100 text-green-800", down: "border-red-300 bg-red-50 text-red-700" };
  return <span className="flex gap-1">{([["up", ThumbsUp, "Upvote"], ["down", ThumbsDown, "Downvote"]] as const).map(([kind, Icon, label]) => <button key={kind} type="button" aria-pressed={mine === kind} aria-label={`${label} ${asset.title}, ${tally(asset, kind)} so far`} onClick={() => vote(kind)} className={cx("flex items-center justify-center gap-1 rounded-lg border text-xs font-medium @max-3xl:min-h-10 @max-3xl:min-w-10", light ? "px-3 py-1.5" : "px-1.5 py-1", mine === kind ? on[kind] : light ? "border-gray-200 text-gray-600 hover:bg-gray-50" : "border-transparent bg-black/45 text-white hover:bg-black/65")}><Icon className={light ? "h-4 w-4" : "h-3.5 w-3.5"} />{tally(asset, kind)}</button>)}</span>;
}

const NONE = { search: "", category: "", uploader: "", from: "", to: "" };
export default function Gallery() {
  const me = useMe();
  const data = useData((d) => d);
  const { person, name } = useNames();
  const now = useNow(1000);
  const [f, setF] = useState(NONE);
  const [panel, setPanel] = useState(false);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const byPerson = me.role === "admin" || isLead(me.role);
  const list = findAssets(data, f);
  const categories = [...new Set(data.assets.map((a) => a.category).filter(Boolean))].sort();
  const active = [f.category, f.uploader, f.from, f.to].filter(Boolean).length;
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className={C.h1}>Design Gallery</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)" aria-live="polite">{many(list.length, "design")} from the design team</p></div><button type="button" onClick={() => setAdding(true)} className={C.main}><Upload className="h-4 w-4" /> Upload Design</button></div>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" /><input type="search" aria-label="Search designs" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} placeholder="Search designs, tags…" className={cx(C.input, "!rounded-xl !pl-9")} /></div>
        <button type="button" aria-expanded={panel} onClick={() => setPanel(!panel)} className={cx(C.plain, (panel || active > 0) && "!border-(--bp-600) !bg-(--bp-50) !text-(--bp-700)")}><Filter className="h-4 w-4" /> Filters{active > 0 && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-(--dz-fill) text-[10px] text-(--nerve-on-primary)">{active}</span>}</button>
      </div>
      {panel && (
        <section aria-label="Filters" className={cx(C.card, "p-4 animate-fade-in")}>
          <div className={cx("grid grid-cols-1 gap-3 @lg:grid-cols-2", byPerson ? "@4xl:grid-cols-4" : "@4xl:grid-cols-3")}>
            <Field label="Category"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={C.input}><option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></Field>
            {byPerson && <Field label="Uploader"><select value={f.uploader} onChange={(e) => setF({ ...f, uploader: e.target.value })} className={C.input}><option value="">All members</option>{data.people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>}
            <Field label="From"><input type="date" value={f.from} max={f.to || undefined} onChange={(e) => setF({ ...f, from: e.target.value })} className={C.input} /></Field><Field label="To"><input type="date" value={f.to} min={f.from || undefined} onChange={(e) => setF({ ...f, to: e.target.value })} className={C.input} /></Field>
          </div>
          {active > 0 && <button type="button" onClick={() => setF({ ...NONE, search: f.search })} className="mt-3 text-xs font-semibold text-(--bp-700) underline @max-3xl:min-h-10">Clear all filters</button>}
        </section>
      )}
      <div className="columns-2 gap-3 @3xl:columns-3 @5xl:columns-4">
        {list.map((a) => {
          const left = me.role !== "admin" && a.uploader_id === me.id ? undoLeft(a, now) : 0;
          return (
            <article key={a.id} className="group relative mb-3 break-inside-avoid overflow-hidden rounded-xl bg-gray-100">
              <button type="button" onClick={() => setOpen(a.id)} aria-label={`Open ${a.title}`} className="block w-full"><Artwork asset={a} className="h-auto w-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" /></button>
              {left > 0 && <span className="pointer-events-none absolute left-2 top-2 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white" title="Time left to delete your upload"><Clock className="h-2.5 w-2.5" />{countdown(left)}</span>}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-1.5 bg-linear-to-t from-black/85 to-transparent p-2.5 pt-12 transition-opacity @3xl:opacity-0 @3xl:group-focus-within:opacity-100 @3xl:group-hover:opacity-100 [&_button]:pointer-events-auto">
                <div className="min-w-0 max-w-full"><p className="truncate text-xs font-semibold text-white">{a.title}</p><p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/90"><Avatar person={person(a.uploader_id)} size={16} /><span className="truncate">{name(a.uploader_id)}</span></p></div><Votes asset={a} />
              </div>
            </article>
          );
        })}
      </div>
      {!list.length && <p className={C.empty}>{f.search || active ? "No designs match your filters." : "No designs uploaded yet. Be the first to upload."}</p>}
      {adding && <UploadDialog categories={categories} onClose={() => setAdding(false)} />}
      {open && list.some((a) => a.id === open) && <Lightbox list={list} id={open} onMove={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}
