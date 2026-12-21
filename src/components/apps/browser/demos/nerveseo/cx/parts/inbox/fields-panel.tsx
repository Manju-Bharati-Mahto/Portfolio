"use client";

import { useSubmit } from "./ticket-dialogs";
import { useState } from "react";
import { Button } from "../../ui/button";
import { cn } from "@/lib/cn";
import { classifyAction } from "../../pages/inbox/actions";
import { Checkbox, Input, Select, Textarea } from "../../ui/input";
import type { ClassificationNode, FieldDef } from "../../model/admin/pure/fields";

export function FieldsPanel({ brand, ticketId, defs, tree, values, classificationIds, disabled }: { brand: string; ticketId: string; defs: FieldDef[]; tree: ClassificationNode[]; values: Record<string, unknown>; classificationIds: string[]; disabled?: boolean }) {
  const [path, setPath] = useState<string[]>(classificationIds);
  const [v, setV] = useState<Record<string, unknown>>(values);
  const [tried, setTried] = useState(false);
  const s = useSubmit(() => {});
  const [ok, setOk] = useState(false);
  const visible = defs.filter((d) => d.scope === "ticket" && !d.hidden && d.group !== "system").sort((a, b) => a.order - b.order);
  const levels: ClassificationNode[][] = [];
  const roots = tree.filter((n) => !n.parentId && !n.hidden);
  if (roots.length) levels.push(roots);
  for (let i = 0; i < path.length; i++) {
    const kids = tree.filter((n) => n.parentId === path[i] && !n.hidden);
    if (kids.length) levels.push(kids); else break;
  }
  const missing = visible.filter((d) => d.required && (v[d.key] == null || v[d.key] === "" || (Array.isArray(v[d.key]) && !(v[d.key] as unknown[]).length)));
  const invalid = visible.filter((d) => {
    const x = v[d.key];
    if (x == null || x === "" || !d.validation) return false;
    const str = String(x);
    if (d.validation.minLength && str.length < d.validation.minLength) return true;
    if (d.validation.maxLength && str.length > d.validation.maxLength) return true;
    try { return !!d.validation.regex && !new RegExp(d.validation.regex).test(str); } catch { return false; }
  });
  return (
    <div className="space-y-2">
      {levels.map((opts, i) => (
        <Select key={i} value={path[i] ?? ""} disabled={disabled} className="h-8 text-[13.5px]" aria-label={`Classification level ${i + 1}`} onChange={(e) => setPath([...path.slice(0, i), ...(e.target.value ? [e.target.value] : [])])}>
          <option value="">{i === 0 ? "Classification…" : "Sub-classification…"}</option>
          {opts.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
        </Select>
      ))}
      {visible.map((d) => {
        const bad = tried && (missing.includes(d) || invalid.includes(d));
        const cls = cn("h-8 text-[13.5px]", bad && "border-critical");
        const val = v[d.key];
        const set = (x: unknown) => setV((o) => ({ ...o, [d.key]: x }));
        return (
          <div key={d.id}>
            <label className="mb-0.5 block text-[12.5px] text-text-3" htmlFor={`fd-${d.id}`}>{d.label}{d.required && <span className="text-critical-ink"> *</span>}</label>
            {d.type === "select" ? (
              <Select id={`fd-${d.id}`} className={cls} disabled={disabled} value={String(val ?? "")} onChange={(e) => set(e.target.value)}><option value="">—</option>{d.options.map((o) => <option key={o} value={o}>{o}</option>)}</Select>
            ) : d.type === "multiselect" ? (
              <div className="flex flex-wrap gap-x-3 gap-y-1">{d.options.map((o) => { const arr = Array.isArray(val) ? (val as string[]) : []; return <label key={o} className="flex items-center gap-1 text-[13.5px]"><Checkbox disabled={disabled} checked={arr.includes(o)} onChange={(e) => set(e.target.checked ? [...arr, o] : arr.filter((x) => x !== o))} />{o}</label>; })}</div>
            ) : d.type === "checkbox" ? (
              <Checkbox id={`fd-${d.id}`} disabled={disabled} checked={!!val} onChange={(e) => set(e.target.checked)} />
            ) : d.type === "textarea" ? (
              <Textarea id={`fd-${d.id}`} rows={2} className={cn("text-[13.5px]", bad && "border-critical")} disabled={disabled} value={String(val ?? "")} onChange={(e) => set(e.target.value)} />
            ) : (
              <Input id={`fd-${d.id}`} className={cls} disabled={disabled} type={d.type === "number" ? "number" : d.type === "date" ? "date" : d.type === "email" ? "email" : d.type === "url" ? "url" : d.type === "phone" ? "tel" : "text"} value={String(val ?? "")} onChange={(e) => set(e.target.value)} />
            )}
          </div>
        );
      })}
      {tried && (missing.length > 0 || invalid.length > 0) && <p className="text-[13px] text-critical-ink">{missing.length ? `Required: ${missing.map((d) => d.label).join(", ")}. ` : ""}{invalid.length ? `Check: ${invalid.map((d) => d.label).join(", ")}.` : ""}</p>}
      {s.error && <p className="text-[13px] text-critical-ink">{s.error}</p>}
      <div className="flex items-center justify-end gap-2">
        {ok && <span className="text-[13px] text-good-ink">Saved</span>}
        <Button size="sm" disabled={disabled || s.busy} onClick={async () => {
          setTried(true); setOk(false);
          if (missing.length || invalid.length) return;
          if (await s.submit(classifyAction(brand, ticketId, { classificationIds: path, values: v }), "Classification saved")) setOk(true);
        }}>Save classification</Button>
      </div>
    </div>
  );
}
