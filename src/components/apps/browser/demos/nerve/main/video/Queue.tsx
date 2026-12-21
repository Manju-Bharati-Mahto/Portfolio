"use client"
import { copyText, Overlay, Link, useLoad } from '../host'
import { useCallback, useState } from 'react'
import {
  Send, Download, Copy, Check, AlertCircle, Loader2, X, Inbox, CalendarClock, Share2,
} from 'lucide-react'
import {
  publishingQueue, publishVideo, scheduleVideo, listVideos, localDay, downloadCaption,
  formatWhen, loadFailureOf, type VideoRecord, type LiveUrlPlatform, type LoadFailure,
} from '../data/video'
import Clip from './Clip'
import DriveProblemNotice from '../video/DriveProblemNotice'
import { useMayPublishVideos } from '../video/roles'

export default function VideoQueue() {
  const canPublish = useMayPublishVideos()
  const [videos, setVideos] = useState<VideoRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<LoadFailure | null>(null)
  const [publishing, setPublishing] = useState<VideoRecord | null>(null)
  const [scheduling, setScheduling] = useState<VideoRecord | null>(null)
  const [publishedToday, setPublishedToday] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const [{ videos }, published] = await Promise.all([
        publishingQueue(), listVideos({ status: 'published' }),
      ])
      setVideos(videos)
      const today = localDay()
      setPublishedToday(published.videos.filter(v => v.publishedAt && localDay(new Date(v.publishedAt)) === today).length)
      setError(null)
    } catch (err) {
      setError(loadFailureOf(err, 'Could not load the queue.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useLoad(refresh)

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
          <Inbox className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h1 className="text-2xl text-(--c-foreground)">Publishing Queue</h1>
          <p className="text-sm text-(--c-muted-foreground)">
            {canPublish
              ? 'Approved videos waiting to go live — schedule a posting time, or mark one as published.'
              : 'Approved videos waiting to go live. The publishers schedule and post them.'}
          </p>
        </div>
      </div>

      {!loading && !error && (
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Today's posts" value={
            videos.filter(v => v.scheduledFor && localDay(new Date(v.scheduledFor)) === localDay()).length + publishedToday} />
          <Stat label="Pending publishing" value={videos.length} />
          <Stat label="Published today" value={publishedToday} />
        </div>
      )}

      {error && <DriveProblemNotice message={error.message} code={error.code} />}

      {error ? null : loading ? (
        <div className="hub-card text-center py-12 text-sm text-(--c-muted-foreground)">Loading…</div>
      ) : videos.length === 0 ? (
        <div className="hub-card text-center py-12">
          <p className="text-sm text-(--c-muted-foreground)">
            Nothing waiting. Videos appear here once a reviewer approves them.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {videos.map(v => (
            <QueueCard key={v.id} video={v} canPublish={canPublish}
              onPublish={() => setPublishing(v)} onSchedule={() => setScheduling(v)} />
          ))}
        </div>
      )}

      {scheduling && (
        <ScheduleDialog
          video={scheduling}
          onClose={() => setScheduling(null)}
          onDone={async () => { setScheduling(null); await refresh() }}
        />
      )}

      {publishing && (
        <PublishDialog
          video={publishing}
          onClose={() => setPublishing(null)}
          onDone={async () => { setPublishing(null); await refresh() }}
        />
      )}
    </div>
  )
}

function QueueCard({ video, canPublish, onPublish, onSchedule }: {
  video: VideoRecord; canPublish: boolean; onPublish: () => void; onSchedule: () => void
}) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="hub-card">
      <div className="grid grid-cols-1 @3xl:grid-cols-[260px_1fr] gap-4">
        <Clip title={video.title} />
        <div className="min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <Link to={`/outreach/video/videos/${video.id}`}
                className="text-sm font-medium text-(--c-foreground) hover:underline">
                {video.title}
              </Link>
              <p className="text-xs text-(--c-muted-foreground)">
                {video.client} · submitted {formatWhen(video.submittedAt)}
                {video.scheduledFor && <> · <b className="text-violet-700">scheduled for {formatWhen(video.scheduledFor)}</b></>}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={async () => {
                  await copyText(video.caption)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-(--c-muted) text-(--c-muted-foreground) hover:bg-(--c-accent) inline-flex items-center gap-1">
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied' : 'Copy caption'}
              </button>
              <button onClick={() => downloadCaption(video)}
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-blue-100 text-blue-700 hover:opacity-80 inline-flex items-center gap-1">
                <Download className="w-3 h-3" /> Download
              </button>
              {canPublish && (
                <>
                  <button onClick={onSchedule}
                    className="text-xs px-2.5 py-1.5 rounded-[12px] bg-violet-100 text-violet-700 hover:opacity-80 inline-flex items-center gap-1">
                    <CalendarClock className="w-3 h-3" /> {video.scheduledFor ? 'Reschedule' : 'Schedule'}
                  </button>
                  <button onClick={onPublish}
                    className="text-xs px-2.5 py-1.5 rounded-[12px] bg-emerald-600 text-white hover:opacity-90 inline-flex items-center gap-1">
                    <Send className="w-3 h-3" /> Mark as published
                  </button>
                </>
              )}
            </div>
          </div>
          {video.socialPageNames && video.socialPageNames.length > 0 && (
            <div className="flex items-start gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-(--c-muted-foreground) pt-0.5">
                <Share2 className="w-3 h-3" /> Publish to:
              </span>
              {video.socialPageNames.map((name, i) => (
                <span key={`${name}-${i}`} className="hub-badge bg-orange-50 text-orange-700">{name}</span>
              ))}
            </div>
          )}
          <p className="text-xs text-(--c-foreground) whitespace-pre-wrap bg-(--c-muted)/40 rounded-[12px] p-2.5 max-h-32 overflow-y-auto">
            {video.caption}
          </p>
        </div>
      </div>
    </div>
  )
}

function PublishDialog({ video, onClose, onDone }: {
  video: VideoRecord
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const [instagram, setInstagram] = useState('')
  const [facebook, setFacebook] = useState('')
  const [remark, setRemark] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function publish() {
    setBusy(true)
    setError(null)
    try {
      const liveUrls: Partial<Record<LiveUrlPlatform, string>> = {}
      if (instagram.trim()) liveUrls.instagram = instagram.trim()
      if (facebook.trim()) liveUrls.facebook = facebook.trim()
      await publishVideo(video.id, liveUrls, remark.trim())
      await onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish.')
      setBusy(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-md max-h-full overflow-y-auto">
        <div className="flex items-start justify-between p-4 border-b border-(--c-border)">
          <div>
            <h2 className="text-base text-(--c-foreground)">Mark as published</h2>
            <p className="text-xs text-(--c-muted-foreground) truncate max-w-xs">{video.title}</p>
          </div>
          <button aria-label="Close" onClick={onClose} disabled={busy}
            className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground) disabled:opacity-40">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-(--c-muted-foreground)">
            Post the video, then record where it went. Both links are optional and can be
            added later.
          </p>
          <div>
            <label className="hub-label">Instagram link</label>
            <input aria-label="Instagram link" className="hub-input" value={instagram} onChange={e => setInstagram(e.target.value)}
              placeholder="https://www.instagram.com/p/…" />
          </div>
          <div>
            <label className="hub-label">Facebook link</label>
            <input aria-label="Facebook link" className="hub-input" value={facebook} onChange={e => setFacebook(e.target.value)}
              placeholder="https://www.facebook.com/…" />
          </div>
          <div>
            <label className="hub-label">Remark</label>
            <textarea aria-label="Remark" className="hub-input min-h-16" value={remark} onChange={e => setRemark(e.target.value)}
              placeholder="Optional — anything worth knowing about this post" />
            <p className="text-[11px] text-(--c-muted-foreground) mt-1">Saved with the video, and in its file in Google Drive.</p>
          </div>
          {error && (
            <div className="hub-card bg-rose-50 border-rose-200 flex items-start gap-2 text-xs text-rose-900">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border)">
          <button onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">
            Cancel
          </button>
          <button onClick={publish} disabled={busy}
            className="px-4 py-2 rounded-[12px] bg-emerald-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-2">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? 'Publishing…' : 'Mark as published'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}

function ScheduleDialog({ video, onClose, onDone }: {
  video: VideoRecord
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const initial = video.scheduledFor ? toLocalInput(video.scheduledFor) : ''
  const [when, setWhen] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await scheduleVideo(video.id, new Date(when).toISOString())
      await onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not schedule.')
      setBusy(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-md max-h-full flex flex-col">
        <div className="flex items-start justify-between p-4 border-b border-(--c-border) shrink-0">
          <div>
            <h2 className="text-base text-(--c-foreground)">{initial ? 'Reschedule' : 'Schedule'} posting</h2>
            <p className="text-xs text-(--c-muted-foreground) truncate max-w-xs">{video.title}</p>
          </div>
          <button aria-label="Close" onClick={onClose} disabled={busy}
            className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground) disabled:opacity-40">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 overflow-y-auto">
          <div>
            <label className="hub-label">Posting date and time</label>
            <input aria-label="Posting date and time" className="hub-input" type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} />
          </div>
          <p className="text-xs text-(--c-muted-foreground)">
            Nothing posts automatically. When the time comes the publishers are reminded, and the
            video stays here until someone marks it published.
          </p>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border) shrink-0">
          <button onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">
            Cancel
          </button>
          <button onClick={save} disabled={busy || !when}
            className="px-4 py-2 rounded-[12px] bg-violet-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40">
            {busy ? 'Saving…' : 'Save schedule'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}

function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="hub-card py-3">
      <div className="text-2xl text-(--c-foreground) leading-none">{value}</div>
      <div className="text-[11px] text-(--c-muted-foreground) mt-1">{label}</div>
    </div>
  )
}
