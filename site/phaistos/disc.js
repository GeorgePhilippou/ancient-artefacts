import * as THREE from '../vendor/three.module.js';
import { TURN, GROUPS, glyph } from './text.js';
// The two faces: where each sign sits, and the clay with its stamped relief. Radii are fractions of the edge.
const T = 1536, C = T / 2, FULL = T * .485, BAND = [[0, 1], [1, .77], [2, .62], [3, .40], [3.95, .10]];
const lerp = (P, u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][0] || i === P.length - 1) { const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * Math.min(1.1, (u - a) / (b - a)); } };
const outer = d => d < 360 ? 1 : lerp(BAND.slice(1), d / 360), inner = d => lerp(BAND.slice(1), d / 360 + 1);
const START = { A: -4, B: 176 };              // where the starting line lies when the disc stands as in the museum photographs
export const SIGNS = [];                       // { side, group, n, x, y, size, turn } in reading order
export const LAST = {};
for (const s of ['A', 'B']) {
  const G = GROUPS[s], D = TURN[s];
  G.forEach((g, k) => {
    const a = D[k], end = k + 1 < D.length ? D[k + 1] : a + (s === 'A' ? 190 : 200), n = g.signs.length, core = k === G.length - 1;
    g.signs.forEach((id, i) => {
      const d = a + (end - a) * (i + .5) / n, ro = outer(d), ri = Math.max(0, inner(d)); let r = (ro + ri) / 2, size = Math.min((ro - ri) * .78, .2, Math.max(.115, (end - a) / n * Math.PI / 180 * r * 1.12));
      let t = (START[s] + d) * Math.PI / 180, x = r * Math.cos(t), y = r * Math.sin(t);
      if (core && s === 'A') { const p = [[-.02, -.2], [.13, -.08], [0, .02]][i]; [x, y] = p; t = Math.atan2(y, x); size = i === 2 ? .15 : .13; if (i === 2) t = Math.PI / 2; }
      if (core && s === 'B') { [x, y] = [[.06, .02], [-.03, .1]][i]; t = Math.PI * .6; size = .15; }
      SIGNS.push({ side: s, group: k, i, n: id, x, y, size, turn: t - Math.PI / 2 + (s === 'A' && k === 28 && id === 27 ? Math.PI : 0) });
    });
  });
  LAST[s] = SIGNS.filter(x => x.side === s).length;
}
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = T; return c; };
const blot = (g, n, tones, big) => { for (let i = 0; i < n; i++) { const x = rnd() * T, y = rnd() * T, r = big * (.3 + rnd()), t = g.createRadialGradient(x, y, 0, x, y, r), c = tones[i % tones.length]; t.addColorStop(0, `rgba(${c},.16)`); t.addColorStop(1, `rgba(${c},0)`); g.fillStyle = t; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
export const clay = (() => { const c = sheet(), g = c.getContext('2d'); g.fillStyle = '#86623f'; g.fillRect(0, 0, T, T); blot(g, 120, ['168,128,84', '84,54,32', '118,80,50'], 190); for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? 'rgba(96,62,32,.16)' : 'rgba(232,196,142,.16)'; g.fillRect(rnd() * T, rnd() * T, 1 + rnd() * 2, 1 + rnd() * 2); } return c; })();
export const wet = (() => { const c = sheet(), g = c.getContext('2d'); g.fillStyle = '#8b7f70'; g.fillRect(0, 0, T, T); blot(g, 120, ['160,148,130', '96,86,74'], 200); return c; })();
const at = (s, d, r) => { const t = (START[s] + d) * Math.PI / 180; return [C + r * FULL * Math.cos(t), C + r * FULL * Math.sin(t)]; };
export const font = { ready: false };
const put = (g, k, style, grow = 0) => {
  const px = k.size * FULL; g.save(); g.translate(C + k.x * FULL, C + k.y * FULL); g.rotate(k.turn); g.scale(-1, 1); g.fillStyle = g.strokeStyle = style; const ch = font.ready && glyph(k.n);
  if (ch) { g.font = `${px}px "Noto Sans Symbols 2"`; const m = g.measureText(ch), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, f = Math.min(px * .82 / w, px * .95 / h); g.scale(f, f); g.translate((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); if (grow) { g.lineWidth = grow / f; g.lineJoin = 'round'; g.strokeText(ch, 0, 0); } g.fillText(ch, 0, 0); }
  else { g.globalAlpha *= .5; g.beginPath(); g.ellipse(0, 0, px * .3, px * .36, .3, 0, 7); g.fill(); }
  g.restore();
};
/* one face. draw(count, fired, lit): how many signs are stamped, 0 to 1 how far fired, and the signs picked out */
export function face(s) {
  const mine = SIGNS.filter(k => k.side === s), G = GROUPS[s], D = TURN[s], skin = sheet(), bump = sheet(), map = new THREE.CanvasTexture(skin), rel = new THREE.CanvasTexture(bump); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = rel.anisotropy = 8; let was = -1;
  const ends = k => k + 1 < D.length ? D[k + 1] : D[k] + (s === 'A' ? 190 : 200);
  function lines(g, count, style, w) {          // the scratched spiral, the strokes between groups and the five dots
    if (!count) return; const last = mine[count - 1], G1 = mine.filter(k => k.group === last.group).length, upto = D[last.group] + (ends(last.group) - D[last.group]) * (last.i + 1) / G1; g.strokeStyle = g.fillStyle = style; g.lineWidth = w; g.lineCap = 'round';
    const stop = Math.min(upto + 360, 360 * 3.95) ; g.beginPath(); for (let d = 0; d <= upto && d + 360 <= stop + 360; d += 2) { const u = d + 360; if (u > 360 * 3.95) break; const [x, y] = at(s, d, inner(d) * (1 + .008 * Math.sin(d / 23))); g[d ? 'lineTo' : 'moveTo'](x, y); } g.stroke();
    for (let k = 0; k <= last.group; k++) { const d = D[k], [x, y] = at(s, d, Math.min(.985, outer(d + (k && d < 361 && d > 355 ? 5 : 0)))), [p, q] = at(s, d, Math.max(.1, inner(d))); g.beginPath(); g.moveTo(x, y); g.lineTo(p, q); g.stroke(); }
    for (let i = 0; i < 5; i++) { const [x, y] = at(s, 0, .955 - i * .038); g.beginPath(); g.arc(x, y, w * 1.25, 0, 7); g.fill(); }
    mine.slice(0, count).forEach((k, i) => { if (G[k.group].stroke && k.i === G[k.group].signs.length - 1) { const L = k.size * FULL * .28; g.save(); g.translate(C + k.x * FULL, C + k.y * FULL); g.rotate(k.turn); g.beginPath(); g.moveTo(-L * .2, k.size * FULL * .42); g.lineTo(-L, k.size * FULL * .66); g.stroke(); g.restore(); } });
  }
  function draw(count, fired, lit) {
    const g = skin.getContext('2d'); g.globalAlpha = 1; g.drawImage(wet, 0, 0); if (fired) { g.globalAlpha = fired; g.drawImage(clay, 0, 0); g.globalAlpha = 1; }
    g.globalAlpha = .5; lines(g, count, '#3c2512', 6); g.globalAlpha = .3; for (let i = 0; i < count; i++) put(g, mine[i], '#2c1a0c', 9); g.globalAlpha = .3; for (let i = 0; i < count; i++) put(g, mine[i], fired > .5 ? '#cfa673' : '#c9bfae'); g.globalAlpha = 1;
    if (lit) { g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(0, 0, T, T); for (const k of mine) if (lit.has(k)) { put(g, k, '#000', 14); put(g, k, '#fff', 1.5); } }
    map.needsUpdate = true;
    if (count !== was) { was = count; const b = bump.getContext('2d'); b.fillStyle = '#808080'; b.fillRect(0, 0, T, T); b.filter = 'none'; for (let i = 0; i < count; i++) put(b, mine[i], '#5a5a5a', 12); lines(b, count, '#3a3a3a', 6); for (let i = 0; i < count; i++) put(b, mine[i], '#b4b4b4', 2); rel.needsUpdate = true; }
  }
  return { map, rel, draw, mine, fresh: () => { was = -1; } };
}
/* the disc itself: 15.8 to 16.5 cm across, about 2 cm thick, side A slightly hollow and side B slightly domed */
export function build(a, b) {
  const N = 180, M = 44, R = t => 80.7 + 1.7 * Math.sin(t * 2 + .6) + .5 * Math.sin(t * 5 + 2) + .25 * Math.sin(t * 11), disc = new THREE.Group();
  const cap = (f, sign) => { const pos = [], uv = [], idx = []; for (let j = 0; j <= M; j++) { const q = j / M; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, r = R(t) * q * .985, h = 9.6 + (sign > 0 ? -1.1 : 1) * (1 - q * q) - 1.5 * Math.pow(Math.max(0, (q - .9) / .1), 2); pos.push(r * Math.cos(t), r * Math.sin(t), sign * h); const x = q * Math.cos(t) * sign; uv.push(.5 + x * .485 * .995, .5 + q * Math.sin(t) * .485 * .995); if (j && i) { const p = j * (N + 1) + i, o = p - N - 1; if (sign > 0) idx.push(o - 1, p - 1, p, o - 1, p, o); else idx.push(o - 1, p, p - 1, o - 1, o, p); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: f.map, bumpMap: f.rel, bumpScale: 5, roughness: .72, metalness: 0 })); disc.add(m); return m; };
  cap(a, 1); cap(b, -1);
  const pos = [], idx = [], K = 14; for (let j = 0; j <= K; j++) { const p = (j / K - .5) * Math.PI; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, r = R(t) * .985 + 1.9 * Math.cos(p) + .12 * Math.sin(t * 37 + j); pos.push(r * Math.cos(t), r * Math.sin(t), 8.1 * Math.sin(p)); if (j && i) { const c = j * (N + 1) + i, o = c - N - 1; idx.push(o - 1, o, c, o - 1, c, c - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const rim = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#86623f', roughness: .8 })); disc.add(rim); disc.userData.rim = rim; return disc;
}
