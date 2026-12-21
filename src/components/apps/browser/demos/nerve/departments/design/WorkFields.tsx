"use client";
import { C, Field, useData } from "./bits";

export interface Work { type: string; sub: string; specific: string }
/** The type, sub-category and specific work every project and assignment asks for. */
export default function WorkFields({ value, onChange }: { value: Work; onChange: (w: Work) => void }) {
  const categories = useData((d) => d.categories);
  const subs = categories.find((c) => c.name === value.type)?.sub_categories ?? [];
  return (
    <>
      <Field label="Type of work *"><select value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value, sub: "" })} className={C.input}><option value="">Select type of work…</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Sub-category *"><select value={value.sub} disabled={!value.type} onChange={(e) => onChange({ ...value, sub: e.target.value })} className={C.input}><option value="">{value.type ? "Select sub-category…" : "Choose a type first"}</option>{subs.map((s) => <option key={s.id}>{s.name}</option>)}</select></Field>
      <Field label="Specific work *"><input value={value.specific} onChange={(e) => onChange({ ...value, specific: e.target.value })} placeholder="e.g. Admissions hero banner, 3 sizes" className={C.input} /></Field>
    </>
  );
}
export const workProblem = (name: string, w: Work) => (!name.trim() ? "Project name is required." : !w.type ? "Type of work is required." : !w.sub ? "Sub-category is required." : !w.specific.trim() ? "Specific work is required." : "");
