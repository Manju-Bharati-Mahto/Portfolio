"use client";

import { useSubmit } from "./ticket-dialogs";
import { useState } from "react";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { cn } from "@/lib/cn";
import { saveSettingsAction, saveSignatureAction } from "../../pages/inbox/actions";
import { Callout } from "../../ui/feedback";
import { AttachButton, PendingFiles, useUploads } from "./uploads";
import { Segmented, Tabs } from "../../ui/tabs";
import { usePrefs } from "./prefs";
import { Field, Checkbox, Input, Textarea } from "../../ui/input";
import type { InboxSettings } from "../../model/inbox/model";

const Toggle = ({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className={cn("flex items-start gap-2 py-1.5 text-[14px]", disabled && "opacity-60")}>
    <Checkbox className="mt-0.5" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span><span className="text-text">{label}</span>{hint && <span className="block text-[13px] text-text-3">{hint}</span>}</span>
  </label>
);

export function SettingsDialog({ brand, canAdmin, settings, signature, onClose }: { brand: string; canAdmin: boolean; settings: InboxSettings; signature: { body: string; imageFileId: string | null; imageUrl: string | null; enabled: boolean }; onClose: () => void }) {
  const { prefs, setPrefs } = usePrefs();
  const [st, setSt] = useState(settings);
  const [domains, setDomains] = useState(settings.allowedEmailDomains.join(", "));
  const [sig, setSig] = useState(signature);
  const uploads = useUploads(brand);
  const s = useSubmit(() => {});
  const [saved, setSaved] = useState<string | null>(null);
  const img = uploads.files.at(-1);
  return (
    <Dialog open onClose={onClose} size="lg" title="Inbox settings" description="Your workspace preferences apply to you only; ticket settings apply to everyone on this brand." error={s.error} initialFocus="none">
      <Tabs variant="pill" tabs={[
        {
          id: "view", label: "My workspace", content: (
            <div className="space-y-2 px-1 pt-2">
              <div className="flex flex-wrap items-center gap-2 text-[14px]"><span className="w-32 text-text-2">List layout</span><Segmented value={prefs.layout} onChange={(v) => setPrefs({ layout: v })} options={[{ value: "ticket", label: "Ticket view" }, { value: "chat", label: "Chat view" }]} /></div>
              <div className="flex flex-wrap items-center gap-2 text-[14px]"><span className="w-32 text-text-2">Messages</span><Segmented value={prefs.align} onChange={(v) => setPrefs({ align: v })} options={[{ value: "split", label: "Left-right aligned" }, { value: "left", label: "Left aligned" }]} /></div>
              <div className="flex flex-wrap items-center gap-2 text-[14px]"><span className="w-32 text-text-2">Translate into</span><Input className="h-8 w-44" value={prefs.translateTo} onChange={(e) => setPrefs({ translateTo: e.target.value })} aria-label="Translation language" /></div>
              <Toggle label="Normal date" hint="Show absolute dates and times instead of “2 hours ago”." checked={prefs.absoluteDates} onChange={(v) => setPrefs({ absoluteDates: v })} />
              <Toggle label="Alert me on new tickets" hint="Play a sound when a new ticket arrives in the list." checked={prefs.soundNewTicket} onChange={(v) => setPrefs({ soundNewTicket: v })} />
              <Toggle label="Sound on new message" hint="Play a sound when the customer writes in the conversation you have open." checked={prefs.soundNewMessage} onChange={(v) => setPrefs({ soundNewMessage: v })} />
              <Toggle label="Enter to send" hint="Enter sends, Shift+Enter adds a new line (otherwise ⌘/Ctrl+Enter sends)." checked={prefs.enterToSend} onChange={(v) => setPrefs({ enterToSend: v })} />
              <Toggle label="Collapse email threads" hint="Email tickets show messages newest first, older ones collapsed." checked={prefs.emailCollapsed} onChange={(v) => setPrefs({ emailCollapsed: v })} />
              <p className="pt-1 text-[13px] text-text-3">Saved automatically.</p>
            </div>
          ),
        },
        {
          id: "sig", label: "Signature", content: (
            <div className="space-y-3 px-1 pt-2">
              <Toggle label="Add my signature to email replies" checked={sig.enabled} onChange={(v) => setSig({ ...sig, enabled: v })} />
              <Field label="Signature" htmlFor="sig-b" hint="Plain text; links as [text](https://…)."><Textarea id="sig-b" rows={4} value={sig.body} onChange={(e) => setSig({ ...sig, body: e.target.value })} placeholder={"Priya Sanghvi\nCustomer Care · Acme\n[acme.com](https://acme.com)"} /></Field>
              <div className="flex flex-wrap items-center gap-3">
                {(img?.url ?? sig.imageUrl) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img?.url ?? sig.imageUrl!} alt="Signature image" className="max-h-14 rounded border border-border bg-white p-1" />
                )}
                <AttachButton uploads={uploads} label={sig.imageUrl || img ? "Replace image" : "Add image (logo)"} className="border border-border" />
                {(sig.imageFileId || img) && <Button size="sm" variant="ghost" onClick={() => { uploads.clear(); setSig({ ...sig, imageFileId: null, imageUrl: null }); }}>Remove image</Button>}
              </div>
              <PendingFiles uploads={uploads} />
              <div className="flex items-center justify-end gap-2">
                {saved === "sig" && <span className="text-[13.5px] text-good-ink">Saved</span>}
                <Button variant="primary" size="sm" loading={s.busy} disabled={uploads.busy} onClick={async () => { setSaved(null); if (await s.submit(saveSignatureAction(brand, { body: sig.body, enabled: sig.enabled, imageFileId: img?.id ?? sig.imageFileId }))) setSaved("sig"); }}>Save signature</Button>
              </div>
            </div>
          ),
        },
        {
          id: "ticket", label: "Ticket settings", content: (
            <div className="space-y-1 px-1 pt-2">
              {!canAdmin && <Callout tone="info" className="mb-2">Only brand admins can change ticket settings.</Callout>}
              <Toggle disabled={!canAdmin} label="Status change required with every reply" hint="Agents must pick a status (WIP, Follow-up, Resolved…) when replying; no “reply only”." checked={st.requireStatusOnReply} onChange={(v) => setSt({ ...st, requireStatusOnReply: v })} />
              <Toggle disabled={!canAdmin} label="Reopen WIP tickets when the customer replies" checked={st.reopenWip} onChange={(v) => setSt({ ...st, reopenWip: v })} />
              <Toggle disabled={!canAdmin} label="Close tickets when replied" hint="A reply closes the ticket unless the agent picks another status (live chat excepted). If the customer writes again, that is a new ticket." checked={st.closeOnReply} onChange={(v) => setSt({ ...st, closeOnReply: v })} />
              <Toggle disabled={!canAdmin} label="Public / Private message tabs" hint="Split One Ticket View into customer-facing and internal messages." checked={st.publicPrivateTabs} onChange={(v) => setSt({ ...st, publicPrivateTabs: v })} />
              <Toggle disabled={!canAdmin} label="Merge contacts that share a phone number" hint="Automatic, unless both contacts have different email addresses." checked={st.autoMergePhone} onChange={(v) => setSt({ ...st, autoMergePhone: v })} />
              <div className="grid gap-3 pt-2 csm:grid-cols-2">
                <Field label="Lock tickets after (days)" htmlFor="st-lock" hint="Resolved/closed tickets become read-only; 0 = never."><Input id="st-lock" type="number" min={0} max={3650} disabled={!canAdmin} value={st.lockDays} onChange={(e) => setSt({ ...st, lockDays: Number(e.target.value) })} /></Field>
                <Field label="Allowed email domains" htmlFor="st-dom" hint="Escalate / forward / compose only to these (empty = any)."><Input id="st-dom" disabled={!canAdmin} value={domains} onChange={(e) => setDomains(e.target.value)} placeholder="acme.com, partner.in" /></Field>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                {saved === "ticket" && <span className="text-[13.5px] text-good-ink">Saved</span>}
                <Button variant="primary" size="sm" loading={s.busy} disabled={s.busy || !canAdmin} onClick={async () => { setSaved(null); if (await s.submit(saveSettingsAction(brand, { ...st, allowedEmailDomains: domains.split(/[\s,;]+/).filter(Boolean) }))) setSaved("ticket"); }}>Save ticket settings</Button>
              </div>
            </div>
          ),
        },
      ]} />
    </Dialog>
  );
}
