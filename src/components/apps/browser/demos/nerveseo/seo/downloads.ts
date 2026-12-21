import { downloadBlob, downloadCsv } from "@/lib/demos/nerveseo-format";
import { draftHtml, draftMarkdown } from "@/lib/demos/nerveseo-optimizer-export";
import { slugify } from "@/lib/demos/nerveseo-optimizer-parse";
import { optimizerState } from "@/lib/demos/nerveseo-optimizer-seed";
import { CHECK_MAP } from "@/lib/demos/nerveseo-site-audit-checks";
import { allIssues, allLinks, findRun, issueRows, pageExport } from "@/lib/demos/nerveseo-site-audit-data";
import { findProject } from "@/lib/demos/nerveseo-data";
import { downloadDisavow } from "./backlink-audit/actions";
import { now } from "./store";
import { toast } from "./ui/toast";

type Rows = (string | number | null | undefined)[][];
const safe = (name: string) => name.replace(/[^\w.-]+/g, "-");

function siteAudit(sp: URLSearchParams) {
  const audit = now().siteAudit;
  const crawl = findRun(audit, sp.get("crawl") ?? "");
  if (!crawl) return false;
  const type = sp.get("type") ?? "issues";
  let rows: Rows;
  let name = type;
  if (type === "issue") {
    const check = CHECK_MAP[sp.get("check") ?? ""];
    if (!check) return false;
    name = check.id;
    rows = [["URL", "Details", "HTTP status", "Crawl depth", "Incoming internal links", "Page title"], ...issueRows(audit, crawl.id, check.id).map((r) => [r.url, r.detail, r.status, r.depth, r.inlinks, r.title])];
  } else if (type === "pages") {
    const data = pageExport(audit, crawl.id).map((r) => Object.entries(r));
    rows = [(data[0] ?? []).map(([k]) => k), ...data.map((r) => r.map(([, v]) => (v == null ? "" : String(v))))];
  } else if (type === "links") {
    rows = [["Source URL", "Target URL", "Anchor", "Internal", "Nofollow", "rel", "Target status"], ...allLinks(audit, crawl.id).map((r) => [r.source, r.target, r.anchor, r.internal ? "yes" : "no", r.nofollow ? "yes" : "no", r.rel, r.status])];
  } else {
    rows = [["Severity", "Category", "Issue", "URL", "Details"], ...allIssues(audit, crawl.id).map((r) => [CHECK_MAP[r.check_id]?.severity, CHECK_MAP[r.check_id]?.category, CHECK_MAP[r.check_id]?.title ?? r.check_id, r.url, r.detail])];
  }
  downloadCsv(safe(`site-audit-${crawl.domain}-${name}-${crawl.started_at.slice(0, 10)}`), rows);
  return true;
}

/** An optimizer draft as a page that is ready to publish, or as Markdown. */
function optimizerDraft(sp: URLSearchParams, path: string) {
  const draft = optimizerState(now()).drafts.find((d) => d.id === path.split("/")[3]);
  if (!draft) return false;
  const md = sp.get("format") === "md";
  const name = slugify(draft.slug || draft.title || draft.keyword) || "article";
  downloadBlob(`${name}.${md ? "md" : "html"}`, new Blob([md ? draftMarkdown(draft) : draftHtml(draft)], { type: `text/${md ? "markdown" : "html"};charset=utf-8` }));
  return true;
}

function disavow(sp: URLSearchParams) {
  const id = sp.get("project") ?? "";
  if (!findProject(now(), id)) return false;
  downloadDisavow(id);
  return true;
}

const FILES: [string, (sp: URLSearchParams, path: string) => boolean][] = [
  ["/api/site-audit/export", siteAudit],
  ["/api/optimizer/", optimizerDraft],
  ["/api/backlinks/disavow", disavow],
];

/** The real app downloads these files from its server. Here they are made in the page, from the same rows. */
export function download(href: string) {
  const [path, query = ""] = href.split("?");
  const file = FILES.find(([start]) => path.startsWith(start));
  if (!file?.[1](new URLSearchParams(query), path)) toast("There is nothing to download yet.", "info");
}
