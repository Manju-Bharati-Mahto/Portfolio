import { ArrowLeftRight, BadgeCheck, Boxes, Building2, Camera, ClipboardList, FileBarChart, Hammer, History, IndianRupee, LayoutDashboard, LogIn, Package, Radio, Search, Store, Undo2, Users } from "lucide-react";
import type { ElementType } from "react";

export const HOME = "/branding/ops/dashboard";
export const ROLE = "Brand Ops Manager";
export type Entry = [path: string, label: string, icon: ElementType];
/** A Brand Ops Manager holds all sixteen BrandOps tabs, plus the gallery and their team. */
export const WORKSPACE: Entry[] = [["/branding/browse", "Design Gallery", Search], ["/branding/members", "Team Members", Users]];
export const BRANDOPS: Entry[] = [
  [HOME, "Dashboard", LayoutDashboard], ["/branding/ops/frames", "Frame Inventory", Boxes], ["/branding/ops/in-use", "In Use Frames", Radio], ["/branding/ops/allocate", "Allocate / Move", ArrowLeftRight],
  ["/branding/ops/return", "Frame Return", Undo2], ["/branding/ops/requests", "Branding Requests", ClipboardList], ["/branding/ops/quotations", "Quotations", IndianRupee], ["/branding/ops/approvals", "Approvals", BadgeCheck],
  ["/branding/ops/work-orders", "Work Orders", Hammer], ["/branding/ops/visits", "Vendor Visits", LogIn], ["/branding/ops/completion", "Work Completion", Camera], ["/branding/ops/deliveries", "Material Delivery", Package],
  ["/branding/ops/vendors", "Vendors", Store], ["/branding/ops/institutes", "Institutes", Building2], ["/branding/ops/reports", "Reports", FileBarChart], ["/branding/ops/activity", "Activity Log", History],
];
