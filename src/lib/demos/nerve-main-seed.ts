/**
 * The starting data. Every person, page, campaign and number is invented, and every
 * date is counted from today, so the demo never looks out of date. Page names end
 * in ".demo" so they cannot match an account that exists.
 */
import { addDays } from "./dates.ts";
import type { AppRole, AppUser, Entry, TeamRecord } from "./nerve-main.ts";
import type { Doc, Reply } from "./nerve-main-docs.ts";
import type { Campaign, CampaignStatus, FollowerTier, OutreachCreator, OutreachDB, OutreachPage, OutreachPortal, PageContentType, Post, PostType } from "./nerve-main-outreach.ts";
import type { OutreachTabLevel } from "./nerve-main-tabs.ts";
import { assignTo, finishEvent, newEvent, newVideo, stepVideo, type DriveStatus, type EventRecord, type Person, type VideoAction, type VideoRecord } from "./nerve-main-video.ts";

export interface Session { id: string; title: string; createdAt: string; messages: { role: "user" | "assistant"; content: string; sources?: Reply["sources"] }[] }
export interface Access { tabs: Record<string, OutreachTabLevel>; allStates: boolean; states: string[] }
export interface PortalStats {
  designs_count: number; projects_count: number; today_submitted: number; today_total: number;
  recent_designs: { id: string; title: string; image_url: string; uploader_name: string; created_at: string; upvotes: number; downvotes: number }[];
}
export interface MediaStats { active_projects: number; deliverables_due_week: number; overdue_deliverables: number; shoots_today: number; equipment_out: number; reports_to_review: number }

export interface MainData extends OutreachDB {
  users: AppUser[];
  teams: TeamRecord[];
  entries: Entry[];
  /** Outreach people whose tabs and states were chosen by hand */
  access: Record<string, Access>;
  disabled: string[];
  dismissed: string[];
  videos: VideoRecord[];
  events: EventRecord[];
  drive: DriveStatus;
  docs: Doc[];
  sessions: Session[];
  settings: Record<string, string>;
  branding: PortalStats;
  design: PortalStats;
  media: MediaStats;
  /** Filters and searches, so a page looks as you left it */
  kept: Record<string, unknown>;
}

/** The same numbers every time, so screenshots and tests agree. */
function dice(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PEOPLE: [name: string, role: AppRole, team: string | null, department: string][] = [
  ["Nandini Bose", "super_admin", null, "Marketing"],
  ["Rohan Mathur", "admin", "branding", "Brand Office"],
  ["Tanvi Kulkarni", "sub_admin", "branding", "Brand Office"],
  ["Arnav Sethi", "user", "branding", "Brand Office"],
  ["Pooja Nambiar", "user", "branding", "Brand Office"],
  ["Dev Malhotra", "branding_reports_admin", "branding", "Brand Office"],
  ["Ira Chatterjee", "admin", "design", "Design Studio"],
  ["Kunal Vora", "sub_admin", "design", "Design Studio"],
  ["Megha Pillai", "user", "design", "Design Studio"],
  ["Sameer Joshi", "user", "design", "Design Studio"],
  ["Leena D'Souza", "admin", "content", "Content"],
  ["Farhan Ali", "sub_admin", "content", "Content"],
  ["Gauri Menon", "user", "content", "Content"],
  ["Nikhil Rao", "user", "content", "Content"],
  ["Shreya Dutta", "user", "content", "Content"],
  ["Aditi Bhatt", "outreach_manager", "outreach", "Outreach"],
  ["Vikram Solanki", "admin", "outreach", "Outreach"],
  ["Harsh Pandya", "outreach_editor", "outreach", "Outreach"],
  ["Simran Kaur", "outreach_editor", "outreach", "Outreach"],
  ["Yash Trivedi", "outreach_editor", "outreach", "Outreach"],
  ["Neha Saxena", "outreach_publisher", "outreach", "Outreach"],
  ["Omkar Patil", "outreach_publisher", "outreach", "Outreach"],
  ["Ritu Barua", "outreach_state_user", "outreach", "Outreach"],
  ["Manav Chauhan", "outreach_state_user", "outreach", "Outreach"],
  ["Meera Kapoor", "admin", "media", "Media"],
  ["Kabir Rao", "user", "media", "Media"],
  ["Zoya Khan", "sub_admin", "media", "Media"],
  ["Ansh Bedi", "user", "media", "Media"],
  ["Priti Lal", "user", null, "Library"],
];
const mail = (name: string) => `${name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/ +/g, ".")}@riverside.demo`;

const PAGES: [handle: string, geography: string, state: string, tier: FollowerTier, followers: number, posts: number, prefs: string[], portal?: OutreachPortal][] = [
  ["river.city.now.demo", "Riverside City", "Gujarat", "1", 412000, 24, ["News", "Local Info"]],
  ["surat.stories.demo", "Surat", "Gujarat", "2", 268000, 18, ["Local Info"]],
  ["rajkot.diary.demo", "Rajkot", "Gujarat", "3", 143000, 12, ["Local Info", "Motivational"]],
  ["amdavad.daily.demo", "Ahmedabad", "Gujarat", "1", 521000, 30, ["News"]],
  ["mumbai.monsoon.demo", "Mumbai", "Maharashtra", "1", 634000, 24, ["Reels-only"]],
  ["pune.campus.talk.demo", "Pune", "Maharashtra", "2", 227000, 16, ["Motivational"]],
  ["nagpur.notes.demo", "Nagpur", "Maharashtra", "3", 118000, 10, ["Local Info"]],
  ["nashik.lens.demo", "Nashik", "Maharashtra", "4", 64000, 8, ["Local Info"]],
  ["pink.city.pulse.demo", "Jaipur", "Rajasthan", "2", 305000, 20, ["News", "Local Info"]],
  ["udaipur.lakes.demo", "Udaipur", "Rajasthan", "3", 151000, 12, ["Devotional"]],
  ["indore.eats.demo", "Indore", "Madhya Pradesh", "2", 289000, 18, ["Local Info"]],
  ["bhopal.today.demo", "Bhopal", "Madhya Pradesh", "3", 132000, 12, ["News"]],
  ["patna.people.demo", "Patna", "Bihar", "2", 246000, 18, ["News", "Motivational"]],
  ["gaya.ghats.demo", "Gaya", "Bihar", "4", 58000, 8, ["Devotional"]],
  ["lucknow.lanes.demo", "Lucknow", "Uttar Pradesh", "2", 274000, 16, ["Local Info"]],
  ["kanpur.kids.demo", "Kanpur", "Uttar Pradesh", "4", 71000, 8, ["Motivational"]],
  ["guwahati.gaze.demo", "Guwahati", "Assam", "3", 109000, 10, ["Reels-only"]],
  ["namma.bus.stop.demo", "Bengaluru", "Karnataka", "2", 318000, 18, ["Local Info"]],
  ["laugh.lecture.demo", "Pan India", "Pan India", "1", 742000, 24, ["Comedy"], "meme"],
  ["hostel.humour.demo", "Pan India", "Pan India", "1", 588000, 20, ["Comedy"], "meme"],
  ["attendance.low.demo", "Pan India", "Pan India", "2", 331000, 16, ["Comedy"], "meme"],
  ["engineer.memes.demo", "Pan India", "Pan India", "2", 297000, 16, ["Comedy", "Reels-only"], "meme"],
  ["gujju.giggles.demo", "Surat", "Gujarat", "3", 164000, 12, ["Comedy"], "meme"],
];
const RU: [string, string, number][] = [["riverside.university.demo", "instagram", 186000], ["riverside.campus.life.demo", "instagram", 94000], ["RiversideUniversityDemo", "facebook", 121000]];
const CREATORS: [handle: string, geography: string, state: string, tier: FollowerTier, followers: number, portal?: OutreachPortal][] = [
  ["tara.travels.demo", "Mumbai", "Maharashtra", "2", 212000],
  ["code.with.kavya.demo", "Pune", "Maharashtra", "3", 98000],
  ["chef.harshil.demo", "Surat", "Gujarat", "3", 121000],
  ["fit.with.faiz.demo", "Jaipur", "Rajasthan", "3", 87000],
  ["study.with.sia.demo", "Patna", "Bihar", "2", 176000],
  ["frame.by.rhea.demo", "Bengaluru", "Karnataka", "4", 52000],
  ["campus.diaries.ira.demo", "Riverside City", "Gujarat", "4", 46000],
  ["hostel.chef.dev.demo", "Riverside City", "Gujarat", "4", 39000],
  ["standup.sahil.demo", "Pan India", "Pan India", "2", 243000, "meme"],
];

type Plan = [name: string, start: number, length: number, state: string, goal: string, status: CampaignStatus, budget: [number, number, number], variants: string[], pages: number[], creators: number[], approver: string, portal?: OutreachPortal];
/** Page and creator numbers are places in the two lists above. */
const PLANS: Plan[] = [
  ["Winter Admissions Push", -18, 40, "", "Enquiries for the January intake", "active", [22, 10, 14], ["Campus walk", "Scholarship", "Hostel"], [0, 1, 3, 4, 8, 10, 12, 14, 17], [1, 4], "Aditi Bhatt"],
  ["Riverside Tech Fest", -9, 21, "Gujarat", "Registrations from Gujarat colleges", "active", [12, 8, 8], ["Robot", "Concert"], [0, 1, 2, 3], [2], "Aditi Bhatt"],
  ["Scholarship Test 2027", -4, 30, "Bihar", "Sign-ups for the online test", "active", [8, 4, 6], ["Toppers", "Parents"], [12, 13], [4], "Vikram Solanki"],
  ["Maharashtra Counselling Tour", -30, 24, "Maharashtra", "Walk-ins at five city meets", "completed", [14, 6, 8], ["City card", "Map"], [4, 5, 6, 7], [0, 1], "Aditi Bhatt"],
  ["Alumni Stories", -46, 30, "", "Show where graduates work today", "completed", [10, 4, 10], ["Portrait", "Desk"], [3, 4, 8, 17], [5], "Vikram Solanki"],
  ["Lakeside Design Week", -12, 25, "Rajasthan", "Portfolio reviews booked", "paused", [8, 4, 4], ["Poster", "Reel cut"], [8, 9], [3], "Aditi Bhatt"],
  ["Open Campus Weekend", 9, 10, "Gujarat", "Families visiting the campus", "planning", [10, 6, 6], ["Family", "Labs"], [0, 2, 3], [2], "Aditi Bhatt"],
  ["Nursing Intake", 16, 28, "Madhya Pradesh", "Applications for nursing", "planning", [8, 4, 4], ["Ward", "Uniform"], [10, 11], [], "Vikram Solanki"],
  ["Exam Season Relief", -14, 35, "", "Shares among students in exam weeks", "active", [12, 6, 12], ["Attendance", "Canteen", "Backbench"], [18, 19, 20, 21], [8], "Aditi Bhatt", "meme"],
  ["Freshers Joke Drop", -40, 20, "", "Followers for the campus page", "completed", [8, 2, 8], ["Roommate", "Mess food"], [18, 20, 22], [], "Aditi Bhatt", "meme"],
];
const CAPTIONS = ["Doors open this weekend. Bring your questions.", "One campus, forty labs. Swipe for the tour.", "Applications close soon. Link on our page.", "What first week really looks like.", "Meet the people behind the workshop.", "Save this for your counselling day."];

function outreach(today: string): OutreachDB {
  const roll = dice(7);
  const sync = `${addDays(today, -1)}T06:30:00.000Z`;
  const pages: OutreachPage[] = [
    ...PAGES.map(([handle, geography, state, followerTier, followers, posts, contentPreferences, portal = "outreach"], i): OutreachPage => ({
      id: `page-${i + 1}`, portal, handle, platform: "instagram", geography, state, type: "state", followerTier, followers, contentPreferences,
      contentTypes: (contentPreferences.includes("Reels-only") ? ["reel"] : i % 3 ? ["static", "reel"] : ["static", "reel", "carousel"]) as PageContentType[],
      inventoryPosts: posts, inventoryStories: Math.round(posts / 2), notes: i % 4 ? "" : "Replies fastest before noon.", lastSyncedAt: sync,
      pageLink: "", contactPerson: ["Asha N.", "Bilal S.", "Chirag P.", "Diya R."][i % 4], status: "active",
    })),
    ...RU.map(([handle, platform, followers], i): OutreachPage => ({
      id: `page-ru-${i + 1}`, portal: "outreach", handle, platform: platform === "facebook" ? "facebook" : "instagram", geography: "Riverside City", state: "Gujarat", type: "ru",
      followerTier: i ? "3" : "2", followers, contentPreferences: ["Motivational"], contentTypes: ["static", "reel", "carousel"], inventoryPosts: 40, inventoryStories: 30,
      notes: "Run by our own team.", lastSyncedAt: sync, pageLink: "", contactPerson: "Aditi Bhatt", status: "active",
    })),
  ];
  const creators = CREATORS.map(([handle, geography, state, followerTier, followers, portal = "outreach"], i): OutreachCreator => ({
    id: `creator-${i + 1}`, portal, handle, geography, state, type: geography === "Riverside City" ? "ru" : "state", followerTier, followers, contentTypes: ["reel"], inventoryPosts: 6, inventoryStories: 4, notes: "", lastSyncedAt: sync,
  }));
  const campaigns = PLANS.map(([name, start, length, state, goal, status, [budgetPosts, budgetStories, budgetReels], creativeVariants, on, who, approver, portal = "outreach"], i): Campaign => ({
    id: `campaign-${i + 1}`, portal, name, startDate: addDays(today, start), endDate: addDays(today, start + length), state, goal, status, budgetPosts, budgetStories, budgetReels,
    approvers: [approver], creativeVariants, assignedPageIds: on.map((n) => pages[n].id), assignedCreatorIds: who.map((n) => creators[n].id),
  }));

  const posts: Post[] = [];
  const add = (date: string, page: OutreachPage | null, creator: OutreachCreator | null, campaign: Campaign | null, type: PostType, variant: string | null) => {
    const owner = page ?? creator;
    if (!owner) return;
    const n = posts.length + 1;
    // Reels travel further, and weekend posts do a little better
    const pull = (0.35 + roll() * 0.9) * (type === "reel" ? 1.7 : 1) * ([0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay()) ? 1.2 : 1);
    const likes = Math.round(owner.followers * 0.011 * pull);
    posts.push({
      id: `post-${n}`, platform: page?.platform ?? "instagram", date, pageId: page?.id ?? null, creatorId: creator?.id ?? null, campaignId: campaign?.id ?? null, type, creativeVariant: variant,
      caption: CAPTIONS[n % CAPTIONS.length], status: "published", likes, comments: Math.round(likes * (0.02 + roll() * 0.03)), views: type === "reel" || type === "story" ? Math.round(likes * (14 + roll() * 12)) : 0,
      saves: Math.round(likes * 0.06), shares: Math.round(likes * (0.03 + roll() * 0.05)), mediaUrl: null, permalink: `https://www.instagram.com/p/demo${n}/`, addedAsLive: true,
    });
  };
  const kinds: PostType[] = ["static", "reel", "story", "carousel", "reel", "static"];
  campaigns.forEach((c, ci) => {
    const start = PLANS[ci][1];
    if (start > 0) return;
    const last = Math.min(0, start + PLANS[ci][2]);
    const members = [...c.assignedPageIds.map((id) => pages.find((p) => p.id === id) ?? null), ...c.assignedCreatorIds];
    members.forEach((m, mi) => {
      // The last page of each running campaign has not posted yet: that is what Alerts is for
      if (c.status === "active" && mi === c.assignedPageIds.length - 1) return;
      const times = 1 + Math.floor(roll() * 3);
      for (let k = 0; k < times; k++) {
        const date = addDays(today, start + 1 + Math.floor(roll() * Math.max(1, last - start - 1)));
        const type = kinds[(mi + k + ci) % kinds.length];
        const variant = c.creativeVariants[(mi + k) % c.creativeVariants.length];
        if (typeof m === "string") add(date, null, creators.find((x) => x.id === m) ?? null, c, "reel", variant);
        else add(date, m, null, c, m?.contentPreferences.includes("Reels-only") && type !== "story" ? "reel" : type, variant);
      }
    });
  });
  // Everyday posts outside any campaign. The busiest pages get enough history to predict from.
  pages.forEach((p, i) => {
    const count = [0, 3, 4, 18].includes(i) ? 13 : 2 + (i % 4);
    for (let k = 0; k < count; k++) add(addDays(today, -Math.floor(roll() * 62)), p, null, null, [0, 3, 4, 18].includes(i) && k < 10 ? "reel" : kinds[(i + k) % kinds.length], null);
  });
  return { pages, creators, campaigns, posts };
}

const SHOTS: [client: string, title: string, editor: number, days: number, steps: string, pages: string[], platform: string, caption: string][] = [
  ["Tech Fest", "Robot race teaser", 17, 1, "", ["page-ru-1"], "instagram", "Four wheels, one lap, no second chance. Robot race entries are open."],
  ["Winter Admissions", "Hostel morning routine", 18, 2, "", ["page-ru-2"], "instagram", "6 am to 9 am in our hostels, in thirty seconds."],
  ["Winter Admissions", "Library at midnight", 19, 3, "s", ["page-ru-1", "page-1"], "instagram", "The lights stay on until the last chapter is done."],
  ["Tech Fest", "Concert line-up reveal", 17, 2, "s", ["page-ru-1", "page-2"], "both", "Three stages. One night. Guess who is closing it."],
  ["Scholarship Test", "How the test works", 18, 4, "s", ["page-13"], "instagram", "Forty questions, forty-five minutes, from your own phone."],
  ["Design Week", "Poster wall timelapse", 19, 5, "sr", ["page-10"], "instagram", "Two hundred posters, one wall, six hours."],
  ["Winter Admissions", "Ask a senior, part 2", 17, 7, "srv", ["page-ru-2"], "both", "You asked about attendance. They answered honestly."],
  ["Scholarship Test", "A parent's question", 18, 6, "sa", ["page-13", "page-ru-1"], "facebook", "Is the test free? Yes, and so is the practice paper."],
  ["Alumni Stories", "From lab to launch pad", 19, 8, "sa", ["page-ru-1"], "both", "She built her first rocket part in our workshop."],
  ["Tech Fest", "Workshop sign-up reel", 17, 6, "sac", ["page-1", "page-4"], "instagram", "Solder, code, repeat. Workshop seats are limited."],
  ["Winter Admissions", "Campus by drone", 18, 9, "sac", ["page-ru-1"], "both", "The whole campus in one take."],
  ["Design Week", "Meet the jurors", 19, 11, "sacp", ["page-ru-1"], "instagram", "Three jurors, one very hard decision."],
  ["Alumni Stories", "The baker engineer", 17, 14, "sap", ["page-4"], "instagram", "He still calculates the oven curve by hand."],
  ["Counselling Tour", "Five cities in 60 seconds", 18, 18, "sacp", ["page-5", "page-6"], "instagram", "If we missed your city, tell us below."],
  ["Counselling Tour", "What to bring with you", 19, 24, "sap", ["page-5"], "both", "Mark sheets, questions, and a parent if you like."],
  ["Alumni Stories", "Night shift at the newsroom", 17, 31, "srvsap", ["page-ru-1"], "instagram", "The front page closes at 1 am. She is there every night."],
  ["Winter Admissions", "First day, first friend", 18, 36, "sacp", ["page-ru-2"], "instagram", "Everyone arrives alone. Nobody leaves that way."],
  ["Counselling Tour", "Questions from Nashik", 17, 42, "sap", ["page-8"], "facebook", "The best question came from the back row."],
];
const STEPS: Record<string, VideoAction> = { s: "submit", r: "reject", v: "revise", a: "approve", c: "schedule", p: "publish" };

function videoWork(today: string, user: (n: number) => AppUser): { videos: VideoRecord[]; events: EventRecord[] } {
  const person = (n: number, role: Person["role"]): Person => ({ id: user(n).id, name: user(n).full_name, role });
  const manager = person(15, "manager");
  const publisher = person(20, "publisher");
  // Local noon is never in the future for a day that has passed, in any time zone
  const at = (days: number, hour: number) => new Date(`${addDays(today, days)}T${String(hour).padStart(2, "0")}:10:00`).toISOString();
  const handles = [...PAGES.map(([handle], i) => ({ id: `page-${i + 1}`, handle })), ...RU.map(([handle], i) => ({ id: `page-ru-${i + 1}`, handle }))];
  const seen: Record<string, number> = {};
  const videos = [...SHOTS].reverse().map(([client, title, editor, days, steps, socialPageIds, platform, caption], i) => {
    const by = person(editor, "editor");
    seen[client] = (seen[client] ?? 0) + 1;
    let v = newVideo(`video-${SHOTS.length - i}`, { client, title, caption, platform, campaignId: null, socialPageIds, notes: i % 3 ? null : "Shot on the main lawn. Music is from our own library.", tags: [client.toLowerCase().split(" ")[0], "reel"] },
      handles, { name: "cut.mp4", size: 38_000_000 + i * 11_300_000 }, by, at(-days, 9), seen[client]);
    const span = Math.max(1, days - 1);
    [...steps].forEach((s, k) => {
      const action = STEPS[s];
      // Nothing may happen later than yesterday, however many steps there are
      const when = at(Math.min(-1, -days + Math.floor(((k + 1) * Math.min(span, 4)) / steps.length)), 11 + k);
      const note = action === "reject" ? "The logo in the last three seconds is the old one. Please swap it." : action === "schedule" ? at(days > 10 ? -days + 4 : days === 6 ? 0 : 4, 18) : action === "approve" && i % 2 ? "Good pace. Use this one for the launch post." : "";
      v = stepVideo(v, action, "srv".includes(s) && s !== "r" ? by : "cp".includes(s) ? publisher : manager, when, note);
      if (action === "publish") v = { ...v, liveUrls: { instagram: `https://www.instagram.com/reel/${v.id}/` } };
    });
    return v;
  }).reverse();

  const EVENTS: [title: string, description: string, day: number, client: string, type: string, state: "" | "open" | "done", editor: number][] = [
    ["Tech Fest opening night", "Wide shots of the main stage, then crowd reactions.", 4, "Tech Fest", "Reel", "open", 17],
    ["Robotics workshop", "Hands and tools, no faces without consent.", 2, "Tech Fest", "Short", "open", 18],
    ["Open campus rehearsal", "Walk the visitor route once with the guides.", 8, "Open Campus", "Story", "", 0],
    ["Scholarship test day", "Students arriving, the hall, and the first bell.", 6, "Scholarship Test", "Post", "open", 19],
    ["Design Week jury", "Interviews with the three jurors.", -3, "Design Week", "Reel", "done", 19],
    ["Alumni evening", "Short interviews by the lake.", -8, "Alumni Stories", "Reel", "done", 17],
    ["Nursing ward visit", "Ask the ward head before filming.", 12, "Nursing Intake", "Carousel", "", 0],
    ["New year message", "The vice-chancellor's greeting, one take.", 11, "Riverside", "Post", "", 0],
    ["Canteen food festival", "Food close-ups before noon.", -1, "Campus Life", "Reel", "open", 18],
    ["Winter sports meet", "Finish lines and the medal table.", 1, "Campus Life", "Live", "open", 17],
  ];
  const events = EVENTS.map(([title, description, day, client, contentType, state, editor], i) => {
    let e = newEvent(`event-${i + 1}`, { title, description, date: addDays(today, day), client, contentType, campaignId: null, socialPageId: i % 2 ? "page-ru-1" : "page-ru-2", postingAt: at(day + 1, 18), assignedPublisherId: user(20).id }, manager, at(-14 + (i % 5), 10));
    if (state) e = assignTo(e, { id: user(editor).id, name: user(editor).full_name }, manager, at(-9 + (i % 3) - (day < -7 ? 4 : 0), 12));
    if (state === "done") e = finishEvent(e, person(editor, "editor"), at(day + 1, 10));
    return e;
  });
  return { videos, events };
}

const ENTRIES: [title: string, dept: string, type: string, priority: Entry["priority"], days: number, body: string, org?: string][] = [
  ["Robotics team reaches national final", "Engineering", "Achievement", "Key highlight", 2, "A team of six second-year students will represent the university in the national robotics final with a line-following rescue robot."],
  ["Knee rehabilitation study published", "Physiotherapy", "Research", "High", 4, "The study followed 120 patients for six months and compared home exercise with supervised sessions."],
  ["Agreement with Lakeview Hospital", "Nursing", "MOU / Partnership", "Key highlight", 5, "Nursing students will complete 200 hours of ward practice a year at the hospital under the new agreement.", "Lakeview Hospital (demo)"],
  ["Placement week closes with 214 offers", "Computer Applications", "Placement", "Key highlight", 7, "Thirty-one companies visited over five days. The most common roles were support engineer and junior developer."],
  ["New moot court opens", "Law", "Infrastructure", "Normal", 9, "The moot court seats ninety and records every session so that students can review their arguments."],
  ["Foundation course revised", "Sciences", "Program update", "Normal", 10, "The first-year foundation course now includes two weeks of data skills before the laboratory block."],
  ["Faculty exchange with Northfield College", "Management", "Faculty", "High", 12, "Two faculty members will teach for a term each way. Applications close at the end of the month.", "Northfield College (demo)"],
  ["Winter admission dates announced", "University-Wide", "Admission", "High", 13, "Forms for the January intake are open. Counselling runs on weekdays and on the second Saturday."],
  ["Student film wins audience prize", "Arts & Humanities", "Student activity", "Normal", 15, "An eleven-minute film about a night bus driver won the audience prize at a student festival."],
  ["Attendance policy clarified", "University-Wide", "Policy", "Normal", 18, "Medical leave now counts as attended when the certificate is filed within five working days."],
  ["Community pharmacy drive", "Pharmacy", "Event", "Normal", 20, "Students checked stored medicines for 340 households and explained safe disposal."],
  ["Design show draws 1,800 visitors", "Design", "Event", "High", 24, "The annual show ran for three days with work from 96 graduating students."],
  ["Solar roof on the workshop block", "Engineering", "Infrastructure", "Normal", 28, "The panels are expected to cover about a third of the block's daytime use."],
  ["Clean water project funded", "Sciences", "Research", "High", 33, "A two-year grant will pay for field testing of a low-cost filter in eight villages."],
  ["Agreement with Harbour Labs", "Pharmacy", "MOU / Partnership", "Normal", 39, "The laboratory will host ten interns a year and share its stability-testing equipment.", "Harbour Labs (demo)"],
  ["Campus run raises funds for books", "University-Wide", "Student activity", "Normal", 44, "Six hundred runners took part. The money bought 1,100 books for three town libraries."],
  ["Studio review method adopted", "Architecture", "Program update", "Normal", 52, "Every studio now ends with a public review and written feedback within a week."],
  ["Nursing simulation ward ready", "Nursing", "Infrastructure", "High", 60, "The ward has eight beds and lifelike patient models for emergency drills."],
];

const DOCS: Doc[] = [
  { filename: "Winter_Admissions_Guide.pdf", passages: [
    { page: 2, text: "Applications for the January intake close on the last working day of December. A late form is accepted for ten more days with the dean's approval." },
    { page: 4, text: "The admission form needs the last two mark sheets, a photo identity document and one passport photograph." },
    { page: 6, text: "Scholarships cover 25, 50 or 100 percent of the tuition fee and are awarded on the scholarship test score. A scholarship continues if the student keeps a grade average of 7." },
  ] },
  { filename: "Placement_Report.pdf", passages: [
    { page: 3, text: "Placement week brought 31 companies and 214 offers. The median package was 5.4 lakh a year." },
    { page: 8, text: "Industry connections: Engineering and Computer Applications received the most placement offers, followed by Management." },
  ] },
  { filename: "Partnerships_Register.csv", passages: [
    { page: 1, text: "MOUs and partnerships signed recently: Lakeview Hospital for nursing ward practice and Harbour Labs for pharmacy internships." },
    { page: 1, text: "The Northfield College partnership covers a faculty exchange of one term each way." },
  ] },
  { filename: "Research_Summary.pdf", passages: [
    { page: 2, text: "Physiotherapy updates: a six-month study of 120 patients found that supervised sessions improved knee movement more than home exercise." },
    { page: 5, text: "Research projects with faculty leads include a low-cost water filter, now funded for two years of field testing in eight villages." },
  ] },
  { filename: "Student_Handbook.pdf", passages: [
    { page: 9, text: "Students need 75 percent attendance to sit an exam. Medical leave counts as attended when the certificate is filed within five working days." },
    { page: 12, text: "Hostel gates close at 10 pm on weekdays and 11 pm at weekends. The library stays open until midnight." },
    { page: 15, text: "Notable student achievements and activities: the robotics team reached the national final and a student film won an audience prize." },
  ] },
  { filename: "Engineering_Brochure.pdf", passages: [
    { page: 1, text: "The Engineering department offers civil, mechanical, electrical and computer programmes with 40 laboratories and a workshop open six days a week." },
    { page: 3, text: "Key highlights across departments: a solar roof on the workshop block, the robotics final and the new nursing simulation ward." },
  ] },
  { filename: "Outreach_Playbook.txt", passages: [
    { page: 1, text: "A campaign page must post within 24 hours of the start date. After that an alert is raised for the campaign owner." },
    { page: 2, text: "Reels usually reach more people than static posts. Keep captions under 150 characters and name the approver before launch." },
  ] },
];

const DESIGNS: [string, number, number, number][] = [["Winter admissions hoarding", 3, 14, 1], ["Tech fest stage backdrop", 4, 11, 0], ["Scholarship test leaflet", 3, 8, 2], ["Open campus wayfinding set", 2, 17, 1], ["Nursing intake standee", 4, 6, 0], ["Alumni evening invitation", 3, 9, 1]];
const STUDIO: [string, number, number, number][] = [["Icon set for the campus map", 8, 12, 0], ["Handbook cover", 9, 7, 1], ["Reel title cards", 8, 10, 2], ["Annual report layout", 7, 15, 0]];

export function seedMain(today: string): MainData {
  const stamp = (days: number) => `${addDays(today, days)}T05:30:00.000Z`;
  const users = PEOPLE.map(([full_name, role, team, department], i): AppUser => ({
    id: `u${i + 1}`, full_name, email: i === 0 ? "superadmin@nerve.demo" : role === "outreach_manager" ? "outreach@nerve.demo" : mail(full_name), department, role, team, managed_by: null, avatar_url: null, created_at: stamp(-400 + i * 11), updated_at: stamp(-20 + (i % 12)),
  }));
  const recent = (list: typeof DESIGNS): PortalStats["recent_designs"] =>
    list.map(([title, who, upvotes, downvotes], i) => ({ id: `${title}-${i}`, title, image_url: "", uploader_name: users[who].full_name, created_at: stamp(-i - 1), upvotes, downvotes }));
  const video = videoWork(today, (n) => users[n]);
  return {
    users,
    teams: [["branding", "pink"], ["content", "blue"], ["outreach", "orange"], ["design", "violet"], ["media", "emerald"]].map(([name, color]) => ({ id: name, name: name[0].toUpperCase() + name.slice(1), color, isBuiltIn: true })),
    entries: ENTRIES.map(([title, dept, type, priority, days, body, org = ""], i): Entry => ({
      id: `entry-${i + 1}`, title, dept, type, body, priority, entry_date: addDays(today, -days), created_by: users[10 + (i % 5)].id, tags: [type.toLowerCase()], author_name: users[10 + (i % 5)].full_name,
      academic_year: "2026-27", student_count: i % 3 ? null : 6 + i * 14, external_link: "", collaborating_org: org, created_at: stamp(-days), attachments: [],
    })),
    access: {
      u18: { tabs: { campaigns: "view", pages: "view", my_videos: "edit", all_videos: "view", activity: "view", todo: "edit" }, allStates: false, states: ["Gujarat", "Maharashtra"] },
      u23: { tabs: { dashboard: "view", pages: "edit", analytics: "view", campaigns: "view" }, allStates: false, states: ["Assam", "Bihar"] },
      u24: { tabs: { dashboard: "view", pages: "view", states: "view" }, allStates: false, states: ["Rajasthan"] },
    },
    disabled: [],
    dismissed: [],
    ...outreach(today),
    ...video,
    drive: {
      client: "env", client_id: "demo-client", redirect_uri: "https://nerve.demo/drive/callback", connected: true, account_email: "outreach.videos@riverside.demo", expected_email: "outreach.videos@riverside.demo",
      folder: { id: "demo-folder", name: "Riverside Outreach Videos", url: "https://drive.demo/riverside-outreach-videos" }, connected_at: stamp(-64), connected_by_name: "Aditi Bhatt", default_folder_name: "Outreach Videos", source: "app", healthy: true, problem: null, problemMessage: null,
    },
    docs: DOCS,
    sessions: [{ id: "chat-1", title: "When do winter applications close?", createdAt: stamp(-1), messages: [
      { role: "user", content: "When do winter applications close?" },
      { role: "assistant", content: DOCS[0].passages[0].text, sources: [{ filename: DOCS[0].filename, page: 2 }] },
    ] }],
    settings: {
      "site.name": "Riverside Knowledge Hub", "site.timezone": "Asia/Kolkata", "auth.session_timeout_hours": "168", "auth.max_login_attempts": "5", "auth.email_verification": "false",
      "smtp.host": "mail.riverside.demo", "smtp.port": "587", "smtp.user": "", "smtp.pass": "", "smtp.from": "noreply@riverside.demo",
      "daily_reports.enabled": "true", "kra_appraisal.enabled": "true", "design_gallery.enabled": "true", "branding.delete_window_mins": "60",
    },
    branding: { designs_count: 146, projects_count: 18, today_submitted: 3, today_total: 5, recent_designs: recent(DESIGNS) },
    design: { designs_count: 92, projects_count: 11, today_submitted: 2, today_total: 4, recent_designs: recent(STUDIO) },
    media: { active_projects: 7, deliverables_due_week: 9, overdue_deliverables: 2, shoots_today: 3, equipment_out: 12, reports_to_review: 4 },
    kept: {},
  };
}
