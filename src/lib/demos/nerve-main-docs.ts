/** Ask AI: a handful of invented documents, and the keyword matching that stands in for a real model. */
export interface Doc { filename: string; passages: { page: number; text: string }[] }
export interface Source { filename: string; page: number }
export interface Reply { answer: string; sources: Source[] }

const SKIP = new Set('a an and are as at be by can do does for from get give has have how i in is it list me much my of on or our please show tell that the their there this to us was we were what when where which who whose why will with you your about many any all'.split(' '))

/** "Scholarships" and "scholarship" count as one word. */
const words = (s: string) => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => !SKIP.has(w)).map(w => w.length > 4 ? w.replace(/(ies|es|s)$/, m => m === 'ies' ? 'y' : '') : w)

export const UNKNOWN = "I don't know. None of the documents in the knowledge base cover that."

/** GUARANTEE: every sentence of an answer is copied from a document it names; with no matching word it says it doesn't know. */
export function askDocs(docs: Doc[], question: string, focus = ''): Reply {
  const asked = [...new Set(words(question))]
  const hits = docs.flatMap(d => d.passages.map(p => {
    const has = new Set(words(`${p.text} ${d.filename}`))
    return { d, p, score: asked.filter(w => has.has(w)).length }
  })).filter(h => h.score > 0 && (!focus || `${h.p.text} ${h.d.filename}`.toLowerCase().includes(focus.toLowerCase()))).sort((a, b) => b.score - a.score)
  const best = hits[0]?.score ?? 0
  // One shared word out of many is usually a coincidence, not an answer
  if (!best || best / asked.length < 0.34) return { answer: UNKNOWN, sources: [] }
  const used = hits.filter(h => h.score >= Math.max(1, best - (best > 2 ? 1 : 0))).slice(0, 3)
  return {
    answer: used.length === 1 ? used[0].p.text : `Here is what the documents say:\n\n${used.map(h => `- ${h.p.text}`).join('\n')}`,
    sources: used.map(h => ({ filename: h.d.filename, page: h.p.page })),
  }
}

/** A newsletter put together from the entries people filed, grouped by type. */
export function writeNewsletter(entries: { title: string; body: string; dept: string; type: string; entry_date: string }[], dept: string, range: string): string {
  if (!entries.length) return ''
  const types = [...new Set(entries.map(e => e.type))]
  return [
    `# ${dept || 'University'} newsletter`, `*${range}*`,
    `This edition covers ${entries.length} ${entries.length === 1 ? 'update' : 'updates'} from ${new Set(entries.map(e => e.dept)).size} departments.`,
    ...types.flatMap(t => [`## ${t}`, ...entries.filter(e => e.type === t).map(e => `**${e.title}** (${e.dept}). ${e.body}`)]),
  ].join('\n\n')
}
