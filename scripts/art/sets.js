import { Studio, THREE, group, at, mesh } from "./studio.js";
import * as C from "./cakes.js";
import * as T from "./tiles.js";
import * as O from "./things.js";
import * as G from "./guest.js";
const SOFT = [[0, "#ffffff"], [0.25, "#dfe9ff"], [0.48, "#ffffff"], [0.52, "#b9a7c4"], [1, "#6b5a78"]];
const LIGHT = { key: { dir: [-0.5, 0.85, 0.75], color: "#fff3dc", power: 2.5, soft: 0.2 }, sky: { top: "#eef2ff", side: "#f4ecff", ground: "#d8c4dc", power: 0.82 }, exposure: 1.3, map: 2048 };
/** Each item is a function that makes an object, or [object, holdout] where the holdout hides but is not seen. */
export function set({ w, h, camera, items, light = {}, env = SOFT, envI = 0.7, q = 0.9, center = [0, 0, 0], radius = 4 }) {
  const s = new Studio().env(env, envI);
  const this_ = async (name, n) => {
    const r = await items[name](), [o, hide] = Array.isArray(r) ? r : [r], sc = new THREE.Scene();
    if (hide) { hide.traverse((x) => { if (x.material) { x.material = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); x.renderOrder = -1; } }); sc.add(hide); }
    sc.add(o); if (r[2]) { const f = mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.34, color: "#101828" }), [0, 0.01, 0], [-Math.PI / 2, 0, 0]); f.castShadow = false; sc.add(f); } s.shoot(sc, camera, w, h, { ...LIGHT, ...light, samples: n, center, radius }); };
  return { items, w, h, shoot: async (name, n) => { await this_(name, n); return s.save(q); }, sheet: async (names, cols, n, quality) => {
    const c = Object.assign(document.createElement("canvas"), { width: w * cols, height: h * Math.ceil(names.length / cols) }), g = c.getContext("2d");
    for (const [i, k] of names.entries()) { await this_(k, n); g.drawImage(s.r.domElement, (i % cols) * w, Math.floor(i / cols) * h); }
    const b = await new Promise((ok) => c.toBlob(ok, "image/webp", quality)); return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(b); });
  } };
}
export const ortho = (w, h, tall, pos, look) => { const c = new THREE.OrthographicCamera((-tall * w) / h / 2, (tall * w) / h / 2, tall / 2, -tall / 2, 0.1, 60); c.position.set(...pos); c.lookAt(...look); c.updateMatrixWorld(); return c; };
export const SETS = {
  guest: () => {
    const items = { body: () => G.parts.body() };
    for (const [f, k] of [["noeyes", "noEyes"], ["nonose", "noNose"], ["nomouth", "noMouth"]]) items[f] = () => [G.parts[k](), G.parts.body()];
    for (const f of G.FEATURES) for (let c = 0; c < 5; c++) items[`${f}-${c}`] = () => [G.parts[f](G.PAINT[c]), G.parts.body()];
    const camera = new THREE.PerspectiveCamera(15, 0.84, 0.1, 60); camera.position.set(0, 2.6, 17.2); camera.lookAt(0, 1.86, 0);
    return set({ w: 420, h: 500, camera, items, center: [0, 1.6, 0], radius: 3 });
  },
  cakes: () => {
    const items = { plate: C.bits.plate };
    for (let p = 0; p < 3; p++) { items[`tin-${p}`] = () => C.bits.tin(p); items[`glaze-${p}`] = () => C.bits.glaze(p); items[`sugar-${p}`] = () => C.bits.sugar(p); for (const k of ["batter", "filling", "icing"]) for (let c = 0; c < 3; c++) items[`${k}-${p}-${c}`] = () => C.bits[k](p, c); }
    for (let n = 0; n < 3; n++) items[`topping-${n}`] = () => C.bits.topping(n);
    return set({ w: 320, h: 320, camera: ortho(1, 1, 2.9, [0, 6.2, 12], [0, 0.35, 0]), items, envI: 0.4, light: { exposure: 1.32 }, radius: 2.2 });
  },
  tiles: () => set({ w: 176, h: 176, camera: ortho(1, 1, 2.35, [0, 1.6, 12], [0, 0, 0]), items: { ...T.PICTURES, ...T.SPECIALS, back: T.back, front: T.front }, radius: 2 }),
  icons: () => set({ w: 336, h: 336, camera: (() => { const c = new THREE.PerspectiveCamera(19, 1, 0.1, 60); c.position.set(0, 3.1, 12.1); c.lookAt(0.14, 1.52, 0); return c; })(), envI: 0.5, items: Object.fromEntries(Object.entries(O.ICONS).map(([k, f]) => [k, async () => [await f(), null, true]])), center: [0, 1.5, 0], radius: 3.4, light: { exposure: 1.55, sat: 1.22, cut: 0.09 } }),
  board: () => set({ w: 168, h: 168, camera: ortho(1, 1, 2.12, [0, 12, 3.2], [0, 0.1, 0]), items: O.BOARD, envI: 0.28, light: { exposure: 1.5 }, radius: 1.8 }),
  mines: () => set({ w: 96, h: 96, camera: ortho(1, 1, 3.1, [0, 1.5, 12], [0, 0, 0]), items: O.MINES, radius: 2 }),
  mahjong: () => set({ w: 196, h: 252, camera: O.tileCam(), items: { tile: () => O.flatTile(), "tile-on": () => O.flatTile("#a8dcff") }, radius: 3, light: { key: { dir: [-0.5, 0.7, 1.1], color: "#fff3dc", power: 2.5, soft: 0.2 }, exposure: 1.5 } }),
  bats: () => set({ w: 300, h: 420, camera: ortho(300, 420, 3.15, [0, -0.15, 12], [0, -0.15, 0]), items: O.BATS, radius: 2.4 }),
  use: () => set({ w: 136, h: 136, camera: ortho(1, 1, 2.75, [0, 3.2, 12], [0, 0.92, 0]), items: O.USE, radius: 2.4 }),
};
