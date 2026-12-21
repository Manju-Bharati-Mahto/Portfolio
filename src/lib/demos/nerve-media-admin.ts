/** Admin: settings, editable lists, the WhatsApp link and module access. Saving here works on the demo's own copy. */
import { addDays } from "./dates.ts";
import { deliverableTypes, equipCategories, leaveTypes, nav, navShows, projectTypes, taskCategories, templates, units, workTypes, type NavEntry, type Role } from "./nerve-media-config.ts";
import type { User } from "./nerve-media-types.ts";

/* ── Roles and modules ─────────────────────────────────────────────────── */
export const roleMeta = {
  admin: { l: "Admin", p: "Admins", rank: 10 }, coordinator: { l: "Operations Coordinator", p: "Operations Coordinators", rank: 35 }, team_lead: { l: "Team Lead", p: "Team Leads", rank: 40 }, employee: { l: "Employee", p: "Employees", rank: 50 },
  smc_member: { l: "SMC Member", p: "SMC Members", rank: 55 }, creator_admin: { l: "Creator Admin", p: "Creator Admins", rank: 82 }, creator_team_lead: { l: "Creator Team Lead", p: "Creator Team Leads", rank: 84 }, creator: { l: "Creator", p: "Creators", rank: 86 },
};
export type AnyRole = keyof typeof roleMeta;
export const modules = [...nav.flatMap((g) => g.items.map((i) => ({ key: i.key, label: i.label, group: g.group, icon: i.icon, optIn: !!i.optIn }))), { key: "kiosk", label: "Kiosk Mode", group: "System", icon: "grid", optIn: false }];
export const moduleGroups = [...new Set(modules.map((m) => m.group))];
/** What a role opens without anybody ticking a box */
export const roleModules = (role: AnyRole): string[] => {
  if (role === "smc_member") return ["my-day"];
  if (role.startsWith("creator")) return ["creator"];
  return nav.flatMap((g) => g.items).filter((i) => !i.optIn && navShows(i, role as Role)).map((i) => i.key).concat("kiosk");
};

/** GUARANTEE: an Admin opens everything. Anyone else gets their own list, then their role's saved default, then the role rules. */
export const opensModule = (u: Pick<User, "role" | "duties" | "granted" | "modules">, defaults: AdminData["defaults"], item: NavEntry) => {
  const own = u.role === "admin" ? undefined : u.modules ?? defaults[u.role];
  return own ? own.includes(item.key) : navShows(item, u.role, u.duties, u.granted);
};
export const mailOf = (u: Pick<User, "name" | "email">) => u.email ?? `${u.name.toLowerCase().replace(/ /g, ".")}@riverside.example`;

/* ── Editable lists ────────────────────────────────────────────────────── */
export interface ListField { key: string; label: string; type?: "text" | "number" | "switch" | "color" | "icon" | "area"; need?: boolean }
export interface ListRow { id: number; state: "active" | "disabled" | "archived"; used: number; added: string; by: string; values: Record<string, string | number | boolean> }
export interface LookupList { key: string; label: string; fields: ListField[]; rows: ListRow[] }
const icons = { key: "icon", label: "Icon", type: "icon" as const }, name = { key: "name", label: "Name", need: true }, slug = { key: "code", label: "Code" };
export const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const iconChoices = ["◆", "◉", "▣", "▶", "✂", "✈", "♪", "◈", "☎", "✍", "⛁", "◎", "★", "✱", "❐", "▤"];
const lists = (today: string): LookupList[] => {
  const make = (key: string, label: string, fields: ListField[], rows: Record<string, string | number | boolean>[], used: (i: number) => number): LookupList => ({ key, label, fields, rows: rows.map((values, i) => ({ id: i + 1, state: "active", used: used(i), added: addDays(today, -400 + i * 9), by: "Meera Kapoor", values })) });
  return [
    make("project_types", "Project types", [name, slug, icons, { key: "color", label: "Colour", type: "color" }], projectTypes.map((t) => ({ name: t.name, code: slugOf(t.name), icon: t.icon, color: t.color ?? "var(--cat-1)" })), (i) => 11 - i),
    make("deliverable_types", "Deliverable types", [name, icons, { key: "weight", label: "Weight", type: "number" }, { key: "unit", label: "Counted in" }, { key: "due", label: "Due after (days)", type: "number" }, { key: "exempt", label: "No review needed", type: "switch" }], deliverableTypes.map((t) => ({ name: t.name, icon: t.icon, weight: t.weight, unit: t.unit, due: t.due, exempt: t.exempt })), (i) => (i * 5) % 9),
    make("project_templates", "Project templates", [name, { key: "type", label: "Project type" }, { key: "parts", label: "Starts with", type: "area" }], Object.entries(templates).map(([t, list]) => ({ name: `${projectTypes[Number(t) - 1].name} pack`, type: projectTypes[Number(t) - 1].name, parts: list.map((x) => x[1]).join(", ") })), () => 0),
    make("task_categories", "Task categories", [name, icons], taskCategories.map((t) => ({ name: t.name, icon: t.icon })), (i) => 40 - i * 3),
    make("work_types", "Shoot types", [name, icons], workTypes.map((t) => ({ name: t.name, icon: t.icon })), (i) => 6 - (i % 6)),
    make("academic_units", "Academic units", [name, slug], units.map((u) => ({ name: u.name, code: slugOf(u.name) })), (i) => 5 - (i % 5)),
    make("equipment_categories", "Equipment categories", [name, icons, { key: "pooled", label: "Counted as a pool", type: "switch" }], equipCategories.map((c) => ({ name: c.name, icon: c.icon, pooled: c.pooled })), (i) => 4 - (i % 4)),
    make("leave_types", "Leave types", [name, { key: "days", label: "Days a year", type: "number" }], leaveTypes.map((t, i) => ({ name: t.name, days: [12, 10, 0, 15, 0][i] })), (i) => 3 - (i % 3)),
  ];
};
export const usesOf = (r: ListRow) => r.used;

/* ── WhatsApp ──────────────────────────────────────────────────────────── */
export const waEvents = { work_assigned: "Work assigned", project_to_lead: "New project for a team", work_moved: "Work given to someone else", dates_changed: "Dates or venue changed", test: "Test message" };
export const waForms = { new_project: "New project", add_work: "Add work", reassign: "Reassign", change_dates: "Change dates" };
export const waStates = { queued: ["Waiting", "info"], sent: ["Sent", "success"], delivered: ["Delivered", "success"], read: ["Read", "success"], failed: ["Failed", "danger"], not_sent: ["Not sent", "warn"] } as const;
export const waResults = { done: ["Done", "success"], refused: ["Not accepted", "warn"], failed: ["Check in Nerve", "danger"] } as const;
export interface WaMessage { id: number; to: number; event: keyof typeof waEvents; project: number | null; on: string; status: keyof typeof waStates; text: string; error?: string }
export interface WaForm { id: number; from: number; kind: keyof typeof waForms; project: number | null; about: string; on: string; status: keyof typeof waResults; reply: string }
export interface Wa { on: boolean; key: { hint: string; made: string; by: string } | null; url: string; messages: WaMessage[]; forms: WaForm[]; phones: Record<number, string> }
/** Only a full ten-digit number can be messaged */
export const waUsable = (phone = "") => /^(?:91|0)?\d{10}$/.test(phone.replace(/\D/g, ""));

export interface AdminData {
  settings: { department: string; year: string; prefix: string; days: string; window: number; sample: number; backfill: string; on: Record<string, boolean> };
  lists: LookupList[];
  wa: Wa;
  /** Saved module defaults by role. A role that is not here follows its role rules. */
  defaults: Partial<Record<AnyRole, string[]>>;
  next: number;
}
export const switches = { review: true, approval: true, progress: true, sso: true, links: true, folders: false, ics: true, email: true };

export function seedAdmin(today: string): AdminData {
  const at = (n: number) => addDays(today, n), t = (n: number, time: string) => `${at(n)}T${time}`;
  const y = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) < 7 ? 1 : 0);
  const message = (id: number, to: number, event: WaMessage["event"], project: number | null, on: string, status: WaMessage["status"], text: string, error?: string): WaMessage => ({ id, to, event, project, on, status, text, error });
  return {
    settings: { department: "Media Crew", year: `${y}-${String(y + 1).slice(2)}`, prefix: "MC", days: "Monday to Saturday", window: 48, sample: 10, backfill: "Until 23:59 the next day", on: { ...switches } },
    lists: lists(today),
    wa: {
      on: true, key: { hint: "7QX4", made: at(-40), by: "Meera Kapoor" }, url: "https://console.example/hooks/nerve",
      messages: [
        message(9, 14, "work_assigned", 5, t(0, "09:20"), "delivered", "*New work for you*\nStory Set, Admissions Countdown\nDue in 4 days. Open Nerve to see the brief."),
        message(8, 6, "dates_changed", 1, t(0, "08:55"), "read", "*Dates changed*\nWinter Convocation rehearsal now starts at 09:30."),
        message(7, 12, "work_assigned", 3, t(-1, "17:40"), "read", "*New work for you*\nGeology Field Tour, drone cover."),
        message(6, 9, "work_moved", 6, t(-1, "12:15"), "not_sent", "*Work moved to you*\nWinners Album, Annual Sports Week.", "No WhatsApp number is saved for this person."),
        message(5, 10, "project_to_lead", 5, t(-3, "10:05"), "read", "*New project for your team*\nAdmissions Countdown"),
        message(4, 5, "work_assigned", 4, t(-4, "11:30"), "delivered", "*New work for you*\nBrand Film, first assembly."),
        message(3, 16, "dates_changed", 9, t(-5, "16:45"), "failed", "*Dates changed*\nLeadership Summit moves to the new hall.", "The number did not answer after six tries."),
        message(2, 4, "test", null, t(-6, "15:00"), "read", "This is a test message from Nerve."),
      ],
      forms: [
        { id: 6, from: 2, kind: "add_work", project: 1, about: "", on: t(0, "09:18"), status: "done", reply: "Added *Stage Backup Recording* to Winter Convocation. Rohan has been told." },
        { id: 5, from: 3, kind: "reassign", project: 6, about: "", on: t(-1, "12:14"), status: "done", reply: "Winners Album now belongs to *Zoya Khan*." },
        { id: 4, from: 15, kind: "new_project", project: null, about: "Hostel Night, next Friday", on: t(-2, "18:02"), status: "refused", reply: "The end date is before the start date. Please check the dates and send the form again." },
        { id: 3, from: 10, kind: "new_project", project: 5, about: "", on: t(-3, "10:04"), status: "done", reply: "Created *Admissions Countdown*." },
        { id: 2, from: 2, kind: "change_dates", project: 9, about: "", on: t(-5, "16:44"), status: "done", reply: "Leadership Summit Coverage has its new dates." },
      ],
      phones: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 1, i === 8 ? "" : i === 12 ? "00000 12" : `+91 00000 2${String(i + 1).padStart(4, "0")}`])),
    },
    defaults: {}, next: 1000,
  };
}
/** GUARANTEE: a record something still uses can only be archived, never deleted. */
export const dropRow = (a: AdminData, key: string, id: number): AdminData => ({ ...a, lists: a.lists.map((l) => (l.key === key ? { ...l, rows: l.rows.filter((r) => r.id !== id || r.used > 0) } : l)) });
export const setRow = (a: AdminData, key: string, ids: number[], state: ListRow["state"]): AdminData => ({ ...a, lists: a.lists.map((l) => (l.key === key ? { ...l, rows: l.rows.map((r) => (ids.includes(r.id) ? { ...r, state } : r)) } : l)) });
export const saveRow = (a: AdminData, key: string, values: ListRow["values"], by: string, today: string, id?: number): AdminData => ({
  ...a, next: a.next + 1,
  lists: a.lists.map((l) => (l.key !== key ? l : { ...l, rows: id ? l.rows.map((r) => (r.id === id ? { ...r, values } : r)) : [...l.rows, { id: a.next, state: "active", used: 0, added: today, by, values }] })),
});
