import * as THREE from "three";
import { mergeVertices, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export { THREE, mergeGeometries };

// Only the key light makes highlights. The dome is hundreds of lights, and would leave a dot for each.
const C = THREE.ShaderChunk;
const edit = (k, a, b) => { if (!C[k].includes(a)) throw Error(`three changed: ${k}: ${a}`); C[k] = C[k].replaceAll(a, b); };
C.lights_physical_pars_fragment = "float gSpec = 1.0;\n" + C.lights_physical_pars_fragment;
edit("lights_physical_pars_fragment", "reflectedLight.directSpecular += irradiance", "reflectedLight.directSpecular += gSpec * irradiance");
edit("lights_physical_pars_fragment", "clearcoatSpecularDirect += ccIrradiance", "clearcoatSpecularDirect += gSpec * ccIrradiance");
edit("lights_fragment_begin", "directionalLight = directionalLights[ i ];", "directionalLight = directionalLights[ i ]; gSpec = UNROLLED_LOOP_INDEX == 0 ? 1.0 : 0.0;");
// The environment is for reflections only: the dome already gives the soft light, with shadows.
edit("lights_fragment_maps", "iblIrradiance += getIBLIrradiance( geometryNormal );", "");

export const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const QUAD = new THREE.PlaneGeometry(2, 2);
const FLAT = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VERT = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";

export class Studio {
  constructor() {
    this.r = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.BasicShadowMap;
    this.r.setClearColor(0, 0);
    document.body.append(this.r.domElement);
    this.add = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: VERT, fragmentShader: "varying vec2 v; uniform sampler2D t; uniform float k; void main(){ vec4 c = texture2D(t, v); gl_FragColor = min(c, vec4(6.)) * k; }", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true }));
    this.out = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ uniforms: { t: { value: null }, exposure: { value: 1 }, sat: { value: 1.18 }, cut: { value: 0 } }, vertexShader: VERT, depthTest: false, blending: THREE.NoBlending, fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float exposure; uniform float sat; uniform float cut;
      vec3 film(vec3 x){ x = max(vec3(0.), x); return clamp((x * (2.2 * x + .09)) / (x * (2.1 * x + .62) + .13), 0., 1.); }
      void main(){ vec4 c = texture2D(t, v); vec3 x = c.a > .001 ? c.rgb / c.a : vec3(0.); x = film(x * exposure); float g = dot(x, vec3(.3,.59,.11)); x = clamp(mix(vec3(g), x, sat), 0., 1.); gl_FragColor = vec4(pow(x, vec3(1./2.2)), max(0., (c.a - cut) / (1. - cut))); }` }));
  }
  env(stops, intensity = 1, extra) {
    const s = new THREE.Scene();
    const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 512 });
    const g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 0, 512);
    stops.forEach(([at, col]) => l.addColorStop(at, col));
    g.fillStyle = l; g.fillRect(0, 0, 1024, 512);
    extra?.(g);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
    const p = new THREE.PMREMGenerator(this.r);
    this.envMap = p.fromEquirectangular(t).texture; this.envI = intensity;
    return this;
  }
  /** Averages many renders, each lit by one key direction and one direction of sky. */
  shoot(scene, camera, w, h, { samples = 200, key, sky, exposure = 1, sat = 1.18, cut = 0, center = [0, 0, 0], radius = 10, map = 2048, opaque = false, backdrop } = {}) {
    const { r } = this;
    r.setPixelRatio(1); r.setSize(w, h, false);
    const opt = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    const frame = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true });
    const sum = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: false });
    scene.environment = this.envMap; scene.environmentIntensity = this.envI ?? 1;
    const c = new THREE.Vector3(...center), lights = [0, 1].map(() => {
      const l = new THREE.DirectionalLight(); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.normalBias = radius / map * 3.2; l.shadow.bias = -0.0006;
      Object.assign(l.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 0.1, far: radius * 6 });
      l.target.position.copy(c); scene.add(l, l.target); return l;
    });
    const keyDir = new THREE.Vector3(...key.dir).normalize(), up = new THREE.Vector3(), a = new THREE.Vector3(1, 0, 0).cross(keyDir).normalize(), b = keyDir.clone().cross(a);
    const top = new THREE.Color(sky.top), side = new THREE.Color(sky.side), low = new THREE.Color(sky.ground);
    r.setRenderTarget(sum); r.clear();
    for (let i = 0; i < samples; i++) {
      const u = halton(i + 1, 2), v = halton(i + 1, 3), x = halton(i + 1, 5), y = halton(i + 1, 7);
      const rad = Math.sqrt(u) * key.soft, th = v * Math.PI * 2;
      lights[0].position.copy(keyDir).addScaledVector(a, Math.cos(th) * rad).addScaledVector(b, Math.sin(th) * rad).normalize().multiplyScalar(radius * 3).add(c);
      lights[0].color.set(key.color); lights[0].intensity = key.power;
      // One in five comes from below, as light bounced off the ground.
      const bounce = i % 5 === 4, z = bounce ? -x * 0.9 : x, q = Math.sqrt(1 - z * z), ph = y * Math.PI * 2;
      up.set(Math.cos(ph) * q, z, Math.sin(ph) * q);
      lights[1].position.copy(up).multiplyScalar(radius * 3).add(c);
      lights[1].castShadow = !bounce;
      lights[1].color.copy(bounce ? low : side.clone().lerp(top, z)); lights[1].intensity = sky.power * (bounce ? 1.4 : 1.25) * 2;
      camera.setViewOffset(w, h, halton(i + 1, 11) - 0.5, halton(i + 1, 13) - 0.5, w, h);
      r.setRenderTarget(frame); r.clear(); r.render(scene, camera);
      r.setRenderTarget(sum); r.autoClear = false; this.add.material.uniforms.t.value = frame.texture; this.add.material.uniforms.k.value = 1 / samples; r.render(this.add, FLAT); r.autoClear = true;
    }
    camera.clearViewOffset();
    lights.forEach((l) => { scene.remove(l, l.target); l.dispose(); });
    r.setRenderTarget(null);
    Object.assign(this.out.material.uniforms, { t: { value: sum.texture }, exposure: { value: exposure }, sat: { value: sat }, cut: { value: cut } });
    r.render(this.out, FLAT);
    frame.dispose(); sum.dispose();
    return this;
  }
  async save(quality = 0.9) {
    const blob = await new Promise((ok) => this.r.domElement.toBlob(ok, "image/webp", quality));
    return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(blob); });
  }
}

/* ── Shapes ─────────────────────────────────────────────────────────────── */
const smooth = (g) => { g.deleteAttribute("uv"); g.deleteAttribute("normal"); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; };
/** A box with soft, inflated edges. `bulge` swells the middle, `taper` narrows the top. */
export function puffy(w, h, d, r = 0.15, { bulge = 0, taper = 0, seg = 26 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), H = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.copy(v).clamp(H.clone().negate(), H);
    v.sub(c); if (v.lengthSq()) v.normalize().multiplyScalar(r); v.add(c);
    const t = v.y / h + 0.5, k = 1 + bulge * Math.sin(Math.PI * t) - taper * t; v.x *= k; v.z *= k;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return smooth(g);
}
/** A surface from a function of (u, v), both 0 to 1. */
export function surface(fn, nu = 96, nv = 48) {
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...fn(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m;
}
export const turned = (pts, n = 72, soft = 80) => { const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))); return smooth(new THREE.LatheGeometry((soft ? c.getPoints(soft) : pts.map(([x, y]) => new THREE.Vector2(x, y))).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), n)); };
export const tube = (pts, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 18);
export const slab = (shape, depth, bevel = 0.04, seg = 6) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 40 });
export const path2 = (fn) => { const s = new THREE.Shape(); fn(s); return s; };
export const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, side: THREE.DoubleSide, ...o });
export const gloss = (color, o = {}) => mat(color, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
export function mesh(geo, material, [x, y, z] = [0, 0, 0], [a, b, c] = [0, 0, 0], s = 1) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.rotation.set(a, b, c); typeof s === "number" ? m.scale.setScalar(s) : m.scale.set(...s); m.castShadow = m.receiveShadow = true; return m;
}
export const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat().filter(Boolean)); return g; };
export const at = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); return o; };
export function cloth(w, h, draw, opt = {}) { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, opt); return t; }
/** A clump of leaves: little domes scattered over an ellipsoid. */
export function bush(seed, w, h, d, { color = "#4fae2e", n = 130, size = 0.2, flowers } = {}) {
  const R = rnd(seed), leaf = new THREE.SphereGeometry(1, 14, 10), g = new THREE.Group();
  const inst = new THREE.InstancedMesh(leaf, mat("#fff", { roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = R(), a = i * 2.39996, r = Math.sqrt(1 - y * y * 0.96), s = size * (0.65 + R() * 0.6);
    q.setFromEuler(new THREE.Euler(R() * 3, R() * 3, R() * 3));
    m.compose(new THREE.Vector3(Math.cos(a) * r * w / 2, y * h, Math.sin(a) * r * d / 2), q, new THREE.Vector3(s, s * 0.72, s * 1.1)); inst.setMatrixAt(i, m);
    c.set(color).offsetHSL((R() - 0.5) * 0.035, 0.02, (R() - 0.5) * 0.09 + y * 0.05); inst.setColorAt(i, c);
  }
  inst.castShadow = inst.receiveShadow = true; g.add(inst, mesh(new THREE.SphereGeometry(1, 24, 16), mat(color), [0, 0, 0], [0, 0, 0], [w * 0.46, h * 0.9, d * 0.46]));
  if (flowers) for (let i = 0; i < 7; i++) { const y = 0.25 + R() * 0.6, a = R() * 7, r = Math.sqrt(1 - y * y); g.add(mesh(leaf, gloss(flowers), [Math.cos(a) * r * w * 0.55, y * h * 1.06, Math.abs(Math.sin(a)) * r * d * 0.55], [0, 0, 0], size * 0.42)); }
  return g;
}
