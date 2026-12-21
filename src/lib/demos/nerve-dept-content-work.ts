/** The steps people take on the Content Desk. Each one takes the records, checks it is allowed, and gives back new records. */
import type { AssignmentRole, Blog, BoardColumn, DeskPermissions, DeskUser, DocKind, GoogleStatus, LeadInput, LeadStatus, MemberRoles, Report, ReviewChecklist, StoredDoc } from "./nerve-dept-content.ts";
import { DOMAINS, fmtWhen, istDay, type Domain } from "./nerve-dept-content.ts";
import { contactKey, deskUser, fullLead, fullReport, leadUrl, nameOf, boardRows, seriesHold, type Activity, type BlogRecord, type ContentData, type LeadRecord, type Notice, type ReportRecord } from "./nerve-dept-content-desk.ts";
import { HOUR, RESUBMIT_HOURS, blogStep, checklistMissing, entryTypeFor, isHttpUrl, isLate, reportDueAt, reportStep, trackerRow, type BlogAction } from "./nerve-dept-content-rules.ts";

/** Who is doing it, when, and where new ids come from. */
export interface Step { me: string | null; now: string; id: () => string }
type Data = ContentData;

export const patched = <T extends { id: string }>(list: T[], id: string, change: Partial<T>): T[] => list.map((x) => (x.id === id ? { ...x, ...change } : x));
const must = <T>(found: T | undefined | null, what: string): T => { if (!found) throw new Error(`${what} not found.`); return found; };
const need = (ok: unknown, otherwise: string) => { if (!ok) throw new Error(otherwise); };
const user = (d: Data, s: Step): DeskUser => deskUser(d, s.me ?? "");
const report = (d: Data, id: string) => must(d.reports.find((r) => r.id === id), "Report");
const blog = (d: Data, id: string) => must(d.blogs.find((b) => b.id === id), "Blog");
const lead = (d: Data, id: string) => must(d.leads.find((l) => l.id === id), "Lead");

const log = (d: Data, s: Step, action: string, on: Partial<Pick<Activity, "lead_id" | "report_id" | "detail">>): Data =>
  ({ ...d, activity: [...d.activity, { id: s.id(), lead_id: null, report_id: null, detail: {}, ...on, actor_id: s.me, action, at: s.now }] });
/** Puts a notice in people's bells. Nobody is told about what they did themselves. */
function tell(d: Data, s: Step, to: (string | null | undefined)[], note: Pick<Notice, "kind" | "title" | "body" | "link">): Data {
  const ids = [...new Set(to)].filter((id): id is string => !!id && id !== s.me);
  return { ...d, notices: [...ids.map((user_id) => ({ ...note, id: s.id(), user_id, read_at: null, created_at: s.now })), ...d.notices] };
}
const managers = (d: Data, can: keyof DeskPermissions) => d.people.filter((p) => deskUser(d, p.id).can[can]).map((p) => p.id);
const admins = (d: Data) => d.people.filter((p) => p.role === "admin").map((p) => p.id);
function publishers(d: Data) { const p = d.people.filter((x) => x.publisher).map((x) => x.id); return p.length ? p : admins(d); }

/** Keeps a copy of what was handed over, tied to the last step in the history. */
function keep(d: Data, s: Step, on: Pick<StoredDoc, "lead_id" | "report_id" | "blog_id">, copies: { kind: DocKind; title: string; label?: string; url?: string; text?: string; size?: number | null }[]): Data {
  const docs = copies.map((c): StoredDoc => ({
    ...on, id: s.id(), archive_id: null, activity_id: d.activity.at(-1)?.id ?? null, kind: c.kind, label: c.label ?? "", title: c.title, source_url: c.url ?? null, source_mime: null, source_modified_at: null,
    version: 1 + d.docs.filter((x) => x.kind === c.kind && x.label === (c.label ?? "") && (on.blog_id ? x.blog_id === on.blog_id : x.report_id === on.report_id)).length,
    mime: c.kind === "other" ? null : c.text && !c.url ? "text/plain" : "application/pdf", size: c.size ?? (c.text ? c.text.length : null), has_text: !!c.text, text: c.text, status: c.kind === "other" ? "link" : "stored", note: null, attempts: 1,
    created_at: s.now, captured_at: s.now, created_by_name: nameOf(d, s.me),
  }));
  return { ...d, docs: [...d.docs, ...docs] };
}

function checkLead(i: Partial<LeadInput>) {
  if (i.title !== undefined) need(i.title.trim().length > 2, "Give the lead a title.");
  if (i.ends_at && i.starts_at) need(i.ends_at > i.starts_at, "The end time is before the start.");
  if (i.contact_email) need(/^\S+@\S+\.\S+$/.test(i.contact_email), "That email address doesn't look right.");
}
export function createLead(d: Data, s: Step, input: LeadInput): Data {
  checkLead(input);
  const u = s.me ? user(d, s) : null;
  const l: LeadRecord = { ...input, title: input.title.trim(), priority: u?.can.assign ? input.priority : 2, id: s.id(), contact_told_at: null, told_key: "", status: "new", drop_reason: "", created_by: s.me, created_at: s.now, assignments: [] };
  const next = log({ ...d, leads: [...d.leads, l] }, s, "lead_created", { lead_id: l.id });
  if (u?.can.assign) return next;
  return tell(next, s, managers(d, "assign"), {
    kind: "lead_new", title: u ? `New lead from ${u.name}: ${l.title}` : `New lead via the link: ${l.title}`, link: `/content/desk/leads?lead=${l.id}`,
    body: `${u ? "" : `From ${l.contact_name}${l.source_note ? ` (${l.source_note})` : ""}. `}${fmtWhen(l.starts_at)}${l.venue ? ` · ${l.venue}` : ""}. Nobody is assigned yet.`,
  });
}
export function updateLead(d: Data, s: Step, id: string, change: Partial<LeadInput & { status: LeadStatus; drop_reason: string }>): Data {
  const l = lead(d, id), u = user(d, s);
  need(u.can.assign || (l.created_by === u.id && l.status === "new"), "Only the person who added this lead, or whoever plans the desk, can change it.");
  checkLead(change);
  const p = u.can.assign ? { ...change } : { ...change, priority: l.priority, status: l.status };
  if (p.status === "new" && l.assignments.length) p.status = "planned";
  return log({ ...d, leads: patched(d.leads, id, p) }, s, "lead_updated", { lead_id: id });
}
export function deleteLead(d: Data, s: Step, id: string): Data {
  need(user(d, s).can.assign, "Planning is with the Content Admin.");
  const gone = new Set(d.reports.filter((r) => r.lead_id === id).map((r) => r.id));
  return {
    ...d, leads: d.leads.filter((l) => l.id !== id), reports: d.reports.filter((r) => !gone.has(r.id)), blogs: d.blogs.filter((b) => !gone.has(b.report_id)), photos: d.photos.filter((p) => !gone.has(p.report_id)),
    activity: d.activity.filter((a) => a.lead_id !== id), comments: d.comments.filter((c) => c.lead_id !== id), docs: d.docs.filter((x) => x.lead_id !== id), notices: d.notices.filter((n) => !n.link.includes(id) && ![...gone].some((g) => n.link.endsWith(g))),
  };
}
export function assign(d: Data, s: Step, leadId: string, a: { user_id: string; role: AssignmentRole; slot_start: string | null; slot_end: string | null; note: string }): Data {
  const l = lead(d, leadId);
  need(user(d, s).can.assign, "Planning is with the Content Admin.");
  const who = must(nameOf(d, a.user_id), "That person was");
  need(!l.assignments.some((x) => x.user_id === a.user_id), `${who} is already on this lead.`);
  if (a.slot_start && a.slot_end) need(a.slot_end > a.slot_start, "The slot ends before it starts.");
  const due_at = reportDueAt(l, a.slot_end, d.settings.report_hours);
  const r: ReportRecord = {
    id: s.id(), assignment_id: s.id(), lead_id: leadId, author_id: a.user_id, headline: "", body: "", submitted_body: null, people: [], links: [], doc_url: "", file_name: null, file_size: null, status: "draft", due_at,
    first_submitted_at: null, submitted_at: null, sent_back_count: 0, reviewer_id: null, review_note: "", checklist: {}, approved_at: null, photo_folder_id: null, photo_folder_url: null, no_photos: false, tracker_range: null, sent_at: null, entry_id: null, version: 1, updated_at: s.now,
  };
  const next = log({ ...d, reports: [...d.reports, r], leads: patched(d.leads, leadId, { status: "planned", assignments: [...l.assignments, { ...a, id: r.assignment_id, report_id: r.id }] }) }, s, "assigned", { lead_id: leadId, report_id: r.id, detail: { user_name: who, role: a.role, due_at } });
  return tell(next, s, [a.user_id], { kind: "assigned", title: `You're covering: ${l.title}`, body: `${fmtWhen(l.starts_at)}${l.venue ? ` · ${l.venue}` : ""}.${a.note ? `\nNote: ${a.note}` : ""}\nYour report is due ${fmtWhen(due_at)}.`, link: `/content/desk/my-work?report=${r.id}` });
}
export function unassign(d: Data, s: Step, id: string): Data {
  const l = must(d.leads.find((x) => x.assignments.some((a) => a.id === id)), "Assignment");
  const r = report(d, l.assignments.find((a) => a.id === id)!.report_id);
  need(r.status === "draft", "Their report is already in, so they stay on this lead.");
  const left = l.assignments.filter((a) => a.id !== id);
  return log({ ...d, reports: d.reports.filter((x) => x.id !== r.id), leads: patched(d.leads, l.id, { assignments: left, status: left.length ? "planned" : "new" }) }, s, "unassigned", { lead_id: l.id, report_id: r.id });
}
/** The contact hears who is coming. No mail leaves the demo: the history says what would have been sent. */
export function tellContact(d: Data, s: Step, leadId: string): Data {
  const l = lead(d, leadId), people = fullLead(d, l).assignments.map((a) => a.user_name);
  need(l.contact_email, "Add a contact email to this lead first.");
  const kind = l.status === "dropped" || !people.length ? "withdrawn" : l.contact_told_at ? "update" : "team";
  return log({ ...d, leads: patched(d.leads, leadId, { contact_told_at: s.now, told_key: contactKey(l) }) }, s, "contact_told", { lead_id: leadId, detail: { contact: l.contact_name || l.contact_email, kind, people } });
}
export const createSeries = (d: Data, s: Step, name: string, domain: string): Data => ({ ...d, series: [{ id: s.id(), name: name.trim(), domain, starts_on: null, ends_on: null, hold_reports: true, released: false }, ...d.series] });
export function releaseSeries(d: Data, s: Step, id: string): Data {
  need(user(d, s).can.review, "Reviewing is with the Content Admin.");
  return { ...d, series: patched(d.series, id, { released: true }) };
}

export interface PublicLead { title: string; details: string; domain: string; venue: string; starts_at: string; ends_at: string | null; contact_name: string; contact_phone: string; contact_email: string; organisation: string; speakers: string; audience: string; coverage: string[] }
/** What someone outside the team sends in through the lead form. */
export function publicLead(d: Data, s: Step, token: string, b: PublicLead): Data {
  need(token === d.settings.lead_token, "This link is no longer active. Ask the content team for a new one.");
  need(b.title.trim().length > 2, "Say what is happening.");
  need(b.contact_name.trim().length > 1, "Tell us who you are.");
  need(b.contact_phone.trim().length > 5, "Add a phone number we can reach you on.");
  const extra = [b.speakers && `Speakers / guests: ${b.speakers}`, b.audience && `Expected audience: ${b.audience}`, b.coverage.length && `They would like: ${b.coverage.join(", ")}`];
  return createLead(d, { ...s, me: null }, {
    title: b.title, details: [b.details.trim(), ...extra].filter(Boolean).join("\n"), domain: DOMAINS.includes(b.domain as Domain) ? b.domain : "Other", venue: b.venue.trim(), starts_at: b.starts_at, ends_at: b.ends_at, source: "public_link",
    source_note: b.organisation.trim(), contact_name: b.contact_name.trim(), contact_phone: b.contact_phone.trim(), contact_email: b.contact_email.trim().toLowerCase(), priority: 2, series_id: null,
  });
}

/** The author while it is theirs to edit, a reviewer while it is with review. */
export function canEditReport(u: DeskUser, r: Pick<Report, "author_id" | "status">): boolean {
  const mine = r.author_id === u.id;
  if (mine && (r.status === "draft" || r.status === "changes_requested")) return true;
  return u.can.review && r.status !== "sent" && (mine || ["submitted", "in_review", "approved"].includes(r.status));
}
export type ReportText = Pick<Report, "headline" | "body" | "people" | "links" | "doc_url">;
export function saveReport(d: Data, s: Step, id: string, t: Partial<ReportText & Pick<Report, "file_name" | "file_size">>): Data {
  const r = report(d, id);
  need(canEditReport(user(d, s), r), r.status === "sent" ? "This report is already in the tracker." : "This report is with the reviewer, so you can't edit it now.");
  if (t.doc_url) need(isHttpUrl(t.doc_url), "Paste the full link to the document, starting with https://.");
  const next = { ...d, reports: patched(d.reports, id, { ...t, version: r.version + 1, updated_at: s.now }) };
  return t.file_name ? log(next, s, "file_attached", { lead_id: r.lead_id, report_id: id, detail: { name: t.file_name } }) : next;
}
export function submitReport(d: Data, s: Step, id: string): Data {
  const r = report(d, id), full = fullReport(d, r);
  need(r.author_id === s.me, "Only the person who covered it submits the report.");
  const status = reportStep(r.status, "submit");
  need(r.doc_url || r.file_name, "Attach the report before submitting: upload the PDF or paste the Google Doc link.");
  need(r.headline.trim(), "Give the report a headline before submitting.");
  const again = r.status === "changes_requested", late = isLate(r.due_at, s.now, s.now);
  let next = log({ ...d, reports: patched(d.reports, id, { status, submitted_at: s.now, first_submitted_at: r.first_submitted_at ?? s.now, submitted_body: r.body, updated_at: s.now }), leads: patched(d.leads, r.lead_id, { status: "covered" }) }, s, again ? "resubmitted" : "submitted", { lead_id: r.lead_id, report_id: id, detail: { late } });
  next = keep(next, s, { lead_id: r.lead_id, report_id: id, blog_id: null }, [
    ...(r.file_name ? [{ kind: "raw_report" as const, label: "Raw report (PDF)", title: r.file_name, size: r.file_size }] : []),
    ...(r.doc_url ? [{ kind: "raw_report" as const, label: "Raw report (doc)", title: r.headline, url: r.doc_url }] : []),
    ...(r.body.trim() ? [{ kind: "report_note" as const, title: r.headline, text: r.body }] : []),
  ]);
  const hold = seriesHold(next, full);
  return tell(next, s, managers(d, "review"), {
    kind: "submitted", title: `${again ? "Resubmitted" : "Report in"}: ${full.lead_title}, ${full.author_name}`, link: `/content/desk/review?report=${id}`,
    body: hold.held ? `Part of "${full.series_name}": ${hold.submitted} of ${hold.total} reports are in. It waits for the rest before review.` : `${late ? "Submitted late. " : ""}Ready for review.`,
  });
}
export function startReview(d: Data, s: Step, id: string): Data {
  const r = report(d, id);
  need(user(d, s).can.review, "Reviewing is with the Content Admin.");
  return log({ ...d, reports: patched(d.reports, id, { status: reportStep(r.status, "start_review"), reviewer_id: s.me, updated_at: s.now }) }, s, "review_started", { lead_id: r.lead_id, report_id: id });
}
export function approveReport(d: Data, s: Step, id: string, checklist: Partial<ReviewChecklist>): Data {
  const r = report(d, id), full = fullReport(d, r), u = user(d, s);
  need(u.can.approve, "Approving is with the Content Admin.");
  const status = reportStep(r.status, "approve"), missing = checklistMissing(checklist), hold = seriesHold(d, full);
  need(!missing.length, `Tick every check before approving: ${missing.join("; ")}.`);
  need(!hold.held, `"${full.series_name}" holds its reports until all are in (${hold.submitted} of ${hold.total}). Release the series to review it now.`);
  let next = log({ ...d, reports: patched(d.reports, id, { status, checklist, approved_at: s.now, reviewer_id: u.id, updated_at: s.now }) }, s, "approved", { lead_id: r.lead_id, report_id: id, detail: { edited: (r.submitted_body ?? "") !== r.body } });
  next = tell(next, s, [r.author_id], { kind: "approved", title: `Approved: ${full.lead_title}`, body: full.photo_count || r.no_photos ? `${u.name} approved your report. It goes to the tracker next.` : `${u.name} approved your report. Add the photos so it can go to the tracker.`, link: `/content/desk/my-work?report=${id}` });
  return tell(next, s, admins(d), { kind: "ready_to_write", title: `Ready to write: ${r.headline || full.lead_title}`, body: `${u.name} approved ${full.author_name}'s report. Write the blog from it and pick a reviewer.`, link: `/content/desk/blogs?report=${id}` });
}
export function sendBackReport(d: Data, s: Step, id: string, note: string): Data {
  const r = report(d, id), u = user(d, s);
  need(u.can.review, "Reviewing is with the Content Admin.");
  const status = reportStep(r.status, "send_back"), due_at = new Date(Date.parse(s.now) + RESUBMIT_HOURS * HOUR).toISOString();
  need(note.trim().length > 4, "Say what needs fixing. The reporter only sees your note.");
  const next = log({ ...d, reports: patched(d.reports, id, { status, review_note: note.trim(), due_at, reviewer_id: u.id, sent_back_count: r.sent_back_count + 1, updated_at: s.now }) }, s, "sent_back", { lead_id: r.lead_id, report_id: id, detail: { note: note.trim(), due_at } });
  return tell(next, s, [r.author_id], { kind: "sent_back", title: `Changes needed: ${lead(d, r.lead_id).title}`, body: `${u.name}: ${note.trim()}\nPlease fix and resubmit by ${fmtWhen(due_at)}.`, link: `/content/desk/my-work?report=${id}` });
}

export function addPhotos(d: Data, s: Step, id: string, files: { name: string; type: string; size: number; url?: string }[], credit: string): Data {
  const r = report(d, id);
  need(r.status !== "sent", "This report is already in the tracker.");
  need(files.length && files.every((f) => f.type.startsWith("image/")), "Choose photos: JPG, PNG or WebP.");
  const folder = r.photo_folder_url ?? `https://drive.demo/riverside-content/${istDay(lead(d, r.lead_id).starts_at)}-${id}`;
  return { ...d, reports: patched(d.reports, id, { photo_folder_url: folder, no_photos: false }), photos: [...d.photos, ...files.map((f) => ({ id: s.id(), report_id: id, name: f.name, mime: f.type, size: f.size, credit: credit.trim(), uploaded_by_name: nameOf(d, s.me), created_at: s.now, url: f.url }))] };
}
export const deletePhoto = (d: Data, _s: Step, id: string): Data => ({ ...d, photos: d.photos.filter((p) => p.id !== id) });
export function setNoPhotos(d: Data, s: Step, id: string, yes: boolean): Data {
  const r = report(d, id);
  need(user(d, s).can.tracker, "Photos and the tracker are with the Content Admin.");
  return log({ ...d, reports: patched(d.reports, id, { no_photos: yes }) }, s, yes ? "no_photos" : "photos_needed", { lead_id: r.lead_id, report_id: id });
}
export function trackerRowFor(d: Data, id: string, now: string): string[] {
  const r = fullReport(d, report(d, id));
  const reporters = [...new Set(fullLead(d, lead(d, r.lead_id)).assignments.map((a) => a.user_name))];
  return trackerRow({ ...r, title: r.lead_title, reporters: reporters.length ? reporters : [r.author_name], document: r.doc_url || (r.file_name ? `https://nerve.demo/reports/${r.id}.pdf` : ""), reviewer: r.reviewer_name, nerve_url: `https://nerve.demo/content/desk/review?report=${r.id}`, sent_at: now });
}
/** Into the tracker, and filed in the knowledge base so Browse, Ask AI and the newsletter know about it. */
export function sendToTracker(d: Data, s: Step, id: string, manual: boolean): Data {
  const r = fullReport(d, report(d, id));
  need(user(d, s).can.tracker, "Photos and the tracker are with the Content Admin.");
  const status = reportStep(r.status, "send");
  need(r.photo_count || r.no_photos, "Add the photos first, or mark this report as needing none.");
  need(manual || (d.settings.google.connected && d.settings.google.sheet), "The tracker sheet isn't connected. Connect it in Settings, or add the row by hand.");
  const entry = s.id(), day = istDay(r.starts_at), year = Number(day.slice(0, 4)) - (Number(day.slice(5, 7)) < 6 ? 1 : 0);
  const range = manual ? "added by hand" : `Reports!A${2 + d.archive.length + d.reports.filter((x) => x.status === "sent").length}`;
  const next = log({
    ...d, reports: patched(d.reports, id, { status, sent_at: s.now, tracker_range: range, entry_id: entry, updated_at: s.now }),
    entries: [{ id: entry, title: r.headline || r.lead_title, dept: "University-Wide", type: entryTypeFor(r.domain), body: [r.body.trim(), r.venue && `Venue: ${r.venue}`].filter(Boolean).join("\n\n"), priority: r.priority === 1 ? "High" : "Normal", entry_date: day, created_by: r.author_id, tags: ["content-desk", r.domain.toLowerCase()], author_name: r.author_name, academic_year: `${year}-${String(year + 1).slice(2)}`, student_count: null, external_link: r.doc_url || r.photo_folder_url || "", collaborating_org: "", created_at: s.now, attachments: [] }, ...d.entries],
  }, s, "sent_to_tracker", { lead_id: r.lead_id, report_id: id, detail: { range, manual } });
  return tell(next, s, [r.author_id], { kind: "sent", title: `In the tracker: ${r.lead_title}`, body: "Your report is with the article team now. Thank you!", link: `/content/desk/my-work?report=${id}` });
}

const okLink = (url: string) => need(!url || isHttpUrl(url), "Paste the full link, starting with https://.");
const blogLink = (id: string) => `/content/desk/blogs?blog=${id}`;
export function createBlog(d: Data, s: Step, b: Pick<Blog, "report_id" | "title" | "doc_url" | "reviewer_id">): Data {
  const r = report(d, b.report_id);
  need(user(d, s).blogs.write, "Only the Content Admin writes blogs.");
  need(r.status === "approved" || r.status === "sent", "Only an approved report can be written up as a blog.");
  need(b.title.trim().length > 2, "Give the blog a working title.");
  okLink(b.doc_url);
  const next: BlogRecord = { ...b, title: b.title.trim(), id: s.id(), writer_id: s.me, publisher_id: null, status: "writing", review_note: "", submitted_at: null, reviewed_at: null, published_at: null, live_url: "", medium_url: "", version: 1, in_ask_ai: null, created_at: s.now, updated_at: s.now };
  return log({ ...d, blogs: [...d.blogs, next] }, s, "blog_started", { lead_id: r.lead_id, report_id: r.id, detail: { blog_id: next.id, title: next.title } });
}
export function updateBlog(d: Data, s: Step, id: string, p: Partial<Pick<Blog, "title" | "doc_url" | "reviewer_id" | "live_url" | "medium_url">>): Data {
  const b = blog(d, id), u = user(d, s);
  if (p.live_url !== undefined || p.medium_url !== undefined) {
    need(u.blogs.publish, "Only the publisher sets the live link.");
    need(b.status === "published", "Publish the blog to add its live link.");
    need(p.live_url !== "", "A published blog needs its live link.");
  } else {
    need(u.blogs.write, "Only the Content Admin edits the blog.");
    need(b.status !== "published", "This blog is already published.");
  }
  if (p.title !== undefined) need(p.title.trim().length > 2, "Give the blog a working title.");
  for (const url of [p.doc_url, p.live_url, p.medium_url]) okLink(url ?? "");
  const next = { ...d, blogs: patched(d.blogs, id, { ...p, version: b.version + 1, updated_at: s.now }) };
  return p.reviewer_id && p.reviewer_id !== b.reviewer_id && b.status === "in_review" ? tell(next, s, [p.reviewer_id], { kind: "blog_review", title: `Blog to review: ${b.title}`, body: `${u.name} passed this blog to you for review.`, link: blogLink(id) }) : next;
}
export function deleteBlog(d: Data, s: Step, id: string): Data {
  const b = blog(d, id);
  need(user(d, s).blogs.write, "Only the Content Admin removes a blog.");
  need(b.status !== "published", "A published blog stays on record.");
  return log({ ...d, blogs: d.blogs.filter((x) => x.id !== id), comments: d.comments.filter((c) => c.row_key !== `blog:${id}`) }, s, "blog_removed", { lead_id: report(d, b.report_id).lead_id, report_id: b.report_id, detail: { blog_id: id, title: b.title } });
}

/** One step of a blog: to the reviewer, on to the publisher, back to the writer, or live. */
export function moveBlog(d: Data, s: Step, id: string, action: BlogAction, with_: { note?: string; live_url?: string; medium_url?: string } = {}): Data {
  const b = blog(d, id), u = user(d, s), admin = u.desk_role === "content_admin", r = report(d, b.report_id);
  const reviewer = nameOf(d, b.reviewer_id), note = with_.note?.trim() ?? "", live = with_.live_url?.trim() ?? "", medium = with_.medium_url?.trim() ?? "";
  if (action === "submit" || action === "pass") need(admin, "Only the Content Admin sends a blog on.");
  if (action === "approve") need(admin || b.reviewer_id === u.id, `This blog is with ${reviewer ?? "another reviewer"}.`);
  if (action === "send_back") need(admin || (b.status === "in_review" ? b.reviewer_id === u.id : u.blogs.publish), b.status === "in_review" ? `This blog is with ${reviewer ?? "another reviewer"}.` : "Only the publisher can return a reviewed blog.");
  if (action === "publish") need(u.blogs.publish, "Only the publisher marks a blog as published.");
  const status = blogStep(b.status, action), again = b.status === "changes_requested";
  if (action === "submit" || action === "pass") need(b.doc_url, "Add the link to the blog's document first.");
  if (action === "submit") need(b.reviewer_id, "Pick a blog reviewer first.");
  if (action === "send_back") need(note.length > 4, "Say what needs changing. The writer only sees your note.");
  if (action === "publish") { need(live, "Paste the live link of the published blog."); okLink(live); okLink(medium); }
  const [word, detail, change]: [string, Record<string, unknown>, Partial<BlogRecord>] = {
    submit: [again ? "blog_resubmitted" : "blog_submitted", { reviewer_name: reviewer }, { submitted_at: s.now, review_note: "" }] as const,
    approve: ["blog_reviewed", {}, { reviewed_at: s.now, reviewer_id: b.reviewer_id ?? u.id }] as const,
    pass: ["blog_passed", { skipped_review: b.status !== "in_review" }, { reviewed_at: s.now, review_note: "" }] as const,
    send_back: ["blog_sent_back", { note }, { review_note: note }] as const,
    publish: ["blog_published", { live_url: live }, { published_at: s.now, publisher_id: u.id, live_url: live, medium_url: medium }] as const,
  }[action] as [string, Record<string, unknown>, Partial<BlogRecord>];
  let next = log({ ...d, blogs: patched(d.blogs, id, { ...change, status, version: b.version + 1, updated_at: s.now }) }, s, word, { lead_id: r.lead_id, report_id: r.id, detail: { ...detail, blog_id: id, title: b.title } });
  const kind: DocKind | null = { submit: "blog_draft" as const, approve: "blog_reviewed" as const, pass: "blog_reviewed" as const, send_back: null, publish: "blog_final" as const }[action];
  if (kind && b.doc_url) next = keep(next, s, { lead_id: r.lead_id, report_id: r.id, blog_id: id }, [{ kind, title: b.title, url: b.doc_url }, ...(live ? [{ kind: "other" as const, label: "Live link", title: b.title, url: live }] : []), ...(medium ? [{ kind: "other" as const, label: "Medium", title: b.title, url: medium }] : [])]);
  const say = (to: (string | null)[], kind_: string, title: string, body: string) => { next = tell(next, s, to, { kind: kind_, title: `${title}: ${b.title}`, body, link: blogLink(id) }); };
  if (action === "submit") say([b.reviewer_id], "blog_review", "Blog to review", `${u.name} ${again ? "made the changes you asked for" : `wrote this from ${nameOf(d, r.author_id)}'s report`}. Review it and pass it on to the publisher.`);
  if (action === "approve" || action === "pass") {
    say(publishers(d), "blog_publish", "Ready to publish", `${u.name} ${action === "approve" ? "reviewed" : "passed"} this blog. Publish it and attach the live link.`);
    if (action === "approve") say([b.writer_id], "blog_reviewed", "Reviewed", `${u.name} passed it to the publisher.`);
    else if (b.status === "in_review") say([b.reviewer_id], "blog_reviewed", "No longer needs your review", `${u.name} passed it to the publisher.`);
  }
  if (action === "send_back") say([b.writer_id], "blog_sent_back", "Changes needed on the blog", `${u.name}: ${note}`);
  if (action === "publish") {
    say([b.writer_id, b.reviewer_id, ...admins(d)], "blog_published", "Live", `${u.name} published it.\n${live}`);
    if (![b.writer_id, b.reviewer_id, ...admins(d)].includes(r.author_id)) next = tell(next, s, [r.author_id], { kind: "blog_published", title: `Live: ${b.title}`, body: `${u.name} published it.\n${live}`, link: `/content/desk/my-work?report=${r.id}` });
    next = addToAskAi(next, { ...s, me: null }, id);
  }
  return next;
}
/** Files a published blog in the knowledge base the demo's Ask AI answers from. */
export function addToAskAi(d: Data, s: Step, id: string): Data {
  const b = blog(d, id), r = fullReport(d, report(d, b.report_id)), tag = `blog:${id}`;
  need(b.status === "published", "A blog goes into Ask AI once it is published.");
  const old = d.entries.find((e) => e.tags.includes(tag));
  const entry = { title: b.title, body: [r.body.trim() || `A blog about ${r.lead_title}.`, `Read it at ${b.live_url}`].join("\n\n"), external_link: b.live_url };
  const entries = old ? patched(d.entries, old.id, entry) : [{ ...entry, id: s.id(), dept: "University-Wide", type: entryTypeFor(r.domain), priority: "Normal" as const, entry_date: istDay(b.published_at ?? s.now), created_by: b.writer_id, tags: ["blog", tag], author_name: nameOf(d, b.writer_id) ?? "", academic_year: "", student_count: null, collaborating_org: "", created_at: s.now, attachments: [] }, ...d.entries];
  return log({ ...d, entries, blogs: patched(d.blogs, id, { in_ask_ai: s.now }) }, s, "rag_imported", { lead_id: r.lead_id, report_id: r.id, detail: { blog_id: id, title: b.title, updated: !!old } });
}

export function addComment(d: Data, s: Step, c: { lead_id: string; row_key: string; column_key: BoardColumn; body: string; notify: boolean }): Data {
  need(c.body.trim(), "Write the comment first.");
  const row = must(boardRows(d, 3650, s.now).find((r) => r.key === c.row_key), "That row was");
  const next = { ...d, comments: [...d.comments, { id: s.id(), lead_id: c.lead_id, row_key: c.row_key, column_key: c.column_key, body: c.body.trim(), author_id: s.me, created_at: s.now, resolved_at: null, resolved_by: null }] };
  if (!c.notify) return next;
  const link = row.stage === "reporting" ? `/content/desk/my-work?report=${row.report_id}` : row.stage === "lead_review" ? `/content/desk/review?report=${row.report_id}` : row.blog_id ? blogLink(row.blog_id) : row.report_id ? `/content/desk/blogs?report=${row.report_id}` : `/content/desk/board?row=${encodeURIComponent(row.key)}`;
  return tell(next, s, [row.owner_id], { kind: "board_comment", title: `${nameOf(d, s.me)} commented on ${row.blog?.title ?? row.lead.title}`, body: c.body.trim(), link });
}
export const resolveComment = (d: Data, s: Step, id: string, yes: boolean): Data => ({ ...d, comments: patched(d.comments, id, { resolved_at: yes ? s.now : null, resolved_by: yes ? s.me : null }) });
export const deleteComment = (d: Data, _s: Step, id: string): Data => ({ ...d, comments: d.comments.filter((c) => c.id !== id) });
export const readNotices = (d: Data, s: Step, id?: string): Data => ({ ...d, notices: d.notices.map((n) => (n.user_id === s.me && !n.read_at && (!id || n.id === id) ? { ...n, read_at: s.now } : n)) });

const settings = (d: Data, change: Partial<Data["settings"]>): Data => ({ ...d, settings: { ...d.settings, ...change } });
export function savePermissions(d: Data, s: Step, p: Partial<DeskPermissions>): Data {
  need(user(d, s).desk_role === "content_admin", "Only the Content Admin sets what the Team Lead can do.");
  return settings(d, { lead_permissions: { ...d.settings.lead_permissions, ...p } });
}
export const setMemberRoles = (d: Data, _s: Step, id: string, p: Partial<Pick<MemberRoles, "blog_reviewer" | "publisher">>): Data => ({ ...d, people: patched<Data["people"][number]>(d.people, id, p) });
export function setReportHours(d: Data, _s: Step, hours: number): Data {
  need(Number.isInteger(hours) && hours >= 4 && hours <= 168, "Choose between 4 and 168 hours.");
  return settings(d, { report_hours: hours });
}
export const rotateLeadLink = (d: Data, s: Step): Data => settings(d, { lead_token: `tell-us-${Date.parse(s.now).toString(36)}${s.id()}` });
export const setGoogle = (d: Data, _s: Step, g: Partial<GoogleStatus>): Data => settings(d, { google: { ...d.settings.google, ...g } });
export const shareLeadLink = (d: Data, s: Step, to: string[]): Data => { need(to.length, "Add an email address."); return log(d, s, "lead_link_sent", { detail: { to, link: leadUrl(d.settings.lead_token) } }); };
