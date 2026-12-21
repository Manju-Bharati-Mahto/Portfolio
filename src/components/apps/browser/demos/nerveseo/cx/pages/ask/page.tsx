"use client";

import { clock, useBrand, useData } from "../../data/common";
import { useQuery } from "../../shim/nav";
import { BookOpen, Database, Plus, ShieldCheck, Sparkles } from "lucide-react";
import Link from "../../shim/link";
import { isDone } from "@/lib/demos/nerveseo-cx";
import { ticketSignals } from "../../model/insights/signals";
import { listVault, VAULT_LIMITS, VAULT_TYPES } from "../../model/insights/vault";
import { sourceLabel } from "../../model/listening/sources";
import { dateTimeLabel, num } from "../../base/format";
import { cn } from "@/lib/cn";
import { Grid, Page, PageHeader } from "../../shell/page";
import { Badge, type Tone } from "../../ui/badge";
import { Card, CardBody, CardHeader } from "../../ui/card";
import { Callout, EmptyState } from "../../ui/feedback";
import { Metric, MetricStrip } from "../../ui/metric";
import { MiniTable } from "../../ui/mini-table";
import { TabsNav } from "../../ui/tabs";
import { BrandMeta, cxHref, ticketHref } from "../../parts/insights/common";
import { AiSignalButton, BriefSettings, ConnectorTokens } from "../../parts/insights/ask-client";
import { AssistantComposer, SessionMenu, VaultAdd, VaultDelete } from "../../parts/insights/assistant-client";
import { Markdown } from "../../parts/insights/markdown";
import { ButtonLink } from "../../ui/button";

const LEVEL: Record<string, Tone> = { high: "critical", medium: "warning", low: "good" };

/** Briefs go out on Mondays, or on the first of the month. */
function nextBrief(cadence: "off" | "weekly" | "monthly") {
  const at = new Date();
  if (cadence === "off") return null;
  at.setHours(8, 0, 0, 0);
  if (cadence === "weekly") at.setDate(at.getDate() + ((8 - at.getDay()) % 7 || 7));
  else at.setMonth(at.getMonth() + 1, 1);
  return at.toISOString();
}

export default function AskPage() {
  const d = useData(), brand = useBrand(), sp = useQuery();
  const tab = typeof sp.tab === "string" ? sp.tab : "ask";
  const ai = true;
  const h = (t: string, extra: Record<string, string | number> = {}) => cxHref("/cx/ask", brand.id, { tab: t, ...extra });

  let body: React.ReactNode;
  if (tab === "signals") {
    const since = new Date(clock() - 30 * 86_400_000).toISOString();
    const rows = d.tickets
      .filter((t) => !isDone(t) || (t.resolved_at ?? "") >= since)
      .flatMap((t) => {
        const s = ticketSignals(d, t.id);
        return s ? [{ ...s, id: t.id, number: t.number, subject: t.subject, contact: d.contacts.find((c) => c.id === t.contact_id)?.name ?? null }] : [];
      })
      .sort((a, b) => b.churn.score - a.churn.score);
    const high = rows.filter((r) => r.churn.level === "high").length;
    const esc = rows.filter((r) => r.escalation.level === "high").length;
    const predicted = rows.filter((r) => !r.csat.known);
    const avgPred = predicted.length ? predicted.reduce((s, r) => s + r.csat.value, 0) / predicted.length : null;
    body = (
      <>
        <Card className="mb-4">
          <CardBody className="py-4">
            <MetricStrip>
              <Metric label="Tickets scored" value={num(rows.length)} sub="Open + solved in 30 days" />
              <Metric label="High churn risk" value={num(high)} />
              <Metric label="Likely to escalate" value={num(esc)} />
              <Metric label="Predicted CSAT (unrated)" value={avgPred == null ? "n/a" : avgPred.toFixed(1)} sub={`${predicted.length} tickets without a rating`} />
            </MetricStrip>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Ticket signals" description="Heuristic scores from sentiment, intent, reopens, SLA breaches, waiting time and repeat contacts. Ranked by churn risk." />
          <CardBody className="pt-1">
            {rows.length === 0 ? (
              <EmptyState title="No tickets to score" description="Signals appear for open tickets and tickets solved in the last 30 days." />
            ) : (
              <MiniTable
                columns={[{ header: "Ticket" }, { header: "Contact" }, { header: "CSAT (pred.)", align: "right" }, { header: "Churn risk" }, { header: "Escalation" }, { header: "Why" }, ...(ai ? [{ header: "" }] : [])]}
                rows={rows.slice(0, 100).map((r) => [
                  <Link key="t" href={ticketHref(brand.id, r.id)} className="text-link hover:underline">#{r.number} <span className="text-text-2">{(r.subject || "(no subject)").slice(0, 50)}</span></Link>,
                  r.contact ?? "n/a",
                  <span key="c" className="tabular-nums">{r.csat.value.toFixed(1)}{r.csat.known ? " ✓" : ""}</span>,
                  <Badge key="ch" tone={LEVEL[r.churn.level]}>{r.churn.level} · {r.churn.score}</Badge>,
                  <Badge key="es" tone={LEVEL[r.escalation.level]}>{r.escalation.level} · {r.escalation.score}</Badge>,
                  <span key="w" className="text-[13px] text-text-2">{[...new Set([...r.churn.reasons, ...r.escalation.reasons])].slice(0, 3).join(" · ") || "No risk factors"}</span>,
                  ...(ai ? [<AiSignalButton key="ai" brand={brand.id} ticketId={r.id} />] : []),
                ])}
              />
            )}
            <p className="mt-3 text-[13px] text-text-3">✓ = actual customer rating. Signals for one ticket are available to the inbox through the ticket panel.</p>
          </CardBody>
        </Card>
      </>
    );
  } else if (tab === "briefs") {
    const { briefs, briefSettings } = d.listening, next = nextBrief(briefSettings.cadence);
    body = (
      <>
        <Grid cols={2}>
          <Card>
            <CardHeader title="Executive brief schedule" description="A short leadership summary of volume, speed, SLA, satisfaction, quality and listening, with changes vs the previous period." />
            <CardBody className="pt-1">
              <BriefSettings brand={brand.id} cadence={briefSettings.cadence} recipients={briefSettings.recipients} ai={ai} mailbox />
              {next && <p className="mt-3 text-[13px] text-text-3">Next brief: {dateTimeLabel(next)}. The demo writes briefs here only, no email is sent.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={`Past briefs (${briefs.length})`} />
            <CardBody className="space-y-3 pt-1">
              {briefs.length === 0 && <p className="py-6 text-center text-[14px] text-text-3">No briefs yet.</p>}
              {briefs.map((b) => (
                <details key={b.id} className="rounded-md border border-border p-2.5" open={b === briefs[0]}>
                  <summary className="cursor-pointer text-[14px] font-medium text-text">
                    {b.period === "weekly" ? "Weekly" : "Monthly"} brief · {dateTimeLabel(b.created_at)}
                  </summary>
                  <p className="mt-2 text-[14px] whitespace-pre-line text-text-2">{b.body}</p>
                </details>
              ))}
            </CardBody>
          </Card>
        </Grid>
      </>
    );
  } else if (tab === "connector") {
    body = (
      <Grid cols={2}>
        <Card>
          <CardHeader title="MCP connector" description="Let an AI assistant (Claude, ChatGPT or any MCP client) query this brand's aggregated metrics with the get_cx_metrics tool." />
          <CardBody className="pt-1">
            <ConnectorTokens brand={brand.id} tokens={d.listening.tokens} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="What the connector can see" />
          <CardBody className="space-y-2 pt-1 text-[14px] text-text-2">
            <p className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-good-ink" /> Aggregates only: counts, averages and rates by channel, intent, priority, tag and agent.</p>
            <p className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-good-ink" /> No message text, contact names, emails or phone numbers are ever returned.</p>
            <p className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-good-ink" /> Scoped to this brand; revoking a token cuts access immediately. Rate limited to 60 calls per minute.</p>
          </CardBody>
        </Card>
      </Grid>
    );
  } else if (tab === "vault") {
    const docs = listVault(d), published = d.listening.articles.filter((a) => a.status === "published").length;
    body = (
      <div className="grid gap-4 clg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="min-w-0">
          <CardHeader title={`Knowledge vault (${docs.length})`} description="Your own reference material for the assistant: prospectus, fee and hostel rules, placement reports, FAQs, policies, press releases. Internal only: never shown to customers." />
          <CardBody className="space-y-4 pt-1">
            <VaultAdd brand={brand.id} accept={VAULT_TYPES} />
            {docs.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-5 w-5" />} title="The vault is empty" description={`Upload ${VAULT_TYPES} files (up to ${VAULT_LIMITS.fileBytes / 1024 / 1024} MB each) or paste text. The assistant cites a document by its title when it uses it.`} />
            ) : (
              <MiniTable
                columns={[{ header: "Document" }, { header: "Size", align: "right" }, { header: "Passages", align: "right" }, { header: "Added" }, { header: "" }]}
                rows={docs.map((x) => [
                  <span key="t" className="block min-w-0"><span className="font-medium text-text">{x.title}</span>{x.filename && <span className="block truncate text-[12.5px] text-text-3">{x.filename}</span>}</span>,
                  x.chars < 1000 ? `${num(x.chars)} chars` : `${num(Math.round(x.chars / 1000))}k chars`,
                  num(x.chunks),
                  <span key="a" className="text-[13px] text-text-2">{dateTimeLabel(x.created_at)}{x.author ? ` · ${x.author}` : ""}</span>,
                  <VaultDelete key="x" brand={brand.id} id={x.id} title={x.title} />,
                ])}
              />
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="How it is used" />
          <CardBody className="space-y-2 pt-1 text-[14px] text-text-2">
            <p>Each question searches the vault and your <Link className="text-link" href={cxHref("/cx/knowledge", brand.id)}>published knowledge base</Link> ({num(published)} articles) and sends only the best matching passages to the AI.</p>
            <p>Documents are split into passages of about 1,200 characters and ranked by keyword relevance, so clear headings and the words people actually use help.</p>
            <p>PDF: copy the text and use Paste text, or save it as .docx.</p>
          </CardBody>
        </Card>
      </div>
    );
  } else {
    const sessionId = typeof sp.session === "string" ? sp.session : null;
    const sessions = d.listening.chats, chat = sessions.find((s) => s.id === sessionId) ?? null, docs = listVault(d), month = new Date(clock() - 30 * 86_400_000).toISOString();
    const recent = d.mentions.filter((m) => m.published_at >= month), active = [...new Set(recent.map((m) => m.source))];
    body = (
      <div className="grid gap-4 clg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="h-fit min-w-0">
          <CardHeader title="Chats" description="Private to you" actions={<ButtonLink href={h("ask")} size="sm" variant="primary"><Plus className="h-3.5 w-3.5" /> New</ButtonLink>} />
          <CardBody className="pt-0">
            {sessions.length === 0 ? (
              <p className="py-3 text-[13.5px] text-text-3">No chats yet. Ask your first question.</p>
            ) : (
              <ul className="-mx-2 grid gap-0.5">
                {sessions.map((s) => {
                  const on = s.id === chat?.id;
                  return (
                    <li key={s.id} className={cn("flex items-center gap-1 rounded-md px-2 py-1.5", on ? "bg-brand-soft" : "hover:bg-surface-3")}>
                      <Link href={h("ask", { session: s.id })} className="min-w-0 flex-1" aria-current={on ? "page" : undefined}>
                        <span className="block truncate text-[14px] text-text">{s.title}</span>
                        <span className="block text-[12px] text-text-3">{num(Math.ceil(s.messages.length / 2))} {s.messages.length > 2 ? "questions" : "question"} · {dateTimeLabel(s.updated_at)}</span>
                      </Link>
                      <SessionMenu brand={brand.id} id={s.id} title={s.title} active={on} />
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>

        <div className="min-w-0 space-y-4">
          {sessionId && !chat && <Callout tone="warning" title="Chat not found">It may have been deleted. Start a new chat below.</Callout>}
          <Card>
            <CardHeader title={chat?.title ?? "New chat"} description="Answers from your platform data, support metrics and knowledge vault" />
            <CardBody className="space-y-4 pt-1">
              {chat?.messages.length ? (
                <div className="space-y-4">
                  {chat.messages.map((m) =>
                    m.role === "user" ? (
                      <div key={m.id} className="ml-auto w-fit max-w-[85%] rounded-lg bg-brand-soft px-3 py-2 text-[14.5px] whitespace-pre-line text-text">{m.content}</div>
                    ) : (
                      <div key={m.id} className="max-w-full rounded-lg border border-border bg-surface-2 px-3.5 py-3">
                        <Markdown text={m.content} />
                        {m.sources.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                            <span className="text-[12px] font-semibold tracking-wide text-text-3 uppercase">Sources</span>
                            {m.sources.map((s, i) =>
                              s.url ? (
                                <Link key={i} href={s.url} className="rounded-full border border-border bg-surface px-2 py-0.5 text-[12.5px] text-link hover:underline">{s.label}</Link>
                              ) : (
                                <span key={i} className="flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[12.5px] text-text-2">
                                  {s.kind === "vault" ? <BookOpen className="h-3 w-3" /> : <Database className="h-3 w-3" />}
                                  {s.label}
                                </span>
                              ),
                            )}
                          </div>
                        )}
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border px-4 py-5">
                  <div className="flex items-center gap-2 text-[16px] font-semibold text-text"><Sparkles className="h-4 w-4 text-brand" /> Your AI data analyst for {brand.name}</div>
                  <p className="mt-1 text-[14px] text-text-2">Ask in plain language. I look up the numbers first, then answer, and show which data and documents I used.</p>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[13px]">
                    <Badge tone={active.length ? "brand" : "neutral"} className="h-auto min-h-5 whitespace-normal"><Database className="mr-1 inline h-3 w-3" />{active.length ? `${num(recent.length)} mentions on ${active.map(sourceLabel).join(", ")} (30d)` : "No mentions in the last 30 days"}</Badge>
                    <Badge tone={docs.length ? "brand" : "neutral"}><BookOpen className="mr-1 inline h-3 w-3" />{docs.length ? `${docs.length} vault ${docs.length === 1 ? "document" : "documents"}` : "Vault empty"}</Badge>
                    <Badge tone="good"><ShieldCheck className="mr-1 inline h-3 w-3" />Support data: aggregates only</Badge>
                  </div>
                  {!docs.length && <p className="mt-2 text-[13px] text-text-3">Add your prospectus, policies and FAQs in the <Link className="text-link" href={h("vault")}>Knowledge vault</Link> so I can answer questions about them.</p>}
                </div>
              )}
              <AssistantComposer brand={brand.id} sessionId={chat?.id ?? null} ai={ai} showSuggestions={!chat?.messages.length} />
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: "CX", href: cxHref("/cx", brand.id) }, { label: "Ask AI" }]}
        title="Ask AI"
        subject={brand.name}
        description="An AI analyst for your listening data, support metrics and own documents, plus executive briefs and predictive signals."
        meta={
          <BrandMeta switcher={[brand]} current={brand.id}>
            <Badge tone={ai ? "good" : "neutral"}><Sparkles className="mr-1 inline h-3.5 w-3.5" />{ai ? "AI connected" : "AI not connected"}</Badge>
          </BrandMeta>
        }
      />
      <TabsNav
        className="mb-4"
        items={[
          { href: h("ask"), label: "Assistant" },
          { href: h("vault"), label: "Knowledge vault" },
          { href: h("briefs"), label: "Executive briefs" },
          { href: h("signals"), label: "Signals" },
          { href: h("connector"), label: "Connector (MCP)" },
        ]}
      />
      {body}
    </Page>
  );
}
