/** Nerve Media Ops: the invented people, projects and history the demo starts with. Every date counts from today. */
import { addDays } from "./dates.ts";
import { deliverableTypes, templates, type Condition, type DelivStatus, type Duty, type EquipStatus, type Priority, type ProjStatus, type Role } from "./nerve-media-config.ts";
import { expectsReport, flagReason, isHoliday, weekday } from "./nerve-media.ts";
import type { Deliverable, Gear, Kra, Log, MediaCore, Move, Notice, Project, Report, Shoot, Task, User, Version } from "./nerve-media-types.ts";

/** A repeatable "random" number, so the history is the same on every visit. */
const dice = (seed: number) => {
  let s = seed;
  return (n: number) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor((s / 2147483648) * n); };
};

export function seedCore(today: string): MediaCore {
  const at = (n: number) => addDays(today, n);
  /** The nearest working day at or after this one, since nobody plans a shoot for a Sunday */
  const work = (n: number) => (weekday(at(n)) === 0 ? at(n + 1) : at(n));
  const roll = dice(20260);

  const users: User[] = (
    [
      ["Meera Kapoor", "Head of Media", "admin", null, "Scripting,Coordination", [], 1],
      ["Arjun Sethi", "Video Team Lead", "team_lead", 1, "Videography,Live Multicam,Editing", [], 0],
      ["Tanvi Nambiar", "Photo Team Lead", "team_lead", 2, "Photography,Album Design", [], 1],
      ["Kabir Rao", "Videographer & Editor", "employee", 1, "Videography,Editing,Colour Grading", [], 0],
      ["Isha Verma", "Senior Editor", "employee", 1, "Editing,Colour Grading,Sound Design", [], 1],
      ["Dev Malhotra", "Photographer", "employee", 2, "Photography,Editing", [], 0],
      ["Nisha Pillai", "Photographer", "employee", 2, "Photography,Coordination", ["casting_manager"], 1],
      ["Rohan Kulkarni", "Camera Assistant", "employee", 1, "Videography,Sound Recording", ["equipment_custodian"], 0],
      ["Zoya Khan", "Album Designer", "employee", 2, "Album Design,Photography", [], 1],
      ["Vikram Joshi", "Motion Team Lead", "team_lead", 3, "Motion / Animation,Editing", [], 0],
      ["Ananya Bose", "Motion Designer", "employee", 3, "Motion / Animation,Scripting", [], 1],
      ["Samir Shaikh", "Drone Pilot", "employee", 1, "Drone Piloting,Videography", [], 0],
      ["Leela Thomas", "Sound Recordist", "employee", 1, "Sound Recording,Sound Design", [], 1],
      ["Pranav Iyer", "Reels Editor", "employee", 3, "Editing,Motion / Animation", [], 0],
      ["Gauri Deshpande", "Operations Coordinator", "coordinator", null, "Coordination", ["smc_manager"], 1],
      ["Neel Chawla", "Photographer", "employee", 2, "Photography,Drone Piloting", [], 0],
    ] as [string, string, Role, number | null, string, Duty[], number][]
  ).map(([name, job, role, team, skills, duties, woman], i) => ({ id: i + 1, name, job, role, team, skills: skills.split(","), duties, joined: at(-900 + i * 47), active: true, granted: [], woman: !!woman }));

  const teams = [
    { id: 1, name: "Video Team", lead: 2, color: "var(--cat-1)", icon: "video", note: "Shoots, multicam and long edits" },
    { id: 2, name: "Photo Team", lead: 3, color: "var(--cat-3)", icon: "camera", note: "Stills, albums and event coverage" },
    { id: 3, name: "Motion Team", lead: 10, color: "var(--cat-2)", icon: "sparkles", note: "Graphics, reels and animation" },
  ];

  const holidays = [
    { date: at(-27), name: "Founders’ Day" },
    { date: at(13), name: "Harvest Festival" },
    { date: at(41), name: "Republic Day parade" },
  ].filter((h) => weekday(h.date) !== 0);

  const projects: Project[] = (
    [
      ["Winter Convocation", 1, "in_production", "urgent", 1, 2, 1, -18, 9, 2, [2, 4, 5, 6, 8, 12, 13, 16], "Two-day ceremony with live multicam, stage photos and a same-week highlight reel."],
      ["TechFest Riverside", 1, "in_review", "high", 2, 2, 1, -30, -2, 4, [4, 5, 14, 6], "Three nights of robotics, talks and a closing concert."],
      ["Geology Field Tour", 2, "planning", "normal", 8, 3, 2, 4, 11, 7, [7, 12, 16], "Second-year field study in the northern hills. One photographer and the drone travel with the group."],
      ["Campus Life Brand Film", 4, "in_production", "high", 1, 1, 1, -34, 18, 5, [4, 5, 11, 13], "A four-minute film and its cutdowns for the admissions site."],
      ["Admissions Countdown", 5, "in_production", "high", 4, 10, 3, -14, 12, 14, [11, 14, 6], "Reels, stories and a mailer set for the winter intake."],
      ["Annual Sports Week", 1, "delivered", "normal", 1, 3, 2, -26, -8, 6, [6, 16, 9, 4], "Eleven sports over six days, with a medal ceremony."],
      ["Alumni Stories", 6, "in_production", "normal", 1, 10, 3, -21, 24, 14, [14, 11, 5], "Short vertical interviews with graduates."],
      ["Pharmacy Lab Walkthrough", 4, "approved", "normal", 5, 2, 1, 2, 16, 4, [4, 13], "A guided tour of the new formulation lab."],
      ["Leadership Summit Coverage", 3, "planning", "low", 4, 3, 2, 6, 7, 16, [16, 9], "Single-day deputation for photos."],
      ["Studio B Refit", 7, "on_hold", "low", 1, 1, null, -40, 30, null, [8, 13], "Acoustic panels, a new lighting grid and labelled storage."],
      ["Freshers Welcome", 1, "completed", "normal", 1, 2, 1, -92, -71, 4, [4, 5, 6, 12], "Orientation week coverage."],
      ["Rural Health Camp", 3, "completed", "normal", 3, 3, 2, -64, -60, 7, [7, 9], "Documentation for the medical outreach team."],
      ["Design Week Exhibition", 1, "proposed", "normal", 6, 7, 2, 22, 27, null, [7], "Student showcase. Proposed by the Faculty of Design."],
      ["Library Podcast Pilot", 6, "proposed", "low", 1, 13, 1, 15, 40, null, [13], "Six short episodes recorded in the reading room."],
      ["Heritage Walk", 2, "archived", "low", 8, 3, 2, -130, -128, 7, [7, 16], "Half-day city walk with the architecture students."],
      ["Monsoon Plantation Drive", 8, "cancelled", "low", 1, 3, 2, -80, -79, null, [6], "Rained off."],
    ] as [string, number, ProjStatus, Priority, number, number, number | null, number, number, number | null, number[], string][]
  ).map(([name, type, status, priority, unit, owner, team, start, end, pm, crew, about], i) => ({
    id: i + 1, code: `MC-2627-${String(101 + i)}`, name, type, status, priority, unit, owner, team, start: at(start), end: at(end), about, pm,
    crew: crew.map((user) => ({ user, as: roleOn(users[user - 1]) })),
  }));

  let deliv = 0;
  const version = (no: number, by: number, day: number, status: Version["status"], more: Partial<Version> = {}): Version => ({ no, by, on: at(day), link: `https://drive.example/v/${1000 + deliv * 7 + no}`, note: no > 1 ? "Notes from the last round are in" : "First full pass", status, ...more });
  // project, type, title, owner, others, status, due, planned, versions, done
  const deliverables: Deliverable[] = (
    [
      [1, 2, "Edited Photos", 6, [16], "in_progress", 3, -1, []],
      [1, 5, "Aftermovie", 5, [4], "not_started", 12, 4, []],
      [1, 6, "Highlight Reel", 4, [], "changes_requested", 2, -2, [version(1, 4, -3, "changes", { reviewer: 1, reviewed: at(-2), comment: "Open on the procession, and lift the brass in the first ten seconds." })]],
      [1, 12, "Social Posts", 14, [], "in_review", 1, -1, [version(1, 14, -1, "pending")]],
      [1, 13, "Raw Archive", 8, [], "in_progress", 4, 0, []],
      [1, 10, "Campus Aerials", 12, [], "approved", 2, -3, [version(1, 12, -4, "approved", { reviewer: 2, reviewed: at(-3), comment: "Clean. Use the sunrise pass." })]],
      [2, 2, "Edited Photos", 6, [], "delivered", -4, -9, [version(1, 6, -6, "approved", { reviewer: 3, reviewed: at(-5) })], -4],
      [2, 5, "Aftermovie", 5, [4], "in_review", -1, -6, [version(1, 5, -8, "changes", { reviewer: 2, reviewed: at(-7), comment: "Trim the concert section by a third." }), version(2, 5, -2, "pending")]],
      [2, 7, "Reels Set", 14, [], "in_progress", -3, -8, []],
      [2, 13, "Raw Archive", 4, [], "delivered", -20, -25, [], -21],
      [3, 2, "Edited Photos", 7, [], "not_started", 17, 12, []],
      [3, 6, "Highlight Reel", 12, [], "not_started", 21, 14, []],
      [4, 4, "Brand Film", 5, [4, 13], "in_progress", 10, -4, []],
      [4, 7, "Cutdown Reels", 11, [], "not_started", 16, 8, []],
      [4, 4, "Interview Selects", 4, [], "in_progress", 1, -1, []],
      [4, 3, "B-roll Clips", 4, [], "approved", -2, -10, []],
      [5, 7, "Campaign Reels", 14, [11], "in_progress", 5, -2, []],
      [5, 12, "Story Set", 11, [], "in_review", 0, -3, [version(1, 11, 0, "pending")]],
      [5, 8, "Outreach Mailer", 6, [], "not_started", 8, 3, []],
      [6, 2, "Edited Photos", 6, [16], "delivered", -10, -15, [version(1, 6, -12, "approved", { reviewer: 3, reviewed: at(-11) })], -11],
      [6, 5, "Aftermovie", 4, [], "delivered", -3, -14, [version(1, 4, -6, "approved", { reviewer: 2, reviewed: at(-5) })], -4],
      [6, 11, "Winners Album", 9, [], "approved", 3, -6, [version(1, 9, -3, "approved", { reviewer: 3, reviewed: at(-2) })]],
      [7, 7, "Reels, Batch One", 14, [], "delivered", -9, -16, [version(1, 14, -11, "approved", { reviewer: 10, reviewed: at(-10) })], -9],
      [7, 7, "Reels, Batch Two", 14, [5], "in_progress", 9, 1, []],
      [7, 12, "Quote Cards", 11, [], "delivered", -6, -12, [version(1, 11, -8, "approved", { reviewer: 10, reviewed: at(-7) })], -7],
      [8, 4, "Lab Film", 4, [13], "not_started", 18, 6, []],
      [9, 2, "Edited Photos", 16, [], "not_started", 11, 8, []],
      [11, 2, "Edited Photos", 6, [], "delivered", -68, -74, [version(1, 6, -70, "approved", { reviewer: 3, reviewed: at(-69) })], -69],
      [11, 5, "Aftermovie", 4, [5], "delivered", -60, -72, [version(1, 4, -63, "approved", { reviewer: 2, reviewed: at(-62) })], -61],
      [11, 6, "Highlight Reel", 5, [], "delivered", -63, -71, [version(1, 5, -64, "approved", { reviewer: 2, reviewed: at(-63) })], -62],
      [12, 2, "Edited Photos", 7, [], "delivered", -55, -60, [version(1, 7, -57, "approved", { reviewer: 3, reviewed: at(-56) })], -56],
      [12, 11, "Camp Album", 9, [], "delivered", -46, -54, [version(1, 9, -47, "approved", { reviewer: 3, reviewed: at(-45) })], -44],
      [15, 2, "Edited Photos", 7, [], "delivered", -124, -127, [version(1, 7, -126, "approved", { reviewer: 3, reviewed: at(-125) })], -125],
      [1, 1, "Photos, Day One", 16, [], "in_progress", 2, 0, []],
      [5, 4, "Dean’s Message", 5, [], "delivered", -5, -10, [version(1, 5, -7, "approved", { reviewer: 10, reviewed: at(-6) })], -5],
      [4, 12, "Teaser Stills", 9, [], "delivered", -16, -22, [version(1, 9, -18, "approved", { reviewer: 2, reviewed: at(-17) })], -17],
      [6, 7, "Daily Reels", 14, [], "delivered", -19, -24, [version(1, 14, -20, "approved", { reviewer: 10, reviewed: at(-19) })], -19],
    ] as [number, number, string, number, number[], DelivStatus, number, number, Version[], number?][]
  ).map(([project, type, title, owner, team, status, due, planned, versions, done]) => ({
    id: ++deliv, project, type, title, owner, team, status, due: at(due), planned: at(planned), versions, weight: deliverableTypes[type - 1].weight,
    priority: projects[project - 1].priority, ...(done === undefined ? {} : { done: at(done) }),
  }));

  const shoots: Shoot[] = (
    [
      [1, "Ceremony rehearsal", 0, "09:30", "13:00", "Main Auditorium", [4, 8, 13, 6], "planned", 2, [1, 4, 11], "Walk the camera runs. Check the choir mic."],
      [4, "Hostel kitchen interviews", 0, "16:00", "18:30", "North Hostel", [5, 11], "planned", 2, [3], ""],
      [1, "Convocation, day one", 4, "07:00", "15:00", "Open Lawn, Stage A", [2, 4, 6, 8, 12, 13, 16], "planned", 2, [1, 2, 8], "Gates open at 08:15. Parking behind the library."],
      [1, "Convocation, day two", 5, "07:00", "14:00", "Open Lawn, Stage A", [2, 4, 6, 8, 13], "planned", 2, [1, 2], ""],
      [5, "Countdown reel, lab set", 2, "11:00", "14:00", "Innovation Lab", [14, 11], "planned", 2, [3], ""],
      [3, "Ridge survey flight", 6, "06:30", "10:00", "Base Camp One", [12, 7], "planned", 3, [8], "Carry the permission letter."],
      [8, "Formulation lab recce", 3, "10:00", "11:30", "Pharmacy Block", [4], "planned", 2, [], ""],
      [9, "Summit keynote", 7, "09:00", "17:00", "City Convention Hall", [16, 9], "planned", 6, [5], ""],
      [7, "Alumni interview: class of 2012", -2, "15:00", "17:00", "Studio A", [14, 5, 13], "done", 2, [3, 10], ""],
      [4, "Drone pass at sunrise", -5, "06:00", "08:00", "River Bend", [12], "done", 3, [8], ""],
      [2, "Closing concert", -6, "18:00", "23:00", "Central Grounds", [4, 5, 6, 13], "done", 2, [1, 2, 10], ""],
      [6, "Medal ceremony", -9, "16:00", "19:00", "Sports Complex", [6, 16, 4], "done", 2, [5], ""],
    ] as [number, string, number, string, string, string, number[], Shoot["status"], number, number[], string][]
  ).map(([project, title, n, call, end, place, crew, status, kind, gear, notes], i) => ({ id: i + 1, project, title, date: n > 0 ? work(n) : at(n), call, end, place, crew, status, kind, gear, notes }));

  const gear: Gear[] = (
    [
      ["CAM-01", 1, "Sony", "FX3", "excellent", "checked_out", 385000], ["CAM-02", 1, "Sony", "A7 IV", "good", "available", 242000],
      ["CAM-03", 1, "Canon", "R6 Mark II", "good", "available", 215000], ["LEN-01", 2, "Sony", "24-70mm f/2.8 GM II", "excellent", "checked_out", 198000],
      ["LEN-02", 2, "Sony", "70-200mm f/2.8", "good", "checked_out", 210000], ["LEN-03", 2, "Canon", "50mm f/1.2", "fair", "available", 189000],
      ["LEN-04", 2, "Sigma", "16-35mm f/2.8", "fair", "maintenance", 98000], ["DRN-01", 3, "DJI", "Mavic 3 Pro", "good", "booked", 265000],
      ["DRN-02", 3, "DJI", "Mini 4 Pro", "excellent", "available", 98000], ["GIM-01", 4, "DJI", "RS 3 Pro", "good", "available", 72000],
      ["GIM-02", 4, "Zhiyun", "Weebill 3", "fair", "checked_out", 38000], ["LGT-01", 5, "Aputure", "300d II", "good", "available", 86000],
      ["LGT-02", 5, "Godox", "SL60W", "poor", "maintenance", 14500], ["MIC-01", 6, "Rode", "Wireless Pro", "excellent", "checked_out", 41000],
      ["MIC-02", 6, "Sennheiser", "MKH 416", "good", "available", 92000], ["REC-01", 7, "Zoom", "F6", "good", "available", 68000],
      ["TRI-01", 8, "Manfrotto", "504X", "good", "available", 54000], ["TRI-02", 8, "Benro", "S8 Pro", "fair", "available", 32000],
      ["CRD-01", 9, "SanDisk", "128GB Extreme Pro", "good", "available", 42000, 12], ["BAT-01", 10, "Sony", "NP-FZ100", "good", "available", 36000, 10],
      ["ACC-01", 11, "SmallRig", "Cage & Rig Set", "good", "available", 21000], ["MON-01", 11, "Atomos", "Ninja V", "good", "available", 62000],
      ["CAM-04", 1, "Panasonic", "GH6", "good", "available", 165000], ["LGT-03", 5, "Nanlite", "Forza 60B", "good", "available", 38000],
    ] as [string, number, string, string, Condition, EquipStatus, number, number?][]
  ).map(([tag, category, make, model, condition, status, cost, pool], i) => ({
    id: i + 1, tag, category, make, model, serial: pool ? "—" : `SN${48210 + i * 317}`, condition, status, cost, bought: at(-900 + i * 23), warranty: at(i === 2 ? 18 : -60 + i * 41),
    pool, notes: i === 0 ? "Body A. Firmware locked until convocation." : "", place: i % 5 === 4 ? "Studio A rack" : "Camera cupboard", verified: i < 22,
  }));
  let move = 0;
  const go = (item: number, user: number, action: Move["action"], day: number, time: string, due: number | undefined, condition: Condition, via: Move["via"]): Move => ({ id: ++move, item, user, action, at: at(day), time, due: due === undefined ? undefined : at(due), condition, via, by: via === "desk" ? 8 : user });
  const moves: Move[] = [
    go(5, 16, "check_out", -10, "15:10", -9, "good", "desk"), go(5, 16, "check_in", -9, "20:05", undefined, "good", "desk"),
    go(1, 4, "check_out", -6, "16:20", -5, "excellent", "kiosk"), go(1, 4, "check_in", -5, "09:40", undefined, "excellent", "kiosk"),
    go(13, 13, "check_out", -12, "10:00", -8, "fair", "desk"), go(13, 13, "check_in", -8, "18:20", undefined, "poor", "desk"),
    go(8, 12, "check_out", -5, "05:40", -5, "good", "mobile"), go(8, 12, "check_in", -5, "09:15", undefined, "good", "mobile"),
    go(11, 14, "check_out", -11, "11:05", -4, "fair", "desk"),
    go(5, 16, "check_out", -4, "17:30", -1, "good", "desk"),
    go(14, 13, "check_out", -1, "09:10", 5, "excellent", "kiosk"),
    go(1, 4, "check_out", 0, "08:40", 0, "excellent", "kiosk"), go(4, 4, "check_out", 0, "08:41", 2, "excellent", "kiosk"),
  ];
  const bookings = (
    [
      [1, 4, 0, 0, 1, 1, "active"], [4, 4, 0, 2, 1, 1, "active"], [8, 12, 4, 6, 1, 3, "reserved"], [1, 2, 4, 5, 1, 3, "reserved"], [2, 4, 4, 5, 1, 3, "reserved"],
      [3, 14, 2, 2, 5, 5, "reserved"], [12, 5, 2, 3, 4, null, "reserved"], [5, 16, 7, 8, 9, 8, "reserved"], [10, 5, -6, -5, 2, 11, "completed"], [15, 13, 1, 1, 4, null, "cancelled"],
    ] as [number, number, number, number, number, number | null, "reserved" | "active" | "completed" | "cancelled"][]
  ).map(([item, user, from, to, project, shoot, status], i) => ({ id: i + 1, item, user, from: at(from), to: at(to), project, shoot, status }));
  const repairs: MediaCore["repairs"] = [
    { id: 1, item: 13, kind: "damage_report", text: "Fan rattles and the lamp flickers at 60%.", vendor: "City Camera Care", cost: 0, by: 13, opened: at(-8) },
    { id: 2, item: 7, kind: "maintenance", text: "Zoom ring is stiff. Full service booked.", vendor: "Lens Workshop", cost: 4500, by: 8, opened: at(-14) },
    { id: 3, item: 1, kind: "maintenance", text: "Yearly sensor clean and firmware check.", vendor: "City Camera Care", cost: 3200, by: 8, opened: at(-120), resolved: at(-114), next: at(9) },
    { id: 4, item: 8, kind: "repair", text: "Propellers and one motor mount replaced.", vendor: "Skyline Drones", cost: 8600, by: 12, opened: at(-75), resolved: at(-66), next: at(104) },
    { id: 5, item: 18, kind: "repair", text: "Leg lock re-glued after a fall.", vendor: "In house", cost: 0, by: 8, opened: at(-40), resolved: at(-39) },
  ];

  const leaves: MediaCore["leaves"] = (
    [
      [9, 2, 0, 1, "full", "Fever. Doctor has asked for two days’ rest.", 7, null, "approved", -1, 3, "Get well soon."],
      [7, 1, 0, 0, "half_afternoon", "Bank appointment.", null, null, "approved", -3, 3, ""],
      [6, 1, 5, 6, "full", "Family function out of town.", 16, 1, "pending", -1],
      [14, 3, 8, 8, "full", "Comp-off for the Sunday concert shoot.", null, null, "pending", -2],
      [13, 4, 20, 24, "full", "Annual trip home.", null, null, "pending", 0],
      [5, 1, 9, 10, "full", "Cousin’s wedding.", 4, 4, "approved", -6, 2, "Film selects are ahead, so fine."],
      [4, 2, -16, -15, "full", "Viral fever.", 5, null, "approved", -16, 2, ""],
      [4, 1, -38, -38, "full", "Personal work.", null, null, "approved", -42, 2, ""],
      [12, 1, -12, -12, "full", "Passport office.", null, null, "rejected", -15, 2, "That is the drone permission day. Can we move it?"],
      [16, 2, -20, -19, "full", "Migraine.", null, null, "approved", -20, 3, ""],
    ] as [number, number, number, number, "full" | "half_morning" | "half_afternoon", string, number | null, number | null, "pending" | "approved" | "rejected", number, number?, string?][]
  ).map(([user, type, from, to, day, reason, cover, project, status, asked, decidedBy, remark], i) => ({ id: i + 1, user, type, from: at(from), to: at(to), day, reason, cover, project, status, asked: at(asked), decidedBy, remark }));

  const core: MediaCore = {
    today, users, teams, projects, deliverables, shoots, reports: [], tasks: [], gear, moves, bookings, repairs, leaves, holidays,
    kits: [
      { id: 1, name: "Ceremony Kit", icon: "★", note: "Two bodies, long and standard zooms, wireless audio", items: [1, 2, 4, 5, 14, 17] },
      { id: 2, name: "Reel Run-and-Gun", icon: "❙", note: "One body, gimbal and a small light", items: [3, 10, 24, 14] },
      { id: 3, name: "Interview Set", icon: "♪", note: "Quiet room sit-down with two lights", items: [2, 6, 12, 15, 16, 18] },
    ],
    kras: (
      [
        [4, "Daily reporting consistency", "consistency", "≥ 95% of working days submitted on time", 20, 4.5, "Missed one day while down with fever."],
        [4, "Deliverables completed", "delivered", "≥ 4 deliverables in the quarter", 30, 4, "Two more are in progress."],
        [4, "On-time delivery", "on_time", "≥ 90% delivered on or before the due date", 30],
        [4, "Skill development: colour pipeline", null, "Write a colour-managed workflow guide for the team", 20],
        [8, "Daily reporting consistency", "consistency", "≥ 95%", 25, 4, ""],
        [8, "Equipment custodianship", null, "Every cupboard movement logged in the app", 45, 4.5, "Two late entries in the whole cycle."],
        [8, "On-time delivery", "on_time", "≥ 85%", 30, 4, ""],
        [14, "Reels shipped", "delivered", "≥ 6 reels in the quarter", 40, 4, ""],
        [14, "Daily reporting consistency", "consistency", "≥ 90%", 20, 3.5, "Late twice."],
        [14, "Motion library build-out", null, "Deliver a reusable lower-third and transition pack", 40, 3, "Transitions are done; lower thirds next."],
        [5, "On-time delivery", "on_time", "≥ 90%", 50, 4, ""],
        [5, "Sound finishing", null, "Mix every long edit to the same loudness", 50, 4.5, ""],
        [1, "Department reporting compliance", "consistency", "≥ 95% of working days submitted on time", 30, 4.5, "Two late reports in exam week."],
        [1, "On-time delivery", "on_time", "≥ 90% delivered on or before the due date", 40, 4, ""],
        [1, "Media archive clean-up", null, "Every closed project filed and searchable", 30],
        [2, "Team reporting compliance", "team", "≥ 92% across the team", 50, 4, ""],
        [2, "Convocation delivery", null, "All convocation deliverables out within two weeks", 50],
      ] as [number, string, Kra["auto"], string, number, number?, string?][]
    ).map(([user, title, auto, target, weight, self, selfNote], i) => ({ id: i + 1, user, title, auto, target, weight, self: self === undefined ? undefined : self * 20, selfNote, ...(user === 5 ? { lead: 90, leadNote: "Agreed. The concert mix was excellent." } : {}) })),
    cycle: { label: "Winter cycle", from: at(-70), to: at(20), closed: false },
    boards: [
      { id: 1, name: "Convocation War Room", about: "Everything that must be true before the gates open.", sync: true, columns: [{ id: 1, name: "Blocked" }, { id: 2, name: "To arrange", maps: "not_started" }, { id: 3, name: "In motion", limit: 4, maps: "in_progress" }, { id: 4, name: "Confirmed", maps: "approved" }] },
      { id: 2, name: "Monthly Campaign Planning", about: "Idea → script → shoot → post for the social calendar.", sync: false, columns: [{ id: 5, name: "Ideas" }, { id: 6, name: "Scripted" }, { id: 7, name: "Shot" }, { id: 8, name: "Posted" }] },
      { id: 3, name: "Department Ops & Hiring", about: "Non-production department work.", sync: false, columns: [{ id: 9, name: "Backlog" }, { id: 10, name: "This month", limit: 5 }, { id: 11, name: "Done" }] },
    ],
    cards: (
      [
        [1, "Long video cable to the media tent", "urgent", 2, [2], [1, 3], "Two quotes are in. Needs purchase approval.", [["Get 3 quotes", true], ["Raise the order", false], ["Confirm delivery", false]], null],
        [2, "Book two extra camera bodies", "high", 1, [8], [2], "", [["Call the rental shop", true], ["Pay the deposit", false]], null],
        [2, "Drone permission letter", "normal", 3, [12], [5], "", [], null],
        [3, "Edited photos, day one", "high", 3, [6, 16], [4], "Moves with the deliverable, both ways.", [["Cull", true], ["First grade", false]], 1],
        [3, "Seating plan for the press", "normal", 2, [7], [], "", [], null],
        [4, "Stage power and lighting plan", "normal", null, [13], [5], "", [["Walkthrough with the electrician", true]], null],
        [5, "Where are they now: alumni carousel", "normal", null, [9], [5], "", [], null],
        [5, "Night library time-lapse", "low", null, [12], [], "", [], null],
        [6, "Exam week calm: three tips", "normal", 6, [11], [], "", [["Script approved", true]], null],
        [7, "Canteen taste test", "normal", 4, [14], [], "", [], null],
        [8, "Admissions countdown teaser", "high", -3, [14], [4], "", [], null],
        [9, "Hire one editor for the Motion Team", "high", 30, [1], [3], "", [["Job note", true], ["Shortlist", false]], null],
        [10, "Label printer for equipment tags", "normal", 8, [8], [3], "", [], null],
        [10, "Studio B booking rules", "normal", 12, [13], [], "", [], null],
        [11, "Move the shared sheet into Nerve", "urgent", -12, [1], [4], "", [["Announce the date", true]], null],
      ] as [number, string, Priority, number | null, number[], number[], string, [string, boolean][], number | null][]
    ).map(([column, title, priority, due, people, labels, about, checks, deliverable], i) => ({ id: i + 1, column, title, about, priority, due: due === null ? null : at(due), people, labels, checks: checks.map(([text, done]) => ({ text, done })), deliverable, archived: false })),
    comments: (
      [
        ["project", 1, 2, -2, "16:10", "Rehearsal moved to 09:30. Everyone on camera please come by nine."],
        ["project", 1, 13, -1, "10:22", "Choir mic tested. Level is good, but the left riser hums."],
        ["deliverable", 3, 1, -2, "18:40", "Open on the procession, and lift the brass in the first ten seconds."],
        ["deliverable", 8, 2, -7, "12:05", "Trim the concert section by a third."],
        ["deliverable", 8, 5, -2, "19:30", "Done in v2. I also swapped the crowd shot at 1:10."],
        ["project", 4, 5, -3, "11:48", "Two interviews are still missing release forms."],
        ["card", 1, 8, -1, "15:00", "Second quote is cheaper and can deliver tomorrow."],
      ] as ["project" | "deliverable" | "card", number, number, number, string, string][]
    ).map(([on, target, user, day, time, text], i) => ({ id: i + 1, on, target, user, date: at(day), time, text })),
    links: (
      [
        [1, null, "Project folder", 2, -20, "ok"], [1, null, "Run sheet and seating", 7, -6, "ok"], [1, 6, "Campus Aerials selects", 12, -4, "ok"], [2, null, "Project folder", 4, -26, "ok"], [2, 7, "Edited Photos, full set", 6, -5, "ok"],
        [4, null, "Brand film references", 5, -18, "pending"], [5, null, "Campaign scripts", 11, -12, "ok"], [6, null, "Project folder", 3, -24, "ok"], [6, 22, "Winners Album proofs", 9, -3, "broken"], [7, null, "Interview releases", 14, -9, "ok"], [11, null, "Delivery folder", 4, -60, "ok"],
      ] as [number, number | null, string, number, number, "ok" | "broken" | "pending"][]
    ).map(([project, deliverable, label, by, day, status], i) => ({ id: i + 1, project, deliverable, label, url: `https://drive.example/f/${2040 + i * 13}`, by, on: at(day), status })),
    log: [], notices: [], rules: seedRules(), next: 5000,
  };

  addHistory(core, roll);
  core.log = seedLog(core, at);
  core.notices = seedNotices(at);
  return core;
}

const roleOn = (u: User) => (u.job.includes("Photographer") ? "Photographer" : u.job.includes("Drone") ? "Drone Operator" : u.job.includes("Sound") ? "Sound" : u.job.includes("Motion") ? "Motion Designer" : u.job.includes("Edit") ? "Editor" : u.job.includes("Camera") ? "Videographer" : "Coordinator");

/** Six weeks of daily reports: mostly on time, a few late, missing or short days, and today only partly in. */
function addHistory(d: MediaCore, roll: (n: number) => number) {
  const words: Record<string, [number, string][]> = {
    Photographer: [[1, "Covered the event floor and stage"], [2, "Culled and graded selects"], [9, "Backed up cards to the archive"], [6, "Walked the venue with the organisers"]],
    Editor: [[2, "Rough cut and structure"], [3, "Grade pass on the interview scenes"], [10, "Notes from the review applied"], [9, "Exported review copies"]],
    Videographer: [[1, "Shot the main sequence and cutaways"], [11, "Prepped bodies, cards and batteries"], [7, "Travel to the location"], [2, "Synced and labelled rushes"]],
    "Drone Operator": [[1, "Flew the approved route twice"], [11, "Battery health and prop check"], [2, "Picked the steady passes"]],
    Sound: [[4, "Recorded and cleaned the interviews"], [11, "Set up the wireless mics"], [4, "Mixed the long edit"]],
    "Motion Designer": [[5, "Animated the title sequence"], [5, "Lower thirds for the campaign"], [12, "Wrote the caption script"]],
    Coordinator: [[6, "Call sheets and permissions"], [8, "Planning meeting with the faculty"]],
  };
  let report = 0, task = 0;
  for (const u of d.users) {
    const mine = d.projects.filter((p) => p.crew.some((c) => c.user === u.id) && !["proposed", "cancelled", "archived"].includes(p.status));
    for (let n = -42; n <= 0; n++) {
      const date = addDays(d.today, n);
      if (!expectsReport(d, u.id, date) || isHoliday(d, date)) continue;
      const luck = roll(100), steady = u.id === 14 ? 20 : u.id === 12 ? 12 : 5;
      if (n < 0 && luck < steady / 2) continue;
      // Today is still being written: the demo's own crew member has only just started
      if (n === 0 && (u.id === 4 || luck > 70 || u.role === "coordinator")) continue;
      const open = mine.filter((p) => p.start <= addDays(date, 6) && addDays(p.end, 12) >= date);
      const from = open.length ? open : mine;
      if (!from.length) continue;
      const list = words[roleOn(u)] ?? words.Coordinator;
      const id = ++report, count = 2 + roll(3);
      let start = 9 * 60 + roll(4) * 15;
      const made: Task[] = [];
      for (let i = 0; i < count; i++) {
        const p = from[roll(from.length)], [category, text] = list[(i + roll(2)) % list.length];
        const minutes = 60 + roll(9) * 15 + (n === 0 ? 0 : 30);
        const own = d.deliverables.find((x) => x.project === p.id && x.owner === u.id && x.planned <= date && (!x.done || x.done >= date));
        const stuck = n > -4 && n < 0 && i === count - 1 && (u.id === 13 ? n === -1 : u.id === 6 && n === -2);
        made.push({ id: ++task, report: id, project: p.id, deliverable: own?.id ?? null, category, text, start: `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`, minutes, status: stuck ? "blocked" : "done", ...(stuck ? { blocker: u.id === 13 ? "The riser hums and the electrician has not called back" : "Waiting for the seating list from the registrar" } : {}) });
        start += minutes + 15;
      }
      const late = luck > 100 - steady, flag = flagReason(made);
      const status: Report["status"] = n === 0 ? (luck < 35 ? "submitted" : "draft") : n >= -3 && flag ? "flagged" : n >= -1 ? "submitted" : n === -2 && luck < 12 ? "returned" : "auto_approved";
      d.tasks.push(...made);
      d.reports.push({ id, user: u.id, date, status, late, ...(status === "flagged" ? { flag: flag ?? "" } : {}), ...(status === "returned" ? { comment: "Please split the travel time from the shoot." } : {}) });
    }
  }
}

function seedLog(d: MediaCore, at: (n: number) => string): Log[] {
  const lines: [number, number, string, Log["kind"], string, number?, string?, string?][] = [
    [4, 0, "08:40", "checkout", "checked out Sony FX3", 1],
    [11, 0, "09:05", "upload", "submitted v1 of “Story Set”", 5, "In progress", "In review"],
    [14, -1, "18:12", "upload", "submitted v1 of “Social Posts”", 1, "In progress", "In review"],
    [1, -2, "18:40", "other", "asked for changes on “Highlight Reel”", 1, "In review", "Changes requested"],
    [3, -2, "12:30", "approve", "approved v1 of “Winners Album”", 6, "In review", "Approved"],
    [5, -2, "19:28", "upload", "submitted v2 of “Aftermovie”", 2, "Changes requested", "In review"],
    [2, -3, "17:02", "approve", "approved v1 of “Campus Aerials”", 1, "In review", "Approved"],
    [4, -4, "16:20", "complete", "delivered “Aftermovie”", 6, "Approved", "Delivered"],
    [6, -4, "13:45", "complete", "delivered “Edited Photos”", 2, "Approved", "Delivered"],
    [13, -8, "18:24", "damage", "reported damage on Godox SL60W", undefined, "Good", "Poor"],
    [3, -8, "10:10", "status", "moved the project on", 6, "In review", "Ready to dispatch"],
    [1, -14, "11:00", "create", "created the project", 5],
    [10, -14, "11:20", "create", "added “Campaign Reels”", 5],
  ];
  return lines.map(([user, day, time, kind, what, project, before, after], i) => ({ id: 900 - i, user, date: at(day), time, kind, what, project, before, after })).filter((l) => d.users.some((u) => u.id === l.user));
}

const seedNotices = (at: (n: number) => string): Notice[] =>
  (
    [
      [1, "3 leave requests need a decision", "The oldest has waited two days.", "umbrella", "/media/leave", 0, "09:00"],
      [1, "Version ready for review", "“Story Set” v1 from Ananya Bose.", "eye", "/media/pipeline", 0, "09:05"],
      [1, "Equipment overdue", "Zhiyun Weebill 3 is 4 days late with Pranav Iyer.", "camera", "/media/equipment", 0, "08:00"],
      [1, "Daily report flagged", "A blocked task was reported.", "flag", "/media/reports", -1, "20:10"],
      [4, "Changes requested", "Meera asked for changes on “Highlight Reel”.", "undo", "/media/my-day", -2, "18:40"],
      [4, "You are on a shoot today", "Ceremony rehearsal, 09:30 at the Main Auditorium.", "video", "/media/calendar", 0, "07:00"],
      [4, "Return due today", "Sony FX3 is due back by tonight.", "camera", "/media/equipment", 0, "08:41"],
      [4, "Daily report approved", "Approved automatically after 48 hours.", "check", "/media/reports", -1, "19:00"],
    ] as [number, string, string, string, string, number, string][]
  ).map(([user, title, body, icon, go, day, time], i) => ({ id: i + 1, user, title, body, icon, go, date: at(day), time, read: i === 7 }));

/** The app's fourteen automations, with invented settings and counts. */
const seedRules = (): MediaCore["rules"] =>
  (
    [
      ["Missing daily report reminder", "17:30 daily (working days) — report not submitted", "Push + in-app nudge → 20:00 second nudge → next morning Team Lead gap list", 96, [["First nudge", "17:30"], ["Second nudge", "20:00"]]],
      ["Deliverable due / overdue escalation", "Due in 3d / 1d / overdue", "Owner → +project manager on overdue → +Team Lead at 3d → +Admin at 7d", 58, [["Team Lead after", "3 days"], ["Admin after", "7 days"]]],
      ["Equipment overdue engine", "Due tomorrow / today / overdue", "Holder → +custodian on overdue → +Team Lead and Admin at 3d; blocks new checkouts", 17, [["Escalate after", "3 days"], ["Block after", "7 days"]]],
      ["Approval pending escalation", "Any approval pending > 24h", "Reminder to approver; 72h escalate one level", 22, [["Remind after", "24h"], ["Escalate after", "72h"]]],
      ["Drive link validation", "Weekly + on create", "Permission check; broken links flagged to adder and project manager", 4, [["Schedule", "Sun 02:00"]]],
      ["Duplicate project detection", "Project create / propose", "Fuzzy scan of name, type and dates → warn with links", 3, [["Similarity", "0.5"]]],
      ["Idle project detection", "In Production, no task logs and no deliverable movement for N days", "“Idle project” flag to project manager and Team Lead", 2, [["Idle after", "7 days"]]],
      ["Maintenance due / damage opened", "Service date reached or damage report filed", "Custodian and Admin task; item status → Under Maintenance", 3, [["Lead time", "7 days"]]],
      ["Low logged-hours check-in", "Under 50% of the team median for 2 weeks", "Private note to the Team Lead. Teammates never see it", 1, [["Threshold", "50%"]]],
      ["Leave conflict check", "Leave requested over a shoot or a deadline", "Shows the clash to the approver and suggests cover", 6, [["Looks at", "Shoots, deadlines, team"]]],
      ["Performance snapshot", "Weekly, Monday 03:00", "Stores each person’s hours, output and consistency", 4, [["Schedule", "Mon 03:00"]]],
      ["Month-close digest", "1st working day of the month", "Summary to Admin: output, hours, stalled work", 1, [["Send at", "09:00"]]],
      ["Report auto-approval", "48h after submission, unless flagged", "Approves the report and records it as automatic", 214, [["Window", "48h"], ["Random sample", "10%"]]],
      ["Shoot day brief", "Evening before a shoot", "Call time, place, crew and gear to everyone on it", 12, [["Send at", "19:00"]]],
    ] as [string, string, string, number, [string, string][]][]
  ).map(([name, trigger, action, fires, settings], i) => ({ id: i + 1, key: `AUTO-${i + 1}`, name, trigger, action, on: i !== 8, fires, settings: settings.map(([label, value]) => ({ label, value })) }));

/** The deliverables a new project of this type starts with. */
export const starterPack = (type: number, project: number, owner: number, end: string, priority: Priority, firstId: number): Deliverable[] =>
  (templates[type] ?? []).map(([t, title, after], i) => ({ id: firstId + i, project, type: t, title, owner, team: [], status: "not_started", weight: deliverableTypes[t - 1].weight, due: addDays(end, after), planned: end, versions: [], priority }));
