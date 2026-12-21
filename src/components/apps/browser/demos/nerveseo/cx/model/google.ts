import type { GooglePurpose } from "../slices/settings";

export const GOOGLE_PURPOSES: Record<GooglePurpose, { label: string; why: string }> = {
  youtube: { label: "YouTube", why: "Like videos, reply to comments and upload videos as the brand's channel, and read its YouTube Analytics." },
  gbp: { label: "Google Business Profile", why: "Bring the locations' Google reviews into Tickets and reply to them as the business." },
};
export type GbpLocation = { path: string; title: string; address: string };
export const LOCATIONS: GbpLocation[] = [
  { path: "locations/main", title: "Riverside, Main Campus", address: "1 River Road, Riverside" },
  { path: "locations/city", title: "Riverside, City Centre", address: "24 Market Street, Riverside" },
  { path: "locations/hostels", title: "Riverside Hostels", address: "Lake View Lane, Riverside" },
];
