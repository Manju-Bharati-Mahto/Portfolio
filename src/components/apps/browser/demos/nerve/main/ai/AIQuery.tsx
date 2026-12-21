"use client"
import { PlaceContext, copyText, notify, useLoad } from '../host'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { DEPARTMENTS } from '@/lib/demos/nerve-main'
import { askSession, listSessions, createSession, deleteSession, sessionHistory, openDocument, type RagSource, type RagSession } from '../data/rag'
import Markdown from '../Markdown'
import DocumentsModal from './DocumentsModal'
import { Send, Sparkles, Copy, Check, Wifi, Plus, MessageSquare, Trash2, PanelLeft, FileText, Database } from 'lucide-react'

const QUICK_PROMPTS = [
  { label: 'Physiotherapy summary', q: 'Summarize all Physiotherapy updates and achievements' },
  { label: 'Engineering brochure',  q: 'Generate brochure content for the Engineering department' },
  { label: 'All key highlights',    q: 'List all key highlights across all departments' },
  { label: 'MOUs & partnerships',   q: 'What are all MOUs and partnerships signed recently?' },
  { label: 'All placements',        q: 'Summarize all placement and industry connection updates' },
  { label: 'Research & faculty',    q: 'List all research projects and faculty achievements' },
  { label: 'Student achievements',  q: 'List all notable student achievements and activities' },
]

type Msg = { role: 'user' | 'assistant'; content: string; sources?: RagSource[] }

const sourceLabel = (s: RagSource) => `${s.filename.replace(/\.\w+$/, '')} · p.${s.page}`

function dedupeSources(sources: RagSource[]): RagSource[] {
  const seen = new Set<string>()
  const out: RagSource[] = []
  for (const s of sources) {
    const key = sourceLabel(s)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(s)
  }
  return out
}

export default function AIQueryPage() {
  const { root } = useContext(PlaceContext)
  // On a phone the saved chats would cover the conversation
  const phone = !!root && root.clientWidth < 768
  const [docsOpen, setDocsOpen]   = useState(false)
  const [question, setQuestion]   = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [messages, setMessages]   = useState<Msg[]>([])
  const [loading, setLoading]     = useState(false)
  const [copied, setCopied]       = useState(false)
  const [sessions, setSessions]   = useState<RagSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [railOpen, setRailOpen] = useState(() => !phone)
  const outputRef = useRef<HTMLDivElement>(null)

  const loadSessions = useCallback(() => { void listSessions().then(setSessions) }, [])
  useLoad(loadSessions)

  function newChat() {
    setActiveSessionId(null)
    setMessages([])
    setQuestion('')
  }

  async function openSession(id: string) {
    if (loading || id === activeSessionId) return
    setActiveSessionId(id)
    setMessages(await sessionHistory(id))
  }

  function removeSession(id: string) {
    setSessions(prev => prev.filter(s => s.id !== id))
    if (activeSessionId === id) newChat()
    void deleteSession(id)
  }

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [messages])

  async function run(input?: string) {
    const q = (input ?? question).trim()
    if (!q || loading) return
    setQuestion('')
    setLoading(true)
    setMessages(prev => [...prev, { role: 'user', content: q }])

    let sid = activeSessionId
    if (!sid) {
      sid = (await createSession(q.slice(0, 60))).id
      setActiveSessionId(sid)
    }
    const res = await askSession(q, sid, deptFilter)
    setMessages(prev => [...prev, { role: 'assistant', content: res.answer, sources: res.sources }])
    setLoading(false)
  }

  function copyLast() {
    const last = messages.filter(m => m.role === 'assistant').pop()
    if (last) {
      copyText(last.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="animate-fade-in flex min-h-0 flex-1 gap-3">
      {railOpen && (
        <aside aria-label="Saved chats" className="w-56 shrink-0 flex flex-col hub-card p-2 overflow-hidden @max-3xl:absolute @max-3xl:inset-y-3 @max-3xl:left-3 @max-3xl:z-40 @max-3xl:shadow-lg">
          <button onClick={newChat}
            className="flex items-center justify-center gap-1.5 w-full px-3 py-2 mb-2 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) text-sm hover:bg-(--c-brand-dark) transition-colors shrink-0">
            <Plus className="w-4 h-4" /> New chat
          </button>
          <div className="flex-1 min-h-0 overflow-auto space-y-0.5">
            {sessions.length === 0 ? (
              <p className="text-xs text-(--c-muted-foreground) px-2 py-2">Loading chats…</p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-(--c-muted-foreground) px-2 py-2">No saved chats yet.</p>
            ) : sessions.map(s => (
              <div key={s.id}
                className={`group flex items-center gap-1.5 px-2 rounded-[12px] text-sm ${
                  s.id === activeSessionId ? 'bg-(--c-accent) text-(--c-foreground)' : 'text-(--c-muted-foreground) hover:bg-(--c-accent)/50'
                }`}>
                <button onClick={() => openSession(s.id)} className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 text-left" title={s.title}>
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span className="flex-1 truncate">{s.title}</span>
                </button>
                <button onClick={() => removeSession(s.id)}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1 text-(--c-muted-foreground) hover:text-(--c-destructive) transition-opacity shrink-0"
                  title="Delete chat" aria-label={`Delete chat ${s.title}`}>
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="mb-4 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2 min-w-0">
            <button onClick={() => setRailOpen(o => !o)}
              className="mt-1.5 p-1.5 rounded-[12px] text-(--c-muted-foreground) hover:bg-(--c-accent) hover:text-(--c-foreground) transition-colors shrink-0"
              title={railOpen ? 'Hide chats' : 'Show chats'} aria-label="Toggle chat history">
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-2xl text-(--c-foreground)">Ask AI</h1>
              <p className="text-sm text-(--c-muted-foreground) mt-1">Query your knowledge base</p>
            </div>
          </div>
        <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setDocsOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[12px] text-xs border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent) hover:text-(--c-foreground) transition-colors"
              title="Upload and manage knowledge-base documents">
              <Database className="w-3.5 h-3.5" /> Knowledge base
            </button>
            <span title="Answers are quoted from the demo documents, by matching your words in this browser. No AI service is called." className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-emerald-50 border border-emerald-200 text-emerald-700">
              <Wifi className="w-3.5 h-3.5" /> Demo answers
            </span>
        </div>
      </div>

      {messages.length === 0 && (
        <div className="mb-4 shrink-0">
          <p className="text-xs text-(--c-muted-foreground) mb-2">Quick prompts:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map(p => (
              <button key={p.label} onClick={() => run(p.q)}
                className="px-3 py-1.5 rounded-full text-xs border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent) hover:text-(--c-foreground) transition-colors">
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={outputRef} className="flex-1 min-h-0 overflow-auto space-y-4 mb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-xl px-4 py-3 text-sm ${
              m.role === 'user' ? 'bg-(--c-primary) text-(--c-primary-foreground)'
                : 'hub-card'
            }`}>
              {m.role === 'assistant' ? (
                <>
                    <Markdown>{m.content}</Markdown>
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-(--c-border)/60">
                      <p className="text-[11px] uppercase tracking-wide text-(--c-muted-foreground) mb-1">Sources</p>
                      <ul className="space-y-0.5">
                        {dedupeSources(m.sources).map(s => (
                          <li key={sourceLabel(s)}>
                            <button onClick={() => { openDocument(s.filename).catch((e: Error) => notify(e.message)) }}
                              className="text-xs text-(--c-primary) hover:underline inline-flex items-center gap-1 text-left"
                              title="Download the text of this document">
                              <FileText className="w-3 h-3 shrink-0" /> {sourceLabel(s)}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="hub-card px-4 py-3">
              <Sparkles className="w-4 h-4 text-(--c-primary) animate-pulse" />
            </div>
          </div>
        )}
      </div>

      {messages.some(m => m.role === 'assistant') && (
        <div className="flex justify-end mb-2 shrink-0">
          <button onClick={copyLast}
            className="inline-flex items-center gap-1.5 text-xs text-(--c-muted-foreground) hover:text-(--c-foreground) transition-colors">
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied!' : 'Copy last response'}
          </button>
        </div>
      )}

      <div className="hub-card flex items-center gap-3 shrink-0">
        <select aria-label="Department" className="hub-input w-40 shrink-0 @max-2xl:w-28" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
          <option value="">All depts</option>
          {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
        </select>
        <input aria-label="Your question" className="hub-input min-w-0 flex-1" placeholder="Search the knowledge base..."
          value={question} onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !loading && run()} disabled={loading} />
        <button onClick={() => run()} disabled={loading || !question.trim()}
          aria-label="Ask" className="p-2.5 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) hover:bg-(--c-brand-dark) transition-colors disabled:opacity-50">
          <Send className="w-4 h-4" />
        </button>
      </div>
      </div>
      {docsOpen && <DocumentsModal onClose={() => setDocsOpen(false)} />}
    </div>
  )
}
