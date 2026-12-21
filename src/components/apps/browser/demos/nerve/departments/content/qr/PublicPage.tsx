"use client";
/** What a phone shows after a scan, inside a dialog. Opening it counts, as it would on the street. */
import { useState } from 'react'
import { Ban, Download, ExternalLink } from 'lucide-react'
import { openCode, publicUrl, redeem, submitForm, tally, usageOf, type QrCode } from '@/lib/demos/nerve-dept-content-qrrules'
import { Ext, saveFile } from '../../../main/host'
import { Modal } from '../desk/Frame'
import { useData, useNow, useStep } from '../hooks'
import { plain, solid, useCodeState } from './bits'

const WHY = { draft: "This code hasn't been published yet.", paused: 'This code is paused. Please try again later.', expired: 'This code has expired.', archived: 'This code is no longer in use.', suspended: 'This code is being checked and will not open.' }

/** Opens the code the way a scan does, then shows the page. */
export function useOpenCode(code: QrCode) {
  const { runQr } = useStep()
  const [open, setOpen] = useState(false)
  return { start: () => { if (runQr((q, s) => openCode(q, s, code.id))) setOpen(true) }, page: open && <PublicPage code={code} onClose={() => setOpen(false)} /> }
}

function PublicPage({ code, onClose }: { code: QrCode; onClose: () => void }) {
  const { qr } = useData()
  const state = useCodeState(code)
  const usage = usageOf(qr, code, useNow().toISOString())
  const { runQr, error } = useStep()
  const [through, setThrough] = useState(false)
  const gate = usage.restricted && !through
  return (
    <Modal title="Public page" onClose={onClose}>
      <p className="text-xs text-(--c-muted-foreground) break-all mb-4">{publicUrl(code)}</p>
      {state !== 'active' ? (
        <div className="text-center py-8"><Ban className="w-8 h-8 mx-auto text-(--c-muted-foreground)" /><p className="text-sm mt-3 text-(--c-foreground)">{WHY[state]}</p></div>
      ) : gate ? (
        <div className="text-center py-6 space-y-3">
          <h3 className="text-lg text-(--c-foreground)">{code.title}</h3>
          {usage.remaining === 0 ? <p className="text-sm text-rose-600">This code has been used as many times as it allows{code.usage_mode === 'recurring' ? ` this ${code.reset_period}` : ''}.</p> : <>
            <p className="text-sm text-(--c-muted-foreground)">Continuing uses this code once. {usage.remaining} {usage.remaining === 1 ? 'use' : 'uses'} left.</p>
            <button type="button" className={solid} onClick={() => { if (runQr((q, s) => redeem(q, s, code.id))) setThrough(true) }}>Use it and continue</button>
          </>}
        </div>
      ) : <Destination code={code} />}
      {error && <p role="alert" className="text-xs text-rose-600 mt-3">{error}</p>}
    </Modal>
  )
}

function Destination({ code }: { code: QrCode }) {
  const { runQr } = useStep()
  const { type, url, config: c } = code.destination
  const mark = (what: 'link_click' | 'download') => runQr((q, s) => tally(q, s, code.id, what))
  if (type === 'url') return <div className="text-center py-6 space-y-3"><p className="text-sm text-(--c-foreground)">A phone goes straight on to</p><p className="text-sm font-medium break-all text-(--c-foreground)">{url}</p><Ext href={url} className={solid}><ExternalLink className="w-4 h-4" /> Visit the site</Ext></div>
  if (type === 'profile') return (
    <div className="text-center space-y-3 max-w-sm mx-auto">
      <div className="w-16 h-16 mx-auto rounded-full bg-indigo-50 text-indigo-700 text-2xl flex items-center justify-center">{c.displayName?.charAt(0)}</div>
      <div><h3 className="text-lg text-(--c-foreground)">{c.displayName}</h3>{c.headline && <p className="text-sm text-(--c-muted-foreground)">{c.headline}</p>}</div>
      {c.bio && <p className="text-sm text-(--c-foreground)">{c.bio}</p>}
      {c.links?.map((l, i) => <Ext key={i} href={l.url} onClick={() => mark('link_click')} className={`${plain} w-full`}>{l.label}</Ext>)}
    </div>
  )
  if (type === 'contact') {
    const p = c.contact ?? {}
    const card = () => {
      const safe = (v = '') => v.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
      const lines = [['FN', p.name], ['ORG', p.org], ['TITLE', p.title], ['EMAIL', p.email], ['TEL', p.phone], ['URL', p.website], ['ADR', p.address && `;;${safe(p.address)};;;;`]]
      saveFile('contact.vcf', ['BEGIN:VCARD', 'VERSION:3.0', ...lines.flatMap(([k, v]) => (v ? [`${k}:${k === 'ADR' ? v : safe(v)}`] : [])), 'END:VCARD'].join('\r\n'), 'text/vcard')
      mark('download')
    }
    return (
      <div className="max-w-sm mx-auto space-y-3">
        <div className="text-center"><h3 className="text-lg text-(--c-foreground)">{p.name}</h3><p className="text-sm text-(--c-muted-foreground)">{[p.title, p.org].filter(Boolean).join(', ')}</p></div>
        <dl className="text-sm space-y-1">{([['Email', p.email], ['Phone', p.phone], ['Website', p.website], ['Address', p.address]] as const).map(([k, v]) => v && <div key={k} className="flex gap-3"><dt className="w-20 shrink-0 text-(--c-muted-foreground)">{k}</dt><dd className="min-w-0 break-words text-(--c-foreground)">{v}</dd></div>)}</dl>
        <button type="button" onClick={card} className={`${solid} w-full`}><Download className="w-4 h-4" /> Save contact</button>
      </div>
    )
  }
  if (type === 'file') return (
    <div className="text-center py-4 space-y-3">
      <h3 className="text-lg text-(--c-foreground)">{c.file?.title || 'Download'}</h3>
      <p className="text-xs text-(--c-muted-foreground)">{[c.file?.format, c.file?.sizeLabel].filter(Boolean).join(' · ')}</p>
      <Ext href={url} onClick={() => mark('download')} className={solid}><Download className="w-4 h-4" /> Download</Ext>
    </div>
  )
  return <Form code={code} />
}

function Form({ code }: { code: QrCode }) {
  const { runQr } = useStep()
  const form = code.destination.config.form
  const [data, setData] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  if (sent) return <p role="status" className="text-center py-8 text-sm text-(--c-foreground)">{form?.successMessage || 'Thank you. Your answer has been saved.'}</p>
  return (
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (runQr((q, s) => submitForm(q, s, code.id, data))) setSent(true) }}>
      <h3 className="text-lg text-(--c-foreground)">{code.title}</h3>
      {form?.intro && <p className="text-sm text-(--c-muted-foreground)">{form.intro}</p>}
      {form?.fields?.map(f => {
        const props = { id: `public-${f.key}`, className: 'hub-input', required: f.required, value: data[f.key] ?? '', maxLength: 1000 }
        return (
          <div key={f.key}>
            <label className="hub-label" htmlFor={props.id}>{f.label}{f.required && ' *'}</label>
            {f.type === 'textarea' ? <textarea rows={3} {...props} onChange={e => setData(d => ({ ...d, [f.key]: e.target.value }))} /> : <input type={f.type} {...props} onChange={e => setData(d => ({ ...d, [f.key]: e.target.value }))} />}
          </div>
        )
      })}
      <button type="submit" className={solid}>Send</button>
    </form>
  )
}
