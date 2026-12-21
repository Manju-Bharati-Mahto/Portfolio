import { Download, Square, Bug } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { uid } from "../../../../session";
import { fmt10, tone10 } from "../ui";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { useConfirm } from "../../ui/confirm";
import { Callout } from "../../ui/feedback";
import { Input } from "../../ui/input";
import { Metric, MetricStrip } from "../../ui/metric";
import { Segmented } from "../../ui/tabs";
import { downloadCsv } from "@/lib/demos/nerveseo-format";
import { RULES } from "@/lib/demos/nerveseo-optimizer-crawl-rules";
import { DEFAULT_PAGES, PAGE_LIMITS, timeCapFor } from "@/lib/demos/nerveseo-optimizer-crawl-scope";
import { crawlSteps, recordOf, startAddress } from "@/lib/demos/nerveseo-optimizer-crawl-live";
import type { CrawlEvent, CrawlListItem, CrawlSummary, PageResult, Skip } from "@/lib/demos/nerveseo-optimizer-crawl-types";
import { FlagsPanel, PageDetail, PagesTable, PastCrawls, pathOf, ProgressPanel, SiteMap } from "./panels";
import { CrawlStage, type StageHandle } from "./stage";
import { deleteCrawlAction, openCrawl, saveCrawlAction } from "../actions";

type Status = "idle" | "running" | "done" | "cancelled" | "failed";
type Store = {
  id: string | null;
  startUrl: string;
  domain: string;
  maxPages: number;
  crawlDelayMs: number | null;
  robots: "found" | "missing" | null;
  startedAt: number | null;
  finishedAt: number | null;
  timeCapMs: number;
  pages: PageResult[];
  skips: Skip[];
  queued: number;
  fetching: string | null;
  summary: CrawlSummary | null;
  status: Status;
  error: string | null;
  replay: boolean;
};
const scrollBehavior = (): ScrollBehavior => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const empty = (maxPages = DEFAULT_PAGES): Store => ({ id: null, startUrl: "", domain: "", maxPages, crawlDelayMs: null, robots: null, startedAt: null, finishedAt: null, timeCapMs: timeCapFor(maxPages), pages: [], skips: [], queued: 0, fetching: null, summary: null, status: "idle", error: null, replay: false });

export function CrawlerWorkspace({ crawls, openId }: { crawls: CrawlListItem[]; openId: string | null }) {
  const { confirm, confirmDialog } = useConfirm();
  const stage = useRef<StageHandle>(null);
  /** The crawl while it runs. `st` is the copy that is on the screen, updated a few times a second. */
  const store = useRef<Store>(empty());
  const [st, setSt] = useState<Store>(empty);
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const player = useRef<{ timer: ReturnType<typeof setTimeout> | undefined } | null>(null);
  const [url, setUrl] = useState("");
  const [limit, setLimit] = useState<string>(String(DEFAULT_PAGES));
  const [formError, setFormError] = useState<string | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const pages = st.pages;
  const running = st.status === "running";

  const show = useCallback(() => setSt({ ...store.current, pages: [...store.current.pages], skips: [...store.current.skips] }), []);
  const flush = useCallback(
    (immediate = false) => {
      if (immediate && flushTimer.current) {
        clearTimeout(flushTimer.current);
        flushTimer.current = null;
      }
      if (immediate) return show();
      flushTimer.current ??= setTimeout(() => {
        flushTimer.current = null;
        show();
      }, 250);
    },
    [show],
  );
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  // Leaving the page ends the crawl.
  useEffect(
    () => () => {
      clearTimeout(player.current?.timer);
      if (flushTimer.current) clearTimeout(flushTimer.current);
    },
    [],
  );

  const handle = useCallback(
    (e: CrawlEvent) => {
      const s = store.current;
      switch (e.type) {
        case "start":
          Object.assign(s, { id: e.id, domain: e.domain, startUrl: e.startUrl, maxPages: e.maxPages, crawlDelayMs: e.crawlDelayMs, robots: e.robots, timeCapMs: e.timeCapMs, queued: 1 });
          return flush(true);
        case "queue":
          s.queued = e.queued;
          return flush();
        case "fetching":
          s.fetching = e.url;
          s.queued = Math.max(0, s.queued - 1);
          return flush();
        case "page":
          s.pages[e.page.index] = { ...e.page, touches: [], flags: [], score: null, linksChecked: 0 };
          stage.current?.addPage({ index: e.page.index, url: e.page.finalUrl, status: e.page.status, blocks: e.page.blocks, title: e.page.title, error: e.page.error, ttfbMs: e.page.timing.ttfbMs });
          return flush();
        case "touch": {
          const p = s.pages[e.page];
          s.pages[e.page] = { ...p, touches: [...p.touches, e.touch] };
          return stage.current?.addTouch(e.page, e.touch);
        }
        case "flag": {
          const p = s.pages[e.page];
          s.pages[e.page] = { ...p, flags: [...p.flags, e.flag] };
          return flush();
        }
        case "score":
          s.pages[e.page] = { ...s.pages[e.page], score: e.score, linksChecked: e.linksChecked };
          stage.current?.completePage(e.page);
          return flush();
        case "skip":
          s.skips.push(e.skip);
          return flush();
      }
    },
    [flush],
  );

  const finish = useCallback(
    (status: "done" | "cancelled") => {
      const s = store.current;
      player.current = null;
      const record = recordOf({ id: s.id ?? uid(), input: s.startUrl, maxPages: s.maxPages, pages: s.pages, skips: s.skips, status, createdAt: new Date(s.startedAt ?? Date.now()), finishedAt: new Date() });
      Object.assign(s, { status, summary: record.summary, finishedAt: Date.now(), fetching: null });
      stage.current?.end();
      flush(true);
      if (s.pages.length) void saveCrawlAction(record);
    },
    [flush],
  );

  const start = () => {
    if (running) return;
    setFormError(null);
    if (!url.trim()) return setFormError("Enter a website URL.");
    const maxPages = Number(limit);
    const startedAt = Date.now();
    const id = uid();
    let steps: ReturnType<typeof crawlSteps>;
    try {
      startAddress(url);
      steps = crawlSteps(id, url, maxPages, new Date(startedAt).toISOString());
    } catch (e) {
      return setFormError(e instanceof Error ? e.message : "The crawl could not start.");
    }
    store.current = { ...empty(maxPages), id, status: "running", startUrl: startAddress(url), startedAt };
    setShown(null);
    setNow(startedAt);
    stage.current?.reset();
    flush(true);
    const run: { timer: ReturnType<typeof setTimeout> | undefined } = { timer: undefined };
    clearTimeout(player.current?.timer);
    player.current = run;
    const next = () => {
      // Steps without a wait belong together and are played in one go.
      for (;;) {
        const step = steps.next();
        if (step.done) return finish("done");
        handle(step.value.event);
        if (step.value.wait) {
          run.timer = setTimeout(next, step.value.wait);
          return;
        }
      }
    };
    next();
  };
  const stop = () => {
    clearTimeout(player.current?.timer);
    finish("cancelled");
  };

  const replay = useCallback(
    (id: string) => {
      clearTimeout(player.current?.timer);
      player.current = null;
      setFormError(null);
      const rec = openCrawl(id);
      if (!rec) return setFormError("Could not load that crawl.");
      store.current = {
        ...empty(rec.maxPages),
        id: rec.id,
        startUrl: rec.startUrl,
        domain: rec.domain,
        pages: rec.pages,
        skips: rec.skips,
        summary: rec.summary,
        status: rec.status === "running" ? "cancelled" : rec.status,
        startedAt: new Date(rec.createdAt).getTime(),
        finishedAt: rec.finishedAt ? new Date(rec.finishedAt).getTime() : null,
        replay: true,
      };
      setUrl(rec.startUrl);
      setShown(null);
      const sg = stage.current;
      if (sg) {
        sg.reset();
        sg.resume("replay");
        for (const p of rec.pages) {
          sg.addPage({ index: p.index, url: p.finalUrl, status: p.status, blocks: p.blocks, title: p.title, error: p.error, ttfbMs: p.timing.ttfbMs });
          for (const t of p.touches) sg.addTouch(p.index, t);
          sg.completePage(p.index);
        }
        sg.end();
      }
      flush(true);
      document.getElementById("crawler-stage")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    },
    [flush],
  );

  const opened = useRef(false);
  useEffect(() => {
    if (!openId || opened.current) return;
    const t = setTimeout(() => {
      opened.current = true;
      replay(openId);
    }, 0);
    return () => clearTimeout(t);
  }, [openId, replay]);

  const remove = async (c: CrawlListItem) => {
    if (await confirm({ title: "Delete this crawl?", description: `The stored results of ${c.startUrl} are deleted. This cannot be undone.`, confirmLabel: "Delete crawl" })) await deleteCrawlAction(c.id);
  };

  const pick = (page: number, blockId: string | null = null) => {
    stage.current?.pin(page, blockId);
    setShown(page);
    const el = document.getElementById("crawler-stage");
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  const exportFlags = () => {
    const rows: (string | number)[][] = [["Page", "HTTP status", "Optimizer score", "Severity", "Issue", "Detail", "How to fix"]];
    for (const p of st.pages) for (const f of p.flags) rows.push([p.finalUrl, p.status ?? "", p.score?.score ?? "", f.severity, RULES[f.rule].label, f.label, RULES[f.rule].fix]);
    downloadCsv(`live-crawl-${st.domain || "site"}-flags`, rows);
  };

  const elapsed = st.startedAt ? (st.finishedAt ?? now) - st.startedAt : 0;
  const shownPage = shown != null ? (pages[shown] ?? null) : null;
  const sum = st.summary;
  const total = running ? st.maxPages : pages.length;

  return (
    <>
      <Card className="mb-4">
        <CardBody className="pt-4">
          <form
            className="flex flex-col gap-2 @2xl:flex-row @2xl:items-center"
            onSubmit={(e) => {
              e.preventDefault();
              start();
            }}
          >
            <label htmlFor="crawl-url" className="sr-only">
              Website URL
            </label>
            <Input id="crawl-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="example.com or https://example.com/blog/" className="min-w-0 flex-1" disabled={running} inputMode="url" autoComplete="url" />
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] text-(--n-text-2)">Pages</span>
              <Segmented value={limit} onChange={setLimit} options={PAGE_LIMITS.map((n) => ({ value: String(n), label: String(n) }))} />
              {running ? (
                <Button key="stop" type="button" variant="danger" onClick={stop} className="ml-auto @2xl:ml-0">
                  <Square className="h-3.5 w-3.5" /> Stop
                </Button>
              ) : (
                <Button key="start" type="submit" variant="primary" className="ml-auto @2xl:ml-0">
                  <Bug className="h-4 w-4" /> Start crawl
                </Button>
              )}
            </div>
          </form>
          <p className="mt-2 text-[13px] text-(--n-text-3)">
            NerveSignalBot fetches pages of the same domain only, obeys robots.txt and Crawl-delay, sends one request at a time per host, goes 3 levels deep and checks up to 15 links per page (HEAD, then GET). Pages that need JavaScript to render show only their server HTML.
          </p>
          {formError && <p className="mt-2 text-[13.5px] text-(--n-critical-ink)">{formError}</p>}
        </CardBody>
      </Card>

      {st.status === "failed" && st.error && (
        <Callout tone="critical" className="mb-4" title="The crawl stopped">
          {st.error}
        </Callout>
      )}
      {st.replay && (
        <Callout tone="info" className="mb-4" title={`Replay of ${st.startUrl.replace(/^https?:\/\//, "")}`}>
          Stored results from {st.startedAt ? new Date(st.startedAt).toLocaleString() : "an earlier crawl"}. Start a new crawl for fresh data.
        </Callout>
      )}

      <div id="crawler-stage" className="grid scroll-mt-4 grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_340px]">
        <CrawlStage ref={stage} total={total} running={running} replaying={st.replay} onShownChange={setShown} />
        <div className="flex min-w-0 flex-col gap-4 @4xl:h-[600px]">
          <ProgressPanel pages={pages} maxPages={st.maxPages} queued={st.queued} fetching={st.fetching} elapsedMs={elapsed} timeCapMs={st.timeCapMs} crawlDelayMs={st.crawlDelayMs} robots={st.robots} skips={st.skips} status={st.status} stopReason={sum?.stopReason ?? (st.status === "cancelled" ? "Stopped before finishing" : null)} />
          <FlagsPanel pages={pages} onPick={pick} className="max-h-[420px] @4xl:max-h-none @4xl:flex-1" />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_340px]">
        <PageDetail page={shownPage} domain={st.domain} onPick={pick} />
        <SiteMap pages={pages} shown={shown} onPick={(i) => pick(i)} />
      </div>

      {pages.length > 0 && (
        <Card className="mt-4">
          <CardHeader
            title={sum ? "Crawl summary" : "Pages so far"}
            description={sum ? `${sum.stopReason ?? "Finished"} · ${Math.round(sum.durationMs / 1000)} s` : "Updates as pages are crawled"}
            actions={
              <Button size="sm" variant="secondary" onClick={exportFlags} disabled={!pages.some((p) => p.flags.length)}>
                <Download className="h-3.5 w-3.5" /> Flags CSV
              </Button>
            }
          />
          {sum && (
            <MetricStrip className="border-y border-(--n-border)">
              <Metric label="Pages crawled" value={sum.pages} sub={`${sum.ok} OK · ${sum.errors} errors · ${sum.skipped} skipped`} size="sm" />
              <Metric label="Average score" value={<Badge tone={tone10(sum.avgScore)} className="text-[16px]">{fmt10(sum.avgScore)}/10</Badge>} sub="Optimizer engine, averaged over pages" size="sm" />
              <Metric label="Flags" value={sum.flags} sub={`${sum.bySeverity.critical} critical · ${sum.bySeverity.high} high`} size="sm" />
              <Metric label="Most common issue" value={<span className="text-[15px]">{sum.byRule[0]?.label ?? "None"}</span>} sub={sum.byRule[0] ? `${sum.byRule[0].count}× across the site` : undefined} size="sm" />
            </MetricStrip>
          )}
          {sum && sum.worst.length > 0 && (
            <div className="border-b border-(--n-border) px-4 py-3">
              <div className="mb-1.5 text-[13.5px] font-medium text-(--n-text)">Fix first</div>
              <ul className="flex flex-wrap gap-2">
                {sum.worst.map((w) => (
                  <li key={w.index}>
                    <button type="button" onClick={() => pick(w.index)} className="inline-flex items-center gap-1.5 rounded-md border border-(--n-border) px-2 py-1 text-[13px] hover:border-(--n-brand)">
                      <Badge tone={tone10(w.score)}>{fmt10(w.score)}</Badge>
                      <span className="max-w-[220px] truncate font-mono text-(--n-text-2)">{pathOf(w.url)}</span>
                      <span className="text-(--n-text-3)">{w.flags} flags</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <PagesTable pages={pages} domain={st.domain} onPick={(i) => pick(i)} />
        </Card>
      )}

      <div className="mt-4">
        <PastCrawls crawls={crawls} activeId={st.replay ? st.id : null} onOpen={(id) => void replay(id)} onDelete={remove} />
      </div>
      {confirmDialog}
    </>
  );
}
