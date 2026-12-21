/** The rules of the Content Desk: deadlines, clashes, who may do what, where each piece of work is, and what followed each step. */
import {
  BOARD_STAGES, CHECKLIST, istDay,
  type Assignment, type Blog, type BlogStatus, type BoardRow, type BoardStage, type Clash, type DeskPermissions, type DeskRole, type HistoryEvent,
  type Lead, type Person, type PersonStats, type Report, type ReportStatus, type ReviewChecklist,
} from "./nerve-dept-content.ts";

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
/** A report sent back gets this long to be fixed. */
export const RESUBMIT_HOURS = 24;
/** A session with no end time is taken to last this long. */
const SESSION_HOURS = 2;
const ms = (d: string) => Date.parse(d);

type Times = Pick<Lead, "starts_at" | "ends_at">;
const endOf = (b: Times) => (b.ends_at ? ms(b.ends_at) : ms(b.starts_at) + SESSION_HOURS * HOUR);

/** The end of the person's slot, or of the session, plus the hours the team allows. */
export const reportDueAt = (lead: Times, slotEnd: string | null, hours: number) => new Date((slotEnd ? ms(slotEnd) : endOf(lead)) + hours * HOUR).toISOString();
export const isLate = (dueAt: string, submittedAt: string | null, now: string) => ms(submittedAt ?? now) > ms(dueAt);

type Booking = Clash["with"];
/** Overlapping times, or the same day in a different domain. */
export function findClashes(next: Booking, existing: Booking[]): Clash[] {
  return existing.filter((b) => b.lead_id !== next.lead_id).flatMap((b) => {
    const overlap = ms(next.starts_at) < endOf(b) && ms(b.starts_at) < endOf(next);
    const otherDomain = istDay(b.starts_at) === istDay(next.starts_at) && b.domain !== next.domain;
    return overlap || otherDomain ? [{ with: b, overlap, otherDomain }] : [];
  });
}

/** What to do first: sent back, then priority, then the nearest deadline. Finished work is left out. */
export const workOrder = <T extends Pick<Report, "priority" | "due_at" | "status">>(items: T[]): T[] =>
  items.filter((i) => i.status === "draft" || i.status === "changes_requested")
    .sort((a, b) => Number(b.status === "changes_requested") - Number(a.status === "changes_requested") || a.priority - b.priority || ms(a.due_at) - ms(b.due_at));

export type ReportAction = "submit" | "start_review" | "approve" | "send_back" | "send";
const REPORT_MOVES: Record<ReportAction, [from: ReportStatus[], to: ReportStatus, past: string]> = {
  submit: [["draft", "changes_requested"], "submitted", "submitted"],
  start_review: [["submitted"], "in_review", "reviewed"],
  approve: [["submitted", "in_review"], "approved", "approved"],
  send_back: [["submitted", "in_review", "approved"], "changes_requested", "sent back"],
  send: [["approved"], "sent", "sent to the tracker"],
};
const REPORT_IS: Record<ReportStatus, string> = { draft: "a draft", submitted: "submitted", in_review: "in review", changes_requested: "sent back", approved: "approved", sent: "in the tracker" };
/** The status a step leads to. Throws when the step is not allowed now. */
export function reportStep(status: ReportStatus, action: ReportAction): ReportStatus {
  const [from, to, past] = REPORT_MOVES[action];
  if (!from.includes(status)) throw new Error(`This report is ${REPORT_IS[status]}. It can't be ${past} now.`);
  return to;
}

export type BlogAction = "submit" | "approve" | "pass" | "send_back" | "publish";
const BLOG_MOVES: Record<BlogAction, [from: BlogStatus[], to: BlogStatus]> = {
  submit: [["writing", "changes_requested"], "in_review"],
  approve: [["in_review"], "reviewed"],
  pass: [["writing", "changes_requested", "in_review"], "reviewed"],
  send_back: [["in_review", "reviewed"], "changes_requested"],
  publish: [["reviewed"], "published"],
};
const BLOG_IS: Record<BlogStatus, string> = { writing: "still being written", in_review: "with the blog reviewer", changes_requested: "back with the writer", reviewed: "waiting for the publisher", published: "already published" };
export function blogStep(status: BlogStatus, action: BlogAction): BlogStatus {
  const [from, to] = BLOG_MOVES[action];
  if (!from.includes(status)) throw new Error(`This blog is ${BLOG_IS[status]}.`);
  return to;
}

export const checklistMissing = (c: Partial<ReviewChecklist>) => CHECKLIST.filter(([k]) => !c[k]).map(([, label]) => label);

/** A series that holds its reports: are they all in? */
export function seriesComplete(reports: { status: ReportStatus }[]) {
  const submitted = reports.filter((r) => r.status !== "draft" && r.status !== "changes_requested").length;
  return { submitted, total: reports.length, complete: reports.length > 0 && submitted === reports.length };
}

export function personStats(who: { id: string; name: string }, rows: (Pick<Report, "due_at" | "first_submitted_at" | "status" | "sent_back_count"> & { session_end: string })[], now: string): PersonStats {
  const handed = rows.flatMap((r) => (r.first_submitted_at ? [{ ...r, at: r.first_submitted_at }] : []));
  const late = handed.filter((r) => ms(r.at) > ms(r.due_at)).length;
  const hours = handed.map((r) => (ms(r.at) - ms(r.session_end)) / HOUR).filter((h) => h >= 0);
  return {
    user_id: who.id, name: who.name, assigned: rows.length, submitted: handed.length, on_time: handed.length - late, late,
    overdue_open: rows.filter((r) => !r.first_submitted_at && ms(r.due_at) < ms(now)).length,
    sent_back: rows.reduce((n, r) => n + r.sent_back_count, 0),
    on_time_rate: handed.length ? (handed.length - late) / handed.length : null,
    avg_hours_to_submit: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null,
  };
}

export const TRACKER_HEADERS = ["Date", "Title", "Domain", "Venue", "Reporter(s)", "Report", "People / quotes", "LinkedIn", "Photos folder", "Reviewed by", "Nerve link", "Sent on"] as const;
/** One row for the content tracker. A cell that starts like a formula is kept as text. */
export function trackerRow(i: { starts_at: string; title: string; headline: string; domain: string; venue: string; reporters: string[]; document: string; body: string; people: Person[]; links: string[]; photo_folder_url: string | null; reviewer: string | null; nerve_url: string; sent_at: string }): string[] {
  const people = i.people.map((p) => [p.name, p.designation].filter(Boolean).join(", ") + (p.quote ? `: "${p.quote}"` : "")).join("\n");
  const linkedin = new Set([...i.people.map((p) => p.linkedin ?? ""), ...i.links].filter((l) => /linkedin\./i.test(l)));
  return [
    istDay(i.starts_at), i.headline.trim() || i.title, i.domain, i.venue, i.reporters.join(", "), [i.document, i.body.trim()].filter(Boolean).join("\n\n"),
    people, [...linkedin].join("\n"), i.photo_folder_url ?? "", i.reviewer ?? "", i.nerve_url, istDay(i.sent_at),
  ].map((s) => (/^[=+\-@]/.test(s) ? `'${s}` : s));
}

/** What a lead's domain is filed under in the knowledge base. */
export function entryTypeFor(domain: string): string {
  if (domain === "Research" || domain === "Innovation") return "Research";
  if (["Placement", "Internship", "Achievement", "Field visit"].includes(domain)) return "Student activity";
  return domain === "MoU" ? "Policy" : domain === "Session / lecture" ? "Faculty" : "Program update";
}

export function isHttpUrl(s: string): boolean {
  try { return /^https?:$/.test(new URL(s).protocol); } catch { return false; }
}

/** What a Team Lead may do until the Content Admin changes it. */
export const LEAD_DEFAULT_PERMISSIONS: DeskPermissions = { board: true, assign: true, review: true, approve: true, tracker: true, settings: false };
const every = (yes: boolean): DeskPermissions => ({ board: yes, assign: yes, review: yes, approve: yes, tracker: yes, settings: yes });
export const permissionsFor = (role: DeskRole, lead: DeskPermissions): DeskPermissions => (role === "team_lead" ? lead : every(role === "content_admin"));

type BoardLead = Pick<Lead, "id" | "title" | "domain" | "venue" | "starts_at" | "priority" | "status" | "source" | "created_by_name" | "created_at" | "series_name"> & { assignments: Pick<Assignment, "report_id">[] };

/** Where a piece of work is, who it waits on, and since when. */
export function boardStage(lead: Pick<Lead, "status" | "created_at">, report: Report | null, blog: Blog | null): Pick<BoardRow, "stage" | "owner" | "owner_id" | "since"> {
  const at = (stage: BoardStage, owner: string, owner_id: string | null, since: string | null) => ({ stage, owner, owner_id, since });
  if (lead.status === "dropped") return at("dropped", "-", null, null);
  if (!report) return at("unassigned", "Content Lead", null, lead.created_at);
  if (report.status === "draft" || report.status === "changes_requested") return at("reporting", report.author_name, report.author_id, report.status === "changes_requested" ? report.updated_at : null);
  if (report.status === "submitted" || report.status === "in_review") return at("lead_review", report.reviewer_name ?? "Content Lead", report.reviewer_id, report.submitted_at);
  if (!blog) return at("admin", "Content Admin", null, report.approved_at);
  if (blog.status === "in_review") return at("blog_review", blog.reviewer_name ?? "Blog reviewer", blog.reviewer_id, blog.submitted_at);
  if (blog.status === "reviewed") return at("publisher", "Publisher", null, blog.reviewed_at);
  if (blog.status === "published") return at("live", blog.publisher_name ?? "Publisher", blog.publisher_id, blog.published_at);
  return at("admin", blog.writer_name ?? "Content Admin", blog.writer_id, blog.status === "writing" ? blog.created_at : blog.updated_at);
}

/** One row for each lead nobody has, each report, and each extra blog from the same report. Newest session first. */
export function buildBoard(leads: BoardLead[], reports: Report[], blogs: Blog[], now: string): BoardRow[] {
  return [...leads].sort((a, b) => ms(b.starts_at) - ms(a.starts_at) || a.id.localeCompare(b.id)).flatMap((l): BoardRow[] => {
    const lead = { title: l.title, domain: l.domain, venue: l.venue, starts_at: l.starts_at, priority: l.priority, status: l.status, source: l.source, by: l.created_by_name, series: l.series_name };
    const base = { lead_id: l.id, lead, report_id: null, blog_id: null, continuation: false, report: null, blog: null };
    const mine = reports.filter((r) => r.lead_id === l.id);
    if (!mine.length) return [{ ...base, key: `lead:${l.id}`, ...boardStage(l, null, null) }];
    return mine.flatMap((r): BoardRow[] => {
      const report = { ...r, late: isLate(r.due_at, r.first_submitted_at ?? r.submitted_at, now) };
      const written = blogs.filter((b) => b.report_id === r.id).sort((a, b) => ms(a.created_at) - ms(b.created_at));
      if (!written.length) return [{ ...base, key: `rep:${r.id}`, report_id: r.id, report, ...boardStage(l, r, null) }];
      return written.map((b, i) => ({ ...base, key: i ? `blog:${b.id}` : `rep:${r.id}`, report_id: r.id, blog_id: b.id, continuation: i > 0, report, blog: b, ...boardStage(l, r, b) }));
    });
  });
}
export const stageCounts = (rows: BoardRow[]) => Object.fromEntries(BOARD_STAGES.map((s) => [s, rows.filter((r) => r.stage === s).length])) as Record<BoardStage, number>;

/** Managers see every blog, a reviewer the ones given to them, a publisher only finished work. */
export function canSeeBlog(u: { manager: boolean; id: string; blogs: { write: boolean; review: boolean; publish: boolean } }, b: Pick<Blog, "status" | "reviewer_id">): boolean {
  return u.manager || u.blogs.write || (u.blogs.review && b.reviewer_id === u.id) || (u.blogs.publish && (b.status === "reviewed" || b.status === "published"));
}

type HistoryIn = Pick<HistoryEvent, "id" | "kind" | "at" | "action" | "actor_name" | "detail" | "report_id">;
/** Steps after which nothing more is expected. */
const ENDS = new Set(["blog_published", "blog_removed", "unassigned", "contact_told", "rag_imported"]);

/** Everything that happened, oldest first, with the step that followed each one on the same piece of work, or how long it has waited. */
export function buildHistory(items: HistoryIn[], now: string): HistoryEvent[] {
  const events = items.map((e) => ({ ...e, blog_id: typeof e.detail.blog_id === "string" ? e.detail.blog_id : null }))
    .sort((a, b) => ms(a.at) - ms(b.at) || Number(a.kind === "comment") - Number(b.kind === "comment"));
  const hours = (a: string, b: string) => Math.round(((ms(b) - ms(a)) / HOUR) * 10) / 10;
  return events.map((e, i) => {
    if (e.kind === "comment") return { ...e, next: null, waiting_hours: null };
    const n = events.slice(i + 1).find((x) => x.kind === "activity" && (e.blog_id ? x.blog_id === e.blog_id : !e.report_id || x.report_id === e.report_id));
    return {
      ...e, next: n ? { id: n.id, action: n.action, actor_name: n.actor_name, detail: n.detail, at: n.at, hours: hours(e.at, n.at) } : null,
      waiting_hours: n || ENDS.has(e.action) ? null : hours(e.at, now),
    };
  });
}
