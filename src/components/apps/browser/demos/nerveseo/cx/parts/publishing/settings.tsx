"use client";

import { Trash2, UserPlus } from "lucide-react";
import { useRouter } from "../../shim/nav";
import { useState, useTransition } from "react";
import { addMemberAction, removeAccountAction, removeMemberAction, saveAccountAction, setRequireApprovalAction } from "../../pages/publishing/actions";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { useConfirm } from "../../ui/confirm";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Callout } from "../../ui/feedback";
import { Checkbox, Field, Input, Select } from "../../ui/input";
import { ChannelChip } from "./shared";

export type ConnectionItem = { kind: string; name: string; api: string; costNote: string; setup: string; account: string | null; connected: boolean; reason: string | null; publishApi: boolean };

const ID_HINT: Record<string, { label: string; placeholder: string; token: string; help: string }> = {
  facebook: { label: "Page ID", placeholder: "104000000000000", token: "Page access token", help: "Long-lived Page token with permission to publish and read engagement." },
  instagram: { label: "Instagram business account ID", placeholder: "17841000000000000", token: "Page access token (of the linked Page)", help: "Needs permission to publish content and read the account." },
  linkedin: { label: "Author URN", placeholder: "urn:li:organization:123456", token: "Access token", help: "Member token that may post for the company page." },
  x: { label: "User ID", placeholder: "2240000000", token: "OAuth 2.0 user access token", help: "Used for publishing, analytics, and liking / replying to X mentions from the platform." },
  youtube: { label: "Channel ID or @handle", placeholder: "@yourchannel", token: "OAuth token (optional)", help: "With a token from the channel's owner, the platform also uploads videos and replies to comments as your channel." },
  threads: { label: "Threads user ID", placeholder: "17841000000000000", token: "Threads access token", help: "Long-lived token that may publish (and delete) posts." },
  gbp: { label: "Location", placeholder: "accounts/123/locations/456", token: "OAuth access token", help: "Token that may manage this location." },
};

function run(start: (fn: () => Promise<void>) => void, fn: () => Promise<{ ok: boolean; error?: string }>, setError: (e: string | null) => void, done: () => void) {
  start(async () => {
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Failed.");
    else {
      setError(null);
      done();
    }
  });
}

function AccountForm({ brandId, c, canEdit }: { brandId: string; c: ConnectionItem; canEdit: boolean }) {
  const router = useRouter();
  const h = ID_HINT[c.kind];
  const [id, setId] = useState(c.account ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { confirm, confirmDialog } = useConfirm();
  if (!canEdit) return null;
  return (
    <div className="mt-3 grid gap-2 border-t border-border pt-3">
      <div className="grid gap-2 csm:grid-cols-2">
        <Field label={h.label} htmlFor={`acc-${c.kind}`}>
          <Input id={`acc-${c.kind}`} value={id} onChange={(e) => setId(e.target.value)} placeholder={h.placeholder} />
        </Field>
        <Field label={h.token} htmlFor={`tok-${c.kind}`} hint="The demo never asks for a real token.">
          <Input id={`tok-${c.kind}`} disabled placeholder="Stored encrypted" />
        </Field>
      </div>
      <p className="text-[13px] text-text-3">{h.help}</p>
      {error && <Callout tone="critical">{error}</Callout>}
      <div className="flex gap-2">
        <Button size="sm" variant="primary" disabled={pending || !id.trim()} onClick={() => run(start, () => saveAccountAction(brandId, c.kind, id), setError, () => router.refresh())}>
          Save account
        </Button>
        {c.account && (
          <Button size="sm" variant="ghost" disabled={pending} onClick={async () => (await confirm({ title: `Unlink ${c.name}?`, description: "The stored account and token are removed from this brand.", confirmLabel: "Unlink" })) && run(start, () => removeAccountAction(brandId, c.kind), setError, () => { setId(""); router.refresh(); })}>
            Unlink
          </Button>
        )}
      </div>
      {confirmDialog}
    </div>
  );
}

export function ConnectionsPanel({ brandId, items, canEdit }: { brandId: string; items: ConnectionItem[]; canEdit: boolean }) {
  return (
    <div className="grid gap-4 cmd:grid-cols-2">
      {items.map((c) => (
        <Card key={c.kind}>
          <CardHeader
            title={<span className="flex items-center gap-2"><ChannelChip kind={c.kind} /> {c.name}</span>}
            description={`${c.api} · ${c.costNote}`}
            actions={<Badge tone={c.connected ? "good" : c.account ? "warning" : "neutral"}>{c.connected ? "Connected" : c.account ? "Paused" : "Not connected"}</Badge>}
          />
          <CardBody className="text-[13.5px] text-text-2">
            <ul className="grid gap-1">
              <li>Publishing: {c.publishApi ? (c.connected ? "automatic at the scheduled time" : "posts can be planned and scheduled; they are marked “channel not connected” when due") : "no public API — publish manually and mark the post as published"}</li>
              <li>Analytics: {c.connected ? "read from the account" : "shown once connected"}</li>
              {c.account && <li>Account: <span className="font-mono">{c.account}</span></li>}
            </ul>
            {!c.connected && c.setup && <p className="mt-2">What it needs: {c.setup}</p>}
            <AccountForm brandId={brandId} c={c} canEdit={canEdit} />
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export type MemberItem = { user_id: string; name: string; email: string; team_role: string | null; roles: string[]; owner: boolean; explicit: string[] };

export function RolesPanel({ brandId, members, requireApproval, isOwner }: { brandId: string; members: MemberItem[]; requireApproval: boolean; isOwner: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"author" | "approver" | "tagger">("approver");
  const [req, setReq] = useState(requireApproval);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Card>
      <CardHeader title="Approval workflow & roles" description="Authors write and submit posts; approvers approve or request changes (pick several on a post to require all of them). Tag managers curate content tags. CX team admins/supervisors are approvers, agents are authors." />
      <CardBody className="grid gap-4">
        <label className="flex items-start gap-2 text-[14px]">
          <Checkbox
            className="mt-0.5"
            checked={req}
            disabled={!isOwner}
            onChange={(e) => {
              const on = e.target.checked;
              setReq(on);
              run(start, () => setRequireApprovalAction(brandId, on), (err) => { setError(err); if (err) setReq(!on); }, () => router.refresh());
            }}
          />
          <span>
            <span className="font-medium">Require approval before scheduling</span>
            <span className="block text-[13px] text-text-3">When on, posts must be approved first, and editing an approved post sends it back for approval.</span>
          </span>
        </label>
        <div className="divide-y divide-border rounded-md border border-border">
          {members.map((m) => (
            <div key={m.user_id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[14px]">
              <span className="min-w-0">
                <span className="font-medium">{m.name}</span> <span className="text-text-3">{m.email}</span>
                {m.team_role && <span className="ml-1 text-[13px] text-text-3">· {m.owner ? "owner" : `team ${m.team_role}`}</span>}
              </span>
              <span className="flex flex-wrap items-center gap-1">
                {m.roles.map((r) => <Badge key={r} tone={r === "approver" ? "brand" : "neutral"}>{r === "tagger" ? "tag manager" : r}</Badge>)}
                {!m.roles.length && <Badge>read-only</Badge>}
                {isOwner &&
                  m.explicit.map((r) => (
                    <Button key={r} size="sm" variant="ghost" title={`Remove explicit ${r} role`} disabled={pending} onClick={() => run(start, () => removeMemberAction(brandId, m.user_id, r), setError, () => router.refresh())}>
                      <Trash2 className="h-3.5 w-3.5" /> {r === "tagger" ? "tag manager" : r}
                    </Button>
                  ))}
              </span>
            </div>
          ))}
        </div>
        {isOwner && (
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Add by email" htmlFor="role-email" className="min-w-52 flex-1">
              <Input id="role-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@riverside.demo" />
            </Field>
            <Select value={role} onChange={(e) => setRole(e.target.value as "author" | "approver" | "tagger")} aria-label="Role" className="w-40">
              <option value="approver">Approver</option>
              <option value="author">Author</option>
              <option value="tagger">Tag manager</option>
            </Select>
            <Button disabled={pending || !email.trim()} onClick={() => run(start, () => addMemberAction(brandId, email, role), setError, () => { setEmail(""); router.refresh(); })}>
              <UserPlus className="h-4 w-4" /> Add
            </Button>
          </div>
        )}
        {error && <Callout tone="critical">{error}</Callout>}
      </CardBody>
    </Card>
  );
}
