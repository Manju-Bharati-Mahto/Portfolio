/**
 * Branding Operations' starting records, all invented. The story is played through the same rules the pages use,
 * so stock, statuses and the activity log agree from the first screen.
 */
import { addDays, iso } from "./dates.ts";
import { ORGANISATION, STORE_ROOM, type Frame, type Institute, type OpsData, type PhotoPhase, type RequestForm, type Vendor } from "./nerve-dept-ops.ts";
import * as act from "./nerve-dept-ops-rules.ts";

const LEENA = "Naina Fernandes", ROHIT = "Rohit Nambiar";

/** A small drawing that stands in for a photograph: a wall on campus before, during and after the work. */
export function sitePhoto(phase: PhotoPhase, hue: number, text: string) {
  const panel = { before: `<rect x="60" y="62" width="200" height="86" fill="none" stroke="#8b94a3" stroke-width="3" stroke-dasharray="9 7"/>`, during: `<rect x="60" y="62" width="200" height="86" fill="#cfd6e0"/><rect x="60" y="62" width="104" height="86" fill="hsl(${hue} 62% 42%)"/><path d="M196 190 220 48M232 190 246 48M201 160h34M206 128h33M212 96h29" stroke="#7a5a35" stroke-width="5"/>`, after: `<rect x="60" y="62" width="200" height="86" fill="hsl(${hue} 62% 42%)"/><rect x="60" y="130" width="200" height="18" fill="hsl(${hue} 62% 30%)"/><text x="160" y="106" font-family="sans-serif" font-size="21" font-weight="700" fill="#fff" text-anchor="middle">${text}</text>` }[phase];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#dfe8f1"/><rect y="34" width="320" height="156" fill="#f1ead9"/><path d="M0 34h320M0 190h320" stroke="#c9bfa6" stroke-width="3"/><rect y="190" width="320" height="50" fill="#b9bfb4"/>${panel}</svg>`)}`;
}
/** Printed material on an office table. */
export const parcelPhoto = (hue: number) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#e9e4da"/><rect y="168" width="320" height="72" fill="#b08d63"/>${[0, 1, 2, 3].map((i) => `<rect x="${86 + i * 3}" y="${150 - i * 13}" width="146" height="15" fill="hsl(${hue} 55% ${88 - i * 7}%)" stroke="hsl(${hue} 35% 45%)"/>`).join("")}<rect x="98" y="66" width="140" height="42" fill="#fff" stroke="hsl(${hue} 35% 45%)"/><rect x="112" y="78" width="80" height="7" fill="hsl(${hue} 60% 45%)"/><rect x="112" y="91" width="110" height="4" fill="#b6bcc6"/></svg>`)}`;

const institutes: Institute[] = ([
  ["eng", "Riverside School of Engineering", "Faculty of Engineering"], ["comp", "Riverside School of Computing", "Faculty of Engineering"], ["arch", "Riverside School of Architecture", "Faculty of Design"],
  ["design", "Riverside School of Design", "Faculty of Design"], ["nurs", "Riverside School of Nursing", "Faculty of Health Sciences"], ["physio", "Riverside School of Physiotherapy", "Faculty of Health Sciences"],
  ["pharm", "Riverside School of Pharmacy", "Faculty of Health Sciences"], ["biz", "Riverside Business School", "Faculty of Management"], ["law", "Riverside School of Law", "Faculty of Law"],
  ["agri", "Riverside School of Agriculture", "Faculty of Agriculture"], ["arts", "Riverside School of Performing Arts", "Faculty of Arts"], ["adm", "Admissions Office", ORGANISATION],
  ["life", "Student Life Office", ORGANISATION], ["lib", "Central Library", ORGANISATION], ["eve", "Riverside Evening College", "Faculty of Management"],
] as const).map(([id, name, faculty]) => ({ id, name, faculty, active: id !== "eve" }));

const vendors: Vendor[] = ([
  ["konark", "Konark Signage Works", "+91 00000 21104", "Plot 18, Mill Lane Estate"], ["shore", "Shoreline Print House", "+91 00000 21137", "2 Dock Lane, Riverside"],
  ["meghdoot", "Meghdoot Flex and Frames", "+91 00000 21152", "Shop 9, Old Market Road"], ["lotus", "Blue Lotus Fabricators", "+91 00000 21189", "Shed 4, Canal Road"],
  ["pixel", "Pixel and Ply Displays", "+91 00000 21216", "Unit 31, Trade Centre"], ["anvi", "Anvi Digital Prints", "+91 00000 21243", "Station Road"],
] as const).map(([id, name, phone, address]) => ({ id, name, phone, address, active: true }));

const lines: [string, number][] = [["6x3 ft", 12], ["9x6 ft", 8], ["5x4 ft", 7], ["12x9 ft", 5], ["15x3 ft pillar", 6], ["Roll-up stand", 9], ["Box stand", 5], ["Easel board", 4], ["Selfie booth", 2]];

/** Starts everything off as it stands at `now`. */
export function seedOps(now: Date): OpsData {
  const today = iso(now);
  const day = (n: number) => addDays(today, n);
  const at = (daysAgo: number, time: string) => {
    const t = new Date(now);
    t.setDate(t.getDate() - daysAgo);
    t.setHours(Number(time.slice(0, 2)), Number(time.slice(3)), 0, 0);
    return t.toISOString();
  };
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

  let n = 0;
  const frames: Frame[] = lines.flatMap(([size, count]) => Array.from({ length: count }, () => size)).map((size, i) => ({
    id: `f${i + 1}`, asset_id: `RU-BR-${String(i + 1).padStart(3, "0")}`, size, status: "available", condition: "Good", location: STORE_ROOM, institute_id: null, created_at: at(120, "10:00"),
  }));
  let d: OpsData = {
    profile: { full_name: LEENA, email: "brandops@nerve.demo", department: "Brand Operations", phone: "+91 00000 21010", photo: "" },
    institutes, vendors, frames, allocations: [], requests: [], quotations: [], workOrders: [], visits: [], photos: [], deliveries: [], activity: [],
    sheet: { lines, stated: lines.reduce((sum, [, n]) => sum + n, 0) }, readNotices: [],
  };
  const step = (when: string, by: string, ...changes: act.Change[]) => { for (const change of changes) d = change(d, { at: when, by, id: () => `s${++n}` }); };
  /** A change to something named by its reference, which only exists once the earlier steps have run */
  const on = (reference: string, change: (id: string) => act.Change): act.Change => (data, c) => {
    const found = [...data.requests, ...data.quotations, ...data.workOrders, ...data.deliveries].find((x) => x.reference === reference) ?? data.frames.find((x) => x.asset_id === reference);
    if (!found) throw new Error(`The starting records have no ${reference}`);
    return change(found.id)(data, c);
  };
  const need = (institute_id: string, required: number, work_type: string, size: string, location: string, description: string, quantity = 1, priority: RequestForm["priority"] = "normal") =>
    act.addRequest({ institute_id, required_date: day(required), work_type, size, location, description, quantity, priority });
  const quote = (request: string, vendor_id: string, amount: number, quoted: number, notes = "") => on(request, (id) => act.addQuotation(id, { vendor_id, amount, quote_date: day(quoted), notes }));
  const out = (asset: string, institute_id: string, location: string, event: string, from: number, until: number) => on(`RU-BR-${asset}`, (frame_id) => act.allocateFrame({ frame_id, institute_id, location, event, from_date: day(from), until_date: day(until) }));
  const back = (asset: string, condition = "Good", remarks = "", location = STORE_ROOM) => on(`RU-BR-${asset}`, (id) => act.returnFrame(id, { condition, location, remarks }));
  const yes = (quotation: string, why: string) => on(quotation, (id) => act.decideQuotation(id, "approved", why));
  const order = (request: string, assigned: number, text: string) => on(request, (id) => act.addWorkOrder(id, day(assigned), text));
  const move = (ref: string, next: Parameters<typeof act.moveWorkOrder>[1]) => on(ref, (id) => act.moveWorkOrder(id, next));
  const photo = (ref: string, phase: PhotoPhase, hue: number, text: string) => on(ref, (id) => act.addPhotos(id, phase, [{ src: sitePhoto(phase, hue, text), name: `${ref.toLowerCase()}-${phase}.jpg` }]));
  const parcel = (institute_id: string, material_type: string, description: string, quantity: number, vendor_id: string | null, expected: number, remarks = "", hue?: number) =>
    act.addDelivery({ institute_id, material_type, description, quantity, vendor_id, expected_date: day(expected), remarks, images: hue === undefined ? [] : [{ src: parcelPhoto(hue), name: "proof.jpg" }] });

  step(at(46, "10:20"), LEENA, need("adm", -30, "Frame / Branding", "12x9 ft", "Main Gate", "Admissions arch panel and side boards for the new intake", 2, "high"));
  step(at(45, "12:05"), ROHIT, quote("REQ-0001", "konark", 48500, -45, "Includes fitting"), quote("REQ-0001", "lotus", 53200, -45));
  step(at(44, "16:30"), LEENA, yes("QT-0001", "Lowest quote"), order("REQ-0001", -43, "Fabricate and fit the admissions arch panel"));
  step(at(43, "09:15"), ROHIT, out("029", "adm", "Main Gate", "Admissions open day", -43, -36), out("001", "adm", "Reception", "Admissions open day", -43, -36));
  step(at(42, "09:40"), ROHIT, on("WO-0001", (id) => act.checkIn(id, "Two fitters, one ladder")), photo("WO-0001", "before", 205, ""), move("WO-0001", "in_progress"));
  step(at(42, "15:10"), ROHIT, photo("WO-0001", "after", 205, "ADMISSIONS"), move("WO-0001", "completed"), on("WO-0001", act.checkOut));
  step(at(41, "11:00"), LEENA, move("WO-0001", "verified"), move("WO-0001", "closed"));
  step(at(38, "11:25"), LEENA, need("law", -24, "Signage", "6x3 ft", "Moot court entrance", "Name board for the moot court"));
  step(at(36, "14:10"), ROHIT, quote("REQ-0002", "pixel", 12400, -36), quote("REQ-0002", "konark", 11800, -36, "Acrylic letters"));
  step(at(35, "17:45"), ROHIT, back("029"), back("001", "Good", "One corner clip replaced"));
  step(at(34, "10:30"), LEENA, yes("QT-0004", "Lowest quote"), order("REQ-0002", -33, "Acrylic name board with lights"));
  step(at(33, "10:10"), ROHIT, parcel("nurs", "Certificate", "Skill lab completion certificates", 180, "shore", -28, "", 210));
  step(at(31, "10:00"), ROHIT, on("WO-0002", (id) => act.checkIn(id)), move("WO-0002", "in_progress"), photo("WO-0002", "before", 280, ""), photo("WO-0002", "after", 280, "MOOT COURT"));
  step(at(31, "12:20"), ROHIT, move("WO-0002", "completed"), on("WO-0002", act.checkOut));
  step(at(30, "09:30"), LEENA, move("WO-0002", "verified"), move("WO-0002", "closed"));
  step(at(29, "12:00"), ROHIT, on("DEL-0001", act.receiveDelivery), on("DEL-0001", act.notifyDelivery));
  step(at(28, "15:40"), ROHIT, on("DEL-0001", (id) => act.collectDelivery(id, "Sister Mary Thomas")));
  step(at(27, "10:45"), LEENA, need("lib", -20, "Repair / Maintenance", "", "Reading hall", "Refix two loose notice boards", 2));
  step(at(26, "09:20"), ROHIT, out("013", "arts", "Open air theatre", "Folk music evening", -26, -23), out("039", "arts", "Theatre foyer", "Folk music evening", -26, -23), out("040", "arts", "Theatre foyer", "Folk music evening", -26, -23));
  step(at(24, "16:15"), LEENA, on("REQ-0003", (id) => act.completeRequest(id, "Refixed by the campus team, no vendor needed")));
  step(at(22, "11:10"), ROHIT, back("013"), back("039"), back("040", "Needs repair", "Base wobbles", "Repair bench"));
  step(at(21, "10:05"), LEENA, need("eng", 4, "Frame / Branding", "9x6 ft", "Block A foyer", "Project expo backdrop and stage front", 1, "high"), need("design", -2, "Installation", "15x3 ft pillar", "Studio corridor", "Pillar wraps for the student show", 4));
  step(at(20, "13:30"), ROHIT, quote("REQ-0004", "meghdoot", 27600, -20), quote("REQ-0004", "lotus", 31400, -20), quote("REQ-0005", "shore", 18900, -19), quote("REQ-0005", "pixel", 19750, -19, "Matt finish"));
  step(at(18, "15:20"), LEENA, yes("QT-0005", "Lowest quote"), yes("QT-0007", "Lowest quote and quickest date"));
  step(at(17, "10:00"), LEENA, order("REQ-0004", -15, "Backdrop frame with printed fabric"), order("REQ-0005", -14, "Print and wrap four pillars"));
  step(at(15, "11:35"), ROHIT, parcel("biz", "Memento", "Case contest mementoes", 24, "pixel", -9, "Keep upright", 30), act.addFrame({ asset_id: "", size: "Roll-up stand", location: STORE_ROOM, condition: "New" }));
  step(at(14, "09:50"), ROHIT, on("WO-0004", (id) => act.checkIn(id, "Needs power from the studio")), photo("WO-0004", "before", 340, ""), move("WO-0004", "in_progress"));
  step(at(14, "17:05"), ROHIT, photo("WO-0004", "during", 340, ""), on("WO-0004", act.checkOut));
  step(at(13, "10:15"), ROHIT, out("041", "biz", "Seminar hall 2", "Case contest", -13, -6), out("002", "eng", "Block A foyer", "Project expo", -13, 5), out("030", "eng", "Block A foyer", "Project expo", -13, 5));
  step(at(12, "12:40"), LEENA, need("physio", 9, "Banner", "6x3 ft", "Clinic entrance", "Free posture camp banner, two sides", 2), need("agri", 14, "Signage", "5x4 ft", "Trial farm gate", "Direction boards for the trial farm", 3));
  step(at(10, "10:30"), ROHIT, on("WO-0003", (id) => act.checkIn(id)), photo("WO-0003", "before", 160, ""), move("WO-0003", "in_progress"), on("DEL-0002", act.receiveDelivery));
  step(at(10, "16:45"), ROHIT, photo("WO-0003", "after", 160, "PROJECT EXPO"), move("WO-0003", "completed"), on("WO-0003", act.checkOut), on("DEL-0002", act.notifyDelivery));
  step(at(9, "11:15"), LEENA, move("WO-0003", "verified"), quote("REQ-0006", "meghdoot", 6400, -9), quote("REQ-0006", "shore", 5950, -9), quote("REQ-0007", "konark", 22800, -9), quote("REQ-0007", "lotus", 21300, -8, "Galvanised posts"));
  step(at(8, "14:25"), ROHIT, on("DEL-0002", (id) => act.collectDelivery(id, "Nikhil Rane")), out("021", "nurs", "Simulation lab", "Health week", -8, 4), out("033", "comp", "Lab block stairs", "Hack night", -8, -2), out("049", "life", "Central lawn", "Freshers' week", -8, 2));
  step(at(7, "10:20"), LEENA, yes("QT-0010", "Lowest quote"), yes("QT-0012", "Lowest quote, rust proof posts"), order("REQ-0006", -5, "Two-sided banner on pipe frame"), order("REQ-0007", 1, "Three direction boards on posts"));
  step(at(6, "12:10"), LEENA, need("comp", 12, "Frame / Branding", "12x9 ft", "Auditorium", "Stage backdrop for the coding final", 1, "high"), need("pharm", 18, "Printing", "Easel board", "Seminar hall 1", "Poster boards for the research day", 12), parcel("eng", "Brochure", "Project expo brochures", 600, "shore", -1, "", 190));
  step(at(6, "15:00"), ROHIT, parcel("life", "Banner", "Freshers' week banners", 6, "meghdoot", -3, "", 20), out("014", "life", "Central lawn", "Freshers' week", -6, -1), out("042", "adm", "Reception", "Campus visits", -6, 24));
  step(at(5, "11:30"), ROHIT, quote("REQ-0008", "lotus", 36800, -5), quote("REQ-0008", "konark", 35200, -5, "Two day fitting"), on("DEL-0003", act.receiveDelivery), on("DEL-0003", act.notifyDelivery));
  step(at(4, "10:50"), ROHIT, quote("REQ-0009", "pixel", 9400, -4), quote("REQ-0009", "shore", 8800, -4), quote("REQ-0009", "konark", 10200, -4, "Price for 12 boards"), act.retireFrame("f48"));
  step(at(4, "16:20"), LEENA, yes("QT-0014", "Lowest quote"), need("arts", 21, "Banner", "9x6 ft", "Open air theatre", "Dance festival banner with sponsor strip", 2));
  step(at(3, "09:45"), ROHIT, on("DEL-0004", act.receiveDelivery), out("022", "law", "Moot court entrance", "Moot court weekend", -3, 6), out("050", "lib", "Reading hall", "Book fair", -3, 8), back("041"));
  step(at(3, "14:35"), LEENA, need("nurs", 6, "Signage", "6x3 ft", "Skill lab", "Wayfinding boards for the skill lab", 4, "urgent"), need("life", 5, "Banner", "6x3 ft", "Central lawn", "Second copy of the freshers' week banner"), quote("REQ-0010", "meghdoot", 14200, -3), quote("REQ-0010", "anvi", 13100, -3));
  step(at(2, "11:05"), ROHIT, on("QT-0015", (id) => act.editQuotation(id, { vendor_id: "pixel", amount: 8650, quote_date: day(-2), notes: "Revised after a call, same boards" })), on("QT-0019", (id) => act.removeQuotation(id, "Vendor withdrew")), on("REQ-0012", (id) => act.removeRequest(id, "Duplicate of an order already delivered")));
  step(at(2, "15:55"), LEENA, quote("REQ-0010", "shore", 13900, -2, "Sponsor strip included"), parcel("agri", "Board", "Seed variety display boards", 10, "konark", 3), parcel("lib", "Flyer", "Book fair flyers", 1500, "shore", -1, "Two bundles"));
  step(at(1, "10:25"), ROHIT, out("015", "design", "Studio corridor", "Student show", -1, 10), out("034", "design", "Studio corridor", "Student show", -1, 10), photo("WO-0004", "after", 340, "STUDENT SHOW"));
  step(at(1, "12:30"), ROHIT, on("WO-0004", (id) => act.checkIn(id, "Final pillar")), move("WO-0004", "completed"));
  step(at(1, "14:05"), ROHIT, on("WO-0004", act.checkOut));
  step(at(1, "16:10"), LEENA, act.addVendor({ name: "Sunrise Board Company", phone: "+91 00000 21270", address: "Gate 3, Timber Market" }), act.toggleVendor("anvi"));
  step(ago(170), LEENA, need("biz", 16, "Printing", "Roll-up stand", "Placement cell", "Recruiter welcome stands", 3));
  step(ago(95), ROHIT, on("WO-0005", (id) => act.checkIn(id, "Fitting at the clinic entrance")), photo("WO-0005", "before", 95, ""));
  step(ago(60), ROHIT, move("WO-0005", "in_progress"), out("003", "physio", "Clinic waiting area", "Posture camp", 0, 9));
  return d;
}
