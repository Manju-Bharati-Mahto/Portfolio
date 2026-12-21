export type ScopeValue = { clusters: string[]; topics: string[]; profiles: string[] };
export type ScopeSection = keyof ScopeValue;

export type ClusterOption = { id: string; name: string; channelIds: string[]; sources: string[]; topicIds: string[]; isDefault: boolean };
export type TopicOption = { id: string; name: string; kind: string; active: boolean };

export type ProfileOption = { id: string; name: string; network: string; type: "channel" | "source"; status?: string };
export type ScopeOptions = { clusters: ClusterOption[]; topics: TopicOption[]; profiles: ProfileOption[] };

export type ResolvedScope = { all: boolean; channelIds: string[]; topicIds: string[]; sourceKinds: string[] };

export const EMPTY_SCOPE: ScopeValue = { clusters: [], topics: [], profiles: [] };
export const SOURCE_PREFIX = "src_";
export const sourceProfileId = (kind: string) => `${SOURCE_PREFIX}${kind}`;
export const sourceOfProfile = (id: string) => (id.startsWith(SOURCE_PREFIX) ? id.slice(SOURCE_PREFIX.length) : null);

const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const MAX_IDS = 500;
const MAX_ID = 120;

export function normalizeScope(v: Partial<ScopeValue> | null | undefined): ScopeValue {
  const list = (x: unknown) => (Array.isArray(x) ? uniq(x.filter((s): s is string => typeof s === "string" && s.length > 0 && s.length <= MAX_ID)).slice(0, MAX_IDS) : []);
  return { clusters: list(v?.clusters), topics: list(v?.topics), profiles: list(v?.profiles) };
}

export const isEmptyScope = (v: ScopeValue) => !v.clusters.length && !v.topics.length && !v.profiles.length;
export const sameScope = (a: ScopeValue, b: ScopeValue) => encodeScope(a) === encodeScope(b);

const LETTER: Record<ScopeSection, string> = { clusters: "c", topics: "t", profiles: "p" };
const SECTION: Record<string, ScopeSection> = { c: "clusters", t: "topics", p: "profiles" };
const encId = (id: string) => encodeURIComponent(id).replace(/\./g, "%2E").replace(/\*/g, "%2A");
const decId = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return "";
  }
};

export function encodeScope(v: ScopeValue): string {
  const n = normalizeScope(v);
  return (Object.keys(LETTER) as ScopeSection[])
    .filter((k) => n[k].length)
    .map((k) => [LETTER[k], ...[...n[k]].sort().map(encId)].join("."))
    .join("*");
}

export function decodeScope(raw: string | string[] | null | undefined): ScopeValue {
  const s = Array.isArray(raw) ? raw[0] : raw;
  const out: ScopeValue = { clusters: [], topics: [], profiles: [] };
  if (!s) return out;
  for (const part of s.split("*")) {
    const [letter, ...ids] = part.split(".");
    const key = SECTION[letter];
    if (!key) continue;
    out[key].push(...ids.map(decId));
  }
  return normalizeScope(out);
}

export function scopeFromParams(sp: URLSearchParams | Record<string, string | string[] | undefined>, param = "scope"): ScopeValue {
  return decodeScope(sp instanceof URLSearchParams ? sp.get(param) : sp[param]);
}

export function withScopeParam(params: URLSearchParams | string, v: ScopeValue, param = "scope"): URLSearchParams {
  const next = new URLSearchParams(typeof params === "string" ? params : params.toString());
  const enc = encodeScope(v);
  if (enc) next.set(param, enc);
  else next.delete(param);
  return next;
}

export function resolveScopeWith(v: ScopeValue, o: ScopeOptions): ResolvedScope {
  const n = normalizeScope(v);
  if (isEmptyScope(n)) return { all: true, channelIds: [], topicIds: [], sourceKinds: [] };
  const channelIds: string[] = [];
  const topicIds: string[] = [];
  const sourceKinds: string[] = [];
  const clusters = new Map(o.clusters.map((c) => [c.id, c]));
  const channels = new Set(o.profiles.filter((p) => p.type === "channel").map((p) => p.id));
  const topics = new Set(o.topics.map((t) => t.id));
  for (const id of n.clusters) {
    const c = clusters.get(id);
    if (!c) continue;
    channelIds.push(...c.channelIds);
    sourceKinds.push(...c.sources);
    topicIds.push(...c.topicIds);
  }
  for (const id of n.topics) if (topics.has(id)) topicIds.push(id);
  for (const id of n.profiles) {
    const src = sourceOfProfile(id);
    if (src) sourceKinds.push(src);
    else if (channels.has(id)) channelIds.push(id);
  }
  return { all: false, channelIds: uniq(channelIds), topicIds: uniq(topicIds), sourceKinds: uniq(sourceKinds) };
}

export function scopeNames(v: ScopeValue, o: ScopeOptions): string[] {
  const pick = <T extends { id: string; name: string }>(list: T[], ids: string[]) => {
    const set = new Set(ids);
    return list.filter((x) => set.has(x.id)).map((x) => x.name);
  };
  return [...pick(o.clusters, v.clusters), ...pick(o.topics, v.topics), ...pick(o.profiles, v.profiles)];
}

export function filterOptions<T extends { name: string; network?: string }>(list: T[], q: string): T[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return list;
  return list.filter((x) => `${x.name} ${x.network ?? ""}`.toLowerCase().includes(needle));
}
