"use client";
import { useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock, Layers, Tag, Trash2, Upload, X } from "lucide-react";
import { roleName, undoLeft, type DesignAsset } from "@/lib/demos/nerve-dept-design";
import { uid } from "../../../session";
import { Overlay, ask } from "../../main/host";
import { cx } from "../../main/ui";
import { Avatar, C, Dialog, Field, fullDay, many, useMe, useNames, useNow } from "./bits";
import { pickedImage } from "./files";
import { Artwork, Votes, countdown } from "./Gallery";
import { change } from "./store";

const OTHER = "__custom__";
export function UploadDialog({ categories, onClose }: { categories: string[]; onClose: () => void }) {
  const me = useMe();
  const [url, setUrl] = useState("");
  const [f, setF] = useState({ title: "", description: "", category: "", custom: "", tags: "" });
  const [problem, setProblem] = useState("");
  function pick(file?: File) {
    const next = pickedImage(file);
    if (!file || !next) return;
    setUrl(next);
    setProblem("");
    if (!f.title) setF({ ...f, title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ") });
  }
  function save() {
    if (!url) return setProblem("Please select an image.");
    if (!f.title.trim()) return setProblem("Title is required.");
    change((d) => ({ ...d, assets: [{ id: uid(), title: f.title.trim(), description: f.description.trim(), category: (f.category === OTHER ? f.custom : f.category).trim(), tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean), art: "", image_url: url, uploader_id: me.id, created_at: new Date().toISOString(), votes: {} }, ...d.assets] }), "Design added to the gallery.");
    onClose();
  }
  return (
    <Dialog title="Upload Design" width="max-w-lg" onClose={onClose} footer={<><button type="button" onClick={onClose} className={C.plain}>Cancel</button><button type="button" onClick={save} className={C.main}><Upload className="h-3.5 w-3.5" /> Upload</button></>}>
      <div className="space-y-4">
        <label className="relative flex min-h-[170px] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 text-gray-600 focus-within:border-(--bp-600) hover:border-(--bp-600)">
          {/* eslint-disable-next-line @next/next/no-img-element -- a picture the visitor picked, held in memory */}
          {url ? <img src={url} alt="Your design" className="max-h-64 w-full object-contain" /> : <><Upload className="h-8 w-8" /><span className="text-sm">Choose an image</span><span className="text-xs">PNG, JPG, WEBP or GIF, up to 10 MB</span></>}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => pick(e.target.files?.[0])} className="sr-only" />
        </label>
        <p className="text-[11px] text-gray-500">The picture stays in this page and is gone when you reload. Nothing is sent anywhere.</p>
        <Field label="Title *"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Social post for convocation" className={C.input} /></Field>
        <Field label="Description"><textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={C.input} /></Field>
        <div className="grid grid-cols-1 gap-3 @md:grid-cols-2"><Field label="Category"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={C.input}><option value="">None</option>{categories.map((c) => <option key={c}>{c}</option>)}<option value={OTHER}>Other (type it)</option></select></Field>{f.category === OTHER && <Field label="Custom category"><input value={f.custom} onChange={(e) => setF({ ...f, custom: e.target.value })} placeholder="e.g. Merchandise" className={C.input} /></Field>}</div>
        <Field label="Tags, separated by commas"><input value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} placeholder="convocation, social" className={C.input} /></Field>
        {problem && <p role="alert" className="text-xs font-medium text-red-600">{problem}</p>}
      </div>
    </Dialog>
  );
}

export function Lightbox({ list, id, onMove, onClose }: { list: DesignAsset[]; id: string; onMove: (id: string) => void; onClose: () => void }) {
  const me = useMe();
  const { person, name } = useNames();
  const now = useNow(1000);
  const [voters, setVoters] = useState(false);
  const i = list.findIndex((a) => a.id === id);
  const a = list[i];
  const admin = me.role === "admin";
  const left = undoLeft(a, now);
  const cast = Object.entries(a.votes);
  const to = (by: number) => { const next = list[i + by]; if (next) { setVoters(false); onMove(next.id); } };
  async function remove() {
    if (!(await ask(`Delete "${a.title}"? This can't be undone.`))) return;
    onClose();
    change((d) => ({ ...d, assets: d.assets.filter((x) => x.id !== a.id) }), "Design deleted.");
  }
  const arrow = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 disabled:opacity-30";
  return (
    <Overlay onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={(e) => { if (e.key === "ArrowLeft") to(-1); if (e.key === "ArrowRight") to(1); }} aria-label={a.title} className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-3 outline-hidden nerve-overlay-in @2xl:p-6">
      <div className="flex max-h-full w-full max-w-5xl flex-col overflow-y-auto rounded-2xl bg-(--nv-surface) shadow-2xl @3xl:h-[min(640px,100%)] @3xl:flex-row @3xl:overflow-hidden">
        <div className="relative flex min-h-0 shrink-0 items-center justify-center bg-[#15181c] p-3 @3xl:flex-1">
          <Artwork asset={a} className="max-h-[44cqh] w-full object-contain @3xl:max-h-full @3xl:h-full" />
          <button type="button" aria-label="Previous design" disabled={i === 0} onClick={() => to(-1)} className={cx(arrow, "absolute left-3 top-1/2 -translate-y-1/2")}><ChevronLeft className="h-5 w-5" /></button><button type="button" aria-label="Next design" disabled={i === list.length - 1} onClick={() => to(1)} className={cx(arrow, "absolute right-3 top-1/2 -translate-y-1/2")}><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div className="flex flex-col gap-3 p-5 @3xl:w-72 @3xl:shrink-0 @3xl:overflow-y-auto">
          <div className="flex items-start justify-between gap-2"><h2 className="text-base font-semibold leading-snug text-gray-800">{a.title}</h2><button type="button" onClick={onClose} aria-label="Close" className={cx(C.icon, "-mr-2 -mt-1.5")}><X className="h-4 w-4" /></button></div>
          {a.description && <p className="text-sm leading-relaxed text-gray-600">{a.description}</p>}
          <Votes asset={a} light />
          <div className="flex items-center gap-2.5 border-t border-gray-100 pt-3"><Avatar person={person(a.uploader_id)} size={32} /><div><p className="text-sm font-medium text-gray-800">{name(a.uploader_id)}</p><p className="text-xs text-gray-500">{roleName(person(a.uploader_id)?.role ?? "user")}</p></div></div>
          <div className="space-y-1.5 border-t border-gray-100 pt-3 text-xs text-gray-600">{a.category && <p className="flex items-center gap-2"><Layers className="h-3.5 w-3.5" />{a.category}</p>}<p className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5" />{fullDay(a.created_at.slice(0, 10))}</p></div>
          {!!a.tags.length && <p className="flex flex-wrap gap-1.5">{a.tags.map((t) => <span key={t} className="flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-800"><Tag className="h-2.5 w-2.5" />{t}</span>)}</p>}
          {admin && <div className="border-t border-gray-100 pt-2"><button type="button" aria-expanded={voters} onClick={() => setVoters(!voters)} className="text-xs font-semibold text-(--bp-700) underline @max-3xl:min-h-10">{voters ? "Hide voters" : `View voters (${cast.length})`}</button>{voters && <ul className="mt-2 space-y-1 text-xs">{cast.map(([who, kind]) => <li key={who} className="flex justify-between text-gray-700">{name(who)}<span className={kind === "up" ? "text-green-700" : "text-red-600"}>{kind === "up" ? "Up" : "Down"}</span></li>)}{!cast.length && <li className="text-gray-500">No votes yet.</li>}</ul>}</div>}
          {(admin || a.uploader_id === me.id) && (admin || left > 0
            ? <button type="button" onClick={() => void remove()} className="mt-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 @max-3xl:min-h-10"><Trash2 className="h-4 w-4" /> Delete design{!admin && <span className="ml-auto flex items-center gap-1 text-xs tabular-nums"><Clock className="h-3 w-3" />{countdown(left)}</span>}</button>
            : <p className="mt-auto flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600"><Clock className="h-3.5 w-3.5 shrink-0" /> Deletion window expired. Contact an admin.</p>)}
          <p className="sr-only" aria-live="polite">{i + 1} of {many(list.length, "design")}</p>
        </div>
      </div>
    </Overlay>
  );
}
