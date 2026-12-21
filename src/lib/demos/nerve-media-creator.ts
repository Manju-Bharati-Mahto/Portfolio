/** Creator Network: what it stores, and the invented network the demo starts with. Every date counts from today. */
import { addDays } from "./dates.ts";
import { addHours, calculate, cycleOn, earned, jobOpp, placesOf } from "./nerve-media-creator-rules.ts";

export type CreatorRole = "creator_admin" | "team_lead" | "creator";
export type CreatorStatus = "active" | "inactive" | "suspended" | "archived";
export type EventStatus = "draft" | "open" | "closed" | "completed" | "cancelled" | "archived";
export type OppStatus = "draft" | "open" | "closed";
export type JobStatus = "assigned" | "accepted" | "in_progress" | "completed" | "declined" | "cancelled";
export type SubStatus = "submitted" | "changes_requested" | "approved" | "rejected";
export type CycleStatus = "draft" | "active" | "closed" | "archived";
export type PayStatus = "calculated" | "approved" | "paid" | "rejected" | "voided";
export type EntryKind = "payout" | "adjustment" | "reversal" | "payment";
export type CompStatus = "draft" | "open" | "active" | "completed" | "cancelled";
export type AchScope = "lifetime" | "cycle" | "competition";
export type Criterion = "approved_content_count" | "point_threshold" | "cycle_rank" | "competition_result" | "creator_of_cycle" | "manual";

export interface Creator { id: number; name: string; email: string; role: CreatorRole; team: number | null; status: CreatorStatus; kind: string; joined: string }
export interface CreatorTeam { id: number; name: string; lead: number | null; active: boolean }
export interface CreatorEvent { id: number; title: string; unit: string; date: string | null; venue: string; about: string; status: EventStatus }
/** One thing an event needs, and how many creators for it */
export interface Opp { id: number; event: number; title: string; kind: string; need: number; due: string | null; about: string; rule: number | null; status: OppStatus; made: string }
export interface Interest { id: number; opp: number; creator: number; status: "interested" | "selected" | "not_selected"; on: string }
/** A creator's assignment. Stamps read "2026-01-31T14:30". */
export interface Job { id: number; opp: number; creator: number; status: JobStatus; made: string; accepted?: string; completed?: string }
export interface Sub { id: number; job: number; version: number; url: string; kind: string; note: string; status: SubStatus; sent: string; reviewed?: string; by?: string; comment?: string }
export interface PointRule { id: number; name: string; points: number; about: string; active: boolean }
export interface Cycle { id: number; label: string; from: string; to: string; status: CycleStatus }
/** One line of the point ledger. Never edited: a mistake gets a line of its own. */
export interface Entry { id: number; creator: number; points: number; reason: string; rule: number | null; source: "approved_submission" | "manual" | "reversal"; cycle: number | null; at: string; by: string; reverses?: number }
export interface Payout { id: number; creator: number; cycle: number; points: number; rateId: number; rate: number; gross: number; status: PayStatus; made: string; madeBy: string; decided?: string; decidedBy?: string; paid?: string; paidBy?: string; ref?: string; reason?: string }
/** One line of the financial ledger, in paise. Positive is owed, a payment settles. */
export interface Money { id: number; payout: number; kind: EntryKind; amount: number; text: string; ref?: string; at: string; by: string; reverses?: number }
export interface Rate { id: number; name: string; about: string; rate: number; from: string; to: string | null; active: boolean }
export interface Achievement { id: number; name: string; icon: string; about: string; scope: AchScope; criterion: Criterion; value: number | null; active: boolean }
export interface Award { id: number; ach: number; creator: number; cycle: number | null; comp: number | null; at: string; by: string | null; note: string; revoked?: string }
/** Creator of the Cycle, with the rank and points that earned it */
export interface Crown { id: number; cycle: number; creator: number; rank: number; points: number; at: string; by: string }
export interface Competition { id: number; name: string; about: string; rules: string; prize: string; from: string; to: string; team: number | null; status: CompStatus; finished?: string; reason?: string }
export interface Entrant { comp: number; creator: number; status: "registered" | "disqualified" | "withdrawn"; note?: string }
export interface Score { id: number; comp: number; creator: number; score: number; reason: string }
export interface Result { comp: number; creator: number; place: number; score: number }
export interface Automation { key: string; name: string; trigger: string; action: string; on: boolean }

export interface CreatorData {
  today: string;
  creators: Creator[];
  teams: CreatorTeam[];
  events: CreatorEvent[];
  opps: Opp[];
  interests: Interest[];
  jobs: Job[];
  subs: Sub[];
  rules: PointRule[];
  cycles: Cycle[];
  entries: Entry[];
  payouts: Payout[];
  money: Money[];
  rates: Rate[];
  achievements: Achievement[];
  awards: Award[];
  crowns: Crown[];
  comps: Competition[];
  entrants: Entrant[];
  scores: Score[];
  results: Result[];
  automations: Automation[];
  /** Questions put to the assistant today */
  asked: number;
  next: number;
}

/** How a seeded assignment went: a approved first time, b approved on the second version, w waiting, x second version waiting,
    c changes asked for, r not accepted, u finished but not sent, l late, g under way, k accepted, n new, d declined */
type Outcome = "a" | "b" | "w" | "x" | "c" | "r" | "u" | "l" | "g" | "k" | "n" | "d";
type OppSeed = [title: string, kind: string, need: number, rule: number | null, who: Record<number, Outcome>, status?: OppStatus, waiting?: number[]];

const asks = [
  "The first ten seconds are too slow. Open on the crowd shot and bring the title in later.",
  "Please re-export at 1080p and lower the music under the interview.",
  "The faculty name is spelt wrong on the lower third.",
  "Lovely pace, but two clips are out of focus. Swap them and send it again.",
];

export function seedCreator(today: string): CreatorData {
  const at = (n: number) => addDays(today, n);
  const t = (n: number, time = "11:00") => `${at(n)}T${time}`;
  const LEAD = "Meera Kapoor";

  const teams: CreatorTeam[] = [
    { id: 1, name: "Reels Team", lead: 1, active: true }, { id: 2, name: "Vlogs Team", lead: 6, active: true },
    { id: 3, name: "Campus Photography", lead: 10, active: true }, { id: 4, name: "Stories & Shorts", lead: 14, active: true },
    { id: 5, name: "Podcast Circle", lead: null, active: false },
  ];
  const creators: Creator[] = (
    [
      ["Aarohi Menon", "team_lead", 1, "active", "Reels", 420], ["Yash Trikha", "creator", 1, "active", "Reels", 260], ["Rhea Dsouza", "creator", 1, "active", "Reels", 310],
      ["Omkar Bhide", "creator", 1, "active", "Reels", 120], ["Sanya Arora", "creator", 1, "inactive", "Reels", 390], ["Farhan Qazi", "team_lead", 2, "active", "Vlogs", 405],
      ["Kiara Bhalla", "creator", 2, "active", "Vlogs", 230], ["Ishaan Lobo", "creator", 2, "active", "Vlogs", 180], ["Tanvi Shetty", "creator", 2, "active", "Vlogs", 95],
      ["Aditya Nanda", "team_lead", 3, "active", "Photography", 440], ["Pooja Varkey", "creator", 3, "active", "Photography", 275], ["Nikhil Sodhi", "creator", 3, "active", "Photography", 205],
      ["Lavanya Rao", "creator", 3, "suspended", "Photography", 330], ["Harsh Vyas", "team_lead", 4, "active", "Stories", 360], ["Simran Gill", "creator", 4, "active", "Stories", 150],
      ["Jonah Mathew", "creator", 4, "active", "Stories", 88], ["Esha Purandare", "creator_admin", null, "active", "Planning", 460], ["Veer Chauhan", "creator", null, "active", "Vlogs", 6],
      ["Mitali Sen", "creator", 2, "archived", "Vlogs", 500],
    ] as [string, CreatorRole, number | null, CreatorStatus, string, number][]
  ).map(([name, role, team, status, kind, days], i) => ({ id: i + 1, name, role, team, status, kind, joined: at(-days), email: `${name.toLowerCase().replace(" ", ".")}@riverside.example` }));

  const rules: PointRule[] = [
    { id: 1, name: "Approved Reel", points: 20, about: "A finished reel or short, 60 seconds or less", active: true },
    { id: 2, name: "Approved Vlog", points: 30, about: "An edited vlog from the day", active: true },
    { id: 3, name: "Approved Photo Set", points: 15, about: "Twenty or more edited photos", active: true },
    { id: 4, name: "Approved Story Set", points: 10, about: "Five or more stories, posted the same day", active: true },
    { id: 5, name: "Early Bird Upload", points: 5, about: "Replaced by the story set rule", active: false },
  ];
  const cycles: Cycle[] = [
    { id: 13, label: "Cycle 13", from: at(11), to: at(40), status: "draft" }, { id: 12, label: "Cycle 12", from: at(-19), to: at(10), status: "active" },
    { id: 11, label: "Cycle 11", from: at(-49), to: at(-22), status: "closed" }, { id: 10, label: "Cycle 10", from: at(-79), to: at(-50), status: "closed" },
    { id: 9, label: "Cycle 9", from: at(-109), to: at(-80), status: "archived" },
  ];

  const plan: [title: string, unit: string, day: number, venue: string, about: string, status: EventStatus, opps: OppSeed[]][] = [
    ["Orientation Stories", "University-wide", -92, "Main Quad", "First-week coverage for new students.", "completed", [["Story Creator", "Stories", 3, 4, { 14: "a", 15: "a", 5: "a" }], ["Reel Creator", "Reels", 2, 1, { 1: "a", 3: "b" }]]],
    ["Robotics Open Day", "Faculty of Engineering", -70, "Innovation Lab", "Demos, workshops and a drone course.", "completed", [["Reel Creator", "Reels", 3, 1, { 1: "a", 2: "a", 3: "a" }], ["Vlogger", "Vlogs", 2, 2, { 6: "a", 7: "b" }], ["Event Photographer", "Photography", 2, 3, { 10: "a", 13: "a" }]]],
    ["Garden Concert", "University-wide", -59, "Rose Garden", "Evening music with student bands.", "completed", [["Reel Creator", "Reels", 2, 1, { 1: "b", 3: "a" }], ["Story Creator", "Stories", 3, 4, { 14: "a", 15: "a", 5: "r" }], ["Event Photographer", "Photography", 2, 3, { 11: "a", 10: "a" }]]],
    ["Library Night", "Faculty of Law", -45, "Central Library", "A night of readings and talks.", "completed", [["Vlogger", "Vlogs", 2, 2, { 6: "a", 8: "a" }], ["Event Photographer", "Photography", 2, 3, { 10: "a", 12: "b" }]]],
    ["Street Theatre Festival", "Faculty of Design", -34, "South Gate", "Twelve plays over two days.", "completed", [["Reel Creator", "Reels", 4, 1, { 1: "a", 2: "a", 3: "a", 4: "b" }], ["Vlogger", "Vlogs", 2, 2, { 7: "a", 19: "a" }], ["Story Creator", "Stories", 2, 4, { 14: "a", 15: "a" }]]],
    ["Founders’ Day", "University-wide", -25, "Main Auditorium", "Awards, speeches and the evening show.", "completed", [["Reel Creator", "Reels", 2, 1, { 3: "a", 2: "b" }], ["Event Photographer", "Photography", 2, 3, { 10: "a", 11: "b" }]]],
    ["Open Mic Evening", "Faculty of Management", -14, "Amphitheatre", "Poetry, stand-up and two acoustic sets.", "completed", [["Reel Creator", "Reels", 3, 1, { 1: "a", 2: "a", 4: "a" }], ["Vlogger", "Vlogs", 2, 2, { 6: "b", 8: "a" }], ["Story Creator", "Stories", 2, 4, { 14: "a", 16: "a" }]]],
    ["Annual Sports Week", "University-wide", -8, "Sports Complex", "Eleven sports over six days, with a medal ceremony.", "completed", [["Match-day Reels", "Reels", 4, 1, { 1: "b", 2: "a", 3: "a", 4: "u" }], ["Event Photographer", "Photography", 3, 3, { 10: "a", 11: "a", 12: "c" }], ["Daily Vlog", "Vlogs", 2, 2, { 7: "a", 9: "x" }]]],
    ["TechFest Riverside", "Faculty of Engineering", -4, "Central Grounds", "Three nights of robotics, talks and a closing concert.", "closed", [["Reel Creator", "Reels", 3, 1, { 1: "a", 3: "w", 2: "w" }, "closed"], ["After-hours Vlog", "Vlogs", 2, null, { 6: "w", 8: "l" }, "closed"], ["Story Creator", "Stories", 3, 4, { 14: "a", 15: "w", 16: "c" }, "closed"], ["Concert Photographer", "Photography", 2, 3, { 11: "w", 12: "l" }, "closed"]]],
    ["Winter Convocation", "University-wide", 4, "Open Lawn, Stage A", "Two-day ceremony. Creators cover families, robes and the walk across the stage.", "open", [["Reel Creator", "Reels", 4, 1, { 1: "k", 3: "n" }, "open", [2, 4, 18]], ["Event Photographer", "Photography", 3, 3, { 10: "k" }, "open", [11, 12]], ["Family Vlog", "Vlogs", 2, 2, { 7: "n", 9: "d" }, "open", [8]], ["Story Creator", "Stories", 2, 4, {}, "draft"]]],
    ["Campus Food Walk", "Faculty of Management", 12, "Student Street", "Short films about the stalls and the people who run them.", "open", [["Reel Creator", "Reels", 3, 1, {}, "open", [4, 16]], ["Vlogger", "Vlogs", 1, null, { 6: "n" }, "open", [18]]]],
    ["Design Week Exhibition", "Faculty of Design", 22, "Studio Block", "Student showcase with a build-day diary.", "draft", [["Build-day Vlog", "Vlogs", 2, 2, {}, "draft"], ["Exhibition Photographer", "Photography", 2, 3, {}, "draft"]]],
    ["Monsoon Plantation Drive", "Faculty of Applied Sciences", -76, "Nursery Field", "Rained off.", "cancelled", [["Reel Creator", "Reels", 2, 1, {}, "closed"]]],
  ];

  const c: CreatorData = {
    today, creators, teams, rules, cycles, events: [], opps: [], interests: [], jobs: [], subs: [], entries: [], payouts: [], money: [], awards: [], crowns: [], asked: 3, next: 5000,
    rates: [
      { id: 2, name: "Standard, from Cycle 11", about: "Raised after the mid-year review", rate: 15, from: at(-49), to: null, active: true },
      { id: 1, name: "Standard, first year", about: "", rate: 12.5, from: at(-400), to: at(-50), active: true },
    ],
    achievements: [
      { id: 1, name: "First Approved Content", icon: "★", about: "Your first approved piece on the network.", scope: "lifetime", criterion: "approved_content_count", value: 1, active: true },
      { id: 2, name: "Five Approved Contents", icon: "✦", about: "Five pieces approved. You know how this works now.", scope: "lifetime", criterion: "approved_content_count", value: 5, active: true },
      { id: 3, name: "Century", icon: "◆", about: "Reach 100 points.", scope: "lifetime", criterion: "point_threshold", value: 100, active: true },
      { id: 4, name: "Top Three", icon: "▲", about: "Finish a cycle in the first three places.", scope: "cycle", criterion: "cycle_rank", value: 3, active: true },
      { id: 5, name: "Creator of the Cycle", icon: "♛", about: "Finish a cycle in first place.", scope: "cycle", criterion: "creator_of_cycle", value: null, active: true },
      { id: 6, name: "War Zone Winner", icon: "⚔", about: "Win a competition.", scope: "competition", criterion: "competition_result", value: 1, active: true },
      { id: 7, name: "Team Spirit", icon: "♥", about: "Given by hand, for helping others finish their work.", scope: "lifetime", criterion: "manual", value: null, active: true },
      { id: 8, name: "Night Owl", icon: "☾", about: "An early badge nobody uses now.", scope: "lifetime", criterion: "manual", value: null, active: false },
    ],
    comps: [
      { id: 1, name: "TechFest Reel Battle", about: "One reel, one night, one take on the robots.", rules: "One entry per creator.\nUnder 45 seconds.\nShot during TechFest, no stock footage.", prize: "War Zone Winner badge and a feature on the big screen", from: t(-6, "10:00"), to: t(1, "18:00"), team: null, status: "active" },
      { id: 2, name: "Campus in 30 Seconds", about: "Show a place on campus most people walk past.", rules: "30 seconds.\nOne location.", prize: "War Zone Winner badge", from: t(5, "10:00"), to: t(19, "18:00"), team: null, status: "open" },
      { id: 3, name: "Sports Week Photo Duel", about: "The best single frame of the week.", rules: "One photo each, no heavy edits.", prize: "Printed and hung in the Sports Complex", from: t(-15, "09:00"), to: t(-7, "20:00"), team: null, status: "completed", finished: t(-5, "17:20") },
      { id: 4, name: "Vlog Relay", about: "Each member films one hour of the same day.", rules: "", prize: "Team dinner with the studio crew", from: t(14, "08:00"), to: t(15, "20:00"), team: 2, status: "draft" },
    ],
    entrants: [
      ...[1, 2, 3, 14, 16].map((creator) => ({ comp: 1, creator, status: "registered" as const })), { comp: 1, creator: 8, status: "disqualified", note: "Used stock footage in the opening" },
      ...[4, 7].map((creator) => ({ comp: 2, creator, status: "registered" as const })), ...[10, 11, 12, 15].map((creator) => ({ comp: 3, creator, status: "registered" as const })),
    ],
    scores: ([[1, 1, 24, "Judging round one"], [1, 2, 21, "Judging round one"], [1, 3, 27, "Judging round one"], [1, 14, 18, "Judging round one"], [1, 16, 15, "Judging round one"], [1, 3, -3, "Ran four seconds over"], [1, 1, 9, "Crowd vote"], [1, 2, 12, "Crowd vote"], [3, 10, 41, "Judges"], [3, 11, 46, "Judges"], [3, 12, 41, "Judges"], [3, 15, 22, "Judges"]] as [number, number, number, string][])
      .map(([comp, creator, score, reason], i) => ({ id: i + 1, comp, creator, score, reason })),
    results: [],
    automations: [
      ["CN-1", "Review backlog alert", "Submissions awaiting review reach 15", "Notify Creator Admins once while unread"],
      ["CN-2", "Overdue assignment alert", "An assignment is past its deadline and not completed", "Notify the creator, once per assignment while unread"],
      ["CN-3", "Completed but not submitted", "Completed more than 3 days ago with no submission", "Notify the creator, once per assignment while unread"],
      ["CN-4", "Submission waiting too long", "A submission has been awaiting a verdict for more than 48 hours", "Notify Creator Admins, once per submission while unread"],
      ["CN-5", "Competition closing reminder", "An active competition ends within 48 hours", "Notify registered participants, once per competition while unread"],
      ["CN-6", "Outstanding payable reminder", "The financial ledger carries an outstanding balance", "Notify Creator Admins once while unread"],
    ].map(([key, name, trigger, action]) => ({ key, name, trigger, action, on: key !== "CN-5" })),
  };

  let opp = 0, job = 0, sub = 0;
  for (const [i, [title, unit, day, venue, about, status, opps]] of plan.entries()) {
    c.events.push({ id: i + 1, title, unit, date: at(day), venue, about, status });
    for (const [name, kind, need, rule, who, oppStatus = "closed", waiting = []] of opps) {
      const id = ++opp;
      c.opps.push({ id, event: i + 1, title: name, kind, need, rule, due: at(day + 3), about: "", status: oppStatus, made: at(Math.min(day - 12, -1)) });
      for (const creator of waiting) c.interests.push({ id: c.interests.length + 1, opp: id, creator, status: "interested", on: at(-1 - (creator % 4)) });
      for (const [key, how] of Object.entries(who)) {
        const creator = Number(key), made = t(Math.min(day - 7, how === "n" ? -1 : -3), "10:10"), hour = (n: number) => `${10 + ((creator * 5 + id * 3 + n) % 8)}:${String((creator * 17 + id * 7) % 60).padStart(2, "0")}`;
        c.interests.push({ id: c.interests.length + 1, opp: id, creator, status: "selected", on: at(Math.min(day - 9, -4)) });
        const done = "abwxcru".includes(how), j: Job = { id: ++job, opp: id, creator, made, status: done ? "completed" : how === "k" ? "accepted" : how === "n" ? "assigned" : how === "d" ? "declined" : "in_progress" };
        if (!"nd".includes(how)) j.accepted = addHours(made, 5 + (creator % 20));
        if (done) j.completed = t(day + 1, "09:30");
        c.jobs.push(j);
        const send = (version: number, sent: string, st: SubStatus, more: Partial<Sub> = {}) => c.subs.push({ id: ++sub, job: j.id, version, url: `https://drive.example/creator/${j.id}-v${version}`, kind: kind === "Reels" ? "Reel" : kind === "Vlogs" ? "Vlog" : kind === "Photography" ? "Photo set" : "Story set", note: version > 1 ? "Fixed what you asked for." : "", status: st, sent, ...more });
        const first = t(day + 1, hour(0)), verdict = (from: string, n: number) => ({ reviewed: addHours(from, n), by: creator % 3 ? LEAD : "Esha Purandare" });
        if (how === "a") send(1, first, "approved", verdict(first, 5 + ((creator * 7 + id) % 33)));
        if (how === "w") send(1, t(-1 - (creator % 3), hour(1)), "submitted", { note: creator % 2 ? "Two cuts in the folder. The second has captions." : "" });
        if (how === "r") send(1, first, "rejected", { ...verdict(first, 20), comment: "This one was filmed at a different event, so it cannot count here." });
        if (how === "b" || how === "x" || how === "c") {
          send(1, first, "changes_requested", { ...verdict(first, 14 + (creator % 9)), comment: asks[(creator + id) % asks.length] });
          const second = t(day + 3, hour(2));
          if (how === "b") send(2, second, "approved", verdict(second, 6 + (creator % 16)));
          if (how === "x") send(2, t(-2, hour(2)), "submitted", { note: "Fixed what you asked for." });
        }
      }
    }
  }
  // Replays every approval in order, so points, cycles and badges agree with each other
  for (const s of c.subs.filter((x) => x.status === "approved").sort((a, b) => a.reviewed!.localeCompare(b.reviewed!))) {
    const j = c.jobs.find((x) => x.id === s.job)!, o = jobOpp(c, j)!, rule = rules.find((r) => r.id === o.rule);
    if (rule) c.entries.push({ id: c.next++, creator: j.creator, points: rule.points, reason: `${o.title}, ${c.events[o.event - 1].title}`, rule: rule.id, source: "approved_submission", cycle: cycleOn(c, s.reviewed!.slice(0, 10))?.id ?? null, at: s.reviewed!, by: s.by! });
    c.awards.push(...earned(c, j.creator, s.reviewed!));
    c.next += 3;
  }
  const extra = (n: number, creator: number, points: number, reason: string, more: Partial<Entry> = {}) => { const e: Entry = { id: c.next++, creator, points, reason, rule: null, source: "manual", cycle: cycleOn(c, at(n))?.id ?? null, at: t(n, "16:05"), by: LEAD, ...more }; c.entries.push(e); return e; };
  extra(-31, 7, 10, "Stood in as host at short notice");
  const wrong = extra(-12, 15, 15, "Photo set recorded for the wrong person");
  extra(-11, 15, -15, "Awarded to the wrong creator", { source: "reversal", reverses: wrong.id });
  extra(-6, 14, 10, "Covered the medal ceremony at short notice");

  const finalise = (cycle: number, day: number) => {
    for (const r of placesOf(c, cycle).filter((x) => x.place <= 3)) {
      c.awards.push({ id: c.next++, ach: 4, creator: r.creator, cycle, comp: null, at: t(day), by: null, note: "" });
      if (r.place > 1) continue;
      c.crowns.push({ id: c.next++, cycle, creator: r.creator, rank: 1, points: r.points, at: t(day), by: LEAD });
      c.awards.push({ id: c.next++, ach: 5, creator: r.creator, cycle, comp: null, at: t(day), by: null, note: "" });
    }
  };
  finalise(9, -78);
  finalise(10, -48);
  c.awards.push({ id: c.next++, ach: 7, creator: 8, cycle: null, comp: null, at: t(-30), by: LEAD, note: "Edited two vlogs for teammates during exams" });
  c.awards.push({ id: c.next++, ach: 7, creator: 5, cycle: null, comp: null, at: t(-60), by: LEAD, note: "", revoked: "Given to the wrong creator" });
  c.results = ([[11, 1, 46], [10, 2, 41], [12, 2, 41], [15, 4, 22]] as const).map(([creator, place, score]) => ({ comp: 3, creator, place, score }));
  c.awards.push({ id: c.next++, ach: 6, creator: 11, cycle: null, comp: 3, at: t(-5, "17:20"), by: null, note: "" });

  // Cycle 10 is settled. Cycle 11 is part way: some paid, some payable, some still to check.
  for (const [cycle, madeOn] of [[10, -47], [11, -18]] as const) {
    const made = calculate(c, cycle, LEAD, t(madeOn, "12:00"));
    for (const [i, p] of made.entries()) {
      const stage = cycle === 10 || i < 2 ? "paid" : i < 5 ? "approved" : i === made.length - 1 ? "rejected" : "calculated", who = c.creators[p.creator - 1].name;
      if (stage !== "calculated") Object.assign(p, { status: stage, decided: t(madeOn + 2, "15:00"), decidedBy: LEAD });
      if (stage === "rejected") p.reason = "One entry was counted under the wrong event";
      if (stage === "paid" || stage === "approved") c.money.push({ id: c.next++, payout: p.id, kind: "payout", amount: p.gross, text: `${who}, ${p.points} points`, at: t(madeOn + 2, "15:00"), by: LEAD });
      const bonus = cycle === 11 && i === 2 ? 25000 : 0;
      if (bonus) c.money.push({ id: c.next++, payout: p.id, kind: "adjustment", amount: bonus, text: "Bonus: covered the closing ceremony at short notice", at: t(madeOn + 3, "10:30"), by: LEAD });
      if (stage === "paid") { p.paid = t(madeOn + 6, "13:15"); p.paidBy = LEAD; p.ref = `DEMO-UTR-${cycle}0${i + 1}`; c.money.push({ id: c.next++, payout: p.id, kind: "payment", amount: -p.gross, text: "Payment sent", ref: p.ref, at: p.paid, by: LEAD }); }
    }
    c.payouts.push(...made);
  }
  return c;
}
