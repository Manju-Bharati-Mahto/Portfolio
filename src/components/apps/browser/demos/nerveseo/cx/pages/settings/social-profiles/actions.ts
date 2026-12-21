import { AppError, edit, get, newId, nowIso, run } from "../../../data/common";
import { found, put, settle, withSettings } from "../../../data/settings";
import { canRead } from "../../../model/admin/social-profiles";
import { colorFor, isHexColor, parseSocialHandle, socialNetwork, SOCIAL_RELATIONS } from "../../../model/admin/pure/settings";
import type { SocialProfile } from "../../../slices/settings";

const one = (id: string) => found(get().settings.socialProfiles.find((p) => p.id === id), "Profile not found.");
const change = (id: string, patch: Partial<SocialProfile>) => edit((d) => withSettings(d, { socialProfiles: d.settings.socialProfiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

/** Reads nothing from outside: it adds a few made-up posts to the count. */
function pull(id: string) {
  const p = one(id), can = canRead(p);
  if (!can.ok) throw new AppError(can.reason ?? "This network needs its API.");
  const inserted = p.posts ? 2 : 6;
  change(id, { posts: p.posts + inserted, followers: p.followers || 5200, lastFetchedAt: nowIso(), lastError: null });
  return { fetched: inserted + 4, inserted };
}
export const saveSocialProfileAction = (_brand: string, input: { id?: string; network: string; handle: string; name?: string; relation?: string; color?: string }) =>
  run(() => {
    const net = socialNetwork(input.network);
    if (!net) throw new AppError("Choose a network.");
    const h = parseSocialHandle(input.network, input.handle);
    if (!h.ok) throw new AppError(h.error);
    const list = get().settings.socialProfiles;
    if (list.some((p) => p.network === net.id && p.handle.toLowerCase() === h.handle.toLowerCase() && p.id !== input.id)) throw new AppError("That profile is already tracked.");
    const old = list.find((p) => p.id === input.id), id = old?.id ?? newId();
    const relation = SOCIAL_RELATIONS.some((r) => r.id === input.relation) ? input.relation! : "competitor";
    const color = input.color && isHexColor(input.color) ? input.color.toLowerCase() : old?.color ?? colorFor(id);
    settle(old ? "profile.update" : "profile.track", `${net.name}: ${h.handle}`, (d) =>
      withSettings(d, { socialProfiles: put(d.settings.socialProfiles, { active: true, posts: 0, lastFetchedAt: null, lastError: null, creator: d.agents.find((a) => a.id === d.me)?.name ?? null, createdAt: nowIso(), followers: 0, ...old, id, network: net.id, handle: h.handle, url: h.url, name: input.name?.trim().slice(0, 80) || h.handle, relation, color }) }),
    );
    if (old || !canRead(one(id)).ok) return { id, fetched: null as { fetched: number; inserted: number } | null, fetchError: null as string | null };
    return { id, fetched: pull(id), fetchError: null as string | null };
  });
export const fetchSocialProfileAction = (_brand: string, id: string) => run(() => pull(id));
export const socialProfileActiveAction = (_brand: string, id: string, active: boolean) => run(() => (change(one(id).id, { active }), null));
export const socialProfileColorAction = (_brand: string, id: string, color: string) =>
  run(() => {
    if (!isHexColor(color)) throw new AppError("Color must be a hex value like #3e63dd.");
    change(id, { color });
    return null;
  });
export const deleteSocialProfileAction = (_brand: string, id: string) =>
  run(() => {
    settle("profile.untrack", one(id).handle, (d) => withSettings(d, { socialProfiles: d.settings.socialProfiles.filter((p) => p.id !== id) }));
    return null;
  });
