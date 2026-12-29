// The Standard of Ur in 3D, in millimetres: 504 long, 218 high, 116 deep at the base and 56 at the top (British Museum measurements).
import * as THREE from '../vendor/three.module.js';
export const LONG = 504, HIGH = 218, BASE = 58, TOP = 28, SLANT = Math.hypot(HIGH, BASE - TOP), LEAN = Math.atan((BASE - TOP) / HIGH);
export const onFace = (u, v, out = 0) => new THREE.Vector3((u - .5) * LONG, HIGH / 2 - HIGH * v + Math.sin(LEAN) * out, TOP + (BASE - TOP) * v + Math.cos(LEAN) * out);
const COLS = 18, ROWS = 8, W = LONG / COLS, H = SLANT / ROWS, THICK = 4, clamp = v => Math.min(1, Math.max(0, v)), ease = k => k * k * (3 - 2 * k);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, jit = a => (rnd() - .5) * 2 * a, Y = new THREE.Vector3(0, 1, 0), turnX = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
const load = name => new Promise((ok, no) => new THREE.TextureLoader().load(new URL(name + '.webp', import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; ok(t); }, undefined, no));
function endPicture() {          // borders and blue ground only: how the pictures on the ends went is not known
  const c = document.createElement('canvas'); c.width = 464; c.height = 880; const g = c.getContext('2d'); g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, 464, 880);
  for (let y = 10; y < 870; y += 34) for (let x = 6 - rnd() * 20; x < 460;) { const w = 22 + rnd() * 38; g.fillStyle = `hsl(${222 + rnd() * 14} ${45 + rnd() * 25}% ${13 + rnd() * 17}%)`; g.beginPath(); g.moveTo(x + jit(3), y + jit(3)); g.lineTo(x + w - 3 + jit(3), y + jit(3)); g.lineTo(x + w - 3 + jit(3), y + 31 + jit(3)); g.lineTo(x + jit(3), y + 31 + jit(3)); g.fill(); x += w; }
  const band = (x0, y0, x1, y1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 22), a = Math.atan2(y1 - y0, x1 - x0); g.save(); g.translate(x0, y0); g.rotate(a); const l = Math.hypot(x1 - x0, y1 - y0); g.fillStyle = '#0c0a0c'; g.fillRect(-6, -19, l + 12, 38); g.fillStyle = '#c9a878'; g.fillRect(-6, -19, l + 12, 5); g.fillRect(-6, 14, l + 12, 5); for (let i = 0; i <= n; i++) { g.save(); g.translate(l * i / n, 0); g.rotate(Math.PI / 4); g.fillStyle = '#8f4238'; g.fillRect(-6.5, -6.5, 13, 13); g.restore(); } g.restore(); };
  for (const y of [22, 300, 580, 858]) band(0, y, 464, y); const s = 120; band(s + 22, 22, 22, 858); band(464 - s - 22, 22, 442, 858); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}
export async function build() {
  const maps = await Promise.all([load('war'), load('peace')]), box = new THREE.Group(), cells = [], faces = [], picks = [];
  const tar = new THREE.MeshStandardMaterial({ color: '#17120f', roughness: .85 });
  maps.forEach((map, s) => {
    const n = COLS * ROWS, uv = new Float32Array(n * 8), idx = [], g = new THREE.BufferGeometry(), back = new THREE.InstancedMesh(new THREE.BoxGeometry(W, H, THICK), tar, n), flip = new THREE.Quaternion().setFromAxisAngle(Y, s * Math.PI);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, u = (c + .5) / COLS, v = (r + .5) / ROWS; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], k) => uv.set([(c + a) / COLS, 1 - (r + b) / ROWS], i * 8 + k * 2)); idx.push(i * 4, i * 4 + 3, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 1);
      // three places for every square: in the ground, lifted out, and on the box
      const home = onFace(u, v).applyQuaternion(flip), hq = flip.clone().multiply(turnX(-LEAN)), x = (u - .5) * LONG;
      const flat = s ? new THREE.Vector3(-x * 1.01 + 10 + jit(4), -101 + jit(1), (v - .5) * SLANT + 14 + jit(4)) : new THREE.Vector3(x * 1.01 + jit(4), -90 + 5 * Math.sin(u * 9) * Math.cos(v * 5) + jit(1.5), (v - .5) * SLANT + jit(4));
      const fq = s ? turnX(Math.PI / 2 + jit(.05)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), jit(.1))) : turnX(-Math.PI / 2 + jit(.09)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), jit(.13)));
      const up = new THREE.Vector3(x * 1.2, (.5 - v) * SLANT * 1.2 + 12, s ? 0 : 34).applyQuaternion(flip); cells.push({ s, i, home, hq, flat, fq, up, uq: flip.clone(), late: rnd() * .6 + (1 - v) * .4 });
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, toneMapped: false })); m.frustumCulled = back.frustumCulled = false; faces.push({ m, back }); box.add(m, back); picks.push(m);
  });
  // the core and the two ends
  const ends = [], pic = endPicture(); for (const d of [-1, 1]) { const g = new THREE.BufferGeometry(), x = d * (LONG / 2 - .5), p = [[TOP, HIGH / 2], [-TOP, HIGH / 2], [-BASE, -HIGH / 2], [BASE, -HIGH / 2]].map(([z, y]) => [x, y, z * d]); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([.5 - TOP / 116, 1, .5 + TOP / 116, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pic, transparent: true, toneMapped: false, color: '#c8c8c8', side: THREE.DoubleSide })); ends.push(m); box.add(m); }
  const lid = new THREE.Mesh(new THREE.BoxGeometry(LONG - 1, 2, TOP * 2), tar), foot = new THREE.Mesh(new THREE.BoxGeometry(LONG - 1, 2, BASE * 2 - 1), tar); lid.position.y = HIGH / 2 - 1; foot.position.y = -HIGH / 2 + 1; box.add(lid, foot);
  // loose pieces from the ends, scattered when the roof of the tomb fell in
  const N = 170, chips = new THREE.InstancedMesh(new THREE.BoxGeometry(9, 2.5, 7), new THREE.MeshStandardMaterial({ roughness: .6 }), N), bits = []; for (let i = 0; i < N; i++) { const d = i % 2 ? 1 : -1, y = rnd() * .94 + .03, half = TOP + (BASE - TOP) * (1 - y); chips.setColorAt(i, new THREE.Color(['#22357e', '#2b3f8c', '#182760', '#d8bd93', '#8f4238'][Math.floor(rnd() * 5)])); bits.push({ a: new THREE.Vector3(d * (268 + rnd() ** 1.6 * 110), -104 + rnd() * 3, jit(130)), b: new THREE.Vector3(d * (LONG / 2 - 4), (y - .5) * HIGH, jit(half - 6)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(jit(.4), jit(3), jit(.4))), r: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2) }); } chips.frustumCulled = false; box.add(chips);
  const e = document.createElement('canvas'); e.width = e.height = 512; { const g = e.getContext('2d'); g.fillStyle = '#75593d'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${26 + rnd() * 12} ${22 + rnd() * 18}% ${18 + rnd() * 34}% / .5)`; const r = rnd() ** 3 * 6 + .6; g.fillRect(rnd() * 512, rnd() * 512, r, r * .7); } g.globalCompositeOperation = 'destination-in'; const f = g.createRadialGradient(256, 256, 150, 256, 256, 254); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(0, 0, 512, 512); }
  const et = new THREE.CanvasTexture(e); et.colorSpace = THREE.SRGBColorSpace; const soil = new THREE.Mesh(new THREE.PlaneGeometry(1000, 640), new THREE.MeshBasicMaterial({ map: et, transparent: true, toneMapped: false })); soil.rotation.x = -Math.PI / 2; soil.position.y = -108; box.add(soil);
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), dusty = new THREE.Color('#a58d70'), clean = new THREE.Color('#fff'); let was = -1;
  function pose(era) {           // 0 in the ground, 1 lifted, 2 rebuilt
    if (era === was) return; was = era; const a = clamp(era), b = clamp(era - 1);
    for (const c of cells) {
      const k = ease(clamp(a * 1.6 - c.late * .6)), j = ease(clamp(b * 1.5 - c.late * .5)), f = faces[c.s]; P.copy(c.flat).lerp(c.up, k); P.y += Math.sin(k * Math.PI) * 30; P.lerp(c.home, j); Q.copy(c.fq).slerp(c.uq, k).slerp(c.hq, j);
      const p = f.m.geometry.attributes.position.array, o = c.i * 12, g = j > .999 ? .06 : 0; [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([x, y], n) => { V.set(x * (W / 2 + g), y * (H / 2 + g), .15).applyQuaternion(Q).add(P); p[o + n * 3] = V.x; p[o + n * 3 + 1] = V.y; p[o + n * 3 + 2] = V.z; });
      V.set(0, 0, -THICK / 2 - .1).applyQuaternion(Q).add(P); f.back.setMatrixAt(c.i, M.compose(V, Q, ONE));
    }
    for (const f of faces) { f.m.geometry.attributes.position.needsUpdate = f.back.instanceMatrix.needsUpdate = true; f.m.geometry.computeBoundingSphere(); f.m.material.color.copy(dusty).lerp(clean, clamp(a * 1.4)); }
    const j = ease(clamp(b * 1.3)); bits.forEach((c, i) => { P.copy(c.a).lerp(c.b, j); P.y += Math.sin(j * Math.PI) * 40; Q.copy(c.q).slerp(c.r, j); chips.setMatrixAt(i, M.compose(P, Q, ONE)); }); chips.instanceMatrix.needsUpdate = true; chips.visible = b < .78;       // each piece ends just inside the finished end, never on top of it
    const on = clamp((b - .45) / .3); for (const m of ends) { m.material.opacity = on; m.visible = on > 0; } lid.visible = foot.visible = b > .93; soil.material.opacity = 1 - clamp(a * 1.5); soil.visible = a < .67;
  }
  // everything but one scene goes dark
  const shade = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .62, depthWrite: false })); shade.visible = false; box.add(shade);
  function light(s) { shade.visible = !!s; if (!s) return; const [a, b, c, d] = s.at, p = [], q = (x0, y0, x1, y1) => { const k = [onFace(x0, y0, .8), onFace(x1, y0, .8), onFace(x1, y1, .8), onFace(x0, y1, .8)]; for (const i of [0, 3, 2, 0, 2, 1]) p.push(...k[i]); }; q(0, 0, 1, b); q(0, d, 1, 1); q(0, b, a, d); q(c, b, 1, d); shade.geometry.dispose(); shade.geometry = new THREE.BufferGeometry(); shade.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); shade.rotation.y = s.side === 'peace' ? Math.PI : 0; }
  pose(2); return { box, pose, light, picks };
}
