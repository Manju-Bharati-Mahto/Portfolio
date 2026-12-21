import { AppError, edit, get, logged, newId, nowIso, run } from "../../data/common";
import { slice, writer } from "../../data/listening";
import { need, put } from "../../data/settings";

type Input = { title: string; body: string; category_id: string | null; tags: string[]; status: "draft" | "published" };
export const saveArticleAction = (_brand: string, input: Input, id?: string) =>
  run(() => {
    const title = need(input.title, "Give the article a title.", 200), body = need(input.body, "Write the article.", 100_000), old = get().listening.articles.find((a) => a.id === id), key = old?.id ?? newId();
    const row = { views: 0, author: writer(), created_at: nowIso(), ...old, ...input, title, body, tags: input.tags.slice(0, 12), id: key, updated_at: nowIso() };
    edit((d) => logged(slice(d, { articles: put(d.listening.articles, row) }), "Knowledge base", old ? "Edited an article" : "Added an article", title, `/cx/knowledge?article=${key}`));
    return { id: key };
  });
export const deleteArticleAction = (_brand: string, id: string) => run(() => (edit((d) => slice(d, { articles: d.listening.articles.filter((a) => a.id !== id) })), null));
export const countViewAction = (id: string) => edit((d) => slice(d, { articles: d.listening.articles.map((a) => (a.id === id ? { ...a, views: a.views + 1 } : a)) }));
export const saveCategoryAction = (_brand: string, input: { id?: string; name: string; parent_id?: string | null }) =>
  run(() => {
    const name = need(input.name, "Name the category.", 80), cats = get().listening.categories, parent = input.parent_id ?? null;
    if (cats.some((c) => c.id !== input.id && c.parent_id === parent && c.name.toLowerCase() === name.toLowerCase())) throw new AppError("There is already a category with that name here.");
    edit((d) => slice(d, { categories: put(d.listening.categories, { id: input.id ?? newId(), name, parent_id: parent }) }));
    return null;
  });
/** Articles of a deleted category stay and become uncategorised. Its sub-categories move up. */
export const deleteCategoryAction = (_brand: string, id: string) =>
  run(() => (edit((d) => slice(d, { categories: d.listening.categories.filter((c) => c.id !== id).map((c) => (c.parent_id === id ? { ...c, parent_id: null } : c)), articles: d.listening.articles.map((a) => (a.category_id === id ? { ...a, category_id: null } : a)) })), null));

export type ImportResult = { source: string; ok: boolean; title?: string; error?: string };
/** Reads text files on this computer. Links, PDFs and Word files need the server, so they say so. */
export const importArticlesAction = (brand: string, files: File[], links: string, category: string | null) =>
  run(async () => {
    const results: ImportResult[] = [];
    for (const f of files) {
      if (!/\.(txt|md|csv|html?)$/i.test(f.name)) results.push({ source: f.name, ok: false, error: "The demo reads text, Markdown and HTML files only." });
      else {
        const text = (await f.text()).replace(/<[^>]+>/g, " ").trim(), title = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
        const r = await saveArticleAction(brand, { title, body: text.slice(0, 100_000), category_id: category, tags: [], status: "published" });
        results.push(r.ok ? { source: f.name, ok: true, title } : { source: f.name, ok: false, error: r.error });
      }
    }
    for (const l of links.split(/\s+/).filter(Boolean).slice(0, 60)) results.push({ source: l, ok: false, error: "The demo does not open links, so this was not read." });
    if (!results.length) throw new AppError("Choose files or paste links.");
    return results;
  });
