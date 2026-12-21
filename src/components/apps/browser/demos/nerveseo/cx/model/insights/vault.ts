import type { CxData } from "../../store";
import { rankArticles } from "./kb";

export const VAULT_LIMITS = { fileBytes: 10 * 1024 * 1024, docChars: 400_000, docs: 300 } as const;
export const VAULT_TYPES = ".txt, .md, .csv, .html";
const cleanText = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

/** Splits a document into passages of about 1,200 characters, at paragraph ends where it can. */
export function chunkText(text: string, size = 1200): string[] {
  const out: string[] = [];
  let cur = "";
  for (const p of cleanText(text).split(/\n\s*\n/).flatMap((x) => x.trim().match(new RegExp(`[\\s\\S]{1,${size}}`, "g")) ?? [])) {
    if (cur && cur.length + p.length + 2 > size) {
      out.push(cur);
      cur = "";
    }
    cur = cur ? `${cur}\n\n${p}` : p;
  }
  return cur ? [...out, cur] : out;
}
export const listVault = (d: CxData) => d.listening.vault.map((v) => ({ ...v, chars: v.text.length, chunks: chunkText(v.text).length })).sort((a, b) => b.created_at.localeCompare(a.created_at));
export const searchVault = (d: CxData, q: string, limit = 2) => rankArticles(q, d.listening.vault.map((v) => ({ id: v.id, title: v.title, body: v.text })), limit);
