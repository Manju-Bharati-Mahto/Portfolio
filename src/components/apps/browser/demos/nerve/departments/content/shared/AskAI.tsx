"use client";
import { useContext, useEffect, useRef, useState } from 'react'
import { Check, Copy, Database, FileText, MessageSquare, PanelLeft, Plus, Send, Trash2, Wifi } from 'lucide-react'
import { DEPARTMENTS } from '@/lib/demos/nerve-main'
import { askDocs, type Source } from '@/lib/demos/nerve-main-docs'
import { knowledge } from '@/lib/demos/nerve-dept-content-team'
import { uid } from '../../../../session'
import { PlaceContext, copyText } from '../../../main/host'
import Markdown from '../../../main/Markdown'
import { Modal } from '../desk/Frame'
import { useData, useKept, useMe } from '../hooks'

const QUICK_PROMPTS = [
  { label: 'Research', q: 'Which research is under review?' },
  { label: 'Admissions', q: 'What is new in admission applications?' },
  { label: 'Attendance rules', q: 'What attendance do clinical postings need?' },
  { label: 'New electives', q: 'Which new elective was added?' },
]
interface Msg { role: 'user' | 'assistant'; content: string; sources?: Source[] }
interface Chat { id: string; title: string; messages: Msg[] }
const nameOfSource = (s: Source) => s.filename.replace(/\.\w+$/, '')

export default function AskAI() {
  const { root } = useContext(PlaceContext)
  const docs = knowledge(useData())
  const me = useMe()
  const [chats, setChats] = useKept<Chat[]>(`ask.${me.id}`, [])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [copied, setCopied] = useState(false)
  const [docsOpen, setDocsOpen] = useState(false)
  // On a phone the saved chats would cover the conversation
  const [railOpen, setRailOpen] = useState(() => (root?.clientWidth ?? 0) >= 768)
  const outputRef = useRef<HTMLDivElement>(null)
  const messages = chats.find(c => c.id === activeId)?.messages ?? []
  useEffect(() => { outputRef.current?.scrollTo(0, outputRef.current.scrollHeight) }, [messages.length])

  function newChat() { setActiveId(null); setQuestion('') }
  function run(input?: string) {
    const q = (input ?? question).trim()
    if (!q) return
    const reply = askDocs(docs, q, deptFilter)
    const said: Msg[] = [{ role: 'user', content: q }, { role: 'assistant', content: reply.answer, sources: reply.sources }]
    const id = activeId ?? uid()
    setChats(activeId ? chats.map(c => (c.id === id ? { ...c, messages: [...c.messages, ...said] } : c)) : [{ id, title: q.slice(0, 60), messages: said }, ...chats])
    setActiveId(id); setQuestion(''); setCopied(false)
  }
  function removeSession(id: string) {
    setChats(chats.filter(c => c.id !== id))
    if (activeId === id) newChat()
  }
  function copyLast() {
    const last = messages.findLast(m => m.role === 'assistant')
    if (last) { void copyText(last.content); setCopied(true) }
  }

  return (
    <div className="animate-fade-in flex min-h-0 flex-1 gap-3">
      {railOpen && (
        <aside aria-label="Saved chats" className="w-56 shrink-0 flex flex-col hub-card p-2 overflow-hidden @max-3xl:absolute @max-3xl:inset-y-3 @max-3xl:left-3 @max-3xl:z-40 @max-3xl:shadow-lg">
          <button type="button" onClick={newChat}
            className="flex items-center justify-center gap-1.5 w-full px-3 py-2 mb-2 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) text-sm hover:bg-(--c-brand-dark) transition-colors shrink-0">
            <Plus className="w-4 h-4" /> New chat
          </button>
          <div className="flex-1 min-h-0 overflow-auto space-y-0.5">
            {chats.length === 0 ? (
              <p className="text-xs text-(--c-muted-foreground) px-2 py-2">No saved chats yet.</p>
            ) : chats.map(s => (
              <div key={s.id}
                className={`group flex items-center gap-1.5 px-2 rounded-[12px] text-sm ${
                  s.id === activeId ? 'bg-(--c-accent) text-(--c-foreground)' : 'text-(--c-muted-foreground) hover:bg-(--c-accent)/50'
                }`}>
                <button type="button" onClick={() => setActiveId(s.id)} className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 text-left" title={s.title}>
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span className="flex-1 truncate">{s.title}</span>
                </button>
                <button type="button" onClick={() => removeSession(s.id)}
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
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2 min-w-0">
            <button type="button" onClick={() => setRailOpen(o => !o)}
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
            <button type="button" onClick={() => setDocsOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[12px] text-xs border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent) hover:text-(--c-foreground) transition-colors"
              title="What Ask AI can read">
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
                        {m.sources.map(s => <li key={s.filename} className="text-xs text-(--c-muted-foreground) flex items-center gap-1"><FileText className="w-3 h-3 shrink-0" /> {nameOfSource(s)}</li>)}
                      </ul>
                    </div>
                  )}
                </>
              ) : m.content}
            </div>
          </div>
        ))}
      </div>

      {messages.some(m => m.role === 'assistant') && (
        <div className="flex justify-end mb-2 shrink-0">
          <button type="button" onClick={copyLast}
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
          onKeyDown={e => e.key === 'Enter' && run()} />
        <button type="button" onClick={() => run()} disabled={!question.trim()}
          aria-label="Ask" className="p-2.5 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) hover:bg-(--c-brand-dark) transition-colors disabled:opacity-50">
          <Send className="w-4 h-4" />
        </button>
      </div>
      </div>
      {docsOpen && (
        <Modal title="Knowledge base" onClose={() => setDocsOpen(false)}>
          <p className="text-sm text-(--c-muted-foreground) mb-3">Ask AI answers from {docs.length} documents: every filed entry, and each blog added from the Blogs page. File an entry and it can be asked about at once.</p>
          <ul className="divide-y divide-(--c-border) text-sm">{docs.map((d, i) => <li key={i} className="flex items-center gap-2 py-2"><FileText className="w-3.5 h-3.5 shrink-0 text-(--c-muted-foreground)" /><span className="min-w-0 flex-1 truncate">{d.filename.replace(/\.\w+$/, '')}</span><span className="text-xs text-(--c-muted-foreground)">{d.filename.endsWith('.blog') ? 'Blog' : 'Entry'}</span></li>)}</ul>
        </Modal>
      )}
    </div>
  )
}
