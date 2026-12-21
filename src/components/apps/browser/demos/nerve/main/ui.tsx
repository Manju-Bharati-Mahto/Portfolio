"use client"
import { createContext, useContext, type ComponentProps, type ReactNode, type ElementType } from 'react'
import { X } from 'lucide-react'
import { Overlay } from './host'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export const L = {
  font: 'font-[Inter,system-ui,sans-serif]',
  page: 'bg-(--nv-raised)',
  frame: 'bg-(--nv-surface) overflow-hidden',

  ink: 'text-(--nv-ink)',
  sub: 'text-(--nv-sub)',
  faint: 'text-(--nv-faint)',
  border: 'border-(--nv-border)',

  card: 'bg-(--nv-surface) border border-(--nv-border) rounded-[6px] transition-colors duration-150 hover:border-[var(--nerve-primary)]',
  cardPad: 'p-4',
  cardHead: 'flex items-center justify-between gap-3 px-4 py-3 border-b border-(--nv-border)',
  cardTitle: 'text-[14px] font-semibold text-(--nv-ink) tracking-[-0.005em] flex items-center gap-2',

  greeting: 'text-[24px] font-semibold text-(--nv-ink) tracking-[-0.01em] leading-tight',
  pageSub: 'text-[13px] text-(--nv-sub) mt-1',
  eyebrow: 'text-[11px] font-medium uppercase tracking-[0.06em] text-(--nv-sub)',
  figure: 'text-[28px] font-semibold text-(--nv-ink) tracking-[-0.02em] tabular-nums leading-none',
  body: 'text-[13px] text-(--nv-ink)',
  meta: 'text-[12px] text-(--nv-sub)',

  input: 'h-9 w-full bg-(--nv-surface) text-[13px] px-3 rounded-[6px] border border-(--nv-border) text-(--nv-ink) placeholder:text-(--nv-faint) focus:outline-hidden focus:border-(--nv-faint) focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors disabled:bg-(--nv-canvas) disabled:text-(--nv-faint)',
  select: 'h-9 w-full bg-(--nv-surface) text-[13px] pl-3 pr-8 rounded-[6px] border border-(--nv-border) text-(--nv-ink) appearance-none select-chevron focus:outline-hidden focus:border-(--nv-faint) focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors cursor-pointer disabled:bg-(--nv-canvas) disabled:text-(--nv-faint)',
  textarea: 'w-full bg-(--nv-surface) text-[13px] px-3 py-2 rounded-[6px] border border-(--nv-border) text-(--nv-ink) placeholder:text-(--nv-faint) focus:outline-hidden focus:border-(--nv-faint) focus:ring-2 focus:ring-(--nv-ink)/5 transition-colors resize-y',
  label: 'block text-[12px] font-medium text-(--nv-ink) mb-1.5',
  hint: 'text-[12px] text-(--nv-sub) mt-1.5',

  btn: 'inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed',
  btnPrimary: 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] hover:bg-[var(--nerve-primary-dark)]',
  btnSecondary: 'bg-(--nv-surface) border border-(--nv-border) text-(--nv-ink) hover:bg-(--nv-canvas)',
  btnGhost: 'text-(--nv-sub) hover:bg-(--nv-raised) hover:text-(--nv-ink)',
  btnDanger: 'bg-(--nv-surface) border border-(--nv-fecaca) text-(--nv-dc2626) hover:bg-(--nv-fef2f2)',
  btnSuccess: 'bg-(--nv-16a34a) text-white hover:bg-(--nv-15803d)',
  btnSm: '!h-8 !px-3 !text-[12px]',
  iconBtn: 'inline-flex items-center justify-center w-9 h-9 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-canvas) transition-colors cursor-pointer disabled:opacity-50',
  iconBtnSm: 'inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-canvas) transition-colors cursor-pointer disabled:opacity-50',
  iconGhost: 'inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-(--nv-sub) hover:text-(--nv-ink) hover:bg-(--nv-raised) transition-colors cursor-pointer',

  nav: 'w-full flex items-center gap-2.5 h-9 px-3 rounded-[6px] text-[13px] font-medium transition-colors text-left cursor-pointer',
  navOn: 'bg-(--nv-surface) text-(--nv-ink) border border-(--nv-border) shadow-[0_1px_2px_rgba(16,24,40,0.04)]',
  navOff: 'text-(--nv-body) hover:bg-(--nv-line) border border-transparent',
  navIcon: 'w-4 h-4 shrink-0 text-(--nv-sub)',
  navIconOn: 'w-4 h-4 shrink-0 text-(--nv-ink)',
  navGroup: 'text-[11px] font-medium uppercase tracking-[0.06em] text-(--nv-sub) px-3 mt-5 mb-2',

  table: 'w-full text-[13px]',
  thead: 'bg-(--nv-canvas)',
  th: 'text-left px-4 h-10 text-[12px] font-medium text-(--nv-sub) whitespace-nowrap',
  td: 'px-4 py-3 text-(--nv-ink) border-t border-(--nv-border) align-middle',
  trHover: 'hover:bg-(--nv-canvas) transition-colors',

  divider: 'border-t border-(--nv-border)',
  overlay: 'absolute inset-0 !m-0 bg-(--nv-ink)/30 z-50 flex items-start justify-center pt-16 @2xl:pt-24 px-4 overflow-y-auto nerve-overlay-in',
  dialog: 'w-full bg-(--nv-surface) rounded-[8px] border border-(--nv-border) shadow-[0_24px_48px_-12px_rgba(16,24,40,0.25)] mb-16 animate-scale-in',
} as const

export type Hue = 'blue' | 'green' | 'violet' | 'red' | 'amber' | 'cyan' | 'grey' | 'dark'
export const HUE: Record<Hue, { tile: string; icon: string; text: string; dot: string; badge: string }> = {
  blue:   { tile: 'bg-[var(--nerve-primary-soft)] border-[var(--nerve-primary-soft-border)]', icon: 'text-[var(--nerve-primary-text)]', text: 'text-[var(--nerve-primary-text)]', dot: 'bg-[var(--nerve-primary)]', badge: 'bg-[var(--nerve-primary-soft)] text-[var(--nerve-primary-text)] border-[var(--nerve-primary-soft-border)]' },
  green:  { tile: 'bg-(--nv-ecfdf5) border-(--nv-d1fae5)', icon: 'text-(--nv-10b981)', text: 'text-(--nv-16a34a)', dot: 'bg-(--nv-22c55e)', badge: 'bg-(--nv-ecfdf5) text-(--nv-047857) border-(--nv-d1fae5)' },
  violet: { tile: 'bg-(--nv-f5f3ff) border-(--nv-ede9fe)', icon: 'text-(--nv-8b5cf6)', text: 'text-(--nv-7c3aed)', dot: 'bg-(--nv-8b5cf6)', badge: 'bg-(--nv-f5f3ff) text-(--nv-6d28d9) border-(--nv-ede9fe)' },
  red:    { tile: 'bg-(--nv-fef2f2) border-(--nv-fee2e2)', icon: 'text-(--nv-ef4444)', text: 'text-(--nv-dc2626)', dot: 'bg-(--nv-ef4444)', badge: 'bg-(--nv-fef2f2) text-(--nv-b91c1c) border-(--nv-fee2e2)' },
  amber:  { tile: 'bg-(--nv-fffbeb) border-(--nv-fef3c7)', icon: 'text-(--nv-f59e0b)', text: 'text-(--nv-b45309)', dot: 'bg-(--nv-f59e0b)', badge: 'bg-(--nv-fffbeb) text-(--nv-b45309) border-(--nv-fef3c7)' },
  cyan:   { tile: 'bg-(--nv-ecfeff) border-(--nv-cffafe)', icon: 'text-(--nv-06b6d4)', text: 'text-(--nv-0e7490)', dot: 'bg-(--nv-06b6d4)', badge: 'bg-(--nv-ecfeff) text-(--nv-0e7490) border-(--nv-cffafe)' },
  grey:   { tile: 'bg-(--nv-canvas) border-(--nv-border)', icon: 'text-(--nv-sub)', text: 'text-(--nv-sub)', dot: 'bg-(--nv-faint)', badge: 'bg-(--nv-canvas) text-(--nv-body) border-(--nv-border)' },
  dark:   { tile: 'bg-[var(--nerve-primary)] border-[var(--nerve-primary)]', icon: 'text-[var(--nerve-on-primary)]',     text: 'text-(--nv-ink)', dot: 'bg-[var(--nerve-primary)]', badge: 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] border-[var(--nerve-primary)]' },
}

export function IconTile({ icon: Icon, hue = 'grey', size = 'md', className }: { icon: ElementType; hue?: Hue; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span className={cx('inline-flex items-center justify-center rounded-[6px] border shrink-0', size === 'sm' ? 'w-7 h-7' : 'w-8 h-8', HUE[hue].tile, className)}>
      <Icon className={cx(size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4', HUE[hue].icon)} strokeWidth={1.75} />
    </span>
  )
}

export function Badge({ hue = 'grey', children, className, dot }: { hue?: Hue; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 h-6 px-2 rounded-[5px] border text-[12px] font-medium whitespace-nowrap', HUE[hue].badge, className)}>
      {dot && <span className={cx('w-1.5 h-1.5 rounded-full', HUE[hue].dot)} />}
      {children}
    </span>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className, size = 'md' }: {
  value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[]; className?: string; size?: 'sm' | 'md'
}) {
  return (
    <div role="tablist" className={cx('inline-flex items-center gap-1', className)}>
      {options.map(o => {
        const on = o.id === value
        return (
          <button key={o.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(o.id)}
            className={cx(
              'rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap border',
              size === 'sm' ? 'h-8 px-3 text-[12px]' : 'h-9 px-3.5',
              on ? 'bg-[var(--nerve-primary)] text-[var(--nerve-on-primary)] border-[var(--nerve-primary)]' : 'bg-(--nv-surface) text-(--nv-body) border-(--nv-border) hover:bg-(--nv-canvas)',
            )}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Modal({ title, subtitle, onClose, children, footer, size = 'md', className }: {
  title?: ReactNode; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string
}) {
  const width = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size]
  return (
    <Overlay className={L.overlay} onClick={onClose} onClose={onClose}>
      <div className={cx(L.dialog, width, 'flex flex-col max-h-[calc(100cqh-6rem)]', className)} onClick={e => e.stopPropagation()}>
        {(title || subtitle) && (
          <div className="px-5 pt-5 pb-4 border-b border-(--nv-border)">
            {title && <h2 className="text-[16px] font-semibold text-(--nv-ink)">{title}</h2>}
            {subtitle && <p className={L.meta + ' mt-0.5'}>{subtitle}</p>}
          </div>
        )}
        <div className="relative px-5 py-4 overflow-y-auto min-h-0">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-(--nv-border) flex items-center justify-end gap-2 flex-wrap">{footer}</div>}
      </div>
    </Overlay>
  )
}

/* The two shadcn parts the admin pages use, without the library behind them. */

const DialogState = createContext<{ open: boolean; close: () => void }>({ open: false, close: () => {} })
export function Dialog({ open, onOpenChange, children }: { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }) {
  return <DialogState.Provider value={{ open, close: () => onOpenChange(false) }}>{children}</DialogState.Provider>
}
export function DialogContent({ className, children }: { className?: string; children: ReactNode }) {
  const { open, close } = useContext(DialogState)
  if (!open) return null
  return (
    <Overlay onClose={close} className="absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-4 nerve-overlay-in" onPointerDown={e => { if (e.target === e.currentTarget) close() }}>
      <div className={cx('relative grid w-full gap-4 border border-(--c-border) bg-(--c-background) shadow-lg @2xl:rounded-[12px] animate-scale-in', !/\bp-0\b/.test(className ?? '') && 'p-6', !/max-w-/.test(className ?? '') && 'max-w-lg', className)}>
        {children}
        <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 rounded-[8px] opacity-70 transition-opacity hover:opacity-100"><X className="h-4 w-4" /></button>
      </div>
    </Overlay>
  )
}
export const DialogHeader = ({ className, children }: { className?: string; children: ReactNode }) => <div className={cx('flex flex-col space-y-1.5 text-center @2xl:text-left', className)}>{children}</div>
export const DialogTitle = ({ className, children }: { className?: string; children: ReactNode }) => <h2 className={cx('text-lg font-semibold leading-none tracking-tight', className)}>{children}</h2>

const TabState = createContext<{ value: string; pick: (value: string) => void }>({ value: '', pick: () => {} })
export function Tabs({ value, onValueChange, className, children }: { value: string; onValueChange: (value: string) => void; className?: string; children: ReactNode }) {
  return <TabState.Provider value={{ value, pick: onValueChange }}><div className={className}>{children}</div></TabState.Provider>
}
export const TabsList = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div role="tablist" className={cx('inline-flex h-10 max-w-full items-center justify-start overflow-x-auto rounded-[10px] bg-(--c-muted) p-1 text-(--c-muted-foreground) scrollbar-none', className)}>{children}</div>
)
export function TabsTrigger({ value, className, ...rest }: ComponentProps<'button'> & { value: string }) {
  const { value: now, pick } = useContext(TabState)
  return (
    <button type="button" role="tab" aria-selected={now === value} onClick={() => pick(value)} {...rest}
      className={cx('inline-flex items-center justify-center whitespace-nowrap rounded-[8px] px-3 py-1.5 text-sm font-medium transition-all', now === value && 'bg-(--c-background) text-(--c-foreground) shadow-xs', className)} />
  )
}
export function TabsContent({ value, className, children }: { value: string; className?: string; children: ReactNode }) {
  return useContext(TabState).value === value ? <div role="tabpanel" className={cx('mt-2', className)}>{children}</div> : null
}
