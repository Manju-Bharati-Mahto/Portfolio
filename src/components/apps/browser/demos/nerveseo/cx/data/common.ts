import { uid } from "../../../session";
import { AppError } from "../base/domain";
import type { CxBrand } from "../model/context";
import { useCx, type CxData } from "../store";

export type ActionResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };
export { AppError };

/** A server action of the real app, done on the demo's own memory. Throw an AppError to refuse it. */
export async function run<T>(work: () => T | Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    throw e;
  }
}
export const get = () => useCx.getState().data;
export const edit = (change: (d: CxData) => CxData) => useCx.getState().change(change);
export const say = (text: string, bad?: boolean) => useCx.getState().say(text, bad);
export const nowIso = () => new Date().toISOString();
export const newId = uid;
export const me = (d: CxData = get()) => d.agents.find((a) => a.id === d.me)!;
export const agentName = (d: CxData, id: string | null | undefined) => d.agents.find((a) => a.id === id)?.name ?? null;

/** The page's view of the brand, as the real pages get it. */
export function useBrand(): CxBrand {
  const brand = useCx((s) => s.data.brand);
  const role = useCx((s) => me(s.data).role);
  return { ...brand, role };
}
export const useData = () => useCx((s) => s.data);

/** Writes a line in Settings > Tool activity, as every change in the real app does. */
export const logged = (d: CxData, area: string, action: string, detail = "", link: string | null = null): CxData => ({
  ...d,
  activity: [{ id: uid(), user_id: d.me, area, action, detail, link, created_at: nowIso() }, ...d.activity],
});
/** The current time in milliseconds, read once per drawing. */
export const clock = () => Date.now();
