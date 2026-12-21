import { useState } from "react";
import { CAMPUS, RULES, dateText, firstName, fuelName, isPlayed, rideOf, rupees, seatsLeft, timeText, userOf, vehicleOf, zonesFor, directionName, ago, type Booking, type Ride } from "@/lib/demos/curo";
import { accept, canBook, canCancel, cancelBooking, decline, deviceSpot, isActive, isSuspended } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { askForSeat, pendingFor } from "./actions";
import { useApp, useData, useMe, useNow } from "./app";
import s from "./curo.module.css";
import { Icon } from "./icons";
import { CallRow, ReportSheet, Reviews, placeOf, vehicleIcon } from "./parts";
import { change, say, useCuro, useUi } from "./store";
import { RouteSheet } from "./trip";
import { Avatar, C, Chip, Dialog, Dot, Empty, Filled, IconButton, Note, Outlined, Page, Plain, RatingBadge, Select, card, mix } from "./ui";

const block = cn(card, "p-4");

/** Accepting can fail when the last seat has gone, and then the app says so. */
function answer(id: string, yes: boolean) {
  const { data } = useCuro.getState();
  if (!yes) return change((d) => decline(d, id, Date.now()), "Request rejected. The passenger has been told.");
  const out = accept(data, id, Date.now());
  if ("problem" in out) return say(out.problem, true);
  change(() => out.data, "Accepted. The passenger has been told.");
}

function Header({ ride }: { ride: Ride }) {
  const d = useData();
  const [reviews, setReviews] = useState(false);
  const driver = userOf(d, ride.driver)!;
  const car = vehicleOf(d, driver.id);
  return (
    <section className={block}>
      <div className="flex items-center gap-3">
        <Avatar user={driver} size={56} />
        <div className="min-w-0 flex-1"><p className="text-[16px] font-bold">{driver.name}</p><p className="mb-1.5 text-[13px] text-[#78716c]">{driver.department}</p><RatingBadge driver={driver} onOpen={() => setReviews(true)} /></div>
        <div className="shrink-0 text-right"><p className="text-[18px] font-bold">{timeText(ride.leaves)}</p><p className="text-[12px] text-[#78716c]">{dateText(ride.leaves)}</p></div>
      </div>
      {car && <p className="mt-3 flex items-center gap-2 border-t border-[#f1e5c0] pt-3"><Icon name={vehicleIcon(car.category) === "car" ? "carOutlined" : vehicleIcon(car.category)} color={C.primary} />{car.model} • {car.color} • {car.plate}</p>}
      {reviews && <Reviews driver={driver} onClose={() => setReviews(false)} />}
    </section>
  );
}

function Route({ ride }: { ride: Ride }) {
  const d = useData();
  return (
    <section className={block}>
      <h2 className="text-[15px] font-bold">Route</h2>
      <div className="mt-3 flex gap-3 font-semibold">
        <span className="flex flex-col items-center pt-1.5"><Dot color={C.primary} /><span className="w-0.5 flex-1 bg-[#f1e5c0]" /><Dot color={C.accent} /><span className="h-1.5" /></span>
        <span className="min-w-0 flex-1 space-y-3"><span className="block">{placeOf(d, ride.from)}</span><span className="block">{placeOf(d, ride.to)}</span></span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Chip icon="seat">{seatsLeft(ride)}/{ride.seats} seats</Chip>
        <Chip icon="straighten">{ride.km} km</Chip>
        {ride.sameGender && <Chip icon="wc" color={C.pink}>Same gender only</Chip>}
        {ride.recurring && <Chip icon="repeat">Mon to Fri</Chip>}
      </div>
      {ride.notes && <p className="mt-3 rounded-[8px] bg-[#fffbeb] p-2.5 text-[13px]">{ride.notes}</p>}
    </section>
  );
}

function Cost({ ride }: { ride: Ride }) {
  const d = useData();
  const car = vehicleOf(d, ride.driver);
  const free = ride.price === null;
  if (!car) return null;
  return (
    <section className={cn(block, "flex items-center gap-3")}>
      <Icon name={free ? "giving" : "payments"} color={free ? C.good : C.primary} />
      <div className="min-w-0 flex-1 text-[12px] text-[#78716c]"><p className="text-[14px] font-semibold text-[#1d1b20]">{free ? "Free ride" : "Cost per seat"}</p>{free ? <p>The driver is not charging passengers for this trip.</p> : <><p>{fuelName[car.fuel]} • set by the driver</p><p className="mt-1 text-[11px]">Settled directly with the driver. No in-app payment.</p></>}</div>
      <p className="text-[20px] font-extrabold" style={{ color: free ? C.good : C.ink }}>{free ? "Free" : rupees(ride.price!)}</p>
    </section>
  );
}

/** Choosing where to board and asking for the seat. */
function Book({ ride }: { ride: Ride }) {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const ui = useUi();
  const { push } = useApp();
  const [asking, setAsking] = useState(false);
  const mine = ui.pickup?.ride === ride.id ? ui.pickup : { ride: ride.id, zone: undefined, pin: undefined };
  const zones = zonesFor(d, me.id);
  const zone = [mine.zone, me.home].find((z) => zones.some((x) => x.id === z)) ?? null;
  const suspended = isSuspended(d, me.id, now);
  const openMap = () => { ui.set({ pickup: { ...mine, zone: zone ?? undefined }, pick: { for: "booking", at: mine.pin?.at ?? deviceSpot(d, me) } }); push("/pickup/map"); };
  const send = () => {
    setAsking(false);
    if (askForSeat({ ride: ride.id, passenger: me.id, pickup: zone!, pin: mine.pin })) { ui.set({ pickup: null }); say("Request sent. Waiting for driver to accept manually."); }
  };
  return (
    <section className={block}>
      <h2 className="mb-4 font-bold">Where will you board?</h2>
      <Select label="Your pickup point" icon="placeOutlined" value={zone} choices={zones.map((z) => ({ value: z.id, name: z.name }))} behind="#fff" onChange={(z) => ui.set({ pickup: { ...mine, zone: z } })} />
      {mine.pin ? (
        <div className="mt-2 flex items-center gap-1"><Icon name="checkCircle" color={C.good} /><p className="ml-1 min-w-0 flex-1 text-[13px] font-semibold">Pickup pin set: {mine.pin.name}</p><Plain onClick={openMap}>Change</Plain><IconButton icon="close" label="Clear the pickup pin" onClick={() => ui.set({ pickup: { ...mine, pin: undefined } })} /></div>
      ) : (
        <Outlined icon="mapOutlined" className="mt-2" onClick={openMap}>Pick exact pickup on map</Outlined>
      )}
      <Filled className="mt-4" disabled={!zone || suspended || !canBook(ride) || ride.leaves < now} onClick={() => setAsking(true)}>{ride.status === "full" ? "Ride is full" : ride.status === "inProgress" ? "Already on the way" : ride.status === "open" ? "Request seat" : "This ride has ended"}</Filled>
      {suspended && <Note icon="block" color={C.bad} className="mt-2">Your account is suspended due to cancellations.</Note>}
      {asking && (
        <Dialog title="Send this request?" onClose={() => setAsking(false)} actions={<><Plain onClick={() => setAsking(false)}>Back</Plain><Filled data-first onClick={send}>Send request</Filled></>}>
          <p className="text-[#1d1b20]">Pickup: {placeOf(d, zone!)}</p>
          {mine.pin && <p className="text-[13px]">Exact pickup: {mine.pin.name}</p>}
          <p className="mt-2 text-[13px] text-[#78716c]">The driver will see your request and accept or decline manually.</p>
        </Dialog>
      )}
    </section>
  );
}

function MySeat({ booking, ride }: { booking: Booking; ride: Ride }) {
  const d = useData();
  const now = useNow(5000);
  const [asking, setAsking] = useState(false);
  const driver = userOf(d, ride.driver)!;
  const wait = booking.status === "pending";
  const cancel = () => { setAsking(false); change((x) => cancelBooking(x, booking.id, Date.now()), "Booking cancelled. The driver has been told."); };
  return (
    <section className={block}>
      <p className="flex items-center gap-2 text-[15px] font-bold"><Icon name={wait ? "hourglass" : "checkCircle"} color={wait ? C.warn : C.good} />{wait ? "Waiting for driver to confirm" : "Driver accepted. You have a seat"}</p>
      <p className="mt-2">Pickup at {booking.pin?.name ?? placeOf(d, booking.pickup)}</p>
      <p className="text-[13px] font-semibold" style={{ color: booking.price ? C.muted : C.good }}>{booking.price ? `${rupees(booking.price)} per seat` : "Free ride"}</p>
      {wait && isPlayed(driver.id) && <Note className="mt-2">In this demo {firstName(driver.name)} is the Driver login. Sign in as the Driver to accept.</Note>}
      {!wait && <div className="mt-3"><CallRow user={driver} /></div>}
      <div className="mt-3">{canCancel(booking, now) ? <Outlined icon="cancelOutlined" onClick={() => setAsking(true)}>Cancel booking</Outlined> : <Note icon="lockClock">Cancellation window closed (allowed within {RULES.cancelMinutes} min of booking).</Note>}</div>
      {asking && <Dialog title="Cancel booking?" onClose={() => setAsking(false)} actions={<><Plain data-first onClick={() => setAsking(false)}>Keep booking</Plain><Filled red onClick={cancel}>Cancel</Filled></>}>Cancelling less than {RULES.freeCancelHours} hours before departure adds a strike to your account.</Dialog>}
    </section>
  );
}

const states = { accepted: ["check", "Accepted", C.good], declined: ["close", "Declined", C.bad], cancelled: ["cancelOutlined", "Cancelled", undefined], completed: ["checkCircleOutlined", "Done", undefined], noShow: ["personOff", "No-show", C.bad] } as const;
function Passengers({ ride }: { ride: Ride }) {
  const d = useData();
  const list = d.bookings.filter((b) => b.ride === ride.id);
  if (!list.length) return <section className={cn(block, "flex items-center gap-2")}><Icon name="seatOutlined" color={C.muted} />No booking requests yet</section>;
  return (
    <section className={block}>
      <h2 className="font-bold">Passengers</h2>
      <ul className="mt-2 space-y-3">
        {list.map((b) => {
          const who = userOf(d, b.passenger)!;
          const state = b.status === "pending" ? null : states[b.status];
          return (
            <li key={b.id}>
              <div className="flex items-center gap-2.5">
                <Avatar user={who} plain size={32} />
                <div className="min-w-0 flex-1 text-[12px] text-[#78716c]"><p className="text-[14px] font-semibold text-[#1d1b20]">{who.name}</p><p>{who.designation}</p><p>Pickup: {b.pin?.name ?? placeOf(d, b.pickup)}</p></div>
                {state ? <Chip icon={state[0]} color={state[2]}>{state[1]}</Chip> : <span className="flex gap-2"><Outlined small red className="!px-3" onClick={() => answer(b.id, false)}>Reject</Outlined><Filled small className="!px-3" onClick={() => answer(b.id, true)}>Accept</Filled></span>}
              </div>
              {b.status === "accepted" && <div className="mt-2"><CallRow user={who} /></div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function RideDetail({ id }: { id: string }) {
  const d = useData();
  const { me, push, tab } = useApp();
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [map, setMap] = useState(false);
  const ride = rideOf(d, id);
  if (!ride) return <Page back title="Ride details"><Empty icon="searchOff" title="Ride not found" text="The driver may have deleted it." action={<Filled onClick={() => tab("/search")}>Find a ride</Filled>} /></Page>;
  const driver = userOf(d, ride.driver)!;
  const own = ride.driver === me;
  const mine = d.bookings.find((b) => b.ride === id && b.passenger === me && isActive(b));
  const aboard = mine?.status === "accepted";
  const live = ride.status !== "cancelled" && ride.status !== "completed";
  return (
    <Page
      back
      title="Ride details"
      actions={
        <>
          {(aboard || own) && <IconButton icon="chat" label="Trip chat" onClick={() => push(`/trip/${id}/chat`)} />}
          {!own && (
            <span className="relative" onKeyDown={(e) => { if (e.key === "Escape") setMenu(false); }}>
              <IconButton icon="more" label="More" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} />
              {menu && (
                <>
                  <span className="absolute -bottom-[2000px] -right-2 -top-14 z-[5] w-[2000px]" onClick={() => setMenu(false)} />
                  <span role="menu" className={cn(s.pop, "absolute right-1 top-11 z-[6] block w-[250px] rounded-[4px] bg-[#f9ecdf] py-2 shadow-[0_2px_8px_rgba(0,0,0,0.3)]")}>
                    <button type="button" role="menuitem" autoFocus className={cn(s.press, "flex w-full items-center gap-3 px-3 py-3 text-left text-[15px]")} onClick={() => { setMenu(false); setReport(true); }}><Icon name="flagOutlined" color={C.bad} />Report inappropriate behaviour</button>
                  </span>
                </>
              )}
            </span>
          )}
        </>
      }
    >
      <div className="space-y-4 p-4">
        {!live && <p className="flex items-center gap-2 rounded-[12px] p-3 font-semibold" style={{ background: mix(ride.status === "completed" ? C.good : C.bad, 12) }}><Icon name={ride.status === "completed" ? "checkCircle" : "cancel"} color={ride.status === "completed" ? C.good : C.bad} />{ride.status === "completed" ? "This trip is completed." : "This ride was cancelled."}</p>}
        <Header ride={ride} />
        <Route ride={ride} />
        <Cost ride={ride} />
        {own && <Passengers ride={ride} />}
        {!own && !mine && live && <Book ride={ride} />}
        {mine && <MySeat booking={mine} ride={ride} />}
        <div className="space-y-2">
          {(aboard || (own && ride.status !== "cancelled")) && <Outlined icon="mapOutlined" onClick={() => setMap(true)}>Open in Maps</Outlined>}
          {(aboard || (own && live)) && <Outlined icon="place" onClick={() => push(`/trip/${id}`)}>Live trip view</Outlined>}
        </div>
      </div>
      {map && <RouteSheet ride={ride} onClose={() => setMap(false)} />}
      {report && <ReportSheet about={driver} onClose={() => setReport(false)} />}
    </Page>
  );
}

export function Requests() {
  const d = useData();
  const now = useNow();
  const { me, push } = useApp();
  const list = pendingFor(d, me).sort((a, b) => b.asked - a.asked);
  return (
    <Page back title="Booking requests">
      {!list.length ? (
        <div className="grid min-h-full place-items-center"><Empty icon="inbox" title="No pending requests" text="Passengers who request your rides will show up here in real time." /></div>
      ) : (
        <ul className="space-y-2 p-4">
          {list.map((b) => {
            const ride = rideOf(d, b.ride)!;
            const who = userOf(d, b.passenger)!;
            return (
              <li key={b.id} className={cn(card, "p-3")}>
                <div className="flex items-center gap-3"><Avatar user={who} plain /><div className="min-w-0 flex-1"><p className="font-bold">{who.name}</p><p className="text-[12px] text-[#78716c]">{who.designation}</p></div><span className="text-[11px] text-[#78716c]">{ago(b.asked, now)}</span></div>
                <p className="mt-2">{dateText(ride.leaves)} • {timeText(ride.leaves)} • {directionName[ride.direction]}</p>
                <Note icon="call" className="mt-1">{who.phone}</Note>
                {b.pin ? <p className="mt-1.5 flex items-center gap-1.5 rounded-[6px] bg-[#f59e0b]/10 px-2.5 py-1.5 text-[12px] text-[#92400e]"><Icon name="myLocation" size={16} />Live pickup: {b.pin.name} (near {placeOf(d, b.pickup === CAMPUS ? ride.from : b.pickup)})</p> : <p>Pickup at {placeOf(d, b.pickup)}</p>}
                {b.note && <p className="mt-1.5 flex items-start gap-1.5 rounded-[8px] border border-[#f1e5c0] bg-[#fffbeb] px-2.5 py-2 text-[12px] italic"><Icon name="note" size={16} color={C.muted} />&quot;{b.note}&quot;</p>}
                <div className="mt-3 flex gap-2"><Outlined onClick={() => answer(b.id, false)}>Reject</Outlined><Filled onClick={() => answer(b.id, true)}>Accept</Filled></div>
                <div className="mt-2 text-center"><Plain onClick={() => push(`/rides/${ride.id}`)}>Open ride details</Plain></div>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
