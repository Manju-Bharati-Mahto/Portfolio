import { AppError, get, newId, nowIso, run } from "../../data/common";
import { editReports } from "../../data/reports";
import { dashboardInput, listDashboards, normalizeWidget, runWidget, type DashboardPatch } from "../../model/insights/dashboards";
import { readChart } from "../../model/insights/reading";
import { GROUP_LABELS, metricDef, rangeLabel, TEMPLATES, type BaseGroupBy, type Widget } from "../../model/insights/widget-defs";
import { parsed } from "../reports/actions";

const find = (id: string) => {
  const found = listDashboards(get()).find((x) => x.id === id);
  if (!found) throw new AppError("Dashboard not found.");
  return found;
};

export const createDashboardAction = (input: { name: string; description: string; shared: boolean; template: string }) =>
  run(() => {
    const { name, description, shared } = parsed(dashboardInput, { name: input.name, description: input.description, shared: input.shared });
    const widgets = (TEMPLATES.find((x) => x.id === input.template) ?? TEMPLATES[0]).widgets.map((w) => normalizeWidget({ ...w, id: newId() }));
    const [id, now] = [newId(), nowIso()];
    editReports((r, d) => ({ dashboards: [{ id, name, description, shared, widgets, theme: "default", filters: {}, created_by: d.me, created_at: now, updated_at: now }, ...r.dashboards] }));
    return { id };
  });

export const updateDashboardAction = (id: string, patch: DashboardPatch) =>
  run(() => {
    const next = { ...find(id), ...patch };
    const { name, description } = parsed(dashboardInput, { name: next.name, description: next.description, shared: next.shared, widgets: next.widgets, theme: next.theme, filters: next.filters });
    editReports((r) => ({ dashboards: r.dashboards.map((x) => (x.id === id ? { ...next, name, description, widgets: next.widgets.map(normalizeWidget), updated_at: nowIso() } : x)) }));
  });

export const deleteDashboardAction = (id: string) =>
  run(() => {
    find(id);
    editReports((r) => ({ dashboards: r.dashboards.filter((x) => x.id !== id), shares: r.shares.filter((s) => s.dashboard_id !== id) }));
  });

/** Runs a widget that is still being built. */
export const previewWidgetAction = (widget: Widget, dashboardId: string) =>
  run(() => {
    const w = normalizeWidget(widget);
    return { widget: w, result: runWidget(get(), w, find(dashboardId).filters) };
  });

export const createShareAction = (dashboardId: string) =>
  run(() => {
    find(dashboardId);
    editReports((r) => ({ shares: [{ token: Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 10)).join(""), dashboard_id: dashboardId, created_at: nowIso() }, ...r.shares] }));
  });
export const revokeShareAction = (token: string) => run(() => editReports((r) => ({ shares: r.shares.filter((s) => s.token !== token) })));

export const widgetInsightAction = (dashboardId: string, widgetId: string) =>
  run(() => {
    const board = find(dashboardId);
    const w = board.widgets.find((x) => x.id === widgetId);
    if (!w) throw new AppError("Widget not found.");
    const r = runWidget(get(), w, board.filters);
    const def = metricDef(w);
    const by = w.groupBy === "none" ? "" : ` by ${(GROUP_LABELS[w.groupBy as BaseGroupBy] ?? w.groupBy.replace("field:", "")).toLowerCase()}`;
    return { text: readChart({ title: w.title, metric: `${def?.label ?? w.metric}${by}${def?.format === "hours" ? " (in hours)" : ""}`, range: rangeLabel(w), rows: r.rows, total: r.total, previous: r.previous }) };
  });
