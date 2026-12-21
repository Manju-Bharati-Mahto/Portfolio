import { AppError, edit, get, newId, nowIso, run } from "../../../data/common";
import { found, isEmail, need, put, settle, withSettings } from "../../../data/settings";
import { openTicket } from "../../../data/tickets";
import { defaultColor, isHexColor, networkName } from "../../../model/admin/pure/settings";
import type { CxData } from "../../../store";

export type EmailInput = { name: string; imapHost: string; imapPort: number; imapSecure: boolean; smtpHost: string; smtpPort: number; smtpSecure: boolean; user: string; fromAddress: string; fromName: string; mailbox: string; password: string };
export const channelOf = (id: string) => found(get().channels.find((c) => c.id === id), "Profile not found.");

/** Adds or changes a profile. Of a token or password only "there is one" is kept. */
export function keepChannel(input: { id?: string; kind: string; name: string; handle: string; config: Record<string, unknown>; secret: boolean }) {
  const name = need(input.name, "Name the channel.", 80), d = get(), old = d.channels.find((c) => c.id === input.id), id = old?.id ?? newId();
  settle(old ? "channel.update" : "channel.create", `${networkName(input.kind)}: ${name}`, (x) => ({
    ...withSettings(x, { profiles: { ...x.settings.profiles, [id]: { config: input.config, has_secret: input.secret || !!x.settings.profiles[id]?.has_secret, last_error: null, last_synced_at: nowIso() } } }),
    channels: put(x.channels, { status: "active", color: defaultColor(x.channels.length), created_by: x.me, created_at: nowIso(), ...old, id, kind: input.kind, name, handle: input.handle }),
  }));
  return id;
}
export const saveChannelAction = (_brand: string, kind: string, name: string, config: Record<string, unknown>, id?: string, token?: string) =>
  run(() => {
    const account = String(config.accountId ?? "").trim(), hosted = kind === "livechat" || kind === "webform";
    if (!hosted && !account) throw new AppError(kind === "linkedin" ? "Enter the organization URN." : "Enter the account id.");
    if (!hosted && get().channels.some((c) => c.kind === kind && c.handle === account && c.id !== id)) throw new AppError("That account is already connected.");
    if (hosted && !isHexColor(config.color)) throw new AppError("Accent color must be a hex value like #4f46e5.");
    return keepChannel({ id, kind, name, handle: hosted ? get().brand.domain : account, config, secret: !!token });
  });

function checkEmail(f: EmailInput, id?: string) {
  if (!isEmail(f.user)) throw new AppError("Enter the mailbox's email address.");
  if (!f.password && !id) throw new AppError("Enter the app password.");
  if (!f.imapHost.trim() || !f.smtpHost.trim()) throw new AppError("Enter the IMAP and SMTP hosts.");
  if (f.fromAddress && !isEmail(f.fromAddress)) throw new AppError("The From address is not valid.");
}
/** Checks the form only. No mail server is contacted. */
export const testEmailAction = (_brand: string, f: EmailInput, id?: string) => run(() => (checkEmail(f, id), { imap: null as string | null, smtp: null as string | null, messages: 128 }));
export const saveEmailAction = (_brand: string, f: EmailInput, id?: string) =>
  run(() => {
    checkEmail(f, id);
    const { password, name, ...config } = f, from = f.fromAddress.trim() || f.user.trim();
    return keepChannel({ id, kind: "email", name: name.trim() || f.user, handle: from, config: { ...config, fromAddress: from }, secret: !!password });
  });

const ARRIVALS = [
  { name: "Ira Menon", email: "ira.menon@example.com", subject: "Documents for the July intake", body: "Hello, which documents do I need to bring for the July intake? I have my mark sheets and an ID card." },
  { name: "Kabir Sethi", email: "kabir.sethi@example.com", subject: "Hostel room change", body: "Hi, I would like to move to a room on the ground floor because of a knee injury. Who should I ask?" },
  { name: "Anya Pillai", email: "anya.pillai@example.com", subject: "Fee receipt not received", body: "I paid the second instalment last week and have not received a receipt yet." },
];
/** A check brings in one made-up message until the samples run out, then nothing new. */
export function checkProfile(id: string) {
  const channel = channelOf(id), d = get();
  const next = ARRIVALS.find((a) => !d.contacts.some((c) => c.email === a.email));
  if (channel.status === "paused") throw new AppError("This profile is paused. Resume it first.");
  edit((x) => {
    const base: CxData = next ? openTicket(x, { ...next, phone: "", channelId: id }).d : x, extra = base.settings.profiles[id];
    return withSettings(base, { profiles: { ...base.settings.profiles, [id]: { ...extra, config: { ...extra?.config }, has_secret: !!extra?.has_secret, last_error: null, last_synced_at: nowIso() } } });
  });
  return next ? 1 : 0;
}
export const syncEmailAction = (_brand: string, id: string) => run(() => ({ imported: checkProfile(id), threaded: 0 }));

export const channelStatusAction = (_brand: string, id: string, status: "active" | "paused") =>
  run(() => {
    settle(`channel.${status === "paused" ? "pause" : "resume"}`, channelOf(id).name, (d) => ({ ...d, channels: d.channels.map((c) => (c.id === id ? { ...c, status } : c)) }));
    return null;
  });
export const profileColorAction = (_brand: string, id: string, color: string) =>
  run(() => {
    if (!isHexColor(color)) throw new AppError("Color must be a hex value like #3e63dd.");
    settle("profile.color", channelOf(id).name, (d) => ({ ...d, channels: d.channels.map((c) => (c.id === id ? { ...c, color } : c)) }));
    return null;
  });
export const deleteChannelAction = (_brand: string, id: string) =>
  run(() => {
    settle("channel.delete", channelOf(id).name, (d) => ({ ...d, channels: d.channels.filter((c) => c.id !== id), clusters: d.clusters.map((c) => ({ ...c, channelIds: c.channelIds.filter((x) => x !== id) })) }));
    return null;
  });
export const checkLinkedInAction = (_brand: string) =>
  run(() => {
    const list = get().channels.filter((c) => c.kind === "linkedin" && c.status !== "paused");
    if (!list.length) throw new AppError("No active LinkedIn page is connected.");
    const mentions = get().mentions.filter((m) => m.source === "linkedin").length;
    edit((d) => withSettings(d, { profiles: { ...d.settings.profiles, ...Object.fromEntries(list.map((c) => [c.id, { ...(d.settings.profiles[c.id] ?? { config: {}, has_secret: true, last_error: null }), last_synced_at: nowIso() }])) } }));
    return list.map((c) => `${c.name}: ${mentions} page mentions on record, nothing new since the last check.`).join("\n");
  });
