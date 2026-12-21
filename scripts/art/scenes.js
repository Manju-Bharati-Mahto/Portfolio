import { Studio, THREE, puffy, surface, turned, tube, slab, path2, mat, gloss, mesh, group, at, cloth, rnd } from "./studio.js";
import { bits, star3 } from "./cakes.js";
import * as T from "./town.js";
const PI = Math.PI;
const pose = (o, [x, y, z], [a, b, c] = [0, 0, 0], s = 1) => { o.position.set(x, y, z); o.rotation.set(a, b, c); o.scale.setScalar(s); return o; };
const plane = (w, h, m, p, r) => { const o = mesh(new THREE.PlaneGeometry(w, h), m, p, r); return o; };
const wood = (a, b, w = 1024, h = 512, planks = 6) => cloth(w, h, (g) => { const R = rnd(6); g.fillStyle = a; g.fillRect(0, 0, w, h); for (let k = 0; k < planks; k++) { const y = (k * h) / planks, t = h / planks; g.fillStyle = `rgba(${R() < 0.5 ? "255,220,160" : "60,20,0"},${R() * 0.18})`; g.fillRect(0, y, w, t); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(70,25,0,${0.05 + R() * 0.12})`; g.lineWidth = 1 + R() * 2; const q = y + R() * t; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(w * 0.3, q + R() * 10 - 5, w * 0.6, q + R() * 10 - 5, w, q); g.stroke(); } g.fillStyle = b; g.fillRect(0, y, w, 3); } });
const tiled = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const arch = (w, h) => path2((s) => { s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, PI, 0, true); s.lineTo(w / 2, 0); s.closePath(); });
const gold = () => gloss("#ffc32b", { metalness: 0.55, roughness: 0.25 });
const cam = (w, h, fov, pos, look) => { const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 100); c.position.set(...pos); c.lookAt(...look); c.updateMatrixWorld(); return c; };
const shelf = (w, color) => group(mesh(puffy(w, 0.2, 1.1, 0.07, { seg: 18 }), gloss(color), [0, 0, 0]), ...[-1, 1].map((s) => mesh(puffy(0.2, 0.6, 0.7, 0.08, { seg: 10 }), gloss(color), [s * (w / 2 - 0.5), -0.34, -0.15])));
const bakedCake = (p, a, f, i, t) => group(bits.plate(), pose(bits.batter(p, a), [0, 0, 0]), pose(bits.filling(p, f), [0, 0.42, 0]), pose(bits.batter(p, a), [0, 0.53, 0]), pose(bits.icing(p, i), [0, 0.95, 0]), pose(bits.topping(t), [0, 1.04, 0]));
const windowTo = (w, h, trim) => { const t = cloth(256, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, "#6ea8f5"); l.addColorStop(0.7, "#d6ecff"); l.addColorStop(0.71, "#7cc84a"); l.addColorStop(1, "#4a9c34"); g.fillStyle = l; g.fillRect(0, 0, 256, 256); }); return group(mesh(slab(arch(w + 0.4, h + 0.2), 0.12, 0.08), gloss(trim), [0, -0.1, -0.1]), mesh((() => { const g = new THREE.ShapeGeometry(arch(w, h), 30), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); return g; })(), new THREE.MeshBasicMaterial({ map: t }), [0, 0, 0.14]), mesh(puffy(0.1, h, 0.1, 0.04, { seg: 8 }), gloss(trim), [0, h / 2, 0.18]), mesh(puffy(w, 0.1, 0.1, 0.04, { seg: 8 }), gloss(trim), [0, h * 0.5, 0.18])); };

function bakery() {
  const wall = cloth(1024, 512, (g) => { g.fillStyle = "#ffd3e4"; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 16; i += 2) { g.fillStyle = "#ffe6ef"; g.fillRect(i * 64, 0, 64, 512); } });
  const check = tiled(cloth(128, 128, (g) => { g.fillStyle = "#fff4f8"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#e58bb4"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }), 9, 4);
  const awn = surface((u, v) => { const x = (u - 0.5) * 18, s = u * 18 - Math.floor(u * 18); return [x, 8.1 - v * 1.15 - (v > 0.88 ? 0.22 * Math.sin(s * PI) : 0), -1.2 + v * 1.1]; }, 360, 24);
  { const p = awn.attributes.position, c = []; for (let i = 0; i < p.count; i++) c.push(...(Math.floor(p.getX(i) + 9 + 1e-3) % 2 ? [1, 1, 1] : [0.85, 0.07, 0.25])); awn.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); }
  return group(
    plane(20, 10, new THREE.MeshPhysicalMaterial({ map: wall, roughness: 0.7 }), [0, 5, -2]), plane(20, 9, new THREE.MeshPhysicalMaterial({ map: check, roughness: 0.25, clearcoat: 0.7 }), [0, 0, 2.4], [-PI / 2, 0, 0]),
    mesh(puffy(20, 1.5, 0.3, 0.08, { seg: 20 }), gloss("#fff4f8"), [0, 0.75, -1.9]), mesh(puffy(20, 0.2, 0.5, 0.08, { seg: 20 }), gloss("#e0558f"), [0, 1.55, -1.85]), mesh(awn, gloss("#fff", { vertexColors: true, clearcoat: 0.4 })),
    ...[-1, 1].flatMap((s) => [pose(shelf(3.6, "#c9763a"), [s * 6.1, 4.3, -1.3]), pose(bakedCake(s > 0 ? 0 : 2, 0, 0, s > 0 ? 2 : 0, s > 0 ? 0 : 2), [s * 5.2, 4.5, -1.2], [0, 0, 0], 0.62), pose(bakedCake(1, 1, 2, 1, 1), [s * 6.95, 4.5, -1.2], [0, s * 0.3, 0], 0.56)]),
    pose(windowTo(2.2, 2.9, "#e0558f"), [0, 2.9, -1.9]),
  );
}
function classroom() {
  const paper = cloth(1024, 512, (g) => { g.fillStyle = "#ffe2a0"; g.fillRect(0, 0, 1024, 512); g.fillStyle = "rgba(255,255,255,.3)"; for (let y = 0; y < 8; y++) for (let x = 0; x < 17; x++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32, y * 64 + 32, 9, 0, 7); g.fill(); } });
  const floor = tiled(wood("#d1853f", "rgba(80,30,0,.6)"), 3, 2), books = (x, y, n, seed) => { const R = rnd(seed); let q = x; return [...Array(n)].map(() => { const w = 0.16 + R() * 0.16, h = 0.8 + R() * 0.45, b = mesh(puffy(w, h, 0.7, 0.04, { seg: 8 }), gloss(["#e0303a", "#2a7de0", "#2fae55", "#ffc02b", "#8d4fe0"][Math.floor(R() * 5)], { clearcoat: 0.5 }), [q + w / 2, y + h / 2, 0]); q += w + 0.015; return b; }); };
  const globe = group(mesh(new THREE.SphereGeometry(0.6, 50, 36), new THREE.MeshPhysicalMaterial({ clearcoat: 1, roughness: 0.3, map: cloth(512, 256, (g) => { const R = rnd(12); g.fillStyle = "#2a86e0"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#62bf45"; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse(R() * 512, 40 + R() * 176, 14 + R() * 34, 10 + R() * 22, R() * 3, 0, 7); g.fill(); } }) }), [0, 1, 0]), mesh(new THREE.TorusGeometry(0.72, 0.05, 14, 60, PI * 1.1), gold(), [0, 1, 0], [0, 0, -PI * 0.55]), mesh(turned([[0, 0.24], [0.08, 0.2], [0.14, 0.08], [0.5, 0.04], [0.5, 0], [0, 0]]), gold()));
  const apple = group(mesh(turned([[0, 0.06], [0.3, 0], [0.52, 0.3], [0.5, 0.66], [0.26, 0.82], [0.08, 0.76], [0, 0.7]]), gloss("#e0182c", { clearcoatRoughness: 0.03 })), mesh(tube([[0, 0.7, 0], [0.03, 0.9, 0], [0.12, 1.02, 0]], 0.03), mat("#6b3b16")));
  const flags = [...Array(19)].map((_, i) => { const x = -9 + i, y = 7.5 - 0.5 * Math.sin(((i % 6) / 6) * PI); return mesh(slab(path2((s) => { s.moveTo(-0.38, 0); s.lineTo(0.38, 0); s.lineTo(0, -0.75); s.closePath(); }), 0.03, 0.03), gloss(["#e0303a", "#ffc02b", "#2a7de0", "#2fae55", "#f06ab0"][i % 5], { clearcoat: 0.4 }), [x, y, -1.7]); });
  return group(
    plane(20, 10, new THREE.MeshPhysicalMaterial({ map: paper, roughness: 0.8 }), [0, 5, -2]), plane(20, 9, new THREE.MeshPhysicalMaterial({ map: floor, roughness: 0.55, clearcoat: 0.2 }), [0, 0, 2.4], [-PI / 2, 0, 0]),
    mesh(puffy(20, 1.7, 0.3, 0.06, { seg: 20 }), new THREE.MeshPhysicalMaterial({ color: "#e2964a", roughness: 0.4, clearcoat: 0.6 }), [0, 0.85, -1.9]), mesh(puffy(20, 0.2, 0.5, 0.08, { seg: 20 }), gloss("#a85a22"), [0, 1.75, -1.85]), ...flags,
    ...[-1, 1].flatMap((s) => [pose(shelf(3.6, "#b5682c"), [s * 6.7, 4.5, -1.3]), pose(shelf(3.6, "#b5682c"), [s * 6.7, 2.55, -1.3])]),
    group(...books(-8.2, 4.6, 8, 2)).translateZ(-1.2), pose(globe, [-5.8, 4.6, -1.1]), pose(apple, [5.6, 4.6, -1.1], [0, 0, 0], 1.1), group(...books(6.4, 4.6, 8, 5)).translateZ(-1.2), group(...books(-8.2, 2.65, 11, 8)).translateZ(-1.2), group(...books(5.2, 2.65, 11, 11)).translateZ(-1.2),
  );
}
const velvet = (w, h, folds, c, phase = 0) => mesh(surface((u, v) => { const k = 0.75 + 0.25 * v; return [(u - 0.5) * w, (0.5 - v) * h, (0.24 * Math.sin(u * PI * 2 * folds + phase) + 0.07 * Math.sin(u * PI * 2 * folds * 2.3 + 1 + v)) * k]; }, folds * 36, 30), mat(c, { roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5, sheen: 1, sheenRoughness: 0.35, sheenColor: "#ff9a9a" }));
function stage() {
  const floor = tiled(wood("#d8924a", "rgba(80,30,0,.7)", 1024, 512, 8), 1.4, 1.2);
  return group(
    pose(velvet(13, 8, 22, "#7a3fd0"), [0, 4, -2.2]), plane(14, 7, new THREE.MeshPhysicalMaterial({ map: floor, roughness: 0.55, clearcoat: 0.25 }), [0, 0, 1], [-PI / 2, 0, 0]),
    ...[-1, 1].map((s) => group(mesh(turned([[0.5, 0], [0.5, 0.35], [0.4, 0.42], [0.33, 0.6], [0.3, 3], [0.33, 5.6], [0.42, 5.8], [0.5, 5.9], [0.5, 6.2], [0, 6.2]], 70, 160), gold(), [s * 3.15, 0, 1.2]))),
    mesh(surface((u, v) => { const x = (u - 0.5) * 10.4; return [x, 6.9 - v * (0.95 + 0.42 * Math.abs(Math.sin(u * PI * 5))), 1 + 0.13 * Math.sin(u * PI * 2 * 26) + 0.2 * v]; }, 700, 30), mat("#c9152c", { roughness: 0.6, sheen: 1, sheenColor: "#ff9a9a", sheenRoughness: 0.35 })),
    mesh(tube([...Array(161)].map((_, i) => { const u = i / 160; return [(u - 0.5) * 10.4, 6.9 - (0.95 + 0.42 * Math.abs(Math.sin(u * PI * 5))), 1.22 + 0.1]; }), 0.09, 900), gold()),
    ...[...Array(11)].map((_, i) => group(mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: "#fff3b8" }), [-4 + i * 0.8, 0.16, 3.1]), mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, PI * 2, 0, PI / 2), gold(), [-4 + i * 0.8, 0.02, 3.3]))),
  );
}
const fringe = (w, h) => group(velvet(w, h, 5, "#d3172e"), mesh(tube([...Array(81)].map((_, i) => { const u = i / 80; return [(u - 0.5) * w, -h / 2 + 0.16, 0.06 + 0.24 * Math.sin(u * PI * 10) + 0.07 * Math.sin(u * PI * 23 + 2)]; }), 0.1, 400), gold()));
const belt = () => { const n = 9, kids = []; for (let i = -n; i <= n; i++) { kids.push(mesh(puffy(0.92, 0.1, 2.4, 0.045, { seg: 12 }), mat("#2c343d", { roughness: 0.5, clearcoat: 0.5 }), [i, 0.5, 0]), mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 50).rotateX(PI / 2), gloss("#c3ccd6", { metalness: 0.7 }), [i, 0.02, 1.16]), mesh(new THREE.SphereGeometry(0.1, 20, 14), gloss("#ff5f9c"), [i, 0.02, 1.23])); } kids.push(mesh(puffy(n * 2 + 2, 0.14, 0.2, 0.06, { seg: 10 }), gloss("#e0558f"), [0, 0.42, 1.2]), mesh(puffy(n * 2 + 2, 0.5, 0.1, 0.04, { seg: 10 }), gloss("#b23a70"), [0, 0.05, 1.05])); return group(...kids); };

const SOFT = [[0, "#ffffff"], [0.4, "#fff0e0"], [0.52, "#c9a7b4"], [1, "#6b4a58"]];
const room = { key: { dir: [-0.45, 0.75, 1], color: "#fff0d4", power: 2.1, soft: 0.16 }, sky: { top: "#fff6ee", side: "#fff0f4", ground: "#e8c0c8", power: 0.85 }, exposure: 1.42, center: [0, 3.5, 0], radius: 11, map: 4096 };
const one = (make, w, h, camera, light, q = 0.86) => async (n, k) => { const s = new Studio().env(SOFT, 0.5), sc = new THREE.Scene(); sc.add(make()); s.shoot(sc, camera(), Math.round(w * k), Math.round(h * k), { ...room, ...light, samples: n }); return s.save(q); };
const orth = (w, h, tall, pos, look) => () => { const c = new THREE.OrthographicCamera((-tall * w) / h / 2, (tall * w) / h / 2, tall / 2, -tall / 2, 0.1, 60); c.position.set(...pos); c.lookAt(...look); c.updateMatrixWorld(); return c; };
const town = (pick) => async (n, k) => { const s = new Studio().env(T.ENV, 0.7), { scene, camera, P } = T.build(); if (pick) { scene.children.filter((o) => o !== P[pick]).forEach((o) => o.traverse((x) => { if (x.isMesh) x.visible = false; })); } s.shoot(scene, camera, Math.round(1720 * k), Math.round(1080 * k), { ...T.LIGHT, samples: n, ...(pick && { exposure: 1.32 }) }); return s.save(0.88); };
/* Boards are drawn from straight above, in the same units as the games: 100 to one. */
const top = (w, h) => () => { const c = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 60); c.position.set(0, 0, 20); c.updateMatrixWorld(); return c; };
const FLAT = { key: { dir: [-0.55, 0.75, 1.1], color: "#fff3dc", power: 2.3, soft: 0.16 }, sky: { top: "#ffffff", side: "#ffffff", ground: "#ffffff", power: 0.62 }, exposure: 1.3, center: [0, 0, 0], radius: 5.6, map: 4096 };
const timber = (seed, a, b, dark) => cloth(512, 512, (g) => { const R = rnd(seed); const l = g.createLinearGradient(0, 0, 512, 0); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${R() < 0.7 ? dark : "255,220,170"},${0.04 + R() * 0.16})`; g.lineWidth = 0.6 + R() * 3; const y = R() * 512, k = R() * 26 - 13; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + k, 340, y - k, 512, y + k * 0.4); g.stroke(); } });
const bar = (x0, y0, x1, y1, z, m, r = 0.05) => mesh(puffy(x1 - x0, y1 - y0, 0.36, r, { seg: 20 }), m, [(x0 + x1) / 2, (y0 + y1) / 2, z]);
/** Wood that follows the world, so separate bars can share one texture. */
const grain = (t, up) => { const m = new THREE.MeshPhysicalMaterial({ color: "#fff", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.15 }); t.wrapS = t.wrapT = THREE.RepeatWrapping; m.onBeforeCompile = (s) => { s.uniforms.wood = { value: t }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp = (modelMatrix * vec4(position, 1.)).xyz;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 wp; uniform sampler2D wood;").replace("#include <color_fragment>", `diffuseColor.rgb *= texture2D(wood, ${up ? "wp.yx" : "wp.xy"} * .24).rgb;`); }; m.customProgramCacheKey = () => "wood" + up; return m; };
function backgammon() {
  const t = timber(3, "#9a5824", "#9a5824", "40,12,0"), H = grain(t, false), V = grain(timber(4, "#9a5824", "#9a5824", "40,12,0"), true), X = (x) => (x - 370) / 100, Y = (y) => (235 - y) / 100;
  const b = (x0, y0, x1, y1, m) => bar(X(x0), Y(y1), X(x1), Y(y0), 0, m);
  const felt = cloth(512, 512, (g) => { const R = rnd(8); g.fillStyle = "#1f7a4c"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,30,10" : "190,255,210"},${R() * 0.13})`; g.fillRect(R() * 512, R() * 512, 1.6, 1.6); } });
  const tri = (x, y, d, c) => mesh(slab(path2((s) => { s.moveTo(X(x - 22), Y(y)); s.lineTo(X(x + 22), Y(y)); s.lineTo(X(x), Y(y + d * 184)); s.closePath(); }), 0.012, 0.018, 4), mat(c, { roughness: 0.5, clearcoat: 0.4 }), [0, 0, -0.1]);
  const col = (c) => 22 + c * 50 + (c > 5 ? 44 : 0) + 25;
  return group(mesh(new THREE.PlaneGeometry(7.3, 4.6), mat("#2a1206"), [0, 0, -0.17]),
    ...[[172, 300], [516, 300]].map(([x, w]) => mesh(new THREE.PlaneGeometry(w / 100, 4.3), new THREE.MeshPhysicalMaterial({ map: felt, roughness: 0.95 }), [X(x), 0, -0.1])), mesh(new THREE.PlaneGeometry(0.44, 4.3), mat("#2a1206", { roughness: 0.8 }), [X(702), 0, -0.16]),
    ...[...Array(12)].flatMap((_, i) => [tri(col(i), 448, -1, (i + 1) % 2 ? "#b8341f" : "#f0dfb2"), tri(col(i), 22, 1, i % 2 ? "#b8341f" : "#f0dfb2")]),
    b(0, 0, 740, 20, H), b(0, 450, 740, 470, H), b(0, 8, 22, 462, V), b(322, 12, 343.5, 458, V), b(344.5, 12, 366, 458, V), b(666, 12, 680, 458, V), b(724, 8, 740, 462, V), b(676, 220, 728, 250, H),
    ...[90, 380].map((y) => mesh(puffy(0.3, 0.46, 0.06, 0.028, { seg: 12 }), gloss("#ffcf4a", { metalness: 0.7 }), [X(344), Y(y), 0.19])),
  );
}
/** Eight squares of one unit, inside a frame 0.3 wide. */
function checkers() {
  const L = [1, 2, 3, 4].map((s) => timber(s + 20, "#f2d6a0", "#e4bd7c", "120,60,10")), K = [1, 2, 3, 4].map((s) => timber(s + 30, "#7d4520", "#623112", "20,5,0")), R = rnd(2), H = grain(timber(5, "#84461a", "#84461a", "30,8,0"), false), V = grain(timber(6, "#84461a", "#84461a", "30,8,0"), true);
  return group(...[...Array(64)].map((_, i) => { const x = i & 7, y = i >> 3, s = (x + y) % 2 ? K : L; return mesh(new THREE.PlaneGeometry(0.985, 0.985), new THREE.MeshPhysicalMaterial({ map: s[Math.floor(R() * 4)], roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }), [x - 3.5, 3.5 - y, 0], [0, 0, R() < 0.5 ? 0 : PI]); }), mesh(new THREE.PlaneGeometry(8, 8), mat("#2a1206"), [0, 0, -0.02]), bar(-4.3, 4, 4.3, 4.3, 0.04, H, 0.09), bar(-4.3, -4.3, 4.3, -4, 0.04, H, 0.09), bar(-4.3, -4.2, -4, 4.2, 0.04, V, 0.09), bar(4, -4.2, 4.3, 4.2, 0.04, V, 0.09));
}
export const SCENES = {
  backgammon: one(backgammon, 1480, 940, top(7.4, 4.7), FLAT), checkers: one(checkers, 1032, 1032, top(8.6, 8.6), { ...FLAT, radius: 6.4 }),
  town: town(), "town-pairs": town("pairs"), "town-dress": town("dress"), "town-cakes": town("cakes"),
  bakery: one(bakery, 1400, 900, () => cam(1400, 900, 34, [0, 4.3, 13.2], [0, 3.9, 0])),
  classroom: one(classroom, 1400, 900, () => cam(1400, 900, 34, [0, 4.3, 13.2], [0, 3.9, 0])),
  stage: one(stage, 900, 780, () => cam(900, 780, 30, [0, 3.6, 13.4], [0, 3.35, 0]), { radius: 8, sky: { top: "#ffe9d0", side: "#f4d8ff", ground: "#c08a6a", power: 0.75 } }),
  curtain: one(() => fringe(4, 7), 400, 700, orth(400, 700, 7.02, [0, 0, 12], [0, 0, 0]), { center: [0, 0, 0], radius: 5 }),
  belt: one(belt, 96, 72, orth(96, 72, 0.75 * 2, [0, 4.6, 12], [0, 0.22, 0]), { center: [0, 0, 0], radius: 10 }, 0.9),
};
