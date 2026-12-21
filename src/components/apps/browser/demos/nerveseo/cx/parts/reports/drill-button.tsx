"use client";

import type { ReactNode } from "react";
import type { DrillSpec } from "../../model/reports/model";
import { useReport } from "./kit";

export function DrillButton({ spec, className, title = "Click to see the details", children }: { spec: DrillSpec; className?: string; title?: string; children: ReactNode }) {
  const { openDrill } = useReport();
  return (
    <button type="button" onClick={() => openDrill(spec)} className={className} title={title}>
      {children}
    </button>
  );
}
