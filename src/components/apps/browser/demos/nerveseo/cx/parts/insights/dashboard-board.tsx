"use client";

import { ArrowDown, ArrowUp, Copy, Download, GripVertical, ImageDown, MoreHorizontal, Pencil, Plus, Printer, Settings2, Sparkles, Trash2, X } from "lucide-react";
import { useRouter } from "../../shim/nav";
import { useRef, useState, type CSSProperties } from "react";
import { updateDashboardAction, widgetInsightAction } from "../../pages/dashboards/actions";
import { newId } from "../../data/common";
import type { Dashboard } from "../../slices/reports";
import { Button, ButtonLink } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Menu, MenuItem } from "../../ui/dialog";
import { Callout, EmptyState } from "../../ui/feedback";
import { downloadCsv } from "../../base/csv";
import { cn } from "@/lib/cn";
import { SOURCES, defaultWidget, groupLabel, metricDef, rangeLabel, themeVars, type DashboardFilters, type Widget, type WidgetResult } from "../../model/insights/widget-defs";
import { SettingsDialog } from "./dashboard-settings";
import type { Options } from "./field-filters";
import { downloadNodePng, slug } from "./png-export";
import { WidgetBuilder } from "./widget-builder";
import { WidgetView } from "./widget-view";

const SPAN = { 1: "clg:col-span-1", 2: "clg:col-span-2", 3: "clg:col-span-3" } as const;

function csvRows(w: Widget, r: WidgetResult) {
  const def = metricDef(w);
  if (r.multi) return [["Key", ...r.multi.series.map((s) => s.label)], ...r.multi.rows.map((x) => [String(x.key), ...r.multi!.series.map((s) => (x[s.key] == null ? "n/a" : Number(x[s.key])))])];
  if ((w.groupBy === "none" && w.metric !== "phrases") || !r.rows.length) return [["Widget", "Metric", "Value", "Previous period"], [w.title, def?.label ?? w.metric, r.total ?? "n/a", r.previous ?? "n/a"]];
  return [[w.metric === "phrases" ? "Phrase" : groupLabel(w.groupBy), def?.label ?? w.metric], ...r.rows.map((x) => [x.key, x.value == null ? "n/a" : Math.round(x.value * 100) / 100])];
}

export function DashboardBoard({ brand, meta, results, options, print, shares }: { brand: string; meta: Dashboard; results: Record<string, WidgetResult>; options: Options; print: boolean; shares: { token: string }[] }) {
  const router = useRouter();
  const { widgets } = meta;
  const [edit, setEdit] = useState<Widget | null>(null);
  const [settings, setSettings] = useState(false);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<Record<string, { text?: string; error?: string }>>({});
  const cards = useRef<Record<string, HTMLDivElement | null>>({});
  const insight = async (id: string) => {
    const r = await widgetInsightAction(meta.id, id);
    setInsights((x) => ({ ...x, [id]: r.ok ? { text: r.data.text } : { error: r.error } }));
  };
  const png = (w: Widget) => {
    const el = cards.current[w.id];
    if (el) downloadNodePng(el, slug(w.title)).catch((e) => setError(e instanceof Error ? e.message : "PNG export failed"));
  };
  const persist = async (next: Widget[]) => {
    const r = await updateDashboardAction(meta.id, { widgets: next });
    setError(r.ok ? null : r.error);
  };
  const move = (id: string, to: number) => {
    const from = widgets.findIndex((w) => w.id === id);
    if (from < 0 || to < 0 || to >= widgets.length || from === to) return;
    const next = [...widgets];
    const [w] = next.splice(from, 1);
    next.splice(to, 0, w);
    persist(next);
  };
  const exportAll = () =>
    downloadCsv(
      `${meta.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`,
      widgets.flatMap((w) => [[`# ${w.title} (${SOURCES[w.source].label}, ${rangeLabel(w)})`], ...csvRows(w, results[w.id]), []]),
    );

  return (
    <>
      {!print && (
        <div className="no-print mb-4 flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => setEdit({ ...defaultWidget(newId()) })}>
            <Plus className="h-4 w-4" /> Add widget
          </Button>
          <Button onClick={exportAll} disabled={!widgets.length}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <ButtonLink href={`/cx/dashboards/${meta.id}?brand=${brand}&print=1`}>
            <Printer className="h-4 w-4" /> Print / PDF
          </ButtonLink>
          <Button variant="ghost" onClick={() => setSettings(true)}>
            <Settings2 className="h-4 w-4" /> Settings
          </Button>
          <span className="ml-auto hidden text-[13px] text-text-3 csm:inline">Drag widgets by their handle to reorder.</span>
        </div>
      )}
      {error && <Callout tone="critical" className="mb-4">{error}</Callout>}
      {activeFilterText(meta.filters, options) && <p className="mb-3 text-[13.5px] text-text-2">Dashboard filters: {activeFilterText(meta.filters, options)}</p>}
      {widgets.length === 0 ? (
        <Card>
          <EmptyState title="This dashboard is empty" description="Add widgets that chart tickets, messages, mentions, survey responses or QA reviews." action={print ? undefined : <Button variant="primary" onClick={() => setEdit({ ...defaultWidget(newId()) })}><Plus className="h-4 w-4" /> Add widget</Button>} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 clg:grid-cols-3" style={themeVars(meta.theme) as CSSProperties}>
          {widgets.map((w, i) => {
            const r = results[w.id];
            return (
              <div
                key={w.id}
                className={cn(SPAN[w.size], "min-w-0 break-inside-avoid", over === w.id && drag !== w.id && "rounded-lg ring-2 ring-brand")}
                onDragOver={(e) => {
                  if (!drag) return;
                  e.preventDefault();
                  setOver(w.id);
                }}
                onDragLeave={() => setOver((o) => (o === w.id ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag) move(drag, i);
                  setDrag(null);
                  setOver(null);
                }}
              >
                <div ref={(el) => { cards.current[w.id] = el; }} className="h-full">
                <Card className={cn("h-full", drag === w.id && "opacity-50")}>
                  <CardHeader
                    title={
                      <span className="flex items-center gap-1.5">
                        {!print && (
                          <span draggable onDragStart={() => setDrag(w.id)} onDragEnd={() => { setDrag(null); setOver(null); }} className="no-print -ml-1 cursor-grab text-text-3 hover:text-text" aria-label="Drag to reorder" title="Drag to reorder">
                            <GripVertical className="h-4 w-4" />
                          </span>
                        )}
                        {w.title}
                      </span>
                    }
                    description={`${SOURCES[w.source].label} · ${rangeLabel(w)}${Object.values(w.filters).some(Boolean) ? ` · ${Object.entries(w.filters).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(", ")}` : ""}${w.fields?.length ? ` · ${w.fields.map((f) => `${f.key}: ${f.value}`).join(", ")}` : ""}`}
                    actions={
                      !print && (
                        <Menu align="right" trigger={() => <span className="no-print inline-flex h-7 w-7 items-center justify-center rounded-md text-text-3 hover:bg-surface-3" aria-label="Widget menu"><MoreHorizontal className="h-4 w-4" /></span>}>
                          {(close) => (
                            <>
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { close(); setEdit(w); }}>Edit</MenuItem>
                              <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { close(); const c = { ...w, id: newId(), title: `${w.title} (copy)` }; persist([...widgets.slice(0, i + 1), c, ...widgets.slice(i + 1)]); }}>Duplicate</MenuItem>
                              {([1, 2, 3] as const).filter((s) => s !== w.size).map((s) => (
                                <MenuItem key={s} onClick={() => { close(); persist(widgets.map((x) => (x.id === w.id ? { ...x, size: s } : x))); }}>Width: {s === 1 ? "one third" : s === 2 ? "two thirds" : "full row"}</MenuItem>
                              ))}
                              {i > 0 && <MenuItem icon={<ArrowUp className="h-4 w-4" />} onClick={() => { close(); move(w.id, i - 1); }}>Move earlier</MenuItem>}
                              {i < widgets.length - 1 && <MenuItem icon={<ArrowDown className="h-4 w-4" />} onClick={() => { close(); move(w.id, i + 1); }}>Move later</MenuItem>}
                              <MenuItem icon={<Download className="h-4 w-4" />} onClick={() => { close(); downloadCsv(`${w.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`, csvRows(w, r)); }}>Export CSV</MenuItem>
                              <MenuItem icon={<ImageDown className="h-4 w-4" />} onClick={() => { close(); png(w); }}>Download PNG</MenuItem>
                              <MenuItem icon={<Sparkles className="h-4 w-4" />} onClick={() => { close(); insight(w.id); }}>AI insight</MenuItem>
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { close(); persist(widgets.filter((x) => x.id !== w.id)); }}>Remove</MenuItem>
                            </>
                          )}
                        </Menu>
                      )
                    }
                  />
                  <CardBody>
                    <WidgetView widget={w} result={r} />
                    {insights[w.id] && (
                      <div className="no-print mt-3 rounded-md border border-border bg-surface-2 p-2.5 text-[13.5px] text-text-2" data-no-export>
                        <div className="mb-1 flex items-center gap-1.5 font-semibold text-text"><Sparkles className="h-3.5 w-3.5" /> AI insight
                          <button type="button" className="ml-auto text-text-3 hover:text-text" aria-label="Close insight" onClick={() => setInsights((x) => { const n = { ...x }; delete n[w.id]; return n; })}><X className="h-3.5 w-3.5" /></button>
                        </div>
                        {insights[w.id].error ? <span className="text-critical-ink">{insights[w.id].error}</span> : <p className="whitespace-pre-line">{insights[w.id].text}</p>}
                      </div>
                    )}
                  </CardBody>
                </Card>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {edit && (
        <WidgetBuilder
          dashboardId={meta.id}
          initial={edit}
          options={options}
          isNew={!widgets.some((w) => w.id === edit.id)}
          onClose={() => setEdit(null)}
          onSave={(w) => {
            persist(widgets.some((x) => x.id === w.id) ? widgets.map((x) => (x.id === w.id ? w : x)) : [...widgets, w]);
            setEdit(null);
          }}
        />
      )}
      {settings && <SettingsDialog onClose={() => setSettings(false)} meta={meta} options={options} shares={shares} onDeleted={() => router.push(`/cx/dashboards?brand=${brand}`)} />}
    </>
  );
}

function activeFilterText(f: DashboardFilters, o: Options) {
  const parts = [
    ...Object.entries(f).filter(([k, v]) => typeof v === "string" && v && k !== "fields").map(([k, v]) => `${k}: ${String(v).replace(/_/g, " ")}`),
    ...(f.fields ?? []).map((x) => `${o.fields.find((d) => d.key === x.key)?.label ?? x.key}: ${x.value}`),
    ...(f.classificationIds ?? []).map((id) => o.classifications.find((c) => c.id === id)?.label ?? id),
  ];
  return parts.join(" · ");
}
