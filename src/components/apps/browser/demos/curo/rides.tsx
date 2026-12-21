import { useState } from "react";
import { canDrive, dateText, plural, rideOf, timeText, userOf, type Booking, type Ride } from "@/lib/demos/curo";
import { hasRated, isActive, isLocked, removeRide } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { useApp, useData, useMe, useNow } from "./app";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { RateSheet, RideCard, StatusBadge, placeOf } from "./parts";
import { change, useUi } from "./store";
import { Avatar, C, Dialog, Empty, Filled, IconButton, Outlined, Page, Plain, Refresh } from "./ui";

const HOUR = 3600_000;
const Label = ({ text, sub }: { text: string; sub: string }) => <h2 className="flex items-end gap-2 pb-2 pt-1 text-[14px] font-extrabold text-[#3e2723]">{text}<span className="text-[12px] font-normal text-[#78716c]">{sub}</span></h2>;

function Mine({ ride }: { ride: Ride }) {
  const d = useData();
  const { push } = useApp();
  const [asking, setAsking] = useState(false);
  if (isLocked(d, ride.id)) return <RideCard ride={ride}><p className="flex items-center gap-1.5 text-[12px] text-[#78716c]"><Icon name="lock" size={14} />Locked: a booking is accepted</p></RideCard>;
  const remove = () => { setAsking(false); change((x) => removeRide(x, ride.id, Date.now()), "Ride deleted."); };
  return (
    <RideCard ride={ride}>
      <div className="relative z-[1] flex justify-end gap-2">
        {(ride.status === "open" || ride.status === "full") && <Outlined small icon="edit" onClick={() => push(`/rides/edit/${ride.id}`)}>Edit</Outlined>}
        <Outlined small red icon="remove" onClick={() => setAsking(true)}>Delete</Outlined>
      </div>
      {asking && <Dialog title="Delete this ride?" onClose={() => setAsking(false)} actions={<><Plain data-first onClick={() => setAsking(false)}>Keep ride</Plain><Filled red onClick={remove}>Delete</Filled></>}>{ride.booked ? `This ride has ${plural(ride.booked, "confirmed passenger")}. They will be notified it was cancelled. This cannot be undone.` : "This removes your offered ride. This cannot be undone."}</Dialog>}
    </RideCard>
  );
}
function Driven({ ride }: { ride: Ride }) {
  const d = useData();
  const { push } = useApp();
  const stars = d.ratings.filter((r) => r.ride === ride.id).map((r) => r.stars);
  const [icon, color]: [IconName, string] = ride.status === "completed" ? ["checkCircle", C.good] : ride.status === "cancelled" ? ["cancelOutlined", C.bad] : ["history", C.muted];
  return (
    <button type="button" className={cn(s.press, "flex w-full items-center gap-3 rounded-[14px] border border-[#f1e5c0] bg-white p-3 text-left")} onClick={() => push(`/rides/${ride.id}`)}>
      <Icon name={icon} color={color} />
      <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{placeOf(d, ride.from)} → {placeOf(d, ride.to)}</span><span className="block text-[12px] text-[#78716c]">{dateText(ride.leaves)} · {timeText(ride.leaves)} · {ride.booked}/{ride.seats} passengers</span></span>
      {stars.length > 0 && <span className="flex items-center gap-0.5 text-[12px] font-bold"><Icon name="star" size={14} color={C.primary} />{(stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1)}</span>}
    </button>
  );
}
function Ridden({ ride, booking }: { ride: Ride; booking: Booking }) {
  const d = useData();
  const { push, me } = useApp();
  const [rating, setRating] = useState(false);
  const driver = userOf(d, ride.driver)!;
  const done = booking.status === "completed";
  return (
    <div className="rounded-[14px] border border-[#f1e5c0] bg-white p-3">
      <button type="button" className={cn(s.press, "-m-1 flex w-[calc(100%+8px)] items-center gap-2.5 rounded-[10px] p-1 text-left")} onClick={() => push(`/rides/${ride.id}`)}>
        <Avatar user={driver} plain size={36} />
        <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{placeOf(d, ride.from)} → {placeOf(d, ride.to)}</span><span className="block text-[12px] text-[#78716c]">{driver.name} · {dateText(ride.leaves)} · {timeText(ride.leaves)}</span></span>
        <StatusBadge status={booking.status} />
      </button>
      {done && (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-[#f1e5c0] pt-2.5">
          {hasRated(d, ride.id, me) ? <><Icon name="checkCircleOutlined" size={16} color={C.good} /><span className="text-[12px] text-[#78716c]">You rated this trip</span></> : <><Icon name="starOutlined" size={18} color={C.primary} /><span className="flex-1 text-[13px] font-semibold">How was this trip?</span><Filled small className="!px-3.5" onClick={() => setRating(true)}>Rate driver</Filled></>}
        </div>
      )}
      {rating && <RateSheet ride={ride} onClose={() => setRating(false)} />}
    </div>
  );
}

export function MyRides() {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const ui = useUi();
  const { push } = useApp();
  const tab = ui.ridesTab ?? (me.role === "passenger" ? "riding" : "driving");
  const own = d.rides.filter((r) => r.driver === me.id);
  const ahead = own.filter((r) => ["open", "full", "inProgress"].includes(r.status) && r.leaves > now - HOUR).sort((a, b) => a.leaves - b.leaves);
  const before = own.filter((r) => !ahead.includes(r)).sort((a, b) => b.leaves - a.leaves);
  const seats = d.bookings.filter((b) => b.passenger === me.id).flatMap((b) => { const ride = rideOf(d, b.ride); return ride ? [{ b, ride }] : []; });
  const joining = seats.filter((x) => isActive(x.b) && x.ride.leaves > now - HOUR).sort((a, b) => a.ride.leaves - b.ride.leaves);
  const joined = seats.filter((x) => !joining.includes(x)).sort((a, b) => b.ride.leaves - a.ride.leaves);
  const names = { driving: "Driving", riding: "Riding" } as const;
  return (
    <Page
      keep={`rides-${tab}`}
      title="My rides"
      actions={<><Refresh />{canDrive(me.role) && <IconButton icon="add" label="Offer a ride" onClick={() => push("/rides/create")} />}</>}
      under={
        <div role="tablist" aria-label="My rides" className="flex border-b border-[#d4c4b5]">
          {(Object.keys(names) as (keyof typeof names)[]).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={cn(s.press, "relative grid h-12 flex-1 place-items-center text-[14px] font-medium", tab === t ? "text-[#92400e]" : "text-[#504539]")} onClick={() => ui.set({ ridesTab: t })}>{names[t]}{tab === t && <span className="absolute bottom-0 h-[3px] w-14 rounded-t-[3px] bg-[#f59e0b]" />}</button>)}
        </div>
      }
    >
      <div role="tabpanel" aria-label={names[tab]}>
        {tab === "driving" ? (
          !own.length ? (
            <Empty icon="carOutlined" title="No rides offered yet" text="Create a ride and your colleagues can book seats." action={<Filled onClick={() => push("/rides/create")}>Offer a ride</Filled>} />
          ) : (
            <div className="p-4 pb-6">
              {ahead.length > 0 && <><Label text="Upcoming" sub="Trips scheduled or in progress" /><div className="space-y-3 pb-5">{ahead.map((r) => <Mine key={r.id} ride={r} />)}</div></>}
              {before.length > 0 && <><Label text="History" sub={plural(before.length, "past trip")} /><div className="space-y-2">{before.map((r) => <Driven key={r.id} ride={r} />)}</div></>}
            </div>
          )
        ) : !seats.length ? (
          <Empty icon="seatOutlined" title="No bookings yet" text="Find a ride from the search tab." />
        ) : (
          <div className="p-4 pb-6">
            {joining.length > 0 && <><Label text="Upcoming" sub="Trips you are joining" /><div className="space-y-3 pb-5">{joining.map((x) => <RideCard key={x.b.id} ride={x.ride} status={x.b.status} />)}</div></>}
            {joined.length > 0 && <><Label text="History" sub={plural(joined.length, "past booking")} /><div className="space-y-2">{joined.map((x) => <Ridden key={x.b.id} ride={x.ride} booking={x.b} />)}</div></>}
          </div>
        )}
      </div>
    </Page>
  );
}
