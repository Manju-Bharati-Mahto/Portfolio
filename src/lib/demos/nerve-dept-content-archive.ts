/** Past work: reading the team's old tracker sheet into one entry per topic. */
import type { ArchiveCell, ArchiveEntryPreview, ArchiveRole, ArchiveTabPreview, StoredDoc } from "./nerve-dept-content.ts";
import type { ArchiveRecord, ContentData } from "./nerve-dept-content-desk.ts";
import { nameOf } from "./nerve-dept-content-desk.ts";
import { patched, type Step } from "./nerve-dept-content-work.ts";

export interface TabParse extends ArchiveTabPreview { all: ArchiveEntryPreview[] }

/** What a column heading means. Order matters: "Blog live link" is the live link, not a draft. */
export function roleOfHeader(header: string): { role: ArchiveRole; by: string | null } {
  const h = header.trim().toLowerCase();
  const by = header.match(/(?:prepared|written|drafted)\s+by\s+(.+)$/i);
  const role = ([
    ["live", /\blive\b|published|website link/], ["medium", /\bmedium\b/], ["photos", /\b(photos?|images?|pictures?|gallery)\b/], ["status", /\bstatus\b/],
    ["draft", /\b(prepared by|written by|drafted by|writer|articles?|drafts?|blogs?)\b/], ["raw", /\b(raw|information|info|reports?|source|notes?)\b/], ["topic", /\b(topic|content name|title|events?)\b|^name$/],
  ] as const).find(([, words]) => words.test(h))?.[0] ?? "other";
  return { role, by: role === "draft" && by ? by[1].trim() : null };
}

const NOTHING = /^(?:[-–—._/]+|n\/?a|nil|none|tbd)$/i;
const same = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** One tab of the sheet. It finds its own heading row, and a row with no topic continues the one above. */
export function parseTab(tab: string, rows: string[][]): TabParse {
  const score = (row: string[]) => row.filter((c) => c.trim() && c.length <= 40 && !/^https?:/.test(c) && roleOfHeader(c).role !== "other").length;
  const best = rows.slice(0, 6).reduce((top, row, i) => (score(row) > Math.max(1, top < 0 ? 0 : score(rows[top])) ? i : top), -1);
  const width = Math.max(0, ...rows.map((r) => r.length));
  const columns = Array.from({ length: width }, (_, index) => { const header = rows[best]?.[index]?.trim() ?? ""; return { index, header: header || `Column ${index + 1}`, ...(header ? roleOfHeader(header) : { role: "other" as const, by: null }) }; });
  const topic = columns.find((c) => c.role === "topic") ?? columns[0];
  if (topic) topic.role = "topic";
  const all: ArchiveEntryPreview[] = [];
  const seen: Record<string, number> = {};
  for (let i = best + 1; i < rows.length; i++) {
    const title = rows[i][topic.index]?.trim() ?? "";
    if (!rows[i].some((c) => c.trim())) continue;
    if (title || !all.length) {
      const key = same(title || "(untitled)");
      seen[key] = (seen[key] ?? 0) + 1;
      all.push({ key: `${same(tab)}/${key}/${seen[key]}`, tab, row: i + 1, topic: title || "(untitled)", status: "", cells: [], rows: 0 });
    }
    const entry = all[all.length - 1];
    entry.rows++;
    for (const c of columns) {
      const text = rows[i][c.index]?.trim() ?? "";
      if (c === topic || !text || NOTHING.test(text)) continue;
      if (c.role === "status" && !entry.status) entry.status = text;
      const url = text.match(/https?:\/\/[^\s"'<>]+/)?.[0] ?? null;
      entry.cells.push({ role: c.role, label: c.header, text, url, by: c.by, row: i + 1 });
    }
  }
  const entries = all.filter((e) => e.cells.length);
  const links = entries.flatMap((e) => e.cells).filter((c) => c.url);
  return { tab, header_row: best < 0 ? null : best + 1, skipped: all.length - entries.length, entries: entries.length, rows: entries.reduce((n, e) => n + e.rows, 0), links: links.length, google_files: links.filter((c) => isDoc(c)).length, columns, sample: entries.slice(0, 3), all: entries };
}
const isDoc = (c: ArchiveCell) => /\/\/(docs|drive)\./.test(c.url ?? "") && c.role !== "photos";

export function recordOf(e: ArchiveEntryPreview, id: string, importId: string, now: string): ArchiveRecord {
  const first = (role: ArchiveRole) => e.cells.find((c) => c.role === role && c.url);
  return {
    id, tab: e.tab, row_no: e.row, topic: e.topic, status: e.status, cells: e.cells, raw_url: first("raw")?.url ?? null, live_url: first("live")?.url ?? null, live_text: e.cells.find((c) => c.role === "live")?.text ?? null,
    medium_url: first("medium")?.url ?? null, photos_url: first("photos")?.url ?? null, writers: [...new Set(e.cells.flatMap((c) => (c.role === "draft" && c.by ? [c.by] : [])))], import_id: importId, updated_at: now,
  };
}
/** The linked documents of an entry, as copies kept in Nerve. One that can't be opened says so. */
export const copiesOf = (r: ArchiveRecord, now: string, id: () => string, by: string | null): StoredDoc[] => r.cells.filter(isDoc).map((c) => ({
  id: id(), lead_id: null, report_id: null, blog_id: null, archive_id: r.id, activity_id: null, kind: c.role === "raw" ? "raw_report" : c.role === "draft" ? "blog_draft" : "other", label: c.by ? `Draft by ${c.by}` : "", version: 1, title: r.topic,
  source_url: c.url, source_mime: null, source_modified_at: null, mime: "application/pdf", size: 60_000 + r.topic.length * 4100, has_text: !c.url!.includes("private"), status: c.url!.includes("private") ? "failed" : "stored",
  note: c.url!.includes("private") ? "The content team's Google account can't open this doc." : null, attempts: 1, created_at: now, captured_at: c.url!.includes("private") ? null : now, created_by_name: by, text: c.url!.includes("private") ? undefined : `${r.topic}\n\n${c.label} from the ${r.tab} tab, row ${c.row}.`,
}));

export interface SheetPreview { name: string; source: "file" | "google"; sheet_url: string | null; tabs: TabParse[] }
/** Adds what is new and updates what changed, so the same sheet can be imported again. */
export function commitImport(d: ContentData, s: Step, p: SheetPreview, tabs: string[], copies: boolean): { data: ContentData; added: number; updated: number; copied: number } {
  const id = s.id();
  let archive = [...d.archive], docs = d.docs, added = 0, updated = 0;
  for (const e of p.tabs.filter((t) => tabs.includes(t.tab)).flatMap((t) => t.all)) {
    const old = archive.find((r) => r.tab === e.tab && same(r.topic) === same(e.topic));
    const record = recordOf(e, old?.id ?? s.id(), id, s.now);
    if (old) { updated++; archive = archive.map((r) => (r.id === old.id ? record : r)); } else { added++; archive.push(record); }
    if (copies) docs = [...docs.filter((x) => x.archive_id !== record.id), ...copiesOf(record, s.now, s.id, nameOf(d, s.me))];
  }
  const entry = { id, source: p.source, name: p.name, sheet_url: p.sheet_url, status: "imported" as const, tabs, added, updated, copies, created_at: s.now, imported_at: s.now, created_by_name: nameOf(d, s.me), has_file: false };
  return { data: { ...d, archive, docs, imports: [entry, ...d.imports] }, added, updated, copied: docs.length - d.docs.length };
}
export function undoImport(d: ContentData, _s: Step, id: string): ContentData {
  const gone = new Set(d.archive.filter((r) => r.import_id === id).map((r) => r.id));
  return { ...d, archive: d.archive.filter((r) => !gone.has(r.id)), docs: d.docs.filter((x) => !x.archive_id || !gone.has(x.archive_id)), imports: patched(d.imports, id, { status: "undone" }) };
}
/** Tries a copy again. In the demo the second try always works. */
export const retryDoc = (d: ContentData, s: Step, id: string): ContentData => ({ ...d, docs: d.docs.map((x) => (x.id === id ? { ...x, status: "stored", note: null, attempts: x.attempts + 1, captured_at: s.now, has_text: true, text: `${x.title}\n\nCopied after the doc was shared with the content team.` } : x)) });
export const missingCopies = (d: ContentData, s: Step): StoredDoc[] => d.archive.filter((r) => !d.docs.some((x) => x.archive_id === r.id)).flatMap((r) => copiesOf(r, s.now, s.id, nameOf(d, s.me)));
