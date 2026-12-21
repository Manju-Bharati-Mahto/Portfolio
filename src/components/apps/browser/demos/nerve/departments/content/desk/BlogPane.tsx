"use client";
import { useState } from 'react'
import { CheckCircle2, ExternalLink, FolderOpen, Globe, PenLine, Send, Sparkles, Trash2, Undo2 } from 'lucide-react'
import { retryDoc } from '@/lib/demos/nerve-dept-content-archive'
import { BLOG_STATUS_LABEL, BLOG_STATUS_TONE, fmtWhen, type Blog, type DeskPerson, type DeskUser, type Report } from '@/lib/demos/nerve-dept-content'
import { blogDocs, nameOf, reportsOf } from '@/lib/demos/nerve-dept-content-desk'
import { addToAskAi, createBlog, deleteBlog, moveBlog, updateBlog } from '@/lib/demos/nerve-dept-content-work'
import { Ext, ask } from '../../../main/host'
import { useData, useStep } from '../hooks'
import { useContent } from '../store'
import { Empty, ErrorLine, activityText, btn } from './Frame'
import { DocChips } from './History'
import { ReportDocLinks } from './Report'

/** Who can review: the named blog reviewers, and the Content Admin themself. */
function ReviewerSelect({ value, onChange, reviewers, me }: { value: string; onChange: (v: string) => void; reviewers: DeskPerson[]; me: DeskUser }) {
  const options = reviewers.some(r => r.id === me.id) ? reviewers : [...reviewers, { id: me.id, name: `${me.name} (me)`, email: '', role: me.role }]
  return (
    <div>
      <label className="hub-label" htmlFor="bl-reviewer">Blog reviewer</label>
      <select id="bl-reviewer" className="hub-input" value={value} onChange={e => onChange(e.target.value)}>
        <option value="">Choose a reviewer...</option>
        {options.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      {reviewers.length === 0 && <p className="text-[11px] text-(--c-muted-foreground) mt-1">Name the blog reviewers in Desk settings.</p>}
    </div>
  )
}

/** The approved report, as the writer and reviewers see it. */
function SourceReport({ report }: { report: Report }) {
  return (
    <div className="rounded-lg border border-(--c-border) p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-medium text-(--c-foreground)">From {report.author_name}&apos;s report</h3>
        {report.photo_folder_url && (
          <Ext href={report.photo_folder_url} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
            <FolderOpen className="w-3.5 h-3.5" /> Photos
          </Ext>
        )}
      </div>
      <p className="text-sm text-(--c-foreground)">{report.headline || report.lead_title}</p>
      <p className="text-[11px] text-(--c-muted-foreground)">{report.lead_title} · {report.domain} · {fmtWhen(report.starts_at)}{report.reviewer_name &&` · approved by ${report.reviewer_name}`}</p>
      <ReportDocLinks report={report} />
      {report.body.trim() && <p className="text-xs text-(--c-muted-foreground) whitespace-pre-line">{report.body}</p>}
      {report.people.length > 0 && (
        <ul className="text-xs text-(--c-muted-foreground) list-disc pl-4">
          {report.people.map((p, i) => <li key={i}>{[p.name, p.designation].filter(Boolean).join(', ')}{p.quote && `: “${p.quote}”`}</li>)}
        </ul>
      )}
    </div>
  )
}

export function StartBlog({ reportId, me, reviewers, onCreated }: { reportId: string; me: DeskUser; reviewers: DeskPerson[]; onCreated: (id: string) => void }) {
  const report = reportsOf(useData(), r => r.id === reportId)[0] as Report | undefined
  const [title, setTitle] = useState(report?.headline || report?.lead_title || '')
  const [docUrl, setDocUrl] = useState('')
  const [reviewer, setReviewer] = useState('')
  const { run, error } = useStep()
  if (!report) return <Empty>That report is no longer here.</Empty>

  function create(andSubmit: boolean) {
    const made = run((d, s) => {
      const next = createBlog(d, s, { report_id: reportId, title, doc_url: docUrl, reviewer_id: reviewer || null })
      return andSubmit ? moveBlog(next, s, next.blogs.at(-1)!.id, 'submit') : next
    }, andSubmit ? 'Sent to the reviewer.' : 'Saved as writing.')
    if (made) onCreated(useContent.getState().data.blogs.at(-1)!.id)
  }

  return (
    <div className="hub-card space-y-4">
      <h2 className="text-lg text-(--c-foreground) inline-flex items-center gap-2"><PenLine className="w-4 h-4" /> Write a blog</h2>
      <SourceReport report={report} />
      <div>
        <label className="hub-label" htmlFor="bl-title">Working title</label>
        <input id="bl-title" className="hub-input" value={title} onChange={e => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="hub-label" htmlFor="bl-doc">Blog document link</label>
        <input id="bl-doc" className="hub-input" type="url" value={docUrl} onChange={e => setDocUrl(e.target.value.trim())} placeholder="https://docs.demo/..." />
        <p className="text-[11px] text-(--c-muted-foreground) mt-1">Write the blog in a Google Doc shared with the team. You can add the link later.</p>
      </div>
      <ReviewerSelect value={reviewer} onChange={setReviewer} reviewers={reviewers} me={me} />
      <div className="flex items-center gap-2 flex-wrap border-t border-(--c-border) pt-3">
        <button type="button" className={btn.primary} disabled={!docUrl || !reviewer} onClick={() => create(true)}
          title={!docUrl || !reviewer ? 'Add the doc link and a reviewer to send it now' : undefined}>
          <Send className="w-4 h-4" /> Send to reviewer
        </button>
        <button type="button" className={btn.secondary} onClick={() => create(false)}>Save as writing</button>
        <span className="text-[11px] text-(--c-muted-foreground)">One report can become more than one blog. Come back to start another.</span>
      </div>
      <ErrorLine error={error} />
    </div>
  )
}

export function BlogPane({ blog, me, reviewers }: { blog: Blog; me: DeskUser; reviewers: DeskPerson[] }) {
  const data = useData()
  const report = reportsOf(data, r => r.id === blog.report_id)[0] as Report | undefined
  const activity = data.activity.filter(a => a.detail.blog_id === blog.id).toReversed()
  const copies = blogDocs(data, me, blog.id)
  const [form, setForm] = useState({ title: blog.title, doc_url: blog.doc_url, reviewer_id: blog.reviewer_id ?? '' })
  const [links, setLinks] = useState({ live_url: blog.live_url, medium_url: blog.medium_url })
  const [note, setNote] = useState('')
  const [flash, setFlash] = useState<string | null>(null)
  const { run: step, error } = useStep()

  const isAdmin = me.desk_role === 'content_admin'
  const canWrite = me.blogs.write && blog.status !== 'published'
  const canReview = blog.status === 'in_review' && (blog.reviewer_id === me.id || isAdmin)
  const canPublish = blog.status === 'reviewed' && me.blogs.publish
  const dirty = form.title !== blog.title || form.doc_url !== blog.doc_url || form.reviewer_id !== (blog.reviewer_id ?? '')

  type Edit = Parameters<typeof step>[0]
  function run(edit: Edit, done: string) { if (step(edit)) { setNote(''); setFlash(done) } else setFlash(null) }
  const save: Edit = (d, s) => (dirty ? updateBlog(d, s, blog.id, { title: form.title, doc_url: form.doc_url, reviewer_id: form.reviewer_id || null }) : d)
  const move = (action: Parameters<typeof moveBlog>[3], more?: Parameters<typeof moveBlog>[4]): Edit => (d, s) => moveBlog(save(d, s), s, blog.id, action, more)
  async function remove() {
    if (await ask(`Remove the blog "${blog.title}"? The report stays approved.`)) step((d, s) => deleteBlog(d, s, blog.id), 'Blog removed.')
  }

  return (
    <div className="hub-card space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg text-(--c-foreground)">{blog.title}</h2>
          <p className="text-xs text-(--c-muted-foreground) mt-0.5">
            Written by {blog.writer_name ?? '-'}{blog.reviewer_name &&` · reviewer ${blog.reviewer_name}`}{blog.publisher_name &&` · published by ${blog.publisher_name}`}
          </p>
        </div>
        <span className={`hub-badge ${BLOG_STATUS_TONE[blog.status]}`}>{BLOG_STATUS_LABEL[blog.status]}</span>
      </div>

      {flash && <p className="text-sm text-emerald-700 bg-emerald-50 rounded-lg p-2">{flash}</p>}
      {blog.status === 'changes_requested' && blog.review_note && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Changes asked for</p>
          <p className="mt-1 whitespace-pre-line">{blog.review_note}</p>
        </div>
      )}

      {blog.status === 'published' && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm space-y-1">
          <p className="font-medium text-emerald-900">Live since {fmtWhen(blog.published_at)}</p>
          <Ext href={blog.live_url} className="text-blue-600 hover:underline inline-flex items-center gap-1 break-all"><Globe className="w-3.5 h-3.5" /> {blog.live_url}</Ext>
          {blog.medium_url && <Ext href={blog.medium_url} className="block text-blue-600 hover:underline text-xs break-all">Medium: {blog.medium_url}</Ext>}
          <div className="flex items-center gap-2 flex-wrap text-xs text-emerald-900 pt-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {blog.in_ask_ai ? `In Ask AI since ${fmtWhen(blog.in_ask_ai)}: the blog's link and what is in it.` : 'Not in Ask AI yet.'}
            </span>
            {(me.blogs.write || me.blogs.publish) && (
              <button type="button" className={btn.small}
                onClick={() => run((d, s) => addToAskAi(d, s, blog.id), 'Ask AI has the latest version.')}>
                {blog.in_ask_ai ? 'Fetch the doc again' : 'Add to Ask AI'}
              </button>
            )}
          </div>
        </div>
      )}

      {(blog.doc_url || blog.photo_folder_url) && (
        <div className="flex items-center gap-2 flex-wrap">
          {blog.doc_url && (
            <Ext href={blog.doc_url} className={btn.secondary}>
              <ExternalLink className="w-4 h-4" /> {blog.status === 'reviewed' || blog.status === 'published' ? 'Open the final blog' : 'Open the blog doc'}
            </Ext>
          )}
          {blog.photo_folder_url && (
            <Ext href={blog.photo_folder_url} className={btn.secondary}>
              <FolderOpen className="w-4 h-4" /> Photos
            </Ext>
          )}
        </div>
      )}

      {canWrite && (
        <div className="rounded-lg border border-(--c-border) p-3 space-y-3">
          <div>
            <label className="hub-label" htmlFor="bl-name">Title</label>
            <input id="bl-name" className="hub-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label className="hub-label" htmlFor="bl-link">Blog document link</label>
            <input id="bl-link" className="hub-input" type="url" value={form.doc_url} onChange={e => setForm(f => ({ ...f, doc_url: e.target.value.trim() }))} placeholder="https://docs.demo/..." />
          </div>
          <ReviewerSelect value={form.reviewer_id} onChange={v => setForm(f => ({ ...f, reviewer_id: v }))} reviewers={reviewers} me={me} />
          <div className="flex items-center gap-2 flex-wrap">
            {(blog.status === 'writing' || blog.status === 'changes_requested') && (
              <button type="button" className={btn.primary} disabled={!form.doc_url || !form.reviewer_id}
                onClick={() => run(move('submit'), 'Sent to the reviewer.')}>
                <Send className="w-4 h-4" /> {blog.status === 'changes_requested' ? 'Send back for review' : 'Send to reviewer'}
              </button>
            )}
            {isAdmin && blog.status !== 'reviewed' && (
              <button type="button" className={btn.secondary} disabled={!form.doc_url}
                title="The blog is final: send it straight to the publisher"
                onClick={() => run(move('pass'), 'Passed to the publisher.')}>
                <CheckCircle2 className="w-4 h-4" /> Pass to publisher{blog.status === 'in_review' ? '' : ' (no review)'}
              </button>
            )}
            <button type="button" className={btn.secondary} disabled={!dirty} onClick={() => run(save, 'Saved.')}>Save</button>
            <button type="button" className="text-[11px] text-rose-600 hover:underline inline-flex items-center gap-1 ml-auto"
              onClick={() => void remove()}>
              <Trash2 className="w-3 h-3" /> Remove
            </button>
          </div>
        </div>
      )}

      {canReview && (
        <div className="rounded-lg border border-violet-200 p-3 space-y-2">
          <h3 className="text-sm font-medium text-(--c-foreground)">Your review</h3>
          <p className="text-[11px] text-(--c-muted-foreground)">Read the blog doc. Leave suggestions in the doc itself; pass it on when it&apos;s ready, or send it back with a note.</p>
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" className={btn.primary} onClick={() => run(move('approve'), 'Reviewed. The publisher has been told.')}>
              <CheckCircle2 className="w-4 h-4" /> Reviewed: pass to publisher
            </button>
          </div>
          <SendBack note={note} setNote={setNote} onSend={() => run(move('send_back', { note }), 'Sent back to the writer.')} />
        </div>
      )}

      {canPublish && (
        <div className="rounded-lg border border-blue-200 p-3 space-y-2">
          <h3 className="text-sm font-medium text-(--c-foreground)">Publish</h3>
          <div>
            <label className="hub-label" htmlFor="bl-live">Live link</label>
            <input id="bl-live" className="hub-input" type="url" value={links.live_url} onChange={e => setLinks(l => ({ ...l, live_url: e.target.value.trim() }))} placeholder="https://blog.riverside.demo/..." />
          </div>
          <div>
            <label className="hub-label" htmlFor="bl-medium">Medium link (optional)</label>
            <input id="bl-medium" className="hub-input" type="url" value={links.medium_url} onChange={e => setLinks(l => ({ ...l, medium_url: e.target.value.trim() }))} placeholder="https://medium.demo/..." />
          </div>
          <button type="button" className={btn.primary} disabled={!links.live_url}
            onClick={() => run(move('publish', links), 'Published. The writer, reviewer and reporter have been told.')}>
            <Globe className="w-4 h-4" /> Mark published
          </button>
          <SendBack note={note} setNote={setNote} label="Return to the writer"
            onSend={() => run(move('send_back', { note }), 'Returned to the writer.')} />
        </div>
      )}

      {blog.status === 'published' && me.blogs.publish && (
        <details className="text-xs">
          <summary className="cursor-pointer text-(--c-muted-foreground)">Correct the links</summary>
          <div className="mt-2 space-y-2">
            <input aria-label="Live link" className="hub-input" type="url" value={links.live_url} onChange={e => setLinks(l => ({ ...l, live_url: e.target.value.trim() }))} />
            <input className="hub-input" type="url" value={links.medium_url} onChange={e => setLinks(l => ({ ...l, medium_url: e.target.value.trim() }))} placeholder="Medium link (optional)" />
            <button type="button" className={btn.small} disabled={!links.live_url}
              onClick={() => run((d, s) => updateBlog(d, s, blog.id, links), 'Links updated.')}>Save links</button>
          </div>
        </details>
      )}

      <ErrorLine error={error} />
      {copies.length > 0 && (
        <div className="border-t border-(--c-border) pt-3">
          <h3 className="text-xs uppercase tracking-widest text-(--c-muted-foreground) mb-1">Kept in Nerve</h3>
          <p className="text-[11px] text-(--c-muted-foreground)">A copy of the blog at each hand-off. It stays here even if the doc is changed or unshared later.</p>
          <DocChips docs={copies} onRetry={me.manager ? doc => { step((d, s) => retryDoc(d, s, doc.id), 'Copied into Nerve.') } : undefined} />
        </div>
      )}
      {report && <SourceReport report={report} />}

      {activity.length > 0 && (
        <div className="border-t border-(--c-border) pt-3">
          <h3 className="text-xs uppercase tracking-widest text-(--c-muted-foreground) mb-2">History</h3>
          <ul className="space-y-1">
            {activity.map(a => (
              <li key={a.id} className="text-xs text-(--c-muted-foreground)"><span className="text-(--c-foreground)">{nameOf(data, a.actor_id) ?? 'Nerve'}</span> {activityText(a.action, a.detail)} · {fmtWhen(a.at)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function SendBack({ note, setNote, onSend, label = 'Send back to the writer' }: {
  note: string; setNote: (s: string) => void; onSend: () => void; label?: string
}) {
  return (
    <div className="space-y-1.5">
      <textarea aria-label="Note to the writer" className="hub-input min-h-16" value={note} onChange={e => setNote(e.target.value)} placeholder="What needs changing. The writer sees this note." />
      <button type="button" className={btn.secondary} disabled={note.trim().length < 5} onClick={onSend}>
        <Undo2 className="w-4 h-4" /> {label}
      </button>
    </div>
  )
}
