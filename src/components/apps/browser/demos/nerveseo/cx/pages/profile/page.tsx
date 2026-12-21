"use client";

import { me, say, useBrand, useData } from "../../data/common";
import { KeyRound } from "lucide-react";
import Link from "../../shim/link";
import { Avatar } from "../../parts/inbox/ui";
import { NameForm, PrefsForm, SignatureForm } from "../../parts/ops/profile-forms";
import { Page, PageHeader } from "../../shell/page";
import { Badge, type Tone } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import type { CxRole } from "../../model/context";
import { dateLabel } from "../../base/format";

const ROLE_LABEL: Record<CxRole, string> = { owner: "Owner", admin: "Admin", supervisor: "Supervisor", agent: "Agent", viewer: "Viewer" };
const ROLE_TONE: Record<CxRole, Tone> = { owner: "brand", admin: "info", supervisor: "info", agent: "neutral", viewer: "neutral" };
const ROLE_HINT: Record<CxRole, string> = {
  owner: "Owns this brand: full access; paid API calls count against your budget.",
  admin: "Manage settings, team and all data.",
  supervisor: "Assign tickets, review quality, see reports.",
  agent: "Handle assigned conversations.",
  viewer: "Read-only access to reports.",
};

export default function ProfilePage() {
  const d = useData(), brand = useBrand(), user = me(d), { signature, notify, inboxPrefs } = d.settings;
  const crumbs = [{ label: "CX" }, { label: "My profile" }];
  const team = user.teams.join(", ") || null;

  return (
    <Page>
      <PageHeader
        title="My profile"
        subject={user.name || user.email}
        breadcrumbs={crumbs}
        description="Your name, email signature and notification preferences across the CX workspace."
      />
      <div className="grid grid-cols-1 gap-4 clg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader title="Account" description="How teammates see you on tickets, notes and tasks." actions={<Button size="sm" variant="secondary" onClick={() => say("You signed in with a demo account, so there is no password to change.")}><KeyRound className="h-3.5 w-3.5" /> Change password</Button>} />
            <CardBody>
              <NameForm name={user.name} email={user.email} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Email signature" description={<>For <span className="font-medium text-text-2">{brand.name}</span>. Each brand has its own signature; switch brand in the header to edit another.</>} />
            <CardBody>
              <SignatureForm key={brand.id} brand={brand.id} brandName={brand.name} body={signature.body} enabled={signature.enabled} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Notifications & inbox" description="Changes save as you toggle. These apply to you in every brand." />
            <CardBody>
              <PrefsForm notify={notify} inbox={inboxPrefs} />
            </CardBody>
          </Card>
        </div>
        <div className="min-w-0 space-y-4">
          <Card>
            <CardBody className="pt-4">
              <div className="flex items-center gap-3">
                <Avatar name={user.name || user.email} className="h-11 w-11 text-[15px]" />
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold text-text">{user.name || "No name set"}</div>
                  <div className="truncate text-[13.5px] text-text-3">{user.email}</div>
                </div>
              </div>
              <dl className="mt-3 space-y-1.5 text-[13.5px]">
                <div className="flex justify-between gap-2"><dt className="text-text-3">Role in {brand.name}</dt><dd><Badge tone={ROLE_TONE[brand.role]}>{ROLE_LABEL[brand.role]}</Badge></dd></div>
                <div className="flex justify-between gap-2"><dt className="text-text-3">Team</dt><dd className="text-text">{team ?? "n/a"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-text-3">Member since</dt><dd className="text-text">{dateLabel(user.created_at)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-text-3">Account created</dt><dd className="text-text">{dateLabel(user.created_at)}</dd></div>
              </dl>
              <p className="mt-3 text-[13px] text-text-3">{ROLE_HINT[brand.role]}</p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="My brands" description={"1 brand you can open in CX."} />
            <CardBody className="px-0 pb-1">
              <ul className="divide-y divide-border">
                {[{ ...brand, team }].map((m) => (
                  <li key={m.id} className="flex min-w-0 items-center gap-2 px-4 py-2">
                    <div className="min-w-0 flex-1">
                      <Link href={`/cx/profile?brand=${m.id}`} className={`block truncate text-[14px] font-medium hover:text-link ${m.id === brand.id ? "text-link" : "text-text"}`}>{m.name}</Link>
                      <div className="truncate text-[13px] text-text-3">{m.domain}{m.team ? ` · ${m.team}` : ""}</div>
                    </div>
                    <Badge tone={ROLE_TONE[m.role]}>{ROLE_LABEL[m.role]}</Badge>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>
    </Page>
  );
}
