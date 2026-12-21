/** Invented starting records for listening, crisis, the knowledge base and the assistant. */
import type { CxCore } from "./nerveseo-cx.ts";
import { DEFAULT_CRISIS, detect, patchEvent, tickStep, withNote, type CrisisEvent, type Playbook } from "./nerveseo-cx-listening.ts";

const HOUR = 3_600_000;

/** What the topic editor holds on top of the shared topic record. */
export interface TopicOptions {
  languages: string[];
  countries: string[];
  excludeAuthors: string[];
  excludeSites: string[];
  appIds: string[];
  minFollowers: number;
  verifiedOnly: boolean;
  fetchFrequency: string;
  objective: string;
}
export const NO_OPTIONS: TopicOptions = { languages: [], countries: [], excludeAuthors: [], excludeSites: [], appIds: [], minFollowers: 0, verifiedOnly: false, fetchFrequency: "hourly", objective: "" };

export interface StreamDef {
  id: string;
  name: string;
  topic?: string;
  source?: string;
  sentiment?: string;
  q?: string;
}
export interface Board {
  id: string;
  name: string;
  streams: StreamDef[];
  created_at: string;
}
export interface KbCategory {
  id: string;
  parent_id: string | null;
  name: string;
}
export interface KbArticle {
  id: string;
  category_id: string | null;
  title: string;
  body: string;
  tags: string[];
  status: "draft" | "published";
  views: number;
  author: string | null;
  created_at: string;
  updated_at: string;
}
export interface VaultDoc {
  id: string;
  title: string;
  filename: string | null;
  text: string;
  author: string;
  created_at: string;
}

export const PLAYBOOKS: Omit<Playbook, "created_at">[] = (
  [
    ["pb-spike", "Negative spike response", "First-hour response to a negative sentiment spike.", "critical", ["Confirm the facts with the owning team", "Post a holding statement on affected channels", "Brief support agents with the reply template", "Reply to the top 10 most-followed authors", "Share an update within 4 hours", "Write the debrief once resolved"]],
    ["pb-storm", "Comment storm on our posts", "Many comments on the university's own Facebook, Instagram or LinkedIn posts.", "any", ["Open Social Listening and the linked tickets to see which post is affected", "Hide or delete abusive and spam comments (keep genuine criticism visible)", "Pin or post one factual reply on the post", "Answer direct questions from the inbox using the agreed template", "Escalate to the communications lead if it reaches news or more than one platform", "Review sentiment after 24 hours and resolve or keep monitoring"]],
    ["pb-wave", "Admissions or fees complaint wave", "Repeated complaints about admissions, fees, results or placements.", "none", ["Collect the common questions from linked tickets and mentions", "Get the confirmed answer from the admissions or accounts office", "Add it to the knowledge base for agents and the AI assistant", "Reply to each open ticket with the confirmed answer", "Publish a clarification post if the issue is widespread", "Track resolution and close the event"]],
  ] as [string, string, string, Playbook["auto_attach"], string[]][]
).map(([id, name, description, auto_attach, steps]) => ({ id, name, description, auto_attach, steps: steps.map((text, i) => ({ id: `s${i + 1}`, text })) }));

/**
 * Crisis events are found in the invented mentions by the same rules the page uses: an admissions peak ten days ago
 * that was closed, and the hostel water story, first noticed seven hours ago.
 */
export function seedCrisis(d: CxCore, nowMs: number): { events: CrisisEvent[]; playbooks: Playbook[] } {
  const at = (hours: number) => new Date(nowMs - hours * HOUR).toISOString();
  const playbooks = PLAYBOOKS.map((p) => ({ ...p, created_at: at(24 * 120) }));
  let n = 0;
  const id = () => `cr-${++n}`;
  const settings = { ...DEFAULT_CRISIS, escalationOwner: "Arjun Mehra" };
  const write = (e: CrisisEvent, hours: number, who: string, body: string) => withNote(e, { id: id(), author_name: who, kind: "note", body, created_at: at(hours) });

  const PEAK = 246;
  let past = detect({ ...d, topics: d.topics.filter((t) => t.id === "tp-adm") }, [], playbooks, settings, nowMs - PEAK * HOUR, id).events.filter((e) => e.topic_id === "tp-adm");
  past = past.map((e) => {
    let next = tickStep(e, "pb-storm", "s1", true, "Nisha Pillai", at(PEAK - 2), id());
    next = write(next, PEAK - 3, "Nisha Pillai", "Most posts ask about the scholarship date. It is the same date as on the website.");
    next = tickStep(next, "pb-storm", "s3", true, "Nisha Pillai", at(PEAK - 5), id());
    return patchEvent(next, { status: "resolved" }, "Arjun Mehra", at(PEAK - 52), id);
  });

  const live = detect(d, [], playbooks, settings, nowMs - 7 * HOUR, id).events.map((e) => {
    if (e.scope_key === "all") return patchEvent(e, { status: "monitoring" }, "Arjun Mehra", at(6.2), id);
    if (e.topic_id !== "tp-brand") return e;
    let next = patchEvent(e, { owner: "Sana Qureshi" }, "Arjun Mehra", at(6.5), id);
    next = write(next, 6, "Dev Thakkar", "The warden confirms a pump failed in the hostel block. Tankers are on the way, and the repair should be done this evening.");
    next = tickStep(next, "pb-spike", "s1", true, "Dev Thakkar", at(5.8), id());
    next = tickStep(next, "pb-storm", "s1", true, "Sana Qureshi", at(5.1), id());
    return tickStep(next, "pb-spike", "s3", true, "Sana Qureshi", at(4.6), id());
  });
  return { events: [...live, ...past], playbooks };
}

export const seedTopicOptions = (): Record<string, TopicOptions> => ({
  "tp-brand": { ...NO_OPTIONS, countries: ["IN"], languages: ["en", "hi"], fetchFrequency: "15min", objective: "Everything people say about the university, good and bad." },
  "tp-adm": { ...NO_OPTIONS, countries: ["IN"], objective: "Track admissions conversations and complaints during the intake season.", excludeAuthors: ["@jobs.daily"] },
  "tp-plc": { ...NO_OPTIONS, fetchFrequency: "6h", objective: "What students and parents believe about placements." },
  "tp-north": { ...NO_OPTIONS, fetchFrequency: "daily", objective: "Share of voice against the nearest competitor." },
  "tp-lake": { ...NO_OPTIONS, fetchFrequency: "daily" },
});

/** The first board: everything, the unhappy posts, one column per social channel, then one per topic. At most eight. */
export function seedBoard(d: Pick<CxCore, "channels" | "topics">, now: string): Board {
  const label: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", x: "X", whatsapp: "WhatsApp" };
  const kinds = [...new Set(d.channels.map((c) => c.kind))].filter((k) => label[k]);
  const streams: Omit<StreamDef, "id">[] = [{ name: "All activity" }, { name: "Negative", sentiment: "negative" }, ...kinds.map((k) => ({ name: label[k], source: k })), ...d.topics.filter((t) => t.active).map((t) => ({ name: t.name.slice(0, 40), topic: t.id }))];
  return { id: "bd-war", name: "War room", streams: streams.slice(0, 8).map((s, i) => ({ ...s, id: `st-${i + 1}` })), created_at: now };
}

export const KB_CATEGORIES: KbCategory[] = [
  { id: "kc-adm", parent_id: null, name: "Admissions" }, { id: "kc-adm-dates", parent_id: "kc-adm", name: "Dates and rounds" }, { id: "kc-adm-docs", parent_id: "kc-adm", name: "Documents" },
  { id: "kc-fee", parent_id: null, name: "Fees and scholarships" }, { id: "kc-fee-ref", parent_id: "kc-fee", name: "Refunds" },
  { id: "kc-life", parent_id: null, name: "Campus life" }, { id: "kc-life-hostel", parent_id: "kc-life", name: "Hostels" },
  { id: "kc-desk", parent_id: null, name: "Service desk" },
];
type Draft = [id: string, cat: string | null, title: string, tags: string, body: string, status: KbArticle["status"], views: number, author: string, age: number];
const ARTICLES: Draft[] = [
  ["kb-water", "kc-life-hostel", "Hostel water supply: what to say", "hostel, water, maintenance", "The pump in the hostel block failed and is being repaired today. Tankers bring drinking water to every floor at 8 am, 1 pm and 7 pm.\n\nAsk for the block and floor, then tell the student when the next tanker comes. Do not promise an hour for the repair until the warden confirms it.\n\nIf somebody is unwell, send them to the health centre, which is open all night.", "published", 148, "Dev Thakkar", 0.4],
  ["kb-refund", "kc-fee-ref", "Refund after withdrawing admission", "refund, fees, withdrawal", "A student who withdraws before classes start gets the tuition fee back, less the processing fee.\n\nThe refund goes to the account it was paid from and takes up to 21 working days after the signed form arrives. If it has been longer, send the ticket to the accounts team with the payment number.\n\nHostel and transport fees are returned for the unused months only.", "published", 312, "Arjun Mehra", 18],
  ["kb-inst", "kc-fee", "Paying fees in instalments", "fees, instalment, payment", "Fees can be paid in three parts: in July, October and January. There is no extra charge when a part is paid on time.\n\nThe student asks for it in the fee section of the portal before the first due date. A late part adds a small daily charge, shown on the next receipt.", "published", 204, "Leena Fernandes", 33],
  ["kb-schol", "kc-fee", "Scholarships at a glance", "scholarship, sports, merit", "Merit scholarships are given on marks in the last school exam. Sports scholarships need a state level certificate and can cover up to half of the tuition fee.\n\nA student can hold one scholarship at a time. The list of documents is on the scholarship page, and the team answers within five working days.", "published", 276, "Nisha Pillai", 25],
  ["kb-dates", "kc-adm-dates", "Admission rounds for 2027", "admissions, dates, 2027", "Round one closes at the end of next month and includes the early scholarship. Round two follows six weeks later.\n\nA place offered in round one is held for ten days. After that it goes to the next person on the list.", "published", 389, "Nisha Pillai", 9],
  ["kb-docs", "kc-adm-docs", "Documents needed to apply", "admissions, documents, application", "Mark sheets for the last two years, a photo identity card, one photograph and, for design courses, a portfolio of six to ten pieces.\n\nFiles can be PDF or JPG, up to 5 MB each. A missing mark sheet can be sent later, but the place is only confirmed once it arrives.", "published", 231, "Nisha Pillai", 41],
  ["kb-results", "kc-desk", "Result portal is slow on result day", "results, portal, exams", "The portal slows down in the first hour because everybody opens it together. Results are also sent by email the same evening.\n\nAsk the student to wait 30 minutes and try again. If marks look wrong, open a ticket for the exam office and add the enrolment number.", "published", 167, "Leena Fernandes", 52],
  ["kb-bus", "kc-life", "Bus routes and delays", "transport, bus", "Buses leave every 20 minutes from 7 am to 7 pm. When a bus is more than 15 minutes late, the transport desk posts it on the notice channel.\n\nAsk which route and which stop, then raise it with the transport desk by phone, not by email.", "published", 94, "Dev Thakkar", 60],
  ["kb-tone", "kc-desk", "How we write to people", "tone, replies", "Start with the person's name. Say what will happen next and when. Say sorry once when something went wrong.\n\nNever ask for a full identity number in a public comment. Move to a private message first.", "published", 121, "Sana Qureshi", 88],
  ["kb-transfer", "kc-adm", "Transferring from another university", "admissions, transfer, credits", "Draft. Credits are checked course by course. The academic office wants to confirm the limit for second year transfers before this is published.", "draft", 6, "Arjun Mehra", 4],
];
export const seedArticles = (nowMs: number): KbArticle[] =>
  ARTICLES.map(([id, category_id, title, tags, body, status, views, author, age]) => ({ id, category_id, title, tags: tags.split(", "), body, status, views, author, created_at: new Date(nowMs - (age + 60) * 24 * HOUR).toISOString(), updated_at: new Date(nowMs - age * 24 * HOUR).toISOString() }));

export const seedVault = (nowMs: number): VaultDoc[] => [
  { id: "vd-1", title: "Prospectus 2027", filename: "prospectus-2027.txt", author: "Nisha Pillai", created_at: new Date(nowMs - 30 * 24 * HOUR).toISOString(), text: "Riverside University has four schools: Design, Engineering, Health Sciences and Management.\n\nThe School of Design has studios for product, fashion and interaction design. The entrance is a portfolio and a short interview, which can be held online.\n\nThe School of Engineering offers computer science, robotics, civil and electrical engineering. Every student does a project with a company in the third year.\n\nThe School of Health Sciences teaches nursing, physiotherapy and public health, with practice in three partner hospitals.\n\nThe School of Management offers the MBA in analytics, finance, marketing, people and operations." },
  { id: "vd-2", title: "Hostel rules and fees", filename: "hostel-rules.txt", author: "Dev Thakkar", created_at: new Date(nowMs - 21 * 24 * HOUR).toISOString(), text: "Hostel rooms are shared by two or three students. The hostel fee covers the room, four meals a day, laundry and wireless internet.\n\nThe gates close at 10 pm. A late pass is given by the warden when a parent has agreed.\n\nRepairs are asked for in the hostel app. Water and power faults are answered within two hours, other repairs within two days." },
  { id: "vd-3", title: "Placement report, last season", filename: null, author: "Sana Qureshi", created_at: new Date(nowMs - 12 * 24 * HOUR).toISOString(), text: "812 offers were made to 640 students last season. The average offer grew by 9 percent on the year before.\n\nEngineering received 46 percent of the offers, management 28 percent, design 14 percent and health sciences 12 percent.\n\nStudents who did not take part in placements went on to further study, a family business or their own company." },
];

/** What a fetch finds in this demo. `{{topic}}` is replaced with a keyword of the topic that is being searched. */
export const FRESH: [body: string, mood: "positive" | "neutral" | "negative", emotion: string, intent: string, source: string, author: string][] = [
  ["Visited the open house of {{topic}} today. The students who showed us around were lovely.", "positive", "joy", "praise", "instagram", "Mira Deshpande"],
  ["Does anyone know how long {{topic}} takes to answer an email?", "neutral", "concern", "query", "reddit", "Kian Doshi"],
  ["{{topic}} in the news: a new course in climate studies starts next year.", "neutral", "neutral", "other", "news", "Campus Wire"],
  ["Third call to {{topic}} this week and still no clear answer.", "negative", "frustration", "complaint", "x", "Reva Iyer"],
  ["A walk through the library of {{topic}}, from a first year student.", "positive", "excitement", "feedback", "youtube", "Jay Purohit"],
  ["Parking at {{topic}} is hard after 9 am, plan for it.", "neutral", "neutral", "feedback", "google-reviews", "Anvi Lal"],
  ["The staff at {{topic}} fixed my form in five minutes. Thank you!", "positive", "gratitude", "praise", "x", "Yash Kamat"],
  ["Comparing {{topic}} with two other places. What should I ask them?", "neutral", "confusion", "purchase", "mastodon", "Esha Trivedi"],
];
