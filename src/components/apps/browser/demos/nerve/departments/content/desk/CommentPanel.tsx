"use client";
import { useEffect, useRef, useState } from 'react'
import { Check, RotateCcw, Trash2, X } from 'lucide-react'
import { BOARD_STAGE_LABEL, BOARD_STAGE_TONE, fmtWhen, type BoardColumn, type BoardComment, type BoardRow } from '@/lib/demos/nerve-dept-content'
import { addComment, deleteComment, resolveComment } from '@/lib/demos/nerve-dept-content-work'
import { ask } from '../../../main/host'
import { useMe, useStep } from '../hooks'
import { ErrorLine, btn } from './Frame'
import { BOARD_COLUMN_NAME as COLUMN_LABEL, TopicHistory } from './History'

/** Comments on one cell or the whole row, and the topic's history. */
export function CommentPanel({ row, col, setCol, comments, onClose }: { row: BoardRow; col: BoardColumn; setCol: (c: BoardColumn) => void; comments: BoardComment[]; onClose: () => void }) {
  const me = useMe()
  const meId = me.id, isAdmin = me.desk_role === 'content_admin'
  const { run, error } = useStep()
  const [body, setBody] = useState('')
  const [tell, setTell] = useState(true)
  const [showResolved, setShowResolved] = useState(false)
  // Choosing another cell goes back to that cell's comments
  const [whole, setWhole] = useState<BoardColumn | null>(null)
  const scope = col === 'row' || whole === col ? 'row' : 'cell'
  const [tab, setTab] = useState<'comments' | 'history'>('comments')
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [col])

  const shown = comments.filter(c => scope === 'row' || c.column_key === col)
  const open = shown.filter(c => !c.resolved_at)
  const resolved = shown.filter(c => c.resolved_at)
  const canTell = !!row.owner_id && row.owner_id !== meId

  function post() {
    if (run((d, s) => addComment(d, s, { lead_id: row.lead_id, row_key: row.key, column_key: col, body, notify: tell && canTell }), tell && canTell ? `Posted, and ${row.owner} has a notice.` : 'Posted.')) setBody('')
  }
  const remove = async (id: string) => { if (await ask('Delete this comment?')) run((d, s) => deleteComment(d, s, id)) }

  return (
    <aside className="hub-card !p-0 @6xl:sticky @6xl:top-4 flex flex-col max-h-[calc(100cqh-200px)]">
      <div className="p-3 border-b border-(--c-border) space-y-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-medium text-(--c-foreground) leading-snug">{row.blog?.title ?? row.lead.title}</div>
            <div className="text-[11px] text-(--c-muted-foreground)">{fmtWhen(row.lead.starts_at)}{row.report &&` · ${row.report.author_name}`}</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close comments" className="p-1 rounded hover:bg-(--c-accent) text-(--c-muted-foreground)"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`hub-badge ${BOARD_STAGE_TONE[row.stage]}`}>{BOARD_STAGE_LABEL[row.stage]}</span>
          {row.stage !== 'dropped' && <span className="text-[11px] text-(--c-muted-foreground)">waiting on {row.owner}</span>}
        </div>
        <div className="flex gap-1 pt-1.5 border-t border-(--c-border) mt-1.5">
          {(['comments', 'history'] as const).map(t => (
            <button key={t} type="button" onClick={() => setTab(t)}
              className={`text-xs px-2.5 py-1 rounded-md ${tab === t ? 'bg-(--c-primary) text-(--c-primary-foreground)' : 'text-(--c-muted-foreground) hover:text-(--c-foreground)'}`}>
              {t === 'comments' ? `Comments (${comments.filter(c => !c.resolved_at).length})` : 'Topic history'}
            </button>
          ))}
        </div>
        {tab === 'comments' && <div className="flex gap-1 pt-1">
          {col !== 'row' && (
            <button type="button" onClick={() => setWhole(null)} className={`text-[11px] px-2 py-0.5 rounded ${scope === 'cell' ? 'bg-(--c-foreground)/10 text-(--c-foreground) font-medium' : 'text-(--c-muted-foreground)'}`}>
              {COLUMN_LABEL[col]}
            </button>
          )}
          <button type="button" onClick={() => setWhole(col)} className={`text-[11px] px-2 py-0.5 rounded ${scope === 'row' ? 'bg-(--c-foreground)/10 text-(--c-foreground) font-medium' : 'text-(--c-muted-foreground)'}`}>
            Whole row ({comments.filter(c => !c.resolved_at).length})
          </button>
        </div>}
      </div>

      {tab === 'history' && (
        <div className="flex-1 overflow-y-auto p-3">
          <TopicHistory leadId={row.lead_id} />
        </div>
      )}
      {tab === 'comments' && <>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[120px]">
        {open.length === 0 && <p className="text-xs text-(--c-muted-foreground)">No open comments {scope === 'cell' ? 'on this cell' : 'on this row'}.</p>}
        {open.map(c => <CommentItem key={c.id} c={c} showCol={scope === 'row'} onCol={() => setCol(c.column_key)}
          canDelete={c.author_id === meId || isAdmin} onResolve={() => run((d, s) => resolveComment(d, s, c.id, true))}
          onDelete={() => void remove(c.id)} />)}
        {resolved.length > 0 && (
          <button type="button" className="text-[11px] text-(--c-muted-foreground) hover:underline" onClick={() => setShowResolved(s => !s)}>
            {showResolved ? 'Hide' : 'Show'} {resolved.length} resolved
          </button>
        )}
        {showResolved && resolved.map(c => <CommentItem key={c.id} c={c} showCol={scope === 'row'} onCol={() => setCol(c.column_key)}
          canDelete={c.author_id === meId || isAdmin} onReopen={() => run((d, s) => resolveComment(d, s, c.id, false))}
          onDelete={() => void remove(c.id)} />)}
      </div>

      <div className="p-3 border-t border-(--c-border) space-y-2">
        <div className="text-[11px] text-(--c-muted-foreground)">Comment on <b className="text-(--c-foreground)">{COLUMN_LABEL[col]}</b></div>
        <textarea ref={box} aria-label="Comment" className="hub-input min-h-16 text-sm" value={body} onChange={e => setBody(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); post() } }}
          placeholder="Write a comment... (Ctrl or Cmd + Enter to post)" />
        <div className="flex items-center gap-2 flex-wrap">
          {canTell && (
            <label className="text-[11px] text-(--c-muted-foreground) inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={tell} onChange={e => setTell(e.target.checked)} /> Tell {row.owner}
            </label>
          )}
          <button type="button" className={`${btn.primary} ml-auto !py-1.5`} disabled={!body.trim()} onClick={() => post()}>Comment</button>
        </div>
        <ErrorLine error={error} />
      </div>
      </>}
    </aside>
  )
}

function CommentItem({ c, showCol, onCol, canDelete, onResolve, onReopen, onDelete }: {
  c: BoardComment; showCol: boolean; onCol: () => void; canDelete: boolean
  onResolve?: () => void; onReopen?: () => void; onDelete: () => void
}) {
  return (
    <div className={`rounded-lg border p-2.5 text-sm ${c.resolved_at ? 'border-(--c-border) opacity-70' : 'border-amber-200 bg-amber-50/50 '}`}>
      <div className="flex items-center gap-1.5 text-[11px] text-(--c-muted-foreground) flex-wrap">
        <span className="font-medium text-(--c-foreground)">{c.author_name ?? 'Someone'}</span>
        <span>{fmtWhen(c.created_at)}</span>
        {showCol && c.column_key !== 'row' && (
          <button type="button" onClick={onCol} className="hub-badge bg-(--c-muted) text-(--c-muted-foreground) hover:text-(--c-foreground)">{COLUMN_LABEL[c.column_key]}</button>
        )}
      </div>
      <p className="mt-1 whitespace-pre-line text-(--c-foreground)">{c.body}</p>
      <div className="flex items-center gap-3 mt-1.5 text-[11px]">
        {onResolve && <button type="button" onClick={onResolve} className="inline-flex items-center gap-1 text-emerald-700 hover:underline"><Check className="w-3 h-3" /> Resolve</button>}
        {onReopen && <button type="button" onClick={onReopen} className="inline-flex items-center gap-1 text-(--c-muted-foreground) hover:underline"><RotateCcw className="w-3 h-3" /> Reopen</button>}
        {c.resolved_at && <span className="text-(--c-muted-foreground)">Resolved by {c.resolved_by_name ?? '-'}</span>}
        {canDelete && <button type="button" onClick={onDelete} aria-label="Delete comment" className="p-1 inline-flex items-center gap-1 text-rose-600 ml-auto"><Trash2 className="w-3 h-3" /></button>}
      </div>
    </div>
  )
}
