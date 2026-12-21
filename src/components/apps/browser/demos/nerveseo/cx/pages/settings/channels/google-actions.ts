import { get, nowIso, run } from "../../../data/common";
import { settle, withSettings } from "../../../data/settings";
import { GOOGLE_PURPOSES, LOCATIONS } from "../../../model/google";
import type { GoogleLink, GooglePurpose } from "../../../slices/settings";
import { checkProfile, keepChannel } from "./actions";

const isAdded = (title: string) => get().channels.some((c) => c.kind === "gbp" && c.name === title);

/** Stands in for Google's own sign-in page, with a made-up account. */
export const googleConnectAction = (_brand: string, purpose: GooglePurpose) =>
  run(() => {
    const link: GoogleLink = { purpose, email: "media@riverside.demo", account_id: `demo-${purpose}`, account_name: purpose === "youtube" ? "Riverside Campus TV" : "Riverside University", avatar: "", last_error: null, connected_at: nowIso() };
    settle("google.connect", GOOGLE_PURPOSES[purpose].label, (d) => withSettings(d, { google: [...d.settings.google.filter((l) => l.purpose !== purpose), link] }));
    return link;
  });
export const googleDisconnectAction = (_brand: string, purpose: GooglePurpose) =>
  run(() => {
    settle("google.disconnect", GOOGLE_PURPOSES[purpose].label, (d) => withSettings(d, { google: d.settings.google.filter((l) => l.purpose !== purpose) }));
    return true;
  });
export const gbpLocationsAction = (_brand: string) => run(() => LOCATIONS.map((l) => ({ ...l, account: "Riverside University", added: isAdded(l.title) })));
export const gbpAddLocationsAction = (_brand: string, paths: string[]) =>
  run(() => {
    const list = LOCATIONS.filter((l) => paths.includes(l.path) && !isAdded(l.title));
    for (const l of list) keepChannel({ kind: "gbp", name: l.title, handle: l.title, config: { accountId: l.path, label: l.title }, secret: true });
    return list.length;
  });
export const gbpSyncAction = (_brand: string) =>
  run(() => {
    const channel = get().channels.find((c) => c.kind === "gbp" && c.status === "active");
    return channel ? checkProfile(channel.id) : 0;
  });
