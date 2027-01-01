import { ease, lerp, clamp, label, EMBER } from '../../src/stage/stage.js';
import { surface, fbm } from '../../src/stage/cinema.js';
import { THREE, std, createCity, makeCar, makePerson, rng, FLOOR } from '../../src/stage/city3d.js';

const SEA = 2000, G = 9.8; // the seafront is built far away from the street

export async function world(canvas) {
  const w = await createCity(canvas, { seed: 23 }), r = rng(5), { scene, many } = w;

  // ---- cars: two queues at a red light, plus parked ones
  const paints = [0x8c1d18, 0xc9ccd2, 0x1d3a5f, 0x22252b, 0xb98a2f, 0x2f5a4c, 0xe2e0da, 0x5a2030]; w.cars = [];
  const addCar = (x, z, back, parked) => { const m = makeCar(paints[w.cars.length % paints.length], r() < 0.3 ? 1 : 0); scene.add(m); w.cars3d.push(m); w.cars.push({ m, x, z, yaw: (back ? Math.PI : 0) + (r() - 0.5) * 0.04, v: 0.65 + r() * 0.45, sx: (r() - 0.5) * 0.10, sz: (r() - 0.5) * 0.16, wx: (r() - 0.5) * 0.24, wz: (r() - 0.5) * 0.34, wy: (r() - 0.5) * 0.14, land: [0, 1, 0.5, 1, 0, -0.5][w.cars.length % 6], parked, hazard: r() < 0.5 }); };
  for (let i = 0; i < 8; i++) addCar(-2.5, -18.4 - i * 6.9 - r(), true); for (let i = 0; i < 7; i++) addCar(2.5, -24 - i * 7.6 - r(), false); for (let i = 0; i < 4; i++) addCar(i % 2 ? 4.7 : -4.7, -4 + 6 * (i < 2) - i * 16, false, true);

  // ---- people
  w.hero = makePerson({ coat: 0xff6a1f, legs: 0x1a2338, hair: 0x2a140c }); w.man = makePerson({ coat: 0x3b4b63, legs: 0x1b1f28, long: true });
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0xb23a1e })); tie.position.set(0, 1.3, -0.145); w.man.add(tie); scene.add(w.hero, w.man);
  w.crowd = []; for (let i = 0; i < 18; i++) { const p = makePerson({ coat: [0x54402f, 0x2c4a58, 0x6a2f35, 0x3a3a46, 0x66705a][i % 5], skin: [0xc98f68, 0x8a5a3c, 0xe0b18f][i % 3], long: i % 3 === 0 }); scene.add(p); w.crowd.push({ p, x: (i % 2 ? 1 : -1) * (7.1 + r() * 2.1), z: -7 - i * 3.6 - r() * 2, dir: r() < 0.5 ? 1 : -1, v: 0.12 + r() * 0.5, k: r() * 6, wx: (r() - 0.5) * 0.3, wz: (r() - 0.5) * 0.35 }); }

  // ---- loose things: cups, papers, bottles, water drops
  const mat = (c, o) => std(c, o), set = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const side = () => (r() < 0.5 ? -1 : 1) * (1 + r() * 8.8), loose = (n) => set(n, () => ({ x: side(), z: 2 - r() * 60, v: 0.25 + r() * 1.5, sx: (r() - 0.5) * 0.25, a: r() * 6, b: r() * 6, wa: (r() - 0.5) * 2.4, wb: (r() - 0.5) * 2.4, s: 0.8 + r() * 0.6 }));
  w.loose = [[many(new THREE.CylinderGeometry(0.045, 0.034, 0.12, 10), mat(0xf2e9da), 90), loose(90), 0.06], [many(new THREE.BoxGeometry(0.21, 0.004, 0.29), mat(0xe9e6dc), 130), loose(130), 0.17], [many(new THREE.CapsuleGeometry(0.035, 0.16, 3, 8), mat(0x3f7a5a, { roughness: 0.2, metalness: 0.2 }), 60), loose(60), 0.05], [many(new THREE.BoxGeometry(0.42, 0.34, 0.5), mat(0x7a5c3c), 26), loose(26), 0.33]];
  const water = new THREE.MeshPhysicalMaterial({ color: 0x3f93ad, roughness: 0.10, metalness: 0, transparent: true, opacity: 0.58, emissive: 0x0b3a4c, emissiveIntensity: 0.5, envMapIntensity: 1.5 });
  // clear in the middle, bright at the rim, like a real drop
  water.onBeforeCompile = (m) => { m.fragmentShader = m.fragmentShader.replace('#include <opaque_fragment>', 'float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2); outgoingLight+=vec3(.25,.55,.72)*rim*.55; diffuseColor.a=mix(.30,.95,rim);\n#include <opaque_fragment>'); };
  w.drops = [many(new THREE.SphereGeometry(1, 12, 10), water, 260), set(260, () => ({ x: (r() - 0.5) * 9, z: -1 - r() * 34, v: 0.3 + r() * 1.3, s: 0.012 + r() ** 3 * 0.07, k: r() * 6 }))];
  w.glass = [many(new THREE.TetrahedronGeometry(0.055), mat(0xbfe0ee, { roughness: 0.05, metalness: 0.6 }), 700), set(700, (i) => ({ c: i % w.cars.length, a: r() * 6.28, u: 1 + r() * 6, v: 1.5 + r() * 6, w: r() * 9, s: 0.5 + r() * 1.3 }))];

  // ---- seafront
  const s = new THREE.Group(); s.position.x = SEA; scene.add(s); w.sea = s;
  const stone = mat(0x3c414c, { roughness: 0.9 }), box = (a, b, c, x, y, z, m = stone) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; s.add(q); return q; };
  box(60, 1, 12, 0, 0.5, 4); box(60, 0.35, 0.7, 0, 1.15, -1.7); for (let i = -12; i <= 12; i++) box(0.07, 1, 0.07, i * 1.5, 1.8, -1.7, mat(0x14171d, { metalness: 0.6 })); box(40, 0.07, 0.09, 0, 2.3, -1.7, mat(0x14171d, { metalness: 0.6 })); box(40, 0.04, 0.05, 0, 1.85, -1.7, mat(0x14171d));
  const lamp = new THREE.PointLight(0xff9a4d, 60, 24, 1.6); lamp.position.set(-3.6, 5.2, 0.5); s.add(lamp); box(0.1, 4.6, 0.1, -3.9, 3.2, 0.5, mat(0x14171d)); box(0.5, 0.08, 0.22, -3.6, 5.45, 0.5, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb066).multiplyScalar(6) }));
  // small waves riding on the big swell
  const ripples = surface(512, 512, 3.2, (u, v) => { const a = fbm(u * 8, v * 8, 8, 5, 41), b = 1 - Math.abs(fbm(u * 18, v * 18, 18, 4, 47) * 2 - 1); return { h: a * 0.6 + b * b * 0.7, r: 0.28 + 0.35 * a }; }); for (const q of Object.values(ripples)) q.repeat.set(22, 19); w.ripples = ripples;
  const g = new THREE.PlaneGeometry(260, 230, 150, 150).rotateX(-Math.PI / 2); g.translate(0, 0, -118); w.seaMesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x0a3344, metalness: 0, envMapIntensity: 1.1, roughness: 0.55, normalScale: new THREE.Vector2(0.75, 0.75), ...ripples })); s.add(w.seaMesh); w.seaRest = g.attributes.position.array.slice();
  w.blobs = [many(new THREE.SphereGeometry(1, 20, 16), water, 240, s), set(240, () => { const d = r() ** 1.5; let x = (r() - 0.5) * (14 + d * 120); if (d < 0.28 && Math.abs(x + 2) < 4.5) x += x < -2 ? -6 : 6; return { x, z: -5 - d * 120, v: 0.6 + r() * 2.4 + d * 3, s: 0.10 + r() ** 3 * (0.8 + d * 3.2), k: r() * 6 }; })];
  const disc = new THREE.Mesh(new THREE.CircleGeometry(15, 48), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('/assets/moon.jpg'), fog: false, color: new THREE.Color(1.5, 1.45, 1.35) })); disc.position.set(20, 80, -330); s.add(disc);
  const ml = new THREE.PointLight(0xa9c2ff, 1500, 0, 1.6); ml.position.set(18, 60, -150); s.add(ml);
  const boat = new THREE.Group(), hull = new THREE.Shape(); [[-3.4, 1.1], [-2.6, 0], [2.4, 0], [3.6, 1.3]].forEach(([x, y], i) => (i ? hull.lineTo(x, y) : hull.moveTo(x, y))); const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 1.7, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.35 }).translate(0, 0, -0.85), mat(0x7a3b22)); const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.4), mat(0xd9d2c2)); cab.position.set(-0.7, 1.8, 0); const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.46), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa040).multiplyScalar(3.5) })); win.position.set(-0.6, 2, 0); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2), mat(0x22252b)); mast.position.set(0.9, 2.6, 0); const lan = new THREE.PointLight(0xff8a3a, 60, 22, 1.5); lan.position.set(0.9, 3.4, 1); boat.add(hm, cab, win, mast, lan); s.add(boat); w.boat = boat; w.extraLamps.push({ on: () => s.visible, p: new THREE.Vector3(SEA - 3.6, 5.3, 0.5), k: 9 });
  await new Promise((ok) => setTimeout(ok, 400)); // let the Moon picture arrive

  /* Puts every object where it belongs.
     a = seconds since gravity went off (up to 10), b = seconds since it came back. */
  w.place = ({ t, a = 0, b = -1, people = true, power = 1 }) => {
    w.cars.forEach((c, i) => {
      const k = Math.min(1, a / 0.5), h = c.v * a * 1.05 * (0.3 + 0.7 * k), rest = Math.abs(c.land) === 0.5 ? 0.9 : c.land === 1 ? 0.72 : 0.75; let y = 0.75 + h, rx = c.wx * a, rz = c.wz * a, ry = c.yaw + c.wy * a;
      if (b >= 0) {
        const y0 = y, u0 = c.v; c.hit = (u0 + Math.sqrt(u0 * u0 + 2 * G * (y0 - rest))) / G; const f = clamp(b / c.hit), e = f * f * (3 - 2 * f), u = (G * c.hit - u0) * 0.16, q = b - c.hit;
        y = b < c.hit ? y0 + u0 * b - 4.9 * b * b : rest + Math.max(0, u * q - 4.9 * q * q); rx = lerp(rx, 0.02, e); rz = lerp(rz, c.land * Math.PI, e); if (q > 0) rz += Math.sin(q * 15) * 0.07 * Math.exp(-q * 5);
      }
      c.m.position.set(c.x + c.sx * a, y, c.z + c.sz * a); c.m.rotation.set(rx, ry, rz, 'YXZ');
      const dead = b > c.hit; c.m.userData.lights(c.parked ? 0 : dead ? 0.0 : 1, dead && c.hazard && Math.sin(t * 7 + i) > 0 ? 1 : 0);
    });
    w.crowd.forEach((c) => { c.p.visible = people; if (!people) return; const walk = t * 1.15, fl = ease(0, 1.2, a); c.p.position.set(c.x, 0.16 + c.v * a + 0.017 * a * a, c.z + c.dir * 1.15 * Math.min(t, t - a * 0.8)); c.p.rotation.set(c.wx * a * fl, c.dir > 0 ? Math.PI : 0, c.wz * a * fl, 'YXZ'); c.p.userData.pose({ step: walk * 5 + c.k, stride: 1 - fl, float: fl, t: t + c.k }); });
    const back = (y0, v) => (b < 0 ? y0 : Math.max(0, y0 + v * b - 4.9 * b * b));
    for (const [m, list, low] of w.loose) { list.forEach((o, i) => { const y = back(o.v * a * 0.8, o.v), g = Math.abs(o.x) > 5.5 ? 0.16 : 0.01; m.place(i, [o.x + o.sx * a, g + low + y, o.z], [o.a * (a > 0 || b > 0) + o.wa * a, o.b, o.wb * a], o.s); }); m.done(); }
    { const [m, list] = w.drops; list.forEach((o, i) => { const q = 1 + 0.18 * Math.sin(t * 5 + o.k), y = back(o.v * a, o.v); m.place(i, [o.x, a > 0 && y > 0 ? y : -1, o.z], [0, 0, 0], [o.s * q, o.s / q, o.s]); }); m.done(); }
    { const [m, list] = w.glass; list.forEach((o, i) => { const c = w.cars[o.c], q = b - (c.hit ?? 9); if (b < 0 || q < 0) m.place(i, [0, -5, 0], [0, 0, 0], 0.01); else { const e = Math.min(q, (2 * o.v) / G + 0.28); m.place(i, [c.m.position.x + Math.cos(o.a) * o.u * e, Math.max(0.03, 0.9 + o.v * e - 4.9 * e * e), c.m.position.z + Math.sin(o.a) * o.u * e], [o.w * e * 2, o.w * e, 0], o.s); } }); m.done(); }
    w.dust.forEach((d, i) => { const c = w.cars[i % w.cars.length], q = b - (c.hit ?? 9), n = Math.floor(i / w.cars.length); d.visible = b >= 0 && q > 0; if (!d.visible) return; const an = i * 2.4, sp = 1 - Math.exp(-q * 1.6); d.position.set(c.m.position.x + Math.cos(an) * sp * (2 + n), 0.5 + sp * (0.5 + n * 0.55), c.m.position.z + Math.sin(an) * sp * (2 + n)); d.scale.setScalar(1.5 + sp * 6.5); d.material.opacity = 0.62 * Math.min(1, q * 8) * Math.exp(-q * 0.42); });
    w.power(power);
  };
  w.hero.visible = w.man.visible = false; w.sea.visible = false; return w;
}

function shade(ctx, a) { const g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(3,4,9,.85)'); g.addColorStop(0.65, 'rgba(3,4,9,.62)'); g.addColorStop(1, 'rgba(3,4,9,0)'); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 620); ctx.restore(); }

function dial(ctx, n, pop = 0, a = 1) {
  const s = 1 + 0.25 * pop; ctx.save(); ctx.globalAlpha = a; ctx.translate(540, 300); ctx.scale(s, s); ctx.fillStyle = 'rgba(4,6,12,.62)'; ctx.beginPath(); ctx.arc(0, 0, 112, 0, 7); ctx.fill(); ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(0, 0, 104, 0, 7); ctx.stroke();
  ctx.strokeStyle = EMBER; ctx.lineCap = 'round'; ctx.shadowColor = EMBER; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(0, 0, 104, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * n) / 10); ctx.stroke(); ctx.restore(); label(ctx, `${Math.ceil(n)}`, 540, 307, { size: 128 * s, weight: 850, align: 'center', alpha: a });
}

export function shots(line) {
  const off = line('off').start, n3 = line('count').words[0].start, back = line('count').end + 0.55, span = line('count').words, sea = line('cars').words.find((x) => x.text === 'The').start - 0.12;
  const left = (t) => t < n3 ? lerp(10, 3, (t - off) / (n3 - off)) : t < span[1].start ? lerp(3, 2, (t - n3) / (span[1].start - n3)) : t < span[2].start ? lerp(2, 1, (t - span[1].start) / (span[2].start - span[1].start)) : lerp(1, 0, clamp((t - span[2].start) / (back - span[2].start)));
  const show = (w, o) => { w.key([0, -50, 0], 0); w.hero.visible = !!o.hero; w.man.visible = !!o.man; w.sea.visible = !!o.sea; w.town.visible = !o.sea; w.scene.fog.density = o.fog ?? 0.0085; w.grade.uniforms.flash.value = o.flash ?? 0; w.grade.uniforms.cold.value = o.cold ?? 0; };
  return [
    { // 1. Crosswalk. She jumps a puddle, and gravity lets go.
      start: 0, fadeIn: 0.01,
      frame: ({ world: w, t }) => {
        const a = Math.max(0, t - off) * 0.85, j = off - 0.28, run = Math.min(t, j), x = -0.25 + (run - j) * 1.75 + Math.max(0, Math.min(t, off) - j) * 2.6 + a * 0.35, y = t < j ? 0 : Math.min(0.42, (t - j) * 1.6) + a * 2.5 * 0.8, leap = ease(j - 0.1, j + 0.2, t) * (1 - ease(0.8, 2, a));
        show(w, { hero: true, flash: 0.35 * Math.exp(-Math.max(0, t - off) * 9) * (t >= off) }); w.place({ t, a }); w.hero.position.set(x, y + 0.02 + 0.05 * Math.abs(Math.sin(t * 9)) * (t < j), -12.6); w.hero.rotation.set(0, -Math.PI / 2 - 0.25, a * -0.22, 'YXZ'); w.hero.userData.pose({ step: t * 9, stride: t < j ? 1.25 : 0, leap, float: ease(0.7, 2, a), t, look: 0.15 });
        const k = ease(0, off, t); const hx = Math.min(x, 0.2); w.key([hx + 1.5, 2.2 + y, -9.5], 9); w.view([hx * 0.72 + 0.9, 1.05 + a * 0.35, -6.8 - k * 0.7], [hx * 0.94 - 0.1, 1.55 + y * 0.66, -14], { fov: 60, shake: 0.05 * Math.exp(-Math.max(0, t - off) * 6) * (t >= off), t, roll: 0.05 * ease(0, 2, a) });
      },
      overlay: ({ ctx, t }) => { if (t > off) dial(ctx, left(t), Math.exp(-(t - off) * 7)); },
    },
    { // 2. Standing still
      start: line('still').start - 0.3,
      frame: ({ world: w, t, p }) => { const a = lerp(2.5, 10, p), h = 0.017 * a * a; show(w, { man: true }); w.place({ t, a: a * 0.35 }); w.man.position.set(7.9, 0.16 + h, -26.5); w.man.rotation.set(0.05 * Math.sin(t), Math.PI / 2 + 0.55, 0.10 * p + 0.04 * Math.sin(t * 1.3), 'YXZ'); w.man.userData.pose({ float: ease(0, 0.5, p) * 0.75, t: t * 0.8, look: -0.35 }); w.crowd.forEach((c) => { if (Math.abs(c.z + 26) < 6 && c.x > 0) c.p.visible = false; }); w.view([3.0 - p * 0.3, 1.5 + p * 0.5, -23.6], [8.4, 1.85 + p * 0.55, -26.8], { fov: 56, roll: 0.02 * Math.sin(t) }); w.key([6.2, 2.6, -25.2], 7); w.hNow = h; },
      overlay: ({ ctx, world: w, since }) => {
        const A = w.project([7.9, 0.16, -25.75]), B = w.project([7.9, 0.16 + w.hNow, -25.75]), al = ease(0.3, 0.7, since), x = A[0] + 120;
        ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = EMBER; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = EMBER; ctx.shadowBlur = 22; ctx.beginPath(); ctx.moveTo(x - 60, A[1]); ctx.lineTo(x + 24, A[1]); ctx.moveTo(x - 60, B[1]); ctx.lineTo(x + 24, B[1]); ctx.moveTo(x - 18, A[1]); ctx.lineTo(x - 18, B[1]); ctx.stroke(); ctx.restore();
        shade(ctx, al); label(ctx, `${w.hNow.toFixed(1)} m`, 540, 300, { size: 150, weight: 850, align: 'center', color: EMBER, alpha: al }); label(ctx, 'if you stand still', 540, 405, { size: 48, align: 'center', alpha: al });
      },
    },
    { // 3. Mid-jump, floor after floor
      start: line('jump').start - 0.25,
      frame: ({ world: w, t, p }) => { const k = ease(0.02, 1, p) * 0.5 + p * 0.5, y = lerp(1.2, 25.6, k); show(w, { hero: true }); w.place({ t, a: 1 + p * 8 }); w.hero.position.set(4.6, y, -31); w.hero.rotation.set(0.25 * Math.sin(t * 0.9), 0.9 + p * 1.1, 0.35 * Math.sin(t * 0.7 + 1), 'YXZ'); w.hero.userData.pose({ float: 1, t: t * 1.2, look: -0.3 }); w.view([-1.4, y + lerp(-0.4, 2.6, k), -26.2], [5.6, y + lerp(1.1, 0.0, k), -31.5], { fov: 60, roll: -0.05 + p * 0.1 }); w.key([2.2, y + 1.4, -28], 15); w.hNow = y; },
      overlay: ({ ctx, world: w, since }) => {
        const al = ease(0.2, 0.6, since), f = clamp(Math.round(w.hNow / FLOOR), 0, 8); ctx.save(); ctx.strokeStyle = EMBER; ctx.shadowColor = EMBER; ctx.shadowBlur = 16; ctx.lineWidth = 6;
        for (let i = 1; i <= 9; i++) { const A = w.project([10.35, i * FLOOR, -36.5]), B = w.project([10.35, i * FLOOR, -28.5]); if (!A[2] || A[1] < 500 || A[1] > 1180) continue; ctx.globalAlpha = al * (i <= f ? 0.95 : 0.25); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); } ctx.restore();
        shade(ctx, al); label(ctx, `${Math.round(w.hNow)} m`, 540, 300, { size: 150, weight: 850, align: 'center', color: EMBER, alpha: al }); label(ctx, `${f} ${f === 1 ? 'floor' : 'floors'} up`, 540, 405, { size: 48, align: 'center', alpha: al });
      },
    },
    { // 4. The whole street is in the air
      start: line('cars').start - 0.3,
      frame: ({ world: w, t, p }) => { show(w, {}); w.place({ t, a: 4.2 + p * 2.6 }); w.view([0.4 + p * 0.8, 3.1 + p * 1.9, -9.5 - p * 4], [-0.3, 5.2 + p * 0.6, -36], { fov: 62, roll: 0.06 - p * 0.05 }); },
      overlay: ({ ctx, t }) => dial(ctx, left(t)),
    },
    { // 5. The sea
      start: sea,
      frame: ({ world: w, t, since }) => {
        show(w, { sea: true, fog: 0.0042 }); w.place({ t, a: 0, people: false }); const a = 1.2 + since * 2.3, P = w.seaMesh.geometry.attributes.position, R = w.seaRest;
        for (let i = 0; i < P.count; i++) { const x = R[i * 3], z = R[i * 3 + 2], d = clamp(-z / 120), n = Math.sin(x * 0.11 + t * 0.9 + Math.sin(z * 0.07) * 2) + Math.sin(z * 0.16 - t * 0.7 + x * 0.05) + 0.6 * Math.sin(x * 0.31 + z * 0.27 + t * 1.6); P.array[i * 3 + 1] = -1.6 + ease(0, 0.5, d) * a * 2.3 * (0.75 + 0.25 * n) + n * 0.16 * a * (0.25 + d); } P.needsUpdate = true; for (const q of Object.values(w.ripples)) q.offset.set(t * 0.05, t * 0.09); w.seaMesh.geometry.computeVertexNormals();
        const [m, list] = w.blobs; list.forEach((o, i) => { const q = 1 + 0.16 * Math.sin(t * 3 + o.k); m.place(i, [o.x, -1.4 + o.v * a * 1.15, o.z], [0, 0, o.k], [o.s * q, o.s / q, o.s]); }); m.done();
        w.boat.position.set(-2.4 + since * 0.3, 2.6 + a * 1.25, -21); w.boat.rotation.set(0.12 * Math.sin(t), 0.45 + since * 0.1, 0.16 + since * 0.07); w.view([SEA + 1.4, 3.0 + since * 0.25, 5.4 - since * 0.5], [SEA - 0.4, 6.0 + since * 0.5, -30], { fov: 58, roll: -0.03 });
      },
      overlay: ({ ctx, t }) => dial(ctx, left(t)),
    },
    { // 6. Looking down from eight floors up
      start: line('back').start - 0.3, fadeOut: 0.01,
      frame: ({ world: w, t, since, p }) => { const a = lerp(7.5, 10, p); show(w, { hero: true, cold: ease(n3, back, t) }); w.place({ t, a }); w.hero.position.set(0.5, 25, -42); w.hero.rotation.set(-1.15 + 0.1 * Math.sin(t), 0.5 + since * 0.16, 0.15 * Math.sin(t * 0.8), 'YXZ'); w.hero.userData.pose({ float: 1, t: t * (1 + p), look: 0.4 }); { const mid = new THREE.Vector3(0, 0.95, 0).applyEuler(w.hero.rotation); w.hero.position.set(0.5, 25, -42).sub(mid); } const z = Math.exp(-((t - n3) % 0.9) * 5) * (t > n3); w.key([2.4, 27.2, -39.8], 16); w.view([1.0, 29.4 - p * 1.2, -38.6], [0.45, 24.9, -41.9], { fov: 62 - p * 6 - z * 1.5, roll: -0.2 + p * 0.4 }); },
      overlay: ({ ctx, t }) => { const c = span.findLast((x) => t >= x.start); dial(ctx, left(t), c ? Math.exp(-(t - c.start) * 6) * 1.6 : 0); },
    },
    { // 7. Everything comes down
      start: back, fadeIn: 0.01, fadeOut: 0.5, blur: 2,
      frame: ({ world: w, t, since }) => { show(w, { fog: 0.0085 + 0.012 * ease(1, 3, since), flash: 0.10 * Math.exp(-Math.abs(since - 0.95) * 14), cold: 0.6 - 0.6 * ease(0.8, 1.5, since) }); const fl = since > 1 && since < 1.9 ? (Math.sin(since * 61) > 0.2 ? 1 : 0.1) : since >= 1.9 ? 0.12 : 1; w.place({ t, a: 10, b: since, people: false, power: fl }); const k = w.cars.reduce((q, c) => q + (since > c.hit ? Math.exp(-(since - c.hit) * 5) : 0), 0); w.view([0.9, 1.25, -7.2 + since * 0.15], [-0.2, lerp(5.4, 1.9, ease(0.1, 1.15, since)), -30], { fov: 62, t, shake: Math.min(0.16, k * 0.055) }); },
    },
    { // 8. After. Then the small things start to lift again.
      start: line('end').start - 0.3, fadeIn: 0.5, fadeOut: 0.01,
      frame: ({ world: w, t, since, p }) => { const up = Math.max(0, t - line('end').end - 0.35); show(w, { fog: 0.016 }); w.place({ t, a: 10, b: 8 + since, people: false, power: 0.25 + 0.06 * Math.sin(t * 23) * (Math.sin(t * 3) > 0.4) }); if (up) for (const [m, list, low] of w.loose) { list.forEach((o, i) => m.place(i, [o.x + o.sx * 10, (Math.abs(o.x) > 5.5 ? 0.16 : 0.01) + low + up * o.v * 0.75, o.z], [o.a + o.wa * (10 + up), o.b, o.wb * (10 + up)], o.s)); m.done(); } w.view([1.3 - p * 0.9, 1.0 + p * 0.5, -9.0 - p * 1.6], [-0.4, 1.5, -30], { fov: 56 }); },
    },
  ];
}
