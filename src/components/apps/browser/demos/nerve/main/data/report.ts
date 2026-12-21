"use client";
/** Campaign and 30-day reports. The numbers are worked out as in Nerve; the file is a page you can open or print. */
import { buildPostStateLookup, effectiveViews, formatLocalDate, slug, type Campaign, type OutreachCreator, type OutreachPage, type Post } from "@/lib/demos/nerve-main-outreach";
import { saveFile } from "../host";
import { say } from "../store";

export interface CampaignReportRow {
  subject: string
  kind: 'page' | 'creator'
  link: string
  reach: number
  views: number
  likes: number
  comments: number
  pending: boolean
}

export interface CampaignReport {
  campaign: Campaign
  rows: CampaignReportRow[]
  totals: { reach: number; views: number; likes: number; comments: number; posts: number }
}

export function buildCampaignReport(
  campaign: Campaign,
  pages: OutreachPage[],
  creators: OutreachCreator[],
  posts: Post[],
): CampaignReport {
  const pageById = new Map(pages.map(p => [p.id, p]))
  const creatorById = new Map(creators.map(c => [c.id, c]))
  const rows: CampaignReportRow[] = []

  const livePostsFor = (predicate: (p: Post) => boolean) =>
    posts.filter(p => p.campaignId === campaign.id && p.addedAsLive && predicate(p))

  for (const pid of campaign.assignedPageIds) {
    const page = pageById.get(pid)
    if (!page) continue
    const pp = livePostsFor(p => p.pageId === pid)
    if (pp.length === 0) {
      rows.push({ subject: `@${page.handle}`, kind: 'page', link: '', reach: 0, views: 0, likes: 0, comments: 0, pending: true })
    } else {
      for (const p of pp) {
        rows.push({ subject: `@${page.handle}`, kind: 'page', link: p.permalink ?? '', reach: effectiveViews(p), views: effectiveViews(p), likes: p.likes, comments: p.comments, pending: false })
      }
    }
  }

  for (const cid of campaign.assignedCreatorIds) {
    const creator = creatorById.get(cid)
    if (!creator) continue
    const cp = livePostsFor(p => p.creatorId === cid)
    if (cp.length === 0) {
      rows.push({ subject: `@${creator.handle}`, kind: 'creator', link: '', reach: 0, views: 0, likes: 0, comments: 0, pending: true })
    } else {
      for (const p of cp) {
        rows.push({ subject: `@${creator.handle}`, kind: 'creator', link: p.permalink ?? '', reach: effectiveViews(p), views: effectiveViews(p), likes: p.likes, comments: p.comments, pending: false })
      }
    }
  }

  const live = rows.filter(r => !r.pending)
  const totals = {
    reach: live.reduce((s, r) => s + r.reach, 0),
    views: live.reduce((s, r) => s + r.views, 0),
    likes: live.reduce((s, r) => s + r.likes, 0),
    comments: live.reduce((s, r) => s + r.comments, 0),
    posts: live.length,
  }
  return { campaign, rows, totals }
}

export interface DashboardReportRow {
  name: string
  state: string
  reach: number
  views: number
  likes: number
  comments: number
  shares: number
  engagementRate: number
}

export interface DashboardReport {
  generatedAt: Date
  from: string
  to: string
  days: number
  stateFilter: string
  summary: { views: number; likes: number; campaigns: number }
  rows: DashboardReportRow[]
  totals: { reach: number; views: number; likes: number; comments: number; shares: number; engagementRate: number }
}

export function buildDashboardReport(
  campaigns: Campaign[],
  pages: OutreachPage[],
  creators: OutreachCreator[],
  posts: Post[],
  opts: { stateFilter?: string; days?: number } = {},
): DashboardReport {
  const days = opts.days ?? 30
  const stateFilter = opts.stateFilter ?? ''
  const now = new Date()
  const start = new Date(now.getTime() - days * 86400_000)
  const startIso = formatLocalDate(start)
  const stateOf = buildPostStateLookup(pages, creators)

  const windowPosts = posts.filter(p =>
    p.addedAsLive &&
    p.date >= startIso &&
    (!stateFilter || stateOf(p) === stateFilter),
  )

  const scopedCampaigns = stateFilter ? campaigns.filter(c => c.state === stateFilter) : campaigns

  const rows: DashboardReportRow[] = []
  for (const c of scopedCampaigns) {
    const cp = windowPosts.filter(p => p.campaignId === c.id)
    if (cp.length === 0 && c.status !== 'active') continue
    const reach = cp.reduce((s, p) => s + effectiveViews(p), 0)
    const likes = cp.reduce((s, p) => s + p.likes, 0)
    const comments = cp.reduce((s, p) => s + p.comments, 0)
    const shares = cp.reduce((s, p) => s + p.shares, 0)
    const engagementRate = reach ? ((likes + comments + shares) / reach) * 100 : 0
    rows.push({ name: c.name, state: c.state || '—', reach, views: reach, likes, comments, shares, engagementRate })
  }
  rows.sort((a, b) => b.reach - a.reach)

  const totReach = rows.reduce((s, r) => s + r.reach, 0)
  const totLikes = rows.reduce((s, r) => s + r.likes, 0)
  const totComments = rows.reduce((s, r) => s + r.comments, 0)
  const totShares = rows.reduce((s, r) => s + r.shares, 0)
  const totals = {
    reach: totReach,
    views: totReach,
    likes: totLikes,
    comments: totComments,
    shares: totShares,
    engagementRate: totReach ? ((totLikes + totComments + totShares) / totReach) * 100 : 0,
  }

  const summary = {
    views: windowPosts.reduce((s, p) => s + effectiveViews(p), 0),
    likes: windowPosts.reduce((s, p) => s + p.likes, 0),
    campaigns: rows.length,
  }

  return { generatedAt: now, from: startIso, to: formatLocalDate(now), days, stateFilter, summary, rows, totals }
}

const num = (n: number) => n.toLocaleString('en-IN')
const safe = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)

/** One plain page with its own styles, so it opens anywhere and prints to PDF. */
function page(title: string, lines: string[], head: string[], rows: string[][], foot: string[] = []) {
  const tr = (cells: string[], tag: string) => `<tr>${cells.map(c => `<${tag}>${safe(c)}</${tag}>`).join('')}</tr>`
  return `<!doctype html><meta charset="utf-8"><title>${safe(title)}</title><style>body{font:14px system-ui;margin:40px;color:#222}h1{color:#ea580c}table{border-collapse:collapse;width:100%}td,th{padding:6px;border:1px solid #e5e7eb;text-align:left}th{background:#ea580c;color:#fff}tfoot td{background:#ffedd5;font-weight:600}</style><h1>${safe(title)}</h1>${lines.map(l => `<p>${safe(l)}</p>`).join('')}<table><thead>${tr(head, 'th')}</thead><tbody>${rows.map(r => tr(r, 'td')).join('')}</tbody>${foot.length ? `<tfoot>${tr(foot, 'td')}</tfoot>` : ''}</table>`
}

export function exportCampaignReportPdf({ campaign: c, rows, totals }: CampaignReport) {
  const html = page(c.name, [
    `Dates: ${c.startDate || 'not set'}${c.endDate ? ` to ${c.endDate}` : ' onwards'}`, `State: ${c.state || 'All states'}`, `Status: ${c.status}`, c.goal && `Goal: ${c.goal}`,
    `Live posts: ${num(totals.posts)}. Reach: ${num(totals.reach)}. Likes: ${num(totals.likes)}. Comments: ${num(totals.comments)}.`,
  ].filter(Boolean), ['Page / Creator', 'Post link', 'Reach', 'Views', 'Likes', 'Comments'],
  rows.map(r => r.pending ? [r.subject, 'Pending, no post added', '', '', '', ''] : [r.subject, r.link, num(r.reach), num(r.views), num(r.likes), num(r.comments)]))
  saveFile(`campaign-${slug(c.name) || c.id}-report.html`, html, 'text/html')
  say('Saved as a web page. Open it and print to get a PDF.')
}

export async function exportCampaignReportDocx({ campaign: c, rows }: CampaignReport) {
  // Word opens a web page saved with this ending
  saveFile(`campaign-${slug(c.name) || c.id}-report.doc`, page(c.name, [], ['Page handle', 'Post link'], rows.map(r => [r.subject, r.link || 'None yet'])), 'application/msword')
}

export function exportDashboardReportPdf(r: DashboardReport, of = 'Outreach') {
  const t = r.totals
  const html = page(`${of} report, last ${r.days} days`, [
    `Date range: ${r.from} to ${r.to}`, `State: ${r.stateFilter || 'All states'}`, `Total views (reach): ${num(r.summary.views)}`, `Total likes: ${num(r.summary.likes)}`, `Campaigns active or run: ${num(r.summary.campaigns)}`,
  ], ['Campaign', 'State', 'Reach', 'Views', 'Likes', 'Comments', 'Shares', 'Eng. rate'],
  r.rows.map(x => [x.name, x.state, num(x.reach), num(x.views), num(x.likes), num(x.comments), num(x.shares), `${x.engagementRate.toFixed(1)}%`]),
  ['Totals', '', num(t.reach), num(t.views), num(t.likes), num(t.comments), num(t.shares), `${t.engagementRate.toFixed(1)}%`])
  saveFile(`${slug(of)}-report-last-${r.days}d-${r.to}.html`, html, 'text/html')
  say('Saved as a web page. Open it and print to get a PDF.')
}
