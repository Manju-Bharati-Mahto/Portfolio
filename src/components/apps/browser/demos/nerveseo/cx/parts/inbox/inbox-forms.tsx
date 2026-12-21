"use client";

import { AlarmClock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useRouter } from "../../shim/nav";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Field, Input, Select, Textarea } from "../../ui/input";
import { dateTimeLabel } from "../../base/format";
import { nowIso, useData } from "../../data/common";
import { dismissReminderAction, newTicketAction } from "../../pages/inbox/actions";
import { playAlert } from "./prefs";

/** Reminders whose time has come, checked once a minute while the inbox is open. */
export function ReminderPopup({ brand }: { brand: string }) {
  const d = useData();
  const [now, setNow] = useState(nowIso);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const router = useRouter();
  const rang = useRef(0);
  useEffect(() => {
    const t = setInterval(() => setNow(nowIso()), 60_000);
    return () => clearInterval(t);
  }, []);
  const shown = d.inbox.reminders.filter((r) => !r.fired_at && r.remind_at <= now && r.user_ids.includes(d.me) && !hidden.has(r.id)).flatMap((r) => {
    const t = d.tickets.find((x) => x.id === r.ticket_id);
    return t ? [{ ...r, number: t.number, subject: t.subject }] : [];
  });
  useEffect(() => {
    if (shown.length > rang.current) playAlert("ticket");
    rang.current = shown.length;
  }, [shown.length]);
  const dismiss = (id: string) => void dismissReminderAction(brand, id);
  if (!shown.length) return null;
  return (
    <Dialog
      open
      onClose={() => setHidden((h) => new Set([...h, ...shown.map((r) => r.id)]))}
      size="sm"
      title={shown.length > 1 ? `${shown.length} reminders` : "Reminder"}
      initialFocus="none"
      footer={shown.length > 1 ? <Button variant="ghost" onClick={() => shown.forEach((r) => dismiss(r.id))}>Dismiss all</Button> : undefined}
    >
      <ul className="space-y-3">
        {shown.map((r) => (
          <li key={r.id} className="rounded-md border border-border p-2.5">
            <div className="flex items-center gap-1.5 text-[13px] text-text-3"><AlarmClock className="h-3.5 w-3.5 text-warning-ink" /><span>{dateTimeLabel(r.remind_at)}</span> · set by {r.created_by_name}</div>
            <div className="mt-0.5 text-[14px] font-medium text-text">#{r.number} {r.subject}</div>
            {r.note && <p className="mt-0.5 text-[14px] text-text-2">{r.note}</p>}
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" onClick={() => dismiss(r.id)}>Dismiss</Button>
              <Button size="sm" variant="primary" onClick={() => { dismiss(r.id); router.push(`/cx/inbox?brand=${brand}&view=all&t=${r.ticket_id}`); }}>Open ticket</Button>
            </div>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export function FilterSelect({ label, value, onChange, options }: { label: string; value?: string; onChange: (v: string | null) => void; options: [string, string][] }) {
  return (
    <Select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={cn("h-7 w-auto max-w-full min-w-0 py-0 text-[13px]", value && "border-link text-link")} aria-label={label}>
      <option value="">{label}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </Select>
  );
}
export function BulkSelect({ label, onPick, options }: { label: string; onPick: (v: string) => void; options: [string, string][] }) {
  return (
    <Select value="" onChange={(e) => e.target.value && onPick(e.target.value)} className="h-7 w-auto py-0 text-[13px]" aria-label={`Set ${label.toLowerCase()}`}>
      <option value="">{label}…</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </Select>
  );
}
export function BulkTag({ onAdd }: { onAdd: (t: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV(""); } }}>
      <Input value={v} onChange={(e) => setV(e.target.value)} placeholder="+ tag" className="h-7 w-24 text-[13px]" aria-label="Add tag" />
    </form>
  );
}

export function NewTicket({ brand, onClose, onCreated }: { brand: string; onClose: () => void; onCreated: (id: string) => void }) {
  const empty = { name: "", email: "", phone: "", subject: "", body: "", channel: "phone" };
  const [f, setF] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const create = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await newTicketAction(brand, f);
    setBusy(false);
    if (r.ok) onCreated(r.data.id); else setError(r.error);
  };
  return (
    <Dialog open onClose={onClose} size="lg" title="New ticket" description="Log a conversation that happened outside connected channels (phone, walk-in, etc.)."
      error={error}
      onSubmit={create}
      footerStart={<Button variant="ghost" disabled={busy} onClick={() => { setF(empty); setError(null); }}>Reset</Button>}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" loading={busy}>Create ticket</Button></>}>
      <div className="space-y-3">
        <div className="grid gap-3 csm:grid-cols-3">
          <Field label="Customer name" htmlFor="nt-n"><Input id="nt-n" autoFocus value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Email" htmlFor="nt-e"><Input id="nt-e" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Phone" htmlFor="nt-p"><Input id="nt-p" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        </div>
        <div className="grid gap-3 csm:grid-cols-[1fr_140px]">
          <Field label="Subject" htmlFor="nt-s"><Input id="nt-s" value={f.subject} onChange={(e) => set("subject", e.target.value)} /></Field>
          <Field label="Source" htmlFor="nt-c">
            <Select id="nt-c" value={f.channel} onChange={(e) => set("channel", e.target.value)}>
              <option value="phone">Phone</option><option value="email">Email</option><option value="other">Other</option>
            </Select>
          </Field>
        </div>
        <Field label="What the customer said" htmlFor="nt-b"><Textarea id="nt-b" rows={5} value={f.body} onChange={(e) => set("body", e.target.value)} /></Field>
      </div>
    </Dialog>
  );
}
