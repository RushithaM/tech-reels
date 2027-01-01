// A reusable bright studio: a curved paper backdrop, window light with soft beams, a wooden counter,
// and ready-made objects (phone, glass vault, signs). Units are roughly "one hand". y = 0 is the table.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createCinema, std, surface, fbm } from './cinema.js';

export { THREE, std, surface, fbm, RoundedBoxGeometry };
export const INK = 0x16233f;
export const FONT = (size, weight = 800) => `${weight} ${size}px "Archivo"`;
export const glow = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
export const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
export const box = (w, h, d, r, mat, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat, x, y, z);

// A canvas you can redraw, used as a picture on an object.
export function panel(w, h, px, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = opts.lit ? new THREE.MeshBasicMaterial({ map: tex, transparent: !!opts.clear, color: new THREE.Color(1, 1, 1).multiplyScalar(opts.lit) }) : std(0xffffff, { map: tex, transparent: true, roughness: opts.rough ?? 0.9, bump: 0.2 });
  const m = mesh(new THREE.PlaneGeometry(w, h), mat, 0, 0, 0, false); let last;
  m.redraw = (state) => { const k = JSON.stringify(state); if (k === last) return; last = k; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); draw(ctx, c.width, c.height, state); tex.needsUpdate = true; };
  m.redraw(opts.state ?? {}); return m;
}

let wood;
export function woodMaterial(tint = 0xffffff, repeat = 0.16) {
  wood ??= surface(1024, 1024, 2.0, (u, v) => {
    const bend = fbm(u * 3, v * 3, 3, 4, 3), g = fbm(u * 3 + bend * 0.9, v * 46, 46, 4, 11), fine = fbm(u * 10, v * 220, 220, 2, 17), ring = 0.5 + 0.5 * Math.sin((v * 16 + bend * 5) * 6.283), k = 0.60 + 0.30 * g + 0.16 * ring * g - 0.14 * fine;
    return { h: 0.5 * g + 0.5 * fine, r: 0.42 + 0.35 * fine + 0.15 * g, c: [0.98 * k + 0.05, 0.74 * k + 0.03, 0.50 * k + 0.01] };
  });
  const o = {}; for (const [k, t] of Object.entries(wood)) { o[k] = t.clone(); o[k].repeat.set(repeat, repeat); o[k].needsUpdate = true; }
  return new THREE.MeshStandardMaterial({ ...o, color: tint, normalScale: new THREE.Vector2(0.5, 0.5) });
}
export const glass = (color = 0xffffff, o = {}) => std(color, { physical: true, roughness: 0.12, bump: 0.02, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide, ...o });
export const metal = (color = 0xb8c0cc, o = {}) => std(color, { metalness: 0.9, roughness: 0.42, bump: 0.12, tile: 1.5, ...o });

export const ready = () => Promise.all([650, 750, 800].map((w) => document.fonts.load(FONT(80, w), 'Shop₹')));

export function createStudio(canvas, { mood = {}, backdrop = 0x9fd0ee } = {}) {
  const scene = new THREE.Scene(), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); renderer.setSize(1080, 1920, false); renderer.setPixelRatio(1); renderer.toneMappingExposure = 1.14;
  const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 300);
  const sun = new THREE.DirectionalLight(0xfff5e8, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; scene.add(sun, sun.target);
  const cinema = createCinema(renderer, scene, camera, sun, { mood: { zenith: [0.62, 0.74, 0.9], horizon: [0.80, 0.84, 0.88], warm: [0.10, 0.06, 0.02], cityGlow: [0.55, 0.53, 0.50], cloud: 0, stars: 0, softbox: 1, hazeTint: [2.3, 2.3, 2.15], moteTint: [1.5, 1.4, 1.2], moteSpan: 44, moteSize: 3.2, bloom: 0.20, bloomFrom: 1.5, day: 1, ...mood } }); scene.environmentIntensity = 0.62;

  // curved paper backdrop: floor, bend and wall in one piece
  const plaster = surface(512, 512, 1.4, (u, v) => { const a = fbm(u * 6, v * 6, 6, 5, 21), b = fbm(u * 70, v * 70, 70, 2, 25), k = 0.90 + 0.12 * (a - 0.5) + 0.05 * (b - 0.5); return { h: a * 0.5 + b * 0.5, r: 0.80 + 0.3 * (b - 0.5), c: [k, k, k] }; });
  for (const t of Object.values(plaster)) t.repeat.set(9, 9);
  const prof = []; for (let z = 16; z >= -5; z -= 1) prof.push([0, z]); for (let a = 0.1; a < 1.571; a += 0.1) prof.push([5 * (1 - Math.cos(a)), -5 - 5 * Math.sin(a)]); for (let y = 5; y <= 26; y += 1) prof.push([y, -10]);
  const P = [], U = [], I = []; let d = 0; prof.forEach(([y, z], i) => { if (i) d += Math.hypot(y - prof[i - 1][0], z - prof[i - 1][1]); for (const s of [0, 1]) { P.push(s ? 32 : -32, y, z); U.push(s, d / 64); } if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); cg.setIndex(I); cg.computeVertexNormals();
  const back = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ ...plaster, color: backdrop, normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide })); back.receiveShadow = true; scene.add(back);

  // a window frame out of shot: its shadow shapes the light and cuts the beams
  const win = new THREE.Group(), frame = std(0xffffff); for (const x of [-3.4, 0, 3.4]) win.add(mesh(new THREE.BoxGeometry(0.34, 15, 0.1), frame, x, 0, 0)); for (const y of [-5.2, -1.7, 1.8, 5.3]) win.add(mesh(new THREE.BoxGeometry(14, 0.3, 0.1), frame, 0, y, 0)); for (const s of [-1, 1]) win.add(mesh(new THREE.BoxGeometry(5, 24, 0.1), frame, s * 8.1, 0, 0)); scene.add(win);

  const key = new THREE.PointLight(0xffffff, 0, 14, 1.6); scene.add(key);
  const many = (geo, mat, n, parent = scene) => { const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; parent.add(m); m.place = (i, p, e = [0, 0, 0], s = 1) => { o.position.set(...p); o.rotation.set(...e); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }; m.done = () => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }; return m; };
  const look = new THREE.Vector3(), dir = new THREE.Vector3(-0.62, 0.74, 0.62).normalize();
  return {
    THREE, scene, camera, renderer, cinema, sun, win, back, many, grade: cinema.grade, lights: [],
    view(pos, at, { fov = 40, roll = 0, shake = 0, t = 0, window = true } = {}) { camera.fov = fov; camera.position.set(pos[0] + Math.sin(t * 83) * shake, pos[1] + Math.cos(t * 71) * shake, pos[2]); camera.up.set(Math.sin(roll), Math.cos(roll), 0); look.set(...at); camera.lookAt(look); camera.updateProjectionMatrix(); sun.target.position.set(0, 1.5, 0); sun.position.copy(dir).multiplyScalar(30).add(sun.target.position); win.visible = window; win.position.copy(dir).multiplyScalar(17).add(sun.target.position); win.lookAt(sun.position); },
    project(p) { const v = new THREE.Vector3(...p).project(camera); return [(v.x + 1) * 540, (1 - v.y) * 960, v.z < 1]; },
    key(pos, k, color = 0xffffff) { key.position.set(...pos); key.intensity = k; key.color.set(color); },
    // lights: [{ p: [x, y, z], k }] glow inside the haze, so beams match their source
    draw(t, o) { cinema.draw(t, { ...o, lights: (u) => { u.lamp.value.forEach((v, i) => { const l = this.lights[i]; l ? v.set(...l.p, l.k) : v.set(0, -99, 0, 0); }); u.beam.value.forEach((v) => v.set(0, -99, 0, 0)); } }); },
  };
}

// A made-up phone that can open up in layers: userData.open(0..1).
export function makePhone(drawScreen, { body = 0x2b3a5c, accent = 0xff7a1a } = {}) {
  const g = new THREE.Group(), W = 1.5, H = 3.1, layer = (z) => { const q = new THREE.Group(); g.add(q); q.userData.z = z; return q; }, back = layer(0), cell = layer(1), board = layer(2), front = layer(3);
  back.add(box(W, H, 0.13, 0.06, metal(body, { roughness: 0.55 }), 0, 0, -0.07)); back.add(box(0.5, 0.5, 0.06, 0.03, std(0x1a243c, { roughness: 0.4 }), 0.4, 1.18, -0.15)); for (const y of [1.06, 1.30]) { const c = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 24).rotateX(Math.PI / 2), std(0x0a0f1c, { roughness: 0.1, metalness: 0.4, bump: 0.02 }), 0.4, y, -0.19); back.add(c); }
  cell.add(box(W * 0.62, H * 0.46, 0.06, 0.03, std(0xe7ebf0, { roughness: 0.6 }), -0.18, -0.5, 0), box(W * 0.62, 0.14, 0.064, 0.02, std(accent, { roughness: 0.6 }), -0.18, 0.16, 0));
  board.add(box(W * 0.86, H * 0.9, 0.04, 0.02, std(0x1d7a68, { roughness: 0.55, bump: 0.8, tile: 4 }), 0, 0, 0)); const chip = std(0x1b2230, { roughness: 0.45 }), gold = metal(0xe2b254); [[0, 0.75, 0.56, 0.56], [-0.36, 0.1, 0.34, 0.26], [0.32, 0.05, 0.3, 0.42], [-0.3, -0.6, 0.4, 0.5], [0.3, -0.75, 0.34, 0.3], [0.05, -1.15, 0.6, 0.16]].forEach(([x, y, w, h]) => board.add(box(w, h, 0.07, 0.015, chip, x, y, 0.05), mesh(new THREE.BoxGeometry(w * 1.14, h * 0.6, 0.012), gold, x, y, 0.024))); for (let i = 0; i < 16; i++) board.add(mesh(new THREE.BoxGeometry(0.05, 0.028, 0.03), gold, -0.55 + (i % 8) * 0.157, i < 8 ? 1.22 : -0.28, 0.035));
  front.add(box(W, H, 0.06, 0.03, std(0x0c1322, { roughness: 0.25, bump: 0.03 }), 0, 0, 0)); const screen = panel(W * 0.93, H * 0.965, 260, drawScreen, { lit: 1.05, clear: true }); screen.position.z = 0.034; front.add(screen);
  g.userData = { screen, back, cell, board, front, open(k) { [back, cell, board, front].forEach((q, i) => { q.position.z = [0, 0.02, 0.05, 0.1][i] + k * [0, 0.55, 1.1, 1.75][i]; }); cell.visible = board.visible = k > 0.001; } }; g.userData.open(0); return g;
}

// A glass vault with gears inside and a sign on top: userData.set({ turn, door, text }).
export function makeVault(name, accent, sign) {
  const g = new THREE.Group(), steel = metal(0xaab4c2), dark = metal(0x5d6a80, { roughness: 0.5 }), brass = metal(0xe0b050), gears = [];
  g.add(box(2.9, 0.28, 2.0, 0.08, steel, 0, 0.14, 0), box(2.9, 0.28, 2.0, 0.08, steel, 0, 3.16, 0)); for (const x of [-1.3, 1.3]) for (const z of [-0.85, 0.85]) g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 20), steel, x, 1.65, z));
  const pane = mesh(new RoundedBoxGeometry(2.62, 2.74, 1.72, 3, 0.05), glass(0xd8efff, { opacity: 0.16 }), 0, 1.65, 0, false); pane.renderOrder = 3; g.add(pane);
  const gear = (r, n, mat, x, y, z, s) => { const sh = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.84; i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.3, 0, 7); sh.holes.push(hole); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), mat, x, y, z); m.userData.s = s; gears.push(m); g.add(m); };
  gear(0.62, 16, brass, -0.52, 2.3, -0.5, 1); gear(0.42, 11, dark, 0.44, 2.05, -0.5, -16 / 11); gear(0.3, 8, std(accent, { roughness: 0.45 }), 0.86, 2.6, -0.5, 2);
  // coin stacks
  const coin = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 28); for (const [x, z, n] of [[-0.85, 0.2, 9], [-0.38, 0.35, 6], [0.1, 0.15, 11], [0.58, 0.35, 7], [0.95, 0.05, 4]]) for (let i = 0; i < n; i++) g.add(mesh(coin, brass, x + Math.sin(i * 7.3) * 0.015, 0.32 + i * 0.066, z + Math.cos(i * 5.1) * 0.015));
  const plate = panel(2.7, 0.95, 220, sign, { lit: 1.0, state: { name } }); plate.position.set(0, 3.86, 0.13); g.add(box(2.85, 1.08, 0.2, 0.08, std(INK, { roughness: 0.5 }), 0, 3.86, 0.0), plate);
  g.userData = { plate, turn(a) { for (const q of gears) q.rotation.z = a * q.userData.s; } }; return g;
}
