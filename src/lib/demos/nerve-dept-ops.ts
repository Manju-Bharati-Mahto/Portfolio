/** Branding Operations in the Nerve demo: the shapes of its records, the words for them, and small display helpers. */
import { iso } from "./dates.ts";

export type FrameStatus = "available" | "in_use" | "retired";
export type RequestStatus = "pending" | "quoted" | "approved" | "in_progress" | "completed" | "closed" | "rejected";
export type QuoteStatus = "pending" | "approved" | "rejected";
export type WorkOrderStatus = "assigned" | "checked_in" | "in_progress" | "completed" | "verified" | "closed";
export type DeliveryStatus = "awaiting" | "ready" | "collected";
export type PhotoPhase = "before" | "during" | "after";
export type Priority = "normal" | "high" | "urgent";

export interface Institute { id: string; name: string; faculty: string; active: boolean }
export interface Vendor { id: string; name: string; phone: string; address: string; active: boolean }
export interface Frame {
  id: string; asset_id: string; size: string; status: FrameStatus; condition: string; location: string;
  institute_id: string | null; created_at: string;
}
export interface Allocation {
  id: string; frame_id: string; institute_id: string; location: string; event: string;
  from_date: string; until_date: string; allocated_at: string; returned_at: string | null;
  return_condition: string; return_location: string; return_remarks: string;
}
/** A requirement as the forms send it. */
export interface RequestForm {
  institute_id: string; required_date: string; work_type: string; priority: Priority;
  description: string; location: string; quantity: number; size: string;
}
export interface BrandingRequest extends RequestForm {
  id: string; reference: string; status: RequestStatus; created_at: string;
  completed_at: string | null; completion_note: string; removed_at: string | null; removal_reason: string;
}
/** One earlier version of a quotation, kept when it was edited. */
export interface Revision { revision: number; vendor_id: string; amount: number; quote_date: string; notes: string; replaced_at: string; replaced_by: string }
export interface Quotation {
  id: string; reference: string; request_id: string; vendor_id: string; amount: number; quote_date: string;
  status: QuoteStatus; notes: string; decision_note: string; created_at: string; decided_at: string | null;
  /** 1 for an unedited quotation; each edit adds one */
  revision: number; revisions: Revision[]; removed_at: string | null; removal_reason: string;
}
export interface WorkOrder {
  id: string; reference: string; request_id: string; quotation_id: string; vendor_id: string; assigned_date: string;
  description: string; status: WorkOrderStatus; created_at: string; verified_at: string | null; closed_at: string | null;
}
export interface Visit { id: string; work_order_id: string; check_in_at: string; check_out_at: string | null; notes: string }
export interface Picture { id: string; src: string; name: string }
export interface WorkPhoto extends Picture { work_order_id: string; phase: PhotoPhase; uploaded_at: string }
export interface Delivery {
  id: string; reference: string; institute_id: string; material_type: string; description: string; quantity: number;
  vendor_id: string | null; expected_date: string | null; status: DeliveryStatus; received_at: string | null;
  notified_at: string | null; collected_at: string | null; collected_by: string; remarks: string; created_at: string; images: Picture[];
}
export interface Activity { id: string; actor: string; module: string; action: string; details: string; created_at: string }
export interface Profile { full_name: string; email: string; department: string; phone: string; photo: string }

export interface OpsData {
  profile: Profile;
  institutes: Institute[]; vendors: Vendor[]; frames: Frame[]; allocations: Allocation[]; requests: BrandingRequest[];
  quotations: Quotation[]; workOrders: WorkOrder[]; visits: Visit[]; photos: WorkPhoto[]; deliveries: Delivery[];
  /** Newest first */
  activity: Activity[];
  /** The stock sheet the register was loaded from, with the total its last row claimed */
  sheet: { lines: [size: string, quantity: number][]; stated: number };
  readNotices: string[];
}

export interface Style { label: string; cls: string }
const grey = "bg-slate-100 text-slate-600", amber = "bg-amber-100 text-amber-800", green = "bg-emerald-100 text-emerald-700";
const blue = "bg-blue-100 text-blue-700", rose = "bg-rose-100 text-rose-700", teal = "bg-teal-100 text-teal-700", indigo = "bg-indigo-100 text-indigo-700";

export const FRAME_STATUS: Record<FrameStatus, Style> = {
  available: { label: "Available", cls: green }, in_use: { label: "In Use", cls: rose }, retired: { label: "Removed", cls: grey },
};
export const REQUEST_STATUS: Record<RequestStatus, Style> = {
  pending: { label: "Pending", cls: amber }, quoted: { label: "Quoted", cls: blue }, approved: { label: "Approved", cls: "bg-violet-100 text-violet-700" },
  in_progress: { label: "In Progress", cls: indigo }, completed: { label: "Completed", cls: teal }, closed: { label: "Closed", cls: grey }, rejected: { label: "Rejected", cls: rose },
};
export const QUOTE_STATUS: Record<QuoteStatus, Style> = {
  pending: { label: "Pending", cls: amber }, approved: { label: "Approved", cls: green }, rejected: { label: "Rejected", cls: rose },
};
export const WO_STATUS: Record<WorkOrderStatus, Style> = {
  assigned: { label: "Assigned", cls: "bg-slate-100 text-slate-700" }, checked_in: { label: "Vendor On Site", cls: blue }, in_progress: { label: "Work Started", cls: indigo },
  completed: { label: "Work Completed", cls: amber }, verified: { label: "Verified", cls: teal }, closed: { label: "Closed", cls: grey },
};
export const DELIVERY_STATUS: Record<DeliveryStatus, Style> = {
  awaiting: { label: "Awaiting Delivery", cls: amber }, ready: { label: "Ready for Collection", cls: green }, collected: { label: "Collected", cls: grey },
};
export const PRIORITY: Record<Priority, Style> = {
  normal: { label: "Normal", cls: grey }, high: { label: "High", cls: amber }, urgent: { label: "Urgent", cls: rose },
};
export const styleOptions = (styles: Record<string, Style>) => Object.entries(styles).map(([k, v]): [string, string] => [k, v.label]);

/** The next legal steps, so a page never offers a move the rules refuse. */
export const WO_NEXT: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  assigned: ["checked_in", "in_progress"], checked_in: ["in_progress"], in_progress: ["completed"], completed: ["verified"], verified: ["closed"], closed: [],
};
/** Statuses with work still ahead: the ones that can be marked Completed. */
export const OPEN_REQUEST: RequestStatus[] = ["pending", "quoted", "approved", "in_progress"];
export const WORK_TYPES = ["Frame / Branding", "Signage", "Banner", "Printing", "Installation", "Repair / Maintenance", "Other"];
export const MATERIALS = ["Certificate", "Memento", "Flyer", "Board", "Banner", "Brochure", "Other"];
export const MODULES = [
  "Frame Inventory", "Frame Allocation", "Frame Return", "Institutes", "Vendors", "Branding Requests", "Quotations", "Approvals",
  "Work Orders", "Vendor Visits", "Work Completion", "Material Delivery",
];
export const STORE_ROOM = "Store Room A";
export const ORGANISATION = "Riverside University";

export const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
export const money = (n: number | null) => (n === null ? "-" : `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);
export const when = (at: string | null) => (at ? new Date(at).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-");
export const dayOf = (at: string) => new Date(at).toLocaleDateString("en-IN");
export const localDay = (at: string) => iso(new Date(at));
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** How long a vendor was on site */
export function onSite(v: Visit) {
  if (!v.check_out_at) return "-";
  const mins = Math.round((Date.parse(v.check_out_at) - Date.parse(v.check_in_at)) / 60000);
  return mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export const emptyRequest = (today: string): RequestForm => ({ institute_id: "", required_date: today, work_type: "", priority: "normal", description: "", location: "", quantity: 1, size: "" });
export const requestReady = (f: RequestForm) => !!(f.institute_id && f.required_date && f.work_type && f.description.trim());

export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const PHOTO_LIMIT = 10;
/** Why these photos cannot be added, or null when they can. */
export function photoProblem(files: { name: string; type: string; size: number }[]): string | null {
  if (files.length > PHOTO_LIMIT) return `Choose at most ${PHOTO_LIMIT} photos at a time. ${files.length} are selected.`;
  for (const f of files) {
    if (/^image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name)) return `${f.name}: iPhone HEIC photos are not supported. Choose JPG or PNG.`;
    if (!PHOTO_ACCEPT.split(",").includes(f.type)) return `${f.name}: Only JPG, PNG, WEBP or GIF images are allowed.`;
    if (f.size > 10 * 1024 * 1024) return `${f.name}: That image is larger than 10 MB.`;
  }
  return null;
}
