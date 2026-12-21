import { AppError, database, normalizeKeywords } from "./nerveseo-format.ts";
import type { Favorite, KeywordsData, StoredList } from "./nerveseo-keywords-data.ts";
import { keywordRow } from "./nerveseo-keywords-metrics.ts";
import { normalizeKw } from "./nerveseo-keywords-text.ts";
import type { KeywordList, ListItem } from "./nerveseo-keywords-types.ts";

export const MAX_LIST_KEYWORDS = 2000;
export const MAX_LISTS = 100;
const MAX_FAVORITES = 1000;

/** The store keeps only the words; volume, difficulty and the rest are looked up when a list is shown. */
function toList(l: StoredList): KeywordList {
  const rows = l.items.map((i) => keywordRow(i.keyword, l.db));
  const kds = rows.flatMap((r) => (r.kd == null ? [] : [r.kd]));
  return {
    id: l.id,
    name: l.name,
    db: l.db,
    keywords: rows.length,
    volume: rows.length ? rows.reduce((s, r) => s + (r.volume ?? 0), 0) : null,
    avgKd: kds.length ? Math.round(kds.reduce((s, v) => s + v, 0) / kds.length) : null,
    created_at: l.created_at,
    updated_at: l.updated_at,
  };
}
export const listLists = (d: KeywordsData) => [...d.lists].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map(toList);

function stored(d: KeywordsData, id: string) {
  const list = d.lists.find((l) => l.id === id);
  if (!list) throw new AppError("Keyword list not found.");
  return list;
}
export function listItems(d: KeywordsData, id: string): ListItem[] {
  const list = stored(d, id);
  return list.items
    .map((i) => ({ ...keywordRow(i.keyword, list.db), addedFrom: i.addedFrom, addedAt: i.addedAt, metricsAt: i.metricsAt }))
    .sort((a, b) => (b.volume ?? -1) - (a.volume ?? -1) || a.keyword.localeCompare(b.keyword));
}

function cleanName(name: string) {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) throw new AppError("Give the list a name.");
  if (n.length > 80) throw new AppError("List names can be at most 80 characters.");
  return n;
}
const put = (d: KeywordsData, list: StoredList): KeywordsData => ({ ...d, lists: d.lists.map((l) => (l.id === list.id ? list : l)) });
const stamp = () => new Date().toISOString();

export function createList(d: KeywordsData, id: string, name: string, db: string): KeywordsData {
  if (d.lists.length >= MAX_LISTS) throw new AppError(`You can have at most ${MAX_LISTS} keyword lists. Delete one first.`);
  const at = stamp();
  return { ...d, lists: [...d.lists, { id, name: cleanName(name), db: database(db).code, created_at: at, updated_at: at, items: [] }] };
}
export const renameList = (d: KeywordsData, id: string, name: string) => put(d, { ...stored(d, id), name: cleanName(name), updated_at: stamp() });
export function deleteList(d: KeywordsData, id: string): KeywordsData {
  stored(d, id);
  return { ...d, lists: d.lists.filter((l) => l.id !== id) };
}

/** Keywords that are in the list already are skipped and counted. */
export function addToList(d: KeywordsData, id: string, input: string[], addedFrom = "manual") {
  const list = stored(d, id);
  const keywords = normalizeKeywords(input, MAX_LIST_KEYWORDS);
  if (!keywords.length) throw new AppError("Add at least one keyword.");
  const existing = new Set(list.items.map((i) => i.keyword));
  const fresh = keywords.filter((k) => !existing.has(k));
  if (existing.size + fresh.length > MAX_LIST_KEYWORDS)
    throw new AppError(`A list holds at most ${MAX_LIST_KEYWORDS.toLocaleString("en-US")} keywords; this one has ${existing.size.toLocaleString("en-US")}. Add fewer keywords or create another list.`);
  const at = stamp();
  const items = [...list.items, ...fresh.map((keyword) => ({ keyword, addedFrom, addedAt: at, metricsAt: at }))];
  return { data: fresh.length ? put(d, { ...list, items, updated_at: at }) : d, added: fresh.length, skipped: keywords.length - fresh.length };
}
export function removeFromList(d: KeywordsData, id: string, keywords: string[]) {
  const list = stored(d, id);
  const gone = new Set(keywords);
  const items = list.items.filter((i) => !gone.has(i.keyword));
  return { data: put(d, { ...list, items, updated_at: stamp() }), removed: list.items.length - items.length };
}
export function refreshList(d: KeywordsData, id: string) {
  const list = stored(d, id);
  const at = stamp();
  return { data: put(d, { ...list, updated_at: at, items: list.items.map((i) => ({ ...i, metricsAt: at })) }), refreshed: list.items.length };
}

/* ── Saved ideas of Topic Research ── */

const KINDS = ["headline", "question", "subtopic", "related"];
export const listFavorites = (d: KeywordsData) => [...d.favorites].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export type FavoriteInput = { topic: string; db: string; kind: string; text: string; subtopic?: string };
export const favoriteKey = (f: Pick<Favorite, "topic" | "db" | "kind" | "text">) => [f.db, f.topic, f.kind, f.text].join("|");
/** Saves the idea, or takes it out when it was saved before. */
export function toggleFavorite(d: KeywordsData, id: string, input: FavoriteInput) {
  const fav: Favorite = { id, topic: normalizeKw(input.topic), db: database(input.db).code, kind: input.kind, text: input.text.trim().slice(0, 300), subtopic: (input.subtopic ?? "").slice(0, 120), createdAt: stamp() };
  if (!fav.topic || !fav.text || !KINDS.includes(fav.kind)) throw new AppError("Invalid idea.");
  const key = favoriteKey(fav);
  const rest = d.favorites.filter((f) => favoriteKey(f) !== key);
  if (rest.length < d.favorites.length) return { data: { ...d, favorites: rest }, saved: false };
  if (rest.length >= MAX_FAVORITES) throw new AppError("You can save up to 1,000 favorite ideas. Remove some first.");
  return { data: { ...d, favorites: [fav, ...rest] }, saved: true };
}
export const removeFavorite = (d: KeywordsData, id: string): KeywordsData => ({ ...d, favorites: d.favorites.filter((f) => f.id !== id) });
