import { AppError, agentName, edit, get, newId, nowIso, run } from "../../../data/common";
import { found, need, put, settle, withSettings } from "../../../data/settings";
import { newToken, safeWebhookUrl, tokenPrefix, WEBHOOK_EVENTS } from "../../../model/admin/pure/webhooks";
import type { DeliveryRow, ExternalApi, WebhookRow } from "../../../slices/settings";

export type ExternalApiInput = Omit<ExternalApi, "id" | "has_headers"> & { id?: string; headers: string };
const hook = (id: string) => found(get().settings.webhooks.find((w) => w.id === id), "Webhook not found.");
const secretText = (id: string) => `whsec_demo_not_a_real_key_${id.slice(-4)}`;
const delivered = (w: WebhookRow, event: string): DeliveryRow => ({ id: newId(), webhook_id: w.id, webhook: w.name, event, status: "delivered", http_status: 200, attempts: 1, last_error: null, created_at: nowIso() });

export const createTokenAction = (_brand: string, kind: "account" | "user", rawName: string) =>
  run(() => {
    const name = need(rawName, "Name the token.", 80), id = newId(), token = newToken(kind, id);
    settle("token.create", name, (d) => withSettings(d, { tokens: [{ id, kind, name, prefix: tokenPrefix(token), user_name: kind === "user" ? agentName(d, d.me) : null, last_used_at: null, revoked_at: null, created_at: nowIso() }, ...d.settings.tokens] }));
    return token;
  });
export const revokeTokenAction = (_brand: string, id: string) =>
  run(() => {
    const t = found(get().settings.tokens.find((x) => x.id === id), "Token not found.");
    settle("token.revoke", t.name, (d) => withSettings(d, { tokens: d.settings.tokens.map((x) => (x.id === id ? { ...x, revoked_at: nowIso() } : x)) }));
    return null;
  });

export const saveWebhookAction = (_brand: string, w: { id?: string; name: string; url: string; events: string[]; active: boolean }) =>
  run(() => {
    const url = safeWebhookUrl(w.url);
    if (!url) throw new AppError("Enter a public http(s) URL.");
    const events = w.events.filter((e) => WEBHOOK_EVENTS.some((x) => x.key === e));
    if (!events.length) throw new AppError("Choose at least one event.");
    const old = get().settings.webhooks.find((x) => x.id === w.id), id = old?.id ?? newId();
    const reset = w.active && old && !old.active ? { failures: 0, deactivated_at: null, last_error: null } : {};
    const next: WebhookRow = { failures: 0, last_status: null, last_error: null, last_delivery_at: null, deactivated_at: null, created_at: nowIso(), ...old, ...reset, id, name: w.name.trim(), url, events, active: w.active };
    settle(old ? "webhook.update" : "webhook.create", next.name || url, (d) => withSettings(d, { webhooks: put(d.settings.webhooks, next) }));
    return { id, secret: old ? null : secretText(id) };
  });
export const deleteWebhookAction = (_brand: string, id: string) =>
  run(() => {
    settle("webhook.delete", hook(id).name || "Webhook", (d) => withSettings(d, { webhooks: d.settings.webhooks.filter((w) => w.id !== id), deliveries: d.settings.deliveries.filter((x) => x.webhook_id !== id) }));
    return null;
  });
export const rotateSecretAction = (_brand: string, id: string) =>
  run(() => {
    settle("webhook.rotate", hook(id).name || "Webhook", (d) => d);
    return secretText(newId());
  });
/** Nothing leaves the page: the delivery is only added to the list. */
export const testWebhookAction = (_brand: string, id: string) =>
  run(() => {
    const w = hook(id), line = delivered(w, w.events[0] ?? "ticket.created");
    edit((d) => withSettings(d, { deliveries: [line, ...d.settings.deliveries], webhooks: d.settings.webhooks.map((x) => (x.id === id ? { ...x, last_status: 200, last_error: null, last_delivery_at: line.created_at } : x)) }));
    return { status: 200, error: null as string | null };
  });
export const redeliverAction = (_brand: string, id: string) =>
  run(() => {
    edit((d) => withSettings(d, { deliveries: d.settings.deliveries.map((x) => (x.id === id ? { ...x, status: "delivered", http_status: 200, last_error: null, attempts: x.attempts + 1 } : x)) }));
    return null;
  });

export const saveExternalApiAction = (_brand: string, a: ExternalApiInput) =>
  run(() => {
    const name = need(a.name, "Name the API.", 80);
    if (!safeWebhookUrl(a.url.replace(/\{\{[^}]*\}\}/g, "x"))) throw new AppError("Enter a public http(s) URL.");
    const mapping = a.mapping.filter((m) => m.label.trim() && m.path.trim());
    if (!mapping.length) throw new AppError("Add at least one value to show.");
    const old = get().settings.externalApis.find((x) => x.id === a.id), id = old?.id ?? newId();
    // Header text can hold a key, so only "has headers" is remembered
    const next: ExternalApi = { id, name, target: a.target, method: a.method, url: a.url.trim(), body: a.body, mapping, active: a.active, has_headers: !!a.headers.trim() || !!old?.has_headers };
    settle(old ? "external_api.update" : "external_api.create", name, (d) => withSettings(d, { externalApis: put(d.settings.externalApis, next) }));
    return id;
  });
export const deleteExternalApiAction = (_brand: string, id: string) =>
  run(() => {
    const a = found(get().settings.externalApis.find((x) => x.id === id), "External API not found.");
    settle("external_api.delete", a.name, (d) => withSettings(d, { externalApis: d.settings.externalApis.filter((x) => x.id !== id) }));
    return null;
  });
/** Sample values, as no other system is called. */
export const testExternalApiAction = (_brand: string, id: string, target: "ticket" | "contact") =>
  run(() => {
    const d = get(), a = found(d.settings.externalApis.find((x) => x.id === id), "External API not found.");
    const samples: Record<string, string> = { programme: "Design", year: "Second year", status: "On its way", plan: "Standard" };
    const rows = a.mapping.map((m) => ({ label: m.label, value: samples[m.path.split(".").pop() ?? ""] ?? "Sample value" }));
    return { sample: target === "ticket" ? `#${d.tickets[0].number}` : d.contacts[0].name, result: { api: a.name, ok: true, error: null as string | null, rows } };
  });
