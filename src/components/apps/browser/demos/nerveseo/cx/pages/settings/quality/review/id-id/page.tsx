"use client";

import { useBrand, useData } from "../../../../../data/common";
import { Redirect } from "../../../../../shim/nav";
import { humanDuration } from "../../../../../model/insights/metrics";
import { getReview, getScorecard, ticketThread } from "../../../../../model/insights/quality";
import { dateTimeLabel } from "../../../../../base/format";
import { Page, PageHeader } from "../../../../../shell/page";
import { Badge } from "../../../../../ui/badge";
import { ButtonLink } from "../../../../../ui/button";
import { Card, CardBody, CardHeader } from "../../../../../ui/card";
import { Callout } from "../../../../../ui/feedback";
import { BrandMeta, cxHref, ticketHref } from "../../../../../parts/insights/common";
import { ReviewForm } from "../../../../../parts/insights/review-form";
import { cn } from "@/lib/cn";

export default function ReviewPage({ id }: { id: string }) {
  const d = useData(), brand = useBrand(), review = getReview(d, id), thread = review && ticketThread(d, review.ticket_id);
  if (!review || !thread) return <Redirect to="/cx/settings/quality?tab=queue" />;
  const card = getScorecard(d, review.scorecard_id), { ticket, messages } = thread;
  const supervisors = d.agents.filter((a) => a.role === "owner" || a.role === "admin" || a.role === "supervisor" || a.id === d.me).map((a) => ({ id: a.id, name: a.name }));
  const frt = ticket.first_response_at ? (new Date(ticket.first_response_at).getTime() - new Date(ticket.created_at).getTime()) / 1000 : null;
  const art = ticket.resolved_at ? (new Date(ticket.resolved_at).getTime() - new Date(ticket.created_at).getTime()) / 1000 : null;

  return (
    <Page wide>
      <PageHeader
        breadcrumbs={[{ label: "CX", href: cxHref("/cx", brand.id) }, { label: "Settings", href: cxHref("/cx/settings", brand.id) }, { label: "Quality assessment", href: cxHref("/cx/settings/quality", brand.id, { tab: "queue" }) }, { label: `Ticket #${ticket.number}` }]}
        title={`Review ticket #${ticket.number}`}
        subject={card?.name}
        description={ticket.subject || undefined}
        meta={
          <BrandMeta switcher={[brand]} current={brand.id}>
            <Badge>{ticket.channel_kind}</Badge>
            <Badge tone="info">Agent: {ticket.agent ?? "Unassigned"}</Badge>
            {review.reviewer && <Badge>Reviewer: {review.reviewer}</Badge>}
          </BrandMeta>
        }
        actions={<ButtonLink href={ticketHref(brand.id, ticket.id)}>Open in inbox</ButtonLink>}
      />
      <div className="grid gap-4 clg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <Card className="h-fit">
          <CardHeader title="Conversation" description={`${messages.length} messages · read-only`} />
          <CardBody className="pt-1">
            <div className="mb-3 grid grid-cols-3 gap-2 text-[13px]">
              <div className="rounded-md bg-surface-2 px-2 py-1.5"><div className="text-text-3">First response</div><div className="font-semibold text-text">{humanDuration(frt)}</div></div>
              <div className="rounded-md bg-surface-2 px-2 py-1.5"><div className="text-text-3">Resolution</div><div className="font-semibold text-text">{humanDuration(art)}</div></div>
              <div className="rounded-md bg-surface-2 px-2 py-1.5"><div className="text-text-3">CSAT</div><div className="font-semibold text-text">{ticket.csat ?? "n/a"}</div></div>
            </div>
            <div className="scroll-thin max-h-[70cqh] space-y-2.5 overflow-y-auto pr-1">
              {messages.length === 0 && <p className="py-8 text-center text-[14px] text-text-3">This ticket has no messages.</p>}
              {messages.map((m) => (
                <div key={m.id} className={cn("flex", m.direction === "out" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[88%] rounded-lg px-3 py-2 text-[14px]", m.direction === "in" ? "bg-surface-3 text-text" : m.direction === "out" ? "bg-brand-soft text-text" : "border border-dashed border-warning bg-warning-soft text-text")}>
                    <div className="mb-0.5 text-[12.5px] text-text-3">
                      {m.direction === "note" ? "Internal note · " : ""}
                      {m.author_name || (m.direction === "in" ? ticket.contact ?? "Customer" : "Agent")} · {dateTimeLabel(m.created_at)}
                    </div>
                    <div className="break-words whitespace-pre-wrap">{m.body}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
        <div className="min-w-0">
          {card ? (
            <ReviewForm
              brand={brand.id}
              review={review}
              supervisors={supervisors}
              sections={card.sections}
              passScore={card.pass_score}
              ai
            />
          ) : (
            <Callout tone="warning" title="Scorecard deleted">This review&apos;s scorecard no longer exists. Its stored score ({review.score == null ? "n/a" : `${review.score.toFixed(0)}%`}) is kept for reporting.</Callout>
          )}
        </div>
      </div>
    </Page>
  );
}
