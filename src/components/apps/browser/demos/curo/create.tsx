import { useState } from "react";
import { CAMPUS, atMinute, categories, clock, dateText, dayStart, minuteOf, rideOf, slotName, tripKm, vehicleOf, zoneOf, type Ride } from "@/lib/demos/curo";
import { clash, fairShare, isLocked, newId, priceCap, routeBetween } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { offerRide } from "./actions";
import { useApp, useData, useMe, useNow } from "./app";
import { CampusHint, PlaceField } from "./find";
import { Icon } from "./icons";
import { DatePicker, TimePicker } from "./pickers";
import { say, useUi, type Draft } from "./store";
import { C, Empty, Filled, Opener, Page, SwitchRow, TextBox, card, mix } from "./ui";

/** What the form starts with: the ride being edited, or tomorrow's morning commute. */
function startDraft(home: string | null, sameGender: boolean, now: number, ride?: Ride): Draft {
  if (ride) return { id: ride.id, day: dayStart(ride.leaves), time: minuteOf(ride.leaves), from: ride.from, to: ride.to, sameGender: ride.sameGender, paid: ride.price !== null, price: ride.price === null ? "" : String(ride.price), notes: ride.notes ?? "" };
  return { day: dayStart(now, 1), time: 510, from: home, to: CAMPUS, sameGender, paid: true, price: "", notes: "" };
}

export function CreateRide({ id }: { id?: string }) {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const ui = useUi();
  const { push, back, tab } = useApp();
  const [open, setOpen] = useState<"day" | "time" | null>(null);
  const [busy, setBusy] = useState(false);
  const ride = id ? rideOf(d, id) : undefined;
  const car = vehicleOf(d, me.id);
  const title = id ? "Edit ride" : "Offer a ride";
  if (id && (!ride || ride.driver !== me.id || isLocked(d, ride.id) || (ride.status !== "open" && ride.status !== "full")))
    return <Page back title={title}><Empty icon="lock" title="This ride can't be edited" text="A ride can be changed by its driver until a booking is accepted." action={<Filled onClick={() => tab("/rides")}>My rides</Filled>} /></Page>;
  if (!car)
    return (
      <Page back title={title}>
        <div className="flex min-h-full flex-col items-center justify-center p-6 text-center">
          <span className="rounded-full p-[18px]" style={{ background: mix(C.primary, 15), color: C.primary }}><Icon name="carOutlined" size={48} /></span>
          <p className="mt-4 text-[18px] font-extrabold">Add your vehicle to offer rides</p>
          <p className="mb-5 mt-1.5 text-[#78716c]">Passengers need to know what to look for. Add your vehicle to start offering rides.</p>
          <Filled icon="add" onClick={() => push("/onboarding/vehicle")}>Add vehicle</Filled>
        </div>
      </Page>
    );
  const f = ui.draft && ui.draft.id === id ? ui.draft : startDraft(me.home, me.gender === "female" && me.sameGender, now, ride);
  const set = (part: Partial<Draft>) => ui.set({ draft: { ...f, ...part } });
  const keepForm = () => { if (ui.draft !== f) ui.set({ draft: f }); };
  const oneCampus = (f.from === CAMPUS) !== (f.to === CAMPUS);
  const [a, b] = [zoneOf(d, f.from), zoneOf(d, f.to)];
  const distance = a && b ? tripKm(a.at, b.at) : 10;
  const cap = priceCap(car, distance);
  // Until a price is typed, the fair share is filled in
  const price = f.price || String(Math.round(fairShare(car, distance)));
  const over = f.paid && Number(price) > cap;
  const seats = categories[car.category].seats;
  const direction = f.to === CAMPUS ? "toCampus" : "fromCampus";
  const valid = !!a && !!b && oneCampus && (!f.paid || (/^\d+$/.test(price) && !over));
  const leaves = atMinute(f.day, f.time);
  const save = () => {
    if (leaves < now) return say("That time has already passed. Pick a later one.", true);
    if (clash(d, me.id, direction, leaves, now, id)) return say(`You already have an active ${slotName[direction]} ride for ${dateText(leaves)}. Delete it in "My rides" before offering another.`, true);
    setBusy(true);
    const booked = ride?.booked ?? 0;
    offerRide({ id: id ?? newId("r"), driver: me.id, direction, leaves, from: f.from!, to: f.to!, seats, booked, km: distance, status: booked >= seats ? "full" : "open", sameGender: f.sameGender, recurring: ride?.recurring ?? false, notes: f.notes.trim() || undefined, price: f.paid ? Number(price) : null, line: routeBetween(d, f.from!, f.to!) }, !id);
    ui.set({ draft: null });
    say(id ? "Your ride details were updated." : "Your ride is live and visible to RU staff searching this route.");
    if (id) back();
    else tab("/home");
  };
  const block = cn(card, "p-4");
  return (
    <Page back title={title} onBack={() => { ui.set({ draft: null }); back(); }}>
      <div className="space-y-3 p-4" onClickCapture={keepForm}>
        <section className={cn(block, "flex gap-3")}>
          <div className="min-w-0 flex-1"><Opener label="Date" icon="calendar" value={dateText(f.day)} behind="#fff" onClick={() => setOpen("day")} /></div>
          <div className="min-w-0 flex-1"><Opener label="Departure" icon="schedule" value={clock(f.time)} behind="#fff" onClick={() => setOpen("time")} /></div>
        </section>
        <section className={block}>
          <PlaceField label="From" icon="origin" value={f.from} behind="#fff" pick="ride-from" onChange={(from) => set({ from, price: "" })} />
          <div className="mt-3"><PlaceField label="To" icon="place" value={f.to} behind="#fff" pick="ride-to" onChange={(to) => set({ to, price: "" })} /></div>
          <CampusHint />
        </section>
        <section className={block}>
          <p className="flex items-center gap-1.5"><span className="flex-1">Seats available</span><Icon name="seatOutlined" size={18} color={C.primary} /><b>{seats}</b></p>
          <p className="mt-1 text-[12px] text-[#78716c]">Set automatically from your vehicle type.</p>
          <div className="-mx-4 mt-3 border-t border-[#f1e5c0] pt-1"><SwitchRow on={f.sameGender} onChange={(sameGender) => set({ sameGender })} title="Same-gender only" sub="Restricts this ride to passengers of your gender." /></div>
          <div className="mt-3"><TextBox label="Notes (optional)" hint="AC car. No luggage. Quick pickups only." lines={2} value={f.notes} onChange={(notes) => set({ notes })} behind="#fff" /></div>
        </section>
        <section className={block}>
          <h2 className="font-bold">Charges</h2>
          <p className="mt-1 text-[12px] text-[#78716c]">You decide whether passengers pay anything. Turn this off to offer the ride for free.</p>
          <div className="-mx-4 my-2"><SwitchRow on={f.paid} onChange={(paid) => set({ paid })} title="Charge passengers" sub={f.paid ? "Set the amount each passenger pays per seat." : "This ride will show as a free offering."} /></div>
          {f.paid && <TextBox label="Cost per seat" before="₹" numeric value={price} onChange={(v) => set({ price: v.replace(/\D/g, "") || "0" })} behind="#fff" help={`Fair fuel share. Max allowed: ₹${cap} per seat.`} bad={over ? `Above the ₹${cap} fair-share cap.` : null} />}
        </section>
        <Filled className="!mt-4" disabled={!valid} busy={busy} onClick={save}>{id ? "Save changes" : "Create ride"}</Filled>
      </div>
      {open === "day" && <DatePicker value={f.day} first={dayStart(now)} last={dayStart(now, 60)} onPick={(day) => set({ day })} onClose={() => setOpen(null)} />}
      {open === "time" && <TimePicker value={f.time} onPick={(time) => set({ time })} onClose={() => setOpen(null)} />}
    </Page>
  );
}
