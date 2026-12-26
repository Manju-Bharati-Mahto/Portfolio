"use client";

import type { ReactNode } from "react";
import { Flag } from "@/components/os/Icons";
import { portfolio } from "@/config/portfolio.data";
import { useWindowStore } from "@/store/useWindowStore";
import { ControlPanelLayout, Section } from "./shared/ControlPanelLayout";
import { overallScore } from "./shared/score";

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[140px_1fr] gap-x-3 py-1 pl-3 max-md:grid-cols-[112px_1fr] max-md:pl-0"><dt>{label}:</dt><dd>{children}</dd></div>
);

export default function SystemSpecs() {
  const open = useWindowStore.getState().open;
  return (
    <ControlPanelLayout links={["personality", "projects", "resume", "personalize"]}>
      <h3 className="text-[16px] text-heading">View basic information about me</h3>
      <Section title="Edition">
        <div className="flex items-start justify-between gap-4 pl-3 max-md:pl-0">
          <div>
            <p className="text-[14px]">{portfolio.name}</p>
            <p>{portfolio.role}</p>
            <p className="text-[#555]">{portfolio.location}</p>
          </div>
          <Flag size={74} className="shrink-0" />
        </div>
      </Section>
      <Section title="System">
        <dl>
          <Row label="Rating">
            <button className="inline-flex items-center gap-2" onClick={() => open("personality")}>
              <span className="rounded-[2px] border border-[#2a5d92] bg-[linear-gradient(#6fb3ec,#1f68b0)] px-1.5 py-px font-semibold text-white">{overallScore().toFixed(1)}</span>
              <span className="link">My Experience Index</span>
            </button>
          </Row>
          {portfolio.skills.map((g) => (
            <Row key={g.label} label={g.label}>
              <span className="flex flex-wrap gap-1">{g.items.map((s, i) => <span key={i} className="rounded-[3px] border border-[#c3d3e5] bg-[linear-gradient(#fff,#e9f1fa)] px-1.5 py-px">{s}</span>)}</span>
            </Row>
          ))}
        </dl>
      </Section>
      <Section title="See it in use">
        <button className="btn ml-3 max-md:ml-0" onClick={() => open("projects")}>Browse my projects</button>
      </Section>
    </ControlPanelLayout>
  );
}
