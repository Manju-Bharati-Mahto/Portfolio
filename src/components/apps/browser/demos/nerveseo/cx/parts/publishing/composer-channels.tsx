"use client";

import { cn } from "@/lib/cn";
import Link from "../../shim/link";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { PUB_CHANNELS, pubChannel } from "../../model/publishing/core";
import { POST_TYPES, typeSupport } from "../../model/publishing/options";
import { ChannelChip } from "./shared";

type Props = { brandId: string; postType: string; setPostType: (t: string) => void; channels: string[]; toggle: (kind: string) => void; conns: { kind: string; connected: boolean; reason: string | null }[]; editable: boolean };
export function TypeChannels({ brandId, postType, setPostType, channels, toggle, conns, editable }: Props) {
  return (
    <Card>
      <CardHeader title="Post type & channels" description="Pick the format, then where it goes. Unconnected channels can still be planned and scheduled." />
      <CardBody className="grid gap-3">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Post type">
          {POST_TYPES.map((t) => (
            <button
              key={t.type}
              type="button"
              role="radio"
              aria-checked={postType === t.type}
              disabled={!editable}
              title={t.hint}
              onClick={() => setPostType(t.type)}
              className={cn("rounded-full border px-2.5 py-1 text-[13.5px]", postType === t.type ? "border-brand bg-brand-soft text-text" : "border-border text-text-2 hover:bg-surface-3")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
        {PUB_CHANNELS.map((c) => {
          const st = conns.find((x) => x.kind === c.kind);
          const on = channels.includes(c.kind);
          const support = typeSupport(postType, c.kind);
          return (
            <button
              key={c.kind}
              type="button"
              disabled={!editable || (support === "none" && !on)}
              onClick={() => toggle(c.kind)}
              title={support === "none" ? `Does not support this post type` : st?.connected ? "Connected" : (st?.reason ?? c.note ?? "")}
              className={cn("flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[14px] transition-colors disabled:opacity-50", on ? "border-brand bg-brand-soft text-text" : "border-border-strong text-text-2 hover:bg-surface-3")}
            >
              <ChannelChip kind={c.kind} />
              {c.name}
              {support === "manual" && <span className="text-[12px] text-text-3">manual</span>}
              <span className={cn("h-1.5 w-1.5 rounded-full", st?.connected ? "bg-good" : "bg-border-strong")} />
            </button>
          );
        })}
        </div>
      </CardBody>
      {channels.some((k) => !conns.find((x) => x.kind === k)?.connected) && (
        <p className="px-4 pb-3 text-[13px] text-text-3">
          Not connected: {channels.filter((k) => !conns.find((x) => x.kind === k)?.connected).map((k) => pubChannel(k)?.name).join(", ")} — these will be marked “channel not connected” when due (see{" "}
          <Link href={`/cx/publishing?brand=${brandId}&tab=settings`} className="text-link hover:underline">Channels & roles</Link>).
        </p>
      )}
    </Card>
  );
}
