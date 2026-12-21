/** What the bell tells each person, worked out from the records. */
import { daysBetween, iso, niceDay } from "./dates.ts";
import { dayReport, isAdmin, leaveEnd, nameOf, projectsFor, reportHours, submitters } from "./nerve-dept-branding.ts";
import { MONTHS, type BoardStatus, type BrandingData, type Person } from "./nerve-dept-branding-types.ts";

export interface Notice { id: string; title: string; body: string; type: "warning" | "info" | "success"; to: string }
const RANK = { warning: 0, info: 1, success: 2 };
const sorted = (list: Notice[]) => list.sort((a, b) => RANK[a.type] - RANK[b.type]);
const s = (n: number) => (n === 1 ? "" : "s");
const DAY = 86_400_000;
const weekday = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });

export function adminNotices(d: BrandingData, me: Person, now: Date): Notice[] {
  const today = iso(now), out: Notice[] = [], boss = isAdmin(me), projects = projectsFor(d, me);
  if (boss) for (const l of d.leaves.filter((x) => x.status === "pending")) {
    const end = leaveEnd(l);
    out.push({ id: `leave-${l.id}-${l.created_at}`, title: `Leave request: ${nameOf(d, l.user_id)}`, body: `${niceDay(l.leave_date)}${end > l.leave_date ? ` to ${niceDay(end)}` : ""}${l.reason ? ` · ${l.reason}` : ""}`, type: "warning", to: "/branding/leaves" });
  }
  const late = projects.filter((p) => p.status !== "completed" && p.deadline && p.deadline < today);
  if (late.length) out.push({ id: `overdue-${today}`, title: `${late.length} project${s(late.length)} overdue`, body: `${late.slice(0, 2).map((p) => p.name).join(", ")}${late.length > 2 ? ` and ${late.length - 2} more` : ""}`, type: "warning", to: "/branding/team" });
  for (const p of projects.filter((x) => x.board_status === "review" && x.board_moved_at && x.board_moved_by !== me.id && now.getTime() - Date.parse(x.board_moved_at) <= 7 * DAY).sort((a, b) => Date.parse(b.board_moved_at!) - Date.parse(a.board_moved_at!)).slice(0, 5))
    out.push({ id: `review-${p.id}-${iso(new Date(p.board_moved_at!))}`, title: `Waiting for approval: ${p.name}`, body: `Finished by ${nameOf(d, p.board_moved_by)}`, type: "info", to: "/branding/team" });
  if (boss) {
    const missing = now.getDay() === 0 ? 0 : submitters(d).filter((u) => !dayReport(d, u.id, today)?.is_locked).length;
    if (missing) out.push({ id: `unfiled-${today}`, title: `${missing} team member${s(missing)} yet to file today`, body: "See who has not submitted a report", type: "info", to: "/branding/dashboard" });
    if (now.getDate() >= 20) out.push({ id: `kra-${today.slice(0, 7)}`, title: "KRA appraisal window open", body: `Publish ${MONTHS[now.getMonth()]} ${now.getFullYear()} scores`, type: "info", to: "/branding/kra" });
  }
  return sorted(out);
}

const MOVED: Record<BoardStatus, [string, string, Notice["type"]]> = {
  notstarted: ["Moved back to Not started", "Your card was put back in the queue", "info"],
  inprogress: ["Moved to In progress", "Your card is now being worked on", "info"],
  review: ["Sent for review", "Your card is in the review column", "info"],
  changes: ["Changes requested", "Revise the work and send it again", "warning"],
  approved: ["Approved", "Your card was approved", "success"],
  delivered: ["Delivered", "Your card was marked delivered", "success"],
};
function since(at: string, now: Date) {
  const mins = Math.max(0, Math.round((now.getTime() - Date.parse(at)) / 60000));
  return mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} hr ago` : niceDay(iso(new Date(at)));
}
export function memberNotices(d: BrandingData, me: Person, now: Date): Notice[] {
  const today = iso(now), out: Notice[] = [], reports = "/branding/user?tab=daily-reports";
  const within = (at: string | null | undefined) => !!at && now.getTime() - Date.parse(at) <= 7 * DAY;
  const all = d.projects.filter((p) => p.assigned_user_ids.includes(me.id));
  const open = all.filter((p) => p.status !== "completed" && p.assignments.some((a) => a.user_id === me.id && a.status !== "completed"));
  const todayRows = new Set(dayReport(d, me.id, today)?.rows.map((r) => r.id));
  for (const l of d.leaves.filter((x) => x.user_id === me.id && x.status !== "pending" && within(x.reviewed_at)))
    out.push({ id: `leave-${l.id}-${l.status}`, title: `Leave ${l.status}: ${niceDay(l.leave_date)}`, body: `${l.reason}${l.transfer_date ? ` · transfer day ${niceDay(l.transfer_date)}` : ""} · by ${nameOf(d, l.reviewed_by)}`, type: l.status === "approved" ? "success" : "warning", to: reports });
  for (const c of d.comments.filter((x) => todayRows.has(x.row_id) && x.author_id !== me.id).slice(-3)) out.push({ id: `comment-${c.id}`, title: `Feedback from ${c.author_name}`, body: c.body, type: "info", to: reports });
  for (const p of all.filter((x) => within(x.board_moved_at) && x.board_moved_by !== me.id).sort((a, b) => Date.parse(b.board_moved_at!) - Date.parse(a.board_moved_at!)).slice(0, 5)) {
    const [title, body, type] = MOVED[p.board_status];
    out.push({ id: `moved-${p.id}-${p.board_status}-${p.board_moved_at}`, title: `${title}: ${p.name}`, body: `${body} · by ${nameOf(d, p.board_moved_by)} · ${since(p.board_moved_at!, now)}`, type, to: reports });
  }
  for (const p of open) {
    if (p.deadline) {
      const days = daysBetween(today, p.deadline), when = niceDay(p.deadline);
      if (days < 0) out.push({ id: `late-${p.id}-${p.deadline}`, title: `Overdue: ${p.name}`, body: `Was due ${when}`, type: "warning", to: reports });
      else if (days <= 7) out.push({ id: `due-${p.id}-${p.deadline}`, title: `Deadline approaching: ${p.name}`, body: days === 0 ? `Due today, ${when}` : `Due in ${days} day${s(days)} · ${when}`, type: "warning", to: reports });
    }
    const added = p.assignments.find((a) => a.user_id === me.id)?.assigned_at ?? p.created_at;
    if (within(added) && p.created_by !== me.id) out.push({ id: `new-${p.id}`, title: "New project assigned", body: `${p.name} · from ${nameOf(d, p.created_by)}`, type: "info", to: reports });
  }
  for (const p of all) {
    const mine = p.assignments.find((a) => a.user_id === me.id);
    if (mine?.status !== "completed" || !within(mine.completed_at) || p.status === "completed") continue;
    const waiting = p.assignments.filter((a) => a.status !== "completed").length;
    out.push({ id: `mydone-${p.id}`, title: `You completed: ${p.name}`, body: `Waiting on ${waiting} other ${waiting === 1 ? "assignee" : "assignees"}`, type: "success", to: reports });
  }
  const filed = d.reports.filter((r) => r.user_id === me.id && r.is_locked && r.report_date < today && within(`${r.report_date}T23:59:00`)).slice(-2).reverse();
  for (const r of filed) out.push({ id: `filed-${r.id}`, title: "Report submitted", body: `${weekday(r.report_date)} · ${Math.round(reportHours(r) * 10) / 10} hr logged`, type: "success", to: reports });
  const done = dayReport(d, me.id, today)?.is_locked;
  out.push({ id: `report-${today}-${done ? "filed" : "open"}`, title: done ? "Today's report is filed" : "Today's report", body: `${done ? "Submitted" : "Submit your daily report"} for ${weekday(today)}`, type: done ? "success" : "warning", to: reports });
  const month = now.getMonth() + 1, year = now.getFullYear();
  if (now.getDate() >= 20 && !d.self.some((x) => x.user_id === me.id && x.month === month && x.year === year)) out.push({ id: `appraisal-${today.slice(0, 7)}`, title: "Self-appraisal window open", body: `Submit your KRA appraisal for ${MONTHS[month - 1]}`, type: "info", to: "/branding/user?tab=self-appraisal" });
  for (const x of d.scores.filter((y) => y.user_id === me.id && y.is_final_pushed && within(y.pushed_at))) out.push({ id: `kra-${x.id}`, title: "Your KRA report is ready", body: `${MONTHS[x.month - 1]} ${x.year} scores were published`, type: "success", to: "/branding/user?tab=self-appraisal" });
  return sorted(out);
}
