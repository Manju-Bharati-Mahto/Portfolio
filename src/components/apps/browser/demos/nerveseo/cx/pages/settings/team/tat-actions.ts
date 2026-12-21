import { AppError, get, newId, run } from "../../../data/common";
import { isEmail, need, nextPosition, put, settle, shift, tweak, withSettings } from "../../../data/settings";
import type { SlaRule } from "../../../model/admin/pure/sla";
import { isTime } from "../../../model/admin/zone";
import type { Escalation } from "../../../slices/settings";

export type TatRuleInput = Omit<SlaRule, "id" | "position"> & { id?: string };
const mins = (v: number | null) => (v == null || !Number.isFinite(v) || v <= 0 ? null : Math.min(525_600, Math.round(v)));

export const saveTatRuleAction = (_brand: string, r: TatRuleInput) =>
  run(() => {
    const name = need(r.name, "Name the TAT rule.", 80);
    if (r.windows.length > 3) throw new AppError("Up to three time windows per day.");
    const first = mins(r.first_response_minutes), every = mins(r.every_response_minutes), solve = mins(r.resolution_minutes);
    if (first == null && every == null && solve == null) throw new AppError("Set at least one target.");
    if (r.valid_from && r.valid_to && r.valid_from > r.valid_to) throw new AppError("The date range ends before it starts.");
    const rules = get().settings.sla, id = r.id ?? newId();
    const row: SlaRule = { ...r, id, name, first_response_minutes: first, every_response_minutes: every, resolution_minutes: solve, windows: r.windows.filter((w) => isTime(w.start) && isTime(w.end)), position: rules.find((x) => x.id === id)?.position ?? nextPosition(rules) };
    settle(r.id ? "sla.update" : "sla.create", name, (d) => withSettings(d, { sla: put(d.settings.sla, row) }));
    return id;
  });
export const deleteTatRuleAction = (_brand: string, id: string) => run(() => settle("sla.delete", get().settings.sla.find((r) => r.id === id)?.name ?? "", (d) => withSettings(d, { sla: d.settings.sla.filter((r) => r.id !== id) })));
export const moveTatRuleAction = (_brand: string, id: string, dir: -1 | 1) => run(() => tweak((s) => ({ sla: shift(s.sla, id, dir) })));

export const saveEscalationAction = (_brand: string, e: Omit<Escalation, "id"> & { id?: string }) =>
  run(() => {
    const name = need(e.name, "Name the escalation matrix.", 80);
    const bad = e.levels.flatMap((l) => l.emails).find((x) => !isEmail(x));
    if (bad) throw new AppError(`“${bad}” is not an email address.`);
    const row = { ...e, id: e.id ?? newId(), name, prebreach: [...new Set(e.prebreach.filter((n) => n > 0))].sort((a, b) => b - a) };
    settle(e.id ? "escalation.update" : "escalation.create", name, (d) => withSettings(d, { escalations: put(d.settings.escalations, row) }), `${row.levels.length} levels`);
    return row.id;
  });
export const deleteEscalationAction = (_brand: string, id: string) => run(() => settle("escalation.delete", get().settings.escalations.find((e) => e.id === id)?.name ?? "", (d) => withSettings(d, { escalations: d.settings.escalations.filter((e) => e.id !== id) })));
