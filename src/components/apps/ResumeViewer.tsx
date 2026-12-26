"use client";

import { useState, type ReactNode } from "react";
import { portfolio as p } from "@/config/portfolio.data";
import { mediaUrl } from "@/store/useContent";

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-6">
    <h2 className="mb-2 border-b border-[#1c4d7c] pb-1 text-[15px] font-semibold text-[#1c4d7c]">{title}</h2>
    {children}
  </section>
);

export default function ResumeViewer() {
  const [zoom, setZoom] = useState(100);
  const { pdfUrl } = p.resume;

  const download = () => {
    const a = document.createElement("a");
    a.href = mediaUrl(pdfUrl);
    a.download = "";
    a.click();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="toolbar flex shrink-0 items-center gap-1 px-2 py-[3px]">
        {pdfUrl && <button onClick={download}>Download</button>}
        <button onClick={() => window.print()}>Print</button>
        <span className="mx-1 h-4 w-px bg-[#a9bfd8]" />
        <button aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 10)}>−</button>
        <span className="w-11 text-center tabular-nums">{zoom}%</span>
        <button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 10)}>+</button>
      </div>
      <div className="scroll min-h-0 flex-1 bg-[linear-gradient(#8a9097,#6d737a)] p-5 max-md:p-2">
        <article className="print-page mx-auto w-full max-w-[680px] select-text bg-white p-[clamp(20px,7%,52px)] text-[13px] leading-relaxed text-[#222] shadow-[0_2px_10px_rgba(0,0,0,0.5)]" style={{ zoom: zoom / 100 }}>
          <h1 className="text-[28px] font-light leading-tight">{p.name}</h1>
          <p className="text-[15px] text-[#444]">{p.role}</p>
          <p className="mt-1 text-[#555]">{[p.location, p.email, ...p.socials.slice(0, 2).map((s) => `${s.label}: ${s.handle}`)].filter(Boolean).join("  |  ")}</p>
          <p className="mt-4">{p.resume.summary}</p>
          <Block title="Experience and education">
            {p.journey.map((m, i) => (
              <div key={i} className="mb-3">
                <p className="flex justify-between gap-4"><span><strong className="font-semibold">{m.title}</strong>, {m.place}</span><span className="shrink-0 text-[#555]">{m.date}</span></p>
                <p>{m.detail}</p>
              </div>
            ))}
          </Block>
          <Block title="Projects">
            {p.projects.map((x) => <p key={x.id} className="mb-2"><strong className="font-semibold">{x.name}</strong>. {x.tagline}. <span className="text-[#555]">({x.stack.join(", ")})</span></p>)}
          </Block>
          <Block title="Skills">
            {p.skills.map((g) => <p key={g.label}><strong className="font-semibold">{g.label}:</strong> {g.items.join(", ")}</p>)}
          </Block>
          <Block title="Certifications">
            {p.certifications.map((c) => <p key={c.title}><strong className="font-semibold">{c.title}</strong>, {c.detail}</p>)}
          </Block>
        </article>
      </div>
    </div>
  );
}
