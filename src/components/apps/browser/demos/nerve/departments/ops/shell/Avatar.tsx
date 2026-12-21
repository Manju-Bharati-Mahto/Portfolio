"use client"
import { useOps } from '../store'
import { cx } from '../../../main/ui'

export function Avatar({ className }: { className?: string }) {
  const { full_name, photo } = useOps(s => s.data.profile)
  const box = cx('shrink-0 rounded-full', className ?? 'w-7 h-7 text-[11px]')
  // eslint-disable-next-line @next/next/no-img-element -- a file the visitor picked, held in this page only
  if (photo) return <img src={photo} alt="" className={cx(box, 'object-cover border border-(--nv-border)')} />
  return <span aria-hidden="true" className={cx(box, 'flex items-center justify-center bg-(--nerve-primary) font-semibold text-(--nerve-on-primary)')}>{full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}</span>
}
