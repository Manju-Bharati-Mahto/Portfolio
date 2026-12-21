"use client";
import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Download, ExternalLink, History, LayoutDashboard, Palette, Pencil, Printer, Send, Settings2, ShieldAlert, Ticket } from 'lucide-react'
import { fmtWhen } from '@/lib/demos/nerve-dept-content'
import { EVENT_LABEL, analytics, destinationText, publicUrl, setState, usageOf, type QrCode } from '@/lib/demos/nerve-dept-content-qrrules'
import { Link, useParams } from '../../../main/host'
import { say } from '../../../main/store'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../main/ui'
import { useData, useNow, useParam, useStep } from '../hooks'
import AppearanceStudio from './AppearanceStudio'
import { VersionsAndAudit } from './DetailHistory'
import { Destination, Lifecycle, Manage, Submissions, Usage } from './DetailManage'
import { useOpenCode } from './PublicPage'
import { downloadPng, downloadSvg } from './artwork'
import { Artwork, CHECKS, Chip, CopyLink, StateBadge, TYPE_META, cap, solid, svgOf, tiny, useCodeState } from './bits'

const TABS = [['overview', 'Overview', LayoutDashboard], ['content', 'Content', Pencil], ['appearance', 'Appearance', Palette], ['usage', 'Usage & access', Ticket], ['lifecycle', 'Lifecycle', Settings2], ['history', 'History', History]] as const

export default function QrDetail() {
  const { qrId } = useParams()
  const qr = useData().qr.codes.find(c => c.id === qrId)
  const [asked, setAsked] = useParam('tab')
  const { runQr } = useStep()
  const tab = TABS.some(([id]) => id === asked) ? asked! : 'overview'
  if (!qr) return <div className="hub-card space-y-3 text-sm"><p className="text-rose-600">That QR code is not here. It may have been made before the demo was reset.</p><Link to="/qr" className={tiny}><ArrowLeft className="w-4 h-4" /> All QR codes</Link></div>

  return (
    <div className="animate-fade-in space-y-5 max-w-6xl">
      <Link to="/qr" className="inline-flex items-center gap-1.5 text-sm text-(--c-muted-foreground) hover:text-(--c-foreground) cursor-pointer"><ArrowLeft className="w-4 h-4" /> All QR codes</Link>
      <Header qr={qr} />
      {qr.state === 'draft' && (
        <div className="hub-card border-sky-300 bg-sky-50 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-sm text-sky-700">This code is a <b>draft</b>. Its link won&apos;t open until you publish it.</p>
          <button type="button" onClick={() => runQr((q, s) => setState(q, s, qr.id, 'active'), `${qr.title} is live.`)} className="text-sm px-3.5 py-2 rounded-lg bg-sky-700 text-white hover:opacity-90 inline-flex items-center gap-1.5"><Send className="w-4 h-4" /> Publish</button>
        </div>
      )}
      {qr.state === 'suspended' && <div className="hub-card border-rose-300 bg-rose-50 text-sm text-rose-700 flex items-center gap-2"><ShieldAlert className="w-4 h-4 shrink-0" /><p>This code is <b>suspended</b> pending review and will not open. Only a department admin or Super Admin can lift it.</p></div>}

      <Tabs value={tab} onValueChange={t => setAsked(t === 'overview' ? null : t, true)} className="w-full">
        <TabsList className="w-full gap-1 !h-auto">{TABS.map(([id, label, Icon]) => <TabsTrigger key={id} value={id} className="gap-1.5"><Icon className="w-4 h-4" /> {label}</TabsTrigger>)}</TabsList>
        <TabsContent value="overview" className="mt-5"><Overview qr={qr} onCustomize={() => setAsked('appearance', true)} /></TabsContent>
        <TabsContent value="content" className="mt-5 space-y-5">
          <div className="hub-card p-5 max-w-3xl"><Destination key={qr.version_id} qr={qr} /></div>
          {qr.destination.type === 'form' && <Submissions qr={qr} />}
        </TabsContent>
        <TabsContent value="appearance" className="mt-5"><AppearanceStudio qr={qr} /></TabsContent>
        <TabsContent value="usage" className="mt-5"><div className="hub-card p-5 max-w-2xl"><Usage qr={qr} /></div></TabsContent>
        <TabsContent value="lifecycle" className="mt-5">
          <div className="grid @5xl:grid-cols-2 gap-5 items-start"><div className="hub-card p-5"><Lifecycle qr={qr} /></div><div className="hub-card p-5"><Manage qr={qr} /></div></div>
        </TabsContent>
        <TabsContent value="history" className="mt-5"><VersionsAndAudit qr={qr} /></TabsContent>
      </Tabs>
    </div>
  )
}

function Header({ qr }: { qr: QrCode }) {
  const { label, icon: Icon } = TYPE_META[qr.destination.type]
  const { start, page } = useOpenCode(qr)
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></div>
        <div className="min-w-0">
          <h1 className="text-2xl text-(--c-foreground) break-words">{qr.title}</h1>
          <div className="flex flex-wrap items-center gap-1.5 mt-1"><StateBadge state={useCodeState(qr)} /><Chip>{label}</Chip><Chip>{cap(qr.lifetime_mode)}</Chip><Chip>Content</Chip></div>
        </div>
      </div>
      <div className="flex items-center gap-2"><CopyLink text={publicUrl(qr)}>Copy link</CopyLink><button type="button" onClick={start} className={solid}><ExternalLink className="w-4 h-4" /> Open</button></div>
      {page}
    </div>
  )
}

function Overview({ qr, onCustomize }: { qr: QrCode; onCustomize: () => void }) {
  const data = useData()
  const now = useNow().toISOString()
  const state = useCodeState(qr)
  const [err, setErr] = useState<string | null>(null)
  const save = async (kind: 'svg' | 'png') => {
    setErr(null)
    try { if (kind === 'svg') downloadSvg(svgOf(qr), qr.title); else await downloadPng(svgOf(qr), qr.title) } catch (e) { setErr(e instanceof Error ? e.message : 'Could not save the artwork.') }
  }
  const { used, limit } = usageOf(data.qr, qr, now)
  const usage = { unlimited: 'Unlimited', single: `Single use, ${used ? 'used' : 'not used yet'}`, total: `${used} of ${limit} uses`, recurring: `${limit} per ${qr.reset_period}, ${used} used` }[qr.usage_mode]
  const lifetime = qr.lifetime_mode === 'permanent' ? 'Permanent, never expires' : qr.expires_at ? `${state === 'expired' ? 'Expired' : 'Expires'} ${fmtWhen(qr.expires_at)}` : 'Starts on first open'
  const dest = destinationText(qr.destination)
  const { byType } = analytics(data.qr.events.filter(e => e.qr_id === qr.id))

  return (
    <div className="grid @5xl:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
      <div className="hub-card p-5">
        <div className={`rounded-xl ${CHECKS} p-6 flex items-center justify-center`}><Artwork code={qr} className="w-full max-w-[260px] h-auto drop-shadow-sm" /></div>
        <div className="grid grid-cols-3 gap-2 mt-4">
          <button type="button" onClick={() => void save('svg')} className={tiny}><Download className="w-3.5 h-3.5" /> SVG</button>
          <button type="button" onClick={() => void save('png')} className={tiny}><Download className="w-3.5 h-3.5" /> PNG</button>
          <button type="button" onClick={() => say('Nerve opens a print sheet here. In the demo, download the SVG or PNG and print that.')} className={tiny}><Printer className="w-3.5 h-3.5" /> Print</button>
        </div>
        {err && <p role="alert" className="text-[11px] text-rose-600 mt-2">{err}</p>}
        <button type="button" onClick={onCustomize} className="mt-3 w-full text-sm py-2.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 inline-flex items-center justify-center gap-1.5 font-medium"><Palette className="w-4 h-4" /> Customize design <ArrowRight className="w-4 h-4" /></button>
      </div>

      <div className="space-y-5 min-w-0">
        <div className="hub-card p-5">
          <h2 className="text-[11px] font-medium uppercase tracking-wider text-(--c-muted-foreground) mb-2">Printed link · never changes</h2>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 text-sm bg-(--c-muted) rounded-lg px-3 py-2.5 truncate">{publicUrl(qr)}</code>
            <CopyLink text={publicUrl(qr)} className="p-2.5 rounded-lg border border-(--c-border) hover:bg-(--c-accent) min-w-10" />
          </div>
          <p className="mt-3 text-xs text-(--c-muted-foreground)">Point a phone at the code: it reads this address. The address is made up for the demo, so use Open to see the page behind it.</p>
        </div>
        <div className="hub-card p-5">
          <h2 className="text-[11px] font-medium uppercase tracking-wider text-(--c-muted-foreground) mb-3">At a glance</h2>
          <dl className="grid @2xl:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Fact label="Opens" title={dest}>{TYPE_META[qr.destination.type].label} · <span className="text-(--c-muted-foreground)">{dest}</span></Fact>
            <Fact label="Status">{cap(state)}</Fact><Fact label="Lifetime">{lifetime}</Fact><Fact label="Usage">{usage}</Fact>
            <Fact label="Owner">{data.people.find(p => p.id === qr.owner_id)?.full_name ?? 'Nobody'}</Fact><Fact label="Last updated">{fmtWhen(qr.updated_at)}</Fact>
          </dl>
        </div>
        <div>
          <h2 className="text-[11px] font-medium uppercase tracking-wider text-(--c-muted-foreground) mb-2">Activity, all time</h2>
          <div className="grid grid-cols-3 @6xl:grid-cols-6 gap-2">
            {EVENT_LABEL.map(([type, label]) => <div key={type} className="hub-card !px-3 !py-3"><div className="text-xl text-(--c-foreground) leading-none tabular-nums">{byType[type].toLocaleString('en-IN')}</div><div className="text-[11px] text-(--c-muted-foreground) mt-1.5">{label}</div></div>)}
          </div>
        </div>
      </div>
    </div>
  )
}

const Fact = ({ label, title, children }: { label: string; title?: string; children: ReactNode }) => (
  <div className="min-w-0"><dt className="text-[11px] text-(--c-muted-foreground)">{label}</dt><dd className="text-(--c-foreground) mt-0.5 truncate" title={title}>{children}</dd></div>
)
