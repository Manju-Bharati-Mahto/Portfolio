import { channelInfo } from "../channels";
import { ASSIGNMENT_TYPES } from "../admin/pure/queue";
import { myDashboard } from "../insights/reports";
import { isDone } from "@/lib/demos/nerveseo-cx";
import { dayBounds, loadTicketRows, messagesByTicket, within, type ReportCtx, type SP } from "./data";
import {
  avgSpan, breakSummary, countPerBucket, csatSummary, npsSummary, overdueTasks, PHONE_KINDS, queueTrend, responseRate, scoreDistribution, statusLogRows, surveyByAgent, surveyTrend,
  taskByAssignee, taskByClassification, taskByPriority, taskTiles, taskTrend, toLocal, waitingSummary, waitToAssign, type QueueStateRow, type SurveyRow, type TaskRow,
} from "./engagement-model";
import { pctChange, previousRange, replyTat, statusTile, ticketStats, timeSeries, TICKET_TILES, type DrillSpec, type Range } from "./model";
import { answersOf, hoursCfg, invitesOf, queueRows, statusSpells, surveysOf, taskClasses, waitingTickets, type Answer } from "./sources";

export function engagementBase(ctx: ReportCtx, source: DrillSpec["source"], extra: Partial<Omit<DrillSpec, "title" | "source">> = {}): Omit<DrillSpec, "title"> {
  return { source, range: ctx.filters.range, interval: ctx.filters.interval, ...(source === "tickets" ? { basis: "created" as const } : {}), ...extra };
}

/* ── Tasks ─────────────────────────────────────────────────────────────── */

function loadTasks(ctx: ReportCtx, span: Range, assignee: string | null): TaskRow[] {
  const { d } = ctx;
  const b = dayBounds(span, ctx.offsetMin);
  const classOf = taskClasses(d);
  const numbers = new Map(d.tickets.map((t) => [t.id, t.number]));
  const names = new Map(d.agents.map((a) => [a.id, a.name]));
  return d.tasks.filter((k) => within(k.created_at, b) && (!assignee || k.assignee_id === assignee)).sort((x, y) => y.created_at.localeCompare(x.created_at)).map((k) => {
    const filed = classOf(k);
    return {
      id: k.id, number: k.number, title: k.title, status: k.status, priority: k.priority, assigneeId: k.assignee_id, assignee: k.assignee_id ? (names.get(k.assignee_id) ?? null) : null,
      classificationId: filed.id, classification: filed.label, at: toLocal(k.created_at, ctx.offsetMin)!, dueAt: k.due_at, completedAt: k.completed_at, createdAt: k.created_at, ticketNumber: k.ticket_id ? (numbers.get(k.ticket_id) ?? null) : null,
    };
  });
}

export function taskReportView(ctx: ReportCtx, mine: string | null) {
  const now = Date.now();
  const { range, interval } = ctx.filters;
  const rows = loadTasks(ctx, range, mine);
  const tiles = taskTiles(rows, now), before = taskTiles(loadTasks(ctx, previousRange(range), mine), now);
  return {
    empty: rows.length === 0,
    everHadTasks: ctx.d.tasks.some((k) => !mine || k.assignee_id === mine),
    tiles,
    change: { total: pctChange(tiles.total, before.total), done: pctChange(tiles.byStatus.done, before.byStatus.done), overdue: pctChange(tiles.overdue, before.overdue) },
    trend: taskTrend(rows, range, interval),
    byPriority: taskByPriority(rows),
    byAssignee: mine ? [] : taskByAssignee(rows, now),
    byClassification: taskByClassification(rows),
    overdue: overdueTasks(rows, now, 50),
  };
}

/* ── Surveys ───────────────────────────────────────────────────────────── */

function surveyRows(ctx: ReportCtx, span: Range, answers: Answer[], where: { survey?: string; kind?: string }): SurveyRow[] {
  const b = dayBounds(span, ctx.offsetMin);
  const names = new Map(ctx.d.agents.map((a) => [a.id, a.name]));
  return answers.filter((a) => within(a.created_at, b) && (where.survey ? a.survey.id === where.survey : a.survey.kind === (where.kind ?? "csat"))).map((a) => ({
    id: a.id, surveyId: a.survey.id, kind: a.survey.kind, score: a.score, comment: a.comment, sentiment: a.sentiment, at: toLocal(a.created_at, ctx.offsetMin)!,
    agentId: a.agentId, agent: a.agentId ? (names.get(a.agentId) ?? null) : null, ticketId: a.ticket?.id ?? null, ticketNumber: a.ticket?.number ?? null, contact: a.contact,
  }));
}

export function csatReportView(ctx: ReportCtx, sp: SP) {
  const { range, interval } = ctx.filters;
  const surveys = surveysOf(ctx.d);
  const answers = answersOf(ctx.d);
  const csatSurveys = surveys.filter((s) => s.kind === "csat");
  const selected = csatSurveys.some((s) => s.id === sp.survey) ? sp.survey! : "";
  const where = selected ? { survey: selected } : { kind: "csat" };
  const rows = surveyRows(ctx, range, answers, where);
  const npsRows = surveyRows(ctx, range, answers, { kind: "nps" });
  const b = dayBounds(range, ctx.offsetMin);
  const asked = new Set(csatSurveys.map((s) => s.id));
  const invited = invitesOf(ctx.d, answers).filter((i) => within(i.created_at, b) && (selected ? i.survey === selected : asked.has(i.survey)));
  const sum = csatSummary(rows), before = csatSummary(surveyRows(ctx, previousRange(range), answers, where));
  const invites = invited.length, responded = invited.filter((i) => i.responded).length;
  return {
    surveys: csatSurveys.map((s) => ({ id: s.id, name: s.name, paused: s.status === "paused" })),
    noSurveys: csatSurveys.length === 0,
    hasNps: surveys.some((s) => s.kind === "nps"),
    selected,
    selectedName: selected ? csatSurveys.find((s) => s.id === selected)!.name : "All CSAT surveys",
    empty: rows.length === 0,
    summary: sum,
    change: { responses: pctChange(sum.responses, before.responses), average: pctChange(sum.average, before.average), satisfied: pctChange(sum.satisfiedPct, before.satisfiedPct) },
    nps: npsSummary(npsRows.map((r) => r.score)),
    npsResponses: npsRows.length,
    invites,
    responded,
    responseRate: responseRate(responded, invites),
    distribution: scoreDistribution(rows, 1, 5),
    trend: surveyTrend(rows, range, interval),
    byAgent: surveyByAgent(rows),
    comments: rows.filter((r) => r.comment.trim()).slice(0, 40),
    drillDims: (selected ? { survey: selected } : { kind: "csat" }) as Record<string, string>,
  };
}

/* ── Queue ─────────────────────────────────────────────────────────────── */

export function queueReportView(ctx: ReportCtx) {
  const { d } = ctx;
  const now = Date.now();
  const { range, interval } = ctx.filters;
  const b = dayBounds(range, ctx.offsetMin);
  const all = queueRows(d);
  const q = d.settings.queue;
  const info = d.settings.agentInfo ?? {};
  const rows: QueueStateRow[] = all.filter((r) => within(r.queuedAt, b) || within(r.assignedAt, b)).map((r) => ({ ticketId: r.ticket.id, queuedAt: r.queuedAt, assignedAt: r.assignedAt }));
  const spells = statusSpells(d);
  const log = statusLogRows(spells, range, ctx.offsetMin, now);
  const trend = queueTrend(rows, range, interval, ctx.offsetMin);
  const waiting = waitingTickets(d);
  const oldest = waiting.map((t) => toLocal(t.created_at, ctx.offsetMin)!.slice(0, 10)).sort()[0];
  const agents = d.agents.filter((a) => a.inQueue).map((a) => {
    const open = all.filter((r) => r.inQueue && r.ticket.assignee_id === a.id);
    const capacity = info[a.id]?.capacity ?? q.maxPerAgent ?? 5;
    return {
      id: a.id, name: a.name, team: a.teams[0] ?? null, status: a.status, statusName: a.statusName, since: info[a.id]?.since ?? spells.find((s) => s.name === a.name && !s.ended_at)?.started_at ?? null, paused: a.paused,
      capacity, load: open.length, overrun: open.length > capacity, lastAssignedAt: all.filter((r) => r.ticket.assignee_id === a.id && r.assignedAt).map((r) => r.assignedAt!).sort().pop() ?? null,
    };
  });
  const count = (s: string) => agents.filter((a) => a.status === s).length;
  return {
    settings: {
      enabled: q.enabled ?? true, assignment: ASSIGNMENT_TYPES.find((t) => t.value === q.assignmentType)?.label ?? ASSIGNMENT_TYPES[0].label, maxPerAgent: q.maxPerAgent ?? 5, cleanupMinutes: q.cleanupMinutes ?? null,
      resetOnStatus: q.resetOnStatus ?? false, resetAfterMinutes: q.resetAfterMinutes ?? 0, removeOn: q.removeOn ?? [], segments: q.segments?.length ?? 0, byTimezone: q.byTimezone ?? false,
    },
    hasHistory: all.length > 0 || spells.length > 0,
    waiting: { ...waitingSummary(waiting.map((t) => ({ queuedAt: t.queued_at })), now), window: oldest ? { from: oldest, to: ctx.today } : null },
    inQueueAssigned: all.filter((r) => r.inQueue && r.ticket.assignee_id).length,
    trend,
    totals: { queued: trend.reduce((s, r) => s + r.queued, 0), assigned: trend.reduce((s, r) => s + r.assigned, 0) },
    wait: waitToAssign(rows, range, ctx.offsetMin),
    agents,
    agentStatus: { available: count("available"), break: count("break"), offline: count("offline") },
    log: log.slice(0, 100),
    breaks: breakSummary(log),
  };
}

/* ── My Dashboard ──────────────────────────────────────────────────────── */

export function myDashboardView(ctx: ReportCtx, user: { id: string; name: string }) {
  const { d } = ctx;
  const { range, interval } = ctx.filters;
  const b = dayBounds(range, ctx.offsetMin);
  const mine = loadTicketRows(ctx, range).filter((r) => r.agent === user.id);
  const ids = new Set(mine.map((r) => r.ticketId));
  const threads = [...messagesByTicket(d)].filter(([id]) => ids.has(id)).flatMap(([, list]) => list.filter((m) => m.direction !== "note"));
  const sent = d.messages.filter((m) => m.author_user_id === user.id && within(m.created_at, b));
  const replies = sent.filter((m) => m.direction === "out");
  const tasks = loadTasks(ctx, range, user.id);
  const tickets = d.tickets.filter((t) => ids.has(t.id));
  const tat = replyTat(threads);
  const statusKeys = TICKET_TILES.filter((x) => x.id !== "total" && x.id !== "assign_pending").map((x) => x.id);
  const activity = timeSeries(mine, range, interval, (r) => [statusTile(r.status ?? "")], statusKeys);
  const perBucket = countPerBucket(replies.map((r) => toLocal(r.created_at, ctx.offsetMin)!), range, interval);
  return {
    empty: mine.length === 0 && replies.length === 0 && tasks.length === 0,
    stats: ticketStats(mine.map((r) => ({ status: r.status ?? "", in_queue: !!r.inQueue, assignee_id: r.agent ?? null }))),
    statusKeys,
    replies: replies.length,
    repliedTickets: new Set(replies.map((r) => r.ticket_id)).size,
    openNow: d.tickets.filter((t) => t.assignee_id === user.id && !isDone(t)).length,
    notes: sent.filter((m) => m.direction === "note").length,
    tat: { average: tat.average, first: tat.first, second: tat.second, third: tat.third, averageReplies: tat.averageReplies, measured: tat.measured },
    frt: avgSpan(tickets, (x) => x.created_at, (x) => x.first_response_at),
    closeTat: avgSpan(tickets.filter((x) => x.resolved_at), (x) => x.created_at, (x) => x.resolved_at),
    activity: activity.map((row, i) => ({ ...row, replies: perBucket[i]?.count ?? 0 }) as Record<string, number | string> & { key: string }),
    tasks: { ...taskTiles(tasks, Date.now()), total: tasks.length },
    today: myDashboard(d, user, hoursCfg(d)),
  };
}

/* ── Calls ─────────────────────────────────────────────────────────────── */

export function callsView(ctx: ReportCtx) {
  const { d } = ctx;
  const info = channelInfo("phone");
  const calls = loadTicketRows(ctx, ctx.filters.range).filter((r) => r.mediaType === "phone");
  const names = new Map(d.agents.map((a) => [a.id, a.name]));
  const byAgent = new Map<string, number>();
  for (const r of calls) byAgent.set(r.agent ?? "none", (byAgent.get(r.agent ?? "none") ?? 0) + 1);
  return {
    info: info ? { name: info.name, api: info.api, cost: info.cost, costNote: info.costNote, env: info.env, setup: info.setup } : null,
    // Riverside has no telephone line connected, so the pages show what connecting one would give
    available: d.channels.some((c) => c.kind === "phone"),
    everCalls: d.tickets.filter((t) => PHONE_KINDS.includes(t.channel_kind)).length,
    calls: calls.length,
    stats: ticketStats(calls.map((r) => ({ status: r.status ?? "", in_queue: !!r.inQueue, assignee_id: r.agent ?? null }))),
    trend: timeSeries(calls, ctx.filters.range, ctx.filters.interval, () => ["calls"], ["calls"]),
    byAgent: [...byAgent.entries()].map(([id, n]) => ({ id, name: id === "none" ? "Unassigned" : (names.get(id) ?? "Unknown user"), calls: n })).sort((a, b) => b.calls - a.calls),
  };
}
