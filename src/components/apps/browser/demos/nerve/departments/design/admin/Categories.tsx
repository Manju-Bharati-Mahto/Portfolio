"use client";
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Edit3, Plus, Trash2, X } from "lucide-react";
import type { WorkCategory } from "@/lib/demos/nerve-dept-design";
import { uid } from "../../../../session";
import { ask } from "../../../main/host";
import { say } from "../../../main/store";
import { cx } from "../../../main/ui";
import { C, PageHead, many, useData } from "../bits";
import { change } from "../store";

const edit = (next: (list: WorkCategory[]) => WorkCategory[], message?: string) => change((d) => ({ ...d, categories: next(d.categories) }), message);
const taken = (list: { id: string; name: string }[], name: string, except?: string) => list.some((x) => x.id !== except && x.name.toLowerCase() === name.trim().toLowerCase());

/** A name that turns into a text box. */
function Rename({ name, onSave, onClose }: { name: string; onSave: (name: string) => boolean; onClose: () => void }) {
  const [text, setText] = useState(name);
  const save = () => { if (text.trim() && onSave(text.trim())) onClose(); };
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1">
      <input autoFocus aria-label={`New name for ${name}`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") onClose(); }} className={cx(C.input, "!py-1")} />
      <button type="button" onClick={save} aria-label="Save name" className={cx(C.icon, "!text-green-700")}><Check className="h-4 w-4" /></button>
      <button type="button" onClick={onClose} aria-label="Cancel" className={C.icon}><X className="h-4 w-4" /></button>
    </span>
  );
}
const Tool = ({ label, onClick, danger, disabled, children }: { label: string; onClick: () => void; danger?: boolean; disabled?: boolean; children: ReactNode }) => <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cx(C.icon, danger ? "hover:!bg-red-50 hover:!text-red-600" : "hover:!bg-green-100 hover:!text-green-800")}>{children}</button>;

function Card({ cat, index, count }: { cat: WorkCategory; index: number; count: number }) {
  const all = useData((d) => d.categories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [sub, setSub] = useState("");
  const here = (patch: (c: WorkCategory) => WorkCategory, message: string) => edit((list) => list.map((c) => (c.id === cat.id ? patch(c) : c)), message);
  const move = (by: number) => edit((list) => { const next = [...list]; [next[index], next[index + by]] = [next[index + by], next[index]]; return next; });
  async function remove() {
    if (await ask(`Delete category "${cat.name}"? Reports that already use it keep it, but it won't appear in new reports.`)) edit((list) => list.filter((c) => c.id !== cat.id), "Category deleted.");
  }
  async function removeSub(id: string, name: string) {
    if (await ask(`Delete sub-category "${name}"?`)) here((c) => ({ ...c, sub_categories: c.sub_categories.filter((s) => s.id !== id) }), "Sub-category deleted.");
  }
  function add() {
    if (!sub.trim()) return;
    if (taken(cat.sub_categories, sub)) return say(`${cat.name} already has a sub-category called ${sub.trim()}.`, true);
    here((c) => { const others = c.sub_categories.filter((s) => s.is_others); return { ...c, sub_categories: [...c.sub_categories.filter((s) => !s.is_others), { id: uid(), name: sub.trim(), is_others: false }, ...others] }; }, "Sub-category added.");
    setSub("");
  }
  return (
    <article className="self-start rounded-2xl border-2 border-(--bp-300) bg-(--nv-surface) hover:border-(--bp-600)">
      <div className="rounded-t-2xl bg-linear-to-br from-(--bp-50) to-(--nv-surface) px-3 pb-2 pt-2.5">
        <div className="flex items-center gap-1">
          {editing === cat.id
            ? <Rename name={cat.name} onClose={() => setEditing(null)} onSave={(name) => { if (taken(all, name, cat.id)) { say(`There is already a category called ${name}.`, true); return false; } here((c) => ({ ...c, name }), "Category updated."); return true; }} />
            : <><h2 className="min-w-0 flex-1 truncate px-1 text-base font-extrabold text-(--bp-700)" title={cat.name}>{cat.name}</h2>
              <Tool label={`Move ${cat.name} up`} disabled={index === 0} onClick={() => move(-1)}><ArrowUp className="h-3.5 w-3.5" /></Tool><Tool label={`Move ${cat.name} down`} disabled={index === count - 1} onClick={() => move(1)}><ArrowDown className="h-3.5 w-3.5" /></Tool>
              <Tool label={`Rename ${cat.name}`} onClick={() => setEditing(cat.id)}><Edit3 className="h-3.5 w-3.5" /></Tool><Tool danger label={`Delete ${cat.name}`} onClick={() => void remove()}><Trash2 className="h-3.5 w-3.5" /></Tool></>}
        </div>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1 px-1 py-1 text-xs font-semibold text-(--bp-600) hover:underline @max-3xl:min-h-10">{many(cat.sub_categories.length, "sub-category", "sub-categories")}{open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}</button>
      </div>
      {open && (
        <div className="space-y-0.5 border-t border-gray-100 p-3">
          {cat.sub_categories.map((s) => (
            <div key={s.id} className="flex min-h-9 items-center gap-1 rounded-lg px-1 hover:bg-gray-50">
              {editing === s.id
                ? <Rename name={s.name} onClose={() => setEditing(null)} onSave={(name) => { if (taken(cat.sub_categories, name, s.id)) { say(`${cat.name} already has a sub-category called ${name}.`, true); return false; } here((c) => ({ ...c, sub_categories: c.sub_categories.map((x) => (x.id === s.id ? { ...x, name } : x)) }), "Sub-category updated."); return true; }} />
                : <><span className="min-w-0 flex-1 truncate text-sm text-gray-700">{s.name}</span>{s.is_others ? <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">default</span> : <><Tool label={`Rename ${s.name}`} onClick={() => setEditing(s.id)}><Edit3 className="h-3 w-3" /></Tool><Tool danger label={`Delete ${s.name}`} onClick={() => void removeSub(s.id, s.name)}><Trash2 className="h-3 w-3" /></Tool></>}</>}
            </div>
          ))}
          {cat.name !== "Others" && <form onSubmit={(e) => { e.preventDefault(); add(); }} className="mt-2 flex gap-2 border-t border-gray-100 pt-3"><input aria-label={`New sub-category in ${cat.name}`} value={sub} onChange={(e) => setSub(e.target.value)} placeholder="Add sub-category…" className={cx(C.input, "!py-1.5")} /><button type="submit" className={C.small}><Plus className="h-3.5 w-3.5" /> Add</button></form>}
        </div>
      )}
    </article>
  );
}

export default function Categories() {
  const categories = useData((d) => d.categories);
  const [name, setName] = useState("");
  function add() {
    if (!name.trim()) return;
    if (taken(categories, name)) return say(`There is already a category called ${name.trim()}.`, true);
    edit((list) => [...list, { id: uid(), name: name.trim(), sub_categories: [{ id: uid(), name: "Others", is_others: true }] }], "Category added.");
    setName("");
  }
  return (
    <div className="space-y-5 animate-fade-in">
      <PageHead title="Manage Categories" sub="Work categories and sub-categories" />
      <section className="rounded-2xl border-2 border-(--bp-300) bg-linear-to-br from-(--nv-surface) to-(--bp-50) p-4 @2xl:p-5">
        <h2 className="mb-3 text-sm font-extrabold text-(--bp-700)">Add New Category</h2>
        <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-2"><input aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name…" className={C.input} /><button type="submit" className={C.main}><Plus className="h-4 w-4" /> Add</button></form>
        <p className="mt-2 text-xs text-gray-600">Every new category starts with an &quot;Others&quot; sub-category.</p>
      </section>
      <div className="grid grid-cols-1 items-start gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">{categories.map((c, i) => <Card key={c.id} cat={c} index={i} count={categories.length} />)}</div>
      {!categories.length && <p className={C.empty}>No categories yet.</p>}
    </div>
  );
}
