import { Wand2 } from "lucide-react";
import { Link, type PageProps } from "../router";
import { database } from "@/lib/demos/nerveseo-format";
import { gscSeedStats, gscSiteCount, toCells } from "@/lib/demos/nerveseo-keywords-gsc";
import { ideaPool, selectIdeas } from "@/lib/demos/nerveseo-keywords-ideas";
import { normalizeKw } from "@/lib/demos/nerveseo-keywords-text";
import { MATCH_TYPES, type MatchType } from "@/lib/demos/nerveseo-keywords-types";
import { ToolSearch } from "../shared/tool-search";
import { Page, PageHeader } from "../shell/page";
import { useData } from "../store";
import { Badge } from "../ui/badge";
import { ButtonLink } from "../ui/button";
import { Card } from "../ui/card";
import { Callout, EmptyState } from "../ui/feedback";
import { LinkSegmented } from "../keywords/link-tabs";
import { MagicTool } from "../keywords/magic-tool";
import { SourceBadges } from "../keywords/source-badges";

const EXAMPLES = ["running shoes", "seo", "credit card", "air fryer recipes", "mba colleges"];
const BREADCRUMBS = [{ label: "Keyword research" }, { label: "Keyword Magic Tool", href: "/keyword-magic-tool" }];

export default function KeywordMagicToolPage({ sp }: PageProps) {
  const data = useData();
  const raw = typeof sp.q === "string" ? sp.q : "";
  const db = database(typeof sp.db === "string" ? sp.db : "US").code;
  const match: MatchType = MATCH_TYPES.some((m) => m.id === sp.match) ? (sp.match as MatchType) : "broad";
  const questions = sp.questions === "1";
  const seed = normalizeKw(raw);
  const invalid = !seed ? null : seed.length > 80 ? "Seed keywords can be at most 80 characters." : /[,\n;]/.test(raw) ? "Enter one seed keyword. To analyze several keywords at once, use Keyword Overview in bulk mode." : !/[\p{L}\p{N}]/u.test(seed) ? "Enter a keyword with at least one letter or number." : null;

  if (!seed || invalid)
    return (
      <Page>
        <PageHeader breadcrumbs={BREADCRUMBS} title="Keyword Magic Tool" description="Turn one seed keyword into hundreds of ideas: grouped by topic, filterable by volume, difficulty and intent, enriched with real Google Autocomplete suggestions.">
          <ToolSearch placeholder="Enter a seed keyword, e.g. running shoes" defaultValue={raw} />
        </PageHeader>
        {invalid && (
          <Callout tone="warning" className="mb-4" action={/[,\n;]/.test(raw) ? <ButtonLink size="sm" href={`/keyword-overview?q=${encodeURIComponent(raw)}&db=${db}`}>Open bulk analysis</ButtonLink> : undefined}>
            {invalid}
          </Callout>
        )}
        <Card>
          <EmptyState
            icon={<Wand2 className="h-5 w-5" />}
            title="Find keyword ideas for any seed"
            description="Match types (broad, phrase, exact, related), question keywords, word groups and filters work like the tool you know. Try an example:"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {EXAMPLES.map((e) => (
                  <ButtonLink key={e} prefetch={false} href={`/keyword-magic-tool?q=${encodeURIComponent(e)}&db=${db}`} size="sm">
                    {e}
                  </ButtonLink>
                ))}
              </div>
            }
          />
        </Card>
      </Page>
    );

  const pool = ideaPool(seed, db);
  const stats = gscSeedStats(data, seed);
  const sel = selectIdeas(pool, match, questions);
  const cells = toCells(Object.fromEntries(sel.rows.filter((r) => stats[r.keyword]).map((r) => [r.keyword, stats[r.keyword]])));
  const gscFound = Object.keys(cells).length;
  const counts = Object.fromEntries((["broad", "phrase", "exact"] as const).map((m) => [m, selectIdeas(pool, m, questions, 0).total]));
  if (match === "related") counts.related = sel.total;
  const questionCount = selectIdeas(pool, match, true, 0).total;
  const allCount = questions ? selectIdeas(pool, match, false, 0).total : sel.total;
  const info = database(db);
  const href = (m: MatchType, q: boolean) => `/keyword-magic-tool?q=${encodeURIComponent(seed)}&db=${db}${m !== "broad" ? `&match=${m}` : ""}${q ? "&questions=1" : ""}`;
  const ac = pool.autocomplete;

  return (
    <Page wide>
      <PageHeader
        breadcrumbs={BREADCRUMBS}
        title="Keyword Magic Tool:"
        subject={seed}
        meta={
          <>
            <SourceBadges fetchedAt={pool.fetchedAt} autocomplete={ac} gsc={gscFound ? `${gscFound} of your queries` : null} />
            <Badge>
              {info.flag} {info.name}
            </Badge>
            {pool.topicName && <Badge tone="brand">{pool.topicName}</Badge>}
          </>
        }
        actions={
          <ButtonLink href={`/keyword-overview?q=${encodeURIComponent(seed)}&db=${db}`} variant="secondary">
            Keyword Overview
          </ButtonLink>
        }
      >
        <ToolSearch placeholder="Enter a seed keyword" keep={["match"]} />
      </PageHeader>

      <p className="-mt-2 mb-4 text-[13.5px] text-(--n-text-3)">
        Sources: DataForSEO Labs keyword database + <span className="font-medium text-(--n-good-ink)">Google Autocomplete</span> ({ac.count.toLocaleString()} suggestions for “{seed}”; their metrics come from the same database)
        {gscFound > 0 && <> · <span className="font-medium text-(--n-good-ink)">Search Console</span>: {gscFound.toLocaleString()} of these keywords already get impressions on your sites</>}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <LinkSegmented
          items={[
            { href: href(match, false), label: "All keywords", active: !questions, count: allCount.toLocaleString() },
            { href: href(match, true), label: "Questions", active: questions, count: questionCount.toLocaleString() },
          ]}
        />
        <LinkSegmented
          items={MATCH_TYPES.map((m) => ({ href: href(m.id, questions), label: m.label, active: match === m.id, count: counts[m.id]?.toLocaleString(), title: m.note }))}
        />
      </div>

      {sel.total === 0 ? (
        <Card>
          <EmptyState
            title={questions ? "No question keywords for this match type" : "No keywords found"}
            description={match === "exact" ? "Exact match needs the seed phrase word for word. Try Phrase or Broad match." : "Try a broader match type or a shorter seed keyword."}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <ButtonLink href={href("broad", false)} size="sm">
                  Broad match, all keywords
                </ButtonLink>
                <ButtonLink href={href("related", false)} size="sm">
                  Related keywords
                </ButtonLink>
              </div>
            }
          />
        </Card>
      ) : (
        <MagicTool seed={seed} db={db} match={match} rows={sel.rows} total={sel.total} truncated={sel.truncated} hasAutocomplete={sel.rows.some((r) => r.ac)} gsc={gscSiteCount(data) > 0 ? cells : undefined} />
      )}
      <p className="mt-4 text-[13px] text-(--n-text-3)">
        Tip: select keywords and use <span className="font-medium text-(--n-text-2)">Add to list</span> to cluster them in the{" "}
        <Link href="/keyword-strategy" className="text-(--n-link) hover:underline">
          Keyword Strategy Builder
        </Link>
        .
      </p>
    </Page>
  );
}
