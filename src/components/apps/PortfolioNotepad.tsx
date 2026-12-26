"use client";

import type { AppProps } from "@/config/apps.registry";
import AboutNotepad from "./AboutNotepad";

/** portfolio.txt: why this portfolio looks like Windows 7. */
export default function PortfolioNotepad(props: AppProps) {
  return <AboutNotepad {...props} field="whyWindows7" label="portfolio.txt" />;
}
