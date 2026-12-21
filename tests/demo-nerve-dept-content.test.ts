import { test } from "node:test";
import assert from "node:assert/strict";
import { qrMatrix, type EcLevel } from "../src/lib/demos/nerve-dept-content-qr.ts";
import { DEFAULT_STYLE, renderStyledSvg, sanitizeStyle } from "../src/lib/demos/nerve-dept-content-qrstyle.ts";
import { seedContent, HEAD, LEAD, WRITER } from "../src/lib/demos/nerve-dept-content-seed.ts";
import { archivePage, boardRows, leadsBetween, myReports, reviewQueue, stats, summary, topicHistory } from "../src/lib/demos/nerve-dept-content-desk.ts";
import { approveReport, assign, createLead, publicLead, saveReport, sendBackReport, sendToTracker, setNoPhotos, startReview, submitReport, type Step } from "../src/lib/demos/nerve-dept-content-work.ts";
import { parseTab } from "../src/lib/demos/nerve-dept-content-archive.ts";
import { parseWhatsAppLead, toLocalInput } from "../src/lib/demos/nerve-dept-content.ts";
import { analytics, changeDestination, commitBulk, createQr, decide, isSafeUrl, publicUrl, readBulk, resetUsage, stateOf, usageOf } from "../src/lib/demos/nerve-dept-content-qrrules.ts";

const NOW = new Date("2026-03-18T09:30:00Z"), now = NOW.toISOString();
let n = 0;
const step = (me: string | null, at = now): Step => ({ me, now: at, id: () => `t${++n}` });
const by = (me: string) => ({ me, now, id: () => `t${++n}` });

/* A QR reader written from the standard, sharing nothing with the encoder. */
const EXP: number[] = [], LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const mul = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
/** [check words in each block, [blocks, data words in each], ...] for versions 1 to 10. */
const BLOCKS: Record<EcLevel, number[][][]> = {
  L: [[[7], [1, 19]], [[10], [1, 34]], [[15], [1, 55]], [[20], [1, 80]], [[26], [1, 108]], [[18], [2, 68]], [[20], [2, 78]], [[24], [2, 97]], [[30], [2, 116]], [[18], [2, 68], [2, 69]]],
  M: [[[10], [1, 16]], [[16], [1, 28]], [[26], [1, 44]], [[18], [2, 32]], [[24], [2, 43]], [[16], [4, 27]], [[18], [4, 31]], [[22], [2, 38], [2, 39]], [[22], [3, 36], [2, 37]], [[26], [4, 43], [1, 44]]],
  Q: [[[13], [1, 13]], [[22], [1, 22]], [[18], [2, 17]], [[26], [2, 24]], [[18], [2, 15], [2, 16]], [[24], [4, 19]], [[18], [2, 14], [4, 15]], [[22], [4, 18], [2, 19]], [[20], [4, 16], [4, 17]], [[24], [6, 19], [2, 20]]],
  H: [[[17], [1, 9]], [[28], [1, 16]], [[22], [2, 13]], [[16], [4, 9]], [[22], [2, 11], [2, 12]], [[28], [4, 15]], [[26], [4, 13], [1, 14]], [[26], [4, 14], [2, 15]], [[24], [4, 12], [4, 13]], [[28], [6, 15], [2, 16]]],
};
const CENTRES = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const MASKS: ((r: number, c: number) => boolean)[] = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (_, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0, (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0];

function readQr(m: boolean[][]): { text: string; level: EcLevel; version: number } {
  const size = m.length, version = (size - 17) / 4;
  const around: [number, number][] = [...[0, 1, 2, 3, 4, 5, 7, 8].map((c) => [8, c] as [number, number]), ...[7, 5, 4, 3, 2, 1, 0].map((r) => [r, 8] as [number, number])];
  const beside: [number, number][] = [...Array.from({ length: 7 }, (_, i) => [size - 1 - i, 8] as [number, number]), ...Array.from({ length: 8 }, (_, i) => [8, size - 8 + i] as [number, number])];
  const bits = (at: [number, number][]) => at.reduce((v, [r, c]) => (v << 1) | Number(m[r][c]), 0);
  const format = bits(around);
  assert.equal(bits(beside), format, "both copies of the format bits agree");
  let rest = format ^ 0x5412;
  const five = rest >> 10;
  for (let i = 14; i >= 10; i--) if (rest & (1 << i)) rest ^= 0x537 << (i - 10);
  assert.equal(rest, 0, "format bits are a valid code word");
  const level = (["M", "L", "H", "Q"] as const)[five >> 3], mask = MASKS[five & 7];
  const centres = CENTRES[version - 1];
  const fixed = (r: number, c: number) =>
    (r < 9 && c < 9) || (r < 9 && c >= size - 8) || (r >= size - 8 && c < 9) || r === 6 || c === 6 || (version >= 7 && ((r < 6 && c >= size - 11) || (c < 6 && r >= size - 11))) ||
    centres.some((y) => centres.some((x) => !((y === 6 && x === 6) || (y === 6 && x === size - 7) || (y === size - 7 && x === 6)) && Math.abs(y - r) < 3 && Math.abs(x - c) < 3));
  const stream: number[] = [];
  let up = true;
  for (let right = size - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) for (const c of [right, right - 1]) { const r = up ? size - 1 - i : i; if (!fixed(r, c)) stream.push(Number(m[r][c] !== mask(r, c))); }
  }
  const words = Array.from({ length: stream.length >> 3 }, (_, i) => parseInt(stream.slice(i * 8, i * 8 + 8).join(""), 2));
  const [[ec], ...groups] = BLOCKS[level][version - 1];
  const sizes = groups.flatMap(([count, data]) => Array<number>(count).fill(data));
  const blocks = sizes.map((): number[] => []);
  let at = 0;
  for (let i = 0; i < Math.max(...sizes); i++) blocks.forEach((b, k) => { if (i < sizes[k]) b.push(words[at++]); });
  for (let i = 0; i < ec; i++) blocks.forEach((b) => b.push(words[at++]));
  for (const b of blocks) for (let i = 0; i < ec; i++) assert.equal(b.reduce((v, w) => mul(v, EXP[i]) ^ w, 0), 0, "error correction words check out");
  const data = blocks.flatMap((b, k) => b.slice(0, sizes[k])).map((w) => w.toString(2).padStart(8, "0")).join("");
  assert.equal(data.slice(0, 4), "0100", "byte mode");
  const head = version < 10 ? 12 : 20, length = parseInt(data.slice(4, head), 2);
  return { text: new TextDecoder().decode(Uint8Array.from({ length }, (_, i) => parseInt(data.slice(head + i * 8, head + 8 + i * 8), 2))), level, version };
}

test("QR codes of every length and level read back as what went in", () => {
  const seen = new Set<string>(), longest = { L: 271, M: 213, Q: 151, H: 119 };
  for (const level of ["L", "M", "Q", "H"] as const) for (let length = 3; length <= longest[level]; length += 4) {
    const text = `é${"https://nerve.demo/q/Ab3-x".repeat(12)}`.slice(0, length - 1);
    const read = readQr(qrMatrix(text, level));
    assert.equal(read.text, text);
    assert.equal(read.level, level);
    seen.add(`${level}${read.version}`);
  }
  assert.equal(seen.size, 40, "all ten sizes at all four levels");
});
test("a styled code refuses colours nobody can scan, and a logo raises the error correction", () => {
  assert.equal(sanitizeStyle({ ...DEFAULT_STYLE, dark: "#eeeeee" }).ok, false);
  const { ok } = sanitizeStyle({ ...DEFAULT_STYLE, dark: "#14305c" });
  assert.equal(ok, true);
  assert.match(renderStyledSvg("https://nerve.demo/q/x", DEFAULT_STYLE, { title: "A & B" }), /A &amp; B/);
});

test("the demo starts with numbers that agree, and nothing happens in the future", () => {
  for (const at of [NOW, new Date("2026-01-01T00:10:00+05:30"), new Date("2026-06-30T23:50:00+05:30")]) {
    const d = seedContent(at), t = at.toISOString(), s = summary(d, t), rows = boardRows(d, 60, t);
    for (const x of [...d.activity.map((a) => a.at), ...d.notices.map((x) => x.created_at), ...d.docs.map((x) => x.created_at), ...d.reports.flatMap((r) => [r.submitted_at, r.approved_at, r.sent_at]), ...d.blogs.map((b) => b.published_at)]) assert.ok(!x || x <= t, `${x} is after ${t}`);
    assert.equal(Object.values(s.pipeline).reduce((a, b) => a + b, 0), rows.length);
    assert.equal(s.counts.to_review, reviewQueue(d).ready.length + reviewQueue(d).waiting.length);
    assert.equal(stats(d, 365, t).reduce((a, p) => a + p.submitted, 0), d.reports.filter((r) => r.submitted_at).length);
    assert.equal(new Set(d.activity.map((a) => a.id)).size, d.activity.length);
    for (const l of d.leads) assert.ok(topicHistory(d, l.id, t)!.events.length);
    assert.equal(archivePage(d, { q: "", tab: "", writer: "", live: "", page: 1 }, true).imports.reduce((a, i) => a + i.entries!, 0), d.archive.length);
    assert.doesNotMatch(JSON.stringify(d), /parul/i);
    const forms = analytics(d.qr.events).byType.form_submitted;
    assert.equal(forms, d.qr.submissions.length);
  }
});

test("a report goes from the writer to review, back, in again, and on to the tracker", () => {
  let d = seedContent(NOW);
  const due = myReports(d, WRITER).queue.find((r) => r.status === "draft")!;
  assert.throws(() => submitReport(d, step(WRITER), due.id), /Attach the report/);
  d = saveReport(d, step(WRITER), due.id, { headline: "A new lab opens", body: "Text", doc_url: "https://docs.demo/x" });
  assert.throws(() => submitReport(d, step(HEAD), due.id), /Only the person who covered it/);
  d = submitReport(d, step(WRITER), due.id);
  assert.ok(reviewQueue(d).ready.some((r) => r.id === due.id));
  assert.ok(d.notices.some((x) => x.user_id === HEAD && x.link.endsWith(due.id) && !x.read_at));
  assert.throws(() => saveReport(d, step(WRITER), due.id, { headline: "Changed" }), /with the reviewer/);
  d = startReview(d, step(HEAD), due.id);
  assert.throws(() => sendBackReport(d, step(HEAD), due.id, ""), /needs fixing/);
  d = sendBackReport(d, step(HEAD), due.id, "Add the date of the opening");
  assert.equal(myReports(d, WRITER).queue[0].status, "changes_requested");
  assert.ok(d.notices.some((x) => x.user_id === WRITER && x.kind === "sent_back" && x.body.includes("Add the date")));
  d = submitReport(d, step(WRITER), due.id);
  assert.throws(() => approveReport(d, step(HEAD), due.id, { facts: true }), /Tick every check/);
  d = approveReport(d, step(HEAD), due.id, { facts: true, website_ok: true, linkedin: true, sensitive_removed: true });
  assert.throws(() => sendToTracker(d, step(HEAD), due.id, false), /Add the photos first/);
  d = sendToTracker(setNoPhotos(d, step(HEAD), due.id, true), step(HEAD), due.id, false);
  assert.equal(d.entries[0].title, "A new lab opens");
  assert.equal(summary(d, now).counts.sent_7d, summary(seedContent(NOW), now).counts.sent_7d + 1);
});
test("the writer can't plan, and the lead form needs the current link", () => {
  const d = seedContent(NOW), open = d.leads.find((l) => !l.assignments.length && l.status === "new")!;
  assert.throws(() => assign(d, step(WRITER), open.id, { user_id: WRITER, role: "reporter", slot_start: null, slot_end: null, note: "" }), /Planning is with/);
  const form = { title: "Open mic night", details: "", domain: "Nonsense", venue: "Lawn", starts_at: "2026-03-20T12:00:00.000Z", ends_at: null, contact_name: "Asha", contact_phone: "+91 00000 12345", contact_email: "", organisation: "Music club", speakers: "", audience: "80", coverage: ["Photos"] };
  assert.throws(() => publicLead(d, step(null), "old", form), /no longer active/);
  const after = publicLead(d, step(null), d.settings.lead_token, form);
  const made = leadsBetween(after, 0).find((l) => l.title === "Open mic night")!;
  assert.equal(made.source, "public_link");
  assert.equal(made.domain, "Other");
  assert.equal(summary(after, now).counts.new_leads, summary(d, now).counts.new_leads + 1);
  assert.throws(() => createLead(d, step(HEAD), { ...made, title: "x" }), /title/);
});
test("a forwarded message becomes a lead, and an old sheet becomes topics", () => {
  const p = parseWhatsAppLead("*Guest lecture on soil health*\nDate: 24th March\nTime: 2 to 4\nVenue: Seminar Hall 2", NOW);
  assert.deepEqual([p.title, toLocalInput(p.starts_at), toLocalInput(p.ends_at), p.venue, p.domain], ["Guest lecture on soil health", "2026-03-24T14:00", "2026-03-24T16:00", "Seminar Hall 2", "Session / lecture"]);
  const tab = parseTab("Events", [["Old tracker"], ["Topic", "Raw report", "Blog prepared by Asha", "Live link"], ["Kite day", "https://docs.demo/1", "n/a", ""], ["", "https://docs.demo/2", "", "https://blog.demo/kite"], ["Empty one"]]);
  assert.deepEqual([tab.header_row, tab.entries, tab.skipped, tab.links, tab.all[0].rows], [2, 1, 1, 3, 2]);
});

test("a QR code keeps its printed address when it moves, and only safe addresses are allowed", () => {
  let q = seedContent(NOW).qr;
  const c = q.codes.find((x) => x.title === "Admissions poster")!, was = publicUrl(c);
  for (const bad of ["javascript:alert(1)", "http://localhost/x", "http://192.168.1.4/", "https://win.free-prizes.demo/now", "nerve.demo"]) assert.equal(isSafeUrl(bad, q.blocked_hosts), false, bad);
  q = changeDestination(q, by(HEAD), c.id, { type: "url", url: "https://nerve.demo/new", config: {} });
  const next = q.codes.find((x) => x.id === c.id)!;
  assert.equal(publicUrl(next), was);
  assert.equal(next.destination.url, "https://nerve.demo/new");
  const ask = q.pending[0];
  assert.throws(() => decide(q, by(ask.requested_by), ask.id, true), /asked for yourself/);
  assert.deepEqual(decide(q, by(HEAD), ask.id, true).codes.find((x) => x.id === ask.qr_id)!.destination, ask.destination);
  const pass = q.codes.find((x) => x.title === "Library guest pass")!;
  assert.equal(usageOf(q, pass, now).remaining, 0);
  const reset = resetUsage(q, by(LEAD), pass.id);
  assert.equal(usageOf(reset, reset.codes.find((x) => x.id === pass.id)!, now).used, 0);
  const short = createQr(q, by(HEAD), { title: "Flash", destination: { type: "url", url: "https://nerve.demo/f", config: {} }, mode: "temporary", expires_at: null, duration_minutes: 30, first_access: false });
  const made = short.data.codes.find((x) => x.id === short.id)!;
  assert.equal(stateOf(made, now), "active");
  assert.equal(stateOf(made, "2026-03-18T10:30:00.000Z"), "expired");
});
test("a spreadsheet of codes is checked first, and an update matches on its reference", () => {
  const q = seedContent(NOW).qr;
  const rows = readBulk([{ name: "New one", url: "https://nerve.demo/a", ref: "N-1" }, { name: "Poster", URL: "https://nerve.demo/b", external_reference_id: "ADM-01" }, { name: "", url: "ftp://x" }], q, now);
  assert.deepEqual(rows.map((r) => r.errors.length), [0, 0, 2]);
  const { data, done, manifest } = commitBulk(q, by(HEAD), rows, "upsert");
  assert.equal(done, 2);
  assert.equal(data.codes.length, q.codes.length + 1);
  assert.equal(data.codes.find((c) => c.external_ref === "ADM-01")!.token, q.codes.find((c) => c.external_ref === "ADM-01")!.token);
  assert.equal(manifest.split("\r\n").length, 4);
});
