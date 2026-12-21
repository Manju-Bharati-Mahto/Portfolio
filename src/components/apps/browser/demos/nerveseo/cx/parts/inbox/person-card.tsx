"use client";

import { Float } from "../../ui/float";
import Link from "../../shim/link";
import { ExternalLink } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useFloating } from "../../ui/floating";
import { NetworkIcon } from "../network-icon";
import { cn } from "@/lib/cn";

export type PersonLike = { urn: string; name: string; department?: string; notes?: string; tags?: string[]; photo_url?: string; profile_url?: string; context?: string[] };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export function PersonAvatar({ p, size = 24, badge = false }: { p: PersonLike; size?: number; badge?: boolean }) {
  const [broken, setBroken] = useState(false);
  // A typed web address would be fetched from outside, so only pictures held by the demo are drawn.
  const photo = p.photo_url && /^(data|blob):/.test(p.photo_url) && !broken ? p.photo_url : null;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- a picture held in memory
        <img src={photo} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-brand-soft font-semibold text-link" style={{ fontSize: Math.max(9, size * 0.38) }}>{initials(p.name)}</span>
      )}
      {badge && <NetworkIcon kind="linkedin" className="absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full p-[2px] ring-2 ring-[var(--surface)]" />}
    </span>
  );
}

export function PersonDetails({ p }: { p: PersonLike }) {
  return (
    <div className="flex gap-3">
      <PersonAvatar p={p} size={44} badge />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-1.5 text-[14px] font-semibold text-text">
          <span className="truncate">{p.name}</span>
          {p.profile_url && (
            <Link href={p.profile_url} className="shrink-0 text-link hover:underline" aria-label={`Open ${p.name} on LinkedIn`}><ExternalLink className="h-3.5 w-3.5" /></Link>
          )}
        </div>
        {p.department && <div className="text-[12.5px] font-medium text-text-2">{p.department}</div>}
        {!!p.tags?.length && <div className="flex flex-wrap gap-1">{p.tags.map((t) => <span key={t} className="rounded-full bg-brand-soft px-1.5 py-px text-[12px] font-medium text-link">{t}</span>)}</div>}
        {p.notes && <p className="text-[13px] leading-snug text-text-2">{p.notes}</p>}
        {p.context?.map((c) => <p key={c} className="line-clamp-2 text-[12.5px] leading-snug text-text-3">{c}</p>)}
        {!p.photo_url && !p.profile_url && <p className="text-[12px] text-text-3">Add a photo or profile link in Settings → LinkedIn People to check it’s the right person.</p>}
      </div>
    </div>
  );
}

export function PersonHover({ p, children, className, side = "top" }: { p: PersonLike; children: ReactNode; className?: string; side?: "top" | "right" }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  useFloating(open, anchor, card, { prefer: side === "top" ? "above" : "below", maxHeight: 380 });
  return (
    <span ref={anchor} className={cn("relative inline-flex", className)}
      onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false); }}>
      {children}
      {open && (
        <Float as="span" ref={card} role="tooltip" className="pointer-events-none w-72 overflow-y-auto rounded-md border border-border bg-surface p-3 text-left text-text shadow-card">
          <PersonDetails p={p} />
        </Float>
      )}
    </span>
  );
}
