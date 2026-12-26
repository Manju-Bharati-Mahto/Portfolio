"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { apps, launchable, type AppId } from "@/config/apps.registry";
import { gameNames, type GameId } from "@/config/games";
import { portfolio } from "@/config/portfolio.data";
import { shutDown, visit } from "@/lib/actions";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useTour } from "@/store/useTour";
import { useWindowStore } from "@/store/useWindowStore";
import { TOUR_LENGTH } from "@/config/tour";
import { Avatar } from "./Avatar";
import { Icon, type IconName } from "./Icons";
import { useContent } from "@/store/useContent";

interface Result {
  alias?: string;
  key: string;
  group: string;
  label: string;
  detail: string;
  icon: IconName;
  run: () => void;
}

/** Everything the search box can find. */
function buildIndex(): Result[] {
  const { open } = useWindowStore.getState();
  return [
    ...launchable.map((id) => ({ key: id, alias: gameNames[id as GameId], group: apps[id].type === "Game" ? "Games" : "Programs", label: apps[id].label, detail: apps[id].hint, icon: apps[id].icon, run: () => open(id) })),
    ...portfolio.projects.map((p) => ({ key: p.id, group: "Projects", label: p.name, detail: `${p.tagline} ${p.stack.join(" ")}`, icon: "project" as const, run: () => open("project", { param: p.id, title: p.name }) })),
    ...portfolio.skills.flatMap((g) => g.items.map((s, i) => ({ key: `${g.label}-${i}`, group: "Skills", label: s.name, detail: g.label, icon: "computer" as const, run: () => open("skills") }))),
    ...portfolio.media.folders.map((f) => ({ key: `media-${f.id}`, group: "Media", label: f.name, detail: f.blurb, icon: "pictures" as const, run: () => open("hobbies", { param: f.id, title: f.name }) })),
    ...portfolio.books.map((b) => ({ key: `book-${b.id}`, group: "Books", label: b.title, detail: b.author, icon: "pdf" as const, run: () => open("photos", { param: `book:${b.id}`, title: `${b.title} - Windows Photo Viewer` }) })),
    ...portfolio.content.map((c) => ({ key: c.id, group: "Content", label: c.title, detail: c.format, icon: "media" as const, run: () => open("content") })),
  ];
}

/** Names that start with the query come first, then names containing it, then descriptions. Groups stay together. */
function search(index: Result[], q: string): Result[] {
  const score = (r: Result) => (r.label.toLowerCase().startsWith(q) ? 0 : r.label.toLowerCase().includes(q) ? 1 : 2);
  const found = index.filter((r) => `${r.label} ${r.detail} ${r.group} ${r.alias ?? ""}`.toLowerCase().includes(q));
  const best = new Map<string, number>();
  for (const r of found) best.set(r.group, Math.min(best.get(r.group) ?? 2, score(r)));
  const groups = [...best.keys()];
  return found.sort((a, b) => best.get(a.group)! - best.get(b.group)! || groups.indexOf(a.group) - groups.indexOf(b.group) || score(a) - score(b)).slice(0, 14);
}

const LEFT: AppId[] = ["about", "projects", "calculator", "notes", "snipping", "paint", "content", "journey", "goals", "hobbies", "personality"];

function Menu() {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [all, setAll] = useState(false);
  const [power, setPower] = useState(false);
  const owner = useContent((s) => !!s.owner);
  const mobile = useSystemStore(selectIsMobile);
  const list = useRef<HTMLDivElement>(null);
  const { open } = useWindowStore.getState();
  const [index] = useState(buildIndex);
  const pointAtShutDown = useTour((s) => s.step === TOUR_LENGTH - 1);

  const q = query.trim().toLowerCase();
  const results = q ? search(index, q) : [];

  const onKeyDown = (e: KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === "Enter") results[cursor]?.run();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const next = (cursor + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      setCursor(next);
      list.current?.querySelector(`#result-${next}`)?.scrollIntoView({ block: "nearest" });
    } else return;
    e.preventDefault();
  };

  const right: ({ label: string; run: () => void } | null)[] = [
    { label: "About Me", run: () => open("about") },
    { label: "Projects", run: () => open("projects") },
    { label: "Resume", run: () => open("resume") },
    { label: "My Skills", run: () => open("skills") },
    { label: "Games", run: () => open("games") },
    null,
    ...portfolio.socials.filter((s) => s.id === "github" || s.id === "linkedin").map((s) => ({ label: s.label, run: () => visit(s.label, s.url) })),
    { label: "Contact", run: () => open("contact") },
    null,
    { label: "Personalize", run: () => open("personalize") },
  ];

  return (
    <motion.div
      role="dialog"
      aria-label="Start menu"
      data-flyout
      className="window glass absolute bottom-10 left-0 z-60 flex w-[min(430px,100vw)] gap-1.5 p-[7px] max-md:bottom-10 max-md:rounded-b-none"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10, transition: { duration: 0.1 } }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className="flex h-[min(460px,calc(100dvh-110px))] min-w-0 flex-1 flex-col">
        <div ref={list} className="scroll min-h-0 flex-1 rounded-t-[4px] border border-b-0 border-black/40 bg-white p-1.5">
          {q ? (
            <div id="results" role="listbox" aria-label="Search results">
              {results.map((r, i) => (
                <div key={`${r.group}-${r.key}`}>
                  {r.group !== results[i - 1]?.group && <p className="flex items-center gap-2 px-1.5 pb-1 pt-1.5 text-heading after:h-px after:flex-1 after:bg-[#c9d8ea]">{r.group}</p>}
                  <button id={`result-${i}`} role="option" aria-selected={i === cursor} data-selected={i === cursor} tabIndex={-1} className="item flex w-full items-center gap-2 px-1.5 py-1 text-left" onClick={r.run}>
                    <Icon name={r.icon} size={20} className="shrink-0" />
                    <span className="min-w-0 truncate">{r.label}</span>
                  </button>
                </div>
              ))}
              {!results.length && <p className="p-3 text-[#555]">No items match your search.</p>}
            </div>
          ) : (
            <ul>
              {!all && (
                <li className="mb-1 border-b border-[#d6e5f5] pb-1">
                  <button className="item flex w-full items-center gap-2.5 px-1.5 py-[5px] text-left" onClick={() => useTour.getState().start()}>
                    <Icon name="info" size={26} className="shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate">Getting Started</span>
                      <span className="block truncate text-[11px] text-[#666]">A two-minute tour of my work</span>
                    </span>
                  </button>
                </li>
              )}
              {(all ? [...launchable].sort((a, b) => apps[a].label.localeCompare(apps[b].label)) : LEFT).map((id) => (
                <li key={id}>
                  <button className={`item flex w-full items-center gap-2.5 px-1.5 text-left ${all ? "py-1" : "py-[5px]"}`} onClick={() => open(id)}>
                    <Icon name={apps[id].icon} size={all ? 20 : 26} className="shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate">{apps[id].label}</span>
                      {!all && apps[id].type !== "Accessory" && <span className="block truncate text-[11px] text-[#666]">{apps[id].hint}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-b-[4px] border border-t-0 border-black/40 bg-[#f3f7fb]">
          {!q && (
            <button className="item mx-1.5 my-1 flex w-[calc(100%-12px)] items-center gap-3 px-2 py-1" onClick={() => setAll(!all)}>
              <span aria-hidden="true" className="text-[9px]">{all ? "◀" : "▶"}</span> {all ? "Back" : "All Programs"}
            </button>
          )}
          <div className="border-t border-[#d6e5f5] p-2">
            <input
              type="search"
              autoFocus={window.matchMedia("(pointer: fine)").matches}
              className="field"
              placeholder={mobile ? "Search" : "Search programs and files"}
              aria-label="Search programs and files"
              role="combobox"
              aria-expanded={!!q}
              aria-controls="results"
              aria-activedescendant={results.length ? `result-${cursor}` : undefined}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              onKeyDown={onKeyDown}
            />
          </div>
        </div>
      </div>

      <div className="on-dark relative flex w-[142px] shrink-0 flex-col text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]">
        {/* Darkens the glass so white text stays readable on any tint. */}
        <div className="absolute inset-0 rounded-[5px] bg-[#0d1f33]/60" aria-hidden="true" />
        <div className="relative -mt-9 mb-2 flex justify-center"><Avatar size={58} /></div>
        <ul className="relative scroll min-h-0 flex-1 px-1">
          <li>
            <button className="w-full truncate rounded-[3px] border border-transparent px-2 py-[6px] text-left text-[13px] hover:border-white/40 hover:bg-white/20" onClick={() => open("about")}>{portfolio.name}</button>
          </li>
          {right.map((item, i) =>
            item ? (
              <li key={item.label}>
                <button className="w-full rounded-[3px] border border-transparent px-2 py-[6px] text-left text-[13px] hover:border-white/40 hover:bg-white/20" onClick={item.run}>{item.label}</button>
              </li>
            ) : (
              <li key={i} role="separator" className="mx-2 my-1 h-px bg-white/30 shadow-[0_-1px_0_rgba(0,0,0,0.4)]" />
            ),
          )}
        </ul>
        <div className="relative m-1.5 flex">
          <button className={`btn !min-w-0 flex-1 !rounded-r-none !px-1 [text-shadow:none] ${pointAtShutDown ? "tour-glow" : ""}`} onClick={() => shutDown(false)}>Shut down</button>
          <button className="btn !min-w-0 !rounded-l-none !border-l-0 !px-2 [text-shadow:none]" aria-label="More power options" aria-expanded={power} onClick={() => setPower(!power)}>
            <span className="text-[8px]" aria-hidden="true">▶</span>
          </button>
          {power && (
            <div className="menu absolute bottom-full right-0 mb-1 w-32 p-[3px] text-black [text-shadow:none]">
              {owner ? (
                <button
                  className="item w-full py-1 pl-9 text-left"
                  onClick={() => {
                    if (useContent.getState().draft && !window.confirm("Log off and lose your unsaved changes?")) return;
                    setPower(false);
                    void useContent.getState().signOut();
                  }}
                >
                  Log off
                </button>
              ) : (
                // Signing in is for the site's owner; GitHub checks who it is.
                <a role="button" href="/api/auth/login" className="item block w-full py-1 pl-9 text-left">Switch user</a>
              )}
              <button className="item w-full py-1 pl-9 text-left" onClick={() => shutDown(true)}>Restart</button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function StartMenu() {
  const isOpen = useSystemStore((s) => s.flyout === "start");
  return <AnimatePresence>{isOpen && <Menu key="start" />}</AnimatePresence>;
}
