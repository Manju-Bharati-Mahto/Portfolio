"use client";

import { FileText, PlayCircle } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { ACCENT_TEXT, useStreamHref } from "./stream-ui";
import { isImage, isVideo, needsClamp, richSegments } from "../../model/inbox/stream";
import { hasLittleMarkup, parseLittleText } from "../../model/inbox/linkedin-text";
import Link from "../../shim/link";
import type { CardMedia } from "../../model/inbox/stream";

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, (c) => `\\${c}`);

function withTags(text: string, tagged: { name: string; urn: string }[], key: string) {
  const names = [...new Map(tagged.filter((x) => x.name.trim().length > 1).map((x) => [x.name, x])).values()].sort((a, b) => b.name.length - a.name.length);
  if (!names.length) return [<span key={key}>{text}</span>];
  const re = new RegExp(`(${names.map((x) => escapeRe(x.name)).join("|")})`, "g");
  return text.split(re).map((part, i) => {
    const hit = names.find((x) => x.name === part);
    if (!hit) return <span key={`${key}.${i}`}>{part}</span>;
    const org = /^urn:li:(?:organization|company):(\d+)$/.exec(hit.urn)?.[1];
    return org
      ? <Link key={`${key}.${i}`} href={`https://linkedin.example/company/${org}`} className={cn("font-semibold hover:underline", ACCENT_TEXT)}>{part}</Link>
      : <span key={`${key}.${i}`} className={cn("font-semibold", ACCENT_TEXT)}>{part}</span>;
  });
}

export function CardBody({ text: raw, media, small, tagged = [] }: { text: string; media: CardMedia[]; small?: boolean; tagged?: { name: string; urn: string }[] }) {
  const parsed = hasLittleMarkup(raw) ? parseLittleText(raw) : null;
  const text = parsed?.text ?? raw;
  const tags = parsed ? [...tagged, ...parsed.spans.flatMap((x) => (x.kind === "mention" ? [{ name: x.name, urn: x.urn }] : []))] : tagged;
  const { href } = useStreamHref();
  const [open, setOpen] = useState(false);
  const clamp = needsClamp(text) || media.length > 3;
  if (!text && !media.length) return null;
  return (
    <div className="mt-1.5">
      <div className={cn("whitespace-pre-line text-text [overflow-wrap:anywhere]", small ? "text-[14.5px] leading-6" : "text-[15px] leading-6", clamp && !open && "line-clamp-3")}>
        {richSegments(text).map((s, i) =>
          s.kind === "link" ? <Link key={i} href={s.href ?? ""} className={cn("hover:underline", ACCENT_TEXT)}>{s.text}</Link>
          : s.kind === "hashtag" ? <Link key={i} href={href({ q: `#${s.tag}`, t: null })} className={cn("font-semibold hover:underline", ACCENT_TEXT)} scroll={false}>{s.text}</Link>
          : s.kind === "handle" ? <span key={i} className={ACCENT_TEXT}>{s.text}</span>
          : withTags(s.text, tags, String(i)),
        )}
      </div>
      {media.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {(open ? media : media.slice(0, 3)).map((m, i) => (
            <Link key={i} href={m.url} className="block overflow-hidden rounded border border-border bg-surface-2" title={m.name ?? m.type}>
              {isImage(m) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt={m.name ?? "Attached image"} loading="lazy" className="h-20 max-w-[180px] object-cover" />
              ) : (
                <span className="flex h-20 w-28 flex-col items-center justify-center gap-1 text-[12px] text-text-2">
                  {isVideo(m) ? <PlayCircle className="h-6 w-6" /> : <FileText className="h-6 w-6" />}<span className="max-w-24 truncate">{m.name ?? m.type}</span>
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
      {clamp && (
        <div className="mt-2 text-center">
          <button type="button" onClick={() => setOpen((x) => !x)} className={cn("text-[13px] font-semibold tracking-[0.12em] uppercase hover:underline", ACCENT_TEXT)}>{open ? "Read less" : "Read more"}</button>
        </div>
      )}
    </div>
  );
}
