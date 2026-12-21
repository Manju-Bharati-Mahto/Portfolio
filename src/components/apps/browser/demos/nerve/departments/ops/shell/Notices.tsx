"use client"
import { useState } from 'react'
import { AlertCircle, CheckCheck, History, Info, X } from 'lucide-react'
import { notices } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { useNavigate } from '../../../main/host'
import { Badge, IconTile, L, cx } from '../../../main/ui'
import { editOps, useOps } from '../store'

export function useNotices() {
  const data = useOps(s => s.data)
  const all = notices(data, today())
  return { all, unread: all.filter(n => !data.readNotices.includes(n.id)) }
}

/** The slide-out panel on a wide window, or a page of its own on a narrow one. */
export function NoticePanel({ onClose }: { onClose?: () => void }) {
  const { all, unread } = useNotices()
  const [history, setHistory] = useState(false)
  const go = useNavigate()
  const visible = history ? all : unread
  const markAll = (
    <button type="button" disabled={!unread.length} onClick={() => editOps(d => ({ ...d, readNotices: [...new Set([...d.readNotices, ...all.map(n => n.id)])] }))} className={cx(L.btn, L.btnPrimary, L.btnSm, '@max-3xl:!h-10', onClose && 'w-full')}>
      <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.75} /> Mark all as read
    </button>
  )
  return (
    <>
      <div className="flex items-center justify-between gap-2 px-4 py-1.5 min-h-12 border-b border-(--nv-border) shrink-0">
        <h2 className="text-[13px] font-semibold text-(--nv-ink) flex items-center gap-2">{history ? 'History' : onClose ? 'Notifications' : 'Unread'}{!history && unread.length > 0 && <Badge hue="amber">{unread.length}</Badge>}</h2>
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => setHistory(v => !v)} aria-pressed={history} aria-label={history ? 'Back to unread' : 'Show history'} title={history ? 'Back to unread' : 'History: everything, including read items'} className={cx(L.iconGhost, '@max-3xl:!w-10 @max-3xl:!h-10', history && 'bg-(--nv-raised) !text-(--nv-ink)')}><History className="w-3.5 h-3.5" strokeWidth={1.75} /></button>
          {onClose ? <button type="button" onClick={onClose} className={L.iconGhost} aria-label="Close notifications"><X className="w-3.5 h-3.5" strokeWidth={1.75} /></button> : markAll}
        </span>
      </div>
      <div className={cx('divide-y divide-(--nv-border)', onClose && 'overflow-y-auto flex-1 min-h-0')}>
        {visible.length === 0 && <p className="px-4 py-10 text-center text-[12px] text-(--nv-sub)">{history ? 'No notifications yet.' : 'All caught up. Open history to see earlier items.'}</p>}
        {visible.map(n => (
          <button key={n.id} type="button" onClick={() => { onClose?.(); go(n.to) }} className={cx('w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-(--nv-canvas)', !unread.includes(n) && 'opacity-60')}>
            <IconTile icon={n.type === 'warning' ? AlertCircle : Info} hue={n.type === 'warning' ? 'amber' : 'blue'} />
            <span className="min-w-0"><span className="block text-[13px] font-semibold text-(--nv-ink)">{n.title}</span><span className="block text-[12px] text-(--nv-sub) mt-0.5 leading-snug break-words">{n.body}</span></span>
          </button>
        ))}
      </div>
      {onClose && <div className="px-4 py-3 border-t border-(--nv-border) bg-(--nv-canvas) shrink-0">{markAll}</div>}
    </>
  )
}
