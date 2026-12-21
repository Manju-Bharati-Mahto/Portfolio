"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { dateTimeLabel } from "../../base/format";
import { slaStatus } from "../../model/inbox/sla";
import type { TicketDetail } from "../../model/inbox/store";
import { summarizeAction } from "../../pages/inbox/actions";
import Link from "../../shim/link";
import { Badge } from "../../ui/badge";
import type { ConversationProps } from "./conversation";
import { Section, SmallBtn } from "./ticket-bits";
import { TicketReviewPanel } from "./ticket-review";
import { Ago, SlaClockRow, useNow } from "./time";
import { Avatar, ChannelIcon, KeyValue, SentimentBadge, statusLabel } from "./ui";

const INTENTS: Record<string, string> = { complaint: "Complaint", query: "Query", feedback: "Feedback", praise: "Praise", purchase: "Purchase intent", cancellation: "Cancellation / churn risk", spam: "Spam", other: "Other" };

/** The read-only half of the ticket's side panel: signals, SLA clocks, summary, details, customer, review and activity. */
export function TicketInfo({ detail, openTicket, onError: setError, ...props }: ConversationProps & { detail: TicketDetail; openTicket: (id: string) => string; onError: (text: string) => void }) {
  const { brand, ai } = props, t = detail.ticket, sla = slaStatus(t, useNow(15_000));
  const [summary, setSummary] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <>
          {props.signals && (
            <Section title="Signals">
              <KeyValue label="Predicted CSAT">{props.signals.csat.known ? `${props.signals.csat.value.toFixed(1)} / 5` : "n/a"}</KeyValue>
              <KeyValue label="Churn risk"><Badge tone={props.signals.churn.level === "high" ? "critical" : props.signals.churn.level === "medium" ? "warning" : "good"}>{props.signals.churn.level} · {props.signals.churn.score}</Badge></KeyValue>
              <KeyValue label="Escalation likelihood"><Badge tone={props.signals.escalation.level === "high" ? "critical" : props.signals.escalation.level === "medium" ? "warning" : "good"}>{props.signals.escalation.level} · {props.signals.escalation.score}</Badge></KeyValue>
              {[...props.signals.churn.reasons, ...props.signals.escalation.reasons].length > 0 && <p className="mt-1 text-[12.5px] text-text-3">{[...new Set([...props.signals.churn.reasons, ...props.signals.escalation.reasons])].slice(0, 4).join(" · ")}</p>}
            </Section>
          )}

          <Section title="SLA">
            <SlaClockRow label="First response" c={sla.firstResponse} />
            <SlaClockRow label="Resolution" c={sla.resolution} />
            {t.first_response_at && <KeyValue label="Responded">{dateTimeLabel(t.first_response_at)}</KeyValue>}
          </Section>

          {ai && (
            <Section title="AI summary" action={<SmallBtn onClick={async () => { setBusy("sum"); const r = await summarizeAction(brand.id, t.id); setBusy(null); if (r.ok) setSummary(r.data ?? "No summary returned."); else setError(r.error); }}><Sparkles className="h-3 w-3" />{busy === "sum" ? "Working…" : summary ? "Refresh" : "Summarise"}</SmallBtn>}>
              {summary ? <p className="text-[13.5px] whitespace-pre-wrap text-text">{summary}</p> : <p className="text-[13px] text-text-3">Summarise the thread: issue, actions so far, next step.</p>}
            </Section>
          )}

          <Section title="Details">
            <KeyValue label="CSAT">{t.csat == null ? <span className="text-text-3">not rated</span> : `${t.csat} / 5`}</KeyValue>
            <KeyValue label="Sentiment"><SentimentBadge sentiment={t.sentiment} /></KeyValue>
            <KeyValue label="Intent">{t.intent ? INTENTS[t.intent] ?? t.intent : "n/a"}</KeyValue>
            <KeyValue label="Language">{t.language?.toUpperCase() ?? "n/a"}</KeyValue>
            <KeyValue label="Created"><Ago iso={t.created_at} /></KeyValue>
            {(t as unknown as { reopen_count?: number }).reopen_count ? <KeyValue label="Reopened">{(t as unknown as { reopen_count: number }).reopen_count}×</KeyValue> : null}
            {detail.chat?.pageUrl && <KeyValue label="Chat page"><span className="block max-w-[160px] truncate" title={detail.chat.pageUrl}>{detail.chat.pageUrl.replace(/^https?:\/\//, "")}</span></KeyValue>}
          </Section>

          {detail.emails.length > 0 && (
            <Section title="Emails from this ticket">
              <ul className="space-y-1.5">
                {detail.emails.map((e) => (
                  <li key={e.id} className="text-[13px]">
                    <div className="flex items-center gap-1"><Badge tone={e.status === "failed" ? "critical" : e.kind === "escalate" ? "serious" : "neutral"}>{e.kind === "escalate" ? "Escalated" : e.kind === "forward" ? "Forwarded" : "Composed"}</Badge><Ago iso={e.created_at} className="text-text-3" /></div>
                    <div className="truncate text-text-2" title={e.to_addrs.join(", ")}>to {e.to_addrs.join(", ")}</div>
                    {e.status === "failed" && <div className="text-critical-ink">{e.error}</div>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Customer">
            <div className="flex items-center gap-2 py-1">
              <Avatar name={t.contact_name || t.contact_email || "?"} />
              <div className="min-w-0 text-[13.5px]">
                {t.contact_id ? <Link href={`/cx/contacts/${t.contact_id}?brand=${brand.id}`} className="block truncate font-medium text-link hover:underline">{t.contact_name || "Unnamed"}</Link> : <span>Unknown</span>}
                <div className="truncate text-text-3">{t.contact_email ?? (t as unknown as { contact_phone?: string }).contact_phone ?? ""}</div>
              </div>
            </div>
            {(detail.related ?? []).length > 0 && (
              <ul className="mt-1 space-y-1">
                {(detail.related ?? []).map((r) => (
                  <li key={r.id} className="flex items-center gap-1.5 text-[13px]">
                    <ChannelIcon kind={r.channel_kind} className="text-text-3" />
                    <Link href={openTicket(r.id)} className="min-w-0 flex-1 truncate text-link hover:underline">#{r.number} {r.subject}</Link>
                    <span className="text-text-3">{statusLabel(r.status)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <TicketReviewPanel brand={brand.id} ticketId={t.id} review={detail.review ?? null} canReview={props.role === "owner" || props.role === "admin"} closed={["solved", "closed", "ignored"].includes(t.status)} />

          {(detail.events ?? []).length > 0 && (
            <Section title="Activity">
              <ul className="space-y-1.5">
                {(detail.events ?? []).slice(-15).reverse().map((e) => (
                  <li key={e.id} className="text-[13px] text-text-2"><span className="font-medium text-text">{e.actor}</span> {e.detail} <Ago iso={e.created_at} className="text-text-3" /></li>
                ))}
              </ul>
            </Section>
          )}
    </>
  );
}
