import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { cleanContent, MEDIA_PATH, mediaRefs, type SiteContent } from "@/lib/content";
import { bundled } from "@/config/portfolio.data";
import { blobSha } from "./gitsha";

/**
 * Where the live content is kept.
 *
 * github: content/site.json and content/media/… in the repository, read and written
 *   through the GitHub API with a token that can change only this repository. A save
 *   is one commit. This is the mode for the deployed site.
 * disk: the same files on this computer. Writable only while developing, so the
 *   editor can be tried without GitHub. On a deployed site without GitHub settings,
 *   it serves the copy built into the site and saving is turned off.
 */
export type Mode = "github" | "disk";

export interface Stored {
  /** Git's id for the content file, so a save can tell if someone else saved first */
  version: string;
  content: SiteContent;
}

export class Conflict extends Error {}

const env = () => ({
  token: process.env.GITHUB_CONTENT_TOKEN ?? "",
  repo: process.env.GITHUB_REPO ?? "",
  branch: process.env.GITHUB_BRANCH || "main",
});

export function mode(): Mode {
  const { token, repo } = env();
  return token && /^[\w.-]+\/[\w.-]+$/.test(repo) ? "github" : "disk";
}

export const canSave = () => mode() === "github" || process.env.NODE_ENV === "development";

const CONTENT_FILE = "content/site.json";
/** The last content read from GitHub, kept briefly so a busy page costs one request. */
let cache: { at: number; stored: Stored } | null = null;
const FRESH_FOR = 10_000;
const MAX_FILE = 4 * 1024 * 1024;


export function serialize(content: SiteContent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(cleanContent(content), null, 2)}\n`);
}

/* ── GitHub ──────────────────────────────────────────────────────────────── */

class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function gh<T>(route: string, init: { method?: string; body?: unknown; raw?: boolean } = {}): Promise<T> {
  const { token, repo } = env();
  const response = await fetch(`https://api.github.com/repos/${repo}${route}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: init.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "portfolio-editor",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new GitHubError(response.status, `GitHub answered ${response.status} for ${route.split("?")[0]}`);
  return (init.raw ? new Uint8Array(await response.arrayBuffer()) : await response.json()) as T;
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

async function githubRead(ref: string): Promise<Stored> {
  try {
    const bytes = await gh<Uint8Array>(`/contents/${encodePath(CONTENT_FILE)}?ref=${encodeURIComponent(ref)}`, { raw: true });
    return { version: blobSha(bytes), content: cleanContent(JSON.parse(new TextDecoder().decode(bytes))) };
  } catch (error) {
    // Before the first save the file may not be in the repository yet.
    if (error instanceof GitHubError && error.status === 404) return bundledStored();
    throw error;
  }
}

async function githubCommit(base: string, next: SiteContent, uploads: Record<string, string>): Promise<Stored> {
  const { branch } = env();
  for (let attempt = 0; ; attempt++) {
    const head = await gh<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(branch)}`);
    const commit = await gh<{ tree: { sha: string } }>(`/git/commits/${head.object.sha}`);
    const current = await githubRead(head.object.sha);
    if (current.version !== base) throw new Conflict("The content changed since you opened it.");

    const bytes = serialize(next);
    const kept = mediaRefs(next);
    const entries: { path: string; mode: "100644"; type: "blob"; sha?: string | null; content?: string }[] = [
      { path: CONTENT_FILE, mode: "100644", type: "blob", content: new TextDecoder().decode(bytes) },
      ...Object.entries(uploads).filter(([p]) => kept.has(p)).map(([p, sha]) => ({ path: `content/${p}`, mode: "100644" as const, type: "blob" as const, sha })),
    ];
    const removed = [...mediaRefs(current.content)].filter((p) => !kept.has(p)).map((p) => ({ path: `content/${p}`, mode: "100644" as const, type: "blob" as const, sha: null }));

    let tree: { sha: string };
    try {
      tree = await gh("/git/trees", { method: "POST", body: { base_tree: commit.tree.sha, tree: [...entries, ...removed] } });
    } catch (error) {
      // A removed file that is already gone makes GitHub refuse the whole tree.
      if (!(error instanceof GitHubError) || error.status !== 422 || !removed.length) throw error;
      tree = await gh("/git/trees", { method: "POST", body: { base_tree: commit.tree.sha, tree: entries } });
    }
    const made = await gh<{ sha: string }>("/git/commits", {
      method: "POST",
      body: { message: "Update portfolio content from the site editor", tree: tree.sha, parents: [head.object.sha] },
    });
    try {
      await gh(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: { sha: made.sha, force: false } });
    } catch (error) {
      // Someone pushed in between: build the commit again on top of theirs.
      if (error instanceof GitHubError && error.status === 422 && attempt < 2) continue;
      throw error;
    }
    const saved = { version: blobSha(bytes), content: cleanContent(next) };
    cache = { at: Date.now(), stored: saved };
    return saved;
  }
}

/* ── This computer ───────────────────────────────────────────────────────── */

const root = () => path.join(process.cwd(), "content");
const onDisk = (p: string) => path.join(root(), ...p.split("/"));

function bundledStored(): Stored {
  return { version: blobSha(serialize(bundled)), content: bundled };
}

async function diskRead(): Promise<Stored> {
  try {
    const bytes = new Uint8Array(await readFile(onDisk("site.json")));
    return { version: blobSha(bytes), content: cleanContent(JSON.parse(new TextDecoder().decode(bytes))) };
  } catch {
    return bundledStored();
  }
}

async function diskCommit(base: string, next: SiteContent): Promise<Stored> {
  const current = await diskRead();
  if (current.version !== base) throw new Conflict("The content changed since you opened it.");
  const bytes = serialize(next);
  await writeFile(onDisk("site.json"), bytes);
  const kept = mediaRefs(next);
  for (const p of mediaRefs(current.content)) if (!kept.has(p)) await unlink(onDisk(p)).catch(() => {});
  return { version: blobSha(bytes), content: cleanContent(next) };
}

/* ── What the routes call ────────────────────────────────────────────────── */


/** The live content. Kept for ten seconds unless `fresh` is set. */
export async function readContent(fresh = false): Promise<Stored> {
  if (mode() === "disk") return diskRead();
  if (!fresh && cache && Date.now() - cache.at < FRESH_FOR) return cache.stored;
  const stored = await githubRead(env().branch);
  cache = { at: Date.now(), stored };
  return stored;
}

/** An uploaded file's bytes, or null if there is no such file. */
export async function readMedia(p: string): Promise<Uint8Array | null> {
  if (!MEDIA_PATH.test(p)) return null;
  try {
    if (mode() === "disk") return new Uint8Array(await readFile(onDisk(p)));
    return await gh<Uint8Array>(`/contents/${encodePath(`content/${p}`)}?ref=${encodeURIComponent(env().branch)}`, { raw: true });
  } catch (error) {
    if (error instanceof GitHubError && error.status !== 404) throw error;
    return null;
  }
}

/**
 * Stores an upload ahead of the save that uses it, and returns its id. On GitHub
 * it is not part of any commit until then, so an upload that is never saved leaves
 * nothing behind.
 */
export async function putMedia(p: string, bytes: Uint8Array): Promise<string> {
  if (!MEDIA_PATH.test(p) || bytes.byteLength > MAX_FILE) throw new Error("Not a file the site can keep.");
  if (mode() === "disk") {
    await mkdir(path.dirname(onDisk(p)), { recursive: true });
    await writeFile(onDisk(p), bytes);
    return blobSha(bytes);
  }
  const made = await gh<{ sha: string }>("/git/blobs", { method: "POST", body: { content: Buffer.from(bytes).toString("base64"), encoding: "base64" } });
  return made.sha;
}

/** Saves the content as one change, unless someone else saved since `base`. */
export async function commitContent(base: string, next: SiteContent, uploads: Record<string, string>): Promise<Stored> {
  if (mode() === "disk") return diskCommit(base, next);
  return githubCommit(base, next, uploads);
}
