"use client";
import type { ReactNode } from 'react'
import { BLOG_STATUS_LABEL, BLOG_STATUS_TONE, fmtWhen, type Blog } from '@/lib/demos/nerve-dept-content'
import { blogLists } from '@/lib/demos/nerve-dept-content-desk'
import { useNavigate } from '../../../main/host'
import { useData, useMe, useParam } from '../hooks'
import { BlogPane, StartBlog } from './BlogPane'
import { DeskFrame, Empty, ListAndPane } from './Frame'

/** An approved report is written up, reviewed, and put live with its link. */
export default function Blogs() {
  const u = useMe()
  const data = useData()
  const go = useNavigate()
  const [blogId] = useParam('blog')
  const [reportId] = useParam('report')
  if (!u.blogs.write && !u.blogs.review && !u.blogs.publish) {
    return <DeskFrame title="Blogs"><Empty>Blogs are with the Content Admin, the blog reviewers and the publisher.</Empty></DeskFrame>
  }
  const { blogs, ready, reviewers } = blogLists(data, u)
  const open = blogs.find(b => b.id === blogId)
  const select = (key: 'blog' | 'report', id: string) => go(`/content/desk/blogs?${key}=${id}`)
  const by = (s: Blog['status'][]) => blogs.filter(b => s.includes(b.status))
  const myReviews = blogs.filter(b => b.status === 'in_review' && (b.reviewer_id === u.id))
  const published = by(['published']).slice(0, 30)

  return (
    <DeskFrame title="Blogs" subtitle="From approved reports to live blogs: write, review, publish.">
      <ListAndPane chosen={!!(blogId || reportId)} onBack={() => go('/content/desk/blogs')} list={<>
          {u.blogs.write && (
            <>
              <Lane title={`Ready to write (${ready.length})`} hint="Approved reports with no blog yet.">
                {ready.map(r => (
                  <Item key={r.id} active={reportId === r.id} onOpen={() => select('report', r.id)}
                    title={r.headline || r.lead_title} sub={`${r.author_name} · approved ${fmtWhen(r.approved_at)}`} />
                ))}
              </Lane>
              <Lane title={`Writing (${by(['writing', 'changes_requested']).length})`}>
                {by(['writing', 'changes_requested']).map(b => <BlogItem key={b.id} b={b} active={blogId === b.id} onOpen={() => select('blog', b.id)} />)}
              </Lane>
              <Lane title={`With reviewers (${by(['in_review']).length})`}>
                {by(['in_review']).map(b => <BlogItem key={b.id} b={b} active={blogId === b.id} onOpen={() => select('blog', b.id)} />)}
              </Lane>
            </>
          )}
          {!u.blogs.write && u.blogs.review && (
            <Lane title={`To review (${myReviews.length})`}>
              {myReviews.map(b => <BlogItem key={b.id} b={b} active={blogId === b.id} onOpen={() => select('blog', b.id)} />)}
            </Lane>
          )}
          {(u.blogs.write || u.blogs.publish) && (
            <Lane title={`To publish (${by(['reviewed']).length})`}>
              {by(['reviewed']).map(b => <BlogItem key={b.id} b={b} active={blogId === b.id} onOpen={() => select('blog', b.id)} />)}
            </Lane>
          )}
          <Lane title="Published">
            {published.map(b => <BlogItem key={b.id} b={b} active={blogId === b.id} onOpen={() => select('blog', b.id)} />)}
          </Lane>
      </>} pane={
        open ? <BlogPane key={open.id} blog={open} me={u} reviewers={reviewers} />
          : reportId && u.blogs.write ? <StartBlog key={reportId} reportId={reportId} me={u} reviewers={reviewers} onCreated={id => select('blog', id)} />
          : <Empty>{blogId ? 'That blog is no longer here.' : u.blogs.write ? 'Choose an approved report to write up, or a blog to follow.' : 'Choose a blog.'}</Empty>
      } />
    </DeskFrame>
  )
}

function Lane({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const empty = !children || (Array.isArray(children) && children.length === 0)
  return (
    <section className="space-y-2">
      <h2 className="text-xs uppercase tracking-widest text-(--c-muted-foreground)">{title}</h2>
      {empty ? <p className="text-xs text-(--c-muted-foreground)">{hint ?? 'Nothing here.'}</p> : children}
    </section>
  )
}

function Item({ title, sub, active, onOpen, badge }: { title: string; sub: string; active: boolean; onOpen: () => void; badge?: ReactNode }) {
  return (
    <button type="button" onClick={onOpen}
      className={`w-full text-left hub-card !p-3 hover:shadow-md transition-shadow ${active ? 'ring-2 ring-blue-500' : ''}`}>
      <span className="block text-sm text-(--c-foreground) font-medium truncate">{title}</span>
      <span className="block text-[11px] text-(--c-muted-foreground) truncate">{sub}</span>
      {badge && <span className="flex items-center gap-1 mt-1 flex-wrap">{badge}</span>}
    </button>
  )
}

function BlogItem({ b, active, onOpen }: { b: Blog; active: boolean; onOpen: () => void }) {
  const who = b.status === 'in_review' ? b.reviewer_name : b.status === 'published' ? b.publisher_name : b.writer_name
  return (
    <Item title={b.title} sub={`${b.lead_title}${who ?` · ${who}` : ''}`} active={active} onOpen={onOpen}
      badge={<span className={`hub-badge ${BLOG_STATUS_TONE[b.status]}`}>{BLOG_STATUS_LABEL[b.status]}</span>} />
  )
}

