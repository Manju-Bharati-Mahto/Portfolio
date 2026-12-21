"use client";

import { portfolio } from "@/config/portfolio.data";
import { useWindowStore } from "@/store/useWindowStore";

export function DesktopNoteContent() {
  const { title, lines } = portfolio.desktopNote;
  return (
    <>
      <h2 className="bg-black/[0.06] px-3 py-1.5 font-semibold">{title}</h2>
      <div className="space-y-2.5 p-3.5 text-[16px] leading-snug [font-family:'Segoe_Print','Bradley_Hand','Comic_Sans_MS',cursive]">
        {lines.map((line) => {
          const [before, after] = line.split("music app");
          return after === undefined ? <p key={line}>{line}</p> : (
            <p key={line}>{before}<button className="text-[#1a4f9c] underline underline-offset-2" onPointerDown={(e) => e.stopPropagation()} onClick={() => useWindowStore.getState().open("content", { param: "music", title: "My Music - Windows Media Player" })}>music app</button>{after}</p>
          );
        })}
      </div>
    </>
  );
}
