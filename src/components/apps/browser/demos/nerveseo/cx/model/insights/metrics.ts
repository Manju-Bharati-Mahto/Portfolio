export type Priority = "low" | "normal" | "high" | "urgent";
export const PRIORITIES: Priority[] = ["urgent", "high", "normal", "low"];

export type TicketTimes = {
  created_at: string | Date;
  first_response_at?: string | Date | null;
  resolved_at?: string | Date | null;
  first_response_due?: string | Date | null;
  resolution_due?: string | Date | null;
  priority?: string;
};

const ms = (d: string | Date | null | undefined) => (d == null ? null : new Date(d).getTime());

export const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
export function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function avgFirstResponse(tickets: TicketTimes[]) {
  const xs = tickets.flatMap((t) => {
    const a = ms(t.created_at), b = ms(t.first_response_at);
    return a != null && b != null && b >= a ? [(b - a) / 1000] : [];
  });
  return mean(xs);
}

export function avgResolution(tickets: TicketTimes[]) {
  const xs = tickets.flatMap((t) => {
    const a = ms(t.created_at), b = ms(t.resolved_at);
    return a != null && b != null && b >= a ? [(b - a) / 1000] : [];
  });
  return mean(xs);
}

export type SlaTargetsMinutes = Partial<Record<Priority, { firstResponse: number | null; resolution: number | null }>>;

export function slaCompliance(tickets: TicketTimes[], now: Date = new Date(), fallback: SlaTargetsMinutes = {}) {
  let met = 0, breached = 0, pending = 0;
  const t0 = now.getTime();
  for (const t of tickets) {
    const created = ms(t.created_at)!;
    const pol = fallback[(t.priority as Priority) ?? "normal"];
    const pairs: [number | null, number | null][] = [
      [ms(t.first_response_due) ?? (pol?.firstResponse != null ? created + pol.firstResponse * 60000 : null), ms(t.first_response_at)],
      [ms(t.resolution_due) ?? (pol?.resolution != null ? created + pol.resolution * 60000 : null), ms(t.resolved_at)],
    ];
    for (const [due, done] of pairs) {
      if (due == null) continue;
      if (done != null && done <= due) met++;
      else if (done != null || t0 > due) breached++;
      else pending++;
    }
  }
  const decided = met + breached;
  return { met, breached, pending, rate: decided ? (met / decided) * 100 : null };
}

export function nps(scores: number[]) {
  const xs = scores.filter((s) => Number.isFinite(s) && s >= 0 && s <= 10);
  if (!xs.length) return { score: null as number | null, promoters: 0, passives: 0, detractors: 0, n: 0 };
  const promoters = xs.filter((s) => s >= 9).length;
  const detractors = xs.filter((s) => s <= 6).length;
  return { score: ((promoters - detractors) / xs.length) * 100, promoters, passives: xs.length - promoters - detractors, detractors, n: xs.length };
}

export function csat(scores: number[]) {
  const xs = scores.filter((s) => Number.isFinite(s) && s >= 1 && s <= 5);
  if (!xs.length) return { score: null as number | null, average: null as number | null, n: 0 };
  return { score: (xs.filter((s) => s >= 4).length / xs.length) * 100, average: mean(xs), n: xs.length };
}

export function netSentiment(pos: number, neg: number) {
  return pos + neg ? ((pos - neg) / (pos + neg)) * 100 : null;
}

export function dayKeys(days: number, end: Date = new Date()) {
  const out: string[] = [];
  const base = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  for (let i = days - 1; i >= 0; i--) out.push(new Date(base - i * 86400000).toISOString().slice(0, 10));
  return out;
}

export type DayHours = { day: number; open: boolean; start: string; end: string };
export type Holiday = { date: string; name: string };
export const DEFAULT_HOURS: DayHours[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: day >= 1 && day <= 5, start: "09:00", end: "17:00" }));

export function tzOffset(tz: string, d: Date) {
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
        .formatToParts(d)
        .map((p) => [p.type, p.value]),
    );
    const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
    return Math.round((asUtc - Math.floor(d.getTime() / 1000) * 1000) / 60000);
  } catch {
    return 0;
  }
}

export type ResponseType = "yesno" | "input" | "scale" | "scale_text" | "auto";
export type AutoRule = { metric: "frt" | "resolution" | "csat" | "sentiment"; target: number };
export type QaCriterion = { id: string; label: string; weight: number; fatal?: boolean; description?: string; type?: ResponseType; scaleMax?: number; auto?: AutoRule };
export type QaSection = { id: string; name: string; criteria: QaCriterion[] };

export type QaAnswers = Record<string, number | null | undefined>;

export function scoreReview(sections: QaSection[], answers: QaAnswers) {
  let got = 0, max = 0, fatal = false;
  const bySection: { id: string; name: string; score: number | null }[] = [];
  for (const s of sections) {
    let sg = 0, sm = 0;
    for (const c of s.criteria) {
      const a = answers[c.id];
      if (a == null || c.type === "input") continue;
      if (c.fatal) {
        if (a === 0) fatal = true;
        continue;
      }
      const w = Math.max(0, Number(c.weight) || 0);
      sg += w * Math.min(1, Math.max(0, a));
      sm += w;
    }
    got += sg;
    max += sm;
    bySection.push({ id: s.id, name: s.name, score: sm ? (sg / sm) * 100 : null });
  }
  const answered = sections.some((s) => s.criteria.some((c) => c.type !== "input" && answers[c.id] != null));
  const score = !answered ? null : fatal ? 0 : max ? (got / max) * 100 : null;
  return { score, fatal, bySection };
}

export function sample<T>(items: T[], n: number, seed = Date.now()) {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, Math.max(0, n));
}

export function humanDuration(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds)) return "n/a";
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60), mm = m % 60;
  if (h < 24) return mm ? `${h}h ${mm}m` : `${h}h`;
  const d = Math.floor(h / 24), hh = h % 24;
  return hh ? `${d}d ${hh}h` : `${d}d`;
}

export function scaleFraction(value: number, max: number) {
  if (!(max > 1)) return value >= 1 ? 1 : 0;
  return Math.min(1, Math.max(0, (value - 1) / (max - 1)));
}

export function autoScore(rule: AutoRule, facts: { frtHours: number | null; resolutionHours: number | null; csat: number | null; sentiment: string | null }) {
  const time = (h: number | null) => (h == null ? null : h <= rule.target ? 1 : h >= rule.target * 3 ? 0 : 1 - (h - rule.target) / (rule.target * 2));
  if (rule.metric === "frt") return time(facts.frtHours);
  if (rule.metric === "resolution") return time(facts.resolutionHours);
  if (rule.metric === "csat") return facts.csat == null ? null : Math.min(1, Math.max(0, (facts.csat - 1) / Math.max(0.01, rule.target - 1)));
  return facts.sentiment === "positive" ? 1 : facts.sentiment === "neutral" ? 0.5 : facts.sentiment === "negative" ? 0 : null;
}

export function earlyWarnings(weekly: (number | null)[], passScore = 80) {
  const xs = weekly.filter((x): x is number => x != null);
  const flags: ("declining" | "below_pass")[] = [];
  if (xs.length >= 3) {
    const [a, b, c] = xs.slice(-3);
    if (a > b && b > c && a - c >= 10) flags.push("declining");
  }
  if (xs.length >= 2 && xs.slice(-2).every((x) => x < passScore)) flags.push("below_pass");
  const change = xs.length >= 2 ? xs[xs.length - 1] - xs[0] : null;
  return { flags, change, latest: xs.length ? xs[xs.length - 1] : null };
}
