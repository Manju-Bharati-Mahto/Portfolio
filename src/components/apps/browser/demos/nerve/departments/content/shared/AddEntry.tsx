"use client";
import { useState, type FormEvent } from 'react'
import { CheckCircle2, FileText } from 'lucide-react'
import { CONTENT_TYPES, DEPARTMENTS, type Entry } from '@/lib/demos/nerve-main'
import { istDay } from '@/lib/demos/nerve-dept-content'
import { addEntry, type NewEntry } from '@/lib/demos/nerve-dept-content-team'
import { ErrorLine, btn } from '../desk/Frame'
import { useStep } from '../hooks'

const blank = (): NewEntry => ({ dept: '', type: '', title: '', body: '', entry_date: istDay(new Date()), priority: 'Normal', tags: '', author_name: '', academic_year: '', student_count: '', external_link: '', collaborating_org: '' })

export default function AddEntry() {
  const [form, setForm] = useState(blank)
  const [saved, setSaved] = useState('')
  const { run, error } = useStep()
  const set = (key: keyof NewEntry, value: string) => setForm(f => ({ ...f, [key]: value }))
  const field = (key: keyof NewEntry, label: string, more: { type?: string; placeholder?: string } = {}) => (
    <div>
      <label className="hub-label" htmlFor={`entry-${key}`}>{label}</label>
      <input id={`entry-${key}`} className="hub-input" value={form[key]} onChange={e => set(key, e.target.value)} {...more} />
    </div>
  )
  const pick = (key: 'dept' | 'type' | 'priority', label: string, options: readonly string[], empty?: string) => (
    <div>
      <label className="hub-label" htmlFor={`entry-${key}`}>{label}</label>
      <select id={`entry-${key}`} className="hub-input" value={form[key]} onChange={e => set(key, e.target.value)}>
        {empty && <option value="">{empty}</option>}{options.map(o => <option key={o}>{o}</option>)}
      </select>
    </div>
  )
  function save(e: FormEvent) {
    e.preventDefault()
    setSaved('')
    if (run((d, s) => addEntry(d, s, form))) { setSaved(form.title.trim()); setForm(blank()) }
  }
  const priorities: Entry['priority'][] = ['Normal', 'High', 'Key highlight']

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl text-(--c-foreground)">Add entry</h1>
          <span className="hub-badge inline-flex items-center gap-1 bg-blue-100 text-blue-700"><FileText className="w-3 h-3" /> Content Team</span>
        </div>
        <p className="text-sm text-(--c-muted-foreground) mt-1">Record a new knowledge update</p>
      </div>
      {saved && <div role="status" className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl mb-6 text-sm"><CheckCircle2 className="w-4 h-4 shrink-0" /> &quot;{saved}&quot; was saved. It is in Browse now.</div>}
      <form onSubmit={save} className="space-y-6">
        <div className="hub-card space-y-4">
          <h2 className="text-sm font-semibold text-(--c-foreground)">Basic details</h2>
          <div className="grid @2xl:grid-cols-2 gap-4">{pick('dept', 'Department *', DEPARTMENTS, 'Select...')}{pick('type', 'Type *', CONTENT_TYPES, 'Select...')}</div>
          {field('title', 'Title *', { placeholder: 'Brief descriptive title' })}
          <div>
            <label className="hub-label" htmlFor="entry-body">Details *</label>
            <textarea id="entry-body" className="hub-input min-h-[120px]" value={form.body} onChange={e => set('body', e.target.value)} placeholder="Full description of the update..." />
          </div>
        </div>
        <div className="hub-card space-y-4">
          <h2 className="text-sm font-semibold text-(--c-foreground)">Additional info</h2>
          <div className="grid @2xl:grid-cols-3 gap-4">{field('entry_date', 'Date', { type: 'date' })}{pick('priority', 'Priority', priorities)}{field('academic_year', 'Academic year', { placeholder: 'e.g. 2026-27' })}</div>
          <div className="grid @2xl:grid-cols-2 gap-4">
            {field('author_name', 'Author name', { placeholder: 'You, if left empty' })}{field('student_count', 'Student count', { type: 'number', placeholder: '0' })}
            {field('external_link', 'External link', { placeholder: 'https://...' })}{field('collaborating_org', 'Collaborating org')}
          </div>
          {field('tags', 'Tags (comma-separated)', { placeholder: 'research, innovation, award' })}
        </div>
        <ErrorLine error={error} />
        <button type="submit" className={btn.primary}>Save entry</button>
      </form>
    </div>
  )
}
