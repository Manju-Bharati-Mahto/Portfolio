"use client"
import type { ReactNode, ElementType, MouseEvent } from 'react'
import { cx } from './ui'
import { ArrowUpRight, ArrowRight } from 'lucide-react'

const INPUT_BASE = 'bg-(--nv-surface) text-[13px] rounded-[6px] border border-(--nv-border) text-(--nv-ink) placeholder:text-(--nv-faint) focus:outline-hidden focus:border-(--nv-faint) focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors disabled:bg-(--nv-canvas) disabled:text-(--nv-faint) disabled:cursor-not-allowed'

export const DS = {
  canvas: 'bg-(--nv-canvas)',

  card: 'bg-(--nv-surface) rounded-[6px] border border-(--nv-border) transition-colors duration-150 hover:border-[var(--nerve-primary)]',
  cardHover: 'hover:border-[var(--nerve-primary)] transition-colors duration-150',
  cardPad: 'p-4',

  eyebrow: 'text-[11px] font-medium uppercase tracking-[0.06em] text-(--nv-sub)',
  h2: 'text-[14px] font-semibold text-(--nv-ink) tracking-[-0.005em] leading-tight',
  h3: 'text-[13px] font-semibold text-(--nv-ink) tracking-[-0.005em]',
  sub: 'text-[13px] text-(--nv-sub) leading-snug',
  muted: 'text-[12px] text-(--nv-faint)',

  label: 'block text-[12px] font-medium text-(--nv-ink) mb-1.5',
  input: `h-9 w-full px-3 ${INPUT_BASE}`,
  select: `h-9 w-full pl-3 pr-8 appearance-none select-chevron cursor-pointer ${INPUT_BASE}`,
  textarea: `w-full px-3 py-2 resize-y ${INPUT_BASE}`,
  hint: 'text-[12px] text-(--nv-sub) mt-1.5 leading-snug',
  inputCell: 'h-8 w-full bg-(--nv-surface) text-[13px] px-2 rounded-[6px] border border-(--nv-border) hover:border-(--nv-faint) focus:border-(--nv-faint) focus:outline-hidden focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors placeholder:text-(--nv-faint)',

  btn: 'inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed',
  btnPrimary: 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] hover:bg-[var(--nerve-primary-dark)]',
  btnSecondary: 'bg-(--nv-surface) border border-(--nv-border) text-(--nv-ink) hover:bg-(--nv-canvas) hover:border-(--nv-faint)',
  btnDark: 'bg-(--nv-ink) text-white hover:bg-(--nv-1f2937)',
  btnDanger: 'bg-(--nv-surface) border border-(--nv-fecaca) text-(--nv-dc2626) hover:bg-(--nv-fef2f2)',
  btnSuccess: 'bg-(--nv-16a34a) text-white hover:bg-(--nv-15803d)',
  btnGhost: 'text-(--nv-sub) hover:bg-(--nv-raised) hover:text-(--nv-ink)',
  btnOutline: 'bg-(--nv-surface) border border-[var(--nerve-primary)] text-[var(--nerve-primary-text)] hover:bg-[var(--nerve-primary-soft)]',
  btnOutlineDanger: 'bg-(--nv-surface) border border-(--nv-fecaca) text-(--nv-dc2626) hover:bg-(--nv-fef2f2)',
  btnSoft: '!h-8 !px-3 !text-[12px] bg-(--nv-raised) text-(--nv-ink) hover:bg-(--nv-line)',
  btnSm: '!h-8 !px-3 !text-[12px]',
  btnXs: '!h-7 !px-2.5 !text-[12px]',

  iconBtn: 'inline-flex items-center justify-center w-9 h-9 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-canvas) transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed',
  iconBtnSm: 'inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-canvas) transition-colors cursor-pointer shrink-0 disabled:opacity-50',

  pill: 'inline-flex items-center h-8 px-3 rounded-[6px] text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
  pillOn: 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] border-[var(--nerve-primary)]',
  pillOff: 'bg-(--nv-surface) text-(--nv-body) border-(--nv-border) hover:bg-(--nv-canvas)',
  chip: 'inline-flex items-center h-6 px-2 rounded-[5px] bg-[var(--nerve-primary-soft)] text-[var(--nerve-primary-text)] text-[12px] font-medium shrink-0 whitespace-nowrap',
  chipOutline: 'inline-flex items-center h-6 px-2 rounded-[5px] bg-[var(--nerve-primary-soft)] text-[var(--nerve-primary-text)] border border-[var(--nerve-primary-soft-border)] text-[12px] font-medium whitespace-nowrap',
  link: 'inline-flex items-center gap-1 text-[13px] font-medium text-[var(--nerve-primary-text)] hover:underline transition-colors cursor-pointer',

  tab: 'inline-flex items-center h-8 px-3 rounded-[6px] text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
  tabOn: 'bg-(--nv-surface) text-(--nv-ink) border-(--nv-border) shadow-[0_1px_2px_rgba(16,24,40,0.04)]',
  tabOff: 'text-(--nv-sub) border-transparent hover:bg-(--nv-raised) hover:text-(--nv-ink)',

  table: 'w-full text-[13px]',
  thead: 'bg-(--nv-canvas) border-b border-(--nv-border)',
  th: 'text-left px-4 h-10 text-[12px] font-medium text-(--nv-sub) whitespace-nowrap',
  tbody: 'divide-y divide-(--nv-border)',
  td: 'px-4 py-3 text-(--nv-ink) align-top',
  trHover: 'hover:bg-(--nv-canvas) transition-colors',
  tableSoft: 'w-full text-left text-[13px]',
  thSoft: 'pb-2 px-4 text-[12px] font-medium text-(--nv-sub) select-none',
  trSoftEven: 'border-t border-(--nv-border) hover:bg-(--nv-canvas) transition-colors',
  trSoftOdd: 'border-t border-(--nv-border) hover:bg-(--nv-canvas) transition-colors',
  tdSoft: 'py-3 px-4 text-[13px] text-(--nv-ink)',

  overlay: 'absolute inset-0 !m-0 bg-(--nv-ink)/30 z-50 flex items-start justify-center py-12 px-4 overflow-y-auto nerve-overlay-in',
  dialog: 'w-full bg-(--nv-surface) rounded-[8px] border border-(--nv-border) shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] animate-scale-in',

  divider: 'border-t border-(--nv-border)',
} as const

export function Card({ title, subtitle, eyebrow, action, children, className, bodyClassName, padded = true, hover, onClick }: {
  title?: ReactNode
  subtitle?: ReactNode
  eyebrow?: ReactNode
  action?: ReactNode
  children?: ReactNode
  className?: string
  bodyClassName?: string
  padded?: boolean
  hover?: boolean
  onClick?: (e: MouseEvent<HTMLDivElement>) => void
}) {
  const hasHead = title || subtitle || action || eyebrow
  return (
    <div
      onClick={onClick}
      className={cx(DS.card, hover && DS.cardHover, onClick && 'cursor-pointer', 'flex flex-col min-w-0', className)}
    >
      {hasHead && (
        <div className="flex items-start justify-between gap-3 flex-wrap px-4 py-3 border-b border-(--nv-border)">
          <div className="min-w-0">
            {eyebrow && <p className={cx(DS.eyebrow, 'mb-1')}>{eyebrow}</p>}
            {title && <h2 className={DS.h2}>{title}</h2>}
            {subtitle && <p className={cx(DS.sub, 'mt-0.5 text-[12px]')}>{subtitle}</p>}
          </div>
          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </div>
      )}
      {children !== undefined && (
        <div className={cx(padded && DS.cardPad, 'min-w-0', bodyClassName)}>{children}</div>
      )}
    </div>
  )
}

export function SectionHeader({ title, subtitle, eyebrow, action, className }: {
  title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode; action?: ReactNode; className?: string
}) {
  return (
    <div className={cx('flex items-end justify-between gap-3 flex-wrap', className)}>
      <div className="min-w-0">
        {eyebrow && <p className={cx(DS.eyebrow, 'mb-1')}>{eyebrow}</p>}
        <h2 className="text-[16px] font-semibold text-(--nv-ink) tracking-[-0.01em] leading-tight">{title}</h2>
        {subtitle && <p className={cx(DS.sub, 'mt-0.5')}>{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  )
}

export function StatCard({ title, value, sub, meter, icon: Icon = ArrowUpRight, onClick, className }: {
  title: string
  value: string | number
  sub?: string
  meter?: { done: number; total: number; label: string }
  icon?: ElementType
  onClick?: () => void
  className?: string
}) {
  const s = String(value)
  const split = Math.max(s.indexOf('.'), s.indexOf('/'))
  const mainPart = split === -1 ? s : s.slice(0, split)
  const decPart = split === -1 ? '' : s.slice(split)
  return (
    <div
      onClick={onClick}
      className={cx(DS.card, 'flex flex-col', onClick && 'cursor-pointer', className)}
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
        <p className="text-[14px] font-semibold text-(--nv-ink)">{title}</p>
        <Icon className="w-4 h-4 text-(--nv-sub) shrink-0" strokeWidth={1.75} />
      </div>
      <div className="px-4 pb-4 mt-auto">
        <p className="text-[28px] font-semibold text-(--nv-ink) tracking-[-0.02em] tabular-nums leading-none whitespace-nowrap">
          {mainPart}
          {decPart && <span className="text-(--nv-faint) font-medium">{decPart}</span>}
        </p>
        {meter && meter.total > 0 && (
          <div className="mt-3">
            <div className="h-1.5 rounded-full bg-(--nv-raised) overflow-hidden">
              <div className="h-full rounded-full bg-[var(--nerve-primary)] transition-[width] duration-500 ease-out" style={{ width: `${Math.round((meter.done / meter.total) * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-[12px] text-(--nv-sub) leading-snug">{meter.label}</p>
          </div>
        )}
        {sub && <p className="mt-2 text-[12px] text-(--nv-sub) leading-snug">{sub}</p>}
      </div>
    </div>
  )
}

export function HeroBanner({ eyebrow, title, body, primary, secondary, art, className }: {
  eyebrow: ReactNode; title: ReactNode; body?: ReactNode
  primary?: { label: ReactNode; onClick: () => void }
  secondary?: { label: ReactNode; onClick: () => void }
  art?: ReactNode
  className?: string
}) {
  return (
    <section className={cx('relative overflow-hidden rounded-[6px] bg-[var(--nerve-primary-dark)] p-4 @2xl:p-7', className)}>
      <div className="relative z-10 max-w-xl">
        <p className={cx(DS.eyebrow, '!text-[var(--nerve-on-primary-muted)]')}>{eyebrow}</p>
        <h2 className="mt-2 text-[22px] @2xl:text-[24px] font-semibold text-[var(--nerve-on-primary)] tracking-[-0.01em] leading-tight">{title}</h2>
        {body && <p className="mt-2 text-[13px] text-[var(--nerve-on-primary-muted)] leading-relaxed">{body}</p>}
        {(primary || secondary) && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {primary && (
              <button type="button" onClick={primary.onClick} className={cx(DS.btn, 'bg-[var(--nv-white)] text-[var(--nerve-primary-ink)] hover:bg-[var(--nv-white-hover)]')}>
                {primary.label} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            )}
            {secondary && (
              <button type="button" onClick={secondary.onClick} className={cx(DS.btn, 'bg-transparent border border-[var(--nerve-on-primary-muted)] text-[var(--nerve-on-primary)] hover:bg-[var(--nerve-primary)]')}>
                {secondary.label}
              </button>
            )}
          </div>
        )}
      </div>
      {art && <div className="hidden @5xl:block absolute right-6 @7xl:right-10 top-1/2 -translate-y-1/2 opacity-90" aria-hidden="true">{art}</div>}
    </section>
  )
}

export function DotItem({ title, meta, trailing, onClick, className }: {
  title: ReactNode; meta?: ReactNode; trailing?: ReactNode; onClick?: () => void; className?: string
}) {
  return (
    <li
      onClick={onClick}
      className={cx('flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0', onClick && 'cursor-pointer', className)}
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className="w-2 h-2 rounded-full bg-[var(--nerve-primary)] shrink-0 mt-1.5" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-(--nv-ink) truncate">{title}</p>
          {meta && <p className="text-[12px] text-(--nv-sub) mt-0.5">{meta}</p>}
        </div>
      </div>
      {trailing && <span className="shrink-0">{trailing}</span>}
    </li>
  )
}
