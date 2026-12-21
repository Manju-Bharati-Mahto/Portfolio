import { compact, displayUrl, money, pct } from "@/lib/demos/nerveseo-format";
import type { ReportData } from "@/lib/demos/nerveseo-reports-build";
import { Blocks, last12, Panel, Sub, type ReportBlocks } from "./parts";
import { BarChart } from "../charts/bar-chart";
import { DonutChart } from "../charts/donut-chart";
import { TrendChart } from "../charts/trend-chart";
import { AsBadge, DomainLink, INTENT_META, IntentBadges, KdBadge, KeywordLink } from "../shared/badges";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { Bar, DistributionBar } from "../ui/progress";

export function DomainSections({ o, sections, db }: { o: Extract<ReportData, { template: "domain" }>["overview"]; sections: string[]; db: string }) {
  const history = last12(o.history).map((h) => ({
    month: h.month,
    organic: h.organicTraffic,
    paid: h.paidTraffic,
    top3: h.top3,
    top4_10: Math.max(0, h.top10 - h.top3),
    top11_20: Math.max(0, h.top20 - h.top10),
    top21_100: Math.max(0, h.top100 - h.top20),
    referringDomains: h.referringDomains,
  }));
  const intentTotal = o.intents.reduce((s, i) => s + i.keywords, 0) || 1;
  const blocks: ReportBlocks = {
    summary: {
      title: "Key metrics",
      body: (
        <Panel className="p-0">
          <MetricStrip>
            <Metric label="Authority Score" value={o.authorityScore} size="sm">
              <Bar value={o.authorityScore} className="mt-1.5 w-20" />
            </Metric>
            <Metric label="Organic traffic" value={compact(o.organic.traffic)} delta={o.organic.trafficChangePct} size="sm" sub={`Cost ${money(o.organic.trafficCost)}`} />
            <Metric label="Organic keywords" value={compact(o.organic.keywords)} delta={o.organic.keywordsChangePct} size="sm" />
            <Metric label="Paid traffic" value={compact(o.paid.traffic)} size="sm" sub={`${compact(o.paid.keywords)} keywords`} />
            <Metric label="Referring domains" value={compact(o.backlinks.referringDomains)} size="sm" sub={`${compact(o.backlinks.total)} backlinks`} />
          </MetricStrip>
        </Panel>
      ),
    },
    traffic: {
      title: "Traffic trend",
      description: "Estimated monthly visits from Google search, last 12 months",
      body: <TrendChart data={history} xKey="month" type="area" height={230} series={[{ key: "organic", label: "Organic traffic" }, { key: "paid", label: "Paid traffic" }]} />,
    },
    positions: {
      title: "Keyword positions",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Keywords by position band</Sub>
            <TrendChart data={history} xKey="month" type="stacked" height={200} series={[{ key: "top3", label: "Top 3" }, { key: "top4_10", label: "4–10" }, { key: "top11_20", label: "11–20" }, { key: "top21_100", label: "21–100" }]} />
          </Panel>
          <Panel>
            <Sub>Position distribution</Sub>
            <BarChart data={o.positionBuckets} xKey="label" series={[{ key: "keywords", label: "Keywords" }]} valueLabels height={218} />
          </Panel>
        </div>
      ),
    },
    keywords: {
      title: "Top organic keywords",
      description: `${compact(o.organic.keywords)} keywords in the top 100`,
      body: (
        <MiniTable
          columns={[{ header: "Keyword" }, { header: "Intent" }, { header: "Pos.", align: "right" }, { header: "Volume", align: "right" }, { header: "KD %", align: "right" }, { header: "CPC", align: "right" }, { header: "Traffic %", align: "right" }]}
          rows={o.topKeywords.slice(0, 10).map((k) => [<KeywordLink key="k" keyword={k.keyword} db={db} />, <IntentBadges key="i" intents={k.intents} />, k.position, compact(k.volume), <KdBadge key="kd" kd={k.kd} />, money(k.cpc), pct(k.trafficPct, 2)])}
        />
      ),
    },
    intents: {
      title: "Search intent & branded traffic",
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Keywords by intent</Sub>
            <DistributionBar segments={o.intents.map((i, idx) => ({ label: `${INTENT_META[i.intent].label} · ${compact(i.keywords)} kw`, value: i.keywords, color: `var(--series-${idx + 1})` }))} format={(v) => pct((v / intentTotal) * 100)} />
          </Panel>
          <Panel>
            <Sub>Branded vs non-branded traffic</Sub>
            <DonutChart size={110} data={[{ label: "Non-branded", value: o.brandedTraffic.nonBranded }, { label: "Branded", value: o.brandedTraffic.branded }]} />
          </Panel>
        </div>
      ),
    },
    countries: {
      title: "Traffic by country",
      body: o.countries.length ? (
        <MiniTable
          columns={[{ header: "Country" }, { header: "Share", className: "w-36" }, { header: "Traffic", align: "right" }, { header: "Keywords", align: "right" }]}
          rows={o.countries.slice(0, 8).map((c) => [
            <span key="c">
              {c.flag} {c.name}
            </span>,
            <div key="s" className="flex items-center gap-2">
              <Bar value={c.share} className="w-20" />
              <span className="tabular-nums text-[13px] text-(--n-text-2)">{c.share}%</span>
            </div>,
            compact(c.traffic),
            compact(c.keywords),
          ])}
        />
      ) : (
        <p className="text-[14px] text-(--n-text-3)">Country split is not available from the connected provider.</p>
      ),
    },
    competitors: {
      title: "Main organic competitors",
      body: (
        <MiniTable
          columns={[{ header: "Competitor" }, { header: "Com. level", className: "w-32" }, { header: "Common kw", align: "right" }, { header: "SE keywords", align: "right" }, { header: "SE traffic", align: "right" }]}
          rows={o.competitors.slice(0, 10).map((c) => [<DomainLink key="d" domain={c.domain} db={db} />, <Bar key="b" value={c.competitionLevel * 100} className="w-24" />, compact(c.commonKeywords), compact(c.organicKeywords), compact(c.organicTraffic)])}
        />
      ),
    },
    pages: {
      title: "Top pages",
      body: (
        <MiniTable
          columns={[{ header: "URL" }, { header: "Traffic", align: "right" }, { header: "Traffic %", align: "right" }, { header: "Keywords", align: "right" }]}
          rows={o.topPages.slice(0, 8).map((p) => [<span key="u" className="block max-w-[420px] truncate text-(--n-text-2)">{displayUrl(p.url)}</span>, compact(p.traffic), pct(p.trafficPct, 1), compact(p.keywords)])}
          empty="No page data from the connected provider."
        />
      ),
    },
    paid: {
      title: "Paid search",
      description: `${compact(o.paid.keywords)} paid keywords · ${money(o.paid.trafficCost)} estimated monthly spend`,
      body: (
        <MiniTable
          empty="This domain does not appear to run search ads."
          columns={[{ header: "Keyword" }, { header: "Pos.", align: "right" }, { header: "Volume", align: "right" }, { header: "CPC", align: "right" }, { header: "Traffic", align: "right" }]}
          rows={o.paidKeywords.slice(0, 8).map((k) => [<KeywordLink key="k" keyword={k.keyword} db={db} />, k.position, compact(k.volume), money(k.cpc), compact(k.traffic)])}
        />
      ),
    },
    backlinks: {
      title: "Backlink profile",
      description: `${compact(o.backlinks.referringDomains)} referring domains · ${compact(o.backlinks.total)} backlinks`,
      body: (
        <div className="grid gap-4 @2xl:grid-cols-2">
          <Panel>
            <Sub>Referring domains, 12 months</Sub>
            <TrendChart data={history} xKey="month" type="area" height={190} series={[{ key: "referringDomains", label: "Referring domains" }]} />
          </Panel>
          <Panel>
            <Sub>Top referring domains</Sub>
            <MiniTable
              columns={[{ header: "Domain" }, { header: "AS", align: "right" }, { header: "Backlinks", align: "right" }]}
              rows={o.referringDomains.slice(0, 6).map((r) => [<DomainLink key="d" domain={r.domain} />, <AsBadge key="a" score={r.authorityScore} />, compact(r.backlinks)])}
              empty="Not available from the connected provider."
            />
          </Panel>
        </div>
      ),
    },
  };
  return <Blocks blocks={blocks} sections={sections} />;
}

