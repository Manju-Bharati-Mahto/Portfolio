import { AppError, edit, get, newId, nowIso, run } from "../../../data/common";
import { found, isEmail, need, put, settle, tweak, withSettings } from "../../../data/settings";
import { matchAlert, validSlackWebhook, validTelegramToken, type AlertItem } from "../../../model/admin/pure/alerts";
import type { AlertLogRow, AlertRow } from "../../../slices/settings";
import type { CxData } from "../../../store";

export type AlertInput = Pick<AlertRow, "name" | "source" | "filters" | "delivery" | "format" | "delay_minutes" | "active_hours" | "active"> & { id?: string };

/** Tickets or mentions from the last week, in the shape the alert rules read. */
export function recentItems(d: CxData, source: AlertRow["source"]): AlertItem[] {
  if (source === "mentions") return d.mentions.map((m) => ({ id: m.id, kind: "mention", title: m.title ?? "", body: m.body, channel: m.source, sentiment: m.sentiment, priority: null, author: m.author, url: "", at: m.published_at }));
  return d.tickets.map((t) => ({ id: t.id, kind: "ticket", title: t.subject, body: "", channel: t.channel_kind, sentiment: t.sentiment, priority: t.priority, author: d.contacts.find((c) => c.id === t.contact_id)?.name ?? "", url: "", at: t.created_at }));
}

const row = (id: string) => found(get().settings.alerts.find((a) => a.id === id), "Alert not found.");

export const saveAlertAction = (_brand: string, a: AlertInput) =>
  run(() => {
    const name = need(a.name, "Name the alert.", 100), d = get().settings;
    const bad = [...a.delivery.emails, ...a.delivery.bcc].find((e) => !isEmail(e));
    if (bad) throw new AppError(`${bad} is not an email address.`);
    if (a.delivery.slack && !d.integrations.slack.connected) throw new AppError("Connect Slack first (Slack & Telegram tab).");
    if (a.delivery.telegram && !d.integrations.telegram.connected) throw new AppError("Connect Telegram first (Slack & Telegram tab).");
    if (!a.delivery.inapp && !a.delivery.emails.length && !a.delivery.bcc.length && !a.delivery.slack && !a.delivery.telegram) throw new AppError("Choose at least one way to deliver the alert.");
    const old = d.alerts.find((x) => x.id === a.id), id = old?.id ?? newId();
    const next: AlertRow = { checked_at: nowIso(), last_fired_at: null, fired: 0, ...old, ...a, id, name, delay_minutes: Math.max(0, a.delay_minutes || 0), filters: { ...a.filters, minItems: Math.max(1, a.filters.minItems || 1) } };
    settle(old ? "alert.update" : "alert.create", name, (x) => withSettings(x, { alerts: put(x.settings.alerts, next) }));
    return id;
  });
export const toggleAlertAction = (_brand: string, id: string, active: boolean) => run(() => (tweak((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, active } : a)) })), null));
export const deleteAlertAction = (_brand: string, id: string) =>
  run(() => {
    settle("alert.delete", row(id).name, (d) => withSettings(d, { alerts: d.settings.alerts.filter((a) => a.id !== id) }));
    return null;
  });

/** Runs the alert on the demo's own items. In-app delivery really lands in Notifications; the rest is only written down. */
export const testAlertAction = (_brand: string, id: string) =>
  run(() => {
    const a = row(id), d = get();
    const items = recentItems(d, a.source).filter((i) => matchAlert(a.filters, i)).slice(0, 25);
    const { delivery: to } = a;
    const ways = [to.inapp && "in-app", (to.emails.length || to.bcc.length) && "email", to.slack && "slack", to.telegram && "telegram"].filter((x): x is string => !!x);
    const log: AlertLogRow[] = ways.map((channel) => ({ id: newId(), name: a.name, channel, items: items.length, status: "sent", error: null, created_at: nowIso() }));
    edit((x) => {
      const next = withSettings(x, { alertLog: [...log, ...x.settings.alertLog], alerts: x.settings.alerts.map((r) => (r.id === id ? { ...r, fired: r.fired + 1, last_fired_at: nowIso() } : r)) });
      if (!to.inapp) return next;
      return { ...next, notices: [{ id: newId(), kind: "alert", severity: "warning", title: `${a.name}: ${items.length} matching item${items.length === 1 ? "" : "s"}`, body: items.slice(0, 3).map((i) => i.title || i.body.slice(0, 80)).join(" · "), link: a.source === "mentions" ? "/cx/listening/platforms" : "/cx/inbox", read: false, created_at: nowIso() }, ...next.notices] };
    });
    return log.map((l) => ({ channel: l.channel, error: l.error ?? undefined }));
  });

/** Only "connected" is kept. The address or token that was typed is thrown away. */
export const saveSlackAction = (_brand: string, url: string, channel: string) =>
  run(() => {
    if (url && !validSlackWebhook(url)) throw new AppError("That is not a Slack incoming webhook URL.");
    settle(url ? "integration.connect" : "integration.disconnect", "Slack", (d) => withSettings(d, { integrations: { ...d.settings.integrations, slack: { connected: !!url, channel: url ? channel.trim() : "" } } }));
    return null;
  });
export const saveTelegramAction = (_brand: string, token: string | null, chatId: string) =>
  run(() => {
    const now = get().settings.integrations.telegram;
    if (token && !validTelegramToken(token)) throw new AppError("That is not a Telegram bot token.");
    if (!token && !now.bot) throw new AppError("Enter the bot token from @BotFather.");
    const bot = now.bot || "riverside_alerts_bot";
    settle("integration.connect", "Telegram", (d) => withSettings(d, { integrations: { ...d.settings.integrations, telegram: { connected: !!chatId.trim(), chatId: chatId.trim(), bot } } }));
    return bot;
  });
export const telegramChatsAction = (_brand: string) => run(() => [{ id: "-100200300", name: "Riverside desk alerts" }, { id: "-100200301", name: "Campus life team" }]);
export const disconnectTelegramAction = (_brand: string) =>
  run(() => {
    settle("integration.disconnect", "Telegram", (d) => withSettings(d, { integrations: { ...d.settings.integrations, telegram: { connected: false, chatId: "", bot: "" } } }));
    return null;
  });
