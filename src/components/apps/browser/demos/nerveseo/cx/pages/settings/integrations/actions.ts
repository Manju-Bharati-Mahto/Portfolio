import { AppError, get, run } from "../../../data/common";
import { need, settle, withSettings } from "../../../data/settings";
import { AI_IDS, isConfigurable, keyEnv, modelEnv } from "../../../model/admin/credentials";
import { AI_TASKS } from "../../../model/ai-routing-model";

const without = (map: Record<string, string>, name: string) => Object.fromEntries(Object.entries(map).filter(([k]) => k !== name));

/** A key that is typed is not kept anywhere: only "this one is set" is. Model and task choices are. */
export const setAppKeyAction = (name: string, raw: string) =>
  run(() => {
    const value = need(raw, "Enter a value.", 4000);
    if (AI_TASKS.some((t) => t.env === name)) settle("ai.route", AI_TASKS.find((t) => t.env === name)!.label, (d) => withSettings(d, { aiChoices: { ...d.settings.aiChoices, [name]: value } }), value);
    else if (AI_IDS.some((id) => modelEnv(id) === name)) settle("ai.model", name, (d) => withSettings(d, { aiModels: { ...d.settings.aiModels, [name]: value } }), value);
    else if (isConfigurable(name)) settle("key.save", name, (d) => withSettings(d, { keys: { ...d.settings.keys, [name]: "app" } }));
    else throw new AppError("This value can only be set on the server.");
    return null;
  });
export const clearAppKeyAction = (name: string) =>
  run(() => {
    settle("key.remove", name, (d) => withSettings(d, { keys: without(d.settings.keys, name) as typeof d.settings.keys, aiModels: without(d.settings.aiModels, name) }));
    return null;
  });
export const testAiProviderAction = (id: string) =>
  run(() => {
    const on = AI_IDS.some((x) => x === id && get().settings.keys[keyEnv(x)]);
    return { ok: on, message: on ? "Key found. The demo sends no request." : "No key saved." };
  });
