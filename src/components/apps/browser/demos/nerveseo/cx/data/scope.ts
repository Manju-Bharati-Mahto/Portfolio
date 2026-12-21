import type { CxTicket } from "@/lib/demos/nerveseo-cx";
import { resolveScopeWith, sourceProfileId, type ResolvedScope, type ScopeOptions, type ScopeValue } from "../model/ops/scope-model";
import { sourceLabel } from "../model/listening/sources";
import type { CxData } from "../store";

/** What the "Topic / Profile" picker offers: clusters, topics, connected profiles and listening sources. */
export function scopeOptions(d: CxData): ScopeOptions {
  const sources = [...new Set(d.mentions.map((m) => m.source))].sort();
  return {
    clusters: d.clusters.map((c) => ({ id: c.id, name: c.name, channelIds: c.channelIds, sources: c.sources, topicIds: c.topicIds, isDefault: c.isDefault })),
    topics: d.topics.map((t) => ({ id: t.id, name: t.name, kind: t.kind, active: t.active })),
    profiles: [
      ...d.channels.map((c) => ({ id: c.id, name: c.name, network: c.kind, type: "channel" as const, status: c.status })),
      ...sources.map((s) => ({ id: sourceProfileId(s), name: sourceLabel(s), network: s, type: "source" as const })),
    ],
  };
}
export const resolveScope = (d: CxData, v: ScopeValue) => resolveScopeWith(v, scopeOptions(d));
export const ticketInScope = (s: ResolvedScope, t: Pick<CxTicket, "channel_id" | "topic_id">) => s.all || s.channelIds.includes(t.channel_id) || (!!t.topic_id && s.topicIds.includes(t.topic_id));
