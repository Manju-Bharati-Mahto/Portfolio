import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Color, Kind, Piece } from "./chess";

/** A 3D chess board. Square 0 is a8. White sits at +z. Nothing here knows the rules. */

export const LOOKS = ["Porcelain", "Wood", "Frosted glass"] as const;
export type Look = (typeof LOOKS)[number];

const LOOK: Record<Look, { w: THREE.MeshPhysicalMaterialParameters; b: THREE.MeshPhysicalMaterialParameters; light: THREE.MeshPhysicalMaterialParameters; dark: THREE.MeshPhysicalMaterialParameters; frame: string }> = {
  Porcelain: {
    w: { color: "#d9d2c0", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 },
    b: { color: "#15171b", roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 },
    light: { color: "#cfc9ba", roughness: 0.12, clearcoat: 1 },
    dark: { color: "#888779", roughness: 0.12, clearcoat: 1 },
    frame: "#a29f91",
  },
  Wood: {
    w: { color: "#dca968", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 },
    b: { color: "#4b2110", roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3 },
    light: { color: "#e2bb83", roughness: 0.35, clearcoat: 0.6 },
    dark: { color: "#7a431f", roughness: 0.35, clearcoat: 0.6 },
    frame: "#45200c",
  },
  "Frosted glass": {
    w: { color: "#eaf6ff", roughness: 0.38, transparent: true, opacity: 0.78, clearcoat: 1 },
    b: { color: "#1f4a78", roughness: 0.38, transparent: true, opacity: 0.86, clearcoat: 1 },
    light: { color: "#dcecf6", roughness: 0.22, clearcoat: 1 },
    dark: { color: "#5c86ab", roughness: 0.22, clearcoat: 1 },
    frame: "#23445f",
  },
};

/* Outlines for the lathe: [radius, height] from the foot up, in squares. */
const FOOT: [number, number][] = [[0, 0], [0.36, 0], [0.37, 0.05], [0.35, 0.1], [0.32, 0.14], [0.27, 0.2]];
const PROFILE: Record<Kind, [number, number][]> = {
  p: [...FOOT, [0.17, 0.27], [0.12, 0.42], [0.11, 0.52], [0.2, 0.55], [0.2, 0.58], [0.12, 0.61], [0.17, 0.67], [0.19, 0.75], [0.17, 0.84], [0.1, 0.91], [0, 0.93]],
  r: [...FOOT, [0.22, 0.28], [0.18, 0.45], [0.17, 0.68], [0.25, 0.74], [0.26, 0.96], [0.18, 0.96], [0.18, 0.86], [0, 0.86]],
  n: [...FOOT, [0.26, 0.24], [0.26, 0.28], [0, 0.3]],
  b: [...FOOT, [0.18, 0.28], [0.13, 0.5], [0.11, 0.72], [0.21, 0.75], [0.21, 0.78], [0.12, 0.82], [0.18, 0.92], [0.19, 1.02], [0.13, 1.16], [0.05, 1.25], [0.065, 1.3], [0.04, 1.35], [0, 1.36]],
  q: [...FOOT, [0.2, 0.28], [0.14, 0.55], [0.12, 0.88], [0.23, 0.92], [0.23, 0.95], [0.14, 0.99], [0.17, 1.12], [0.25, 1.3], [0.2, 1.31], [0.16, 1.26], [0.08, 1.34], [0.075, 1.4], [0.04, 1.44], [0, 1.45]],
  k: [...FOOT, [0.21, 0.28], [0.15, 0.55], [0.13, 0.96], [0.24, 1], [0.24, 1.03], [0.15, 1.07], [0.18, 1.2], [0.23, 1.38], [0.18, 1.43], [0.06, 1.48], [0, 1.48]],
};

function knightHead() {
  const s = new THREE.Shape();
  s.moveTo(-0.2, 0);
  s.bezierCurveTo(-0.24, 0.22, -0.02, 0.32, -0.03, 0.5);
  s.bezierCurveTo(-0.14, 0.46, -0.2, 0.36, -0.3, 0.38);
  s.bezierCurveTo(-0.38, 0.4, -0.36, 0.5, -0.31, 0.57);
  s.bezierCurveTo(-0.24, 0.68, -0.18, 0.8, -0.06, 0.85);
  s.lineTo(-0.02, 0.97);
  s.lineTo(0.05, 0.86);
  s.bezierCurveTo(0.28, 0.76, 0.3, 0.36, 0.22, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 5, curveSegments: 16 });
  g.translate(0, 0.28, -0.07);
  return g;
}

/** The parts each kind of piece is built from. */
function shapes(): Record<Kind, THREE.BufferGeometry[]> {
  const turned = (k: Kind) => {
    // A smooth curve through the outline gives soft, polished edges.
    const pts = PROFILE[k].map(([x, y]) => new THREE.Vector2(x, y));
    const fine = k === "r" || k === "n" ? pts : [...new THREE.SplineCurve(pts.slice(1)).getPoints(70).map((p) => new THREE.Vector2(Math.max(0, p.x), Math.max(0, p.y)))];
    return new THREE.LatheGeometry(fine, 40);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).rotateY(turn);
  const around = (n: number, make: (a: number) => THREE.BufferGeometry) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2));
  return {
    p: [turned("p")],
    r: [turned("r"), ...around(6, (a) => box(0.13, 0.12, 0.09, 0, 1, 0.215, a))],
    n: [turned("n"), knightHead()],
    b: [turned("b")],
    q: [turned("q"), ...around(8, (a) => new THREE.SphereGeometry(0.045, 12, 10).translate(0, 1.32, 0.225).rotateY(a))],
    k: [turned("k"), box(0.07, 0.26, 0.06, 0, 1.6, 0), box(0.2, 0.07, 0.06, 0, 1.62, 0)],
  };
}

export interface Marks {
  from: number | null;
  targets: number[];
  last: number[];
  check: number;
}
interface Glide {
  object: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  start: number;
  lift: number;
  fade?: boolean;
}

const spot = (i: number) => new THREE.Vector3((i & 7) - 3.5, 0, (i >> 3) - 3.5);
const HOME = { turn: 0, tilt: 0.88 };

export class ChessScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  private parts = shapes();
  private skin: Record<"w" | "b" | "light" | "dark" | "frame", THREE.MeshPhysicalMaterial>;
  private squares: THREE.Mesh[] = [];
  private glow: THREE.Mesh[] = [];
  private men = new Map<number, THREE.Group>();
  private board: (Piece | null)[] = Array(64).fill(null);
  private glides: Glide[] = [];
  private targets: number[] = [];
  private frame = 0;
  private view = { ...HOME };
  private side: Color = "w";
  private drag: { x: number; y: number; turn: number; tilt: number } | null = null;
  private undo: (() => void)[] = [];
  private made: { dispose(): void }[] = [];

  /** Throws when WebGL is not available. `grid` holds the 64 real buttons laid over the squares. */
  constructor(
    private canvas: HTMLCanvasElement,
    private grid: HTMLElement,
    onSquare: (i: number) => void,
    private still: boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const env = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const sky = env.fromScene(room, 0.03);
    this.scene.environment = sky.texture;
    this.scene.environmentIntensity = 0.42;
    env.dispose();
    this.made.push(sky, ...Object.values(this.parts).flat());

    const sun = new THREE.DirectionalLight("#fff4e0", 1.9);
    sun.position.set(-5, 9, 3.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.05;
    sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 22 });
    this.scene.add(sun);
    this.made.push(sun);

    this.skin = Object.fromEntries((["w", "b", "light", "dark", "frame"] as const).map((k) => [k, new THREE.MeshPhysicalMaterial()])) as typeof this.skin;
    this.made.push(...Object.values(this.skin));
    this.buildBoard();

    const listen = <K extends keyof HTMLElementEventMap>(type: K, run: (e: HTMLElementEventMap[K]) => void) => {
      canvas.addEventListener(type, run);
      this.undo.push(() => canvas.removeEventListener(type, run));
    };
    listen("pointerdown", (e) => {
      if (e.button === 2) {
        this.drag = { x: e.clientX, y: e.clientY, ...this.view };
        canvas.setPointerCapture(e.pointerId);
      } else if (e.button === 0) {
        const i = this.pick(e);
        if (i >= 0) onSquare(i);
      }
    });
    listen("pointermove", (e) => {
      if (!this.drag) return;
      this.view.turn = this.drag.turn - (e.clientX - this.drag.x) * 0.008;
      this.view.tilt = Math.min(1.5, Math.max(0.35, this.drag.tilt + (e.clientY - this.drag.y) * 0.006));
      this.draw();
    });
    const drop = () => {
      this.drag = null;
    };
    listen("pointerup", drop);
    listen("pointercancel", drop);
    // The right button turns the board, so it must not open the desktop's menu.
    listen("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.made.push(x);
    return x;
  }

  private buildBoard() {
    const tile = this.keep(new THREE.BoxGeometry(1, 0.2, 1));
    const flat = this.keep(new THREE.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2));
    for (let i = 0; i < 64; i++) {
      const p = spot(i);
      const square = new THREE.Mesh(tile, ((i & 7) + (i >> 3)) % 2 ? this.skin.dark : this.skin.light);
      square.position.set(p.x, -0.1, p.z);
      square.receiveShadow = true;
      square.userData.square = i;
      const glow = new THREE.Mesh(flat, this.keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })));
      glow.position.set(p.x, 0.006, p.z);
      glow.visible = false;
      this.squares.push(square);
      this.glow.push(glow);
      this.scene.add(square, glow);
    }
    // A bevelled frame, cut from one outline with the playing area left open.
    const r = 4.55;
    const outline = new THREE.Shape([new THREE.Vector2(-r, -r), new THREE.Vector2(r, -r), new THREE.Vector2(r, r), new THREE.Vector2(-r, r)]);
    outline.holes.push(new THREE.Path([new THREE.Vector2(-4, -4), new THREE.Vector2(-4, 4), new THREE.Vector2(4, 4), new THREE.Vector2(4, -4)]));
    const frame = new THREE.Mesh(this.keep(new THREE.ExtrudeGeometry(outline, { depth: 0.22, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 4 }).rotateX(-Math.PI / 2)), this.skin.frame);
    frame.position.y = -0.24;
    frame.receiveShadow = true;
    this.scene.add(frame);
    const ground = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2)), this.keep(new THREE.ShadowMaterial({ opacity: 0.35 })));
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  private man(piece: Piece, i: number) {
    const g = new THREE.Group();
    for (const part of this.parts[piece[1] as Kind]) {
      const m = new THREE.Mesh(part, this.skin[piece[0] as Color]);
      m.castShadow = true;
      g.add(m);
    }
    // Knights stand in profile, turned a little towards the enemy.
    if (piece[1] === "n") g.rotation.y = piece[0] === "w" ? -0.5 : 0.5;
    g.position.copy(spot(i));
    this.scene.add(g);
    return g;
  }

  private pick(e: PointerEvent) {
    const box = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), this.camera);
    const men = [...this.men].map(([i, g]) => ({ i, hit: ray.intersectObject(g)[0] })).filter((m) => m.hit);
    const man = men.sort((a, b) => a.hit.distance - b.hit.distance)[0]?.i ?? -1;
    const square = (ray.intersectObjects(this.squares)[0]?.object.userData.square as number | undefined) ?? -1;
    // A tall piece can hide a square you may move to. The move is then what you meant.
    return man < 0 || (this.targets.includes(square) && !this.targets.includes(man)) ? square : man;
  }

  dress(look: Look) {
    const { frame, ...skins } = LOOK[look];
    for (const k of ["w", "b", "light", "dark"] as const) {
      this.skin[k].setValues({ transparent: false, opacity: 1, ...skins[k] });
      this.skin[k].needsUpdate = true;
    }
    this.skin.frame.setValues({ color: frame, roughness: 0.25, clearcoat: 1 });
    this.draw();
  }

  /** Moves the pieces to match the board: whatever can glide glides, and the rest fades away. */
  show(board: (Piece | null)[], moved: { from: number; to: number } | null) {
    const changed = [...Array(64).keys()].filter((i) => board[i] !== this.board[i]);
    const gone = changed.filter((i) => this.board[i]);
    const now = performance.now();
    const taken = new Map<number, THREE.Group>();
    for (const i of gone) {
      taken.set(i, this.men.get(i)!);
      this.men.delete(i);
    }
    for (const i of changed) {
      const piece = board[i];
      if (!piece) continue;
      const source = gone.find((s) => taken.has(s) && this.board[s] === piece && (moved?.to !== i || moved.from === s)) ?? gone.find((s) => taken.has(s) && this.board[s] === piece);
      if (source === undefined) {
        this.men.set(i, this.man(piece, i));
        continue;
      }
      const object = taken.get(source)!;
      taken.delete(source);
      this.men.set(i, object);
      this.glides = this.glides.filter((g) => g.object !== object);
      this.glides.push({ object, from: object.position.clone(), to: spot(i), start: now, lift: piece[1] === "n" ? 1.1 : 0.12 });
    }
    for (const object of taken.values()) {
      this.glides = this.glides.filter((g) => g.object !== object);
      this.glides.push({ object, from: object.position.clone(), to: object.position.clone().setY(-1.7), start: now + 160, lift: 0, fade: true });
    }
    this.board = [...board];
    this.draw();
  }

  mark({ from, targets, last, check }: Marks) {
    this.targets = targets;
    this.glow.forEach((g, i) => {
      const color = i === from ? "#ffda45" : i === check ? "#ff3b2a" : targets.includes(i) ? (this.board[i] ? "#ff8778" : "#b9ddff") : last.includes(i) ? "#ffd84d" : null;
      g.visible = !!color;
      if (color) (g.material as THREE.MeshBasicMaterial).setValues({ color, opacity: last.includes(i) && i !== from && i !== check ? 0.4 : 0.65 });
    });
    this.draw();
  }

  seat(side: Color) {
    this.side = side;
    this.view = { ...HOME };
    this.draw();
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.draw();
  }

  draw() {
    if (!this.frame) this.frame = requestAnimationFrame(this.render);
  }

  private aim() {
    const { turn, tilt } = this.view;
    const a = turn + (this.side === "w" ? 0 : Math.PI);
    // Narrow windows step back until the whole board fits.
    const far = 16 * Math.max(1, 1.28 / this.camera.aspect);
    this.camera.position.set(Math.sin(a) * Math.cos(tilt) * far, Math.sin(tilt) * far, Math.cos(a) * Math.cos(tilt) * far);
    this.camera.lookAt(0, 0.25, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  private render = (t: number) => {
    this.frame = 0;
    this.glides = this.glides.filter((g) => {
      const k = this.still ? 1 : Math.min(1, Math.max(0, (t - g.start) / 380));
      const e = 1 - (1 - k) ** 3;
      g.object.position.lerpVectors(g.from, g.to, e);
      g.object.position.y += Math.sin(Math.PI * e) * g.lift;
      if (k < 1) return true;
      if (g.fade) this.scene.remove(g.object);
      return false;
    });
    this.aim();
    this.renderer.render(this.scene, this.camera);
    this.layButtons();
    if (this.glides.length) this.draw();
  };

  /** Puts each real button over its square, so focus rings and screen readers match the picture. */
  private layButtons() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const at = (x: number, z: number) => {
      const v = new THREE.Vector3(x, 0, z).project(this.camera);
      return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
    };
    for (let i = 0; i < 64; i++) {
      const { x, z } = spot(i);
      const c = [at(x - 0.5, z - 0.5), at(x + 0.5, z - 0.5), at(x - 0.5, z + 0.5), at(x + 0.5, z + 0.5)];
      const [l, r] = [Math.min(...c.map((p) => p[0])), Math.max(...c.map((p) => p[0]))];
      const [t, b] = [Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[1]))];
      const el = this.grid.children[i] as HTMLElement;
      Object.assign(el.style, { left: `${l}px`, top: `${t}px`, width: `${r - l}px`, height: `${b - t}px` });
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.undo.forEach((f) => f());
    this.made.forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}
