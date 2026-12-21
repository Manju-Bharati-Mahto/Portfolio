import { useState, type ReactNode } from "react";
import { campuses, categories, clock, designations, vehicleOf, zoneOf, zonesFor, type Category, type Gender, type Role, type User, type Vehicle } from "@/lib/demos/curo";
import { deviceSpot, strikesOf } from "@/lib/demos/curo-rules";
import { cn } from "@/lib/cn";
import { useApp, useData, useMe, useNow } from "./app";
import s from "./curo.module.css";
import { Icon, type IconName } from "./icons";
import { TimePicker } from "./pickers";
import { change, say, useUi } from "./store";
import { Avatar, C, Filled, Opener, Outlined, Page, PickChip, SectionHead, Select, SwitchRow, TextBox, Tile, card, mix } from "./ui";

const saveMe = (me: string, part: Partial<User>, message: string) => change((d) => ({ ...d, users: d.users.map((u) => (u.id === me ? { ...u, ...part } : u)) }), message);

export function Profile() {
  const d = useData();
  const me = useMe();
  const now = useNow();
  const { push, signOut } = useApp();
  const car = vehicleOf(d, me.id);
  const strikes = strikesOf(d, me.id, now);
  const go = <Icon name="right" color="#504539" />;
  const rows = (list: [IconName, string, string, string][]) => <div className="bg-white">{list.map(([icon, title, sub, to]) => <Tile key={to} icon={icon} iconColor={C.primary} title={title} sub={sub} end={go} onClick={() => push(to)} />)}</div>;
  return (
    <Page title="Profile" keep="profile">
      <div className="flex items-center gap-4 p-4 pt-6">
        <span className="relative"><Avatar user={me} size={72} /><button type="button" aria-label="Change photo" title="Change photo" className={cn(s.press, "!absolute -bottom-0.5 -right-0.5 grid size-[26px] place-items-center rounded-full bg-[#f59e0b] text-[#3e2723] shadow-[0_1px_4px_rgba(0,0,0,0.3)]")} onClick={() => push("/onboarding/profile")}><Icon name="camera" size={14} /></button></span>
        <div className="min-w-0"><p className="text-[20px] font-bold">{me.name}</p><p className="text-[13px] text-[#78716c]">{me.email}</p><p className="text-[13px] text-[#78716c]">{me.designation} • {me.department}</p></div>
      </div>
      <SectionHead title="Quick stats" />
      <div className="grid grid-cols-2 gap-3 px-4">
        {([["eco", me.points, "Green points", C.primary], ["warning", strikes, "Strikes (30d)", strikes ? C.warn : C.muted]] as const).map(([icon, n, label, color]) => <div key={label} className="flex items-center gap-2.5 rounded-[12px] border border-[#f1e5c0] bg-white p-3.5"><Icon name={icon} color={color} /><div><p className="text-[18px] font-extrabold">{n}</p><p className="text-[12px] text-[#78716c]">{label}</p></div></div>)}
      </div>
      <SectionHead title="My setup" />
      {rows([["homeOutlined", "Home pickup zone", zoneOf(d, me.home)?.name ?? "Not set", "/onboarding/zones"], ["carOutlined", "Vehicle", car ? `${car.model} • ${car.plate}` : "Add a vehicle to offer rides", "/onboarding/vehicle"], ["tune", "Preferences & timings", "Role, gender filter, morning & evening windows, office days", "/onboarding/role"]])}
      <SectionHead title="Activity" />
      {rows([["eco", "Sustainability", "Your carbon impact", "/sustainability"], ["trophyOutlined", "Rewards & badges", `${me.points} points earned`, "/rewards"], ["shield", "Safety", "SOS, reporting, cancellation policy", "/safety"], ["settings", "Settings", "Notifications, quiet hours, account", "/settings"], ...(me.admin ? [["verifiedUser", "Admin dashboard", "Demand, users, strikes, SOS log", "/admin"] as [IconName, string, string, string]] : [])])}
      <div className="p-4 pb-6 pt-8"><Outlined icon="logout" onClick={signOut}>Sign out</Outlined></div>
    </Page>
  );
}

/** The layout shared by the four edit pages. */
function Edit({ title, sub, save, onSave, disabled, children }: { title: string; sub: string; save: string; onSave: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Page back title={title} foot={<div className="shrink-0 px-6 pb-5 pt-3"><Filled disabled={disabled} onClick={onSave}>{save}</Filled></div>}>
      <div className="px-6 pb-2 pt-5"><h2 className="text-[22px] font-bold leading-tight">{title}</h2><p className="mb-5 mt-1.5 text-[#78716c]">{sub}</p>{children}</div>
    </Page>
  );
}

export function EditProfile() {
  const me = useMe();
  const { back } = useApp();
  const [f, setF] = useState(me);
  const set = (part: Partial<User>) => setF({ ...f, ...part });
  const save = () => {
    const missing = !f.name.trim() ? "Add your full name to continue." : !f.department.trim() ? "Add your department to continue." : f.phone.replace(/\D/g, "").length < 10 ? "Enter a 10-digit mobile number to continue." : null;
    if (missing) return say(missing, true);
    saveMe(me.id, { name: f.name.trim(), department: f.department.trim(), designation: f.designation, phone: f.phone.trim(), gender: f.gender, campus: f.campus, photo: f.photo }, "Profile saved.");
    back();
  };
  return (
    <Edit title="Your profile" sub="A real photo helps colleagues recognise you at the pickup zone." save="Save profile" onSave={save}>
      <div className="mb-6 flex flex-col items-center">
        <span className="relative rounded-full border-2 border-[#f59e0b]"><Avatar user={f} size={106} /><button type="button" aria-label="Change photo" title="Change photo" className={cn(s.press, "!absolute bottom-0 right-0 grid size-[34px] place-items-center rounded-full bg-[#f59e0b] text-[#3e2723] shadow-[0_1px_4px_rgba(0,0,0,0.3)]")} onClick={() => set({ photo: f.photo + 1 })}><Icon name="camera" size={18} /></button></span>
        <p className="mt-2.5 text-center text-[12px] font-semibold text-[#78716c]">Tap the camera icon to change. The demo has drawn pictures only.</p>
      </div>
      <div className="space-y-4">
        <TextBox label="Full name" value={f.name} onChange={(name) => set({ name })} />
        <TextBox label="Department" value={f.department} onChange={(department) => set({ department })} />
        <Select label="Designation" value={f.designation} choices={designations.map((v) => ({ value: v as string, name: v }))} onChange={(designation) => set({ designation })} />
        <TextBox label="Mobile number" type="tel" value={f.phone} onChange={(phone) => set({ phone })} />
        <Select<Gender> label="Gender" value={f.gender} choices={[{ value: "female", name: "Female" }, { value: "male", name: "Male" }]} onChange={(gender) => set({ gender })} />
        <Select label="Campus" value={f.campus} choices={campuses.map((v) => ({ value: v, name: v }))} onChange={(campus) => set({ campus })} />
      </div>
    </Edit>
  );
}

const roles: { value: Role; title: string; text: string; icon: IconName }[] = [
  { value: "passenger", title: "Passenger", text: "I want to book rides from RU staff drivers.", icon: "seatOutlined" },
  { value: "driver", title: "Driver", text: "I drive to campus and can offer seats.", icon: "carOutlined" },
  { value: "both", title: "Both", text: "I alternate between driving and riding.", icon: "syncAlt" },
];
/** A row you choose, with an amber edge and a tick when it is the one. */
const Pick = ({ on, icon, title, text, onClick, big }: { on: boolean; icon: IconName; title: string; text?: string; onClick: () => void; big?: boolean }) => (
  <button type="button" role="radio" aria-checked={on} className={cn(s.press, "flex w-full items-center gap-3 text-left", big ? "rounded-[16px] p-4" : "rounded-[12px] px-3 py-3")} style={{ background: on ? "#fffaf2" : "#fff", boxShadow: `inset 0 0 0 ${on ? 2 : 1}px ${on ? C.primary : C.line}` }} onClick={onClick}>
    <Icon name={icon} color={on ? C.primary : C.muted} /><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span>{text && <span className="block text-[13px] text-[#78716c]">{text}</span>}</span>{on && <Icon name="checkCircle" color={C.primary} />}
  </button>
);

export function EditRole() {
  const me = useMe();
  const { back } = useApp();
  const [f, setF] = useState({ role: me.role, morning: me.morning, evening: me.evening, sameGender: me.sameGender });
  const [open, setOpen] = useState<"morning" | "evening" | null>(null);
  return (
    <Edit title="How will you commute?" sub="You can change this later from your profile." save="Save preferences" onSave={() => { useUi.getState().set({ find: null, ridesTab: null }); saveMe(me.id, f, "Preferences saved."); back(); }}>
      <div role="radiogroup" aria-label="Role" className="space-y-2">{roles.map((r) => <Pick key={r.value} big on={f.role === r.value} icon={r.icon} title={r.title} text={r.text} onClick={() => setF({ ...f, role: r.value })} />)}</div>
      <section className={cn(card, "mt-6 p-4")}>
        <h3 className="mb-4 font-semibold">Commute timing</h3>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1"><Opener label="Morning arrival" value={clock(f.morning)} behind="#fff" onClick={() => setOpen("morning")} /></div>
          <div className="min-w-0 flex-1"><Opener label="Evening departure" value={clock(f.evening)} behind="#fff" onClick={() => setOpen("evening")} /></div>
        </div>
      </section>
      <div className="-mx-4 mt-3"><SwitchRow on={f.sameGender} onChange={(sameGender) => setF({ ...f, sameGender })} title="Same-gender travel only" sub="We will only surface rides with passengers/drivers of the same gender." /></div>
      {open && <TimePicker value={f[open]} onPick={(t) => setF({ ...f, [open]: t })} onClose={() => setOpen(null)} />}
    </Edit>
  );
}

export function EditVehicle() {
  const d = useData();
  const me = useMe();
  const { back } = useApp();
  const old = vehicleOf(d, me.id);
  const [f, setF] = useState<Vehicle>(old ?? { owner: me.id, model: "", color: "", plate: "", category: "car", fuel: "petrol", kmPerLitre: 15 });
  const set = (part: Partial<Vehicle>) => setF({ ...f, ...part });
  const save = () => {
    const missing = !f.model.trim() ? "Add the model (e.g. Maruti Swift)." : f.plate.trim().length < 6 ? "Registration plate must be at least 6 characters." : null;
    if (missing) return say(missing, true);
    const made = { ...f, model: f.model.trim(), color: f.color.trim() || "Colour not given", plate: f.plate.trim().toUpperCase() };
    change((x) => ({ ...x, vehicles: [...x.vehicles.filter((v) => v.owner !== me.id), made] }), "Vehicle saved.");
    back();
  };
  return (
    <Edit title="Your vehicle" sub="Required so passengers know what to look for." save="Save vehicle" onSave={save}>
      <div className="space-y-4">
        <Select<Category> label="Vehicle type" icon="commute" value={f.category} choices={(Object.keys(categories) as Category[]).map((v) => ({ value: v, name: categories[v].name }))} onChange={(category) => set({ category })} />
        <TextBox label="Model" hint="Maruti Swift" value={f.model} onChange={(model) => set({ model })} />
        <TextBox label="Color" value={f.color} onChange={(color) => set({ color })} />
        <TextBox label="Registration" hint="GJ 00 DM 1234" value={f.plate} onChange={(plate) => set({ plate })} />
        <p className="flex items-center gap-2.5 rounded-[12px] p-3" style={{ background: mix(C.primary, 8) }}><Icon name="seatOutlined" size={20} color={C.primary} /><b className="flex-1">Passenger seats: {categories[f.category].seats}</b><span className="text-[12px] text-[#78716c]">Set by vehicle type</span></p>
      </div>
    </Edit>
  );
}

export function EditZones() {
  const d = useData();
  const me = useMe();
  const { back, push } = useApp();
  const [home, setHome] = useState(me.home);
  const [days, setDays] = useState(me.days);
  const pinned = home?.startsWith("gps_home") ?? false;
  return (
    <Edit title="Your home pickup zone" sub="Pick the named zone closest to where you live." save="Save" disabled={!home} onSave={() => { useUi.getState().set({ find: null }); saveMe(me.id, { home, days }, "Home pickup zone saved."); back(); }}>
      <div role="radiogroup" aria-label="Home pickup zone" className="space-y-2">
        <Pick on={pinned} icon="myLocation" title="Use my current location" text={pinned ? zoneOf(d, home)?.name : "Capture your home GPS once and reuse it as pickup."} onClick={() => { useUi.getState().set({ pick: { for: "home", at: deviceSpot(d, me) } }); push("/pickup/map"); }} />
        {zonesFor(d, me.id).filter((z) => !z.owner).map((z) => <Pick key={z.id} on={home === z.id} icon="placeOutlined" title={z.name} onClick={() => setHome(z.id)} />)}
      </div>
      <h3 className="mt-6 font-semibold">Office days</h3>
      <p className="mb-3 mt-1 text-[13px] text-[#78716c]">We will only suggest rides on the days you are on campus.</p>
      <div className="flex flex-wrap gap-2 pb-2">{["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name, i) => <PickChip key={name} on={days.includes(i + 1)} onClick={() => setDays(days.includes(i + 1) ? days.filter((x) => x !== i + 1) : [...days, i + 1].sort())}><span aria-label={name}>{name[0]}</span></PickChip>)}</div>
    </Edit>
  );
}
