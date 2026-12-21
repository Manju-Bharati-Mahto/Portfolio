"use client";

import { useData } from "../../../data/common";
import { AutomationClient } from "../../../parts/inbox/automation-client";
import { Page } from "../../../shell/page";
import { Badge } from "../../../ui/badge";
import { TabsNav } from "../../../ui/tabs";
import { SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { editorRefs } from "../../../model/admin/refs";
import { AutomationsPanel, QuickActionsPanel } from "./v2-client";

const PATH = "/cx/settings/automation";

export default function AutomationPage() {
  const d = useData(), ctx = useSettingsPage("Automation");
  const { brand } = ctx;
  const tab = ctx.tab ?? "automations";
  const { automations: autos, quickActions: quick, rules, canned } = d.settings;
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="Automations act on new tickets and customer replies; quick actions are one-click macros for agents; classic routing rules and canned responses keep working alongside."
        meta={<><Badge tone="info">{autos.filter((a) => a.active).length} active automations</Badge><Badge>{quick.length} quick actions</Badge></>}
      />
      <TabsNav className="mb-4" items={[
        { href: tabHref(PATH, brand.id, "automations"), label: "Automations", count: autos.length },
        { href: tabHref(PATH, brand.id, "quick"), label: "Quick actions", count: quick.length },
        { href: tabHref(PATH, brand.id, "routing"), label: "Routing & canned", count: rules.length + canned.length },
      ]} />
      {tab === "routing" ? (
        <AutomationClient brand={brand.id} rules={rules} canned={canned} agents={d.agents.filter((a) => a.role !== "viewer")} teams={d.teams} />
      ) : tab === "quick" ? (
        <QuickActionsPanel brand={brand.id} list={quick} refs={editorRefs(d)} />
      ) : (
        <AutomationsPanel brand={brand.id} list={autos} refs={editorRefs(d)} />
      )}
    </Page>
  );
}
