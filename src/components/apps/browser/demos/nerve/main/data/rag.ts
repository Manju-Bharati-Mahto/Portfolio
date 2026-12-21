"use client";
/** Ask AI without a server: a few invented documents, read in this browser. */
import { askDocs, writeNewsletter, type Source } from "@/lib/demos/nerve-main-docs";
import { uid } from "../../../session";
import { saveFile } from "../host";
import { edit, main } from "../store";

export type RagSource = Source;
export interface RagDocument { filename: string }
export interface RagSession { id: string; title: string; createdAt?: string }

/** A short wait, so the page shows the same "thinking" state as the real one. */
const think = () => new Promise((done) => setTimeout(done, 450));

export async function askSession(question: string, sessionId: string, focus: string) {
  await think();
  const reply = askDocs(main().docs, question, focus);
  edit((d) => ({ ...d, sessions: d.sessions.map((s) => (s.id === sessionId ? { ...s, messages: [...s.messages, { role: "user" as const, content: question }, { role: "assistant" as const, content: reply.answer, sources: reply.sources }] } : s)) }));
  return reply;
}
export const listSessions = async (): Promise<RagSession[]> => main().sessions.map(({ id, title, createdAt }) => ({ id, title, createdAt }));
export async function createSession(title: string): Promise<RagSession> {
  const s = { id: uid(), title, createdAt: new Date().toISOString(), messages: [] };
  edit((d) => ({ ...d, sessions: [s, ...d.sessions] }));
  return s;
}
export const deleteSession = async (id: string) => edit((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) }));
export const sessionHistory = async (id: string) => main().sessions.find((s) => s.id === id)?.messages ?? [];

export const listDocuments = async (): Promise<RagDocument[]> => main().docs.map(({ filename }) => ({ filename }));
export async function uploadDocument(file: File) {
  if (!/\.(txt|csv|md)$/i.test(file.name)) throw new Error("This demo reads TXT, CSV and MD files. PDF and Excel need the real server.");
  if (file.size > 500_000) throw new Error("Please choose a file under 500 KB.");
  const text = await file.text();
  // One paragraph or line is one thing the assistant can quote
  const passages = text.split(/\r?\n\s*\r?\n|\r?\n/).map((t) => t.trim()).filter(Boolean).slice(0, 400).map((t, i) => ({ page: Math.floor(i / 20) + 1, text: t }));
  if (!passages.length) throw new Error(`${file.name} is empty.`);
  edit((d) => ({ ...d, docs: [...d.docs.filter((x) => x.filename !== file.name), { filename: file.name, passages }] }));
  return file.name;
}
export const deleteDocument = async (filename: string) => edit((d) => ({ ...d, docs: d.docs.filter((x) => x.filename !== filename) }));
export async function openDocument(filename: string) {
  const doc = main().docs.find((d) => d.filename === filename);
  if (!doc) throw new Error(`${filename} is no longer in the knowledge base.`);
  saveFile(filename.replace(/\.\w+$/, ".txt"), doc.passages.map((p) => `Page ${p.page}\n${p.text}`).join("\n\n"));
}

export async function generateNewsletter(dept: string, range: string) {
  await think();
  const days = { week: 7, month: 30, quarter: 90 }[range];
  const from = days ? new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10) : "";
  const label = { week: "Past week", month: "Past month", quarter: "Past quarter" }[range] ?? "All time";
  return writeNewsletter(main().entries.filter((e) => (!dept || e.dept === dept) && e.entry_date >= from), dept, label)
    || `No entries were filed${dept ? ` by ${dept}` : ""} in this period. Try a longer one.`;
}
