/**
 * Every change Branding Operations can make, as plain functions: records in, new records out.
 * A refused change throws an OpsError with the words to show, and nothing is altered.
 * Each one also writes its line in the activity log.
 */
import {
  OPEN_REQUEST, ORGANISATION, STORE_ROOM, WO_NEXT, isDay, money, plural,
  type Activity, type BrandingRequest, type Delivery, type Frame, type Institute, type OpsData, type PhotoPhase, type Picture, type Quotation, type RequestForm, type RequestStatus, type Vendor, type WorkOrder, type WorkOrderStatus,
} from "./nerve-dept-ops.ts";

export class OpsError extends Error {}
/** Who is doing it, when, and where new ids come from */
export interface Ctx { at: string; by: string; id: () => string }
export type Change = (d: OpsData, c: Ctx) => OpsData;

const stop = (text: string): never => { throw new OpsError(text); };
const pick = <T extends { id: string }>(list: T[], id: string, what: string): T => list.find((x) => x.id === id) ?? stop(`That ${what} was not found.`);
const patch = <T extends { id: string }>(list: T[], id: string, change: Partial<T>) => list.map((x) => (x.id === id ? { ...x, ...change } : x));
const note = (text: string) => (text.trim() ? `: ${text.trim()}` : "");
const words = (status: string) => status.replace("_", " ");

const log = (d: OpsData, c: Ctx, module: string, action: string, details: string): OpsData => {
  const line: Activity = { id: c.id(), actor: c.by, module, action, details, created_at: c.at };
  return { ...d, activity: [line, ...d.activity] };
};
/** Counts on from the highest number ever given out, so a removed record never frees its number. */
const nextRef = (list: { reference: string }[], prefix: string) => `${prefix}-${String(Math.max(0, ...list.map((x) => Number(x.reference.split("-")[1]))) + 1).padStart(4, "0")}`;

const liveRequest = (d: OpsData, id: string): BrandingRequest => {
  const r = pick(d.requests, id, "requirement");
  return r.removed_at ? stop("That requirement was not found.") : r;
};
const liveQuote = (d: OpsData, id: string): Quotation => {
  const q = pick(d.quotations, id, "quotation");
  return q.removed_at || pick(d.requests, q.request_id, "requirement").removed_at ? stop("That quotation was not found.") : q;
};
const place = (d: OpsData, order: WorkOrder) => pick(d.institutes, pick(d.requests, order.request_id, "requirement").institute_id, "institute").name;
const openVisit = (d: OpsData, orderId: string) => d.visits.find((v) => v.work_order_id === orderId && !v.check_out_at);

/* ── Frames ──────────────────────────────────────────────────────────────── */

/** Next free RU-BR-nnn, counted from the highest one in the register. */
export const nextAssetId = (frames: Frame[]) => `RU-BR-${String(Math.max(0, ...frames.map((f) => Number(f.asset_id.replace(/\D/g, "")) || 0)) + 1).padStart(3, "0")}`;

export const addFrame = (f: { asset_id: string; size: string; location: string; condition: string }): Change => (d, c) => {
  const size = f.size.trim() || stop("A frame size is required.");
  const asset_id = (f.asset_id.trim() || nextAssetId(d.frames)).toUpperCase();
  if (d.frames.some((x) => x.asset_id === asset_id)) stop(`Asset ID ${asset_id} already exists.`);
  const frame: Frame = { id: c.id(), asset_id, size, status: "available", condition: f.condition.trim() || "Good", location: f.location.trim() || STORE_ROOM, institute_id: null, created_at: c.at };
  return log({ ...d, frames: [...d.frames, frame] }, c, "Frame Inventory", "Frame added", `${asset_id} (${size})`);
};

/** Takes a frame off the register. It is kept, because its history says where university property has been. */
export const retireFrame = (id: string): Change => (d, c) => {
  const f = pick(d.frames, id, "frame");
  if (f.status === "retired") stop(`${f.asset_id} has already been removed.`);
  if (f.status === "in_use") stop(`${f.asset_id} is deployed. Receive it back before removing it.`);
  return log({ ...d, frames: patch(d.frames, id, { status: "retired" }) }, c, "Frame Inventory", "Frame removed", `${f.asset_id} (${f.size})`);
};

/** Why this exact frame cannot go out now, or null. One frame is in one place at a time. */
export function whyNotAllocate(d: OpsData, frameId: string): string | null {
  const f = d.frames.find((x) => x.id === frameId);
  if (!f) return "That frame was not found.";
  if (f.status === "retired") return `${f.asset_id} has been removed from inventory.`;
  if (f.status === "in_use" || d.allocations.some((a) => a.frame_id === frameId && !a.returned_at)) return `${f.asset_id} is already deployed.`;
  return null;
}

export interface AllocateInput { frame_id: string; institute_id: string; location: string; event: string; from_date: string; until_date: string }
export const allocateFrame = (a: AllocateInput): Change => (d, c) => {
  const location = a.location.trim() || stop("An exact location is required.");
  if (!isDay(a.from_date) || !isDay(a.until_date)) stop("Both a From and an Until date are required.");
  if (a.until_date < a.from_date) stop("The Until date cannot be before the From date.");
  const problem = whyNotAllocate(d, a.frame_id);
  if (problem) stop(problem);
  const frame = pick(d.frames, a.frame_id, "frame");
  const institute = d.institutes.find((i) => i.id === a.institute_id) ?? stop("Pick an institute to allocate this frame to.");
  return log({
    ...d,
    frames: patch(d.frames, frame.id, { status: "in_use", institute_id: institute.id, location }),
    allocations: [{ ...a, id: c.id(), location, event: a.event.trim(), allocated_at: c.at, returned_at: null, return_condition: "", return_location: "", return_remarks: "" }, ...d.allocations],
  }, c, "Frame Allocation", "Frame allocated", `${frame.asset_id} → ${institute.name} (${location}) ${a.from_date} to ${a.until_date}`);
};

export const returnFrame = (frameId: string, r: { condition: string; location: string; remarks: string }): Change => (d, c) => {
  const frame = pick(d.frames, frameId, "frame");
  const open = d.allocations.find((a) => a.frame_id === frameId && !a.returned_at) ?? stop(`${frame.asset_id} is not currently deployed.`);
  const location = r.location.trim() || STORE_ROOM, condition = r.condition.trim() || "Good";
  return log({
    ...d,
    frames: patch(d.frames, frameId, { status: "available", institute_id: null, location, condition }),
    allocations: patch(d.allocations, open.id, { returned_at: c.at, return_condition: condition, return_location: location, return_remarks: r.remarks.trim() }),
  }, c, "Frame Return", "Frame returned", `${frame.asset_id} received back from ${pick(d.institutes, open.institute_id, "institute").name} → ${location} (${condition})`);
};

/** What is wrong with the register, if anything: frames and their loans must tell the same story. */
export function stockProblems(d: OpsData): string[] {
  const out: string[] = [];
  for (const f of d.frames) {
    const open = d.allocations.filter((a) => a.frame_id === f.id && !a.returned_at);
    if (open.length > 1) out.push(`${f.asset_id} is out ${open.length} times`);
    if ((f.status === "in_use") !== (open.length === 1)) out.push(`${f.asset_id} is ${f.status} with ${open.length} open loans`);
    if ((open[0]?.institute_id ?? null) !== f.institute_id) out.push(`${f.asset_id} is at the wrong institute`);
  }
  if (new Set(d.frames.map((f) => f.asset_id)).size !== d.frames.length) out.push("two frames share an asset ID");
  return out;
}

/* ── Institutes and vendors ──────────────────────────────────────────────── */

export const addInstitute = (name: string, faculty: string): Change => (d, c) => {
  const full = name.trim() || stop("An institute name is required.");
  if (d.institutes.some((i) => i.name.toLowerCase() === full.toLowerCase())) stop("That institute already exists.");
  const institute: Institute = { id: c.id(), name: full, faculty: faculty.trim() || ORGANISATION, active: true };
  return log({ ...d, institutes: [...d.institutes, institute] }, c, "Institutes", "Institute added", full);
};
export const toggleInstitute = (id: string): Change => (d, c) => {
  const i = pick(d.institutes, id, "institute");
  return log({ ...d, institutes: patch(d.institutes, id, { active: !i.active }) }, c, "Institutes", "Institute updated", `${i.name}, now ${i.active ? "inactive" : "active"}`);
};
export const removeInstitute = (id: string): Change => (d, c) => {
  const i = pick(d.institutes, id, "institute");
  const held = d.frames.filter((f) => f.institute_id === id).length;
  if (held) stop(`${i.name} still holds ${plural(held, "frame")}. Receive them back first.`);
  if ([...d.requests, ...d.deliveries, ...d.allocations].some((x) => x.institute_id === id)) stop(`${i.name} appears on existing requirements, deliveries or frame movements, so it can't be deleted. Mark it inactive instead.`);
  return log({ ...d, institutes: d.institutes.filter((x) => x.id !== id) }, c, "Institutes", "Institute removed", i.name);
};

export const addVendor = (v: { name: string; phone: string; address: string }): Change => (d, c) => {
  const name = v.name.trim() || stop("A vendor name is required.");
  const phone = v.phone.trim() || stop("A phone number is required.");
  const vendor: Vendor = { id: c.id(), name, phone, address: v.address.trim(), active: true };
  return log({ ...d, vendors: [...d.vendors, vendor] }, c, "Vendors", "Vendor added", name);
};
export const toggleVendor = (id: string): Change => (d, c) => {
  const v = pick(d.vendors, id, "vendor");
  return log({ ...d, vendors: patch(d.vendors, id, { active: !v.active }) }, c, "Vendors", "Vendor updated", `${v.name}, now ${v.active ? "inactive" : "active"}`);
};
export const removeVendor = (id: string): Change => (d, c) => {
  const v = pick(d.vendors, id, "vendor");
  if ([...d.quotations, ...d.workOrders, ...d.deliveries].some((x) => x.vendor_id === id)) stop(`${v.name} appears on existing quotations, work orders or deliveries, so it can't be deleted. Mark it inactive instead.`);
  return log({ ...d, vendors: d.vendors.filter((x) => x.id !== id) }, c, "Vendors", "Vendor removed", v.name);
};

/* ── Requirements ────────────────────────────────────────────────────────── */

const clean = (d: OpsData, f: RequestForm): RequestForm => {
  if (!d.institutes.some((i) => i.id === f.institute_id)) stop("Pick an institute.");
  if (!isDay(f.required_date)) stop("A required date is needed.");
  if (!f.work_type.trim()) stop("Pick a work type.");
  if (!f.description.trim()) stop("Describe the branding work required.");
  return { ...f, description: f.description.trim(), location: f.location.trim(), size: f.size.trim(), quantity: Math.max(1, Math.round(f.quantity) || 1) };
};
export const addRequest = (form: RequestForm, from = ""): Change => (d, c) => {
  const f = clean(d, form);
  const r: BrandingRequest = { ...f, id: c.id(), reference: nextRef(d.requests, "REQ"), status: "pending", created_at: c.at, completed_at: null, completion_note: "", removed_at: null, removal_reason: "" };
  return log({ ...d, requests: [r, ...d.requests] }, c, "Branding Requests", "Requirement created", `${r.reference}: ${f.work_type}${f.size ? ` (${f.size})` : ""} for ${pick(d.institutes, f.institute_id, "institute").name}${from}`);
};
export const editRequest = (id: string, form: RequestForm): Change => (d, c) => {
  const r = liveRequest(d, id);
  return log({ ...d, requests: patch(d.requests, id, clean(d, form)) }, c, "Branding Requests", "Requirement edited", r.reference);
};
export const completeRequest = (id: string, text: string): Change => (d, c) => {
  const r = liveRequest(d, id);
  if (!OPEN_REQUEST.includes(r.status)) stop(`${r.reference} is already ${r.status}.`);
  return log({ ...d, requests: patch(d.requests, id, { status: "completed", completed_at: c.at, completion_note: text.trim() }) }, c, "Branding Requests", "Requirement completed", `${r.reference}${note(text)}`);
};
/** Goes back to wherever its quotations and work order say it is. */
export const reopenRequest = (id: string): Change => (d, c) => {
  const r = liveRequest(d, id);
  if (r.status !== "completed") stop(`${r.reference} is not completed.`);
  const quotes = d.quotations.filter((q) => q.request_id === id && !q.removed_at);
  const back: RequestStatus = d.workOrders.some((w) => w.request_id === id && w.status !== "closed") ? "in_progress" : quotes.some((q) => q.status === "approved") ? "approved" : quotes.length ? "quoted" : "pending";
  return log({ ...d, requests: patch(d.requests, id, { status: back, completed_at: null, completion_note: "" }) }, c, "Branding Requests", "Requirement reopened", `${r.reference} → ${words(back)}`);
};
export const removeRequest = (id: string, reason: string): Change => (d, c) => {
  const r = liveRequest(d, id);
  const order = d.workOrders.find((w) => w.request_id === id && w.status !== "closed");
  if (order) stop(`${r.reference} has an open work order (${order.reference}, ${words(order.status)}). Close the work order first.`);
  return log({ ...d, requests: patch(d.requests, id, { removed_at: c.at, removal_reason: reason.trim() }) }, c, "Branding Requests", "Requirement removed", `${r.reference}${note(reason)}`);
};

/* ── Quotations and approvals ────────────────────────────────────────────── */

export interface QuoteInput { vendor_id: string; amount: number; quote_date: string; notes: string }
const checkQuote = (d: OpsData, q: QuoteInput) => {
  if (!(Number.isFinite(q.amount) && q.amount >= 0)) stop("Enter the quotation amount.");
  if (!isDay(q.quote_date)) stop("A quotation date is required.");
  if (!d.vendors.some((v) => v.id === q.vendor_id)) stop("Pick a vendor.");
};
export const addQuotation = (requestId: string, input: QuoteInput): Change => (d, c) => {
  checkQuote(d, input);
  const r = liveRequest(d, requestId);
  if (!OPEN_REQUEST.includes(r.status)) stop(`${r.reference} is ${words(r.status)}. It can't take new quotations.`);
  const q: Quotation = { ...input, notes: input.notes.trim(), id: c.id(), reference: nextRef(d.quotations, "QT"), request_id: r.id, status: "pending", decision_note: "", created_at: c.at, decided_at: null, revision: 1, revisions: [], removed_at: null, removal_reason: "" };
  return log({
    ...d, quotations: [q, ...d.quotations],
    requests: r.status === "pending" ? patch(d.requests, r.id, { status: "quoted" }) : d.requests,
  }, c, "Quotations", "Quotation added", `${q.reference}: ${pick(d.vendors, q.vendor_id, "vendor").name} quoted ${money(q.amount)} on ${r.reference}`);
};
/** A vendor's price often arrives before anyone has raised the requirement, so both can be made in one step. */
export const addQuotationWithRequest = (form: RequestForm, input: QuoteInput): Change => (d, c) => {
  checkQuote(d, input);
  const made = addRequest(form, " (from a quotation)")(d, c);
  return addQuotation(made.requests[0].id, input)(made, c);
};
export const editQuotation = (id: string, next: QuoteInput): Change => (d, c) => {
  const q = liveQuote(d, id);
  if (q.status === "approved") stop(`${q.reference} was approved. It is locked, because the decision was made on that figure.`);
  checkQuote(d, next);
  const name = (vendor: string) => pick(d.vendors, vendor, "vendor").name;
  const changes = [
    q.vendor_id !== next.vendor_id && `vendor ${name(q.vendor_id)} → ${name(next.vendor_id)}`,
    q.amount !== next.amount && `${money(q.amount)} → ${money(next.amount)}`,
    q.quote_date !== next.quote_date && `dated ${q.quote_date} → ${next.quote_date}`,
    q.notes !== next.notes.trim() && "notes edited",
  ].filter(Boolean);
  if (!changes.length) return d;
  const old = { revision: q.revision, vendor_id: q.vendor_id, amount: q.amount, quote_date: q.quote_date, notes: q.notes, replaced_at: c.at, replaced_by: c.by };
  return log({ ...d, quotations: patch(d.quotations, id, { ...next, notes: next.notes.trim(), revision: q.revision + 1, revisions: [...q.revisions, old] }) }, c, "Quotations", "Quotation edited", `${q.reference}: ${changes.join("; ")}`);
};
export const removeQuotation = (id: string, reason: string): Change => (d, c) => {
  const q = liveQuote(d, id);
  if (q.status === "approved") stop(`${q.reference} was approved. It can't be removed, because the decision was made on it.`);
  const r = pick(d.requests, q.request_id, "requirement");
  const last = !d.quotations.some((x) => x.request_id === r.id && x.id !== id && !x.removed_at);
  return log({
    ...d, quotations: patch(d.quotations, id, { removed_at: c.at, removal_reason: reason.trim() }),
    requests: last && r.status === "quoted" ? patch(d.requests, r.id, { status: "pending" }) : d.requests,
  }, c, "Quotations", "Quotation removed", `${q.reference} on ${r.reference}${note(reason)}`);
};
/** Approving one quotation turns down the others waiting on the same requirement. Only one can ever be approved. */
export const decideQuotation = (id: string, decision: "approved" | "rejected", text: string): Change => (d, c) => {
  const q = liveQuote(d, id);
  if (q.status !== "pending") stop(`That quotation has already been ${q.status}.`);
  const r = pick(d.requests, q.request_id, "requirement");
  const yes = decision === "approved";
  if (yes && !OPEN_REQUEST.includes(r.status)) stop(`That requirement is ${r.status}. Reopen it before approving a quotation.`);
  if (yes && d.quotations.some((x) => x.request_id === r.id && x.status === "approved" && !x.removed_at)) stop(`${r.reference} already has an approved quotation. Only one can be approved.`);
  return log({
    ...d,
    quotations: d.quotations.map((x) => {
      if (x.id === id) return { ...x, status: decision, decided_at: c.at, decision_note: text.trim() };
      if (yes && x.request_id === r.id && x.status === "pending" && !x.removed_at) return { ...x, status: "rejected" as const, decided_at: c.at, decision_note: "Another quotation was approved for this requirement." };
      return x;
    }),
    requests: yes ? patch(d.requests, r.id, { status: "approved" }) : d.requests,
  }, c, "Approvals", yes ? "Quotation approved" : "Quotation rejected", `${q.reference}: ${pick(d.vendors, q.vendor_id, "vendor").name} ${money(q.amount)}${text.trim() ? ` (${text.trim()})` : ""}`);
};

/* ── Work orders, visits and photos ──────────────────────────────────────── */

/** Only from an approved quotation, and only once per requirement. */
export const addWorkOrder = (requestId: string, assigned: string, description: string): Change => (d, c) => {
  if (!isDay(assigned)) stop("An assigned date is required.");
  const r = liveRequest(d, requestId);
  const q = d.quotations.find((x) => x.request_id === r.id && x.status === "approved" && !x.removed_at) ?? stop("That requirement has no approved quotation yet. Approve one first.");
  if (d.workOrders.some((w) => w.request_id === r.id)) stop("A work order already exists for that requirement.");
  const w: WorkOrder = { id: c.id(), reference: nextRef(d.workOrders, "WO"), request_id: r.id, quotation_id: q.id, vendor_id: q.vendor_id, assigned_date: assigned, description: description.trim(), status: "assigned", created_at: c.at, verified_at: null, closed_at: null };
  return log({ ...d, workOrders: [w, ...d.workOrders], requests: patch(d.requests, r.id, { status: "in_progress" }) }, c, "Work Orders", "Work order created", `${w.reference}: ${pick(d.vendors, q.vendor_id, "vendor").name} on ${r.reference}`);
};
export const moveWorkOrder = (id: string, next: WorkOrderStatus): Change => (d, c) => {
  const w = pick(d.workOrders, id, "work order");
  if (!WO_NEXT[w.status].includes(next)) stop(`${w.reference} is ${words(w.status)}. It can't move straight to ${words(next)}.`);
  if (next === "verified" && !d.photos.some((p) => p.work_order_id === id)) stop("Upload at least one photo of the completed work before verifying it.");
  const vendor = pick(d.vendors, w.vendor_id, "vendor").name;
  // Otherwise the visit could never be ended, because closed orders leave the Visits page
  if (next === "closed" && openVisit(d, id)) stop(`${vendor} is still checked in on ${w.reference}. Check them out before closing it.`);
  const done: Partial<BrandingRequest> | null = next === "completed" ? { status: "completed", completed_at: c.at } : next === "closed" ? { status: "closed" } : null;
  return log({
    ...d,
    workOrders: patch(d.workOrders, id, { status: next, ...(next === "verified" ? { verified_at: c.at } : next === "closed" ? { closed_at: c.at } : {}) }),
    requests: done ? patch(d.requests, w.request_id, done) : d.requests,
  }, c, "Work Orders", `Work order ${words(next)}`, `${w.reference}: ${vendor} at ${place(d, w)}`);
};
export const checkIn = (orderId: string, notes = ""): Change => (d, c) => {
  const w = pick(d.workOrders, orderId, "work order");
  const vendor = pick(d.vendors, w.vendor_id, "vendor").name;
  if (w.status === "closed") stop("That work order is closed.");
  if (openVisit(d, orderId)) stop(`${vendor} is already checked in.`);
  return log({
    ...d, visits: [{ id: c.id(), work_order_id: orderId, check_in_at: c.at, check_out_at: null, notes }, ...d.visits],
    workOrders: w.status === "assigned" ? patch(d.workOrders, orderId, { status: "checked_in" }) : d.workOrders,
  }, c, "Vendor Visits", "Vendor checked in", `${vendor} arrived at ${place(d, w)} for ${w.reference}`);
};
export const checkOut = (orderId: string): Change => (d, c) => {
  const w = pick(d.workOrders, orderId, "work order");
  const vendor = pick(d.vendors, w.vendor_id, "vendor").name;
  const visit = openVisit(d, orderId) ?? stop(`${vendor} is not checked in.`);
  return log({ ...d, visits: patch(d.visits, visit.id, { check_out_at: c.at }) }, c, "Vendor Visits", "Vendor checked out", `${vendor} left ${place(d, w)} (${w.reference})`);
};
export const addPhotos = (orderId: string, phase: PhotoPhase, files: { src: string; name: string }[]): Change => (d, c) => {
  if (!files.length) stop("Choose at least one photo to upload.");
  const w = pick(d.workOrders, orderId, "work order");
  if (w.status === "closed") stop("That work order is closed.");
  const photos = files.map((f) => ({ ...f, id: c.id(), work_order_id: orderId, phase, uploaded_at: c.at }));
  return log({ ...d, photos: [...d.photos, ...photos] }, c, "Work Completion", files.length === 1 ? "Photo uploaded" : `${files.length} photos uploaded`, `${phase} ${files.length === 1 ? "photo" : "photos"} on ${w.reference}`);
};
export const removePhoto = (id: string): Change => (d, c) => {
  const p = pick(d.photos, id, "photo");
  const w = pick(d.workOrders, p.work_order_id, "work order");
  return log({ ...d, photos: d.photos.filter((x) => x.id !== id) }, c, "Work Completion", "Photo removed", `${p.name} from ${w.reference}`);
};

/* ── Material delivery ───────────────────────────────────────────────────── */

export type DeliveryInput = Pick<Delivery, "institute_id" | "material_type" | "description" | "quantity" | "vendor_id" | "expected_date" | "remarks"> & { images: Omit<Picture, "id">[] };
export const addDelivery = (f: DeliveryInput): Change => (d, c) => {
  const institute = d.institutes.find((i) => i.id === f.institute_id) ?? stop("Pick an institute.");
  if (!f.material_type) stop("Pick a material type.");
  if (!f.description.trim()) stop("Describe the material.");
  const made: Delivery = {
    ...f, id: c.id(), reference: nextRef(d.deliveries, "DEL"), description: f.description.trim(), remarks: f.remarks.trim(), quantity: Math.max(1, Math.round(f.quantity) || 1),
    status: "awaiting", created_at: c.at, received_at: null, notified_at: null, collected_at: null, collected_by: "", images: f.images.map((im) => ({ ...im, id: c.id() })),
  };
  return log({ ...d, deliveries: [made, ...d.deliveries] }, c, "Material Delivery", "Delivery logged", `${made.reference}: ${f.material_type} for ${institute.name}`);
};
const deliveryLine = (d: OpsData, x: Delivery) => `${x.reference}: ${pick(d.institutes, x.institute_id, "institute").name}`;
export const receiveDelivery = (id: string): Change => (d, c) => {
  const x = pick(d.deliveries, id, "delivery");
  if (x.status !== "awaiting") stop(`${x.reference} has already been received.`);
  return log({ ...d, deliveries: patch(d.deliveries, id, { status: "ready", received_at: c.at }) }, c, "Material Delivery", "Material received", deliveryLine(d, x));
};
export const notifyDelivery = (id: string): Change => (d, c) => {
  const x = pick(d.deliveries, id, "delivery");
  if (x.status !== "ready") stop("Mark the material received before notifying the institute.");
  return log({ ...d, deliveries: patch(d.deliveries, id, { notified_at: c.at }) }, c, "Material Delivery", "Institute notified", `${deliveryLine(d, x)} told it is ready for collection`);
};
export const collectDelivery = (id: string, by: string): Change => (d, c) => {
  const x = pick(d.deliveries, id, "delivery");
  if (x.status !== "ready") stop(`${x.reference} is ${x.status}, so it can't be collected.`);
  return log({ ...d, deliveries: patch(d.deliveries, id, { status: "collected", collected_at: c.at, collected_by: by.trim() }) }, c, "Material Delivery", "Material collected", `${deliveryLine(d, x)}${by.trim() ? ` (collected by ${by.trim()})` : ""}`);
};
