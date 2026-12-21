"use client";

import { useMemo } from "react";
import Link from "../../shim/link";
import { useSearchParams } from "../../shim/nav";
import { Page, PageHeader } from "../../shell/page";
import { Badge } from "../../ui/badge";
import { Callout } from "../../ui/feedback";
import { useBrand, useData } from "../../data/common";
import { ASSIGNMENT_TYPES } from "../../model/admin/pure/queue";
import { queueAgents } from "../../model/admin/queue";
import { ticketSignals } from "../../model/insights/signals";
import { SETTABLE_STATUSES } from "../../model/inbox/model";
import { streamPageData } from "../../model/inbox/page-data";
import { getTicket, inboxStats, listCanned, listSeverities, listTickets, panelCounts, type TicketFilters, VIEWS, viewCounts, type View } from "../../model/inbox/store";
import { streamDateRange } from "../../model/inbox/stream";
import { listeningCards } from "../../model/inbox/streams";
import { ticketBookmarks } from "../../model/ops/bookmarks";
import { waitLabel } from "../../model/ops/model";
import { queuedTickets, unqueued } from "../../model/ops/queued";
import { listTasks } from "../../model/ops/tasks";
import type { CxData } from "../../store";
import { BrandSwitcher } from "../brand-switcher";
import { InboxClient } from "./inbox-client";

const TYPES = ["all", "actionable", "nonactionable", "listening"];
const TITLES = { inbox: "Conversations", queued: "Queued tickets" };

/** Conversations and the queue are one screen: the queue adds its own numbers, controls and order. */
export function InboxView({ queue = false }: { queue?: boolean }) {
  const d = useData(), brand = useBrand(), sp = useSearchParams();
  const title = queue ? TITLES.queued : TITLES.inbox;
  const s = (k: string) => sp.get(k) ?? undefined;
  const view = (queue ? "queued" : VIEWS.some((v) => v.id === s("view")) ? s("view") : "open") as View;
  const from = s("from"), to = s("to");
  const keep = (k: string) => [k, s(k)] as const;
  const filters: TicketFilters = {
    view, ...Object.fromEntries(["q", "channel", "priority", "status", "tag", "team", "sentiment", "profile", "topic", "escalated", "email", "severity", "assignee", "group", "media", "post", "scope", "lang", "attach", "cls"].map(keep)),
    reviewed: s("reviewed") === "1" ? "1" : undefined, ...streamDateRange(queue && !from && !to ? "all" : from, to), sort: s("sort") ?? (queue ? "oldest" : "latest"), assignee: s("assignee"),
  };
  const picked = (s("type") ?? "").split(",").filter((x) => TYPES.includes(x));
  const types = new Set(picked.length ? picked : [view === "all" ? "all" : "actionable"]);
  if (types.has("all")) TYPES.forEach((x) => types.add(x));
  const anyTickets = types.has("actionable") || types.has("nonactionable");
  const kind = types.has("actionable") && types.has("nonactionable") ? undefined : types.has("actionable") ? ("actionable" as const) : types.has("nonactionable") ? ("nonactionable" as const) : undefined;

  const who = queue && (s("who") === "all" || s("assignee")) ? "all" : "mine";
  const agentIds = queue && who === "all" ? queueAgents(d).map((a) => a.id) : [];
  const chosen = who === "all" ? (filters.assignee ?? "").split(",").filter((x) => x && x !== "none") : [];
  const scope = !queue ? "overall" : who === "mine" ? "mine" : chosen.length ? "people" : "team";
  const people = scope === "mine" ? [d.me] : scope === "people" ? chosen : agentIds;
  const list = { ...filters, group: filters.group === "all" ? undefined : filters.group, actionable: kind, ...(queue && who === "mine" ? { assignee: d.me } : {}) };
  const sd = useMemo(() => streamPageData(d), [d]);
  const ticketId = s("t") ?? s("ticket");
  const selected = ticketId ? getTicket(d, ticketId) : null;
  const qd = queue ? queueData(d, who) : null;
  const channels = d.channels;
  const policies = d.settings.slaPolicies.length;
  return (
    <Page wide>
      <PageHeader
        title={title}
        subject={brand.name}
        breadcrumbs={[{ label: "CX" }, { label: "Conversations" }, ...(queue ? [{ label: title }] : [])]}
        meta={qd ? qd.meta : (
          <>
            <Badge tone="info">{channels.filter((c) => c.status !== "paused").length} channels</Badge>
            <Badge>{policies ? `SLA policies for ${policies} of 4 priorities (others: 1h / 24h)` : "Default SLA: 1h first response · 24h resolution"}</Badge>
          </>
        )}
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />}
      />
      {queue && who === "mine" && (
        <Callout tone="info" className="mb-4" title="Queued tickets go to agents only">
          You don&apos;t receive tickets from the queue, so none are queued to you. <Link href={`/cx/inbox/queued?brand=${brand.id}&who=all`} className="text-link hover:underline">View the team queue →</Link>
        </Callout>
      )}
      {qd && !d.settings.queue.enabled && (
        <Callout tone="warning" className="mb-4" title="Automatic assignment is off">
          Tickets only enter this queue while the queue is on. <Link href={`/cx/settings/queue?brand=${brand.id}`} className="text-link hover:underline">Turn it on in Settings → Queue &amp; assignment →</Link>
        </Callout>
      )}
      <InboxClient
        brand={{ id: brand.id, name: brand.name }}
        me={sd.ctx.me}
        role={brand.role}
        filters={filters}
        tickets={anyTickets ? listTickets(d, list) : []}
        counts={viewCounts(d, list)}
        stats={queue ? inboxStats(d, people) : inboxStats(d)}
        statsFor={{ scope, people, agents: agentIds }}
        agents={sd.ctx.agents}
        teams={d.teams}
        tags={sd.options.tags}
        canned={listCanned(d)}
        channels={channels.map((c) => ({ id: c.id, kind: c.kind, name: c.name }))}
        selected={selected}
        ai
        topics={d.topics.map((t) => ({ id: t.id, name: t.name }))}
        severities={listSeverities(d)}
        prefs={sd.prefs}
        settings={d.inbox.settings}
        signature={{ ...d.settings.signature, imageFileId: null, imageUrl: null }}
        hasSignature={d.settings.signature.enabled && !!d.settings.signature.body.trim()}
        hasEmail={channels.some((c) => c.kind === "email" && c.status !== "paused")}
        emailSuggestions={[...new Set([...d.agents.map((a) => a.email), ...d.contacts.flatMap((c) => (c.email ? [c.email] : []))])].slice(0, 60)}
        fieldDefs={d.settings.fields.filter((f) => f.scope === "ticket" && !f.hidden)}
        tree={sd.classificationTree}
        signals={selected ? ticketSignals(d, selected.ticket.id) : null}
        quickActions={d.settings.quickActions.map((q) => ({ id: q.id, name: q.name, description: q.description }))}
        groups={d.clusters.map((g) => ({ id: g.id, name: g.name }))}
        panel={panelCounts(d, list)}
        ops={selected ? { tasks: listTasks(d, { ticketId: selected.ticket.id }), bookmarks: ticketBookmarks(d, selected.ticket.id) } : null}
        act={s("act") ?? null}
        scopeOptions={sd.scope}
        agentStates={sd.ctx.agentStates}
        listening={types.has("listening") ? listeningCards(d, filters) : []}
        queue={qd ? { controls: qd.controls, positions: qd.positions } : undefined}
        more={{ types: [["actionable", "Actionable tickets"], ["nonactionable", "Non-actionable (ignored / spam)"], ["listening", "Listening mentions"]], sentiment: true, status: SETTABLE_STATUSES.map((x) => [x.id, x.label] as [string, string]), assignees: sd.options.assignees, priority: true, tags: sd.options.tags, languages: sd.options.languages, attach: true, classifications: sd.options.classifications }}
      />
    </Page>
  );
}

function queueData(d: CxData, who: "mine" | "all") {
  const q = queuedTickets(d), waiting = q.rows.filter((r) => !r.assignee_id), now = Date.now();
  const oldest = waiting.length ? Math.max(0, ...waiting.map((r) => now - Date.parse(r.queued_at))) : null;
  const mine = q.agents.find((a) => a.id === d.me), next = [...waiting].sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9))[0];
  const type = ASSIGNMENT_TYPES.find((t) => t.value === q.settings.assignmentType);
  return {
    positions: Object.fromEntries(q.rows.map((r) => [r.id, r.position])),
    meta: (
      <>
        <Badge tone={!q.settings.enabled ? "neutral" : q.settings.paused ? "warning" : "good"}>{!q.settings.enabled ? "Queue off" : q.settings.paused ? "Queue paused" : "Queue on"}</Badge>
        {type && <Badge>{type.label}</Badge>}
        <Badge tone="info">{waiting.length} waiting · {q.rows.length - waiting.length} assigned</Badge>
        <Badge>{q.agents.length} {q.agents.length === 1 ? "agent" : "agents"} in rotation</Badge>
        {oldest != null && <Badge tone={oldest > 3_600_000 ? "warning" : "neutral"}>Longest wait {waitLabel(oldest)}</Badge>}
      </>
    ),
    controls: {
      brand: d.brand.id, me: { status: mine ? (mine.statusId ?? mine.status) : null, inQueue: !!mine, paused: !!mine?.paused, pausedByAdmin: !!mine?.pausedBy && mine.pausedBy !== d.me }, statuses: d.settings.statuses.map((x) => ({ id: x.id, name: x.name })),
      nextId: next?.id ?? null, canManage: true, readOnly: false, enabled: q.settings.enabled, queuePaused: q.settings.paused, unqueued: unqueued(d).length, who,
    },
  };
}
