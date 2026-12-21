import type { CxTopic } from "@/lib/demos/nerveseo-cx";
import { NO_OPTIONS, type TopicOptions } from "@/lib/demos/nerveseo-cx-listening-seed";
import { AppError, agentName, edit, get, logged, newId, nowIso, run } from "../../../data/common";
import { change, fetchMentions, slice } from "../../../data/listening";
import { unfit } from "../../../model/listening/data";
import { LISTEN_SOURCES, TOPIC_KINDS, parseAppId, type TopicKind } from "../../../model/listening/sources";
import { cleanTerms, isFetchFrequency, normalizeSite } from "../../../model/listening/topic-query";
import { fetchNowAction } from "../actions";

export interface TopicInput extends TopicOptions {
  name: string;
  kind: TopicKind;
  keywords: string[];
  andContains: string[];
  excluded: string[];
  sources: string[];
  active: boolean;
}
const open = (id: string) => `/cx/listening/topics?topic=${id}`;
const topicOf = (id: string) => {
  const t = get().topics.find((x) => x.id === id);
  if (!t) throw new AppError("Topic not found.");
  return t;
};

/**
 * Creates or changes a topic. Stored mentions its new exclusions rule out are removed, unless somebody is
 * already working on them in a ticket. A new active topic looks for mentions straight away.
 */
export const saveTopicEditorAction = async (_brand: string, input: TopicInput, id?: string) =>
  run(() => {
    const name = input.name.trim().slice(0, 80);
    const contains = cleanTerms(input.keywords);
    if (!name) throw new AppError("Name the topic.");
    if (!contains.length) throw new AppError("Add at least one CONTAINS keyword.");
    if (!TOPIC_KINDS.includes(input.kind)) throw new AppError("Choose a type.");
    if (get().topics.some((t) => t.id !== id && t.name.toLowerCase() === name.toLowerCase())) throw new AppError(`There is already a topic called “${name}”.`);
    const badApp = input.appIds.find((a) => !parseAppId(a));
    if (badApp) throw new AppError(`“${badApp}” is not an App Store app id.`);
    const badSite = input.excludeSites.find((s) => !normalizeSite(s));
    if (badSite) throw new AppError(`“${badSite}” is not a website address.`);
    const old = id ? topicOf(id) : null;
    const topic: CxTopic = {
      id: id ?? newId(), name, kind: input.kind, contains, andContains: cleanTerms(input.andContains, 200), notContains: cleanTerms(input.excluded), sources: input.sources.length ? input.sources : LISTEN_SOURCES.filter((s) => s !== "hackernews"), active: input.active,
      created_by: old?.created_by ?? agentName(get(), get().me) ?? "", created_at: old?.created_at ?? nowIso(),
    };
    const options: TopicOptions = {
      languages: input.languages, countries: input.countries, excludeAuthors: cleanTerms(input.excludeAuthors, 200), excludeSites: input.excludeSites.map(normalizeSite), appIds: input.appIds.slice(0, 5), minFollowers: Math.max(0, Math.round(input.minFollowers)), verifiedOnly: input.verifiedOnly,
      fetchFrequency: isFetchFrequency(input.fetchFrequency) ? input.fetchFrequency : "hourly", objective: input.objective.trim().slice(0, 1000),
    };
    // Only the exclusions clean up what is stored. Changed keywords count from the next fetch.
    const spec = { contains: [], andContains: [], excluded: topic.notContains, excludeAuthors: options.excludeAuthors, excludeSites: options.excludeSites, countries: [], languages: [], minFollowers: 0, verifiedOnly: false };
    const gone = old ? new Set(get().mentions.filter((m) => m.topic_id === topic.id && !m.ticket_id && unfit({ ...m, source: "news" }, spec)).map((m) => m.id)) : new Set<string>();
    edit((d) => {
      const next = { ...d, topics: old ? d.topics.map((t) => (t.id === topic.id ? topic : t)) : [...d.topics, topic], mentions: gone.size ? d.mentions.filter((m) => !gone.has(m.id)) : d.mentions };
      return logged(slice(next, { topicOptions: { ...d.listening.topicOptions, [topic.id]: options } }), "Listening", old ? "Changed a topic" : "Created a topic", name, open(topic.id));
    });
    const found = !old && topic.active ? change((d) => fetchMentions(d, topic.id)).found : 0;
    return { id: topic.id, found, removed: gone.size };
  });

export const duplicateTopicEditorAction = async (_brand: string, id: string) =>
  run(() => {
    const t = topicOf(id);
    const copy = newId();
    const taken = new Set(get().topics.map((x) => x.name.toLowerCase()));
    let name = `${t.name} (copy)`;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${t.name} (copy ${n})`;
    edit((d) => logged(slice({ ...d, topics: [...d.topics, { ...t, id: copy, name, active: false, created_by: agentName(d, d.me) ?? "", created_at: nowIso() }] }, { topicOptions: { ...d.listening.topicOptions, [copy]: d.listening.topicOptions[id] ?? NO_OPTIONS } }), "Listening", "Duplicated a topic", name, open(copy)));
    return copy;
  });

/** The mentions stay, without a topic. Clusters and crisis events forget it too. */
export const deleteTopicEditorAction = async (_brand: string, id: string) =>
  run(() => {
    const { name } = topicOf(id);
    edit((d) => {
      const topicOptions = { ...d.listening.topicOptions };
      delete topicOptions[id];
      const next = {
        ...d, topics: d.topics.filter((t) => t.id !== id), clusters: d.clusters.map((c) => ({ ...c, topicIds: c.topicIds.filter((t) => t !== id) })), mentions: d.mentions.map((m) => (m.topic_id === id ? { ...m, topic_id: "" } : m)), tickets: d.tickets.map((t) => (t.topic_id === id ? { ...t, topic_id: null } : t)),
      };
      return logged(slice(next, { topicOptions, boards: d.listening.boards.map((b) => ({ ...b, streams: b.streams.filter((s) => s.topic !== id) })) }), "Listening", "Deleted a topic", name, "/cx/settings/topics");
    });
    return null;
  });

export const setTopicActiveAction = async (_brand: string, id: string, active: boolean) =>
  run(() => {
    const { name } = topicOf(id);
    edit((d) => logged({ ...d, topics: d.topics.map((t) => (t.id === id ? { ...t, active } : t)) }, "Listening", active ? "Activated a topic" : "Paused a topic", name, open(id)));
    return null;
  });

export const fetchTopicsNowAction = fetchNowAction;
