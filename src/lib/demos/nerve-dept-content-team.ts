/** The team's people and the knowledge entries they file, and the documents Ask AI answers from. */
import type { Doc } from "./nerve-main-docs.ts";
import { CONTENT_TYPES, type Entry } from "./nerve-main.ts";
import { istDay } from "./nerve-dept-content.ts";
import { nameOf, type ContentData, type Member } from "./nerve-dept-content-desk.ts";
import type { Step } from "./nerve-dept-content-work.ts";

const need = (ok: unknown, otherwise: string) => { if (!ok) throw new Error(otherwise); };

export interface NewMember { full_name: string; email: string; password: string; department: string }
export function addMember(d: ContentData, s: Step, f: NewMember, role: "sub_admin" | "user", managed_by: string | null): ContentData {
  const email = f.email.trim().toLowerCase();
  need(f.full_name.trim() && email && f.password.trim(), "Name, email and password are required.");
  need(/^\S+@\S+\.\S+$/.test(email), "Enter a full email address.");
  need(f.password.length >= 6, "The password needs at least 6 characters.");
  need(!d.people.some((p) => p.email.toLowerCase() === email), "An account with this email already exists.");
  const person: Member = { id: s.id(), full_name: f.full_name.trim(), email, department: f.department.trim(), role, team: "content", managed_by: managed_by ?? s.me, created_at: s.now, updated_at: s.now, blog_reviewer: false, publisher: false };
  return { ...d, people: [...d.people, person] };
}

export type NewEntry = Pick<Entry, "title" | "dept" | "type" | "body" | "priority" | "entry_date" | "author_name" | "academic_year" | "external_link" | "collaborating_org"> & { tags: string; student_count: string };
export function addEntry(d: ContentData, s: Step, f: NewEntry): ContentData {
  need(f.dept && f.type && f.title.trim() && f.body.trim(), "Please fill in Department, Type, Title and Details.");
  need((CONTENT_TYPES as readonly string[]).includes(f.type), "Choose one of the content types.");
  const students = f.student_count ? Number(f.student_count) : null;
  need(students === null || (Number.isInteger(students) && students >= 0), "The student count must be a whole number.");
  const entry: Entry = { ...f, id: s.id(), title: f.title.trim(), body: f.body.trim(), entry_date: f.entry_date || istDay(s.now), author_name: f.author_name.trim() || nameOf(d, s.me) || "", tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean), student_count: students, created_by: s.me, created_at: s.now, attachments: [] };
  return { ...d, entries: [entry, ...d.entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date)) };
}
/** Writers can delete what they filed. The Content Head can delete any entry. */
export const mayDelete = (d: ContentData, me: string | null, e: Entry) => e.created_by === me || d.people.find((p) => p.id === me)?.role === "admin";
export function deleteEntry(d: ContentData, s: Step, id: string): ContentData {
  const e = d.entries.find((x) => x.id === id);
  need(e && mayDelete(d, s.me, e), "Only the person who filed an entry, or the Content Head, can delete it.");
  return { ...d, entries: d.entries.filter((x) => x.id !== id) };
}

/** Ask AI reads the filed entries and the blogs that were added to it, and nothing else. */
export function knowledge(d: ContentData): Doc[] {
  const entries = d.entries.map((e) => ({ filename: `${e.title}.txt`, passages: [{ page: 1, text: `${e.title} (${e.dept}, ${e.type}): ${e.body}${e.collaborating_org ? ` With ${e.collaborating_org}.` : ""}` }] }));
  const blogs = d.blogs.filter((b) => b.in_ask_ai).map((b) => { const r = d.reports.find((x) => x.id === b.report_id); return { filename: `${b.title}.blog`, passages: [{ page: 1, text: `${b.title}: ${r?.headline || "a blog from the desk"}${b.live_url ? ` Read it at ${b.live_url}` : ""}` }] }; });
  return [...entries, ...blogs];
}
