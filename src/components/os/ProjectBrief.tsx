"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { portfolio } from "@/config/portfolio.data";
import { tourSteps } from "@/config/tour";
import { cn } from "@/lib/cn";
import { useBrief } from "@/store/useBrief";
import { selectIsMobile, useSystemStore } from "@/store/useSystemStore";
import { useTour } from "@/store/useTour";
import { Icon } from "./Icons";

const ease = [0.23, 1, 0.32, 1] as const;
const enter = { initial: { opacity: 0, y: 8, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 4, transition: { duration: 0.12 } }, transition: { duration: 0.22, ease } };
const square = "grid size-6 shrink-0 place-items-center rounded-[3px] border border-transparent text-[#555] hover:border-[#b8d6fb] hover:bg-[#ebf3fd]";

/**
 * The short version of a project, for someone deciding in two minutes: what I did,
 * what came of it, and the stack. It shows whenever a project is clicked or opened.
 * On a phone it folds to the left, clear of the project window's buttons on the right.
 */
export function ProjectBrief({ id }: { id: string }) {
  const [folded, setFolded] = useState(false);
  const step = useTour((s) => s.step);
  const mobile = useSystemStore(selectIsMobile);
  const p = portfolio.projects.find((x) => x.id === id);
  if (!p) return null;
  const { hide } = useBrief.getState();

  if (folded)
    return (
      <motion.button {...enter} onClick={() => setFolded(false)} aria-label={`Show what I did on ${p.name}`} className={cn("balloon absolute bottom-[50px] z-[55] flex max-w-[calc(100vw-16px)] items-center gap-2 px-3 py-1.5", mobile ? "left-2" : "right-2")}>
        <Icon name="project" size={16} />
        <span className="truncate">{p.name} · What I did</span>
      </motion.button>
    );

  return (
    <motion.aside {...enter} aria-label={`About ${p.name}`} className="balloon absolute bottom-[50px] right-2 z-[55] flex max-h-[calc(100%-62px)] w-[min(380px,calc(100vw-16px))] origin-bottom-right flex-col p-3">
      <div className="flex shrink-0 items-start gap-2">
        <Icon name="project" size={22} className="mt-px shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-[#666]">About this project</p>
          <h2 className="font-bold text-heading">{p.name}</h2>
        </div>
        <button aria-label="Fold away" title="Fold away" onClick={() => setFolded(true)} className={`-mt-1 ${square}`}>
          <svg width="9" height="9" aria-hidden="true"><path d="M1 6h7" stroke="currentColor" strokeWidth="1.600" /></svg>
        </button>
        <button aria-label="Close" title="Close" onClick={hide} className={`-mr-1 -mt-1 ${square}`}>
          <svg width="9" height="9" aria-hidden="true"><path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.600" /></svg>
        </button>
      </div>
      <div className="scroll -mr-1.5 mt-1.5 min-h-0 pr-1.5" aria-live="polite">
        <p className="leading-snug text-[#333]">{p.brief.did}</p>
        <ul className="mt-2 space-y-1">
          {p.brief.highlights.map((h) => (
            <li key={h} className="flex gap-2 leading-snug text-[#333]">
              <span aria-hidden="true" className="mt-[7px] size-[5px] shrink-0 rounded-full bg-[#3c7fb1]" />
              {h}
            </li>
          ))}
        </ul>
        <ul className="mt-2.5 flex flex-wrap gap-1" aria-label="Built with">
          {p.brief.tech.map((t) => (
            <li key={t} className="rounded-[3px] border border-[#b8d6fb] bg-[linear-gradient(#fafbfd,#e6f0fb)] px-1.5 py-px text-[11px] text-[#1e395b]">{t}</li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex shrink-0 justify-end gap-2">
        {step !== null ? (
          <button className="btn btn-default" onClick={hide}>Continue the tour · {step + 1} of {tourSteps.length}</button>
        ) : (
          <button className="btn btn-default" onClick={hide}>Got it</button>
        )}
      </div>
    </motion.aside>
  );
}
