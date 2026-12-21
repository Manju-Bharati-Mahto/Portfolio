/** What the Content department remembers, and the lists its pages read from it. Names and counts are always looked up, never stored twice. */
import type { AppUser, Entry } from "./nerve-main.ts";
import {
  DOC_KIND_LABEL, istDay,
  type ArchiveImport, type ArchivePage, type ArchiveRow, type Assignment, type Blog, type BoardComment, type Clash, type DeskNotification, type DeskPermissions, type DeskRole,
  type DeskSummary, type DeskUser, type DocStatus, type GoogleStatus, type Lead, type MemberRoles, type Photo, type Report, type Series, type StoredDoc, type TopicHistory,
} from "./nerve-dept-content.ts";
import { DAY, HOUR, buildBoard, buildHistory, canSeeBlog, findClashes, permissionsFor, personStats, seriesComplete, stageCounts, workOrder } from "./nerve-dept-content-rules.ts";
import type { QrData } from "./nerve-dept-content-qrrules.ts";

export interface Member extends AppUser { blog_reviewer: boolean; publisher: boolean }
export type AssignmentRecord = Pick<Assignment, "id" | "user_id" | "role" | "slot_start" | "slot_end" | "note" | "report_id">;
export type LeadRecord = Omit<Lead, "series_name" | "created_by_name" | "assignments" | "contact_changed"> & { assignments: AssignmentRecord[]; told_key: string };
export type ReportRecord = Omit<Report, "author_name" | "blog_count" | "reviewer_name" | "photo_count" | "lead_title" | "domain" | "venue" | "starts_at" | "ends_at" | "priority" | "series_id" | "series_name" | "series_hold" | "series_released" | "role" | "slot_start" | "slot_end">;
export type BlogRecord = Omit<Blog, "writer_name" | "reviewer_name" | "publisher_name" | "report_headline" | "lead_title" | "domain" | "starts_at" | "author_name" | "photo_folder_url">;
export type SeriesRecord = Omit<Series, "submitted" | "total" | "complete">;
export interface Activity { id: string; lead_id: string | null; report_id: string | null; actor_id: string | null; action: string; detail: Record<string, unknown>; at: string }
export interface CommentRecord extends Omit<BoardComment, "author_name" | "resolved_by_name"> { resolved_by: string | null }
export type ArchiveRecord = Omit<ArchiveRow, "copies">;
export type Notice = DeskNotification & { user_id: string };

export interface ContentData {
  people: Member[];
  entries: Entry[];
  leads: LeadRecord[];
  reports: ReportRecord[];
  blogs: BlogRecord[];
  series: SeriesRecord[];
  photos: Photo[];
  activity: Activity[];
  comments: CommentRecord[];
  notices: Notice[];
  docs: StoredDoc[];
  archive: ArchiveRecord[];
  imports: ArchiveImport[];
  settings: { report_hours: number; lead_token: string; lead_permissions: DeskPermissions; google: GoogleStatus };
  qr: QrData;
}

const ms = (d: string) => Date.parse(d);
const ROLE_OF: Partial<Record<string, DeskRole>> = { admin: "content_admin", sub_admin: "team_lead" };
export const nameOf = (d: ContentData, id: string | null) => d.people.find((p) => p.id === id)?.full_name ?? null;
export const leadUrl = (token: string) => `https://nerve.demo/lead/${token}`;

export function deskUser(d: ContentData, id: string): DeskUser {
  const p = d.people.find((x) => x.id === id) ?? d.people[0];
  const role = ROLE_OF[p.role] ?? "member";
  const admin = role === "content_admin";
  return { id: p.id, name: p.full_name, role: p.role, team: p.team, desk_role: role, manager: role !== "member", can: permissionsFor(role, d.settings.lead_permissions), blogs: { write: admin, review: admin || p.blog_reviewer, publish: admin || p.publisher } };
}
export const memberRoles = (d: ContentData): MemberRoles[] => d.people.filter((p) => p.role !== "admin").map((p) => ({ id: p.id, name: p.full_name, email: p.email, role: p.role, blog_reviewer: p.blog_reviewer, publisher: p.publisher }));

/** What the contact would be told now: changes when the team, the time or the place does. */
export const contactKey = (l: Pick<LeadRecord, "status" | "starts_at" | "venue" | "assignments" | "contact_email">) =>
  l.status === "dropped" || !l.assignments.length ? "" : [l.contact_email, l.starts_at, l.venue, ...l.assignments.map((a) => `${a.user_id} ${a.role} ${a.slot_start ?? ""}`).sort()].join("|");

export function fullReport(d: ContentData, r: ReportRecord): Report {
  const lead = d.leads.find((l) => l.id === r.lead_id);
  const spot = lead?.assignments.find((a) => a.report_id === r.id);
  const series = d.series.find((s) => s.id === lead?.series_id);
  return {
    ...r, author_name: nameOf(d, r.author_id) ?? "Someone", reviewer_name: nameOf(d, r.reviewer_id), blog_count: d.blogs.filter((b) => b.report_id === r.id).length, photo_count: d.photos.filter((p) => p.report_id === r.id).length,
    lead_title: lead?.title ?? "", domain: lead?.domain ?? "Other", venue: lead?.venue ?? "", starts_at: lead?.starts_at ?? r.due_at, ends_at: lead?.ends_at ?? null, priority: lead?.priority ?? 2,
    series_id: series?.id ?? null, series_name: series?.name ?? null, series_hold: series?.hold_reports ?? null, series_released: series?.released ?? null,
    role: spot?.role ?? "reporter", slot_start: spot?.slot_start ?? null, slot_end: spot?.slot_end ?? null,
  };
}
export function fullLead(d: ContentData, l: LeadRecord): Lead {
  return {
    ...l, series_name: d.series.find((s) => s.id === l.series_id)?.name ?? null, created_by_name: nameOf(d, l.created_by), contact_changed: !!l.contact_told_at && contactKey(l) !== l.told_key,
    assignments: l.assignments.flatMap((a) => {
      const r = d.reports.find((x) => x.id === a.report_id);
      return r ? [{ ...a, user_name: nameOf(d, a.user_id) ?? "Someone", report_status: r.status, due_at: r.due_at, submitted_at: r.submitted_at }] : [];
    }),
  };
}
export function fullBlog(d: ContentData, b: BlogRecord): Blog {
  const r = d.reports.find((x) => x.id === b.report_id);
  const l = d.leads.find((x) => x.id === r?.lead_id);
  return {
    ...b, writer_name: nameOf(d, b.writer_id), reviewer_name: nameOf(d, b.reviewer_id), publisher_name: nameOf(d, b.publisher_id),
    report_headline: r?.headline ?? "", lead_title: l?.title ?? "", domain: l?.domain ?? "", starts_at: l?.starts_at ?? b.created_at, author_name: nameOf(d, r?.author_id ?? null) ?? "", photo_folder_url: r?.photo_folder_url ?? null,
  };
}

const sinceDays = (now: string, days: number) => ms(now) - days * DAY;
export const reportsOf = (d: ContentData, where: (r: ReportRecord) => boolean) => d.reports.filter(where).map((r) => fullReport(d, r));
export function leadsBetween(d: ContentData, from: number, to = Infinity): Lead[] {
  return d.leads.filter((l) => ms(l.starts_at) >= from && ms(l.starts_at) <= to).sort((a, b) => ms(a.starts_at) - ms(b.starts_at)).map((l) => fullLead(d, l));
}
export const allSeries = (d: ContentData): Series[] => d.series.map((s) => ({ ...s, ...seriesComplete(d.reports.filter((r) => d.leads.find((l) => l.id === r.lead_id)?.series_id === s.id)) }));

/** A series that holds its reports stops them at the review door until all are in. */
export function seriesHold(d: ContentData, r: Pick<Report, "series_id" | "series_hold" | "series_released">) {
  const s = r.series_hold && !r.series_released ? allSeries(d).find((x) => x.id === r.series_id) : undefined;
  return { held: !!s && !s.complete, submitted: s?.submitted ?? 0, total: s?.total ?? 0 };
}
export function reviewQueue(d: ContentData) {
  const rows = reportsOf(d, (r) => ["submitted", "in_review", "draft", "changes_requested"].includes(r.status)).sort((a, b) => a.priority - b.priority || ms(a.due_at) - ms(b.due_at));
  const inHand = rows.filter((r) => r.status === "submitted" || r.status === "in_review");
  return {
    ready: inHand.filter((r) => !seriesHold(d, r).held), waiting: inHand.filter((r) => seriesHold(d, r).held), outstanding: rows.filter((r) => !inHand.includes(r)),
    series: allSeries(d).filter((s) => s.hold_reports && !s.released && rows.some((r) => r.series_id === s.id)),
  };
}
export const myReports = (d: ContentData, me: string) => {
  const reports = reportsOf(d, (r) => r.author_id === me).sort((a, b) => ms(b.starts_at) - ms(a.starts_at));
  return { queue: workOrder(reports), reports };
};

export const bookingsOf = (d: ContentData, userId: string): Clash["with"][] =>
  d.leads.filter((l) => l.status !== "dropped").flatMap((l) => l.assignments.filter((a) => a.user_id === userId).map((a) => ({ lead_id: l.id, title: l.title, domain: l.domain, starts_at: a.slot_start ?? l.starts_at, ends_at: a.slot_end ?? l.ends_at })));
export function clashesFor(d: ContentData, leadId: string, userId: string, from: string | null, to: string | null): Clash[] {
  const l = d.leads.find((x) => x.id === leadId);
  return l && userId ? findClashes({ lead_id: l.id, title: l.title, domain: l.domain, starts_at: from ?? l.starts_at, ends_at: to ?? l.ends_at }, bookingsOf(d, userId)) : [];
}

export function boardRows(d: ContentData, days: number, now: string) {
  const leads = leadsBetween(d, sinceDays(now, days), ms(now) + 90 * DAY);
  const ids = new Set(leads.map((l) => l.id));
  return buildBoard(leads, reportsOf(d, (r) => ids.has(r.lead_id)), d.blogs.map((b) => fullBlog(d, b)), now);
}
export const boardComments = (d: ContentData, leadIds: Set<string>): BoardComment[] =>
  d.comments.filter((c) => leadIds.has(c.lead_id)).map((c) => ({ ...c, author_name: nameOf(d, c.author_id), resolved_by_name: nameOf(d, c.resolved_by) }));

export function summary(d: ContentData, now: string): DeskSummary {
  const t = ms(now), today = istDay(now);
  const open = reportsOf(d, (r) => r.status === "draft" || r.status === "changes_requested");
  const overdue = open.filter((r) => ms(r.due_at) < t).sort((a, b) => ms(a.due_at) - ms(b.due_at));
  const ahead = leadsBetween(d, t - DAY).filter((l) => l.status !== "dropped" && istDay(l.starts_at) >= today);
  const sessions = ahead.filter((l) => istDay(l.starts_at) === today);
  const count = (where: (r: ReportRecord) => boolean) => d.reports.filter(where).length;
  const toAssign = leadsBetween(d, t - DAY).filter((l) => l.status === "new" && !l.assignments.length);
  const clashes = d.people.flatMap((p) => {
    const mine = bookingsOf(d, p.id).filter((b) => istDay(b.starts_at) >= today && ms(b.starts_at) < t + 7 * DAY);
    const days = [...new Set(mine.map((b) => istDay(b.starts_at)))];
    return days.flatMap((day) => {
      const on = mine.filter((b) => istDay(b.starts_at) === day);
      const hits = on.flatMap((b, i) => findClashes(b, on.slice(i + 1)));
      return hits.length ? [{ user_name: p.full_name, day, items: on.map((b) => b.title), overlap: hits.some((h) => h.overlap) }] : [];
    });
  });
  return {
    pipeline: stageCounts(boardRows(d, 60, now)),
    published: d.blogs.filter((b) => b.status === "published").sort((a, b) => ms(b.published_at!) - ms(a.published_at!)).slice(0, 5).map((b) => fullBlog(d, b)),
    counts: {
      new_leads: toAssign.length, sessions_today: sessions.length, due_24h: open.filter((r) => ms(r.due_at) >= t && ms(r.due_at) < t + DAY).length, overdue: overdue.length,
      to_review: count((r) => r.status === "submitted" || r.status === "in_review"), approved: count((r) => r.status === "approved"), sent_7d: count((r) => r.status === "sent" && ms(r.sent_at!) > t - 7 * DAY),
    },
    today: sessions, upcoming: ahead.filter((l) => istDay(l.starts_at) > today && ms(l.starts_at) < t + 8 * DAY).slice(0, 8), to_assign: toAssign, overdue, clashes,
  };
}
export function stats(d: ContentData, days: number, now: string) {
  const from = sinceDays(now, days);
  const rows = reportsOf(d, () => true).filter((r) => ms(r.starts_at) >= from && ms(r.starts_at) <= ms(now));
  return d.people.map((p) => personStats({ id: p.id, name: p.full_name }, rows.filter((r) => r.author_id === p.id).map((r) => ({ ...r, session_end: r.slot_end ?? r.ends_at ?? new Date(ms(r.starts_at) + 2 * HOUR).toISOString() })), now))
    .filter((p) => p.assigned).sort((a, b) => (b.on_time_rate ?? -1) - (a.on_time_rate ?? -1) || b.assigned - a.assigned);
}

export function blogLists(d: ContentData, u: DeskUser) {
  return {
    blogs: d.blogs.filter((b) => canSeeBlog(u, b)).sort((a, b) => ms(b.updated_at) - ms(a.updated_at)).map((b) => fullBlog(d, b)),
    ready: u.blogs.write ? reportsOf(d, (r) => r.status === "approved" || r.status === "sent").filter((r) => !r.blog_count).sort((a, b) => ms(b.approved_at!) - ms(a.approved_at!)) : [],
    reviewers: d.people.filter((p) => p.blog_reviewer).map((p) => ({ id: p.id, name: p.full_name, email: p.email, role: p.role })),
  };
}
/** The copies of a blog someone may see. A publisher gets the final versions only. */
export const blogDocs = (d: ContentData, u: DeskUser, blogId: string) =>
  d.docs.filter((x) => x.blog_id === blogId && (u.manager || u.blogs.review || x.kind === "blog_reviewed" || x.kind === "blog_final" || x.kind === "other"));

export function topicHistory(d: ContentData, leadId: string, now: string): TopicHistory | null {
  const lead = d.leads.find((l) => l.id === leadId);
  if (!lead) return null;
  const reports = d.reports.filter((r) => r.lead_id === leadId);
  return {
    lead, reports: Object.fromEntries(reports.map((r) => [r.id, nameOf(d, r.author_id) ?? "Someone"])), blogs: Object.fromEntries(d.blogs.filter((b) => reports.some((r) => r.id === b.report_id)).map((b) => [b.id, b.title])),
    documents: d.docs.filter((x) => x.lead_id === leadId),
    events: buildHistory([
      ...d.activity.filter((a) => a.lead_id === leadId).map((a) => ({ id: a.id, kind: "activity" as const, at: a.at, action: a.action, actor_name: nameOf(d, a.actor_id), detail: a.detail, report_id: a.report_id })),
      ...d.comments.filter((c) => c.lead_id === leadId).map((c) => ({ id: `c${c.id}`, kind: "comment" as const, at: c.created_at, action: "board_comment", actor_name: nameOf(d, c.author_id), detail: { body: c.body, column_key: c.column_key, resolved: !!c.resolved_at }, report_id: null })),
    ], now),
  };
}

const copyCount = (docs: StoredDoc[]): Record<DocStatus, number> => {
  const n = { pending: 0, stored: 0, failed: 0, link: 0 };
  for (const x of docs) n[x.status]++;
  return n;
};
export const PER_PAGE = 15;
export function archivePage(d: ContentData, q: { q: string; tab: string; writer: string; live: "" | "yes" | "no"; page: number }, canImport: boolean): ArchivePage {
  const words = q.q.trim().toLowerCase();
  const found = d.archive.filter((r) => (!q.tab || r.tab === q.tab) && (!q.writer || r.writers.includes(q.writer)) && (!q.live || (q.live === "yes") === !!r.live_url) && (!words || [r.topic, r.status, ...r.writers, ...r.cells.map((c) => c.text)].join(" ").toLowerCase().includes(words)));
  return {
    rows: found.slice((q.page - 1) * PER_PAGE, q.page * PER_PAGE).map((r) => ({ ...r, copies: copyCount(d.docs.filter((x) => x.archive_id === r.id)) })), total: found.length, page: q.page, per: PER_PAGE,
    tabs: [...new Set(d.archive.map((r) => r.tab))].map((tab) => ({ tab, n: d.archive.filter((r) => r.tab === tab).length })), writers: [...new Set(d.archive.flatMap((r) => r.writers))].sort(),
    copies: copyCount(d.docs.filter((x) => x.archive_id)), can_import: canImport,
    imports: d.imports.filter((i) => i.status !== "preview").map((i) => ({ ...i, entries: d.archive.filter((r) => r.import_id === i.id).length })),
  };
}
export const docName = (x: StoredDoc) => x.label || DOC_KIND_LABEL[x.kind];
