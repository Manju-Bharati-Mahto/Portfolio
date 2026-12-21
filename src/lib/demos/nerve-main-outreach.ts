import { canonicalState, stateKey as matchKey, tidyText } from "./nerve-main-states.ts";

/** Outreach pages, creators, campaigns and posts, and every number worked out from them. */
export const OUTREACH_PORTALS = ['outreach', 'meme'] as const
export type OutreachPortal = typeof OUTREACH_PORTALS[number]
export const PAGE_TYPES = ['state', 'ru'] as const
export type PageType = typeof PAGE_TYPES[number]

export const PLATFORMS = ['instagram', 'facebook'] as const
export type Platform = typeof PLATFORMS[number]

export const POST_TYPES = ['static', 'reel', 'story', 'carousel'] as const
export type PostType = typeof POST_TYPES[number]

export const POST_STATUSES = ['draft', 'scheduled', 'pending_approval', 'published'] as const
export type PostStatus = typeof POST_STATUSES[number]

export const CAMPAIGN_STATUSES = ['planning', 'active', 'completed', 'paused'] as const
export type CampaignStatus = typeof CAMPAIGN_STATUSES[number]

export const FOLLOWER_TIERS = ['1', '2', '3', '4', '5'] as const
export type FollowerTier = typeof FOLLOWER_TIERS[number]

export const PAGE_CONTENT_TYPES = ['static', 'reel', 'carousel'] as const
export type PageContentType = typeof PAGE_CONTENT_TYPES[number]

export const PAGE_CONTENT_PREFERENCES = [
  'Comedy', 'News', 'Motivational', 'Devotional', 'Local Info', 'Reels-only',
] as const

export interface OutreachPage {
  id: string
  portal?: OutreachPortal
  handle: string
  platform: Platform
  geography: string
  state: string
  type: PageType
  followerTier: FollowerTier
  contentTypes: PageContentType[]
  contentPreferences: string[]
  followers: number
  inventoryPosts: number
  inventoryStories: number
  notes: string
  lastSyncedAt: string | null
  pageLink: string
  contactPerson: string
  status: string
}

export type PageEdit = Partial<Omit<OutreachPage, 'id' | 'platform' | 'portal' | 'lastSyncedAt'>>

export interface OutreachCreator {
  id: string
  portal?: OutreachPortal
  handle: string
  geography: string
  state: string
  type: PageType
  followerTier: FollowerTier
  contentTypes: PageContentType[]
  followers: number
  inventoryPosts: number
  inventoryStories: number
  notes: string
  lastSyncedAt: string | null
}

export interface Campaign {
  id: string
  portal?: OutreachPortal
  name: string
  startDate: string
  endDate: string
  state: string
  goal: string
  status: CampaignStatus
  budgetPosts: number
  budgetStories: number
  budgetReels: number
  approvers: string[]
  creativeVariants: string[]
  assignedPageIds: string[]
  assignedCreatorIds: string[]
}

export interface Post {
  id: string
  platform: Platform
  date: string
  pageId: string | null
  creatorId: string | null
  campaignId: string | null
  type: PostType
  creativeVariant: string | null
  caption: string
  status: PostStatus
  likes: number
  comments: number
  views: number
  saves: number
  shares: number
  mediaUrl?: string | null
  permalink?: string | null
  addedAsLive: boolean
}

export const ESTIMATED_VIEWS_PER_LIKE = 20

export function effectiveViews(post: Pick<Post, 'type' | 'views' | 'likes'>): number {
  if (post.type === 'static' || post.type === 'carousel') return post.likes * ESTIMATED_VIEWS_PER_LIKE
  return post.views
}

export function isEstimatedViews(post: Pick<Post, 'type'>): boolean {
  return post.type === 'static' || post.type === 'carousel'
}
export interface OutreachDB {
  pages: OutreachPage[]
  creators: OutreachCreator[]
  campaigns: Campaign[]
  posts: Post[]
}

export type NewPage = Omit<OutreachPage, 'id' | 'lastSyncedAt' | 'pageLink' | 'contactPerson' | 'status'>

/** One portal's rows. The Meme portal's pages never count in the Outreach numbers, and the other way round. */
export function portalView<T extends OutreachDB>(db: T, portal: OutreachPortal): T {
  const isHere = (x: { portal?: OutreachPortal }) => (x.portal ?? 'outreach') === portal
  const elsewhere = (rows: Array<{ id: string; portal?: OutreachPortal }>) =>
    new Set(rows.filter(r => (r.portal ?? 'outreach') !== portal).map(r => r.id))
  const here = (rows: Array<{ id: string; portal?: OutreachPortal }>) => new Set(rows.filter(isHere).map(r => r.id))
  const pagesHere = here(db.pages), pagesElsewhere = elsewhere(db.pages)
  const creatorsHere = here(db.creators), creatorsElsewhere = elsewhere(db.creators)
  const campaignsElsewhere = elsewhere(db.campaigns)
  const postIsHere = (p: Post) => portal === 'meme'
    ? pagesHere.has(p.pageId ?? '') || creatorsHere.has(p.creatorId ?? '')
    : !pagesElsewhere.has(p.pageId ?? '') && !creatorsElsewhere.has(p.creatorId ?? '')
  return {
    ...db,
    pages: db.pages.filter(isHere),
    creators: db.creators.filter(isHere),
    campaigns: db.campaigns.filter(isHere),
    posts: db.posts.filter(postIsHere)
      .map(p => p.campaignId && campaignsElsewhere.has(p.campaignId) ? { ...p, campaignId: null } : p),
  }
}

export function campaignsUsing(campaigns: Campaign[], pageIds: string[], creatorIds: string[]): { wholly: Campaign[]; partly: Campaign[] } {
  const moving = new Set([...pageIds, ...creatorIds])
  const wholly: Campaign[] = []
  const partly: Campaign[] = []
  for (const c of campaigns) {
    const members = [...c.assignedPageIds, ...c.assignedCreatorIds]
    if (!members.some(id => moving.has(id))) continue
    ;(members.every(id => moving.has(id)) ? wholly : partly).push(c)
  }
  return { wholly, partly }
}

export function pageOpenUrl(page: Pick<OutreachPage, 'handle' | 'platform'> & Partial<Pick<OutreachPage, 'pageLink'>>): string {
  return page.pageLink?.trim() || profileUrlForPage(page)
}

export function profileUrlForPage(page: Pick<OutreachPage, 'handle' | 'platform'>): string {
  return page.platform === 'facebook'
    ? `https://www.facebook.com/${page.handle.trim().replace(/^@/, '')}`
    : instagramUrlForHandle(page.handle)
}

export interface PageMetrics {
  postsDone: number
  storiesDone: number
  pctConsumed: number
  avgEngagement: number
  lastPostDate: string | null
  status: 'over-used' | 'under-used' | 'on-track' | 'idle'
}

export function pageMetrics(page: OutreachPage, posts: Post[]): PageMetrics {
  const pagePosts = posts.filter(p => p.pageId === page.id && p.addedAsLive)
  const postsCount = pagePosts.filter(p => p.type !== 'story').length
  const storyCount = pagePosts.filter(p => p.type === 'story').length
  const pctConsumed = page.inventoryPosts ? postsCount / page.inventoryPosts : 0
  const totalEng = pagePosts.reduce((s, p) => s + p.likes + p.comments, 0)
  const avgEngagement = pagePosts.length ? Math.round(totalEng / pagePosts.length) : 0
  const last = [...pagePosts].sort((a, b) => b.date.localeCompare(a.date))[0]
  let status: PageMetrics['status'] = 'on-track'
  if (pagePosts.length === 0) status = 'idle'
  else if (pctConsumed >= 0.9) status = 'over-used'
  else if (pctConsumed < 0.3) status = 'under-used'
  return { postsDone: postsCount, storiesDone: storyCount, pctConsumed, avgEngagement, lastPostDate: last?.date ?? null, status }
}

export interface CampaignMetrics {
  postsDelivered: number
  storiesDelivered: number
  reelsDelivered: number
  totalBudget: number
  pctConsumed: number
  totalEngagement: number
  totalReach: number
}

export function campaignMetrics(campaign: Campaign, posts: Post[]): CampaignMetrics {
  const cp = posts.filter(p => p.campaignId === campaign.id && p.addedAsLive)
  const postsDelivered = cp.filter(p => p.type === 'static' || p.type === 'carousel').length
  const storiesDelivered = cp.filter(p => p.type === 'story').length
  const reelsDelivered = cp.filter(p => p.type === 'reel').length
  const totalBudget = campaign.budgetPosts + campaign.budgetStories + campaign.budgetReels
  const totalDelivered = postsDelivered + storiesDelivered + reelsDelivered
  const pctConsumed = totalBudget ? totalDelivered / totalBudget : 0
  const totalEngagement = cp.reduce((s, p) => s + p.likes + p.comments, 0)
  const totalReach = cp.reduce((s, p) => s + effectiveViews(p), 0)
  return { postsDelivered, storiesDelivered, reelsDelivered, totalBudget, pctConsumed, totalEngagement, totalReach }
}

export interface ProgressLine {
  delivered: number
  target: number
}

export interface CampaignProgress {
  delivered: number
  target: number
  pct: number
  remaining: number
  pageCount: number
  totalPages: number
  posts: ProgressLine
  stories: ProgressLine
  reels: ProgressLine
  reach: number
  engagement: number
  basis: 'budget' | 'pages'
}

function shareOf(budget: number, share: number, hasPages: boolean): number {
  if (budget <= 0 || !hasPages) return 0
  return share >= 1 ? budget : Math.max(1, Math.round(budget * share))
}

export function campaignProgressForScope(
  campaign: Campaign, pages: OutreachPage[], posts: Post[], scopeStates: string[] | null,
): CampaignProgress {
  const assigned = new Set(campaign.assignedPageIds)
  const totalPages = assigned.size
  const scopedPages = pages.filter(p =>
    assigned.has(p.id) && (!scopeStates || scopeStates.some(s => sameState(p.state, s))))
  const inScope = new Set(scopedPages.map(p => p.id))
  const live = posts.filter(x => x.campaignId === campaign.id && x.addedAsLive
    && (!scopeStates || (x.pageId != null && inScope.has(x.pageId))))

  const count = (pred: (x: Post) => boolean) => live.filter(pred).length
  const postsDone = count(x => x.type === 'static' || x.type === 'carousel')
  const storiesDone = count(x => x.type === 'story')
  const reelsDone = count(x => x.type === 'reel')
  const reach = live.reduce((s, x) => s + effectiveViews(x), 0)
  const engagement = live.reduce((s, x) => s + x.likes + x.comments, 0)

  const budget = campaign.budgetPosts + campaign.budgetStories + campaign.budgetReels
  const hasPages = scopeStates ? scopedPages.length > 0 : true
  const share = !scopeStates ? 1 : totalPages ? scopedPages.length / totalPages : 0

  let postsT: number, storiesT: number, reelsT: number
  let basis: CampaignProgress['basis'] = 'budget'
  if (budget > 0) {
    postsT = shareOf(campaign.budgetPosts, share, hasPages)
    storiesT = shareOf(campaign.budgetStories, share, hasPages)
    reelsT = shareOf(campaign.budgetReels, share, hasPages)
  } else {
    basis = 'pages'
    postsT = scopeStates ? scopedPages.length : totalPages
    storiesT = 0
    reelsT = 0
  }

  const line = (delivered: number, target: number): ProgressLine => ({ delivered, target })
  const target = postsT + storiesT + reelsT
  const delivered = basis === 'pages'
    ? Math.min(target, new Set(live.map(x => x.pageId ?? x.creatorId)).size)
    : Math.min(postsDone, postsT) + Math.min(storiesDone, storiesT) + Math.min(reelsDone, reelsT)
  const pct = target ? Math.min(1, delivered / target) : 0
  return {
    delivered, target, pct, remaining: Math.max(0, target - delivered),
    pageCount: scopeStates ? scopedPages.length : totalPages, totalPages,
    posts: line(postsDone, postsT), stories: line(storiesDone, storiesT), reels: line(reelsDone, reelsT),
    reach, engagement, basis,
  }
}

export interface PageRecommendation {
  page: OutreachPage
  avgReach: number
  avgEngagement: number
  postsConsidered: number
  stateMatch: boolean
  prefMatch: boolean
  score: number
}

export function recommendPages(
  pages: OutreachPage[],
  posts: Post[],
  opts: { campaignState?: string; preference?: string; excludeIds?: Set<string>; limit?: number },
): PageRecommendation[] {
  const limit = opts.limit ?? 5
  const exclude = opts.excludeIds ?? new Set<string>()
  const recs: PageRecommendation[] = []
  for (const page of pages) {
    if (exclude.has(page.id)) continue
    const pp = posts.filter(p => p.pageId === page.id && p.addedAsLive)
    const avgReach = pp.length ? Math.round(pp.reduce((s, p) => s + effectiveViews(p), 0) / pp.length) : 0
    const avgEngagement = pp.length ? Math.round(pp.reduce((s, p) => s + p.likes + p.comments, 0) / pp.length) : 0
    const stateMatch = !!opts.campaignState && sameState(page.state, opts.campaignState)
    const prefMatch = !!opts.preference && page.contentPreferences.includes(opts.preference)
    const score = (stateMatch ? 1_000_000 : 0) + (prefMatch ? 500_000 : 0) + avgReach + avgEngagement * 5
    if (score <= 0) continue
    recs.push({ page, avgReach, avgEngagement, postsConsidered: pp.length, stateMatch, prefMatch, score })
  }
  return recs.sort((a, b) => b.score - a.score).slice(0, limit)
}

export interface PostPerformanceAnalysis {
  underperforming: boolean
  enoughData: boolean
  pageAvgReach: number
  reasons: string[]
  alternate: PostType | null
}

const DOW_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const UNDERPERF_MIN_HISTORY = 3

export function analyzePostPerformance(
  page: OutreachPage,
  post: Post,
  pageLivePosts: Post[],
): PostPerformanceAnalysis {
  const live = pageLivePosts.filter(p => p.addedAsLive)
  if (live.length < UNDERPERF_MIN_HISTORY) {
    return { underperforming: false, enoughData: false, pageAvgReach: 0, reasons: [], alternate: null }
  }
  const pageAvgReach = Math.round(live.reduce((s, p) => s + effectiveViews(p), 0) / live.length)

  const byFormat = new Map<PostType, { sum: number; n: number }>()
  for (const p of live) {
    const e = byFormat.get(p.type) ?? { sum: 0, n: 0 }
    e.sum += effectiveViews(p); e.n++; byFormat.set(p.type, e)
  }
  const formatRank = [...byFormat.entries()]
    .map(([t, e]) => ({ t, avg: e.sum / e.n }))
    .sort((a, b) => b.avg - a.avg)
  const alternate = formatRank[0]?.t ?? null

  if (effectiveViews(post) >= pageAvgReach) {
    return { underperforming: false, enoughData: true, pageAvgReach, reasons: [], alternate }
  }

  const reasons: string[] = []
  if (alternate && post.type !== alternate && byFormat.size > 1) {
    reasons.push(`This is a ${post.type}; ${alternate}s have historically reached more on this page.`)
  }
  if (page.contentPreferences.includes('Reels-only') && post.type !== 'reel') {
    reasons.push(`This page is set to "Reels-only", but this post is a ${post.type}.`)
  }
  const byDow = new Map<number, { sum: number; n: number }>()
  for (const p of live) {
    const d = new Date(`${p.date}T00:00:00`).getDay()
    const e = byDow.get(d) ?? { sum: 0, n: 0 }
    e.sum += effectiveViews(p); e.n++; byDow.set(d, e)
  }
  const dowRank = [...byDow.entries()].map(([d, e]) => ({ d, avg: e.sum / e.n })).sort((a, b) => b.avg - a.avg)
  const postDow = new Date(`${post.date}T00:00:00`).getDay()
  if (dowRank.length > 1 && dowRank[0].d !== postDow) {
    reasons.push(`Published on a ${DOW_NAMES[postDow]}; ${DOW_NAMES[dowRank[0].d]} has performed best for this page.`)
  }
  if (reasons.length === 0) {
    reasons.push('Reached below this page’s average — no single pattern stands out.')
  }
  return { underperforming: true, enoughData: true, pageAvgReach, reasons, alternate }
}

export function isMeasuredPost(p: Post): boolean {
  return p.addedAsLive || p.status === 'published'
}

function postEngagement(p: Post): number {
  return p.likes + p.comments + p.saves + p.shares
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export interface PostTypeMatch {
  page: OutreachPage
  avgEngagement: number
  samples: number
  stateMatch: boolean
  assigned: boolean
}

export function matchPagesForPostType(
  pages: OutreachPage[],
  posts: Post[],
  type: PostType,
  campaign: Campaign | null = null,
  limit = 10,
): PostTypeMatch[] {
  const assignedIds = new Set(campaign?.assignedPageIds ?? [])
  return pages
    .map(page => {
      const hist = posts.filter(p => p.pageId === page.id && p.type === type && isMeasuredPost(p))
      const avgEngagement = hist.length ? hist.reduce((s, p) => s + postEngagement(p), 0) / hist.length : 0
      return {
        page,
        avgEngagement,
        samples: hist.length,
        stateMatch: !!campaign?.state && sameState(page.state, campaign.state),
        assigned: assignedIds.has(page.id),
      }
    })
    .filter(r => r.samples > 0)
    .sort((a, b) => Number(b.stateMatch) - Number(a.stateMatch) || b.avgEngagement - a.avgEngagement)
    .slice(0, limit)
}

export const REACH_PREDICTION_MIN_SAMPLES = 10

export interface ReachPrediction {
  samples: number
  medianReach: number
  avgReach: number
  medianEngagement: number
  benchmarkEngagement: number
  benchmarkPages: number
  successProb: number
}

export function predictReach(pageId: string, type: PostType, posts: Post[]): ReachPrediction | null {
  const measured = posts.filter(p => p.pageId && p.type === type && isMeasuredPost(p))
  const hist = measured.filter(p => p.pageId === pageId)
  if (hist.length === 0) return null
  const benchmarkEngagement = median(measured.map(postEngagement))
  const reach = hist.map(effectiveViews)
  return {
    samples: hist.length,
    medianReach: Math.round(median(reach)),
    avgReach: Math.round(reach.reduce((s, x) => s + x, 0) / reach.length),
    medianEngagement: Math.round(median(hist.map(postEngagement))),
    benchmarkEngagement: Math.round(benchmarkEngagement),
    benchmarkPages: new Set(measured.map(p => p.pageId)).size,
    successProb: hist.filter(p => postEngagement(p) >= benchmarkEngagement).length / hist.length,
  }
}

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map(r => r.map(csvCell).join(',')).join('\n')
}

function csvCell(v: string | number | null | undefined): string {
  const s = v == null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function parseInstagramHandle(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''
  const urlMatch = trimmed.match(/instagram\.com\/([^/?#\s]+)/i)
  if (urlMatch) return urlMatch[1].replace(/^@/, '')
  return trimmed.replace(/^@/, '').split(/[/?#\s]/)[0]
}

export function instagramUrlForHandle(handle: string): string {
  const h = handle.trim().replace(/^@/, '')
  return `https://www.instagram.com/${encodeURIComponent(h)}/`
}

export function isValidInstagramHandle(handle: string): boolean {
  return /^[A-Za-z0-9._]{1,30}$/.test(handle.trim().replace(/^@/, ''))
}

export function formatLocalDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function normaliseState(state: string | null | undefined): string {
  return canonicalState(state) || tidyText(state)
}

export function stateKey(state: string | null | undefined): string {
  const canonical = normaliseState(state)
  return matchKey(canonical) || canonical.toLowerCase()
}

export function sameState(a: string | null | undefined, b: string | null | undefined): boolean {
  return stateKey(a) === stateKey(b)
}

export function outreachStates(pages: OutreachPage[], campaigns: Campaign[]): string[] {
  const byKey = new Map<string, string>()
  for (const s of [...pages.map(p => p.state), ...campaigns.map(c => c.state)]) {
    const key = stateKey(s)
    if (key && !byKey.has(key)) byKey.set(key, normaliseState(s))
  }
  return Array.from(byKey.values()).sort()
}

export function buildPostStateLookup(
  pages: OutreachPage[],
  creators: OutreachCreator[],
): (post: Post) => string {
  const pm = new Map(pages.map(p => [p.id, p.state]))
  const cm = new Map(creators.map(c => [c.id, c.state]))
  return (post) =>
    post.pageId ? (pm.get(post.pageId) ?? '')
      : post.creatorId ? (cm.get(post.creatorId) ?? '')
      : ''
}

export interface OutreachTotals {
  reach: number
  views: number
  likes: number
  comments: number
  shares: number
  engagement: number
  posts: number
}

export function aggregateTotals(posts: Post[]): OutreachTotals {
  let views = 0, likes = 0, comments = 0, shares = 0
  for (const p of posts) { views += effectiveViews(p); likes += p.likes; comments += p.comments; shares += p.shares }
  return { reach: views, views, likes, comments, shares, engagement: likes + comments, posts: posts.length }
}

export interface DailyTrendPoint {
  date: string
  day: string
  posts: number
  reach: number
}

export function dailyTrend(posts: Post[], days: number, ref = new Date()): DailyTrendPoint[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - (days - 1 - i))
    const date = formatLocalDate(d)
    const same = posts.filter(p => p.date === date)
    return {
      date,
      day: `${d.getDate()}/${d.getMonth() + 1}`,
      posts: same.length,
      reach: same.reduce((s, p) => s + effectiveViews(p), 0),
    }
  })
}

export type CampaignDateStatus = 'upcoming' | 'active' | 'completed'

export function campaignDateStatus(c: Campaign, ref = new Date()): CampaignDateStatus {
  const today = formatLocalDate(ref)
  if (c.startDate && today < c.startDate) return 'upcoming'
  if (c.endDate && today > c.endDate) return 'completed'
  return 'active'
}

export function shiftCalendarCursor(cursor: Date, view: 'month' | 'week', dir: -1 | 1): Date {
  if (view === 'month') return new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1)
  const d = new Date(cursor)
  d.setDate(d.getDate() + dir * 7)
  return d
}

export function assignedPageIdSet(campaigns: Campaign[]): Set<string> {
  const s = new Set<string>()
  for (const c of campaigns) for (const id of c.assignedPageIds) s.add(id)
  return s
}

export interface OutreachAlert {
  id: string
  campaignId: string
  campaignName: string
  subjectId: string
  subjectKind: 'page' | 'creator'
  handle: string
  hoursOverdue: number
}

export function computeOutreachAlerts(
  campaigns: Campaign[],
  pages: OutreachPage[],
  creators: OutreachCreator[],
  posts: Post[],
  ref = new Date(),
  dismissed: ReadonlySet<string> = new Set(),
): OutreachAlert[] {
  const out: OutreachAlert[] = []
  const now = ref.getTime()
  const pageById = new Map(pages.map(p => [p.id, p]))
  const creatorById = new Map(creators.map(c => [c.id, c]))
  for (const c of campaigns) {
    if (!c.startDate || c.status === 'completed') continue
    const deadline = new Date(`${c.startDate}T00:00:00`).getTime() + 24 * 3600_000
    if (Number.isNaN(deadline) || now < deadline) continue
    const hoursOverdue = Math.floor((now - deadline) / 3600_000)
    for (const pid of c.assignedPageIds) {
      const page = pageById.get(pid)
      if (!page) continue
      const posted = posts.some(p => p.pageId === pid && p.campaignId === c.id && p.addedAsLive)
      if (!posted) out.push({ id: `${c.id}:${pid}`, campaignId: c.id, campaignName: c.name, subjectId: pid, subjectKind: 'page', handle: page.handle, hoursOverdue })
    }
    for (const cid of c.assignedCreatorIds) {
      const creator = creatorById.get(cid)
      if (!creator) continue
      const posted = posts.some(p => p.creatorId === cid && p.campaignId === c.id && p.addedAsLive)
      if (!posted) out.push({ id: `${c.id}:${cid}`, campaignId: c.id, campaignName: c.name, subjectId: cid, subjectKind: 'creator', handle: creator.handle, hoursOverdue })
    }
  }
  return out.filter(a => !dismissed.has(a.id)).sort((a, b) => b.hoursOverdue - a.hoursOverdue)
}
