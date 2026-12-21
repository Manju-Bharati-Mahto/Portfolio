/** Invented records for the CX demo. Everything is placed relative to "now", so the demo never looks old. */
import { demos } from "../../config/demos.ts";
import { seeded } from "../games/random.ts";
import { patchTicket, slaDue, type CxCore, type CxMention, type CxMessage, type CxTicket, type Mood, type Overlay, type Priority, type Vote } from "./nerveseo-cx.ts";

const HOUR = 3_600_000;

const PEOPLE = ["Aanya Kulkarni", "Rohan Bhatt", "Meher Gill", "Ishita Rao", "Kabir Anand", "Tara Nambiar", "Vivaan Joshi", "Zoya Ansari", "Aditya Menon", "Pooja Solanki", "Harsh Vora", "Ritika Sinha", "Samar Khanna", "Neel Parekh", "Diya Chatterjee", "Farhan Siddiqui", "Gauri Deshmukh", "Yash Trivedi", "Lavanya Iyer", "Manav Arora", "Simran Kaur", "Tejas Pawar", "Urvi Dave", "Varun Reddy", "Anika Bose", "Devika Nair", "Imran Qazi", "Jhanvi Modi", "Kunal Shetty", "Mitali Roy", "Nikhil Saxena", "Oviya Raman", "Pranav Gokhale", "Rhea Dsouza", "Sahil Malik", "Trisha Ghosh"];

type Draft = [subject: string, body: string, mood: Mood, emotion: string, intent: string, label: string, team: string, tags: string[], suggestion: string, priority: Priority];
const DRAFTS: Draft[] = [
  ["Portfolio round for the design course", "Hi! Is the design portfolio round online this year? I live far away but really want to apply.", "neutral", "hope", "query", "cl-adm-elig", "Admissions", ["admissions", "design"], "Hi {{first_name}}! Yes, you can send your portfolio online and join the interview by video call. Shall we message you the steps?", "normal"],
  ["No water on the third floor", "Water supply on the third floor has been off since morning. Nobody at the desk could say when it will be fixed.", "negative", "anger", "complaint", "cl-hos-main", "Campus life", ["hostel", "maintenance"], "We're sorry about this, {{first_name}}. We have passed it to the hostel team. Could you send us the block and room number so we can tell you when it's fixed?", "urgent"],
  ["Robotics showcase recording", "The robotics showcase was brilliant. Will the full recording go up?", "positive", "excitement", "praise", "cl-evt", "Communications", ["events"], "Thank you, {{first_name}}! The full recording will be on this channel soon. Subscribe so you don't miss it.", "low"],
  ["Bus late again", "Great, the 8 am bus came at 8:40 again. Love that for me.", "negative", "frustration", "complaint", "cl-trans", "Campus life", ["transport"], "That's a long wait, sorry {{first_name}}. Which route was this? We'll raise it with the transport team today.", "high"],
  ["Second instalment after scholarship", "Can I pay the second instalment after my scholarship arrives?", "neutral", "neutral", "query", "cl-fee-inst", "Student services", ["fees", "scholarship"], "Yes, {{first_name}}. Send the scholarship letter to the accounts office and they will move your due date.", "normal"],
  ["Eligibility for B.Tech", "I have 58% in PCM. Am I eligible for B.Tech Computer Science?", "neutral", "hope", "query", "cl-adm-elig", "Admissions", ["admissions", "engineering"], "Hi {{first_name}}, you need 45% or more in Physics, Chemistry and Maths, so you can apply. The entrance test decides the branch.", "normal"],
  ["Fee receipt not showing", "I paid the semester fee on Monday but the portal still says pending. The money has left my account.", "negative", "concern", "complaint", "cl-fee-pay", "Student services", ["fees", "portal"], "Thanks for telling us, {{first_name}}. Bank payments can take two working days to show. Please share the reference number and we'll check it now.", "high"],
  ["Placement cell thank you", "Got placed today! Thank you to the placement cell and all my professors.", "positive", "gratitude", "praise", "cl-plc", "Communications", ["placements"], "Congratulations, {{first_name}}! We're so happy for you. Would you like to share your story with our juniors?", "low"],
  ["Hostel food quality", "The mess food has gone downhill this month. Half the hostel is ordering from outside.", "negative", "disappointment", "complaint", "cl-hos-food", "Campus life", ["hostel", "food"], "Thank you for being honest, {{first_name}}. The mess committee meets this Friday. Can we pass on which meals were the problem?", "high"],
  ["Application form error", "The application form shows an error when I upload my marksheet. I tried three times.", "negative", "frustration", "complaint", "cl-adm-form", "Admissions", ["admissions", "portal"], "Sorry about that, {{first_name}}. Files must be under 2 MB in PDF or JPG. If yours is, send it here and we'll add it for you.", "high"],
  ["Campus visit on Saturday", "Can my parents and I visit the campus this Saturday? Do we need to book?", "neutral", "excitement", "query", "cl-adm-visit", "Admissions", ["admissions", "visit"], "We'd love to have you, {{first_name}}. Saturday tours run at 10 am and 2 pm. Tell us which one suits you and we'll book it.", "normal"],
  ["Library open on Sunday", "Is the library open on Sunday during exams?", "neutral", "neutral", "query", "cl-acad", "Student services", ["library"], "Yes, {{first_name}}. During exams the library is open every day from 7 am to midnight.", "low"],
  ["Lost ID card", "I lost my ID card near the sports ground. How do I get a new one?", "neutral", "concern", "query", "cl-acad", "Student services", ["id card"], "Don't worry, {{first_name}}. Fill in the form at the help desk in Block A and a new card is ready the next day.", "normal"],
  ["Marks missing in result", "My internal marks for Data Structures are missing in the result. The exam office is not answering.", "negative", "fear", "complaint", "cl-exam", "Student services", ["exams", "results"], "That must be worrying, {{first_name}}. Please send your enrolment number and the subject code. We'll ask the exam office today.", "urgent"],
  ["MBA specialisations", "Which specialisations do you offer in MBA? Is there one in analytics?", "neutral", "neutral", "purchase", "cl-adm-elig", "Admissions", ["admissions", "mba"], "Hi {{first_name}}, yes. You can choose analytics, finance, marketing, people or operations. Would you like the brochure?", "normal"],
  ["Dance team won", "So proud of our dance team winning the state round! Riverside spirit!", "positive", "pride", "praise", "cl-evt", "Communications", ["events", "culture"], "What a night, {{first_name}}! Thank you for cheering them on.", "low"],
  ["Wi-Fi in Block C", "Wi-Fi in Block C hostel drops every ten minutes. I have an online exam tomorrow.", "negative", "anger", "complaint", "cl-hos-main", "Campus life", ["hostel", "wifi"], "We understand the worry, {{first_name}}. The network team is checking Block C now. For the exam, Lab 4 in Block A is open all day.", "urgent"],
  ["Refund after withdrawal", "I withdrew my admission in August and still have no refund. This is the fourth time I am writing.", "negative", "anger", "complaint", "cl-fee-ref", "Student services", ["fees", "refund"], "You should not have had to ask four times, {{first_name}}. We've asked accounts for a date and will write to you today.", "urgent"],
  ["Scholarship for sports", "Is there a scholarship for state level swimmers?", "neutral", "hope", "query", "cl-fee-sch", "Admissions", ["scholarship", "sports"], "Yes, {{first_name}}. State level players can get up to 50% off tuition. Send your certificate and we'll check the level.", "normal"],
  ["Exchange programme", "Does the exchange semester in Germany count towards credits here?", "neutral", "neutral", "query", "cl-acad", "Student services", ["exchange"], "It does, {{first_name}}. Courses agreed before you leave count in full. The global office can check your plan.", "low"],
  ["Fest tickets", "Wow, only three hours in the queue for fest passes. Truly world class planning.", "negative", "disappointment", "feedback", "cl-evt", "Communications", ["events"], "That was too long, sorry {{first_name}}. From tomorrow passes are online only, so nobody has to queue.", "normal"],
  ["Nursing seats", "Are any nursing seats still open for this year?", "neutral", "hope", "purchase", "cl-adm-elig", "Admissions", ["admissions", "nursing"], "A few are, {{first_name}}. The last round closes this week. Shall we ask a counsellor to call you today?", "high"],
  ["Great orientation", "The orientation week was so well run. My daughter already feels at home.", "positive", "joy", "praise", "cl-evt", "Communications", ["orientation"], "Thank you so much, {{first_name}}. That means a lot to the student volunteers.", "low"],
  ["Transcript request", "How long does an official transcript take? My university abroad needs it by the 20th.", "neutral", "concern", "query", "cl-exam", "Student services", ["transcript"], "Usually five working days, {{first_name}}. There is a two day option too. Shall we send you the link?", "high"],
];

/** How each network tells its message types apart: channel, kind, conversation prefix, share of tickets. */
const ROUTES: [channel: string, kind: string, prefix: string, weight: number][] = [
  ["ch-ig", "instagram", "igc:", 15], ["ch-ig", "instagram", "igm:", 9], ["ch-ig-hostel", "instagram", "igc:", 6], ["ch-ig", "instagram", "igt:", 4],
  ["ch-fb", "facebook", "fbc:", 10], ["ch-fb", "facebook", "fbm:", 5], ["ch-li", "linkedin", "lic|", 6], ["ch-x", "x", "", 8], ["ch-yt", "youtube", "", 6],
  ["ch-gbp", "gbp", "", 7], ["ch-mail", "email", "", 10], ["ch-wa", "whatsapp", "", 8], ["ch-chat", "livechat", "", 4], ["ch-form", "webform", "", 3],
];

const MENTIONS: [body: string, mood: Mood, emotion: string, intent: string, topic: string, tags: string[]][] = [
  ["Walked through Riverside University today. The new design block is stunning.", "positive", "excitement", "praise", "tp-brand", ["campus"]],
  ["Riverside University hostel students protest over water supply for a second day.", "negative", "anger", "complaint", "tp-brand", ["hostel", "water"]],
  ["Anyone here studying at Riverside University? How is the computer science faculty?", "neutral", "confusion", "query", "tp-brand", ["engineering"]],
  ["Riverside University signs research agreement with three hospitals.", "neutral", "neutral", "other", "tp-brand", ["research"]],
  ["Riverside admissions 2027 are open. Last date for early scholarship is next month.", "neutral", "neutral", "other", "tp-adm", ["admissions", "scholarship"]],
  ["The Riverside admission helpline picked up in two rings. Impressed!", "positive", "gratitude", "praise", "tp-adm", ["admissions", "support"]],
  ["Paid the Riverside application fee twice because the page froze. No reply yet.", "negative", "frustration", "complaint", "tp-adm", ["fees", "portal"]],
  ["Our batch at Riverside crossed 800 offers this placement season.", "positive", "pride", "praise", "tp-plc", ["placements"]],
  ["Are the Riverside placement numbers real? Would love to hear from seniors.", "neutral", "concern", "query", "tp-plc", ["placements"]],
  ["Mass recruiters only, the Riverside placement story is not the full picture.", "negative", "disappointment", "feedback", "tp-plc", ["placements"]],
  ["Northgate University opens a new robotics lab.", "positive", "excitement", "other", "tp-north", ["robotics"]],
  ["Northgate University fees went up again. Students are not happy.", "negative", "anger", "complaint", "tp-north", ["fees"]],
  ["Northgate University or Riverside for design? Help me decide.", "neutral", "confusion", "query", "tp-north", ["design"]],
  ["Lakeview Institute wins the national debate trophy.", "positive", "pride", "praise", "tp-lake", ["events"]],
  ["Lakeview Institute result portal down on result day. Again.", "negative", "frustration", "complaint", "tp-lake", ["portal", "results"]],
  ["Riverside University fest lineup is out and it is so good.", "positive", "joy", "praise", "tp-brand", ["fest", "events"]],
  ["Riverside University canteen samosa deserves its own department.", "positive", "humor", "feedback", "tp-brand", ["food"]],
  ["Sure, Riverside University, another survey about hostel water will fix the hostel water.", "negative", "frustration", "complaint", "tp-brand", ["hostel", "water"]],
  ["Riverside University students build low cost water filter for villages.", "positive", "pride", "other", "tp-brand", ["research", "water"]],
  ["Compared three campuses for nursing. Riverside had the best labs by far.", "positive", "love", "praise", "tp-adm", ["nursing", "admissions"]],
];
const SOURCES: [source: string, media: string, weight: number][] = [["instagram", "instagram", 24], ["x", "x_public", 18], ["news", "news", 14], ["youtube", "youtube", 12], ["reddit", "reddit", 14], ["google-reviews", "google_reviews", 9], ["mastodon", "mastodon", 3], ["bluesky", "bluesky", 3], ["appstore", "app_reviews", 3]];
const PLACES = ["Nashik", "Indore", "Mumbai", "Pune", "Delhi", "Jaipur", "Bengaluru", "Surat"];

export function seedCore(nowMs: number): CxCore {
  const random = seeded(2027);
  const at = (hoursAgo: number) => new Date(nowMs - hoursAgo * HOUR).toISOString();
  const days = (n: number) => at(n * 24);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const weighted = <T extends readonly unknown[]>(list: readonly T[], w: (x: T) => number) => {
    let n = random() * list.reduce((s, x) => s + w(x), 0);
    return list.find((x) => (n -= w(x)) < 0) ?? list[0];
  };
  const slug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, ".");
  const votesFor = (mood: Mood, sarcasm: boolean, split: boolean): Vote[] => {
    const near: Mood = mood === "neutral" ? "positive" : "neutral";
    const moods: Mood[] = split ? ["positive", "negative", "neutral"] : [sarcasm ? "positive" : mood, mood, random() < 0.75 ? mood : near];
    return moods.map((m, i) => ({ model: ["Model A", "Model B", "Model C"][i], mood: m }));
  };

  const agents: CxCore["agents"] = [
    { id: "u-sana", name: "Sana Qureshi", email: `cx@${demos.nerveseo.host}`, role: "admin", teams: ["Communications"], status: "available", statusName: "Available", inQueue: false, paused: false, created_at: days(410) },
    { id: "u-arjun", name: "Arjun Mehra", email: "arjun@riverside.demo", role: "supervisor", teams: ["Student services"], status: "available", statusName: "Available", inQueue: false, paused: false, created_at: days(400) },
    { id: "u-nisha", name: "Nisha Pillai", email: "nisha@riverside.demo", role: "agent", teams: ["Admissions"], status: "available", statusName: "Available", inQueue: true, paused: false, created_at: days(360) },
    { id: "u-dev", name: "Dev Thakkar", email: "dev@riverside.demo", role: "agent", teams: ["Campus life"], status: "available", statusName: "Available", inQueue: true, paused: false, created_at: days(300) },
    { id: "u-leena", name: "Leena Fernandes", email: "leena@riverside.demo", role: "agent", teams: ["Student services"], status: "break", statusName: "Lunch", inQueue: true, paused: true, created_at: days(210) },
    { id: "u-omar", name: "Omar Sheikh", email: "omar@riverside.demo", role: "agent", teams: ["Communications"], status: "offline", statusName: "Offline", inQueue: true, paused: false, created_at: days(120) },
    { id: "u-kavya", name: "Kavya Marar", email: "kavya@riverside.demo", role: "viewer", teams: [], status: "offline", statusName: "Offline", inQueue: false, paused: false, created_at: days(60) },
    { id: "u-cx-owner", name: "Mira Sen", email: `superadmin@${demos.nerveseo.host}`, role: "owner", teams: [], status: "available", statusName: "Available", inQueue: false, paused: false, created_at: days(450) },
  ];
  const staff = agents.filter((a) => a.role === "agent" || a.role === "supervisor" || a.id === "u-sana");
  const channel = (id: string, kind: string, name: string, handle: string, color: string, age: number, status: "active" | "paused" | "error" = "active") => ({ id, kind, name, handle, color, status, created_by: age > 200 ? "Arjun Mehra" : "Sana Qureshi", created_at: days(age) });
  const channels: CxCore["channels"] = [
    channel("ch-ig", "instagram", "Riverside University", "@riverside.uni", "#e1306c", 390),
    channel("ch-ig-hostel", "instagram", "Riverside Hostels", "@riverside.hostels", "#833ab4", 180),
    channel("ch-fb", "facebook", "Riverside University", "riverside.university", "#1877f2", 390),
    channel("ch-li", "linkedin", "Riverside University", "riverside-university", "#0a66c2", 350),
    channel("ch-x", "x", "Riverside University", "@riversideuni", "#202124", 320),
    channel("ch-yt", "youtube", "Riverside Campus TV", "@riversidetv", "#ff0033", 320),
    channel("ch-gbp", "gbp", "Riverside, Main Campus", "Main Campus", "#4285f4", 300),
    channel("ch-mail", "email", "Admissions desk", "hello@riverside.demo", "#4567b2", 410),
    channel("ch-wa", "whatsapp", "Riverside Helpline", "Helpline", "#128c54", 150),
    channel("ch-chat", "livechat", "Website chat", "riverside.demo", "#176c52", 150),
    channel("ch-form", "webform", "Enquiry form", "riverside.demo/enquire", "#7854b0", 140),
  ];
  const topic = (id: string, name: string, kind: CxCore["topics"][number]["kind"], contains: string[], andContains: string[], notContains: string[], age: number) => ({ id, name, kind, contains, andContains, notContains, sources: SOURCES.map((s) => s[0]), active: true, created_by: age > 200 ? "Arjun Mehra" : "Sana Qureshi", created_at: days(age) });
  const topics: CxCore["topics"] = [
    topic("tp-brand", "Riverside University", "brand", ["Riverside University", "riverside.uni", "#RiversideUni"], [], ["river side resort"], 380),
    topic("tp-adm", "Admissions 2027", "campaign", ["Riverside admission", "Riverside admissions 2027", "apply to Riverside"], ["university", "course"], ["jobs"], 90),
    topic("tp-plc", "Placements", "industry", ["Riverside placement", "Riverside placements"], [], ["shoe placement"], 160),
    topic("tp-north", "Northgate University", "competitor", ["Northgate University", "@northgateuni"], [], ["Northgate mall"], 240),
    topic("tp-lake", "Lakeview Institute", "competitor", ["Lakeview Institute", "@lakeviewinst"], [], ["Lakeview hotel"], 240),
  ];
  const clusters: CxCore["clusters"] = [
    { id: "cg-all", name: "Riverside, all channels", channelIds: channels.map((c) => c.id), topicIds: ["tp-brand", "tp-adm", "tp-plc"], sources: SOURCES.map((s) => s[0]), isDefault: true, color: "#34097e", created_by: "Arjun Mehra", created_at: days(300) },
    { id: "cg-social", name: "Social pages", channelIds: ["ch-ig", "ch-fb", "ch-li", "ch-x", "ch-yt"], topicIds: ["tp-brand"], sources: ["instagram", "x", "youtube"], isDefault: false, color: "#2a78d6", created_by: "Sana Qureshi", created_at: days(120) },
    { id: "cg-hostel", name: "Hostels and campus life", channelIds: ["ch-ig-hostel", "ch-gbp", "ch-wa"], topicIds: [], sources: ["google-reviews"], isDefault: false, color: "#1baf7a", created_by: "Sana Qureshi", created_at: days(80) },
    { id: "cg-comp", name: "Competitors", channelIds: [], topicIds: ["tp-north", "tp-lake"], sources: ["news", "x"], isDefault: false, color: "#eb6834", created_by: "Arjun Mehra", created_at: days(200) },
  ];

  const contacts: CxCore["contacts"] = PEOPLE.map((name, i) => ({
    id: `ct-${i + 1}`, name, email: i % 3 === 2 ? null : `${slug(name)}@example.com`, phone: i % 4 === 0 ? `+91 00000 ${String(10000 + i * 137).slice(0, 5)}` : null, handles: {},
    tags: i % 5 === 0 ? ["applicant"] : i % 7 === 0 ? ["parent"] : i % 4 === 1 ? ["student"] : [], attributes: i % 3 === 0 ? { city: PLACES[i % PLACES.length], programme: ["Design", "Engineering", "Nursing", "MBA"][i % 4] } : ({} as Record<string, string>),
    notes: i === 1 ? [{ id: "cn-1", author: "Dev Thakkar", body: "Lives in Block C. Prefers a call after 5 pm.", created_at: days(3) }] : [], first_seen: days(200 - i * 4), last_seen: days(1),
  }));

  const tickets: CxTicket[] = [];
  const messages: CxMessage[] = [];
  const events: CxCore["events"] = [];
  const COUNT = 96;
  for (let i = 0; i < COUNT; i++) {
    const fresh = i < 24;
    const draft = fresh ? DRAFTS[i] : pick(DRAFTS);
    const [subject, body, mood, emotion, intent, classification, team, tags, suggestion, priority] = draft;
    const route = i < 8 ? ROUTES[[4, 9, 8, 7, 10, 1, 11, 0][i]] : weighted(ROUTES, (r) => r[3]);
    // The newest come every hour or two, the rest spread over six weeks
    const age = fresh ? 0.3 + i * 0.85 + random() : 42 + ((i - 24) / (COUNT - 24)) ** 1.15 * 40 * 24 + random() * 12;
    const created_at = at(age);
    const contact = contacts[(i * 5 + Math.floor(i / 7)) % contacts.length];
    if (["instagram", "facebook", "x", "youtube", "linkedin"].includes(route[1])) contact.handles[route[1]] = `@${slug(contact.name)}`;
    const sarcasm = /Love that for me|Truly world class/.test(body);
    const id = `t-${1040 - i}`;
    const done = fresh ? i % 9 === 8 : random() < 0.95;
    const answered = done ? random() < 0.93 : fresh ? i > 5 && i % 5 !== 1 : true;
    const queued = fresh && !answered && !done && i % 4 === 1;
    const agent = queued || (fresh && i % 5 === 0) ? null : pick(staff.filter((a) => a.teams.includes(team)).length && random() < 0.75 ? staff.filter((a) => a.teams.includes(team)) : staff);
    const due = slaDue(priority, created_at);
    const replyAt = new Date(Date.parse(created_at) + Math.min(age * 0.6, (done || fresh ? 0.2 : 0.4) + random() ** 2 * (priority === "urgent" ? 0.8 : fresh ? 3 : 7)) * HOUR).toISOString();
    const doneAt = new Date(Math.min(nowMs - 60_000, Date.parse(answered ? replyAt : created_at) + (0.2 + random() ** 2 * 30) * HOUR)).toISOString();
    const overlay: Overlay | null = done ? (answered ? null : "ignored") : fresh ? (i === 5 ? "wip" : i === 11 ? "reopened" : null) : pick(["wip", "follow_up", "reopened", null] as const);
    const msg = (direction: CxMessage["direction"], author_name: string, text: string, created: string, user: string | null = null) => messages.push({ id: `m-${messages.length + 1}`, ticket_id: id, direction, author_name, author_user_id: user, body: text, attachments: [], created_at: created });
    msg("in", contact.name, body, created_at);
    const first = contact.name.split(" ")[0];
    if (answered) msg("out", agent?.name ?? "Arjun Mehra", suggestion.replace("{{first_name}}", first), replyAt, agent?.id ?? "u-arjun");
    if (answered && (i % 4 === 0 || overlay === "reopened")) msg("in", contact.name, pick(["Thanks, that helps.", "Okay, sending it now.", "Any update on this?", "Great, thank you so much!"]), new Date(Math.min(nowMs - 120_000, Date.parse(replyAt) + 0.4 * HOUR)).toISOString());
    if (i % 11 === 3) msg("note", "Arjun Mehra", `@${(agent ?? agents[2]).name} please confirm with the ${team.toLowerCase()} office before replying.`, new Date(Math.min(nowMs - 60_000, Date.parse(created_at) + 0.2 * HOUR)).toISOString(), "u-arjun");
    events.push({ id: `e-${events.length + 1}`, ticket_id: id, actor: "System", kind: "created", detail: "opened the ticket", created_at });
    if (agent) events.push({ id: `e-${events.length + 1}`, ticket_id: id, actor: agent.role === "agent" ? "Queue" : agent.name, kind: "assigned", detail: `assigned to ${agent.name}`, created_at });
    if (done) events.push({ id: `e-${events.length + 1}`, ticket_id: id, actor: agent?.name ?? "Arjun Mehra", kind: "status", detail: answered ? "closed the ticket" : "marked as spam (ignored)", created_at: doneAt });
    tickets.push({
      id, number: 1040 - i, subject, status: done ? (answered && i % 3 ? "solved" : "closed") : overlay === "follow_up" ? "pending" : !answered && !agent ? "new" : "open", overlay, priority, severity: priority === "urgent" ? "High" : null,
      channel_kind: route[1], channel_id: route[0], external_thread_id: route[2] ? `${route[2]}${7000 + (i % 13)}` : null, contact_id: contact.id, assignee_id: agent?.id ?? null, team, tags, sentiment: mood, votes: votesFor(mood, sarcasm, i === 20 || i === 33),
      emotion, sarcasm, humor: emotion === "humor", intent, language: i % 17 === 6 ? "hi" : "en", classification, topic_id: null, mention_url: route[1] === "email" || route[1] === "whatsapp" ? null : `https://${route[1]}.example/p/${7000 + (i % 13)}`, suggestion,
      created_at, updated_at: done ? doneAt : answered ? replyAt : created_at, ...due, first_response_at: answered ? replyAt : null, resolved_at: done ? doneAt : null, queued_at: queued ? created_at : null,
      csat: done && answered && random() < 0.5 ? Math.max(1, Math.min(5, Math.round((mood === "positive" ? 5 : mood === "neutral" ? 4.3 : 3.1) + (random() - 0.5) * 2))) : null, parent_id: null, escalated_at: i === 1 || i === 17 ? at(Math.max(0.1, age - 0.5)) : null,
      reopens: overlay === "reopened" ? 1 : 0, review: done && i % 10 === 4 ? { score: 4, note: "Clear and kind. Could have offered a date.", by: "Arjun Mehra", at: doneAt } : null, values: {},
    });
  }
  for (const c of contacts) {
    const mine = tickets.filter((t) => t.contact_id === c.id).map((t) => t.updated_at).sort();
    if (mine.length) c.last_seen = mine[mine.length - 1];
  }

  const mentions: CxMention[] = [];
  const addMention = (hoursAgo: number, template: (typeof MENTIONS)[number], source = weighted(SOURCES, (s) => s[2])) => {
    const [body, mood, emotion, intent, topic_id, tags] = template;
    const n = mentions.length + 1;
    const author = source[0] === "news" ? pick(["City Bulletin", "Campus Wire", "Education Post", "The Western Echo"]) : pick(PEOPLE);
    const followers = Math.round(120 + random() ** 3 * 48_000);
    const heat = mood === "negative" ? 1.4 : 1;
    mentions.push({
      id: `mn-${n}`, topic_id, source: source[0], media_type: source[1], url: `https://${source[0]}.example/${n}`, author, author_handle: source[0] === "news" ? "" : `@${slug(author)}`, author_followers: followers, title: source[0] === "news" || source[0] === "reddit" || source[0] === "youtube" ? body : "", body, language: n % 19 === 4 ? "hi" : "en",
      published_at: at(hoursAgo), sentiment: mood, emotion, sarcasm: body.startsWith("Sure,"), humor: emotion === "humor", intent, engagement: { likes: Math.round(random() ** 2 * 900 * heat), comments: Math.round(random() ** 2 * 120 * heat), shares: Math.round(random() ** 2 * 80 * heat) }, reach: Math.round(followers * (0.2 + random() * 0.6)),
      status: hoursAgo < 30 ? "new" : pick(["read", "read", "actioned", "ignored"] as const), tags, ticket_id: null, location: pick(PLACES),
    });
  };
  for (let i = 0; i < 540; i++) addMention(random() ** 1.35 * 62 * 24, pick(MENTIONS));
  // The hostel water story: a burst of unhappy posts yesterday, which the Crisis page picks up
  for (let i = 0; i < 26; i++) addMention(8 + random() * 22, MENTIONS[i % 4 === 3 ? 17 : 1]);
  mentions.sort((a, b) => b.published_at.localeCompare(a.published_at));
  for (const [m, t] of [[mentions.find((x) => x.body.startsWith("Paid the Riverside")), tickets[6]], [mentions.find((x) => x.body.startsWith("Riverside University hostel")), tickets[1]]] as const) if (m) { m.ticket_id = t.id; m.status = "actioned"; t.topic_id = m.topic_id; }

  const task = (n: number, title: string, description: string, status: CxCore["tasks"][number]["status"], priority: Priority, due: number | null, assignee: string, ticket: number | null, made: number, source = "manual"): CxCore["tasks"][number] => ({
    id: `k-${n}`, number: n, title, description, status, priority, due_at: due === null ? null : at(-due), remind_minutes: 60, assignee_id: assignee, ticket_id: ticket === null ? null : tickets[ticket].id, classification_path: "", created_by: n % 2 ? "Arjun Mehra" : "Sana Qureshi", created_at: at(made), updated_at: at(made / 2), completed_at: status === "done" ? at(made / 2) : null, source, handoff_note: source === "handoff" ? description : "",
    comments: n % 4 === 1 ? [{ id: `kc-${n}`, author: "Dev Thakkar", body: "Asked the team. Waiting to hear back.", created_at: at(made / 3) }] : [],
  });
  const tasks: CxCore["tasks"] = [
    task(31, "Call the hostel warden about Block C water", "Get a time for the repair, then update every open ticket about it.", "in_progress", "urgent", 2, "u-sana", 1, 6),
    task(30, "Approve the open house carousel", "Check the fee table on slide 4.", "open", "high", 5, "u-sana", null, 9),
    task(29, "Draft answers for scholarship questions", "Five short answers for the knowledge base.", "open", "normal", 48, "u-sana", 4, 26),
    task(28, "Check refund dates with accounts", "The customer has written four times.", "waiting", "urgent", -3, "u-leena", 17, 30, "handoff"),
    task(27, "Share the robotics recording link", "Reply once it is live on Campus TV.", "open", "low", 70, "u-omar", 2, 33),
    task(26, "Weekly sentiment summary", "One page for the Friday meeting.", "open", "normal", 20, "u-sana", null, 40),
    task(25, "Ask transport for the route 4 log", "Three posts about the 8 am bus this week.", "in_progress", "high", -8, "u-dev", 3, 50),
    task(24, "Add nursing seat count to the website", "Admissions will send the number each morning.", "open", "normal", 28, "u-nisha", 21, 54),
    task(23, "Thank the orientation volunteers", "Post and tag all eight teams.", "done", "low", -60, "u-sana", 22, 100),
    task(22, "Review the marks complaint", "Exam office has the enrolment number.", "done", "urgent", -70, "u-arjun", 13, 110),
    task(21, "Update the mess menu post", "New timings from Monday.", "done", "normal", -90, "u-dev", null, 140),
    task(20, "Collect placement stories", "Two quotes and one photo each.", "cancelled", "low", -120, "u-omar", null, 200),
    task(19, "Translate the visit page to Hindi", "", "open", "low", 160, "u-nisha", null, 210),
  ];
  const bookmarks: CxCore["bookmarks"] = [
    { id: "b-1", ticket_id: tickets[2].id, message_id: null, note: "Nice quote for the robotics story", created_at: at(5) },
    { id: "b-2", ticket_id: tickets[7].id, message_id: null, note: "Ask for a placement interview", created_at: at(12) },
    { id: "b-3", ticket_id: tickets[17].id, message_id: null, note: "Follow until the refund is paid", created_at: at(26) },
    { id: "b-4", ticket_id: tickets[22].id, message_id: null, note: "", created_at: at(40) },
  ];
  const notices: CxCore["notices"] = [
    { id: "n-1", title: "Possible crisis: hostel water", body: "Negative posts are 6 times higher than usual.", link: "/cx/crisis", kind: "crisis", severity: "critical", created_at: at(7), read: false },
    { id: "n-2", title: `You were mentioned on ticket #${tickets[3].number}`, body: "Arjun Mehra: please confirm with the campus life office before replying.", link: `/cx/ticket/${tickets[3].id}`, kind: "mention", severity: "info", created_at: at(9), read: false },
    { id: "n-3", title: "Task due soon: Approve the open house carousel", body: "Due in 5 hours.", link: "/cx/tasks?view=mine", kind: "task", severity: "warning", created_at: at(1), read: false },
    { id: "n-4", title: "Post approved", body: "Placement week, day 2 is scheduled.", link: "/cx/publishing", kind: "publishing", severity: "info", created_at: at(20), read: true },
    { id: "n-5", title: "First reply late", body: `Ticket #${tickets[6].number} passed its first reply time.`, link: `/cx/ticket/${tickets[6].id}`, kind: "sla", severity: "warning", created_at: at(22), read: true },
  ];
  const acts: [string, string, string][] = [["Tickets", "Replied to a ticket", "#1038"], ["Tickets", "Closed a ticket", "#1032"], ["Publishing", "Scheduled a post", "Open house carousel"], ["Settings", "Changed a topic", "Admissions 2027"], ["Listening", "Marked mentions as read", "12 mentions"], ["Reports", "Downloaded a report", "Ticketing Report"], ["Tickets", "Assigned a ticket", "#1036 to Dev Thakkar"], ["Publishing", "Approved a post", "Placement week, day 2"], ["Settings", "Edited a saved reply", "Scholarship dates"], ["Account", "Signed in", ""]];
  const activity: CxCore["activity"] = Array.from({ length: 70 }, (_, i) => {
    const [area, action, detail] = acts[(i * 7) % acts.length];
    return { id: `a-${i + 1}`, user_id: staff[(i * 3) % staff.length].id, area, action, detail, link: null, created_at: at(0.4 + i * 1.9) };
  });

  return { brand: { id: "riverside", name: "Riverside University", domain: "riverside.demo", timezone: "Asia/Kolkata" }, me: "u-sana", agents, teams: ["Admissions", "Student services", "Campus life", "Communications"], channels, topics, clusters, contacts, tickets: tickets.map((t) => patchTicket(t, {}, t.updated_at)), messages, events, mentions, tasks, bookmarks, notices, activity };
}

/** The label tree used to classify tickets. */
export const CLASSES: { id: string; parentId: string | null; label: string; level: number; sentiment: Mood | null; hidden: boolean }[] = [
  ...(["cl-adm:Admissions", "cl-fee:Fees", "cl-hos:Hostel", "cl-evt:Events", "cl-trans:Transport", "cl-acad:Academics", "cl-exam:Exams and results", "cl-plc:Placements"].map((x) => ({ id: x.split(":")[0], parentId: null, label: x.split(":")[1], level: 1, sentiment: null, hidden: false }))),
  ...([["cl-adm-elig", "cl-adm", "Eligibility"], ["cl-adm-form", "cl-adm", "Application form"], ["cl-adm-visit", "cl-adm", "Campus visit"], ["cl-fee-inst", "cl-fee", "Instalments"], ["cl-fee-pay", "cl-fee", "Payment not showing"], ["cl-fee-ref", "cl-fee", "Refund"], ["cl-fee-sch", "cl-fee", "Scholarship"], ["cl-hos-main", "cl-hos", "Maintenance"], ["cl-hos-food", "cl-hos", "Food"]].map(([id, parentId, label]) => ({ id, parentId, label, level: 2, sentiment: null, hidden: false }))),
];
