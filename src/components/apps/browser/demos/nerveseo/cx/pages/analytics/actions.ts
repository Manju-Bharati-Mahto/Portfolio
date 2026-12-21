import { edit, logged, nowIso, run } from "../../data/common";
import type { ErFormula } from "../../model/listening/social";

/** Reads the networks again. The demo's figures are invented, so only the time of the last collection moves. */
export const socialCollectAction = (_brand: string, o: { history?: boolean } = {}) =>
  run(() => {
    edit((d) => logged({ ...d, social: { ...d.social, collectedAt: nowIso() } }, "Social analytics", o.history ? "Fetched the full history" : "Refreshed social analytics"));
  });

/** Content bucket tags of one post. */
export const socialTagsAction = (_brand: string, postId: string, tags: string[]) =>
  run(() => {
    const clean = [...new Set(tags.map((t) => t.trim().slice(0, 40)).filter(Boolean))].slice(0, 10);
    edit((d) => ({ ...d, social: { ...d.social, tags: { ...d.social.tags, [postId]: clean } } }));
    return clean;
  });

export const saveFormulaAction = (_brand: string, formula: ErFormula) =>
  run(() => {
    edit((d) => logged({ ...d, social: { ...d.social, formula } }, "Social analytics", "Changed the engagement rate formula"));
  });
