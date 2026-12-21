"use client";

import { useEffect, useState } from "react";
import { previewWidgetAction } from "../../pages/dashboards/actions";
import { Button } from "../../ui/button";
import { Dialog } from "../../ui/dialog";
import { Callout, Spinner } from "../../ui/feedback";
import { Field, Input, Select } from "../../ui/input";
import { CHART_LABELS, GROUP_LABELS, RANGE_OPTIONS, SOURCES, chartsFor, formatMetric, groupLabel, metricDef, type BaseGroupBy, type ChartType, type GroupBy, type Source, type Widget, type WidgetResult } from "../../model/insights/widget-defs";
import { FieldFilters, type Options } from "./field-filters";
import { WidgetView } from "./widget-view";

export function WidgetBuilder({ dashboardId, initial, options, isNew, onClose, onSave }: { dashboardId: string; initial: Widget; options: Options; isNew: boolean; onClose: () => void; onSave: (w: Widget, r: WidgetResult) => void }) {
  const [w, setW] = useState<Widget>(initial);
  const [titleTouched, setTitleTouched] = useState(!isNew);
  const [preview, setPreview] = useState<{ widget: Widget; result: WidgetResult } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const src = SOURCES[w.source];

  // Wait for a pause in typing, then work the widget out again
  useEffect(() => {
    const t = setTimeout(async () => {
      const r = await previewWidgetAction(w, dashboardId);
      setError(r.ok ? null : r.error);
      if (r.ok) setPreview(r.data);
    }, preview ? 200 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a changed widget needs a new preview
  }, [w, dashboardId]);

  const patch = (p: Partial<Widget>) => {
    const next = { ...w, ...p };
    const s = SOURCES[next.source];
    if (!s.metrics.some((m) => m.id === next.metric)) next.metric = s.metrics[0].id;
    const charts = chartsFor(next.source, next.metric);
    if (!charts.includes(next.chart)) next.chart = charts[0];
    if (next.chart === "kpi" || next.chart === "cloud") next.groupBy = "none";
    else if (next.chart === "stacked") next.groupBy = "agent";
    else if (next.chart === "line" || next.chart === "compare") next.groupBy = "date";
    else if (next.groupBy === "none" || !(s.groups.includes(next.groupBy) || (next.source === "tickets" && next.groupBy.startsWith("field:")))) next.groupBy = s.groups.find((g) => g !== "none" && g !== "date") ?? "date";
    next.filters = Object.fromEntries(Object.entries(next.filters).filter(([k]) => (s.filters as string[]).includes(k)));
    if (!titleTouched) next.title = `${s.metrics.find((m) => m.id === next.metric)?.label ?? "Value"}${next.groupBy !== "none" && next.groupBy !== "date" ? ` by ${groupLabel(next.groupBy, options.fields).split(" ")[0].toLowerCase()}` : ""}`;
    setW(next);
  };
  const filterField = (k: keyof Widget["filters"], label: string, choices: string[], free = false) => (
    <Field label={label} htmlFor={`wf-${k}`}>
      {free ? (
        <>
          <Input id={`wf-${k}`} list={`wf-${k}-list`} value={w.filters[k] ?? ""} placeholder="Any" onChange={(e) => patch({ filters: { ...w.filters, [k]: e.target.value || undefined } })} />
          <datalist id={`wf-${k}-list`}>
            {choices.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </>
      ) : (
        <Select id={`wf-${k}`} value={w.filters[k] ?? ""} onChange={(e) => patch({ filters: { ...w.filters, [k]: e.target.value || undefined } })}>
          <option value="">Any</option>
          {choices.map((c) => (
            <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
          ))}
        </Select>
      )}
    </Field>
  );
  const fieldGroups = w.source === "tickets" ? options.fields.map((f) => `field:${f.key}` as GroupBy) : [];
  const groupChoices: GroupBy[] = w.chart === "kpi" || w.chart === "cloud" ? ["none"] : w.chart === "line" || w.chart === "compare" ? ["date"] : w.chart === "stacked" ? ["agent"] : [...src.groups.filter((g) => g !== "none"), ...fieldGroups];
  const custom = !!(w.from && w.to);

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={isNew ? "Add widget" : "Edit widget"}
      description="Pick a data source, a metric and how to slice it. Everything is computed from records stored for this brand."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!preview || !!error || !w.title.trim()} onClick={() => preview && onSave({ ...preview.widget, title: w.title.trim() }, preview.result)}>
            {isNew ? "Add to dashboard" : "Save widget"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 clg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-3">
          <Field label="Title" htmlFor="w-title">
            <Input id="w-title" value={w.title} onChange={(e) => { setTitleTouched(true); setW({ ...w, title: e.target.value }); }} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data source" htmlFor="w-source">
              <Select id="w-source" value={w.source} onChange={(e) => patch({ source: e.target.value as Source })}>
                {Object.entries(SOURCES).map(([k, s]) => (
                  <option key={k} value={k}>{s.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Metric" htmlFor="w-metric">
              <Select id="w-metric" value={w.metric} onChange={(e) => patch({ metric: e.target.value })}>
                {src.metrics.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Chart" htmlFor="w-chart">
              <Select id="w-chart" value={w.chart} onChange={(e) => patch({ chart: e.target.value as ChartType })}>
                {chartsFor(w.source, w.metric).map((k) => (
                  <option key={k} value={k}>{CHART_LABELS[k]}</option>
                ))}
              </Select>
            </Field>
            <Field label="Group by" htmlFor="w-group">
              <Select id="w-group" value={w.groupBy} onChange={(e) => patch({ groupBy: e.target.value as GroupBy })} disabled={groupChoices.length < 2}>
                {groupChoices.map((g) => (
                  <option key={g} value={g}>{g.startsWith("field:") ? `Field: ${groupLabel(g, options.fields)}` : GROUP_LABELS[g as BaseGroupBy]}</option>
                ))}
              </Select>
            </Field>
            <Field label="Date range" htmlFor="w-range">
              <Select
                id="w-range"
                value={custom ? "custom" : w.range}
                onChange={(e) => {
                  if (e.target.value === "custom") {
                    const to = new Date().toISOString().slice(0, 10);
                    patch({ from: new Date(Date.now() - (w.range - 1) * 86400000).toISOString().slice(0, 10), to });
                  } else patch({ range: Number(e.target.value), from: undefined, to: undefined });
                }}
              >
                {RANGE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
                <option value="custom">Custom range…</option>
              </Select>
            </Field>
            {custom && (
              <div className="col-span-2 grid grid-cols-2 gap-3">
                <Field label="From" htmlFor="w-from"><Input id="w-from" type="date" value={w.from} max={w.to} onChange={(e) => e.target.value && patch({ from: e.target.value })} /></Field>
                <Field label="To" htmlFor="w-to"><Input id="w-to" type="date" value={w.to} min={w.from} onChange={(e) => e.target.value && patch({ to: e.target.value })} /></Field>
              </div>
            )}
            <Field label="Width" htmlFor="w-size">
              <Select id="w-size" value={w.size} onChange={(e) => patch({ size: Number(e.target.value) as Widget["size"] })}>
                <option value={1}>One third</option>
                <option value={2}>Two thirds</option>
                <option value={3}>Full row</option>
              </Select>
            </Field>
          </div>
          <div>
            <div className="mb-1.5 text-[13.5px] font-semibold text-text">Filters</div>
            <div className="grid grid-cols-2 gap-3">
              {src.filters.includes("channel") && filterField("channel", w.source === "mentions" ? "Source" : "Channel", options.channels, true)}
              {src.filters.includes("sentiment") && filterField("sentiment", "Sentiment", ["positive", "neutral", "negative"])}
              {src.filters.includes("priority") && filterField("priority", "Priority", ["urgent", "high", "normal", "low"])}
              {src.filters.includes("status") && filterField("status", "Status", ["new", "open", "pending", "on_hold", "solved", "closed"])}
              {src.filters.includes("tag") && filterField("tag", "Tag", options.tags, true)}
            </div>
            {w.source !== "mentions" && (
              <FieldFilters fields={options.fields} classifications={options.classifications} value={{ fields: w.fields ?? [], classificationIds: w.classificationIds ?? [] }} onChange={(v) => patch(v)} />
            )}
          </div>
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-surface-2 p-3">
          <div className="mb-2 flex items-center justify-between text-[13.5px] font-semibold text-text">
            Preview
          </div>
          {error ? <Callout tone="critical">{error}</Callout> : preview ? <WidgetView widget={{ ...preview.widget, title: w.title }} result={preview.result} height={200} /> : <div className="py-12 text-center"><Spinner className="mx-auto h-5 w-5" /></div>}
          {preview && preview.widget.chart !== "kpi" && <p className="mt-2 text-[13px] text-text-3">Total: {formatMetric(preview.result.total, metricDef(preview.widget)?.format ?? "number")}</p>}
        </div>
      </div>
    </Dialog>
  );
}
