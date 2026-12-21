"use client";

import { useBrand, useData, clock } from "../../../data/common";
import { useQuery } from "../../../shim/nav";
import { Columns3, LayoutDashboard } from "lucide-react";
import Link from "../../../shim/link";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { CommandWall } from "../../../parts/listening/command-wall";
import { BoardEditor, StreamColumns } from "../../../parts/listening/streams-board";
import { Page, PageHeader } from "../../../shell/page";
import { ButtonLink } from "../../../ui/button";
import { Card } from "../../../ui/card";
import { EmptyState } from "../../../ui/feedback";
import { STREAM_CHANNELS, streamItems } from "../../../model/listening/command";
import { LISTEN_SOURCES, sourceLabel } from "../../../model/listening/sources";
import { cn } from "@/lib/cn";


export default function StreamsPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const { boards } = d.listening;
  const board = boards.find((b) => b.id === sp.board) ?? boards[0];
  const topicOpts = d.topics.map((t) => ({ value: t.id, label: t.name }));
  const CHANNEL_LABEL: Record<string, string> = { facebook: "Facebook (inbox)", instagram: "Instagram (inbox)", linkedin: "LinkedIn (inbox)", x: "X (inbox)", whatsapp: "WhatsApp", email: "Email", livechat: "Live chat", webform: "Web form" };
  const sourceOpts = [...LISTEN_SOURCES.map((s) => ({ value: s, label: sourceLabel(s) })), ...STREAM_CHANNELS.filter((c) => !LISTEN_SOURCES.some((s) => s === c)).map((c) => ({ value: c, label: CHANNEL_LABEL[c] }))];
  const streams = board ? board.streams.map((s) => ({ ...s, items: streamItems(d, s, 30) })) : [];
  return (
    <Page wide>
      <PageHeader
        breadcrumbs={[{ label: "CX" }, { label: "Command centre", href: `/cx/command?brand=${brand.id}` }, { label: "Streams" }]}
        title="Streams"
        subject={brand.name}
        description="Social wall: boards of live streams of listening mentions and connected-channel tickets (Facebook, Instagram, LinkedIn, email…), filtered by topic, source, sentiment or keyword."
        actions={
          <>
            <BrandSwitcher brands={[brand]} current={brand.id} />
            <ButtonLink href={`/cx/command?brand=${brand.id}`} variant="secondary"><LayoutDashboard className="h-4 w-4" /> Command centre</ButtonLink>
            <BoardEditor brandId={brand.id} topics={topicOpts} sources={sourceOpts} />
          </>
        }
      />
      {!board ? (
        <Card>
          <EmptyState icon={<Columns3 className="h-5 w-5" />} title="No boards yet" description="Create a board with streams such as “All mentions”, “Negative” and one per competitor. It opens as a full-screen wall." action={<BoardEditor brandId={brand.id} topics={topicOpts} sources={sourceOpts} />} />
        </Card>
      ) : (
        <>
          {boards.length > 1 && (
            <nav className="mb-3 flex flex-wrap gap-1" aria-label="Boards">
              {boards.map((b) => (
                <Link key={b.id} href={`/cx/command/streams?brand=${brand.id}&board=${b.id}`} className={cn("rounded-full border px-3 py-1 text-[13.5px]", b.id === board.id ? "border-brand bg-brand-soft text-brand-ink" : "border-border-strong text-text-2 hover:text-text")}>{b.name}</Link>
              ))}
            </nav>
          )}
          <CommandWall title={board.name} updatedAt={new Date(clock()).toISOString()} refreshSec={30} toolbar={<BoardEditor brandId={brand.id} board={{ id: board.id, name: board.name, streams: board.streams }} topics={topicOpts} sources={sourceOpts} compact />}>
            <StreamColumns brandId={brand.id} streams={streams} />
          </CommandWall>
        </>
      )}
    </Page>
  );
}
