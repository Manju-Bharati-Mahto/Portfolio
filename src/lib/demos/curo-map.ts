/** Curo demo: the street map. Area positions are real, the streets between them are a sketch drawn from code. */
export type Point = readonly [lat: number, lng: number];

const R = 6371;
const rad = Math.PI / 180;
/** Great-circle kilometres. */
export function km(a: Point, b: Point) {
  const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/* ── Screen geometry ───────────────────────────────────────────────────── */

/** Web Mercator at zoom 13, measured from the city centre so the numbers stay small enough for SVG. */
const BASE = 13;
const WORLD = 256 * 2 ** BASE;
const MID: Point = [22.3, 73.2];
const merc = ([lat, lng]: Point) => ({ x: ((lng + 180) / 360) * WORLD, y: (0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2)) / (2 * Math.PI)) * WORLD });
const origin = merc(MID);
export interface XY {
  x: number;
  y: number;
}
export function project(p: Point): XY {
  const m = merc(p);
  return { x: m.x - origin.x, y: m.y - origin.y };
}
export const unproject = ({ x, y }: XY): Point => [(2 * Math.atan(Math.exp((0.5 - (y + origin.y) / WORLD) * 2 * Math.PI)) - Math.PI / 2) / rad, ((x + origin.x) / WORLD) * 360 - 180];
export const zoomScale = (zoom: number) => 2 ** (zoom - BASE);

export interface Camera {
  at: Point;
  zoom: number;
}
/** The camera that shows every point with some room around them. */
export function fit(points: readonly Point[], w: number, h: number, pad = 40): Camera {
  const all = points.map(project);
  const [x0, x1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x))];
  const [y0, y1] = [Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))];
  const scale = Math.min(Math.max(w - pad * 2, 40) / Math.max(x1 - x0, 1), Math.max(h - pad * 2, 40) / Math.max(y1 - y0, 1));
  return { at: unproject({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }), zoom: Math.max(9, Math.min(16, BASE + Math.log2(scale))) };
}

/* ── Roads ─────────────────────────────────────────────────────────────── */

const nodes = {
  z_pu_campus: [22.2674, 73.3548],
  z_alkapuri: [22.3072, 73.1812],
  z_gotri: [22.3036, 73.1492],
  z_waghodia_rd: [22.3122, 73.2389],
  z_fatehgunj: [22.3186, 73.1958],
  z_manjalpur: [22.2615, 73.1845],
  z_sayajigunj: [22.3105, 73.1881],
  z_karelibaug: [22.3214, 73.2074],
  z_nizampura: [22.3361, 73.1882],
  z_akota: [22.287, 73.1672],
  z_tarsali: [22.2533, 73.22],
  z_makarpura: [22.2532, 73.1958],
  z_vasna: [22.284, 73.1487],
  z_subhanpura: [22.3193, 73.1647],
  z_old_padra_rd: [22.2823, 73.1738],
  dandia: [22.2985, 73.2],
  mandvi: [22.3005, 73.2085],
  panigate: [22.3015, 73.2205],
  lalbaug: [22.28, 73.196],
  soma: [22.283, 73.232],
  waghodiaX: [22.301, 73.256],
  ajwaX: [22.3195, 73.252],
  kapurai: [22.277, 73.247],
  tarsaliX: [22.245, 73.231],
  jambuva: [22.226, 73.207],
  golden: [22.348, 73.234],
  dumad: [22.368, 73.212],
  lilora: [22.285, 73.311],
  bhayli: [22.277, 73.12],
  sevasi: [22.316, 73.111],
  south: [22.18, 73.175],
  north: [22.41, 73.196],
  ajwaLake: [22.372, 73.335],
  waghodiaTown: [22.3, 73.41],
} satisfies Record<string, Point>;
type NodeId = keyof typeof nodes;

export type RoadClass = "motorway" | "trunk" | "main" | "minor";
const links: [RoadClass, string, ...NodeId[]][] = [
  ["motorway", "NH 48", "south", "jambuva", "tarsaliX", "kapurai", "waghodiaX", "ajwaX", "golden", "dumad", "north"],
  ["trunk", "Waghodia Road", "panigate", "z_waghodia_rd", "waghodiaX", "lilora", "z_pu_campus", "waghodiaTown"],
  ["trunk", "Old Padra Road", "z_alkapuri", "z_akota", "z_old_padra_rd", "z_manjalpur"],
  ["main", "Gotri Road", "z_alkapuri", "z_gotri", "sevasi"],
  ["main", "Ajwa Road", "panigate", "ajwaX", "ajwaLake"],
  ["main", "Station Road", "z_alkapuri", "z_sayajigunj", "z_fatehgunj", "z_nizampura", "dumad"],
  ["main", "Raopura Road", "z_sayajigunj", "dandia", "mandvi", "panigate"],
  ["main", "VIP Road", "z_fatehgunj", "z_karelibaug", "golden"],
  ["main", "Dandia Bazaar Road", "z_old_padra_rd", "dandia"],
  ["main", "Makarpura Road", "dandia", "lalbaug", "z_makarpura", "jambuva"],
  ["main", "Vasna Road", "z_akota", "z_vasna", "bhayli"],
  ["minor", "Lalbaug Road", "z_manjalpur", "lalbaug", "soma", "kapurai"],
  ["minor", "Tarsali Road", "z_makarpura", "z_tarsali", "tarsaliX"],
  ["minor", "Race Course Road", "z_subhanpura", "z_alkapuri"],
  ["minor", "Subhanpura Road", "z_gotri", "z_subhanpura", "z_nizampura"],
  ["minor", "Mandvi Road", "z_karelibaug", "mandvi", "soma", "z_tarsali"],
  ["minor", "Ring Road", "z_gotri", "z_vasna"],
  ["minor", "Manjalpur Road", "z_manjalpur", "z_makarpura"],
];

/** A repeatable random number from 0 to 1 for a spot on a grid, so the map is the same every time. */
export function hash(a: number, b: number, salt = 0) {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(salt + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const STEPS = 12;
/** A gently bent road between two junctions. */
function bend(a: Point, b: Point, seed: number): Point[] {
  const [dx, dy] = [b[1] - a[1], b[0] - a[0]];
  const s = (hash(seed, 7) - 0.5) * 0.16;
  const s2 = (hash(seed, 8) - 0.5) * 0.1;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const off = Math.sin(Math.PI * t) * s + Math.sin(2 * Math.PI * t) * s2;
    return [a[0] + dy * t + dx * off, a[1] + dx * t - dy * off] as const;
  });
}
interface Edge {
  a: NodeId;
  b: NodeId;
  line: Point[];
  km: number;
}
const edges: Edge[] = [];
export const lineLength = (line: readonly Point[]) => line.slice(1).reduce((sum, p, i) => sum + km(line[i], p), 0);
export interface Road {
  kind: RoadClass;
  name: string;
  line: Point[];
}
export const roads: Road[] = links.map(([kind, name, ...stops], r) => {
  const line: Point[] = [];
  stops.slice(1).forEach((b, i) => {
    const a = stops[i];
    const part = bend(nodes[a], nodes[b], r * 31 + i);
    edges.push({ a, b, line: part, km: lineLength(part) });
    line.push(...(line.length ? part.slice(1) : part));
  });
  return { kind, name, line };
});

const nearestNode = (p: Point) => (Object.keys(nodes) as NodeId[]).reduce((best, id) => (km(nodes[id], p) < km(nodes[best], p) ? id : best));

/** The shortest way between two spots along the drawn roads. */
export function roadRoute(from: Point, to: Point): Point[] {
  const [start, end] = [nearestNode(from), nearestNode(to)];
  const cost = new Map<NodeId, number>([[start, 0]]);
  const via = new Map<NodeId, Edge>();
  const left = new Set(Object.keys(nodes) as NodeId[]);
  while (left.size) {
    const at = [...left].reduce((x, y) => ((cost.get(x) ?? Infinity) <= (cost.get(y) ?? Infinity) ? x : y));
    left.delete(at);
    if (at === end) break;
    for (const e of edges) {
      if (e.a !== at && e.b !== at) continue;
      const next = e.a === at ? e.b : e.a;
      const total = (cost.get(at) ?? Infinity) + e.km;
      if (total < (cost.get(next) ?? Infinity)) {
        cost.set(next, total);
        via.set(next, e);
      }
    }
  }
  const back: Point[] = [nodes[end]];
  for (let at = end; at !== start; ) {
    const e = via.get(at);
    if (!e) break;
    const line = e.b === at ? [...e.line].reverse() : e.line;
    back.push(...line.slice(1));
    at = e.b === at ? e.a : e.b;
  }
  const line = back.reverse();
  // A dropped pin is rarely on a main road, so join it up at each end
  if (km(from, line[0]) > 0.02) line.unshift(from);
  if (km(to, line[line.length - 1]) > 0.02) line.push(to);
  return line;
}

/** Where something is after covering part (0 to 1) of a line. */
export function along(line: readonly Point[], part: number): Point {
  let left = Math.max(0, Math.min(1, part)) * lineLength(line);
  for (let i = 1; i < line.length; i++) {
    const step = km(line[i - 1], line[i]);
    if (left <= step && step > 0) {
      const t = left / step;
      return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
    }
    left -= step;
  }
  return line[line.length - 1];
}
/** How far along a line (0 to 1) its closest point to a spot is. */
export function partAt(line: readonly Point[], p: Point) {
  let [best, at, run] = [Infinity, 0, 0];
  line.forEach((q, i) => {
    if (i) run += km(line[i - 1], q);
    const d = km(q, p);
    if (d < best) [best, at] = [d, run];
  });
  return run ? at / run : 0;
}
/** Kilometres from a spot to the closest point of a line. */
export const offLine = (line: readonly Point[], p: Point) => Math.min(...line.map((q) => km(q, p)));

/* ── Land and water ────────────────────────────────────────────────────── */

/** Rounds the corners of a hand-placed outline. */
function smooth(pts: Point[], closed = false): Point[] {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out: Point[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < 6; s++) {
      const t = s / 6;
      const mix = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([mix(0), mix(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
const blob = ([lat, lng]: Point, r: number, seed: number, squash = 1) =>
  smooth(Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const d = (r / 111) * (0.75 + hash(seed, i) * 0.5);
    return [lat + Math.sin(a) * d * squash, lng + (Math.cos(a) * d) / 0.925] as const;
  }), true);

export const river = smooth([[22.41, 73.212], [22.385, 73.203], [22.362, 73.206], [22.345, 73.198], [22.33, 73.2015], [22.322, 73.1925], [22.313, 73.194], [22.305, 73.1905], [22.296, 73.1925], [22.288, 73.184], [22.279, 73.186], [22.271, 73.177], [22.262, 73.1765], [22.252, 73.183], [22.242, 73.178], [22.228, 73.189], [22.21, 73.184], [22.18, 73.195]]);
export const canal = smooth([[22.41, 73.135], [22.37, 73.127], [22.33, 73.101], [22.29, 73.09], [22.24, 73.082], [22.18, 73.09]]);
export const railway = smooth([[22.41, 73.168], [22.36, 73.176], [22.33, 73.1805], [22.3118, 73.1846], [22.298, 73.1868], [22.275, 73.1925], [22.255, 73.2015], [22.23, 73.1985], [22.18, 73.186]]);
export interface Area {
  kind: "park" | "water" | "campus" | "works" | "airport" | "farm";
  shape: Point[];
}
export const areas: Area[] = [
  ...Array.from({ length: 70 }, (_, i): Area => ({ kind: "farm", shape: blob([22.19 + hash(i, 1) * 0.21, 73.08 + hash(i, 2) * 0.34], 0.7 + hash(i, 3), i, 0.8) })),
  { kind: "works", shape: blob([22.241, 73.187], 1.1, 201, 0.8) },
  { kind: "works", shape: blob([22.357, 73.168], 0.9, 202) },
  { kind: "airport", shape: [[22.3275, 73.2125], [22.3325, 73.2115], [22.3445, 73.2205], [22.3425, 73.2265], [22.329, 73.2185]] },
  { kind: "campus", shape: blob([22.2664, 73.3555], 0.75, 203, 0.8) },
  { kind: "park", shape: blob([22.3135, 73.1918], 0.42, 204) },
  { kind: "park", shape: blob([22.2818, 73.1932], 0.26, 205) },
  { kind: "park", shape: blob([22.2965, 73.1575], 0.22, 206) },
  { kind: "park", shape: blob([22.3275, 73.1705], 0.24, 207) },
  { kind: "park", shape: blob([22.2905, 73.2145], 0.2, 208) },
  { kind: "park", shape: blob([22.2625, 73.207], 0.24, 209) },
  { kind: "park", shape: blob([22.2702, 73.349], 0.2, 210) },
  { kind: "water", shape: blob([22.3009, 73.2038], 0.17, 211) },
  { kind: "water", shape: blob([22.2987, 73.1432], 0.16, 212) },
  { kind: "water", shape: blob([22.2868, 73.2268], 0.2, 213) },
  { kind: "water", shape: blob([22.383, 73.347], 1.5, 214, 1.2) },
  { kind: "water", shape: blob([22.2735, 73.3005], 0.2, 215) },
];

export const town: readonly Point[] = (Object.keys(nodes) as NodeId[]).filter((id) => /^z_|dandia|mandvi|panigate|lalbaug|soma/.test(id) && id !== "z_pu_campus").map((id) => nodes[id]);
/** Built-up land: streets and houses are only drawn here. */
export const isTown = (p: Point) => town.some((t) => km(t, p) < 1.9) || km(nodes.z_pu_campus, p) < 1.1 || km(nodes.lilora, p) < 0.5;

/** Streets on a wobbly grid, for the cells inside a box. Bigger cells give bigger streets. */
export function streets(south: number, west: number, north: number, east: number, cell: number, salt: number): [Point, Point][] {
  const corner = (i: number, j: number): Point => [(i + (hash(i, j, salt) - 0.5) * 0.5) * cell, (j + (hash(i, j, salt + 1) - 0.5) * 0.5) * cell];
  const out: [Point, Point][] = [];
  for (let i = Math.floor(south / cell) - 1; i <= Math.ceil(north / cell); i++)
    for (let j = Math.floor(west / cell) - 1; j <= Math.ceil(east / cell); j++) {
      const a = corner(i, j);
      if (!isTown(a)) continue;
      if (hash(i, j, salt + 2) < 0.88) out.push([a, corner(i, j + 1)]);
      if (hash(i, j, salt + 3) < 0.88) out.push([a, corner(i + 1, j)]);
    }
  return out;
}
/** Small house outlines for the cells inside a box. */
export function houses(south: number, west: number, north: number, east: number, cell: number): Point[][] {
  const out: Point[][] = [];
  for (let i = Math.floor(south / cell); i <= Math.ceil(north / cell); i++)
    for (let j = Math.floor(west / cell); j <= Math.ceil(east / cell); j++) {
      if (hash(i, j, 20) > 0.72 || !isTown([i * cell, j * cell])) continue;
      const [lat, lng] = [(i + 0.2 + hash(i, j, 21) * 0.3) * cell, (j + 0.2 + hash(i, j, 22) * 0.3) * cell];
      const [h, w, skew] = [(0.25 + hash(i, j, 23) * 0.25) * cell, (0.25 + hash(i, j, 24) * 0.3) * cell, (hash(i, j, 25) - 0.5) * 0.12 * cell];
      out.push([[lat, lng], [lat + skew, lng + w], [lat + skew + h, lng + w - skew], [lat + h, lng - skew]]);
    }
  return out;
}

export interface Label {
  name: string;
  at: Point;
  /** Shown from this zoom up */
  from: number;
  tone: "area" | "spot" | "water" | "park";
}
const spot = (name: string, lat: number, lng: number, tone: Label["tone"] = "spot", from = 14.5): Label => ({ name, at: [lat, lng], from, tone });
export const labels: Label[] = [
  spot("Alkapuri", 22.3062, 73.1772, "area", 12), spot("Gotri", 22.3056, 73.1462, "area", 11.5), spot("Waghodia Road", 22.3142, 73.2389, "area", 12), spot("Fatehgunj", 22.3206, 73.1985, "area", 13),
  spot("Manjalpur", 22.2595, 73.1815, "area", 11.5), spot("Sayajigunj", 22.3092, 73.1907, "area", 13.5), spot("Karelibaug", 22.3235, 73.2095, "area", 12.5), spot("Nizampura", 22.3385, 73.1882, "area", 11.5),
  spot("Akota", 22.289, 73.1652, "area", 12.5), spot("Tarsali", 22.2512, 73.2225, "area", 11.5), spot("Makarpura", 22.251, 73.1975, "area", 12.5), spot("Vasna", 22.2822, 73.1462, "area", 12), spot("Subhanpura", 22.3212, 73.1622, "area", 12.5),
  spot("Mandvi", 22.3022, 73.211, "area", 13), spot("Vadodara", 22.2945, 73.2042, "area", 9), spot("Waghodia", 22.302, 73.408, "area", 10),
  spot("Riverside University", 22.2642, 73.3565, "area", 10.5),
  spot("Railway Station", 22.3112, 73.1818), spot("City Garden", 22.3135, 73.1918, "park", 13.5), spot("Lakeside Garden", 22.2818, 73.1932, "park"), spot("City Lake", 22.3009, 73.2038, "water", 14),
  spot("Airport", 22.336, 73.219, "spot", 12.5), spot("Gotri Lake", 22.2987, 73.1432, "water"), spot("Orchid Mall", 22.3079, 73.1752), spot("Central Bus Stand", 22.3128, 73.1862), spot("Lotus Arcade", 22.3041, 73.1835),
  spot("Banyan Circle", 22.3051, 73.1533), spot("Sunrise Hospital", 22.2884, 73.1695), spot("Maple Square", 22.2842, 73.1522), spot("Museum Gate", 22.3119, 73.1946), spot("Silver Plaza", 22.3168, 73.1982),
  spot("Neem Tree Circle", 22.3218, 73.2051), spot("Highway Food Court", 22.3022, 73.2538), spot("Campus Main Gate", 22.269, 73.3522), spot("Hostel Road", 22.2652, 73.3585), spot("Library Circle", 22.2668, 73.3561),
  spot("Station Market", 22.3088, 73.1796), spot("Riverview Park", 22.2625, 73.207, "park"), spot("Cinema Circle", 22.2836, 73.1755),
];

/** What a map would call this spot. The names come from the list above, never from a service. */
export function placeName(p: Point): string {
  const near = labels.filter((l) => l.tone !== "area").reduce((a, b) => (km(a.at, p) < km(b.at, p) ? a : b));
  const area = labels.filter((l) => l.tone === "area" && l.name !== "Vadodara").reduce((a, b) => (km(a.at, p) < km(b.at, p) ? a : b));
  if (km(near.at, p) < 0.35) return `${near.name}, ${area.name}`;
  if (km(area.at, p) > 3) return "Open road, Vadodara";
  return `Lane ${1 + Math.floor(hash(Math.round(p[0] * 600), Math.round(p[1] * 600)) * 18)}, ${area.name}`;
}
