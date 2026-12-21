import { useEffect, useState, type ReactNode } from "react";
import { RULES, ago, clock, rideOf, type NoticeKind } from "@/lib/demos/curo";
import { deviceSpot, green } from "@/lib/demos/curo-rules";
import { placeName } from "@/lib/demos/curo-map";
import { cn } from "@/lib/cn";
import { useApp, useData, useMe, useNow } from "./app";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { TimePicker } from "./pickers";
import { change, say } from "./store";
import { C, Dialog, Empty, Filled, IconButton, Outlined, Page, Plain, SectionHead, Spinner, Tile, mix } from "./ui";

const kinds: Record<NoticeKind, [IconName, string]> = { rideConfirmed: ["checkCircle", C.good], rideCreated: ["addRoad", C.primary], driverDeparted: ["car", C.primary], estimatedArrival: ["schedule", C.warn], rideCancelled: ["cancel", C.bad], newJoinRequest: ["personAdd", C.accent], broadcast: ["campaign", C.primary], rideReminder: ["alarm", C.primary], ratingRequest: ["star", C.accent], chatMessage: ["chat", C.primary] };
export function Notices() {
  const d = useData();
  const now = useNow();
  const { me, push } = useApp();
  const list = d.notices.filter((n) => n.user === me).sort((a, b) => b.at - a.at);
  const read = (id?: string) => change((x) => ({ ...x, notices: x.notices.map((n) => (n.user === me && (!id || n.id === id) ? { ...n, read: true } : n)) }));
  return (
    <Page back title="Notifications" actions={list.some((n) => !n.read) && <Plain onClick={() => read()}>Mark all read</Plain>}>
      {!list.length ? (
        <div className="grid min-h-full place-items-center"><Empty icon="bell" title="No notifications yet" text="Booking updates, trip reminders and broadcasts will land here." /></div>
      ) : (
        <ul className="divide-y divide-[#f1e5c0]">
          {list.map((n) => {
            const [icon, color] = kinds[n.kind];
            const to = n.kind === "chatMessage" ? (n.peer ? `/chat/dm/${n.peer}` : `/trip/${n.ride}/chat`) : n.ride && rideOf(d, n.ride) ? `/rides/${n.ride}` : null;
            return (
              <li key={n.id}>
                <button type="button" className={cn(s.press, "flex w-full items-center gap-4 py-2.5 pl-4 pr-5 text-left")} style={{ background: n.read ? "#fff" : "#fef3df" }} onClick={() => { read(n.id); if (to) push(to); }}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: mix(color, 15), color }}><Icon name={icon} size={20} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span><span className="block text-[#504539]">{n.body}</span></span>
                  <span className="shrink-0 self-start pt-1 text-[11px] text-[#78716c]">{ago(n.at, now)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}

export function Safety() {
  const { push } = useApp();
  return (
    <Page back title="Safety">
      <div className="m-4 flex items-center gap-3 rounded-[16px] bg-[#b91c1c]/10 p-4"><Icon name="sos" size={32} color={C.bad} /><div className="min-w-0 flex-1"><p className="font-bold">Emergency SOS</p><p className="mt-0.5 text-[12px] text-[#78716c]">One-tap alert to RU Security with your live location.</p></div><Filled red small onClick={() => push("/sos")}>Open</Filled></div>
      <div className="bg-white">
        <Tile icon="wc" iconColor={C.pink} title="Same-gender travel filter" sub="Available as a top-level filter on every ride card and search." />
        <Tile icon="shareLocation" iconColor={C.primary} title="Live trip sharing" sub="During an active trip you can share your location with any contact." />
        <Tile icon="block" iconColor={C.primary} title="Report a colleague" sub="Report serious incidents to admin from the menu on any ride." />
        <Tile icon="starOutlined" iconColor={C.primary} title="Post-trip ratings" sub="Passengers rate each trip. Repeated low ratings trigger admin review." />
        <Tile icon="verifiedUser" iconColor={C.primary} title="Closed network" sub="Only HR-verified RU staff have access to CURO." />
      </div>
      <div className="p-4 pb-6"><Outlined icon="policy" className="!px-3 !text-[15px]" onClick={() => push("/settings/cancellation")}>View no-show &amp; cancellation policy</Outlined></div>
    </Page>
  );
}

export function Sos() {
  const d = useData();
  const me = useMe();
  const { back } = useApp();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  useEffect(() => {
    if (state !== "sending") return;
    const t = setTimeout(() => {
      change((x) => ({ ...x, alerts: [...x.alerts, { user: me.id, at: Date.now(), spot: deviceSpot(x, me) }] }));
      setState("sent");
    }, 900);
    return () => clearTimeout(t);
  }, [state, me]);
  return (
    <div className={cn("flex h-full flex-col overflow-y-auto bg-[#b91c1c] text-white", s.body)}>
      <div className="flex min-h-14 shrink-0 items-center gap-3 pl-1"><IconButton icon="back" label="Back" onClick={back} /><h1 className="text-[18px] font-semibold">Emergency SOS</h1></div>
      <div className="flex flex-1 flex-col items-center p-6 pt-3 text-center">
        <Icon name="warning" size={64} />
        <p className="mt-4 text-[22px] font-bold leading-tight">You are about to alert RU Security</p>
        <p className="mb-6 mt-2 text-white/85">Your live location, contact details, and trip context are recorded to a secure incident log for RU Security to investigate.</p>
        <span className="flex-1" />
        {state === "sent" ? (
          <p role="status" className="flex w-full items-center gap-3 rounded-[12px] bg-white p-4 text-left font-semibold text-[#3e2723]"><Icon name="checkCircle" color={C.good} />Alert logged near {placeName(deviceSpot(d, me))}. This is a demo, so no one has been contacted.</p>
        ) : (
          <button type="button" disabled={state === "sending"} className={cn(s.press, "grid min-h-[52px] w-full place-items-center rounded-[12px] bg-white text-[16px] font-extrabold text-[#b91c1c]")} onClick={() => setState("sending")}>{state === "sending" ? <Spinner /> : "Send SOS alert"}</button>
        )}
        <button type="button" className={cn(s.press, "mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border border-white text-[16px] font-semibold")} onClick={() => say("This is a demo, so no call is made to RU Security.")}><Icon name="call" size={20} />Call RU Security</button>
        <button type="button" className={cn(s.press, "mt-2 min-h-10 rounded-full px-4 font-medium")} onClick={back}>{state === "sent" ? "Done" : "Cancel"}</button>
      </div>
    </div>
  );
}

const Label = ({ children }: { children: ReactNode }) => <h2 className="px-4 pb-2 pt-4 text-[13px] font-bold text-[#78716c]">{children}</h2>;
export function Settings() {
  const me = useMe();
  const { push, signOut } = useApp();
  const [open, setOpen] = useState<"quietStart" | "quietEnd" | "privacy" | "delete" | null>(null);
  const remove = () => {
    change((d) => {
      const mine = d.rides.filter((r) => r.driver === me.id).map((r) => r.id);
      return { ...d, vehicles: d.vehicles.filter((v) => v.owner !== me.id), rides: d.rides.filter((r) => r.driver !== me.id), bookings: d.bookings.filter((b) => b.passenger !== me.id && !mine.includes(b.ride)), notices: d.notices.filter((n) => n.user !== me.id), strikes: d.strikes.filter((x) => x.user !== me.id), users: d.users.map((u) => (u.id === me.id ? { ...u, points: 0, home: null, photo: 0 } : u)) };
    });
    signOut();
    say("Your account has been deleted. This demo login still works, with an empty account.");
  };
  return (
    <Page back title="Settings">
      <Label>Notifications</Label>
      <div className="bg-white">
        <Tile icon="quietOn" title="Quiet hours start" sub={clock(me.quietStart)} end={<Icon name="right" />} onClick={() => setOpen("quietStart")} />
        <Tile icon="quietOff" title="Quiet hours end" sub={clock(me.quietEnd)} end={<Icon name="right" />} onClick={() => setOpen("quietEnd")} />
      </div>
      <Label>Policy</Label>
      <div className="bg-white"><Tile icon="policy" title="No-show & cancellation policy" end={<Icon name="right" />} onClick={() => push("/settings/cancellation")} /></div>
      <Label>Account</Label>
      <div className="bg-white">
        <Tile icon="privacy" title="Privacy policy" end={<Icon name="openInNew" size={18} />} onClick={() => setOpen("privacy")} />
        <Tile icon="deleteForever" iconColor={C.bad} color={C.bad} title="Delete account" sub="Permanently removes your profile, rides and bookings." onClick={() => setOpen("delete")} />
      </div>
      <Label>About</Label>
      <p className="px-4 pb-6 text-[#78716c]">CURO v1.6.0<br />Built for Riverside University staff.</p>
      {(open === "quietStart" || open === "quietEnd") && <TimePicker value={me[open]} onPick={(t) => change((d) => ({ ...d, users: d.users.map((u) => (u.id === me.id ? { ...u, [open]: t } : u)) }), "Quiet hours saved.")} onClose={() => setOpen(null)} />}
      {open === "privacy" && (
        <Dialog title="Location & privacy" onClose={() => setOpen(null)} actions={<Filled data-first onClick={() => setOpen(null)}>Continue</Filled>}>
          <p>CURO uses your location only while you use the app to:</p>
          <ul className="my-2 list-disc space-y-1 pl-5"><li>match you with carpools on your route</li><li>show nearby drivers and set your pickup</li><li>share your live trip location when you choose to</li></ul>
          <p>CURO never collects your location in the background.</p>
          <p className="mt-3 text-[13px]">The phone app opens its full policy on the web. This demo never asks for your real location.</p>
        </Dialog>
      )}
      {open === "delete" && <Dialog title="Delete account?" onClose={() => setOpen(null)} actions={<><Plain data-first onClick={() => setOpen(null)}>Keep account</Plain><Filled red onClick={remove}>Delete</Filled></>}>This permanently deletes your profile, vehicle, rides, bookings and notifications, and removes your sign-in. This cannot be undone.</Dialog>}
    </Page>
  );
}

const rules: [IconName, string, string, string][] = [
  ["checkCircleOutlined", C.good, `Cancel ${RULES.freeCancelHours}+ hours before`, "No penalty. Tell your driver as early as possible."],
  ["warning", C.warn, `Cancel less than ${RULES.freeCancelHours} hours before`, "One strike added to your account."],
  ["personOff", C.bad, "No-show without cancellation", "Two strikes added to your account."],
  ["block", C.bad, `${RULES.strikesToSuspend} strikes within ${RULES.strikeDays} days`, "Account temporarily suspended. Contact transport admin to reinstate."],
];
export const Policy = () => (
  <Page back title="Cancellation policy">
    <div className="p-4">
      <ul className="space-y-3">{rules.map(([icon, color, title, text]) => <li key={title} className="flex items-start gap-3 rounded-[12px] border border-[#f1e5c0] bg-white p-3.5"><Icon name={icon} color={color} /><div><p className="font-bold">{title}</p><p className="mt-1 text-[13px] text-[#78716c]">{text}</p></div></li>)}</ul>
      <p className="mt-5 text-[#78716c]">Admin may override or clear strikes manually based on context. The full policy is described in the staff handbook.</p>
    </div>
  </Page>
);

const board = [["Computer Science", 396], ["Mechanical Engineering", 342], ["Pharmacy", 287], ["Business", 233], ["Administration", 174]] as const;
export function Sustainability() {
  const me = useMe();
  const g = green(me.points);
  return (
    <Page back title="Sustainability">
      <div className="m-4 rounded-[16px] bg-[#4a2c0f] p-5 text-white">
        <p className="text-[13px] text-white/75">Your green commute impact</p>
        <p className="mt-1 text-[28px] font-extrabold leading-tight tracking-normal">{g.co2.toFixed(1)} kg CO₂ saved</p>
        <div className="mt-4 grid grid-cols-3 gap-3">{[[`${g.litres.toFixed(1)} L`, "Fuel saved"], [g.trees.toFixed(2), "Trees / year"], [String(g.trips), "Trips shared"]].map(([v, l]) => <div key={l} className="rounded-[10px] bg-white/15 p-3"><p className="text-[18px] font-bold">{v}</p><p className="text-[11px] text-white/80">{l}</p></div>)}</div>
      </div>
      <SectionHead title="Department leaderboard" />
      <ol className="mb-6 bg-white">{board.map(([name, kg], i) => <li key={name}><Tile title={<span className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-full text-[14px] font-bold" style={{ background: mix(C.primary, 15), color: C.soft }}>{i + 1}</span>{name}</span>} end={<b>{kg} kg</b>} /></li>)}</ol>
    </Page>
  );
}

const badges: [string, IconName, number][] = [["First Ride", "rocket", 0], ["10-Trip Milestone", "flag", 200], ["50-Trip Veteran", "medal", 1000], ["Green Champion", "eco", 2500]];
export function Rewards() {
  const { points } = useMe();
  return (
    <Page back title="Rewards">
      <div className="m-4 flex items-center gap-4 rounded-[16px] border border-[#f1e5c0] bg-white p-5"><span className="rounded-[12px] p-3" style={{ background: mix(C.accent, 15), color: C.accent }}><Icon name="trophy" size={32} /></span><div><p className="text-[32px] font-extrabold leading-tight tracking-normal">{points}</p><p className="text-[#78716c]">Green points earned</p></div></div>
      <SectionHead title="Badges" />
      <ul className="flex flex-wrap gap-3 px-4 pb-4">
        {badges.map(([name, icon, need]) => {
          const got = points >= need;
          return <li key={name} className="flex w-[100px] flex-col items-center rounded-[12px] border p-3 text-center" style={{ color: got ? C.accent : C.muted, background: got ? mix(C.accent, 10) : C.bg, borderColor: got ? mix(C.accent, 40) : C.line }}><Icon name={icon} size={32} /><p className="mt-1.5 text-[11px] font-semibold">{name}</p>{!got && <p className="mt-0.5 text-[10px]">{need} pts</p>}<span className="sr-only">{got ? "Earned" : "Not earned yet"}</span></li>;
        })}
      </ul>
      <SectionHead title="How points add up" />
      <p className="px-4 pb-6 text-[#78716c]">Drivers earn {RULES.driverPoints} points for a completed trip with passengers. Passengers earn {RULES.passengerPoints}.</p>
    </Page>
  );
}
