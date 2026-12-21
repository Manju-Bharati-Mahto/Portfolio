"use client"
import { Link } from '../host'
import { Laugh, Megaphone } from 'lucide-react'
import { OUTREACH_PORTALS, PORTAL_LABEL, useOutreachPortal, portalHome, useOutreachAccess } from '../portal'

const ICON = { outreach: Megaphone, meme: Laugh } as const

export default function PortalTabs() {
  const portal = useOutreachPortal()
  const { access } = useOutreachAccess()
  const tabs = OUTREACH_PORTALS.flatMap(p => {
    const to = portalHome(access, p)
    return to ? [{ p, to }] : []
  })
  if (tabs.length < 2) return null

  return (
    <nav aria-label="Outreach portals" className="mb-5 flex items-center gap-1 border-b border-(--c-border)">
      {tabs.map(({ p, to }) => {
        const Icon = ICON[p]
        const active = p === portal
        return (
          <Link key={p} to={to} aria-current={active ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              active ? 'border-orange-600 text-orange-700' : 'border-transparent text-(--c-muted-foreground) hover:text-(--c-foreground)'
            }`}>
            <Icon className="w-4 h-4" /> {PORTAL_LABEL[p]}
          </Link>
        )
      })}
    </nav>
  )
}
