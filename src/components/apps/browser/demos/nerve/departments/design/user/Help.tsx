"use client";
import { useState } from "react";
import { Award, BarChart2, BookOpen, ChevronDown, ClipboardList, Keyboard, LayoutGrid, MessageCircle } from "lucide-react";
import { SUPPORT } from "@/lib/demos/nerve-dept-design-seed";
import { useNavigate } from "../../../main/host";
import { cx } from "../../../main/ui";
import { C } from "../bits";
import { tabPath } from "./Shell";

const LINKS = [[ClipboardList, "Submit Daily Report", "Log your work for today", "daily-reports", "#1B6CA8"], [BarChart2, "View Analytics", "See your hours and trends", "analytics", "#00827F"], [Award, "Self Appraisal", "Submit your KRA scores", "self-appraisal", "#7B3F9E"], [LayoutGrid, "Design Gallery", "Browse and upload designs", "gallery", "#A5832A"]] as const;
const FAQS = [
  ["How do I submit my daily report?", "Go to Daily Reports in the sidebar. Fill in your work rows (type of work, specific task, time and any collaborators), then choose Submit Report. A report locks once it is submitted."],
  ["Can I edit a submitted report?", "No. Once submitted, a report cannot be edited. Check every entry before you submit."],
  ["What happens to work I paused?", "When you submit, paused work moves to your next working day's report and its timer starts again from zero, so each day only counts its own hours."],
  ["When is the self appraisal window?", "From the 20th to the last day of each month. You can submit once per month."],
  ["How does peer marking work?", "When your admin turns on peer marking, you can rate colleagues on the KRA parameters. Colleagues never see who gave which score."],
  ["How do I log collaboration work?", "On the Dashboard, choose Add Member in the Team Collaboration card. It adds an entry to today's draft report, tagged to your colleague."],
  ["How do I upload designs to the gallery?", "Open Design Gallery and choose Upload Design. Fill in the title, category and tags, then attach your image. The whole team sees it straight away."],
  ["What does the Work Analytics chart show?", "Your hours for each day or month. Dark blue is a submitted report, light blue is a draft, and stripes mean no data. Choose a submitted bar to see that day's full report."],
];
const FEATURES = [["Daily Reports", "Log work hours with type, task, time and collaborators."], ["Work Analytics", "Charts of your hours by week and month."], ["Design Gallery", "Upload, browse and vote on the team's design work."], ["KRA Appraisal", "Mark yourself and your peers on performance parameters."], ["Project Tracker", "See and finish the projects you are part of."], ["Team Collaboration", "Tag colleagues in your daily reports."]];
const head = "flex items-center gap-2 text-sm font-extrabold text-(--bp-700)";

export default function Help() {
  const go = useNavigate();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="max-w-2xl space-y-6">
      <div><h1 className={C.h1}>Help &amp; Support</h1><p className="mt-0.5 text-sm font-semibold text-(--bp-600)">Learn how to use the Design Portal and find answers fast.</p></div>
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
        {LINKS.map(([Icon, title, text, tab, color]) => (
          <button key={tab} type="button" onClick={() => go(tabPath(tab))} className={cx(C.card, "flex items-start gap-3 p-4 text-left hover:border-(--bp-300)")}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${color}22` }}><Icon className="h-4 w-4" style={{ color }} /></span>
            <span><span className="block text-sm font-bold text-(--bp-700)">{title}</span><span className={cx(C.note, "mt-0.5 block")}>{text}</span></span>
          </button>
        ))}
      </div>
      <section className={cx(C.card, "overflow-hidden")}>
        <h2 className={cx(head, "border-b border-gray-100 px-5 py-4")}><BookOpen className="h-4 w-4" /> Frequently Asked Questions</h2>
        <div className="divide-y divide-gray-100">
          {FAQS.map(([q, a], i) => (
            <div key={q}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-gray-50"><span className="text-sm font-bold text-(--bp-700)">{q}</span><ChevronDown className={cx("h-4 w-4 shrink-0 text-gray-400 transition-transform", open === i && "rotate-180")} /></button>
              {open === i && <p className="px-5 pb-4 text-sm leading-relaxed text-gray-600">{a}</p>}
            </div>
          ))}
        </div>
      </section>
      <section className={cx(C.card, "p-5")}>
        <h2 className={cx(head, "mb-4")}><Keyboard className="h-4 w-4" /> Keyboard Shortcuts</h2>
        <div className="space-y-2.5">{[["⌘F or Ctrl+F", "Open search for reports and projects"], ["Esc", "Close any open dialog or panel"]].map(([keys, text]) => <div key={keys} className="flex items-center justify-between gap-3"><span className="text-sm font-semibold text-(--bp-600)">{text}</span><kbd className="shrink-0 rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-1 font-mono text-xs font-bold text-gray-700">{keys}</kbd></div>)}</div>
      </section>
      <section className={cx(C.card, "p-5")}>
        <h2 className={cx(head, "mb-4")}><MessageCircle className="h-4 w-4" /> Portal Features</h2>
        <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2">{FEATURES.map(([t, d]) => <div key={t} className="rounded-xl bg-gray-50 p-3"><p className="text-xs font-bold text-(--bp-700)">{t}</p><p className="mt-0.5 text-[12px] leading-snug text-gray-600">{d}</p></div>)}</div>
      </section>
      <section className={cx(C.card, "flex flex-wrap items-center justify-between gap-3 p-5")}>
        <div><p className="text-sm font-bold text-(--bp-700)">Nerve Design Portal</p><p className={cx(C.note, "mt-0.5")}>Riverside University Knowledge Hub, v1.0</p></div>
        <p className="text-xs text-gray-600">Need help? <span className="font-semibold text-(--bp-700)">{SUPPORT}</span></p>
      </section>
    </div>
  );
}
