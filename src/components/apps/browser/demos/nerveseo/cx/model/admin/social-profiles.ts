import type { SocialProfile as Row } from "../../slices/settings";
import type { CxData } from "../../store";
import { profileFetchable } from "./pure/settings";

/** What Instagram gives about another business account. */
export type ProfileStats = { followers: number | null; mediaCount: number | null; sample: number; avgLikes: number | null; avgComments: number | null; engagementRate: number | null; postsPerWeek: number | null; lastPostAt: string | null; topPost: { url: string | null; likes: number; comments: number } | null; at: string };
export type SocialProfile = Row & { avatar: string | null; fetchable: boolean; needs: string | null; stats: ProfileStats | null };

/** Which networks the demo treats as connected for public profiles. */
export const PROFILE_KEYS = { reddit: false, youtubeKey: true, instagram: true };
export const canRead = (p: Pick<Row, "network" | "handle">) => profileFetchable(p.network, PROFILE_KEYS, p.handle);

export function listSocialProfiles(d: CxData): SocialProfile[] {
  return [...d.settings.socialProfiles]
    .sort((a, b) => a.network.localeCompare(b.network) || a.name.localeCompare(b.name))
    .map((p) => {
      const f = canRead(p);
      const likes = Math.round(p.followers * 0.021), comments = Math.round(p.followers * 0.0013);
      const stats = p.network === "instagram" && p.lastFetchedAt ? { followers: p.followers, mediaCount: 840 + p.posts, sample: Math.min(25, p.posts), avgLikes: likes, avgComments: comments, engagementRate: 2.2, postsPerWeek: 5.5, lastPostAt: p.lastFetchedAt, topPost: { url: null, likes: likes * 4, comments: comments * 5 }, at: p.lastFetchedAt } : null;
      return { ...p, avatar: null, fetchable: f.ok, needs: f.reason, stats };
    });
}
