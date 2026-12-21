import { Studio, THREE, puffy, surface, turned, tube, slab, path2, mat, gloss, mesh, group, at, cloth, bush, rnd } from "./studio.js";
import { guest } from "./guest.js";
const W = 1720, H = 1080;
const PI = Math.PI;

/* ── Land ─────────────────────────────────────────────────────────────── */
const ROAD = new THREE.CatmullRomCurve3([[1.6, 9], [1.3, 6.8], [-0.9, 5.2], [-0.6, 3.7], [1.3, 2.5], [0.9, 1], [0, -0.6]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const LEFT = new THREE.CatmullRomCurve3([[-0.7, 4.3], [-2.4, 3.9], [-4, 3], [-5.2, 1.6]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const RIGHT = new THREE.CatmullRomCurve3([[1.2, 2.6], [2.8, 3.1], [4.3, 2.9], [5.5, 1.9]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const ROADS = [[ROAD, (t) => 1.02 - t * 0.5], [LEFT, (t) => 0.62 - t * 0.14], [RIGHT, (t) => 0.6 - t * 0.14]].map(([c, w]) => c.getPoints(90).map((p, i) => [p.x, p.z, w(i / 90)]));
const road = (x, z) => { let d = 9; for (const r of ROADS) for (const [a, b, w] of r) d = Math.min(d, Math.hypot(x - a, z - b) - w); return d; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const land = (x, z) => {
  let y = 1.5 * Math.exp(-((x / 3.6) ** 2 + ((z + 2.4) / 3) ** 2)) + 0.95 * Math.exp(-(((x + 6.2) / 2.6) ** 2 + ((z + 1) / 2.6) ** 2)) + 0.8 * Math.exp(-(((x - 6.4) / 2.7) ** 2 + ((z + 0.6) / 2.6) ** 2));
  y += 2.5 * Math.exp(-(((x + 4) / 5) ** 2 + ((z + 11) / 3.4) ** 2)) + 2.9 * Math.exp(-(((x - 6.5) / 5) ** 2 + ((z + 12) / 3.4) ** 2)) - sm(2, 9, z) * 0.9 + 0.9 * Math.exp(-(((x + 5.6) / 2.2) ** 2 + ((z - 6.6) / 1.8) ** 2));
  return y - 0.1 * (1 - sm(0, 0.22, road(x, z)));
};
function ground() {
  const N = 420, g = new THREE.PlaneGeometry(34, 28, N, N).rotateX(-PI / 2).translate(0, 0, -4), p = g.attributes.position, col = [], c = new THREE.Color(), gold = new THREE.Color("#ffbe3a"), dark = new THREE.Color("#d9701a"), G = [new THREE.Color("#57b82f"), new THREE.Color("#2f9433"), new THREE.Color("#8fd63f")];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = road(x, z), n = Math.sin(x * 1.3 + z * 0.7) * Math.sin(z * 1.1 - x * 0.4);
    p.setY(i, land(x, z));
    c.copy(G[0]).lerp(n > 0 ? G[2] : G[1], Math.abs(n) * 0.45).lerp(G[2], sm(-4, -10, z) * 0.5);
    const e = 1 - sm(-0.02, 0.07, d); if (e > 0) c.lerp(gold.clone().lerp(dark, sm(-0.34, 0, d) * 0.85 + 0.25 * (0.5 + 0.5 * Math.sin(x * 2.1 - z * 1.7))), e);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return mesh(g, mat("#fff", { vertexColors: true, roughness: 0.75, clearcoat: 0.15, clearcoatRoughness: 0.6 }));
}
/** Tufts along the edges of the road, so grass overlaps it. */
function verge() {
  const R = rnd(5), spots = [];
  for (const r of ROADS) for (let i = 2; i < r.length - 1; i += 1) { const [x, z, w] = r[i], [a, b] = r[i + 1] ?? r[i], l = Math.hypot(a - x, b - z) || 1; for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const o = w + 0.02 + R() ** 2 * 0.5; spots.push([x - ((b - z) / l) * o * s + (R() - 0.5) * 0.1, z + ((a - x) / l) * o * s + (R() - 0.5) * 0.1]); } }
  const ok = spots.filter(([x, z]) => road(x, z) > 0.015), inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat("#fff", { roughness: 0.6 }), ok.length), m = new THREE.Matrix4(), c = new THREE.Color();
  ok.forEach(([x, z], i) => { const s = 0.03 + R() ** 2 * 0.085; m.compose(new THREE.Vector3(x, land(x, z), z), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.8, s)); inst.setMatrixAt(i, m); inst.setColorAt(i, c.set("#4aa92c").offsetHSL(0, 0, (R() - 0.5) * 0.1)); });
  inst.castShadow = inst.receiveShadow = true; return inst;
}

/* ── Parts ─────────────────────────────────────────────────────────────── */
const WHITE = () => mat("#f7f3ee", { roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 });
const glass = () => gloss("#7fb8ee", { roughness: 0.08, emissive: "#3a6ea8", emissiveIntensity: 0.35 });
const arch = (w, h) => path2((s) => { s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); });
const disc = (r) => path2((s) => s.absarc(0, 0, r, 0, PI * 2));
const pane = (w, h, trim, inner = glass(), r = 0.1) => group(mesh(puffy(w + 0.16, h + 0.16, 0.12, 0.055, { seg: 14 }), gloss(trim)), mesh(puffy(w, h, 0.08, 0.035, { seg: 10 }), inner, [0, 0, 0.05]));
const round = (r, trim, inner = glass()) => group(mesh(new THREE.TorusGeometry(r, 0.07, 18, 60), gloss(trim)), mesh(slab(disc(r), 0.03, 0.02), inner, [0, 0, -0.02]));
const doorway = (w, h, color, trim) => group(mesh(slab(arch(w + 0.22, h + 0.11), 0.08, 0.05), gloss(trim), [0, -0.02, -0.03]), mesh(slab(arch(w, h), 0.07, 0.03), gloss(color), [0, 0, 0.03]));
const sign = (text, w, h, o = {}) => { const t = cloth(512, Math.round((512 * h) / w), (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, o.a ?? "#fff3cf"); l.addColorStop(1, o.b ?? "#ffcf6b"); g.fillStyle = l; g.fillRect(0, 0, W, H); g.font = `900 ${H * 0.62}px "Arial Rounded MT Bold", Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = H * 0.1; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.strokeText(text, W / 2, H * 0.54); g.fillStyle = o.ink ?? "#7a2fc0"; g.fillText(text, W / 2, H * 0.54); }); return group(mesh(puffy(w + 0.14, h + 0.14, 0.14, 0.06, { seg: 14 }), gloss(o.rim ?? "#8b4fd0")), mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.4, clearcoat: 0.6 }), [0, 0, 0.075])); };
/** A gabled roof with soft, overhanging edges. */
const gable = (w, h, d, color, trim) => group(...[-1, 1].map((s) => { const l = Math.hypot(w / 2, h) + 0.18, a = Math.atan2(h, w / 2); return mesh(puffy(l, 0.16, d, 0.075, { seg: 20 }), gloss(color, { clearcoat: 0.5 }), [(s * w) / 4 + s * 0.05, h / 2 - 0.02, 0], [0, 0, -s * a]); }), mesh(new THREE.CapsuleGeometry(0.1, d - 0.1, 8, 20).rotateX(PI / 2), gloss(trim), [0, h + 0.09, 0]));
const wedge = (w, h, d, m) => mesh(slab(path2((s) => { s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.closePath(); }), d, 0.02), m, [0, 0, -d / 2]);

function school() {
  const red = "#e8483c", body = WHITE();
  const clock = cloth(256, 256, (g) => { g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = "#2b5fa8"; g.lineCap = "round"; for (let i = 0; i < 12; i++) { g.rotate(PI / 6); g.lineWidth = i % 3 === 2 ? 14 : 7; g.beginPath(); g.moveTo(0, -100); g.lineTo(0, -84); g.stroke(); } g.lineWidth = 14; g.beginPath(); g.moveTo(0, -62); g.lineTo(0, 0); g.lineTo(44, 24); g.stroke(); });
  return group(
    mesh(puffy(2.9, 1.8, 2.3, 0.16, { taper: -0.05, bulge: 0.02 }), body, [0, 0.9, 0]), at(group(wedge(2.9, 1.02, 2.2, body), at(gable(3.15, 1.12, 2.75, red, "#c4302a"), 0, 0.04, 0)), 0, 1.74, 0),
    mesh(puffy(1.25, 1.1, 1.1, 0.1, { seg: 18 }), body, [0, 3, 0]), at(group(wedge(1.25, 0.5, 1.05, body), gable(1.45, 0.62, 1.5, red, "#c4302a")), 0, 3.5, 0),
    at(group(mesh(slab(arch(0.62, 0.72), 0.06, 0.05), gloss(red), [0, 0, 0]), mesh(slab(arch(0.5, 0.62), 0.02, 0), mat("#33506f"), [0, 0.04, 0.11])), 0, 2.72, 0.52),
    mesh(turned([[0, 0.46], [0.07, 0.45], [0.12, 0.36], [0.15, 0.18], [0.24, 0.04], [0.25, 0], [0.2, 0.02], [0, 0.04]]), gloss("#ffb81c", { metalness: 0.6, roughness: 0.22 }), [0, 2.8, 0.72]), mesh(new THREE.SphereGeometry(0.06, 20, 16), gloss("#c97a08"), [0, 2.79, 0.75]),
    at(group(mesh(new THREE.TorusGeometry(0.27, 0.06, 18, 50), gloss("#2b5fa8")), mesh(new THREE.CircleGeometry(0.27, 40), new THREE.MeshPhysicalMaterial({ map: clock, roughness: 0.3, clearcoat: 1 }))), 0, 2.26, 1.22),
    at(doorway(0.98, 1.22, "#f28a1c", red), 0, 0, 1.13), mesh(puffy(0.03, 1.05, 0.04, 0.012, { seg: 4 }), mat("#8a3f08"), [0, 0.55, 1.28]), ...[-0.24, 0.24].map((x) => at(round(0.15, "#c4581a"), x, 0.82, 1.28)), ...[-0.08, 0.08].map((x) => mesh(new THREE.SphereGeometry(0.045, 16, 12), gloss("#ffd84d", { metalness: 0.5 }), [x, 0.5, 1.29])),
    ...[-1.02, 1.02].map((x) => at(pane(0.5, 0.62, red), x, 0.98, 1.16)), ...[-0.45, 0.45].map((z) => { const p = pane(0.46, 0.62, red); p.position.set(1.49, 0.98, z); p.rotation.y = PI / 2; return p; }),
    at(sign("PAIRS", 1.15, 0.3, { rim: "#2b5fa8", ink: "#c4302a" }), 0, 1.55, 1.26),
    ...[0, 1].map((i) => mesh(puffy(1.5 + i * 0.35, 0.11, 0.5 + i * 0.22, 0.05, { seg: 12 }), mat("#b58ad8"), [0, 0.06 - i * 0.07, 1.34 + i * 0.08])),
  );
}

function bakery() {
  const pink = "#ff6fae", drip = (u) => 0.16 + 0.2 * Math.max(0, Math.sin(u * PI * 2 * 9)) ** 0.7 * (0.6 + 0.4 * Math.sin(u * PI * 2 * 4 + 1)) + 0.05 * Math.sin(u * 40);
  const R = 1.72, icing = surface((u, v) => { const a = u * PI * 2, t = v; const r = t < 0.7 ? Math.sin((t / 0.7) * PI / 2) * R : R + 0.13 * Math.sin(((t - 0.7) / 0.3) * PI * 0.9) - 0.02, y = t < 0.7 ? 0.98 * Math.cos((t / 0.7) * PI / 2) ** 0.85 + 0.3 : 0.3 - ((t - 0.7) / 0.3) * (0.3 + drip(u)); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 360, 70);
  const wall = surface((u, v) => { const a = u * PI * 2, r = 1.48 + 0.14 * Math.sin(v * PI) + 0.06 * (v > 0.02 ? 1 : 0); return [Math.cos(a) * r, v * 1.85, Math.sin(a) * r]; }, 120, 40);
  const on = (o, a, y, r = 1.66) => { o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.y = a; return o; };
  const R1 = rnd(9), sprinkles = [...Array(46)].map((_, i) => { const a = i * 2.39996, t = 0.14 + 0.74 * ((i + 0.5) / 46), r = Math.sin(t * PI / 2) * R, y = 0.98 * Math.cos(t * PI / 2) ** 0.85 + 0.33; return mesh(new THREE.CapsuleGeometry(0.035, 0.13, 6, 12), gloss(["#ffe14d", "#54c8ff", "#8fe65a", "#ffffff", "#b27bff"][i % 5]), [Math.cos(a) * r, y, Math.sin(a) * r], [R1() * 3, R1() * 3, PI / 2]); });
  const awning = surface((u, v) => { const a = (u - 0.5) * 1.25, r = 1.64 + v * 0.42; return [Math.sin(a) * r, 0.28 - v * 0.26 - (v > 0.9 ? 0.05 * Math.abs(Math.sin(u * PI * 7)) : 0), Math.cos(a) * r]; }, 140, 14);
  { const p = awning.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)) / 1.25 + 0.5; col.push(...(Math.floor(a * 7 + 1e-3) % 2 ? [1, 1, 1] : [0.82, 0.05, 0.09])); } awning.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); }
  const shopGlass = gloss("#bfe3ff", { roughness: 0.06, emissive: "#ffcf7a", emissiveIntensity: 0.5 });
  const bent = (w, h, r) => surface((u, v) => { const a = (u - 0.5) * (w / r); return [Math.sin(a) * r, v * h, Math.cos(a) * r]; }, 40, 12);
  const stack = (x, z, h) => group(mesh(new THREE.CylinderGeometry(0.17, 0.2, h, 32), gloss("#b9c2cc", { metalness: 0.8, roughness: 0.25 }), [x, h / 2, z]), mesh(new THREE.TorusGeometry(0.18, 0.05, 14, 40).rotateX(PI / 2), gloss("#8d98a5", { metalness: 0.8 }), [x, h, z]), mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), mat("#2a2f36"), [x, h + 0.02, z]));
  return group(
    mesh(wall, mat("#ffe3b0", { clearcoat: 0.5, clearcoatRoughness: 0.35 })), at(group(mesh(icing, gloss(pink, { clearcoatRoughness: 0.04, roughness: 0.25 })), ...sprinkles), 0, 1.62, 0),
    at(stack(0, 0, 1), -0.95, 2, -0.75), at(stack(0, 0, 0.75), -0.45, 2.3, -0.95),
    mesh(new THREE.SphereGeometry(0.42, 48, 32), gloss("#e01b34", { clearcoatRoughness: 0.02 }), [0.05, 3.12, 0]), mesh(tube([[0.05, 3.48, 0], [0.12, 3.75, 0], [0.4, 3.98, 0.05]], 0.035), gloss("#4b8b2b")), mesh(slab(path2((s) => { s.moveTo(0, 0); s.bezierCurveTo(0.12, 0.22, 0.4, 0.2, 0.5, 0); s.bezierCurveTo(0.36, -0.14, 0.12, -0.14, 0, 0); }), 0.02, 0.02), gloss("#5fbb35"), [0.34, 3.95, 0.05], [0, 0, 0.2]),
    on(doorway(0.62, 1.08, "#8b4fd0", pink), -0.62, 0, 1.56), on(round(0.15, "#ffd84d"), -0.62, 0.78, 1.69), on(mesh(new THREE.SphereGeometry(0.045, 16, 12), gloss("#ffd84d", { metalness: 0.5 })), -0.49, 0.5, 1.72),
    mesh(bent(1.62, 0.86, 1.67), gloss(pink), [0, 0.36, 0], [0, 0.42, 0]), mesh(bent(1.42, 0.68, 1.7), shopGlass, [0, 0.45, 0], [0, 0.42, 0]), mesh(awning, gloss("#fff", { vertexColors: true, clearcoat: 0.4 }), [0, 1.22, 0], [0, 0.42, 0]),
    ...[-0.3, 0.02, 0.34].map((d, i) => { const a = 0.42 + d, p = [Math.sin(a) * 1.74, 0.5, Math.cos(a) * 1.74]; return group(mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.15, 24), gloss(["#f7dc94", "#8a4b1c", "#f7dc94"][i]), [p[0], 0.57, p[2]]), mesh(new THREE.SphereGeometry(0.15, 24, 16), gloss(["#ff9cc2", "#fff3df", "#a57bf0"][i]), [p[0], 0.68, p[2]], [0, 0, 0], [1, 0.75, 1]), mesh(new THREE.SphereGeometry(0.045, 16, 12), gloss("#e01b34"), [p[0], 0.82, p[2]])); }),
    on(at(sign("CAKES", 1.2, 0.32, { rim: "#e0458c", ink: "#e0458c" }), 0, 0, 0), 0.04, 1.62, 1.95),
  );
}

function van() {
  const teal = "#19b5a5", wheel = (x, z) => group(mesh(new THREE.TorusGeometry(0.17, 0.085, 18, 40), mat("#23262b", { roughness: 0.6 }), [x, 0.22, z]), mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 30).rotateX(PI / 2), gloss("#dfe5ea", { metalness: 0.6 }), [x, 0.22, z]));
  return group(mesh(puffy(1.35, 0.92, 0.95, 0.14), gloss("#fff8ee"), [-0.25, 0.8, 0]), mesh(puffy(1.37, 0.2, 0.97, 0.08), gloss(teal), [-0.25, 0.46, 0]), mesh(puffy(0.78, 0.72, 0.9, 0.18), gloss(teal), [0.72, 0.6, 0]), mesh(puffy(0.5, 0.36, 0.92, 0.1), gloss("#9fd4ff", { roughness: 0.06 }), [0.72, 0.78, 0]), mesh(puffy(0.3, 0.34, 0.86, 0.12), gloss(teal), [1.12, 0.42, 0]), ...[-0.27, 0.27].map((z) => mesh(new THREE.SphereGeometry(0.09, 20, 14), gloss("#fff2b0", { emissive: "#ffdc60", emissiveIntensity: 0.5 }), [1.26, 0.48, z])), mesh(puffy(0.1, 0.1, 0.95, 0.045), gloss("#dfe5ea", { metalness: 0.7 }), [1.27, 0.27, 0]),
    ...[[-0.6, 0.42], [0.85, 0.42], [-0.6, -0.42], [0.85, -0.42]].map(([x, z]) => wheel(x, z)),
    at(group(mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.22, 30), gloss("#f2a93b"), [0, 0.1, 0]), mesh(new THREE.SphereGeometry(0.24, 30, 20), gloss("#ff8cbf"), [0, 0.25, 0], [0, 0, 0], [1, 0.8, 1]), mesh(new THREE.SphereGeometry(0.08, 20, 14), gloss("#e01b34"), [0, 0.47, 0])), -0.3, 1.24, 0));
}

function palace() {
  const stone = (c = "#a46be8") => mat(c, { roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }), gold = () => gloss("#ffc32b", { metalness: 0.55, roughness: 0.25 }), glow = () => gloss("#ffe27a", { emissive: "#ffb52b", emissiveIntensity: 1.1 });
  const cone = (r, h) => turned([[r * 1.22, 0], [r * 1.28, 0.07], [r * 1.02, 0.2], [r * 0.72, h * 0.4], [r * 0.36, h * 0.74], [0.03, h], [0, h + 0.02]]);
  const tower = (r, h, c, ch, flag) => group(mesh(turned([[r * 1.14, 0], [r * 1.1, 0.12], [r * 0.98, h * 0.3], [r * 0.94, h * 0.72], [r * 1.06, h * 0.9], [r * 1.2, h]], 60), stone(c)), mesh(new THREE.TorusGeometry(r * 1.17, 0.055, 16, 60).rotateX(PI / 2), gold(), [0, h, 0]), mesh(cone(r, ch), gloss("#ff5fa8"), [0, h + 0.02, 0]), mesh(new THREE.SphereGeometry(0.08, 24, 16), gold(), [0, h + ch + 0.06, 0]),
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), gold(), [0, h + ch + 0.26, 0]), mesh(surface((u, v) => [u * 0.46, (v - 0.5) * (0.26 - u * 0.1) + 0.03 * Math.sin(u * 6), 0.05 * Math.sin(u * 7)], 30, 6), gloss(flag, { clearcoat: 0.3 }), [0.01, h + ch + 0.34, 0]),
    ...[-0.35, 0.35, 0].map((a, i) => { const w = group(mesh(slab(arch(0.27, 0.46), 0.05, 0.03), gold()), mesh(slab(arch(0.18, 0.37), 0.03, 0.01), glow(), [0, 0.04, 0.065])), y = [h * 0.28, h * 0.28, h * 0.6][i]; w.position.set(Math.sin(a) * r * 0.93, y, Math.cos(a) * r * 0.93); w.rotation.y = a; return i < 2 && r < 0.5 ? null : w; }));
  const merlons = (w, z, y) => [...Array(7)].map((_, i) => mesh(puffy(0.24, 0.28, 0.24, 0.07, { seg: 8 }), stone("#bd8cf5"), [-w / 2 + (i * w) / 6, y, z]));
  const curtain = (s) => mesh(surface((u, v) => { const open = 0.1 + 0.34 * Math.sin(v * PI * 0.5) ** 2; const x = 0.5 - u * (0.5 - open * (v < 0.75 ? 1 : 1 - (v - 0.75) * 0.9)); return [s * x, 1.28 - v * 1.28, 0.035 * Math.sin(u * 26)]; }, 70, 40), gloss("#e0203a", { roughness: 0.5, clearcoat: 0.2 }), [0, 0.02, 1.02]);
  return group(
    mesh(puffy(2.7, 2.1, 1.9, 0.14, { bulge: 0.02, taper: 0.03 }), stone(), [0, 1.05, 0]), ...merlons(2.5, 0.85, 2.18), mesh(puffy(2.72, 0.12, 1.94, 0.05), gold(), [0, 1.98, 0]),
    at(tower(0.62, 1.7, "#b37ef0", 1.75, "#ffc32b"), 0, 2, -0.25), at(tower(0.55, 2.75, "#9a5fe2", 1.5, "#2fb85a"), -1.6, 0, 0.35), at(tower(0.55, 2.75, "#9a5fe2", 1.5, "#2f86e8"), 1.6, 0, 0.35), at(tower(0.36, 2.9, "#8450cf", 1.2, "#ff7a2b"), -0.98, 0.6, -0.7), at(tower(0.36, 2.9, "#8450cf", 1.2, "#ff7a2b"), 0.98, 0.6, -0.7),
    mesh(slab(arch(1.26, 1.5), 0.1, 0.07), gold(), [0, 0, 0.9]), mesh(slab(arch(1.04, 1.34), 0.02, 0), mat("#3a1466", { emissive: "#7a2f10", emissiveIntensity: 0.5 }), [0, 0, 1.07]), at(group(curtain(-1), curtain(1)), 0, 0, 0.1),
    at(sign("DRESS-UP", 1.5, 0.32, { rim: "#ffb81c" }), 0, 1.72, 1.02), ...[0, 1, 2].map((i) => mesh(puffy(1.5 + i * 0.3, 0.1, 0.4 + i * 0.28, 0.045, { seg: 10 }), mat("#e9d7ff"), [0, 0.05 - i * 0.09, 1.2 + i * 0.1])),
  );
}

const signpost = () => group(mesh(new THREE.CylinderGeometry(0.06, 0.08, 1, 20), mat("#9a5c2a"), [0, 0.5, 0]), at(group(mesh(slab(path2((s) => { s.moveTo(-0.55, -0.2); s.lineTo(0.4, -0.2); s.lineTo(0.68, 0); s.lineTo(0.4, 0.2); s.lineTo(-0.55, 0.2); s.closePath(); }), 0.08, 0.05), gloss("#e0302a")), mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshPhysicalMaterial({ transparent: true, roughness: 0.4, map: cloth(360, 136, (g) => { g.font = '900 104px "Arial Rounded MT Bold", Arial'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("EXIT", 180, 72); }) }), [0, 0, 0.14])), 0.05, 0.92, 0.02));

function sky() {
  const t = cloth(W, H, (g) => {
    const l = g.createLinearGradient(0, 0, 0, H * 0.62); l.addColorStop(0, "#7f7be8"); l.addColorStop(0.35, "#c08ae6"); l.addColorStop(0.68, "#ffb0b8"); l.addColorStop(1, "#ffe0a0"); g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H * 0.5); for (let i = 0; i < 22; i++) { g.rotate((PI * 2) / 22); const r = g.createRadialGradient(0, 0, 60, 0, 0, 1150); r.addColorStop(0, "rgba(255,244,200,.55)"); r.addColorStop(0.5, "rgba(255,220,235,.26)"); r.addColorStop(1, "rgba(255,220,255,0)"); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.lineTo(-86, -1150); g.lineTo(86, -1150); g.fill(); } g.restore();
    const s = g.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, 620); s.addColorStop(0, "rgba(255,246,200,.95)"); s.addColorStop(0.3, "rgba(255,225,160,.5)"); s.addColorStop(1, "rgba(255,220,180,0)"); g.fillStyle = s; g.fillRect(0, 0, W, H);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, depthWrite: false })); m.renderOrder = -5; return m;
}
const cloud = (seed, w, s) => { const R = rnd(seed), m = new THREE.MeshPhysicalMaterial({ color: "#fff", roughness: 0.9, emissive: "#ff9a5c", emissiveIntensity: 0.42 }); return at(group(...[...Array(26)].map((_, i) => { const x = (R() - 0.5) * 2, r = (0.34 + R() * 0.4) * (1.15 - Math.abs(x) * 0.75); return mesh(new THREE.SphereGeometry(r, 32, 24), m, [x * w, r * 0.45 + (1 - x * x) * R() * 0.5, (R() - 0.5) * 0.7], [0, 0, 0], [1.15, 0.85, 0.9]); })), 0, 0, 0, 0, s); };

export function build() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 120);
  camera.position.set(0, 6.3, 20.6); camera.lookAt(0, 2.95, 0); camera.updateMatrixWorld();
  const back = sky(); back.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 70); back.quaternion.copy(camera.quaternion); { const h = 2 * 70 * Math.tan((15 * PI) / 180); back.scale.set(h * camera.aspect * 1.01, h * 1.01, 1); }
  const put = (o, x, z, ry, s) => at(o, x, land(x, z) - 0.06, z, ry, s);
  const P = { pairs: put(school(), -5.5, 0.1, 0.3, 1.02), dress: put(palace(), 0.1, -2.6, 0, 0.98), cakes: group(put(bakery(), 5.35, 0.3, -0.12, 1), put(van(), 3.05, 1.45, -0.5, 0.82)) };
  const bushes = [[-8.1, 1.4, 1.5, 1.1], [-3.5, 0.2, 1.1, 0.8], [-7.2, 2, 1.1, 0.6], [-3.75, 1.5, 0.7, 0.45], [7.7, 1.5, 1.5, 1], [3.7, -0.6, 1.2, 0.9], [6.8, 2.2, 1, 0.55], [2.6, -0.9, 1.1, 0.8], [-2.4, -0.9, 1.1, 0.8], [-1.5, 0.1, 0.7, 0.4], [1.95, 0.25, 0.7, 0.4], [3.2, 5.2, 1.1, 0.55], [-3.2, 5.9, 1.2, 0.6], [7.2, 6.2, 1.9, 1], [-7.1, 5, 1.6, 0.9], [7.9, 4, 1.3, 0.8], [-5.6, 3.6, 0.8, 0.45], [4.6, 4.2, 0.6, 0.35]].map(([x, z, w, h], i) => put(bush(i + 3, w, h, w * 0.8, { n: Math.round(420 + w * 420), size: 0.075 + w * 0.016, flowers: i % 3 === 1 ? ["#ff9cc2", "#ffe14d", "#ffffff"][i % 2] : null, color: ["#4fae2e", "#3c9d34", "#63b834"][i % 3] }), x, z));
  const trees = [[-9.4, -5], [-7.6, -7], [-3.9, -6], [3.8, -6.4], [8.2, -6], [10, -4.4], [-11, -3.5]].map(([x, z], i) => put(group(mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 16), mat("#9a5c3a"), [0, 0.6, 0]), at(bush(i + 60, 2, 1.8, 2, { n: 900, size: 0.15, color: ["#58b53c", "#9a6fd8", "#e07ab8"][i % 3] }), 0, 1, 0), at(bush(i + 70, 1.7, -0.8, 1.7, { n: 420, size: 0.13, color: ["#3f9a30", "#8258c4", "#cc609f"][i % 3] }), 0, 1.05, 0)), x, z, 0, 1.05));
  const clouds = [[-5.4, 6.6, -18, 3, 1.2, 0.8], [6.6, 6.2, -18, 4, 1.1, 0.75], [-14.4, 6, -18, 5, 1.5, 0.9], [13.8, 6.2, -20, 6, 1.4, 0.9]].map(([x, y, z, s, w, k]) => { const c = cloud(s, w * 1.6, k); c.position.set(x, y, z); return c; });
  const folk = [put(guest({ eyes: 4, mouth: 0, hat: 2, nose: 2 }, { arm: 1 }), -1.95, 2.2, 0.35, 0.34), put(guest({ eyes: 3, mouth: 2, clothes: 0, nose: 1 }), 2.5, 4.2, -0.3, 0.36)];
  scene.add(back, ground(), verge(), ...bushes, ...trees, ...clouds, ...folk, put(signpost(), 5.5, 5.1, -0.2, 1.15), ...Object.values(P));
  return { scene, camera, P };
}
export const LIGHT = { key: { dir: [-0.62, 0.72, 0.66], color: "#ffe9c2", power: 2.35, soft: 0.13 }, sky: { top: "#9fb4ff", side: "#ffc9c4", ground: "#8fbf6a", power: 0.72 }, exposure: 1.16, center: [0, 1.5, 0], radius: 13, map: 4096 };
export const ENV = [[0, "#8f9cf0"], [0.35, "#ffd9e6"], [0.49, "#fff3cf"], [0.5, "#6fae4a"], [1, "#2c6b2a"]];
