import { Gauge, RotateCw, Square } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { remeasureCwv, startAudit, stopAudit } from "./actions";
import { isActive } from "@/lib/demos/nerveseo-data";
import { runningCrawl } from "@/lib/demos/nerveseo-site-audit-data";
import { useData } from "../store";
import { cn } from "@/lib/cn";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Callout, Spinner } from "../ui/feedback";

/** The running job, with what the crawler has seen so far. */
function useCrawlJob(jobId: string | null) {
  const data = useData();
  const job = data.jobs.find((j) => j.id === jobId) ?? null;
  return job && { ...job, live: job.project_id ? (runningCrawl(data.siteAudit, job.project_id)?.live ?? null) : null };
}

const STEPS = ["robots.txt & sitemaps", "Crawl pages", "Site-wide checks", "Links & resources", "Core Web Vitals", "Analysis"];
function stepOf(phase: string | null | undefined, status: string | undefined) {
  if (!phase || status === "queued") return -1;
  if (/robots\.txt$|Reading/.test(phase) && !/HTTPS/.test(phase)) return 0;
  if (phase === "Crawling" || /^Crawled/.test(phase)) return 1;
  if (/HTTPS|canonical/.test(phase)) return 2;
  if (/images|external|slow/i.test(phase)) return 3;
  if (/Web Vitals/.test(phase)) return 4;
  return 5;
}

const elapsed = (from: string | null | undefined, now: number) => {
  if (!from || !now) return "0s";
  const s = Math.max(0, Math.round((now - new Date(from).getTime()) / 1000));
  return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`;
};

export function CrawlProgress({ projectId, jobId, limit, hasPrevious }: { projectId: string; jobId: string; limit: number; hasPrevious: boolean }) {
  const [stopping, startStop] = useTransition();
  const [stopRequested, setStopRequested] = useState(false);
  const [now, setNow] = useState(0);
  const job = useCrawlJob(jobId);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    const first = setTimeout(() => setNow(Date.now()), 0);
    return () => {
      clearInterval(t);
      clearTimeout(first);
    };
  }, []);
  const live = job?.live ?? null;
  const crawled = live?.crawled ?? job?.progress ?? 0;
  const cap = live?.limit ?? limit;
  const discovered = live?.discovered ?? 0;
  const pct = Math.min(100, Math.round((crawled / Math.max(1, Math.min(cap, Math.max(discovered, crawled)))) * 100));
  const phase = job?.status === "queued" ? "Waiting for a crawler slot…" : (live?.phase ?? job?.message ?? "Starting…");
  const crawling = !live?.phase || live.phase === "Crawling";
  const secs = job?.started_at && now ? Math.max(1, (now - new Date(job.started_at).getTime()) / 1000) : 0;
  const rate = secs ? crawled / secs : 0;

  return (
    <Card className="mb-4 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-(--n-border) px-4 py-3">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-(--n-good) opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-(--n-good)" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-(--n-text)">{stopRequested ? "Stopping – analyzing the pages crawled so far…" : job?.status === "queued" ? "Crawl queued" : "Crawling your site"}</div>
          <div className="truncate text-[13.5px] text-(--n-text-3)">{crawling && job?.status === "running" ? "Following internal links breadth-first from the start URL" : phase}</div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          loading={stopping}
          disabled={stopRequested || !job || job.status === "done"}
          onClick={() =>
            startStop(async () => {
              const res = await stopAudit(projectId, jobId);
              if (res.ok) setStopRequested(true);
            })
          }
          title="Stop crawling and keep the results for the pages crawled so far"
        >
          <Square className="h-3 w-3" /> Stop
        </Button>
      </div>
      <ol className="scroll-thin flex gap-1 overflow-x-auto border-b border-(--n-border) px-4 py-2.5" aria-label="Audit phases">
        {STEPS.map((label, i) => {
          const cur = stepOf(live?.phase ?? job?.message, job?.status);
          const state = i < cur ? "done" : i === cur ? "active" : "todo";
          return (
            <li key={label} className="flex shrink-0 items-center gap-1.5 text-[13px]">
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[11.5px] font-semibold",
                  state === "done" ? "bg-(--n-good-soft) text-(--n-good-ink)" : state === "active" ? "bg-(--n-brand) text-white" : "bg-(--n-surface-3) text-(--n-text-3)",
                )}
              >
                {state === "done" ? "✓" : i + 1}
              </span>
              <span className={cn(state === "active" ? "font-medium text-(--n-text)" : state === "done" ? "text-(--n-text-2)" : "text-(--n-text-3)")}>{label}</span>
              {i < STEPS.length - 1 && <span className="mx-1.5 h-px w-5 bg-(--n-border-strong)" aria-hidden />}
            </li>
          );
        })}
      </ol>
      <div className="grid gap-4 px-4 py-4 @4xl:grid-cols-[1fr_1.2fr]">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-[29px] leading-none font-semibold tracking-tight text-(--n-text) tabular-nums">
              {crawled.toLocaleString()}
              <span className="ml-1 text-[15px] font-normal text-(--n-text-3)">/ {Math.min(cap, Math.max(discovered, crawled)).toLocaleString()} pages</span>
            </div>
            <span className="tabular-nums text-[14px] text-(--n-text-2)">{crawling ? `${pct}%` : <Spinner className="h-3.5 w-3.5" />}</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-(--n-surface-3)" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className={cn("h-full rounded-full bg-(--n-brand) transition-[width] duration-700", !crawling && "animate-pulse")} style={{ width: `${crawling ? pct : 100}%` }} />
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[13.5px] @2xl:grid-cols-4 @4xl:grid-cols-2 @6xl:grid-cols-4">
            <div>
              <dt className="text-(--n-text-3)">Elapsed</dt>
              <dd className="tabular-nums font-medium text-(--n-text)">{elapsed(job?.started_at, now)}</dd>
            </div>
            <div>
              <dt className="text-(--n-text-3)">Discovered</dt>
              <dd className="tabular-nums font-medium text-(--n-text)">{discovered.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-(--n-text-3)">Broken so far</dt>
              <dd className={cn("tabular-nums font-medium", (live?.broken ?? 0) > 0 ? "text-(--n-critical-ink)" : "text-(--n-text)")}>{(live?.broken ?? 0).toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-(--n-text-3)">Speed</dt>
              <dd className="tabular-nums font-medium text-(--n-text)">{rate ? `${(rate * 60).toFixed(0)} pages/min` : "n/a"}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[13px] text-(--n-text-3)">
            NerveSignalBot respects robots.txt and crawl delays, so larger sites take a few minutes. {hasPrevious ? "The report below shows the previous crawl until this one finishes." : "You can leave this page – you'll get a notification when the audit is ready."}
          </p>
          {job?.status === "failed" && (
            <Callout tone="critical" className="mt-3" title="Crawl failed">
              {job.error}
            </Callout>
          )}
        </div>
        <div className="min-w-0">
          <div className="mb-1.5 text-[13px] font-medium text-(--n-text-2)">Recently crawled</div>
          <ul className="divide-y divide-(--n-border) rounded-md border border-(--n-border) text-[13.5px]">
            {(live?.recent ?? []).length === 0 && <li className="px-3 py-6 text-center text-(--n-text-3)">Waiting for the first response…</li>}
            {(live?.recent ?? []).map((r, i) => (
              <li key={`${r.url}-${i}`} className="flex items-center gap-2 px-3 py-1.5">
                <span
                  className={cn(
                    "tabular-nums w-9 shrink-0 rounded px-1 text-center text-[12px] font-semibold",
                    r.status == null ? "bg-(--n-surface-3) text-(--n-text-2)" : r.status === 0 || r.status >= 400 ? "bg-(--n-critical-soft) text-(--n-critical-ink)" : r.status >= 300 ? "bg-(--n-info-soft) text-(--n-link)" : "bg-(--n-good-soft) text-(--n-good-ink)",
                  )}
                >
                  {r.status === 0 ? "ERR" : (r.status ?? "–")}
                </span>
                <span className="min-w-0 flex-1 truncate text-(--n-text-2)" title={r.url}>
                  {r.url.replace(/^https?:\/\//, "")}
                </span>
                <span className="tabular-nums shrink-0 text-(--n-text-3)">{r.ms != null ? `${r.ms} ms` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

export function RerunButton({ projectId, label = "Re-run audit", variant = "primary" }: { projectId: string; label?: string; variant?: "primary" | "secondary" }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        variant={variant}
        loading={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await startAudit(projectId);
            if (!res.ok) setError(res.error);
          })
        }
      >
        {!pending && <RotateCw className="h-3.5 w-3.5" />} {label}
      </Button>
      {error && <span className="text-[13px] text-(--n-critical-ink)">{error}</span>}
    </>
  );
}

export function RemeasureCwvButton({ projectId, crawlId, runningJobId }: { projectId: string; crawlId: string; runningJobId?: string | null }) {
  const [jobId, setJobId] = useState<string | null>(runningJobId ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const job = useCrawlJob(jobId);
  const busy = pending || (!!job && isActive(job));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        loading={busy}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await remeasureCwv(projectId, crawlId);
            if (!res.ok) setError(res.error);
            else setJobId(res.data.jobId);
          })
        }
      >
        {!busy && <Gauge className="h-3.5 w-3.5" />} {busy ? (job?.message ?? "Measuring…") : "Measure again"}
      </Button>
      {error && <span className="text-[13px] text-(--n-critical-ink)">{error}</span>}
    </div>
  );
}
