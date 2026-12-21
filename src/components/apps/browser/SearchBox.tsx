"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { ENGINE, searchUrl, suggest, type SearchTab } from "@/lib/search";

/** The search engine's name. Its two o's are a pair of eyes, looking at the box below. */
export function Wordmark({ className }: { className: string }) {
  const eye = <svg viewBox="0 0 20 20" className="mx-[0.02em] inline-block size-[0.62em] align-[-0.06em]" aria-hidden="true"><circle cx="10" cy="10" r="8.400" fill="#fff" stroke="currentColor" strokeWidth="2.600" /><circle cx="11.500" cy="12" r="3.600" fill="#123a6b" /><circle cx="12.700" cy="10.700" r="1.100" fill="#fff" /></svg>;
  const [before, after] = ENGINE.name.toLowerCase().split("oo");
  return <span role="img" aria-label={ENGINE.name} className={`block leading-none font-light tracking-[-0.03em] ${className}`}>{after === undefined ? before : <>{before}{eye}{eye}{after}</>}</span>;
}

/** Searches for exactly what is typed. The suggestions are the browser's own list, so the arrow keys work everywhere. */
export function SearchBox({ q = "", tab, go }: { q?: string; tab?: SearchTab; go: (address: string) => void }) {
  const [text, setText] = useState(q);
  const [ideas, setIdeas] = useState<string[]>([]);
  const list = useId();

  useEffect(() => {
    let current = text !== q;
    if (!current) return;
    const wait = setTimeout(() => suggest(text).then((s) => current && setIdeas(s), () => {}), 180);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [text, q]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) go(searchUrl({ q: text, tab }));
  };
  return (
    <form role="search" aria-label="Web search" className="flex h-[34px] w-full max-w-[560px] max-md:h-11" onSubmit={submit}>
      <input
        type="search"
        aria-label="Search the web"
        placeholder="Search the web"
        autoComplete="off"
        maxLength={200}
        list={list}
        className="min-w-0 flex-1 border border-r-0 border-[#7f9db9] bg-white px-2.5 text-[16px] text-black outline-none focus:border-[#3d7bad] focus:shadow-[inset_0_0_0_1px_#8fc1ea]"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <datalist id={list}>{ideas.map((s) => <option key={s} value={s} />)}</datalist>
      <button className="shrink-0 border border-[#1f5c99] bg-[linear-gradient(#5fa4e0,#3b82c8_49%,#2a6fb5_50%,#3884cb)] px-4 text-[14px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-110 active:brightness-95">Search</button>
    </form>
  );
}
