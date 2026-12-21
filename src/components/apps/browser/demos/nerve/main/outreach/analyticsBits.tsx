"use client"
import { type Post, effectiveViews } from '../data/outreach'

export const TIERS = {
  high: 5000,
  moderate: 1500,
}

export function rangeMetrics(pageId: string, posts: Post[], from: string, to: string) {
  const pp = posts.filter(p => p.pageId === pageId && p.addedAsLive
    && (!from || p.date >= from) && (!to || p.date <= to))
  const reach = pp.reduce((s, p) => s + effectiveViews(p), 0)
  const likes = pp.reduce((s, p) => s + p.likes, 0)
  const comments = pp.reduce((s, p) => s + p.comments, 0)
  const eng = likes + comments
  const engRate = reach ? (eng / reach) * 100 : 0
  return { posts: pp.length, reach, views: reach, likes, comments, eng, engRate }
}

export function TierChip({ t }: { t: 'high' | 'moderate' | 'low' }) {
  const map = {
    high:     { label: 'High',     cls: 'bg-emerald-100 text-emerald-700' },
    moderate: { label: 'Moderate', cls: 'bg-amber-100 text-amber-700' },
    low:      { label: 'Low',      cls: 'bg-(--c-muted) text-(--c-muted-foreground)' },
  }[t]
  return <span className={`hub-badge ${map.cls}`}>{map.label}</span>
}

export function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
