import type { z } from "zod";
import type { Period } from "../../model/insights/export-defs";
import { listTemplates, makeFile, nextRun, scheduleInput, templateInput } from "../../model/insights/exports";
import { readChart, type Plotted } from "../../model/insights/reading";
import { drillExport } from "../../model/reports/drill";
import type { DrillSpec, Refine } from "../../model/reports/model";
import { AppError, edit, get, logged, newId, nowIso, run } from "../../data/common";
import { deleteComment, editReports, ticketFromMention } from "../../data/reports";

/** What the report pages can do. Everything happens in the demo's own memory. */

export function parsed<T extends z.ZodType>(schema: T, input: z.input<T>): z.output<T> {
  const r = schema.safeParse(input);
  if (!r.success) throw new AppError(r.error.issues[0]?.message ?? "Check the form.");
  return r.data;
}

export const exportNowAction = (templateId: string, period: Period) =>
  run(() => {
    const file = makeFile(get(), templateId, period, newId(), new Date());
    if (!file) throw new AppError("Template not found.");
    edit((d) => logged({ ...d, reports: { ...d.reports, files: [file, ...d.reports.files].slice(0, 60) } }, "Reports", "Downloaded a report", file.name));
    return { name: file.name, rows: file.rows, csv: file.csv };
  });
export const downloadFileAction = (id: string) =>
  run(() => {
    const f = get().reports.files.find((x) => x.id === id);
    if (!f) throw new AppError("File not found.");
    return { name: f.name, csv: f.csv };
  });

export const saveTemplateAction = (input: z.input<typeof templateInput>, id?: string) =>
  run(() => {
    const t = parsed(templateInput, input);
    const tid = id || newId();
    editReports((r) => ({ templates: id ? r.templates.map((x) => (x.id === id ? { ...x, ...t } : x)) : [...r.templates, { ...t, id: tid }] }));
    return { id: tid };
  });
export const deleteTemplateAction = (id: string) => run(() => editReports((r) => ({ templates: r.templates.filter((t) => t.id !== id), schedules: r.schedules.filter((s) => s.template_id !== id) })));

export const saveScheduleAction = (input: z.input<typeof scheduleInput>) =>
  run(() => {
    const s = parsed(scheduleInput, input);
    if (!listTemplates(get()).some((t) => t.id === s.template_id && !t.builtin)) throw new AppError("Save the quick report as a template first, then schedule it.");
    editReports((r) => ({ schedules: [...r.schedules, { ...s, id: newId(), enabled: true, next_run_at: nextRun(s.cadence).toISOString(), last_run_at: null, last_status: null }] }));
  });
export const scheduleFlagAction = (id: string, action: "pause" | "resume" | "delete") =>
  run(() => editReports((r) => ({ schedules: action === "delete" ? r.schedules.filter((s) => s.id !== id) : r.schedules.map((s) => (s.id === id ? { ...s, enabled: action === "resume" } : s)) })));
/** The real app runs a schedule at 06:00. Here it can be run by hand, and only makes the file. */
export const runScheduleAction = (id: string) =>
  run(() => {
    const s = get().reports.schedules.find((x) => x.id === id);
    const file = s && makeFile(get(), s.template_id, s.period, newId(), new Date());
    if (!s || !file) throw new AppError("This schedule's template was deleted.");
    editReports((r) => ({
      files: [{ ...file, schedule_id: id }, ...r.files].slice(0, 60),
      schedules: r.schedules.map((x) => (x.id === id ? { ...x, last_run_at: nowIso(), last_status: `Saved ${file.rows} rows (demo: nothing was emailed)` } : x)),
    }));
    return { rows: file.rows };
  });

export const drillExportAction = (spec: DrillSpec, format: "csv" | "xlsx", refine?: Refine) => run(() => drillExport(get(), spec, format, refine));
export const drillDeleteCommentAction = (ticketId: string) => run(() => deleteComment(ticketId));
export const createTicketAction = (mentionId: string) => run(() => ({ id: ticketFromMention(mentionId) }));
export const reportInsightAction = (chart: Plotted) => run(() => ({ text: readChart(chart) }));
