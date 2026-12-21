/** Dynamic QR codes: one printed code whose destination can change. Records, checks and steps. */
import { DAY } from "./nerve-dept-content-rules.ts";
import type { QrStyle } from "./nerve-dept-content-qrstyle.ts";

export type QrLifetimeMode = "permanent" | "temporary";
export type QrState = "draft" | "active" | "paused" | "expired" | "archived" | "suspended";
export type QrDestinationType = "url" | "profile" | "contact" | "file" | "form";
export type QrUsageMode = "unlimited" | "single" | "total" | "recurring";
export type QrResetPeriod = "none" | "day" | "week" | "month";
export interface QrLink { label: string; url: string }
export interface QrFormField { key: string; label: string; type: "text" | "email" | "tel" | "textarea"; required: boolean }
export type QrContact = Partial<Record<"name" | "title" | "org" | "email" | "phone" | "website" | "address", string>>;
export interface QrConfig {
  displayName?: string; headline?: string; bio?: string; avatarUrl?: string; links?: QrLink[];
  contact?: QrContact; file?: { title?: string; url?: string; format?: string; sizeLabel?: string };
  form?: { intro?: string; successMessage?: string; fields?: QrFormField[] };
}
export interface QrDestination { type: QrDestinationType; url: string; config: QrConfig }

export interface QrCode {
  id: string; token: string; title: string; destination: QrDestination; style: Partial<QrStyle>; external_ref: string | null;
  first_access: boolean; first_access_at: string | null; duration_minutes: number | null; lifetime_mode: QrLifetimeMode; expires_at: string | null; state: QrState;
  usage_mode: QrUsageMode; usage_limit: number | null; reset_period: QrResetPeriod; used_before_reset: number; reset_at: string | null;
  team: string; owner_id: string; version_id: string; created_at: string; updated_at: string;
}
export interface QrVersion { id: string; qr_id: string; destination: QrDestination; created_by: string | null; created_at: string }
export interface QrAudit { id: string; qr_id: string; actor_id: string | null; action: string; before: string; after: string; created_at: string }
export type QrEventType = "scan" | "page_view" | "link_click" | "redemption" | "form_submitted" | "download";
/** How often something happened to a code on one day. */
export interface QrEvent { qr_id: string; type: QrEventType; day: string; count: number }
export interface QrSubmission { id: string; qr_id: string; data: Record<string, string>; created_at: string }
export interface QrPending { id: string; qr_id: string; destination: QrDestination; requested_by: string; created_at: string }
export interface QrData { codes: QrCode[]; versions: QrVersion[]; audit: QrAudit[]; events: QrEvent[]; submissions: QrSubmission[]; pending: QrPending[]; granted: string[]; needs_approval: boolean; blocked_hosts: string[] }

export const publicUrl = (c: Pick<QrCode, "token">) => `https://nerve.demo/q/${c.token}`;
const need = (ok: unknown, otherwise: string) => { if (!ok) throw new Error(otherwise); };
export interface QrStep { me: string; now: string; id: () => string }

/** A real web address that isn't inside somebody's own network or on the blocked list. */
export function isSafeUrl(raw: string, blocked: string[] = []): boolean {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return false; }
  const host = u.hostname.toLowerCase();
  if (!/^https?:$/.test(u.protocol) || !host.includes(".") || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[)/.test(host) || /\.(local|internal)$/.test(host)) return false;
  return !blocked.some((b) => host === b || host.endsWith(`.${b}`));
}
export function checkDestination(t: QrDestination, blocked: string[]): QrDestination {
  const c = t.config, url = t.url.trim();
  const safe = (u: string, what: string) => need(isSafeUrl(u, blocked), `${what} must be a full web address, such as https://riverside.demo, and not on the blocked list.`);
  switch (t.type) {
    case "url": safe(url, "The destination"); return { type: "url", url, config: {} };
    case "file": safe(c.file?.url ?? "", "The file link"); return { type: "file", url: c.file!.url!.trim(), config: { file: c.file } };
    case "profile": need(c.displayName?.trim(), "Give the profile a display name."); for (const l of c.links ?? []) { need(l.label.trim(), "Give every link a label."); safe(l.url, `The link "${l.label}"`); } return { type: "profile", url: "", config: { displayName: c.displayName, headline: c.headline, bio: c.bio, avatarUrl: c.avatarUrl, links: c.links ?? [] } };
    case "contact": need(c.contact?.name?.trim(), "Give the contact a name."); return { type: "contact", url: "", config: { contact: c.contact } };
    case "form": need(c.form?.fields?.length, "Add at least one field to the form."); need(c.form!.fields!.every((f) => f.label.trim()), "Give every field a label."); return { type: "form", url: "", config: { form: c.form } };
  }
}
export const destinationText = (t: QrDestination) => t.url || t.config.displayName || t.config.contact?.name || t.config.file?.title || (t.type === "form" ? `${t.config.form?.fields?.length ?? 0} field form` : "");

/** Expired is worked out from the date, so a code never shows as active after its last day. */
export const stateOf = (c: QrCode, now: string): QrState => (c.state === "active" && c.lifetime_mode === "temporary" && c.expires_at && c.expires_at <= now ? "expired" : c.state);

const periodStart = (period: QrResetPeriod, now: string) => { const d = new Date(now); if (period === "month") d.setDate(1); if (period === "week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDay(d); };
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Uses are counted from the same events the analytics show. */
export function usageOf(q: QrData, c: QrCode, now: string) {
  const from = c.usage_mode === "recurring" ? periodStart(c.reset_period, now) : "";
  const all = q.events.filter((e) => e.qr_id === c.id && e.type === "redemption" && e.day >= from).reduce((n, e) => n + e.count, 0);
  const used = Math.max(0, all - (c.reset_at && localDay(new Date(c.reset_at)) >= from ? c.used_before_reset : 0));
  const limit = c.usage_mode === "single" ? 1 : c.usage_limit;
  return { restricted: c.usage_mode !== "unlimited", used, limit, remaining: limit === null || c.usage_mode === "unlimited" ? null : Math.max(0, limit - used) };
}
export function notices(q: QrData, now: string) {
  return q.codes.filter((c) => stateOf(c, now) === "active").flatMap((c) => {
    const days = c.expires_at ? Math.ceil((Date.parse(c.expires_at) - Date.parse(now)) / DAY) : 99;
    const out: { id: string; title: string; bad: boolean; detail: string }[] = [];
    if (c.lifetime_mode === "temporary" && days <= 7) out.push({ id: c.id, title: c.title, bad: false, detail: days <= 1 ? "expires within a day" : `expires in ${days} days` });
    if ((c.usage_mode === "single" || c.usage_mode === "total") && usageOf(q, c, now).remaining === 0) out.push({ id: c.id, title: c.title, bad: true, detail: "usage limit reached" });
    return out;
  });
}

export const EVENT_LABEL: [QrEventType, string][] = [["scan", "Scans"], ["page_view", "Page views"], ["link_click", "Link clicks"], ["redemption", "Redemptions"], ["form_submitted", "Form responses"], ["download", "Downloads"]];
export function analytics(events: QrEvent[]) {
  const sum = (list: QrEvent[]) => list.reduce((n, e) => n + e.count, 0);
  return {
    total: sum(events), byType: Object.fromEntries(EVENT_LABEL.map(([t]) => [t, sum(events.filter((e) => e.type === t))])) as Record<QrEventType, number>, onDay: (day: string) => sum(events.filter((e) => e.day === day)),
    top: [...new Set(events.map((e) => e.qr_id))].map((id) => ({ id, hits: sum(events.filter((e) => e.qr_id === id && e.type === "scan")) })).filter((t) => t.hits).sort((a, b) => b.hits - a.hits),
  };
}

const edit = (q: QrData, s: QrStep, id: string, change: Partial<QrCode>, action: string, before = "", after = ""): QrData => ({
  ...q, codes: q.codes.map((c) => (c.id === id ? { ...c, ...change, updated_at: s.now } : c)), audit: [{ id: s.id(), qr_id: id, actor_id: s.me, action, before, after, created_at: s.now }, ...q.audit],
});
const code = (q: QrData, id: string) => { const c = q.codes.find((x) => x.id === id); if (!c) throw new Error("That QR code is gone."); return c; };
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
/** Looks random, and is the same for the same id, so it never runs out or repeats. */
export function tokenFor(seed: string): string {
  let h = 2166136261, out = "";
  for (let i = 0; i < 10; i++) { for (const ch of `${seed}/${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; out += LETTERS[h % LETTERS.length]; }
  return out;
}

export interface NewQr { title: string; destination: QrDestination; mode: QrLifetimeMode; expires_at: string | null; duration_minutes: number | null; first_access: boolean; usage?: Pick<QrCode, "usage_mode" | "usage_limit" | "reset_period">; external_ref?: string | null; state?: QrState; style?: Partial<QrStyle> }
export function createQr(q: QrData, s: QrStep, n: NewQr): { data: QrData; id: string } {
  need(n.title.trim(), "Give the code a name.");
  const destination = checkDestination(n.destination, q.blocked_hosts), id = s.id(), version_id = s.id();
  const timed = n.mode === "temporary";
  if (timed && !n.duration_minutes) need(n.expires_at && n.expires_at > s.now, "Choose an expiry date in the future.");
  if (n.duration_minutes !== null) need(n.duration_minutes > 0, "Say how long the code should work.");
  const c: QrCode = {
    id, token: tokenFor(`${s.now}${id}`), title: n.title.trim(), destination, style: n.style ?? {}, external_ref: n.external_ref ?? null, first_access: timed && n.first_access, first_access_at: null, duration_minutes: timed ? n.duration_minutes : null,
    lifetime_mode: n.mode, expires_at: !timed || n.first_access ? null : n.duration_minutes ? new Date(Date.parse(s.now) + n.duration_minutes * 60_000).toISOString() : n.expires_at, state: n.state ?? "active",
    usage_mode: "unlimited", usage_limit: null, reset_period: "none", ...n.usage, used_before_reset: 0, reset_at: null, team: "content", owner_id: s.me, version_id, created_at: s.now, updated_at: s.now,
  };
  const data = { ...q, codes: [c, ...q.codes], versions: [{ id: version_id, qr_id: id, destination, created_by: s.me, created_at: s.now }, ...q.versions] };
  return { id, data: edit(data, s, id, {}, "qr_created", "", destinationText(destination)) };
}
/** A new destination is a new version. The printed code keeps its address. */
export function changeDestination(q: QrData, s: QrStep, id: string, to: QrDestination, action = "destination_changed"): QrData {
  const c = code(q, id), destination = checkDestination(to, q.blocked_hosts), version_id = s.id();
  return edit({ ...q, versions: [{ id: version_id, qr_id: id, destination, created_by: s.me, created_at: s.now }, ...q.versions] }, s, id, { destination, version_id }, action, destinationText(c.destination), destinationText(destination));
}
export function restoreVersion(q: QrData, s: QrStep, versionId: string): QrData {
  const v = q.versions.find((x) => x.id === versionId);
  if (!v) throw new Error("That version is gone.");
  return changeDestination(q, s, v.qr_id, v.destination, "rolled_back");
}
export function setState(q: QrData, s: QrStep, id: string, state: QrState): QrData {
  const was = code(q, id).state;
  const action = state === "paused" ? "qr_paused" : state === "archived" ? "qr_archived" : state === "suspended" ? "admin_suspended" : was === "draft" ? "qr_published" : "qr_resumed";
  return edit(q, s, id, { state }, action, was, state);
}
const span = (mode: QrLifetimeMode, until: string | null) => (mode === "permanent" ? "permanent" : until ? `until ${new Date(until).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "starts on first open");
export function setLifetime(q: QrData, s: QrStep, id: string, mode: QrLifetimeMode, expires_at: string | null): QrData {
  const c = code(q, id);
  if (mode === "temporary") need(expires_at && expires_at > s.now, "Choose an expiry date in the future.");
  return edit(q, s, id, { lifetime_mode: mode, expires_at: mode === "temporary" ? expires_at : null, first_access: false }, "lifetime_changed", span(c.lifetime_mode, c.expires_at), span(mode, expires_at));
}
const policy = (c: Pick<QrCode, "usage_mode" | "usage_limit" | "reset_period">) => (c.usage_mode === "unlimited" ? "unlimited" : c.usage_mode === "single" ? "single use" : `${c.usage_limit} ${c.usage_mode === "total" ? "in total" : `per ${c.reset_period}`}`);
export function setUsage(q: QrData, s: QrStep, id: string, usage_mode: QrUsageMode, limit: number | null, period: QrResetPeriod): QrData {
  const counted = usage_mode === "total" || usage_mode === "recurring";
  if (counted) need(limit && Number.isInteger(limit) && limit > 0, "The limit must be a whole number above zero.");
  const change = { usage_mode, usage_limit: counted ? limit : usage_mode === "single" ? 1 : null, reset_period: usage_mode === "recurring" ? period : ("none" as const) };
  return edit(q, s, id, change, "usage_policy_changed", policy(code(q, id)), policy(change));
}
export function resetUsage(q: QrData, s: QrStep, id: string): QrData {
  const c = code(q, id), { used } = usageOf(q, c, s.now);
  return edit(q, s, id, { used_before_reset: usageOf(q, { ...c, reset_at: null }, s.now).used, reset_at: s.now }, "quota_reset", `${used}`, "0");
}
export function duplicate(q: QrData, s: QrStep, id: string): { data: QrData; id: string } {
  const c = code(q, id), copy = s.id(), version_id = s.id();
  const next: QrCode = { ...c, id: copy, token: tokenFor(`${s.now}${copy}`), title: `${c.title} (copy)`, state: "draft", external_ref: null, owner_id: s.me, version_id, used_before_reset: 0, reset_at: null, first_access_at: null, created_at: s.now };
  return { id: copy, data: edit({ ...q, codes: [next, ...q.codes], versions: [{ id: version_id, qr_id: copy, destination: c.destination, created_by: s.me, created_at: s.now }, ...q.versions] }, s, copy, {}, "qr_duplicated", c.title) };
}
export const setStyle = (q: QrData, s: QrStep, id: string, style: QrStyle, words: string): QrData => edit(q, s, id, { style }, "qr_edited", "", words);
export const transfer = (q: QrData, s: QrStep, id: string, owner_id: string, name: string): QrData => edit(q, s, id, { owner_id }, "owner_transferred", "", name);
export function decide(q: QrData, s: QrStep, pendingId: string, yes: boolean): QrData {
  const p = q.pending.find((x) => x.id === pendingId);
  if (!p) throw new Error("That request is gone.");
  need(p.requested_by !== s.me, "You can't approve a change you asked for yourself.");
  const left = { ...q, pending: q.pending.filter((x) => x.id !== pendingId) };
  return yes ? changeDestination(left, s, p.qr_id, p.destination, "approval_granted") : edit(left, s, p.qr_id, {}, "approval_rejected", "", destinationText(p.destination));
}
export function submitForm(q: QrData, s: QrStep, id: string, data: Record<string, string>): QrData {
  const day = localDay(new Date(s.now));
  return { ...q, submissions: [{ id: s.id(), qr_id: id, data, created_at: s.now }, ...q.submissions], events: count(q.events, id, "form_submitted", day) };
}
/** Adds one to a day's count. */
export function count(events: QrEvent[], qr_id: string, type: QrEventType, day: string): QrEvent[] {
  const hit = (e: QrEvent) => e.qr_id === qr_id && e.type === type && e.day === day;
  return events.some(hit) ? events.map((e) => (hit(e) ? { ...e, count: e.count + 1 } : e)) : [...events, { qr_id, type, day, count: 1 }];
}

const HEADERS: Record<string, string[]> = { name: ["title", "qr_name"], url: ["destination", "destination_url", "target"], lifetime: ["validity", "lifetime_mode"], expires: ["expires_at", "expiry"], usage: ["usage_mode"], limit: ["usage_limit", "total_limit"], reset: ["reset_period"], external_reference_id: ["external_ref", "reference", "ref", "external_id"] };
export interface BulkRow { row: number; name: string; errors: string[]; make: NewQr | null }
/** Checks every row of a spreadsheet before anything is made. */
export function readBulk(rows: Record<string, string>[], q: QrData, now: string): BulkRow[] {
  return rows.map((raw, i) => {
    const of = (key: string) => Object.entries(raw).find(([k]) => { const h = k.trim().toLowerCase().replace(/\s+/g, "_"); return h === key || HEADERS[key].includes(h); })?.[1].trim() ?? "";
    const errors: string[] = [], name = of("name"), url = of("url"), usage = of("usage").toLowerCase() || "unlimited", limit = Number(of("limit")), reset = of("reset").toLowerCase() || "day";
    if (!name) errors.push("name is required");
    if (!url) errors.push("url is required"); else if (!isSafeUrl(url, q.blocked_hosts)) errors.push("url must be a valid web address");
    const mode = of("lifetime").toLowerCase().startsWith("temp") ? "temporary" as const : "permanent" as const;
    const when = Date.parse(of("expires"));
    if (mode === "temporary" && !(when > Date.parse(now))) errors.push("temporary rows need an expires date in the future");
    if (!["unlimited", "single", "total", "recurring"].includes(usage)) errors.push("usage must be unlimited, single, total or recurring");
    if ((usage === "total" || usage === "recurring") && !(Number.isInteger(limit) && limit > 0)) errors.push("limit must be a whole number above zero");
    if (usage === "recurring" && !["day", "week", "month"].includes(reset)) errors.push("reset must be day, week or month");
    const make: NewQr = {
      title: name, destination: { type: "url", url, config: {} }, mode, expires_at: mode === "temporary" && when ? new Date(when).toISOString() : null, duration_minutes: null, first_access: false, external_ref: of("external_reference_id") || null,
      usage: { usage_mode: usage as QrUsageMode, usage_limit: usage === "single" ? 1 : limit || null, reset_period: usage === "recurring" ? (reset as QrResetPeriod) : "none" },
    };
    return { row: i + 2, name, errors, make: errors.length ? null : make };
  });
}
export type BulkOp = "create" | "update" | "upsert";
/** Makes the good rows. Updates match on the external reference and keep each code's printed address. */
export function commitBulk(q: QrData, s: QrStep, rows: BulkRow[], op: BulkOp): { data: QrData; manifest: string; done: number } {
  const lines = ["row,name,status,public_url,errors"];
  const cell = (t: string) => `"${t.replace(/"/g, '""')}"`;
  let data = q, done = 0;
  for (const r of rows) {
    const old = op === "create" ? undefined : data.codes.find((c) => c.external_ref && c.external_ref === r.make?.external_ref);
    const skip = r.errors.length ? r.errors.join("; ") : op === "update" && !old ? "no code has this external_reference_id" : "";
    if (skip || !r.make) { lines.push([r.row, cell(r.name), "error", "", cell(skip)].join(",")); continue; }
    let id = old?.id ?? "";
    if (old) data = edit(changeDestination(data, s, old.id, r.make.destination), s, old.id, { title: r.make.title }, "qr_edited", "", "Updated from a spreadsheet");
    else { const made = createQr(data, s, r.make); data = made.data; id = made.id; }
    done++;
    lines.push([r.row, cell(r.name), old ? "updated" : "created", publicUrl(data.codes.find((c) => c.id === id)!), ""].join(","));
  }
  return { data, manifest: lines.join("\r\n"), done };
}
const isPage = (c: QrCode) => c.destination.type !== "url";
/** Somebody opens the printed address. A code that isn't active, or is used up, counts nothing. */
export function openCode(q: QrData, s: QrStep, id: string): QrData {
  const c = code(q, id), day = localDay(new Date(s.now));
  if (stateOf(c, s.now) !== "active") return q;
  const { restricted } = usageOf(q, c, s.now);
  let events = count(q.events, id, "scan", day);
  if (isPage(c) && !restricted) events = count(events, id, "page_view", day);
  const starts = c.first_access && !c.first_access_at && c.duration_minutes;
  const codes = starts ? q.codes.map((x) => (x.id === id ? { ...x, first_access_at: s.now, expires_at: new Date(Date.parse(s.now) + c.duration_minutes! * 60_000).toISOString() } : x)) : q.codes;
  return { ...q, events, codes };
}
/** A limited code asks first. Saying yes takes one use; only opening it does not. */
export function redeem(q: QrData, s: QrStep, id: string): QrData {
  const c = code(q, id), day = localDay(new Date(s.now));
  need(usageOf(q, c, s.now).remaining !== 0, "This code has no uses left.");
  const events = count(q.events, id, "redemption", day);
  return { ...q, events: isPage(c) ? count(events, id, "page_view", day) : events };
}
export const tally = (q: QrData, s: QrStep, id: string, type: QrEventType): QrData => ({ ...q, events: count(q.events, id, type, localDay(new Date(s.now))) });
