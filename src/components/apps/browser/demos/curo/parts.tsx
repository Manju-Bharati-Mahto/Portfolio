import { useState, type ReactNode } from "react";
import { ago, categories, dateText, directionName, firstName, plural, seatsLeft, timeText, userOf, zoneOf, type BookingStatus, type Category, type Ride, type User } from "@/lib/demos/curo";
import { hasRated, rate, ratingOf } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { useApp, useData, useNow } from "./app";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { change, say } from "./store";
import { Avatar, C, Chip, Dot, Filled, Plain, RatingBadge, Select, Sheet, TextBox, card, mix } from "./ui";

export const emojiOf = (c: Category | undefined) => categories[c ?? "car"].emoji;
export const vehicleIcon = (c: Category | undefined): IconName => (c === "bike" ? "bike" : c === "scooty" ? "scooter" : "car");

const statusLook: Record<BookingStatus, { text: string; color: string; icon: IconName; badge: string; badgeColor: string }> = {
  pending: { text: "Pending", color: "#c2410c", icon: "hourglass", badge: "Pending", badgeColor: "#c2410c" },
  accepted: { text: "Confirmed", color: C.good, icon: "checkCircle", badge: "Accepted", badgeColor: C.good },
  declined: { text: "Declined", color: C.bad, icon: "cancel", badge: "Declined", badgeColor: C.bad },
  cancelled: { text: "Cancelled", color: C.muted, icon: "cancelOutlined", badge: "Cancelled", badgeColor: C.muted },
  completed: { text: "Completed", color: C.muted, icon: "check", badge: "Completed", badgeColor: C.good },
  noShow: { text: "No-show", color: C.bad, icon: "personOff", badge: "No-show", badgeColor: C.bad },
};
export const StatusChip = ({ status }: { status: BookingStatus }) => {
  const l = statusLook[status];
  return <Chip icon={l.icon} color={l.color} tint={mix(l.color, 10)}>{l.text}</Chip>;
};
export const StatusBadge = ({ status }: { status: BookingStatus }) => {
  const l = statusLook[status];
  return <span className="shrink-0 rounded-full px-2 py-[3px] text-[11px] font-bold leading-[1.4]" style={{ color: l.badgeColor, background: mix(l.badgeColor, 15) }}>{l.badge}</span>;
};
export const placeOf = (d: ReturnType<typeof useData>, id: string) => zoneOf(d, id)?.name ?? "Unknown";

export function RideCard({ ride, status, trust, children }: { ride: Ride; status?: BookingStatus; trust?: boolean; children?: ReactNode }) {
  const d = useData();
  const { push } = useApp();
  const [reviews, setReviews] = useState(false);
  const driver = userOf(d, ride.driver)!;
  const trips = d.rides.filter((r) => r.driver === driver.id && r.status === "completed").length;
  return (
    <article className={cn(card, "relative p-3.5 text-[#1d1b20]")}>
      <button type="button" className={s.cover} aria-label={`${driver.name}, ${directionName[ride.direction]}, ${timeText(ride.leaves)} ${dateText(ride.leaves)}. Ride details`} onClick={() => push(`/rides/${ride.id}`)} />
      <div className="flex items-center gap-3">
        <Avatar user={driver} plain />
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{driver.name}</p><p className="text-[12px] text-[#78716c]">{directionName[ride.direction]}</p></div>
        <div className="shrink-0 text-right"><p className="text-[16px] font-bold">{timeText(ride.leaves)}</p><p className="text-[12px] text-[#78716c]">{dateText(ride.leaves)}</p></div>
      </div>
      {trust && (
        <div className="mt-2.5">
          <div className="flex flex-wrap items-center gap-1.5"><RatingBadge small driver={driver} onOpen={() => setReviews(true)} /><Chip icon="verified" color={C.good}>RU-verified</Chip>{trips > 0 && <Chip icon="route">{plural(trips, "trip")}</Chip>}</div>
          <p className="mt-1 text-[12px] text-[#78716c]">{driver.designation}</p>
        </div>
      )}
      <div className="mt-3 flex items-center gap-2.5">
        <span className="flex flex-col items-center"><Dot color={C.primary} /><span className="h-[18px] w-0.5 bg-[#f1e5c0]" /><Dot color={C.accent} /></span>
        <span className="min-w-0 flex-1 font-semibold"><span className="block truncate">{placeOf(d, ride.from)}</span><span className="mt-2 block truncate">{placeOf(d, ride.to)}</span></span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip icon="seat">{seatsLeft(ride)}/{ride.seats} seats</Chip>
        {ride.sameGender && <Chip icon="wc" color={C.pink}>Same gender only</Chip>}
        {ride.recurring && <Chip icon="repeat">Mon to Fri</Chip>}
        {status && <StatusChip status={status} />}
      </div>
      {children && <div className="mt-3">{children}</div>}
      {reviews && <Reviews driver={driver} onClose={() => setReviews(false)} />}
    </article>
  );
}

export const Stars = ({ n, size = 16 }: { n: number; size?: number }) => <span className="flex" role="img" aria-label={`${n} of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name={i <= n ? "star" : "starOutlined"} size={size} color={C.primary} />)}</span>;

export function Reviews({ driver, onClose }: { driver: User; onClose: () => void }) {
  const d = useData();
  const now = useNow();
  const r = ratingOf(d, driver.id);
  return (
    <Sheet label={`Reviews of ${driver.name}`} onClose={onClose} bare>
      <div className="flex items-center gap-3 px-5 pb-3 pt-1">
        <Avatar user={driver} plain size={52} />
        <div className="min-w-0 flex-1"><p className="text-[16px] font-bold">{driver.name}</p><p className="text-[12px] text-[#78716c]">{driver.designation} · {driver.department}</p></div>
        {r && <div className="text-right"><p className="flex items-center gap-0.5 text-[16px] font-extrabold"><Icon name="star" size={18} color={C.primary} />{r.average.toFixed(1)}</p><p className="text-[11px] text-[#78716c]">{plural(r.count, "review")}</p></div>}
      </div>
      <div className="min-h-[150px] border-t border-[#f1e5c0] px-4 pb-4">
        {r ? (
          <ul className="divide-y divide-[#f1e5c0]">
            {r.list.map((x) => (
              <li key={x.id} className="py-4">
                <p className="flex items-center gap-2 text-[12px] font-semibold text-[#78716c]"><Stars n={x.stars} />{firstName(userOf(d, x.from)?.name ?? "RU staff")} · {ago(x.at, now)}</p>
                {x.comment && <p className="mt-1.5 text-[13px]">{x.comment}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center p-8 text-center"><Icon name="review" size={40} color={C.muted} /><p className="mt-2 text-[15px] font-bold">No reviews yet</p><p className="mt-1 text-[12px] text-[#78716c]">Be the first passenger to leave one after a completed trip.</p></div>
        )}
      </div>
      <div className="px-4 pb-3 text-right"><Plain onClick={onClose}>Close</Plain></div>
    </Sheet>
  );
}

const starWords = ["Tap a star to rate", "Poor", "Below average", "Okay", "Good", "Excellent"];
export function RateSheet({ ride, onClose }: { ride: Ride; onClose: () => void }) {
  const d = useData();
  const { me } = useApp();
  const driver = userOf(d, ride.driver)!;
  const [n, setN] = useState(0);
  const [text, setText] = useState("");
  const submit = () => {
    change((x) => rate(x, ride.id, me, n, text, Date.now()), `Thanks for rating ${driver.name}!`);
    onClose();
  };
  return (
    <Sheet label={`Rate ${driver.name}`} onClose={onClose}>
      <div className="flex items-center gap-3">
        <Avatar user={driver} plain size={52} />
        <div className="min-w-0 flex-1"><p className="text-[16px] font-bold">How was your trip with {firstName(driver.name)}?</p><p className="text-[12px] text-[#78716c]">Your review is shared with all RU staff who view this driver.</p></div>
      </div>
      <div className="mt-4 flex justify-evenly" role="radiogroup" aria-label="Stars">
        {[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={n === i} aria-label={`${i} ${i === 1 ? "star" : "stars"}`} className="p-1 transition-transform active:scale-90" onClick={() => setN(i)}><Icon name={i <= n ? "star" : "starOutlined"} size={40} color={i <= n ? C.primary : C.muted} /></button>)}
      </div>
      <p className="mt-2 text-center text-[13px] font-semibold text-[#78716c]" aria-live="polite">{starWords[n]}</p>
      <div className="mt-4"><TextBox label="Add a comment (optional)" hint="Punctual, safe, great conversation, etc." lines={3} max={240} value={text} onChange={setText} behind="#fff" /></div>
      <Filled className="mt-2" disabled={!n || hasRated(d, ride.id, me)} onClick={submit}>Submit review</Filled>
    </Sheet>
  );
}

const reasons = ["Unsafe driving", "Rude or aggressive behaviour", "Harassment", "No-show / wasted my time", "Vehicle didn't match profile", "Other"].map((v) => ({ value: v, name: v }));
export function ReportSheet({ about, onClose }: { about: User; onClose: () => void }) {
  const { me } = useApp();
  const [category, setCategory] = useState(reasons[0].value);
  const [details, setDetails] = useState("");
  const [done, setDone] = useState(false);
  const name = firstName(about.name);
  if (done)
    return (
      <Sheet label="Report submitted" onClose={onClose}>
        <div className="flex flex-col items-center p-5 text-center" role="status">
          <span className="rounded-full p-4" style={{ background: mix(C.good, 15), color: C.good }}><Icon name="checkCircle" size={36} /></span>
          <p className="mt-3.5 text-[18px] font-extrabold">Report submitted</p>
          <p className="mt-1.5 text-[13px] text-[#78716c]">RU Transport will review your report about {name} and take any required action. In this demo it stays on this page and is sent to nobody.</p>
          <Plain className="mt-4" onClick={onClose}>Close</Plain>
        </div>
      </Sheet>
    );
  return (
    <Sheet label={`Report ${name}`} onClose={onClose}>
      <p className="flex items-center gap-2.5 text-[17px] font-extrabold"><Icon name="flagOutlined" color={C.bad} />Report {name}</p>
      <p className="mt-1.5 text-[12px] text-[#78716c]">Your report is logged in RU Transport&apos;s incident sheet for investigation. Both you and the reported staff will be contacted if needed.</p>
      <div className="mt-5"><Select label="What happened?" icon="category" value={category} choices={reasons} onChange={setCategory} behind="#fff" /></div>
      <div className="mt-4"><TextBox label="Tell us what happened" hint="When did it happen, and what exactly was said or done?" lines={3} max={600} value={details} onChange={setDetails} behind="#fff" help={details.trim().length < 10 ? "At least 10 characters" : undefined} /></div>
      <Filled icon="send" className="mt-3" disabled={details.trim().length < 10} onClick={() => { change((d) => ({ ...d, reports: [...d.reports, { from: me, about: about.id, category, details: details.trim(), at: Date.now() }] })); setDone(true); }}>Submit report</Filled>
      <p className="mt-2 text-center text-[11px] text-[#78716c]">Reports are confidential. False reports may themselves lead to admin review.</p>
    </Sheet>
  );
}

/** Shown once both sides have agreed, like the app: numbers stay private until then. */
export const CallRow = ({ user }: { user: User }) => (
  <div className="flex items-center gap-2.5 rounded-[10px] border border-[#f59e0b]/35 bg-[#fef5e7] px-3 py-2.5">
    <Icon name="call" size={18} color={C.primary} />
    <span className="min-w-0 flex-1"><span className="block text-[12px] text-[#78716c]">Call {firstName(user.name)}</span><span className="block font-bold">{user.phone}</span></span>
    <button type="button" className={cn(s.press, "min-h-9 rounded-[12px] bg-[#fbdebc] px-3.5 text-[14px] font-bold text-[#4a2c0f]")} onClick={() => say(`This is a demo number, so no call is made to ${firstName(user.name)}.`)}>Call</button>
  </div>
);
