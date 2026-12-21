"use client";
import { useState } from 'react'
import { Check, Copy, Newspaper, Wifi } from 'lucide-react'
import { DEPARTMENTS } from '@/lib/demos/nerve-main'
import { writeNewsletter } from '@/lib/demos/nerve-main-docs'
import { istDay } from '@/lib/demos/nerve-dept-content'
import { DAY } from '@/lib/demos/nerve-dept-content-rules'
import { copyText } from '../../../main/host'
import Markdown from '../../../main/Markdown'
import { useData } from '../hooks'

const RANGES: Record<string, [label: string, days: number]> = { week: ['Past week', 7], month: ['Past month', 30], quarter: ['Past quarter', 90], all: ['All time', 36500] }

export default function Newsletter() {
  const { entries } = useData()
  const [deptFilter, setDeptFilter] = useState('')
  const [dateRange, setDateRange] = useState('month')
  const [output, setOutput] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  function generate() {
    const [label, days] = RANGES[dateRange], from = istDay(new Date(Date.now() - days * DAY))
    setCopied(false)
    setOutput(writeNewsletter(entries.filter(e => e.entry_date >= from && (!deptFilter || e.dept === deptFilter)), deptFilter, label))
  }
  function copyOutput() {
    void copyText(output ?? '')
    setCopied(true)
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl text-(--c-foreground)">Newsletter Generator</h1>
        <p className="text-sm text-(--c-muted-foreground) mt-1">Generate newsletters from your knowledge base</p>
      </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs mb-6">
          <Wifi className="w-3.5 h-3.5 shrink-0" /> In this demo the newsletter is put together from the filed entries, in this browser. No AI service is called.
        </div>

      <div className="hub-card mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[160px] flex-1">
            <label className="hub-label">Department</label>
            <select aria-label="Department" className="hub-input" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
              <option value="">All departments</option>
              {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="min-w-[160px] flex-1">
            <label className="hub-label">Time period</label>
            <select aria-label="Time period" className="hub-input" value={dateRange} onChange={e => setDateRange(e.target.value)}>
              {Object.entries(RANGES).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </div>
          <button type="button" onClick={generate}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) text-sm font-medium hover:bg-(--c-brand-dark) transition-colors disabled:opacity-50 shrink-0">
            <Newspaper className="w-4 h-4" />
            Generate newsletter
          </button>
        </div>
      </div>

      {output === '' && <p className="hub-card text-sm text-(--c-muted-foreground)">No entries were filed for that department and period, so there is nothing to write about.</p>}
      {output && (
        <div className="hub-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Generated Newsletter</h2>
            <button type="button" onClick={copyOutput}
              className="inline-flex items-center gap-1.5 text-xs text-(--c-muted-foreground) hover:text-(--c-foreground) transition-colors">
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="max-w-[75ch] text-sm leading-relaxed"><Markdown>{output}</Markdown></div>
        </div>
      )}
    </div>
  )
}
