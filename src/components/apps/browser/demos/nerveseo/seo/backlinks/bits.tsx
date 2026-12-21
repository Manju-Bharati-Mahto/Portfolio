import { ExternalLink, Star } from "lucide-react";
import { Link } from "../router";
import type { ReactNode } from "react";
import { database } from "@/lib/demos/nerveseo-format";
import { dateLabel, dateTimeLabel, timeAgo } from "@/lib/demos/nerveseo-format";
import { cn } from "@/lib/cn";
import { DomainAvatar } from "../shared/badges";
import { Badge } from "../ui/badge";
import { Tooltip } from "../ui/tooltip";

export function BlDomainLink({ domain, className, external = true }: { domain: string; className?: string; external?: boolean }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <DomainAvatar domain={domain} />
      <Link href={`/backlink-analytics?q=${encodeURIComponent(domain)}`} className="truncate text-(--n-link) hover:underline">
        {domain}
      </Link>
      {external && (
        <Link href={`https://${domain}`} target="_blank" rel="noopener noreferrer" className="shrink-0 text-(--n-text-3) hover:text-(--n-text)" aria-label={`Open ${domain}`}>
          <ExternalLink className="h-3 w-3" />
        </Link>
      )}
    </span>
  );
}

export function CountryLabel({ code, short }: { code: string; short?: boolean }) {
  if (!code) return <span className="text-(--n-text-3)">n/a</span>;
  const info = database(code);
  const known = info.code === code.toUpperCase();
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      {known && <span aria-hidden>{info.flag}</span>}
      <span>{short || !known ? code.toUpperCase() : info.name}</span>
    </span>
  );
}

export const shortDate = (d: string | null | undefined) => (d ? dateLabel(d) : "n/a");

export function RelBadges({ rel, follow }: { rel: string[]; follow: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {follow && !rel.length && <Badge tone="good">Follow</Badge>}
      {rel.includes("nofollow") && <Badge>Nofollow</Badge>}
      {rel.includes("ugc") && <Badge tone="info">UGC</Badge>}
      {rel.includes("sponsored") && <Badge tone="warning">Sponsored</Badge>}
      {follow && rel.length > 0 && !rel.includes("nofollow") && <Badge tone="good">Follow</Badge>}
    </span>
  );
}

export function NewLostBadge({ isNew, isLost }: { isNew?: boolean; isLost?: boolean }) {
  if (isLost) return <Badge tone="critical">Lost</Badge>;
  if (isNew) return <Badge tone="brand">New</Badge>;
  return null;
}

export function Stars({ value, reason, size = 14 }: { value: number; reason?: string; size?: number }) {
  const stars = (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} style={{ width: size, height: size }} className={i <= value ? "fill-[var(--n-warning)] text-[var(--n-warning)]" : "text-(--n-border-strong)"} aria-hidden />
      ))}
    </span>
  );
  return reason ? <Tooltip content={reason}>{stars}</Tooltip> : stars;
}

export function ShareList({ items, format, color = "var(--n-series-1)", labelWidth = "w-32" }: { items: { label: ReactNode; value: number; share: number; key?: string }[]; format: (v: number) => string; color?: string; labelWidth?: string }) {
  const max = Math.max(...items.map((i) => i.share), 1);
  return (
    <ul className="space-y-2">
      {items.map((it, idx) => (
        <li key={it.key ?? idx} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-2.5 text-[14px]">
          <span className={cn("truncate text-(--n-text-2)", labelWidth)}>{it.label}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-(--n-surface-3)">
            <span className="block h-full rounded-full" style={{ width: `${(it.share / max) * 100}%`, background: color }} />
          </span>
          <span className="tabular-nums w-14 text-right font-medium text-(--n-text)">{format(it.value)}</span>
          <span className="tabular-nums w-12 text-right text-[13px] text-(--n-text-3)">{it.share.toFixed(1)}%</span>
        </li>
      ))}
    </ul>
  );
}

export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  return (
    <time dateTime={iso} title={dateTimeLabel(iso)} className={className} suppressHydrationWarning>
      {timeAgo(iso)}
    </time>
  );
}
