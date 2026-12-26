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

const Heading = ({ left, right }: { left: ReactNode; right?: string }) => (
  <p className="flex justify-between gap-4 break-inside-avoid">
    <span>{left}</span>
    {right && <span className="shrink-0 text-[#555]">{right}</span>}
  </p>
);

const Points = ({ points }: { points: string[] }) =>
  points.length ? (
    <ul className="mt-0.5 list-disc space-y-0.5 pl-5 marker:text-[#1c4d7c]">
      {points.map((t, i) => <li key={i} className="break-inside-avoid">{t}</li>)}
    </ul>
  ) : null;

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
          <Block title="Experience">
            {p.resume.experience.map((job, i) => (
              <div key={i} className="mb-4">
                <Heading left={<><strong className="font-semibold">{job.role}</strong>{job.org && `, ${job.org}`}{job.place && <span className="text-[#555]">, {job.place}</span>}</>} right={job.date} />
                <Points points={job.points} />
                {job.projects.map((x, j) => (
                  <div key={j} className="mt-2 break-inside-avoid">
                    <p><strong className="font-semibold text-[#1c4d7c]">{x.name}</strong>{x.tagline && <span className="text-[#555]">: {x.tagline}</span>}</p>
                    <Points points={x.points} />
                  </div>
                ))}
              </div>
            ))}
          </Block>
          {p.resume.projects.length > 0 && (
            <Block title="Projects">
              {p.resume.projects.map((x, i) => (
                <div key={i} className="mb-2.5 break-inside-avoid">
                  <Heading left={<><strong className="font-semibold">{x.name}</strong>{x.context && <span className="text-[#555]">, {x.context}</span>}</>} right={x.date} />
                  <Points points={x.points} />
                </div>
              ))}
            </Block>
          )}
          {p.resume.education.length > 0 && (
            <Block title="Education">
              {p.resume.education.map((e, i) => (
                <div key={i} className="mb-2 break-inside-avoid">
                  <Heading left={<><strong className="font-semibold">{e.degree}</strong>{e.school && `, ${e.school}`}</>} right={e.date} />
                  {e.detail && <p>{e.detail}</p>}
                </div>
              ))}
            </Block>
          )}
          <Block title="Skills">
            {p.skills.map((g) => <p key={g.label}><strong className="font-semibold">{g.label}:</strong> {g.items.map((s) => s.name).join(", ")}</p>)}
          </Block>
          <Block title="Certifications">
            {p.certifications.map((c) => <p key={c.title}><strong className="font-semibold">{c.title}</strong>, {c.detail}</p>)}
          </Block>
        </article>
      </div>
    </div>
  );
}
