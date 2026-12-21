/** Curo demo: the rules the app follows for matching, seats, cancelling, prices and points. Each takes the data and returns new data. */
import { CAMPUS, RULES, canDrive, categories, firstName, isPlayed, rideOf, slotName, userOf, vehicleOf, zoneOf, type Booking, type CuroData, type Direction, type Notice, type Pin, type Ride, type User, type Vehicle } from "./curo.ts";
import { along, km, offLine, partAt, roadRoute, type Point } from "./curo-map.ts";

const MIN = 60_000;
let count = 1;
export const newId = (kind: string) => `${kind}_${count++}`;

/** Adds a notification, or refreshes the one with the same id, so a busy chat stays one entry. */
export function notify(d: CuroData, n: Omit<Notice, "id" | "read"> & { id?: string }): CuroData {
  const made: Notice = { ...n, id: n.id ?? newId("n"), read: false };
  return { ...d, notices: [...d.notices.filter((x) => x.id !== made.id), made] };
}
export const isActive = (b: Booking) => b.status === "pending" || b.status === "accepted";
export const canBook = (r: Ride) => r.status === "open" && r.booked < r.seats;
export const priceOf = (r: Ride) => r.price ?? 0;

export function strikesOf(d: CuroData, user: string, now: number) {
  return d.strikes.filter((s) => s.user === user && s.at > now - RULES.strikeDays * 1440 * MIN).reduce((sum, s) => sum + s.points, 0);
}
export const isSuspended = (d: CuroData, user: string, now: number) => strikesOf(d, user, now) >= RULES.strikesToSuspend;

/* ── Matching ──────────────────────────────────────────────────────────── */

export interface Query {
  /** Local midnight of the day */
  day: number;
  direction: Direction;
  /** The end that is not the campus */
  zone: string;
  /** Minutes after midnight, or null for any time */
  time: number | null;
  sameGender: boolean;
}
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** Open rides going the right way that day, leaving up to an hour after the time asked for, whose road passes within 2 km. Earliest first. */
export function findRides(d: CuroData, q: Query, me: User): Ride[] {
  const spot = zoneOf(d, q.zone);
  if (!spot) return [];
  return d.rides
    .filter((r) => {
      if (r.direction !== q.direction || !canBook(r) || !sameDay(r.leaves, q.day)) return false;
      if ((q.sameGender || r.sameGender) && userOf(d, r.driver)?.gender !== me.gender) return false;
      if (q.time !== null) {
        const wait = new Date(r.leaves).getHours() * 60 + new Date(r.leaves).getMinutes() - q.time;
        if (wait < 0 || wait > RULES.searchMinutes) return false;
      }
      return offLine(r.line, spot.at) <= RULES.corridorKm;
    })
    .sort((a, b) => a.leaves - b.leaves);
}

/* ── Prices ────────────────────────────────────────────────────────────── */

/** A fair share of the fuel for one passenger: the trip's fuel split between the people in the car. */
export function fairShare(v: Vehicle, distance: number, booked = 0) {
  const people = Math.max(2, Math.min(categories[v.category].seats + 1, booked + 2));
  const litre = v.fuel === "diesel" ? RULES.diesel : v.fuel === "cng" ? RULES.petrol * 0.6 : RULES.petrol;
  return (v.fuel === "ev" ? distance * RULES.evPerKm : (distance / v.kmPerLitre) * litre) / people;
}
/** Nobody may charge more than one and a half times the fair share. */
export const priceCap = (v: Vehicle, distance: number) => Math.ceil(fairShare(v, distance) * RULES.priceCap);

/* ── Booking ───────────────────────────────────────────────────────────── */

/** Minutes until this passenger may ask for another seat, or 0. */
export function waitLeft(d: CuroData, passenger: string, now: number) {
  const last = Math.max(0, ...d.bookings.filter((b) => b.passenger === passenger).map((b) => b.asked));
  return Math.max(0, RULES.reapplyMinutes - (now - last) / MIN);
}

export type Outcome = { data: CuroData; booking?: string } | { problem: string };
export function requestSeat(d: CuroData, ask: { ride: string; passenger: string; pickup: string; pin?: Pin; note?: string }, now: number): Outcome {
  const ride = rideOf(d, ask.ride);
  if (!ride) return { problem: "Ride not found" };
  const open = d.bookings.find((b) => b.ride === ride.id && b.passenger === ask.passenger && isActive(b));
  // Asking for the same ride again changes nothing
  if (open) return { data: d, booking: open.id };
  if (!canBook(ride)) return { problem: "Ride is already full" };
  const wait = waitLeft(d, ask.passenger, now);
  if (wait > 0) return { problem: `Please wait ~${Math.ceil(wait)} min before requesting another ride.` };
  const passenger = userOf(d, ask.passenger);
  const zone = zoneOf(d, ask.pickup);
  const pin = ask.pin ?? (zone?.owner ? { at: zone.at, name: zone.name } : undefined);
  const id = newId("b");
  const note = ask.note?.trim() || undefined;
  let next: CuroData = { ...d, bookings: [...d.bookings, { id, ride: ride.id, passenger: ask.passenger, pickup: ask.pickup, asked: now, status: "pending", price: priceOf(ride), pin, note }] };
  next = notify(next, { user: ride.driver, kind: "newJoinRequest", title: "New ride request", body: `${passenger?.name ?? "A colleague"} wants a seat on your ${slotName[ride.direction]} ride.`, at: now, ride: ride.id });
  next = notify(next, { user: ask.passenger, kind: "rideReminder", title: "Request sent", body: `Your seat request to ${userOf(d, ride.driver)?.name ?? "the driver"} was sent. We'll notify you when they respond.`, at: now, ride: ride.id });
  return { data: next, booking: id };
}

const setBooking = (d: CuroData, id: string, change: Partial<Booking>) => ({ ...d, bookings: d.bookings.map((b) => (b.id === id ? { ...b, ...change } : b)) });
const setRide = (d: CuroData, id: string, change: Partial<Ride>) => ({ ...d, rides: d.rides.map((r) => (r.id === id ? { ...r, ...change } : r)) });

/** GUARANTEE: accepting never gives away more seats than the ride has. */
export function accept(d: CuroData, id: string, now: number): Outcome {
  const b = d.bookings.find((x) => x.id === id);
  const ride = b && rideOf(d, b.ride);
  if (!b || !ride || b.status !== "pending") return { problem: "Booking not found" };
  if (ride.booked >= ride.seats) return { problem: "Ride is already full" };
  const booked = ride.booked + 1;
  let next: CuroData = setRide(setBooking(d, id, { status: "accepted" }), ride.id, { booked, status: ride.status === "inProgress" ? "inProgress" : booked >= ride.seats ? "full" : "open" });
  next = notify(next, { user: b.passenger, kind: "rideConfirmed", title: "Booking confirmed", body: `${userOf(d, ride.driver)?.name ?? "Your driver"} accepted your request. Be at your pickup zone 5 mins early.`, at: now, ride: ride.id });
  return { data: next };
}
export function decline(d: CuroData, id: string, now: number): CuroData {
  const b = d.bookings.find((x) => x.id === id);
  if (b?.status !== "pending") return d;
  return notify(setBooking(d, id, { status: "declined" }), { user: b.passenger, kind: "rideCancelled", title: "Request declined", body: "The driver couldn't take you on this trip. Try another ride from the same area.", at: now, ride: b.ride });
}
export const canCancel = (b: Booking, now: number) => isActive(b) && now - b.asked < RULES.cancelMinutes * MIN;
/** A passenger gives up a seat. Doing it less than two hours before the ride adds a strike. */
export function cancelBooking(d: CuroData, id: string, now: number): CuroData {
  const b = d.bookings.find((x) => x.id === id);
  if (!b || !canCancel(b, now)) return d;
  let next: CuroData = setBooking(d, id, { status: "cancelled" });
  const ride = rideOf(d, b.ride);
  if (!ride) return next;
  if (b.status === "accepted") next = setRide(next, ride.id, { booked: Math.max(0, ride.booked - 1), status: ride.status === "full" ? "open" : ride.status });
  if (ride.leaves - now < RULES.freeCancelHours * 60 * MIN) next = { ...next, strikes: [...next.strikes, { user: b.passenger, at: now, points: 1 }] };
  return notify(next, { user: ride.driver, kind: "rideCancelled", title: "Booking cancelled", body: `${userOf(d, b.passenger)?.name ?? "A passenger"} cancelled their seat request.`, at: now, ride: ride.id });
}

/* ── Offering rides ────────────────────────────────────────────────────── */

export const isLocked = (d: CuroData, ride: string) => d.bookings.some((b) => b.ride === ride && b.status === "accepted");
const isLive = (r: Ride) => r.status === "open" || r.status === "full" || r.status === "inProgress";
/** One live ride each way a day. Returns the ride already there, if any. */
export const clash = (d: CuroData, driver: string, direction: Direction, leaves: number, now: number, except?: string) =>
  d.rides.find((r) => r.driver === driver && r.id !== except && isLive(r) && r.leaves > now - 60 * MIN && r.direction === direction && sameDay(r.leaves, leaves));

export function saveRide(d: CuroData, ride: Ride): CuroData {
  return { ...d, rides: d.rides.some((r) => r.id === ride.id) ? d.rides.map((r) => (r.id === ride.id ? ride : r)) : [...d.rides, ride] };
}
export const routeBetween = (d: CuroData, from: string, to: string) => roadRoute(zoneOf(d, from)!.at, zoneOf(d, to)!.at);

/** Takes a ride off the list and tells everyone who was on it. */
export function removeRide(d: CuroData, id: string, now: number): CuroData {
  const ride = rideOf(d, id);
  if (!ride) return d;
  let next = d;
  for (const b of d.bookings.filter((x) => x.ride === id && isActive(x)))
    next = notify(setBooking(next, b.id, { status: "cancelled" }), { user: b.passenger, kind: "rideCancelled", title: "Ride cancelled", body: `The driver removed the ${slotName[ride.direction]} ride you booked. Find another from the same area.`, at: now });
  return { ...next, rides: next.rides.filter((r) => r.id !== id) };
}

/* ── The trip ──────────────────────────────────────────────────────────── */

/** How long the demo takes to drive any route. */
export const DRIVE_MS = 90_000;
const aboard = (d: CuroData, ride: string) => d.bookings.filter((b) => b.ride === ride && b.status === "accepted");
const tellAll = (d: CuroData, ride: string, kind: Notice["kind"], title: string, body: string, at: number) => aboard(d, ride).reduce((next, b) => notify(next, { user: b.passenger, kind, title, body, at, ride }), d);

export function startTrip(d: CuroData, id: string, now: number): CuroData {
  const ride = rideOf(d, id);
  if (!ride || (ride.status !== "open" && ride.status !== "full")) return d;
  const name = userOf(d, ride.driver)?.name ?? "Your driver";
  return tellAll(setRide(d, id, { status: "inProgress", startedAt: now }), id, "driverDeparted", "Driver is on the way", `${name} has started the trip`, now);
}
export function runLate(d: CuroData, id: string, now: number): CuroData {
  const ride = rideOf(d, id);
  if (!ride || ride.late) return d;
  return tellAll(setRide(d, id, { late: true }), id, "estimatedArrival", "Driver running late", `${userOf(d, ride.driver)?.name ?? "Your driver"} is delayed by a few minutes`, now);
}
/** The driver calls off a trip. Passengers keep no seat on it. */
export function cancelTrip(d: CuroData, id: string, now: number): CuroData {
  const ride = rideOf(d, id);
  if (!ride || !isLive(ride)) return d;
  const next = tellAll(setRide(d, id, { status: "cancelled" }), id, "rideCancelled", "Ride cancelled", "The driver cancelled the trip", now);
  return { ...next, bookings: next.bookings.map((b) => (b.ride === id && isActive(b) ? { ...b, status: "cancelled" } : b)) };
}
/** GUARANTEE: a trip ends once. Everyone aboard earns points, waiting requests lapse, and passengers are asked to rate. */
export function finishTrip(d: CuroData, id: string, now: number): CuroData {
  const ride = rideOf(d, id);
  if (!ride || ride.status !== "inProgress") return d;
  const riders = aboard(d, id).map((b) => b.passenger);
  const name = firstName(userOf(d, ride.driver)?.name ?? "your driver");
  const next = tellAll(d, id, "ratingRequest", "How was your trip?", `Rate ${name} from My rides, so other staff know what to expect.`, now);
  return {
    ...next,
    rides: next.rides.map((r) => (r.id === id ? { ...r, status: "completed" } : r)),
    users: next.users.map((u) => (riders.includes(u.id) ? { ...u, points: u.points + RULES.passengerPoints } : u.id === ride.driver && riders.length ? { ...u, points: u.points + RULES.driverPoints } : u)),
    bookings: next.bookings.map((b) => (b.ride !== id ? b : b.status === "accepted" ? { ...b, status: "completed" } : b.status === "pending" ? { ...b, status: "declined" } : b)),
  };
}
export const tripPart = (r: Ride, now: number) => (r.status === "completed" ? 1 : r.startedAt ? Math.max(0, Math.min(1, (now - r.startedAt) / DRIVE_MS)) : 0);

/* ── People on the map ─────────────────────────────────────────────────── */

/** Where this person's phone says they are: a short walk from home. */
export function deviceSpot(d: CuroData, u: User): Point {
  const at = (zoneOf(d, u.home) ?? zoneOf(d, CAMPUS)!).at;
  return [at[0] + 0.0016, at[1] - 0.0012];
}
export interface DriverSpot {
  driver: string;
  at: Point;
  speed: number;
  ride?: string;
}
const rounds: Record<string, [string, string]> = { rohan: ["z_sayajigunj", "z_gotri"], vikram: ["z_akota", "z_sayajigunj"], sana: ["z_fatehgunj", "z_karelibaug"] };
const roundLines = new Map<string, Point[]>();
/** Every driver sharing a location. Some drive up and down a road near home, the rest are parked. */
export function driverSpots(d: CuroData, now: number, except?: string): DriverSpot[] {
  return d.users.filter((u) => canDrive(u.role) && vehicleOf(d, u.id) && u.id !== except).map((u) => {
    const live = d.rides.find((r) => r.driver === u.id && r.status === "inProgress");
    if (live) return { driver: u.id, at: along(live.line, tripPart(live, now)), speed: 34, ride: live.id };
    const next = d.rides.filter((r) => r.driver === u.id && canBook(r) && r.leaves > now).sort((a, b) => a.leaves - b.leaves)[0]?.id;
    const ends = rounds[u.id];
    if (!ends) return { driver: u.id, at: deviceSpot(d, u), speed: 0, ride: next };
    if (!roundLines.has(u.id)) roundLines.set(u.id, roadRoute(zoneOf(d, ends[0])!.at, zoneOf(d, ends[1])!.at));
    // There and back every eight minutes
    const lap = (now / (8 * MIN)) % 1;
    return { driver: u.id, at: along(roundLines.get(u.id)!, lap < 0.5 ? lap * 2 : 2 - lap * 2), speed: 22 + (u.name.length % 5) * 3, ride: next };
  });
}
export const nearby = (spots: DriverSpot[], me: Point) => spots.filter((s) => km(s.at, me) <= RULES.nearbyKm).sort((a, b) => km(a.at, me) - km(b.at, me));
/** Minutes to go at the car's speed, worded like the app. */
export function etaText(from: Point, to: Point, speed: number) {
  const minutes = (km(from, to) / (speed < 5 ? 25 : speed)) * 60;
  return minutes < 1 ? "Arriving" : minutes < 60 ? `ETA ${Math.round(minutes)} min` : `ETA ${(minutes / 60).toFixed(1)} hr`;
}
/** Where a passenger is during the trip: waiting at the pickup until the car reaches them, then in it. */
export function passengerSpot(d: CuroData, b: Booking, r: Ride, now: number): Point {
  const wait = b.pin?.at ?? zoneOf(d, r.direction === "toCampus" ? b.pickup : CAMPUS)?.at ?? r.line[0];
  return r.status === "inProgress" && tripPart(r, now) > partAt(r.line, wait) ? along(r.line, tripPart(r, now)) : wait;
}

/* ── Chat and ratings ──────────────────────────────────────────────────── */

export const directThread = (a: string, b: string) => `dm_${[a, b].sort().join("_")}`;
export const tripPeople = (d: CuroData, ride: string) => [rideOf(d, ride)?.driver, ...aboard(d, ride).map((b) => b.passenger)].filter((x): x is string => !!x);
export function sendMessage(d: CuroData, thread: string, from: string, to: string[], text: string, now: number): CuroData {
  const clean = text.trim();
  if (!clean) return d;
  let next: CuroData = { ...d, chats: { ...d.chats, [thread]: [...(d.chats[thread] ?? []), { id: newId("m"), from, text: clean, at: now }] } };
  const direct = thread.startsWith("dm_");
  for (const user of to.filter((u) => u !== from))
    next = notify(next, { id: `n_chat_${thread}_${user}`, user, kind: "chatMessage", title: `Message from ${firstName(userOf(d, from)?.name ?? "RU staff")}`, body: clean.length <= 90 ? clean : `${clean.slice(0, 90)}…`, at: now, ...(direct ? { peer: from } : { ride: thread }) });
  return next;
}
/** Someone in the chat who isn't a demo login, so can answer by themselves. */
export const talker = (people: string[], me: string) => people.find((p) => p !== me && !isPlayed(p));

export const ratingOf = (d: CuroData, driver: string) => {
  const list = d.ratings.filter((r) => r.to === driver).sort((a, b) => b.at - a.at);
  return list.length ? { list, count: list.length, average: list.reduce((s, r) => s + r.stars, 0) / list.length } : null;
};
export const hasRated = (d: CuroData, ride: string, from: string) => d.ratings.some((r) => r.ride === ride && r.from === from);
export function rate(d: CuroData, ride: string, from: string, stars: number, comment: string, now: number): CuroData {
  const to = rideOf(d, ride)?.driver;
  if (!to || hasRated(d, ride, from) || stars < 1 || stars > 5) return d;
  return { ...d, ratings: [...d.ratings, { id: newId("t"), ride, from, to, stars, comment: comment.trim() || undefined, at: now }] };
}

/** What the points mean for the planet, counted the way the app counts it. */
export function green(points: number) {
  const trips = Math.round(points / RULES.passengerPoints);
  const co2 = trips * 2;
  return { trips, co2, litres: co2 / RULES.co2PerLitre, trees: co2 * RULES.treesPerKg };
}

/* ── Transport office ──────────────────────────────────────────────────── */

/** What the Admin dashboard counts. */
export function overview(d: CuroData, now: number) {
  const homes = new Map<string, number>();
  for (const u of d.users) if (u.home) homes.set(u.home, (homes.get(u.home) ?? 0) + 1);
  return {
    active: d.rides.filter((r) => r.status === "open" || r.status === "inProgress").length,
    completed: d.bookings.filter((b) => b.status === "completed").length,
    cancelled: d.bookings.filter((b) => b.status === "cancelled" || b.status === "noShow").length,
    suspended: d.users.filter((u) => isSuspended(d, u.id, now)).length,
    demand: [...homes].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([zone, staff]) => ({ zone, staff })),
  };
}
/** GUARANTEE: everyone gets exactly one unread copy of the announcement. A blank one is not sent. */
export function broadcast(d: CuroData, text: string, now: number): CuroData {
  const body = text.trim();
  if (!body) return d;
  return d.users.reduce((next, u) => notify(next, { user: u.id, kind: "broadcast", title: "Announcement from Transport", body, at: now }), d);
}
