import { detectFormat } from "./nerveseo-optimizer-intent.ts";
import { escapeHtml, markdownToHtml } from "./nerveseo-optimizer-markdown.ts";
import { parseDraft } from "./nerveseo-optimizer-parse.ts";
import { generateSchema } from "./nerveseo-optimizer-schema.ts";
import type { DraftInput } from "./nerveseo-optimizer-types.ts";

/** The article with its settings at the top, for a site that is built from Markdown. */
export function draftMarkdown(d: DraftInput) {
  const front = { title: d.title, description: d.metaDescription, slug: d.slug, keyword: d.keyword, ...(d.meta.canonical ? { canonical: d.meta.canonical } : {}) };
  return `---\n${Object.entries(front).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n\n${d.body}`;
}

/** A whole page: title, description, canonical, robots, Open Graph and structured data. */
export function draftHtml(d: DraftInput) {
  const doc = parseDraft(d.body);
  const m = d.meta;
  const jsonLd = m.schema?.trim() || JSON.stringify(generateSchema(d, doc, detectFormat(d.title, doc).format), null, 2);
  const tag = (name: string, value?: string, attr = "name") => (value ? `<meta ${attr}="${name}" content="${escapeHtml(value)}">` : "");
  const url = m.canonical || d.url;
  const head = [
    `<title>${escapeHtml(d.title || doc.h1s[0]?.text || d.keyword)}</title>`,
    tag("description", d.metaDescription),
    tag("robots", m.robots || "index, follow"),
    url ? `<link rel="canonical" href="${escapeHtml(url)}">` : "",
    tag("author", m.author?.name),
    tag("og:type", "article", "property"),
    tag("og:title", d.title, "property"),
    tag("og:description", d.metaDescription, "property"),
    tag("og:url", url, "property"),
    tag("og:image", m.featuredImage || doc.images[0]?.src, "property"),
    tag("article:published_time", m.publishedAt, "property"),
    tag("article:modified_time", m.modifiedAt, "property"),
    `<script type="application/ld+json">\n${jsonLd.replace(/<\/script/gi, "<\\/script")}\n</script>`,
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head.filter(Boolean).join("\n")}
</head>
<body>
<article>
${markdownToHtml(d.body)}
</article>
</body>
</html>
`;
}
