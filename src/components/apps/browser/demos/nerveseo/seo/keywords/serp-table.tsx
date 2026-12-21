import { Link } from "../router";
import { ExternalLink } from "lucide-react";
import { useMemo } from "react";
import { compact, displayUrl } from "@/lib/demos/nerveseo-format";
import type { SerpRow } from "@/lib/demos/nerveseo-keywords-overview";
import { AsBadge, DomainLink } from "../shared/badges";
import { Badge } from "../ui/badge";
import { DataTable, type Column } from "../ui/data-table";

export function SerpTable({ rows, keyword, db }: { rows: SerpRow[]; keyword: string; db: string }) {
  const columns = useMemo<Column<SerpRow>[]>(
    () => [
      { key: "position", header: "Pos.", align: "right", width: "56px", sortValue: (r) => r.position },
      {
        key: "url",
        header: "URL",
        sortValue: (r) => r.domain,
        csv: (r) => r.url,
        render: (r) => (
          <div className="min-w-0 max-w-[520px] py-0.5">
            <div className="flex items-center gap-1.5">
              <DomainLink domain={r.domain} db={db} className="text-[13.5px]" />
              {r.isProject && <Badge tone="brand">Your project</Badge>}
            </div>
            <div className="truncate text-[14px] text-(--n-text)" title={r.title}>
              {r.title}
            </div>
            <Link href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 text-[13px] text-(--n-text-3) hover:text-(--n-link)" title={r.url}>
              <span className="truncate">{displayUrl(r.url)}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </Link>
          </div>
        ),
      },
      { key: "domainAs", header: "Domain AS", align: "right", info: "Authority Score of the ranking domain (0–100).", sortValue: (r) => r.domainAs, render: (r) => <AsBadge score={r.domainAs} /> },
      { key: "refDomains", header: "Ref. domains", align: "right", info: "Referring domains pointing to the ranking URL.", sortValue: (r) => r.refDomains, render: (r) => compact(r.refDomains) },
      { key: "backlinks", header: "Backlinks", align: "right", info: "Backlinks pointing to the ranking URL.", sortValue: (r) => r.backlinks, render: (r) => compact(r.backlinks) },
      { key: "traffic", header: "Search traffic", align: "right", info: "Estimated monthly organic visits to the URL from all keywords it ranks for.", sortValue: (r) => r.traffic, render: (r) => compact(r.traffic) },
      { key: "urlKeywords", header: "URL keywords", align: "right", info: "Keywords the URL ranks for in Google's top 100.", sortValue: (r) => r.urlKeywords, render: (r) => compact(r.urlKeywords) },
    ],
    [db],
  );
  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(r) => `${r.position}:${r.url}`}
      defaultSort={{ key: "position", dir: "asc" }}
      pageSize={10}
      exportName={`serp_${keyword.replace(/\s+/g, "-")}_${db}`}
      rowClassName={(r) => (r.isProject ? "bg-(--n-brand-soft)/40" : undefined)}
      dense
    />
  );
}
