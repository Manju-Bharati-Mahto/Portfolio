"use client"
import { copyText, Overlay, Link, useAuth, useLoad } from '../host'
import { useCallback, useState } from 'react'
import {
  ShieldCheck, Download, Copy, Check, AlertCircle, Loader2, X, ThumbsUp, ThumbsDown,
} from 'lucide-react'
import {
  reviewQueue, approveVideo, rejectVideo, downloadCaption,
  formatWhen, loadFailureOf, type VideoRecord, type LoadFailure,
} from '../data/video'
import Clip from './Clip'
import DriveProblemNotice from '../video/DriveProblemNotice'
import { hasVideoRole, useVideoTabEdit } from '../video/roles'

export default function VideoReview() {
  const { role } = useAuth()
  const canDecide = useVideoTabEdit('review', hasVideoRole(role, ['manager', 'admin']))
  const [videos, setVideos] = useState<VideoRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<LoadFailure | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<VideoRecord | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const { videos } = await reviewQueue()
      setVideos(videos)
      setLoadError(null)
    } catch (err) {
      setLoadError(loadFailureOf(err, 'Could not load the review queue.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useLoad(refresh)

  async function approve(video: VideoRecord, remark: string) {
    setBusyId(video.id)
    setError(null)
    try {
      await approveVideo(video.id, remark.trim())
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not approve that video.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-amber-600" />
        </div>
        <div>
          <h1 className="text-xl text-(--c-foreground)">Review queue</h1>
          <p className="text-sm text-(--c-muted-foreground)">
            Content waiting on you. Approving releases it to the publishers.
          </p>
        </div>
      </div>

      {loadError && <DriveProblemNotice message={loadError.message} code={loadError.code} />}
      {error && (
        <div className="hub-card flex items-start gap-2 text-sm text-rose-600">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
        </div>
      )}

      {loadError ? null : loading ? (
        <div className="hub-card text-center py-12 text-sm text-(--c-muted-foreground)">
          <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading…
        </div>
      ) : videos.length === 0 ? (
        <div className="hub-card text-center py-12">
          <ShieldCheck className="w-8 h-8 text-(--c-muted-foreground)/40 mx-auto mb-2" />
          <p className="text-sm text-(--c-muted-foreground)">Nothing is waiting for review.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map(v => (
            <ReviewCard key={v.id} video={v} busy={busyId === v.id}
              canDecide={canDecide} onApprove={remark => approve(v, remark)} onReject={() => setRejecting(v)} />
          ))}
        </div>
      )}

      {rejecting && (
        <RejectDialog video={rejecting}
          onClose={() => setRejecting(null)}
          onDone={async () => { setRejecting(null); await refresh() }} />
      )}
    </div>
  )
}

function ReviewCard({ video, busy, canDecide, onApprove, onReject }: {
  video: VideoRecord; busy: boolean; canDecide: boolean; onApprove: (remark: string) => void; onReject: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [remark, setRemark] = useState('')
  const hasPage = (video.socialPageNames?.length ?? 0) > 0

  return (
    <div className="hub-card space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <Link to={`/outreach/video/videos/${video.id}`}
            className="text-sm font-medium text-(--c-foreground) hover:underline">
            {video.title}
          </Link>
          <p className="text-xs text-(--c-muted-foreground) mt-0.5">
            {video.client}
            {video.submittedAt && ` · submitted ${formatWhen(video.submittedAt)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => downloadCaption(video)}
            className="text-xs px-2.5 py-1.5 rounded-[12px] bg-blue-100 text-blue-700 hover:opacity-80 inline-flex items-center gap-1">
            <Download className="w-3 h-3" /> Download
          </button>
          {canDecide && (
            <>
              <button onClick={onReject} disabled={busy}
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-rose-100 text-rose-700 hover:opacity-80 disabled:opacity-40 inline-flex items-center gap-1">
                <ThumbsDown className="w-3 h-3" /> Send back
              </button>
              <button onClick={() => onApprove(remark)} disabled={busy || !hasPage}
                title={!hasPage ? 'This submission has no publishing page selected — it cannot be approved.' : undefined}
                className="text-xs px-2.5 py-1.5 rounded-[12px] bg-emerald-600 text-white hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" /> {busy ? 'Approving…' : 'Approve'}
              </button>
            </>
          )}
        </div>
      </div>

      <Clip title={video.title} />

      <div>
        <p className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground) mb-1">Publishing page(s)</p>
        {hasPage ? (
          <div className="flex flex-wrap gap-1.5">
            {video.socialPageNames!.map((name, i) => (
              <span key={i} className="hub-badge bg-orange-50 text-orange-700 text-[11px]">{name}</span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-rose-600 inline-flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" /> No publishing page selected — approval is blocked until a page is set.
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground)">Caption</p>
          <button
            onClick={() => { void copyText(video.caption); setCopied(true); setTimeout(() => setCopied(false), 1500) }}
            className="text-xs px-2 py-1 rounded-[12px] border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent) inline-flex items-center gap-1">
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="text-sm text-(--c-foreground) whitespace-pre-wrap">{video.caption}</p>
      </div>

      {video.notes && (
        <div>
          <p className="text-[11px] uppercase tracking-widest text-(--c-muted-foreground) mb-1">Editor’s description</p>
          <p className="text-sm text-(--c-foreground) whitespace-pre-wrap">{video.notes}</p>
        </div>
      )}

      <div>
        <label className="hub-label">Remark on approval (optional)</label>
        <input aria-label="Remark on approval (optional)" className="hub-input" value={remark} onChange={e => setRemark(e.target.value)}
          placeholder="e.g. Use this one for the launch post" />
        <p className="text-[11px] text-(--c-muted-foreground) mt-1">
          Saved with the video and in its file in Google Drive. Sending it back asks for a reason instead.
        </p>
      </div>
    </div>
  )
}

function RejectDialog({ video, onClose, onDone }: {
  video: VideoRecord; onClose: () => void; onDone: () => Promise<void>
}) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    setBusy(true)
    setError(null)
    try {
      await rejectVideo(video.id, reason.trim())
      await onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send that back.')
      setBusy(false)
    }
  }

  return (
    <Overlay onClose={onClose} className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-(--c-card) rounded-xl border border-(--c-border) w-full max-w-md max-h-full flex flex-col">
        <div className="flex items-start justify-between p-4 border-b border-(--c-border) shrink-0">
          <h2 className="text-base text-(--c-foreground)">Send back for changes</h2>
          <button aria-label="Close" onClick={onClose} disabled={busy}
            className="p-2 rounded-[12px] hover:bg-(--c-accent) text-(--c-muted-foreground) disabled:opacity-40">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3 overflow-y-auto">
          <p className="text-sm text-(--c-muted-foreground)">
            “{video.title}” goes back to the editor. They will see exactly what you write here.
          </p>
          <div>
            <label className="hub-label">What needs changing? *</label>
            <textarea aria-label="What needs changing?" className="hub-input min-h-28" value={reason} autoFocus
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. The logo in the last three seconds is the old one." />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
        <div className="flex items-center justify-end gap-2 p-4 border-t border-(--c-border) shrink-0">
          <button onClick={onClose} disabled={busy}
            className="px-4 py-2 rounded-[12px] border border-(--c-border) text-sm text-(--c-muted-foreground) hover:bg-(--c-accent) disabled:opacity-40">
            Cancel
          </button>
          <button onClick={send} disabled={busy || !reason.trim()}
            className="px-4 py-2 rounded-[12px] bg-rose-600 text-white text-sm font-medium hover:opacity-90 disabled:opacity-40">
            {busy ? 'Sending…' : 'Send back'}
          </button>
        </div>
      </div>
    </Overlay>
  )
}
