"use client";

import { Plus, Trash2, X } from "lucide-react";
import { Button } from "../../ui/button";
import { Field, Input, Select } from "../../ui/input";
import type { FieldFilter } from "../../model/insights/widget-defs";

/** What a dashboard's filters can offer, from the records the brand has. */
export interface Options { channels: string[]; tags: string[]; fields: { key: string; label: string; options: string[] }[]; classifications: { id: string; label: string }[] }

export function FieldFilters({ fields, classifications, value, onChange }: { fields: Options["fields"]; classifications: Options["classifications"]; value: { fields: FieldFilter[]; classificationIds: string[] }; onChange: (v: { fields: FieldFilter[]; classificationIds: string[] }) => void }) {
  if (!fields.length && !classifications.length)
    return <p className="mt-2 text-[13px] text-text-3">Classification and custom-field filters appear here once fields are defined in CX settings.</p>;
  return (
    <div className="mt-3 space-y-2">
      {classifications.length > 0 && (
        <Field label="Classification" htmlFor="ff-class">
          <Select id="ff-class" value="" onChange={(e) => e.target.value && onChange({ ...value, classificationIds: [...new Set([...value.classificationIds, e.target.value])] })}>
            <option value="">Add classification…</option>
            {classifications.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
          {value.classificationIds.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {value.classificationIds.map((id) => (
                <button key={id} type="button" onClick={() => onChange({ ...value, classificationIds: value.classificationIds.filter((x) => x !== id) })} className="inline-flex items-center gap-1 rounded bg-surface-3 px-1.5 py-0.5 text-[13px] text-text">
                  {classifications.find((c) => c.id === id)?.label ?? id} <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
        </Field>
      )}
      {fields.length > 0 && (
        <div>
          <div className="mb-1 text-[13.5px] font-medium text-text">Field filters</div>
          {value.fields.map((f, i) => {
            const def = fields.find((d) => d.key === f.key);
            return (
              <div key={i} className="mb-1.5 flex gap-2">
                <Select aria-label="Field" value={f.key} onChange={(e) => onChange({ ...value, fields: value.fields.map((x, j) => (j === i ? { key: e.target.value, value: "" } : x)) })}>
                  {fields.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
                </Select>
                {def?.options.length ? (
                  <Select aria-label="Value" value={f.value} onChange={(e) => onChange({ ...value, fields: value.fields.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })}>
                    <option value="">Choose…</option>
                    {def.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </Select>
                ) : (
                  <Input aria-label="Value" value={f.value} placeholder="Value" onChange={(e) => onChange({ ...value, fields: value.fields.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                )}
                <Button size="icon" variant="ghost" aria-label="Remove field filter" onClick={() => onChange({ ...value, fields: value.fields.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            );
          })}
          <Button size="sm" variant="ghost" onClick={() => onChange({ ...value, fields: [...value.fields, { key: fields[0].key, value: "" }] })}><Plus className="h-3.5 w-3.5" /> Field filter</Button>
        </div>
      )}
    </div>
  );
}
