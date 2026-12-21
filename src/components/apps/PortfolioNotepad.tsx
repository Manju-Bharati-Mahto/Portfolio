"use client";

import { useEffect, useState } from "react";
import type { AppProps } from "@/config/apps.registry";
import AboutNotepad from "./AboutNotepad";

export default function PortfolioNotepad(props: AppProps) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/portfolio.txt", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Could not open portfolio.txt");
        return response.text();
      })
      .then(setText)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  if (failed) return <p className="p-3">Couldn’t load the story. <a href="/portfolio.txt" className="underline">Open portfolio.txt directly</a></p>;
  if (text === null) return <p className="p-3">Opening portfolio.txt…</p>;
  return <AboutNotepad {...props} label="portfolio.txt" text={text} />;
}
