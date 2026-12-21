/** The branding department's starting records. Everyone and everything here is invented, and the dates follow today. */
import { addDays, iso } from "./dates.ts";
import { halfDay, isAdmin, isLead, onLeave, submitters } from "./nerve-dept-branding.ts";
import { elapsedToTimeTaken, type BoardStatus, type BrandingData, type BrandingLeave, type BrandingProject, type DailyReport, type DailyReportRow, type Design, type Person, type ProjectPriority } from "./nerve-dept-branding-types.ts";

/** The same numbers every time for the same words */
const pick = (words: string) => { let h = 2166136261; for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const one = <T,>(list: readonly T[], words: string) => list[Math.floor(pick(words) * list.length)];

const PEOPLE: [id: string, name: string, title: string, role: Person["role"], lead: string | null, joinedDaysAgo: number, capabilities?: string[]][] = [
  ["u-tara", "Tara Wadhwa", "Head of Branding", "admin", null, 1900],
  ["u-leena", "Naina Fernandes", "Brand Operations", "brand_ops_manager", "u-tara", 900, ["brandops:dashboard", "brandops:frame_inventory", "brandops:requests", "brandops:approvals"]],
  ["u-farah", "Farah Gokhale", "Design Operations", "design_ops_manager", "u-tara", 760, ["branding:view_team_dashboard", "branding:view_kanban", "branding:leave_calendar"]],
  ["u-aditya", "Aditya Rane", "Digital and Social", "sub_admin", "u-farah", 1100],
  ["u-kavita", "Kavita Deshpande", "Print and Publications", "sub_admin", "u-farah", 1420],
  ["u-nikhil", "Nikhil Varghese", "Campus and Venue", "task_owner", "u-farah", 640],
  ["u-rohan", "Rohan Mathur", "Graphic Designer", "user", "u-aditya", 520, ["branding:view_kanban"]],
  ["u-meera", "Saanvi Pillai", "Motion Designer", "user", "u-aditya", 410],
  ["u-imran", "Imran Shaikh", "Social Media Designer", "user", "u-aditya", 300],
  ["u-sneha", "Lakshmi Kulkarni", "Layout Designer", "user", "u-kavita", 820],
  ["u-arjun", "Arjun Kale", "Illustrator", "user", "u-kavita", 260],
  ["u-pooja", "Kiran Nambiar", "Signage Designer", "user", "u-nikhil", 700],
  ["u-vikram", "Vikram Bhosale", "Environment Designer", "user", "u-nikhil", 380],
  ["u-dev", "Naveen Malhotra", "Junior Designer", "user", null, 18],
];
const CATEGORIES: [name: string, subs: string[]][] = [
  ["Social Media", ["University Page Daily Post", "Student Achievement Post", "Event Promotion Post", "Awards and Ranking Post", "Staff Achievement Post", "Departmental Promotion Post", "Annual Tests Post", "Trend Post"]],
  ["Brochure Design", ["Event Design", "Workshop Brochure", "Institute Event Brochure", "University Event Brochure", "Flagship Event Brochure"]],
  ["Venue Branding", ["Auditorium Branding", "Ground Branding"]],
  ["Flyers", ["Course Promotional Flyers", "Advertisement Flyer"]],
  ["Signage Designs", ["Wayfinding Signs", "Department Boards"]],
  ["Infrastructure Design", ["Wall Graphics", "Reception Area"]],
  ["University Document Design", ["Certificates", "Reports and Forms"]],
  ["Branding and Marketing Material Design", ["Standees and Backdrops", "Merchandise"]],
  ["Others", []],
];
const PARAMETERS: [string, string][] = [
  ["Quality of Design Work", "Layout, type and finish hold up at full size and need few corrections."],
  ["Productivity and Output", "Steady amount of finished work for the hours logged."],
  ["Deadline Adherence", "Work arrives by the agreed date, and delays are flagged early."],
  ["Creativity and Innovation", "Brings fresh ideas instead of repeating last season's template."],
  ["Team Collaboration", "Shares files, gives help and takes feedback well."],
  ["Communication Skills", "Keeps leads and requesters informed in plain words."],
  ["Brand Guidelines Adherence", "Logo, colour and type follow the Riverside brand book."],
  ["Technical Proficiency", "Uses design tools well and hands over print-ready files."],
  ["Professionalism and Attitude", "Dependable, punctual and respectful with everyone."],
  ["Initiative and Problem Solving", "Spots problems and fixes them without being asked."],
];
/** Deadlines and start days count from today */
const PROJECTS: [name: string, type: string, sub: string, brief: string, lead: string, people: string[], board: BoardStatus, priority: ProjectPriority, started: number, due: number][] = [
  ["Admissions open reel covers", "Social Media", "Event Promotion Post", "Twelve reel covers for the admissions series", "u-aditya", ["u-rohan", "u-meera"], "inprogress", "high", -16, 4],
  ["Founders' Day post set", "Social Media", "University Page Daily Post", "Five posts and a story set for Founders' Day", "u-aditya", ["u-rohan"], "review", "medium", -12, 2],
  ["Hackathon countdown creatives", "Social Media", "Event Promotion Post", "Daily countdown posts for the spring hackathon", "u-aditya", ["u-rohan", "u-imran"], "notstarted", "medium", -2, 9],
  ["Placement results carousel", "Social Media", "Student Achievement Post", "Carousel template with swappable student photos", "u-aditya", ["u-imran"], "changes", "high", -10, -1],
  ["Campus tour motion titles", "Social Media", "Trend Post", "Opening titles and lower thirds for the tour film", "u-aditya", ["u-meera"], "approved", "low", -20, 3],
  ["Alumni meet invitation", "Brochure Design", "University Event Brochure", "Print and email versions of the invitation", "u-kavita", ["u-sneha", "u-rohan"], "delivered", "medium", -34, -14],
  ["Engineering prospectus refresh", "Brochure Design", "Institute Event Brochure", "Forty-page prospectus with new course pages", "u-kavita", ["u-sneha", "u-arjun"], "inprogress", "high", -40, 12],
  ["Nursing workshop brochure", "Brochure Design", "Workshop Brochure", "Six-panel brochure for the skills workshop", "u-kavita", ["u-arjun"], "review", "medium", -9, 5],
  ["Scholarship flyer series", "Flyers", "Course Promotional Flyers", "Four flyers, one per scholarship", "u-kavita", ["u-sneha"], "notstarted", "medium", -1, 11],
  ["Annual report infographics", "University Document Design", "Reports and Forms", "Eighteen charts redrawn in the brand style", "u-kavita", ["u-arjun", "u-sneha"], "changes", "high", -22, -2],
  ["Convocation certificate design", "University Document Design", "Certificates", "Certificate with a numbered seal and two sizes", "u-kavita", ["u-sneha"], "delivered", "high", -60, -30],
  ["Library wayfinding signs", "Signage Designs", "Wayfinding Signs", "Signs for three floors in English and Hindi", "u-nikhil", ["u-pooja"], "inprogress", "medium", -18, 8],
  ["Auditorium stage backdrop", "Venue Branding", "Auditorium Branding", "Backdrop and side wings for the winter concert", "u-nikhil", ["u-vikram", "u-pooja"], "review", "high", -8, 3],
  ["Sports ground boundary boards", "Venue Branding", "Ground Branding", "Boards for the inter-college tournament", "u-nikhil", ["u-vikram"], "notstarted", "low", -3, 15],
  ["Science block wall mural", "Infrastructure Design", "Wall Graphics", "Two-storey mural on the history of measurement", "u-nikhil", ["u-vikram", "u-arjun"], "approved", "medium", -45, 6],
  ["Welcome kit merchandise", "Branding and Marketing Material Design", "Merchandise", "Bottle, notebook and tote for new students", "u-nikhil", ["u-pooja"], "delivered", "medium", -50, -20],
  ["Open day standees", "Branding and Marketing Material Design", "Standees and Backdrops", "Ten standees, one for each institute", "u-nikhil", ["u-pooja", "u-vikram"], "delivered", "low", -70, -44],
];
/** Everyday work that belongs to no project */
const ROUTINE: Record<string, [type: string, sub: string, work: string][]> = {
  "u-aditya": [["Social Media", "University Page Daily Post", "Daily post plan and approvals"], ["Others", "Others", "Weekly content meeting"], ["Social Media", "Awards and Ranking Post", "Ranking announcement post"]],
  "u-kavita": [["University Document Design", "Reports and Forms", "Proofing print files"], ["Others", "Others", "Vendor call on paper stock"], ["Brochure Design", "Event Design", "Template review"]],
  "u-nikhil": [["Venue Branding", "Auditorium Branding", "Site visit and measurements"], ["Signage Designs", "Department Boards", "Board list for the new block"], ["Others", "Others", "Print vendor follow-up"]],
  "u-rohan": [["Social Media", "University Page Daily Post", "Daily page post"], ["Social Media", "Student Achievement Post", "Student achievement post"], ["Flyers", "Advertisement Flyer", "Newspaper advert resize"], ["Branding and Marketing Material Design", "Standees and Backdrops", "Seminar standee"], ["University Document Design", "Certificates", "Workshop certificates"]],
  "u-meera": [["Social Media", "Trend Post", "Short reel edit"], ["Social Media", "Event Promotion Post", "Event teaser"], ["Others", "Others", "Footage sorting"]],
  "u-imran": [["Social Media", "University Page Daily Post", "Story set"], ["Social Media", "Staff Achievement Post", "Faculty award post"], ["Social Media", "Annual Tests Post", "Exam timetable post"]],
  "u-sneha": [["Brochure Design", "Event Design", "Event programme layout"], ["University Document Design", "Reports and Forms", "Admission form layout"], ["Flyers", "Course Promotional Flyers", "Course flyer"]],
  "u-arjun": [["Brochure Design", "Workshop Brochure", "Spot illustrations"], ["Branding and Marketing Material Design", "Merchandise", "Sticker sheet"], ["Infrastructure Design", "Wall Graphics", "Corridor panel sketch"]],
  "u-pooja": [["Signage Designs", "Department Boards", "Department name boards"], ["Signage Designs", "Wayfinding Signs", "Parking signs"], ["Branding and Marketing Material Design", "Standees and Backdrops", "Registration desk standee"]],
  "u-vikram": [["Venue Branding", "Ground Branding", "Ground flag layout"], ["Infrastructure Design", "Reception Area", "Reception wall layout"], ["Venue Branding", "Auditorium Branding", "Podium panel"]],
  "u-dev": [["Others", "Others", "Brand book study"], ["Social Media", "Trend Post", "Practice post"]],
};
const ART: [title: string, about: string, category: string, tags: string[], by: string, hoursAgo: number, hue: number, kind: number][] = [
  ["Admissions reel cover, blue set", "Cover three of twelve. Safe area kept clear for the caption.", "Social Media", ["admissions", "reel"], "u-rohan", 0.35, 214, 0],
  ["Winter concert backdrop", "Twelve metre backdrop, shown at one to forty.", "Venue Branding", ["concert", "backdrop"], "u-vikram", 22, 262, 1],
  ["Founders' Day post one", "First of five. The date sits on the fold line.", "Social Media", ["founders-day", "post"], "u-rohan", 30, 24, 2],
  ["Nursing workshop brochure, front", "Front panel with the illustrated skills ring.", "Brochure Design", ["workshop", "print"], "u-arjun", 52, 168, 3],
  ["Library floor sign", "Two languages and large numbers that read from eight metres.", "Signage Designs", ["wayfinding", "library"], "u-pooja", 76, 200, 4],
  ["Scholarship flyer", "One idea per flyer, and one number.", "Flyers", ["scholarship", "print"], "u-sneha", 101, 340, 5],
  ["Measurement mural, panel two", "Second panel of the science block mural.", "Infrastructure Design", ["mural", "science"], "u-arjun", 150, 38, 1],
  ["Placement carousel, slide one", "Photo well swaps without moving the type.", "Social Media", ["placements", "carousel"], "u-imran", 170, 146, 0],
  ["Alumni meet invitation", "Letterpress version with a blind-embossed seal.", "Brochure Design", ["alumni", "invitation"], "u-sneha", 260, 12, 3],
  ["Campus tour title card", "Opening frame of the tour film.", "Social Media", ["film", "titles"], "u-meera", 300, 188, 2],
  ["Open day standee", "One of ten. Each institute has its own colour.", "Branding and Marketing Material Design", ["open-day", "standee"], "u-pooja", 410, 280, 5],
  ["Convocation certificate", "Numbered seal and a quiet border.", "University Document Design", ["convocation", "certificate"], "u-sneha", 560, 220, 4],
];
/** A small poster drawn as text, so the gallery needs no files */
export function poster(title: string, hue: number, kind: number) {
  const deep = `hsl(${hue} 52% 26%)`, mid = `hsl(${hue} 62% 46%)`, light = `hsl(${hue} 70% 90%)`, pop = `hsl(${(hue + 150) % 360} 78% 62%)`;
  const shapes = [
    `<rect width="640" height="480" fill="${mid}"/><circle cx="480" cy="150" r="190" fill="${deep}"/><path d="M0 480L240 170L420 480Z" fill="${pop}"/><rect x="48" y="48" width="84" height="10" fill="${light}"/>`,
    `<rect width="640" height="480" fill="${deep}"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="320" cy="500" r="${420 - i * 66}" fill="none" stroke="${i % 2 ? pop : mid}" stroke-width="26"/>`).join("")}`,
    `<rect width="640" height="480" fill="${light}"/><rect width="300" height="480" fill="${mid}"/><circle cx="300" cy="190" r="120" fill="${pop}"/><rect x="340" y="250" width="240" height="12" fill="${deep}"/>`,
    `<rect width="640" height="480" fill="${light}"/><rect x="60" y="40" width="520" height="300" fill="${deep}"/><circle cx="320" cy="190" r="104" fill="none" stroke="${pop}" stroke-width="30"/><circle cx="320" cy="190" r="40" fill="${light}"/>`,
    `<rect width="640" height="480" fill="${deep}"/><rect x="60" y="70" width="180" height="180" fill="${pop}"/><path d="M290 160H520M450 90L520 160L450 230" fill="none" stroke="${light}" stroke-width="28"/>`,
    `<rect width="640" height="480" fill="${pop}"/><path d="M0 0H640L0 400Z" fill="${mid}"/><circle cx="500" cy="300" r="90" fill="${light}"/>`,
  ];
  const dark = kind === 2 || kind === 3, safe = title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">${shapes[kind % shapes.length]}<text x="48" y="424" font-family="Georgia,serif" font-size="34" font-weight="700" fill="${dark ? deep : "#fff"}">${safe.length > 30 ? `${safe.slice(0, 29)}…` : safe}</text><text x="48" y="454" font-family="Verdana,sans-serif" font-size="15" letter-spacing="3" fill="${dark ? deep : "#fff"}">RIVERSIDE UNIVERSITY</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function seedBranding(now: Date): BrandingData {
  const today = iso(now);
  const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
  const at = (day: string, hour: number, minute = 0) => new Date(`${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`).toISOString();
  const sunday = (day: string) => new Date(`${day}T12:00:00`).getDay() === 0;
  /** The same day, or the working day before it */
  const working = (day: string) => (sunday(day) ? addDays(day, -1) : day);

  const users: Person[] = PEOPLE.map(([id, full_name, department, role, managed_by, joined, capabilities = []]) => ({
    id, full_name, department, role, managed_by, capabilities, team: "branding", joined: addDays(today, -joined), avatar_url: null, mobile: id === "u-rohan" ? "+91 00000 10234" : id === "u-tara" ? "+91 00000 10110" : "",
    email: id === "u-tara" ? "branding@nerve.demo" : id === "u-rohan" ? "brander@nerve.demo" : id === "u-leena" ? "brandops@nerve.demo" : `${full_name.toLowerCase().replace(" ", ".")}@nerve.demo`,
    ...(id === "u-tara" ? { login: "branding@nerve.demo" } : id === "u-rohan" ? { login: "brander@nerve.demo" } : {}),
  }));
  const categories = CATEGORIES.map(([name, subs], i) => ({
    id: `c${i + 1}`, name, sort_order: i, created_at: at(addDays(today, -400), 10),
    sub_categories: [...subs.map((s, j) => ({ id: `c${i + 1}-s${j + 1}`, category_id: `c${i + 1}`, name: s, sort_order: j, is_others: false, created_at: at(addDays(today, -400), 10) })), { id: `c${i + 1}-s0`, category_id: `c${i + 1}`, name: "Others", sort_order: 999, is_others: true, created_at: at(addDays(today, -400), 10) }],
  }));
  const projects: BrandingProject[] = PROJECTS.map(([name, type, sub, brief, lead, people, board, priority, started, due], i) => {
    const begun = at(working(addDays(today, started)), 10, 20), over = at(working(addDays(today, due)), 16);
    const delivered = board === "delivered", halfDone = board === "review" || board === "approved";
    return {
      id: `p${i + 1}`, name, description: brief, deadline: addDays(today, due), status: delivered ? "completed" : "active", type_of_work: type, sub_category: sub, specific_work: name,
      assigned_lead_id: lead, board_status: board, priority, created_by: i % 3 === 0 ? "u-tara" : lead, created_at: begun, assigned_user_ids: people,
      board_moved_at: board === "notstarted" ? null : delivered ? over : ago(20 + i * 5), board_moved_by: board === "changes" || board === "approved" || delivered ? lead : board === "notstarted" ? null : people[0],
      assignments: people.map((user_id, k) => ({ user_id, status: delivered || (halfDone && k === 0 && people.length > 1) ? "completed" : "pending", completed_at: delivered ? over : halfDone && k === 0 && people.length > 1 ? ago(20 + i * 5) : null, assigned_at: begun })),
    };
  });

  const leaves: BrandingLeave[] = ([
    ["u-rohan", 6, 6, "09:00", "17:00", "Cousin's wedding", "pending", 13],
    ["u-sneha", 3, 4, "09:00", "17:00", "Family trip", "pending", null],
    ["u-imran", 1, 1, "09:00", "13:00", "Bank work in the morning", "pending", null],
    ["u-meera", 8, 10, "09:00", "17:00", "Travelling home", "approved", null],
    ["u-vikram", 2, 2, "14:00", "17:00", "Dentist", "approved", null],
    ["u-pooja", -5, -5, "09:00", "17:00", "Unwell", "approved", null],
    ["u-rohan", -12, -12, "09:00", "17:00", "Personal work", "approved", null],
    ["u-arjun", -18, -17, "09:00", "17:00", "Sister's convocation", "approved", null],
    ["u-kavita", -26, -26, "09:00", "13:00", "School meeting", "approved", null],
    ["u-rohan", -33, -33, "14:00", "17:00", "Passport appointment", "approved", null],
    ["u-dev", -4, -4, "09:00", "17:00", "Visiting a friend", "rejected", null],
    ["u-aditya", 15, 16, "09:00", "17:00", "Short holiday", "approved", null],
  ] as [string, number, number, string, string, string, BrandingLeave["status"], number | null][]).map(([user_id, from, to, a, b, reason, status, transfer], i) => {
    const first = sunday(addDays(today, from)) ? 1 : 0, day = addDays(today, from + first), end = addDays(today, to + first);
    const start_at = `${day}T${a}`, end_at = `${end}T${b}`, half = halfDay(start_at, end_at);
    return { id: `l${i + 1}`, user_id, leave_date: day, start_at, end_at, is_half_day: !!half, half_day_period: half, reason, status, transfer_date: transfer === null ? null : addDays(today, transfer), reviewed_by: status === "pending" ? null : "u-tara", reviewed_at: status === "pending" ? null : at(addDays(today, Math.min(-1, from - 3)), 11, 10), created_at: at(addDays(today, Math.min(-1, from - 5)), 9, 40) };
  });

  const base: BrandingData = { users, categories, reports: [], projects, leaves, todos: [], comments: [], parameters: PARAMETERS.map(([name, description], i) => ({ id: `k${i + 1}`, name, description, max_score: 5, sort_order: i })), self: [], peer: [], scores: [], peerOn: true, designs: [], votes: [], read: {} };
  const team = submitters(base);
  const row = (report: string, sr: number, created: string, fill: Partial<DailyReportRow>): DailyReportRow => ({ id: `${report}-w${sr}`, report_id: report, sr_no: sr, type_of_work: "", sub_category: "", specific_work: "", time_taken: "", collaborative_colleagues: [], created_at: created, stopwatch_status: "idle", elapsed_seconds: 0, stopwatch_started_at: null, carried_over_from_row_id: null, last_paused_at: null, project_id: null, ...fill });
  /** What someone could have been working on that day: their open projects, then everyday work */
  const workOn = (u: Person, day: string) => {
    const mine = projects.filter((p) => (p.assigned_user_ids.includes(u.id) || p.assigned_lead_id === u.id) && p.board_status !== "notstarted" && p.created_at.slice(0, 10) <= day && (p.status !== "completed" || (p.deadline ?? "") >= day));
    return { mine, routine: ROUTINE[u.id] ?? ROUTINE["u-dev"] };
  };
  const reports: DailyReport[] = [];
  const from = iso(new Date(now.getFullYear(), now.getMonth() - 5, 1));
  for (const u of team) {
    for (let day = u.joined > from ? u.joined : from; day < today; day = addDays(day, 1)) {
      const key = `${u.id}${day}`;
      const leave = onLeave(base, u.id, day);
      if (sunday(day) || (leave && !leave.is_half_day) || pick(`${key}miss`) < (u.id === "u-imran" ? 0.1 : 0.035)) continue;
      const id = `r-${u.id}-${day}`, { mine, routine } = workOn(u, day);
      const count = leave ? 2 : 2 + Math.floor(pick(`${key}n`) * 2.4);
      const rows: DailyReportRow[] = [];
      for (let i = 0; i < count; i++) {
        const p = i < Math.min(2, mine.length) ? mine[(i + Math.floor(pick(`${key}p`) * mine.length)) % mine.length] : null;
        const free = routine.filter((r) => !rows.some((x) => x.specific_work === r[2]));
        if (!p && !free.length) break;
        const [type, sub, work] = p ? [p.type_of_work, p.sub_category, p.name] : one(free, `${key}r${i}`);
        if (rows.some((x) => x.specific_work === work)) continue;
        const seconds = Math.round(((5.4 + pick(`${key}h`) * 2.4) * (0.72 + pick(`${key}s${i}`) * 0.56) * 3600) / count / 60 / (leave ? 2 : 1)) * 60;
        const others = p ? [...p.assigned_user_ids, p.assigned_lead_id ?? ""].filter((x) => x && x !== u.id) : team.filter((x) => x.id !== u.id && (x.managed_by === u.managed_by || x.id === u.managed_by)).map((x) => x.id);
        const collaborative_colleagues = others.length && pick(`${key}c${i}`) < 0.34 ? [one(others, `${key}w${i}`)] : [];
        rows.push(row(id, rows.length + 1, at(day, 9, 5), { type_of_work: type, sub_category: sub, specific_work: work, project_id: p?.id ?? null, elapsed_seconds: seconds, time_taken: elapsedToTimeTaken(seconds), collaborative_colleagues, stopwatch_status: "finished" }));
      }
      reports.push({ id, user_id: u.id, report_date: day, is_locked: true, submitted_at: at(day, 17, 5 + Math.floor(pick(`${key}t`) * 50)), created_at: at(day, 9, 5), rows });
    }
  }
  // Rohan's last report ends with one job paused, so today opens with it at the top
  const lastRohan = reports.filter((r) => r.user_id === "u-rohan").pop();
  const held = lastRohan?.rows.find((r) => r.project_id === "p1") ?? lastRohan?.rows[0];
  if (held) { held.stopwatch_status = "paused"; held.last_paused_at = lastRohan!.submitted_at; }

  // Today: some have filed, some have a timer running, some have not started. On a Sunday only drafts are open.
  const rest = sunday(today);
  const day = (u: Person, kind: "filed" | "working" | "draft") => {
    const id = `r-${u.id}-${today}`, { mine, routine } = workOn(u, today);
    const jobs: [string, string, string, string | null][] = [...mine.slice(0, 2).map((p) => [p.type_of_work, p.sub_category, p.name, p.id] as [string, string, string, string]), ...routine.slice(0, 2).map(([a, b, c]) => [a, b, c, null] as [string, string, string, null])].slice(0, kind === "filed" ? 4 : 3);
    const rows = jobs.map(([type, sub, work, project], i) => {
      const seconds = Math.round((0.7 + pick(`${u.id}today${i}`) * 1.2) * 60) * 60, last = i === jobs.length - 1;
      const state: Partial<DailyReportRow> = kind === "filed" || !last ? { elapsed_seconds: seconds, time_taken: elapsedToTimeTaken(seconds), stopwatch_status: "finished" } : kind === "working" ? { stopwatch_status: "running", stopwatch_started_at: ago(0.2 + pick(`${u.id}run`) * 0.7) } : {};
      return row(id, i + 1, ago(4), { type_of_work: type, sub_category: sub, specific_work: work, project_id: project, ...state, collaborative_colleagues: i === 0 && u.managed_by && !isLead(u) ? [u.managed_by] : [] });
    });
    reports.push({ id, user_id: u.id, report_date: today, is_locked: kind === "filed", submitted_at: kind === "filed" ? ago(0.3 + pick(`${u.id}sent`) * 1.2) : null, created_at: ago(5), rows });
  };
  for (const [id, kind] of [["u-sneha", "filed"], ["u-pooja", "filed"], ["u-kavita", "filed"], ["u-imran", "filed"], ["u-meera", "working"], ["u-arjun", "working"], ["u-aditya", "working"], ["u-vikram", "draft"]] as const) day(users.find((u) => u.id === id)!, rest && kind === "filed" ? "working" : kind);
  const mineId = `r-u-rohan-${today}`;
  reports.push({
    id: mineId, user_id: "u-rohan", report_date: today, is_locked: false, submitted_at: null, created_at: ago(3),
    rows: [
      row(mineId, 1, ago(3), { type_of_work: "Social Media", sub_category: "Event Promotion Post", specific_work: PROJECTS[0][0], project_id: "p1", stopwatch_status: "paused", last_paused_at: held?.last_paused_at ?? ago(16), carried_over_from_row_id: held?.id ?? null, collaborative_colleagues: ["u-meera"] }),
      row(mineId, 2, ago(3), { type_of_work: "Social Media", sub_category: "University Page Daily Post", specific_work: "Daily page post", stopwatch_status: "finished", elapsed_seconds: 4500, time_taken: "1h 15m" }),
      row(mineId, 3, ago(3), { type_of_work: "Social Media", sub_category: "Event Promotion Post", specific_work: PROJECTS[2][0], project_id: "p3" }),
    ],
  });

  const comments = ([
    [`${mineId}-w2`, "u-aditya", "Good contrast on this one. Keep the same crop for the story size.", 1.2],
    [`${mineId}-w1`, "u-aditya", "Please send covers four to six first, the rest can follow.", 2],
    [lastRohan?.rows[0]?.id ?? "", "u-tara", "The type reads well on a phone now.", 18],
    [`r-u-meera-${today}-w1`, "u-aditya", "Use the new end card from the shared folder.", 1.6],
  ] as [string, string, string, number][]).filter(([rowId]) => rowId).map(([row_id, author_id, body, h], i) => ({ id: `cm${i + 1}`, row_id, author_id, author_name: users.find((u) => u.id === author_id)!.full_name, body, created_at: ago(h), updated_at: ago(h) }));

  const todos = ([
    ["u-rohan", "Export reel covers four to six", false, 0], ["u-rohan", "Collect student photos for the achievement post", false, 1], ["u-rohan", "Rename files in the Founders' Day folder", true, null], ["u-rohan", "Ask Saanvi for the new end card", false, null],
    ["u-meera", "Render the tour titles at full size", false, 1], ["u-meera", "Back up last month's footage", true, null], ["u-sneha", "Check the prospectus index", false, 2], ["u-sneha", "Send the flyer to print", true, 0],
    ["u-arjun", "Scan the mural sketches", false, null], ["u-pooja", "Confirm sign heights on site", false, 1], ["u-vikram", "Measure the stage wings", true, null], ["u-imran", "Queue weekend stories", false, 0], ["u-aditya", "Plan next week's posts", false, 1], ["u-kavita", "Compare two paper quotes", false, 3], ["u-nikhil", "Book the site visit", true, null],
  ] as [string, string, boolean, number | null][]).map(([user_id, title, completed, due], i) => ({ id: `t${i + 1}`, user_id, title, completed, due_date: due === null ? null : addDays(today, due), created_at: ago(20 + i * 3), completed_at: completed ? ago(2 + i) : null }));

  // Scores for the last three months. The month before last is published for everyone, last month for half the team.
  const scoresOf = (who: string, good: number) => Object.fromEntries(base.parameters.map((p) => [p.id, Math.max(2, Math.min(5, Math.round(good + (pick(`${who}${p.id}`) - 0.5) * 2.2)))]));
  const months = [0, 1, 2, 3].map((back) => { const m = new Date(now.getFullYear(), now.getMonth() - back, 1); return { back, month: m.getMonth() + 1, year: m.getFullYear(), end: iso(new Date(m.getFullYear(), m.getMonth() + 1, 0)) }; });
  for (const { back, month, year, end } of months) {
    const sent = back ? at(end, 15) : ago(26);
    team.forEach((u, i) => {
      if (u.joined > end) return;
      const key = `${u.id}${year}${month}`, good = 3.2 + pick(`${u.id}good`) * 1.4;
      if (back ? true : ["u-sneha", "u-pooja", "u-meera"].includes(u.id)) base.self.push({ id: `sa-${key}`, user_id: u.id, month, year, scores: scoresOf(`${key}self`, good + 0.3), submitted_at: sent });
      for (const step of back ? [1, 3] : [2]) {
        const other = team[(i + step) % team.length];
        if (other.joined <= end && other.id !== u.id && (back || other.id !== "u-rohan")) base.peer.push({ id: `pm-${key}-${step}`, reviewer_id: other.id, reviewee_id: u.id, month, year, scores: scoresOf(`${key}${other.id}`, good), submitted_at: sent });
      }
      if (!back) return;
      const pushed = back > 1 || i % 2 === 0 || u.id === "u-rohan";
      base.scores.push({ id: `as-${key}`, user_id: u.id, month, year, scores: scoresOf(`${key}admin`, good - 0.1), is_final_pushed: pushed, pushed_at: pushed ? at(end, 17) : null, pushed_by: pushed ? "u-tara" : null, updated_at: at(end, 16), manual_penalty_percent: u.id === "u-imran" && back === 1 ? 2 : 0, manual_penalty_reason: u.id === "u-imran" && back === 1 ? "Two files sent to print without a proof" : "", total_penalty_override: null, total_penalty_override_reason: "" });
    });
  }

  const designs: Design[] = ART.map(([title, description, category, tags, uploader_id, hours, hue, kind], i) => ({ id: `d${i + 1}`, title, description, category, tags, image_url: poster(title, hue, kind), uploader_id, created_at: ago(hours) }));
  const votes = designs.flatMap((x) => users.filter((u) => u.id !== x.uploader_id && !isAdmin(u)).flatMap((u) => { const p = pick(`${x.id}${u.id}`); return p < 0.5 ? [{ design_id: x.id, user_id: u.id, type: p < 0.43 ? ("up" as const) : ("down" as const), at: ago(1) }] : []; }));
  return { ...base, reports, comments, todos, designs, votes };
}
