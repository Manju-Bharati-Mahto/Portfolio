"use client";

import { useState } from "react";
import { portfolio } from "@/config/portfolio.data";
import { Icon, SpeakerGlyph } from "@/components/os/Icons";
import { visit } from "@/lib/actions";
import { playlistFrame } from "@/lib/playlist";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";

const channelOf = (id: string) => portfolio.channels.find((c) => c.id === id);

const MUSIC = "music";
const tabs = () => [{ id: "all", platform: "Everything" }, ...portfolio.channels, { id: MUSIC, platform: "Music" }];

/** My playlist, playing right here when its site allows it. */
function Music() {
  const url = portfolio.playlistUrl;
  const frame = playlistFrame(url);
  if (frame) return <iframe className="min-h-0 w-full flex-1 bg-[#0a1d33]" src={frame} title="My playlist" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />;
  return (
    <div className="grid min-h-0 flex-1 place-items-center bg-[radial-gradient(circle_at_50%_40%,#2f6ea5,#0a1d33_75%)] p-6 text-center text-white">
      <div>
        <Icon name="media" size={72} className="mx-auto drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]" />
        <p className="mt-4 text-[17px]">My playlist</p>
        <p className="mt-1 text-white/85">{url ? "All genres, judged personally." : "All genres, judged personally. It is being added soon."}</p>
        {url && <button className="btn mt-4" onClick={() => visit("My playlist", url)}>Open the playlist</button>}
      </div>
    </div>
  );
}

export default function MediaPlayer({ param }: { param?: string }) {
  const [channel, setChannel] = useState(param ?? "all");
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const mobile = useSystemStore(selectIsMobile);
  const muted = useSystemStore((s) => s.muted);
  const volume = useSystemStore((s) => s.volume);
  const { toggleMute } = useSystemStore.getState();

  const list = portfolio.content.filter((c) => channel === "all" || c.channel === channel);
  const current = list[at];
  const pick = (i: number) => {
    setAt((i + list.length) % list.length);
    setPlaying(false);
  };
  /** Embedded videos play right here. Everything else opens on its platform. */
  const playNow = (i = at) => {
    const item = list[i];
    if (!item) return;
    setAt(i);
    if (item.youtubeId) setPlaying(i !== at || !playing);
    else visit(item.title, item.url);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="toolbar flex shrink-0 items-center gap-1 overflow-x-auto px-2 py-[3px]">
        {tabs().map((c) => (
          <button key={c.id} aria-pressed={channel === c.id} className={`shrink-0 ${channel === c.id ? "!border-[#a9bfd8] bg-white font-semibold" : ""}`} onClick={() => { setChannel(c.id); setAt(0); setPlaying(false); }}>{c.platform}</button>
        ))}
      </div>

      {channel === MUSIC ? <Music /> : <>
      <div className={`flex min-h-0 flex-1 ${mobile ? "scroll flex-col" : ""}`}>
        <div className={`min-w-0 flex-1 ${mobile ? "order-2" : "scroll"}`}>
          <div className="grid grid-cols-[1fr_80px_90px] border-b border-[#d5d5d5] bg-[linear-gradient(#fff,#f1f3f5)] px-3 py-1 text-[#4c607a] max-md:hidden"><span>Title</span><span>Type</span><span>Date</span></div>
          <ul className="p-1">
            {list.map((c, i) => (
              <li key={c.id}>
                <button data-selected={i === at} className="item grid w-full grid-cols-[1fr_80px_90px] items-center px-2 py-2 text-left max-md:grid-cols-[1fr_auto]" onClick={(e) => (mobile || e.detail === 0 ? playNow(i) : pick(i))} onDoubleClick={() => playNow(i)}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon name={c.format === "Post" ? "pictures" : "media"} size={26} className="shrink-0" />
                    <span className="min-w-0"><span className="block truncate text-[13px]">{c.title}</span><span className="block truncate text-[#666]">{channelOf(c.channel)?.platform}</span></span>
                  </span>
                  <span className="max-md:hidden">{c.format}</span>
                  <span className="text-[#555]">{c.date}</span>
                </button>
              </li>
            ))}
            {!list.length && <li className="p-6 text-center text-[#555]">Nothing published here yet.</li>}
          </ul>
        </div>

        <div className={`flex shrink-0 flex-col bg-[linear-gradient(#f5f9fd,#e0ebf7)] ${mobile ? "" : "scroll w-72 border-l border-[#c6d4e4]"}`}>
          <div className="relative grid aspect-video w-full shrink-0 place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#2f6ea5,#0a1d33_75%)]">
            {playing && current?.youtubeId ? (
              <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?autoplay=1`} title={current.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" />
            ) : (
              <Icon name="media" size={72} className="drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]" />
            )}
          </div>
          <div className="select-text p-3">
            {current && <p className="text-[14px] leading-snug text-heading">{current.title}</p>}
            <p className="mt-2 leading-relaxed">{portfolio.contentIntro}</p>
            {portfolio.channels.length > 0 && <p className="mt-4 text-[#4c607a]">Follow along</p>}
            <ul>
              {portfolio.channels.map((c) => (
                <li key={c.id}>
                  <button className="item mt-0.5 flex w-full justify-between gap-2 px-1.5 py-1 text-left max-md:py-2" onClick={() => visit(c.platform, c.url)}>
                    <span className="text-link">{c.platform}</span><span className="truncate text-[#555]">{c.audience ?? c.handle}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex h-[58px] shrink-0 items-center justify-center gap-2 border-t border-[#8fa9c4] bg-[linear-gradient(#f3f8fd,#cfdff0_49%,#b6cee6_50%,#d8e8f7)] text-[#1e4a75]">
        <button aria-label="Previous" disabled={!current} className="btn !min-w-0 !rounded-full" onClick={() => pick(at - 1)}><svg width="14" height="12" fill="currentColor" aria-hidden="true"><path d="M0 0h2v12H0zM14 0v12L3 6z" /></svg></button>
        <button aria-label={playing ? "Stop" : "Play"} disabled={!current} onClick={() => playNow()} className="grid size-12 place-items-center rounded-full border border-[#12406d] bg-[radial-gradient(circle_at_50%_15%,#e4f5ff,#57acea_45%,#12538f_80%)] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.5),0_1px_3px_rgba(0,0,0,0.4)] transition-transform duration-150 ease-out active:scale-[0.96]">
          <svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true">{playing ? <path d="M4 4h12v12H4z" /> : <path d="M5 2l13 8-13 8z" />}</svg>
        </button>
        <button aria-label="Next" disabled={!current} className="btn !min-w-0 !rounded-full" onClick={() => pick(at + 1)}><svg width="14" height="12" fill="currentColor" aria-hidden="true"><path d="M12 0h2v12h-2zM0 0l11 6-11 6z" /></svg></button>
        <button aria-label={muted ? "Turn system sounds on" : "Mute system sounds"} aria-pressed={muted} className="ml-2 grid size-9 place-items-center" onClick={toggleMute}><SpeakerGlyph muted={muted} volume={volume} /></button>
      </div>
      </>}
    </div>
  );
}
