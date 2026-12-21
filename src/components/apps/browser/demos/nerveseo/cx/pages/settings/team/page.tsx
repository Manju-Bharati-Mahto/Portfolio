"use client";

import { useData } from "../../../data/common";
import { slaTargetMap } from "../../../model/admin/leaderboard";
import { listMembers, listTeams } from "../../../model/admin/people";
import { editorRefs } from "../../../model/admin/refs";
import { PRIORITIES, slaCompliance } from "../../../model/insights/metrics";
import { HoursPanel, MembersPanel, SlaPanel, TeamsPanel } from "../../../parts/insights/team-settings";
import { Badge } from "../../../ui/badge";
import { TabsNav } from "../../../ui/tabs";
import { Page, SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { EscalationsPanel, TatRulesPanel } from "./tat-client";

/** How the last 30 days went against the targets, by priority. */
function slaStats(d: ReturnType<typeof useData>) {
  const now = new Date(), from = new Date(now.getTime() - 30 * 86_400_000).toISOString(), tickets = d.tickets.filter((t) => t.created_at > from);
  return Object.fromEntries(PRIORITIES.map((p) => [p, slaCompliance(tickets.filter((t) => t.priority === p), now, slaTargetMap(d))]));
}

export default function TeamPage() {
  const d = useData();
  const ctx = useSettingsPage("Team & SLAs");
  const { brand, tab = "members" } = ctx;
  const members = listMembers(d), teams = listTeams(d), refs = editorRefs(d), { hours, slaPolicies: policies, sla: tatRules, escalations } = d.settings;
  const stats = tab === "sla" ? slaStats(d) : {};
  const h = (t: string) => tabHref("/cx/settings/team", brand.id, t);
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="Who works on this brand, when you are open, and how fast you promise to respond."
        meta={
          <>
            <Badge tone="neutral">{members.length} member{members.length === 1 ? "" : "s"}</Badge>
            <Badge tone={policies.length ? "good" : "warning"}>{policies.length ? `${policies.length} SLA polic${policies.length === 1 ? "y" : "ies"}` : "No SLA policies"}</Badge>
          </>
        }
      />
      <TabsNav
        className="mb-4"
        items={[
          { href: h("members"), label: "Members", count: members.length },
          { href: h("teams"), label: "Teams", count: teams.length },
          { href: h("hours"), label: "Business hours" },
          { href: h("sla"), label: "SLA policies", count: policies.length },
          { href: h("tat"), label: "TAT rules", count: tatRules.length },
          { href: h("escalation"), label: "Escalation", count: escalations.length },
        ]}
      />
      {tab === "tat" ? (
        <TatRulesPanel brand={brand.id} rules={tatRules} refs={refs} />
      ) : tab === "escalation" ? (
        <EscalationsPanel brand={brand.id} list={escalations} refs={refs} />
      ) : tab === "teams" ? (
        <TeamsPanel brand={brand.id} teams={teams} />
      ) : tab === "hours" ? (
        <HoursPanel brand={brand.id} timezone={hours.timezone} hours={hours.hours} holidays={hours.holidays} />
      ) : tab === "sla" ? (
        <SlaPanel brand={brand.id} policies={policies} stats={stats} />
      ) : (
        <MembersPanel brand={brand.id} members={members} teams={teams} />
      )}
    </Page>
  );
}
