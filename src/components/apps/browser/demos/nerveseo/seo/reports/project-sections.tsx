import { database } from "@/lib/demos/nerveseo-format";
import { compact, dateLabel, displayUrl, pct, timeAgo } from "@/lib/demos/nerveseo-format";
import type { ProjectReportData } from "@/lib/demos/nerveseo-reports-build";
import { jobKindLabel, JOB_STATUS } from "@/lib/demos/nerveseo-reports-kinds";
import type { ToolSummary } from "@/lib/demos/nerveseo-projects-summary-types";
import { Blocks, ComparisonTable, Panel, Sub, type ReportBlocks } from "./parts";
import { BarChart } from "../charts/bar-chart";
import { TrendChart } from "../charts/trend-chart";
import { ToolWidget, widgetTool } from "../dashboard/tool-widget";
import { AsBadge, DomainLink, KeywordLink } from "../shared/badges";
import { Badge } from "../ui/badge";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";

function ToolStatus({ summaries }: { summaries: ToolSummary[] }) {
  const active = summaries.filter((s) => s.state !== "empty");
  const empty = summaries.filter((s) => s.state === "empty");
  return (
    <div className="space-y-3">
      {active.length > 0 ? (
        <div className="grid gap-3 @2xl:grid-cols-2">
          {active.map((s, i) => (
            <ToolWidget key={`${s.tool}-${i}`} summary={s} />
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-(--n-border-strong) px-4 py-5 text-center text-[14px] text-(--n-text-3)">No tools are set up for this project yet.</p>
      )}
      {empty.length > 0 && (
        <p className="text-[13.5px] text-(--n-text-3)">
          Not set up yet: <span className="text-(--n-text-2)">{empty.map((s) => widgetTool(s).label).join(" · ")}</span>
        </p>
      )}
    </div>
  );
}

function GoogleNeeds() {
  return <p className="rounded-lg border border-dashed border-(--n-border-strong) px-4 py-5 text-center text-[14px] text-(--n-text-3)">Link this project to its Search Console site and GA4 property on Organic Traffic Insights to include this section.</p>;
}

export function ProjectSections({ d, sections }: { d: ProjectReportData; sections: string[] }) {
  const o = d.overview;
  const db = database(d.project.country).code;
  const g = d.google.state === "ready" ? d.google.snapshot : null;
  const nv = (v: number | null, f: (x: number) => string = compact) => (v == null ? "n/a" : f(v));
  const audit = [...d.audit].reverse();
  const lastAudit = d.audit[0];
  const blocks: ReportBlocks = {
    summary: {
      title: "Project summary",
      body: (
        <div className="space-y-3">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[14px] @2xl:grid-cols-4">
            {[
              ["Domain", d.project.domain],
              ["Market", `${database(d.project.country).flag} ${database(d.project.country).name}`],
              ["Device", d.project.device === "mobile" ? "Mobile" : "Desktop"],
              ["Created", dateLabel(d.project.created_at)],
              ["Location", d.project.location || "n/a"],
              ["Brand terms", d.project.brand_terms.length ? d.project.brand_terms.join(", ") : "n/a"],
              ["Competitors", d.project.competitors.length ? d.project.competitors.join(", ") : "n/a"],
            ].map(([k, v]) => (
              <div key={k} className={k === "Competitors" ? "col-span-2" : ""}>
                <dt className="text-[12.5px] text-(--n-text-3)">{k}</dt>
                <dd className="text-(--n-text)">{v}</dd>
              </div>
            ))}
          </dl>
          {g && (
            <Panel className="p-0">
              <MetricStrip>
                <Metric label={`Clicks (${g.range.days} days)`} value={nv(g.clicks)} delta={g.clicksDelta} size="sm" />
                <Metric label="Impressions" value={nv(g.impressions)} delta={g.impressionsDelta} size="sm" />
                <Metric label="Avg. position" value={nv(g.position, (x) => x.toFixed(1))} delta={g.positionDelta} upIsGood={false} size="sm" />
                <Metric label="Organic sessions" value={nv(g.sessions)} delta={g.sessionsDelta} size="sm" />
              </MetricStrip>
            </Panel>
          )}
        </div>
      ),
    },
    tools: { title: "Tool widgets", description: "Current status of every tool in the project", body: <ToolStatus summaries={d.summaries} /> },
    search: {
      title: "Search performance",
      description: g ? `Search Console clicks and GA4 organic sessions per day, ${g.range.start} → ${g.range.end}` : undefined,
      body: g ? (
        <TrendChart data={g.daily} xKey="date" xFormat="day" height={220} series={[...(g.clicks != null ? [{ key: "clicks", label: "Clicks" }] : []), ...(g.sessions != null ? [{ key: "organic", label: "Organic sessions" }] : [])]} />
      ) : (
        <GoogleNeeds />
      ),
    },
    queries: {
      title: "Top search queries",
      body: g ? (
        <MiniTable
          empty="Search Console returned no queries for this period."
          columns={[{ header: "Query" }, { header: "Clicks", align: "right" }, { header: "Impressions", align: "right" }, { header: "CTR", align: "right" }, { header: "Position", align: "right" }]}
          rows={g.topQueries.map((q) => [<KeywordLink key="k" keyword={q.query} db={db} />, compact(q.clicks), compact(q.impressions), pct(q.ctr * 100, 1), q.position.toFixed(1)])}
        />
      ) : (
        <GoogleNeeds />
      ),
    },
    pages: {
      title: "Top landing pages",
      body: g ? (
        <MiniTable
          empty="No page data for this period."
          columns={[{ header: "Page" }, { header: "Clicks", align: "right" }, { header: "Impressions", align: "right" }, { header: "Position", align: "right" }, { header: "Org. sessions", align: "right" }]}
          rows={g.topPages.map((p) => [<span key="u" className="block max-w-[320px] truncate text-(--n-text-2)">{p.path}</span>, nv(p.clicks), nv(p.impressions), nv(p.position, (x) => x.toFixed(1)), nv(p.sessions)])}
        />
      ) : (
        <GoogleNeeds />
      ),
    },
    audit: {
      title: "Site Audit",
      description: lastAudit ? `Latest crawl ${lastAudit.finishedAt ? dateLabel(lastAudit.finishedAt) : ""} · ${compact(lastAudit.pages)} pages` : undefined,
      body: lastAudit ? (
        <div className="space-y-3">
          <Panel className="p-0">
            <MetricStrip>
              <Metric label="Site Health" value={lastAudit.health == null ? "n/a" : `${lastAudit.health}%`} size="sm" />
              <Metric label="Errors" value={compact(lastAudit.errors)} size="sm" />
              <Metric label="Warnings" value={compact(lastAudit.warnings)} size="sm" />
              <Metric label="Notices" value={compact(lastAudit.notices)} size="sm" />
            </MetricStrip>
          </Panel>
          {audit.length > 1 && <TrendChart data={audit.map((c) => ({ date: (c.finishedAt ?? "").slice(0, 10), health: c.health }))} xKey="date" xFormat="day" yFormat="number" height={180} series={[{ key: "health", label: "Site Health %" }]} />}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-(--n-border-strong) px-4 py-5 text-center text-[14px] text-(--n-text-3)">No completed Site Audit crawl for this project yet.</p>
      ),
    },
    rankings: {
      title: "Tracked keyword rankings",
      description: d.rankings?.day ? `Position Tracking · ${dateLabel(d.rankings.day)}${d.rankings.previousDay ? ` vs ${dateLabel(d.rankings.previousDay)}` : ""}` : undefined,
      body: d.rankings?.rows.length ? (
        <MiniTable
          columns={[{ header: "Keyword" }, { header: "Position", align: "right" }, { header: "Change", align: "right" }, { header: "URL" }]}
          rows={d.rankings.rows.slice(0, 20).map((r) => {
            const ch = r.position != null && r.previous != null ? r.previous - r.position : null;
            return [
              <KeywordLink key="k" keyword={r.keyword} db={db} />,
              r.position ?? <span key="p" className="text-(--n-text-3)">not in top 100</span>,
              ch == null ? <span key="c" className="text-(--n-text-3)">n/a</span> : <span key="c" className={ch > 0 ? "text-(--n-good-ink)" : ch < 0 ? "text-(--n-critical-ink)" : "text-(--n-text-3)"}>{ch > 0 ? `+${ch}` : ch}</span>,
              <span key="u" className="block max-w-[240px] truncate text-(--n-text-2)">{r.url ? displayUrl(r.url) : "n/a"}</span>,
            ];
          })}
        />
      ) : (
        <p className="rounded-lg border border-dashed border-(--n-border-strong) px-4 py-5 text-center text-[14px] text-(--n-text-3)">No rankings stored yet. Set up Position Tracking for this project.</p>
      ),
    },
    competitors: {
      title: "Competitor benchmark",
      description: d.project.competitors.length ? undefined : "No competitors are set for this project yet.",
      body: (
        <div className="space-y-4">
          <ComparisonTable rows={d.competitors} db={db} highlight={d.project.domain} />
          {d.competitors.length > 1 && (
            <Panel>
              <Sub>Organic traffic by domain</Sub>
              <BarChart data={d.competitors.map((c) => ({ domain: c.domain, traffic: c.organicTraffic }))} xKey="domain" series={[{ key: "traffic", label: "Organic traffic" }]} layout="bars" categoryWidth={130} highlight={d.project.domain} valueLabels height={Math.max(120, d.competitors.length * 34)} />
            </Panel>
          )}
        </div>
      ),
    },
    backlinks: {
      title: "Backlink profile",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Summary</Sub>
            <dl className="space-y-1 text-[14px]">
              <div className="flex justify-between"><dt className="text-(--n-text-3)">Referring domains</dt><dd>{compact(o.backlinks.referringDomains)}</dd></div>
              <div className="flex justify-between"><dt className="text-(--n-text-3)">Backlinks</dt><dd>{compact(o.backlinks.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-(--n-text-3)">Referring IPs</dt><dd>{compact(o.backlinks.referringIps)}</dd></div>
            </dl>
          </Panel>
          <Panel>
            <Sub>Top referring domains</Sub>
            <MiniTable columns={[{ header: "Domain" }, { header: "AS", align: "right" }, { header: "Backlinks", align: "right" }]} rows={o.referringDomains.slice(0, 6).map((r) => [<DomainLink key="d" domain={r.domain} />, <AsBadge key="a" score={r.authorityScore} />, compact(r.backlinks)])} empty="Not available from the connected provider." />
          </Panel>
        </div>
      ),
    },
    activity: {
      title: "Recent activity",
      body: (
        <MiniTable
          empty="No background jobs have run for this project yet."
          columns={[{ header: "Job" }, { header: "Status" }, { header: "Message" }, { header: "When", align: "right" }]}
          rows={d.jobs.map((j) => {
            const k = jobKindLabel(j.kind);
            return [
              <span key="k">
                {k.tool} · <span className="text-(--n-text-2)">{k.action}</span>
              </span>,
              <Badge key="s" tone={JOB_STATUS[j.status]?.tone ?? "neutral"}>
                {JOB_STATUS[j.status]?.label ?? j.status}
              </Badge>,
              <span key="m" className="block max-w-[260px] truncate text-(--n-text-2)">
                {j.error || j.message || "n/a"}
              </span>,
              timeAgo(j.created_at),
            ];
          })}
        />
      ),
    },
  };
  return <Blocks blocks={blocks} sections={sections} />;
}

