import { AppError, edit, get, newId, run } from "../../../data/common";
import { sentimentOf } from "../../../data/mood";
import { found, need, nextPosition, put, settle, shift, tweak, withSettings } from "../../../data/settings";
import { evaluateRules, RULE_FIELDS, type Rule } from "../../../model/inbox/rules";
import type { RuleRow } from "../../../slices/settings";

type RuleInput = Omit<Rule, "id" | "position"> & { id?: string };

export const saveRuleAction = (_brand: string, r: RuleInput) =>
  run(() => {
    const name = need(r.name, "Name the rule.", 120), list = get().settings.rules;
    const conditions = r.conditions.filter((c) => c.value.trim());
    if (!conditions.length) throw new AppError("Add at least one condition with a value.");
    if (conditions.some((c) => !RULE_FIELDS.find((f) => f.value === c.field)?.ops.includes(c.op))) throw new AppError("One of the conditions is not valid.");
    if (!r.actions.team && !r.actions.assignee && !r.actions.priority && !r.actions.tags?.length) throw new AppError("Choose what the rule should do.");
    const old = list.find((x) => x.id === r.id), id = old?.id ?? newId();
    const next: RuleRow = { hits: 0, last_hit_at: null, ...old, ...r, id, name, conditions, position: old?.position ?? nextPosition(list) };
    settle(old ? "rule.update" : "rule.create", name, (d) => withSettings(d, { rules: put(d.settings.rules, next) }));
    return id;
  });
export const toggleRuleAction = (_brand: string, id: string, active: boolean) => run(() => (tweak((s) => ({ rules: s.rules.map((r) => (r.id === id ? { ...r, active } : r)) })), null));
/** Moves a rule among rules of its own kind, since each kind is its own list on the page. */
export const moveRuleAction = (_brand: string, id: string, dir: -1 | 1) =>
  run(() => {
    const kind = found(get().settings.rules.find((r) => r.id === id), "Rule not found.").kind;
    tweak((s) => ({ rules: [...shift(s.rules.filter((r) => r.kind === kind), id, dir), ...s.rules.filter((r) => r.kind !== kind)] }));
    return null;
  });
export const deleteRuleAction = (_brand: string, id: string) =>
  run(() => {
    const r = found(get().settings.rules.find((x) => x.id === id), "Rule not found.");
    settle("rule.delete", r.name, (d) => withSettings(d, { rules: d.settings.rules.filter((x) => x.id !== id) }));
    return null;
  });

const INTENTS: [RegExp, string][] = [[/cancel|withdraw|unsubscribe/i, "cancellation"], [/refund|late|broken|crash|not working|worst|poor|complain/i, "complaint"], [/admission|apply|eligib/i, "admission"], [/thank|great|love/i, "praise"], [/\?|how|when|where|which/i, "query"]];
export const testRulesAction = (_brand: string, rules: Rule[], s: { channel: string; subject: string; body: string; email: string }) =>
  run(() => {
    const text = `${s.subject}\n${s.body}`;
    const analysis = { sentiment: sentimentOf(text).label, intent: INTENTS.find(([match]) => match.test(text))?.[1] ?? "other", language: /[\u0900-\u097f]/.test(text) ? "hi" : "en" };
    return { ...evaluateRules(rules, { ...s, ...analysis }), analysis };
  });

export const saveCannedAction = (_brand: string, c: { id?: string; title: string; shortcut: string; body: string }) =>
  run(() => {
    const title = need(c.title, "Give the reply a title.", 120), body = need(c.body, "Write the reply.", 5000);
    const shortcut = c.shortcut.trim().replace(/^\//, "").toLowerCase(), list = get().settings.canned;
    if (shortcut && !/^[a-z0-9_-]+$/.test(shortcut)) throw new AppError("Use letters, numbers, dashes or underscores in the shortcut.");
    if (shortcut && list.some((x) => x.shortcut === shortcut && x.id !== c.id)) throw new AppError(`/${shortcut} is already in use.`);
    const old = list.find((x) => x.id === c.id), id = old?.id ?? newId();
    edit((d) => withSettings(d, { canned: put(d.settings.canned, { uses: 0, ...old, id, title, shortcut, body }) }));
    return id;
  });
export const deleteCannedAction = (_brand: string, id: string) => run(() => (tweak((s) => ({ canned: s.canned.filter((c) => c.id !== id) })), null));
