import { edit, get, run } from "../../data/common";
import { need, withSettings } from "../../data/settings";
import { normNotify, type NotifyPrefs } from "../../model/ops/model";

export const updateNameAction = (raw: string) =>
  run(() => {
    const name = need(raw, "Enter your name.", 80);
    edit((d) => ({ ...d, agents: d.agents.map((a) => (a.id === d.me ? { ...a, name } : a)) }));
    return { name };
  });
export const saveSignatureAction = (_brand: string, s: { body: string; enabled: boolean }) => run(() => (edit((d) => withSettings(d, { signature: { body: s.body.slice(0, 2000), enabled: s.enabled } })), null));
export const saveNotifyAction = (patch: Partial<NotifyPrefs>) =>
  run(() => {
    edit((d) => withSettings(d, { notify: normNotify({ ...d.settings.notify, ...patch }) }));
    return get().settings.notify;
  });
export const saveInboxPrefsAction = (patch: Partial<{ soundNewTicket: boolean; soundNewMessage: boolean; enterToSend: boolean }>) => run(() => (edit((d) => withSettings(d, { inboxPrefs: { ...d.settings.inboxPrefs, ...patch } })), null));
