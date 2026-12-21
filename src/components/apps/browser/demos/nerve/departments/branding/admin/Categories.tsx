"use client";
import { Fragment, useState } from "react";
import { Check, ChevronDown, ChevronUp, Edit3, Filter, GripVertical, Plus, Trash2, X } from "lucide-react";
import { addCategory, addSub, categoryUse, moveCategory, removeCategory, removeSub, renameCategory, renameSub } from "@/lib/demos/nerve-dept-branding";
import { ask } from "../../../main/host";
import { useData } from "../host";
import { Badge, BlockHeader, CardHead, cx, DS, EmptyState } from "../parts/admin";
import { act } from "../store";

/** The work categories people pick from in their daily reports. */
const DANGER_ICON = "!text-(--nv-dc2626) hover:!bg-(--nv-fef2f2) hover:!border-(--nv-fecaca)";

/** Renames something in place: Enter saves, Escape leaves it as it was. */
function Rename({ name, label, onSave, onCancel }: { name: string; label: string; onSave: (name: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(name);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(text); }} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }} className="flex items-center gap-1.5 max-w-sm flex-1">
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label={label} className={cx(DS.input, "!h-8 font-semibold")} />
      <button type="submit" className={cx(DS.iconBtnSm, "!bg-[var(--nerve-primary)] !border-[var(--nerve-primary)] !text-[var(--nerve-on-primary)]")} aria-label="Save name"><Check className="w-3.5 h-3.5" /></button>
      <button type="button" onClick={onCancel} className={DS.iconBtnSm} aria-label="Cancel"><X className="w-3.5 h-3.5" /></button>
    </form>
  );
}
function AddBox({ placeholder, small, onAdd }: { placeholder: string; small?: boolean; onAdd: (name: string) => boolean }) {
  const [name, setName] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (onAdd(name)) setName(""); }} className="flex gap-2">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={placeholder.replace("…", "")} className={cx(DS.input, small ? "!h-8 max-w-sm" : "flex-1")} />
      <button type="submit" disabled={!name.trim()} className={cx(DS.btn, DS.btnPrimary, small && DS.btnSm)}><Plus className={small ? "w-3.5 h-3.5" : "w-4 h-4"} /> Add</button>
    </form>
  );
}
const EditButtons = ({ name, onRename, onDelete }: { name: string; onRename: () => void; onDelete: () => void }) => (
  <>
    <button type="button" onClick={onRename} className={DS.iconBtnSm} title="Rename" aria-label={`Rename ${name}`}><Edit3 className="w-3.5 h-3.5" /></button>
    <button type="button" onClick={onDelete} className={cx(DS.iconBtnSm, DANGER_ICON)} title="Delete" aria-label={`Delete ${name}`}><Trash2 className="w-3.5 h-3.5" /></button>
  </>
);

export default function Categories() {
  const data = useData((d) => d);
  const { categories } = data;
  const [open, setOpen] = useState<string[]>([]);
  const [editing, setEditing] = useState("");
  const [dragId, setDragId] = useState("");
  const [overId, setOverId] = useState("");
  const usage = (name: string) => { const n = categoryUse(data, name); return n ? `${n} report row${n === 1 ? " uses" : "s use"} it and will keep the name.` : "No report uses it yet."; };
  async function dropCategory(id: string, name: string) {
    if (await ask(`Delete category "${name}"? ${usage(name)} It will no longer appear in new reports.`)) act((d) => removeCategory(d, id), "Category deleted.");
  }
  async function dropSub(catId: string, id: string, name: string) {
    if (await ask(`Delete sub-category "${name}"? Reports that already use it keep the name.`)) act((d) => removeSub(d, catId, id), "Sub-category deleted.");
  }
  function drop(onto: string) {
    const to = categories.findIndex((c) => c.id === onto);
    if (dragId && dragId !== onto) act((d) => moveCategory(d, dragId, to), "New order saved.");
    setDragId("");
    setOverId("");
  }
  const cell = cx(DS.td, "!py-2 align-middle");
  return (
    <div className="space-y-4">
      <div>
        <BlockHeader title="Categories" subtitle="Work categories and sub-categories the team reports against" chip={`${categories.length} categor${categories.length === 1 ? "y" : "ies"}`} />
        <div className={cx(DS.card, DS.cardPad, "space-y-4")}>
          <CardHead title="Add a category" subtitle="Every new category starts with an &ldquo;Others&rdquo; sub-category." />
          <AddBox placeholder="Category name…" onAdd={(name) => act((d, now) => addCategory(d, name, now), "Category added.")} />
        </div>
      </div>

      {!categories.length ? <div className={DS.card}><EmptyState icon={Filter} title="No categories yet." body="Add a category above to get started." /></div> : (
        <div className={cx(DS.card, "overflow-hidden")}>
          <div className="overflow-x-auto">
            <table className={cx(DS.table, "@2xl:min-w-[660px]")}>
              <thead className={DS.thead}><tr><th className={cx(DS.th, "w-24 @2xl:w-28 !px-3")}>Order</th><th className={DS.th}>Category</th><th className={cx(DS.th, "@max-2xl:hidden")}>Sub-categories</th><th className={cx(DS.th, "w-24 @2xl:w-32 !text-right !px-3 @2xl:!px-4")}>Actions</th></tr></thead>
              <tbody>
                {categories.map((cat, i) => {
                  const isOpen = open.includes(cat.id), n = cat.sub_categories.length;
                  const subToggle = (
                    <button type="button" onClick={() => setOpen((p) => (isOpen ? p.filter((x) => x !== cat.id) : [...p, cat.id]))} className={cx(DS.link, "h-8")} aria-expanded={isOpen}>
                      {n} sub-categor{n === 1 ? "y" : "ies"}{isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  );
                  return (
                    <Fragment key={cat.id}>
                      <tr draggable={!editing} onDragStart={(e) => { setDragId(cat.id); e.dataTransfer.effectAllowed = "move"; }} onDragOver={(e) => { if (!dragId) return; e.preventDefault(); if (overId !== cat.id) setOverId(cat.id); }}
                        onDrop={(e) => { e.preventDefault(); drop(cat.id); }} onDragEnd={() => { setDragId(""); setOverId(""); }}
                        className={cx("border-t border-(--nv-border) transition-colors", overId === cat.id && dragId !== cat.id ? "bg-[var(--nerve-primary-soft)]" : DS.trHover, dragId === cat.id && "opacity-50")}>
                        <td className={cx(cell, "!px-3")}>
                          <div className="flex items-center gap-1 text-(--nv-faint)">
                            <span title="Drag to reorder" className="@max-2xl:hidden cursor-grab active:cursor-grabbing"><GripVertical className="w-4 h-4" strokeWidth={1.75} /></span>
                            <span className="w-5 text-[12px] tabular-nums text-center">{i + 1}</span>
                            <button type="button" disabled={!i} onClick={() => act((d) => moveCategory(d, cat.id, i - 1))} aria-label={`Move ${cat.name} up`} className="grid place-items-center w-7 h-7 rounded-[5px] hover:bg-(--nv-raised) hover:text-(--nv-ink) disabled:opacity-30 cursor-pointer"><ChevronUp className="w-3.5 h-3.5" /></button>
                            <button type="button" disabled={i === categories.length - 1} onClick={() => act((d) => moveCategory(d, cat.id, i + 1))} aria-label={`Move ${cat.name} down`} className="grid place-items-center w-7 h-7 rounded-[5px] hover:bg-(--nv-raised) hover:text-(--nv-ink) disabled:opacity-30 cursor-pointer"><ChevronDown className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                        <td className={cell}>
                          {editing === cat.id ? <Rename name={cat.name} label="New category name" onCancel={() => setEditing("")} onSave={(name) => { if (act((d) => renameCategory(d, cat.id, name), "Category renamed.")) setEditing(""); }} />
                            : <><span className="text-[13px] font-semibold text-(--nv-ink)">{cat.name}</span><span className="block @2xl:hidden">{subToggle}</span></>}
                        </td>
                        <td className={cx(cell, "@max-2xl:hidden")}>
                          {subToggle}
                        </td>
                        <td className={cx(cell, "!text-right !px-3 @2xl:!px-4")}>{editing !== cat.id && <div className="inline-flex items-center gap-1"><EditButtons name={cat.name} onRename={() => setEditing(cat.id)} onDelete={() => void dropCategory(cat.id, cat.name)} /></div>}</td>
                      </tr>
                      {isOpen && (
                        <tr className="border-t border-(--nv-border) bg-(--nv-canvas)">
                          <td colSpan={4} className="px-3 @2xl:px-4 py-3">
                            <div className="@2xl:ml-10 divide-y divide-(--nv-line) rounded-[6px] border border-(--nv-border) bg-(--nv-surface)">
                              {cat.sub_categories.map((sub) => (
                                <div key={sub.id} className="flex items-center gap-2 min-h-10 py-1 px-3">
                                  {editing === sub.id ? <Rename name={sub.name} label="New sub-category name" onCancel={() => setEditing("")} onSave={(name) => { if (act((d) => renameSub(d, cat.id, sub.id, name), "Sub-category renamed.")) setEditing(""); }} /> : (
                                    <>
                                      <span className="text-[13px] text-(--nv-ink) flex-1 truncate">{sub.name}</span>
                                      {sub.is_others ? <Badge>default</Badge> : <EditButtons name={sub.name} onRename={() => setEditing(sub.id)} onDelete={() => void dropSub(cat.id, sub.id, sub.name)} />}
                                    </>
                                  )}
                                </div>
                              ))}
                              {cat.name !== "Others" && <div className="p-2"><AddBox small placeholder="Add sub-category…" onAdd={(name) => act((d, now) => addSub(d, cat.id, name, now), "Sub-category added.")} /></div>}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
