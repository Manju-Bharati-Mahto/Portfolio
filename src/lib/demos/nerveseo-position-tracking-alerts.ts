import { findProject, type SeoData } from "./nerveseo-data.ts";
import { AppError } from "./nerveseo-format.ts";
import type { Project } from "./nerveseo-projects.ts";
import { rankRows } from "./nerveseo-position-tracking-collect.ts";
import { listKeywords, listTags, type StoredRule } from "./nerveseo-position-tracking-data.ts";
import { addDays, aggregateDay, type RankRow } from "./nerveseo-position-tracking-metrics.ts";
import { ALERT_KINDS, alertKind, type AlertRule, type AlertRuleInput, type Device } from "./nerveseo-position-tracking-types.ts";

const withRules = (d: SeoData, rules: StoredRule[]): SeoData => ({ ...d, positionTracking: { ...d.positionTracking, rules } });
const devicesOf = (mode: string): Device[] => (mode === "both" ? ["desktop", "mobile"] : [mode as Device]);

export function listRules(d: SeoData, projectId?: string): AlertRule[] {
  return d.positionTracking.rules
    .filter((r) => !projectId || r.projectId === projectId)
    .flatMap((r) => {
      const p = findProject(d, r.projectId);
      return p ? [{ ...r, projectName: p.name, projectDomain: p.domain, tagName: listTags(d.positionTracking, p.id).find((t) => t.id === r.tagId)?.name ?? null }] : [];
    })
    .sort((a, b) => a.projectName.localeCompare(b.projectName) || a.createdAt.localeCompare(b.createdAt));
}

/** Projects with a tracking campaign, with what the rule form needs. */
export const ruleProjects = (d: SeoData, projectId?: string) =>
  d.projects
    .filter((p) => d.positionTracking.campaigns[p.id] && (!projectId || p.id === projectId))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => {
      const c = d.positionTracking.campaigns[p.id];
      return { id: p.id, name: p.name, domain: p.domain, competitors: c.competitors, tags: listTags(d.positionTracking, p.id).map((t) => ({ id: t.id, name: t.name })), devices: devicesOf(c.device) };
    });

function validate(d: SeoData, input: AlertRuleInput) {
  const campaign = d.positionTracking.campaigns[input.projectId];
  if (!campaign) throw new AppError("Set up Position Tracking for this project before adding alert rules.");
  if (!ALERT_KINDS.some((k) => k.id === input.kind)) throw new AppError("Choose a trigger.");
  const name = input.name.trim().slice(0, 80) || alertKind(input.kind).describe(input.threshold, input.competitor);
  const threshold = Number(input.threshold);
  if (input.kind !== "overtaken") {
    if (!Number.isFinite(threshold) || threshold <= 0) throw new AppError("Enter a threshold greater than 0.");
    if ((input.kind === "enter_top" || input.kind === "leave_top") && (threshold > 100 || !Number.isInteger(threshold))) throw new AppError("Top N must be a whole number from 1 to 100.");
    if ((input.kind === "drop" || input.kind === "rise") && (threshold > 99 || !Number.isInteger(threshold))) throw new AppError("Position change must be a whole number from 1 to 99.");
    if (input.kind === "visibility_change" && threshold > 1000) throw new AppError("Visibility change must be at most 1000%.");
  }
  if (input.tagId && !listTags(d.positionTracking, input.projectId).some((t) => t.id === input.tagId)) throw new AppError("That tag does not belong to the project.");
  const competitor = input.kind === "overtaken" && input.competitor ? input.competitor : null;
  if (competitor && !campaign.competitors.includes(competitor)) throw new AppError("Choose one of the tracked competitors.");
  return { ...input, name, threshold: input.kind === "overtaken" ? 0 : threshold, competitor };
}
const existing = (d: SeoData, id: string) => {
  const rule = d.positionTracking.rules.find((r) => r.id === id);
  if (!rule) throw new AppError("Alert rule not found.");
  return rule;
};

export function createRule(d: SeoData, id: string, input: AlertRuleInput): SeoData {
  const v = validate(d, input);
  if (d.positionTracking.rules.filter((r) => r.projectId === input.projectId).length >= 50) throw new AppError("A project can have at most 50 alert rules.");
  return withRules(d, [...d.positionTracking.rules, { ...v, id, lastTriggeredAt: null, triggerCount: 0, createdAt: new Date().toISOString() }]);
}
export function updateRule(d: SeoData, id: string, input: AlertRuleInput): SeoData {
  const rule = existing(d, id);
  const v = validate(d, input);
  return withRules(d, d.positionTracking.rules.map((r) => (r === rule ? { ...rule, ...v } : r)));
}
export function setRuleEnabled(d: SeoData, id: string, enabled: boolean): SeoData {
  const rule = existing(d, id);
  return withRules(d, d.positionTracking.rules.map((r) => (r === rule ? { ...rule, enabled } : r)));
}
export function deleteRule(d: SeoData, id: string): SeoData {
  const rule = existing(d, id);
  return withRules(d, d.positionTracking.rules.filter((r) => r !== rule));
}

/* ── After each check ── */

export interface RaisedAlert {
  severity: StoredRule["severity"];
  title: string;
  body: string;
  href: string;
}
type Hit = { keywordId: string | null; device: Device; title: string; body: string };
type Days = { cur: Map<string, RankRow>; prev: Map<string, RankRow> };
const MAX_PER_RULE = 10;
const fmt = (p: number | null | undefined) => (p == null ? ">100" : `#${p}`);
const places = (n: number) => `${n} position${n === 1 ? "" : "s"}`;

/** What one rule says about one keyword, or nothing. */
function match(rule: AlertRule, competitors: string[], own: string, kw: string, prev: RankRow, cur: RankRow): { title: string; body: string } | null {
  const a = prev.positions[own] ?? null;
  const b = cur.positions[own] ?? null;
  const n = rule.threshold;
  const body = `${fmt(a)} → ${fmt(b)}`;
  if (rule.kind === "enter_top") return b != null && b <= n && (a == null || a > n) ? { title: `“${kw}” entered the top ${n}`, body } : null;
  if (rule.kind === "leave_top") return a != null && a <= n && (b == null || b > n) ? { title: `“${kw}” dropped out of the top ${n}`, body } : null;
  if (rule.kind === "drop") return a != null && (b ?? 101) - a >= n ? { title: `“${kw}” dropped ${b == null ? "out of the top 100" : places(b - a)}`, body } : null;
  if (rule.kind === "rise") return b != null && (a ?? 101) - b >= n ? { title: a == null ? `“${kw}” started ranking at ${fmt(b)}` : `“${kw}” improved ${places(a - b)}`, body } : null;
  if (rule.kind !== "overtaken") return null;
  for (const c of rule.competitor ? [rule.competitor] : competitors) {
    const ca = prev.positions[c] ?? null;
    const cb = cur.positions[c] ?? null;
    if (a != null && (ca == null || a < ca) && cb != null && (b == null || cb < b)) return { title: `${c} overtook you for “${kw}”`, body: `${c} ${fmt(cb)} vs you ${fmt(b)} (was ${fmt(ca)} vs ${fmt(a)})` };
  }
  return null;
}

/** Compares the last day with the day before and says what each enabled rule found. */
export function evaluateAlerts(d: SeoData, project: Project): { data: SeoData; alerts: RaisedAlert[] } {
  const campaign = d.positionTracking.campaigns[project.id];
  const rules = listRules(d, project.id).filter((r) => r.enabled);
  const day = campaign?.lastDay;
  if (!campaign || !day || !campaign.firstDay || campaign.firstDay >= day || !rules.length) return { data: d, alerts: [] };
  const keywords = listKeywords(d.positionTracking, project.id);
  const volumes = new Map(keywords.map((k) => [k.id, k.volume]));
  const before = addDays(day, -1);
  const byId = (on: string, device: Device) => new Map(rankRows(campaign, project.domain, keywords, [on], device).map((r) => [r.keyword_id, r]));
  const seen = new Map<Device, Days>(devicesOf(campaign.device).map((device) => [device, { cur: byId(day, device), prev: byId(before, device) }]));
  const alerts: RaisedAlert[] = [];
  const counts = new Map<string, number>();

  for (const rule of rules) {
    const chosen = rule.tagId ? keywords.filter((k) => k.tags.some((t) => t.id === rule.tagId)) : keywords;
    const hits: Hit[] = [];
    for (const [device, { cur, prev }] of seen) {
      if (rule.device && rule.device !== device) continue;
      const suffix = `${device === "mobile" ? "Mobile" : "Desktop"} · ${project.name}`;
      if (rule.kind === "visibility_change") {
        const total = (on: string, rows: Map<string, RankRow>) => aggregateDay(on, chosen.flatMap((k) => rows.get(k.id) ?? []), [project.domain], volumes)[0].visibility;
        const [was, is] = [total(before, prev), total(day, cur)];
        const change = was > 0 ? ((is - was) / was) * 100 : 0;
        if (Math.abs(change) >= rule.threshold) hits.push({ keywordId: null, device, title: `Visibility ${change > 0 ? "rose" : "fell"} ${Math.abs(change).toFixed(1)}% for ${project.domain}`, body: `${was.toFixed(2)}% → ${is.toFixed(2)}% · ${suffix}` });
        continue;
      }
      for (const k of chosen) {
        const [a, b] = [prev.get(k.id), cur.get(k.id)];
        const hit = a && b && match(rule, campaign.competitors, project.domain, k.keyword, a, b);
        if (hit) hits.push({ keywordId: k.id, device, title: hit.title, body: `${hit.body} · ${suffix}` });
      }
    }
    const overview = `/position-tracking?project=${project.id}&tab=overview`;
    for (const h of hits.slice(0, MAX_PER_RULE)) alerts.push({ severity: rule.severity, title: h.title, body: `${h.body} · Rule “${rule.name}”`, href: `${overview}&device=${h.device}${h.keywordId ? `&kw=${h.keywordId}` : ""}` });
    if (hits.length > MAX_PER_RULE) alerts.push({ severity: rule.severity, title: `${hits.length - MAX_PER_RULE} more keywords matched “${rule.name}”`, body: `${project.name} · ${day}`, href: overview });
    counts.set(rule.id, hits.length);
  }
  const stamp = new Date().toISOString();
  const next = d.positionTracking.rules.map((r) => (counts.get(r.id) ? { ...r, triggerCount: r.triggerCount + counts.get(r.id)!, lastTriggeredAt: stamp } : r));
  return { data: withRules(d, next), alerts };
}
