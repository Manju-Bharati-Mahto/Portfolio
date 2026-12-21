import { Layers, ListTree, Target } from "lucide-react";
import { Link, type PageProps } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { compact, money, timeAgo } from "@/lib/demos/nerveseo-format";
import { clusterKeywords, MAX_CLUSTER_KEYWORDS, STRICTNESS, type Cluster, type Strictness } from "@/lib/demos/nerveseo-keywords-cluster";
import { gscKeywordStats, gscSiteCount } from "@/lib/demos/nerveseo-keywords-gsc";
import { listItems, listLists, MAX_LIST_KEYWORDS } from "@/lib/demos/nerveseo-keywords-lists";
import { parseKeywordInput } from "@/lib/demos/nerveseo-keywords-text";
import type { ListItem } from "@/lib/demos/nerveseo-keywords-types";
import { INTENTS } from "@/lib/demos/nerveseo-types";
import { INTENT_META, KdBadge, KeywordLink, kdBand } from "../shared/badges";
import { DataSourceBadge } from "../shared/source-badge";
import { Grid, Page, PageHeader } from "../shell/page";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { Metric, MetricStrip } from "../ui/metric";
import { MiniTable } from "../ui/mini-table";
import { DistributionBar } from "../ui/progress";
import { TabsNav } from "../ui/tabs";
import { useData } from "../store";
import { cn } from "@/lib/cn";
import { LinkSegmented } from "../keywords/link-tabs";
import { ImportOnLoad, ListActions, ListKeywordsTable, NewListButton, SeedListForm } from "../keywords/list-manager";
import { MindMap } from "../keywords/mind-map";

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default function KeywordStrategyPage({ sp }: PageProps) {
  const data = useData();
  const listId = str(sp.list);
  const lists = listLists(data.keywords);
  const importRaw = str(sp.import);
  const imported = importRaw ? parseKeywordInput(importRaw, MAX_LIST_KEYWORDS) : null;
  const importDb = database(str(sp.db)).code;
  const list = listId ? lists.find((l) => l.id === listId) : undefined;

  if (!list)
    return (
      <Page>
        <PageHeader
          breadcrumbs={[{ label: "Keyword research" }, { label: "Keyword Strategy Builder", href: "/keyword-strategy" }]}
          title="Keyword Strategy Builder"
          description="Collect keywords in lists, keep their metrics fresh and group them into topic clusters: one pillar page per cluster, subpages for the rest."
          actions={<NewListButton />}
        />
        {listId && <Callout tone="warning" className="mb-4">That keyword list does not exist or belongs to another account.</Callout>}
        {imported && imported.keywords.length > 0 && <ImportOnLoad keywords={imported.keywords} db={importDb} name={str(sp.name)} overflow={imported.overflow} />}
        {importRaw && imported && !imported.keywords.length && <Callout tone="warning" className="mb-4">The import link did not contain any valid keywords.</Callout>}
        <Grid cols={2} className="@4xl:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardHeader title="My keyword lists" description={lists.length ? `${lists.length} list${lists.length === 1 ? "" : "s"}` : undefined} />
            {lists.length ? (
              <CardBody>
                <MiniTable
                  columns={[{ header: "List" }, { header: "Keywords", align: "right" }, { header: "Volume", align: "right" }, { header: "Avg. KD", align: "right" }, { header: "Updated", align: "right" }]}
                  rows={lists.map((l) => [
                    <Link key="n" href={`/keyword-strategy?list=${l.id}`} className="font-medium text-(--n-link) hover:underline">
                      {database(l.db).flag} {l.name}
                    </Link>,
                    l.keywords.toLocaleString(),
                    compact(l.volume),
                    l.avgKd == null ? "n/a" : <KdBadge key="kd" kd={l.avgKd} />,
                    <span key="u" className="text-(--n-text-3)">
                      {timeAgo(l.updated_at)}
                    </span>,
                  ])}
                />
              </CardBody>
            ) : (
              <EmptyState
                icon={<ListTree className="h-5 w-5" />}
                title="No keyword lists yet"
                description="Create a list, paste keywords or upload a CSV, or build one from a seed keyword. You can also add keywords from Keyword Overview and the Keyword Magic Tool."
                action={<NewListButton variant="secondary" label="Create a list" />}
              />
            )}
          </Card>
          <div className="space-y-4">
            <Card>
              <CardHeader title="Start from a seed keyword" description="We take the top ideas from the Keyword Magic Tool and cluster them for you." />
              <CardBody>
                <SeedListForm />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="How clustering works" />
              <CardBody>
                <ol className="space-y-2 text-[13.5px] text-(--n-text-2)">
                  <li className="flex gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--n-brand-soft) text-[12px] font-semibold text-(--n-brand-ink)">1</span>
                    We look at the Google top 10 for every keyword in the list.
                  </li>
                  <li className="flex gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--n-brand-soft) text-[12px] font-semibold text-(--n-brand-ink)">2</span>
                    Keywords whose results share 3+ URLs are served by the same page, so they form a cluster.
                  </li>
                  <li className="flex gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-(--n-brand-soft) text-[12px] font-semibold text-(--n-brand-ink)">3</span>
                    The highest-volume keyword names the cluster; the biggest clusters become pillar pages.
                  </li>
                </ol>
              </CardBody>
            </Card>
          </div>
        </Grid>
      </Page>
    );

  const items = listItems(data.keywords, list.id);
  const view = ["clusters", "map"].includes(str(sp.view)) ? str(sp.view) : "keywords";
  const strict: Strictness = STRICTNESS.some((s) => s.id === sp.strict) ? (sp.strict as Strictness) : "medium";
  const clusters = clusterKeywords(items, list.db, strict);
  const stats = gscKeywordStats(data, items.map((i) => i.keyword));
  const sites = gscSiteCount(data);
  const gscFound = Object.keys(stats).length;
  const info = database(list.db);
  const cpcs = items.filter((i) => i.cpc != null);
  const newest = items.reduce((t, i) => (i.metricsAt > t ? i.metricsAt : t), "");
  const trackKeywords = trackable(items);
  const base = `/keyword-strategy?list=${list.id}`;

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "Keyword research" }, { label: "Keyword Strategy Builder", href: "/keyword-strategy" }, { label: list.name }]}
        title="Keyword Strategy Builder:"
        subject={list.name}
        meta={
          <>
            <DataSourceBadge source="user" note="your keyword list" />
            {items.length > 0 && <DataSourceBadge source="dataforseo" fetchedAt={newest} />}
            {gscFound > 0 && <DataSourceBadge source="search-console" note={`${gscFound} of your queries`} />}
            <Badge>
              {info.flag} {info.name}
            </Badge>
            <Badge tone="brand">{items.length.toLocaleString()} keywords</Badge>
          </>
        }
        actions={
          <>
            <ListActions listId={list.id} name={list.name} />
            <ButtonLink href={`/position-tracking?import=${encodeURIComponent(trackKeywords.join(","))}`} variant="secondary" title={trackKeywords.length < items.length ? `The top ${trackKeywords.length} keywords by volume are sent` : undefined}>
              <Target className="h-4 w-4" /> Track in Position Tracking
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 @4xl:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden @4xl:block">
          <Card>
            <CardHeader title="Lists" actions={<NewListButton variant="secondary" label="New" />} className="items-center" />
            <ul className="scroll-thin max-h-[560px] overflow-y-auto px-1.5 pb-2">
              {lists.map((l) => (
                <li key={l.id}>
                  <Link href={`/keyword-strategy?list=${l.id}${view !== "keywords" ? `&view=${view}` : ""}`} className={cn("flex items-center gap-2 rounded-md px-2 py-1.5 text-[14px]", l.id === list.id ? "bg-(--n-brand-soft) font-semibold text-(--n-brand-ink)" : "text-(--n-text-2) hover:bg-(--n-surface-3) hover:text-(--n-text)")}>
                    <span className="min-w-0 flex-1 truncate">{l.name}</span>
                    <span className="tabular-nums text-[12.5px] text-(--n-text-3)">{l.keywords}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <div className="min-w-0">
          <Card className="mb-4">
            <MetricStrip>
              <Metric label="Keywords" value={items.length.toLocaleString()} sub={`of ${MAX_LIST_KEYWORDS.toLocaleString()} max`} />
              <Metric label="Total volume" value={compact(list.volume)} sub={`${info.flag} monthly searches`} />
              {sites > 0 && <Metric label="On your sites" value={`${gscFound} / ${items.length}`} sub="Search Console, 3 months" />}
              <Metric label="Average KD" value={list.avgKd == null ? "n/a" : `${list.avgKd}%`} sub={list.avgKd == null ? undefined : kdBand(list.avgKd).label} />
              {sites === 0 && <Metric label="Average CPC" value={cpcs.length ? money(cpcs.reduce((s, i) => s + (i.cpc ?? 0), 0) / cpcs.length) : "n/a"} />}
              <Metric label="Clusters" value={clusters.filter((c) => c.keywords.length > 1).length} sub={`${clusters.filter((c) => c.keywords.length === 1).length} standalone keywords`} href={`${base}&view=clusters`} />
            </MetricStrip>
          </Card>

          <TabsNav
            param="view"
            className="mb-4"
            items={[
              { href: `${base}&view=keywords`, label: "Keywords", count: items.length.toLocaleString() },
              { href: `${base}&view=clusters`, label: "Clusters", count: clusters.filter((c) => c.keywords.length > 1).length.toLocaleString() },
              { href: `${base}&view=map`, label: "Mind map" },
            ]}
          />

          {view === "keywords" && (
            <>
              {items.length > 0 && <IntentStrip items={items} />}
              <Card>
                <CardHeader title="Keywords" description={newest ? `Metrics updated ${timeAgo(newest)}` : undefined} />
                <ListKeywordsTable listId={list.id} listName={list.name} items={items} db={list.db} gsc={sites > 0 ? stats : undefined} />
              </Card>
            </>
          )}

          {view !== "keywords" && items.length === 0 && (
            <Card>
              <EmptyState icon={<Layers className="h-5 w-5" />} title="Add keywords to see clusters" description="Clusters appear as soon as the list has keywords." />
            </Card>
          )}

          {view !== "keywords" && items.length > 0 && (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13.5px] text-(--n-text-2)">
                    Grouped by overlap of the Google top 10 (live SERPs via DataForSEO) · {STRICTNESS.find((s) => s.id === strict)?.note}
                    {items.length > MAX_CLUSTER_KEYWORDS && ` Only the top ${MAX_CLUSTER_KEYWORDS.toLocaleString()} keywords by volume are clustered.`}
                  </p>
                  <LinkSegmented items={STRICTNESS.map((s) => ({ href: `${base}&view=${view}${s.id !== "medium" ? `&strict=${s.id}` : ""}`, label: s.label, active: s.id === strict, title: s.note }))} />
                </div>
              {view === "clusters" ? <ClusterCards clusters={clusters} db={list.db} /> : <ClusterMap clusters={clusters} name={list.name} db={list.db} volume={list.volume} />}
            </>
          )}
        </div>
      </div>
    </Page>
  );
}

function trackable(items: ListItem[]) {
  const out: string[] = [];
  let len = 0;
  for (const i of items) {
    if (out.length >= 200 || len + i.keyword.length > 5000) break;
    out.push(i.keyword);
    len += i.keyword.length + 1;
  }
  return out;
}

function IntentStrip({ items }: { items: ListItem[] }) {
  const segments = INTENTS.map((i, idx) => ({ label: INTENT_META[i].label, value: items.filter((k) => k.intents[0] === i).length, color: `var(--n-series-${idx + 1})` }));
  return (
    <Card className="mb-4">
      <CardBody className="pt-3.5">
        <div className="mb-2 text-[13.5px] font-medium text-(--n-text-2)">
          Keywords by primary intent
        </div>
        <DistributionBar segments={segments} showLegend={false} />
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px]">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
              <span className="text-(--n-text-2)">{s.label}</span>
              <span className="tabular-nums font-medium text-(--n-text)">{s.value}</span>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

const clusterVolume = (c: Cluster) => (c.hasVolume ? compact(c.volume) : "n/a");

function ClusterCards({ clusters, db }: { clusters: Cluster[]; db: string }) {
  const grouped = clusters.filter((c) => c.keywords.length > 1);
  const single = clusters.filter((c) => c.keywords.length === 1);
  return (
    <>
      {grouped.length === 0 && <Callout className="mb-4">{"No keywords share enough results to form clusters at this strictness. Try “Loose”."}</Callout>}
      <Grid cols={3} className="mb-4">
        {grouped.map((c, i) => (
          <Card key={c.id} className="flex flex-col">
            <CardHeader
              title={
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--n-series-${(i % 8) + 1})` }} aria-hidden />
                  <KeywordLink keyword={c.pillar} db={db} className="text-(--n-text) hover:text-(--n-link)" />
                </span>
              }
              description={i === 0 || c.keywords.length >= 8 ? "Pillar page · one page targets all these keywords" : "Subpage · supports a pillar page"}
              actions={<Badge tone={i === 0 || c.keywords.length >= 8 ? "brand" : "neutral"}>{c.keywords.length} kw</Badge>}
            />
            <CardBody className="flex-1">
              <div className="mb-2 grid grid-cols-2 gap-2 rounded-md bg-(--n-surface-2) px-3 py-2">
                <div>
                  <div className="text-[12.5px] text-(--n-text-3)">Total volume</div>
                  <div className="tabular-nums text-[16px] font-semibold text-(--n-text)">{clusterVolume(c)}</div>
                </div>
                <div>
                  <div className="text-[12.5px] text-(--n-text-3)">Avg. KD</div>
                  <div className="text-[16px] font-semibold text-(--n-text)">{c.avgKd == null ? "n/a" : <KdBadge kd={c.avgKd} showLabel />}</div>
                </div>
              </div>
              <ul className="space-y-1">
                {c.keywords.slice(0, 8).map((k) => (
                  <li key={k.keyword} className="flex items-center gap-2 text-[13.5px]">
                    <KeywordLink keyword={k.keyword} db={db} className="min-w-0 flex-1 truncate" />
                    <span className="tabular-nums shrink-0 text-(--n-text-3)">{k.volume == null ? "n/a" : compact(k.volume)}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
            {c.keywords.length > 8 && <CardFooter className="text-(--n-text-3)">+{c.keywords.length - 8} more keywords</CardFooter>}
          </Card>
        ))}
      </Grid>
      {single.length > 0 && (
        <Card>
          <CardHeader title="Standalone keywords" description={`${single.length} keywords with a unique SERP; each needs its own page or can be dropped.`} />
          <CardBody>
            <div className="flex flex-wrap gap-1.5">
              {single.slice(0, 120).map((c) => (
                <Link key={c.id} href={`/keyword-overview?q=${encodeURIComponent(c.pillar)}&db=${db}`} className="inline-flex h-6 items-center gap-1.5 rounded-full border border-(--n-border) px-2.5 text-[13px] text-(--n-text-2) hover:border-(--n-brand)/40 hover:text-(--n-link)">
                  {c.pillar}
                  <span className="text-(--n-text-3)">{c.volume ? compact(c.volume) : ""}</span>
                </Link>
              ))}
              {single.length > 120 && <span className="text-[13px] text-(--n-text-3)">+{single.length - 120} more</span>}
            </div>
          </CardBody>
        </Card>
      )}
    </>
  );
}

function ClusterMap({ clusters, name, db, volume }: { clusters: Cluster[]; name: string; db: string; volume: number | null }) {
  const grouped = clusters.filter((c) => c.keywords.length > 1).slice(0, 14);
  const standalone = clusters.filter((c) => c.keywords.length === 1);
  const branches = grouped.map((c) => ({
    label: c.pillar,
    sub: `${c.keywords.length} kw${c.hasVolume ? ` · ${compact(c.volume)} vol` : ""}${c.avgKd != null ? ` · KD ${c.avgKd}%` : ""}`,
    href: `/keyword-overview?q=${encodeURIComponent(c.pillar)}&db=${db}`,
    children: c.keywords.filter((k) => k.keyword !== c.pillar).map((k) => ({ label: k.keyword, sub: k.volume == null ? undefined : compact(k.volume), href: `/keyword-overview?q=${encodeURIComponent(k.keyword)}&db=${db}` })),
  }));
  if (standalone.length)
    branches.push({ label: "Standalone keywords", sub: `${standalone.length} kw`, href: "", children: standalone.map((c) => ({ label: c.pillar, sub: c.volume ? compact(c.volume) : undefined, href: `/keyword-overview?q=${encodeURIComponent(c.pillar)}&db=${db}` })) });
  return (
    <Card>
      <CardHeader title="Topic mind map" description={`${grouped.length} clusters${clusters.filter((c) => c.keywords.length > 1).length > grouped.length ? " (largest 14 shown)" : ""} · click a keyword to open its overview`} />
      <CardBody>
        <MindMap root={name} rootSub={volume == null ? `${clusters.reduce((n, c) => n + c.keywords.length, 0)} keywords` : `${compact(volume)} total volume`} branches={branches.map((b) => ({ ...b, href: b.href || undefined }))} maxLeaves={5} />
      </CardBody>
    </Card>
  );
}
