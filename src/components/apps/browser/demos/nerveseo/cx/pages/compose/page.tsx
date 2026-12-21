"use client";

import { allRows } from "../../model/inbox/store";
import { emailSuggestions, signed } from "../../model/inbox/workspace";
import { me, useBrand, useData } from "../../data/common";
import { useQuery } from "../../shim/nav";
import Link from "../../shim/link";
import { BrandSwitcher } from "../../parts/brand-switcher";
import { ChannelIcon, StatusBadge, channelLabel } from "../../parts/inbox/ui";
import { ComposeForm } from "../../parts/ops/compose-form";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { CHANNELS } from "../../model/channels";
import { COMPOSE_CAPS, composeCap } from "../../model/ops/model";
import { timeAgo } from "../../base/format";


export default function ComposePage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const crumbs = [{ label: "CX" }, { label: "Compose message" }];
  const channels = d.channels.map((c) => ({ id: c.id, kind: c.kind, name: c.name, status: c.status as string, from_address: c.kind === "email" ? c.handle : null }));
  const replied = new Set(d.messages.filter((m) => m.direction === "in").map((m) => m.ticket_id));
  const recent = allRows(d).filter((t) => t.tags.includes("outbound")).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8).map((t) => ({ ...t, replied: replied.has(t.id), delivery: "sent" }));
  const email = CHANNELS.find((c) => c.kind === "email")!;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  return (
    <Page>
      <PageHeader
        title="Compose message"
        subject={brand.name}
        breadcrumbs={crumbs}
        description="Start a new outbound conversation on a connected channel. It becomes a ticket (waiting for the customer) and the customer's reply threads back into it."
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      <div className="grid gap-4 cxl:grid-cols-[minmax(0,1fr)_340px]">
        <ComposeForm
          brand={brand.id}
          me={{ id: d.me, name: me(d).name }}
          readOnly={brand.role === "viewer"}
          channels={channels.map((c) => ({ ...c, canStart: composeCap(c.kind).canStart && c.status !== "paused", how: composeCap(c.kind).how, needs: composeCap(c.kind).needs ?? null }))}
          agents={d.agents.map((a) => ({ id: a.id, name: a.name }))}
          allowedDomains={d.inbox.settings.allowedEmailDomains}
          hasSignature={signed(d)}
          suggestions={emailSuggestions(d)}
          initial={{ to: s("to"), name: s("name"), subject: s("subject") }}
          emailSetup={{ api: email.api, setup: email.setup }}
        />
        <div className="space-y-4">
          <Card>
            <CardHeader title="What each channel allows" description="Platform rules for company-initiated conversations." />
            <CardBody className="space-y-2.5 pt-0">
              {COMPOSE_CAPS.map((c) => (
                <div key={c.kind} className="text-[13.5px]">
                  <div className="flex items-center gap-1.5"><ChannelIcon kind={c.kind} className="text-text-3" /><span className="font-medium text-text">{channelLabel(c.kind)}</span><Badge tone={c.canStart ? "good" : "neutral"}>{c.canStart ? "Can start" : "Reply only"}</Badge>{channels.some((x) => x.kind === c.kind) && <Badge tone="info">Connected</Badge>}</div>
                  <p className="mt-0.5 text-text-2">{c.how}</p>
                  {c.needs && <p className="text-text-3">Needs: {c.needs}</p>}
                </div>
              ))}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Recently composed" description="Outbound conversations started here." href={`/cx/inbox?brand=${brand.id}&view=all&q=tag:outbound`} />
            <CardBody className="pt-0">
              {recent.length === 0 ? <p className="text-[13.5px] text-text-3">Nothing sent yet.</p> : (
                <ul className="space-y-2">
                  {recent.map((r) => (
                    <li key={r.id} className="text-[13.5px]">
                      <Link href={`/cx/inbox?brand=${brand.id}&view=all&t=${r.id}`} className="block truncate font-medium text-link hover:underline">#{r.number} {r.subject}</Link>
                      <div className="flex flex-wrap items-center gap-1.5 text-text-3">
                        <span className="truncate">{r.contact_email}</span><StatusBadge status={r.status} />
                        {r.delivery === "failed" ? <Badge tone="critical">Not sent</Badge> : r.replied ? <Badge tone="good">Replied</Badge> : <Badge>Awaiting reply</Badge>}
                        <span suppressHydrationWarning>{timeAgo(r.created_at)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </Page>
  );
}
