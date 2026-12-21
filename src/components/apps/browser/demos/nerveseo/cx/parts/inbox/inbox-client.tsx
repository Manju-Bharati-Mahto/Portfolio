"use client";

import { toast } from "../../ui/toast";
import { QueueControls } from "./queue-controls";
import { activeInboxFilters, clearInboxFilters } from "../../model/inbox/filter-query";
import { cxLabel } from "../../shell/cx-labels";
import { useUiPrefs } from "../../shell/ui-prefs";
import { ArrowUpRight, Download, Filter, Inbox, ListOrdered, Loader2, MessagesSquare, Plus, Settings2, SlidersHorizontal, X } from "lucide-react";
import Link from "../../shim/link";
import { usePathname, useRouter, useSearchParams } from "../../shim/nav";
import { useMemo, useRef, useState } from "react";
import { Button } from "../../ui/button";
import { Dialog, Menu } from "../../ui/dialog";
import { Callout, EmptyState } from "../../ui/feedback";
import { Checkbox, Input, Select } from "../../ui/input";
import { Segmented } from "../../ui/tabs";
import { mergeAction, updateTicketsAction } from "../../pages/inbox/actions";
import { runQuickActionAction } from "../../pages/settings/automation/admin-actions";
import type { Signals } from "../../model/insights/signals";
import type { ClassificationNode, FieldDef } from "../../model/admin/pure/fields";
import { CRM_STATUSES, describeChange, SETTABLE_STATUSES, statusAction, type InboxPrefs, type InboxSettings } from "../../model/inbox/model";
import type { Agent, Canned, InboxStats, PanelCounts, TicketDetail, TicketFilters, TicketListRow, View } from "../../model/inbox/store";
import type { Task } from "../../model/ops/tasks";
import { cn } from "@/lib/cn";
import { Conversation } from "./conversation";
import { BreakIcon, CounterCard, CounterRow, PresenceDot, ProfileIcon, StreamPanel, type MoreConfig, type ViewKind } from "./filter-panel";
import { StreamCard } from "./stream-card";
import { StreamProvider, useNavPending, useStreamHref, type AgentState } from "./stream-ui";
import type { ScopeOptions } from "../../model/ops/scope-model";
import { MEDIA_TYPES } from "../../model/ops/model";
import { type CardItem, profilePatch, sameStatusList, selectedProfileKey, statusBuckets, ticketCard, ticketHref, TICKET_SORT_OPTIONS, toggleListValue } from "../../model/inbox/stream";
import { BulkSelect, BulkTag, FilterSelect, NewTicket, ReminderPopup } from "./inbox-forms";
import { ChatItem, TicketItem } from "./inbox-items";
import { SearchBox } from "./inbox-search";
import { exportTickets } from "../../model/inbox/export";
import { StatsStrip, type StatsFor } from "./stats-strip";
import { playAlert, PrefsProvider, useNewItems, usePrefs } from "./prefs";
import { SettingsDialog } from "./settings-dialog";
import { ChannelIcon, channelLabel } from "./ui";

const VIEW_LABELS: { id: View; label: string }[] = [
  { id: "open", label: "All open" },
  { id: "mine", label: "My tasks" },
  { id: "unassigned", label: "Unassigned" },
  { id: "pending", label: "Pending" },
  { id: "breached", label: "SLA breached" },
  { id: "solved", label: "Resolved" },
  { id: "all", label: "All" },
];
const SORTS: [string, string][] = [["", "Priority, then latest"], ["latest", "Date – Latest first"], ["sla", "SLA priority – highest first"], ["updated", "Last updated"], ["newest", "Newest first"], ["oldest", "Oldest first"]];
const MORE_KEYS = ["from", "to", "profile", "topic", "severity", "escalated", "email", "assignee"] as const;

export type InboxProps = {
  brand: { id: string; name: string };
  me: { id: string; name: string };
  role: string;
  filters: TicketFilters;
  tickets: TicketListRow[];
  counts: Record<View, number>;
  stats: InboxStats;

  statsFor: StatsFor;
  agents: Agent[];
  teams: string[];
  tags: string[];
  canned: Canned[];
  channels: { id: string; kind: string; name: string }[];
  topics: { id: string; name: string }[];
  severities: string[];
  selected: TicketDetail | null;
  ai: boolean;
  prefs: InboxPrefs;
  settings: InboxSettings;
  signature: { body: string; imageFileId: string | null; imageUrl: string | null; enabled: boolean };
  hasSignature: boolean;
  hasEmail: boolean;
  emailSuggestions: string[];
  fieldDefs: FieldDef[];
  tree: ClassificationNode[];
  signals: Signals | null;
  quickActions: { id: string; name: string; description: string }[];

  groups: { id: string; name: string }[];
  panel: PanelCounts;
  ops: { tasks: Task[]; bookmarks: { ticket: boolean; messages: string[] } } | null;
  act: string | null;

  scopeOptions: ScopeOptions;
  agentStates: AgentState[];
  more: MoreConfig;

  listening?: CardItem[];

  type?: string;
  revision?: string | null;

  queue?: { controls: Parameters<typeof QueueControls>[0]; positions: Record<string, number | null> };
};

export function InboxClient(props: InboxProps) {
  return (
    <PrefsProvider brand={props.brand.id} initial={props.prefs.viewConfigured ? props.prefs : { ...props.prefs, mode: "split", align: "left" }}>
      <InboxInner {...props} />
    </PrefsProvider>
  );
}

function InboxInner(props: InboxProps) {
  const { brand, filters, tickets, counts, stats, selected, queue } = props;
  const listening = props.listening;
  const mixedCards = useMemo(() => {
    const all = tickets.map((t) => ticketCard(t, queue ? {
      queued: { assigned: !!t.assignee_id, position: queue.positions[t.id] ?? null },
    } : undefined));
    if (!listening?.length) return all;
    const dir = filters.sort === "oldest" ? 1 : -1;
    return [...all, ...listening].sort((a, b) => dir * (a.at ?? "").localeCompare(b.at ?? ""));
  }, [tickets, listening, filters.sort, queue]);
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const { prefs, setPrefs } = usePrefs();
  const { prefs: displayPrefs } = useUiPrefs();
  // A ticket that left the list is no longer selected
  const [marked, setChecked] = useState<Set<string>>(new Set());
  const checked = useMemo(() => new Set([...marked].filter((id) => tickets.some((t) => t.id === id))), [marked, tickets]);
  const [error, setError] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const activeMore = MORE_KEYS.filter((k) => k === "from" ? search.get(k) && search.get(k) !== "all" : k === "to" ? search.get(k) : filters[k]);
  const [moreOpen, setMoreOpen] = useState(activeMore.length > 0);
  const cards = prefs.mode === "cards";
  const viewKind: ViewKind = cards ? "cards" : prefs.align;

  const href = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(search.toString());
    for (const [k, v] of Object.entries(patch)) if (v) p.set(k, v); else p.delete(k);
    if (!("act" in patch)) p.delete("act");
    return `${pathname}?${p.toString()}`;
  };

  const { nav } = useStreamHref();
  const updating = useNavPending();
  const go = (patch: Record<string, string | null>) => nav(href(patch));
  const clearFilters = () => {
    setMoreOpen(false);
    setChecked(new Set());
    const query = new URLSearchParams(clearInboxFilters(search.toString()));
    nav(query.size ? `${pathname}?${query}` : pathname);
  };
  const setView = (v: ViewKind) => setPrefs(v === "cards" ? { mode: "cards" } : { mode: "split", align: v });
  const toggleFilters = () => {
    if (cards && !selected && !displayPrefs.focus && (rootRef.current?.closest<HTMLElement>(".cx-app, [data-ui=page]")?.offsetWidth ?? 0) >= 760) setPrefs({ panel: !prefs.panel });
    else setDrawer(true);
  };
  const streamCtx = { brand: brand.id, me: props.me, agents: props.agents, agentStates: props.agentStates, tree: props.tree, readOnly: props.role === "viewer", closeOnReply: props.settings.closeOnReply };



  useNewItems(tickets.filter((t) => t.crm_status === "new").map((t) => t.id), () => { if (prefs.soundNewTicket) playAlert("ticket"); });

  const sel = tickets.filter((t) => checked.has(t.id));
  const bulk = async (patch: Parameters<typeof updateTicketsAction>[2]) => {
    setError(null);
    const n = checked.size;
    const r = await updateTicketsAction(brand.id, [...checked], patch);
    if (!r.ok) setError(r.error);
    else { setChecked(new Set()); toast(describeChange(patch, { count: n, meId: props.me.id, nameOf: (id) => props.agents.find((a) => a.id === id)?.name })); }
    router.refresh();
  };
  const channelKinds = useMemo(() => [...new Set([...props.channels.map((c) => c.kind), ...tickets.map((t) => t.channel_kind)])], [props.channels, tickets]);
  const activeFilters = activeInboxFilters(search.toString()).filter((key) =>
    !queue || (key !== "view" && (key !== "from" || search.get("from") !== "all") && (key !== "sort" || filters.sort !== "oldest")),
  );
  const hasFilters = activeFilters.length > 0 || !!(queue && filters.sort === "latest");
  const exportRows = (rows: TicketListRow[], format: "xlsx" | "csv") => toast(`Exported ${exportTickets(rows, format)} tickets to your downloads.`);
  const onCheck = (id: string) => (v: boolean) => setChecked((c) => { const n = new Set(c); if (v) n.add(id); else n.delete(id); return n; });
  const groupName = props.groups.find((g) => g.id === filters.group)?.name;
  const staticPanel = cards && !selected && prefs.panel && !displayPrefs.focus;
  const pc = props.panel;
  const media = (filters.media ?? "").split(",").filter(Boolean);
  const pkey = selectedProfileKey(filters);
  const buckets = statusBuckets(pc.crm ?? {});
  const view = filters.view ?? "open";
  const presence = (id: string) => props.agentStates.find((a) => a.id === id);
  const counters = (
    <>
      {!queue && <CounterCard title={cxLabel("Ticketing view")}>
        <CounterRow label={cxLabel("Responded Tickets")} n={pc.crm?.responded ?? pc.responded} active={filters.status === "responded"} href={href(filters.status === "responded" ? { status: null, view: null, t: null } : { status: "responded", view: "all", t: null })} />
        <CounterRow label={cxLabel("My Tickets")} n={counts.mine ?? 0} active={view === "mine" && !filters.status} href={href({ view: view === "mine" ? null : "mine", status: null, t: null })} />
        <CounterRow label="SLA Breached" n={counts.breached ?? 0} active={view === "breached"} href={href({ view: view === "breached" ? null : "breached", status: null, t: null })} />
      </CounterCard>}
      <CounterCard title={cxLabel("Ticket status")} total={buckets.reduce((a, b) => a + b.n, 0)}>
        {buckets.map((b) => {
          const on = sameStatusList(filters.status, b.value);
          return <CounterRow key={b.id} label={b.label} n={b.n} active={on} href={href(on ? { status: null, view: null, t: null } : { status: b.value, view: "all", t: null })} />;
        })}

        <CounterRow label="Reviewed" n={pc.reviewed ?? 0} active={filters.reviewed === "1"} href={href(filters.reviewed === "1" ? { reviewed: null, t: null } : { reviewed: "1", status: null, view: "all", t: null })} />
      </CounterCard>
      <CounterCard title="Active users" total={pc.unassigned + pc.agents.reduce((a, x) => a + x.n, 0)}>
        <CounterRow label={cxLabel("Queue UnAssigned")} n={pc.unassigned} icon={<PresenceDot status={null} />} active={filters.assignee === "none"} href={href({ assignee: filters.assignee === "none" ? null : "none", t: null })} />
        {pc.agents.map((a) => {
          const st = presence(a.id);
          return <CounterRow key={a.id} label={a.name} n={a.n} icon={<PresenceDot status={st?.status} />} suffix={<BreakIcon status={st?.status} paused={st?.paused} name={st?.statusName} />} active={filters.assignee === a.id} href={href({ assignee: filters.assignee === a.id ? null : a.id, t: null })} />;
        })}
      </CounterCard>
      <CounterCard title="Media type" total={pc.total}>
        {MEDIA_TYPES.filter((m) => pc.media.some((x) => x.id === m.id && x.n > 0) || media.includes(m.id)).map((m) => (
          <CounterRow key={m.id} label={m.label} n={pc.media.find((x) => x.id === m.id)?.n ?? 0} active={media.includes(m.id)} href={href({ media: toggleListValue(media, m.id), t: null })} />
        ))}
      </CounterCard>
      <CounterCard title="Profile" total={pc.total}>
        {(pc.profiles ?? []).map((p) => <CounterRow key={p.key} label={p.name} n={p.n} icon={<ProfileIcon network={p.network} />} active={pkey === p.key} href={href({ ...(pkey === p.key ? { profile: null, topic: null, channel: null } : profilePatch(p.key)), t: null })} />)}
      </CounterCard>
    </>
  );
  const panelEl = (modal: boolean) => (
    <StreamPanel scopeOptions={props.scopeOptions} mediaCounts={pc.media} sortOptions={TICKET_SORT_OPTIONS} defaultSort={queue ? "oldest" : "latest"} allTimeDefault={!!queue} more={props.more} view={viewKind} onView={setView} counters={counters} onClose={modal ? undefined : () => setPrefs({ panel: false })} className={modal ? "h-full" : undefined} modal={modal} />
  );
  const searchBox = <SearchBox queued={!!queue} initial={filters.q ?? ""} fields={props.fieldDefs} onSearch={(q) => go({ q: q || null, t: null })} />;

  const header = (
    <div className="cx-inbox-toolbar space-y-3 border-b border-border p-4">
      <div className="flex items-center gap-1.5">
        {searchBox}
        <Button size="sm" variant={queue ? "secondary" : "primary"} onClick={() => setNewOpen(true)} aria-label="New ticket" disabled={props.role === "viewer"}><Plus className="h-3.5 w-3.5" /><span>New</span></Button>
        <button onClick={toggleFilters} className={cn("inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[13.5px]", staticPanel ? "border-link text-link" : "border-border-strong text-text-2 hover:bg-surface-3")} aria-label="Filter panel" title="Filter panel: clusters, topics and profiles, dates, media types, counters">
          <Filter className="h-3.5 w-3.5" /><span className="hidden cxl:inline">Filters</span>
        </button>
        <button onClick={() => setSettingsOpen(true)} className="rounded-md border border-border-strong p-1.5 text-text-2 hover:bg-surface-3" aria-label="Inbox settings" title="Inbox settings (view, sounds, signature, ticket settings)"><Settings2 className="h-4 w-4" /></button>
      </div>
      {queue ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2"><QueueControls {...queue.controls} /></div>
      ) : (
      <nav className="scroll-thin flex gap-1 overflow-x-auto pb-0.5 csm:flex-wrap" aria-label="Views">
        {VIEW_LABELS.map((v) => (
          <Link key={v.id} href={href({ view: v.id === "open" ? null : v.id, t: null })} scroll={false} onClick={(e) => e.currentTarget.blur()} aria-current={(filters.view ?? "open") === v.id ? "page" : undefined} className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[13px]", (filters.view ?? "open") === v.id ? "border-link bg-brand-soft font-medium text-link" : "border-border text-text-2 hover:bg-surface-3")}>
            {v.label}
            <span className={cn("tabular-nums", v.id === "breached" && counts[v.id] > 0 ? "text-critical-ink" : "text-text-3")}>{counts[v.id] ?? 0}</span>
          </Link>
        ))}
        <Link href={`/cx/inbox/queued?brand=${brand.id}`} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-border-strong px-2.5 py-1 text-[13px] text-text-2 hover:bg-surface-3"><ListOrdered className="h-3 w-3" />Queued<span className="tabular-nums text-text-3">{counts.queued ?? 0}</span></Link>
      </nav>
      )}
      <div className="flex flex-wrap gap-1.5">
        <FilterSelect label="Channel" value={filters.channel} onChange={(v) => go({ channel: v, t: null })} options={channelKinds.map((k) => [k, channelLabel(k)])} />
        <FilterSelect label="Status" value={filters.status} onChange={(v) => go({ status: v, t: null })} options={CRM_STATUSES.map((s) => [s.id, s.label])} />
        <FilterSelect label="Priority" value={filters.priority} onChange={(v) => go({ priority: v, t: null })} options={[["urgent", "Urgent"], ["high", "High"], ["normal", "Normal"], ["low", "Low"]]} />
        <FilterSelect label="Sentiment" value={filters.sentiment} onChange={(v) => go({ sentiment: v, t: null })} options={[["negative", "Negative"], ["neutral", "Neutral"], ["positive", "Positive"], ["mixed", "Mixed"]]} />
        {props.teams.length > 0 && <FilterSelect label="Team" value={filters.team} onChange={(v) => go({ team: v, t: null })} options={props.teams.map((t) => [t, t])} />}
        {props.tags.length > 0 && <FilterSelect label="Tag" value={filters.tag} onChange={(v) => go({ tag: v, t: null })} options={props.tags.map((t) => [t, t])} />}
        <button onClick={() => setMoreOpen((x) => !x)} className={cn("inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[13px]", moreOpen || activeMore.length ? "border-link text-link" : "border-border-strong text-text-2 hover:bg-surface-3")} aria-expanded={moreOpen}>
          <SlidersHorizontal className="h-3 w-3" />More filters{activeMore.length ? ` (${activeMore.length})` : ""}
        </button>
        {(hasFilters || filters.q) && (
          <button className="inline-flex items-center gap-1 px-1 text-[13px] text-link hover:underline" onClick={clearFilters}>
            <X className="h-3 w-3" />Clear
          </button>
        )}
      </div>
      {moreOpen && (
        <div className={cn("grid grid-cols-2 gap-1.5 rounded-md bg-surface-2 p-2", cards && "csm:grid-cols-4")}>
          <label className="text-[12.5px] text-text-3">From<Input type="date" value={filters.from ?? ""} onChange={(e) => go({ from: e.target.value || null, t: null })} className="h-7 text-[13px]" /></label>
          <label className="text-[12.5px] text-text-3">To<Input type="date" value={filters.to ?? ""} onChange={(e) => go({ to: e.target.value || null, t: null })} className="h-7 text-[13px]" /></label>
          <FilterSelect label="Any profile" value={filters.profile} onChange={(v) => go({ profile: v, t: null })} options={props.channels.map((c) => [c.id, `${c.name} (${channelLabel(c.kind)})`])} />
          <FilterSelect label="Any topic" value={filters.topic} onChange={(v) => go({ topic: v, t: null })} options={props.topics.map((t) => [t.id, t.name])} />
          <FilterSelect label="Any severity" value={filters.severity} onChange={(v) => go({ severity: v, t: null })} options={props.severities.map((s) => [s, s])} />
          <FilterSelect label="Any assignee" value={filters.assignee} onChange={(v) => go({ assignee: v, t: null })} options={[["none", "Unassigned"], ...props.agents.map((a) => [a.id, a.name] as [string, string])]} />
          <FilterSelect label="Escalated or not" value={filters.escalated} onChange={(v) => go({ escalated: v, t: null })} options={[["1", "Escalated"], ["0", "Not escalated"]]} />
          <FilterSelect label="Any email state" value={filters.email} onChange={(v) => go({ email: v, t: null })} options={[["sent", "Email sent, no reply"], ["received", "Reply received"], ["not_sent", "No email sent"]]} />
          <Select value={filters.sort ?? ""} onChange={(e) => go({ sort: e.target.value || null, t: null })} className={cn("col-span-2 h-7 py-0 text-[13px]", filters.sort && "border-link text-link")} aria-label="Sort">
            {SORTS.map(([v, l]) => <option key={v} value={v}>Sort: {l}</option>)}
          </Select>
        </div>
      )}
      {filters.post && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-info-soft px-2.5 py-1.5 text-[13.5px] text-text-2">
          <MessagesSquare className="h-3.5 w-3.5 text-link" />
          <span className="flex-1">All comments and tickets on this post ({tickets.length}).</span>
          {tickets.find((t) => t.post_key === filters.post)?.post_url && <Link href={tickets.find((t) => t.post_key === filters.post)!.post_url!} className="inline-flex items-center gap-0.5 text-link hover:underline">Open post<ArrowUpRight className="h-3 w-3" /></Link>}
          <Link href={href({ post: null, t: null })} className="inline-flex items-center gap-0.5 text-link hover:underline"><X className="h-3 w-3" />Clear</Link>
        </div>
      )}
      {groupName && <div className="text-[12.5px] text-text-3">Profile group: <span className="font-medium text-text-2">{groupName}</span></div>}
    </div>
  );

  const cardHeader = (
    <div className="cx-inbox-toolbar mb-4 flex min-w-0 flex-wrap items-center gap-3">
      {searchBox}
      {queue && <QueueControls {...queue.controls} />}
      <Button variant={queue ? "secondary" : "primary"} onClick={() => setNewOpen(true)} aria-label="New ticket" disabled={props.role === "viewer"}><Plus className="h-4 w-4" /><span>New conversation</span></Button>
      <button onClick={toggleFilters} className={cn("inline-flex h-9 items-center gap-1.5 rounded-md border bg-surface px-3 text-[14px]", staticPanel ? "border-link text-link clg:hidden" : "border-border-strong text-text-2 hover:bg-surface-3")} aria-label="Filter panel"><Filter className="h-4 w-4" />Filter</button>
      <Menu align="right" trigger={() => <span className="inline-flex h-9 items-center rounded-md border border-border-strong bg-surface px-2.5 text-text-2 hover:bg-surface-3" title="Export"><Download className="h-4 w-4" /></span>}>
        {(close) => (
          <div className="w-56 p-1 text-[13.5px]">
            <button type="button" onClick={() => { close(); exportRows(tickets, "xlsx"); }} className="block w-full text-left rounded px-2 py-1.5 text-text hover:bg-surface-3">Export matching tickets (Excel)</button>
            <button type="button" onClick={() => { close(); exportRows(tickets, "csv"); }} className="block w-full text-left rounded px-2 py-1.5 text-text hover:bg-surface-3">Export matching tickets (CSV)</button>
          </div>
        )}
      </Menu>
      <button onClick={() => setSettingsOpen(true)} className="rounded-md border border-border-strong bg-surface p-2 text-text-2 hover:bg-surface-3" aria-label="Inbox settings" title="Inbox settings"><Settings2 className="h-4 w-4" /></button>
      {(hasFilters || filters.q || (!queue && filters.view && filters.view !== "open")) && (
        <div className="flex w-full flex-wrap items-center gap-1.5 text-[13px]">
          <span className="text-text-3">{tickets.length}{tickets.length >= 300 ? "+" : ""} ticket{tickets.length === 1 ? "" : "s"}{updating && <span role="status" className="ml-2 inline-flex items-center gap-1 text-link"><Loader2 className="h-3.5 w-3.5 animate-spin" />Updating…</span>}</span>
          {filters.post && <Link href={href({ post: null, t: null })} className="inline-flex items-center gap-1 rounded-full border border-link/40 bg-brand-soft px-2 py-0.5 text-link"><MessagesSquare className="h-3 w-3" />Same post<X className="h-3 w-3" /></Link>}
          <button className="inline-flex items-center gap-1 px-1 text-link hover:underline" onClick={clearFilters}><X className="h-3 w-3" />Clear all filters</button>
        </div>
      )}
    </div>
  );

  const superAdmin = props.role === "owner";
  const bulkStatuses = SETTABLE_STATUSES.filter((s) => s.id !== "new" && (superAdmin || !["closed", "ignored"].includes(s.id)));
  const bulkBar = checked.size > 0 && props.role !== "viewer" && (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-surface-2 px-3 py-2 text-[13.5px]">
      <span className="font-medium text-text">{checked.size} selected</span>
      <Button size="sm" variant="ghost" onClick={() => bulk({ assignee_id: props.me.id })}>Assign to me</Button>
      <Button size="sm" variant="ghost" onClick={() => bulk({ status: "solved" })}>Resolve</Button>
      <BulkSelect label="Status" onPick={(v) => bulk({ status: v as TicketListRow["crm_status"] })} options={bulkStatuses.map((s) => [s.id, statusAction(s.id)])} />
      <BulkSelect label="Priority" onPick={(v) => bulk({ priority: v as TicketListRow["priority"] })} options={[["urgent", "Urgent"], ["high", "High"], ["normal", "Normal"], ["low", "Low"]]} />
      {props.severities.length > 0 && <BulkSelect label="Severity" onPick={(v) => bulk({ severity: v === "-" ? null : v })} options={[["-", "Not set"], ...props.severities.map((s) => [s, s] as [string, string])]} />}
      <BulkSelect label="Assign" onPick={(v) => bulk({ assignee_id: v === "-" ? null : v })} options={[["-", "Unassigned"], ...props.agents.map((a) => [a.id, a.name] as [string, string])]} />
      {props.teams.length > 0 && <BulkSelect label="Team" onPick={(v) => bulk({ team: v === "-" ? null : v })} options={[["-", "No team"], ...props.teams.map((t) => [t, t] as [string, string])]} />}
      <BulkTag onAdd={(tag) => bulk({ addTags: [tag] })} />
      {props.quickActions.length > 0 && <BulkSelect label="Quick action" onPick={async (id) => {
        setError(null);
        const r = await runQuickActionAction(brand.id, id, [...checked]);
        if (!r.ok) setError(r.error); else { if (r.data.failed) setError(`${r.data.failed} of ${r.data.tickets + r.data.failed} tickets could not be updated.`); else toast(`Quick action applied to ${r.data.tickets} ticket${r.data.tickets === 1 ? "" : "s"}`); setChecked(new Set()); }
        router.refresh();
      }} options={props.quickActions.map((q) => [q.id, q.name] as [string, string])} />}
      {sel.length >= 2 && (
        <Button size="sm" variant="ghost" onClick={async () => {
          const target = [...sel].sort((a, b) => a.number - b.number)[0];
          const r = await mergeAction(brand.id, target.id, sel.filter((t) => t.id !== target.id).map((t) => t.id));
          if (!r.ok) setError(r.error); else { setChecked(new Set()); go({ t: target.id }); }
        }}>Merge into #{Math.min(...sel.map((t) => t.number))}</Button>
      )}
      <button type="button" className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13.5px] text-text-2 hover:bg-surface-3" onClick={() => exportRows(sel, "xlsx")}><Download className="h-3.5 w-3.5" />Excel</button>
      <Button size="sm" variant="ghost" onClick={() => setChecked(new Set())}>Clear</Button>
    </div>
  );

  const listToolbar = (
    <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-[13px] text-text-3">
      {superAdmin && <Checkbox checked={tickets.length > 0 && checked.size === tickets.length} onChange={(e) => setChecked(e.target.checked ? new Set(tickets.map((t) => t.id)) : new Set())} aria-label="Select all" title="Select all (Super Admin)" />}
      <span className="flex-1">{tickets.length} ticket{tickets.length === 1 ? "" : "s"}{tickets.length >= 300 ? " (first 300)" : ""}{listening?.length ? ` + ${listening.length} listening` : ""}{updating && <span role="status" className="ml-2 inline-flex items-center gap-1 text-link"><Loader2 className="h-3.5 w-3.5 animate-spin" />Updating…</span>}</span>
      <Segmented value={prefs.layout} onChange={(v) => setPrefs({ layout: v })} options={[{ value: "ticket", label: "List" }, { value: "chat", label: "Chat" }]} />
      <button type="button" onClick={() => setView("cards")} className="inline-flex h-6 items-center rounded px-1.5 text-[13px] text-link hover:bg-surface-3" title="Ticket view (Konnect cards)">Cards</button>
      <Menu align="right" trigger={() => <span className="inline-flex h-6 items-center rounded px-1 hover:bg-surface-3" title="Export"><Download className="h-3.5 w-3.5" /></span>}>
        {(close) => (
          <div className="w-56 p-1 text-[13.5px]">
            <button type="button" onClick={() => { close(); exportRows(tickets, "xlsx"); }} className="block w-full text-left rounded px-2 py-1.5 text-text hover:bg-surface-3">Export matching tickets (Excel)</button>
            <button type="button" onClick={() => { close(); exportRows(tickets, "csv"); }} className="block w-full text-left rounded px-2 py-1.5 text-text hover:bg-surface-3">Export matching tickets (CSV)</button>
          </div>
        )}
      </Menu>
    </div>
  );
  const empty = queue
    ? <EmptyState icon={<ListOrdered className="h-5 w-5" />} title={hasFilters ? "No queued tickets match" : "The queue is empty"} description={hasFilters ? "Clear the filters to see the whole queue." : "Tickets waiting for assignment appear here."} />
    : <EmptyState icon={<Inbox className="h-5 w-5" />} title={hasFilters ? "No tickets match" : "Nothing here"} description={props.channels.length ? "New conversations from your channels appear here." : "Connect email, live chat or a web form to start receiving conversations."} action={props.channels.length ? undefined : <Link className="text-[14px] text-link hover:underline" href={`/cx/settings/channels?brand=${brand.id}`}>Connect a channel →</Link>} />;

  return (
    <div ref={rootRef} className="cx-inbox min-w-0 space-y-5">
      <StatsStrip brand={brand.id} stats={stats} who={props.statsFor} agents={props.agents} me={props.me.id} />

      <div className="flex min-w-0 items-start gap-4">
        <div className="min-w-0 flex-1">
          {cards && !selected ? (
            <section className="min-w-0" aria-label="Tickets">
              {cardHeader}
              {error && <Callout tone="critical" className="mb-2">{error}</Callout>}
              {mixedCards.length === 0 ? <div className="rounded-md border border-border bg-surface">{empty}</div> : (
                <StreamProvider value={streamCtx}>
                  <ul className="space-y-3">
                    {mixedCards.map((c) => <StreamCard key={c.key} c={c} variant={c.kind === "mention" ? "message" : queue ? "queued" : "ticket"} detailUrl={queue && c.ticketId ? href({ t: c.ticketId, ticket: null }) : undefined} />)}
                  </ul>
                  {tickets.length >= 300 && <p className="mt-3 text-center text-[13.5px] text-text-3">Showing the first 300 tickets. Narrow the date range or filters to see others.</p>}
                </StreamProvider>
              )}
            </section>
          ) : (
            <div className="cx-conversation-layout flex min-h-[560px] min-w-0 overflow-hidden rounded-lg border border-border bg-surface shadow-card clg:h-[max(38rem,calc(100cqh-var(--cx-header-height)-9rem))] clg:min-h-0">

              <section className={cn("flex w-full min-w-0 flex-col border-border clg:w-[410px] clg:shrink-0 clg:border-r", selected && "hidden clg:flex", cards && selected && "clg:hidden")} aria-label="Tickets">
                {header}
                {bulkBar}
                {error && <Callout tone="critical" className="m-2">{error}</Callout>}
                <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
                  {mixedCards.length === 0 ? empty : (
                    <>
                      {listToolbar}
                      <ul>
                        {tickets.map((t) => {
                          const p = { t, active: selected?.ticket.id === t.id, checked: checked.has(t.id), onCheck: onCheck(t.id), href: href({ t: t.id, ticket: null }), full: ticketHref(brand.id, t.id) };
                          return prefs.layout === "chat" ? <ChatItem key={t.id} {...p} /> : <TicketItem key={t.id} {...p} />;
                        })}
                      </ul>
                      {!!listening?.length && (
                        <div className="border-t border-border">
                          <div className="bg-surface-2 px-3 py-1.5 text-[12px] font-semibold tracking-[0.1em] text-text-3 uppercase">Listening · {listening.length} not ticketed</div>
                          <ul className="divide-y divide-border">
                            {listening.map((m) => (
                              <li key={m.key}>
                                <Link href={`/cx/listening?brand=${brand.id}&q=${encodeURIComponent(m.author)}`} className="flex items-start gap-2 px-3 py-2 hover:bg-surface-2">
                                  <ChannelIcon kind={m.network} className="mt-0.5 h-4 w-4 shrink-0 text-text-3" />
                                  <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-1.5"><span className="truncate text-[14px] font-medium text-text">{m.author}</span>{m.sentiment && <span className="text-[12px] text-text-3">· {m.sentiment}</span>}</span>
                                    <span className="line-clamp-2 text-[13.5px] text-text-2">{m.body}</span>
                                    <span className="text-[12.5px] text-text-3">{m.profile ?? "Listening"}{m.at ? ` · ${new Date(m.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : ""}</span>
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>

              <section className={cn("min-h-0 min-w-0 flex-1 flex-col clg:mxxl:overflow-y-auto", selected ? "flex" : "hidden clg:flex")} aria-label="Conversation">
                {selected ? (
                  <Conversation key={selected.ticket.id} {...props} detail={selected} backHref={href({ t: null, ticket: null })} />
                ) : (
                  <EmptyState className="my-auto" icon={<Inbox className="h-5 w-5" />} title="Select a conversation" description="Pick a ticket on the left to read the thread, reply, add notes and update its status." />
                )}
              </section>
            </div>
          )}
        </div>
        {staticPanel && <div data-focus-hide className="sticky top-12 hidden h-auto! max-h-[calc(100cqh-var(--cx-header-height)-40px)] w-[clamp(256px,24cqw,330px)] min-w-0 self-start shrink-0 clg:flex">{panelEl(false)}</div>}
      </div>
      <Dialog open={drawer} onClose={() => setDrawer(false)} title="Filter" size="sm" initialFocus="none">
        <div className="h-[min(66cqh,40rem)] min-w-0">{panelEl(true)}</div>
      </Dialog>
      {newOpen && <NewTicket brand={brand.id} onClose={() => setNewOpen(false)} onCreated={(id) => { setNewOpen(false); go({ t: id }); }} />}
      {settingsOpen && <SettingsDialog brand={brand.id} canAdmin={["owner", "admin"].includes(props.role)} settings={props.settings} signature={props.signature} onClose={() => setSettingsOpen(false)} />}
      <ReminderPopup brand={brand.id} />
    </div>
  );
}
