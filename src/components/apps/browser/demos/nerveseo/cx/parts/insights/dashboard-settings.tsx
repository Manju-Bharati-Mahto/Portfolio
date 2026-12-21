"use client";

import { ORIGIN } from "../../model/inbox/links";
import { Link2, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { createShareAction, deleteDashboardAction, revokeShareAction, updateDashboardAction } from "../../pages/dashboards/actions";
import type { Dashboard } from "../../slices/reports";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { useConfirm } from "../../ui/confirm";
import { Dialog } from "../../ui/dialog";
import { Checkbox, Field, Input, Select, Textarea } from "../../ui/input";
import { THEMES, type DashboardFilters } from "../../model/insights/widget-defs";
import { FieldFilters, type Options } from "./field-filters";

export function SettingsDialog({ onClose, meta, options, shares, onDeleted }: { onClose: () => void; meta: Dashboard; options: Options; shares: { token: string }[]; onDeleted: () => void }) {
  const [theme, setTheme] = useState(meta.theme);
  const [filters, setFilters] = useState<DashboardFilters>(meta.filters);
  const [copied, setCopied] = useState<string | null>(null);
  const setF = (k: "channel" | "priority" | "sentiment" | "status" | "tag", v: string) => setFilters({ ...filters, [k]: v || undefined });

  const [name, setName] = useState(meta.name);
  const [description, setDescription] = useState(meta.description);
  const [shared, setShared] = useState(meta.shared);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { confirm, confirmDialog } = useConfirm();
  return (
    <>
      <Dialog
        open
        onClose={onClose}
        title="Dashboard settings"
        error={error}
        footerStart={
          <Button variant="ghost" className="text-critical-ink" disabled={pending} onClick={async () => (await confirm({ title: `Delete the dashboard “${meta.name}”?`, description: "Its widgets are deleted and any public links stop working." })) && start(async () => { const r = await deleteDashboardAction(meta.id); if (r.ok) onDeleted(); else setError(r.error); })}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
        }
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button variant="primary" loading={pending} onClick={() => start(async () => { const r = await updateDashboardAction(meta.id, { name, description, shared, theme, filters: { ...filters, fields: (filters.fields ?? []).filter((f) => f.value) } }); if (r.ok) onClose(); else setError(r.error); })}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Name" htmlFor="d-name">
            <Input id="d-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Description" htmlFor="d-desc">
            <Textarea id="d-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <label className="flex items-center gap-2 text-[14px] text-text">
            <Checkbox checked={shared} onChange={(e) => setShared(e.target.checked)} /> Share with everyone on this brand
            <Badge tone={shared ? "good" : "neutral"}>{shared ? "Shared" : "Private"}</Badge>
          </label>
          <Field label="Theme" htmlFor="d-theme">
            <div className="flex flex-wrap items-center gap-2">
              <Select id="d-theme" value={theme} onChange={(e) => setTheme(e.target.value)} className="w-44">
                {THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </Select>
              <span className="flex gap-1" aria-hidden>
                {(THEMES.find((t) => t.id === theme)?.colors.length ? THEMES.find((t) => t.id === theme)!.colors : [1, 2, 3, 4, 5, 6].map((i) => `var(--series-${i})`)).map((c, i) => <span key={i} className="h-4 w-4 rounded-sm" style={{ background: c }} />)}
              </span>
            </div>
          </Field>
          <div>
            <div className="mb-1.5 text-[13.5px] font-semibold text-text">Dashboard filters <span className="font-normal text-text-3">(apply to every widget; a widget&apos;s own filter wins)</span></div>
            <div className="grid grid-cols-2 gap-2">
              <Select aria-label="Channel filter" value={filters.channel ?? ""} onChange={(e) => setF("channel", e.target.value)}><option value="">Any channel</option>{options.channels.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
              <Select aria-label="Priority filter" value={filters.priority ?? ""} onChange={(e) => setF("priority", e.target.value)}><option value="">Any priority</option>{["urgent", "high", "normal", "low"].map((c) => <option key={c} value={c}>{c}</option>)}</Select>
              <Select aria-label="Sentiment filter" value={filters.sentiment ?? ""} onChange={(e) => setF("sentiment", e.target.value)}><option value="">Any sentiment</option>{["positive", "neutral", "negative"].map((c) => <option key={c} value={c}>{c}</option>)}</Select>
              <Select aria-label="Tag filter" value={filters.tag ?? ""} onChange={(e) => setF("tag", e.target.value)}><option value="">Any tag</option>{options.tags.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
            </div>
            <FieldFilters fields={options.fields} classifications={options.classifications} value={{ fields: filters.fields ?? [], classificationIds: filters.classificationIds ?? [] }} onChange={(v) => setFilters({ ...filters, ...v })} />
          </div>
          <div className="rounded-md border border-border p-3">
            <div className="mb-1 flex items-center gap-2 text-[13.5px] font-semibold text-text"><Link2 className="h-4 w-4" /> Public links</div>
            <p className="mb-2 text-[13px] text-text-3">Anyone with a link can view this dashboard (read-only, live data) without signing in. Revoke a link to disable it. Links made in this demo are examples and open nothing.</p>
            {shares.map((l) => {
              const url = `${ORIGIN}/share/${l.token}`;
              return (
                <div key={l.token} className="mb-1.5 flex items-center gap-2">
                  <Input readOnly value={url} aria-label="Share link" className="min-w-0 flex-1 text-[13px]" onFocus={(e) => e.target.select()} />
                  <Button size="sm" onClick={() => navigator.clipboard?.writeText(url).then(() => setCopied(l.token), () => setError("The browser did not allow copying. Select the link and copy it yourself."))}>{copied === l.token ? "Copied" : "Copy"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => start(async () => { const r = await revokeShareAction(l.token); if (!r.ok) setError(r.error); })}>Revoke</Button>
                </div>
              );
            })}
            <Button size="sm" disabled={pending} onClick={() => start(async () => { const r = await createShareAction(meta.id); if (!r.ok) setError(r.error); })}><Plus className="h-3.5 w-3.5" /> Create public link</Button>
          </div>
        </div>
      </Dialog>
      {confirmDialog}
    </>
  );
}
