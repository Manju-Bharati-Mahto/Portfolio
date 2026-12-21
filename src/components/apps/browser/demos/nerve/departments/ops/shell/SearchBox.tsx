"use client"
import { useState } from 'react'
import { Search } from 'lucide-react'
import { searchAll } from '@/lib/demos/nerve-dept-ops-views'
import { DS } from '../../../main/ds'
import { Overlay, useNavigate } from '../../../main/host'
import { L, cx } from '../../../main/ui'
import { useOps } from '../store'

/** The top bar's search, over this login's own records. */
export default function SearchBox() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cx(L.iconGhost, '@max-3xl:!w-10 @max-3xl:!h-10')} aria-label="Search everything" title="Search"><Search className="w-4 h-4" strokeWidth={1.75} /></button>
      {open && <Results onClose={() => setOpen(false)} />}
    </>
  )
}

function Results({ onClose }: { onClose: () => void }) {
  const data = useOps(s => s.data)
  const go = useNavigate()
  const [q, setQ] = useState('')
  const groups = searchAll(data, q)
  return (
    <Overlay onClose={onClose} className={DS.overlay} onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className={cx(DS.dialog, 'max-w-xl overflow-hidden')}>
        <h2 className="sr-only">Search Branding Operations</h2>
        <div className="flex items-center gap-3 px-4 h-12 border-b border-(--nv-border)">
          <Search className="w-4 h-4 text-(--nv-faint) shrink-0" strokeWidth={1.75} />
          <input value={q} onChange={e => setQ(e.target.value)} aria-label="Search requirements, frames, work orders and vendors" placeholder="Search requirements, frames, vendors…" className="flex-1 min-w-0 bg-transparent text-[13px] outline-none placeholder:text-(--nv-faint) text-(--nv-ink)" />
          <button type="button" onClick={onClose} className="text-[11px] font-medium text-(--nv-sub) bg-(--nv-canvas) border border-(--nv-border) rounded-[4px] px-1.5 py-0.5 @max-3xl:min-h-10 @max-3xl:px-3">Esc</button>
        </div>
        <div className="max-h-[60cqh] overflow-y-auto">
          {groups.length === 0 && <p className="px-4 py-8 text-center text-[12px] text-(--nv-sub)">Nothing matches “{q}”.</p>}
          {groups.map(([name, hits]) => (
            <div key={name} className="py-2 border-b border-(--nv-border) last:border-0">
              <p className={cx(DS.eyebrow, 'px-4 py-1.5')}>{name}</p>
              {hits.map(h => (
                <button key={h.id} type="button" onClick={() => { onClose(); go(h.to) }} className="block w-full text-left px-4 py-2.5 hover:bg-(--nv-canvas)">
                  <span className="block text-[13px] font-semibold text-(--nv-ink) truncate">{h.title}</span>
                  <span className="block text-[12px] text-(--nv-sub) truncate">{h.body}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Overlay>
  )
}
