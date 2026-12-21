import { THREE, puffy, surface, turned, tube, slab, path2, mat, gloss, mesh, group, at, rnd, cloth } from "./studio.js";
const PI = Math.PI;
export const SPONGE = ["#f6d27c", "#6d3a1a", "#f2809c"], FILLING = ["#d40d28", "#4fb82f", "#fff9ee"], ICING = ["#fff6e6", "#7a4322", "#ff86b8"];
/** Outline of each pan shape at angle a. All fit in a unit circle. */
var R = [() => 1, (a) => { const n = 7; return 0.92 / (Math.abs(Math.cos(a)) ** n + Math.abs(Math.sin(a)) ** n) ** (1 / n); }, heartR()];
/** Polar radius of a heart about its own middle, point towards the viewer. */
function heartR() {
  const n = 720, T = new Float32Array(n).fill(0);
  for (let i = 0; i < 20000; i++) { const t = (i / 20000) * PI * 2, x = 16 * Math.sin(t) ** 3, z = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5); T[Math.floor(((Math.atan2(z, x) / (PI * 2) + 1) % 1) * n)] = Math.hypot(x, z) / 15.6; }
  for (let i = 1; i < n; i++) if (!T[i]) T[i] = T[i - 1];
  return (a) => { const f = ((a / (PI * 2)) % 1 + 1) % 1 * n, i = Math.floor(f) % n; let s = 0; for (let k = -5; k <= 5; k++) s += T[(i + k + n) % n]; return s / 11; };
}
const spin = (p) => (p === 1 ? PI / 4 : 0);
/** A layer: an outline pulled up, with soft edges. `drip` lowers the hem. */
export function layer(p, h, grow = 0, edge = 0.07, drip) {
  return surface((u, v) => {
    const a = u * PI * 2, hem = drip ? drip(u) : 0;
    let r, y;
    if (v < 0.35) { const t = v / 0.35; r = t; y = h; }
    else if (v < 0.5) { const t = ((v - 0.35) / 0.15) * PI / 2; r = null; y = h - edge + Math.cos(t) * edge; r = -(1 - Math.sin(t)) * edge; }
    else if (v < 0.9) { const t = (v - 0.5) / 0.4; r = 0; y = h - edge - t * (h - edge * 2 + hem); }
    else { const t = ((v - 0.9) / 0.1) * PI / 2; y = edge - hem - Math.sin(t) * edge; r = -(1 - Math.cos(t)) * edge; }
    const full = R[p](a) + grow, q = v < 0.35 ? r * (full - edge) : full + r, z = Math.sin(a) * q, x = Math.cos(a) * q, s = spin(p);
    return [x * Math.cos(s) - z * Math.sin(s), y, x * Math.sin(s) + z * Math.cos(s)];
  }, p === 1 ? 260 : 200, 60);
}
export const H = { batter: 0.42, filling: 0.11, icing: 0.1 };
const drip = (u) => 0.1 + 0.16 * Math.max(0, Math.sin(u * PI * 2 * 11)) ** 0.8 * (0.55 + 0.45 * Math.sin(u * PI * 2 * 5 + 1));
const crumbs = () => { const t = cloth(512, 512, (g) => { const R = rnd(3); g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${R() * 0.5})`; g.beginPath(); g.arc(R() * 512, R() * 512, 1 + R() * 4, 0, 7); g.fill(); } }); return t; };
const sponge = (c) => mat(c, { roughness: 0.9, clearcoat: 0 });
const bumpy = (g, amt) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = amt * Math.sin(x * 37 + y * 29) * Math.sin(z * 41 - y * 23) * Math.sin(x * 19 + z * 17); p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k); } g.computeVertexNormals(); return g; };
export const bits = {
  plate: () => mesh(turned([[0, 0.02], [0.9, 0.02], [1.15, 0.05], [1.34, 0.13], [1.36, 0.1], [1.15, -0.02], [0.9, -0.06], [0, -0.06]], 100), gloss("#fdfdff"), [0, -0.08, 0]),
  tin: (p) => group(mesh(layer(p, 0.4, 0.03, 0.03), gloss("#aab4bf", { metalness: 0.85, roughness: 0.28 })), mesh(layer(p, 0.4, -0.04, 0.01), gloss("#7c8793", { metalness: 0.8, roughness: 0.4 }), [0, 0.006, 0])),
  batter: (p, c) => mesh(bumpy(layer(p, H.batter), 0.008), sponge(SPONGE[c])),
  filling: (p, c) => mesh(layer(p, H.filling, 0.015, 0.045), gloss(FILLING[c])),
  icing: (p, c) => mesh(layer(p, H.icing, 0.055, 0.05, drip), gloss(ICING[c], { roughness: 0.35 })),
  glaze: (p) => mesh(layer(p, H.icing + 0.015, 0.065, 0.05, (u) => drip(u) * 0.75), gloss("#f08a14", { roughness: 0.12, clearcoatRoughness: 0.02, transparent: true, opacity: 0.8 })),
  sugar: (p) => { const r = rnd(8); return group(...[...Array(120)].map(() => { const a = r() * PI * 2, side = r() < 0.4, q = side ? R[p](a) + 0.05 : Math.sqrt(r()) * (R[p](a) - 0.04), x = Math.cos(a) * q, z = Math.sin(a) * q, s = spin(p); return mesh(new THREE.SphereGeometry(0.032, 12, 8), gloss("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.25 }), [x * Math.cos(s) - z * Math.sin(s), side ? 0.04 - r() * 0.22 : 0.12, x * Math.sin(s) + z * Math.cos(s)]); })); },
  topping: (n) => [cherries, star, blooms][n](),
};
const cherry = (x, z, s = 1) => at(group(mesh(new THREE.SphereGeometry(0.24, 40, 28), gloss("#dc0f2b", { clearcoatRoughness: 0.02 }), [0, 0.22, 0], [0, 0, 0], [1, 0.92, 1]), mesh(tube([[0, 0.4, 0], [0.04, 0.62, 0], [0.18, 0.82, 0]], 0.02), gloss("#4b8b2b"))), x, 0, z, x * 3, s);
const cherries = () => group(cherry(-0.26, 0.14), cherry(0.27, 0.12), cherry(0, -0.22));
export { puffHeart } from "./tiles.js";
const starShape = (r, k = 0.5) => path2((s) => { for (let i = 0; i < 10; i++) { const a = (i * PI) / 5 + PI / 2, q = i % 2 ? r * k : r; s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); });
export const star3 = (r, c, d = 0.12) => mesh(slab(starShape(r), d, r * 0.2, 10), gloss(c));
const star = () => group(at(star3(0.42, "#ffc414"), 0, 0.56, -0.06), ...[[-0.5, 0.22], [0.5, 0.22]].map(([x, z]) => at(star3(0.2, "#ffd94d", 0.06), x, 0.28, z)));
const bloom = (c, s, x, z) => at(group(...[0, 1, 2, 3, 4].map((i) => { const a = (i * PI * 2) / 5; return mesh(new THREE.SphereGeometry(1, 28, 20), gloss(c, { clearcoat: 0.5 }), [Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24], [0, -a, 0.35], [0.22, 0.08, 0.17]); }), mesh(new THREE.SphereGeometry(0.12, 28, 20), gloss("#ffd21f"), [0, 0.15, 0], [0, 0, 0], [1, 0.75, 1])), x, 0.04, z, 0.3, s);
const blooms = () => group(bloom("#ff5fa2", 1.25, 0, -0.06), bloom("#fff", 0.7, -0.52, 0.3), bloom("#b27bff", 0.7, 0.5, 0.3));
