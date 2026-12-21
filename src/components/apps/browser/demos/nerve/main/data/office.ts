"use client";
/** Settings, the signed-in person's own profile, and the figures other departments' portals report. */
import { main, edit } from "../store";

export type BrandingPortalStats = import("@/lib/demos/nerve-main-seed").PortalStats;
export type DesignPortalStats = BrandingPortalStats;

export const CODE = "246810";
export const getSettings = async () => ({ settings: main().settings });
export async function updateSettings(settings: Record<string, string>) {
  const port = Number(settings["smtp.port"]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("The SMTP port must be between 1 and 65535.");
  edit((d) => ({ ...d, settings }));
  return { settings };
}
export const updateMe = async (patch: { full_name?: string; department?: string; avatar_url?: string | null }) =>
  edit((d) => ({ ...d, users: d.users.map((u, i) => (i ? u : { ...u, ...patch })) }));
export const brandingApi = { getSuperAdminStats: async () => main().branding };
export const designApi = { getSuperAdminStats: async () => main().design };
