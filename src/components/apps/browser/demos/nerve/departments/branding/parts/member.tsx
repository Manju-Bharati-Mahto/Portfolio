"use client";
/* eslint-disable @next/next/no-img-element -- pictures drawn in the page or picked by the visitor, held in memory */
/** The parts the member's own dashboard is made of. */
import { useEffect, useState, type ElementType, type ReactNode } from "react";
import { ArrowUpDown, Calendar, Check, ChevronDown, MoreVertical, Search } from "lucide-react";
import { cx, HUE, IconTile, L, type Hue } from "../../../main/ui";

export { Badge, cx, HUE, IconTile, L, Modal, Segmented } from "../../../main/ui";
export type { Hue } from "../../../main/ui";

export function hueForStatus(status?: string | null): Hue {
  switch ((status ?? '').toLowerCase()) {
    case 'approved': case 'completed': case 'submitted': case 'finished': case 'published': case 'delivered': case 'done': case 'success': return 'green'
    case 'pending': case 'running': case 'in_progress': case 'in-progress': case 'in progress': case 'draft': case 'paused': return 'amber'
    case 'rejected': case 'overdue': case 'cancelled': case 'canceled': case 'failed': case 'missing': case 'blocked': return 'red'
    case 'review': case 'in review': case 'idle': case 'open': return 'blue'
    default: return 'grey'
  }
}
export const CHART2 = {
  bar: 'var(--nv-line)',
  barHover: 'var(--nv-line-strong)',
  highlight: 'var(--nerve-primary)',
  guide: 'var(--nv-faint)',
  grid: 'var(--nv-raised)',
  tick: 'var(--nv-sub)',
  up: '#22C55E',
  down: '#EF4444',
  upFill: 'rgba(34,197,94,0.10)',
  downFill: 'rgba(239,68,68,0.10)',
  ramp: ['var(--nerve-primary)', '#374151', 'var(--nv-sub)', 'var(--nv-faint)', 'var(--nv-line-strong)', 'var(--nv-line)'],
  series: ['var(--nerve-primary)', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#84CC16'],
} as const
export function StatusText({ icon: Icon, hue = 'grey', children, className }: { icon: ElementType; hue?: Hue; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[13px] text-(--nv-ink) whitespace-nowrap', className)}>
      <Icon className={cx('w-4 h-4', HUE[hue].icon)} strokeWidth={1.75} /> {children}
    </span>
  )
}
export function PriorityBars({ level, label, className }: { level: 'high' | 'medium' | 'low'; label?: string; className?: string }) {
  const n = level === 'high' ? 3 : level === 'medium' ? 2 : 1
  const color = level === 'high' ? 'bg-(--nv-ef4444)' : level === 'medium' ? 'bg-(--nv-f59e0b)' : 'bg-(--nv-22c55e)'
  return (
    <span className={cx('inline-flex items-center gap-2 text-[13px] text-(--nv-ink)', className)}>
      <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
        {[1, 2, 3].map(i => <span key={i} className={cx('w-[3px] rounded-[3px]', i <= n ? color : 'bg-(--nv-line)')} style={{ height: `${4 + i * 3}px` }} />)}
      </span>
      {label ?? (level[0].toUpperCase() + level.slice(1))}
    </span>
  )
}
export function Delta({ value, suffix = 'vs last period', className, unit = '%' }: { value: number; suffix?: string; className?: string; unit?: string }) {
  const up = value >= 0
  return (
    <span className={cx('inline-flex items-baseline gap-1 text-[12px]', className)}>
      <span className={cx('font-medium', up ? 'text-(--nv-16a34a)' : 'text-(--nv-dc2626)')}>{up ? '+' : ''}{Number.isInteger(value) ? value : value.toFixed(1)}{unit}</span>
      <span className="text-(--nv-sub)">{suffix}</span>
    </span>
  )
}
export function Sparkline({ data, width = 96, height = 36, tone, className }: { data: number[]; width?: number; height?: number; tone?: 'up' | 'down'; className?: string }) {
  if (data.length < 2) return <span className={cx('inline-block', className)} style={{ width, height }} />
  const max = Math.max(...data), min = Math.min(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [ (i / (data.length - 1)) * (width - 2) + 1, height - 3 - ((v - min) / span) * (height - 6) ] as const)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const area = `${d} L${pts[pts.length - 1][0].toFixed(1)},${height} L${pts[0][0].toFixed(1)},${height} Z`
  const dir = tone ?? (data[data.length - 1] >= data[0] ? 'up' : 'down')
  const stroke = dir === 'up' ? CHART2.up : CHART2.down
  const fill = dir === 'up' ? CHART2.upFill : CHART2.downFill
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cx('shrink-0', className)} aria-hidden="true">
      <path d={area} fill={fill} />
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
export function StatCard({ title, icon: Icon, value, delta, deltaSuffix, spark, sub, onClick, className }: {
  title: string; icon?: ElementType; value: ReactNode
  delta?: number; deltaSuffix?: string; spark?: number[]; sub?: ReactNode
  onClick?: () => void; className?: string
}) {
  return (
    <div onClick={onClick} className={cx(L.card, 'flex flex-col', onClick && 'cursor-pointer', className)}>
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
        <p className="text-[14px] font-semibold text-(--nv-ink)">{title}</p>
        {Icon && <Icon className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} />}
      </div>
      <div className="flex items-end justify-between gap-3 px-4 pb-4 mt-auto">
        <div className="min-w-0">
          <p className={L.figure}>{value}</p>
          <div className="mt-2 min-h-[16px]">
            {delta !== undefined ? <Delta value={delta} suffix={deltaSuffix} /> : sub ? <p className={L.meta}>{sub}</p> : null}
          </div>
        </div>
        {spark && spark.length > 1 && <Sparkline data={spark} />}
      </div>
    </div>
  )
}
export function DropdownPill<T extends string>({ value, onChange, options, icon: Icon = Calendar, className, align = 'right' }: {
  value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[]; icon?: ElementType | null; className?: string; align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('[data-dd]')) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const current = options.find(o => o.id === value)
  return (
    <div className={cx('relative', className)} data-dd="">
      <button type="button" onClick={() => setOpen(o => !o)} aria-haspopup="listbox" aria-expanded={open}
        className={cx(L.btn, L.btnSecondary, 'gap-2')}>
        {Icon && <Icon className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} />}
        <span>{current?.label}</span>
        <ChevronDown className="w-3.5 h-3.5 text-(--nv-sub)" />
      </button>
      {open && (
        <div role="listbox" className={cx('absolute top-10 w-44 bg-(--nv-surface) rounded-[6px] border border-(--nv-border) shadow-[0_8px_24px_-8px_rgba(16,24,40,0.2)] z-40 py-1 animate-scale-in', align === 'right' ? 'right-0' : 'left-0')}>
          {options.map(o => (
            <button key={o.id} type="button" role="option" aria-selected={o.id === value} onClick={() => { onChange(o.id); setOpen(false) }}
              className="w-full flex items-center justify-between gap-2 px-3 h-9 text-[13px] text-(--nv-ink) hover:bg-(--nv-canvas) text-left cursor-pointer">
              {o.label}{o.id === value && <Check className="w-3.5 h-3.5 text-(--nv-sub)" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
export function Kebab({ items, className, size = 'md' }: { items: { label: ReactNode; onClick: () => void; danger?: boolean }[]; className?: string; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('[data-kebab]')) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  return (
    <div className={cx('relative', className)} data-kebab="">
      <button type="button" onClick={() => setOpen(o => !o)} aria-label="More" className={size === 'sm' ? L.iconBtnSm : L.iconBtn}>
        <MoreVertical className="w-4 h-4" strokeWidth={1.75} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 w-44 bg-(--nv-surface) rounded-[6px] border border-(--nv-border) shadow-[0_8px_24px_-8px_rgba(16,24,40,0.2)] z-40 py-1 animate-scale-in">
          {items.map((it, i) => (
            <button key={i} type="button" role="menuitem" onClick={() => { setOpen(false); it.onClick() }}
              className={cx('w-full px-3 h-9 text-[13px] text-left hover:bg-(--nv-canvas) cursor-pointer', it.danger ? 'text-(--nv-dc2626)' : 'text-(--nv-ink)')}>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
export function SearchField({ value, onChange, placeholder = 'Search', hint, className, onFocus, readOnly }: {
  value?: string; onChange?: (v: string) => void; placeholder?: string; hint?: string; className?: string; onFocus?: () => void; readOnly?: boolean
}) {
  return (
    <div className={cx('relative', className)}>
      <Search className="w-4 h-4 text-(--nv-sub) absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
      <input value={value ?? ''} onChange={e => onChange?.(e.target.value)} onFocus={onFocus} readOnly={readOnly} placeholder={placeholder}
        className={cx(L.input, '!pl-9', hint && '!pr-12', readOnly && 'cursor-pointer')} />
      {hint && <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-(--nv-sub) bg-(--nv-raised) border border-(--nv-border) rounded-[5px] px-1.5 py-0.5">{hint}</kbd>}
    </div>
  )
}
export function Card({ title, icon: Icon, action, children, className, bodyClassName, padded = true }: {
  title?: ReactNode; icon?: ElementType; action?: ReactNode; children?: ReactNode; className?: string; bodyClassName?: string; padded?: boolean
}) {
  return (
    <div className={cx(L.card, 'flex flex-col min-w-0', className)}>
      {(title || action) && (
        <div className={L.cardHead}>
          <h3 className={L.cardTitle}>{Icon && <Icon className="w-4 h-4 text-(--nv-sub)" strokeWidth={1.75} />}{title}</h3>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </div>
      )}
      {children !== undefined && <div className={cx(padded && L.cardPad, 'min-w-0', bodyClassName)}>{children}</div>}
    </div>
  )
}
export function ActivityItem({ icon, hue = 'blue', title, meta, time, onClick, className }: {
  icon: ElementType; hue?: Hue; title: ReactNode; meta?: ReactNode; time?: ReactNode; onClick?: () => void; className?: string
}) {
  const Tag: 'button' | 'div' = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className={cx('w-full flex items-start gap-3 py-3 text-left', onClick && 'cursor-pointer hover:bg-(--nv-canvas) -mx-2 px-2 rounded-[6px] transition-colors', className)}>
      <IconTile icon={icon} hue={hue} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13px] font-semibold text-(--nv-ink) truncate">{title}</p>
          {time && <span className="text-[12px] text-(--nv-sub) shrink-0">{time}</span>}
        </div>
        {meta && <p className="text-[12px] text-(--nv-sub) mt-0.5 truncate">{meta}</p>}
      </div>
    </Tag>
  )
}
export function Avatar({ url, name, email, size = 'md', className }: { url?: string | null; name?: string | null; email?: string | null; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const dims = { xs: 'w-5 h-5 text-[9px]', sm: 'w-7 h-7 text-[11px]', md: 'w-8 h-8 text-[12px]', lg: 'w-10 h-10 text-[14px]', xl: 'w-14 h-14 text-[18px]' }[size]
  const initials = (name?.trim() || email || 'U').split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase()
  return url
    ? <img src={url} alt={name || 'avatar'} className={cx(dims, 'rounded-full object-cover shrink-0 border border-(--nv-border)', className)} />
    : <span className={cx(dims, 'rounded-full bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] font-semibold grid place-items-center shrink-0', className)} aria-hidden="true">{initials}</span>
}
export function Th({ children, sortable, className, align = 'left' }: { children: ReactNode; sortable?: boolean; className?: string; align?: 'left' | 'right' | 'center' }) {
  return (
    <th className={cx(L.th, align === 'right' && 'text-right', align === 'center' && 'text-center', className)}>
      <span className="inline-flex items-center gap-1.5">{children}{sortable && <ArrowUpDown className="w-3 h-3 text-(--nv-faint)" />}</span>
    </th>
  )
}
export function Checkbox({ checked, onChange, ariaLabel }: { checked: boolean; onChange: (v: boolean) => void; ariaLabel?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={ariaLabel} onClick={() => onChange(!checked)}
      className={cx('w-4 h-4 rounded-[5px] border grid place-items-center transition-colors cursor-pointer', checked ? 'bg-[var(--nerve-primary)] border-[var(--nerve-primary)] text-white' : 'bg-(--nv-surface) border-(--nv-border) hover:border-(--nv-faint)')}>
      {checked && <Check className="w-3 h-3" strokeWidth={3} />}
    </button>
  )
}
export function EmptyState({ icon: Icon, title, body, action, className, compact }: { icon?: ElementType; title: ReactNode; body?: ReactNode; action?: ReactNode; className?: string; compact?: boolean }) {
  return (
    <div className={cx('flex flex-col items-center justify-center text-center', compact ? 'py-6' : 'py-12', className)}>
      {Icon && <IconTile icon={Icon} hue="grey" className="mb-3" />}
      <p className="text-[13px] font-semibold text-(--nv-ink)">{title}</p>
      {body && <p className="text-[12px] text-(--nv-sub) mt-1 max-w-sm">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
export function Meter({ value, max = 100, hue = 'dark', className, label }: { value: number; max?: number; hue?: Hue; className?: string; label?: ReactNode }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0
  return (
    <div className={className}>
      <div className="h-1.5 rounded-full bg-(--nv-raised) overflow-hidden"><div className={cx('h-full rounded-full transition-[width] duration-500', HUE[hue].dot)} style={{ width: `${pct}%` }} /></div>
      {label && <p className={cx(L.meta, 'mt-1.5')}>{label}</p>}
    </div>
  )
}
export function Spinner({ className }: { className?: string }) {
  return <span className={cx('inline-block w-4 h-4 rounded-full border-2 border-(--nv-border) border-t-[var(--nerve-primary)] animate-spin', className)} aria-label="Loading" />
}
export function evenTicks(max: number): number[] {
  const steps = [1, 2, 3, 5, 10, 15, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000]
  const top = Math.max(max, 1)
  const step = steps.find(st => top / st <= 5) ?? Math.ceil(top / 5)
  const ceiling = Math.ceil(top / step) * step
  return Array.from({ length: Math.round(ceiling / step) + 1 }, (_, i) => i * step)
}
export function ChartTip({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] text-[12px] font-medium rounded-[5px] px-2.5 py-1 shadow-md whitespace-nowrap">
      {label} : {value}
    </div>
  )
}
