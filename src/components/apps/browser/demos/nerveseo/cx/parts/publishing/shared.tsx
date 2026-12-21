import { NetworkIcon } from "../network-icon";
import { Badge } from "../../ui/badge";
import { TabsNav } from "../../ui/tabs";
import { STATUS_LABEL, STATUS_TONE, pubChannel, type PostStatus } from "../../model/publishing/core";
import { cn } from "@/lib/cn";

export function PubNav({ brandId, pending }: { brandId: string; pending?: number }) {
  const q = `brand=${brandId}`;
  return (
    <TabsNav
      className="mb-5"
      items={[
        { href: `/cx/publishing?${q}`, label: "Posts" },
        { href: `/cx/publishing?${q}&tab=approvals`, label: "Approvals", count: pending ? pending : undefined },
        { href: `/cx/publishing/calendar?${q}`, label: "Calendar" },
        { href: `/cx/publishing/assets?${q}`, label: "Assets" },
        { href: `/cx/publishing?${q}&tab=links`, label: "Links" },
        { href: `/cx/publishing?${q}&tab=settings`, label: "Channels & roles" },
      ]}
    />
  );
}

export function ChannelChip({ kind, className, withName }: { kind: string; className?: string; withName?: boolean }) {
  const name = pubChannel(kind)?.name ?? kind;
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] text-text-2", className)} title={name}>
      <NetworkIcon kind={kind} className="h-5 w-5" />
      {withName && name}
    </span>
  );
}

export function StatusBadge({ status }: { status: PostStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}
