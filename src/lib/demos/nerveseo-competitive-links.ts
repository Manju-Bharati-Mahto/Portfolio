export function keywordListHref(keywords: string[], db: string) {
  const list = [...new Set(keywords)].slice(0, 300);
  return `/keyword-strategy?import=${encodeURIComponent(list.join(","))}&db=${encodeURIComponent(db)}`;
}

export function compareHref(path: string, domains: string[], extra: Record<string, string | undefined> = {}) {
  const p = new URLSearchParams();
  for (const d of domains) p.append("d", d);
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  return `${path}?${p.toString()}`;
}

