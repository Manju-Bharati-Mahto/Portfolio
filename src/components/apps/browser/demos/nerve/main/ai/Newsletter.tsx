"use client"
import { copyText } from '../host'
import { useState } from 'react'
import { DEPARTMENTS } from '@/lib/demos/nerve-main'
import { generateNewsletter } from '../data/rag'
import Markdown from '../Markdown'
import { Newspaper, Copy, Check, Wifi } from 'lucide-react'

export default function AINewsletterPage() {
  const [deptFilter, setDeptFilter] = useState('')
  const [dateRange, setDateRange]   = useState('month')
  const [output, setOutput]         = useState('')
  const [loading, setLoading]       = useState(false)
  const [copied, setCopied]         = useState(false)

  async function generate() {
    setLoading(true)
    setOutput('')
    setOutput(await generateNewsletter(deptFilter, dateRange))
    setLoading(false)
  }

  function copyOutput() {
    copyText(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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
              <option value="week">Past week</option>
              <option value="month">Past month</option>
              <option value="quarter">Past quarter</option>
              <option value="all">All time</option>
            </select>
          </div>
          <button onClick={generate} disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-[12px] bg-(--c-primary) text-(--c-primary-foreground) text-sm font-medium hover:bg-(--c-brand-dark) transition-colors disabled:opacity-50 shrink-0">
            <Newspaper className="w-4 h-4" />
            {loading ? 'Generating...' : 'Generate newsletter'}
          </button>
        </div>
      </div>

      {output && (
        <div className="hub-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-(--c-foreground)">Generated Newsletter</h2>
            <button onClick={copyOutput}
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
