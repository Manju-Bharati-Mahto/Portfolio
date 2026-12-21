/** Nerve Signal CX demo, social analytics: invented posts and daily figures per account, the same on every visit. */
import { seeded } from "../games/random.ts";
import type { DailyRow, Network, PostRow } from "../../components/apps/browser/demos/nerveseo/cx/model/social-analytics/model";
import { art } from "./nerveseo-cx-publish-art.ts";
import type { PubPost } from "./nerveseo-cx-publish.ts";

export interface Competitor {
  account_id: string;
  network: Network;
  username: string;
  name: string;
}
export interface ErFormula {
  weights: Record<"likes" | "comments" | "shares" | "views", number>;
  denominator: "followers" | "views" | "none";
}
export interface SocialSlice {
  competitors: Competitor[];
  posts: PostRow[];
  daily: DailyRow[];
  /** Content buckets the visitor typed, by post */
  tags: Record<string, string[]>;
  formula: ErFormula;
  collectedAt: string;
}

const DAY = 86_400_000;
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 33) + c.charCodeAt(0)) >>> 0, 5381);

/** Size and habits of each account: followers today, new followers a day, share of followers a post reaches, posts and stories a day. */
interface Habits { network: Network; followers: number; grow: number; reach: number; posts: number; stories: number; pool: "campus" | "hostel" | "pro" | "video" | "other"; kinds: [string, number][] }
const HABITS: Record<string, Habits> = {
  "ch-ig": { network: "instagram", followers: 48_260, grow: 62, reach: 0.21, posts: 0.65, stories: 1.3, pool: "campus", kinds: [["image", 4], ["carousel", 3], ["reel", 4]] },
  "ch-ig-hostel": { network: "instagram", followers: 9_140, grow: 17, reach: 0.34, posts: 0.35, stories: 0.6, pool: "hostel", kinds: [["image", 5], ["carousel", 2], ["reel", 3]] },
  "ch-fb": { network: "facebook", followers: 71_800, grow: 24, reach: 0.06, posts: 0.55, stories: 0, pool: "campus", kinds: [["image", 5], ["carousel", 2], ["reel", 2], ["text", 2]] },
  "ch-li": { network: "linkedin", followers: 33_420, grow: 41, reach: 0.17, posts: 0.4, stories: 0, pool: "pro", kinds: [["image", 4], ["document", 2], ["article", 2], ["video", 1], ["text", 2]] },
  "ch-yt": { network: "youtube", followers: 18_700, grow: 19, reach: 0.24, posts: 0.24, stories: 0, pool: "video", kinds: [["video", 4], ["short", 5]] },
  "sa-north": { network: "instagram", followers: 61_900, grow: 48, reach: 0.17, posts: 0.8, stories: 0, pool: "other", kinds: [["image", 5], ["carousel", 2], ["reel", 4]] },
  "sa-lake": { network: "instagram", followers: 27_350, grow: 12, reach: 0.19, posts: 0.45, stories: 0, pool: "other", kinds: [["image", 4], ["carousel", 3], ["reel", 2]] },
};
const WORDS: Record<Habits["pool"], string[]> = {
  campus: ["Morning light on the main lawn. #RiversideLife", "Third year architects and their models, one night before the review. #Design", "Meet the team behind the solar car. #Innovation", "Library corner of the week. #RiversideLife", "First snow? No, just convocation confetti. #Convocation", "Five things to know before you apply. #Admissions", "Our nurses in training on their first ward day. #Nursing", "Ask a counsellor: what if I change my mind? #Admissions", "Match day. Riverside 3, everyone else 1. #Sports", "Studio notes from the spring exhibition. #Design", "Street food night, as photographed by the photography club. #RiversideLife", "The physics department made lightning. On purpose. #Research", "One minute inside the robotics lab. #Robotics", "Scholarship stories: Meera, swimmer and engineer. #Scholarships"],
  hostel: ["Room of the month goes to Block C. #HostelLife", "Sunday is laundry day. #HostelLife", "Movie night on the terrace, bring a blanket.", "New water coolers on every floor.", "Midnight maggi, judged by professionals.", "Warden vs residents: the cricket edition.", "Block B painted its own mural.", "Quiet hours start at 10 pm this week. #Exams"],
  pro: ["Our research office signed three new industry projects this month. #Research", "What recruiters asked our students this season. #Placements", "Faculty spotlight: teaching statistics with cricket. #Faculty", "Six alumni on how they chose their first job. #Alumni", "The 2027 curriculum, and why analytics is now in every programme. #Education", "Placement season in numbers. #Placements", "A patent for a low cost water filter. #Innovation", "We are hiring lecturers in data science. #Jobs"],
  video: ["Campus tour in four minutes", "How to fill in the application form", "Inside the robotics lab", "A day with a nursing student", "Open house questions, answered", "Hostel room tour", "Convocation highlights", "What does a design jury look like?"],
  other: ["New lab, new semester.", "Debate team brings the trophy home.", "Admissions are open.", "Weekend at the sports complex.", "Campus after the rain.", "Meet our new dean.", "Fest week starts now.", "Library extension opens on Monday."],
};
const BUCKET: [RegExp, string][] = [[/#Admissions|apply|application/i, "Admissions"], [/#Placements/, "Placements"], [/#Research|#Innovation|lab/i, "Research"], [/#HostelLife|hostel|Block/i, "Hostel"], [/#RiversideLife|campus/i, "Campus life"]];

const blank = { media_url: null, saves: null, shares: null, reach: null, views: null, interactions: null, replies: null, taps_forward: null, taps_back: null, exits: null, follows: null, profile_visits: null, impressions: null, clicks: null };
type Figures = Pick<PostRow, "likes" | "comments" | "saves" | "shares" | "reach" | "views" | "interactions" | "impressions" | "clicks">;
/** Figures a network would report for one post, from how many people it reached. */
function figures(network: Network, kind: string, reached: number, r: () => number): Figures {
  const part = (low: number, high: number) => Math.round(reached * (low + r() * (high - low)));
  const moving = ["reel", "video", "short"].includes(kind), boost = kind === "carousel" ? 1.3 : moving ? 1.15 : kind === "text" ? 0.6 : 1;
  const likes = Math.round(part(0.035, 0.085) * boost), comments = Math.round(part(0.002, 0.009) * boost), shares = part(0.002, 0.012);
  if (network === "linkedin") return { likes: Math.round(likes * 0.55), comments, shares, clicks: part(0.02, 0.07), impressions: reached, reach: null, views: null, saves: null, interactions: null };
  if (network === "youtube") return { likes, comments, shares: null, saves: null, clicks: null, impressions: null, reach: null, interactions: null, views: reached };
  const views = Math.round(reached * (moving ? 1.7 + r() * 0.8 : 1.1 + r() * 0.4));
  if (network === "facebook") return { likes: Math.round(likes * 0.8), comments, shares, saves: null, clicks: null, impressions: null, reach: reached, views, interactions: likes + comments + shares };
  const saves = part(0.004, 0.02);
  return { likes, comments, shares, saves, clicks: null, impressions: null, reach: reached, views, interactions: likes + comments + shares + saves };
}
const ZERO: Record<Network, Figures> = {
  instagram: { likes: 0, comments: 0, shares: 0, saves: 0, clicks: null, impressions: null, reach: 0, views: 0, interactions: 0 },
  facebook: { likes: 0, comments: 0, shares: 0, saves: null, clicks: null, impressions: null, reach: 0, views: 0, interactions: 0 },
  linkedin: { likes: 0, comments: 0, shares: 0, saves: null, clicks: 0, impressions: 0, reach: null, views: null, interactions: null },
  youtube: { likes: 0, comments: 0, shares: null, saves: null, clicks: null, impressions: null, reach: null, views: 0, interactions: null },
};

/** Figures of a post that went out through Publishing. One made during the visit starts at zero: nobody has seen it. */
export function figuresOf(post: Pick<PubPost, "id" | "post_type" | "media" | "published_at">, network: Network, accountId: string): Figures {
  const h = HABITS[accountId];
  if (!h || !/^(pp|ab)-/.test(post.id)) return ZERO[network];
  const r = seeded(hash(post.id + network));
  return figures(network, kindOfPost(post, network), Math.round(h.followers * h.reach * (0.6 + r() * 1.1)), r);
}
export function kindOfPost(post: Pick<PubPost, "post_type" | "media">, network: Network) {
  if (network === "youtube") return post.post_type === "reel" ? "short" : "video";
  if (post.post_type === "reel" || post.post_type === "story" || post.post_type === "poll" || post.post_type === "document") return post.post_type;
  return post.media.length > 1 ? "carousel" : post.media.length ? "image" : "text";
}

/** Invented history of the last half year for every account the demo knows. */
export function seedSocialData(now: number): SocialSlice {
  const posts: PostRow[] = [], daily: DailyRow[] = [];
  const DAYS = 185, dayKey = (ago: number) => new Date(now - ago * DAY).toISOString().slice(0, 10);
  for (const [account_id, h] of Object.entries(HABITS)) {
    const r = seeded(hash(account_id)), pool = WORDS[h.pool], own = account_id.startsWith("ch-");
    const kindList = h.kinds.flatMap(([k, n]) => Array<string>(n).fill(k));
    let followers = h.followers, total = Math.round(h.posts * 1500), lifetime = h.followers * 210, pick = Math.floor(r() * pool.length);
    for (let ago = 0; ago < DAYS; ago++) {
      const day = dayKey(ago), weekend = [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay()) ? 0.75 : 1, then = 1 - ago / 900;
      const made: PostRow[] = [];
      const add = (kind: string, caption: string, hour: number) => {
        const at = `${day}T${String(hour).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}:00.000Z`;
        if (Date.parse(at) > now) return;
        const id = `${account_id}-${ago}-${made.length}`;
        // The afternoon does better, and now and then a post travels far
        const luck = (hour >= 11 && hour <= 14 ? 1.25 : 0.85) * (r() < 0.05 ? 3.2 : 0.5 + r() * 0.95);
        const reached = Math.round(h.followers * then * h.reach * luck * (kind === "story" ? 0.4 : 1));
        const row: PostRow = { ...blank, post_id: id, account_id, kind, caption, thumb_url: art(id + caption, "", h.network === "youtube" ? 320 : 240, h.network === "youtube" ? 180 : 240), permalink: `https://${h.network}.example/p/${id}`, published_at: at, likes: null, comments: null, tags: own && kind !== "story" ? BUCKET.filter(([re]) => re.test(caption)).slice(0, 1).map((b) => b[1]) : [] };
        if (kind === "story") {
          const views = Math.round(reached * 1.08);
          Object.assign(row, { reach: reached, views, replies: Math.round(reached * 0.003 * r()), taps_forward: Math.round(views * (0.5 + r() * 0.2)), taps_back: Math.round(views * 0.06), exits: Math.round(views * 0.09), follows: Math.round(r() * 3), profile_visits: Math.round(reached * 0.01), shares: Math.round(reached * 0.002), interactions: Math.round(reached * 0.008) });
        } else {
          const f = figures(h.network, kind, reached, r);
          // Another university only shows what everybody can see
          Object.assign(row, own ? f : { likes: f.likes, comments: f.comments });
        }
        made.push(row);
      };
      if (r() < h.posts * weekend) add(kindList[Math.floor(r() * kindList.length)], pool[pick++ % pool.length], [6, 8, 11, 12, 13, 14, 16][Math.floor(r() * 7)]);
      for (let left = h.stories * weekend; left > 0; left--) if (r() < left) add("story", "", 5 + Math.floor(r() * 12));
      posts.push(...made);
      const sum = (f: (p: PostRow) => number | null | undefined) => made.reduce((s, p) => s + (f(p) ?? 0), 0);
      const gained = Math.max(0, Math.round(h.grow * weekend * (0.4 + r() * 1.2))), base = Math.round(h.followers * then * 0.035 * weekend * (0.7 + r() * 0.6));
      const row: DailyRow = { account_id, day, followers: Math.round(followers), following: h.network === "instagram" ? 180 + (hash(account_id) % 240) : null, media_count: total, reach: null, views: null, accounts_engaged: null, interactions: null, profile_views: null, followers_gained: own ? gained : null, extra: null };
      if (own && h.network === "instagram") Object.assign(row, { reach: base + Math.round(sum((p) => p.reach) * 0.8), views: Math.round(base * 1.9) + sum((p) => p.views), accounts_engaged: Math.round(base * 0.08) + Math.round(sum((p) => p.interactions) * 0.8), interactions: Math.round(base * 0.1) + sum((p) => p.interactions), profile_views: Math.round(base * 0.12) });
      if (own && h.network === "facebook") Object.assign(row, { reach: base + Math.round(sum((p) => p.reach) * 0.8), views: Math.round(base * 2.1) + sum((p) => p.views), interactions: Math.round(base * 0.05) + sum((p) => p.interactions), extra: { unfollows: Math.round(gained * 0.2 + r() * 3), videoViews: Math.round(base * 0.5) + sum((p) => (p.kind === "reel" ? p.views : 0)) } });
      if (h.network === "linkedin") {
        const seen = Math.round(120 * weekend * (0.6 + r() * 0.8)), split = { overviewPageViews: 0.52, aboutPageViews: 0.14, peoplePageViews: 0.12, jobsPageViews: 0.16, lifeAtPageViews: 0.06 };
        const extra: Record<string, number> = { allPageViews: seen, "allPageViews.unique": Math.round(seen * 0.63) };
        for (const [k, share] of Object.entries(split)) { extra[k] = Math.round(seen * share); extra[`${k}.unique`] = Math.round(seen * share * 0.66); }
        Object.assign(row, { impressions: base + sum((p) => p.impressions), extra });
      }
      if (h.network === "youtube") {
        const views = Math.round(base * 1.4) + Math.round(sum((p) => p.views) * 0.7);
        Object.assign(row, { views, extra: { watchMinutes: Math.round(views * (2.1 + r())), subscribersLost: Math.round(gained * 0.15 + r() * 2), totalViews: lifetime } });
        lifetime -= views;
      }
      daily.push(row);
      followers -= gained;
      total -= made.filter((p) => p.kind !== "story").length;
    }
  }
  return {
    competitors: [
      { account_id: "sa-north", network: "instagram", username: "northgate.uni", name: "Northgate University" },
      { account_id: "sa-lake", network: "instagram", username: "lakeview.institute", name: "Lakeview Institute" },
    ],
    posts, daily, tags: {}, formula: { weights: { likes: 1, comments: 1, shares: 1, views: 0 }, denominator: "followers" }, collectedAt: new Date(now - 42 * 60_000).toISOString(),
  };
}
