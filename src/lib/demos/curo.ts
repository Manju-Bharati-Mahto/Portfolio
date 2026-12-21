/** Curo demo: the models and the invented starting data. The rules are in curo-rules.ts, the map in curo-map.ts. */
import { km, roadRoute, type Point } from "./curo-map.ts";

export const CAMPUS = "z_pu_campus";
export const CAMPUS_LABEL = "Riverside University Campus";

/** The app's own numbers. */
export const RULES = {
  searchMinutes: 60,
  maxDetourKm: 5,
  corridorKm: 2,
  nearbyKm: 5,
  reapplyMinutes: 5,
  cancelMinutes: 5,
  freeCancelHours: 2,
  strikesToSuspend: 3,
  strikeDays: 30,
  priceCap: 1.5,
  driverPoints: 50,
  passengerPoints: 20,
  petrol: 96.5,
  diesel: 92,
  evPerKm: 1.5,
  co2PerLitre: 2.31,
  treesPerKg: 0.022,
} as const;

export type Role = "driver" | "passenger" | "both";
export const roleName: Record<Role, string> = { driver: "Driver", passenger: "Passenger", both: "Both" };
export const canDrive = (r: Role) => r !== "passenger";
export const canRide = (r: Role) => r !== "driver";
export type Gender = "female" | "male";
export type Fuel = "petrol" | "diesel" | "cng" | "ev";
export const fuelName: Record<Fuel, string> = { petrol: "Petrol", diesel: "Diesel", cng: "CNG", ev: "Electric" };
export type Category = "car" | "bike" | "scooty";
export const categories: Record<Category, { name: string; seats: number; emoji: string }> = {
  car: { name: "Car", seats: 4, emoji: "🚗" },
  bike: { name: "Motorbike", seats: 1, emoji: "🏍️" },
  scooty: { name: "Scooter", seats: 1, emoji: "🛵" },
};
export const campuses = ["Vadodara", "Goa", "Ahmedabad", "Rajkot"] as const;
export const designations = ["Staff", "Student", "Intern"] as const;

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  gender: Gender;
  department: string;
  designation: string;
  phone: string;
  campus: (typeof campuses)[number];
  home: string | null;
  /** Which drawn picture stands in for the photo */
  photo: number;
  /** Minutes after midnight */
  morning: number;
  evening: number;
  sameGender: boolean;
  /** Office days, 1 is Monday */
  days: number[];
  points: number;
  quietStart: number;
  quietEnd: number;
  /** Sees the Admin dashboard */
  admin?: boolean;
}
export interface Vehicle {
  owner: string;
  model: string;
  color: string;
  plate: string;
  category: Category;
  fuel: Fuel;
  kmPerLitre: number;
}
export interface Zone {
  id: string;
  name: string;
  at: Point;
  note?: string;
  /** Set on pins a person dropped: only they can pick it */
  owner?: string;
}
export type Direction = "toCampus" | "fromCampus";
export const directionName: Record<Direction, string> = { toCampus: "To Campus", fromCampus: "From Campus" };
export const slotName: Record<Direction, string> = { toCampus: "morning", fromCampus: "evening" };
export type RideStatus = "open" | "full" | "inProgress" | "completed" | "cancelled";
export interface Ride {
  id: string;
  driver: string;
  direction: Direction;
  leaves: number;
  from: string;
  to: string;
  seats: number;
  booked: number;
  km: number;
  status: RideStatus;
  notes?: string;
  sameGender: boolean;
  recurring: boolean;
  /** Null means the driver offers the ride for free */
  price: number | null;
  line: Point[];
  startedAt?: number;
  late?: boolean;
}
export type BookingStatus = "pending" | "accepted" | "declined" | "cancelled" | "completed" | "noShow";
export interface Pin {
  at: Point;
  name: string;
}
export interface Booking {
  id: string;
  ride: string;
  passenger: string;
  pickup: string;
  asked: number;
  status: BookingStatus;
  price: number;
  pin?: Pin;
  note?: string;
}
export type NoticeKind = "rideConfirmed" | "rideCreated" | "driverDeparted" | "estimatedArrival" | "rideCancelled" | "newJoinRequest" | "broadcast" | "rideReminder" | "ratingRequest" | "chatMessage";
export interface Notice {
  id: string;
  user: string;
  kind: NoticeKind;
  title: string;
  body: string;
  at: number;
  ride?: string;
  peer?: string;
  read: boolean;
}
export interface Message {
  id: string;
  from: string;
  text: string;
  at: number;
}
export interface Rating {
  id: string;
  ride: string;
  from: string;
  to: string;
  stars: number;
  comment?: string;
  at: number;
}
export interface Strike {
  user: string;
  at: number;
  points: number;
}
export interface CuroData {
  users: User[];
  vehicles: Vehicle[];
  zones: Zone[];
  rides: Ride[];
  bookings: Booking[];
  notices: Notice[];
  chats: Record<string, Message[]>;
  ratings: Rating[];
  strikes: Strike[];
  reports: { from: string; about: string; category: string; details: string; at: number }[];
  alerts: { user: string; at: number; spot: Point }[];
}

export const baseZones: Zone[] = [
  { id: CAMPUS, name: "RU Campus (Waghodia Rd)", at: [22.2674, 73.3548], note: "Main university gate" },
  { id: "z_alkapuri", name: "Alkapuri", at: [22.3072, 73.1812] },
  { id: "z_gotri", name: "Gotri", at: [22.3036, 73.1492] },
  { id: "z_waghodia_rd", name: "Waghodia Road", at: [22.3122, 73.2389] },
  { id: "z_fatehgunj", name: "Fatehgunj", at: [22.3186, 73.1958] },
  { id: "z_manjalpur", name: "Manjalpur", at: [22.2615, 73.1845] },
  { id: "z_sayajigunj", name: "Sayajigunj", at: [22.3105, 73.1881] },
  { id: "z_karelibaug", name: "Karelibaug", at: [22.3214, 73.2074] },
  { id: "z_nizampura", name: "Nizampura", at: [22.3361, 73.1882] },
  { id: "z_akota", name: "Akota", at: [22.287, 73.1672] },
  { id: "z_tarsali", name: "Tarsali", at: [22.2533, 73.22] },
  { id: "z_makarpura", name: "Makarpura", at: [22.2532, 73.1958] },
  { id: "z_vasna", name: "Vasna", at: [22.284, 73.1487] },
  { id: "z_subhanpura", name: "Subhanpura", at: [22.3193, 73.1647] },
  { id: "z_old_padra_rd", name: "Old Padra Road", at: [22.2823, 73.1738] },
];

/** The people behind the two demo logins. Everyone else answers by themselves. */
export const demoPeople: Record<string, string> = { "Aarti Desai": "aarti", "Priya Sanghvi": "priya", "Nisha Rathod": "nisha" };
export const isPlayed = (id: string) => Object.values(demoPeople).includes(id);

export const zoneOf = (d: CuroData, id: string | null | undefined) => d.zones.find((z) => z.id === id);
export const userOf = (d: CuroData, id: string) => d.users.find((u) => u.id === id);
export const rideOf = (d: CuroData, id: string) => d.rides.find((r) => r.id === id);
export const vehicleOf = (d: CuroData, owner: string) => d.vehicles.find((v) => v.owner === owner);
/** Pick-up places this person can choose, the campus left out. */
export const zonesFor = (d: CuroData, me: string) => d.zones.filter((z) => z.id !== CAMPUS && (!z.owner || z.owner === me));
export const firstName = (name: string) => name.trim().split(/\s+/)[0];
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0][0] : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
export const seatsLeft = (r: Ride) => r.seats - r.booked;
/** Whole kilometres in a straight line, never less than one. */
export const tripKm = (a: Point, b: Point) => Math.max(1, Math.round(km(a, b)));

/* ── Wording for times and money ───────────────────────────────────────── */

export const clock = (minutes: number) => `${((Math.floor(minutes / 60) + 11) % 12) + 1}:${String(minutes % 60).padStart(2, "0")} ${minutes >= 720 ? "PM" : "AM"}`;
export const minuteOf = (ms: number) => new Date(ms).getHours() * 60 + new Date(ms).getMinutes();
export const timeText = (ms: number) => clock(minuteOf(ms));
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dateText = (ms: number) => `${DAYS[new Date(ms).getDay()]}, ${new Date(ms).getDate()} ${MONTHS[new Date(ms).getMonth()]}`;
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function ago(at: number, now: number) {
  const min = Math.trunc((now - at) / 60_000);
  if (at > now) {
    const ahead = Math.trunc((at - now) / 60_000);
    return ahead < 60 ? `in ${ahead}m` : ahead < 1440 ? `in ${Math.floor(ahead / 60)}h` : `in ${Math.floor(ahead / 1440)}d`;
  }
  return min < 1 ? "just now" : min < 60 ? `${min}m ago` : min < 1440 ? `${Math.floor(min / 60)}h ago` : `${Math.floor(min / 1440)}d ago`;
}
/** Local midnight, some days away. */
export function dayStart(ms: number, days = 0) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
}
export const atMinute = (day: number, minutes: number) => {
  const d = new Date(day);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(minutes / 60), minutes % 60).getTime();
};
/** The day Find opens on: today before 1 pm, tomorrow after. */
export const searchDay = (now: number) => dayStart(now, new Date(now).getHours() >= 13 ? 1 : 0);

/* ── The starting data ─────────────────────────────────────────────────── */

const MIN = 60_000;
export function seedCuro(now = Date.now()): CuroData {
  const base = { campus: "Vadodara" as const, photo: 0, morning: 540, evening: 1050, sameGender: false, days: [1, 2, 3, 4, 5], quietStart: 1320, quietEnd: 420 };
  const person = (id: string, name: string, role: Role, gender: Gender, department: string, home: string, points: number, rest: Partial<User> = {}): User => ({ ...base, id, name, role, gender, department, home, points, email: `${id}@curo.demo`, designation: "Staff", phone: `+91 00000 1${String(1040 + points)}`.slice(0, 16), ...rest });
  const users = [
    person("aarti", "Aarti Desai", "passenger", "female", "Design", "z_alkapuri", 140, { email: "rider@curo.demo", phone: "+91 00000 11204" }),
    person("priya", "Priya Sanghvi", "driver", "female", "Computer Science", "z_gotri", 450, { email: "driver@curo.demo", phone: "+91 00000 11347" }),
    person("rohan", "Rohan Mistry", "driver", "male", "Mechanical Engineering", "z_subhanpura", 600),
    person("sana", "Sana Qureshi", "both", "female", "Pharmacy", "z_fatehgunj", 320),
    person("vikram", "Vikram Nair", "driver", "male", "Business", "z_sayajigunj", 250),
    person("kabir", "Kabir Solanki", "driver", "male", "Administration", "z_subhanpura", 100),
    person("leela", "Leela Menon", "passenger", "female", "Pharmacy", "z_alkapuri", 160),
    person("harsh", "Harsh Vyas", "passenger", "male", "Business", "z_sayajigunj", 80, { designation: "Intern" }),
    person("nisha", "Nisha Rathod", "passenger", "female", "Transport Office", "z_gotri", 120, { email: "admin@curo.demo", phone: "+91 00000 11482", admin: true }),
  ];
  const vehicles: Vehicle[] = [
    { owner: "priya", model: "Maruti Swift", color: "White", plate: "GJ 00 DM 4821", category: "car", fuel: "petrol", kmPerLitre: 15 },
    { owner: "rohan", model: "Honda City", color: "Grey", plate: "GJ 00 DM 1096", category: "car", fuel: "petrol", kmPerLitre: 15 },
    { owner: "sana", model: "Honda Activa", color: "Red", plate: "GJ 00 DM 7310", category: "scooty", fuel: "petrol", kmPerLitre: 45 },
    { owner: "vikram", model: "Royal Enfield Classic", color: "Black", plate: "GJ 00 DM 2654", category: "bike", fuel: "petrol", kmPerLitre: 35 },
    { owner: "kabir", model: "Tata Nexon", color: "Blue", plate: "GJ 00 DM 9043", category: "car", fuel: "ev", kmPerLitre: 15 },
  ];

  const first = searchDay(now);
  const lines = new Map<string, Point[]>();
  const ride = (id: string, driver: string, day: number, minutes: number, area: string, direction: Direction, price: number | null, rest: Partial<Ride> = {}): Ride => {
    const [from, to] = direction === "toCampus" ? [area, CAMPUS] : [CAMPUS, area];
    const [a, b] = [baseZones.find((z) => z.id === from)!.at, baseZones.find((z) => z.id === to)!.at];
    const key = `${from}>${to}`;
    if (!lines.has(key)) lines.set(key, roadRoute(a, b));
    const start = dayStart(first, day);
    const weekday = new Date(start).getDay() % 6 > 0;
    const seats = categories[vehicles.find((v) => v.owner === driver)!.category].seats;
    const booked = rest.booked ?? 0;
    const planned = atMinute(start, minutes);
    // Opened late in the morning, the first rides would already have left. Move them on, so there is still something to book.
    const leaves = day === 0 && planned < now + 40 * MIN ? Math.ceil((now + (40 + (minutes % 60) / 2) * MIN) / (5 * MIN)) * 5 * MIN : planned;
    return { id, driver, direction, leaves, from, to, seats, booked, km: tripKm(a, b), status: booked >= seats ? "full" : "open", sameGender: false, recurring: weekday, price, line: lines.get(key)!, ...rest };
  };
  const done = { status: "completed" as const, recurring: false };
  const rides = [
    ride("r_priya_am", "priya", 0, 510, "z_gotri", "toCampus", 65, { notes: "AC car. Leaving on time.", recurring: false }),
    ride("r_priya_pm", "priya", 0, 1050, "z_gotri", "fromCampus", 65, { booked: 1, recurring: false }),
    ride("r_priya_am2", "priya", 1, 510, "z_gotri", "toCampus", 65, { recurring: false }),
    ...[0, 1, 2, 3, 4].flatMap((d) => [
      ride(`r_rohan_am${d}`, "rohan", d, 525, "z_subhanpura", "toCampus", 60, { booked: d === 0 ? 2 : 0, notes: "Two bags fit in the boot." }),
      ride(`r_rohan_pm${d}`, "rohan", d, 1065, "z_subhanpura", "fromCampus", 60, { booked: d === 0 ? 1 : 0 }),
      ride(`r_sana_am${d}`, "sana", d, 545, "z_fatehgunj", "toCampus", null, { sameGender: true }),
      ride(`r_sana_pm${d}`, "sana", d, 1035, "z_fatehgunj", "fromCampus", null, { sameGender: true }),
      ride(`r_vikram_am${d}`, "vikram", d, 470, "z_sayajigunj", "toCampus", 30, { notes: "Spare helmet included." }),
      ride(`r_vikram_pm${d}`, "vikram", d, 1080, "z_sayajigunj", "fromCampus", 30),
    ]),
    ride("r_old1", "rohan", -2, 525, "z_subhanpura", "toCampus", 60, { ...done, booked: 2 }),
    ride("r_old2", "priya", -3, 510, "z_gotri", "toCampus", 65, { ...done, booked: 3 }),
    ride("r_old3", "priya", -5, 1050, "z_gotri", "fromCampus", 65, { ...done, booked: 1 }),
    ride("r_old4", "sana", -6, 545, "z_fatehgunj", "toCampus", null, { ...done, booked: 1, sameGender: true }),
    ride("r_old5", "vikram", -7, 470, "z_sayajigunj", "toCampus", 30, { ...done, booked: 1 }),
    ride("r_old6", "priya", -8, 510, "z_gotri", "toCampus", 65, { status: "cancelled", recurring: false }),
  ];
  const leaves = (id: string) => rides.find((r) => r.id === id)!.leaves;
  const booking = (id: string, rideId: string, passenger: string, status: BookingStatus, hoursAgo: number, rest: Partial<Booking> = {}): Booking => ({ id, ride: rideId, passenger, pickup: users.find((u) => u.id === passenger)!.home!, asked: now - hoursAgo * 60 * MIN, status, price: rides.find((r) => r.id === rideId)!.price ?? 0, ...rest });
  const bookings = [
    booking("b1", "r_priya_am", "leela", "pending", 0.4, { note: "I'll be near the Orchid Mall gate by 8:25." }),
    booking("b2", "r_priya_pm", "harsh", "accepted", 5),
    booking("b3", "r_rohan_pm0", "aarti", "accepted", 6),
    booking("b4", "r_rohan_am0", "harsh", "accepted", 9),
    booking("b5", "r_rohan_am0", "leela", "accepted", 20),
    booking("b6", "r_old1", "aarti", "completed", 70),
    booking("b7", "r_old1", "harsh", "completed", 70),
    booking("b8", "r_old2", "aarti", "completed", 100),
    booking("b9", "r_old2", "leela", "completed", 100),
    booking("b10", "r_old2", "harsh", "completed", 101),
    booking("b11", "r_old3", "leela", "completed", 140),
    booking("b12", "r_old4", "aarti", "completed", 170),
    booking("b13", "r_old5", "aarti", "declined", 190),
    booking("b14", "r_old5", "harsh", "completed", 191),
  ];
  const rating = (id: string, rideId: string, from: string, stars: number, comment?: string): Rating => ({ id, ride: rideId, from, to: rides.find((r) => r.id === rideId)!.driver, stars, comment, at: leaves(rideId) + 3 * 60 * MIN });
  const notice = (id: string, user: string, kind: NoticeKind, title: string, body: string, hoursAgo: number, rest: Partial<Notice> = {}): Notice => ({ id, user, kind, title, body, at: now - hoursAgo * 60 * MIN, read: true, ...rest });
  const message = (id: string, from: string, text: string, minutesAgo: number): Message => ({ id, from, text, at: now - minutesAgo * MIN });
  return {
    users,
    vehicles,
    zones: [...baseZones],
    rides,
    bookings,
    ratings: [
      rating("t1", "r_old2", "aarti", 5, "Punctual and a very smooth drive."),
      rating("t2", "r_old2", "leela", 5),
      rating("t3", "r_old2", "harsh", 4, "Good conversation. Reached ten minutes early."),
      rating("t4", "r_old3", "leela", 5, "Waited for me when my class ran late."),
      rating("t5", "r_old1", "harsh", 4, "Comfortable car, on time."),
      rating("t6", "r_old4", "aarti", 5, "Careful rider, had a spare helmet."),
    ],
    strikes: [
      { user: "harsh", at: now - 9 * 1440 * MIN, points: 1 },
      { user: "kabir", at: now - 6 * 1440 * MIN, points: RULES.strikesToSuspend },
    ],
    reports: [],
    alerts: [],
    notices: [
      notice("n1", "aarti", "ratingRequest", "How was your trip?", "Rate Rohan from My rides, so other staff know what to expect.", 44, { ride: "r_old1" }),
      notice("n2", "aarti", "rideConfirmed", "Booking confirmed", "Rohan Mistry accepted your request. Be at your pickup zone 5 mins early.", 5.5, { ride: "r_rohan_pm0", read: false }),
      notice("n3", "aarti", "broadcast", "Campus gate change", "Gate 2 is closed this week. Drivers will use the main gate.", 26),
      notice("n4", "priya", "newJoinRequest", "New ride request", "Leela Menon wants a seat on your morning ride.", 0.4, { ride: "r_priya_am", read: false }),
      notice("n5", "priya", "rideCreated", "Ride created", `Your ride for ${dateText(leaves("r_priya_am"))} at ${timeText(leaves("r_priya_am"))}: Gotri → RU Campus (Waghodia Rd).`, 22, { ride: "r_priya_am" }),
      notice("n6", "priya", "broadcast", "Campus gate change", "Gate 2 is closed this week. Drivers will use the main gate.", 26),
    ],
    chats: {
      r_rohan_pm0: [message("m1", "rohan", "I'll be at the main gate, grey City.", 300), message("m2", "aarti", "Great, see you there.", 292)],
      r_priya_pm: [message("m3", "harsh", "Can you drop me at Sayajigunj circle?", 250), message("m4", "priya", "Yes, it is on the way.", 246)],
    },
  };
}
