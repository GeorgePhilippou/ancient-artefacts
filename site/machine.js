// The 3D mechanism: gears cut from their real tooth counts, set so that the teeth mesh.
import * as THREE from './vendor/three.module.js';
import { TEETH, LOST, AXES, LAYER, MODULE, TAU, PIN_OFFSET, PIN_RADIUS, radius, shafts } from './model.js';
import { START } from './start.js';
import { verts, tris, lo, hi, data } from './fragment.js';
import { PLATE, FRONT, SPIRAL, spiralR, frontPlate, dayRing, backPlate } from './faces.js';
// b1 stopped with an arm at about 58 degrees; at FOUND days the model stands as found, with k below e as in the scan
export const FOUND = 2464;
const ARM = 58 * Math.PI / 180 - shafts(FOUND, START).b;
const STEP = 3.1, THICK = 1.5, KR = Math.hypot(radius('e5') + radius('k1'), 0);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, metalness: .5, roughness: .4, ...o });

function gearShape(z, R, m, hole, spokes, inner, turn = 0) {
  const s = new THREE.Shape(), ro = R + .52 * m, ri = R - .62 * m;
  for (let i = 0; i < z; i++) for (const [q, rr] of [[-.42, ri], [-.06, ro], [.06, ro], [.42, ri]]) { const a = (i + q) * TAU / z; s[i || q !== -.42 ? 'lineTo' : 'moveTo'](rr * Math.cos(a), rr * Math.sin(a)); }
  s.closePath();
  const cut = p => s.holes.push(p), circ = r => { const p = new THREE.Path(); p.absarc(0, 0, r, 0, TAU, true); return p; };
  if (inner) cut(circ(inner)); else if (hole) cut(circ(hole));
  if (spokes) for (let i = 0; i < spokes; i++) {        // windows between the arms
    const r1 = R * .16 + 3, r2 = R - 7, w = 4.5, a0 = turn + i * TAU / spokes, a1 = a0 + TAU / spokes, p = new THREE.Path();
    const q1 = Math.asin(w / r1), q2 = Math.asin(w / r2);
    p.absarc(0, 0, r2, a0 + q2, a1 - q2, false); p.absarc(0, 0, r1, a1 - q1, a0 + q1, true); p.closePath(); cut(p);
  }
  return s;
}
const solid = (shape, t = THICK) => { const g = new THREE.ExtrudeGeometry(shape, { depth: t - .36, bevelEnabled: true, bevelThickness: .18, bevelSize: .12, bevelOffset: -.12, bevelSegments: 1, curveSegments: 40 }); g.translate(0, 0, -t / 2 + .18); return g; };

export function build(texScale) {
  const root = new THREE.Group(), gears = {}, off = {}, layers = [], arbors = [];
  const TONES = ['#e0ab58', '#c98f42', '#edc27a', '#d39c50'];
  const lay = (o, L) => { o.userData.layer = L; layers.push(o); root.add(o); return o; };
  let n = 0;
  for (const g in TEETH) {
    const lost = LOST.has(g), m = MODULE[g], R = radius(g);
    const mat = std(lost ? '#7fb3a6' : TONES[n++ % 4], lost ? { metalness: .25, roughness: .6 } : {});
    const mesh = new THREE.Mesh(solid(gearShape(TEETH[g], R, m, R > 6 ? 1.6 : 1.2, g === 'b1' || g === 'e3' ? 4 : 0, g === 'e4' ? 38.5 : 0, g === 'b1' ? ARM : 0)), mat);
    mesh.userData = { gear: g, base: mat.color.clone() }; gears[g] = mesh; off[g] = 0;
  }
  // e3 is the turntable that carries k1 and k2
  const table = lay(new THREE.Group(), 0), kDir = Math.PI / 2, ko = PIN_OFFSET / 2;
  table.position.set(...AXES.e, 0); table.userData.fixed = true;
  gears.k1.position.set(KR, -ko, 0); gears.k2.position.set(KR, ko, 0);
  const slotGeo = new THREE.Shape(); slotGeo.absarc(PIN_RADIUS - 1.9, 0, .8, Math.PI / 2, -Math.PI / 2, false); slotGeo.absarc(PIN_RADIUS + 1.9, 0, .8, -Math.PI / 2, Math.PI / 2, false);
  { const s = gearShape(50, radius('k2'), MODULE.k2, 1.6), h = new THREE.Path(); h.setFromPoints(slotGeo.getPoints(8).reverse()); s.holes.push(h); gears.k2.geometry = solid(s); }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.68, .68, 1, 16), std('#d9d9d9', { metalness: .2 })); pin.rotation.x = Math.PI / 2; table.add(pin);
  for (const g of ['k1', 'k2']) table.add(gears[g]);
  for (const g in LAYER) if (g[0] !== 'k') { gears[g].position.set(...AXES[g[0]], 0); lay(gears[g], LAYER[g]); }
  const kPost = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1, 16), std('#8d6228')); kPost.rotation.x = Math.PI / 2; kPost.position.set(KR, 0, 0); table.add(kPost);

  // set every driven wheel so a gap meets each tooth of its driver at t = 0
  const s0 = shafts(0, START), SH = { b1: 'b', b2: 'b', b3: 'moon', e2: 'e2', e5: 'e2', e1: 'e1', e6: 'e1', e3: 'e3', e4: 'e3' };
  const ang = (g, s) => s[SH[g] ?? g[0]];
  const mesh = (x, y, phi, ax, ay) => { const T = TEETH, f = (phi - ax - off[x]) * T[x] / TAU; off[y] = phi + Math.PI - ay + ((f + .5) * TAU) / T[y]; };
  for (const p of 'b2c1 c2d1 d2e2 b2l1 l2m1 m3e3 m2n1 n2o1 n3p1 p2q1 e4f1 f2g1 g2h1 h2i1 e1b3'.split(' ')) {
    const x = p.slice(0, 2), y = p.slice(2), A = AXES[x[0]], B = AXES[y[0]];
    mesh(x, y, Math.atan2(B[1] - A[1], B[0] - A[0]), ang(x, s0), ang(y, s0));
  }
  mesh('e5', 'k1', Math.atan2(-ko, KR), s0.e2 - s0.e3, s0.k1 + kDir); mesh('k2', 'e6', Math.atan2(ko, KR) + Math.PI, s0.k2 + kDir, s0.e1 - s0.e3);
  // k2's teeth are cut relative to its slot, so the slot stays at angle zero and e6 takes up the difference
  off.a1 = (s0.b + off.b1) * TEETH.b1 / TEETH.a1 + Math.PI / TEETH.a1;

  // crank: a1 is a crown wheel at right angles to b1
  const crank = new THREE.Group(), spin = new THREE.Group(), handle = new THREE.Group(), steel = std('#a87b3a');
  crank.position.set(radius('b1') + .9, 0, radius('a1') + .3); crank.rotation.y = Math.PI / 2; crank.add(spin); spin.add(handle);
  const bar = (r, h, x, y, z, ax) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), steel.clone()); b.position.set(x, y, z); if (ax === 'z') b.rotation.x = Math.PI / 2; handle.add(b); return b; };
  gears.a1.rotation.z = 0; spin.add(gears.a1); bar(1.8, 58, 0, 0, 29, 'z'); bar(2.2, 30, 0, 15, 56);
  const knob = new THREE.Mesh(new THREE.CapsuleGeometry(4.6, 12, 8, 20), new THREE.MeshStandardMaterial({ color: '#d9d9d9', roughness: .5 })); knob.rotation.x = Math.PI / 2; knob.position.set(0, 28, 68); handle.add(knob);
  const grab = new THREE.Mesh(new THREE.SphereGeometry(17), new THREE.MeshBasicMaterial({ visible: false })); grab.position.copy(knob.position); grab.userData.crank = true; spin.add(grab);
  root.add(crank);

  // arbors
  const arbor = (axis, a, b, r, color = '#8d6228') => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 18), std(color)); c.rotation.x = Math.PI / 2; c.userData = { a, b, axis }; c.position.set(...AXES[axis], 0); root.add(c); arbors.push(c); };
  for (const x of 'cdeflmhp') { const L = Object.keys(LAYER).filter(g => g[0] === x).map(g => LAYER[g]); arbor(x, Math.min(...L) - .3, Math.max(...L) + .3, 1.25); }
  arbor('b', 'pointer', 1.4, 1.9); arbor('b', 'tip', 2.4, 1.2);
  for (const [x, L] of [['n', 5], ['o', 6], ['q', 8], ['g', 6], ['i', 8]]) arbor(x, L - .3, 'back', 1.25);

  // case, plates and pointers
  const front = new THREE.Group(), back = new THREE.Group(), wood = new THREE.Group(); root.add(front, back, wood); back.rotation.y = Math.PI;
  const plateMat = map => new THREE.MeshStandardMaterial({ map, metalness: .3, roughness: .55 });
  const plate = new THREE.PlaneGeometry(PLATE.w, PLATE.h), rim = new THREE.BoxGeometry(PLATE.w, PLATE.h, 1.2), edge = std('#8d6228');
  const face = (grp, map) => { const p = new THREE.Mesh(plate, plateMat(map)), q = new THREE.Mesh(rim, edge); p.position.set(0, PLATE.cy, .05); q.position.set(0, PLATE.cy, -.62); grp.add(p, q); };
  face(front, frontPlate(texScale)); face(back, backPlate(texScale));
  const days = new THREE.Mesh(new THREE.RingGeometry(FRONT.zOut + .2, FRONT.eOut, 180), plateMat(dayRing(texScale))); days.position.z = .5; front.add(days);
  const W = PLATE.w + 10, H = PLATE.h + 10, woodMat = new THREE.MeshStandardMaterial({ color: '#6b3f22', roughness: .72 });
  for (const [w, h, x, y] of [[5.5, H, W / 2 - 2.5, 0], [5.5, H, -W / 2 + 2.5, 0], [W, 5.5, 0, H / 2 - 2.5], [W, 5.5, 0, -H / 2 + 2.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 66), woodMat); b.position.set(x, y + PLATE.cy, 0); wood.add(b); }
  const hand = (len, w, color, tail = 8, tip = 1) => {
    const s = new THREE.Shape(); s.moveTo(-w * .6, -tail); s.lineTo(w * .6, -tail); s.lineTo(w / 2, len * .82); s.lineTo(0, len * tip); s.lineTo(-w / 2, len * .82); s.closePath();
    const h = new THREE.Group(), b = new THREE.Mesh(solid(s, .7), std(color, { metalness: .35, roughness: .45 })), c = new THREE.Mesh(new THREE.CylinderGeometry(w * 1.1 + .6, w * 1.1 + .6, 1.4, 28), b.material); c.rotation.x = Math.PI / 2; h.add(b, c); return h;
  };
  const sun = hand(79, 1.8, '#ffd76a'), moon = hand(66, 1.8, '#e9eef0');
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 20), std('#ffc93c', { metalness: .5, roughness: .25 })); sunBall.position.y = 47; sun.add(sunBall);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 1.6, 40), std('#8d6228')); cup.rotation.x = Math.PI / 2; cup.position.y = 30; moon.add(cup);
  const ball = new THREE.Group(), half = (a, col) => ball.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 24, a, Math.PI), new THREE.MeshStandardMaterial({ color: col, roughness: .6 })));
  half(0, '#f7f5ea'); half(Math.PI, '#14181a'); ball.position.set(0, 30, 1.6); moon.add(ball);
  sun.position.z = 3; moon.position.z = 6; front.add(sun, moon);
  const P = { sun, moon }, addBack = (k, ax, h, z) => { h.position.set(-AXES[ax][0], AXES[ax][1], z); back.add(h); P[k] = h; };
  addBack('metonic', 'n', hand(68, 1.5, '#ffd76a', 6), 3.4); addBack('saros', 'g', hand(68, 1.5, '#ffd76a', 6), 3.4);
  addBack('games', 'o', hand(10.5, 1, '#1d1008', 3), 1.4); addBack('callippic', 'q', hand(10.5, 1, '#1d1008', 3), 1.4); addBack('exeligmos', 'i', hand(10.5, 1, '#1d1008', 3), 1.4);
  const bead = {}; for (const k of ['metonic', 'saros']) { bead[k] = new THREE.Mesh(new THREE.TorusGeometry(2.6, .55, 12, 32), new THREE.MeshStandardMaterial({ color: '#d9d9d9', roughness: .5 })); P[k].add(bead[k]); }

  // the corroded lump, exactly where its gears are
  const raw = Uint8Array.from(atob(data), ch => ch.charCodeAt(0)), q16 = new Uint16Array(raw.buffer, 0, verts * 3), pos = new Float32Array(verts * 3);
  for (let j = 0; j < pos.length; j++) pos[j] = lo[j % 3] + q16[j] / 65535 * (hi[j % 3] - lo[j % 3]);
  const scanned = (pos, bytes, index) => {
    const g = new THREE.BufferGeometry(), rgb = new Float32Array(bytes.length), lin = new THREE.Color(), table = Float32Array.from({ length: 256 }, (_, i) => lin.setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);
    for (let j = 0; j < bytes.length; j++) rgb[j] = table[bytes[j]];
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(rgb, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals(); return g;
  };
  const fg = scanned(pos, raw.subarray(verts * 6, verts * 9), new Uint32Array(raw.buffer.slice(verts * 9, verts * 9 + tris * 12)));
  const lump = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .88, metalness: .08, envMapIntensity: .8 });
  const ghost = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })), body = new THREE.Mesh(fg, skin); ghost.renderOrder = 1; body.renderOrder = 2; lump.add(ghost, body); root.add(lump);

  // swap in the detailed scan once it has arrived
  function refine({ pos, rgb, index }) { const g = scanned(pos, rgb, index); body.geometry.dispose(); body.geometry = ghost.geometry = g; }

  // the real gears, cut from the scan and shown where they lie
  // PLATE_AT: where each piece goes when they are laid out side by side, like a plate in a catalogue
  const PLATE_AT = { b1: [-85, 30], e3: [27, 30], e4: [103, 30], d2: [-119, -82], m1: [-55, -82], b2: [-13, -82], i1: [22, -82], k1: [52, -82], e5: [81, -82], c1: [108, -68], l1: [135, -68], b3: [108, -101], e1: [135, -101] };
  const place = m => { const k = Math.min(1, Math.max(0, spread - 1)), { c, gear } = m.userData, [x, y] = PLATE_AT[gear]; m.position.set((x - c.x) * k, (y - c.y) * k, -c.z * k); };
  const real = {}, realGroup = new THREE.Group(); root.add(realGroup);
  // sharp edges stay sharp: a corner whose face leans away from the smoothed normal keeps the face's own
  const crisp = src => {
    const g = src.toNonIndexed(), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (let k = i; k < i + 9; k += 3) if (Math.abs(z) > .97 || n[k] * x + n[k + 1] * y + n[k + 2] * z < .87) { n[k] = x; n[k + 1] = y; n[k + 2] = z; }
    }
    src.dispose(); return g;
  };
  function addReal(g, { pos, rgb, index }) {
    const m = new THREE.Mesh(crisp(scanned(pos, rgb, index)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .2, transparent: true })); m.geometry.computeBoundingBox();
    const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()); m.userData = { gear: g, c, base: new THREE.Color('#fff') }; m.userData.low = c.y - m.geometry.boundingBox.min.y; place(m); real[g] = m; realGroup.add(m);
  }

  // e runs 0 fragment, 1 real gears, 2 model laid over them, 3 rebuilt, 4 working; -1 shows the real gears alone
  const late = [...LOST, 'o1'], home = {}, ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const fadeTo = (m, o) => { m.visible = o > .004; const s = o < .996; if (m.material.transparent !== s) { m.material.transparent = s; m.material.needsUpdate = true; } m.material.opacity = o; m.material.depthWrite = o > .3; };
  function story(e) {
    const s = e - 1, alone = e < 0, gone = ease((s - 1.05) / .6), ghosted = ease(e / .8), body0 = alone ? 0 : (1 - .86 * ghosted) * (1 - gone), show = ease((s - .1) / .7) * .5 + ease((s - 1.1) / .5) * .5;
    lump.visible = body0 > .004; skin.opacity = body0; ghost.visible = e > .001 && e < .5; skin.depthWrite = e < .5;
    realGroup.visible = alone || (e > .02 && gone < 1); for (const g in real) fadeTo(real[g], alone ? 1 : 1 - gone);
    for (const g in gears) fadeTo(gears[g], alone ? 0 : show);
    late.forEach((g, j) => { const k = alone ? 0 : ease((s - 1.1 - j * .07) / .4), m = gears[g], [x, y] = AXES[g[0]], a = Math.PI * (.12 + .76 * j / (late.length - 1)); fadeTo(m, k > 0 ? 1 : 0); m.position.x = x + Math.cos(a) * 190 * (1 - k); m.position.y = y + Math.sin(a) * 190 * (1 - k); });
    for (const o of arbors) { const { a, b, axis } = o.userData, far = typeof a === 'string' || typeof b === 'string'; o.visible = s > 1.5 && (!(far || axis === 'p' || axis === 'b') || s > 1.9); }
    table.visible = !alone && show > 0; table.children.forEach(c => { if (!c.userData.gear) c.visible = s > 1.5; });
    const h = ease((s - 1.5) / .45); spin.children.forEach(c => { if (c !== gears.a1 && c !== grab) c.visible = h > 0; }); crank.position.x = radius('b1') + .9; handle.position.z = 120 * (1 - h);
    const c = ease((s - 2.05) / .85); front.visible = back.visible = wood.visible = c > 0; front.position.z = home.f + 260 * (1 - c); back.position.z = home.b - 260 * (1 - c); wood.position.y = -420 * (1 - c);
  }

  let spread = 1;
  const Z = L => -L * STEP * spread;
  function explode(x) {
    spread = x; const f = 31 + (x - 1) * 9, bk = Z(8) - 6 - (x - 1) * 4;
    for (const o of layers) if (!o.userData.fixed) o.position.z = Z(o.userData.layer);
    gears.k1.position.z = Z(6); gears.k2.position.z = Z(5);
    const span = (o, a, b) => { o.scale.y = Math.abs(b - a); o.position.z = (a + b) / 2; };
    span(pin, Z(6), Z(5) + 1.6); span(kPost, Z(4), Z(6) - 1);
    const at = v => v === 'pointer' ? f + 3 : v === 'tip' ? f + 7 : v === 'back' ? bk - 2 : Z(v);
    for (const a of arbors) span(a, at(a.userData.a), at(a.userData.b));
    for (const g in real) place(real[g]);
    home.f = f; home.b = bk; front.position.z = f; back.position.z = bk;
  }
  function pose(t, egyptTurn) {
    const s = shafts(t, START);
    for (const g in gears) {
      if (g === 'a1') continue; let a = ang(g, s);
      if (g[0] === 'k') a = s[g] + kDir;
      gears[g].rotation.z = a + off[g];
    }
    table.rotation.z = s.e3; spin.rotation.z = s.a; gears.a1.rotation.z = off.a1;
    const pa = s.k1 + kDir; pin.position.x = KR + PIN_RADIUS * Math.cos(pa); pin.position.y = -ko + PIN_RADIUS * Math.sin(pa);
    sun.rotation.z = s.b; moon.rotation.z = s.moon;
    ball.rotation.y = (s.b - s.moon) - Math.PI;       // the lit half faces us when Moon and Sun are opposite
    days.rotation.z = s.b + egyptTurn * TAU;
    P.metonic.rotation.z = Math.PI - s.n; P.saros.rotation.z = Math.PI - s.g;
    P.games.rotation.z = -s.o; P.callippic.rotation.z = -s.q; P.exeligmos.rotation.z = -s.i;
    for (const [k, sh] of [['metonic', 'n'], ['saros', 'g']]) { const S = SPIRAL[k], u = ((s[sh] / TAU) % S.turns + S.turns) % S.turns; bead[k].position.y = spiralR(S, u) + S.pitch / 2; }
  }
  return { root, gears, crank, spin, grab, front, back, wood, table, explode, pose, pin, story, refine, real, addReal };
}
