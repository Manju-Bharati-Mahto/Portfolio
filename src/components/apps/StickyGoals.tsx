"use client";

import { DesktopNoteContent } from "@/components/os/DesktopNote";
import { motion } from "framer-motion";
import { portfolio, type GoalNote } from "@/config/portfolio.data";

const PAPER: Record<GoalNote["color"], string> = {
  yellow: "linear-gradient(#fdfdca, #fcf9a1)",
  blue: "linear-gradient(#d9f3fb, #b8dbf4)",
  green: "linear-gradient(#d2ffcc, #b1e8ae)",
  pink: "linear-gradient(#f6d3f6, #ebaeeb)",
};

/** Notes sit straight on the glass, like the Windows 7 Sticky Notes. */
export default function StickyGoals() {
  return (
    <div className="scroll h-full p-4">
      <div className="grid items-start grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4">
        {portfolio.goals.map((g, i) => (
          <motion.section
            key={g.heading}
            className="flex min-h-48 select-text flex-col shadow-[2px_4px_10px_rgba(0,0,0,0.35)]"
            style={{ background: PAPER[g.color] }}
            initial={{ opacity: 0, y: 14, rotate: i % 2 ? 2 : -2 }}
            animate={{ opacity: 1, y: 0, rotate: i % 2 ? 0.7 : -0.7 }}
            transition={{ duration: 0.28, delay: 0.06 * i, ease: [0.23, 1, 0.32, 1] }}
          >
            <h3 className="bg-black/[0.06] px-3 py-1.5 font-semibold">{g.heading}</h3>
            <ul className="space-y-2 p-3 text-[17px] leading-snug [font-family:'Segoe_Print','Bradley_Hand','Comic_Sans_MS',cursive]">
              {g.lines.map((l, j) => <li key={j}>{l}</li>)}
            </ul>
          </motion.section>
        ))}
        <section className="select-text text-[#3a3613] shadow-[2px_4px_10px_rgba(0,0,0,0.35)]" style={{ background: PAPER.yellow, rotate: "-0.7deg" }}>
          <DesktopNoteContent />
        </section>
      </div>
    </div>
  );
}
