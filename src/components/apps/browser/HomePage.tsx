"use client";

import { useState } from "react";
import { Icon } from "@/components/os/Icons";
import { Picture } from "@/components/apps/shared/Picture";
import { demoUrl } from "@/config/demos";
import { portfolio } from "@/config/portfolio.data";
import { quotes } from "@/config/quotes";
import { photoWallpapers } from "@/config/themes";
import { browse } from "@/lib/actions";
import { another } from "@/lib/another";
import { pretty } from "@/lib/browser";
import { useBrief } from "@/store/useBrief";
import { useWindowStore } from "@/store/useWindowStore";
import { SearchBox, Wordmark } from "./SearchBox";
import { mediaUrl } from "@/store/useContent";

/** Opens the project's demo or site in this browser, or its details if it has neither, with its brief. */
export function openProject(id: string) {
  const p = portfolio.projects.find((x) => x.id === id);
  if (!p) return;
  useBrief.getState().show(p.id);
  const url = p.demo ? demoUrl(p.demo) : p.liveUrl;
  if (url) browse(url);
  else useWindowStore.getState().open("project", { param: p.id, title: p.name });
}

const KEY = "browser:quote";
/** A different quote every time the page loads. The last one is remembered, so a full page refresh never repeats it either. */
function nextQuote() {
  let last = -1;
  try {
    last = Number(sessionStorage.getItem(KEY) ?? -1);
  } catch {}
  const at = another(quotes.length, last);
  try {
    sessionStorage.setItem(KEY, String(at));
  } catch {}
  return quotes[at];
}

export function HomePage({ go }: { go: (address: string) => void }) {
  const [quote] = useState(nextQuote);
  return (
    <div className="scroll @container relative h-full bg-[#1c2b3a] text-white">
      <div className="relative flex min-h-full flex-col">
        <div className="absolute inset-0 overflow-hidden bg-cover bg-center" style={{ backgroundImage: `url(/wallpapers/thumbs/${quote.photo}.jpg)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/wallpapers/${quote.photo}.jpg`} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(6,18,32,0.62),rgba(6,18,32,0.42)_40%,transparent_75%),linear-gradient(rgba(6,18,32,0.35),rgba(6,18,32,0.12)_40%,rgba(6,18,32,0.75))]" />
        </div>

        <div className="relative flex flex-1 flex-col px-[clamp(16px,6cqw,72px)] pt-[clamp(20px,5cqh,44px)] pb-6">
          <Wordmark className="mb-3 text-[40px] [text-shadow:0_1px_6px_rgba(0,0,0,0.5)]" />
          <SearchBox go={go} />

          <figure className="my-auto max-w-[760px] py-8 [text-shadow:0_1px_8px_rgba(0,0,0,0.75)]">
            <figcaption className="mb-2 text-[13px] text-[#ffe08a]">Quote of the day</figcaption>
            <blockquote className="text-[clamp(20px,3.4cqw,32px)] leading-[1.3] font-light whitespace-pre-line text-balance">{quote.text}</blockquote>
            <p className="mt-3 text-[14px]">{quote.by}, <cite>{quote.from}</cite></p>
          </figure>

          <h1 className="mb-2 text-[16px] [text-shadow:0_1px_4px_rgba(0,0,0,0.8)]">Projects by {portfolio.name}</h1>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(230px,100%),1fr))] gap-2">
            {portfolio.projects.map((p) => (
              <li key={p.id}>
                <button className="flex h-full w-full items-start gap-2.5 rounded-[4px] border border-white/45 bg-[linear-gradient(rgba(20,48,80,0.72),rgba(8,26,46,0.78))] p-2.5 text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16),0_2px_8px_rgba(0,0,0,0.35)] hover:border-white/80 hover:bg-[linear-gradient(rgba(44,98,155,0.85),rgba(14,50,88,0.88))]" onClick={() => openProject(p.id)}>
                  {p.image ? <Picture src={mediaUrl(p.image)} size={32} fallback="project" /> : <Icon name="project" size={32} className="shrink-0" />}
                  <span className="min-w-0"><span className="block text-[14px]">{p.name}</span><span className="block text-[12px] leading-snug text-[#dbe8f5]">{p.tagline}</span><span className="mt-1 block text-[12px] text-[#b5ecb0]">{p.demo ? "Working demo" : p.liveUrl ? pretty(p.liveUrl) : "Details"}</span></span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-right text-[12px] text-[#dbe8f5]">Photo: {photoWallpapers.find((w) => w.id === quote.photo)?.name}</p>
        </div>
      </div>
    </div>
  );
}
