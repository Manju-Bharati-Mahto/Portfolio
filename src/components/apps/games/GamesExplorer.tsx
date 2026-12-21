"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/os/Icons";
import { apps, preloadGames, type AppId } from "@/config/apps.registry";
import { gameNames, gameIds, genres, type GameId } from "@/config/games";
import { portfolio } from "@/config/portfolio.data";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useGameStats } from "@/store/useGameStats";
import { useWindowStore } from "@/store/useWindowStore";

interface Entry {
  id: AppId;
  name: string;
  icon: IconName;
  hint: string;
  game?: GameId;
}
const PROVIDERS: Entry[] = [{ id: "projects", name: "More from me", icon: "provider", hint: "Everything else I've built" }];
const GAMES: Entry[] = gameIds.map((id) => ({ id, name: id === "chess" || id === "mahjong" ? gameNames[id] ?? apps[id].label : apps[id].label, icon: apps[id].icon, hint: apps[id].hint, game: id }));

const People = () => <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true"><circle cx="8.500" cy="8" r="4" fill="#f2c79b" stroke="#a06a35" /><path d="M1.500 21c0-6 3-8.500 7-8.500s7 2.500 7 8.500z" fill="#4c9a3f" stroke="#2b6321" /><circle cx="16.500" cy="10" r="3.500" fill="#f6d3ae" stroke="#a06a35" /><path d="M10.500 22c0-5 2.500-7.500 6-7.500s6 2.500 6 7.500z" fill="#3b82c8" stroke="#1d4f86" /></svg>;
const Chart = () => <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true"><rect x="1.500" y="3.500" width="21" height="17" rx="1.500" fill="#1e3a2a" stroke="#7b8894" strokeWidth="1.600" /><path d="M4 14l4-5 3 7 3-10 3 8 3-3" fill="none" stroke="#5ee06a" strokeWidth="1.600" strokeLinejoin="round" /></svg>;

export default function GamesExplorer() {
  const stats = useGameStats((s) => s.games);
  const mobile = useSystemStore(selectIsMobile);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<AppId>("palace");
  const [closed, setClosed] = useState<string[]>([]);
  const [pane, setPane] = useState(true);
  const [tab, setTab] = useState<"rating" | "record">("rating");
  const { open, openDialog } = useWindowStore.getState();
  useEffect(preloadGames, []);

  const q = query.trim().toLowerCase();
  const match = (e: Entry) => `${e.name} ${e.hint} ${e.game ? [genres[e.game], gameNames[e.game]].join(" ") : ""}`.toLowerCase().includes(q);
  const groups = [{ label: "Game Providers", items: PROVIDERS.filter(match) }, { label: "Games", items: GAMES.filter(e => e.id !== "pingpong" && match(e)) }, { label: "Extras", items: GAMES.filter(e => e.id === "pingpong" && match(e)) }].filter((g) => g.items.length);
  const results = groups.flatMap(group => group.items);
  const entry = results.find(e => e.id === picked) ?? results[0] ?? GAMES[0];
  const record = entry.game && stats[entry.game];

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-1.5 explorer-glass px-2 py-1.5">
        <button className="nav-orb shrink-0 max-md:hidden" disabled aria-label="Back"><svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3L3 8l5 5M3.500 8H13" /></svg></button>
        <button className="nav-orb shrink-0 max-md:hidden" disabled aria-label="Forward"><svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 3l5 5-5 5M12.500 8H3" /></svg></button>
        <div className="flex h-6 min-w-0 flex-1 items-center gap-1.5 border border-[#8fa3bb] bg-white px-1.5 max-md:h-9">
          <Icon name="games" size={16} className="shrink-0" />
          <p><span className="pr-1 text-[8px] text-[#555]" aria-hidden="true">▶</span>Games</p>
        </div>
        <input type="search" className="field !h-6 !w-[34%] !max-w-64 italic max-md:!h-9 max-md:!w-[42%]" placeholder="Search Games" aria-label="Search Games" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="toolbar flex shrink-0 items-center gap-1 px-2 py-[3px]">
        <button disabled={!results.length} onClick={() => open(entry.id)}>{entry.game ? "Play" : "Open"}</button>
        <button disabled={!Object.values(stats).some(Boolean)} onClick={() => openDialog("Games", { kind: "question", heading: "Reset all game statistics?", message: "Your wins and best results will be cleared on this device.", buttons: [{ label: "Reset", action: () => gameIds.forEach((id) => useGameStats.getState().reset(id)) }, { label: "Cancel" }] })}>Reset statistics</button>
        <button className="ml-auto max-md:hidden" aria-pressed={pane} aria-label="Preview pane" title="Preview pane" onClick={() => setPane(!pane)}><svg width="18" height="14" aria-hidden="true"><path d="M.5.500h17v13H.5z" fill="#fff" stroke="#4d6a8a" /><path d="M11.500 1h5.500v12h-5.500z" fill={pane ? "#9cc6ee" : "#e4ebf3"} /></svg></button>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="scroll min-w-0 flex-1 p-3">
          {groups.map((g) => {
            const hidden = closed.includes(g.label);
            return (
              <section key={g.label} className="mb-3">
                <h3>
                  <button className="flex w-full items-center gap-2 text-left text-[14px] text-heading after:h-px after:flex-1 after:bg-[#dfe6f0]" aria-expanded={!hidden} onClick={() => setClosed(hidden ? closed.filter((c) => c !== g.label) : [...closed, g.label])}>
                    <span aria-hidden="true" className={`text-[8px] text-[#333] ${hidden ? "" : "rotate-90"}`}>▶</span>{g.label} ({g.items.length})
                  </button>
                </h3>
                {!hidden && (
                  <ul className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(124px,1fr))] gap-1">
                    {g.items.map((e) => (
                      <li key={e.id}>
                        <button
                          data-item={e.id}
                          data-selected={entry.id === e.id}
                          className="item flex h-full w-full flex-col items-center gap-1 px-2 pb-2 pt-1 text-center"
                          onFocus={() => setPicked(e.id)}
                          onClick={(ev) => {
                            setPicked(e.id);
                            if (mobile || ev.detail === 0) open(e.id);
                          }}
                          onDoubleClick={() => !mobile && open(e.id)}
                        >
                          <Icon name={e.icon} size={102} />
                          {e.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          {!groups.length && <p className="pt-10 text-center text-[#555]">No items match your search.</p>}
        </div>

        {pane && !mobile && (
          <aside className="scroll flex w-[230px] shrink-0 flex-col border-l border-[#d9e3ef] bg-[#fcfdfe] p-3" aria-label="Preview">
            <div className="grid flex-1 place-items-center py-2"><Icon name={entry.icon} size={192} /></div>
            <p className="pb-4 text-center font-semibold">{entry.name}</p>
            <div className="flex" role="tablist">
              {([["rating", "Rating", People], ["record", "Your record", Chart]] as const).map(([id, label, Mark]) => (
                <button key={id} role="tab" aria-selected={tab === id} aria-label={label} title={label} className={`-mb-px mr-1 rounded-t-[4px] border border-[#c3cfdd] px-3 py-1 ${tab === id ? "relative z-10 border-b-[#f6f9fd] bg-[#f6f9fd]" : "bg-[#e6ecf4]"}`} onClick={() => setTab(id)}><Mark /></button>
              ))}
            </div>
            <div role="tabpanel" className="grid h-40 place-items-center rounded-b-[4px] rounded-tr-[4px] border border-[#c3cfdd] bg-[linear-gradient(#f6f9fd,#eaf1f9)] p-3 text-center">
              {tab === "rating" ? (
                <div><p className="mx-auto mb-2 w-fit border-2 border-black bg-white px-2 py-1 text-[20px] font-bold leading-none">All ages</p><p className="text-[#4c607a]">{entry.hint}</p></div>
              ) : record ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-left tabular-nums"><dt>Played</dt><dd>{record.played}</dd><dt>Won</dt><dd>{record.won}</dd><dt>Best</dt><dd>{record.best ?? "None"}</dd></dl>
              ) : (
                <p className="text-[#4c607a]">Nothing played yet.</p>
              )}
            </div>
          </aside>
        )}
      </div>

      <div className="details flex h-[58px] shrink-0 items-center gap-3 px-3" aria-live="polite">
        <Icon name={entry.icon} size={46} className="shrink-0" />
        <p className="text-[14px]">{entry.name}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-1.5 pl-3 max-md:hidden">
          <dt className="text-[#4c607a]">Made by:</dt><dd><button className="link" onClick={() => open("about")}>{portfolio.name}</button></dd>
          <dt className="text-[#4c607a]">{entry.game ? "Genre:" : "Type:"}</dt><dd>{entry.game ? genres[entry.game] : "Portfolio"}</dd>
        </dl>
        {entry.game && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-1.5 pl-6 max-md:hidden">
            <dt className="text-[#4c607a]">Played:</dt><dd>{record?.played ?? 0}</dd>
            <dt className="text-[#4c607a]">Won:</dt><dd>{record?.won ?? 0}</dd>
          </dl>
        )}
      </div>
    </div>
  );
}
