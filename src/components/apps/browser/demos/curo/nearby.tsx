import { useRef, useState, type PointerEvent } from "react";
import { CAMPUS, RULES, canRide, categories, directionName, firstName, plural, rideOf, seatsLeft, timeText, userOf, vehicleOf, type Ride, type User } from "@/lib/demos/curo";
import { canBook, deviceSpot, driverSpots, isActive, isSuspended, nearby, type DriverSpot } from "@/lib/demos/curo-rules";
import { km, type Camera, type Point } from "@/lib/demos/curo-map";
import { cn } from "@/lib/cn";
import { useSize } from "@/lib/useSize";
import { askForSeat } from "./actions";
import { useApp, useData, useMe, useNow } from "./app";
import s from "./curo.module.css";
import { Icon } from "./icons";
import { MeDot, Pin, StreetMap } from "./map";
import { CallRow, Reviews, emojiOf, placeOf, vehicleIcon } from "./parts";
import { say } from "./store";
import { C, Filled, IconButton, Outlined, Page, Plain, RatingBadge, Refresh, Sheet, TextBox, mix } from "./ui";

const far = (a: Point, b: Point) => { const n = km(a, b); return n < 1 ? `${Math.round(n * 1000)} m` : `${n.toFixed(1)} km`; };

/** A round badge with a tail whose tip marks the exact place. */
const VehiclePin = ({ emoji, color }: { emoji: string; color: string }) => (
  <span className="relative block h-[58px] w-[46px]">
    <svg viewBox="0 0 46 58" className="absolute inset-0" aria-hidden="true"><path d="M16 42L23 55L30 42" fill="#fff" stroke={color} strokeWidth="3" strokeLinejoin="round" /></svg>
    <span className="absolute inset-x-0 top-0 grid size-[46px] place-items-center rounded-full border-[3px] bg-white text-[24px] leading-none shadow-[0_3px_8px_rgba(0,0,0,0.2)]" style={{ borderColor: color }}>{emoji}</span>
  </span>
);

function NoteSheet({ driver, onSend, onClose }: { driver: User; onSend: (note: string) => void; onClose: () => void }) {
  const [note, setNote] = useState("");
  return (
    <Sheet label={`Apply for ${firstName(driver.name)}'s ride`} onClose={onClose}>
      <p className="text-[17px] font-bold">Apply for {firstName(driver.name)}&apos;s ride</p>
      <p className="mt-1 text-[13px] text-[#78716c]">Add a note (optional), e.g. where exactly you&apos;ll be waiting.</p>
      <div className="mt-4"><TextBox first label="Note for the driver" hint="I'll be near the Orchid Mall gate by 8:25." lines={3} max={200} value={note} onChange={setNote} behind="#fff" /></div>
      <Filled icon="send" className="mt-4" onClick={() => onSend(note)}>Send request</Filled>
      <Plain className="mt-2 w-full" onClick={onClose}>Cancel</Plain>
    </Sheet>
  );
}

/** What you can do about a driver's ride: apply, see your request, or open it. */
function Apply({ ride, driver, onClose }: { ride: Ride; driver: User; onClose: () => void }) {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const { push } = useApp();
  const [writing, setWriting] = useState(false);
  const view = <Outlined icon="info" onClick={() => { onClose(); push(`/rides/${ride.id}`); }}>View ride details</Outlined>;
  const mine = d.bookings.find((b) => b.ride === ride.id && b.passenger === me.id && isActive(b));
  if (mine) {
    const ok = mine.status === "accepted";
    const color = ok ? C.good : "#c2410c";
    return (
      <div className="space-y-2">
        <p className="flex items-center gap-2 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold" style={{ background: mix(color, 12) }}><Icon name={ok ? "checkCircle" : "hourglass"} size={18} color={color} />{ok ? "Accepted. You have a seat on this ride." : "Request sent. Waiting for the driver to respond."}</p>
        {ok && <CallRow user={driver} />}
        {view}
      </div>
    );
  }
  if (isSuspended(d, me.id, now)) return <div className="space-y-2"><p className="rounded-[10px] bg-[#ea580c]/12 p-3 text-[13px] font-semibold">Your account is suspended due to cancellations. Contact transport admin.</p>{view}</div>;
  const message = <Outlined icon="chat" onClick={() => { onClose(); push(`/chat/dm/${driver.id}`); }}>Message driver</Outlined>;
  if (!canRide(me.role)) return <div className="space-y-2">{message}{view}</div>;
  const send = (note: string) => {
    setWriting(false);
    // The pickup is the non-campus end of the ride
    if (!askForSeat({ ride: ride.id, passenger: me.id, pickup: me.home && [ride.from, ride.to].includes(me.home) ? me.home : ride.from === CAMPUS ? ride.to : ride.from, note })) return;
    onClose();
    say(`Request sent to ${firstName(driver.name)}. You'll be notified when they respond.`);
  };
  return (
    <div className="space-y-2">
      <Filled icon="seat" disabled={!canBook(ride)} onClick={() => setWriting(true)}>{canBook(ride) ? "Apply for ride" : ride.status === "inProgress" ? "Already on the way" : "Ride is full"}</Filled>
      {message}
      {view}
      {writing && <NoteSheet driver={driver} onSend={send} onClose={() => setWriting(false)} />}
    </div>
  );
}

function DriverSheet({ spot, me, onClose }: { spot: DriverSpot; me: Point; onClose: () => void }) {
  const d = useData();
  const { push } = useApp();
  const [reviews, setReviews] = useState(false);
  const driver = userOf(d, spot.driver)!;
  const car = vehicleOf(d, driver.id)!;
  const ride = spot.ride ? rideOf(d, spot.ride) : undefined;
  return (
    <Sheet label={driver.name} onClose={onClose}>
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full text-[#f59e0b]" style={{ background: mix(C.primary, 15) }}><Icon name={vehicleIcon(car.category)} /></span>
        <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[17px] font-bold"><span className="truncate">{driver.name}</span><Icon name="verified" size={16} color={C.good} /></p><p className="mb-1.5 text-[12px] text-[#78716c]">{far(me, spot.at)} away • {spot.speed} km/h</p><RatingBadge small driver={driver} onOpen={() => setReviews(true)} /></div>
        {spot.speed > 0 && <span className="rounded-full px-2 py-1 text-[11px] font-bold" style={{ color: C.good, background: mix(C.good, 15) }}>En route</span>}
      </div>
      <p className="mt-3 flex items-center gap-2 rounded-[10px] bg-[#fffbeb] p-2.5 text-[13px]"><Icon name={vehicleIcon(car.category)} size={18} color={C.primary} />{categories[car.category].name} • {car.model} • {car.color} • {car.plate}</p>
      {ride && <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[#fffbeb] p-3"><Icon name={ride.direction === "toCampus" ? "school" : "homeOutlined"} color={C.accent} /><div><p className="font-bold">{directionName[ride.direction]}</p><p className="text-[12px] text-[#78716c]">{timeText(ride.leaves)} • {seatsLeft(ride)}/{ride.seats} seats</p></div></div>}
      <div className="mt-4">
        {ride ? <Apply ride={ride} driver={driver} onClose={onClose} /> : <div className="space-y-2"><Filled icon="chat" onClick={() => { onClose(); push(`/chat/dm/${driver.id}`); }}>Message driver</Filled><Outlined icon="close" onClick={onClose}>Close</Outlined></div>}
      </div>
      {reviews && <Reviews driver={driver} onClose={() => setReviews(false)} />}
    </Sheet>
  );
}

function Row({ spot, me, onOpen }: { spot: DriverSpot; me: Point; onOpen: () => void }) {
  const d = useData();
  const { push } = useApp();
  const driver = userOf(d, spot.driver)!;
  const car = vehicleOf(d, driver.id)!;
  const ride = spot.ride ? rideOf(d, spot.ride) : undefined;
  return (
    <li className="relative flex items-center gap-3 rounded-[14px] border border-[#f1e5c0] bg-[#fffbeb] p-3">
      <button type="button" className={s.cover} aria-label={`${driver.name}, ${far(me, spot.at)} away`} onClick={onOpen} />
      <span className="grid size-11 shrink-0 place-items-center rounded-full text-[#f59e0b]" style={{ background: mix(C.primary, 15) }}><Icon name={vehicleIcon(car.category)} size={22} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center"><span className="truncate font-bold">{driver.name}</span><span className="relative z-[1] -my-2"><IconButton icon="chat" label={`Message ${firstName(driver.name)} in the app`} size={18} color={C.soft} className="!size-9" onClick={() => push(`/chat/dm/${driver.id}`)} /></span><span className="flex-1" /><Icon name="verified" size={14} color={C.good} /><span className="ml-1 text-[10px] font-bold text-[#4d7c0f]">Verified</span></div>
        <p className="text-[12px] text-[#78716c]">{categories[car.category].name} • {car.model} • {car.color}</p>
        {ride ? <><p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#4a2c0f]"><Icon name={ride.direction === "toCampus" ? "school" : "homeOutlined"} size={12} /><span className="min-w-0">{placeOf(d, ride.from)} → {placeOf(d, ride.to)}</span></p><p className="text-[11px] font-semibold text-[#78716c]">{timeText(ride.leaves)} • {seatsLeft(ride)}/{ride.seats} seats</p></> : <p className="mt-1 flex items-center gap-1 text-[11px] text-[#78716c]"><Icon name="quietOn" size={12} />No active ride right now</p>}
      </div>
      <div className="shrink-0 text-right"><p className="text-[13px] font-bold">{far(me, spot.at)}</p><p className="text-[11px] text-[#78716c]">{spot.speed} km/h</p></div>
    </li>
  );
}

export function Nearby() {
  const d = useData();
  const me = useMe();
  const now = useNow(1000);
  const here = deviceSpot(d, me);
  const spots = driverSpots(d, now, me.id);
  const near = nearby(spots, here);
  const [camera, setCamera] = useState<Camera>({ at: here, zoom: 13.4 });
  const [open, setOpen] = useState<string | null>(null);
  const [box, size] = useSize<HTMLDivElement>();
  const h = size?.h ?? 420;
  const [part, setPart] = useState<number | null>(null);
  // A short window leaves little room, so the list starts a bit taller there
  const high = Math.max(64, (part ?? (h < 460 ? 0.44 : 0.36)) * h);
  const grab = useRef<{ y: number; from: number } | null>(null);
  const pull = (e: PointerEvent) => { if (grab.current) setPart(Math.max(0.12, Math.min(0.72, grab.current.from + (grab.current.y - e.clientY) / h))); };
  const shown = spots.find((x) => x.driver === open);
  const openDriver = (x: DriverSpot) => { setCamera({ at: x.at, zoom: 15 }); setOpen(x.driver); };
  return (
    <Page fixed title="Nearby drivers" actions={<><Refresh /><span className="mr-3 inline-flex items-center gap-1.5 rounded-full bg-[#b91c1c]/12 px-2.5 py-1 text-[11px] font-extrabold tracking-[1px] text-[#b91c1c]"><span className={cn("size-2 rounded-full bg-[#b91c1c]", s.blink)} />LIVE</span></>}>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
        <StreetMap label="Map of drivers near you" camera={camera} show={[here]} onMove={setCamera} min={10} className="absolute inset-0">
          {(p) => (
            <>
              <Pin at={p(here)}><MeDot /></Pin>
              {spots.map((x) => <Pin key={x.driver} at={p(x.at)} foot="bottom" z={2}><button type="button" aria-label={`${userOf(d, x.driver)!.name} on the map`} className="block" onClick={() => setOpen(x.driver)}><VehiclePin emoji={emojiOf(vehicleOf(d, x.driver)?.category)} color={x.ride ? C.primary : C.muted} /></button></Pin>)}
            </>
          )}
        </StreetMap>
        <div role="status" className="absolute inset-x-3 top-3 z-[3] flex items-center gap-2 rounded-[14px] bg-white px-3.5 py-2.5 font-semibold shadow-[0_4px_12px_rgba(0,0,0,0.08)]"><Icon name="car" size={18} color={C.primary} /><span className="flex-1">{near.length ? `${plural(near.length, "driver")} near you` : "No drivers near you right now"}</span><span className="size-2.5 rounded-full bg-[#4d7c0f]" /><span className="text-[11px] font-normal text-[#78716c]">live</span></div>
        <button type="button" aria-label="Centre the map on me" title="Centre the map on me" className={cn(s.press, "!absolute right-4 z-[3] grid size-14 place-items-center rounded-[16px] bg-[#f59e0b] text-[#3e2723] shadow-[0_3px_8px_rgba(0,0,0,0.3)]")} style={{ bottom: high + 16 }} onClick={() => setCamera({ at: here, zoom: 16 })}><Icon name="myLocation" /></button>
        <section aria-label="Drivers near you" className="absolute inset-x-0 bottom-0 z-[4] flex flex-col rounded-t-[20px] bg-white shadow-[0_-4px_18px_rgba(0,0,0,0.1)]" style={{ height: high }}>
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Height of the driver list"
            aria-valuemin={12}
            aria-valuemax={72}
            aria-valuenow={Math.round((high / h) * 100)}
            tabIndex={0}
            className="shrink-0 touch-none cursor-[var(--hand)] px-5 pb-3 pt-2"
            onPointerDown={(e) => { grab.current = { y: e.clientY, from: high / h }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={pull}
            onPointerUp={(e) => { if (grab.current && Math.abs(grab.current.y - e.clientY) < 4) setPart(high / h > 0.6 ? 0.12 : 0.72); grab.current = null; }}
            onKeyDown={(e) => { const by = { ArrowUp: 0.1, ArrowDown: -0.1 }[e.key]; if (!by) return; e.preventDefault(); setPart(Math.max(0.12, Math.min(0.72, high / h + by))); }}
          >
            <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-[#f1e5c0]" />
            <h2 className="text-[15px] font-bold">Drivers near you</h2>
            <p className="text-[12px] text-[#78716c]">{near.length ? `${near.length} verified RU staff within ${RULES.nearbyKm} km` : "No verified drivers near you right now"}</p>
          </div>
          <div className={cn("min-h-0 flex-1 overflow-y-auto border-t border-[#f1e5c0]", s.body)}>
            {near.length ? <ul className="space-y-2 px-3 pb-5 pt-2">{near.map((x) => <Row key={x.driver} spot={x} me={here} onOpen={() => openDriver(x)} />)}</ul> : <div className="flex flex-col items-center p-4 text-center text-[#78716c]"><Icon name="carOutlined" size={36} /><p className="mt-2">No verified drivers near you right now</p><p className="mt-1 text-[12px]">New rides are added throughout the day. Tap refresh to update.</p></div>}
          </div>
        </section>
      </div>
      {shown && <DriverSheet spot={shown} me={here} onClose={() => setOpen(null)} />}
    </Page>
  );
}
