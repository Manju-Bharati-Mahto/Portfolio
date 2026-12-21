"use client";
/* eslint-disable @next/next/no-img-element -- pictures drawn in the page or picked by the visitor, held in memory */
/** The parts the branding admin's pages are made of. Tones are green, amber and red; blue follows the chosen colour. */
import type { ElementType, ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Calendar, Info, X } from "lucide-react";
import { DS } from "../../../main/ds";
import { Overlay } from "../../../main/host";
import { cx } from "../../../main/ui";

export { Card, DotItem, DS, HeroBanner, StatCard } from "../../../main/ds";
export { cx, L } from "../../../main/ui";

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent'
export const TONE: Record<Tone, { badge: string; dot: string; soft: string; text: string }> = {
  neutral: { badge: 'bg-(--nv-raised) text-(--nv-body) border-(--nv-line)', dot: 'bg-(--nv-faint)', soft: 'bg-(--nv-canvas)', text: 'text-(--nv-sub)' },
  info:    { badge: 'bg-[var(--nerve-primary-soft)] text-[var(--nerve-primary-text)] border-[var(--nerve-primary-soft-border)]', dot: 'bg-[var(--nerve-primary)]', soft: 'bg-[var(--nerve-primary-soft)]', text: 'text-[var(--nerve-primary-text)]' },
  accent:  { badge: 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] border-[var(--nerve-primary)]', dot: 'bg-[var(--nerve-primary)]', soft: 'bg-[var(--nerve-primary-soft)]', text: 'text-[var(--nerve-primary-text)]' },
  success: { badge: 'bg-(--nv-ecfdf5) text-(--nv-047857) border-(--nv-a7f3d0)', dot: 'bg-(--nv-10b981)', soft: 'bg-(--nv-ecfdf5)', text: 'text-(--nv-047857)' },
  warning: { badge: 'bg-(--nv-fffbeb) text-(--nv-b45309) border-(--nv-fde68a)', dot: 'bg-(--nv-f59e0b)', soft: 'bg-(--nv-fffbeb)', text: 'text-(--nv-b45309)' },
  danger:  { badge: 'bg-(--nv-fef2f2) text-(--nv-b91c1c) border-(--nv-fecaca)', dot: 'bg-(--nv-ef4444)', soft: 'bg-(--nv-fef2f2)', text: 'text-(--nv-b91c1c)' },
}
export function toneForStatus(status?: string | null): Tone {
  switch ((status ?? '').toLowerCase()) {
    case 'approved': case 'completed': case 'submitted': case 'finished': case 'published': case 'active': case 'done':
      return 'success'
    case 'pending': case 'running': case 'in_progress': case 'in-progress': case 'draft': case 'paused':
      return 'warning'
    case 'rejected': case 'overdue': case 'cancelled': case 'canceled': case 'inactive': case 'failed': case 'missing':
      return 'danger'
    case 'idle': case 'open':
      return 'info'
    default:
      return 'neutral'
  }
}
export function Badge({ tone = 'neutral', children, className, dot }: {
  tone?: Tone; children: ReactNode; className?: string; dot?: boolean
}) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 h-6 px-2 rounded-[5px] border text-[12px] font-medium leading-none whitespace-nowrap', TONE[tone].badge, className)}>
      {dot && <span className={cx('w-1.5 h-1.5 rounded-full shrink-0', TONE[tone].dot)} aria-hidden="true" />}
      {children}
    </span>
  )
}
export function Avatar({ url, name, email, size = 'md', className }: {
  url?: string | null; name?: string | null; email?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; className?: string
}) {
  const dims = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-[12px]', md: 'w-10 h-10 text-[13px]', lg: 'w-12 h-12 text-[15px]', xl: 'w-16 h-16 text-[20px]' }[size]
  const initial = (name?.trim() || email || 'U').charAt(0).toUpperCase()
  return url ? (
    <img src={url} alt={name || 'avatar'} className={cx(dims, 'rounded-full object-cover shrink-0 border border-(--nv-border)', className)} />
  ) : (
    <div className={cx(dims, 'rounded-full bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] font-semibold grid place-items-center shrink-0 uppercase', className)} aria-hidden="true">{initial}</div>
  )
}
export function EmptyState({ icon: Icon, title, body, action, className, compact }: {
  icon?: ElementType; title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string; compact?: boolean
}) {
  return (
    <div className={cx('flex flex-col items-center justify-center text-center', compact ? 'py-6 px-4' : 'py-12 px-6', className)}>
      {Icon && (
        <div className="w-10 h-10 rounded-[6px] bg-(--nv-raised) border border-(--nv-border) text-(--nv-sub) grid place-items-center mb-3">
          <Icon className="w-4 h-4" strokeWidth={1.75} />
        </div>
      )}
      <p className="text-[13px] font-semibold text-(--nv-ink)">{title}</p>
      {body && <p className="text-[12px] text-(--nv-sub) mt-1 max-w-sm leading-relaxed">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
export function Modal({ title, subtitle, onClose, children, footer, size = 'md', className, bodyClassName }: {
  title?: ReactNode; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'; className?: string; bodyClassName?: string
}) {
  const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl', xl: 'max-w-4xl', '2xl': 'max-w-6xl' }[size]
  return (
    <Overlay onClose={onClose} className={cx(DS.overlay, "!py-6")} onClick={onClose}>
      <div className={cx(DS.dialog, width, 'flex flex-col max-h-[calc(100cqh-3rem)]', className)} onClick={e => e.stopPropagation()}>
        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-(--nv-border) shrink-0">
            <div className="min-w-0">
              {title && <h2 className="text-[16px] font-semibold text-(--nv-ink) tracking-[-0.01em] leading-tight">{title}</h2>}
              {subtitle && <p className={cx(DS.sub, 'mt-1')}>{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-[6px] text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-raised) transition-colors cursor-pointer" aria-label="Close">
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
        <div className={cx('relative px-5 overflow-y-auto min-h-0 py-5', bodyClassName)}>{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-(--nv-border) bg-(--nv-canvas) rounded-b-[8px] flex items-center justify-end gap-2 flex-wrap shrink-0">{footer}</div>}
      </div>
    </Overlay>
  )
}
export function Meter({ value, max = 100, tone = 'accent', className, label }: {
  value: number; max?: number; tone?: Tone; className?: string; label?: ReactNode
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0
  const fill = { neutral: 'bg-(--nv-faint)', info: 'bg-[var(--nerve-primary)]', accent: 'bg-[var(--nerve-primary)]', success: 'bg-(--nv-10b981)', warning: 'bg-(--nv-f59e0b)', danger: 'bg-(--nv-ef4444)' }[tone]
  return (
    <div className={className}>
      <div className="h-1.5 rounded-full bg-(--nv-raised) overflow-hidden">
        <div className={cx('h-full rounded-full transition-[width] duration-500 ease-out', fill)} style={{ width: `${pct}%` }} />
      </div>
      {label && <p className="mt-1.5 text-[12px] text-(--nv-sub) leading-snug">{label}</p>}
    </div>
  )
}
export function Spinner({ className }: { className?: string }) {
  return <span className={cx('inline-block w-4 h-4 rounded-full border-2 border-(--nv-border) border-t-[var(--nerve-primary)] animate-spin', className)} aria-label="Loading" />
}
export function BlockHeader({ title, subtitle, chip, action, className }: {
  title: ReactNode; subtitle?: ReactNode; chip?: ReactNode; action?: ReactNode; className?: string
}) {
  return (
    <div className={cx('flex items-end justify-between gap-3 flex-wrap mb-3', className)}>
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold text-(--nv-ink) tracking-[-0.005em]">{title}</h2>
        {subtitle && <p className="text-[12px] text-(--nv-sub) mt-0.5">{subtitle}</p>}
      </div>
      {chip && <span className={DS.chip}>{chip}</span>}
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  )
}
export function CardHead({ title, subtitle, link, onLink, action, icon: Icon, className }: {
  title: ReactNode; subtitle?: ReactNode; link?: ReactNode; onLink?: () => void; action?: ReactNode
  icon?: ElementType; className?: string
}) {
  return (
    <div className={cx('flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold text-(--nv-ink) tracking-[-0.005em] flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-(--nv-sub) shrink-0" strokeWidth={1.75} />}
          {title}
        </h3>
        {subtitle && <p className="text-[12px] text-(--nv-sub) mt-0.5">{subtitle}</p>}
      </div>
      {link && (
        <button type="button" onClick={onLink} className={cx(DS.link, 'shrink-0')}>
          {link} <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      )}
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  )
}
export function DarkStatCard({ title, value, sub, icon: Icon = ArrowUpRight, onClick, className }: {
  title: string; value: ReactNode; sub?: ReactNode; icon?: ElementType; onClick?: () => void; className?: string
}) {
  return (
    <div onClick={onClick} className={cx(DS.card, 'flex flex-col', onClick && 'cursor-pointer', className)}>
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
        <p className="text-[14px] font-semibold text-(--nv-ink)">{title}</p>
        <Icon className="w-4 h-4 text-(--nv-sub) shrink-0" strokeWidth={1.75} />
      </div>
      <div className="px-4 pb-4 mt-auto">
        <p className="text-[28px] font-semibold text-(--nv-ink) tracking-[-0.02em] tabular-nums leading-none whitespace-nowrap">{value}</p>
        {sub && <p className="mt-2 text-[12px] text-(--nv-sub) leading-snug">{sub}</p>}
      </div>
    </div>
  )
}
export function Segmented<T extends string>({ value, onChange, options, round = true, className, ariaLabel }: {
  value: T; onChange: (v: T) => void
  options: { id: T; label: ReactNode }[]
  round?: boolean; className?: string; ariaLabel?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx(round ? 'inline-flex items-center gap-1 flex-wrap' : 'flex gap-1', className)}
    >
      {options.map(o => {
        const on = o.id === value
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.id)}
            className={cx(
              'rounded-[6px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
              round ? 'h-8 px-3 text-[12px]' : 'flex-1 h-9 px-3 text-[13px]',
              on ? 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] border-[var(--nerve-primary)]' : 'bg-(--nv-surface) text-(--nv-body) border-(--nv-border) hover:bg-(--nv-canvas)',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
export function PeriodBar({ month, year, onMonth, onYear, months, years, trailing, className }: {
  month: number; year: number
  onMonth: (m: number) => void; onYear: (y: number) => void
  months: readonly string[]; years: number[]
  trailing?: ReactNode; className?: string
}) {
  const sel = cx(DS.select, '!h-8 !w-auto')
  return (
    <div className={cx(DS.card, 'p-3 flex items-center gap-3 flex-wrap')}>
      <Calendar className="w-4 h-4 text-(--nv-sub) shrink-0" strokeWidth={1.75} />
      <label className="text-[13px] font-medium text-(--nv-ink)">Period:</label>
      <select value={month} onChange={e => onMonth(Number(e.target.value))} className={sel}>
        {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
      </select>
      <select value={year} onChange={e => onYear(Number(e.target.value))} className={sel}>
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
      {trailing && <div className={cx('ml-auto flex items-center gap-2 flex-wrap', className)}>{trailing}</div>}
    </div>
  )
}
export function FieldTile({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cx('rounded-[6px] bg-(--nv-canvas) border border-(--nv-border) p-3', className)}>
      <p className={cx(DS.eyebrow, 'mb-0.5')}>{label}</p>
      <p className="text-[13px] font-medium truncate text-(--nv-ink)">{value}</p>
    </div>
  )
}
export function MiniStat({ dot, n, label, sub, className }: { dot: string; n: ReactNode; label: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cx('rounded-[6px] border border-(--nv-border) bg-(--nv-canvas) p-3', className)}>
      <div className="flex items-center gap-1.5">
        <span className={cx('w-2 h-2 rounded-full shrink-0', dot)} />
        <span className="text-[18px] font-semibold text-(--nv-ink) tabular-nums leading-none">{n}</span>
      </div>
      <p className="mt-1.5 text-[12px] font-medium text-(--nv-body) leading-tight">{label}</p>
      {sub && <p className="text-[12px] text-(--nv-faint) tabular-nums">{sub}</p>}
    </div>
  )
}
export function NumberedItem({ n, title, body, action, onAction, className }: {
  n: number; title: ReactNode; body?: ReactNode; action?: ReactNode; onAction?: () => void; className?: string
}) {
  return (
    <li className={cx('flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0', className)}>
      <div className="flex items-start gap-3 min-w-0">
        <span className="w-7 h-7 rounded-[6px] bg-[var(--nerve-primary-soft)] border border-[var(--nerve-primary-soft-border)] text-[var(--nerve-primary-text)] text-[11px] font-semibold grid place-items-center shrink-0 tabular-nums">
          {String(n).padStart(2, '0')}
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-(--nv-ink)">{title}</p>
          {body && <p className="text-[12px] text-(--nv-sub) mt-0.5">{body}</p>}
        </div>
      </div>
      {action && (
        <button type="button" onClick={onAction} className={cx(DS.link, 'shrink-0')}>
          {action} <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      )}
    </li>
  )
}
export function StatusPill({ tone = 'info', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const ring = {
    neutral: 'border-(--nv-border) text-(--nv-sub)', info: 'border-[var(--nerve-primary)] text-[var(--nerve-primary-text)]', accent: 'border-[var(--nerve-primary)] text-[var(--nerve-primary-text)]',
    success: 'border-(--nv-10b981) text-(--nv-047857)', warning: 'border-(--nv-f59e0b) text-(--nv-b45309)', danger: 'border-(--nv-ef4444) text-(--nv-b91c1c)',
  }[tone]
  return (
    <span className={cx('inline-flex items-center justify-center h-6 px-2.5 rounded-[5px] text-[12px] font-medium border bg-(--nv-surface) whitespace-nowrap', ring, className)}>
      {children}
    </span>
  )
}
export function InfoNote({ children, tone = 'info', className }: { children: ReactNode; tone?: 'info' | 'warning' | 'danger'; className?: string }) {
  const t = {
    info: 'bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary-soft-border)] text-(--nv-ink)', warning: 'bg-(--nv-fffbeb) border-(--nv-fde68a) text-(--nv-92400e)', danger: 'bg-(--nv-fef2f2) border-(--nv-fecaca) text-(--nv-991b1b)',
  }[tone]
  const ic = { info: 'text-[var(--nerve-primary-text)]', warning: 'text-(--nv-d97706)', danger: 'text-(--nv-dc2626)' }[tone]
  return (
    <div className={cx('p-3.5 border rounded-[6px] text-[12px] flex items-start gap-2 leading-relaxed', t, className)}>
      <Info className={cx('w-4 h-4 shrink-0 mt-0.5', ic)} strokeWidth={1.75} />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
export const KRA_LEVEL_TONES = [
  { solid: 'bg-(--nv-dc2626) border-(--nv-dc2626) text-white', trail: 'bg-(--nv-fef2f2) border-(--nv-fecaca) text-(--nv-b91c1c)', ring: 'ring-(--nv-fecaca)', score: 'text-(--nv-dc2626)', card: 'bg-(--nv-fef2f2) border-(--nv-fecaca) hover:border-(--nv-fca5a5)' },
  { solid: 'bg-(--nv-f97316) border-(--nv-f97316) text-white', trail: 'bg-(--nv-fff7ed) border-(--nv-fed7aa) text-(--nv-c2410c)', ring: 'ring-(--nv-fed7aa)', score: 'text-(--nv-ea580c)', card: 'bg-(--nv-fff7ed) border-(--nv-fed7aa) hover:border-(--nv-fdba74)' },
  { solid: 'bg-(--nv-f59e0b) border-(--nv-f59e0b) text-white', trail: 'bg-(--nv-fffbeb) border-(--nv-fde68a) text-(--nv-b45309)', ring: 'ring-(--nv-fde68a)', score: 'text-(--nv-d97706)', card: 'bg-(--nv-fffbeb) border-(--nv-fde68a) hover:border-(--nv-fcd34d)' },
  { solid: 'bg-(--nv-65a30d) border-(--nv-65a30d) text-white', trail: 'bg-(--nv-f7fee7) border-(--nv-d9f99d) text-(--nv-4d7c0f)', ring: 'ring-(--nv-d9f99d)', score: 'text-(--nv-65a30d)', card: 'bg-(--nv-f7fee7) border-(--nv-d9f99d) hover:border-(--nv-bef264)' },
  { solid: 'bg-(--nv-16a34a) border-(--nv-16a34a) text-white', trail: 'bg-(--nv-ecfdf5) border-(--nv-a7f3d0) text-(--nv-047857)', ring: 'ring-(--nv-a7f3d0)', score: 'text-(--nv-16a34a)', card: 'bg-(--nv-ecfdf5) border-(--nv-a7f3d0) hover:border-(--nv-6ee7b7)' },
] as const
export function kraTone(v: number | null | undefined, scale = 5) {
  if (!v || v < 1) return undefined
  const level = scale === 5 ? Math.round(v) : Math.round((v / scale) * 5)
  return KRA_LEVEL_TONES[Math.min(Math.max(level, 1), 5) - 1]
}
export function ScorePips({ value, onSelect, label, scale = 5 }: {
  value: number | undefined; onSelect?: (v: number) => void; label?: string; scale?: number
}) {
  const filled = value ?? 0
  const sel = kraTone(value, scale)
  return (
    <div className="flex items-center gap-1.5" role={onSelect ? 'radiogroup' : undefined} aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => {
        const step = i + 1
        const on = filled >= step
        const isCurrent = Math.round(filled) === step
        const base = 'w-8 h-8 rounded-full grid place-items-center text-[12px] font-semibold tabular-nums transition-colors select-none border'
        const tone = isCurrent && sel ? sel.solid : on && sel ? sel.trail : 'bg-(--nv-surface) border-(--nv-border) text-(--nv-faint)'
        const ring = isCurrent && sel ? ` ring-2 ${sel.ring}` : ''
        if (!onSelect) return <span key={step} className={`${base} ${tone}${ring}`}>{step}</span>
        return (
          <button key={step} type="button" role="radio" aria-checked={isCurrent} onClick={() => onSelect(step)}
            className={`${base} ${tone}${ring} cursor-pointer hover:border-[var(--nerve-primary)] focus:outline-hidden focus:ring-2 focus:ring-(--nv-border)`}>
            {step}
          </button>
        )
      })}
    </div>
  )
}
