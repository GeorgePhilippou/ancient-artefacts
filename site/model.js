// The gear trains. Angles are radians, anticlockwise positive, seen from the FRONT.
// Lengths are millimetres. t is days since EPOCH.
export const YEAR = 365.2422, TAU = Math.PI * 2;
export const PIN_OFFSET = 1.1, PIN_RADIUS = 9.6; // Freeth et al. 2006, Fig. 6

// Tooth counts: Freeth et al. 2006 and 2008. lost: not among the fragments, inferred from the dials.
export const TEETH = {
  a1: 48, b1: 223, b2: 64, b3: 32, c1: 38, c2: 48, d1: 24, d2: 127,
  e1: 32, e2: 32, e3: 223, e4: 188, e5: 50, e6: 50, k1: 50, k2: 50,
  f1: 53, f2: 30, g1: 54, g2: 20, h1: 60, h2: 15, i1: 60,
  l1: 38, l2: 53, m1: 96, m2: 15, m3: 27, n1: 53, n2: 57, n3: 15,
  o1: 60, p1: 60, p2: 12, q1: 60,
};
export const LOST = new Set(['m3', 'n1', 'n2', 'n3', 'p1', 'p2', 'q1']);

// Axle positions (mm from the main axle b, seen from the front) as measured on the CT scan of fragment A.
export const MEASURED = { c: [-3.6, -24.8], d: [-6.3, -40.4], e: [16.0, -8.6], l: [17.5, 18.8], f: [28.2, -70.2], m: [-4.2, 41.5] };
// Module (pitch diameter / teeth) of each wheel, chosen so meshing pairs fit those distances.
const S = 0.33, PAIRS = { a1b1: .583, b2c1: .496, c2d1: .441, d2e2: .489, b3e1: .568, l2m1: .47, m3e3: .464, m2n1: .47, e4f1: .48, f2g1: .52, g2h1: .47, h2i1: .47, n2o1: S, n3p1: .47, p2q1: .47, e5k1: .48, e6k2: .48 };
export const MODULE = { l1: .496 };
for (const p in PAIRS) MODULE[p.slice(0, 2)] = MODULE[p.slice(2)] = PAIRS[p];
export const radius = g => TEETH[g] * MODULE[g] / 2;
const r = radius, from = (p, d, deg) => [p[0] + d * Math.cos(deg * Math.PI / 180), p[1] + d * Math.sin(deg * Math.PI / 180)];
const towards = (p, d, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / L, p[1] + (q[1] - p[1]) * d / L]; };
// third corner of a triangle: distance da from A and db from B, on the left (+1) or right (-1) of A->B
const corner = (A, da, B, db, side) => {
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy);
  const x = (da * da - db * db + d * d) / (2 * d), h = Math.sqrt(da * da - x * x);
  return [A[0] + (dx * x - side * dy * h) / d, A[1] + (dy * x + side * dx * h) / d];
};
const b = [0, 0], e = towards(b, r('b3') + r('e1'), MEASURED.e);
const c = towards(b, r('b2') + r('c1'), MEASURED.c), d = corner(c, r('c2') + r('d1'), e, r('d2') + r('e2'), -1);
const l = towards(b, r('b2') + r('l1'), MEASURED.l), m = corner(l, r('l2') + r('m1'), e, r('m3') + r('e3'), -1);
const n = from(m, r('m2') + r('n1'), 78);
const f = towards(e, r('e4') + r('f1'), MEASURED.f), g = from(f, r('f2') + r('g1'), 211);
const o = [n[0] - r('n2') - r('o1'), n[1]];
const q = [n[0] + 19.3, n[1]];
const p = corner(n, r('n3') + r('p1'), q, r('p2') + r('q1'), 1);
const i = [g[0] - 19.3, g[1]];
const h = corner(g, r('g2') + r('h1'), i, r('h2') + r('i1'), -1);
export const AXES = { b, c, d, e, f, g, h, i, l, m, n, o, p, q };

// Layer (z = -layer * spacing), so higher numbers sit further back.
export const LAYER = {
  b1: 0, b2: 1, c1: 1, l1: 1, b3: 2, e1: 2, c2: 2, d1: 2, l2: 2, m1: 2, d2: 3, e2: 3,
  e3: 4, m3: 4, e4: 5, f1: 5, m2: 5, n1: 5, k2: 5, e6: 5, k1: 6, e5: 6,
  f2: 6, g1: 6, n2: 6, o1: 6, n3: 7, p1: 7, g2: 7, h1: 7, p2: 8, q1: 8, h2: 8, i1: 8,
};

const T = TEETH;
const Rb = -1 / YEAR;                         // turns per day; the Sun pointer goes clockwise
const Rl = -Rb * T.b2 / T.l1, Rm = -Rl * T.l2 / T.m1;
const Rc = -Rb * T.b2 / T.c1, Rd = -Rc * T.c2 / T.d1, Re2 = -Rd * T.d2 / T.e2;
const Re3 = -Rm * T.m3 / T.e3, Rn = -Rm * T.m2 / T.n1;
const Rf = -Re3 * T.e4 / T.f1, Rg = -Rf * T.f2 / T.g1, Rh = -Rg * T.g2 / T.h1, Ri = -Rh * T.h2 / T.i1;
const Ro = -Rn * T.n2 / T.o1, Rp = -Rn * T.n3 / T.p1, Rq = -Rp * T.p2 / T.q1;
export const RATE = {                         // mean turns per day
  a: Rb * T.b1 / T.a1, b: Rb, c: Rc, d: Rd, e2: Re2, e3: Re3, e1: Re2, moon: -Re2 * T.e1 / T.b3,
  l: Rl, m: Rm, n: Rn, o: Ro, p: Rp, q: Rq, f: Rf, g: Rg, h: Rh, i: Ri,
  k: -(Re2 - Re3),                            // relative to the turntable e3
};
export const DAYS_PER_CRANK = Math.abs(1 / RATE.a);

// The slot wheel k2 turns about a centre PIN_OFFSET away from k1's, so an even turn in gives an uneven turn out.
export const slot = a => a + Math.atan2(PIN_OFFSET * Math.sin(a), PIN_RADIUS - PIN_OFFSET * Math.cos(a));

// Every shaft angle at time t. start = {sun, moon, anomaly, metonic, saros} fixes the pointers at t = 0.
export function shafts(t, start) {
  const w = k => TAU * RATE[k] * t, s = {};
  for (const k of ['a', 'c', 'd', 'e2', 'e3', 'l', 'm', 'f', 'h', 'p']) s[k] = w(k);
  s.b = w('b') - start.sun;
  s.k1 = w('k') - start.anomaly;              // k1 and k2 ride on e3; angle from the line of centres
  s.k2 = slot(s.k1);
  s.e1 = s.e3 - s.k2;                         // e6 and e1 share a pipe
  s.moon = -(s.e1 - start.anomaly) - start.moon;
  const months = start.metonic, sm = start.saros;
  s.n = w('n') + TAU * months / 47; s.o = w('o') - TAU * months / 235 * 19 / 4; s.q = w('q') + TAU * months / 940;
  s.g = w('g') + TAU * sm * 4 / 223; s.i = w('i') + TAU * sm / 669;
  return s;
}
const mod = (x, k) => ((x % k) + k) % k;
export function readings(t, start) {
  const s = shafts(t, start), deg = 360 / TAU;
  const sun = mod(-s.b * deg, 360), moon = mod(-s.moon * deg, 360), turns = k => s[k] / TAU;
  return {
    sun, moon, phase: mod(moon - sun, 360),
    metonic: mod(turns('n') * 47, 235), saros: mod(turns('g') * 223 / 4, 223),
    callippic: mod(turns('q') * 4, 4), games: mod(-turns('o') * 4, 4), exeligmos: mod(turns('i') * 3, 3),
  };
}
export const TRAINS = {
  sun: { gears: ['a1', 'b1'], shaft: 'b' },
  moon: { gears: ['a1', 'b1', 'b2', 'c1', 'c2', 'd1', 'd2', 'e2', 'e5', 'k1', 'k2', 'e6', 'e1', 'b3'], extra: ['e3', 'm3', 'm1', 'l2', 'l1'], shaft: 'moon' },
  metonic: { gears: ['a1', 'b1', 'b2', 'l1', 'l2', 'm1', 'm2', 'n1'], shaft: 'n' },
  games: { gears: ['a1', 'b1', 'b2', 'l1', 'l2', 'm1', 'm2', 'n1', 'n2', 'o1'], shaft: 'o' },
  callippic: { gears: ['a1', 'b1', 'b2', 'l1', 'l2', 'm1', 'm2', 'n1', 'n3', 'p1', 'p2', 'q1'], shaft: 'q' },
  saros: { gears: ['a1', 'b1', 'b2', 'l1', 'l2', 'm1', 'm3', 'e3', 'e4', 'f1', 'f2', 'g1'], shaft: 'g' },
  exeligmos: { gears: ['a1', 'b1', 'b2', 'l1', 'l2', 'm1', 'm3', 'e3', 'e4', 'f1', 'f2', 'g1', 'g2', 'h1', 'h2', 'i1'], shaft: 'i' },
};
