"use client";

import { RefreshCw, Radar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { say } from "../../data/common";
import { runDetectionAction } from "../../pages/crisis/actions";
import { fetchNowAction } from "../../pages/listening/actions";
import { Button } from "../../ui/button";
import { Bar } from "../../ui/progress";

const STEPS = {
  fetch: ["Reading topics", "Checking sources", "Matching keywords", "Saving mentions"],
  detect: ["Counting mentions", "Comparing with the baseline", "Scoring risk", "Updating events"],
};

/** The real app starts a background job and shows its progress. Here the same steps run on the demo's own data. */
export function JobButton({ brandId, kind, variant = "primary" }: { brandId: string; kind: "fetch" | "detect"; variant?: "primary" | "secondary" }) {
  const [step, setStep] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finish = async () => {
    if (kind === "fetch") {
      const r = await fetchNowAction(brandId);
      if (r.ok) say(`${r.data.found} new sample ${r.data.found === 1 ? "mention" : "mentions"}${r.data.sources.length ? ` on ${r.data.sources.join(", ")}` : ""}. The demo contacts no network.`);
      else setError(r.error);
    } else {
      const r = await runDetectionAction(brandId);
      if (r.ok) say(r.data.opened ? `Detection opened ${r.data.opened} crisis ${r.data.opened === 1 ? "event" : "events"}.` : r.data.touched ? `${r.data.touched} open ${r.data.touched === 1 ? "event" : "events"} updated. Nothing new.` : "No scope is above its thresholds.");
      else setError(r.error);
    }
    setStep(null);
  };
  const go = (n: number) => {
    if (n === 4) return void finish();
    setStep(n);
    timer.current = setTimeout(() => go(n + 1), 260);
  };

  const busy = step != null;
  const pct = busy ? step * 25 : 0;
  const Icon = kind === "fetch" ? RefreshCw : Radar;
  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant={variant} onClick={() => { setError(null); go(0); }} loading={busy} disabled={busy}>
        {!busy && <Icon className="h-4 w-4" />}
        {busy ? `${kind === "fetch" ? "Fetching" : "Detecting"} ${pct ? `${pct}%` : "…"}` : kind === "fetch" ? "Fetch now" : "Run detection"}
      </Button>
      {busy && (
        <div className="w-48" role="status" aria-live="polite">
          <Bar value={Math.max(4, pct)} className="h-1.5" color="var(--brand)" />
          <div className="mt-0.5 truncate text-right text-[12.5px] text-text-3">{STEPS[kind][step]}</div>
        </div>
      )}
      {error && <div className="max-w-64 text-right text-[13px] text-critical-ink">{error}</div>}
    </div>
  );
}
