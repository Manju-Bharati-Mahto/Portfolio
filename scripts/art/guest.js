import { THREE, puffy, surface, turned, tube, slab, path2, mat, gloss, mesh, group, at, cloth } from "./studio.js";
const PI = Math.PI;
export const PAINT = ["#e8202f", "#9a3cf0", "#ffc21c", "#1f7df0", "#2bb045"];
const FUR = { roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 1, sheenRoughness: 0.4, sheenColor: "#e0b8ff" };
/** Radius of the body at height y: a soft egg. */
const body = (y) => { const t = Math.min(1, Math.max(0, y / 3.1)); return 1.12 * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.58) ** 2 * (t > 0.42 ? 1 : 1.12))) ; };
const front = (x, y) => Math.sqrt(Math.max(0.01, body(y) ** 2 - x * x));
export const parts = {
  body({ arm = 0 } = {}) {
    const m = mat("#8f45dc", FUR), belly = mat("#c99af7", FUR);
    return group(
      mesh(surface((u, v) => { const y = 0.02 + v * 3.06, r = body(y); return [Math.cos(u * PI * 2) * r, y, Math.sin(u * PI * 2) * r]; }, 110, 90), m),
      mesh(new THREE.SphereGeometry(1, 48, 32), belly, [0, 1.02, 0.42], [0, 0, 0], [0.8, 0.8, 0.79]),
      ...[-1, 1].flatMap((s) => [mesh(new THREE.SphereGeometry(0.3, 36, 24), m, [s * 0.78, 2.78, -0.05]), mesh(new THREE.SphereGeometry(0.18, 30, 20), belly, [s * 0.8, 2.8, 0.17]), mesh(new THREE.SphereGeometry(1, 36, 24), m, [s * 0.5, 0.1, 0.3], [0, s * 0.2, 0], [0.4, 0.22, 0.52])]),
      mesh(tube(arm ? [[-0.95, 1.5, 0.1], [-1.4, 1.8, 0.3], [-1.55, 2.3, 0.45]] : [[-0.95, 1.5, 0.1], [-1.28, 1.2, 0.3], [-1.3, 0.8, 0.5]], 0.2), m), mesh(new THREE.SphereGeometry(0.25, 30, 20), m, arm ? [-1.56, 2.36, 0.47] : [-1.3, 0.76, 0.52]),
      mesh(tube([[0.95, 1.5, 0.1], [1.28, 1.2, 0.3], [1.3, 0.8, 0.5]], 0.2), m), mesh(new THREE.SphereGeometry(0.25, 30, 20), m, [1.3, 0.76, 0.52]),
    );
  },
  eyes(c) {
    return group(...[-1, 1].map((s) => {
      const x = s * 0.36, y = 2.26, z = front(0.36, y) - 0.14, R = 0.42;
      const disc = (r, m, k) => mesh(new THREE.SphereGeometry(R * k, 48, 24, 0, PI * 2, 0, r).rotateX(PI / 2), m, [x, y, z], [0.03, -s * 0.1, 0]);
      return group(mesh(new THREE.SphereGeometry(R, 48, 32), gloss("#ffffff", { clearcoatRoughness: 0.02, roughness: 0.15, emissive: "#ffffff", emissiveIntensity: 0.12 }), [x, y, z]),
        disc(0.74, gloss(c, { clearcoatRoughness: 0.02 }), 1.012), disc(0.43, gloss("#0b0b16", { clearcoatRoughness: 0.02 }), 1.024),
        mesh(new THREE.SphereGeometry(0.085, 20, 14), new THREE.MeshBasicMaterial({ color: "#ffffff" }), [x - 0.09, y + 0.16, z + 0.375]),
        mesh(new THREE.SphereGeometry(R * 1.07, 48, 24, 0, PI * 2, 0, 0.95), mat(c, { roughness: 0.4, clearcoat: 0.7 }), [x, y, z], [-0.28, 0, s * -0.12]));
    }));
  },
  noEyes: () => group(...[-1, 1].map((s) => mesh(tube([...Array(9)].map((_, i) => { const t = (i / 8) * PI, x = s * 0.38 - Math.cos(t) * 0.2, y = 2.3 - Math.sin(t) * 0.13; return [x, y, front(Math.abs(x), y) + 0.01]; }), 0.042), gloss("#2d1259")))),
  nose: (c) => mesh(new THREE.SphereGeometry(1, 40, 28), gloss(c, { clearcoatRoughness: 0.03 }), [0, 1.86, front(0, 1.86) + 0.08], [0, 0, 0], [0.25, 0.2, 0.22]),
  noNose: () => mesh(new THREE.SphereGeometry(1, 30, 20), gloss("#6a2bb0"), [0, 1.88, front(0, 1.88)], [0, 0, 0], [0.12, 0.09, 0.1]),
  mouth(c) {
    const z = (x, y) => front(Math.abs(x), y), W = 0.5, top = (x) => 1.5 + 0.16 * (x / W) ** 2, low = (x) => top(x) - 0.4 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2));
    const band = (a, b, out, m, w = W) => mesh(surface((u, v) => { const x = (u - 0.5) * 2 * w, y = a(x) + (b(x) - a(x)) * v; return [x, y, z(x, y) + out]; }, 50, 14), m);
    const lip = (f, n, r) => mesh(tube([...Array(n + 1)].map((_, i) => { const x = -Math.cos((i / n) * PI) * W, y = f(x); return [x, y, z(x, y) + 0.05]; }), r, 90), gloss(c));
    return group(band(top, low, 0.03, mat("#5a0a1c", { roughness: 0.6 })), band(top, (x) => Math.max(low(x), top(x) - 0.13), 0.05, gloss("#ffffff"), 0.46), band((x) => Math.max(low(x), 1.26 - 0.5 * x * x), low, 0.045, gloss("#ff7d92"), 0.3), lip(top, 16, 0.06), lip(low, 16, 0.075));
  },
  noMouth: () => mesh(tube([-0.32, -0.16, 0, 0.16, 0.32].map((x) => { const y = 1.48 + 1.1 * x * x; return [x, y, front(Math.abs(x), y) + 0.01]; }), 0.04), gloss("#2d1259")),
  hat(c) {
    const m = mat(c, { roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    return at(group(mesh(turned([[0, 0.02], [0.7, 0.01], [0.95, 0.05], [1.1, 0.15], [1.16, 0.2], [1.2, 0.17], [1.14, 0.09], [0.98, -0.02], [0.7, -0.07], [0, -0.06]], 100), m), mesh(turned([[0.68, 0], [0.68, 0.1], [0.66, 0.4], [0.58, 0.68], [0.42, 0.82], [0.2, 0.78], [0, 0.72]]), m), mesh(turned([[0.67, 0.04], [0.705, 0.06], [0.7, 0.24], [0.66, 0.26]], 60, 20), gloss("#fff8ec")), mesh(slab(path2((s) => { s.moveTo(0, 0); s.bezierCurveTo(-0.16, 0.3, -0.12, 0.7, 0.16, 0.98); s.bezierCurveTo(0.26, 0.6, 0.24, 0.26, 0, 0); }), 0.03, 0.02), gloss("#fff8ec", { clearcoat: 0.2 }), [0.62, 0.12, 0.22], [0, -0.4, -0.35])), 0, 2.72, -0.02);
  },
  clothes(c) {
    const m = mat(c, { roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.4 }), cream = gloss("#fff8ec", { clearcoat: 0.3 }), r = (y) => body(y) + 0.06, y0 = 0.34, y1 = 1.2;
    const gap = (v) => 0.02 + 0.42 * Math.max(0, v - 0.35) ** 1.3;
    const on = (a, y, o = 0) => [Math.cos(a) * (r(y) + o), y, Math.sin(a) * (r(y) + o)];
    const hem = (y, o, w) => mesh(tube([...Array(41)].map((_, i) => on(PI / 2 + gap((y - y0) / (y1 - y0)) + (i / 40) * (PI * 2 - 2 * gap((y - y0) / (y1 - y0))), y, o)), w, 200), m);
    return group(mesh(surface((u, v) => { const y = y0 + (y1 - y0) * v, q = gap(v); return on(PI / 2 + q + u * (PI * 2 - 2 * q), y); }, 150, 40), m), hem(y0, 0.01, 0.05),
      ...[-1, 1].map((s) => mesh(surface((u, v) => { const y = y1 + 0.05 - u * 0.5, q = gap(Math.min(1, (y - y0) / (y1 - y0))), a = PI / 2 + s * (q + v * 0.34 * Math.sin(Math.min(1, (1 - u) * 1.25) * PI * 0.5)); return on(a, y, 0.05 + 0.03 * Math.sin(v * PI)); }, 30, 14), cream)),
      mesh(tube([...Array(31)].map((_, i) => on(PI / 2 + 0.5 + (i / 30) * (PI * 2 - 1), y1 + 0.03, 0.02)), 0.07, 140), cream),
      ...[0.46, 0.64].map((y) => mesh(new THREE.SphereGeometry(1, 24, 16), gloss("#ffd24a"), [0.12, y, front(0.12, y) + 0.09], [0, 0, 0], [0.07, 0.07, 0.045])));
  },
};
/** The cap of a sphere has rim-only UVs; this paints the disc by angle from its centre. */
function uvDisc(t) { const c = t.image, o = Object.assign(document.createElement("canvas"), { width: 8, height: 256 }), g = o.getContext("2d"); g.drawImage(c, 128, 0, 1, 128, 0, 0, 8, 256); const x = new THREE.CanvasTexture(o); x.colorSpace = THREE.SRGBColorSpace; x.flipY = false; return x; }
export const FEATURES = ["clothes", "eyes", "nose", "mouth", "hat"];
export const guest = (look, o) => group(parts.body(o), ...FEATURES.map((f) => (look[f] === undefined ? { eyes: parts.noEyes, nose: parts.noNose, mouth: parts.noMouth }[f]?.() : parts[f](PAINT[look[f]]))));
