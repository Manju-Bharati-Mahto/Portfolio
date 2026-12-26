"use client";

import { useEffect, useState } from "react";
import type { AppProps } from "@/config/apps.registry";

/**
 * Shows a book's PDF. GitHub serves files as plain downloads, so the file is fetched
 * and handed to the browser's own PDF viewer with the right type.
 */
export default function BookReader({ param }: AppProps) {
  const [pdf, setPdf] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const name = decodeURIComponent(param?.split("/").pop() ?? "book.pdf");

  useEffect(() => {
    if (!param) return;
    const controller = new AbortController();
    let made = "";
    fetch(param, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`${response.status}`);
        return response.blob();
      })
      .then((blob) => {
        made = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
        setPdf(made);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
      if (made) URL.revokeObjectURL(made);
    };
  }, [param]);

  return (
    <div className="flex h-full flex-col">
      <div className="toolbar flex shrink-0 items-center gap-1 px-2 py-[3px]">
        <button disabled={!pdf} onClick={() => pdf && window.open(pdf, "_blank", "noopener")}>Open in a new tab</button>
        {pdf ? <a className="px-1.5" href={pdf} download={name}>Download</a> : <button disabled>Download</button>}
      </div>
      <div className="relative min-h-0 flex-1 bg-[linear-gradient(#8a9097,#6d737a)]">
        {pdf ? (
          <iframe src={pdf} title={name} className="size-full border-0 bg-white" />
        ) : (
          <p className="grid h-full place-items-center px-6 text-center text-white">{failed ? "This book couldn't be opened. It may have been moved or renamed." : "Opening the book…"}</p>
        )}
      </div>
    </div>
  );
}
