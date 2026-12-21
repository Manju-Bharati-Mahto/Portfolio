import { compact, pct } from "@/lib/demos/nerveseo-format";
import type { ReportData, SlimFacts } from "@/lib/demos/nerveseo-reports-build";
import { Blocks, ComparisonTable, Panel, Sub, trendByDomain, type ReportBlocks } from "./parts";
import { BarChart } from "../charts/bar-chart";
import { BubbleChart } from "../charts/bubble-chart";
import { DonutChart } from "../charts/donut-chart";
import { TrendChart } from "../charts/trend-chart";
import { AsBadge, DomainLink } from "../shared/badges";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { Bar, DistributionBar } from "../ui/progress";

export function BacklinkSections({ b, sections }: { b: Extract<ReportData, { template: "backlinks" }>["backlinks"]; sections: string[] }) {
  const f = b.facts;
  const weeks: { week: string; new: number; lost: number }[] = [];
  for (let i = 0; i < b.velocity.length; i += 7) {
    const chunk = b.velocity.slice(i, i + 7);
    if (!chunk.length) continue;
    weeks.push({ week: chunk[0].date.slice(5), new: chunk.reduce((s, x) => s + x.newReferringDomains, 0), lost: chunk.reduce((s, x) => s + x.lostReferringDomains, 0) });
  }
  const growth = f.history.map((h) => ({ month: h.month, referringDomains: h.referringDomains, backlinks: h.backlinks }));
  const toxicTotal = b.toxicity.reduce((s, t) => s + t.value, 0) || 1;
  if (b.toxicity.length < 3) sections = sections.filter((x) => x !== "toxicity");
  const blocks: ReportBlocks = {
    summary: {
      title: "Backlink summary",
      body: (
        <Panel className="p-0">
          <MetricStrip>
            <Metric label="Authority Score" value={f.authorityScore} size="sm">
              <Bar value={f.authorityScore} className="mt-1.5 w-20" />
            </Metric>
            <Metric label="Backlinks" value={compact(f.backlinks)} size="sm" />
            <Metric label="Referring domains" value={compact(f.referringDomains)} size="sm" />
            <Metric label="Referring IPs" value={compact(f.referringIps)} size="sm" />
            <Metric label="Follow links" value={pct(f.followRatio * 100, 0)} size="sm" />
          </MetricStrip>
        </Panel>
      ),
    },
    growth: {
      title: "Referring domains growth",
      description: "Last 24 months",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Referring domains</Sub>
            <TrendChart data={growth} xKey="month" type="area" height={190} series={[{ key: "referringDomains", label: "Referring domains" }]} />
          </Panel>
          <Panel>
            <Sub>Backlinks</Sub>
            <TrendChart data={growth} xKey="month" type="area" height={190} series={[{ key: "backlinks", label: "Backlinks", color: "var(--n-series-2)" }]} />
          </Panel>
        </div>
      ),
    },
    velocity: {
      title: "New & lost referring domains",
      description: "Weekly totals, last 90 days",
      body: <BarChart data={weeks} xKey="week" series={[{ key: "new", label: "New", color: "var(--n-series-3)" }, { key: "lost", label: "Lost", color: "var(--n-series-2)" }]} height={220} />,
    },
    referring: {
      title: "Top referring domains",
      body: (
        <MiniTable
          columns={[{ header: "Domain" }, { header: "AS", align: "right" }, { header: "Backlinks", align: "right" }, { header: "Country" }, { header: "First seen", align: "right" }]}
          rows={b.referring.map((r) => [<DomainLink key="d" domain={r.domain} />, <AsBadge key="a" score={r.authorityScore} />, compact(r.backlinks), r.country, r.firstSeen])}
        />
      ),
    },
    anchors: {
      title: "Top anchors",
      body: (
        <MiniTable
          columns={[{ header: "Anchor" }, { header: "Type" }, { header: "Ref. domains", align: "right" }, { header: "Backlinks", align: "right" }]}
          rows={b.anchors.map((a) => [<span key="a" className="block max-w-[320px] truncate">{a.anchor}</span>, <span key="t" className="text-(--n-text-2) capitalize">{a.type}</span>, compact(a.referringDomains), compact(a.backlinks)])}
        />
      ),
    },
    types: {
      title: "Link attributes & types",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Follow vs nofollow</Sub>
            <DonutChart
              size={110}
              centerValue={pct(f.followRatio * 100, 0)}
              centerLabel="follow"
              data={[
                { label: "Follow", value: Math.round(f.backlinks * f.followRatio) },
                { label: "Nofollow", value: Math.round(f.backlinks * (1 - f.followRatio)) },
              ]}
            />
          </Panel>
          <Panel>
            <Sub>Backlink types</Sub>
            <DistributionBar segments={b.types.map((t, i) => ({ label: t.type[0].toUpperCase() + t.type.slice(1), value: t.count, color: `var(--series-${i + 1})` }))} format={(v, s) => `${compact(v)} · ${s.toFixed(1)}%`} />
          </Panel>
        </div>
      ),
    },
    toxicity: {
      title: "Toxicity overview",
      description: "Referring domains by toxicity score (0–100)",
      body: (
        <div className="space-y-4">
          <Panel>
            <DistributionBar
              segments={[
                { label: b.toxicity[0].label, value: b.toxicity[0].value, color: "var(--n-good)" },
                { label: b.toxicity[1].label, value: b.toxicity[1].value, color: "var(--n-warning)" },
                { label: b.toxicity[2].label, value: b.toxicity[2].value, color: "var(--n-critical)" },
              ]}
              format={(v) => `${compact(v)} · ${pct((v / toxicTotal) * 100)}`}
            />
          </Panel>
          <Panel>
            <Sub>Most toxic referring domains</Sub>
            <MiniTable
              empty="No potentially toxic domains found."
              columns={[{ header: "Domain" }, { header: "Score", align: "right" }, { header: "Markers" }]}
              rows={b.toxicSample.slice(0, 6).map((t) => [<span key="d" className="block max-w-[220px] truncate">{t.domain}</span>, <span key="s" className="font-medium">{t.score}</span>, <span key="m" className="text-[13px] text-(--n-text-2)">{t.markers.slice(0, 3).join(" · ")}{t.markers.length > 3 ? ` +${t.markers.length - 3}` : ""}</span>])}
            />
          </Panel>
        </div>
      ),
    },
  };
  return <Blocks blocks={blocks} sections={sections} />;
}

export function ComparisonSections({ rows, sections, db }: { rows: SlimFacts[]; sections: string[]; db: string }) {
  const series = rows.map((r, i) => ({ key: `d${i}`, label: r.domain }));
  const blocks: ReportBlocks = {
    summary: { title: "Side-by-side metrics", body: <ComparisonTable rows={rows} db={db} highlight={rows[0]?.domain} /> },
    traffic: { title: "Organic traffic trend", description: "Estimated monthly organic visits, last 12 months", body: <TrendChart data={trendByDomain(rows, "organicTraffic")} xKey="month" series={series} height={250} /> },
    keywords: {
      title: "Organic keywords",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Keywords in top 100</Sub>
            <BarChart data={rows.map((r) => ({ domain: r.domain, keywords: r.organicKeywords }))} xKey="domain" series={[{ key: "keywords", label: "Organic keywords" }]} layout="bars" categoryWidth={120} valueLabels highlight={rows[0]?.domain} height={Math.max(130, rows.length * 36)} />
          </Panel>
          <Panel>
            <Sub>Keywords in top 10</Sub>
            <BarChart data={rows.map((r) => ({ domain: r.domain, top10: r.history[r.history.length - 1]?.top10 ?? 0 }))} xKey="domain" series={[{ key: "top10", label: "Top 10 keywords", color: "var(--n-series-3)" }]} layout="bars" categoryWidth={120} valueLabels highlight={rows[0]?.domain} height={Math.max(130, rows.length * 36)} />
          </Panel>
        </div>
      ),
    },
    backlinks: {
      title: "Referring domains",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Referring domains</Sub>
            <BarChart data={rows.map((r) => ({ domain: r.domain, rd: r.referringDomains }))} xKey="domain" series={[{ key: "rd", label: "Referring domains" }]} layout="bars" categoryWidth={120} valueLabels highlight={rows[0]?.domain} height={Math.max(130, rows.length * 36)} />
          </Panel>
          <Panel>
            <Sub>Referring domains, 12 months</Sub>
            <TrendChart data={trendByDomain(rows, "referringDomains")} xKey="month" series={series} height={200} />
          </Panel>
        </div>
      ),
    },
    positioning: {
      title: "Competitive positioning map",
      description: "Organic keywords vs organic traffic (log scale); bubble size is traffic",
      body: <BubbleChart xLabel="Organic keywords" yLabel="Organic traffic" zLabel="Traffic" log height={300} points={rows.map((r, i) => ({ label: r.domain, x: Math.max(1, r.organicKeywords), y: Math.max(1, r.organicTraffic), z: r.organicTraffic, highlight: i === 0 }))} />,
    },
    authority: { title: "Authority Score", description: "Last 12 months", body: <TrendChart data={trendByDomain(rows, "authorityScore")} xKey="month" series={series} height={220} yFormat="number" /> },
  };
  return <Blocks blocks={blocks} sections={sections} />;
}

