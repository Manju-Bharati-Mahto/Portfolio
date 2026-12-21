"use client"
/** The branding team's shell as a Brand Ops Manager sees it: grey sidebar, white top bar, pages on a grey canvas. */
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Bell, ChevronsUpDown, LayoutDashboard, LogOut, Menu, Paintbrush, PanelLeftClose, User } from 'lucide-react'
import { Link, PlaceContext, useNavigate } from '../../../main/host'
import { Logo } from '../../../main/shell/Logo'
import ThemeModal, { ModeToggle } from '../../../main/shell/ThemeModal'
import { Badge, L, cx } from '../../../main/ui'
import { useOps } from '../store'
import { Avatar } from './Avatar'
import { BRANDOPS, HOME, ROLE, WORKSPACE, type Entry } from './menu'
import { NoticePanel, useNotices } from './Notices'
import SearchBox from './SearchBox'

const ACCOUNT = '/branding/account', NOTICES = '/branding/notifications'
const TITLES: Record<string, string> = { [ACCOUNT]: 'Account Settings', [NOTICES]: 'Notifications', ...Object.fromEntries(BRANDOPS) }
const TAP = '@max-3xl:!w-10 @max-3xl:!h-10'

function Sidebar({ onMove, signOut, toggleNotices, noticesOpen }: { onMove: () => void; signOut: () => void; toggleNotices: () => void; noticesOpen: boolean }) {
  const { pathname } = useContext(PlaceContext)
  const { full_name } = useOps(s => s.data.profile)
  const { unread } = useNotices()
  const go = useNavigate()
  const move = (to: string) => { onMove(); go(to) }
  const row = (on: boolean) => cx(L.nav, '@max-3xl:!h-11', on ? L.navOn : L.navOff)
  const item = ([path, label, Icon]: Entry) => (
    <button key={path} type="button" aria-current={pathname === path ? 'page' : undefined} className={row(pathname === path)} onClick={() => move(path)}>
      <Icon className={pathname === path ? L.navIconOn : L.navIcon} strokeWidth={1.75} /><span className="truncate">{label}</span>
    </button>
  )
  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-(--nv-border) bg-(--nv-raised) p-3">
      <div className="relative flex shrink-0 pb-0.5 pl-1 pt-1.5">
        <Logo className="w-[155px] @3xl:w-[175px]" />
        <button type="button" onClick={onMove} aria-label="Close menu" className={cx(L.iconGhost, TAP, 'absolute right-0 top-0 @3xl:hidden')}><PanelLeftClose className="h-4 w-4" strokeWidth={1.75} /></button>
      </div>
      <nav aria-label="Branding menu" className="scrollbar-none -mx-1 mt-2 flex-1 overflow-y-auto px-1 pb-2">
        <p className={L.navGroup}>Workspace</p>
        <div className="space-y-0.5">{WORKSPACE.map(item)}</div>
        <p className={L.navGroup}>BrandOps</p>
        <div className="space-y-0.5">{BRANDOPS.map(item)}</div>
        <p className={L.navGroup}>Other</p>
        <div className="space-y-0.5">
          <button type="button" onClick={toggleNotices} aria-expanded={noticesOpen} className={row(noticesOpen || pathname === NOTICES)}>
            <Bell className={noticesOpen || pathname === NOTICES ? L.navIconOn : L.navIcon} strokeWidth={1.75} /><span className="flex-1 truncate">Notifications</span>
            {unread.length > 0 && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-[5px] bg-(--nv-b45309) px-1 text-[11px] font-semibold tabular-nums text-white">{unread.length}</span>}
          </button>
          {item([ACCOUNT, 'Account', User])}
          <button type="button" onClick={signOut} className={row(false)}><LogOut className={L.navIcon} strokeWidth={1.75} /><span>Logout</span></button>
        </div>
      </nav>
      <div className="shrink-0 border-t border-(--nv-border) pt-3">
        <button type="button" onClick={() => move(ACCOUNT)} title={`${full_name} · ${ROLE}`} className="flex w-full items-center gap-2.5 rounded-[6px] border border-(--nv-border) bg-(--nv-surface) p-2 text-left hover:border-(--nv-faint)">
          <Avatar />
          <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-(--nv-ink)">{full_name}</span><span className="block truncate text-[11px] text-(--nv-sub)">{ROLE}</span></span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-(--nv-faint)" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  )
}

function AvatarMenu({ signOut }: { signOut: () => void }) {
  const { full_name, email } = useOps(s => s.data.profile)
  const [open, setOpen] = useState(false)
  const go = useNavigate()
  const row = 'flex w-full items-center gap-2.5 px-4 h-9 @max-3xl:h-11 text-left text-[13px] hover:bg-(--nv-canvas)'
  const pick = (run: () => void) => () => { setOpen(false); run() }
  return (
    <div className="relative ml-1 shrink-0" onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Your account" title={`${full_name} · ${ROLE}`} className="grid place-items-center rounded-full @max-3xl:h-10 @max-3xl:w-10"><Avatar /></button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 z-50 w-64 overflow-hidden rounded-[6px] border border-(--nv-border) bg-(--nv-surface) shadow-[0_12px_32px_-8px_rgba(16,24,40,0.2)] animate-scale-in">
          <div className="flex items-center gap-3 border-b border-(--nv-border) px-4 py-3"><Avatar /><div className="min-w-0"><p className="truncate text-[13px] font-semibold text-(--nv-ink)">{full_name}</p><p className="truncate text-[12px] text-(--nv-sub)">{email}</p></div></div>
          <div className="border-b border-(--nv-border) px-4 py-2"><Badge hue="blue">{ROLE}</Badge></div>
          <div className="py-1 text-(--nv-ink)">
            <button type="button" role="menuitem" onClick={pick(() => go(ACCOUNT))} className={row}><User className="h-4 w-4 shrink-0 text-(--nv-sub)" strokeWidth={1.75} /> My profile</button>
            <button type="button" role="menuitem" onClick={pick(() => go(HOME))} className={row}><LayoutDashboard className="h-4 w-4 shrink-0 text-(--nv-sub)" strokeWidth={1.75} /> My dashboard</button>
            <button type="button" role="menuitem" onClick={pick(signOut)} className={cx(row, '!text-(--nv-dc2626) hover:!bg-(--nv-fef2f2)')}><LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} /> Logout</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Layout({ signOut, children }: { signOut: () => void; children: ReactNode }) {
  const { pathname, root } = useContext(PlaceContext)
  const go = useNavigate()
  const [menu, setMenu] = useState(false)
  const [notices, setNotices] = useState(false)
  const [theme, setTheme] = useState(false)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    main.current?.scrollTo(0, 0)
  }, [pathname])
  const now = new Date()
  const toggleNotices = () => {
    // Narrow windows open a page, as the real app does on phones
    if ((root?.clientWidth ?? 0) < 768) { setMenu(false); go(NOTICES) } else setNotices(o => !o)
  }
  const side = <Sidebar signOut={signOut} onMove={() => { setMenu(false); setNotices(false) }} toggleNotices={toggleNotices} noticesOpen={notices} />
  const title = TITLES[pathname] ?? 'Dashboard'
  return (
    <>
      <div className="relative z-40 hidden h-full @3xl:flex">{side}</div>
      {menu && <div className="absolute inset-0 z-40 flex bg-black/30 nerve-overlay-in @3xl:hidden" onPointerDown={e => { if (e.target === e.currentTarget) setMenu(false) }} onKeyDown={e => { if (e.key === 'Escape') setMenu(false) }}>{side}</div>}
      {notices && (
        <div className="absolute inset-0 z-30 @max-3xl:hidden" onPointerDown={e => { if (e.target === e.currentTarget) setNotices(false) }} onKeyDown={e => { if (e.key === 'Escape') setNotices(false) }}>
          <div role="dialog" aria-label="Notifications" className="absolute inset-y-0 left-56 flex w-80 flex-col border-r border-(--nv-border) bg-(--nv-surface) shadow-[8px_0_24px_-12px_rgba(16,24,40,0.25)] nerve-overlay-in"><NoticePanel onClose={() => setNotices(false)} /></div>
        </div>
      )}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-(--nv-surface)">
        <header className="z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-(--nv-border) bg-(--nv-surface) px-4 @2xl:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu} className={cx(L.iconGhost, TAP, '-ml-2 shrink-0 @3xl:hidden')}><Menu className="h-5 w-5" strokeWidth={1.75} /></button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <Link to={HOME} className="cursor-pointer text-(--nv-sub) hover:text-(--nv-ink) @max-3xl:hidden">Workspace</Link>
              <span className="text-(--nv-line-strong) @max-3xl:hidden" aria-hidden="true">/</span>
              <span className="truncate font-medium text-(--nv-ink)" aria-current="page">{title}</span>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <span className="mr-2 inline-flex items-center gap-2 whitespace-nowrap text-[12px] text-(--nv-sub) @max-3xl:hidden" title={now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
              <span>{now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-(--nv-22c55e)" aria-hidden="true" />Workspace live</span>
            </span>
            <SearchBox />
            <ModeToggle className={TAP} />
            <button type="button" onClick={() => setTheme(true)} title="Appearance: colour mode and primary colour" aria-label="Appearance" className={cx(L.iconGhost, TAP)}><Paintbrush className="h-4 w-4" strokeWidth={1.75} /></button>
            <AvatarMenu signOut={signOut} />
          </div>
        </header>
        <main ref={main} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-(--nv-canvas) px-4 pb-8 pt-5 @2xl:px-6">
          <div key={pathname} className="nerve-page-in">{pathname === NOTICES ? <div className={cx(L.card, 'overflow-hidden')}><NoticePanel /></div> : children}</div>
        </main>
      </div>
      {theme && <ThemeModal onClose={() => setTheme(false)} />}
    </>
  )
}
