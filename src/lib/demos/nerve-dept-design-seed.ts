/** The invented Design team of Riverside University, with about six months of work. The same day always gives the same records. */
import { addDays } from "./dates.ts";
import { elapsedToTimeTaken, halfDay, leaveDays, monthStart, workingDays, type AdminScore, type DailyReport, type DesignAsset, type DesignData, type DesignLeave, type DesignProject, type PeerMarking, type Person, type ReportRow, type Role, type Scores, type SelfAppraisal, type WorkCategory } from "./nerve-dept-design.ts";

function dice(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATEGORIES: [string, string[]][] = [
  ["Social Media", ["Post", "Carousel", "Story", "Reel Cover"]],
  ["Print", ["Brochure", "Poster", "Standee", "Certificate"]],
  ["Branding", ["Logo", "Guidelines", "Stationery"]],
  ["Video & Motion", ["Title Animation", "Explainer", "Lower Thirds"]],
  ["Web & UI", ["Landing Page", "Banner", "Icon Set"]],
  ["Event Collateral", ["Stage Backdrop", "ID Card", "Signage"]],
  ["Others", []],
];
/** Everyday work that belongs to no project */
const EVERYDAY: [string, string, string][] = [
  ["Social Media", "Post", "Faculty spotlight post"], ["Social Media", "Story", "Weekend workshop story set"], ["Social Media", "Carousel", "Scholarship guide carousel"], ["Social Media", "Reel Cover", "Campus tour reel cover"],
  ["Print", "Poster", "Guest lecture poster"], ["Print", "Certificate", "Workshop certificate layout"], ["Print", "Standee", "Help desk standee"],
  ["Branding", "Stationery", "Letterhead clean-up"], ["Branding", "Guidelines", "Colour guide edits"],
  ["Video & Motion", "Lower Thirds", "Seminar lower thirds"], ["Video & Motion", "Title Animation", "Placement film opening titles"], ["Video & Motion", "Explainer", "Library app explainer frames"],
  ["Web & UI", "Banner", "Homepage slider banner"], ["Web & UI", "Icon Set", "Student portal icons"], ["Web & UI", "Landing Page", "Short course page layout"],
  ["Event Collateral", "Signage", "Seminar hall signage"], ["Event Collateral", "ID Card", "Volunteer ID cards"], ["Others", "Others", "File hand-over and clean-up"],
];

/** id, name, role, department, lead, months in the team, capabilities, the types of work they mostly do */
const PEOPLE: [string, string, Role, string, string | null, number, string[], string[]][] = [
  ["arjun", "Arjun Pillai", "admin", "Design Head", null, 30, [], []],
  ["meher", "Meher Shroff", "sub_admin", "Brand & Print", null, 26, [], ["Branding", "Print"]],
  ["rohan", "Rohan Deshpande", "task_owner", "Digital & Motion", null, 20, [], ["Video & Motion", "Web & UI"]],
  ["zoya", "Zoya Khan", "user", "Graphic Designer", "meher", 4, [], ["Social Media", "Print"]],
  ["nandini", "Nandini Rao", "user", "Illustrator", "meher", 14, ["design:leave_calendar"], ["Print", "Social Media"]],
  ["tanvi", "Tanvi Kulkarni", "user", "Layout Designer", "meher", 11, [], ["Print", "Event Collateral"]],
  ["ishaan", "Ishaan Bhatnagar", "user", "Motion Designer", "rohan", 9, [], ["Video & Motion", "Social Media"]],
  ["kabir", "Kabir Sethi", "user", "UI Designer", "rohan", 8, ["design:manage_categories"], ["Web & UI", "Branding"]],
  ["dev", "Dev Malhotra", "user", "3D Artist", "rohan", 2, [], ["Video & Motion", "Event Collateral"]],
  ["farah", "Farah Siddiqui", "user", "Graphic Designer", null, 5, [], ["Social Media", "Event Collateral"]],
];

/** name, description, type, sub, specific work, started n days ago, due in n days, status, lead, people and whether they are done */
const PROJECTS: [string, string, string, string, string, number, number, DesignProject["status"], string, [string, boolean][]][] = [
  ["Winter Open Day", "Everything visitors see on the day, from the gate to the stage.", "Event Collateral", "Stage Backdrop", "Open Day stage and gate backdrop", 16, 9, "active", "meher", [["tanvi", false], ["farah", false], ["zoya", true]]],
  ["Admissions Carousel Series", "Six carousels that answer what applicants ask most.", "Social Media", "Carousel", "Admissions question carousels", 11, 6, "active", "meher", [["zoya", false], ["nandini", false]]],
  ["Course Finder Refresh", "New layout and icons for the course finder page.", "Web & UI", "Landing Page", "Course finder page design", 24, 14, "active", "rohan", [["kabir", false], ["rohan", true]]],
  ["Convocation Film Titles", "Opening titles and name plates for the convocation film.", "Video & Motion", "Title Animation", "Convocation title sequence", 19, 4, "active", "rohan", [["ishaan", false], ["dev", false]]],
  ["Riverside Prospectus", "The 64-page prospectus for the next intake.", "Print", "Brochure", "Prospectus spreads", 41, 21, "active", "meher", [["tanvi", false], ["nandini", false], ["meher", false]]],
  ["Hostel Wayfinding", "Clear signs for four hostel blocks.", "Event Collateral", "Signage", "Hostel block signs", 8, 17, "active", "meher", [["farah", false], ["zoya", false]]],
  ["Research Week Identity", "A mark, colours and templates for Research Week.", "Branding", "Logo", "Research Week logo and templates", 33, -3, "active", "meher", [["meher", true], ["kabir", false]]],
  ["Alumni Meet Invites", "Printed and digital invitations.", "Print", "Poster", "Alumni Meet invitation set", 62, -38, "completed", "meher", [["zoya", true], ["tanvi", true]]],
  ["Placement Report Cover", "Cover and chapter openers for the yearly report.", "Print", "Brochure", "Placement report cover", 83, -55, "completed", "meher", [["nandini", true], ["tanvi", true]]],
  ["Library App Icons", "Forty icons for the library app.", "Web & UI", "Icon Set", "Library app icon set", 74, -46, "completed", "rohan", [["kabir", true]]],
  ["Campus Tour 3D Map", "A modelled map for the visitor kiosk.", "Video & Motion", "Explainer", "Campus map model", 46, 12, "on_hold", "rohan", [["dev", false], ["ishaan", false]]],
  ["Sports Meet Kit", "Banners, medals and number bibs.", "Event Collateral", "Signage", "Sports Meet banners", 108, -84, "completed", "meher", [["farah", true], ["zoya", true], ["tanvi", true]]],
  ["Founders Day Posters", "A set of three illustrated posters.", "Print", "Poster", "Founders Day poster set", 52, -29, "completed", "meher", [["nandini", true], ["zoya", true]]],
  ["Student Portal Banners", "Banners for fee dates, exams and holidays.", "Web & UI", "Banner", "Student portal banner set", 6, 8, "active", "rohan", [["kabir", false], ["farah", false]]],
];

/** person, starts in n days, length in days, start and end time, reason, status, moved to n days from today */
const LEAVES: [string, number, number, string, string, string, DesignLeave["status"], number | null][] = [
  ["nandini", 0, 1, "09:00", "18:00", "Family function out of town", "approved", null],
  ["zoya", 8, 2, "09:00", "18:00", "Cousin's wedding in Nashik", "pending", null],
  ["ishaan", 3, 1, "09:00", "13:00", "Dentist appointment", "pending", null],
  ["dev", 11, 3, "09:00", "18:00", "Moving to a new flat", "pending", 18],
  ["tanvi", -9, 2, "09:00", "18:00", "Fever and rest", "approved", null],
  ["zoya", -24, 1, "09:00", "18:00", "Bank and document work", "approved", null],
  ["kabir", -31, 1, "14:00", "17:00", "Parent-teacher meeting", "approved", null],
  ["farah", -15, 1, "09:00", "18:00", "Short trip", "rejected", null],
  ["rohan", -38, 3, "09:00", "18:00", "Festival at home", "approved", null],
  ["farah", 19, 1, "09:00", "18:00", "Passport renewal", "approved", null],
];

const PARAMS: [string, string][] = [
  ["Quality of Work", "Finish, accuracy and care in the final files"], ["Timeliness", "Work reaches the team when it was promised"], ["Creativity", "Fresh ideas that still suit the brief"],
  ["Collaboration", "Helps others and shares files early"], ["Communication", "Clear updates and questions"], ["Brand Consistency", "Follows the university's colours, type and logo rules"],
];

/** title, description, category, tags, picture, uploader, days ago */
const ASSETS: [string, string, string, string, string, string, number][] = [
  ["Open Day Sunrise Poster", "Main poster for the winter Open Day.", "Print", "poster, open day", "sunrise", "zoya", 0],
  ["Admissions Question Cards", "First two cards of the carousel series.", "Social Media", "carousel, admissions", "cards", "nandini", 2],
  ["Research Week Mark", "Round mark with a lens and a leaf.", "Branding", "logo, research", "mark", "meher", 5],
  ["Course Finder Wireframe", "Search first, then subject tiles.", "Web & UI", "page, layout", "screen", "kabir", 7],
  ["Convocation Title Frame", "Still from the opening title sequence.", "Video & Motion", "titles, film", "rays", "ishaan", 9],
  ["Founders Day, River View", "One of three illustrated posters.", "Print", "illustration, poster", "river", "nandini", 30],
  ["Hostel Block Signs", "Letters large enough to read from the road.", "Event Collateral", "signs, wayfinding", "signs", "farah", 4],
  ["Library App Icon Set", "Forty icons on one grid.", "Web & UI", "icons, app", "icons", "kabir", 47],
  ["Prospectus Opening Spread", "Type-led spread for the first chapter.", "Print", "brochure, layout", "spread", "tanvi", 13],
  ["Sports Meet Banner", "Wide banner for the running track.", "Event Collateral", "banner, sports", "track", "farah", 85],
  ["Campus Map Blocks", "Colour test for the 3D visitor map.", "Video & Motion", "3d, map", "blocks", "dev", 21],
  ["Music Night Story", "Story size, made for the student council.", "Social Media", "story, event", "waves", "zoya", 17],
  ["Merit Certificate", "Border and seal, ready for names.", "Print", "certificate", "seal", "tanvi", 36],
  ["Reading Month Pattern", "Repeat pattern for bags and covers.", "Branding", "pattern, stationery", "pattern", "meher", 26],
  ["Science Fair Post", "Square post in two colours.", "Social Media", "post, science", "orbit", "zoya", 33],
  ["Placement Report Cover", "Cover chosen by the placement office.", "Print", "cover, report", "bars", "nandini", 58],
];

export const SUPPORT = "support@nerve.demo";

export function seedDesign(today: string, now: number): DesignData {
  const roll = dice(Number(today.replaceAll("-", "")));
  const pick = <T,>(list: T[]) => list[Math.floor(roll() * list.length)];
  let count = 0;
  const id = (kind: string) => `${kind}${++count}`;
  const at = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString();

  const people: Person[] = PEOPLE.map(([pid, full_name, role, department, managed_by, months, capabilities], i) => ({
    id: pid, full_name, role, department, managed_by, capabilities, joined: addDays(monthStart(today, months), 3), avatar_url: null, phone: `+91 00000 ${String(12345 + i * 37)}`,
    email: pid === "arjun" ? "design@nerve.demo" : pid === "zoya" ? "designer@nerve.demo" : `${full_name.toLowerCase().replace(" ", ".")}@nerve.demo`,
  }));
  const team = PEOPLE.filter((p) => p[2] !== "admin");
  const leadOf = (pid: string) => people.find((p) => p.id === pid)?.managed_by ?? "arjun";

  const categories: WorkCategory[] = CATEGORIES.map(([name, subs]) => ({ id: id("c"), name, sub_categories: [...subs.map((s) => ({ id: id("s"), name: s, is_others: false })), { id: id("s"), name: "Others", is_others: true }] }));

  const projects: DesignProject[] = PROJECTS.map(([name, description, type_of_work, sub_category, specific_work, ago, due, status, lead, who]) => ({
    id: id("p"), name, description, type_of_work, sub_category, specific_work, status, deadline: addDays(today, due), created_on: addDays(today, -ago), created_by: lead === "rohan" ? "rohan" : "arjun", assigned_lead_id: lead,
    assignments: who.map(([user_id, done]) => ({ user_id, status: done ? "completed" : "pending", completed_at: done ? addDays(today, Math.min(-1, due - 2)) : null })),
  }));

  const leaves: DesignLeave[] = LEAVES.map(([user_id, start, days, from, to, reason, status, moved]) => ({
    id: id("l"), user_id, reason, status, start_at: `${addDays(today, start)}T${from}`, end_at: `${addDays(today, start + days - 1)}T${to}`, transfer_date: moved === null ? null : addDays(today, moved), reviewed_by: status === "pending" ? null : "arjun",
  }));

  const row = (work: [string, string, string], seconds: number, status: ReportRow["stopwatch_status"], mates: string[], from: string | null = null): ReportRow => ({
    id: id("r"), sr_no: 0, type_of_work: work[0], sub_category: work[1], specific_work: work[2], elapsed_seconds: seconds, time_taken: seconds ? elapsedToTimeTaken(seconds) : "", collaborative_colleagues: mates, stopwatch_status: status, stopwatch_started_at: null, carried_over_from_row_id: from, last_paused_at: null,
  });
  const number = (rows: ReportRow[]) => rows.map((r, i) => ({ ...r, sr_no: i + 1 }));

  const reports: DailyReport[] = [];
  const open = new Map<string, ReportRow>();
  const yesterday = addDays(today, -1);
  for (const [pid, , , , , , , types] of team) {
    const away = new Set(leaves.filter((l) => l.user_id === pid && l.status === "approved" && !halfDay(l.start_at, l.end_at)).flatMap(leaveDays));
    const from = [people.find((p) => p.id === pid)!.joined, monthStart(today, 6)].sort()[1];
    const days = workingDays(from, yesterday).filter((d) => !away.has(d));
    const ordinary = EVERYDAY.filter((e) => types.includes(e[0]));
    let carried: ReportRow | null = null;
    days.forEach((day, i) => {
      const last = i === days.length - 1;
      if (!last && !carried && roll() < 0.05) return;
      const mine = projects.filter((p) => p.created_on <= day && p.assignments.some((a) => a.user_id === pid && (!a.completed_at || a.completed_at >= day)) && (p.status !== "on_hold" || day < addDays(today, -20)));
      const size = 2 + Math.floor(roll() * 3);
      const seconds = 19_800 + Math.floor(roll() * 9_000);
      const cuts = Array.from({ length: size }, () => 0.6 + roll());
      const sum = cuts.reduce((a, b) => a + b, 0);
      const pause = (!last && roll() < 0.12) || (last && pid === "zoya");
      const rows = cuts.map((cut, n) => {
        const time = Math.round((seconds * cut) / sum / 60) * 60;
        const ending = n === size - 1;
        const project = (ending || roll() < 0.5) && mine.length ? pick(mine) : null;
        const work: [string, string, string] = project ? [project.type_of_work, project.sub_category, project.specific_work] : pick(roll() < 0.85 ? ordinary : EVERYDAY);
        const mates = project ? project.assignments.map((a) => a.user_id).filter((u) => u !== pid && roll() < 0.45) : roll() < 0.18 ? [pick(team)[0]].filter((u) => u !== pid) : [];
        if (n === 0 && carried) return row([carried.type_of_work, carried.sub_category, carried.specific_work], time, "finished", carried.collaborative_colleagues, carried.id);
        return row(work, time, ending && pause ? "paused" : "finished", mates);
      });
      carried = pause ? rows[size - 1] : null;
      reports.push({ id: id("d"), user_id: pid, report_date: day, is_locked: true, submitted_at: at(day, `${17 + Math.floor(roll() * 2)}:${String(10 + Math.floor(roll() * 29))}`), rows: number(rows) });
    });
    if (carried) open.set(pid, carried);
  }

  /* Today, whatever the hour: some have sent their report in, some are still working, one is away and one has not started. */
  const midnight = new Date(`${today}T00:00:00`).getTime();
  const earlier = (minutes: number) => new Date(Math.max(midnight + 60_000, now - minutes * 60_000)).toISOString();
  const draft = (pid: string, rows: ReportRow[], sentMinutesAgo?: number) => reports.push({ id: id("d"), user_id: pid, report_date: today, is_locked: sentMinutesAgo !== undefined, submitted_at: sentMinutesAgo === undefined ? null : earlier(sentMinutesAgo), rows: number(rows) });
  const part = (name: string): [string, string, string] => { const p = projects.find((x) => x.name === name)!; return [p.type_of_work, p.sub_category, p.specific_work]; };
  const running = (r: ReportRow, minutes: number): ReportRow => ({ ...r, stopwatch_status: "running", stopwatch_started_at: earlier(minutes) });
  const left = open.get("zoya")!;
  draft("zoya", [
    row([left.type_of_work, left.sub_category, left.specific_work], 0, "paused", left.collaborative_colleagues, left.id),
    row(EVERYDAY[0], 95 * 60, "finished", []),
    row(part("Hostel Wayfinding"), 0, "idle", ["farah"]),
  ]);
  draft("meher", [row(part("Riverside Prospectus"), 175 * 60, "finished", ["tanvi"]), row(EVERYDAY[8], 120 * 60, "finished", []), row(EVERYDAY[7], 80 * 60, "finished", [])], 52);
  draft("tanvi", [row(part("Winter Open Day"), 220 * 60, "finished", ["farah"]), row(part("Riverside Prospectus"), 165 * 60, "finished", ["meher"])], 38);
  draft("kabir", [row(part("Course Finder Refresh"), 250 * 60, "finished", ["rohan"]), row(part("Student Portal Banners"), 110 * 60, "finished", ["farah"])], 25);
  draft("farah", [row(part("Winter Open Day"), 190 * 60, "finished", ["tanvi"]), row(EVERYDAY[1], 75 * 60, "finished", []), row(part("Student Portal Banners"), 90 * 60, "finished", ["kabir"])], 11);
  draft("rohan", [row(EVERYDAY[10], 130 * 60, "finished", ["ishaan"]), running(row(EVERYDAY[14], 0, "running", ["kabir"]), 34)]);
  draft("ishaan", [running(row(part("Convocation Film Titles"), 105 * 60, "running", ["dev"]), 21)]);

  const params = PARAMS.map(([name, description], i) => ({ id: `k${i + 1}`, name, description }));
  const marks = (base: number): Scores => Object.fromEntries(params.map((p) => [p.id, Math.max(1, Math.min(5, Math.round(base + roll() * 2 - 1)))]));
  const selfs: SelfAppraisal[] = [];
  const peers: PeerMarking[] = [];
  const scores: AdminScore[] = [];
  for (let back = 3; back >= 0; back--) {
    const first = monthStart(today, back);
    const [year, month] = first.split("-").map(Number);
    team.forEach(([pid], i) => {
      if (people.find((p) => p.id === pid)!.joined > addDays(monthStart(first, -1), -1)) return;
      const base = 3.4 + ((i * 7) % 5) * 0.25;
      const thisMonth = back === 0;
      if (!thisMonth || ["meher", "tanvi", "kabir", "farah"].includes(pid)) selfs.push({ user_id: pid, month, year, scores: marks(base + 0.3), submitted_at: at(thisMonth ? today : addDays(monthStart(first, -1), -2), "00:05") });
      for (const [other] of team) if (other !== pid && (thisMonth ? other !== "zoya" && roll() < 0.18 : roll() < 0.4)) peers.push({ id: id("m"), reviewer_id: other, reviewee_id: pid, month, year, scores: marks(base) });
      if (thisMonth && !["meher", "kabir"].includes(pid)) return;
      const waiting = thisMonth || (back === 1 && ["dev", "farah"].includes(pid));
      scores.push({
        user_id: pid, month, year, scores: marks(base - 0.1), is_final_pushed: !waiting,
        manual_penalty_percent: back === 1 && pid === "ishaan" ? 5 : 0, manual_penalty_reason: back === 1 && pid === "ishaan" ? "Two title files were sent after the shoot" : "",
        total_penalty_override: back === 1 && pid === "rohan" ? 0 : null, total_penalty_override_reason: back === 1 && pid === "rohan" ? "Worked at the festival shoot on those days" : "",
      });
    });
  }

  const assets: DesignAsset[] = ASSETS.map(([title, description, category, tags, art, uploader_id, ago]) => {
    const votes: DesignAsset["votes"] = {};
    for (const p of people) if (p.id !== uploader_id && p.id !== "zoya" && roll() < (ago ? 0.6 : 0.3)) votes[p.id] = roll() < 0.88 ? "up" : "down";
    return { id: id("a"), title, description, category, tags: tags.split(", "), art, image_url: null, uploader_id, created_at: ago ? at(addDays(today, -ago), `1${ago % 8}:20`) : new Date(now - 14 * 60_000).toISOString(), votes };
  });

  const mine = reports.find((r) => r.user_id === "zoya" && r.report_date === today)!;
  return {
    people, categories, reports, projects, leaves, params, selfs, peers, scores, peerOpen: true, assets,
    comments: [{ id: id("x"), row_id: mine.rows[1].id, author_id: leadOf("zoya"), body: "Nice start. Please try the portrait on the left so the name has more room.", created_at: earlier(40) }],
  };
}
