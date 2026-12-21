import { CrawlerWorkspace } from "./workspace";
import { DataSourceBadge } from "../../shared/source-badge";
import { Page, PageHeader } from "../../shell/page";
import type { PageProps } from "../../router";
import { useData } from "../../store";
import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import { listCrawls } from "@/lib/demos/nerveseo-optimizer-store";

export default function CrawlerPage({ sp }: PageProps) {
  const crawls = listCrawls(optimizerState(useData()));
  const openId = sp.crawl ?? null;
  return (
    <Page wide>
      <PageHeader
        title="Live crawler"
        description="Crawl your site and watch NerveSignalBot inspect every page: broken and redirected links, headings, alt text, titles, meta, indexability and thin content, plus an optimizer score per page."
        breadcrumbs={[{ label: "Pre-Publish Optimizer", href: "/optimizer" }, { label: "Live crawler" }]}
        meta={
          <>
            <DataSourceBadge source="crawler" note="pages fetched live from the site; robots.txt respected" />
            <span className="text-[13px] text-(--n-text-3)">Scores: Pre-Publish Optimizer engine (58 checks) on each page’s HTML</span>
          </>
        }
      />
      <CrawlerWorkspace crawls={crawls} openId={openId} />
    </Page>
  );
}
