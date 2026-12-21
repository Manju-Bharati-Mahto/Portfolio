"use client";

import { useSynced } from "../../shim/synced";
import { Send, X } from "lucide-react";
import { useState } from "react";
import type { TicketDetail } from "../../model/inbox/store";
import { mergeAction } from "../../pages/inbox/actions";
import { toast } from "../../ui/toast";
import { ChannelIcon, statusLabel } from "./ui";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Checkbox, Input } from "../../ui/input";

export function Prop({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-1 text-[12.5px] font-medium tracking-wide text-text-3 uppercase">{label}</div>
      {children}
    </div>
  );
}
export function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mt-3 border-t border-border pt-2.5">
      <div className="mb-1 flex items-center justify-between gap-2"><span className="text-[12.5px] font-medium tracking-wide text-text-3 uppercase">{title}</span>{action}</div>
      {children}
    </div>
  );
}
export const SmallBtn = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => <button type="button" onClick={onClick} className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[12.5px] text-link hover:bg-surface-3">{children}</button>;

export function TeamInput({ value, teams, onSave, disabled }: { value: string | null; teams: string[]; onSave: (v: string | null) => void; disabled?: boolean }) {
  const [v, setV] = useSynced(value ?? "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if ((v.trim() || null) !== value) onSave(v.trim() || null); }}>
      <Input list="cx-teams" disabled={disabled} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => { if ((v.trim() || null) !== value) onSave(v.trim() || null); }} placeholder="No team" className="h-8 text-[13.5px]" aria-label="Team" />
      <datalist id="cx-teams">{teams.map((t) => <option key={t} value={t} />)}</datalist>
    </form>
  );
}

export function TagEditor({ tags, onAdd, onRemove, disabled }: { tags: string[]; onAdd: (t: string) => void; onRemove: (t: string) => void; disabled?: boolean }) {
  const [v, setV] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-1">
      {(tags ?? []).map((t, i) => (
        <span key={`${t}-${i}`} className="inline-flex items-center gap-0.5 rounded bg-surface-3 py-0.5 pr-0.5 pl-1.5 text-[13px] text-text-2">
          {t}{!disabled && <button onClick={() => onRemove(t)} className="rounded p-0.5 hover:bg-surface-2 hover:text-text" aria-label={`Remove tag ${t}`}><X className="h-3 w-3" /></button>}
        </span>
      ))}
      {!disabled && (
        <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV(""); } }}>
          <Input value={v} onChange={(e) => setV(e.target.value)} placeholder="+ add tag" className="h-7 w-24 text-[13px]" aria-label="Add tag" />
        </form>
      )}
    </div>
  );
}

export function MergeDialog({ brand, detail, onClose, onDone }: { brand: string; detail: TicketDetail; onClose: () => void; onDone: () => void }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [numbers, setNumbers] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const candidates = (detail.related ?? []).filter((r) => r.status !== "closed");
  const nums = numbers.split(/[\s,#]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const merge = async () => {
    if (busy || (!picked.size && !nums.length)) return;
    setBusy(true);
    setError(null);
    const r = await mergeAction(brand, detail.ticket.id, [...picked], nums);
    setBusy(false);
    if (r.ok) { toast(`Tickets merged into #${detail.ticket.number}`); onDone(); } else setError(r.error);
  };
  return (
    <Dialog open onClose={onClose} title={`Merge into #${detail.ticket.number}`} error={error} onSubmit={merge}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" loading={busy} disabled={busy || (!picked.size && !nums.length)}><Send className="h-3.5 w-3.5" />Merge</Button></>}>
      <div className="space-y-3 text-[14px]">
        <p className="text-[13.5px] text-text-2">Messages of the selected tickets move into this ticket; those tickets are closed and tagged “merged”.</p>
        {candidates.length > 0 ? (
          <div>
            <div className="mb-1 text-text-2">Other open tickets from this customer</div>
            {candidates.map((r) => (
              <label key={r.id} className="flex items-center gap-2 py-1">
                <Checkbox checked={picked.has(r.id)} onChange={(e) => setPicked((s) => { const n = new Set(s); if (e.target.checked) n.add(r.id); else n.delete(r.id); return n; })} />
                <ChannelIcon kind={r.channel_kind} className="text-text-3" />#{r.number} {r.subject} <span className="text-text-3">({statusLabel(r.status)})</span>
              </label>
            ))}
          </div>
        ) : <p className="text-text-3">This customer has no other open tickets.</p>}
        <div>
          <label className="mb-1 block text-text-2" htmlFor="merge-n">Or ticket numbers</label>
          <Input id="merge-n" value={numbers} onChange={(e) => setNumbers(e.target.value)} placeholder="e.g. 12, 15" />
        </div>
      </div>
    </Dialog>
  );
}
