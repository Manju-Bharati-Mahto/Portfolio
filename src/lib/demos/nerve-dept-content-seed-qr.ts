/** The QR codes the demo starts with. Daily counts are invented, and every total on screen is added up from them. */
import { addDays, iso as dayOf } from "./dates.ts";
import { DAY } from "./nerve-dept-content-rules.ts";
import { changeDestination, createQr, setState, setUsage, tokenFor, type NewQr, type QrConfig, type QrData, type QrDestination, type QrEvent, type QrState, type QrStep, type QrSubmission, type QrUsageMode } from "./nerve-dept-content-qrrules.ts";
import type { QrStyle } from "./nerve-dept-content-qrstyle.ts";

const url = (to: string): QrDestination => ({ type: "url", url: to, config: {} });
const page = (type: "profile" | "contact" | "file" | "form", config: QrConfig): QrDestination => ({ type, url: "", config });

interface Plan {
  title: string; to: QrDestination; before?: QrDestination; age: number; by: string; daily: number; state?: QrState; style?: Partial<QrStyle>; ends?: number;
  usage?: [QrUsageMode, number, "none" | "day" | "week" | "month"]; ref?: string; stops?: number;
}
const navy = { dark: "#14305c", eyeColor: "#b7791f" };
const PLANS: Plan[] = [
  { title: "Admissions poster", to: url("https://nerve.demo/apply/spring"), before: url("https://nerve.demo/apply/autumn"), age: 140, by: "vikram", daily: 34, ref: "ADM-01", style: { ...navy, moduleStyle: "rounded", eyeStyle: "rounded", frame: { text: "Apply now", color: "#14305c" } } },
  { title: "Riverside on social", to: page("profile", { displayName: "Riverside University", headline: "Stories from campus, every week", bio: "Follow us for student work, events and open lectures.", links: [{ label: "Campus blog", url: "https://blog.riverside.demo" }, { label: "Photo journal", url: "https://photos.riverside.demo" }, { label: "Events calendar", url: "https://events.riverside.demo" }] }), age: 96, by: "vikram", daily: 19, style: { gradient: { type: "linear", from: "#4338ca", to: "#be185d", angle: 45 }, moduleStyle: "dots", eyeStyle: "circle" } },
  { title: "Open day registration", to: page("form", { displayName: "Open day", form: { intro: "Tell us you are coming and we will keep you a seat.", successMessage: "Thank you. See you on open day.", fields: [{ key: "name", label: "Name", type: "text", required: true }, { key: "email", label: "Email", type: "email", required: true }, { key: "course", label: "Course you like", type: "text", required: false }] } }), age: 12, by: "leena", daily: 9, ends: 4, style: { dark: "#065f46", eyeStyle: "rounded" } },
  { title: "Course brochure", to: page("file", { file: { title: "Course brochure", url: "https://files.riverside.demo/brochure.pdf", format: "PDF", sizeLabel: "4.2 MB" } }), age: 75, by: "farhan", daily: 14, ref: "BRO-07" },
  { title: "Dr. Latha Bhaskar, visiting card", to: page("contact", { contact: { name: "Dr. Latha Bhaskar", title: "Associate professor", org: "Riverside University", email: "latha.bhaskar@nerve.demo", phone: "+91 00000 12345", website: "https://riverside.demo" } }), age: 40, by: "farhan", daily: 3 },
  { title: "Library guest pass", to: url("https://nerve.demo/library/guest-pass"), age: 30, by: "leena", daily: 5, usage: ["total", 60, "none"] },
  { title: "Canteen tea coupon", to: url("https://nerve.demo/canteen/tea"), age: 21, by: "leena", daily: 16, usage: ["recurring", 50, "day"], style: { dark: "#7c2d12", moduleStyle: "dots" } },
  { title: "Design jury vote", to: url("https://nerve.demo/design-jury/vote"), age: 8, by: "farhan", daily: 11 },
  { title: "Alumni dinner reply", to: url("https://nerve.demo/alumni/dinner"), age: 26, by: "vikram", daily: 4, state: "paused", stops: 3 },
  { title: "Hackathon check-in", to: url("https://nerve.demo/hackathon/check-in"), age: 24, by: "farhan", daily: 18, ends: -15, stops: 15 },
  { title: "Convocation photo wall", to: url("https://nerve.demo/convocation/photos"), age: 2, by: "leena", daily: 0, state: "draft" },
  { title: "Old hostel map", to: url("https://nerve.demo/maps/hostel-2023"), age: 300, by: "vikram", daily: 0, state: "archived" },
];
const GUESTS = [["Aditi Barve", "B.Des."], ["Samir Kazi", "Computer Applications"], ["Pooja Reddy", "Nursing"], ["Kunal Seth", ""], ["Irene Thomas", "Law"], ["Manav Gill", "Management"], ["Zoya Mirza", "Architecture"]];

export function seedQr(now: Date): QrData {
  const t0 = now.getTime(), today = dayOf(now);
  let n = 0;
  const id = () => `q${++n}`;
  const step = (me: string, t: number): QrStep => ({ me, id, now: new Date(Math.min(t, t0 - 60_000)).toISOString() });
  let q: QrData = { codes: [], versions: [], audit: [], events: [], submissions: [], pending: [], granted: ["farhan"], needs_approval: true, blocked_hosts: ["free-prizes.demo", "quick-login.demo"] };
  const events: QrEvent[] = [], submissions: QrSubmission[] = [];

  for (const p of PLANS) {
    const born = t0 - p.age * DAY, s = step(p.by, born);
    const made = createQr(q, s, { title: p.title, destination: p.before ?? p.to, mode: p.ends === undefined ? "permanent" : "temporary", expires_at: p.ends === undefined ? null : new Date(t0 + p.ends * DAY).toISOString(), duration_minutes: null, first_access: false, external_ref: p.ref, style: p.style, state: p.state === "draft" ? "draft" : "active" } satisfies NewQr);
    q = made.data;
    const c = made.id;
    if (p.before) q = changeDestination(q, step("vikram", born + 70 * DAY), c, p.to);
    if (p.usage) q = setUsage(q, step(p.by, born + DAY / 12), c, ...p.usage);
    if (p.state === "paused" || p.state === "archived") q = setState(q, step("vikram", t0 - (p.stops ?? 90) * DAY), c, p.state);

    let left = p.usage?.[0] === "total" ? p.usage[1] : Infinity;
    for (let ago = Math.min(p.age, 59); ago >= (p.stops ?? 0) && p.daily; ago--) {
      const day = addDays(today, -ago), weekend = [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
      const scans = Math.round(p.daily * (weekend ? 0.5 : 1) * (0.6 + (tokenFor(`${p.title}${ago}`).charCodeAt(0) % 17) / 20) * (ago ? 1 : 0.4));
      const add = (type: QrEvent["type"], count: number) => { if (count > 0) events.push({ qr_id: c, type, day, count }); };
      const uses = p.usage ? Math.min(left, Math.round(scans * 0.8)) : 0;
      left -= uses;
      add("scan", scans);
      add("redemption", uses);
      if (p.to.type !== "url") add("page_view", Math.round(scans * 0.9));
      if (p.to.type === "profile") add("link_click", Math.round(scans * 0.45));
      if (p.to.type === "file" || p.to.type === "contact") add("download", Math.round(scans * 0.4));
    }
    if (p.to.type === "form") GUESTS.forEach(([name, course], i) => {
      const at = new Date(t0 - (1 + i * 1.4) * DAY);
      submissions.push({ id: id(), qr_id: c, data: { name, email: `${name.toLowerCase().replace(" ", ".")}@nerve.demo`, course }, created_at: at.toISOString() });
      events.push({ qr_id: c, type: "form_submitted", day: dayOf(at), count: 1 });
    });
  }
  const of = (title: string) => q.codes.find((c) => c.title === title)!.id;
  return {
    ...q, submissions, codes: [...q.codes].sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    events,
    pending: [
      { id: id(), qr_id: of("Design jury vote"), destination: url("https://nerve.demo/design-jury/results"), requested_by: "farhan", created_at: new Date(t0 - 5 * DAY / 24).toISOString() },
      { id: id(), qr_id: of("Course brochure"), destination: page("file", { file: { title: "Course brochure, spring", url: "https://files.riverside.demo/brochure-spring.pdf", format: "PDF", sizeLabel: "3.8 MB" } }), requested_by: "farhan", created_at: new Date(t0 - 26 * DAY / 24).toISOString() },
    ],
  };
}
