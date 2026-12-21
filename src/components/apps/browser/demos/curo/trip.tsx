import { useEffect, useState } from "react";
import { dateText, firstName, isPlayed, plural, rideOf, timeText, userOf, vehicleOf, type Ride } from "@/lib/demos/curo";
import { cancelTrip, driverSpots, etaText, hasRated, passengerSpot, runLate, tripPart } from "@/lib/demos/curo-rules";
import { lineLength, type Camera } from "@/lib/demos/curo-map";
import { cn } from "@/lib/cn";
import { useSize } from "@/lib/useSize";
import { depart } from "./actions";
import { useApp, useData, useNow } from "./app";
import { Icon, type IconName } from "./icons";
import { FlagDot, Live, PickupDot, Pin, StreetMap } from "./map";
import { RateSheet, placeOf } from "./parts";
import { change, say, useCuro } from "./store";
import { C, Dialog, Empty, Filled, Outlined, Page, Plain, Sheet, card } from "./ui";

const block = cn(card, "p-4");
const End = () => <span className="block size-4 rounded-full border-2 border-white bg-[#f59e0b]" />;
/** Someone on the trip: amber car for the driver, blue for passengers, yellow ring around yourself. */
const Person = ({ icon, color, self }: { icon: IconName; color: string; self: boolean }) => <span className="grid size-12 place-items-center rounded-full border-[3px] text-white shadow-[0_0_6px_rgba(0,0,0,0.3)]" style={{ background: color, borderColor: self ? "#ffeb3b" : "#fff" }}><Icon name={icon} size={22} /></span>;

export function RouteSheet({ ride, onClose }: { ride: Ride; onClose: () => void }) {
  const d = useData();
  const [camera, setCamera] = useState<Camera | null>(null);
  return (
    <Sheet tall label="Route map" onClose={onClose}>
      <p className="text-[17px] font-bold">{placeOf(d, ride.from)} → {placeOf(d, ride.to)}</p>
      <p className="mt-1 text-[13px] text-[#78716c]">{lineLength(ride.line).toFixed(1)} km by road. The phone app opens your maps app here. The demo shows the route on its own drawn map.</p>
      <StreetMap label="Route map" camera={camera} show={ride.line} onMove={setCamera} className="mt-3 h-[calc(100%-150px)] min-h-[160px] rounded-[16px]" lines={[{ points: ride.line, color: C.primary, wide: 5, edge: true }]}>
        {(p) => <><Pin at={p(ride.line[0])}><PickupDot /></Pin><Pin at={p(ride.line[ride.line.length - 1])}><FlagDot /></Pin></>}
      </StreetMap>
      <div className="mt-2 flex justify-end gap-1"><Plain disabled={!camera} onClick={() => setCamera(null)}>Show whole route</Plain><Plain onClick={onClose}>Close</Plain></div>
    </Sheet>
  );
}

export function Trip({ id }: { id: string }) {
  const d = useData();
  const { me, tab, back } = useApp();
  const now = useNow(1000);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [asking, setAsking] = useState(false);
  const [rating, setRating] = useState(false);
  const [box, size] = useSize<HTMLDivElement>();
  const ride = rideOf(d, id);
  const own = ride?.driver === me;
  const seat = d.bookings.find((b) => b.ride === id && b.passenger === me && (b.status === "accepted" || b.status === "completed"));
  const waiting = !!ride && !own && seat?.status === "accepted" && !isPlayed(ride.driver) && (ride.status === "open" || ride.status === "full");
  // A driver nobody is playing would never leave, so they set off a few seconds after you open the trip
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => {
      const driver = userOf(useCuro.getState().data, rideOf(useCuro.getState().data, id)!.driver)!;
      depart(id);
      say(`${driver.name} has started the trip.`);
    }, 6000);
    return () => clearTimeout(t);
  }, [waiting, id]);
  if (!ride) return <Page back title="Live trip"><Empty icon="searchOff" title="Ride not found" action={<Filled onClick={() => tab("/home")}>Home</Filled>} /></Page>;
  const driver = userOf(d, ride.driver)!;
  const aboard = d.bookings.filter((b) => b.ride === id && b.status === "accepted");
  const live = ride.status === "inProgress";
  const part = tripPart(ride, now);
  const car = driverSpots(d, now).find((x) => x.driver === driver.id);
  const end = ride.line[ride.line.length - 1];
  const minutes = Math.round((ride.leaves - now) / 60_000);
  const left = minutes < 90 ? `${minutes} min` : minutes < 1440 ? `${Math.round(minutes / 60)} hours` : plural(Math.round(minutes / 1440), "day");
  const title = live ? "Trip in progress" : ride.status === "completed" ? "Trip completed" : ride.status === "cancelled" ? "Trip cancelled" : minutes > 0 ? `Departs in ${left}` : "Ready to depart";
  const message = `I'm on a CURO ride. ${vehicleOf(d, driver.id)?.model ?? "Ride"} with ${driver.name}, ${placeOf(d, ride.from)} to ${placeOf(d, ride.to)}.`;
  const share = () => {
    // Copying is the nearest thing a web page has to the phone's share sheet
    navigator.clipboard?.writeText(message).then(() => say("Copied a message about your trip. The phone app opens the share sheet here."), () => say("The phone app opens the share sheet here. Nothing is sent in this demo."));
  };
  return (
    <Page back title="Live trip" fixed>
      <div ref={box} className="flex min-h-0 flex-1 flex-col">
        <StreetMap label={`Live map of the trip, ${placeOf(d, ride.from)} to ${placeOf(d, ride.to)}`} camera={camera} show={ride.line} onMove={setCamera} min={10} height={Math.min(260, (size?.h ?? 500) * 0.46)} className="shrink-0" lines={[{ points: ride.line, color: C.primary, wide: 5 }]}>
          {(p) => (
            <>
              <Pin at={p(ride.line[0])}><End /></Pin>
              <Pin at={p(end)}><End /></Pin>
              {ride.status !== "cancelled" && aboard.map((b, i) => { const a = p(passengerSpot(d, b, ride, now)); const c = p(live && car ? car.at : ride.line[0]); /* Beside the car rather than hidden under it */ const near = Math.hypot(a.x - c.x, a.y - c.y) < 24; return <Pin key={b.id} at={near ? { x: c.x - 30 - i * 14, y: c.y + 16 } : a} z={2}><Person icon="person" color="#448aff" self={b.passenger === me} /></Pin>; })}
              {car && ride.status !== "cancelled" && ride.status !== "completed" && <Pin at={p(live ? car.at : ride.line[0])} z={3}><Person icon="car" color={C.primary} self={own} /></Pin>}
              {live && <div className="absolute left-3 top-3 z-[4]"><Live /></div>}
              {live && car && <span className="absolute right-3 top-3 z-[4] rounded-full bg-[#f59e0b] px-2.5 py-[5px] text-[12px] font-extrabold text-[#3e2723]">{etaText(car.at, end, car.speed)}</span>}
              {camera && <button type="button" className="absolute bottom-2 right-2 z-[4] rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#4a2c0f] shadow-[0_2px_6px_rgba(0,0,0,0.25)]" onClick={() => setCamera(null)}>Show whole route</button>}
            </>
          )}
        </StreetMap>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <section className={block}>
            <p className="flex items-center gap-2 text-[16px] font-bold"><Icon name={ride.status === "completed" ? "checkCircle" : ride.status === "cancelled" ? "cancel" : "schedule"} color={ride.status === "completed" ? C.good : ride.status === "cancelled" ? C.bad : C.primary} />{title}</p>
            <p className="mt-2 text-[13px] text-[#78716c]">Scheduled: {dateText(ride.leaves)} at {timeText(ride.leaves)}{ride.late && live ? ". Running a few minutes late" : ""}</p>
            {live && <div role="progressbar" aria-label="Distance covered" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} className="mt-3 h-1 overflow-hidden rounded-full bg-[#f1e5c0]"><span className="block h-full origin-left bg-[#f59e0b] transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${part})` }} /></div>}
          </section>
          {own && ride.status !== "completed" && ride.status !== "cancelled" && (
            <section className={block}>
              <h2 className="font-bold">Trip updates</h2>
              <div className="mt-3 space-y-2">
                <Filled icon="play" disabled={live} onClick={() => { depart(id); say(aboard.length ? `${plural(aboard.length, "passenger")} will see that you are on the way.` : "Trip started."); }}>{live ? "On the way ✓" : "On my way"}</Filled>
                <Outlined icon="timer" disabled={ride.late} onClick={() => change((x) => runLate(x, id, Date.now()), "Your passengers have been told you are running late.")}>{ride.late ? "Reported late ✓" : "Running late"}</Outlined>
                <Outlined red icon="cancelOutlined" onClick={() => setAsking(true)}>Cancel trip</Outlined>
              </div>
            </section>
          )}
          {!own && ride.status !== "completed" && ride.status !== "cancelled" && (
            <section className={block}><h2 className="font-bold">Your trip</h2><p className="mt-2 text-[13px] text-[#78716c]">{live ? `${firstName(driver.name)} is driving now. Your blue marker moves with the car once you are picked up.` : "Wait at your pickup zone 5 minutes before departure. The driver will notify you when they start."}</p></section>
          )}
          {seat?.status === "completed" && !hasRated(d, id, me) && <Filled icon="star" onClick={() => setRating(true)}>Rate {firstName(driver.name)}</Filled>}
          <Outlined icon="shareLocation" onClick={share}>Share live location with a contact</Outlined>
        </div>
      </div>
      {asking && <Dialog title="Cancel trip?" onClose={() => setAsking(false)} actions={<><Plain data-first onClick={() => setAsking(false)}>Keep trip</Plain><Filled red onClick={() => { setAsking(false); change((x) => cancelTrip(x, id, Date.now()), "Trip cancelled. Your passengers have been told."); back(); }}>Cancel</Filled></>}>All confirmed passengers will be notified. Frequent cancellations can affect your driver rating.</Dialog>}
      {rating && <RateSheet ride={ride} onClose={() => setRating(false)} />}
    </Page>
  );
}
