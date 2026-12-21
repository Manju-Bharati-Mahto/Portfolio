"use client";

import { FileDown } from "lucide-react";
import { say } from "../data/common";
import { Button } from "./button";

/** The real app prints the page to a PDF. Printing here would print the whole portfolio, so it says so instead. */
export function PrintButton({ label = "Export PDF" }: { label?: string }) {
  return (
    <Button onClick={() => say("The real app prints this page to a PDF. The demo does not open the print window.")}>
      <FileDown className="h-4 w-4" /> {label}
    </Button>
  );
}
