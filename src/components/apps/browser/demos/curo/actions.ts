import { CAMPUS, demoPeople, firstName, isPlayed, rideOf, timeText, dateText, userOf, zoneOf, type CuroData, type Pin, type Ride } from "@/lib/demos/curo";
import { DRIVE_MS, accept, canBook, finishTrip, isActive, newId, notify, requestSeat, saveRide, sendMessage, startTrip, talker } from "@/lib/demos/curo-rules";
import type { Point } from "@/lib/demos/curo-map";
import { placeName } from "@/lib/demos/curo-map";
import { change, say, useCuro, useUi } from "./store";

const data = () => useCuro.getState().data;
/** The signed-in person's id. Timed answers only speak up to the person they are for. */
const here = () => demoPeople[useCuro.getState().user ?? ""];

/** Sends a seat request. Drivers who aren't a demo login answer by themselves after a moment. */
export function askForSeat(ask: { ride: string; passenger: string; pickup: string; pin?: Pin; note?: string }) {
  const out = requestSeat(data(), ask, Date.now());
  if ("problem" in out) {
    say(out.problem, true);
    return false;
  }
  change(() => out.data);
  const driver = userOf(data(), rideOf(data(), ask.ride)!.driver)!;
  if (isPlayed(driver.id)) return true;
  setTimeout(() => {
    const answer = accept(data(), out.booking!, Date.now());
    if ("problem" in answer) return;
    change(() => answer.data);
    if (here() === ask.passenger) say(`${driver.name} accepted your request. You have a seat.`);
  }, 4500);
  return true;
}

/** "On my way". The drive is played out in a minute and a half, then the trip ends by itself. */
export function depart(id: string) {
  change((d) => startTrip(d, id, Date.now()));
  const started = rideOf(data(), id)?.startedAt;
  setTimeout(() => {
    const ride = rideOf(data(), id);
    // The trip may have been cancelled, or the demo reset, since then
    if (ride?.status !== "inProgress" || ride.startedAt !== started) return;
    change((d) => finishTrip(d, id, Date.now()));
    if (here() === ride.driver) say("Trip completed. Your passengers can now rate it.");
    else if (data().bookings.some((b) => b.ride === id && b.passenger === here() && b.status === "completed")) say(`You have arrived. Rate ${firstName(userOf(data(), ride.driver)!.name)} from My rides.`);
  }, DRIVE_MS);
}

const replies = [/\b(where|reached|here|waiting)\b/i, /\b(late|delay|minutes?|mins?)\b/i, /\b(thanks?|thank you|ok|okay|great)\b/i];
const answers = ["I'm close by, look out for my vehicle near the gate.", "No problem, take your time. I can wait five minutes.", "See you soon!", "Sure, that works for me. See you at the pickup point."];
/** Posts a message. If nobody in the chat is a demo login, someone answers. */
export function post(thread: string, from: string, people: string[], text: string) {
  change((d) => sendMessage(d, thread, from, people, text, Date.now()));
  const other = talker(people, from);
  if (!other) return;
  const hit = replies.findIndex((r) => r.test(text));
  setTimeout(() => {
    if (!data().chats[thread]?.some((m) => m.text === text.trim())) return;
    change((d) => sendMessage(d, thread, other, people, answers[hit < 0 ? 3 : hit], Date.now()));
  }, 2200);
}

export function offerRide(ride: Ride, isNew: boolean) {
  change((d) => {
    const next = saveRide(d, ride);
    const name = (id: string) => zoneOf(d, id)?.name ?? "";
    const trip = `${name(ride.from)} → ${name(ride.to)}`;
    const told = notify(next, { user: ride.driver, kind: "rideCreated", title: isNew ? "Ride created" : "Ride updated", body: `Your ride for ${dateText(ride.leaves)} at ${timeText(ride.leaves)}: ${trip}.`, at: Date.now(), ride: ride.id });
    // Anyone waiting for an answer hears about the change
    return isNew ? told : d.bookings.filter((b) => b.ride === ride.id && isActive(b)).reduce((all, b) => notify(all, { user: b.passenger, kind: "rideReminder", title: "Ride updated", body: `A ride you requested was updated: ${trip} at ${timeText(ride.leaves)}`, at: Date.now(), ride: ride.id }), told);
  });
  if (!isNew) return;
  // A colleague spots the new ride, so there is a request to answer
  setTimeout(() => {
    const now = rideOf(data(), ride.id);
    if (!now || !canBook(now)) return;
    const driver = userOf(data(), ride.driver)!;
    const who = data().users.find((u) => ["leela", "harsh"].includes(u.id) && (!now.sameGender || u.gender === driver.gender) && !data().bookings.some((b) => b.ride === ride.id && b.passenger === u.id && isActive(b)));
    if (!who) return;
    const out = requestSeat(data(), { ride: ride.id, passenger: who.id, pickup: who.home! }, Date.now());
    if ("problem" in out) return;
    change(() => out.data);
    if (here() === ride.driver) say(`${who.name} asked for a seat on your new ride.`);
  }, 8000);
}

/** Keeps the spot chosen on the map and puts it where it was asked for. */
export function placePin(me: string, at: Point) {
  const pick = useUi.getState().pick;
  if (!pick) return;
  const name = placeName(at);
  const ui = useUi.getState();
  if (pick.for === "booking") return ui.set({ pick: null, pickup: ui.pickup && { ...ui.pickup, pin: { at, name } } });
  const id = pick.for === "home" ? `gps_home_${me}` : newId("gps");
  change((d) => {
    const inUse = (z: string) => d.rides.some((r) => r.from === z || r.to === z) || d.bookings.some((b) => b.pickup === z) || d.users.some((u) => u.home === z);
    return { ...d, zones: [...d.zones.filter((z) => z.id !== id && (z.owner !== me || inUse(z.id))), { id, name: pick.for === "home" ? `Home: ${name}` : `Pinned: ${name}`, at, owner: me }], users: pick.for === "home" ? d.users.map((u) => (u.id === me ? { ...u, home: id } : u)) : d.users };
  });
  const [form, end] = pick.for.split("-");
  const ends = end === "from" ? { from: id, to: CAMPUS } : { from: CAMPUS, to: id };
  // A pinned spot is never the campus, so the other end becomes the campus
  if (form === "find" && ui.find) ui.set({ find: { ...ui.find, ...ends } });
  if (form === "ride" && ui.draft) ui.set({ draft: { ...ui.draft, ...ends, price: "" } });
  ui.set({ pick: null });
}
export const pendingFor = (d: CuroData, driver: string) => d.bookings.filter((b) => b.status === "pending" && rideOf(d, b.ride)?.driver === driver);
