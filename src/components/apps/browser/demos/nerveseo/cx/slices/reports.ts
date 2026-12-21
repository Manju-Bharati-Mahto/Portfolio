import type { CxCore } from "@/lib/demos/nerveseo-cx";
import type { ExportColumn, ExportSource, Period } from "../model/insights/export-defs";
import { TEMPLATES, type DashboardFilters, type Widget } from "../model/insights/widget-defs";

export interface Dashboard {
  id: string; name: string; description: string; widgets: Widget[]; shared: boolean; created_by: string; created_at: string; updated_at: string; theme: string; filters: DashboardFilters;
}
export interface ExportTemplate { id: string; name: string; source: ExportSource; columns: ExportColumn[]; basis: "calendar" | "business"; builtin?: boolean }
export interface ExportSchedule { id: string; template_id: string; period: Period; cadence: "daily" | "weekly" | "monthly"; recipients: string[]; enabled: boolean; next_run_at: string; last_run_at: string | null; last_status: string | null }
export interface ExportFile { id: string; name: string; rows: number; created_at: string; created_by: string; csv: string; schedule_id: string | null }
export interface NpsAnswer { id: string; contact: string; score: number; comment: string; agent_id: string; created_at: string }
export interface AgentLog { id: string; user_id: string; status: string; started_at: string; ended_at: string | null }
export interface OwnedProfile {
  handle: string; followers: number; gained: number[]; views: number; posts: number;
  recent: { id: string; title: string; at: string; views: number; likes: number; comments: number; shares: number }[];
}

/** Dashboards and downloads, plus the few report numbers that no ticket, message or mention can give. */
export interface ReportsSlice {
  dashboards: Dashboard[];
  shares: { token: string; dashboard_id: string; created_at: string }[];
  templates: ExportTemplate[];
  schedules: ExportSchedule[];
  files: ExportFile[];
  nps: NpsAnswer[];
  /** Who was available, at lunch or in training, for the queuing report */
  agentLog: AgentLog[];
  owned: Record<"x" | "instagram", OwnedProfile>;
}

const DAY = 86_400_000;
const NPS: [string, number, string][] = [
  ["Aanya Kulkarni", 10, "Every question was answered the same day."], ["Rohan Bhatt", 9, "The campus tour made the choice easy."], ["Meher Gill", 6, "Fee desk took a week to reply."],
  ["Ishita Rao", 8, ""], ["Kabir Anand", 10, "My teachers really care."], ["Tara Nambiar", 9, ""], ["Vivaan Joshi", 3, "The hostel water problem keeps coming back."], ["Zoya Ansari", 7, "Good labs, slow Wi-Fi."],
  ["Aditya Menon", 10, "Placed in my final year. Thank you!"], ["Pooja Solanki", 9, ""], ["Harsh Vora", 5, "The bus is late too often."], ["Ritika Sinha", 8, ""], ["Samar Khanna", 10, ""], ["Neel Parekh", 9, "Clear answers about scholarships."],
];
const POSTS: [string, number][] = [
  ["Robotics showcase: the winning arm, up close", 2], ["Open house this Saturday. Two tours, 10 am and 2 pm", 5], ["Placement week, day 1", 9], ["Meet the first-year design studio", 13], ["Dance team takes the state round", 18], ["Scholarship forms are open", 24],
];

export function seedReports(core: CxCore, now: number): ReportsSlice {
  const at = (days: number, hours = 0) => new Date(now - days * DAY - hours * 3_600_000).toISOString();
  const staff = core.agents.filter((a) => a.role !== "viewer");
  const board = (id: string, name: string, description: string, template: string, range: number, by: string, days: number, more: Partial<Dashboard> = {}): Dashboard => ({
    id, name, description, shared: true, created_by: by, created_at: at(days + 20), updated_at: at(days), theme: "default", filters: {},
    widgets: TEMPLATES.find((t) => t.id === template)!.widgets.map((w, i) => ({ ...w, range, id: `${id}-w${i + 1}` })), ...more,
  });
  const agentLog: AgentLog[] = [];
  const clock = (dayStart: number, minutes: number) => dayStart + minutes * 60_000;
  for (let day = 20; day >= 0; day--) {
    const start = Math.floor((now + 330 * 60_000) / DAY) * DAY - day * DAY - 330 * 60_000;
    if (new Date(start + DAY / 2).getUTCDay() === 0) continue;
    staff.forEach((a, n) => {
      const shift = (day * 7 + n * 11) % 25;
      const steps: [string, number][] = [["Available", 9 * 60 + shift], ["Lunch", 13 * 60 + shift], ["Available", 13 * 60 + 32 + shift + ((day + n) % 4) * 9], ...((day + n) % 5 === 0 ? ([["Training", 16 * 60], ["Available", 16 * 60 + 45]] as [string, number][]) : []), ["Offline", 18 * 60 + shift]];
      steps.forEach(([status, minute], i) => {
        const from = clock(start, minute);
        if (from > now) return;
        const next = steps[i + 1] ? clock(start, steps[i + 1][1]) : start + DAY + 9 * 3_600_000;
        agentLog.push({ id: `sl-${day}-${n}-${i}`, user_id: a.id, status, started_at: new Date(from).toISOString(), ended_at: next < now ? new Date(next).toISOString() : null });
      });
    });
  }
  const recent = (k: number) => POSTS.map(([title, days], i) => ({ id: `rp-${k}-${i}`, title, at: at(days, 3), views: Math.round(k * (9200 - i * 870)), likes: Math.round(k * (640 - i * 61)), comments: Math.round(k * (58 - i * 6)), shares: Math.round(k * (41 - i * 5)) }));
  return {
    dashboards: [
      board("d-1", "Weekly CX overview", "Volume, reply times and SLA for the Monday meeting.", "support", 30, "u-arjun", 1),
      board("d-2", "Voice of students", "What people say about Riverside, week by week.", "voice", 30, "u-sana", 3, { theme: "ocean" }),
    ],
    shares: [],
    templates: [
      { id: "tpl-1", name: "Daily agent dump", source: "tickets", basis: "business", columns: [{ key: "number", label: "Ticket" }, { key: "subject", label: "Subject" }, { key: "agent", label: "Agent" }, { key: "status", label: "Status" }, { key: "frt", label: "First reply (HH:MM:SS)" }] },
    ],
    schedules: [{ id: "sch-1", template_id: "tpl-1", period: "yesterday", cadence: "weekly", recipients: ["cx-leads@riverside.demo"], enabled: true, next_run_at: at(-3), last_run_at: at(4), last_status: "Saved in Recent files (demo: nothing was emailed)" }],
    files: [],
    nps: NPS.map(([contact, score, comment], i) => ({ id: `nps-${i + 1}`, contact, score, comment, agent_id: staff[(i * 2) % staff.length].id, created_at: at(0.6 + i * 2.1) })),
    agentLog,
    owned: {
      x: { handle: "@riverside_univ", followers: 18_420, gained: Array.from({ length: 30 }, (_, i) => 9 + ((i * 13) % 17)), views: 214_300, posts: 2_316, recent: recent(0.7) },
      instagram: { handle: "@riversideuniversity", followers: 64_850, gained: Array.from({ length: 30 }, (_, i) => 38 + ((i * 29) % 61)), views: 902_700, posts: 1_184, recent: recent(2.6) },
    },
  };
}
