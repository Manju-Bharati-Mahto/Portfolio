/** Reading campaign and page lists from a CSV file, and checking what people type. */
import { parseInstagramHandle } from "./nerve-main-outreach.ts";
import { canonicalState } from "./nerve-main-states.ts";

export type PagePlatform = "instagram" | "facebook";

export type Checked<K extends string> =
  | ({ ok: true; problem: null } & Record<K, string>)
  | ({ ok: false; problem: string } & Partial<Record<K, undefined>>);

const INSTAGRAM_HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const FACEBOOK_HANDLE = /^[A-Za-z0-9._-]{1,100}$/;

const INSTAGRAM_URL = /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([^/?#\s]+)/i;
const FACEBOOK_URL = /^(?:https?:\/\/)?(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.com)\/([^/?#\s]+)/i;

const PLATFORM_NAME: Record<PagePlatform, string> = { instagram: "Instagram", facebook: "Facebook" };

const NOT_AN_ACCOUNT: Record<PagePlatform, ReadonlySet<string>> = {
  instagram: new Set(["p", "reel", "reels", "tv", "stories", "explore", "accounts"]),
  facebook: new Set(["profile.php", "pages", "groups", "watch", "share", "story.php", "permalink.php", "photo.php", "events"]),
};

export function normalisePageHandle(platform: PagePlatform, raw: string): Checked<"handle"> {
  const text = raw.trim();
  if (!text) return { ok: false, problem: "Page name can't be blank." };
  const fromUrl = (platform === "facebook" ? FACEBOOK_URL : INSTAGRAM_URL).exec(text);
  const handle = (fromUrl ? fromUrl[1] : text).replace(/^@+/, "");
  const valid = platform === "facebook" ? FACEBOOK_HANDLE : INSTAGRAM_HANDLE;
  if (fromUrl && NOT_AN_ACCOUNT[platform].has(handle.toLowerCase())) {
    return { ok: false, problem: `That is a link to a post or a numeric profile, not the page — paste the page's own ${PLATFORM_NAME[platform]} address or type its username.` };
  }
  if (!valid.test(handle)) {
    return {
      ok: false,
      problem: platform === "facebook"
        ? `"${text}" is not a Facebook page name — use the part after facebook.com/ (letters, digits, dots, hyphens, underscores).`
        : `"${text}" is not an Instagram username — 1 to 30 letters, digits, dots or underscores, no spaces.`,
    };
  }
  return { ok: true, problem: null, handle };
}

function siteOf(hostname: string): string {
  return hostname.toLowerCase().replace(/^(?:www|m|web)\./, "");
}

export function normalisePageLink(platform: PagePlatform, raw: string): Checked<"link"> {
  const text = raw.trim();
  if (!text) return { ok: true, problem: null, link: "" };
  const example = platform === "facebook" ? "https://www.facebook.com/<page>" : "https://www.instagram.com/<handle>/";
  const problem = `Page link must be ${platform === "instagram" ? "an" : "a"} ${PLATFORM_NAME[platform]} link to the page, e.g. ${example}`;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, problem };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, problem };
  const site = siteOf(url.hostname);
  const allowed = platform === "facebook" ? site === "facebook.com" || site === "fb.com" : site === "instagram.com";
  if (!allowed || url.pathname.replace(/\/+$/, "") === "") return { ok: false, problem };
  return { ok: true, problem: null, link: url.href };
}

export function handleKey(handle: string): string {
  return handle.trim().replace(/^@+/, "").toLowerCase();
}

export interface ParsedSheet {
  headers: string[]
  rows: Record<string, string>[]
}

/** Reads comma-separated text: quoted cells may hold commas, quotes and line breaks. */
export function readCsv(text: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',' || c === '\n') {
      rows[rows.length - 1].push(cell.trim())
      cell = ''
      if (c === '\n') rows.push([])
    } else if (c !== '\r') cell += c
  }
  rows[rows.length - 1].push(cell.trim())
  return rows.filter(r => r.some(Boolean))
}

export function parseSpreadsheet(text: string): ParsedSheet {
  const [headers = [], ...rows] = readCsv(text)
  return { headers, rows: rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? '']))) }
}

export function pick(row: Record<string, string>, headers: string[], patterns: RegExp[]): string {
  for (const p of patterns) {
    for (const h of headers) {
      if (p.test(h.toLowerCase().trim())) {
        const v = row[h]
        if (v && v.trim()) return v.trim()
      }
    }
  }
  return ''
}

export interface ParsedPageRow {
  handle: string
  displayName: string
  geography: string
  state: string
  type: 'state' | 'ru'
  followerTier: '1' | '2' | '3' | '4' | '5'
  inventoryPosts: number
  inventoryStories: number
  postsDone: number
  assignedCampaigns: string[]
}

export interface ParsedInventorySheet {
  pages: ParsedPageRow[]
  campaigns: string[]
}

const CITY_STATE: Record<string, string> = {
  surat: 'Gujarat', ahmedabad: 'Gujarat',
  rajkot: 'Gujarat', gujarat: 'Gujarat', gandhinagar: 'Gujarat', anand: 'Gujarat',
  pune: 'Maharashtra', mumbai: 'Maharashtra', nagpur: 'Maharashtra',
  aurangabad: 'Maharashtra', nashik: 'Maharashtra', maharashtra: 'Maharashtra',
  bhopal: 'Madhya Pradesh', indore: 'Madhya Pradesh', 'madhya pradesh': 'Madhya Pradesh',
  patna: 'Bihar', bihar: 'Bihar',
  jaipur: 'Rajasthan', udaipur: 'Rajasthan', jodhpur: 'Rajasthan', rajasthan: 'Rajasthan',
  lucknow: 'Uttar Pradesh', kanpur: 'Uttar Pradesh', 'uttar pradesh': 'Uttar Pradesh',
  guwahati: 'Assam', assam: 'Assam', 'north-east': 'Assam',
  goa: 'Goa', delhi: 'Delhi', punjab: 'Punjab', haryana: 'Haryana',
}

function cityToState(geo: string): string {
  return canonicalState(geo) || (CITY_STATE[geo.trim().toLowerCase()] ?? '')
}

export function parseInventory(s: string): { posts: number; stories: number } {
  const t = (s ?? '').toUpperCase()
  const pm = t.match(/(\d+)\s*\(?\s*P/)
  const sm = t.match(/(\d+)\s*\(?\s*S/)
  return { posts: pm ? parseInt(pm[1], 10) : 0, stories: sm ? parseInt(sm[1], 10) : 0 }
}

function cleanPageName(s: string): string {
  return s
    .replace(/\s*[-–]\s*(?:static|club)?\s*\(?\s*\d*\s*\)?\s*$/i, '')
    .replace(/\s*\((?:club|static)\)\s*$/i, '')
    .trim()
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

function monthNumber(word: string): number {
  const w = word.toLowerCase()
  return w.length >= 3 ? MONTHS.findIndex(m => m.startsWith(w)) + 1 : 0
}

function isoDay(y: number, mo: number, d: number): string {
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return ''
  return `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function normalizeDate(raw: string): string {
  const s = raw.trim()
  if (!s) return ''
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (iso) return isoDay(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  if (/^\d{4,6}$/.test(s)) {
    const serial = parseInt(s, 10)
    const ms = (serial - 25569) * 86400_000
    const d = new Date(ms)
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10)
  }
  const year = (y: string) => Number(y.length === 2 ? `20${y}` : y)
  const dmy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/)
  if (dmy) return isoDay(year(dmy[3]), Number(dmy[2]), Number(dmy[1]))
  const named = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s/.-]+([A-Za-z]{3,9})\.?,?[\s/.-]+(\d{2}|\d{4})$/)
  if (named) {
    const month = monthNumber(named[2])
    if (month) return isoDay(year(named[3]), month, Number(named[1]))
  }
  return ''
}

export interface ParsedCampaignPageRow {
  handle: string
  variant: string
  links: string[]
}

export interface ParsedCampaignGroup {
  name: string
  startDate: string
  state: string
  goal: string
  budgetPosts: number
  budgetStories: number
  budgetReels: number
  variants: string[]
  pages: ParsedCampaignPageRow[]
}

export interface ParsedCampaignSheet {
  campaigns: ParsedCampaignGroup[]
  warnings: string[]
}

export function toCount(s: string): number {
  const t = s.trim()
  const m = t.match(/^\d{1,3}(?:,\d{3})+(?!\d)|^\d+(?:\.\d+)?/)
  if (!m) return 0
  const n = Number(m[0].replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function extractLinks(cell: string): string[] {
  return cell.split(/[\s,;]+/).map(s => s.trim()).filter(s => /instagram\.com\//i.test(s))
}

function splitVariants(cell: string): string[] {
  return cell.split(/[,;/]+/).map(s => s.trim()).filter(Boolean)
}

export function parseCampaignSheet(text: string): ParsedCampaignSheet {
  const { headers, rows } = parseSpreadsheet(text)
  const warnings: string[] = []
  const groups = new Map<string, ParsedCampaignGroup>()

  const PAT = {
    name: [/campaign.*name|name.*campaign/, /^campaign$/, /^name$/, /title/],
    start: [/start/, /^from$/, /launch/],
    state: [/^state$/, /state/],
    goal: [/description|desc\b/, /goal/, /brief/, /kpi/],
    budgetPosts: [/(no|num|number|#).*post/, /^posts?$/, /post.*(count|budget|target)/],
    budgetStories: [/(no|num|number|#).*stor/, /^stor(y|ies)$/, /stor(y|ies).*(count|budget|target)/, /stor/],
    budgetReels: [/(no|num|number|#).*reel/, /^reels?$/, /reel.*(count|budget|target)/, /reel/],
    variant: [/variant|creative|^sets?$/],
    page: [/page.*(name|handle)/, /^pages?$/, /handle/, /account/, /^insta/],
    links: [/link|url|live.*post/],
  }

  let carriedName = ''
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rawName = pick(row, headers, PAT.name)
    const name = (rawName || carriedName).trim()
    if (!name) {
      if (pick(row, headers, PAT.page) || pick(row, headers, PAT.links)) {
        warnings.push(`Row ${i + 2}: no campaign name (and none above to carry from) — skipped.`)
      }
      continue
    }
    carriedName = name

    const key = name.toLowerCase()
    let g = groups.get(key)
    if (!g) {
      g = {
        name, startDate: '', state: '', goal: '',
        budgetPosts: 0, budgetStories: 0, budgetReels: 0,
        variants: [], pages: [],
      }
      groups.set(key, g)
    }

    if (!g.startDate) {
      const rawStart = pick(row, headers, PAT.start)
      g.startDate = normalizeDate(rawStart)
      if (rawStart && !g.startDate) {
        warnings.push(`Row ${i + 2} ("${name}"): start date "${rawStart}" is not a date that exists — write it day first, e.g. 08/10/2026 or 8 Oct 2026.`)
      }
    }
    if (!g.state) g.state = pick(row, headers, PAT.state)
    if (!g.goal) g.goal = pick(row, headers, PAT.goal)
    if (!g.budgetPosts) g.budgetPosts = toCount(pick(row, headers, PAT.budgetPosts))
    if (!g.budgetStories) g.budgetStories = toCount(pick(row, headers, PAT.budgetStories))
    if (!g.budgetReels) g.budgetReels = toCount(pick(row, headers, PAT.budgetReels))

    const variantTokens = splitVariants(pick(row, headers, PAT.variant))
    for (const v of variantTokens) if (!g.variants.includes(v)) g.variants.push(v)

    const pageCell = pick(row, headers, PAT.page)
    const links = extractLinks(pick(row, headers, PAT.links))
    if (!pageCell) {
      if (links.length > 0) warnings.push(`Row ${i + 2} ("${name}"): post links given without a page — skipped.`)
      continue
    }
    const handle = parseInstagramHandle(pageCell)
    if (!handle) {
      warnings.push(`Row ${i + 2} ("${name}"): could not read a page handle from "${pageCell}" — skipped.`)
      continue
    }

    const rowVariant = variantTokens.length === 1 ? variantTokens[0] : ''
    const existing = g.pages.find(p => p.handle === handle)
    if (existing) {
      for (const l of links) if (!existing.links.includes(l)) existing.links.push(l)
      if (!existing.variant && rowVariant) existing.variant = rowVariant
    } else {
      g.pages.push({ handle, variant: rowVariant, links })
    }
  }

  return { campaigns: Array.from(groups.values()), warnings }
}

export function parseInventorySheet(text: string): ParsedInventorySheet {
  const grid = readCsv(text)

  const findHeader = (strict: boolean) => grid.findIndex(row => {
    const lc = row.map(c => c.toLowerCase())
    const hasInv = lc.some(c => c.includes('inventory'))
    const hasPages = lc.some(c => c.includes('social media'))
    const hasPosts = lc.some(c => c.includes('posts done'))
    return strict ? (hasInv && hasPages && hasPosts) : (hasInv && hasPages)
  })
  const hr = findHeader(true) !== -1 ? findHeader(true) : findHeader(false)
  if (hr === -1) return { pages: [], campaigns: [] }

  const header = grid[hr]
  const lc = header.map(c => c.toLowerCase())
  const colInv = lc.findIndex(c => c.includes('inventory'))
  const colPosts = lc.findIndex(c => c.includes('posts done'))
  const colPages = lc.findIndex(c => c.includes('social media'))

  const campaignCols: { idx: number; name: string }[] = []
  for (let c = colPages + 1; c < header.length; c++) {
    const name = header[c]
    if (!name || /^goal/i.test(name) || /^total/i.test(name)) continue
    campaignCols.push({ idx: c, name })
  }

  const pages: ParsedPageRow[] = []
  let currentGeo = ''
  for (let i = hr + 1; i < grid.length; i++) {
    const row = grid[i]
    const pageCell = (row[colPages] ?? '').trim()
    if (!pageCell) continue
    if (/social media pages/i.test(pageCell)) {
      currentGeo = pageCell.replace(/social media pages/i, '').trim()
      continue
    }
    const handle = /instagram\.com\//i.test(pageCell) ? parseInstagramHandle(pageCell) : cleanPageName(pageCell)
    if (!handle) continue
    const { posts: invPosts, stories: invStories } = parseInventory(row[colInv] ?? '')
    const postsDone = Math.floor(toCount(row[colPosts] ?? ''))
    const geography = currentGeo
    const state = cityToState(geography) || geography
    const assignedCampaigns = campaignCols
      .filter(cc => (row[cc.idx] ?? '').trim() !== '')
      .map(cc => cc.name)
    pages.push({
      handle, displayName: cleanPageName(pageCell),
      geography, state, type: 'state', followerTier: '1',
      inventoryPosts: invPosts, inventoryStories: invStories, postsDone, assignedCampaigns,
    })
  }

  return { pages, campaigns: campaignCols.map(c => c.name) }
}

/** The most posts, stories or reels one campaign may ask for. */
export const MAX_BUDGET = 100_000

export function toBudget(raw: string | number): number {
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.min(Math.floor(n), MAX_BUDGET)
}

export function budgetProblem(label: string, n: number): string | null {
  if (!Number.isInteger(n) || n < 0) return `${label} budget must be a whole number.`
  if (n > MAX_BUDGET) return `${label} budget ${n} is more than ${MAX_BUDGET.toLocaleString('en-IN')}.`
  return null
}

export function isRealIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}
