"use client";

import { useBrand, useData } from "../../data/common";
import { useQuery } from "../../shim/nav";
import { BrandSwitcher } from "../../parts/brand-switcher";
import { CardStream } from "../../parts/inbox/stream-page";
import { Page, PageHeader } from "../../shell/page";
import { streamPageData } from "../../model/inbox/page-data";
import { parseStreamFilters } from "../../model/inbox/stream";
import { bookmarkStream } from "../../model/inbox/streams";
import { num } from "../../base/format";


export default function BookmarksPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const crumbs = [{ label: "CX" }, { label: "Messages" }, { label: "Bookmarks" }];
  const f = { ...parseStreamFilters(sp), channel: typeof sp.channel === "string" ? sp.channel : undefined, scope: typeof sp.scope === "string" ? sp.scope : undefined };
  const data = streamPageData(d), stream = bookmarkStream(d, f);
  return (
    <Page wide>
      <PageHeader title="Bookmarks" subject={brand.name} breadcrumbs={crumbs}
        meta={<span className="text-[13.5px] text-text-3">{num(stream.tickets)} tickets · {num(stream.messages)} messages · only you see your bookmarks</span>}
        actions={<BrandSwitcher brands={[brand]} current={brand.id} />} className="mb-4" />
      <CardStream
        ctx={data.ctx} prefs={data.prefs} cards={stream.cards} facets={stream.facets} variant="bookmark" scopeOptions={data.scope}
        more={{ sentiment: true, assignees: data.options.assignees, kind: [["ticket", "Tickets"], ["message", "Messages"]] }}
        total={stream.cards.length} searchPlaceholder="Search bookmarks, notes, authors"
        empty={stream.total ? { title: "No bookmarks match", description: "Clear the filters to see all your bookmarks." } : { title: "No bookmarks yet", description: "Use the book icon on any ticket or message card (or in a ticket) to save it here." }}
      />
    </Page>
  );
}
