"use client";
import { Download } from 'lucide-react'
import type { Entry } from '@/lib/demos/nerve-main'
import { istDay } from '@/lib/demos/nerve-dept-content'
import { saveFile } from '../../../main/host'
import { say } from '../../../main/store'
import { useData } from '../hooks'

const COLUMNS = ['id', 'dept', 'type', 'title', 'body', 'entry_date', 'priority', 'author_name', 'academic_year', 'student_count', 'external_link', 'collaborating_org', 'created_at'] as const satisfies readonly (keyof Entry)[]
/** Quoted when needed. A leading =, +, - or @ is held as text, so a spreadsheet never runs it. */
const cell = (v: string | number | null) => { const s = `${v ?? ''}`, safe = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe }

export default function Export() {
  const { entries } = useData()
  function exportData(format: 'json' | 'csv') {
    const text = format === 'json' ? JSON.stringify(entries, null, 2) : [COLUMNS.join(','), ...entries.map(e => COLUMNS.map(c => cell(e[c])).join(','))].join('\n')
    saveFile(`riverside-content-${istDay(new Date())}.${format}`, text, format === 'json' ? 'application/json' : 'text/csv')
    say(`${entries.length} entries downloaded.`)
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl text-(--c-foreground)">Export data</h1>
        <p className="text-sm text-(--c-muted-foreground) mt-1">Download all {entries.length} knowledge base entries</p>
      </div>

      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-6">
        <div className="hub-card">
          <h2 className="font-semibold text-(--c-foreground) mb-1">Export as JSON</h2>
          <p className="text-sm text-(--c-muted-foreground) mb-4">Full data including all fields and metadata. Best for backup.</p>
          <button type="button" className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) text-sm font-medium hover:bg-(--c-brand-dark) transition-colors disabled:opacity-50"
            onClick={() => exportData('json')}>
            <Download className="w-4 h-4" /> Download JSON
          </button>
        </div>
        <div className="hub-card">
          <h2 className="font-semibold text-(--c-foreground) mb-1">Export as CSV</h2>
          <p className="text-sm text-(--c-muted-foreground) mb-4">Opens in any spreadsheet program.</p>
          <button type="button" className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-(--c-border) text-sm font-medium text-(--c-foreground) hover:bg-(--c-accent) transition-colors disabled:opacity-50"
            onClick={() => exportData('csv')}>
            <Download className="w-4 h-4" /> Download CSV
          </button>
        </div>
      </div>
    </div>
  )
}
