import { CircleCheck, CircleDashed, LineChart } from "lucide-react";
import { Link } from "../router";
import { compact, pct } from "@/lib/demos/nerveseo-format";
import type { DataSourceRow, ProjectGoogleState } from "@/lib/demos/nerveseo-data";
import { TrendChart } from "../charts/trend-chart";
import { DataSourceBadge } from "../shared/source-badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Metric, MetricStrip } from "../ui/metric";

const n = (v: number | null, f: (x: number) => string = compact) => (v == null ? "n/a" : f(v));

export function GoogleSnapshotCard({ state, projectId, domain }: { state: ProjectGoogleState; projectId: string; domain: string }) {
  const href = `/organic-traffic-insights?project=${projectId}`;
  if (state.state !== "ready")
    return (
      <Card>
        <CardHeader title="Search performance" description={`${domain} · Search Console & GA4`} />
        <CardBody>
          <div className="flex flex-col items-center py-6 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-(--n-brand-soft) text-(--n-brand-ink)">
                <LineChart className="h-5 w-5" />
              </span>
              <p className="mt-2 text-[15px] font-semibold text-(--n-text)">Link this project&apos;s Search Console site and GA4 property</p>
              <p className="mt-1 max-w-md text-[13.5px] text-(--n-text-2)">Real clicks, impressions, average position and top queries from Search Console, plus organic sessions and key events from GA4, for {domain}.</p>
              <ButtonLink href={href} variant="primary" size="sm" className="mt-3">
                <span className="text-white">Link properties</span>
              </ButtonLink>
            </div>
        </CardBody>
      </Card>
    );
  const s = state.snapshot;
  return (
    <Card>
      <CardHeader
        title="Search performance"
        description={`Last ${s.range.days} days · ${s.range.start} → ${s.range.end}`}
        actions={
          <ButtonLink href={href} size="sm" variant="ghost">
            Full report →
          </ButtonLink>
        }
      />
      <div className="flex flex-wrap gap-2 px-4 pb-2">
        {s.clicks != null && <DataSourceBadge source="search-console" fetchedAt={state.fetchedAt} note={state.site ?? undefined} />}
        {s.sessions != null && <DataSourceBadge source="google-analytics" fetchedAt={state.fetchedAt} note={state.property ?? undefined} />}
      </div>
      <MetricStrip className="border-y border-(--n-border)">
        <Metric label="Clicks" value={n(s.clicks)} delta={s.clicksDelta} size="sm" />
        <Metric label="Impressions" value={n(s.impressions)} delta={s.impressionsDelta} size="sm" />
        <Metric label="Avg. position" value={n(s.position, (x) => x.toFixed(1))} delta={s.positionDelta} upIsGood={false} size="sm" sub={s.ctr != null ? `CTR ${pct(s.ctr * 100, 1)}` : undefined} />
        <Metric label="Organic sessions" value={n(s.sessions)} delta={s.sessionsDelta} size="sm" sub={s.keyEvents != null ? `${compact(s.keyEvents)} key events` : "GA4 not linked"} />
      </MetricStrip>
      <CardBody className="pt-3">
        {s.daily.length > 1 ? (
          <TrendChart
            data={s.daily}
            xKey="date"
            xFormat="day"
            type="line"
            height={190}
            series={[...(s.clicks != null ? [{ key: "clicks", label: "Clicks (Search Console)" }] : []), ...(s.sessions != null ? [{ key: "organic", label: "Organic sessions (GA4)" }] : [])]}
          />
        ) : (
          <p className="py-8 text-center text-[13.5px] text-(--n-text-3)">No daily data in this period yet.</p>
        )}
        {s.errors.length > 0 && <p className="mt-2 text-[13px] text-(--n-critical-ink)">{s.errors.join(" · ")}</p>}
      </CardBody>
    </Card>
  );
}

export function DataSourcesCard({ rows }: { rows: DataSourceRow[] }) {
  return (
    <Card>
      <CardHeader title="Data sources" description="Where the numbers come from" href="/settings?tab=integrations" />
      <ul className="divide-y divide-(--n-border) border-t border-(--n-border)">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2.5 px-4 py-2 text-[14px]">
            {r.connected ? <CircleCheck className="h-4 w-4 shrink-0 text-(--n-good)" aria-label="Connected" /> : <CircleDashed className="h-4 w-4 shrink-0 text-(--n-text-3)" aria-label="Not connected" />}
            <Link href={r.href} className="min-w-0 flex-1 truncate text-(--n-text) hover:text-(--n-link)">
              {r.name}
            </Link>
            <span className={r.connected ? "truncate text-[13px] text-(--n-text-2)" : "truncate text-[13px] text-(--n-text-3)"}>{r.detail}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
