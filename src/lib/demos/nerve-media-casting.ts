/** Casting: the people library, its requests and the registration links. Everyone here is invented. */
import { addDays, daysBetween } from "./dates.ts";
import type { Look } from "./nerve-media-config.ts";

export const castAvail = {
  available: { l: "Available", c: "st-success", i: "●", ico: "check" }, limited: { l: "Limited", c: "st-warn", i: "◐", ico: "half" },
  unavailable: { l: "Unavailable", c: "st-neutral", i: "○", ico: "ban" }, archived: { l: "Archived", c: "st-neutral", i: "⛁", ico: "archive" },
} satisfies Record<string, Look>;
export type Avail = keyof typeof castAvail;
export const castConsent = {
  confirmed: { l: "Consent confirmed", c: "st-success", i: "✔", ico: "check" }, pending: { l: "Consent pending", c: "st-warn", i: "◔", ico: "clock" },
  restricted: { l: "Restricted", c: "st-danger", i: "⚑", ico: "lock" }, expired: { l: "Consent expired", c: "st-danger", i: "⌛", ico: "hourglass" },
} satisfies Record<string, Look>;
export type Consent = keyof typeof castConsent;
export const castReview = {
  new: { l: "New", c: "st-info", i: "✦", ico: "sparkles" }, under_review: { l: "Under review", c: "st-warn", i: "◔", ico: "eye" },
  clarification: { l: "Clarification required", c: "st-warn", i: "?", ico: "help" }, approved: { l: "Approved", c: "st-success", i: "✔", ico: "check" },
  rejected: { l: "Rejected", c: "st-danger", i: "✕", ico: "x" }, archived: { l: "Archived", c: "st-neutral", i: "⛁", ico: "archive" },
} satisfies Record<string, Look>;
export type CastStatus = keyof typeof castReview;
export const ageGroups = { child: "Child", teen: "Teen", young_adult: "Young Adult", adult: "Adult", middle_aged: "Middle-aged", senior: "Senior" };
export type Age = keyof typeof ageGroups;
export const castCategories = ["Profession", "Student", "Faculty", "Staff", "Family", "Senior", "Child", "Professional", "Athlete", "Community", "Other"];
export const tagKinds = { profession: "Profession", production_type: "Production type", age_group: "Age group", language: "Language", requirement: "Casting requirement", other: "Other" };
export const castActions = {
  created: "Casting record created", updated: "Casting record updated", tagged: "Tags updated", archived: "Casting archived", restored: "Casting restored", consent: "Consent status changed", drive: "Drive link checked",
  linked: "Linked to a project", unlinked: "Unlinked from a project", asked: "Casting request raised", request: "Casting request updated", answered: "Casting request completed",
};
export type CastAction = keyof typeof castActions;

export interface Cast {
  id: number; code: string; name: string; category: string; profession: string; age: Age; gender: string; languages: string[]; campus: string; place: string;
  avail: Avail; consent: Consent; consentOn: string; scope: string; review: string; drive: "ok" | "broken" | "none"; tags: number[]; colls: number[]; projects: number[]; notes: string; added: string; updated: string; archived: boolean;
}
export interface CastRequest {
  id: number; code: string; outside: boolean; title: string; status: CastStatus; link: number | null; by: number | null; kind: string; unit: string; job: string; category: string; age: Age; languages: string[]; roles: string[];
  avail: string; place: string; on: string; due?: string; project?: number; intro: string; record?: number; note?: string;
}
export interface CastLink { id: number; name: string; about: string; domain: string; active: boolean; check: boolean; from?: string; expires?: string; by: number; on: string }
export interface CastEvent { id: number; action: CastAction; ref: string; record?: number; by: number; date: string; time: string }
export interface CastingData { records: Cast[]; requests: CastRequest[]; links: CastLink[]; tags: { id: number; name: string; kind: keyof typeof tagKinds }[]; colls: { id: number; name: string; about: string }[]; events: CastEvent[]; next: number }

/** Only people whose consent is confirmed reach the crew's preview. */
export const cleared = (c: CastingData) => c.records.filter((r) => !r.archived && r.avail !== "archived" && r.consent === "confirmed");
/** Consent not settled, a review date reached, a dead Drive link, or nobody touched it for half a year */
export const needsReview = (r: Cast, today: string) => r.consent === "pending" || r.consent === "expired" || (!!r.review && r.review <= today) || r.drive === "broken" || daysBetween(r.updated, today) > 180;
export const linkOpen = (l: CastLink, today: string) => l.active && (!l.from || l.from <= today) && (!l.expires || l.expires >= today);
/** Casting requests nobody has answered yet: the count beside the menu entry */
export const openCasting = (c: CastingData) => c.requests.filter((r) => ["new", "under_review", "clarification"].includes(r.status));
export const castEvent = (c: CastingData, action: CastAction, ref: string, by: number, date: string, time: string, record?: number): Pick<CastingData, "events"> => ({ events: [{ id: (c.events[0]?.id ?? 0) + 1, action, ref, by, date, time, record }, ...c.events] });
export const castCode = (n: number) => `CAST-${String(n).padStart(4, "0")}`;

/** Approving a request turns the applicant into a library record, with the consent they gave on the form. */
export function reviewCast(c: CastingData, id: number, status: CastStatus, by: number, today: string, time: string, note = ""): CastingData {
  const q = c.requests.find((x) => x.id === id);
  if (!q) return c;
  const make = status === "approved" && q.outside && !q.record;
  const n = c.next, record: Cast = { id: n, code: castCode(n), name: q.title, category: q.category, profession: q.job, age: q.age, gender: "", languages: q.languages, campus: "Riverside Main Campus", place: q.place, avail: "available", consent: "confirmed", consentOn: q.on, scope: "Institutional films and social media", review: addDays(today, 365), drive: "none", tags: [], colls: [], projects: [], notes: q.intro, added: today, updated: today, archived: false };
  return {
    ...c, ...castEvent(c, status === "approved" ? "answered" : "request", q.code, by, today, time, make ? n : undefined), next: make ? n + 1 : n,
    records: make ? [...c.records, record] : c.records,
    requests: c.requests.map((x) => (x.id === id ? { ...x, status, record: make ? n : x.record, note: note || x.note } : x)),
  };
}

export function seedCasting(today: string): CastingData {
  const at = (n: number) => addDays(today, n);
  const tags = ([["Doctor", "profession"], ["Professor", "profession"], ["Engineer", "profession"], ["Chef", "profession"], ["Brand film", "production_type"], ["Reel", "production_type"], ["Testimonial", "production_type"], ["Young Adult", "age_group"], ["Senior", "age_group"], ["English", "language"], ["Hindi", "language"], ["Gujarati", "language"], ["On-camera lines", "requirement"], ["Walk-on", "requirement"], ["Stage presence", "requirement"], ["Sign language", "other"]] as const).map(([name, kind], i) => ({ id: i + 1, name, kind }));
  const colls = [["Admissions faces", "People who worked well in admissions films"], ["Lab and clinic", "Comfortable on camera in a lab coat"], ["Sports and stage", "Athletes, dancers and presenters"], ["Alumni", "Graduates happy to speak about their work"]].map(([name, about], i) => ({ id: i + 1, name, about }));
  const records = (
    [
      ["Dr. Ritu Anand", "Faculty", "Professor of Pharmacology", "middle_aged", "English,Hindi", "available", "confirmed", [1, 2, 10, 13], [2], [8], -210, -12, "ok"],
      ["Imran Qureshi", "Student", "Final year, Computer Science", "young_adult", "English,Hindi", "available", "confirmed", [3, 6, 8, 13], [1], [4, 5], -160, -5, "ok"],
      ["Sunita Pawar", "Staff", "Campus nurse", "adult", "Hindi,Gujarati", "limited", "confirmed", [7, 11, 12], [2], [], -140, -30, "ok"],
      ["Aarohi Menon", "Student", "Second year, Design", "young_adult", "English", "available", "confirmed", [6, 8, 14], [1], [5], -120, -9, "ok"],
      ["Colonel Baldev Rana", "Senior", "Retired officer, Guest speaker", "senior", "English,Hindi", "limited", "confirmed", [9, 13, 15], [], [1], -118, -40, "ok"],
      ["Farah Siddiqui", "Professional", "Structural engineer", "adult", "English,Hindi", "available", "confirmed", [3, 5, 7, 10], [4], [7], -95, -15, "ok"],
      ["Yash Bhatt", "Athlete", "Sprinter, University team", "young_adult", "Gujarati,Hindi", "unavailable", "confirmed", [8, 14], [3], [6], -90, -22, "ok"],
      ["Chef Anthony Dias", "Professional", "Hostel head chef", "middle_aged", "English", "available", "confirmed", [4, 7], [], [], -75, -60, "broken"],
      ["The Solanki family", "Family", "Parents and two children", "adult", "Gujarati", "limited", "confirmed", [5, 12, 14], [1], [4], -60, -18, "ok"],
      ["Ms. Padma Iyer", "Faculty", "Classical dance instructor", "adult", "English", "available", "confirmed", [2, 15], [3], [], -44, -8, "ok"],
      ["Karan Mistry", "Student", "First year, Law", "young_adult", "Gujarati,English", "available", "pending", [8, 6], [1], [], -14, -14, "ok"],
      ["Old Town Theatre Group", "Community", "Twelve performers", "adult", "Hindi", "available", "expired", [15, 14], [3], [], -260, -200, "ok"],
      ["Joseph Mathew", "Professional", "Product designer", "adult", "English", "available", "restricted", [5], [4], [], -130, -35, "ok"],
      ["Neha Trivedi", "Student", "Graduated last year", "young_adult", "Gujarati", "archived", "confirmed", [6], [], [], -380, -90, "ok"],
    ] as [string, string, string, Age, string, Avail, Consent, number[], number[], number[], number, number, Cast["drive"]][]
  ).map(([name, category, profession, age, languages, avail, consent, t, cl, projects, added, updated, drive], i) => ({
    id: i + 1, code: castCode(i + 1), name, category, profession, age, gender: "", languages: languages.split(","), campus: i % 3 === 2 ? "North Campus" : "Riverside Main Campus", place: i % 3 === 2 ? "North Campus" : "Main Campus", avail, consent,
    consentOn: consent === "pending" ? "" : at(added), scope: consent === "restricted" ? "Internal screenings only" : "Institutional films and social media", review: at(added + 365), drive, tags: t, colls: cl, projects,
    notes: ["Best before noon; teaches in the afternoon.", "Very natural with a teleprompter.", "", "", "Prefers a seated interview.", "", "Back after the inter-university meet."][i] ?? "", added: at(added), updated: at(updated), archived: avail === "archived",
  }));
  const links: CastLink[] = [
    { id: 1, name: "Open Casting Call", about: "For students and staff who would like to appear in university films.", domain: "riverside.example", active: true, check: true, by: 7, on: at(-48), expires: at(44) },
    { id: 2, name: "Admissions Film Faces", about: "First-year students for the admissions countdown.", domain: "riverside.example", active: true, check: true, by: 7, on: at(-20), expires: at(10) },
    { id: 3, name: "Alumni on Camera", about: "", domain: "riverside.example", active: false, check: true, by: 1, on: at(-120), expires: at(-30) },
  ];
  const requests = (
    [
      ["Devika Rathore", true, "new", 2, null, "Student", "Faculty of Engineering", "First year, Civil", "Student", "young_adult", "English,Hindi", "Presenter,Walk-on", "Weekday mornings", -1],
      ["Harsh Vora", true, "new", 1, null, "Student", "Faculty of Management", "Second year, Commerce", "Student", "young_adult", "Gujarati,Hindi", "Lead role,Sports", "Weekends", -2],
      ["Two lab technicians for the walkthrough", false, "new", null, 2, "", "Media Cell", "", "Staff", "adult", "English", "Walk-on", "One morning", -2, 5, 8],
      ["Prof. Lata Bhandari", true, "under_review", 1, null, "Faculty", "Faculty of Applied Sciences", "Associate Professor", "Faculty", "middle_aged", "English", "Interview,Voice-over", "After 3 pm", -4],
      ["Sana Merchant", true, "clarification", 2, null, "Student", "Faculty of Design", "Third year, Textiles", "Student", "young_adult", "English,Gujarati", "Walk-on", "Flexible", -6],
      ["A senior couple for the closing shot", false, "under_review", null, 4, "", "Media Cell", "", "Senior", "senior", "Hindi", "Walk-on", "Half a day", -7, 9, 4],
      ["Aarohi Menon", true, "approved", 1, null, "Student", "Faculty of Design", "Second year, Design", "Student", "young_adult", "English", "Walk-on", "Weekends", -124],
      ["Rakesh Dubey", true, "rejected", 3, null, "Alumni", "Alumni office", "Graduate", "Professional", "adult", "Hindi", "Interview", "Evenings", -60],
    ] as [string, boolean, CastStatus, number | null, number | null, string, string, string, string, Age, string, string, string, number, number?, number?][]
  ).map(([title, outside, status, link, by, kind, unit, job, category, age, languages, roles, avail, on, due, project], i) => ({
    id: i + 1, code: `CR-${String(31 - i).padStart(5, "0")}`, outside, title, status, link, by, kind, unit, job, category, age, languages: languages.split(","), roles: roles.split(","), avail, place: "Main Campus", on: at(on), due: due ? at(due) : undefined, project,
    intro: ["I host the college radio show and would enjoy being on camera.", "I play for the football team and have done two short films.", "Comfortable in safety glasses and gloves, no speaking lines.", "Happy to explain my research in simple words.", "I would like to help with the admissions film.", "Warm, natural faces. They only need to walk across the lawn.", "", ""][i],
    record: title === "Aarohi Menon" ? 4 : undefined, note: status === "clarification" ? "Asked which mornings are free. Waiting for a reply." : undefined,
  }));
  const events = ([["request", "CR-00027", 7, 0, "10:20"], ["tagged", "CAST-0002", 7, 0, "09:45", 2], ["drive", "CAST-0008", 7, -1, "16:10", 8], ["linked", "CAST-0009", 7, -2, "12:05", 9], ["asked", "CR-00029", 2, -2, "11:30"], ["consent", "CAST-0012", 7, -6, "15:00", 12], ["created", "CAST-0011", 7, -14, "10:00", 11], ["updated", "CAST-0006", 7, -15, "17:20", 6]] as [CastAction, string, number, number, string, number?][])
    .map(([action, ref, by, day, time, record], i) => ({ id: 20 - i, action, ref, by, date: at(day), time, record }));
  return { records, requests, links, tags, colls, events, next: 40 };
}
