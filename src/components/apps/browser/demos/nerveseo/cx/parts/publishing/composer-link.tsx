"use client";

import { useMemo } from "react";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Field, Input } from "../../ui/input";
import { buildUtmUrl, type Utm } from "../../model/publishing/core";
import { ChannelChip } from "./shared";

type Props = { linkUrl: string; setLinkUrl: (v: string) => void; utm: Utm; setUtm: (u: Utm) => void; channel: string | undefined; editable: boolean; domain: string; origin: string; links: Record<string, string>; /** The text says where the link goes */ placed: boolean };
export function LinkCard({ linkUrl, setLinkUrl, utm, setUtm, channel, editable, domain, origin, links, placed }: Props) {
  const utmPreview = useMemo(() => {
    if (!linkUrl.trim()) return null;
    try {
      return buildUtmUrl(linkUrl, { ...utm, source: channel ?? "social" });
    } catch (e) {
      return e instanceof Error ? `⚠ ${e.message}` : null;
    }
  }, [linkUrl, utm, channel]);

  return (
    <Card>
      <CardHeader title="Link & UTM tracking" description="One short link per channel (utm_source = channel) replaces {link}; clicks are tracked in Social analytics." />
      <CardBody className="grid gap-3">
        <Field label="Destination URL" htmlFor="pc-link">
          <Input id="pc-link" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} disabled={!editable} placeholder={`https://${domain}/…`} />
        </Field>
        <div className="grid gap-3 csm:grid-cols-4">
          {(["medium", "campaign", "term", "content"] as const).map((k) => (
            <Field key={k} label={`utm_${k}`} htmlFor={`pc-utm-${k}`}>
              <Input id={`pc-utm-${k}`} value={utm[k] ?? ""} onChange={(e) => setUtm({ ...utm, [k]: e.target.value })} disabled={!editable} placeholder={k === "campaign" ? "from campaign" : ""} />
            </Field>
          ))}
        </div>
        {utmPreview && <p className="rounded-md bg-surface-2 px-3 py-2 font-mono text-[13px] break-all text-text-2">{utmPreview}</p>}
        {linkUrl.trim() && !placed && (
          <p className="text-[13px] text-warning-ink">Add {"{link}"} to the text where the short link should appear.</p>
        )}
        {Object.keys(links).length > 0 && (
          <ul className="grid gap-1 text-[13.5px]">
            {Object.entries(links).map(([k, code]) => (
              <li key={k} className="flex items-center gap-2">
                <ChannelChip kind={k} /> <span className="font-mono">{origin}/l/{code}</span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
