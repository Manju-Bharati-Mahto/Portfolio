import { z } from "zod";
import type { CxData } from "../../store";
import type { ExportFile, ExportSchedule, ExportTemplate } from "../../slices/reports";
import { ticketLink } from "../inbox/links";
import { messagesByTicket } from "../reports/data";
import { hoursCfg } from "../reports/sources";
import { EXPORT_COLUMNS, periodRange, toCsv, type Period } from "./export-defs";
import { hms, replyTats, tat } from "./reports-math";

/** Download centre: export templates, ticket and message files with HH:MM:SS times, and scheduled exports. */
export type Template = ExportTemplate;
export type Schedule = ExportSchedule & { template: string };

export const templateInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  source: z.enum(["tickets", "messages"]),
  basis: z.enum(["calendar", "business"]).default("calendar"),
  columns: z.array(z.object({ key: z.string().min(1).max(80), label: z.string().trim().min(1).max(80) })).min(1, "Pick at least one column").max(80),
});
export const scheduleInput = z.object({
  template_id: z.string().min(1),
  period: z.enum(["yesterday", "7", "30", "31", "month"]),
  cadence: z.enum(["daily", "weekly", "monthly"]),
  recipients: z.array(z.string().trim().email("Enter valid email addresses")).min(1, "Add at least one recipient").max(20),
});

/** The built-in quick report. It cannot be changed or deleted. */
export const QUICK_REPORT: Template = {
  id: "quick", name: "Quick report", source: "tickets", basis: "calendar", builtin: true,
  columns: ["number", "subject", "link", "status", "priority", "channel", "agent", "contact", "created_at", "first_response_at", "resolved_at", "frt", "resolution_tat", "fr_breached", "res_breached", "csat"]
    .map((key) => ({ key, label: EXPORT_COLUMNS.tickets.find((c) => c.key === key)!.label })),
};
export const listTemplates = (d: CxData): Template[] => [QUICK_REPORT, ...d.reports.templates];
export const listSchedules = (d: CxData): Schedule[] => d.reports.schedules.map((s) => ({ ...s, template: listTemplates(d).find((t) => t.id === s.template_id)?.name ?? "Deleted template" }));
export const listFiles = (d: CxData) => d.reports.files.map((f) => ({ id: f.id, name: f.name, rows: f.rows, created_at: f.created_at, schedule_id: f.schedule_id, creator: d.agents.find((a) => a.id === f.created_by)?.name ?? null, bytes: f.csv.length }));
export const fieldColumns = (d: CxData) => d.settings.fields.filter((f) => f.scope === "ticket" && !f.hidden && !f.encrypted).map((f) => ({ key: `field:${f.key}`, label: f.label }));

const iso = (v: string | null) => (v ? v.replace("T", " ").slice(0, 19) : "");
const breached = (due: string, done: string | null, now: number) => (done ? (done > due ? "yes" : "no") : now > Date.parse(due) ? "yes" : "pending");
/** Every export has a Link column. Older templates saved without one get it at the end. */
const withLink = (cols: Template["columns"]) => (cols.some((c) => c.key === "link") ? cols : [...cols, { key: "link", label: "Link" }]);

/** The rows of an export: tickets by when they were created, messages by when they were sent. */
export function buildExport(d: CxData, tpl: Pick<Template, "source" | "columns" | "basis">, from: Date, to: Date) {
  const cfg = tpl.basis === "business" ? hoursCfg(d) : null;
  const now = Date.now();
  const columns = withLink(tpl.columns);
  const inside = (at: string) => Date.parse(at) >= from.getTime() && Date.parse(at) < to.getTime();
  const agents = new Map(d.agents.map((a) => [a.id, a.name]));
  const threads = messagesByTicket(d);
  const firstBody = (id: string) => (threads.get(id) ?? []).find((m) => m.direction === "in")?.body ?? null;
  const header = columns.map((c) => c.label);
  if (tpl.source === "tickets") {
    const contacts = new Map(d.contacts.map((c) => [c.id, c]));
    const rows = d.tickets.filter((t) => inside(t.created_at)).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((t) => {
      const contact = contacts.get(t.contact_id);
      const cells: Record<string, string | number> = {
        number: t.number, subject: t.subject, status: t.status, priority: t.priority, channel: t.channel_kind, agent: (t.assignee_id && agents.get(t.assignee_id)) || "", team: t.team ?? "", contact: contact?.name ?? "", contact_email: contact?.email ?? "",
        tags: t.tags.join("; "), sentiment: t.sentiment, intent: t.intent, language: t.language, created_at: iso(t.created_at), first_response_at: iso(t.first_response_at), resolved_at: iso(t.resolved_at), updated_at: iso(t.updated_at),
        frt: hms(tat(t.created_at, t.first_response_at, tpl.basis, cfg)), resolution_tat: hms(tat(t.created_at, t.resolved_at, tpl.basis, cfg)), fr_due: iso(t.first_response_due), res_due: iso(t.resolution_due),
        fr_breached: breached(t.first_response_due, t.first_response_at, now), res_breached: breached(t.resolution_due, t.resolved_at, now), csat: t.csat ?? "", messages: (threads.get(t.id) ?? []).filter((m) => m.direction !== "note").length,
        link: ticketLink({ threadKey: t.external_thread_id, mentionUrl: t.mention_url, firstBody: firstBody(t.id), ticketId: t.id, brand: d.brand.id }),
      };
      return columns.map((c) => {
        if (!c.key.startsWith("field:")) return cells[c.key] ?? "";
        const v = t.values[c.key.slice(6)];
        return v == null ? "" : Array.isArray(v) ? v.join("; ") : String(v);
      });
    });
    return { header, rows };
  }
  const tickets = new Map(d.tickets.map((t) => [t.id, t]));
  const msgs = d.messages.filter((m) => inside(m.created_at) && tickets.has(m.ticket_id)).sort((a, b) => tickets.get(a.ticket_id)!.number - tickets.get(b.ticket_id)!.number || a.created_at.localeCompare(b.created_at));
  // Passing the message's own id as the author ties each reply time back to its message
  const replyAt = new Map(replyTats(msgs.map((m) => ({ ticket_id: m.ticket_id, direction: m.direction, created_at: m.created_at, author: m.id })), tpl.basis, cfg).map((r) => [r.agent, r.seconds]));
  return {
    header,
    rows: msgs.map((m) => {
      const t = tickets.get(m.ticket_id)!;
      const cells: Record<string, string | number> = {
        number: t.number, subject: t.subject, channel: t.channel_kind, direction: m.direction === "in" ? "customer" : m.direction === "out" ? "agent" : "note", author: (m.author_user_id && agents.get(m.author_user_id)) || m.author_name, body: m.body.slice(0, 5000),
        created_at: iso(m.created_at), delivery: m.direction === "in" ? "received" : m.direction === "out" ? "sent" : "internal", reply_tat: hms(replyAt.get(m.id)),
        link: ticketLink({ threadKey: t.external_thread_id, mentionUrl: t.mention_url, firstBody: firstBody(t.id), ticketId: t.id, brand: d.brand.id }),
      };
      return columns.map((c) => cells[c.key] ?? "");
    }),
  };
}

/** Runs a template for a period and gives the finished file. */
export function makeFile(d: CxData, templateId: string, period: Period, id: string, at: Date): ExportFile | null {
  const tpl = listTemplates(d).find((t) => t.id === templateId);
  if (!tpl) return null;
  const { from, to, label } = periodRange(period, at);
  const { header, rows } = buildExport(d, tpl, from, to);
  return { id, name: `${tpl.name} - ${label}.csv`, rows: rows.length, csv: toCsv([header, ...rows]), created_at: at.toISOString(), created_by: d.me, schedule_id: null };
}

/** The next run: tomorrow at 06:00 UTC, next Monday, or the 1st of next month. */
export function nextRun(cadence: Schedule["cadence"], from = new Date()) {
  if (cadence === "monthly") return new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1, 6));
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1, 6));
  if (cadence === "weekly") while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}
