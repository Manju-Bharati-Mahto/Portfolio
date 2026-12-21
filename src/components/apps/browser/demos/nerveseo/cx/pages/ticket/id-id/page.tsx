"use client";

import { allRows, getTicket } from "../../../model/inbox/store";
import { ticketWorkspace } from "../../../model/inbox/workspace";
import { Redirect, useQuery } from "../../../shim/nav";
import { useBrand, useData } from "../../../data/common";
import { BrandSwitcher } from "../../../parts/brand-switcher";
import { TicketView } from "../../../parts/inbox/ticket-view";
import Link from "../../../shim/link";
import { Page } from "../../../shell/page";

export default function TicketPage({ id }: { id: string }) {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const detail = getTicket(d, id);
  if (!detail) return <Redirect to="/cx/inbox" />;
  const t = detail.ticket, rows = allRows(d).filter((r) => r.id === id);
  const act = typeof sp.act === "string" ? sp.act : null;
  return (
    <Page wide>

      <div className="mb-2 flex min-h-8 items-center gap-2 text-[13.5px] text-text-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5"><Link href={`/cx/inbox?brand=${brand.id}`} className="hover:text-text hover:underline">Tickets</Link><span aria-hidden>/</span><h1 className="truncate font-medium text-text">Ticket {t.number}</h1></nav>
        <span className="ml-auto shrink-0"><BrandSwitcher brands={[brand]} current={brand.id} /></span>
      </div>
      <TicketView
        {...ticketWorkspace(d, detail)}
        prefs={d.inbox.prefs}
        role={brand.role}
        detail={detail}
        mediaType={rows[0]?.media_type ?? "other"}
        backHref={`/cx/inbox?brand=${brand.id}`}
        tickets={rows}
        act={act}
      />
    </Page>
  );
}
