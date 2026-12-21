/** The starting data. Stories are played through the same steps the pages use, so history, notices and copies always agree. */
import { istDay, type LeadInput } from "./nerve-dept-content.ts";
import { commitImport, parseTab } from "./nerve-dept-content-archive.ts";
import type { ContentData, Member } from "./nerve-dept-content-desk.ts";
import { DAY, HOUR, LEAD_DEFAULT_PERMISSIONS } from "./nerve-dept-content-rules.ts";
import { seedQr } from "./nerve-dept-content-seed-qr.ts";
import { ENTRIES, LOOSE, OLD_SHEETS, STORIES, type Fate, type Story } from "./nerve-dept-content-stories.ts";
import { addComment, addPhotos, approveReport, assign, createBlog, createLead, moveBlog, publicLead, resolveComment, saveReport, sendBackReport, sendToTracker, setNoPhotos, startReview, submitReport, tellContact, updateLead, type Step } from "./nerve-dept-content-work.ts";

export const HEAD = "vikram", LEAD = "leena", WRITER = "anika";
const PEOPLE: [string, string, string, Member["role"], string | null, string, boolean, boolean][] = [
  [HEAD, "Vikram Talwar", "contenthead@nerve.demo", "admin", null, "University-Wide", false, false],
  [LEAD, "Leena D'Souza", "leena.dsouza@nerve.demo", "sub_admin", HEAD, "University-Wide", false, false],
  [WRITER, "Anika Roy", "writer@nerve.demo", "user", LEAD, "University-Wide", false, true],
  ["farhan", "Farhan Ali", "farhan.ali@nerve.demo", "user", LEAD, "Engineering", false, false],
  ["shreya", "Shreya Dutta", "shreya.dutta@nerve.demo", "user", LEAD, "Medical", false, false],
  ["gauri", "Gauri Pillai", "gauri.pillai@nerve.demo", "user", LEAD, "Arts & Humanities", true, false],
  ["nikhil", "Nikhil Rao", "nikhil.rao@nerve.demo", "user", null, "Computer Applications", false, true],
];

/** How far each story went, in order. */
const ORDER: Fate[] = ["submitted", "in_review", "back", "approved", "sent", "writing", "blog_review", "blog_back", "to_publish", "live"];
const NOTES: Partial<Record<Fate, string>> = {
  back: "Please add the number of students who attended and check the spelling of the trust's name. The opening line could say what changed, not just that a workshop took place.",
  blog_back: "The second half repeats the first. Cut it to 500 words and open with the grandmother quote.",
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const checks = { facts: true, website_ok: true, linkedin: true, sensitive_removed: true };

export function seedContent(now: Date): ContentData {
  let n = 0;
  const id = () => `c${++n}`;
  const t0 = now.getTime(), start = Date.parse(`${istDay(now)}T00:00:00+05:30`);
  const when = (day: number, at: string) => start + day * DAY + (Number(at.slice(0, 2)) + Number(at.slice(3)) / 60) * HOUR;
  const iso = (t: number) => new Date(t).toISOString();
  /** Nothing in the story happens after now. */
  const step = (me: string | null, t: number): Step => ({ me, id, now: iso(Math.min(t, t0 - 5 * 60_000)) });

  let d: ContentData = {
    people: PEOPLE.map(([pid, full_name, email, role, managed_by, department, blog_reviewer, publisher], i) => ({ id: pid, full_name, email, role, managed_by, department, team: "content", mobile: null, blog_reviewer, publisher, created_at: iso(t0 - (400 - i * 30) * DAY), updated_at: iso(t0 - 60 * DAY) })),
    entries: ENTRIES.map(([ago, title, dept, type, priority, by, body, collaborating_org, tags]) => {
      const day = istDay(new Date(t0 - ago * DAY)), y = Number(day.slice(0, 4)) - (Number(day.slice(5, 7)) < 6 ? 1 : 0);
      return { id: id(), title, dept, type, body, priority, entry_date: day, created_by: by, tags, author_name: PEOPLE.find((p) => p[0] === by)![1], academic_year: `${y}-${String(y + 1).slice(2)}`, student_count: null, external_link: "", collaborating_org, created_at: iso(t0 - ago * DAY), attachments: [] };
    }),
    leads: [], reports: [], blogs: [], photos: [], activity: [], comments: [], notices: [], docs: [], archive: [], imports: [],
    series: [{ id: "jury", name: "Design jury week", domain: "Event", starts_on: istDay(iso(when(-5, "12:00"))), ends_on: istDay(iso(when(-1, "12:00"))), hold_reports: true, released: false }],
    settings: {
      report_hours: 48, lead_token: "tell-us-riverside", lead_permissions: LEAD_DEFAULT_PERMISSIONS,
      google: {
        client: "app", client_id: "riverside-content.apps.nerve.demo", redirect_uri: "https://nerve.demo/api/content-desk/google/callback", connected: true, account_email: "contenthead@nerve.demo", expected_email: "contenthead@nerve.demo",
        folder: { id: "folder", name: "Riverside content photos", url: "https://drive.demo/riverside-content" }, sheet: { id: "sheet", title: "Riverside content tracker", tab: "Reports", url: "https://sheets.demo/riverside-tracker" }, connected_at: iso(t0 - 120 * DAY), connected_by_name: "Vikram Talwar",
      },
    },
    qr: seedQr(now),
  };

  const input = (s: Pick<Story, "title" | "domain" | "venue" | "source" | "contact" | "day" | "at" | "hours" | "priority" | "series"> & { org?: string; details?: string }): LeadInput => ({
    title: s.title, details: s.details ?? "", domain: s.domain, venue: s.venue, starts_at: iso(when(s.day, s.at)), ends_at: iso(when(s.day, s.at) + s.hours * HOUR), source: s.source, source_note: s.org ?? "",
    contact_name: s.contact ?? "", contact_phone: s.contact ? "+91 00000 12345" : "", contact_email: s.contact ? `${slug(s.contact.replace(/^(Dr|Prof|Adv|Sr)\. /, "")).replace(/-/g, ".")}@riverside.demo` : "", priority: s.priority ?? 2, series_id: s.series ?? null,
  });

  for (const s of STORIES) {
    const begins = when(s.day, s.at), ends = begins + s.hours * HOUR, planned = Math.min(begins, t0) - 2 * DAY;
    d = createLead(d, step(s.source === "public_link" ? null : s.source === "self" ? s.who : LEAD, planned), input(s));
    const lead = d.leads.at(-1)!.id;
    d = assign(d, step(LEAD, planned + 2 * HOUR), lead, { user_id: s.who, role: "reporter", slot_start: null, slot_end: null, note: s.priority === 1 ? "Top story for this week. Get a quote from a student too." : "" });
    if (s.contact) d = tellContact(d, step(LEAD, planned + 2.2 * HOUR), lead);
    const r = d.reports.at(-1)!.id, reach = ORDER.indexOf(s.fate);
    if (s.in === undefined) continue;
    const to = (f: Fate) => reach >= ORDER.indexOf(f) && !(s.fate === "back" && f === "approved");
    const t = ends + s.in * HOUR;
    d = saveReport(d, step(s.who, t - HOUR), r, { headline: s.headline, body: s.body, doc_url: `https://docs.demo/reports/${slug(s.title)}`, people: [{ name: s.person, designation: s.role, quote: s.quote, linkedin: "", contact: "" }], links: [] });
    if (s.photos) d = addPhotos(d, step(s.who, t - HOUR / 2), r, Array.from({ length: s.photos }, (_, i) => ({ name: `${slug(s.title)}-${i + 1}.jpg`, type: "image/jpeg", size: 1_800_000 + ((i * 377 + s.title.length * 91) % 900) * 1000 })), PEOPLE.find((p) => p[0] === s.who)![1]);
    d = submitReport(d, step(s.who, t), r);
    if (to("in_review")) d = startReview(d, step(LEAD, t + 3 * HOUR), r);
    if (s.fate === "back") { d = sendBackReport(d, step(LEAD, t + 5 * HOUR), r, NOTES.back!); continue; }
    if (to("approved")) d = approveReport(d, step(LEAD, t + 5 * HOUR), r, checks);
    if (!to("sent")) continue;
    if (!s.photos) d = setNoPhotos(d, step(LEAD, t + 19 * HOUR), r, true);
    d = sendToTracker(d, step(LEAD, t + 20 * HOUR), r, false);
    for (const [i, title] of [s.blog, s.second].entries()) {
      if (!title) continue;
      const b0 = t + (26 + i * 30) * HOUR, url = `https://docs.demo/blogs/${slug(title)}`;
      d = createBlog(d, step(HEAD, b0), { report_id: r, title, doc_url: url, reviewer_id: "gauri" });
      const b = d.blogs.at(-1)!.id;
      if (to("blog_review")) d = moveBlog(d, step(HEAD, b0 + 7 * HOUR), b, "submit");
      if (s.fate === "blog_back") d = moveBlog(d, step("gauri", b0 + 26 * HOUR), b, "send_back", { note: NOTES.blog_back });
      else if (to("to_publish")) d = moveBlog(d, step("gauri", b0 + 27 * HOUR), b, "approve");
      if (s.fate === "live") d = moveBlog(d, step("nikhil", b0 + 46 * HOUR), b, "publish", { live_url: `https://blog.riverside.demo/${slug(title)}`, medium_url: i ? "" : `https://medium.demo/riverside/${slug(title)}` });
    }
  }

  for (const s of LOOSE) {
    const t = Math.min(when(s.day, s.at), t0) - 1.3 * DAY + s.hours * HOUR;
    if (s.source === "public_link") d = publicLead(d, step(null, t), d.settings.lead_token, { ...s, contact_name: s.contact, contact_phone: "+91 00000 12345", contact_email: input(s).contact_email, organisation: s.org, speakers: "", audience: "", coverage: [], starts_at: input(s).starts_at, ends_at: input(s).ends_at });
    else d = createLead(d, step(s.source === "self" ? WRITER : LEAD, t), input(s));
    if (s.dropped) d = updateLead(d, step(LEAD, t + 20 * HOUR), d.leads.at(-1)!.id, { status: "dropped", drop_reason: s.dropped });
  }

  const row = (title: string) => { const l = d.leads.find((x) => x.title === title)!; const r = d.reports.find((x) => x.lead_id === l.id); return { lead_id: l.id, row_key: r ? `rep:${r.id}` : `lead:${l.id}` }; };
  d = addComment(d, step(LEAD, t0 - 20 * HOUR), { ...row("Chess club crosses 500 members"), column_key: "due", body: "Farhan, the club has asked twice. Can this come in today?", notify: true });
  d = addComment(d, step(HEAD, t0 - 9 * HOUR), { ...row("Start-up showcase for investors"), column_key: "report", body: "Strong one. Please check that HearNow is happy with the figures.", notify: true });
  d = addComment(d, step(LEAD, t0 - 70 * HOUR), { ...row("Faculty award for Dr. Joseph Mathew"), column_key: "photos", body: "Is there a photo with the van?", notify: false });
  d = resolveComment(d, step("shreya", t0 - 50 * HOUR), d.comments.at(-1)!.id, true);

  for (const [i, [tab, rows]] of Object.entries(OLD_SHEETS).entries()) {
    const link = (on: string, topic: string) => (on === "lock" ? `https://docs.demo/private/${slug(topic)}` : `https://${on}.demo/old/${slug(topic)}`);
    const sheet = [["Topic", "Raw report", "Blog prepared by", "Photos", "Status", "Live link", "Medium"], ...rows.map(([topic, , status, has]) => [topic, has.includes("R") ? link("lock", topic) : has.includes("r") ? link("docs", topic) : "", has.includes("d") ? `https://docs.demo/old-drafts/${slug(topic)}` : "", has.includes("p") ? link("drive", topic) : "", status, has.includes("l") ? `https://blog.riverside.demo/${slug(topic)}` : "", has.includes("m") ? `https://medium.demo/riverside/${slug(topic)}` : ""])];
    const parsed = parseTab(tab, sheet);
    const by = Object.fromEntries(rows.map(([topic, writer]) => [topic, writer]));
    const all = parsed.all.map((e) => ({ ...e, cells: e.cells.map((c) => (c.role === "draft" ? { ...c, by: by[e.topic] } : c)) }));
    d = commitImport(d, step(HEAD, t0 - (95 - i) * DAY), { name: i === 2 ? "Research notes (old).csv" : "Riverside content tracker 2024", source: i === 2 ? "file" : "google", sheet_url: i === 2 ? null : "https://sheets.demo/riverside-tracker-old", tabs: [{ ...parsed, all }] }, [tab], true).data;
  }

  const recent = iso(t0 - 2.5 * DAY);
  return {
    ...d, notices: d.notices.map((x) => (x.created_at < recent ? { ...x, read_at: x.created_at } : x)).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    entries: [...d.entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date)),
  };
}
