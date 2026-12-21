import { ArrowDownRight, ArrowUpRight, Target } from "lucide-react";
import { Link, type PageProps } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { dateLabel } from "@/lib/demos/nerveseo-format";
import { listProjects } from "@/lib/demos/nerveseo-data";
import { daysAgo } from "@/lib/demos/nerveseo-projects";
import { marketOverview, personalVolatility, SENSOR_PANEL } from "@/lib/demos/nerveseo-sensor-data";
import { useData } from "../store";
import { BANDS, bandFor, GOOGLE_UPDATES, UPDATES_NOTE } from "@/lib/demos/nerveseo-sensor-bands";
import { lastDays } from "@/lib/demos/nerveseo-sensor-days";
import type { SerpFeature } from "@/lib/demos/nerveseo-types";
import { cn } from "@/lib/cn";
import { TrendChart } from "../charts/trend-chart";
import { DomainLink, FeatureIcon, featureLabel, Sparkline } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { SensorChart } from "./sensor-chart";
import { SensorFilters } from "./sensor-filters";
import { Grid, Page, PageHeader } from "../shell/page";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "../ui/card";
import { MiniTable } from "../ui/mini-table";
import { Gauge } from "../ui/progress";

const SENSOR_RANGES = [
  { id: "30d", label: "30D", points: 30 },
  { id: "90d", label: "90D", points: 90 },
];

function Change({ value, suffix = "" }: { value: number | null; suffix?: string }) {
  if (value == null) return <span className="text-(--n-text-3)">n/a</span>;
  if (value === 0) return <span className="text-(--n-text-3)">0{suffix}</span>;
  return (
    <span className={cn("tabular-nums inline-flex items-center text-[13.5px] font-medium", value > 0 ? "text-(--n-serious-ink)" : "text-(--n-good-ink)")}>
      {value > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  );
}

export default function SensorPage({ sp }: PageProps) {
  const db = database(typeof sp.db === "string" ? sp.db : "US").code;
  const device = sp.device === "mobile" ? "mobile" : "desktop";
  const info = database(db);
  const data = useData();
  const projects = listProjects(data);
  const personal = personalVolatility(data);
  const m = marketOverview(db, device);

  const days = lastDays(90);
  const marketBy = new Map(m.series.map((d) => [d.date, d.score]));
  const personalBy = new Map(personal?.series.map((p) => [p.date, p.score]) ?? []);
  const firstData = days.findIndex((d) => marketBy.has(d) || personalBy.has(d));
  const chartData = firstData < 0 ? [] : days.slice(Math.min(firstData, 60)).map((date) => ({ date, score: marketBy.get(date) ?? null, personal: personalBy.get(date) ?? null }));
  const band = bandFor(m.today.score);
  const featureRows = m.features.rows;
  const featureLast = featureRows[featureRows.length - 1];
  const featureFirst = featureRows[0];
  const ptHref = projects[0] ? `/position-tracking?project=${projects[0].id}` : "/position-tracking";

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Monitoring & reports" }, { label: "SERP Sensor", href: "/sensor" }]}
        title="SERP Sensor"
        description="How much Google results changed day to day, from SERP snapshots: a market panel (DataForSEO) and your own tracked keywords (Position Tracking). 0 is calm, 10 is heavy turbulence."
        meta={
          <>
            <DataSourceBadge source="dataforseo" fetchedAt={daysAgo(0, 6)} note={`${SENSOR_PANEL.length}-keyword panel`} />
            {personal && <DataSourceBadge source="dataforseo" note="Position Tracking daily rankings" />}
            <Badge>
              {info.flag} {info.name}
            </Badge>
            <Badge>{device === "mobile" ? "Mobile" : "Desktop"}</Badge>
          </>
        }
      >
        <SensorFilters db={db} device={device} />
      </PageHeader>

      <Grid cols={2} className="mb-4 @4xl:grid-cols-[330px_1fr]">
          <Card>
            <CardHeader title="Market volatility" description={`${dateLabel(m.today.date)} · ${m.today.keywords} panel keywords`} info={`Mean absolute top-10 rank change of ${SENSOR_PANEL.length} broad keywords versus the previous day's snapshot (a URL entering or leaving the top 10 counts as position 11), ×2, capped at 10.`} />
            <CardBody>
                <>
                  <div className="flex flex-col items-center">
                    <Gauge value={m.today.score * 10} color={band.color} size={180} label={m.today.score.toFixed(1)} sub="out of 10" />
                    <Badge tone={band.tone} className="mt-3 h-6 px-2.5 text-[13.5px]">
                      {band.label} volatility
                    </Badge>
                    <p className="mt-1.5 text-center text-[13.5px] text-(--n-text-2)">{band.note}</p>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-(--n-border) pt-3 text-center text-[13px]">
                    <div>
                      <dt className="text-(--n-text-3)">vs previous day</dt>
                      <dd className="mt-0.5">
                        <Change value={m.change} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-(--n-text-3)">Average ({m.series.length} days)</dt>
                      <dd className="mt-0.5 font-medium text-(--n-text)">{m.avg30.toFixed(1)}</dd>
                    </div>
                  </dl>
                </>
            </CardBody>
          </Card>
        <Card>
          <CardHeader title="Volatility trend" description={`${info.flag} ${info.code} · ${device}${personal ? " · with your personal score" : ""}`} />
          <CardBody>
            <SensorChart data={chartData} height={320} personalLabel="Personal score (your keywords)" ranges={SENSOR_RANGES} />
          </CardBody>
        </Card>
      </Grid>

      <Grid cols={2} className="mb-4 @4xl:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader title="Personal volatility" description="How much your own tracked keywords moved" info="Average daily position change of the keywords in your projects' Position Tracking (stored real rankings), on the same 0–10 scale." />
          <CardBody>
            {personal ? (
              <>
                <div className="flex items-center gap-4">
                  <Gauge value={personal.today * 10} color={bandFor(personal.today).color} size={120} label={personal.today.toFixed(1)} sub="latest" />
                  <div className="min-w-0 text-[13.5px]">
                    <Badge tone={bandFor(personal.today).tone}>{bandFor(personal.today).label}</Badge>
                    <div className="mt-1.5 text-(--n-text-3)">
                      <Change value={personal.change} /> vs previous day
                    </div>
                    <div className="mt-0.5 text-(--n-text-3)">
                      Average <span className="font-medium text-(--n-text)">{personal.avg30.toFixed(1)}</span>
                      {" "}
                      vs market <span className="font-medium text-(--n-text)">{m.avg30.toFixed(1)}</span>
                    </div>
                    <div className="mt-0.5 text-(--n-text-3)">
                      {personal.keywords} keywords · {personal.projects.length} project{personal.projects.length === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>
                {personal.movers.length > 0 && (
                  <div className="mt-3 border-t border-(--n-border) pt-2.5">
                    <div className="mb-1.5 text-[13px] font-medium text-(--n-text-2)">Biggest moves (latest day)</div>
                    <ul className="space-y-1 text-[13.5px]">
                      {personal.movers.map((mv) => (
                        <li key={`${mv.domain}:${mv.keyword}`} className="flex items-center justify-between gap-2">
                          <span className="truncate text-(--n-text-2)" title={mv.domain}>
                            {mv.keyword}
                          </span>
                          <span className="tabular-nums shrink-0 text-(--n-text-3)">
                            {mv.from ?? "–"} → <span className="font-medium text-(--n-text)">{mv.to ?? "out"}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center py-4 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-(--n-surface-3) text-(--n-text-3)">
                  <Target className="h-5 w-5" />
                </span>
                <p className="mt-2 text-[14px] font-medium text-(--n-text)">See how your own rankings move</p>
                <p className="mt-0.5 max-w-xs text-[13.5px] text-(--n-text-3)">Track keywords in Position Tracking. After two days of real rankings, their daily volatility appears here.</p>
                <ButtonLink href={ptHref} variant="primary" size="sm" className="mt-3">
                  <span className="inline-flex items-center gap-1.5 text-white">Set up Position Tracking</span>
                </ButtonLink>
              </div>
            )}
          </CardBody>
        </Card>

          <Card>
            <CardHeader title="Winners & losers" description="Largest change in visibility share across the panel vs the previous snapshot" info="Share of CTR-weighted top-10 visibility across the panel keywords captured by each domain; change in percentage points." />
            <CardBody className="grid gap-4 @2xl:grid-cols-2">
              {(["winners", "losers"] as const).map((k) => (
                <div key={k} className="min-w-0">
                  <div className="mb-1.5 text-[13px] font-medium text-(--n-text-2)">{k === "winners" ? "Winners" : "Losers"}</div>
                  <ul className="space-y-1.5">
                    {m.movers[k].map((mv) => (
                      <li key={mv.domain} className="flex items-center justify-between gap-2 text-[13.5px]">
                        <DomainLink domain={mv.domain} db={db} className="min-w-0" />
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="tabular-nums text-(--n-text-3)">{mv.visibility.toFixed(2)}%</span>
                          <span className={cn("tabular-nums w-12 text-right font-medium", mv.change > 0 ? "text-(--n-good-ink)" : "text-(--n-critical-ink)")}>
                            {mv.change > 0 ? "+" : "−"}
                            {Math.abs(mv.change).toFixed(2)}
                          </span>
                        </span>
                      </li>
                    ))}
                    {m.movers[k].length === 0 && <li className="text-[13.5px] text-(--n-text-3)">No significant moves.</li>}
                  </ul>
                </div>
              ))}
            </CardBody>
          </Card>
      </Grid>

      {featureLast && featureFirst && (
        <Card className="mb-4">
          <CardHeader title="SERP features occurrence" description={`Share of panel SERPs showing each feature, last ${featureRows.length} days`} />
          <CardBody className="grid gap-5 @4xl:grid-cols-[1.5fr_1fr]">
            <TrendChart data={featureRows} xKey="date" xFormat="day" yFormat="percent" series={m.features.features.slice(0, 6).map((f) => ({ key: f, label: featureLabel(f as SerpFeature) }))} height={260} />
            <MiniTable
              columns={[{ header: "Feature" }, { header: "Latest", align: "right" }, { header: "Change", align: "right" }, { header: "Trend", align: "right", className: "hidden @2xl:table-cell" }]}
              rows={m.features.features.map((f) => {
                const now = Number(featureLast[f] ?? 0);
                const d = Math.round((now - Number(featureFirst[f] ?? 0)) * 10) / 10;
                return [
                  <span key="f" className="inline-flex items-center gap-2 text-(--n-text-2)">
                    <span className="text-(--n-text-3)">
                      <FeatureIcon feature={f as SerpFeature} />
                    </span>
                    {featureLabel(f as SerpFeature)}
                  </span>,
                  <span key="t" className="font-medium">
                    {now.toFixed(0)}%
                  </span>,
                  <span key="d" className="text-[13.5px] text-(--n-text-2)">
                    {d > 0 ? "+" : d < 0 ? "−" : ""}
                    {Math.abs(d).toFixed(0)} pp
                  </span>,
                  <span key="s" className="hidden justify-end @2xl:flex">
                    <Sparkline values={featureRows.map((r) => Number(r[f] ?? 0))} width={72} height={20} />
                  </span>,
                ];
              })}
            />
          </CardBody>
        </Card>
      )}

      <Card className="mb-4">
        <CardHeader title="Google algorithm updates" description="Curated reference list · shaded on the trend chart" info={UPDATES_NOTE} />
        <CardBody>
          <MiniTable
            columns={[{ header: "Update" }, { header: "Type" }, { header: "Rollout", align: "right" }]}
            rows={[...GOOGLE_UPDATES]
              .reverse()
              .slice(0, 6)
              .map((u) => [
                <span key="n" className="text-(--n-text)">
                  {u.name}
                </span>,
                <Badge key="t" tone={u.type === "core" ? "brand" : "neutral"}>
                  {u.type === "core" ? "Core" : "Spam"}
                </Badge>,
                <span key="d" className="whitespace-nowrap text-(--n-text-2)">
                  {dateLabel(u.start)} – {dateLabel(u.end)}
                </span>,
              ])}
          />
        </CardBody>
        <CardFooter className="text-(--n-text-3)">
          Reference only: {UPDATES_NOTE} Check the{" "}
          <Link href="https://status.search.google.com/" target="_blank" rel="noopener noreferrer" className="text-(--n-link) hover:underline">
            Google Search Status Dashboard
          </Link>{" "}
          for the latest.
        </CardFooter>
      </Card>

      <p className="text-[13px] text-(--n-text-3)">
        Bands: {BANDS.map((b) => `${b.label} ${b.min}–${b.max}`).join(" · ")}. Market scores come from Google top-10 snapshots of a fixed keyword panel (DataForSEO; invented in this demo); the personal score from your{" "}
        <Link href={ptHref} className="text-(--n-link) hover:underline">
          Position Tracking
        </Link>{" "}
        rankings. Days without a snapshot are left empty, never estimated.
      </p>
    </Page>
  );
}
