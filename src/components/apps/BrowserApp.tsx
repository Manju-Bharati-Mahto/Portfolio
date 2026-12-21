"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon, Ring } from "@/components/os/Icons";
import { demoUrl, demos, type DemoId } from "@/config/demos";
import { portfolio, type Project } from "@/config/portfolio.data";
import { browse, visit } from "@/lib/actions";
import { HOME, destination, pageFor, pretty, type Page } from "@/lib/browser";
import { ENGINE } from "@/lib/search";
import { addressOf, useBrowser, type Tab } from "@/store/useBrowser";
import { demoApps } from "./browser/demos";
import { HomePage, openProject } from "./browser/HomePage";
import { SearchPage } from "./browser/SearchPage";

const hostOf = (url: string) => (url ? new URL(url).hostname : "");
/** The project a page belongs to, if any. */
function projectFor(page: Page): Project | undefined {
  if (page.kind === "demo") return portfolio.projects.find((p) => p.demo === page.demo);
  return page.kind === "site" || page.kind === "outside" ? portfolio.projects.find((p) => hostOf(p.liveUrl) === page.host) : undefined;
}
const titleOf = (page: Page) =>
  page.kind === "home" ? "Home" : page.kind === "search" ? `${page.q} - ${ENGINE.name}` : page.kind === "error" ? "Page not found" : page.kind === "demo" ? `${demos[page.demo].name} demo` : projectFor(page)?.name ?? page.host;

/** The real address behind a page: what "Open on my device" opens. Demos have one only if the project is public. */
function deviceLink(page: Page): { label: string; url: string } | null {
  if (page.kind === "site" || page.kind === "outside") return { label: titleOf(page), url: page.url };
  if (page.kind !== "demo") return null;
  const p = projectFor(page);
  const url = p?.liveUrl || p?.links?.[0]?.url;
  return p && url ? { label: p.name, url } : null;
}

const Arrow = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

/* ── Pages the browser draws itself ────────────────────────────────────── */

const Sheet = ({ children }: { children: ReactNode }) => <div className="scroll h-full bg-white px-[clamp(16px,6%,64px)] py-8 text-[13px] leading-relaxed max-md:text-[15px]">{children}</div>;

function OutsidePage({ page }: { page: Extract<Page, { kind: "outside" }> }) {
  const p = projectFor(page);
  return (
    <Sheet>
      <h1 className="text-[20px] font-light text-heading">{page.host} can&apos;t be shown inside another page</h1>
      <p className="mt-2 max-w-[62ch] text-[#444]">For safety, this site only opens in a browser of its own. You can open it on your device instead.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn btn-default" onClick={() => visit(page.host, page.url)}>Open on my device</button>
        {p?.demo && <button className="btn" onClick={() => browse(demoUrl(p.demo!))}>Try the {p.name} demo here</button>}
      </div>
    </Sheet>
  );
}

const ErrorPage = ({ text }: { text: string }) => (
  <Sheet>
    <h1 className="text-[20px] font-light text-heading">This page can&apos;t be displayed</h1>
    <p className="mt-2 max-w-[62ch] break-words text-[#444]">&quot;{text.slice(0, 120)}&quot; isn&apos;t an address this browser can open. Check the spelling, or go back to the projects.</p>
    <button className="btn btn-default mt-5" onClick={() => browse(HOME)}>Show projects</button>
  </Sheet>
);

function SitePage({ page }: { page: Extract<Page, { kind: "site" }> }) {
  const [loading, setLoading] = useState(true);
  return (
    <div className="relative h-full bg-white">
      {loading && <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-[#444]"><Ring size={34} />{page.host === "web.archive.org" && <p>Fetching an old copy. This can take half a minute.</p>}</div>}
      {/* Scripts may run, but the framed site cannot take over this page: top-level navigation is not allowed. */}
      <iframe
        src={page.url}
        title={titleOf(page)}
        className="relative h-full w-full border-0"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setLoading(false)}
      />
    </div>
  );
}

function DemoPage({ tab, demo, path }: { tab: Tab; demo: DemoId; path: string }) {
  const App = demoApps[demo];
  return (
    <Suspense fallback={<div className="grid h-full place-items-center"><Ring size={34} /></div>}>
      <App path={path} go={(to, replace) => useBrowser.getState().go(tab.id, demoUrl(demo, to), replace)} />
    </Suspense>
  );
}

function PageView({ tab }: { tab: Tab }) {
  const page = pageFor(addressOf(tab), window.location.host);
  const go = (to: string) => useBrowser.getState().go(tab.id, to);
  if (page.kind === "home") return <HomePage go={go} />;
  if (page.kind === "search") return <SearchPage key={addressOf(tab)} query={page} go={go} />;
  if (page.kind === "demo") return <DemoPage tab={tab} demo={page.demo} path={page.path} />;
  if (page.kind === "outside") return <OutsidePage page={page} />;
  if (page.kind === "site") return <SitePage key={page.url} page={page} />;
  return <ErrorPage text={page.text} />;
}

/* ── The window ────────────────────────────────────────────────────────── */

function AddressBar({ tab, page }: { tab: Tab; page: Page }) {
  const address = addressOf(tab);
  const [typed, setTyped] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    useBrowser.getState().go(tab.id, destination(typed ?? pretty(address)));
    setTyped(null);
    input.current?.blur();
  };
  return (
    <form role="search" className="flex h-[26px] min-w-0 flex-1 items-center gap-1.5 border border-[#8fa3bb] bg-white pl-1.5 focus-within:border-[#3d7bad] max-md:h-10" onSubmit={submit}>
      <Icon name={page.kind === "demo" ? "project" : "browser"} size={16} className="shrink-0" />
      <input
        ref={input}
        type="text"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Address"
        placeholder="Search, or type a project name or address"
        className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none max-md:text-[16px]"
        value={typed ?? pretty(address)}
        onChange={(e) => setTyped(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={() => setTyped(null)}
        onKeyDown={(e) => e.key === "Escape" && (setTyped(null), e.currentTarget.blur())}
      />
      <button type="button" aria-label="Refresh" title="Refresh" className="grid h-full w-7 shrink-0 place-items-center text-[#2c6ea6] hover:bg-[#e3eefb] max-md:w-10" onClick={() => useBrowser.getState().reload(tab.id)}>
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.500-3.600M13 1.500v3.500H9.500" /></svg>
      </button>
    </form>
  );
}

const House = () => <svg viewBox="0 0 16 16" className="size-3.5 max-md:size-4" aria-hidden="true"><path d="M8 1.500L1 8h2v6.500h3.600V10h2.800v4.500H13V8h2z" fill="#e9b949" stroke="#8a6410" strokeLinejoin="round" /></svg>;

/** The pinned sites: only this portfolio's projects. A phone needs the room, so there they show on the home and search pages only. */
function FavoritesBar({ tab, page }: { tab: Tab; page: Page }) {
  const here = projectFor(page)?.id;
  const look = "flex h-[22px] shrink-0 items-center gap-1 rounded-[2px] border border-transparent px-1.5 hover:border-[#a9c3e0] hover:bg-white/70 aria-[current]:border-[#a9c3e0] aria-[current]:bg-white max-md:h-9 max-md:px-2.5";
  return (
    <nav aria-label="Favorites" className={`${page.kind === "home" || page.kind === "search" ? "" : "max-md:hidden"} flex shrink-0 items-center gap-0.5 overflow-x-auto bg-[#d9e6f5] px-2 pb-1 [scrollbar-width:none]`}>
      <button className={look} aria-current={page.kind === "home" ? "page" : undefined} onClick={() => useBrowser.getState().go(tab.id, HOME)}>
        <House />Home
      </button>
      <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-[#a9bcd3]" />
      {portfolio.projects.map((p) => (
        <button key={p.id} className={look} title={p.tagline} aria-current={p.id === here ? "page" : undefined} onClick={() => openProject(p.id)}>
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true"><path d="M8 1l2.100 4.700 5 .5-3.800 3.400 1.100 5L8 12l-4.400 2.600 1.100-5L.9 6.200l5-.5z" fill="#ffd45a" stroke="#b07d12" strokeLinejoin="round" /></svg>{p.name}
        </button>
      ))}
    </nav>
  );
}

export default function BrowserApp() {
  const tabs = useBrowser((s) => s.tabs);
  const active = useBrowser((s) => s.active);
  const { move, select, close, openTab } = useBrowser.getState();
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  const page = pageFor(addressOf(tab), window.location.host);
  const link = deviceLink(page);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    strip.current?.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <div className="flex h-full flex-col bg-[#f0f5fb]">
      <div className="flex shrink-0 items-center gap-1.5 bg-[linear-gradient(#f4f8fd,#d9e6f5)] px-2 py-1.5">
        <button className="nav-orb shrink-0 max-md:!size-9" aria-label="Back" title="Back" disabled={tab.at === 0} onClick={() => move(tab.id, -1)}><Arrow d="M8 3L3 8l5 5M3.500 8H13" /></button>
        <button className="nav-orb shrink-0 max-md:hidden" aria-label="Forward" title="Forward" disabled={tab.at === tab.stops.length - 1} onClick={() => move(tab.id, 1)}><Arrow d="M8 3l5 5-5 5M12.500 8H3" /></button>
        <AddressBar key={`${tab.id}-${addressOf(tab)}`} tab={tab} page={page} />
        {link && (
          <button className="btn shrink-0 max-md:min-h-10" title={page.kind === "demo" ? "Opens the real site. The demo login won't work there." : "Opens this page in your own browser"} onClick={() => visit(link.label, link.url)}>
            <svg viewBox="0 0 14 14" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.700" aria-hidden="true"><path d="M6 2H2v10h10V8M8 2h4v4M12 2L6.500 7.500" /></svg>
            <span className="max-md:sr-only">{page.kind === "demo" ? "Open the real one on my device" : "Open on my device"}</span>
          </button>
        )}
      </div>
      <FavoritesBar tab={tab} page={page} />

      <div className="flex shrink-0 items-end gap-0.5 border-b border-[#a0afc3] bg-[linear-gradient(#d9e6f5,#c8d8ea)] px-2">
        {page.kind !== "home" && page.kind !== "search" && <button aria-label="Home" title="Home" className="mb-[3px] grid h-8 w-10 shrink-0 place-items-center rounded-[2px] border border-[#a0afc3] bg-[linear-gradient(#eef4fb,#d3e0ef)] md:hidden" onClick={() => useBrowser.getState().go(tab.id, HOME)}><House /></button>}
        <div ref={strip} role="tablist" aria-label="Tabs" className="flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {tabs.map((t) => {
            const on = t.id === tab.id;
            const name = titleOf(pageFor(addressOf(t), window.location.host));
            return (
              <div key={t.id} className={`-mb-px flex h-[25px] w-[168px] shrink-0 items-center rounded-t-[3px] border border-[#a0afc3] max-md:h-9 ${on ? "border-b-white bg-white" : "bg-[linear-gradient(#eef4fb,#d3e0ef)]"}`}>
                <button role="tab" aria-selected={on} className="flex h-full min-w-0 flex-1 items-center gap-1.5 pl-2 text-left" onClick={() => select(t.id)}><Icon name="browser" size={14} className="shrink-0" /><span className="truncate">{name}</span></button>
                <button aria-label={`Close ${name}`} className="mr-1 grid size-[18px] shrink-0 place-items-center rounded-[2px] text-[#444] hover:bg-[#d4452b] hover:text-white max-md:size-8" onClick={() => close(t.id)}><svg width="8" height="8" stroke="currentColor" strokeWidth="1.600" aria-hidden="true"><path d="M1 1l6 6M7 1L1 7" /></svg></button>
              </div>
            );
          })}
        </div>
        <button aria-label="New tab" title="New tab" className="mb-[3px] grid h-[19px] w-7 shrink-0 place-items-center rounded-[2px] border border-[#a0afc3] bg-[linear-gradient(#eef4fb,#d3e0ef)] hover:bg-white max-md:h-8 max-md:w-10" onClick={() => openTab(HOME)}><svg width="9" height="9" stroke="currentColor" strokeWidth="1.600" aria-hidden="true"><path d="M4.500 1v7M1 4.500h7" /></svg></button>
      </div>

      {/* Every tab stays loaded, so switching back finds it as it was left. */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {tabs.map((t) => (
          <div key={`${t.id}-${t.loads}`} role="tabpanel" aria-label={titleOf(pageFor(addressOf(t), window.location.host))} className={`absolute inset-0 ${t.id === tab.id ? "" : "hidden"}`}>
            <PageView tab={t} />
          </div>
        ))}
      </div>
    </div>
  );
}
