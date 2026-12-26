"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TOUR_LENGTH, tourSteps, tourWelcome } from "@/config/tour";
import { cn } from "@/lib/cn";
import { useSystemStore } from "@/store/useSystemStore";
import { useBrief } from "@/store/useBrief";
import { useTour } from "@/store/useTour";
import { useWindowStore } from "@/store/useWindowStore";
import { Icon } from "./Icons";
import { ProjectBrief } from "./ProjectBrief";

const ease = [0.23, 1, 0.32, 1] as const;
const enter = { initial: { opacity: 0, y: 8, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 4, transition: { duration: 0.12 } }, transition: { duration: 0.22, ease } };

function Close({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button aria-label={label} title={label} onClick={onClick} className="-mr-1 -mt-1 grid size-6 shrink-0 place-items-center rounded-[3px] border border-transparent text-[#555] hover:border-[#b8d6fb] hover:bg-[#ebf3fd]">
      <svg width="9" height="9" aria-hidden="true"><path d="M1 1l7 7M8 1L1 8" stroke="currentColor" strokeWidth="1.600" /></svg>
    </button>
  );
}

/** The balloon above the tray that offers the tour to a first-time visitor. */
function Offer() {
  const { start, end } = useTour.getState();
  return (
    <motion.aside {...enter} aria-label="Getting Started" className="balloon balloon-tail absolute bottom-[50px] right-2 z-[55] w-[min(330px,calc(100vw-16px))] origin-bottom-right p-3">
      <div className="flex items-start gap-2.5">
        <Icon name="info" size={22} className="mt-px shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-bold text-heading">{tourWelcome().title}</h2>
          <p className="mt-1 leading-snug text-[#333]">{tourWelcome().body}</p>
        </div>
        <Close label="Close" onClick={end} />
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button className="btn" onClick={end}>No thanks</button>
        <button className="btn btn-default" onClick={start}>Show me around</button>
      </div>
    </motion.aside>
  );
}

/** One step of the tour. It can fold into a small tab, so it never sits in the way of a demo. */
function Step({ index }: { index: number }) {
  const [folded, setFolded] = useState(false);
  const narrow = useSystemStore((s) => s.viewport.w < 900);
  const { go, end } = useTour.getState();
  const step = tourSteps()[index];
  const last = index === TOUR_LENGTH - 1;
  // On the last step the Start menu opens at the bottom left; on a narrow screen the card moves up out of its way.
  const top = last && narrow;
  const where = top ? "top-2 right-2 origin-top-right" : "bottom-[50px] right-2 origin-bottom-right";
  const count = `${index + 1} of ${TOUR_LENGTH}`;

  if (folded)
    return (
      <motion.button {...enter} data-flyout onClick={() => setFolded(false)} aria-label={`Show the tour, step ${count}`} className={cn("balloon absolute z-[55] flex items-center gap-2 px-3 py-1.5", where)}>
        <Icon name="info" size={16} />
        <span>Tour · {count}</span>
      </motion.button>
    );

  return (
    // data-flyout: clicking the card must not close the Start menu that the last step opens.
    <motion.aside {...enter} data-flyout aria-label="Getting Started tour" className={cn("balloon absolute z-[55] w-[min(340px,calc(100vw-16px))] p-3", where)}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="text-[11px] text-[#666]">Getting Started · {count}</p>
          <h2 className="mt-0.5 font-bold text-heading">{step.title}</h2>
          <p className="mt-1 leading-snug text-[#333]">{step.body}</p>
        </div>
        <button aria-label="Fold the tour away" title="Fold away" onClick={() => setFolded(true)} className="-mt-1 grid size-6 shrink-0 place-items-center rounded-[3px] border border-transparent text-[#555] hover:border-[#b8d6fb] hover:bg-[#ebf3fd]">
          <svg width="9" height="9" aria-hidden="true"><path d="M1 6h7" stroke="currentColor" strokeWidth="1.600" /></svg>
        </button>
        <Close label="End the tour" onClick={end} />
      </div>
      {last && (
        <div className="mt-2.5 flex gap-2">
          <button className="btn" onClick={() => useWindowStore.getState().open("resume")}><Icon name="pdf" size={16} /> Resume</button>
          <button className="btn" onClick={() => useWindowStore.getState().open("contact")}><Icon name="mail" size={16} /> Contact</button>
        </div>
      )}
      <div className="mt-3 flex items-center gap-2">
        <ol className="mr-auto flex gap-1" aria-hidden="true">
          {tourSteps().map((s, i) => <li key={s.id} className={cn("size-[7px] rounded-full", i === index ? "bg-[#3c7fb1]" : i < index ? "bg-[#9cc0de]" : "bg-[#d5dde6]")} />)}
        </ol>
        {index > 0 && <button className="btn !min-w-0" onClick={() => go(index - 1)}>Back</button>}
        <button className="btn btn-default" onClick={() => (last ? end() : go(index + 1))}>{last ? "Finish" : "Next"}</button>
      </div>
    </motion.aside>
  );
}

/**
 * The notifications above the tray. Getting Started is offered once, on a visitor's
 * first arrival at the desktop, and can be taken again from the Start menu.
 */
export function Tour() {
  const offered = useTour((s) => s.offered);
  const step = useTour((s) => s.step);
  const brief = useBrief((s) => s.project);

  useEffect(() => {
    // Someone who followed a link to one window came for that window, so the tour waits.
    if (window.location.hash) return;
    // Nor does it greet the owner, signed in to edit.
    if (document.cookie.split("; ").includes("portfolio_editor=1") || window.location.search.includes("editor=")) return;
    const timer = setTimeout(() => useTour.getState().greet(), 1400);
    return () => {
      clearTimeout(timer);
      // Shutting down leaves the desktop; the tour does not survive that.
      useTour.setState({ offered: false, step: null });
      useBrief.getState().hide();
    };
  }, []);

  return (
    // One notification at a time: a project's brief takes the place of the tour, which comes back when it closes.
    <AnimatePresence>
      {brief ? <ProjectBrief key={`brief-${brief}`} id={brief} /> : offered ? <Offer key="offer" /> : step !== null && <Step key={`step-${step}`} index={step} />}
    </AnimatePresence>
  );
}
