"use client"
import { saveFile, useAppData } from '../host'
import type { Entry } from '@/lib/demos/nerve-main'
import { Download } from 'lucide-react'

export default function ExportPage() {
  const { entries } = useAppData()

  function exportData(format: 'json' | 'csv') {
    let content: string
    let mimeType: string

    if (format === 'json') {
      content = JSON.stringify(entries, null, 2)
      mimeType = 'application/json'
    } else {
      const headers: Array<keyof Pick<Entry, 'id' | 'dept' | 'type' | 'title' | 'body' | 'entry_date' | 'priority' | 'author_name' | 'academic_year' | 'student_count' | 'external_link' | 'collaborating_org' | 'created_at'>> = ['id', 'dept', 'type', 'title', 'body', 'entry_date', 'priority', 'author_name', 'academic_year', 'student_count', 'external_link', 'collaborating_org', 'created_at']
      const rows = entries.map(e => headers.map(h => {
        const val = e[h]
        return typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val ?? ''
      }).join(','))
      content = [headers.join(','), ...rows].join('\n')
      mimeType = 'text/csv'
    }

    saveFile(`riverside-hub-${new Date().toISOString().slice(0, 10)}.${format}`, content, mimeType)
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl text-(--c-foreground)">Export data</h1>
        <p className="text-sm text-(--c-muted-foreground) mt-1">Download all knowledge base entries</p>
      </div>

      <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-6">
        <div className="hub-card">
          <h2 className="font-semibold text-(--c-foreground) mb-1">Export as JSON</h2>
          <p className="text-sm text-(--c-muted-foreground) mb-4">Full data including all fields and metadata. Best for backup.</p>
          <button className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) text-sm font-medium hover:bg-(--c-brand-dark) transition-colors disabled:opacity-50"
            onClick={() => exportData('json')}>
            <Download className="w-4 h-4" /> Download JSON
          </button>
        </div>
        <div className="hub-card">
          <h2 className="font-semibold text-(--c-foreground) mb-1">Export as CSV</h2>
          <p className="text-sm text-(--c-muted-foreground) mb-4">Open directly in Excel or Google Sheets.</p>
          <button className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-(--c-border) text-sm font-medium text-(--c-foreground) hover:bg-(--c-accent) transition-colors disabled:opacity-50"
            onClick={() => exportData('csv')}>
            <Download className="w-4 h-4" /> Download CSV
          </button>
        </div>
      </div>
    </div>
  )
}
