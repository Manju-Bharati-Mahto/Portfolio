/** Nerve Signal CX demo, listening and crisis: spike detection, crisis events, playbooks, and tickets made from mentions. */
import { slaDue, type CxCore, type CxMention, type CxTicket, type Priority } from "./nerveseo-cx.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/* ── Spike detection ───────────────────────────────────────────────────── */

export interface SpikeSettings {
  volumeZ: number;
  negativeZ: number;
  minMentions: number;
  baselineDays: number;
  windowHours: number;
}
export interface CrisisSettings extends SpikeSettings {
  escalationOwner: string;
  notify: boolean;
  autoTicket: boolean;
  autoTicketAll: boolean;
  autoTicketEvery: boolean;
  ratingDrop: number;
  trendingAlerts: boolean;
}
export const DEFAULT_CRISIS: CrisisSettings = { volumeZ: 3, negativeZ: 3, minMentions: 5, baselineDays: 14, windowHours: 24, escalationOwner: "", notify: true, autoTicket: false, autoTicketAll: false, autoTicketEvery: false, ratingDrop: 0.5, trendingAlerts: true };

export interface Bucket {
  start: string;
  end: string;
  total: number;
  negative: number;
}
export interface ZStat {
  value: number;
  mean: number;
  sd: number;
  z: number;
  triggered: boolean;
}
export interface SpikeResult {
  ready: boolean;
  reason?: string;
  window: { start: string; end: string };
  baselineWindows: number;
  volume: ZStat;
  negative: ZStat;
  triggered: boolean;
  kind: "volume" | "negative" | "both" | null;
  severity: "warning" | "critical" | null;
}
/** One thing that was said, at one time: a mention, or a ticket from a social channel. */
export interface Said {
  id: string;
  kind: "mention" | "ticket";
  at: string;
  negative: boolean;
  reach: number | null;
}

/** Equal windows up to `now`, oldest first. The last one is the window being judged. Windows from before `since` are unknown, not zero. */
export function bucketize(rows: Pick<Said, "at" | "negative">[], now: number, windowHours: number, baselineWindows: number, since?: number | null): Bucket[] {
  const w = windowHours * HOUR;
  const n = baselineWindows + 1;
  const first = now - n * w;
  const out: Bucket[] = Array.from({ length: n }, (_, i) => ({ start: new Date(first + i * w).toISOString(), end: new Date(first + (i + 1) * w).toISOString(), total: 0, negative: 0 }));
  for (const r of rows) {
    const t = Date.parse(r.at);
    if (!(t > first && t <= now)) continue;
    const b = out[Math.min(n - 1, Math.floor((t - first) / w))];
    b.total++;
    if (r.negative) b.negative++;
  }
  return since ? out.filter((b, i) => i === n - 1 || Date.parse(b.start) >= since) : out;
}

/** The spread is never taken as smaller than √mean or 1, so a quiet topic does not alarm over one extra post. */
export function zScore(value: number, baseline: number[]) {
  if (!baseline.length) return { mean: 0, sd: 0, z: 0 };
  const mean = sum(baseline) / baseline.length;
  const sd = Math.max(Math.sqrt(sum(baseline.map((b) => (b - mean) ** 2)) / baseline.length), Math.sqrt(mean), 1);
  return { mean, sd, z: (value - mean) / sd };
}

export const MIN_BASELINE = 3;
export function detectSpike(buckets: Bucket[], s: SpikeSettings): SpikeResult {
  const base = buckets.slice(0, -1);
  const now = buckets[buckets.length - 1];
  const v = zScore(now.total, base.map((b) => b.total));
  const n = zScore(now.negative, base.map((b) => b.negative));
  const ready = base.length >= MIN_BASELINE;
  const volume = { value: now.total, ...v, triggered: ready && now.total >= s.minMentions && v.z >= s.volumeZ };
  const negative = { value: now.negative, ...n, triggered: ready && now.negative >= Math.max(2, Math.ceil(s.minMentions / 2)) && n.z >= s.negativeZ };
  const kind = volume.triggered && negative.triggered ? "both" : volume.triggered ? "volume" : negative.triggered ? "negative" : null;
  const critical = (volume.triggered && v.z >= s.volumeZ * 2) || (negative.triggered && n.z >= s.negativeZ * 1.5) || kind === "both";
  return {
    ready,
    reason: ready ? undefined : `Needs at least ${MIN_BASELINE} baseline windows of data (has ${base.length}).`,
    window: { start: now.start, end: now.end },
    baselineWindows: base.length,
    volume,
    negative,
    triggered: !!kind,
    kind,
    severity: kind ? (critical ? "critical" : "warning") : null,
  };
}

/** 0 to 100: how fast it grows, how unhappy it is and how far it travels. One low part pulls the whole score down. */
export function riskScore(x: { volumeZ: number; negative: number; mentions: number; reach: number | null }) {
  const velocity = 1 - Math.exp(-Math.max(0, x.volumeZ) / 3);
  const negativity = 0.2 + 0.8 * Math.min(1, x.mentions ? x.negative / x.mentions : 0);
  const reach = x.reach !== null ? Math.min(1, Math.log10(1 + x.reach) / 6) : Math.min(1, Math.log10(1 + x.mentions) / 3);
  const score = x.mentions ? Math.round(100 * Math.cbrt(velocity * negativity * reach)) : 0;
  return { score, band: score >= 70 ? "high" : score >= 40 ? "elevated" : "low", velocity, negativity, reach, reachKnown: x.reach !== null } as const;
}
export type Risk = ReturnType<typeof riskScore>;

/* ── Recovery after an event ───────────────────────────────────────────── */

export interface DayCount {
  date: string;
  total: number;
  negative: number;
}
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function dailyCounts(rows: Pick<Said, "at" | "negative">[], from: string, to: string): DayCount[] {
  const days = new Map<string, DayCount>();
  for (let t = Date.parse(from.slice(0, 10)); t <= Date.parse(to.slice(0, 10)); t += DAY) days.set(isoDay(t), { date: isoDay(t), total: 0, negative: 0 });
  for (const r of rows) {
    const d = days.get(r.at.slice(0, 10));
    if (!d) continue;
    d.total++;
    if (r.negative) d.negative++;
  }
  return [...days.values()];
}

/** Daily volume against the days before the event. Recovered means the last 7 days are back near normal in both size and mood. */
export function recoveryCurve(daily: DayCount[], eventStart: string, now: number, baselineDays = 14) {
  const start = eventStart.slice(0, 10);
  const before = daily.filter((d) => d.date < start).slice(-baselineDays);
  const after = daily.filter((d) => d.date >= start);
  const total = sum(before.map((d) => d.total));
  const volume = before.length && total ? total / before.length : null;
  const negativeShare = total ? (sum(before.map((d) => d.negative)) / total) * 100 : null;
  const index = (n: number) => (volume ? (n / volume) * 100 : null);
  const points = after.map((d, day) => ({ day, date: d.date, volumeIndex: index(d.total), negativeShare: d.total ? (d.negative / d.total) * 100 : null, baselineIndex: volume ? 100 : null, baselineNegative: negativeShare }));
  const milestones = [30, 60, 90].map((day) => {
    const date = isoDay(Date.parse(start) + day * DAY);
    if (date > isoDay(now)) return { day, date, reached: false, volumeIndex: null, negativeShare: null, recovered: null };
    const week = after.filter((d) => d.date <= date).slice(-7);
    const n = sum(week.map((d) => d.total));
    const at = week.length ? index(n / week.length) : null;
    const neg = n ? (sum(week.map((d) => d.negative)) / n) * 100 : null;
    return { day, date, reached: true, volumeIndex: at, negativeShare: neg, recovered: at === null || negativeShare === null ? null : at <= 125 && (neg ?? 0) <= negativeShare + 5 };
  });
  return { baseline: { days: before.length, volume, negativeShare }, points, milestones };
}

/* ── Crisis events and playbooks ───────────────────────────────────────── */

export interface CrisisNote {
  id: string;
  author_name: string;
  kind: "note" | "status" | "system";
  body: string;
  created_at: string;
}
export interface Playbook {
  id: string;
  name: string;
  description: string;
  auto_attach: "none" | "any" | "critical";
  steps: { id: string; text: string }[];
  created_at: string;
}
export interface Checklist {
  playbook_id: string;
  name: string;
  items: { id: string; text: string; done: boolean; by: string | null; at: string | null }[];
}
export interface CrisisEvent {
  id: string;
  topic_id: string | null;
  scope_key: string;
  title: string;
  kind: "volume" | "negative" | "both";
  severity: "warning" | "critical";
  status: "open" | "monitoring" | "resolved";
  owner: string;
  metrics: SpikeResult;
  window_start: string;
  window_end: string;
  peak_z: number;
  detected_at: string;
  updated_at: string;
  resolved_at: string | null;
  risk: Risk;
  mentionIds: string[];
  ticketIds: string[];
  notes: CrisisNote[];
  checklists: Checklist[];
}
export interface ScopeResult {
  key: string;
  name: string;
  topicId: string | null;
  result: SpikeResult;
  risk: Risk;
  /** What the window holds, to link to an event */
  rows: Said[];
}

/** Inbox channels whose comments and messages count as public signal. */
export const CRISIS_CHANNELS = ["facebook", "instagram", "linkedin", "x"];

const saidMention = (m: CxMention): Said => ({ id: m.id, kind: "mention", at: m.published_at, negative: m.sentiment === "negative", reach: m.author_followers });
/** A ticket made from a mention is counted once, as the mention. */
function socialTickets(d: Pick<CxCore, "tickets" | "mentions">): Said[] {
  const fromMention = new Set(d.mentions.map((m) => m.ticket_id));
  return d.tickets.filter((t) => CRISIS_CHANNELS.includes(t.channel_kind) && !fromMention.has(t.id)).map((t) => ({ id: t.id, kind: "ticket", at: t.created_at, negative: t.sentiment === "negative", reach: null }));
}
/** What a scope listens to: one topic, the social channels, or everything together. */
export function scopeRows(d: Pick<CxCore, "tickets" | "mentions">, e: Pick<CrisisEvent, "scope_key" | "topic_id">): Said[] {
  const mentions = e.scope_key === "social" ? [] : d.mentions.filter((m) => m.status !== "ignored" && (!e.topic_id || m.topic_id === e.topic_id)).map(saidMention);
  return e.scope_key === "social" || e.scope_key === "all" ? [...mentions, ...socialTickets(d)] : mentions;
}

/** The state of every scope at one moment. */
export function readScopes(d: Pick<CxCore, "tickets" | "mentions" | "topics">, s: SpikeSettings, now: number): ScopeResult[] {
  const scopes = [
    { key: "all", name: "All topics and social channels", topicId: null as string | null },
    ...d.topics.filter((t) => t.active).map((t) => ({ key: `topic:${t.id}`, name: t.name, topicId: t.id as string | null })),
    { key: "social", name: "Social channels (comments and messages)", topicId: null as string | null },
  ];
  const windows = Math.round((s.baselineDays * 24) / s.windowHours);
  return scopes.map((scope) => {
    const rows = scopeRows(d, { scope_key: scope.key, topic_id: scope.topicId }).filter((r) => Date.parse(r.at) <= now);
    const since = rows.length ? Math.min(...rows.map((r) => Date.parse(r.at))) : now;
    const result = detectSpike(bucketize(rows, now, s.windowHours, windows, since), s);
    const inside = rows.filter((r) => r.at > result.window.start);
    const known = inside.filter((r) => r.reach !== null);
    const risk = riskScore({ volumeZ: result.ready ? result.volume.z : 0, negative: result.negative.value, mentions: result.volume.value, reach: known.length ? sum(known.map((r) => r.reach!)) : null });
    return { ...scope, result, risk, rows: inside };
  });
}

const note = (id: string, author_name: string, kind: CrisisNote["kind"], body: string, created_at: string): CrisisNote => ({ id, author_name, kind, body: body.slice(0, 4000), created_at });
export const withNote = (e: CrisisEvent, n: CrisisNote): CrisisEvent => ({ ...e, notes: [n, ...e.notes], updated_at: n.created_at });

export function attachPlaybook(e: CrisisEvent, p: Playbook, by: string, at: string, id: string): CrisisEvent {
  if (e.checklists.some((c) => c.playbook_id === p.id)) return e;
  return withNote({ ...e, checklists: [...e.checklists, { playbook_id: p.id, name: p.name, items: p.steps.map((s) => ({ ...s, done: false, by: null, at: null })) }] }, note(id, by, "status", `Playbook attached: ${p.name}.`, at));
}
/** Ticks or unticks a step. Only finishing one is written in the event's history. */
export function tickStep(e: CrisisEvent, playbookId: string, stepId: string, done: boolean, by: string, at: string, id: string): CrisisEvent {
  const text = e.checklists.find((c) => c.playbook_id === playbookId)?.items.find((i) => i.id === stepId)?.text;
  if (!text) return e;
  const next = { ...e, checklists: e.checklists.map((c) => (c.playbook_id !== playbookId ? c : { ...c, items: c.items.map((i) => (i.id === stepId ? { ...i, done, by: done ? by : null, at: done ? at : null } : i)) })) };
  return done ? withNote(next, note(id, by, "status", `Completed: ${text}`, at)) : next;
}
export interface EventPatch {
  status?: CrisisEvent["status"];
  owner?: string;
  severity?: CrisisEvent["severity"];
}
/** GUARANTEE: an event has an end time exactly when it is resolved, and every change leaves a line in its history. */
export function patchEvent(e: CrisisEvent, p: EventPatch, by: string, at: string, newId: () => string): CrisisEvent {
  let next = e;
  const write = (body: string) => (next = withNote(next, note(newId(), by, "status", body, at)));
  if (p.status && p.status !== e.status) {
    next = { ...next, status: p.status, resolved_at: p.status === "resolved" ? at : null };
    write(`Status changed from ${e.status} to ${p.status}.`);
  }
  if (p.owner !== undefined && p.owner !== e.owner) {
    next = { ...next, owner: p.owner.slice(0, 120) };
    write(p.owner ? `Escalation owner set to ${p.owner}.` : "Escalation owner cleared.");
  }
  if (p.severity && p.severity !== e.severity) {
    next = { ...next, severity: p.severity };
    write(`Severity changed to ${p.severity}.`);
  }
  return next;
}

export interface Alert {
  title: string;
  body: string;
  severity: "warning" | "critical";
  link: string;
}
/**
 * Looks at every scope and opens or updates its crisis event. A scope has at most one event that is not resolved,
 * so a spike that goes on keeps filling the same event.
 */
export function detect(d: Pick<CxCore, "tickets" | "mentions" | "topics">, before: CrisisEvent[], playbooks: Playbook[], s: CrisisSettings, nowMs: number, newId: () => string) {
  const at = new Date(nowMs).toISOString();
  const scopes = readScopes(d, s, nowMs);
  const alerts: Alert[] = [];
  const touched: string[] = [];
  let events = before;
  for (const { key, name, topicId, result: r, risk, rows } of scopes) {
    if (!r.kind || !r.severity) continue;
    const z = Math.max(r.volume.triggered ? r.volume.z : 0, r.negative.triggered ? r.negative.z : 0);
    const linked = rows.filter((x) => r.kind !== "negative" || x.negative);
    const ids = (kind: Said["kind"]) => linked.filter((x) => x.kind === kind).map((x) => x.id);
    const detail = `${r.volume.value} mentions (baseline ${r.volume.mean.toFixed(1)}, z ${r.volume.z.toFixed(1)}), ${r.negative.value} negative (baseline ${r.negative.mean.toFixed(1)}, z ${r.negative.z.toFixed(1)}) in the last ${s.windowHours}h.`;
    const old = events.find((e) => e.scope_key === key && e.status !== "resolved");
    if (old) {
      const worse = old.severity === "warning" && r.severity === "critical";
      let next: CrisisEvent = {
        ...old, metrics: r, window_end: at, updated_at: at, peak_z: Math.max(old.peak_z, z), severity: worse ? "critical" : old.severity, kind: old.kind === r.kind ? old.kind : "both", risk: risk.score >= old.risk.score ? risk : old.risk,
        mentionIds: [...new Set([...old.mentionIds, ...ids("mention")])], ticketIds: [...new Set([...old.ticketIds, ...ids("ticket")])],
      };
      if (worse) {
        next = withNote(next, note(newId(), "System", "system", `Escalated to critical. ${detail}`, at));
        alerts.push({ title: `Crisis escalated: ${name}`, body: detail, severity: "critical", link: `/cx/crisis?event=${old.id}` });
      }
      events = events.map((e) => (e.id === old.id ? next : e));
      touched.push(old.id);
      continue;
    }
    const id = newId();
    const title = `Spike in ${r.kind === "negative" ? "negative mentions" : r.kind === "both" ? "mentions and negative sentiment" : "mention volume"}: ${name}`;
    let event: CrisisEvent = {
      id, topic_id: topicId, scope_key: key, title, kind: r.kind, severity: r.severity, status: "open", owner: s.escalationOwner, metrics: r, window_start: r.window.start, window_end: at, peak_z: z, detected_at: at, updated_at: at, resolved_at: null, risk,
      mentionIds: ids("mention"), ticketIds: ids("ticket"), checklists: [],
      notes: [note(newId(), "System", "system", `Spike detected. ${detail}${s.escalationOwner ? ` Escalation owner: ${s.escalationOwner}.` : ""}`, at)],
    };
    for (const p of playbooks) if (p.auto_attach === "any" || (p.auto_attach === "critical" && r.severity === "critical")) event = attachPlaybook(event, p, "System", at, newId());
    events = [event, ...events];
    alerts.push({ title, body: detail, severity: r.severity, link: `/cx/crisis?event=${id}` });
    touched.push(id);
  }
  return { events, scopes, alerts, touched };
}

/* ── A ticket made from a mention ──────────────────────────────────────── */

/** Which of our own channels answers a listening source, when there is one. */
const CHANNEL_OF: Record<string, string> = { "google-reviews": "gbp" };
const REPLY = {
  negative: "Hi {{first_name}}, we are sorry to read this. We are looking into it now and will write back today with an answer.",
  neutral: "Hi {{first_name}}, thank you for writing. Could you tell us a little more, so we can point you to the right team?",
  positive: "Thank you, {{first_name}}! It is lovely to hear this.",
};

/**
 * Turns a mention into a ticket in the inbox, once. Asking again gives back the ticket it already has.
 * The author becomes a contact unless we know them by their handle on that network.
 */
export function ticketFromMention<D extends CxCore>(d: D, mentionId: string, now: string, queue: boolean, newId: () => string): { data: D; ticketId: string; number: number; existing: boolean } | null {
  const m = d.mentions.find((x) => x.id === mentionId);
  if (!m) return null;
  const had = m.ticket_id ? d.tickets.find((t) => t.id === m.ticket_id) : undefined;
  if (had) return { data: d, ticketId: had.id, number: had.number, existing: true };
  const handle = m.author_handle || m.author;
  const known = d.contacts.find((c) => c.handles[m.source] === handle);
  const contactId = known?.id ?? newId();
  const id = newId();
  const number = Math.max(0, ...d.tickets.map((t) => t.number)) + 1;
  const priority: Priority = m.sentiment === "negative" && (m.intent === "complaint" || m.intent === "cancellation") ? "high" : "normal";
  const ticket: CxTicket = {
    id, number, subject: (m.title || m.body).replace(/\s+/g, " ").slice(0, 120) || `Mention by ${m.author}`, status: "new", overlay: null, priority, severity: null,
    channel_kind: m.source, channel_id: d.channels.find((c) => c.kind === (CHANNEL_OF[m.source] ?? m.source))?.id ?? "", external_thread_id: null, contact_id: contactId, assignee_id: null, team: null,
    tags: [...new Set(["listening", ...m.tags])].slice(0, 10), sentiment: m.sentiment, votes: ["Model A", "Model B", "Model C"].map((model) => ({ model, mood: m.sentiment })), emotion: m.emotion, sarcasm: m.sarcasm, humor: m.humor, intent: m.intent, language: m.language,
    classification: null, topic_id: m.topic_id || null, mention_url: m.url || null, suggestion: REPLY[m.sentiment], created_at: now, updated_at: now, ...slaDue(priority, now), first_response_at: null, resolved_at: null, queued_at: queue ? now : null,
    csat: null, parent_id: null, escalated_at: null, reopens: 0, review: null, values: {},
  };
  const data: D = {
    ...d,
    contacts: known
      ? d.contacts.map((c) => (c.id === contactId ? { ...c, last_seen: now } : c))
      : [{ id: contactId, name: m.author || handle, email: null, phone: null, handles: { [m.source]: handle }, tags: ["listening"], attributes: m.author_followers ? { followers: String(m.author_followers) } : ({} as Record<string, string>), notes: [], first_seen: now, last_seen: now }, ...d.contacts],
    tickets: [ticket, ...d.tickets],
    messages: [...d.messages, { id: newId(), ticket_id: id, direction: "in", author_name: m.author, author_user_id: null, body: [...new Set([m.title, m.body, m.url])].filter(Boolean).join("\n\n"), attachments: [], created_at: m.published_at }],
    events: [...d.events, { id: newId(), ticket_id: id, actor: "System", kind: "created", detail: "opened the ticket from a mention", created_at: now }],
    mentions: d.mentions.map((x) => (x.id === m.id ? { ...x, ticket_id: id, status: "actioned" } : x)),
  };
  return { data, ticketId: id, number, existing: false };
}

/* ── Rising labels ─────────────────────────────────────────────────────── */

export interface SpikeRow {
  kind: "classification" | "tag";
  key: string;
  label: string;
  now: number;
  expected: number;
  ratio: number;
  spike: boolean;
  negative: number;
}
/** Labels and tags that came up much more in the last `hours` than in the days before. A label also counts for the levels above it. */
export function risingLabels(tickets: CxTicket[], classes: { id: string; parentId: string | null; label: string }[], nowMs: number, hours = 24, baselineDays = 7): SpikeRow[] {
  const byId = new Map(classes.map((c) => [c.id, c]));
  const up = (id: string | null) => {
    const path: { id: string; label: string }[] = [];
    for (let c = id ? byId.get(id) : undefined; c && path.length < 10; c = c.parentId ? byId.get(c.parentId) : undefined) path.unshift({ id: c.id, label: c.label });
    return path;
  };
  const rows = new Map<string, { kind: SpikeRow["kind"]; key: string; label: string; now: number; base: number; negative: number }>();
  for (const t of tickets) {
    const age = nowMs - Date.parse(t.created_at);
    if (age > hours * HOUR + baselineDays * DAY || age < 0) continue;
    const path = up(t.classification);
    const keys = [...path.map((c, i) => ({ kind: "classification" as const, key: c.id, label: path.slice(0, i + 1).map((x) => x.label).join(" › ") })), ...t.tags.map((tag) => ({ kind: "tag" as const, key: tag, label: tag }))];
    for (const k of keys) {
      const row = rows.get(`${k.kind}:${k.key}`) ?? { ...k, now: 0, base: 0, negative: 0 };
      rows.set(`${k.kind}:${k.key}`, row);
      if (age > hours * HOUR) row.base++;
      else {
        row.now++;
        if (t.sentiment === "negative") row.negative++;
      }
    }
  }
  const windows = (baselineDays * 24) / hours;
  return [...rows.values()]
    .filter((r) => r.now > 0)
    .map(({ base, ...r }) => {
      const expected = Math.round((base / windows) * 10) / 10;
      const ratio = Math.round((r.now / Math.max(expected, 0.5)) * 10) / 10;
      return { ...r, expected, ratio, spike: r.now >= 5 && ratio >= 2.5 };
    })
    .sort((a, b) => Number(b.spike) - Number(a.spike) || b.ratio - a.ratio || b.now - a.now);
}
