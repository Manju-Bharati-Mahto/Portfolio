"use client"
import { useCallback, useEffect, useState } from 'react'
import { usePersistedState } from '../portal'
import { Link, useAuth } from '../host'
import { History, Film, Calendar, Search, X } from 'lucide-react'
import {
  listActivity, listActivityActors, formatWhen, describeAction, activityNote, loadFailureOf,
  type FeedEntry, type ActivityActor, type LoadFailure,
} from '../data/video'
import DriveProblemNotice from '../video/DriveProblemNotice'

export default function VideoActivity() {
  const { role } = useAuth()
  const isEditor = role === 'outreach_editor'

  const [entries, setEntries] = useState<FeedEntry[]>([])
  const [actors, setActors] = useState<ActivityActor[]>([])
  const [text, setText] = usePersistedState('video.activity.text', '')
  const [userId, setUserId] = usePersistedState('video.activity.user', '')
  const [subject, setSubject] = usePersistedState<'' | 'video' | 'event'>('video.activity.subject', '')
  const [from, setFrom] = usePersistedState('video.activity.from', '')
  const [to, setTo] = usePersistedState('video.activity.to', '')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<LoadFailure | null>(null)

  useEffect(() => {
    if (isEditor) return
    listActivityActors().then(r => setActors(r.actors)).catch(() => setActors([]))
  }, [isEditor])

  const run = useCallback(async () => {
    setLoading(true)
    try {
      const r = await listActivity({
        q: text.trim() || undefined,
        userId: userId || undefined,
        subject: subject || undefined,
        from: from || undefined,
        to: to || undefined,
      })
      setEntries(r.entries)
      setError(null)
    } catch (err) {
      setError(loadFailureOf(err, 'Could not load the activity log.'))
    } finally {
      setLoading(false)
    }
  }, [text, userId, subject, from, to])

  useEffect(() => {
    const id = window.setTimeout(() => { void run() }, 300)
    return () => window.clearTimeout(id)
  }, [run])

  const active = [text.trim(), userId, subject, from, to].filter(Boolean).length

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
          <History className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h1 className="text-2xl text-(--c-foreground)">Activity</h1>
          <p className="text-sm text-(--c-muted-foreground)">
            {isEditor ? 'Everything that happened to your videos and assigned events.'
              : 'Every action across the video workflow, newest first.'}
          </p>
        </div>
      </div>

      <div className="hub-card space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-(--c-muted-foreground) absolute left-3 top-1/2 -translate-y-1/2" />
          <input aria-label="Search by action, person or title…" className="hub-input pl-9" placeholder="Search by action, person or title…"
            value={text} onChange={e => setText(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Subject" className="hub-input py-1.5 text-xs w-auto" value={subject}
            onChange={e => setSubject(e.target.value as '' | 'video' | 'event')}>
            <option value="">Everything</option>
            <option value="video">Videos only</option>
            <option value="event">Events only</option>
          </select>
          {!isEditor && (
            <select aria-label="User id" className="hub-input py-1.5 text-xs w-auto" value={userId}
              onChange={e => setUserId(e.target.value)}>
              <option value="">Anyone</option>
              {actors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          <label className="flex items-center gap-1.5 text-xs text-(--c-muted-foreground)">
            From
            <input type="date" className="hub-input py-1.5 text-xs w-auto"
              value={from} onChange={e => setFrom(e.target.value)} />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-(--c-muted-foreground)">
            To
            <input type="date" className="hub-input py-1.5 text-xs w-auto"
              value={to} onChange={e => setTo(e.target.value)} />
          </label>
          {active > 0 && (
            <button onClick={() => { setText(''); setUserId(''); setSubject(''); setFrom(''); setTo('') }}
              className="text-xs px-2.5 py-1.5 rounded-[12px] border border-(--c-border) text-(--c-muted-foreground) hover:bg-(--c-accent) inline-flex items-center gap-1">
              <X className="w-3 h-3" /> Clear {active}
            </button>
          )}
        </div>
      </div>

      {error && <DriveProblemNotice message={error.message} code={error.code} />}

      {error ? null : loading ? (
        <div className="hub-card text-center py-12 text-sm text-(--c-muted-foreground)">Loading…</div>
      ) : entries.length === 0 ? (
        <div className="hub-card text-center py-12">
          <p className="text-sm text-(--c-muted-foreground)">
            {active > 0 ? 'Nothing matches those filters.' : 'No activity recorded yet.'}
          </p>
        </div>
      ) : (
        <div className="hub-card">
          <ol className="space-y-4">
            {entries.map(entry => (
              <li key={entry.id} className="flex gap-3">
                <div className="mt-0.5 w-7 h-7 rounded-[12px] bg-(--c-muted) flex items-center justify-center shrink-0">
                  {entry.subject.type === 'video'
                    ? <Film className="w-3.5 h-3.5 text-(--c-muted-foreground)" />
                    : <Calendar className="w-3.5 h-3.5 text-(--c-muted-foreground)" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-(--c-foreground)">
                    <span className="font-medium">{entry.userName}</span>
                    {' · '}
                    {describeAction(entry.action.replace(/^event\./, ''))}
                    {entry.previousStatus && entry.newStatus && (
                      <span className="text-(--c-muted-foreground)">
                        {' '}({entry.previousStatus} → {entry.newStatus})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-(--c-muted-foreground)">
                    <Link className="hover:underline"
                      to={entry.subject.type === 'video'
                        ? `/outreach/video/videos/${entry.subject.id}`
                        : `/outreach/video/events/${entry.subject.id}`}>
                      {entry.subject.title}
                    </Link>
                    {' · '}{formatWhen(entry.timestamp)}
                  </p>
                  {entry.notes && <p className="text-xs text-(--c-muted-foreground) mt-0.5">{activityNote(entry)}</p>}
                </div>
                <span className="text-[11px] text-(--c-muted-foreground) shrink-0 capitalize">{entry.userRole}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
