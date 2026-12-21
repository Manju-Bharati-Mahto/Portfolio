"use client";
import { useEffect, useState, type ReactNode } from 'react'
import { ChevronRight, MessageSquare, Search } from 'lucide-react'
import { BOARD_STAGES, BOARD_STAGE_LABEL, BOARD_STAGE_TONE, type BoardColumn, type BoardRow, type BoardStage } from '@/lib/demos/nerve-dept-content'
import { boardComments, boardRows } from '@/lib/demos/nerve-dept-content-desk'
import { stageCounts } from '@/lib/demos/nerve-dept-content-rules'
import { useData, useKept, useNow, useParam } from '../hooks'
import { Cell, STUCK_MS } from './BoardCell'
import { CommentPanel } from './CommentPanel'
import { DeskFrame } from './Frame'

const COLUMNS: Array<{ key: Exclude<BoardColumn, 'row'>; label: string; width: string; sticky?: string }> = [
  { key: 'date', label: 'Date', width: 'w-[92px] min-w-[92px]', sticky: 'left-0' },
  { key: 'topic', label: 'Topic', width: 'w-[240px] min-w-[240px]', sticky: '@3xl:left-[92px]' },
  { key: 'stage', label: 'Where it is', width: 'min-w-[170px]' },
  { key: 'reporter', label: 'Reporter', width: 'min-w-[130px]' },
  { key: 'due', label: 'Report due', width: 'min-w-[120px]' },
  { key: 'report', label: 'Report', width: 'min-w-[170px]' },
  { key: 'lead_review', label: 'Content Lead', width: 'min-w-[150px]' },
  { key: 'photos', label: 'Photos · tracker', width: 'min-w-[130px]' },
  { key: 'blog', label: 'Blog', width: 'min-w-[200px]' },
  { key: 'blog_review', label: 'Blog reviewer', width: 'min-w-[140px]' },
  { key: 'publish', label: 'Published', width: 'min-w-[170px]' },
]
const isStageFilter = (v: unknown): v is BoardStage | 'all' | 'open' =>
  v === 'all' || v === 'open' || (BOARD_STAGES as unknown[]).includes(v)

const involved = (r: BoardRow) => [r.report?.author_name, r.report?.reviewer_name, r.blog?.writer_name, r.blog?.reviewer_name, r.blog?.publisher_name].filter((n): n is string => !!n)

export default function Board() {
  const now = useNow()
  const data = useData()
  const [days, setDays] = useKept('board.days', 60)
  const [keptStage, keepStage] = useKept<BoardStage | 'all' | 'open'>('board.stage', 'open')
  const [askedStage, setAskedStage] = useParam('stage')
  const stage = isStageFilter(askedStage) ? askedStage : keptStage
  const setStage = (s: BoardStage | 'all' | 'open') => { keepStage(s); setAskedStage(s, true) }
  const [q, setQ] = useKept('board.q', '')
  const [person, setPerson] = useKept('board.person', '')
  const [onlyComments, setOnlyComments] = useKept('board.comments', false)
  const [onlyStuck, setOnlyStuck] = useKept('board.stuck', false)
  const [rowKey, setRowKey] = useParam('row')
  const [col, setCol] = useState<BoardColumn>('row')

  const all = boardRows(data, days, now.toISOString())
  const comments = boardComments(data, new Set(all.map(r => r.lead_id)))
  const notes = (row: string, column?: string) => comments.filter(c => !c.resolved_at && c.row_key === row && (!column || c.column_key === column)).length
  const people = [...new Set(all.flatMap(involved))].sort()
  const counts = stageCounts(all)
  const needle = q.trim().toLowerCase()
  const rows = all.filter(r => {
    const over = r.stage === 'live' || r.stage === 'dropped'
    return (stage === 'all' || (stage === 'open' ? !over : r.stage === stage)) && (!person || involved(r).includes(person) || r.owner === person) && (!onlyComments || notes(r.key) > 0)
      && (!onlyStuck || (!over && !!r.since && now.getTime() - Date.parse(r.since) > STUCK_MS))
      && [r.lead.title, r.lead.domain, r.lead.venue, r.report?.headline, r.report?.author_name, r.blog?.title, r.owner].join(' ').toLowerCase().includes(needle)
  })
  const selectedRow = all.find(r => r.key === rowKey)
  const open = (row: string, column: BoardColumn) => { setCol(column); setRowKey(row, true) }
  const openCount = comments.filter(c => !c.resolved_at).length
  const openTotal = all.length - counts.live - counts.dropped

  // A row someone was sent to comes into view
  useEffect(() => { if (rowKey) document.getElementById(`row-${rowKey}`)?.scrollIntoView({ block: 'nearest' }) }, [rowKey])

  return (
    <DeskFrame title="Live board" subtitle="Every lead, report and blog in one sheet: where it is, who it's waiting on, and since when. Click any cell to comment."
      actions={<span className="inline-flex items-center gap-1.5 text-[11px] text-(--c-muted-foreground)"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Live: changes show at once</span>}>
      {/* The pipeline, left to right. Each step filters the sheet. */}
      <div className="flex items-stretch gap-1 overflow-x-auto pb-1">
        <StageChip active={stage === 'open'} onClick={() => setStage('open')} label="Everything open" n={openTotal} tone="bg-(--c-foreground)/10 text-(--c-foreground)" />
        {BOARD_STAGES.filter(s => s !== 'dropped').map((s, i) => (
          <div key={s} className="flex shrink-0 items-center gap-1">
            {i > 0 && <ChevronRight className="w-3.5 h-3.5 text-(--c-muted-foreground) shrink-0" />}
            <StageChip active={stage === s} onClick={() => setStage(s)} label={BOARD_STAGE_LABEL[s]} n={counts[s]} tone={BOARD_STAGE_TONE[s]} />
          </div>
        ))}
        <StageChip active={stage === 'all'} onClick={() => setStage('all')} label="All rows" n={all.length} tone="bg-(--c-muted) text-(--c-muted-foreground)" />
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative w-56 @max-2xl:w-full">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-(--c-muted-foreground)" />
          <input className="hub-input !pl-8 !py-1.5 text-xs w-full" value={q} onChange={e => setQ(e.target.value)} placeholder="Search topic, person, blog..." />
        </div>
        <select className="hub-input !py-1.5 text-xs !w-auto" aria-label="Person" value={person} onChange={e => setPerson(e.target.value)}>
          <option value="">Everyone</option>
          {people.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="hub-input !py-1.5 text-xs !w-auto" aria-label="Period" value={days} onChange={e => setDays(Number(e.target.value))}>
          {[30, 60, 120, 365].map(d => <option key={d} value={d}>Sessions in the last {d} days</option>)}
        </select>
        <Toggle on={onlyStuck} onClick={() => setOnlyStuck(!onlyStuck)}>Waiting over 2 days</Toggle>
        <Toggle on={onlyComments} onClick={() => setOnlyComments(!onlyComments)}><MessageSquare className="w-3 h-3" /> Open comments{openCount ? ` (${openCount})` : ''}</Toggle>
        <span className="text-[11px] text-(--c-muted-foreground) ml-auto">{rows.length} of {all.length} rows</span>
      </div>

      <div className={`grid gap-4 items-start ${selectedRow ? '@6xl:grid-cols-[minmax(0,1fr)_360px]' : ''}`}>
        <div className="rounded-xl border border-(--c-border) bg-(--c-card) overflow-auto max-h-[calc(100cqh-280px)] min-h-[300px]">
          {rows.length === 0 ? <p className="p-6 text-sm text-(--c-muted-foreground) text-center">Nothing matches these filters.</p> : (
            <table className="text-xs border-separate border-spacing-0 w-max min-w-full">
              <thead>
                <tr>
                  {COLUMNS.map(c => (
                    <th key={c.key} className={`${c.width} ${c.sticky ? `sticky ${c.sticky} z-30` : 'z-20'} sticky top-0 bg-(--c-muted) text-left font-medium text-[10px] uppercase tracking-wider text-(--c-muted-foreground) px-2 py-2 border-b border-r border-(--c-border)`}>
                      {c.label}
                    </th>
                  ))}
                  <th className="sticky top-0 z-20 bg-(--c-muted) text-left font-medium text-[10px] uppercase tracking-wider text-(--c-muted-foreground) px-2 py-2 border-b border-(--c-border) min-w-[64px]">Notes</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => {
                  const rowSelected = rowKey === r.key
                  const base = rowSelected ? 'bg-blue-50' : 'bg-(--c-card)'
                  return (
                    <tr key={r.key} id={`row-${r.key}`} className="group">
                      {COLUMNS.map(c => {
                        const n = notes(r.key, c.key)
                        const sel = rowSelected && col === c.key
                        return (
                          <td key={c.key} onClick={() => open(r.key, c.key)}
                            className={`${c.width} ${c.sticky ? `sticky ${c.sticky} z-10` : ''} ${base} group-hover:bg-(--c-accent) relative align-top px-2 py-1.5 border-b border-r border-(--c-border) cursor-cell transition-colors ${sel ? 'outline outline-2 -outline-offset-2 outline-blue-500' : ''}`}>
                            {n > 0 && <span title={`${n} open comment${n > 1 ? 's' : ''}`} className="absolute top-0 right-0 w-0 h-0 border-t-[9px] border-l-[9px] border-t-amber-500 border-l-transparent" />}
                            <Cell row={r} col={c.key} now={now} />
                          </td>
                        )
                      })}
                      <td onClick={() => open(r.key, 'row')} className={`${base} group-hover:bg-(--c-accent)/40 align-top px-2 py-1.5 border-b border-(--c-border) cursor-pointer`}>
                        <button type="button" aria-label={`Comments on ${r.blog?.title ?? r.lead.title}`} className={`inline-flex items-center gap-1 @max-3xl:min-w-10 ${notes(r.key) ? 'text-amber-700 font-medium' : 'text-(--c-muted-foreground) @5xl:opacity-0 group-hover:opacity-100 focus:opacity-100'}`}><MessageSquare className="w-3 h-3" />{notes(r.key) || ''}</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {selectedRow && <CommentPanel key={selectedRow.key} row={selectedRow} col={col} setCol={setCol} comments={comments.filter(c => c.row_key === selectedRow.key)} onClose={() => setRowKey(null, true)} />}
      </div>
    </DeskFrame>
  )
}

function StageChip({ label, n, tone, active, onClick }: { label: string; n: number; tone: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-left border transition-shadow ${active ? 'border-blue-500 ring-1 ring-blue-500' : 'border-(--c-border) hover:shadow-sm'} bg-(--c-card)`}>
      <span className={`block text-[10px] font-medium rounded px-1.5 py-0.5 w-fit ${tone}`}>{label}</span>
      <span className="block text-lg tabular-nums text-(--c-foreground) leading-tight mt-0.5">{n}</span>
    </button>
  )
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={`text-[11px] px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1 ${on ? 'bg-(--c-foreground)/10 border-(--c-foreground)/20 text-(--c-foreground) font-medium' : 'bg-(--c-card) border-(--c-border) text-(--c-muted-foreground)'}`}>
      {children}
    </button>
  )
}

