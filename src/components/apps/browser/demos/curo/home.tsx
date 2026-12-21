import { CAMPUS, canDrive, canRide, firstName, plural, rideOf, userOf, vehicleOf, zoneOf, type Ride } from "@/lib/demos/curo";
import { driverSpots, etaText, green, isActive, isSuspended } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { pendingFor } from "./actions";
import { useApp, useData, useMe, useNow } from "./app";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { CarPin, FlagDot, Live, PickupDot, Pin, StreetMap } from "./map";
import { RideCard, emojiOf, placeOf } from "./parts";
import { C, Empty, Filled, IconButton, Page, Refresh, SectionHead, mix } from "./ui";

/** The trip under way: its map, how long is left, and a way in. */
function TripCard({ ride, driving, pickup }: { ride: Ride; driving: boolean; pickup?: string }) {
  const d = useData();
  const now = useNow(1000);
  const { push } = useApp();
  const driver = userOf(d, ride.driver)!;
  const car = vehicleOf(d, driver.id);
  const at = driverSpots(d, now).find((x) => x.driver === driver.id);
  const end = ride.line[ride.line.length - 1];
  const stop = pickup ? zoneOf(d, pickup) : undefined;
  return (
    <section aria-label="Trip in progress" className="relative mx-4 mt-2 overflow-hidden rounded-[18px] border border-[#f59e0b]/50 bg-white shadow-[0_8px_18px_rgba(245,158,11,0.18)]">
      <div className="flex items-center gap-2.5 py-2.5 pl-3.5 pr-3">
        <span className="grid size-[38px] shrink-0 place-items-center rounded-full text-[22px] leading-none" style={{ background: mix(C.primary, 18) }}>{emojiOf(car?.category)}</span>
        <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{driving ? "You're driving: trip in progress" : "Your driver is en route"}</p>{car && <p className="truncate text-[11px] text-[#78716c]">{driver.name} · {car.model} · {car.plate}</p>}</div>
        <span className="shrink-0 rounded-full bg-[#f59e0b] px-2.5 py-[5px] text-[12px] font-extrabold leading-[1.3] text-[#3e2723]">{at ? etaText(at.at, end, at.speed) : "Locating…"}</span>
      </div>
      <StreetMap label={`Map of the trip, ${placeOf(d, ride.from)} to ${placeOf(d, ride.to)}`} camera={null} show={ride.line} className="h-[200px]" lines={[{ points: ride.line, color: C.primary, wide: 5, edge: true }]}>
        {(p) => (
          <>
            {stop && <Pin at={p(stop.at)}><PickupDot /></Pin>}
            <Pin at={p(end)}><FlagDot /></Pin>
            {at && <Pin at={p(at.at)} z={2}><CarPin emoji={emojiOf(car?.category)} /></Pin>}
            <div className="absolute right-2 top-2"><Live small /></div>
          </>
        )}
      </StreetMap>
      <div className="flex items-center gap-1.5 border-t border-[#f1e5c0] bg-[#fffbeb] py-2 pl-3.5 pr-2.5">
        <Icon name={driving ? "car" : "seat"} size={16} color={C.accent} />
        <p className="min-w-0 flex-1 text-[12px] text-[#78716c]">{driving ? `Following your route to ${ride.to === CAMPUS ? "RU Campus" : placeOf(d, ride.to)}` : pickup ? `Pickup at ${placeOf(d, pickup)}` : "Watch your driver approach"}</p>
        <button type="button" className={cn(s.press, "rounded-full px-2.5 py-1 font-bold text-[#4a2c0f]")} onClick={() => push(`/trip/${ride.id}`)}>Open trip ›</button>
      </div>
    </section>
  );
}

const Action = ({ icon, label, color, onClick }: { icon: IconName; label: string; color: string; onClick: () => void }) => (
  <button type="button" className={cn(s.press, "flex min-w-0 flex-1 items-center gap-3 rounded-[16px] border border-[#f1e5c0] bg-white p-4 text-left")} onClick={onClick}>
    <span className="rounded-[10px] p-2" style={{ background: mix(color, 15), color }}><Icon name={icon} /></span><span className="font-semibold">{label}</span>
  </button>
);

export function Home() {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const { push, tab } = useApp();
  const hour = new Date(now).getHours();
  const mine = d.rides.filter((r) => r.driver === me.id && r.leaves > now && (r.status === "open" || r.status === "full")).sort((a, b) => a.leaves - b.leaves);
  const seats = d.bookings.filter((b) => b.passenger === me.id && isActive(b)).flatMap((b) => { const ride = rideOf(d, b.ride); return ride ? [{ b, ride }] : []; });
  const driving = d.rides.find((r) => r.driver === me.id && r.status === "inProgress");
  const riding = seats.find((x) => x.b.status === "accepted" && x.ride.status === "inProgress");
  const waiting = pendingFor(d, me.id).length;
  const unread = d.notices.filter((n) => n.user === me.id && !n.read).length;
  const g = green(me.points);
  return (
    <Page
      keep="home"
      title={<span className="block leading-tight"><span className="block text-[13px] font-semibold text-[#78716c]">{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}</span><span className="block truncate text-[20px] font-bold">{firstName(me.name)}</span></span>}
      actions={<><Refresh /><IconButton icon="bell" label="Notifications" badge={unread} onClick={() => push("/notifications")} /><IconButton icon="sos" label="SOS" color={C.bad} onClick={() => push("/sos")} /></>}
    >
      <div className="py-2">
        {isSuspended(d, me.id, now) && <p role="status" className="mx-4 mb-1 mt-2 flex items-center gap-3 rounded-[12px] border border-[#b91c1c]/30 bg-[#b91c1c]/10 p-3 text-[#b91c1c]"><Icon name="block" />Your account is temporarily suspended due to cancellations. Contact transport admin.</p>}
        {driving ? <TripCard ride={driving} driving /> : riding && <TripCard ride={riding.ride} driving={false} pickup={riding.b.pickup} />}
        {waiting > 0 && (
          <button type="button" className={cn(s.press, "mx-4 mb-1 mt-2 flex w-[calc(100%-32px)] items-center gap-3 rounded-[12px] border border-[#4a2c0f]/30 bg-[#4a2c0f]/15 p-3 text-left")} onClick={() => push("/bookings/requests")}>
            <Icon name="bellActive" color={C.warn} /><span className="flex-1 font-semibold">{plural(waiting, "pending request")}</span><Icon name="forward" size={14} />
          </button>
        )}
        <div className="mt-2 flex gap-3 px-4">
          {canDrive(me.role) && <Action icon="addRoad" label="Offer a ride" color={C.primary} onClick={() => push("/rides/create")} />}
          {canRide(me.role) && <Action icon="search" label="Find a ride" color={C.accent} onClick={() => tab("/search")} />}
        </div>
        {mine.length > 0 && <><SectionHead title="Your upcoming rides" sub="Trips you are driving" /><div className="space-y-2 px-4 pb-2">{mine.map((r) => <RideCard key={r.id} ride={r} />)}</div></>}
        {seats.length > 0 && <><SectionHead title="Your bookings" sub="Trips you are joining" /><div className="space-y-2 px-4 pb-2">{seats.map((x) => <RideCard key={x.b.id} ride={x.ride} status={x.b.status} />)}</div></>}
        {!mine.length && !seats.length && (
          <div className="py-6"><Empty icon="carOutlined" title="No active trips" text={canRide(me.role) ? "Search for a ride or offer one to get started." : "Offer your first ride to your colleagues."} action={<Filled onClick={() => (canRide(me.role) ? tab("/search") : push("/rides/create"))}>{canRide(me.role) ? "Find a ride" : "Offer a ride"}</Filled>} /></div>
        )}
        <SectionHead title="Sustainability snapshot" />
        <button type="button" className={cn(s.press, "mx-4 mb-4 block w-[calc(100%-32px)] rounded-[16px] bg-[#4a2c0f] p-4 text-left text-white")} onClick={() => push("/sustainability")}>
          <span className="block text-[13px] text-white/70">Your green commute</span>
          <span className="mt-1 grid grid-cols-3 gap-2">
            {[[`${g.co2.toFixed(1)} kg`, "CO₂ saved"], [String(me.points), "Green points"], [String(g.trips), "Trips"]].map(([v, l]) => <span key={l}><span className="block text-[20px] font-extrabold">{v}</span><span className="block text-[12px] text-white/80">{l}</span></span>)}
          </span>
        </button>
      </div>
    </Page>
  );
}
