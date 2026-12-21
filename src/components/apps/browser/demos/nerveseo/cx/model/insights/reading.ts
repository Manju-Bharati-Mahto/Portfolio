export interface Plotted { title: string; metric: string; range: string; rows: { key: string; value: number | null }[]; total: number | null; previous: number | null }

const num = (v: number) => (Math.abs(v) >= 100 || Number.isInteger(v) ? Math.round(v).toLocaleString("en-US") : v.toFixed(1));
const day = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(k) ? new Date(`${k}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : k.replace(/_/g, " "));

/** A short reading of one chart, from its plotted values only. The real app asks an AI model for this. */
export function readChart({ metric, range, rows, total, previous }: Plotted) {
  const said = rows.filter((r): r is { key: string; value: number } => r.value != null);
  const lines: string[] = [];
  if (total != null) {
    const change = previous ? ((total - previous) / Math.abs(previous)) * 100 : null;
    lines.push(`${metric}: ${num(total)} for ${range}.${change == null ? "" : Math.abs(change) < 3 ? " That is about the same as the period before." : ` That is ${Math.round(Math.abs(change))}% ${change > 0 ? "more" : "less"} than the period before (${num(previous!)}).`}`);
  }
  if (said.length > 1) {
    const sorted = [...said].sort((a, b) => b.value - a.value);
    const [top, low] = [sorted[0], sorted[sorted.length - 1]];
    const sum = said.reduce((s, r) => s + r.value, 0);
    lines.push(`${day(top.key)} is highest with ${num(top.value)}${sum > 0 && top.value > 0 && total != null && Math.abs(sum - total) < 1 ? `, ${Math.round((top.value / sum) * 100)}% of the total` : ""}. ${day(low.key)} is lowest with ${num(low.value)}.`);
    const dated = said.every((r) => /^\d{4}-\d{2}/.test(r.key));
    if (dated && said.length >= 4) {
      const half = Math.floor(said.length / 2);
      const mean = (xs: typeof said) => xs.reduce((s, r) => s + r.value, 0) / xs.length;
      const [first, last] = [mean(said.slice(0, half)), mean(said.slice(-half))];
      if (first > 0 && Math.abs(last - first) / first > 0.1) lines.push(`The second half is ${last > first ? "higher" : "lower"} than the first, so the trend is ${last > first ? "up" : "down"}.`);
      else lines.push("The level stays steady across the period.");
    }
  }
  if (!lines.length) lines.push("There is not enough data in this chart to read.");
  return `${lines.join(" ")}\n\nDemo: written from the plotted numbers. The real app asks an AI model for this.`;
}
