export const DAYS = [
  { id: "mon", label: "Monday", short: "Mon" },
  { id: "tue", label: "Tuesday", short: "Tue" },
  { id: "wed", label: "Wednesday", short: "Wed" },
  { id: "thu", label: "Thursday", short: "Thu" },
  { id: "fri", label: "Friday", short: "Fri" },
  { id: "sat", label: "Saturday", short: "Sat" },
  { id: "sun", label: "Sunday", short: "Sun" },
] as const;
export type DayId = (typeof DAYS)[number]["id"];

export interface BusinessProfile {
  name: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  phone: string;
  website: string;
  primaryCategory: string;
  categories: string[];
  hours: { day: DayId; closed: boolean; open: string; close: string }[];
  description: string;
  photos: number;
  lat: number | null;
  lng: number | null;
}
export type ProfileErrors = Partial<Record<keyof BusinessProfile, string>>;

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const between = (v: number | null, min: number, max: number) => v == null || (v >= min && v <= max);

/** One message per field that needs a change. No message means the profile can be saved. */
export function checkProfile(p: BusinessProfile): ProfileErrors {
  const e: ProfileErrors = {};
  const size = (key: "name" | "street" | "city" | "region" | "postalCode" | "website" | "primaryCategory" | "description", min: number, max: number, missing: string) => {
    if (p[key].length < min) e[key] = missing;
    else if (p[key].length > max) e[key] = `Use at most ${max} characters`;
  };
  size("name", 2, 100, "Business name is required");
  size("street", 3, 200, "Street address is required");
  size("city", 2, 80, "City is required");
  size("region", 0, 80, "");
  size("postalCode", 0, 20, "");
  size("website", 0, 255, "");
  size("primaryCategory", 2, 80, "Primary category is required");
  size("description", 0, 750, "");
  if (!/^\+?[\d\s().-]{7,22}$/.test(p.phone)) e.phone = "Enter a valid phone number with its country code";
  else if (p.phone.replace(/\D/g, "").length < 7) e.phone = "Phone number needs at least 7 digits";
  if (p.website && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(p.website)) e.website = "Website must start with http:// or https://";
  if (p.categories.length > 9) e.categories = "At most 9 additional categories";
  else if (p.categories.some((c) => c.length < 2 || c.length > 80)) e.categories = "Each category needs 2 to 80 characters";
  if (p.hours.some((h) => !h.closed && !(CLOCK.test(h.open) && CLOCK.test(h.close)))) e.hours = "Use HH:MM (24h)";
  else if (p.hours.some((h) => !h.closed && h.open >= h.close)) e.hours = "Closing time must be after opening time";
  if (!Number.isInteger(p.photos) || p.photos < 0 || p.photos > 10000) e.photos = "Enter a number from 0 to 10,000";
  if (!between(p.lat, -90, 90)) e.lat = "Latitude must be between -90 and 90";
  else if ((p.lat == null) !== (p.lng == null)) e.lat = "Enter both latitude and longitude, or neither.";
  if (!between(p.lng, -180, 180)) e.lng = "Longitude must be between -180 and 180";
  return e;
}

export const DEFAULT_HOURS: BusinessProfile["hours"] = DAYS.map((d) => ({ day: d.id, closed: d.id === "sun", open: "09:00", close: d.id === "sat" ? "14:00" : "18:00" }));

export const CATEGORY_SUGGESTIONS = [
  "Dentist",
  "Restaurant",
  "Cafe",
  "Hair salon",
  "Gym",
  "Medical clinic",
  "Hospital",
  "Law firm",
  "Plumber",
  "Electrician",
  "Real estate agency",
  "Hotel",
  "University",
  "College",
  "School",
  "Bakery",
  "Auto repair shop",
  "Pharmacy",
  "Veterinarian",
  "Spa",
  "Marketing agency",
  "Software company",
  "Clothing store",
  "Coaching center",
];

export function formatAddress(p: Pick<BusinessProfile, "street" | "city" | "region" | "postalCode">) {
  return [p.street, p.city, [p.region, p.postalCode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}
export function formatHours(h: BusinessProfile["hours"]) {
  const groups: string[] = [];
  let i = 0;
  while (i < h.length) {
    let j = i;
    const key = (x: (typeof h)[number]) => (x.closed ? "closed" : `${x.open}-${x.close}`);
    while (j + 1 < h.length && key(h[j + 1]) === key(h[i])) j++;
    const label = DAYS.find((d) => d.id === h[i].day)!.short + (j > i ? `–${DAYS.find((d) => d.id === h[j].day)!.short}` : "");
    groups.push(`${label} ${h[i].closed ? "Closed" : `${h[i].open}–${h[i].close}`}`);
    i = j + 1;
  }
  return groups.join(", ");
}
