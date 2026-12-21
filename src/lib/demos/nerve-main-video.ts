/** The video workflow: uploaded, reviewed, scheduled, published, and the calendar of events behind it. */
export type DriveErrorCode = 'drive_reconnect' | 'drive_unavailable' | 'drive_not_connected'
export interface LoadFailure { message: string; code: DriveErrorCode | null }

export type VideoStatus =
  | 'uploaded' | 'under_review' | 'approved' | 'scheduled' | 'published'
  | 'rejected' | 'revision'

export const VIDEO_STATUS_LABEL: Record<VideoStatus, string> = {
  uploaded: 'Uploaded',
  under_review: 'Under Review',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
  rejected: 'Rejected',
  revision: 'Editor Revision',
}

export const VIDEO_STATUS_ORDER: VideoStatus[] = [
  'uploaded', 'under_review', 'approved', 'scheduled', 'published', 'rejected', 'revision',
]
export type VideoRole = 'admin' | 'editor' | 'manager' | 'publisher'
export type LiveUrlPlatform = 'instagram' | 'facebook'

export interface ActivityEntry {
  id: string
  userName: string
  userRole: VideoRole
  action: string
  timestamp: string
  previousStatus?: string | null
  newStatus?: string | null
  notes?: string | null
}

export interface VideoRecord {
  id: string
  title: string
  editorTitle: string
  client: string
  editorId: string
  caption: string
  status: VideoStatus
  driveFileId: string
  driveFileName: string
  sizeBytes?: number | null
  mimeType?: string | null
  platform?: string | null
  notes?: string | null
  tags?: string[]
  createdAt: string
  updatedAt: string
  submittedAt?: string | null
  publishedBy?: string | null
  publishedAt?: string | null
  rejectionReason?: string | null
  approvedBy?: string | null
  approvedAt?: string | null
  rejectedBy?: string | null
  rejectedAt?: string | null
  scheduledFor?: string | null
  scheduledBy?: string | null
  campaignId?: string | null
  socialPageIds?: string[]
  socialPageNames?: string[]
  sequence?: number | null
  liveUrls?: Partial<Record<LiveUrlPlatform, string>>
  activity: ActivityEntry[]
}

export interface WorkflowUser {
  id: string
  name: string
  email: string
  role: VideoRole
  active: boolean
  createdAt?: string
  updatedAt?: string
  lastActivityAt?: string | null
  deletedAt?: string | null
}

export interface EditorVisiblePage {
  id: string
  handle: string
  platform: string
  connected: boolean
  page_link?: string
  contact_person?: string
  status?: string
  assigned_campaigns?: string[]
}

export interface VideoUploadFields {
  client: string
  campaignId: string | null
  socialPageIds: string[]
  title: string
  caption: string
  platform: string | null
  notes: string | null
  tags: string[]
}
export interface DriveStatus {
  client: 'env' | 'app' | 'none'
  client_id: string | null
  redirect_uri: string
  connected: boolean
  account_email: string | null
  expected_email: string
  folder: { id: string; name: string | null; url: string | null } | null
  connected_at: string | null
  connected_by_name: string | null
  default_folder_name: string
  source: 'env' | 'app' | 'local' | 'none'
  healthy?: boolean | null
  problem?: 'expired' | 'folder_missing' | 'unreachable' | null
  problemMessage?: string | null
}

export interface CampaignProgress { required: number; published: number; remaining: number }

export interface Campaign {
  id: string
  name: string
  description: string
  startDate: string
  endDate: string
  campaignManagerId?: string | null
  socialPageIds: string[]
  status: 'upcoming' | 'running' | 'completed'
  requiredPosts: number
  notes: string
  createdAt: string
  updatedAt: string
  progress?: CampaignProgress
}

export const STATUS_STYLE: Record<VideoStatus, { label: string; cls: string }> = {
  uploaded:     { label: 'Uploaded',        cls: 'bg-slate-100 text-slate-700' },
  under_review: { label: 'Under Review',    cls: 'bg-amber-100 text-amber-800' },
  approved:     { label: 'Approved',        cls: 'bg-sky-100 text-sky-800' },
  scheduled:    { label: 'Scheduled',       cls: 'bg-violet-100 text-violet-800' },
  published:    { label: 'Published',       cls: 'bg-emerald-100 text-emerald-700' },
  rejected:     { label: 'Rejected',        cls: 'bg-rose-100 text-rose-700' },
  revision:     { label: 'Editor Revision', cls: 'bg-orange-100 text-orange-800' },
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes) return '—'
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(0)} MB`
  return `${(bytes / 1024).toFixed(0)} KB`
}

export function formatWhen(iso?: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export function activityNote(entry: Pick<ActivityEntry, 'action' | 'notes'>): string | null {
  if (!entry.notes) return null
  if (entry.action === 'video.scheduled' || entry.action === 'video.rescheduled') {
    const at = new Date(entry.notes)
    if (!Number.isNaN(at.getTime())) return `For ${formatWhen(entry.notes)}`
  }
  return entry.notes
}

export function describeAction(action: string): string {
  const tail = action.replace(/^video\./, '').replace(/_/g, ' ')
  return tail.charAt(0).toUpperCase() + tail.slice(1)
}

export type EventStatus = 'unassigned' | 'open' | 'completed'

export interface EventRecord {
  id: string
  title: string
  description: string
  date: string
  client?: string | null
  assignedEditorId?: string | null
  assignedBy?: string | null
  campaignId?: string | null
  socialPageId?: string | null
  contentType?: string | null
  postingAt?: string | null
  assignedPublisherId?: string | null
  status: EventStatus
  createdAt: string
  updatedAt: string
  completedAt?: string | null
  activity: ActivityEntry[]
}

export const CONTENT_TYPES = ['Reel', 'Post', 'Story', 'Short', 'Carousel', 'Live'] as const

export type CalendarStatus = 'upcoming' | 'scheduled' | 'pending' | 'completed'

export const CALENDAR_STATUS: Record<CalendarStatus, { label: string; cls: string }> = {
  upcoming:  { label: 'Upcoming',          cls: 'bg-sky-100 text-sky-800' },
  scheduled: { label: 'Running/Scheduled', cls: 'bg-violet-100 text-violet-800' },
  pending:   { label: 'Pending',           cls: 'bg-amber-100 text-amber-800' },
  completed: { label: 'Completed',         cls: 'bg-emerald-100 text-emerald-700' },
}

export function calendarStatusOf(
  entry:
    | { kind: 'event'; status: EventStatus; date: string }
    | { kind: 'posting'; status: VideoStatus; when: string },
  now: Date = new Date(),
): CalendarStatus {
  if (entry.kind === 'event') {
    if (entry.status === 'completed') return 'completed'
    return entry.date < localDay(now) ? 'pending' : 'upcoming'
  }
  if (entry.status === 'published') return 'completed'
  return new Date(entry.when).getTime() < now.getTime() ? 'pending' : 'scheduled'
}

export interface EventCounts {
  total: number; upcoming: number; past: number; unassigned: number; completed: number
}

export const EVENT_STATUS_STYLE: Record<EventStatus, { label: string; cls: string; dot: string }> = {
  unassigned: { label: 'Unassigned', cls: 'bg-slate-100 text-slate-700',   dot: 'bg-slate-400' },
  open:       { label: 'Open',       cls: 'bg-amber-100 text-amber-800',   dot: 'bg-amber-400' },
  completed:  { label: 'Completed',  cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
}

export interface EventDetailsInput {
  title: string; description?: string; date: string; client?: string | null
  campaignId?: string | null; socialPageId?: string | null; contentType?: string | null
  postingAt?: string | null; assignedPublisherId?: string | null
}

export function localDay(d: Date = new Date()): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export interface FilterOptions {
  clients: string[]
  platforms: string[]
  editors: { id: string; name: string }[]
  publishers: { id: string; name: string }[]
  pages?: { id: string; name: string }[]
  contentTypes?: string[]
}

export interface CountRow { key: string; label: string; count: number }

export interface WorkflowKpis {
  totalVideos: number
  uploadedVideos: number
  underReviewVideos: number
  approvedVideos: number
  scheduledVideos: number
  rejectedVideos: number
  inRevisionVideos: number
  needsEditorVideos: number
  pendingPublishingVideos: number
  publishedVideos: number
  pendingContentVideos: number
  todaysPosts: number
  publishedToday: number
  campaignsTotal?: number
  campaignsRunning?: number
  campaignsUpcoming?: number
  campaignsCompleted?: number
  totalSocialPages?: number | null
  totalUsers?: number
  avgUploadedToSubmittedHours: number | null
  avgSubmittedToPublishedHours: number | null
  publishedThisWeek: number
  publishedThisMonth: number
  videosByEditor: CountRow[]
  videosByClient: CountRow[]
  totalEvents: number
  upcomingEvents: number
  pastEvents: number
  unassignedEvents: number
  completedEvents: number
  eventsByEditor: CountRow[]
}

export function formatHours(hours: number | null): string {
  if (hours === null) return '—'
  if (hours < 1) return `${Math.round(hours * 60)} min`
  if (hours < 24) return `${Math.round(hours * 10) / 10} h`
  const days = Math.floor(hours / 24)
  const rest = Math.round(hours % 24)
  return rest ? `${days}d ${rest}h` : `${days}d`
}

export interface VideoLogEntry {
  videoId: string
  editorId: string
  editorName: string
  title: string
  editorTitle: string
  client: string
  status: VideoStatus
  date: string
}

export interface EditorVideoLog {
  month: string
  entries: VideoLogEntry[]
  byEditor: { editorId: string; editorName: string; entries: VideoLogEntry[] }[]
  availableMonths: string[]
}

export function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  if (!year || !m) return month
  return new Date(year, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

export const ROLE_LABEL: Record<VideoRole, string> = {
  admin: 'Admin', editor: 'Editor', manager: 'Manager', publisher: 'Publisher',
}

export interface FeedEntry extends ActivityEntry {
  userEmail?: string
  relatedEventId?: string | null
  subject: { type: 'video' | 'event'; id: string; title: string }
}

export interface ActivityActor { id: string; name: string; role: VideoRole }

export interface Person { id: string; name: string; role: VideoRole }

export type VideoAction = 'submit' | 'approve' | 'reject' | 'revise' | 'schedule' | 'publish'

/** Which step may follow which. The seed and every button go through this one table. */
export const VIDEO_STEPS: Record<VideoAction, { from: VideoStatus[]; to: VideoStatus; log: string }> = {
  submit: { from: ['uploaded', 'revision'], to: 'under_review', log: 'video.submitted' },
  approve: { from: ['under_review'], to: 'approved', log: 'video.approved' },
  reject: { from: ['under_review'], to: 'rejected', log: 'video.rejected' },
  revise: { from: ['rejected'], to: 'revision', log: 'video.revision_started' },
  schedule: { from: ['approved', 'scheduled'], to: 'scheduled', log: 'video.scheduled' },
  publish: { from: ['approved', 'scheduled'], to: 'published', log: 'video.published' },
}

const entry = (count: number, by: Person, action: string, at: string, notes: string | null = null): ActivityEntry => ({
  id: `${at}-${count}`, userName: by.name, userRole: by.role, action, timestamp: at, notes,
})

/** GUARANTEE: a video only moves along VIDEO_STEPS, and every move leaves one line in its activity. */
export function stepVideo(video: VideoRecord, action: VideoAction, by: Person, at: string, note = ''): VideoRecord {
  const rule = VIDEO_STEPS[action]
  if (!rule.from.includes(video.status)) {
    throw new Error(`A video that is ${VIDEO_STATUS_LABEL[video.status].toLowerCase()} cannot move to ${VIDEO_STATUS_LABEL[rule.to].toLowerCase()}.`)
  }
  if (action === 'reject' && !note.trim()) throw new Error('A reason is required when sending content back, so the editor knows what to change.')
  if (action === 'approve' && !video.socialPageIds?.length) throw new Error('This submission has no publishing page selected, so it cannot be approved.')
  if (action === 'schedule' && Number.isNaN(Date.parse(note))) throw new Error('A valid posting date and time is required.')
  const log = action === 'schedule' && video.status === 'scheduled' ? 'video.rescheduled' : rule.log
  const done = { ...entry(video.activity.length, by, log, at, note.trim() || null), previousStatus: video.status, newStatus: rule.to }
  const extra: Record<VideoAction, Partial<VideoRecord>> = {
    submit: { submittedAt: at, rejectionReason: null },
    approve: { approvedBy: by.id, approvedAt: at },
    reject: { rejectedBy: by.id, rejectedAt: at, rejectionReason: note.trim() },
    revise: {},
    schedule: { scheduledFor: note, scheduledBy: by.id },
    publish: { publishedBy: by.id, publishedAt: at },
  }
  return { ...video, ...extra[action], status: rule.to, updatedAt: at, activity: [done, ...video.activity] }
}

export function newVideo(id: string, fields: VideoUploadFields, pages: { id: string; handle: string }[], file: { name: string; size: number }, by: Person, at: string, sequence: number): VideoRecord {
  const missing = !fields.client.trim() ? 'Client / project name' : !fields.title.trim() ? 'Video title' : !fields.caption.trim() ? 'Social media caption' : ''
  if (missing) throw new Error(`${missing} is required.`)
  const chosen = pages.filter(p => fields.socialPageIds.includes(p.id))
  const part = (s: string) => s.trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return {
    ...fields, id, sequence, editorId: by.id, editorTitle: fields.title,
    title: `${fields.client} ${String(sequence).padStart(3, '0')}`,
    driveFileId: id, driveFileName: `${part(fields.client)}_${String(sequence).padStart(3, '0')}_${part(fields.title)}${/\.\w+$/.exec(file.name)?.[0] ?? '.mp4'}`,
    sizeBytes: file.size, mimeType: 'video/mp4', status: 'uploaded', createdAt: at, updatedAt: at,
    socialPageIds: chosen.map(p => p.id), socialPageNames: chosen.map(p => p.handle), liveUrls: {},
    activity: [{ ...entry(0, by, 'video.uploaded', at), newStatus: 'uploaded' }],
  }
}

export function newEvent(id: string, input: EventDetailsInput, by: Person, at: string): EventRecord {
  if (!input.title.trim()) throw new Error('An event title is required.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error('A valid event date is required.')
  return {
    ...input, title: input.title.trim(), description: input.description ?? '', id, status: 'unassigned', createdAt: at, updatedAt: at,
    activity: [entry(0, by, 'event.created', at)],
  }
}

export function assignTo(event: EventRecord, editor: { id: string; name: string }, by: Person, at: string): EventRecord {
  if (event.status === 'completed') throw new Error('That event is already completed.')
  const again = !!event.assignedEditorId
  return {
    ...event, assignedEditorId: editor.id, assignedBy: by.id, status: 'open', updatedAt: at,
    activity: [entry(event.activity.length, by, again ? 'event.reassigned' : 'event.assigned', at, `To ${editor.name}`), ...event.activity],
  }
}

export function finishEvent(event: EventRecord, by: Person, at: string): EventRecord {
  if (event.status !== 'open') throw new Error('Only an open event can be completed.')
  return { ...event, status: 'completed', completedAt: at, updatedAt: at, activity: [entry(event.activity.length, by, 'event.completed', at), ...event.activity] }
}

/** What an edit on the event page writes down. */
export const editedEvent = (event: EventRecord, patch: Partial<EventDetailsInput>, by: Person, at: string): EventRecord =>
  ({ ...event, ...patch, updatedAt: at, activity: [entry(event.activity.length, by, 'event.updated', at), ...event.activity] })

const tally = (rows: { key: string; label: string }[]): CountRow[] => {
  const counts = new Map<string, CountRow>()
  for (const row of rows) counts.set(row.key, { ...row, count: (counts.get(row.key)?.count ?? 0) + 1 })
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}
const dayOf = (at: string) => localDay(new Date(at))
const hours = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 3_600_000
const mean = (xs: number[]) => xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null

/** Every number on the Video Dashboard, worked out from the same records the other pages list. */
export function workflowKpis(videos: VideoRecord[], events: EventRecord[], people: { id: string; name: string }[], now = new Date()): WorkflowKpis {
  const name = (id: string) => people.find(p => p.id === id)?.name ?? 'Unknown editor'
  const n = (...s: VideoStatus[]) => videos.filter(v => s.includes(v.status)).length
  const today = localDay(now)
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)).getTime()
  const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const out = videos.filter(v => v.status === 'published' && v.publishedAt)
  const outAt = out.map(v => Date.parse(v.publishedAt ?? ''))
  const publishedToday = out.filter(v => dayOf(v.publishedAt ?? '') === today).length
  return {
    totalVideos: videos.length, uploadedVideos: n('uploaded'), underReviewVideos: n('under_review'), approvedVideos: n('approved'),
    scheduledVideos: n('scheduled'), rejectedVideos: n('rejected'), inRevisionVideos: n('revision'), publishedVideos: n('published'),
    needsEditorVideos: n('rejected', 'revision'), pendingPublishingVideos: n('approved', 'scheduled'),
    pendingContentVideos: n('uploaded', 'under_review', 'rejected', 'revision'),
    todaysPosts: publishedToday + videos.filter(v => v.status === 'scheduled' && v.scheduledFor && dayOf(v.scheduledFor) === today).length,
    publishedToday, publishedThisWeek: outAt.filter(t => t >= monday).length, publishedThisMonth: outAt.filter(t => t >= month).length,
    avgUploadedToSubmittedHours: mean(videos.flatMap(v => v.submittedAt ? [hours(v.createdAt, v.submittedAt)] : [])),
    avgSubmittedToPublishedHours: mean(out.flatMap(v => v.submittedAt && v.publishedAt ? [hours(v.submittedAt, v.publishedAt)] : [])),
    videosByEditor: tally(videos.map(v => ({ key: v.editorId, label: name(v.editorId) }))),
    videosByClient: tally(videos.map(v => ({ key: v.client, label: v.client }))),
    ...eventCountsOf(events, today),
    eventsByEditor: tally(events.flatMap(e => e.assignedEditorId ? [{ key: e.assignedEditorId, label: name(e.assignedEditorId) }] : [])),
  }
}

const eventCountsOf = (events: EventRecord[], today: string) => ({
  totalEvents: events.length, upcomingEvents: events.filter(e => e.date >= today).length, pastEvents: events.filter(e => e.date < today).length,
  unassignedEvents: events.filter(e => e.status === 'unassigned').length, completedEvents: events.filter(e => e.status === 'completed').length,
})

export function editorLog(videos: VideoRecord[], people: { id: string; name: string }[], month = '', client = ''): EditorVideoLog {
  const availableMonths = [...new Set(videos.map(v => dayOf(v.createdAt).slice(0, 7)))].sort((a, b) => b.localeCompare(a))
  const wanted = month || availableMonths[0] || localDay().slice(0, 7)
  const entries = videos
    .filter(v => dayOf(v.createdAt).startsWith(wanted) && (!client || v.client === client))
    .map((v): VideoLogEntry => ({
      videoId: v.id, editorId: v.editorId, editorName: people.find(p => p.id === v.editorId)?.name ?? 'Unknown editor',
      title: v.title, editorTitle: v.editorTitle, client: v.client, status: v.status, date: dayOf(v.createdAt),
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.editorName.localeCompare(b.editorName))
  const byEditor = [...new Set(entries.map(e => e.editorId))]
    .map(editorId => {
      const own = entries.filter(e => e.editorId === editorId)
      return { editorId, editorName: own[0].editorName, entries: own }
    })
    .sort((a, b) => b.entries.length - a.entries.length || a.editorName.localeCompare(b.editorName))
  return { month: wanted, entries, byEditor, availableMonths }
}

/** One feed of everything that happened, newest first. */
export function activityFeed(videos: VideoRecord[], events: EventRecord[], f: { q?: string; userId?: string; subject?: 'video' | 'event'; from?: string; to?: string } = {}): FeedEntry[] {
  const all: FeedEntry[] = [
    ...videos.flatMap(v => v.activity.map(a => ({ ...a, id: `${v.id}-${a.id}`, subject: { type: 'video' as const, id: v.id, title: v.title } }))),
    ...events.flatMap(e => e.activity.map(a => ({ ...a, id: `${e.id}-${a.id}`, subject: { type: 'event' as const, id: e.id, title: e.title } }))),
  ]
  const q = f.q?.trim().toLowerCase() ?? ''
  return all
    .filter(a => (!f.subject || a.subject.type === f.subject) && (!f.userId || a.userName === f.userId)
      && (!f.from || dayOf(a.timestamp) >= f.from) && (!f.to || dayOf(a.timestamp) <= f.to)
      && (!q || `${a.userName} ${a.subject.title} ${a.action} ${a.notes ?? ''}`.toLowerCase().includes(q)))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
}

/** What the All Videos page can be narrowed by. */
export interface SearchParams {
  q?: string; status?: VideoStatus; eventStatus?: EventStatus; client?: string; editorId?: string; publisherId?: string; platform?: string; pageId?: string; contentType?: string; from?: string; to?: string
}
/** Videos and events matching every filter given. A filter that only videos have leaves events out, and the other way round. */
export function searchWorkflow(videos: VideoRecord[], events: EventRecord[], people: { id: string; name: string }[], f: SearchParams) {
  const q = f.q?.toLowerCase() ?? ''
  const nameOf = (id?: string | null) => people.find(p => p.id === id)?.name ?? ''
  const inRange = (iso: string) => { const day = iso.length === 10 ? iso : localDay(new Date(iso)); return (!f.from || day >= f.from) && (!f.to || day <= f.to) }
  const says = (...parts: (string | null | undefined)[]) => !q || parts.some(p => p?.toLowerCase().includes(q))
  return {
    videos: f.eventStatus ? [] : videos.filter(v =>
      (!f.status || v.status === f.status) && (!f.client || v.client === f.client) && (!f.editorId || v.editorId === f.editorId) && (!f.publisherId || v.publishedBy === f.publisherId) &&
      (!f.platform || v.platform === f.platform) && (!f.pageId || !!v.socialPageIds?.includes(f.pageId)) && (!f.contentType || f.contentType === 'Video') && inRange(v.createdAt) &&
      says(v.title, v.editorTitle, v.client, nameOf(v.editorId), VIDEO_STATUS_LABEL[v.status], v.id)),
    events: f.status || f.publisherId || f.pageId || f.platform ? [] : events.filter(e =>
      (!f.eventStatus || e.status === f.eventStatus) && (!f.client || e.client === f.client) && (!f.editorId || e.assignedEditorId === f.editorId) && (!f.contentType || e.contentType === f.contentType) && inRange(e.date) &&
      says(e.title, e.client, nameOf(e.assignedEditorId), e.status, e.id)),
  }
}
