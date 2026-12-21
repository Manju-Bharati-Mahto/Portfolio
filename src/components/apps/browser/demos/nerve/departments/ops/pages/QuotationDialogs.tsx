"use client"
import { useState, type KeyboardEvent } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { OPEN_REQUEST, REQUEST_STATUS, emptyRequest, money, plural, requestReady, type RequestForm } from '@/lib/demos/nerve-dept-ops'
import type { QuoteInput } from '@/lib/demos/nerve-dept-ops-rules'
import { matchesWords, requestRows, type QuoteRow, type RequestRow } from '@/lib/demos/nerve-dept-ops-views'
import { today } from '../../../../session'
import { RequestFields } from '../requirements'
import { useOps } from '../store'
import { BoBadge, BoButton, BoDialog, BoField, BoInput, BoPick, BoText, MUTED } from '../ui'

interface QuoteText { vendor_id: string; amount: string; quote_date: string; notes: string }
const quoteReady = (f: QuoteText) => !!f.vendor_id && f.amount !== '' && Number(f.amount) >= 0 && !!f.quote_date
const toInput = (f: QuoteText): QuoteInput => ({ ...f, amount: Number(f.amount) })

function QuoteFields({ form, onChange, keep }: { form: QuoteText; onChange: (f: QuoteText) => void; /** A vendor since deactivated stays choosable on its own quotation */ keep?: string }) {
  const vendors = useOps(s => s.data.vendors)
  const set = (k: keyof QuoteText) => (v: string) => onChange({ ...form, [k]: v })
  return (
    <>
      <BoField label="Vendor *"><BoPick value={form.vendor_id} onChange={set('vendor_id')} empty="Select vendor" options={vendors.filter(v => v.active || v.id === keep).map(v => [v.id, v.name])} /></BoField>
      <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
        <BoField label="Amount (₹) *"><BoInput type="number" min={0} step="0.01" value={form.amount} onChange={set('amount')} /></BoField>
        <BoField label="Quotation date *"><BoInput type="date" value={form.quote_date} onChange={set('quote_date')} /></BoField>
      </div>
      <BoField label="Notes"><BoText value={form.notes} onChange={set('notes')} /></BoField>
    </>
  )
}

/**
 * The requirement is typed, not only picked: a vendor's quote often arrives before anyone has raised it.
 * Text that matches no open requirement becomes a new one, saved with the quotation in one step.
 */
export function AddQuotationDialog({ error, onClose, onSave }: { error: string | null; onClose: () => void; onSave: (quote: QuoteInput, to: string | RequestForm) => void }) {
  const data = useOps(s => s.data)
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<RequestRow | null>(null)
  const [chosenNew, setChosenNew] = useState(false)
  const [form, setForm] = useState(() => emptyRequest(today()))
  const [quote, setQuote] = useState<QuoteText>(() => ({ vendor_id: '', amount: '', quote_date: today(), notes: '' }))
  const matches = requestRows(data).filter(r => OPEN_REQUEST.includes(r.status) && matchesWords(r, text))
  const typed = text.trim()
  const isNew = !picked && typed !== '' && (chosenNew || matches.length === 0)
  const fresh = { ...form, description: typed }
  const ready = quoteReady(quote) && (picked ? true : isNew && requestReady(fresh))

  return (
    <BoDialog title="Add quotation" error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!ready} onClick={() => onSave(toInput(quote), picked ? picked.id : fresh)}>{isNew ? 'Save requirement and quotation' : 'Save quotation'}</BoButton>
      </>
    }>
      <BoField group label="Requirement *" hint={picked ? undefined : isNew
        ? 'Nothing picked. This will be saved as a new requirement, described as typed.'
        : 'Type to search by reference, work type, institute, size or description, or describe a new one.'}>
        {picked
          ? <Picked request={picked} onClear={() => { setPicked(null); setText('') }} />
          : <Combobox text={text} matches={matches} isNew={isNew} onText={v => { setText(v); if (!v.trim()) setChosenNew(false) }} onPick={r => { setPicked(r); setChosenNew(false) }} onNew={() => setChosenNew(true)} />}
      </BoField>
      {isNew && (
        <div className="rounded-lg border border-dashed border-(--c-border) p-3 space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground)">New requirement</p>
          <RequestFields form={form} onChange={setForm} compact />
          {matches.length > 0 && <button type="button" className="text-xs text-(--bp-700) hover:underline @max-3xl:min-h-10" onClick={() => setChosenNew(false)}>Pick one of the {plural(matches.length, 'matching requirement')} instead</button>}
        </div>
      )}
      <QuoteFields form={quote} onChange={setQuote} />
    </BoDialog>
  )
}

function Picked({ request: r, onClear }: { request: RequestRow; onClear: () => void }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-(--c-border) bg-(--c-muted)/40 px-3 py-2">
      <div className="min-w-0 flex-1 text-xs">
        <div className="flex flex-wrap items-center gap-1.5 text-(--c-foreground)"><span className="font-medium">{r.reference}</span><span>{r.work_type}</span><BoBadge style={REQUEST_STATUS[r.status]} /></div>
        <div className="text-(--c-muted-foreground) mt-0.5">{r.institute_name}{r.size && ` · ${r.size}`} · required {r.required_date}{r.quote_count > 0 && ` · ${plural(r.quote_count, 'quote')} so far`}</div>
        <div className="text-(--c-muted-foreground) mt-0.5 line-clamp-2">{r.description}</div>
      </div>
      <button type="button" onClick={onClear} title="Choose a different requirement" aria-label="Clear requirement" className="p-1 @max-3xl:p-3 rounded hover:bg-(--c-accent) text-(--c-muted-foreground) shrink-0"><X className="w-3.5 h-3.5" /></button>
    </div>
  )
}

/** A text box whose matches drop down beneath it, each with its institute and size, and the choice to keep the text as a new requirement. */
function Combobox({ text, matches, isNew, onText, onPick, onNew }: { text: string; matches: RequestRow[]; isNew: boolean; onText: (v: string) => void; onPick: (r: RequestRow) => void; onNew: () => void }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const shown = matches.slice(0, 8)
  const typed = text.trim()
  const options = shown.length + (typed ? 1 : 0)
  const listOpen = open && options > 0 && !isNew
  const choose = (i: number) => { if (i < shown.length) onPick(shown[i]); else onNew(); setOpen(false) }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!listOpen) { setOpen(true); setActive(0) } else setActive(a => (a + (e.key === 'ArrowDown' ? 1 : -1) + options) % options)
    } else if (e.key === 'Enter' && listOpen) {
      e.preventDefault()
      choose(Math.min(active, options - 1))
    } else if (e.key === 'Escape' && listOpen) {
      // Closes the list only, not the dialog around it
      e.stopPropagation()
      setOpen(false)
    }
  }
  const option = (i: number, extra = '') => ({
    id: `bo-requirement-${i}`, role: 'option', 'aria-selected': i === active,
    // Before the click: a click would take focus from the box first and close the list
    onMouseDown: (e: { preventDefault: () => void }) => { e.preventDefault(); choose(i) },
    onMouseEnter: () => setActive(i),
    className: `px-3 py-2 @max-3xl:py-3 cursor-pointer ${extra} ${i === active ? 'bg-(--c-accent)' : ''}`,
  })
  return (
    <div>
      <input className="hub-input" value={text} role="combobox" aria-label="Requirement" aria-expanded={listOpen} aria-autocomplete="list" aria-controls="bo-requirement-options" aria-activedescendant={listOpen ? `bo-requirement-${active}` : undefined}
        placeholder={isNew ? 'Describe the branding work required…' : 'Type a requirement: REQ-0009, Banner, an institute, a size…'}
        onChange={e => { onText(e.target.value); setOpen(true); setActive(0) }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={keys} />
      {/* In the flow, not floating: the dialog scrolls, and a floating list would be cut off at its edge */}
      {listOpen && (
        <ul id="bo-requirement-options" role="listbox" aria-label="Matching requirements" className="mt-1 max-h-64 overflow-y-auto rounded-lg border border-(--c-border) bg-(--c-card) shadow-lg text-xs">
          {shown.map((r, i) => (
            <li key={r.id} {...option(i)}>
              <div className="flex flex-wrap items-center gap-1.5 text-(--c-foreground)"><span className="font-medium">{r.reference}</span><span>{r.work_type}</span><span className="text-(--c-muted-foreground)">· {r.institute_name}{r.size && ` · ${r.size}`}</span></div>
              <div className="text-(--c-muted-foreground) truncate">{r.description}</div>
            </li>
          ))}
          {matches.length > shown.length && <li className="px-3 py-1.5 text-(--c-muted-foreground)">{matches.length - shown.length} more. Keep typing to narrow down.</li>}
          {typed && <li {...option(shown.length, 'border-t border-(--c-border) text-(--bp-700)')}><Plus className="w-3 h-3 inline -mt-0.5" /> Use “{typed}” as a new requirement</li>}
        </ul>
      )}
    </div>
  )
}

export function EditQuotationDialog({ quotation: q, error, onClose, onSave }: { quotation: QuoteRow; error: string | null; onClose: () => void; onSave: (next: QuoteInput) => void }) {
  const [form, setForm] = useState<QuoteText>({ vendor_id: q.vendor_id, amount: String(q.amount), quote_date: q.quote_date, notes: q.notes })
  const changed = form.vendor_id !== q.vendor_id || Number(form.amount) !== q.amount || form.quote_date !== q.quote_date || form.notes.trim() !== q.notes
  return (
    <BoDialog title={`Edit ${q.reference}`} error={error} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton disabled={!changed || !quoteReady(form)} onClick={() => onSave(toInput(form))}>Save changes</BoButton>
      </>
    }>
      <p className={MUTED}>{q.request_reference} · {q.work_type} · {q.institute_name}. The current version ({money(q.amount)}, v{q.revision}) is kept, so the old and new figures can be compared from the details button.</p>
      <QuoteFields form={form} onChange={setForm} keep={q.vendor_id} />
    </BoDialog>
  )
}

export function RemoveQuotationDialog({ quotation: q, onClose, onConfirm }: { quotation: QuoteRow; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  return (
    <BoDialog title={`Remove ${q.reference}?`} onClose={onClose} footer={
      <>
        <BoButton variant="ghost" onClick={onClose}>Cancel</BoButton>
        <BoButton variant="danger" onClick={() => onConfirm(reason)}><Trash2 className="w-3.5 h-3.5" /> Remove quotation</BoButton>
      </>
    }>
      <p className="text-sm text-(--c-foreground)">{q.vendor_name}: {money(q.amount)} for {q.request_reference} ({q.institute_name}).</p>
      <p className={MUTED}>
        It leaves Quotations and Approvals, but nothing is deleted: it stays in the requirement&apos;s history to compare against, and under “Show removed”.
        If it was the requirement&apos;s last quotation, the requirement goes back to Pending.
      </p>
      <BoField label="Reason (optional)"><BoInput value={reason} onChange={setReason} placeholder="e.g. Vendor withdrew, or entered twice" /></BoField>
    </BoDialog>
  )
}
