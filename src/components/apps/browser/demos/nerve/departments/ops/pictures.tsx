"use client"
import { useState } from 'react'
import { X } from 'lucide-react'
import { PHOTO_ACCEPT, type Picture } from '@/lib/demos/nerve-dept-ops'
import { Overlay } from '../../main/host'

/** The file stays on the visitor's computer. Only this page can show it, until it is refreshed. */
export const readPictures = (files: File[]) => files.map(f => ({ src: URL.createObjectURL(f), name: f.name }))

export const PhotoInput = ({ label, onPick }: { label: string; onPick: (files: File[]) => void }) => (
  <input type="file" aria-label={label} accept={PHOTO_ACCEPT} multiple className="block w-full min-w-0 text-xs @max-3xl:min-h-10" onChange={e => onPick([...(e.target.files ?? [])])} />
)

/** A small picture that opens at full size inside the demo. */
export function Thumb({ picture, className }: { picture: Picture; className: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title={picture.name} className={`block overflow-hidden rounded-lg border border-(--c-border) ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a drawing or a file picked by the visitor, never from a server */}
        <img src={picture.src} alt={picture.name} className="h-full w-full object-cover" />
      </button>
      {open && (
        <Overlay onClose={() => setOpen(false)} onPointerDown={e => { if (e.target === e.currentTarget) setOpen(false) }} className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-black/75 p-4 nerve-overlay-in">
          <h2 className="max-w-full truncate text-sm text-white">{picture.name}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
          <img src={picture.src} alt="" className="min-h-0 w-[560px] max-w-full rounded-lg object-contain" />
          <button type="button" onClick={() => setOpen(false)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-white/15 px-4 text-sm text-white hover:bg-white/25"><X className="h-4 w-4" /> Close</button>
        </Overlay>
      )}
    </>
  )
}
