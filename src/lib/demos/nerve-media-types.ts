import type { Condition, DayType, DelivStatus, Duty, EquipStatus, LeaveStatus, Priority, ProjStatus, ReportStatus, Role } from "./nerve-media-config.ts";

export interface User {
  id: number;
  name: string;
  job: string;
  role: Role;
  team: number | null;
  skills: string[];
  duties: Duty[];
  joined: string;
  active: boolean;
  /** Modules an Admin has handed out on top of the role */
  granted: string[];
  woman?: boolean;
  email?: string;
  /** The exact modules an Admin picked for this person. Missing means: whatever the role opens. */
  modules?: string[];
  /** The day they were removed */
  left?: string;
}
export interface Team { id: number; name: string; lead: number; color: string; icon: string; note: string; archived?: boolean }
export interface Project {
  id: number;
  code: string;
  name: string;
  type: number;
  status: ProjStatus;
  priority: Priority;
  unit: number;
  owner: number;
  team: number | null;
  start: string;
  end: string;
  about: string;
  /** Everyone assigned; `pm` is one of them */
  crew: { user: number; as: string }[];
  pm: number | null;
}
export interface Version { no: number; by: number; on: string; link: string; note: string; status: "pending" | "approved" | "changes"; reviewer?: number; reviewed?: string; comment?: string }
export interface Deliverable {
  id: number;
  project: number;
  type: number;
  title: string;
  owner: number;
  team: number[];
  status: DelivStatus;
  weight: number;
  due: string;
  /** The day the owner plans to work on it */
  planned: string;
  done?: string;
  versions: Version[];
  priority: Priority;
}
export interface Shoot { id: number; project: number; title: string; date: string; call: string; end: string; place: string; crew: number[]; status: "planned" | "done" | "cancelled"; kind: number; gear: number[]; notes: string }
export interface Task {
  id: number;
  report: number;
  project: number;
  deliverable: number | null;
  category: number;
  text: string;
  start: string;
  minutes: number;
  status: "done" | "in_progress" | "blocked";
  blocker?: string;
  quantity?: number;
}
export interface Report { id: number; user: number; date: string; status: ReportStatus; late: boolean; flag?: string; comment?: string; note?: string; edited?: boolean }
export interface Gear {
  id: number;
  tag: string;
  category: number;
  make: string;
  model: string;
  serial: string;
  condition: Condition;
  status: EquipStatus;
  cost: number;
  bought: string;
  warranty: string;
  pool?: number;
  notes: string;
  place: string;
  verified: boolean;
}
export interface Move { id: number; item: number; user: number; action: "check_out" | "check_in"; at: string; time: string; due?: string; condition: Condition; via: "desk" | "kiosk" | "mobile"; by: number }
export interface Booking { id: number; item: number; user: number; from: string; to: string; project: number | null; shoot: number | null; status: "reserved" | "active" | "completed" | "cancelled" }
export interface Repair { id: number; item: number; kind: "damage_report" | "repair" | "maintenance"; text: string; vendor: string; cost: number; by: number; opened: string; resolved?: string; next?: string }
export interface Kit { id: number; name: string; icon: string; note: string; items: number[] }
export interface Leave { id: number; user: number; type: number; from: string; to: string; day: DayType; reason: string; cover: number | null; project: number | null; status: LeaveStatus; asked: string; decidedBy?: number; remark?: string }
export interface Kra { id: number; user: number; title: string; auto: "consistency" | "delivered" | "on_time" | "team" | null; target: string; weight: number; self?: number; selfNote?: string; lead?: number; leadNote?: string }
export interface BoardCard { id: number; column: number; title: string; about: string; priority: Priority; due: string | null; people: number[]; labels: number[]; checks: { text: string; done: boolean }[]; deliverable: number | null; archived: boolean }
export interface Board { id: number; name: string; about: string; sync: boolean; columns: { id: number; name: string; limit?: number; maps?: DelivStatus }[] }
/** A Drive link kept on a project or one of its deliverables. Files themselves never live here. */
export interface DriveLink { id: number; project: number; deliverable: number | null; label: string; url: string; by: number; on: string; status: "ok" | "broken" | "pending" }
export interface Comment { id: number; on: "project" | "deliverable" | "card"; target: number; user: number; date: string; time: string; text: string }
/** One line of the audit log. `what` reads after the person's name. */
export interface Log { id: number; user: number; date: string; time: string; kind: "approve" | "upload" | "checkout" | "report" | "complete" | "create" | "status" | "damage" | "other"; what: string; project?: number; before?: string; after?: string }
export interface Notice { id: number; user: number; title: string; body: string; icon: string; go: string; date: string; time: string; read: boolean }
export interface Rule { id: number; key: string; name: string; trigger: string; action: string; on: boolean; fires: number; settings: { label: string; value: string }[] }

export interface MediaCore {
  today: string;
  users: User[];
  teams: Team[];
  projects: Project[];
  deliverables: Deliverable[];
  shoots: Shoot[];
  reports: Report[];
  tasks: Task[];
  gear: Gear[];
  moves: Move[];
  bookings: Booking[];
  repairs: Repair[];
  kits: Kit[];
  leaves: Leave[];
  holidays: { date: string; name: string }[];
  kras: Kra[];
  /** The cycle is closed to self scores once it is locked */
  cycle: { label: string; from: string; to: string; closed: boolean };
  boards: Board[];
  cards: BoardCard[];
  comments: Comment[];
  links: DriveLink[];
  log: Log[];
  notices: Notice[];
  rules: Rule[];
  /** Next id for anything new, shared by every list */
  next: number;
}
