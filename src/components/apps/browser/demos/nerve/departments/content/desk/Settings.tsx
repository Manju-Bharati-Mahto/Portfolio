"use client";
import { useState, type ReactNode } from 'react'
import { CheckCircle2, Copy, ExternalLink, LogIn, RefreshCw, Unplug } from 'lucide-react'
import { PERMISSION_INFO, type GoogleStatus } from '@/lib/demos/nerve-dept-content'
import { leadUrl, memberRoles } from '@/lib/demos/nerve-dept-content-desk'
import { isHttpUrl } from '@/lib/demos/nerve-dept-content-rules'
import { rotateLeadLink, savePermissions, setGoogle, setMemberRoles, setReportHours } from '@/lib/demos/nerve-dept-content-work'
import { Ext, ask, copyText } from '../../../main/host'
import { useData, useMe, useStep } from '../hooks'
import { DeskFrame, ErrorLine, btn } from './Frame'

export default function Settings() {
  const isAdmin = useMe().desk_role === 'content_admin'
  const data = useData()
  const { lead_permissions: leadPerms, lead_token, google, report_hours } = data.settings
  const members = memberRoles(data)
  const leadLink = leadUrl(lead_token)
  const [hours, setHours] = useState(report_hours)
  const { run, error } = useStep()

  return (
    <DeskFrame title="Settings" subtitle="Deadlines, the public lead link, and the content team's Google account.">
      <ErrorLine error={error} />

      {isAdmin && (
        <section className="hub-card space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-(--c-foreground)">Team Lead permissions</h2>
            <p className="text-xs text-(--c-muted-foreground) mt-0.5">
              As Content Admin you can always do everything. Choose what the Team Lead can do. It applies straight away, and notices go only to whoever can act on them.
            </p>
          </div>
          <ul className="divide-y divide-(--c-border) border border-(--c-border) rounded-lg">
            {PERMISSION_INFO.map(p => (
              <li key={p.key} className="flex items-start gap-3 px-3 py-2.5">
                <input id={`perm-${p.key}`} type="checkbox" className="mt-1" checked={leadPerms[p.key]} onChange={e => run((d, s) => savePermissions(d, s, { [p.key]: e.target.checked }), 'Team Lead permissions saved.')} />
                <label htmlFor={`perm-${p.key}`} className="min-w-0 cursor-pointer">
                  <span className="block text-sm text-(--c-foreground)">{p.label}</span>
                  <span className="block text-[11px] text-(--c-muted-foreground)">{p.hint}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-(--c-muted-foreground)">Members always bring in leads and write their own reports; they never see others&apos; work.</p>
        </section>
      )}

      {isAdmin && (
        <section className="hub-card space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-(--c-foreground)">Blog reviewers & publishers</h2>
            <p className="text-xs text-(--c-muted-foreground) mt-0.5">
              Approved reports come to you to write up as blogs. You pick a blog reviewer for each; once reviewed, it goes to the publishers, who attach the live link. One person can do both. If nobody is a publisher, reviewed blogs come back to you.
            </p>
          </div>
          <div className="border border-(--c-border) rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-(--c-muted-foreground) border-b border-(--c-border)">
                  <th className="text-left font-medium px-3 py-2">Person</th>
                  <th className="font-medium px-3 py-2 w-28">Blog reviewer</th>
                  <th className="font-medium px-3 py-2 w-28">Publisher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--c-border)">
                {members.map(m => (
                  <tr key={m.id}>
                    <td className="px-3 py-2">
                      <span className="block text-(--c-foreground)">{m.name}</span>
                      <span className="block text-[11px] text-(--c-muted-foreground)">{m.email}</span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" className="w-5 h-5" aria-label={`${m.name} reviews blogs`} checked={m.blog_reviewer} onChange={e => run((d, s) => setMemberRoles(d, s, m.id, { blog_reviewer: e.target.checked }), 'Saved.')} />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" className="w-5 h-5" aria-label={`${m.name} publishes blogs`} checked={m.publisher} onChange={e => run((d, s) => setMemberRoles(d, s, m.id, { publisher: e.target.checked }), 'Saved.')} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="hub-card space-y-3">
        <h2 className="text-sm font-semibold text-(--c-foreground)">Report deadline</h2>
        <div className="flex items-end gap-2 flex-wrap">
          <div>
            <label className="hub-label" htmlFor="st-hours">Hours after the session</label>
            <input id="st-hours" type="number" min={4} max={168} className="hub-input !w-28" value={hours} onChange={e => setHours(Number(e.target.value))} />
          </div>
          <button type="button" className={btn.primary} onClick={() => run((d, s) => setReportHours(d, s, hours), 'Deadline saved. It applies to new assignments.')}>Save</button>
        </div>
        <p className="text-[11px] text-(--c-muted-foreground)">A report sent back always gets 24 hours. In Nerve, reminders go out 24 h and 6 h before and when it is overdue.</p>
      </section>

      <section className="hub-card space-y-3">
        <h2 className="text-sm font-semibold text-(--c-foreground)">Lead link for connections</h2>
        <p className="text-xs text-(--c-muted-foreground)">Share this with club heads, faculty and anyone who tells you about events. They fill in a short form (what, when, where, how to reach them), no login, and the lead lands in Leads with you notified. Once you assign people, they are emailed who is attending. To email or message it, use “Send the lead form” on Leads.</p>
        <div className="flex gap-2 flex-wrap">
          <input className="hub-input flex-1 min-w-[240px] font-mono text-xs" readOnly aria-label="Lead link" value={leadLink} onFocus={e => e.currentTarget.select()} />
          <button type="button" className={btn.secondary} onClick={() => copyText(leadLink)}><Copy className="w-4 h-4" /> Copy</button>
          <button type="button" className={btn.secondary} onClick={() => void ask('Make a new link? The old one stops working.').then(yes => yes && run(rotateLeadLink, 'New link made.'))}>
            <RefreshCw className="w-4 h-4" /> New link
          </button>
        </div>
      </section>

      <GoogleSection g={google} />
    </DeskFrame>
  )
}

function Step({ n, done, title, children }: { n: number; done: boolean; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className={`w-6 h-6 shrink-0 rounded-full text-xs font-semibold flex items-center justify-center ${done ? 'bg-emerald-600 text-white' : 'bg-(--c-muted) text-(--c-muted-foreground)'}`}>
        {done ? <CheckCircle2 className="w-4 h-4" /> : n}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-sm font-medium text-(--c-foreground)">{title}</h3>
        {children}
      </div>
    </div>
  )
}

function GoogleSection({ g }: { g: GoogleStatus }) {
  const me = useMe()
  const [expected, setExpected] = useState(g.expected_email ?? '')
  const [folder, setFolder] = useState('')
  const [sheet, setSheet] = useState('')
  const [tab, setTab] = useState(g.sheet?.tab ?? '')
  const { run, error, setError } = useStep()
  const save = (change: Partial<GoogleStatus>, done: string) => run((d, s) => setGoogle(d, s, change), done)
  const link = (url: string, then: () => void) => { if (isHttpUrl(url)) then(); else setError('Paste the full link, starting with https://.') }

  return (
    <section className="hub-card space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-(--c-foreground)">Google: photos in Drive, reports in the tracker sheet</h2>
        <p className="text-xs text-(--c-muted-foreground) mt-0.5">The content team&apos;s own Google account, apart from Outreach and Media Ops.</p>
      </div>

      <Step n={1} done={g.client !== 'none'} title="Google Cloud OAuth client">
        <p className="text-xs text-(--c-muted-foreground)">In Nerve a Super Admin saves the client id and secret here once. The demo has no real Google connection, so there is nothing to type.</p>
        <p className="text-[11px] text-emerald-700 break-all">Saved: {g.client_id}</p>
      </Step>

      <Step n={2} done={g.connected} title="Sign in with the content team's Google account">
        {g.connected ? (
          <p className="text-xs text-(--c-muted-foreground)">Connected as <b className="text-(--c-foreground)">{g.account_email}</b>{g.connected_by_name &&` by ${g.connected_by_name}`}.</p>
        ) : <>
          <div className="flex gap-2 flex-wrap items-end">
            <div className="flex-1 min-w-[220px]">
              <label className="text-[11px] text-(--c-muted-foreground)">Which account (optional: Nerve refuses any other)</label>
              <input className="hub-input text-xs" value={expected} onChange={e => setExpected(e.target.value)} placeholder="contenthead@nerve.demo" />
            </div>
            {expected && expected !== g.expected_email && (
              <button type="button" className={btn.small} onClick={() => save({ expected_email: expected }, 'Account saved.')}>Save account</button>
            )}
          </div>
        </>}
        <div className="flex gap-2 flex-wrap">
          <button type="button" className={btn.primary} onClick={() => save({ connected: true, account_email: expected || 'contenthead@nerve.demo', connected_at: new Date().toISOString(), connected_by_name: me.name }, 'Connected, in the demo only. No Google account is touched.')}>
            <LogIn className="w-4 h-4" /> {g.connected ? 'Reconnect' : 'Connect with Google'}
          </button>
          {g.connected && (
            <button type="button" className={btn.secondary} onClick={() => void ask('Disconnect Google? Photos and the tracker stop until it is connected again.').then(yes => yes && save({ connected: false }, 'Disconnected.'))}>
              <Unplug className="w-4 h-4" /> Disconnect
            </button>
          )}
        </div>
      </Step>

      <Step n={3} done={!!g.folder} title="Photo folder">
        {g.folder && (
          <Ext href={g.folder.url} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
            {g.folder.name ?? 'Content Desk'} <ExternalLink className="w-3 h-3" />
          </Ext>
        )}
        <p className="text-[11px] text-(--c-muted-foreground)">Each report gets its own folder inside, by month. To use the team&apos;s existing photo folder instead, paste its link.</p>
        <div className="flex gap-2 flex-wrap">
          <input className="hub-input text-xs flex-1 min-w-[220px]" value={folder} onChange={e => setFolder(e.target.value)} placeholder="https://drive.demo/..." disabled={!g.connected} />
          <button type="button" className={btn.small} disabled={!g.connected || !folder}
            onClick={() => link(folder, () => { save({ folder: { id: folder, name: 'Team photo folder', url: folder } }, 'Photo folder set.'); setFolder('') })}>Use this folder</button>
        </div>
      </Step>

      <Step n={4} done={!!g.sheet} title="Riverside tracker (Google Sheet)">
        {g.sheet && (
          <Ext href={g.sheet.url} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
            {g.sheet.title}, {g.sheet.tab} <ExternalLink className="w-3 h-3" />
          </Ext>
        )}
        <p className="text-[11px] text-(--c-muted-foreground)">
          Share the sheet with {g.account_email ?? 'the connected account'} as an editor. Each report sent adds one row: date, title, domain, venue, reporters, report, people, LinkedIn, photos folder, reviewer, Nerve link. An empty tab gets the headings first.
        </p>
        <div className="grid grid-cols-1 @2xl:grid-cols-[1fr_160px_auto] gap-2">
          <input className="hub-input text-xs" value={sheet} onChange={e => setSheet(e.target.value)} placeholder="https://sheets.demo/..." disabled={!g.connected} />
          <input className="hub-input text-xs" value={tab} onChange={e => setTab(e.target.value)} placeholder="Tab (first if empty)" disabled={!g.connected} />
          <button type="button" className={btn.small} disabled={!g.connected || !(sheet || g.sheet)}
            onClick={() => link(sheet || g.sheet!.url, () => { save({ sheet: { id: 'sheet', title: sheet ? 'Content tracker' : g.sheet!.title, tab: tab || 'Reports', url: sheet || g.sheet!.url } }, 'Tracker sheet set.'); setSheet('') })}>Use this sheet</button>
        </div>
      </Step>
      <ErrorLine error={error} />
    </section>
  )
}
