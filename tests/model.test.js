import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../site/model.js'; import * as K from '../site/sky.js'; import { START, EPOCH, CALENDAR, ECLIPSES } from '../site/start.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);
const per = k => Math.abs(1 / M.RATE[k]);
test('periods match the published ones', () => {
  near(per('moon'), 27.321, .001, 'moon'); near(per('n'), 1387.9, .1, 'metonic'); near(per('o') / M.YEAR, 4, 1e-9, 'games');
  near(per('q'), 27758, 1, 'callippic'); near(per('e3') / M.YEAR, 8.8826, .0001, 'apse'); near(per('g'), 1646.3, .1, 'saros');
  near(per('i'), 19756, 1, 'exeligmos'); near(per('a'), 78, 1, 'crank'); near(per('k'), 27.5545, .003, 'anomalistic');
});
test('directions: only the games pointer goes backwards', () => {
  assert.ok(M.RATE.b < 0 && M.RATE.moon < 0); for (const k of ['n', 'q', 'g', 'i']) assert.ok(M.RATE[k] > 0, k); assert.ok(M.RATE.o < 0);
});
test('pin and slot swings about 6.5 degrees', () => {
  let x = 0; for (let a = 0; a < 7; a += .001) x = Math.max(x, Math.abs(M.slot(a) - a)); near(x * 57.29578, 6.5, .1, 'swing'); });
test('meshing gears sit exactly one tooth-depth apart and nothing collides', () => {
  const A = M.AXES, ax = g => A[g[0]], P = 'b2c1 c2d1 d2e2 e1b3 b2l1 l2m1 m3e3 m2n1 n2o1 n3p1 p2q1 e4f1 f2g1 g2h1 h2i1'.split(' ');
  for (const s of P) { const [x, y] = [s.slice(0, 2), s.slice(2)]; near(Math.hypot(ax(x)[0] - ax(y)[0], ax(x)[1] - ax(y)[1]), M.radius(x) + M.radius(y), .01, s); assert.equal(M.LAYER[x], M.LAYER[y], s); }
  const G = Object.keys(M.LAYER).filter(g => g[0] !== 'k'), bad = [], span = {};
  for (const g of G) (span[g[0]] ??= []).push(M.LAYER[g]);
  for (const x of G) for (const y of G) if (x < y && x[0] !== y[0] && M.LAYER[x] === M.LAYER[y] && !P.includes(x + y) && !P.includes(y + x)) {
    const g = Math.hypot(ax(x)[0] - ax(y)[0], ax(x)[1] - ax(y)[1]) - M.radius(x) - M.radius(y); if (g < .6) bad.push(`${x}/${y} ${g.toFixed(1)}`); }
  for (const x of G) for (const a in span) if (a !== x[0] && Math.min(...span[a]) < M.LAYER[x] && Math.max(...span[a]) > M.LAYER[x]) {
    const g = Math.hypot(ax(x)[0] - A[a][0], ax(x)[1] - A[a][1]) - M.radius(x) - 1.5; if (g < 0) bad.push(`${x} cut by shaft ${a} ${g.toFixed(1)}`); }
  assert.deepEqual(bad, []);
});
test('sky: known positions', () => {
  near(K.toJD(2000, 1, 1.5), 2451545, 0, 'J2000'); near(K.toJD(-584, 5, 28.63), 1507900.13, .001, 'Thales');
  const f = K.fromJD(K.toJD(-204, 4, 28.5)); assert.deepEqual([f.y, f.m, f.d], [-204, 4, 28]);
  near(K.sky(2448724.5).moon, 133.16, .1, 'Meeus 47.a');               // 12 Apr 1992
  const e = K.fromJD(K.phaseTime(K.toJD(2026, 8, 12.7), 0)); assert.equal(e.d, 12); near(e.h, 17.6, .3, 'Aug 2026 eclipse');
});
test('start and accuracy', () => {
  const a = K.fromJD(EPOCH), b = K.fromJD(CALENDAR); console.log(a, b); assert.equal(a.m, 4); assert.equal(b.m, 8);
  const r = M.readings(CALENDAR - EPOCH, START); near((r.metonic + 1) % 235, 1, .01, 'calendar'); near((r.games + 1) % 4, 1, .01, 'games');
  let mx = 0, mean = 0, n = 0; for (let t = 0; t < 6585; t += 1.3) { const e = ((M.readings(t, START).moon - K.sky(EPOCH + t).moon + 540) % 360) - 180; mx = Math.max(mx, Math.abs(e)); mean += Math.abs(e); n++; }
  console.log('moon error over a Saros: max', mx, 'mean', mean / n); assert.ok(mx < 6);
  let u = 0; for (let t = 0; t < 6585; t += 1.3) u = Math.max(u, Math.abs(((M.readings(t, { ...START, anomaly: START.anomaly + Math.PI }).moon - K.sky(EPOCH + t).moon + 540) % 360) - 180)); console.log('wrong-way anomaly max', u); assert.ok(u > mx);
  console.log('eclipses', ECLIPSES.filter(e => e.solar).length, ECLIPSES.filter(e => e.lunar).length, ECLIPSES.filter(e => e.solar || e.lunar).length);
});
test('axles sit where the scan shows them', () => { const out = {}; for (const k in M.MEASURED) out[k] = +Math.hypot(M.AXES[k][0] - M.MEASURED[k][0], M.AXES[k][1] - M.MEASURED[k][1]).toFixed(2); console.log('mm off', out); for (const k of 'cdel') assert.ok(out[k] < 1.5, k); assert.ok(out.f < 6); });
