"use client";

import { useData } from "../../../data/common";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { TabsNav } from "../../../ui/tabs";
import { SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { editorRefs } from "../../../model/admin/refs";
import { AlertLogPanel, AlertsPanel, IntegrationsPanel } from "./alerts-client";

const PATH = "/cx/settings/alerts";

export default function AlertsPage() {
  const d = useData(), ctx = useSettingsPage("Alerts");
  const { brand } = ctx, tab = ctx.tab ?? "alerts";
  const { alerts, integrations, alertLog } = d.settings;
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="Keyword, channel and sentiment alerts on new tickets and listening mentions, delivered in the app, by email (with a CSV if you like), to Slack or to Telegram."
        meta={<><Badge tone="info">{alerts.filter((a) => a.active).length} active</Badge><Badge tone={integrations.slack.connected ? "good" : "neutral"}>Slack</Badge><Badge tone={integrations.telegram.connected ? "good" : "neutral"}>Telegram</Badge></>}
      />
      <TabsNav className="mb-4" items={[
        { href: tabHref(PATH, brand.id, "alerts"), label: "Alerts", count: alerts.length },
        { href: tabHref(PATH, brand.id, "integrations"), label: "Slack & Telegram" },
        { href: tabHref(PATH, brand.id, "log"), label: "Delivery log" },
      ]} />
      {tab === "integrations" ? <IntegrationsPanel brand={brand.id} integrations={integrations} />
        : tab === "log" ? <AlertLogPanel log={alertLog.slice(0, 100).map((l) => ({ ...l, alert: l.name, ok: l.status === "sent" }))} />
        : <AlertsPanel brand={brand.id} alerts={alerts} integrations={integrations} channels={editorRefs(d).channels} />}
    </Page>
  );
}
