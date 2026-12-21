import { uid } from "../../../session";
import { act, edit, now } from "../store";
import { AppError } from "@/lib/demos/nerveseo-format";
import type { KeywordsData } from "@/lib/demos/nerveseo-keywords-data";
import { ideaPool, selectIdeas } from "@/lib/demos/nerveseo-keywords-ideas";
import { addToList, createList, deleteList, refreshList, removeFromList, renameList } from "@/lib/demos/nerveseo-keywords-lists";
import { normalizeKw } from "@/lib/demos/nerveseo-keywords-text";

const save = (keywords: KeywordsData) => edit((d) => ({ ...d, keywords }));

export const createListAction = (input: { name: string; db: string; keywords?: string[]; from?: string }) =>
  act(() => {
    const id = uid();
    const empty = createList(now().keywords, id, input.name, input.db);
    if (!input.keywords?.length) {
      save(empty);
      return { id, added: 0, skipped: 0 };
    }
    const { data, added, skipped } = addToList(empty, id, input.keywords, input.from);
    save(data);
    return { id, added, skipped };
  });

export const addKeywordsAction = (listId: string, keywords: string[], from = "manual") =>
  act(() => {
    const { data, added, skipped } = addToList(now().keywords, listId, keywords, from);
    save(data);
    return { id: listId, added, skipped };
  });

export const removeKeywordsAction = (listId: string, keywords: string[]) =>
  act(() => {
    const { data, removed } = removeFromList(now().keywords, listId, keywords);
    save(data);
    return { removed };
  });

export const renameListAction = (listId: string, name: string) =>
  act(() => {
    save(renameList(now().keywords, listId, name));
    return null;
  });

export const deleteListAction = (listId: string) =>
  act(() => {
    save(deleteList(now().keywords, listId));
    return null;
  });

export const refreshListAction = (listId: string) =>
  act(() => {
    const { data, refreshed } = refreshList(now().keywords, listId);
    save(data);
    return { refreshed };
  });

/** Makes a list out of the ideas the Keyword Magic Tool finds for a seed. */
export const createListFromSeedAction = (input: { seed: string; db: string; size: number }) =>
  act(() => {
    const seed = normalizeKw(input.seed);
    if (!seed || seed.length > 80 || !/[\p{L}\p{N}]/u.test(seed)) throw new AppError("Enter a seed keyword (up to 80 characters).");
    const pool = ideaPool(seed, input.db);
    const ideas = selectIdeas(pool, "broad", false, input.size).rows.map((r) => r.keyword);
    if (!ideas.length) throw new AppError("No keyword ideas were found for that seed.");
    const id = uid();
    const { data, added } = addToList(createList(now().keywords, id, seed, pool.db), id, ideas, "keyword-magic-tool");
    save(data);
    return { id, added };
  });
