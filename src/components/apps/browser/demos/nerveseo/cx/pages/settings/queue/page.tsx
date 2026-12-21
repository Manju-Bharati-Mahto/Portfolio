"use client";

import { agentName, useData } from "../../../data/common";
import { bulkCloseOptions, queueAgents, waitingTickets } from "../../../model/admin/queue";
import { Badge } from "../../../ui/badge";
import { TabsNav } from "../../../ui/tabs";
import { Page, SettingsHeader, tabHref, useSettingsPage } from "../admin-kit/page";
import { CloseOldTicketsPanel } from "./close-old-client";
import { QueueAgentsPanel, QueueSettingsPanel, SegmentsPanel, StatusesPanel, WaitingPanel } from "./queue-client";

const PATH = "/cx/settings/queue";

export default function QueuePage() {
  const d = useData();
  const ctx = useSettingsPage("Queue & assignment");
  const { brand, tab = "settings" } = ctx;
  const { queue: settings, statuses, admin, teamInfo, statusLog } = d.settings;
  const agents = queueAgents(d), waiting = waitingTickets(d);
  const zones = d.teams.map((name) => ({ team_id: name, name, timezone: teamInfo[name]?.timezone ?? null, start_time: teamInfo[name]?.start ?? null, end_time: teamInfo[name]?.end ?? null }));
  const log = statusLog.map((l) => ({ ...l, name: agentName(d, l.user) ?? "Former member" })).sort((a, b) => b.started_at.localeCompare(a.started_at));
  const timer = { showQueueTimer: admin.showQueueTimer, queueTimerMinutes: admin.queueTimerMinutes };
  const available = agents.filter((a) => a.status === "available" && !a.paused).length;
  return (
    <Page>
      <SettingsHeader
        ctx={ctx}
        description="Hand tickets to agents automatically: five assignment types, per-agent limits and office hours, breaks with time limits, customer segments and queue cleanup."
        meta={<><Badge tone={!settings.enabled ? "neutral" : settings.paused ? "warning" : "good"}>{!settings.enabled ? "Queue off" : settings.paused ? "Queue paused" : "Queue on"}</Badge><Badge>{available} of {agents.length} agents available</Badge><Badge tone="info">{waiting.filter((w) => !w.queue_agent).length} waiting</Badge></>}
      />
      <TabsNav className="mb-4" items={[
        { href: tabHref(PATH, brand.id, "settings"), label: "Settings" },
        { href: tabHref(PATH, brand.id, "agents"), label: "Agents", count: agents.length },
        { href: tabHref(PATH, brand.id, "statuses"), label: "Statuses & hours", count: statuses.length },
        { href: tabHref(PATH, brand.id, "segments"), label: "Segments", count: settings.segments.length },
        { href: tabHref(PATH, brand.id, "live"), label: "Live queue", count: waiting.length },
        { href: tabHref(PATH, brand.id, "close"), label: "Close old tickets" },
      ]} />
      {tab === "agents" ? <QueueAgentsPanel brand={brand.id} agents={agents} statuses={statuses} />
        : tab === "statuses" ? <StatusesPanel brand={brand.id} statuses={statuses} zones={zones} />
        : tab === "segments" ? <SegmentsPanel brand={brand.id} settings={settings} timer={timer} userGroups={d.settings.userGroups.map((g) => ({ id: g.id, name: g.name, members: g.memberIds.length }))} />
        : tab === "close" ? <CloseOldTicketsPanel brand={brand.id} brandName={brand.name} options={bulkCloseOptions(d)} />
        : tab === "live" ? <WaitingPanel brand={brand.id} waiting={waiting} agents={agents} log={log} timerMinutes={admin.queueTimerMinutes} />
        : <QueueSettingsPanel brand={brand.id} settings={settings} timer={timer} />}
    </Page>
  );
}
