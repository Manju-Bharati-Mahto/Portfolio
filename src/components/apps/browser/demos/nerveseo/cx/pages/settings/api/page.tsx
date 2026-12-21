"use client";

import { ORIGIN } from "../../../model/inbox/links";
import { useData } from "../../../data/common";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { TabsNav } from "../../../ui/tabs";
import { SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { ApiDocsPanel, ExternalApisPanel, TokensPanel, WebhooksPanel } from "./api-client";

const PATH = "/cx/settings/api";
const base = `${ORIGIN}/api/cx/v1`;

export default function ApiPage() {
  const d = useData(), ctx = useSettingsPage("API & webhooks");
  const { brand } = ctx;
  const tab = ctx.tab ?? "tokens";
  const { tokens, webhooks: hooks, externalApis: apis } = d.settings;
  const deliveries = d.settings.deliveries.slice(0, 50).map((x) => ({ ...x, state: x.status, response_code: x.http_status, error: x.last_error, next_attempt_at: x.created_at }));
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="A REST API for tickets, messages, classifications and fields; signed webhooks for events; and External APIs that bring your own systems' data into tickets."
        meta={<><Badge tone="info">{tokens.filter((t) => !t.revoked_at).length} active tokens</Badge><Badge>{hooks.filter((w) => w.active).length} webhooks</Badge><Badge>{apis.length} External APIs</Badge></>}
      />
      <TabsNav className="mb-4" items={[
        { href: tabHref(PATH, brand.id, "tokens"), label: "Tokens" },
        { href: tabHref(PATH, brand.id, "webhooks"), label: "Webhooks", count: hooks.length },
        { href: tabHref(PATH, brand.id, "external"), label: "External APIs", count: apis.length },
        { href: tabHref(PATH, brand.id, "docs"), label: "Reference" },
      ]} />
      {tab === "webhooks" ? <WebhooksPanel brand={brand.id} hooks={hooks} deliveries={deliveries} />
        : tab === "external" ? <ExternalApisPanel brand={brand.id} apis={apis} />
        : tab === "docs" ? <ApiDocsPanel base={base} />
        : <TokensPanel brand={brand.id} tokens={tokens} base={base} />}
    </Page>
  );
}
