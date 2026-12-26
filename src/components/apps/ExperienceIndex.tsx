"use client";

import { motion } from "framer-motion";
import { portfolio } from "@/config/portfolio.data";
import { ControlPanelLayout } from "./shared/ControlPanelLayout";
import { overallScore } from "./shared/score";

export default function ExperienceIndex() {
  return (
    <ControlPanelLayout links={["skills", "hobbies", "goals", "journey"]}>
      <h3 className="text-[16px] text-heading">Rate and improve my performance</h3>
      <p className="mt-1.5 max-w-[60ch]">The Experience Index rates my personality on a scale from 1.0 to 7.9. As on a real PC, the base score is set by the lowest subscore.</p>
      <div className="mt-5 flex items-stretch gap-4 max-md:flex-col">
        <table className="flex-1 border border-[#cfd8e3] text-left">
          <thead className="bg-[linear-gradient(#fff,#f1f3f5)] text-[#4c607a]">
            <tr><th className="px-3 py-1.5 font-normal">Component</th><th className="px-3 py-1.5 font-normal">What is rated</th><th className="px-3 py-1.5 font-normal">Subscore</th></tr>
          </thead>
          <tbody>
            {portfolio.traits.map((t, i) => (
              <tr key={i} className="border-t border-[#eef1f5] align-top">
                <td className="px-3 py-2.5">{t.name}</td>
                <td className="px-3 py-2.5 text-[#444]">{t.detail}</td>
                <td className="w-28 px-3 py-2.5">
                  <span className="text-[14px] font-semibold tabular-nums">{t.score.toFixed(1)}</span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-[2px] border border-[#9aa8b5] bg-[#eef1f4]" aria-hidden="true">
                    <motion.span
                      className="block h-full w-full origin-left bg-[linear-gradient(#b6f2a0,#3fb52c_50%,#2c9a1c_51%,#6ddc57)]"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: t.score / 7.9 }}
                      transition={{ duration: 0.7, delay: 0.15 + i * 0.07, ease: [0.23, 1, 0.32, 1] }}
                    />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid w-36 shrink-0 place-items-center rounded-[4px] border border-[#1b4f86] bg-[linear-gradient(#7cc0f3,#2b78bf_49%,#185a9b_50%,#2f86cf)] p-4 text-center text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.45)] max-md:w-full">
          <div>
            <p className="text-[46px] font-light leading-none tabular-nums">{overallScore().toFixed(1)}</p>
            <p className="mt-2">Base score</p>
            <p className="text-[11px]">Set by the lowest subscore</p>
          </div>
        </div>
      </div>
    </ControlPanelLayout>
  );
}
