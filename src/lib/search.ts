/**
 * The search engine inside Internet Explorer.
 *
 * Results are live and need no key: Wikipedia and Wikimedia Commons, plus Mwmbl, a non-profit index of the open web.
 * The visitor's browser asks them directly, so nothing typed passes through this site.
 * The pure parts are checked in tests/search.test.ts.
 */
import { portfolio } from "../config/portfolio.data.ts";
import type { AppId } from "../config/apps.registry";

/** ".demo" is not a real domain ending, so this address leads nowhere outside this browser. */
export const ENGINE = { name: "Lookabout", host: "lookabout.demo" };
export const PAGE_SIZE = 10;
const FROM_WEB = 6;
/** Wikipedia refuses to look further than this many results in. */
const DEEPEST = 10_000;

export type SearchTab = "all" | "images" | "mine";
export interface Query {
  q: string;
  tab: SearchTab;
  /** Counts from 1 */
  page: number;
}

export function searchUrl({ q, tab = "all", page = 1 }: { q: string; tab?: SearchTab; page?: number }) {
  const p = new URLSearchParams({ q: q.trim().slice(0, 200) });
  if (tab !== "all") p.set("show", tab);
  if (page > 1) p.set("page", String(page));
  return `https://${ENGINE.host}/search?${p}`;
}
export function readSearch(url: URL): Query {
  const show = url.searchParams.get("show");
  const page = Number(url.searchParams.get("page"));
  return {
    q: (url.searchParams.get("q") ?? "").trim().slice(0, 200),
    tab: show === "images" || show === "mine" ? show : "all",
    page: Number.isInteger(page) ? Math.min(Math.max(page, 1), DEEPEST / PAGE_SIZE) : 1,
  };
}

/* ── Text ──────────────────────────────────────────────────────────────── */

export interface Run {
  text: string;
  bold: boolean;
}
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (all, dec, hex, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });

/** Wikipedia marks matches with HTML. This reads it as plain text with bold runs, so no outside HTML is ever put on the page. */
export function runsOf(html: string): Run[] {
  return html
    .split(/(<span class="searchmatch">.*?<\/span>)/s)
    .map((part) => ({ text: decode(part.replace(/<[^>]*>/g, "")), bold: part.startsWith('<span class="searchmatch">') }))
    .filter((r) => r.text);
}

const wordsOf = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) ?? [];
const SMALL = new Set(["a", "an", "the", "of", "in", "on", "to", "for", "and", "or", "is", "are", "what", "who", "how", "by", "my", "me"]);
/** The words that matter. If every word is a small one ("the who"), all of them do. */
function keywords(q: string) {
  const all = wordsOf(q);
  const main = all.filter((w) => !SMALL.has(w));
  return main.length ? main : all;
}
/** Short words must match exactly, so "C" finds the language and not every word with a c. */
const has = (words: string[], k: string) => words.some((w) => (k.length < 3 ? w === k : w.startsWith(k)));

/* ── SafeSearch: this is a portfolio, so adult results are always left out ─ */

const ADULT = /porn|xxx|xvideo|xnxx|hentai|nsfw|onlyfans|camgirl|\b(?:sex|sexy|nude|nudes|nudity|erotic|erotica|escorts?|milf|boobs?|penis|vagina|fetish|bdsm|blowjob|orgasm|masturbat\w*)\b/i;
export const isAdult = (text: string) => ADULT.test(text);

/* ── This portfolio ────────────────────────────────────────────────────── */

export interface Mine {
  title: string;
  line: string;
  /** Opens the project, or else the desktop window that holds it */
  project?: string;
  app?: AppId;
}
const library = (): (Mine & { words: string[]; first: string[] })[] => [
  ...portfolio.projects.map((p) => ({ title: p.name, line: p.tagline, project: p.id, more: [p.description, p.role, ...p.stack, portfolio.name, "project projects"] })),
  { title: `About ${portfolio.name}`, line: `${portfolio.role}, ${portfolio.location}`, app: "about" as const, more: [portfolio.about] },
  { title: "Resume", line: portfolio.resume.summary, app: "resume" as const, more: ["cv hire experience"] },
  { title: "Contact", line: "Send a message", app: "contact" as const, more: ["email mail hire", ...portfolio.socials.map((s) => s.label)] },
  ...portfolio.skills.map((g) => ({ title: `Skills: ${g.label}`, line: g.items.map((s) => s.name).join(", "), app: "skills" as const, more: [] })),
  ...portfolio.certifications.map((c) => ({ title: c.title, line: c.detail, app: "skills" as const, more: ["certification certificate"] })),
  ...portfolio.journey.map((m) => ({ title: m.title, line: m.place, app: "journey" as const, more: [m.detail] })),
  ...portfolio.media.folders.map((f) => ({ title: f.name, line: f.blurb, app: "hobbies" as const, more: ["media photos pictures", ...f.photos.map((p) => `${p.title} ${p.story}`)] })),
  ...portfolio.books.map((b) => ({ title: b.title, line: b.author ? `by ${b.author}` : "Books", app: "books" as const, more: ["book books reading", b.about, b.review] })),
].map(({ more, ...m }) => ({ ...m, first: wordsOf(m.title), words: wordsOf([m.title, m.line, ...more].join(" ")) }));

/** GUARANTEE: everything returned contains every keyword. Matches in the title come first. */
export function searchMine(q: string): Mine[] {
  const keys = keywords(q);
  if (!keys.length) return [];
  const all = library();
  const hits = all.filter((m) => keys.every((k) => has(m.words, k)));
  const rank = (m: ReturnType<typeof library>[number]) => keys.filter((k) => has(m.first, k)).length;
  return hits.sort((a, b) => rank(b) - rank(a));
}

/* ── The web ───────────────────────────────────────────────────────────── */

export interface Result {
  title: Run[];
  url: string;
  text: Run[];
  /** Wikipedia can be read inside this browser. Other sites may refuse, so they open in the visitor's own. */
  inside: boolean;
}

/**
 * Which results go on a page, when the web index has `web` of them.
 * GUARANTEE: turning the pages shows every result of both sources once, in order.
 * WHY: pages before this one hold PAGE_SIZE each, of which min(web, FROM_WEB * before) came
 *      from the web; the rest came from Wikipedia, so that is exactly where Wikipedia resumes.
 */
export function shares(web: number, page: number) {
  const before = page - 1;
  const webFrom = Math.min(web, FROM_WEB * before);
  const webTo = Math.min(web, FROM_WEB * page);
  const wikiFrom = PAGE_SIZE * before - webFrom;
  return { webFrom, webTo, wikiFrom, wikiTo: wikiFrom + PAGE_SIZE - (webTo - webFrom) };
}

/** Takes turns between the two lists, starting with Wikipedia only if its top article is what was asked for. */
export function weave(wiki: Result[], web: Result[], q: string): Result[] {
  const top = wordsOf(wiki[0]?.title.map((r) => r.text).join("") ?? "");
  const [a, b] = wiki.length && keywords(q).every((k) => has(top, k)) ? [wiki, web] : [web, wiki];
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter((r) => r !== undefined);
}

/** Answers are kept, so going back or turning a page is instant. A failed one is forgotten, so it can be tried again. */
const kept = new Map<string, Promise<unknown>>();
function ask<T>(url: string): Promise<T> {
  let answer = kept.get(url);
  if (!answer) {
    answer = fetch(url, { signal: AbortSignal.timeout(9000), referrerPolicy: "no-referrer", credentials: "omit" }).then((r) => {
      if (!r.ok) throw new Error(`Search answered ${r.status}`);
      return r.json();
    });
    if (kept.size >= 60) kept.delete(kept.keys().next().value!);
    kept.set(url, answer);
    answer.catch(() => kept.delete(url));
  }
  return answer as Promise<T>;
}
const wikimedia = <T>(host: string, params: Record<string, string>) =>
  ask<T>(`https://${host}/w/api.php?${new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...params })}`);
const wikipedia = <T>(params: Record<string, string>) => wikimedia<T>("en.wikipedia.org", params);
const articleUrl = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

async function wikiResults(q: string, from: number) {
  interface Answer { query?: { searchinfo?: { totalhits?: number; suggestion?: string }; search: { title: string; snippet: string }[] } }
  const { query } = await wikipedia<Answer>({ action: "query", list: "search", srsearch: q, srlimit: String(PAGE_SIZE), sroffset: String(from), srinfo: "totalhits|suggestion", srprop: "snippet" });
  return {
    total: query?.searchinfo?.totalhits ?? 0,
    suggestion: query?.searchinfo?.suggestion ?? "",
    list: (query?.search ?? []).map(({ title, snippet }): Result => ({ title: [{ text: `${title} - Wikipedia`, bold: false }], url: articleUrl(title), text: runsOf(`${snippet}...`), inside: true })),
  };
}

interface WebRow { url: string; title: { value: string; is_bold: boolean }[]; extract: { value: string; is_bold: boolean }[] }
const plain = (runs: Run[]) => runs.map((r) => r.text).join("");
/** Drops adult pages, copies, Wikipedia (asked separately) and anything that is not a web address. Best matches first. */
export function webResults(rows: WebRow[], q: string): Result[] {
  const keys = keywords(q);
  const seen = new Set<string>();
  const list: { r: Result; score: number }[] = [];
  for (const row of rows) {
    if (!URL.canParse(row.url)) continue;
    const url = new URL(row.url);
    const id = url.hostname.replace(/^www\./, "") + url.pathname.replace(/\/$/, "") + url.search;
    const [title, text] = [row.title, row.extract].map((part) => part.map((s) => ({ text: s.value, bold: s.is_bold })));
    const words = plain(title) + " " + plain(text);
    if (!/^https?:$/.test(url.protocol) || url.hostname.endsWith("wikipedia.org") || seen.has(id) || isAdult(`${url.href} ${words}`)) continue;
    seen.add(id);
    const [found, named] = [wordsOf(`${words} ${url.hostname}`), wordsOf(plain(title))];
    list.push({ r: { title: plain(title).trim() ? title : [{ text: url.hostname, bold: false }], url: url.href, text, inside: false }, score: keys.filter((k) => has(found, k)).length + keys.filter((k) => has(named, k)).length });
  }
  return list.sort((a, b) => b.score - a.score).map((x) => x.r);
}
const fromWeb = async (q: string) => webResults(await ask<WebRow[]>(`https://api.mwmbl.org/api/v1/search/?${new URLSearchParams({ s: q })}`), q);

export interface Answer {
  results: Result[];
  total: number;
  pages: number;
  suggestion: string;
  seconds: number;
}
/** If one source is down, the other still answers. Fails only if both do. */
export async function searchWeb(q: string, page: number): Promise<Answer> {
  const start = performance.now();
  const web = fromWeb(q).catch(() => null);
  // The first page always starts both sources at 0, so neither has to wait for the other.
  const from = page === 1 ? 0 : shares((await web)?.length ?? 0, page).wikiFrom;
  const [sites, wiki] = await Promise.all([web, from < DEEPEST ? wikiResults(q, from).catch(() => null) : null]);
  if (!sites && !wiki) throw new Error("No search source answered");
  const at = shares(sites?.length ?? 0, page);
  const total = (sites?.length ?? 0) + (wiki?.total ?? 0);
  return {
    results: weave(wiki?.list.slice(0, at.wikiTo - at.wikiFrom) ?? [], sites?.slice(at.webFrom, at.webTo) ?? [], q),
    total,
    pages: Math.ceil(Math.min(total, DEEPEST) / PAGE_SIZE),
    suggestion: wiki?.suggestion ?? "",
    seconds: (performance.now() - start) / 1000,
  };
}

export interface Fact { title: string; kind: string; text: string; image?: string; url: string }
/** The article with exactly this name, for the panel beside the results. */
export async function factAbout(q: string): Promise<Fact | null> {
  interface Found { query?: { pages?: { title: string; missing?: boolean; description?: string; extract?: string; thumbnail?: { source: string }; pageprops?: object }[] } }
  const { query } = await wikipedia<Found>({ action: "query", titles: q.replace(/\|/g, " "), redirects: "1", prop: "extracts|pageimages|description|pageprops", exintro: "1", explaintext: "1", exchars: "320", piprop: "thumbnail", pithumbsize: "330", ppprop: "disambiguation" });
  const p = query?.pages?.[0];
  return p?.extract && !p.missing && !p.pageprops ? { title: p.title, kind: p.description ?? "", text: p.extract, image: p.thumbnail?.source, url: articleUrl(p.title) } : null;
}

export interface Photo { title: string; src: string; width: number; height: number; url: string }
/** Photos and pictures from Wikimedia Commons, all free to look at and most free to use. */
export async function searchImages(q: string): Promise<Photo[]> {
  interface Found { query?: { pages?: { title: string; index: number; imageinfo?: { thumburl?: string; width: number; height: number; descriptionurl: string }[] }[] } }
  const { query } = await wikimedia<Found>("commons.wikimedia.org", { action: "query", generator: "search", gsrsearch: `${q} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "48", prop: "imageinfo", iiprop: "url|size", iiurlwidth: "330" });
  return (query?.pages ?? [])
    .sort((a, b) => a.index - b.index)
    .flatMap(({ title, imageinfo: [i] = [] }) => (i?.thumburl && !isAdult(title) ? [{ title: title.replace(/^File:|\.\w+$/g, ""), src: i.thumburl, width: i.width, height: i.height, url: i.descriptionurl }] : []));
}

/** Searches that start like this one. */
export async function suggest(q: string): Promise<string[]> {
  if (q.trim().length < 2 || isAdult(q)) return [];
  const [, titles] = await wikipedia<[string, string[]]>({ action: "opensearch", search: q.trim(), limit: "9" });
  return titles.filter((t) => t.toLowerCase() !== q.trim().toLowerCase() && !isAdult(t)).slice(0, 8);
}
