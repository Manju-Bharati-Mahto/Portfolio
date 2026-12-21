/** Invented posts, links, pictures and A/B tests for the CX demo, placed around "now". */
import { seeded } from "../games/random.ts";
import type { ChannelResult, PostStatus, PubChannel } from "../../components/apps/browser/demos/nerveseo/cx/model/publishing/core";
import { art } from "./nerveseo-cx-publish-art.ts";
import type { AbTest, PubAsset, PubClick, PubLink, PubPost, PublishSlice } from "./nerveseo-cx-publish.ts";

const DAY = 86_400_000, HOUR = 3_600_000;
const SITE = "https://riverside.demo";
const CODE = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REF: Record<string, string> = { instagram: "l.instagram.com", facebook: "l.facebook.com", linkedin: "lnkd.in", x: "t.co", youtube: "youtube.com", gbp: "google.com", newsletter: "mail.riverside.demo" };

type Row = {
  id: string; title: string; body: string; to: PubChannel[]; status: PostStatus;
  /** Days from today (negative is the past) and the hour on that day; null means no date yet */
  day: number | null; hour?: number; by?: string; media?: string[]; tags?: string[]; link?: string; camp?: string; type?: string;
  comment?: string; variants?: Record<string, string>; approvers?: string[]; options?: PubPost["options"]; note?: string;
};
const ALL: PubChannel[] = ["instagram", "facebook", "linkedin", "x"];
const POSTS: Row[] = [
  { id: "pp-01", title: "Welcome back, Riverside", body: "New semester, new notebooks, same old canteen queue. Welcome back, Riverside! {link} #RiversideLife", to: ALL, status: "published", day: -58, hour: 10, media: ["as-campus"], tags: ["campus-life"], link: "/calendar" },
  { id: "pp-02", title: "Library hours during exams", body: "The library is open from 7 am to midnight every day until the last exam. Quiet rooms can be booked here: {link} #Exams", to: ["instagram", "facebook", "x"], status: "published", day: -53, hour: 9, by: "u-omar", media: ["as-library"], tags: ["exams"], link: "/library" },
  { id: "pp-03", title: "Robotics showcase highlights", body: "Twelve teams, one line-following track and a lot of duct tape. Highlights from the robotics showcase: {link} #Robotics #RiversideLife", to: ["instagram", "facebook", "youtube"], status: "published", day: -49, hour: 18, media: ["as-robot"], tags: ["events"], link: "/robotics", type: "text" },
  { id: "pp-04", title: "Research day call for papers", body: "Our annual research day returns. Send a one page abstract and present your work to visiting faculty. Details: {link}", to: ["linkedin", "x"], status: "published", day: -46, hour: 11, by: "u-omar", tags: ["research"], link: "/research-day" },
  { id: "pp-05", title: "Open house: save the date", body: "Meet professors, see the labs and ask every question you have. Open house is on its way. Book a seat: {link} #OpenHouse #Admissions", to: [...ALL, "gbp"], status: "published", day: -41, hour: 10, media: ["as-openhouse"], tags: ["admissions", "events"], link: "/open-house", camp: "cp-open", comment: "Parents are welcome too." },
  { id: "pp-06", title: "Alumni story: from lab bench to clinic", body: "She spent three years in our nursing lab. Today she runs a clinic for 40 villages. Read the story: {link} #Alumni", to: ["linkedin", "facebook"], status: "published", day: -37, hour: 12, by: "u-omar", media: ["as-alumni"], tags: ["alumni"], link: "/stories/clinic" },
  { id: "pp-07", title: "Hostel room selection opens", body: "Room selection for the next term opens on Monday at 9 am. Here is how it works: {link} #HostelLife", to: ["instagram", "facebook"], status: "published", day: -34, hour: 17, by: "u-dev", media: ["as-hostel"], tags: ["campus-life"], link: "/hostels" },
  { id: "pp-08", title: "Scholarship deadline reminder", body: "Early scholarships close soon. Up to 50% off tuition for strong marks, sport and need. Check if you qualify: {link} #Scholarships #Admissions", to: ALL, status: "published", day: -30, hour: 9, media: ["as-scholar"], tags: ["admissions", "scholarships"], link: "/scholarships", camp: "cp-adm" },
  { id: "pp-09", title: "Poll: which fest theme?", body: "Which theme should the spring fest have this year?", to: ["x", "linkedin"], status: "published", day: -27, hour: 16, type: "poll", tags: ["events"], options: { common: { poll_options: ["Retro arcade", "Monsoon", "Space", "Street food"], poll_hours: "72" } } },
  { id: "pp-10", title: "Day in the life: design student", body: "6:30 alarm, 9:00 studio, 13:00 samosa, 16:00 critique. A day with a second year design student. #RiversideLife #Design", to: ["instagram", "youtube"], status: "published", day: -24, hour: 19, media: ["as-reel"], type: "reel", tags: ["campus-life"], by: "u-omar" },
  { id: "pp-11", title: "Placement week, day 1", body: "Placement week has started with 46 companies on campus today. Schedules and dress code notes: {link} #Placements", to: ["linkedin", "instagram", "facebook"], status: "published", day: -20, hour: 8, media: ["as-placement"], tags: ["placements"], link: "/placements", camp: "cp-plc" },
  { id: "pp-12", title: "Blood donation camp", body: "218 units in one day. Thank you to every student who rolled up a sleeve. #RiversideLife", to: ["facebook", "instagram", "gbp"], status: "published", day: -17, hour: 18, by: "u-dev", media: ["as-donate"], tags: ["campus-life"] },
  { id: "pp-13", title: "Admissions 2027: applications open", body: "Applications for 2027 are open. Pick a programme, upload your marksheet, done in fifteen minutes: {link} #Admissions #Admissions2027", to: [...ALL, "gbp"], status: "published", day: -13, hour: 10, media: ["as-apply"], tags: ["admissions"], link: "/apply", camp: "cp-adm", comment: "Stuck on a step? Message us and a counsellor will reply.", variants: { x: "Applications for 2027 are open. Fifteen minutes, one marksheet: {link} #Admissions2027" } },
  { id: "pp-14", title: "Water filter project wins state award", body: "Six engineering students built a water filter that costs less than a pair of shoes. Last night it won the state innovation award. {link} #Research #Innovation", to: ["linkedin", "facebook", "x"], status: "published", day: -10, hour: 11, media: ["as-filter"], tags: ["research"], link: "/stories/filter" },
  { id: "pp-15", title: "Campus tour every Saturday", body: "Tours start at 10 am and 2 pm every Saturday, from the main gate. Book for the family: {link} #Admissions", to: ["instagram", "facebook", "gbp"], status: "published", day: -7, hour: 9, by: "u-nisha", media: ["as-campus"], tags: ["admissions"], link: "/visit", camp: "cp-open" },
  { id: "pp-16", title: "Dance team takes the state title", body: "State champions! Our dance team brought the trophy home at midnight and the whole hostel was awake. #RiversideLife #Culture", to: ["instagram", "facebook"], status: "published", day: -5, hour: 20, media: ["as-dance", "as-trophy"], tags: ["campus-life", "events"] },
  { id: "pp-17", title: "How to pay fees in instalments", body: "Fees in two, three or four parts, with no extra charge. What to send and when: {link} #Admissions", to: ["facebook", "linkedin"], status: "published", day: -3, hour: 12, by: "u-omar", media: ["as-fees"], tags: ["admissions"], link: "/fees", camp: "cp-adm" },
  { id: "pp-18", title: "Exam week food truck", body: "Free chai at the library gate from 8 pm all exam week. Show your ID card. #Exams #RiversideLife", to: ["instagram", "x"], status: "published", day: -1, hour: 17, by: "u-dev", media: ["as-food"], tags: ["exams", "campus-life"] },
  { id: "pp-20", title: "MBA analytics webinar", body: "What does an analytics specialisation lead to? Three alumni answer, live on Thursday. Register: {link} #MBA", to: ["linkedin", "x"], status: "failed", day: -2, hour: 15, by: "u-omar", tags: ["admissions"], link: "/webinars/mba", camp: "cp-adm" },
  { id: "pp-21", title: "Placement week, day 2", body: "Day two brings 38 companies and the first design hiring round we have ever run. Slots: {link} #Placements", to: ["linkedin", "instagram", "facebook"], status: "scheduled", day: 1, hour: 9, media: ["as-placement"], tags: ["placements"], link: "/placements", camp: "cp-plc", approvers: ["u-arjun"] },
  { id: "pp-22", title: "Convocation livestream", body: "Cannot be on campus for convocation? Watch every name being read out, live: {link} #Convocation", to: ["facebook", "youtube", "x"], status: "scheduled", day: 4, hour: 10, media: ["as-trophy"], tags: ["events"], link: "/convocation" },
  { id: "pp-23", title: "Hostel fest line-up", body: "Three bands, one open mic and a lot of momos. The hostel fest line-up is here. #HostelLife", to: ["instagram", "facebook"], status: "scheduled", day: 6, hour: 18, by: "u-dev", media: ["as-hostel"], tags: ["campus-life", "events"] },
  { id: "pp-24", title: "Open house reminder", body: "One week to open house. Seats for the lab tour are going fast: {link} #OpenHouse", to: [...ALL, "gbp"], status: "scheduled", day: 9, hour: 10, media: ["as-openhouse"], tags: ["admissions", "events"], link: "/open-house", camp: "cp-open" },
  { id: "pp-25", title: "Open house carousel", body: "Five reasons to visit, in five slides. Swipe, then save a seat: {link} #OpenHouse #Admissions", to: ["instagram", "facebook", "linkedin"], status: "pending", day: 2, hour: 11, by: "u-omar", media: ["as-openhouse", "as-campus", "as-fees"], tags: ["admissions", "events"], link: "/open-house", camp: "cp-open", approvers: ["u-sana"], note: "Please check the fee table on slide 4." },
  { id: "pp-26", title: "Nursing seats, last round", body: "The last round for nursing closes on Friday. Talk to a counsellor today: {link} #Nursing #Admissions", to: ["facebook", "gbp"], status: "pending", day: 3, hour: 9, by: "u-nisha", media: ["as-scholar"], tags: ["admissions"], link: "/nursing", camp: "cp-adm", note: "The date on the picture is final." },
  { id: "pp-27", title: "Sports day volunteers", body: "We need 60 volunteers for sports day. Free T-shirt, free lunch, best view of the relay. #RiversideLife", to: ["instagram", "x"], status: "pending", day: 5, hour: 16, by: "u-dev", media: ["as-sport"], tags: ["campus-life"], approvers: ["u-sana", "u-arjun"], note: "Both of you please, it names a sponsor." },
  { id: "pp-28", title: "Exchange programme Q&A", body: "One semester in Germany, full credits here. Questions and answers with last year's group: {link}", to: ["linkedin", "instagram"], status: "approved", day: null, by: "u-omar", media: ["as-alumni"], tags: ["admissions"], link: "/exchange" },
  { id: "pp-29", title: "Library late pass", body: "Third year students can now ask for a late pass until 2 am. Here is how: {link}", to: ["facebook", "x"], status: "draft", day: null, by: "u-dev", media: ["as-library"], tags: ["exams"], link: "/library" },
  { id: "pp-30", title: "Alumni meet, first teaser", body: "Somebody you sat next to in 2012 has already signed up. #Alumni", to: ["linkedin", "facebook"], status: "draft", day: 12, hour: 10, tags: ["alumni"], media: ["as-alumni"] },
  { id: "pp-31", title: "Prospectus PDF for LinkedIn", body: "The 2027 prospectus in twelve pages. #Admissions2027", to: ["linkedin"], status: "draft", day: null, by: "u-nisha", media: ["as-prospectus"], type: "document", tags: ["admissions"], camp: "cp-adm", options: { linkedin: { document_title: "Riverside prospectus 2027" } } },
];

/** A/B tests: both texts, where they went, and how many clicks each network link of A and B has had. */
type Pair = { id: string; name: string; why: string; a: string; b: string; to: PubChannel[]; link: string; start: number | null; end: number | null; state: AbTest["status"]; winner: AbTest["winner"]; clicks: [a: number[], b: number[]] };
const TESTS: Pair[] = [
  { id: "ab-1", name: "Scholarship post, number vs story", why: "A clear number in the first line gets more clicks than a student story.", a: "Up to 50% off tuition for strong marks, sport and need. See if you qualify.", b: "Meera almost did not apply. Then she found out her swimming counted.", to: ["linkedin", "facebook"], link: "/scholarships", start: -28, end: -18, state: "completed", winner: "a", clicks: [[164, 121], [103, 88]] },
  { id: "ab-2", name: "Open house, question vs invitation", why: "A question gets more clicks than a plain invitation.", a: "Join us for open house. Meet the professors and see the labs.", b: "What would you ask a professor if nobody was listening?", to: ["facebook", "x"], link: "/open-house", start: -6, end: 5, state: "running", winner: null, clicks: [[58, 33], [94, 52]] },
  { id: "ab-3", name: "Placement numbers, short vs detailed", why: "Detailed numbers build more trust on LinkedIn.", a: "84 companies. Two days. One campus.", b: "84 companies visited in two days: 31 from technology, 22 from health, 18 from finance and 13 start-ups.", to: ["linkedin"], link: "/placements", start: -3, end: 11, state: "running", winner: null, clicks: [[38], [43]] },
  { id: "ab-4", name: "Campus tour call to action", why: "", a: "Book a campus tour for Saturday.", b: "Bring the family on Saturday, we will show you around.", to: ["facebook", "linkedin"], link: "/visit", start: null, end: null, state: "draft", winner: null, clicks: [[], []] },
];

const ASSETS: [id: string, file: string, caption: string, tags: string[], approval: PubAsset["approval"], by: string, kb: number][] = [
  ["as-campus", "campus-main-gate.png", "Riverside", ["campus"], "approved", "u-sana", 842], ["as-library", "library-evening.png", "Open till midnight", ["campus", "exams"], "approved", "u-omar", 655],
  ["as-robot", "robotics-showcase.png", "Robotics showcase", ["events"], "approved", "u-omar", 911], ["as-openhouse", "open-house-cover.png", "Open house", ["admissions", "events"], "approved", "u-sana", 1204],
  ["as-alumni", "alumni-portrait.png", "Alumni stories", ["alumni"], "approved", "u-omar", 733], ["as-hostel", "hostel-courtyard.png", "Hostel life", ["campus"], "approved", "u-dev", 688],
  ["as-scholar", "scholarship-card.png", "Scholarships", ["admissions"], "approved", "u-nisha", 402], ["as-placement", "placement-week.png", "Placement week", ["placements"], "approved", "u-sana", 960],
  ["as-donate", "donation-camp.png", "218 units", ["campus"], "approved", "u-dev", 540], ["as-apply", "apply-2027.png", "Apply for 2027", ["admissions"], "approved", "u-sana", 377],
  ["as-filter", "water-filter-team.png", "State award", ["research"], "approved", "u-omar", 874], ["as-dance", "dance-team.png", "State champions", ["events"], "approved", "u-dev", 1022],
  ["as-trophy", "trophy-night.png", "", ["events"], "approved", "u-dev", 598], ["as-fees", "fee-instalments.png", "Pay in parts", ["admissions"], "pending", "u-omar", 311],
  ["as-food", "free-chai.png", "Free chai", ["campus", "exams"], "none", "u-dev", 466], ["as-sport", "sports-day.png", "Sports day", ["events"], "rejected", "u-dev", 705],
];

export function seedPublishing(now: number): PublishSlice {
  const random = seeded(4103);
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const at = (day: number, hour = 10) => {
    const d = new Date(midnight);
    d.setDate(d.getDate() + day);
    // Minutes differ a little, the way people pick times
    d.setHours(hour, [0, 15, 30, 45][Math.abs(day) % 4]);
    return d.toISOString();
  };
  const code = () => Array.from({ length: 7 }, () => CODE[Math.floor(random() * CODE.length)]).join("");
  const dayOnly = (day: number) => new Date(Date.parse(at(day, 12)) ).toISOString().slice(0, 10);
  const links: PubLink[] = [], clicks: PubClick[] = [], posts: PubPost[] = [];

  /** Clicks come mostly in the first two days, and mostly in the afternoon and evening. */
  const clickOn = (link: PubLink, from: number, n: number, spread: number) => {
    for (let i = 0; i < n; i++) {
      let t = from + -Math.log(1 - random()) * spread;
      const hour = 9 + Math.floor((random() + random()) * 7);
      const d = new Date(t);
      d.setHours(hour, Math.floor(random() * 60));
      t = d.getTime();
      if (t < from) t += DAY;
      if (t > now) t = from + random() * Math.max(HOUR / 2, now - from);
      const r = random();
      clicks.push({ link_id: link.id, at: new Date(t).toISOString(), device: r < 0.68 ? "mobile" : r < 0.95 ? "desktop" : "tablet", ref: random() < 0.82 ? (REF[link.channel ?? ""] ?? null) : null });
    }
  };
  const linkFor = (post: string, channel: string, path: string, camp: string | null, made: string, content?: string): PubLink => {
    const q = new URLSearchParams({ utm_source: channel, utm_medium: "social", ...(camp ? { utm_campaign: camp } : {}), ...(content ? { utm_content: content } : {}) });
    const link = { id: `lk-${post}-${channel}`, code: code(), target_url: `${SITE}${path}?${q}`, label: "", channel, post_id: post, campaign_id: null as string | null, created_at: made };
    links.push(link);
    return link;
  };
  const result = (kind: string, when: string, id: string): ChannelResult => (kind === "youtube" ? { status: "manual", at: when } : { status: "published", externalId: `${kind}-${id}`, url: `https://${kind}.example/riverside/${id}`, at: when });
  const campaigns = [
    { id: "cp-adm", name: "Admissions 2027", color: 1, starts_on: dayOnly(-32), ends_on: dayOnly(40), notes: "Main campaign for the 2027 intake." },
    { id: "cp-open", name: "Open house", color: 2, starts_on: dayOnly(-42), ends_on: dayOnly(16), notes: "Every post ends with the booking link." },
    { id: "cp-plc", name: "Placement week", color: 3, starts_on: dayOnly(-20), ends_on: dayOnly(3), notes: "" },
  ];
  const slugs: Record<string, string> = { "cp-adm": "admissions-2027", "cp-open": "open-house", "cp-plc": "placement-week" };

  for (const p of POSTS) {
    const when = p.day == null ? null : at(p.day, p.hour);
    const made = new Date((when && p.day! <= 0 ? Date.parse(when) : now) - (2 + random() * 3) * DAY).toISOString();
    const step = (hours: number) => new Date(Math.min(now - 60_000, Date.parse(made) + hours * HOUR)).toISOString();
    const by = p.by ?? "u-sana", done = p.status === "published";
    const comments: PubPost["comments"] = [];
    const say = (who: string, kind: string, text: string, hours: number) => comments.push({ id: `${p.id}-c${comments.length}`, author_name: who, kind, body: text, created_at: step(hours) });
    const name = { "u-sana": "Sana Qureshi", "u-omar": "Omar Sheikh", "u-dev": "Dev Thakkar", "u-nisha": "Nisha Pillai" }[by]!;
    say(name, "created", "", 0);
    if (p.status !== "draft") say(name, "submit", p.note ?? "", 3);
    if (!["draft", "pending"].includes(p.status)) say(by === "u-sana" ? "Arjun Mehra" : "Sana Qureshi", "approve", random() < 0.3 ? "Looks good." : "", 9);
    if (when && ["scheduled", "published", "failed"].includes(p.status)) say(name, "schedule", `Scheduled for ${when}`, 10);
    const results: PubPost["results"] = {};
    if (done) for (const k of p.to) results[k] = result(k, when!, p.id);
    if (p.status === "failed") {
      results.linkedin = result("linkedin", when!, p.id);
      results.x = { status: "failed", error: "The network refused the post: too many requests. Try again later.", at: when! };
    }
    if (done) comments.push({ id: `${p.id}-done`, author_name: "Publisher", kind: "publish", body: "", created_at: when! });
    if (p.status === "failed") comments.push({ id: `${p.id}-fail`, author_name: "Publisher", kind: "failed", body: "X: The network refused the post: too many requests. Try again later.", created_at: when! });
    posts.push({
      id: p.id, title: p.title, body: p.body, variants: p.variants ?? {}, channels: p.to, media: p.media ?? [], first_comment: p.comment ?? "", link_url: p.link ? SITE + p.link : null, utm: { medium: "social" },
      campaign_id: p.camp ?? null, author_id: by, approver_ids: p.approvers ?? [], status: p.status, scheduled_at: when, published_at: done || p.status === "failed" ? when : null, results,
      created_at: made, updated_at: comments.at(-1)!.created_at, post_type: p.type ?? "text", options: p.options ?? {}, content_tags: p.tags ?? [], comments,
      decisions: ["draft", "pending"].includes(p.status) ? [] : [{ user_id: by === "u-sana" ? "u-arjun" : "u-sana", decision: "approved", comment: "", at: step(9) }],
    });
    if (p.link)
      for (const k of p.to) {
        const link = linkFor(p.id, k, p.link, p.camp ? slugs[p.camp] : null, made);
        link.campaign_id = p.camp ?? null;
        if (done || (p.status === "failed" && k === "linkedin")) clickOn(link, Date.parse(when!), Math.round({ instagram: 46, facebook: 34, linkedin: 41, x: 19, youtube: 8, gbp: 12, threads: 0 }[k] * (0.6 + random() * 0.9)), 1.6 * DAY);
      }
  }

  const tests: AbTest[] = TESTS.map((t) => {
    const start = t.start == null ? null : at(t.start, 11), made = new Date((start ? Date.parse(start) : now) - DAY).toISOString();
    const ids = (["a", "b"] as const).map((v, side) => {
      const id = `${t.id}-${v}`;
      posts.push({
        id, title: `${t.name} · ${v.toUpperCase()}`, body: `${v === "a" ? t.a : t.b}\n\n{link}`, variants: {}, channels: t.to, media: [], first_comment: "", link_url: SITE + t.link, utm: { medium: "social", campaign: `ab-${t.id}`, content: `variant-${v}` },
        campaign_id: null, author_id: "u-sana", approver_ids: [], status: start ? "published" : "draft", scheduled_at: start, published_at: start, results: start ? Object.fromEntries(t.to.map((k) => [k, result(k, start, id)])) : {},
        created_at: made, updated_at: start ?? made, post_type: "text", options: {}, content_tags: [], decisions: start ? [{ user_id: "u-arjun", decision: "approved", comment: "", at: made }] : [],
        comments: [{ id: `${id}-c`, author_name: "Sana Qureshi", kind: "created", body: "", created_at: made }, ...(start ? [{ id: `${id}-p`, author_name: "Publisher", kind: "publish", body: "", created_at: start }] : [])],
      });
      t.to.forEach((k, i) => {
        const link = linkFor(id, k, t.link, `ab-${t.id}`, made, `variant-${v}`);
        if (!start) return;
        // A finished test keeps its counts, so its clicks must fall before the end date
        const from = Date.parse(start), last = t.end != null && t.end < 0 ? Date.parse(at(t.end, 11)) : now;
        for (let n = 0; n < t.clicks[side][i]; n++) {
          const r = random();
          clicks.push({ link_id: link.id, at: new Date(from + (last - from) * random() ** 1.4).toISOString(), device: r < 0.6 ? "mobile" : "desktop", ref: REF[k] ?? null });
        }
      });
      return id;
    });
    const ended = t.end == null ? null : at(t.end, 11);
    return { id: t.id, name: t.name, hypothesis: t.why, channels: t.to, link_url: SITE + t.link, post_a_id: ids[0], post_b_id: ids[1], min_clicks: 30, confidence: 0.95, status: t.state, winner: t.winner, started_at: start, ends_at: ended, decided_at: t.winner ? ended : null, created_at: made, created_by: "u-sana" };
  });

  // Links that are not part of a post: they bring a few visits every day of the year
  const own: [string, string, string, string, number][] = [["lk-bio", "Instagram bio link", "instagram", "/start", 7], ["lk-news", "Newsletter button", "newsletter", "/news", 4], ["lk-qr", "Prospectus QR code", "prospectus", "/apply", 3], ["lk-yt", "Channel description", "youtube", "/visit", 2]];
  for (const [id, label, channel, path, perDay] of own) {
    const link: PubLink = { id, code: code(), target_url: `${SITE}${path}?utm_source=${channel}&utm_medium=social`, label, channel, post_id: null, campaign_id: id === "lk-qr" ? "cp-adm" : null, created_at: at(-190) };
    links.push(link);
    for (let day = -184; day <= 0; day++) {
      const weekend = [0, 6].includes(new Date(at(day)).getDay()) ? 0.6 : 1;
      clickOn(link, Date.parse(at(day, 1)), Math.round(perDay * weekend * (0.75 + (day + 184) / 400) * (0.4 + random() * 1.2)), HOUR);
    }
  }

  const assets: PubAsset[] = ASSETS.map(([id, filename, caption, tags, approval, by, kb], i) => ({
    id, filename, mime: "image/png", size: kb * 1024, url: art(id, caption, 1200, 1200), tags, created_at: at(-64 + i * 4, 12), approval, uploaded_by: by, origin: null,
    approval_note: approval === "rejected" ? "The sponsor's old logo is on the banner. Please use the new one." : approval === "pending" ? "New fee table for the open house carousel." : "",
    approval_by: approval === "approved" || approval === "rejected" ? "Arjun Mehra" : null, approval_at: approval === "approved" || approval === "rejected" ? at(-60 + i * 4, 15) : null,
  }));
  assets.push(
    { id: "as-reel", filename: "day-in-the-life.mp4", mime: "video/mp4", size: 18_400_000, url: "", tags: ["campus"], created_at: at(-26, 12), approval: "approved", approval_note: "", approval_by: "Arjun Mehra", approval_at: at(-25, 12), uploaded_by: "u-omar", origin: null },
    { id: "as-prospectus", filename: "prospectus-2027.pdf", mime: "application/pdf", size: 6_100_000, url: "", tags: ["admissions"], created_at: at(-12, 12), approval: "approved", approval_note: "", approval_by: "Arjun Mehra", approval_at: at(-11, 12), uploaded_by: "u-nisha", origin: null },
  );
  return {
    settings: { requireApproval: true, quotaMb: 1024, requireAssetApproval: false, tagPolicy: "authors", contentTags: ["admissions", "alumni", "campus-life", "events", "exams", "placements", "research", "scholarships"], failureEmail: true },
    roles: [{ user_id: "u-omar", role: "tagger" }],
    accounts: {}, posts, links, clicks, campaigns, assets, tests,
  };
}
