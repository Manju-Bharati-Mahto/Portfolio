"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Ring } from "@/components/os/Icons";
import { factAbout, isAdult, searchImages, searchMine, searchUrl, searchWeb, suggest, type Mine, type Query, type Result, type Run, type SearchTab } from "@/lib/search";
import { useWindowStore } from "@/store/useWindowStore";
import { openProject } from "./HomePage";
import { SearchBox, Wordmark } from "./SearchBox";

interface Props {
  query: Query;
  go: (address: string) => void;
}
type Load<T> = { state: "loading" } | { state: "failed" } | { state: "done"; data: T };

/** Loads once when it appears. `load` is fixed for the life of the page: every new search gets a new page. */
function useLoad<T>(load: () => Promise<T>) {
  const [answer, setAnswer] = useState<Load<T>>({ state: "loading" });
  const [tries, setTries] = useState(0);
  const [first] = useState(() => load);
  useEffect(() => {
    let current = true;
    first().then((data) => current && setAnswer({ state: "done", data }), () => current && setAnswer({ state: "failed" }));
    return () => {
      current = false;
    };
  }, [first, tries]);
  const again = () => {
    setAnswer({ state: "loading" });
    setTries((n) => n + 1);
  };
  return { answer, again };
}

const LINK = "text-[#1a0dab] underline visited:text-[#609]";
const Runs = ({ runs }: { runs: Run[] }) => runs.map((r, i) => (r.bold ? <b key={i}>{r.text}</b> : r.text));
/** The address as people read it. Some sites have addresses that cannot be decoded; those are shown as they are. */
function short(url: string) {
  let text = url;
  try {
    text = decodeURI(url);
  } catch {}
  return text.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/** A real link, so it can be copied or opened elsewhere, that a plain click opens in this browser. */
function Inside({ url, go, children, className = LINK, label }: { url: string; go: Props["go"]; children: ReactNode; className?: string; label?: string }) {
  const open = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(url);
  };
  return <a href={url} aria-label={label} className={className} onClick={open}>{children}</a>;
}

function WebResult({ r, go }: { r: Result; go: Props["go"] }) {
  return (
    <li>
      <h3 className="text-[16px] leading-snug max-md:text-[18px]">
        {r.inside ? <Inside url={r.url} go={go}><Runs runs={r.title} /></Inside> : <a href={r.url} target="_blank" rel="noopener noreferrer" className={LINK} title="Opens in a new tab on your device"><Runs runs={r.title} /></a>}
      </h3>
      <p className="line-clamp-3 break-words text-[#222]"><Runs runs={r.text} /></p>
      <p className="flex items-baseline gap-1.5 text-[#0b6b2f]">
        <span className="truncate">{short(r.url)}</span>
        {!r.inside && <span className="shrink-0 text-[#555]">- <Inside url={`https://web.archive.org/web/2012/${r.url}`} go={go} className="text-[#3a5fa0] hover:underline" label={`See an old copy of ${short(r.url)}`}>Old copy</Inside></span>}
      </p>
    </li>
  );
}

function openMine(m: Mine) {
  if (m.project) openProject(m.project);
  else if (m.app) useWindowStore.getState().open(m.app);
}
const MineList = ({ list }: { list: Mine[] }) => (
  <ul className="space-y-3">
    {list.map((m) => (
      <li key={`${m.title} ${m.line}`}>
        <h3 className="text-[16px] leading-snug max-md:text-[18px]"><button className={`${LINK} text-left`} onClick={() => openMine(m)}>{m.title}</button></h3>
        <p className="line-clamp-2 text-[#222]">{m.line}</p>
      </li>
    ))}
  </ul>
);

const Waiting = () => <p role="status" className="flex items-center gap-2.5 py-6 text-[#444]"><Ring size={22} />Searching...</p>;
const Failed = ({ again }: { again: () => void }) => (
  <div role="alert" className="py-4"><p>The search didn&apos;t get an answer. Check your internet connection.</p><button className="btn mt-3" onClick={again}>Try again</button></div>
);
const Nothing = ({ q }: { q: string }) => (
  <div className="py-4"><p className="break-words">Your search for <b>{q}</b> did not match anything.</p><p className="mt-2 text-[#444]">Check the spelling, or try fewer or more general words.</p></div>
);

function Pages({ query, pages, go }: Props & { pages: number }) {
  const from = Math.max(1, Math.min(query.page - 4, pages - 8));
  const to = Math.min(pages, from + 8);
  if (pages < 2) return null;
  const link = (page: number, text: string) => <Inside key={text} url={searchUrl({ ...query, page })} go={go} className="grid min-h-8 min-w-8 place-items-center px-1 text-[#1a0dab] underline max-md:min-h-10">{text}</Inside>;
  return (
    <nav aria-label="Result pages" className="mt-8 flex flex-wrap items-center text-[15px]">
      {query.page > 1 && link(query.page - 1, "Previous")}
      {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (n === query.page ? <b key={n} aria-current="page" className="grid min-h-8 min-w-8 place-items-center text-[#b3261e]">{n}</b> : link(n, String(n))))}
      {query.page < pages && link(query.page + 1, "Next")}
    </nav>
  );
}

function Fact({ q, go }: { q: string; go: Props["go"] }) {
  const { answer } = useLoad(() => factAbout(q));
  const f = answer.state === "done" ? answer.data : null;
  if (!f) return null;
  return (
    <aside aria-label={`About ${f.title}`} className="w-[270px] shrink-0 self-start border border-[#d5d5d5] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.12)] @max-4xl:order-first @max-4xl:w-full @max-4xl:max-w-[560px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {f.image && <img src={f.image} alt="" className="mb-2.5 max-h-[220px] w-full object-contain @max-4xl:float-right @max-4xl:ml-3 @max-4xl:max-h-[110px] @max-4xl:w-auto @max-4xl:max-w-[40%]" />}
      <h2 className="text-[20px] leading-tight">{f.title}</h2>
      {f.kind && <p className="text-[#666]">{f.kind}</p>}
      <p className="mt-2 break-words">{f.text} <Inside url={f.url} go={go}>Wikipedia</Inside></p>
    </aside>
  );
}

function Related({ q, go }: { q: string; go: Props["go"] }) {
  const { answer } = useLoad(() => suggest(q));
  if (answer.state !== "done" || !answer.data.length) return null;
  return (
    <section className="mt-7 border-t border-[#ddd] pt-3">
      <h2 className="mb-1.5 text-[15px]">Searches related to <b className="break-words">{q}</b></h2>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 @max-md:grid-cols-1">{answer.data.map((s) => <li key={s}><Inside url={searchUrl({ q: s })} go={go}>{s}</Inside></li>)}</ul>
    </section>
  );
}

function Everything({ query, go }: Props) {
  const { q, page } = query;
  const { answer, again } = useLoad(() => searchWeb(q, page));
  const mine = page === 1 ? searchMine(q).slice(0, 3) : [];
  const data = answer.state === "done" ? answer.data : null;
  return (
    <div className="flex gap-8 @max-4xl:flex-col @max-4xl:gap-4">
      <div className="max-w-[560px] min-w-0 flex-1">
        <p role="status" className="mb-3 min-h-[1.4em] text-[12px] text-[#666]">{data && `${page > 1 ? `Page ${page} of about` : "About"} ${data.total.toLocaleString("en")} results (${data.seconds.toFixed(2)} seconds)`}</p>
        {data?.suggestion && data.suggestion.toLowerCase() !== q.toLowerCase() && <p className="mb-4 text-[16px]"><span className="text-[#b3261e]">Did you mean:</span> <Inside url={searchUrl({ q: data.suggestion })} go={go}><b><i>{data.suggestion}</i></b></Inside></p>}
        {mine.length > 0 && (
          <section aria-label="From this portfolio" className="mb-5 border border-[#f0dfa0] bg-[#fffaeb] px-3 py-2.5">
            <h2 className="mb-1.5 text-[12px] text-[#666]">From this portfolio</h2>
            <MineList list={mine} />
          </section>
        )}
        {answer.state === "loading" && <Waiting />}
        {answer.state === "failed" && <Failed again={again} />}
        {data && (data.results.length ? <ol className="space-y-5">{data.results.map((r) => <WebResult key={r.url} r={r} go={go} />)}</ol> : <Nothing q={q} />)}
        {data && data.results.length > 0 && <Related q={q} go={go} />}
        {data && <Pages query={query} pages={data.pages} go={go} />}
      </div>
      {page === 1 && <Fact q={q} go={go} />}
    </div>
  );
}

function Images({ query: { q }, go }: Props) {
  const { answer, again } = useLoad(() => searchImages(q));
  if (answer.state === "loading") return <Waiting />;
  if (answer.state === "failed") return <Failed again={again} />;
  if (!answer.data.length) return <Nothing q={q} />;
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-x-4 gap-y-5">
      {answer.data.map((p) => (
        <li key={p.url} className="min-w-0 text-center text-[12px]">
          <Inside url={p.url} go={go} className="block text-[#1a0dab] hover:underline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="mb-1 flex h-[130px] items-center justify-center"><img src={p.src} alt="" loading="lazy" className="max-h-[130px] max-w-full border border-[#ccc] bg-white" /></span>
            <span className="line-clamp-2 break-words">{p.title}</span>
          </Inside>
          <span className="block text-[#666]">{p.width} × {p.height}</span>
          <span className="block text-[#0b6b2f]">commons.wikimedia.org</span>
        </li>
      ))}
    </ul>
  );
}

function Portfolio({ q }: { q: string }) {
  const list = searchMine(q);
  return list.length ? <div className="max-w-[560px]"><MineList list={list} /></div> : <Nothing q={q} />;
}

const tabs: { id: SearchTab; name: string }[] = [
  { id: "all", name: "Everything" },
  { id: "images", name: "Images" },
  { id: "mine", name: "This portfolio" },
];

export function SearchPage({ query, go }: Props) {
  const { q, tab } = query;
  return (
    <div className="scroll @container flex h-full flex-col bg-white font-[Arial,Helvetica,sans-serif] text-[13px] leading-[1.45] text-black select-text max-md:text-[15px]">
      <header className="flex shrink-0 items-center gap-5 border-b border-[#d8dfe8] bg-[#f3f7fc] px-4 py-3 @max-xl:flex-col @max-xl:items-stretch @max-xl:gap-2.5">
        <Wordmark className="w-[132px] shrink-0 font-sans text-[26px] text-[#1f5c99]" />
        <SearchBox q={q} tab={tab} go={go} />
      </header>
      <div className="flex flex-[1_0_auto] gap-5 px-4 py-3 @max-xl:flex-col @max-xl:gap-2">
        <nav aria-label="Search in" className="flex w-[132px] shrink-0 flex-col @max-xl:w-full @max-xl:flex-row">
          {tabs.map((t) => (
            <Inside key={t.id} url={searchUrl({ q, tab: t.id })} go={go} className={`border-l-[3px] px-2.5 py-1.5 @max-xl:border-b-[3px] @max-xl:border-l-0 max-md:py-2.5 ${t.id === tab ? "border-[#1f5c99] bg-[#eef4fb] font-bold text-[#1f5c99]" : "border-transparent text-[#222] hover:bg-[#f2f2f2]"}`}>{t.name}</Inside>
          ))}
        </nav>
        <main className="min-w-0 flex-1 pb-6">
          {tab === "mine" ? <Portfolio q={q} /> : isAdult(q) ? <p className="py-4">SafeSearch is on, so there are no results for this search.</p> : tab === "images" ? <Images query={query} go={go} /> : <Everything query={query} go={go} />}
        </main>
      </div>
      <footer className="shrink-0 border-t border-[#d8dfe8] px-4 py-3 text-[12px] text-[#666]">{tab === "mine" ? "Results from this desktop." : tab === "images" ? "Live results from Wikimedia Commons. Your search is sent to it." : "Live results from Wikipedia and Mwmbl, a non-profit search engine. Your search is sent to them."}</footer>
    </div>
  );
}
