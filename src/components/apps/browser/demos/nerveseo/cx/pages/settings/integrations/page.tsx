"use client";

import { useData } from "../../../data/common";
import { Code2, ExternalLink, KeyRound, PlugZap, Send, Sparkles, Webhook } from "lucide-react";
import Link from "../../../shim/link";
import type { ReactNode } from "react";
import { NetworkIcon } from "../../../parts/network-icon";
import { AiProviders } from "../../../parts/settings/ai-providers";
import { ApiKeyMap } from "../../../parts/settings/api-key-map";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { CHANNELS } from "../../../model/channels";
import { aiCards, credentialStatus } from "../../../model/admin/credentials";
import { networkName } from "../../../model/admin/pure/settings";
import { SettingsHeader, useSettingsPage } from "../admin-kit/page";

function Block({ icon, title, action, children }: { icon: ReactNode; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-surface shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 csm:px-5">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold text-text">{icon}{title}</h2>
        {action}
      </div>
      <div className="px-4 py-3 csm:px-5">{children}</div>
    </section>
  );
}
const more = (href: string, label: string) => <Link href={href} className="inline-flex items-center gap-1 text-[13.5px] text-link hover:underline">{label}<ExternalLink className="h-3 w-3" /></Link>;

export default function IntegrationsPage() {
  const d = useData(), ctx = useSettingsPage("Integrated Apps");
  const id = ctx.brand.id, s = d.settings;
  const channels = [...new Set(d.channels.map((c) => c.kind))].sort().map((kind) => {
    const list = d.channels.filter((c) => c.kind === kind);
    return { kind, n: list.length, active: list.filter((c) => c.status === "active").length, errors: list.filter((c) => c.status === "error" || s.profiles[c.id]?.last_error).length };
  });
  const pub = Object.entries(d.publish.accounts).map(([kind, label]) => ({ kind, label }));
  const tokens = s.tokens.filter((x) => !x.revoked_at), lastUsed = tokens.map((x) => x.last_used_at ?? "").sort().pop() || null;
  const hooks = s.webhooks, apis = s.externalApis;
  const alertsInt = (["slack", "telegram"] as const).filter((kind) => s.integrations[kind].connected).map((kind) => ({ kind }));
  const b = (p: string) => `${p}?brand=${id}`;
  const cards = aiCards(s), writer = cards.find((c) => c.keySet);
  const host = (u: string) => { try { return new URL(u).host; } catch { return u; } };
  return (
    <Page>
      <SettingsHeader ctx={ctx} description="Everything connected to this brand, in one place. Manage each item on its own settings page." />

      <div className="mb-4">
        <Block icon={<Sparkles className="h-4 w-4 text-text-2" />} title="AI providers">
          <AiProviders brand={id} cards={cards} choices={s.aiChoices} />
        </Block>
      </div>
      <div className="grid grid-cols-1 gap-4 cxl:grid-cols-2">
        <Block icon={<PlugZap className="h-4 w-4 text-text-2" />} title="Connected profiles and connectors" action={more(b("/cx/settings/channels"), "Omni-Channel Setup")}>
          {channels.length ? (
            <ul className="divide-y divide-border text-[14px]">
              {channels.map((c) => (
                <li key={c.kind} className="flex items-center gap-2 py-2">
                  <NetworkIcon kind={c.kind} className="h-4 w-4 text-text-2" />
                  <span className="flex-1 text-text">{networkName(c.kind)}</span>
                  <span className="text-text-2">{c.n} profile{c.n === 1 ? "" : "s"}</span>
                  {c.errors ? <Badge tone="critical">{c.errors} error</Badge> : <Badge tone="good">{c.active} active</Badge>}
                </li>
              ))}
            </ul>
          ) : <p className="py-2 text-[14px] text-text-3">No profiles connected yet.</p>}
        </Block>
        <Block icon={<Send className="h-4 w-4 text-text-2" />} title="Publishing accounts" action={more(b("/cx/publishing"), "Publishing")}>
          {pub.length ? (
            <ul className="divide-y divide-border text-[14px]">
              {pub.map((a) => <li key={a.kind} className="flex items-center gap-2 py-2"><NetworkIcon kind={a.kind} className="h-4 w-4 text-text-2" /><span className="flex-1 text-text">{CHANNELS.find((c) => c.kind === a.kind)?.name ?? a.kind}</span><span className="truncate text-text-2">{a.label || "Connected"}</span></li>)}
            </ul>
          ) : <p className="py-2 text-[14px] text-text-3">No publishing accounts connected.</p>}
        </Block>
        <Block icon={<KeyRound className="h-4 w-4 text-text-2" />} title="API tokens" action={more(b("/cx/settings/api"), "API & webhooks")}>
          <p className="py-1 text-[14px] text-text-2">{tokens.length ? <>{tokens.length} active token{tokens.length === 1 ? "" : "s"} for the REST API at <code>/api/cx/v1</code>{lastUsed ? <> · last used {lastUsed.slice(0, 10)}</> : " · never used"}.</> : "No API tokens. Create one to read and update tickets from other systems."}</p>
        </Block>
        <Block icon={<Webhook className="h-4 w-4 text-text-2" />} title="Outbound webhooks" action={more(b("/cx/settings/api"), "Manage")}>
          {hooks.length ? (
            <ul className="divide-y divide-border text-[14px]">
              {hooks.map((h, i) => <li key={i} className="flex items-center gap-2 py-2"><span className="min-w-0 flex-1 truncate text-text">{h.name || host(h.url)}</span><span className="truncate text-text-3">{host(h.url)}</span>{h.active ? <Badge tone={h.last_status && h.last_status >= 400 ? "critical" : "good"}>{h.last_status ? `HTTP ${h.last_status}` : "Active"}</Badge> : <Badge>Off</Badge>}</li>)}
            </ul>
          ) : <p className="py-2 text-[14px] text-text-3">No webhooks.</p>}
        </Block>
        <Block icon={<Code2 className="h-4 w-4 text-text-2" />} title="External APIs and alert channels" action={more(b("/cx/settings/api"), "Manage")}>
          {apis.length || alertsInt.length ? (
            <ul className="divide-y divide-border text-[14px]">
              {apis.map((a, i) => <li key={`a${i}`} className="flex items-center gap-2 py-2"><span className="flex-1 text-text">{a.name}</span><span className="text-text-3">enriches {a.target}s</span>{a.active ? <Badge tone="good">Active</Badge> : <Badge>Off</Badge>}</li>)}
              {alertsInt.map((a) => <li key={a.kind} className="flex items-center gap-2 py-2"><span className="flex-1 text-text capitalize">{a.kind}</span><span className="text-text-3">alert delivery</span><Badge tone="good">Connected</Badge></li>)}
            </ul>
          ) : <p className="py-2 text-[14px] text-text-3">No external lookups or alert channels configured.</p>}
        </Block>
        <div className="cxl:col-span-2">
          <Block icon={<KeyRound className="h-4 w-4 text-text-2" />} title="API keys & where they're used" action={more("/settings?tab=integrations", "SEO Settings")}>
            <p className="mb-3 text-[13.5px] text-text-2">Server keys are set by your administrator and shared by the SEO and CX workspaces. Keys that CX uses come first.</p>
            <ApiKeyMap items={credentialStatus(s)} llm={writer ? `${writer.company} (${writer.model})` : null} brandId={id} />
          </Block>
        </div>
      </div>
    </Page>
  );
}
