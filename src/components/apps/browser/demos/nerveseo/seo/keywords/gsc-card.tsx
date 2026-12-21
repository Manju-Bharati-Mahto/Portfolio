import { ExternalLink, Link2 } from "lucide-react";
import { Link } from "../router";
import { compact, displayUrl, pct } from "@/lib/demos/nerveseo-format";
import type { SitePerformance } from "@/lib/demos/nerveseo-keywords-gsc";
import { KeywordLink } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { Card, CardBody, CardHeader } from "../ui/card";
import { Metric } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";

const siteLabel = (s: string) => s.replace(/^sc-domain:/, "").replace(/^https?:\/\//, "").replace(/\/$/, "");

export function GscKeywordCard({ keyword, db, sites, className }: { keyword: string; db: string; sites: SitePerformance[]; className?: string }) {
  if (!sites.length)
    return (
      <Card className={className}>
        <CardHeader title="Your site" description="Search Console" />
        <CardBody>
          <p className="text-[14px] text-(--n-text-2)">None of your projects is linked to a Search Console property yet. Link one to see your clicks, impressions and position for keywords you research.</p>
          <Link href="/organic-traffic-insights" className="mt-3 inline-flex items-center gap-1 text-[14px] text-(--n-link) hover:underline">
            <Link2 className="h-3.5 w-3.5" /> Link Search Console
          </Link>
        </CardBody>
      </Card>
    );
  const main = sites[0];
  const found = sites.filter((s) => s.exact);
  const related = main?.related ?? [];
  return (
    <Card className={className}>
      <CardHeader
        title="Your site"
        description={`Search Console · last 3 months · ${sites.length} linked propert${sites.length === 1 ? "y" : "ies"}`}
        actions={<DataSourceBadge source="search-console" />}
      />
      <CardBody>
        {found.length ? (
          <div className="space-y-4">
            {found.slice(0, 3).map((s) => (
              <div key={s.site}>
                <div className="mb-2 text-[13.5px] text-(--n-text-2)">
                  <span className="font-medium text-(--n-text)">{s.project}</span> · {siteLabel(s.site)}
                </div>
                <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
                  <Metric label="Clicks" value={compact(s.exact!.clicks)} size="sm" />
                  <Metric label="Impressions" value={compact(s.exact!.impressions)} size="sm" />
                  <Metric label="CTR" value={pct(s.exact!.ctr * 100)} size="sm" />
                  <Metric label="Avg. position" value={s.exact!.position.toFixed(1)} size="sm" />
                </div>
                {s.pages[0] && (
                  <div className="mt-2 text-[13.5px] text-(--n-text-2)">
                    Ranking page:{" "}
                    <Link href={s.pages[0].url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 text-(--n-link) hover:underline" title={s.pages[0].url}>
                      <span className="truncate">{displayUrl(s.pages[0].url)}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </Link>
                    {s.pages.length > 1 && <span className="text-(--n-text-3)"> · +{s.pages.length - 1} more page{s.pages.length > 2 ? "s" : ""}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[14px] text-(--n-text-2)">
            None of your linked sites received impressions for “{keyword}” in the last 3 months{related.length ? ", but they appear for related queries:" : "."}
          </p>
        )}
        {related.length > 0 && (
          <div className="mt-4">
            <div className="mb-1 text-[12.5px] font-semibold tracking-wide text-(--n-text-3) uppercase">Your queries containing “{keyword}”</div>
            <MiniTable
              columns={[{ header: "Query" }, { header: "Impr.", align: "right" }, { header: "Clicks", align: "right" }, { header: "Pos.", align: "right" }]}
              rows={related.slice(0, 6).map((r) => [<KeywordLink key="k" keyword={r.query} db={db} className="line-clamp-1 break-all" />, compact(r.impressions), compact(r.clicks), r.position.toFixed(1)])}
            />
          </div>
        )}
      </CardBody>
    </Card>
  );
}
