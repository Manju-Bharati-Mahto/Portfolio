import { FileDown } from "lucide-react";
import type { MouseEvent } from "react";
import { Button } from "./button";

/** Prints this report alone. A copy goes into a hidden frame, because printing the page itself would print the whole desktop. */
export function printReport(from: Element) {
  const page = from.closest("main")?.querySelector("[data-ui=page]");
  const shell = from.closest<HTMLElement>("[data-shell]");
  if (!page || !shell) return;
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
  document.body.append(frame);
  const doc = frame.contentDocument!;
  document.querySelectorAll("style, link[rel=stylesheet]").forEach((s) => doc.head.append(s.cloneNode(true)));
  const wrap = shell.cloneNode(false) as HTMLElement;
  wrap.classList.add("print-page");
  wrap.append(page.cloneNode(true));
  wrap.querySelectorAll(".no-print").forEach((n) => n.remove());
  doc.body.append(wrap);
  // The copied stylesheets need a moment to load
  setTimeout(() => {
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  }, 400);
}

export const PrintButton = ({ label = "Export PDF" }: { label?: string }) => (
  <Button onClick={(e: MouseEvent<HTMLButtonElement>) => printReport(e.currentTarget)}>
    <FileDown className="h-4 w-4" /> {label}
  </Button>
);
