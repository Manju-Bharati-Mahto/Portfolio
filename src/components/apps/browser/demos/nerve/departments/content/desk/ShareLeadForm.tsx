"use client";
import { useState } from 'react'
import { Copy, ExternalLink, Mail, MessageCircle, MessageSquare } from 'lucide-react'
import { leadUrl } from '@/lib/demos/nerve-dept-content-desk'
import { shareLeadLink } from '@/lib/demos/nerve-dept-content-work'
import { Ext, Link, copyText } from '../../../main/host'
import { useData, useStep } from '../hooks'
import { ErrorLine, Modal, btn } from './Frame'

const message = (link: string) =>
  `Hello! If something is coming up that the Riverside University Content Team should cover (a session, placement drive, MoU, research or achievement), please fill in this short form (2 minutes, no login):\n\n${link}\n\nWe will email you back with who is attending from our team.`

/** Emails pasted any way people paste them: commas, spaces, new lines, "Name <a@b>". */
const addresses = (s: string) => [...new Set((s.match(/[^\s,;<>"()]+@[^\s,;<>"()]+\.[^\s,;<>"()]+/g) ?? []).map(x => x.toLowerCase()))]

/** Sends the lead form to the people who know about events: by email, WhatsApp or text message. */
export function ShareLeadForm({ onClose }: { onClose: () => void }) {
  const token = useData().settings.lead_token
  const link = leadUrl(token)
  const [to, setTo] = useState('')
  const [note, setNote] = useState('')
  const [text, setText] = useState(() => message(link))
  const [done, setDone] = useState<string | null>(null)
  const { run, error } = useStep()
  const emails = addresses(to)

  const copy = async (what: string, label: string) => { await copyText(what); setDone(`${label} copied.`) }
  function send() {
    if (!run((d, s) => shareLeadLink(d, s, emails))) return
    setDone(`Noted for ${emails.join(', ')}. Nerve emails them the link; this demo sends nothing.`)
    setTo(''); setNote('')
  }

  return (
    <Modal title="Send the lead form" onClose={onClose} wide>
      <p className="text-sm text-(--c-muted-foreground)">
        They open the link, fill in what is happening, when, where and how to reach them, and it lands in Leads. Once you assign people, they are emailed who is attending.
      </p>
      <div className="flex gap-2 flex-wrap">
        <input className="hub-input flex-1 min-w-[220px] font-mono text-xs" readOnly value={link} aria-label="Lead form link" onFocus={e => e.currentTarget.select()} />
        <button type="button" className={btn.secondary} onClick={() => copy(link, 'Link')}><Copy className="w-4 h-4" /> Copy</button>
        <Link className={btn.secondary} to={`/lead/${token}`}><ExternalLink className="w-4 h-4" /> Open the form</Link>
      </div>

      <section className="rounded-lg border border-(--c-border) p-3 space-y-2">
        <h3 className="text-sm font-medium text-(--c-foreground) inline-flex items-center gap-1.5"><Mail className="w-4 h-4" /> Email it</h3>
        <div>
          <label className="hub-label" htmlFor="sl-to">To</label>
          <textarea id="sl-to" className="hub-input min-h-16 text-sm" value={to} onChange={e => setTo(e.target.value)} placeholder="Email addresses, separated by commas or new lines" />
        </div>
        <div>
          <label className="hub-label" htmlFor="sl-note">Message (optional)</label>
          <textarea id="sl-note" className="hub-input min-h-16 text-sm" value={note} maxLength={1500} onChange={e => setNote(e.target.value)} placeholder="Leave empty to use the standard invitation" />
        </div>
        <button type="button" className={btn.primary} onClick={send} disabled={emails.length === 0 || emails.length > 20}>
          {emails.length > 1 ? `Email ${emails.length} people` : 'Email it'}
        </button>
        {emails.length > 20 && <p className="text-xs text-amber-700">Up to 20 addresses at a time.</p>}
      </section>

      <section className="rounded-lg border border-(--c-border) p-3 space-y-2">
        <h3 className="text-sm font-medium text-(--c-foreground) inline-flex items-center gap-1.5"><MessageCircle className="w-4 h-4" /> Send it as a message</h3>
        <textarea className="hub-input min-h-32 text-sm" aria-label="Message" value={text} onChange={e => setText(e.target.value)} />
        <div className="flex gap-2 flex-wrap">
          <Ext className={btn.secondary} href={`https://wa.me/?text=${encodeURIComponent(text)}`}><MessageCircle className="w-4 h-4" /> WhatsApp</Ext>
          <button type="button" className={btn.secondary} onClick={() => setDone("In Nerve this opens your phone's messages with the text filled in.")}><MessageSquare className="w-4 h-4" /> Text message</button>
          <button type="button" className={btn.secondary} onClick={() => copy(text, 'Message')}><Copy className="w-4 h-4" /> Copy message</button>
        </div>
      </section>
      {done && <p className="text-sm text-emerald-700" role="status">{done}</p>}
      <ErrorLine error={error} />
    </Modal>
  )
}
