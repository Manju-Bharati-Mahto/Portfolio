"use client";

import { useState } from "react";
import { portfolio } from "@/config/portfolio.data";
import { Icon } from "@/components/os/Icons";
import { useWindowStore } from "@/store/useWindowStore";

const kinds = () => ["All", ...new Set(portfolio.journey.map((m) => m.kind))];

/** Life so far, as a Windows Update history. */
export default function JourneyUpdates() {
  const [kind, setKind] = useState("All");
  const [openRow, setOpenRow] = useState<number | null>(0);
  const open = useWindowStore.getState().open;
  const rows = portfolio.journey.map((m, i) => ({ ...m, i })).filter((m) => kind === "All" || m.kind === kind);
  const next = portfolio.goals.reduce((n, g) => n + g.lines.length, 0);

  return (
    <div className="scroll h-full p-5 max-md:p-4">
      <h3 className="text-[16px] text-heading">Review my update history</h3>
      <p className="mt-1 text-[#444]">Everything installed so far, newest first. Select an update to read more.</p>

      <div className="mt-4 flex items-center gap-4 border border-[#9fc79f] bg-[linear-gradient(90deg,#3f9b3a_0_10px,#f6fbf5_10px)] py-3 pl-6 pr-4">
        <Icon name="update" size={40} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px]">I am up to date</p>
          <p className="text-[#555]">{portfolio.journey.length} updates installed, {next} on the way</p>
        </div>
        <button className="btn" onClick={() => open("goals")}>See what&apos;s next</button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by type">
        {kinds().map((k) => <button key={k} aria-pressed={k === kind} data-selected={k === kind} className="item !border-[#d5dfeb] px-2.5 py-1 max-md:py-2" onClick={() => { setKind(k); setOpenRow(null); }}>{k}</button>)}
      </div>

      <div className="mt-3 border border-[#cfd8e3]">
        <div className="grid grid-cols-[1fr_92px_92px_92px] border-b border-[#d5d5d5] bg-[linear-gradient(#fff,#f1f3f5)] px-2 py-1 text-[#4c607a] max-md:hidden">
          <span>Name</span><span>Status</span><span>Type</span><span>Date installed</span>
        </div>
        {rows.map((m) => {
          const isOpen = openRow === m.i;
          return (
            <div key={m.i} className="border-b border-[#eef1f5] last:border-0">
              <button aria-expanded={isOpen} data-selected={isOpen} className="item grid w-full grid-cols-[1fr_92px_92px_92px] items-center px-2 py-1.5 text-left max-md:grid-cols-[1fr_auto] max-md:py-3" onClick={() => setOpenRow(isOpen ? null : m.i)}>
                <span className="min-w-0 truncate pr-3">{m.title}, {m.place}</span>
                <span className="max-md:hidden">Successful</span>
                <span className="max-md:hidden">{m.kind}</span>
                <span className="tabular-nums">{m.date || <span aria-hidden="true" className="max-md:hidden">–</span>}</span>
              </button>
              {isOpen && <p className="blink-in max-w-[68ch] select-text px-3 pb-3 pt-2 leading-relaxed text-[#333]">{m.detail}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
