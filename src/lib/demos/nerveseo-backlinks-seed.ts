import { daysAgo, type Project } from "./nerveseo-projects.ts";
import type { AuditListEntry, AuditRun, AuditState } from "./nerveseo-backlinks-audit.ts";
import type { LinkBuildingState, MonitoredLink } from "./nerveseo-backlinks-link-building.ts";
import { DEFAULT_TEMPLATE, type AuditList, type OutreachStatus, type PipelineRow, type RemoveStatus } from "./nerveseo-backlinks-types.ts";

/* Invented starting data: riverside uses both tools in full, online has just begun, planwise is new. */

const only = <T,>(projects: Project[], all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([id]) => projects.some((p) => p.id === id)));

/* ── Backlink Audit ── */

const entry = (list: AuditList, days: number, status: RemoveStatus = "not_sent", contact = "", note = ""): AuditListEntry => ({ list, status, contact, note, updatedAt: daysAgo(days, 15) });

export function seedAudits(projects: Project[]): Record<string, AuditState> {
  const run = (id: string, trigger: AuditRun["trigger"], days: number, brandTerms: string[], skip: string[] = [], gone: string[] = []): AuditRun => ({ id, trigger, createdAt: daysAgo(days, 4), brandTerms, country: "IN", skip, gone });
  const brand = ["riverside university", "riverside uni"];
  const [first, both] = [["pr-network-39.click.example"], ["pr-network-39.click.example", "article-spinner-902.click.example", "wealthcentral.demo"]];
  return only<AuditState>(projects, {
    riverside: {
      settings: { brandTerms: brand, country: "IN", weekly: false },
      runs: [
        run("riverside-1", "setup", 39, brand),
        run("riverside-2", "scheduled", 32, brand, first),
        run("riverside-3", "scheduled", 25, brand, first),
        run("riverside-4", "manual", 18, brand, both, ["attiretalk.example"]),
        run("riverside-5", "scheduled", 11, brand, both, ["attiretalk.example"]),
        run("riverside-6", "scheduled", 4, brand, both, ["attiretalk.example"]),
      ],
      lists: {
        "pr-network-39.click.example": entry("disavow", 37),
        "article-spinner-902.click.example": entry("disavow", 21),
        "wealthcentral.demo": entry("whitelist", 20),
        "web-dir-21.info.example": entry("remove", 9, "sent", "webmaster@web-dir-21.info.example"),
        "rank-booster-724.click.example": entry("remove", 16, "no_response", "admin@rank-booster-724.click.example"),
        "gardenlist.example": entry("remove", 6, "replied", "hello@gardenlist.example"),
        "attiretalk.example": entry("remove", 19, "removed", "editor@attiretalk.example"),
      },
    },
    online: { settings: { brandTerms: ["riverside online"], country: "IN", weekly: false }, runs: [run("online-1", "setup", 12, ["riverside online"])], lists: {} },
  });
}

/* ── Link Building ── */

/** Ratings and reasons are the ones the prospect finder gives. A test compares them. */
const row = (domain: string, status: OutreachStatus | "hidden", days: number, rating: number, authorityScore: number, reason: string, contactName = "", notes = "", mail = "editor"): PipelineRow => ({
  domain,
  state: status === "hidden" ? "rejected" : "in_progress",
  status: status === "hidden" ? "to_contact" : status,
  rating,
  reason,
  authorityScore,
  contactName,
  contactEmail: contactName ? `${mail}@${domain}` : "",
  notes,
  createdAt: daysAgo(days + 9, 11),
  updatedAt: daysAgo(days, 11),
});

const PIPELINE_RIVERSIDE = () => [
  row("collegefinder.example", "to_contact", 1, 5, 92, "Links to 1 of 3 competitors (lakeside-university.demo) · Ranks #5 for “b tech” and 3 more keywords · AS 92 · Relevant: ranks for your keywords"),
  row("classnotes.example", "to_contact", 2, 5, 79, "Links to 1 of 3 competitors (hillview-university.demo) · Ranks #6 for “b tech” and 3 more keywords · AS 79 · Relevant: ranks for your keywords"),
  row("learnwell.example", "to_contact", 2, 5, 91, "Ranks #7 for “b tech” and 2 more keywords · AS 91 · Relevant: ranks for your keywords"),
  row("unirankings.example", "sent", 3, 5, 89, "Ranks #2 for “scholarships” and 3 more keywords · AS 89 · Relevant: ranks for your keywords", "Meera Nair", "Pitched the placement report. Follow up after a week."),
  row("allexamweekly.example", "sent", 5, 5, 70, "Links to 3 of 3 competitors (hillview-university.demo, northgate-college.demo, lakeside-university.demo) · AS 70 · Relevant: Education", "Daniel Osei"),
  row("studyzone.demo", "replied", 1, 5, 69, "Links to 1 of 3 competitors (northgate-college.demo) · Ranks #14 for “university admission” and 2 more keywords · AS 69 · Relevant: ranks for your keywords", "Kavya Rao", "Wants a guest article on entrance exams, about 900 words."),
  row("brightlessons.example", "replied", 4, 5, 88, "Ranks #3 for “university admission” and 3 more keywords · AS 88 · Relevant: ranks for your keywords", "Tom Becker", "Asked for our scholarship figures.", "content"),
  row("examtips.example", "acquired", 19, 5, 50, "Links to 3 of 3 competitors (hillview-university.demo, northgate-college.demo, lakeside-university.demo) · AS 50 · Relevant: Education", "Priya Menon"),
  row("openlecture.example", "acquired", 12, 5, 76, "Ranks #6 for “university admission” and 3 more keywords · AS 76 · Relevant: ranks for your keywords", "Lucas Moreau", "Link sits on their partners page.", "partners"),
  row("certifynow.example", "rejected", 8, 5, 80, "Ranks #6 for “online degree” and 3 more keywords · AS 80 · Relevant: ranks for your keywords", "Anita Joshi", "They only link to accredited test centres."),
  row("admissionsdesk.example", "hidden", 14, 5, 91, "Links to 1 of 3 competitors (northgate-college.demo) · Ranks #2 for “b tech” and 3 more keywords · AS 91 · Relevant: ranks for your keywords"),
  row("skilltrack.example", "hidden", 15, 5, 75, "Links to 1 of 3 competitors (lakeside-university.demo) · Ranks #3 for “scholarships” and 2 more keywords · AS 75 · Relevant: ranks for your keywords"),
];
const PIPELINE_ONLINE = () => [
  row("campuscompass.example", "to_contact", 3, 5, 89, "Links to 1 of 2 competitors (skilltrack.example) · Ranks #2 for “online courses” and 2 more keywords · AS 89 · Relevant: ranks for your keywords"),
  row("degreeguide.example", "to_contact", 3, 5, 88, "Links to 1 of 2 competitors (coursenest.example) · Ranks #9 for “online courses” and 1 more keyword · AS 88 · Relevant: ranks for your keywords"),
  row("learnwell.example", "sent", 2, 5, 91, "Ranks #5 for “online courses” and 1 more keyword · AS 91 · Relevant: ranks for your keywords", "Rohan Pillai"),
];

const link = (id: string, sourceUrl: string, days: number, anchor: string, target: string, more: Partial<MonitoredLink> = {}): MonitoredLink => ({
  id,
  prospectDomain: null,
  sourceUrl,
  status: "active",
  reason: "1 link to riversideuniversity.demo found.",
  anchor,
  rel: [],
  targetUrl: `https://www.riversideuniversity.demo${target}`,
  httpStatus: 200,
  checks: days,
  lastCheckedAt: daysAgo(0, 5),
  firstActiveAt: daysAgo(days, 10),
  lostAt: null,
  createdAt: daysAgo(days, 10),
  ...more,
});

export function seedLinkBuilding(projects: Project[]): Record<string, LinkBuildingState> {
  const settings = (keywords: string[], competitors: string[], days: number, senderName: string) => ({ keywords, competitors, senderName, templateSubject: DEFAULT_TEMPLATE.subject, templateBody: DEFAULT_TEMPLATE.body, updatedAt: daysAgo(days, 10), prospectCount: 300 });
  return only<LinkBuildingState>(projects, {
    riverside: {
      settings: settings(["mba colleges", "b tech", "university admission", "scholarships", "online degree"], ["hillview-university.demo", "northgate-college.demo", "lakeside-university.demo"], 34, "Ishaan Verma"),
      pipeline: PIPELINE_RIVERSIDE(),
      links: [
        link("l1", "https://examtips.example/blog/how-to-choose-a-university/", 19, "Riverside University", "/admissions/", { prospectDomain: "examtips.example" }),
        link("l2", "https://openlecture.example/partners/campus-lectures-2026/", 12, "open lectures at Riverside", "/events/", { prospectDomain: "openlecture.example" }),
        link("l3", "https://longread.example/@meera.writes/a-week-on-campus-8841", 27, "riversideuniversity.demo", "/", { rel: ["nofollow", "ugc"], reason: "2 links to riversideuniversity.demo found · nofollow." }),
        link("l4", "https://studydigest.demo/news/scholarship-deadlines/", 23, "scholarship page", "/scholarships/", { fails: 25 }),
        link("l5", "https://campusjournal.example/opinion/city-campuses/", 31, "", "", { status: "lost", reason: "Page not found (HTTP 404).", anchor: null, targetUrl: null, httpStatus: 404, lostAt: daysAgo(3, 5) }),
        link("l6", "https://coursecentral.example/lists/mba-colleges/", 8, "", "", { status: "unknown", reason: "Rate limited by the site (HTTP 429); will retry on the next check.", anchor: null, targetUrl: null, httpStatus: 429, firstActiveAt: null }),
      ],
    },
    online: {
      settings: settings(["online degree", "online courses", "distance learning"], ["skilltrack.example", "coursenest.example"], 9, ""),
      pipeline: PIPELINE_ONLINE(),
      links: [],
    },
  });
}
