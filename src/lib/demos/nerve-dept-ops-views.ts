/** What the Branding Operations pages show. Everything is worked out from the records, so two pages can't disagree. */
import { OPEN_REQUEST, localDay, money, plural, type Allocation, type Frame, type FrameStatus, type OpsData, type Quotation, type QuoteStatus, type RequestStatus, type WorkOrderStatus } from "./nerve-dept-ops.ts";

const has = (q: string, ...parts: (string | null | undefined)[]) => parts.some((p) => p?.toLowerCase().includes(q.trim().toLowerCase()));
const names = (list: { id: string; name: string }[]) => {
  const map = new Map(list.map((x) => [x.id, x.name]));
  return (id: string | null) => (id && map.get(id)) || "";
};
const newest = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at);

export const isOverdue = (until: string, today: string) => until < today;

export function allocationRows(d: OpsData, open?: boolean) {
  const frames = new Map(d.frames.map((f) => [f.id, f])), institute = names(d.institutes);
  return d.allocations.filter((a) => open === undefined || open === !a.returned_at)
    .map((a) => ({ ...a, asset_id: frames.get(a.frame_id)?.asset_id ?? "", size: frames.get(a.frame_id)?.size ?? "", institute_name: institute(a.institute_id) }))
    .sort((a, b) => b.allocated_at.localeCompare(a.allocated_at));
}
export type AllocationRow = ReturnType<typeof allocationRows>[number];

export function frameRows(d: OpsData, f: { q?: string; status?: FrameStatus | ""; size?: string } = {}) {
  const institute = names(d.institutes);
  const loans = new Map<string, Allocation>(d.allocations.filter((a) => !a.returned_at).map((a) => [a.frame_id, a]));
  return d.frames.filter((x) => x.status !== "retired" && (!f.status || x.status === f.status) && (!f.size || x.size === f.size))
    .map((x) => ({ ...x, institute_name: institute(x.institute_id), event: loans.get(x.id)?.event ?? "" }))
    .filter((x) => !f.q?.trim() || has(f.q, x.asset_id, x.size, x.location, x.institute_name, x.event))
    .sort((a, b) => a.asset_id.localeCompare(b.asset_id));
}
const inStock = (d: OpsData) => d.frames.filter((f) => f.status !== "retired");
export const frameSizes = (d: OpsData) => [...new Set(inStock(d).map((f) => f.size))].sort();
export const suggestedSizes = (d: OpsData) => [...new Set([...inStock(d).map((f) => f.size), ...d.requests.filter((r) => !r.removed_at).map((r) => r.size)])].filter(Boolean).sort();

export function sizeBreakdown(d: OpsData) {
  const count = (list: Frame[], status: FrameStatus) => list.filter((f) => f.status === status).length;
  return frameSizes(d).map((size) => {
    const list = inStock(d).filter((f) => f.size === size);
    return { size, total: list.length, available: count(list, "available"), in_use: count(list, "in_use") };
  }).sort((a, b) => b.total - a.total || a.size.localeCompare(b.size));
}
export const instituteRows = (d: OpsData) => d.institutes.map((i) => ({ ...i, frames_in_use: d.frames.filter((f) => f.institute_id === i.id).length })).sort((a, b) => a.faculty.localeCompare(b.faculty) || a.name.localeCompare(b.name));

export function requestRows(d: OpsData, f: { q?: string; status?: RequestStatus | "" } = {}) {
  const institute = names(d.institutes);
  return d.requests.filter((r) => !r.removed_at && (!f.status || r.status === f.status)).map((r) => {
    // A removed quotation is history: it no longer counts towards the number or the lowest price
    const quotes = d.quotations.filter((q) => q.request_id === r.id && !q.removed_at);
    const standing = quotes.filter((q) => q.status !== "rejected").map((q) => q.amount);
    return { ...r, institute_name: institute(r.institute_id), quote_count: quotes.length, approved_amount: quotes.find((q) => q.status === "approved")?.amount ?? null, lowest_amount: standing.length ? Math.min(...standing) : null };
  }).filter((r) => !f.q?.trim() || has(f.q, r.reference, r.description, r.work_type, r.institute_name, r.size, r.location)).sort(newest);
}
export type RequestRow = ReturnType<typeof requestRows>[number];
export const outstanding = (d: OpsData) => requestRows(d).filter((r) => OPEN_REQUEST.includes(r.status));
/** Every word typed must appear somewhere in the requirement, in any order. */
export const matchesWords = (r: RequestRow, text: string) => text.split(/\s+/).filter(Boolean).every((w) => has(w, r.reference, r.work_type, r.institute_name, r.size, r.description));

function quoteRow(d: OpsData, q: Quotation) {
  const r = d.requests.find((x) => x.id === q.request_id)!;
  return { ...q, vendor_name: names(d.vendors)(q.vendor_id), request_reference: r.reference, work_type: r.work_type, request_size: r.size, institute_name: names(d.institutes)(r.institute_id), request_gone: !!r.removed_at };
}
export type QuoteRow = ReturnType<typeof quoteRow>;
/** Live quotations on live requirements, unless removed ones are asked for too. */
export const quoteRows = (d: OpsData, f: { status?: QuoteStatus | ""; removed?: boolean } = {}) =>
  d.quotations.map((q) => quoteRow(d, q)).filter((q) => (f.removed || (!q.removed_at && !q.request_gone)) && (!f.status || q.status === f.status)).sort(newest);
/** Every quotation a requirement has had, oldest first, with the cheapest one still in play. */
export function quoteHistory(d: OpsData, requestId: string) {
  const quotes = d.quotations.filter((q) => q.request_id === requestId).map((q) => quoteRow(d, q)).reverse();
  const live = quotes.filter((q) => !q.removed_at && q.status !== "rejected").map((q) => q.amount);
  return { request: requestRows(d).find((r) => r.id === requestId), quotes, lowest: live.length ? Math.min(...live) : null };
}

export function orderRows(d: OpsData, f: { q?: string; status?: WorkOrderStatus | "" } = {}) {
  return d.workOrders.filter((w) => !f.status || w.status === f.status).map((w) => {
    const r = d.requests.find((x) => x.id === w.request_id)!;
    return {
      ...w, request_reference: r.reference, institute_name: names(d.institutes)(r.institute_id), vendor_name: names(d.vendors)(w.vendor_id), amount: d.quotations.find((q) => q.id === w.quotation_id)?.amount ?? null,
      photo_count: d.photos.filter((p) => p.work_order_id === w.id).length, on_site: d.visits.some((v) => v.work_order_id === w.id && !v.check_out_at),
    };
  }).filter((w) => !f.q?.trim() || has(f.q, w.reference, w.vendor_name, w.institute_name, w.description)).sort(newest);
}
export type OrderRow = ReturnType<typeof orderRows>[number];
/** Approved, with no work order raised yet. */
export const readyForOrder = (d: OpsData) => requestRows(d).filter((r) => r.status === "approved" && !d.workOrders.some((w) => w.request_id === r.id));
export function visitRows(d: OpsData) {
  const orders = new Map(orderRows(d).map((w) => [w.id, w]));
  return d.visits.map((v) => ({ ...v, order: orders.get(v.work_order_id)! })).sort((a, b) => b.check_in_at.localeCompare(a.check_in_at));
}
export const deliveryRows = (d: OpsData) => d.deliveries.map((x) => ({ ...x, institute_name: names(d.institutes)(x.institute_id), vendor_name: names(d.vendors)(x.vendor_id) })).sort(newest);

export const activityRows = (d: OpsData, f: { q?: string; module?: string; from?: string; to?: string } = {}) =>
  d.activity.filter((a) => (!f.module || a.module === f.module) && (!f.q?.trim() || has(f.q, a.action, a.details, a.actor)) && (!f.from || localDay(a.created_at) >= f.from) && (!f.to || localDay(a.created_at) <= f.to));

export function kpis(d: OpsData, today: string) {
  const frames = inStock(d), open = allocationRows(d, true), requests = requestRows(d);
  const count = (status: FrameStatus) => d.frames.filter((f) => f.status === status).length;
  return {
    totalFrames: frames.length, available: count("available"), inUse: count("in_use"), retired: count("retired"), distinctSizes: frameSizes(d).length,
    overdue: open.filter((a) => isOverdue(a.until_date, today)).length,
    pendingRequests: requests.filter((r) => r.status === "pending" || r.status === "quoted").length,
    openQuotations: quoteRows(d, { status: "pending" }).length,
    activeWorkOrders: d.workOrders.filter((w) => w.status !== "closed").length,
    vendorsOnSite: d.visits.filter((v) => !v.check_out_at).length,
    deliveriesAwaiting: d.deliveries.filter((x) => x.status === "awaiting").length, deliveriesReady: d.deliveries.filter((x) => x.status === "ready").length,
    institutesHolding: new Set(open.map((a) => a.institute_id)).size, totalInstitutes: d.institutes.length,
    sheetLineTotal: d.sheet.lines.reduce((sum, [, n]) => sum + n, 0), sheetStatedTotal: d.sheet.stated,
  };
}

export interface Notice { id: string; title: string; body: string; type: "warning" | "info"; to: string }
/** What needs this person's attention. Each one lasts only while it is true. */
export function notices(d: OpsData, today: string): Notice[] {
  const late = allocationRows(d, true).filter((a) => isOverdue(a.until_date, today));
  const waiting = new Map<string, QuoteRow[]>();
  for (const q of quoteRows(d, { status: "pending" })) waiting.set(q.request_id, [...(waiting.get(q.request_id) ?? []), q]);
  return [
    ...late.map((a): Notice => ({ id: `late-${a.id}`, title: `${a.asset_id} is overdue back`, body: `${a.institute_name}, due ${a.until_date}`, type: "warning", to: "/branding/ops/return" })),
    ...d.deliveries.filter((x) => x.status === "awaiting" && x.expected_date && x.expected_date < today).map((x): Notice => ({ id: `due-${x.id}`, title: `${x.reference} has not arrived`, body: `${x.description}, expected ${x.expected_date}`, type: "warning", to: "/branding/ops/deliveries" })),
    ...[...waiting.values()].map((list): Notice => ({ id: `quotes-${list.map((q) => q.id).join("-")}`, title: `${plural(list.length, "quotation")} waiting on ${list[0].request_reference}`, body: `${list[0].institute_name}, from ${money(Math.min(...list.map((q) => q.amount)))}`, type: "info", to: "/branding/ops/approvals" })),
    ...orderRows(d, { status: "completed" }).map((w): Notice => ({ id: `verify-${w.id}`, title: `${w.reference} is ready to verify`, body: `${w.vendor_name}, ${plural(w.photo_count, "photo")} so far`, type: "info", to: "/branding/ops/completion" })),
    ...d.deliveries.filter((x) => x.status === "ready" && !x.notified_at).map((x): Notice => ({ id: `tell-${x.id}`, title: `${x.reference} is in the office`, body: `${x.description}. The institute has not been told yet.`, type: "info", to: "/branding/ops/deliveries" })),
  ];
}

export interface Hit { id: string; title: string; body: string; to: string }
/** The search in the top bar: this login's own records. */
export function searchAll(d: OpsData, q: string): [group: string, hits: Hit[]][] {
  const groups: [string, Hit[]][] = [
    ["Requirements", requestRows(d, { q }).map((r) => ({ id: r.id, title: `${r.reference} · ${r.work_type}`, body: `${r.institute_name} · ${r.description}`, to: `/branding/ops/requests?q=${r.reference}` }))],
    ["Work orders", orderRows(d, { q }).map((w) => ({ id: w.id, title: `${w.reference} · ${w.vendor_name}`, body: w.institute_name, to: `/branding/ops/work-orders?q=${w.reference}` }))],
    ["Frames", frameRows(d, { q }).map((f) => ({ id: f.id, title: `${f.asset_id} · ${f.size}`, body: f.institute_name ? `${f.institute_name}, ${f.location}` : f.location, to: `/branding/ops/frames?q=${f.asset_id}` }))],
    ["Vendors", d.vendors.filter((v) => has(q, v.name, v.address)).map((v) => ({ id: v.id, title: v.name, body: v.address, to: `/branding/ops/vendors?q=${encodeURIComponent(v.name)}` }))],
  ];
  return groups.map(([name, hits]): [string, Hit[]] => [name, hits.slice(0, 4)]).filter(([, hits]) => hits.length);
}
