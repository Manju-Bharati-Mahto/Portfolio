/** Small drawings used as post pictures in the CX demo, so no picture ever comes from the network. */
import { seeded } from "../games/random.ts";

const PALETTES = [
  ["#1f4e79", "#f2b134", "#f7f3e9"],
  ["#7a2e3a", "#f0a58f", "#fff4ee"],
  ["#1d5c4d", "#9fd8a4", "#f3faf1"],
  ["#4a3a7c", "#c8b6ff", "#f6f3ff"],
  ["#8a4b12", "#ffc46b", "#fff8ea"],
  ["#0f5c73", "#7fd1dc", "#eefafb"],
  ["#33415c", "#ff8f6b", "#f4f5f8"],
];
const MOTIFS = ["campus", "book", "trophy", "people", "lab", "waves"] as const;
type Motif = (typeof MOTIFS)[number];
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const esc = (s: string) => s.replace(/[<>&"']/g, " ");

function shapes(motif: Motif, w: number, h: number, dark: string, accent: string, r: () => number) {
  const base = h * 0.78, u = Math.min(w, h) / 10, cx = w / 2;
  const box = (x: number, y: number, bw: number, bh: number, c: string, rx = 0) => `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}" rx="${rx.toFixed(0)}" fill="${c}"/>`;
  const dot = (x: number, y: number, s: number, c: string) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(0)}" fill="${c}"/>`;
  const ground = box(0, base, w, h - base, dark);
  if (motif === "campus") {
    const windows = Array.from({ length: 8 }, (_, i) => box(cx - u * 2.6 + (i % 4) * u * 1.4, base - u * (i < 4 ? 2.9 : 1.6), u * 0.7, u * 0.8, r() > 0.3 ? accent : "#ffffff")).join("");
    return `${dot(w * 0.78, h * 0.24, u * 1.1, accent)}${ground}${box(cx - u * 3.2, base - u * 3.6, u * 6.4, u * 3.6, dark)}<path d="M${(cx - u * 3.8).toFixed(0)} ${(base - u * 3.6).toFixed(0)}L${cx.toFixed(0)} ${(base - u * 5.6).toFixed(0)}L${(cx + u * 3.8).toFixed(0)} ${(base - u * 3.6).toFixed(0)}z" fill="${accent}"/>${windows}`;
  }
  if (motif === "book") return `${dot(cx, h * 0.42, u * 3.4, accent)}<path d="M${cx} ${h * 0.36}q${-u * 1.6} ${-u * 1.1} ${-u * 3.6} ${-u * 0.4}v${u * 3.6}q${u * 2} ${-u * 0.7} ${u * 3.6} ${u * 0.5}q${u * 1.6} ${-u * 1.2} ${u * 3.6} ${-u * 0.5}v${-u * 3.6}q${-u * 2} ${-u * 0.7} ${-u * 3.6} ${u * 0.4}z" fill="${dark}"/>${box(cx - u * 0.08, h * 0.36, u * 0.16, u * 3.8, "#ffffff")}`;
  if (motif === "trophy") return `${dot(cx, h * 0.4, u * 3.2, accent)}<path d="M${cx - u * 1.5} ${h * 0.26}h${u * 3}v${u * 1.4}a${u * 1.5} ${u * 1.7} 0 0 1 ${-u * 3} 0z" fill="${dark}"/>${box(cx - u * 0.25, h * 0.26 + u * 3, u * 0.5, u * 1.1, dark)}${box(cx - u * 1.1, h * 0.26 + u * 4, u * 2.2, u * 0.6, dark, u * 0.1)}${ground}`;
  if (motif === "people") return ground + Array.from({ length: 5 }, (_, i) => { const x = cx + (i - 2) * u * 1.7, tall = u * (1.9 + r() * 0.9), c = i % 2 ? accent : dark; return `${dot(x, base - tall - u * 0.6, u * 0.55, c)}${box(x - u * 0.65, base - tall, u * 1.3, tall, c, u * 0.5)}`; }).join("");
  if (motif === "lab") return `<path d="M${cx - u * 0.7} ${h * 0.22}h${u * 1.4}v${u * 2}l${u * 2} ${u * 3.4}h${-u * 5.4}l${u * 2} ${-u * 3.4}z" fill="${dark}"/><path d="M${cx - u * 1.6} ${h * 0.22 + u * 3.6}h${u * 3.2}l${u * 1.1} ${u * 1.8}h${-u * 5.4}z" fill="${accent}"/>${dot(cx - u * 2.8, h * 0.3, u * 0.5, accent)}${dot(cx + u * 2.6, h * 0.22, u * 0.35, accent)}`;
  return Array.from({ length: 5 }, (_, i) => `<path d="M0 ${(h * (0.4 + i * 0.12)).toFixed(0)}q${w / 4} ${(-u * (1 + r())).toFixed(0)} ${w / 2} 0t${w / 2} 0V${h}H0z" fill="${i % 2 ? accent : dark}" opacity="${(0.35 + i * 0.13).toFixed(2)}"/>`).join("");
}

/** A drawing as an image address. The same seed always gives the same drawing. */
export function art(seed: string, caption = "", w = 600, h = 600): string {
  const n = hash(seed), [dark, accent, paper] = PALETTES[n % PALETTES.length];
  const body = shapes(MOTIFS[(n >>> 5) % MOTIFS.length], w, h, dark, accent, seeded(n));
  const size = Math.round(Math.min(w, h) / 15), words = esc(caption).slice(0, 30);
  const text = words ? `<text x="${w / 2}" y="${h * 0.92}" font-family="Verdana,Arial,sans-serif" font-size="${size}" font-weight="700" text-anchor="middle" fill="${paper}" stroke="${dark}" stroke-width="${size / 5}" paint-order="stroke">${words}</text>` : "";
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${paper}"/>${body}${text}</svg>`)}`;
}
