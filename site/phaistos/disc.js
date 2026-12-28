import * as THREE from '../vendor/three.module.js';
import { GROUPS } from './text.js';
import { TRACE } from './trace.js';
// The two faces, from D. Herdemerten's tracing of the real disc (see tools/phaistos_trace.py). Places are fractions of the mean radius, y downwards.
const T = 1536, C = T / 2, FULL = T * .485;
export const SIGNS = [], LAST = {};            // { side, group, i, n, x, y, size } in reading order
for (const s of ['A', 'B']) { let q = 0; GROUPS[s].forEach((g, group) => g.signs.forEach((n, i) => { const [x, y, size] = TRACE[s].at[q++]; SIGNS.push({ side: s, group, i, n, x, y, size }); })); LAST[s] = q; if (q !== TRACE[s].at.length) throw Error('sign count'); }
const edge = (s, t) => { const L = TRACE[s].rim, u = ((-t / (2 * Math.PI)) % 1 + 1) % 1 * L.length, i = Math.floor(u); return L[i % L.length] + (L[(i + 1) % L.length] - L[i % L.length]) * (u - i); };   // the true outline
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = T; return c; };
const blot = (g, n, tones, big) => { for (let i = 0; i < n; i++) { const x = rnd() * T, y = rnd() * T, r = big * (.3 + rnd()), t = g.createRadialGradient(x, y, 0, x, y, r), c = tones[i % tones.length]; t.addColorStop(0, `rgba(${c},.16)`); t.addColorStop(1, `rgba(${c},0)`); g.fillStyle = t; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
export const clay = (() => { const c = sheet(), g = c.getContext('2d'); g.fillStyle = '#86623f'; g.fillRect(0, 0, T, T); blot(g, 120, ['168,128,84', '84,54,32', '118,80,50'], 190); for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? 'rgba(96,62,32,.16)' : 'rgba(232,196,142,.16)'; g.fillRect(rnd() * T, rnd() * T, 1 + rnd() * 2, 1 + rnd() * 2); } return c; })();
export const wet = (() => { const c = sheet(), g = c.getContext('2d'); g.fillStyle = '#8b7f70'; g.fillRect(0, 0, T, T); blot(g, 120, ['160,148,130', '96,86,74'], 200); return c; })();
/* the maps: red = sign, green 255 = its drawn lines, green 128 = worn clay, blue = scratched line and when it shows */
const read = async s => { const im = new Image(); im.src = new URL(`./map-${s.toLowerCase()}.png`, import.meta.url).href; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
const blur = (a, w, h, r) => { for (let pass = 0; pass < 2; pass++) { const b = new Float32Array(a.length), n = 2 * r + 1; for (let y = 0; y < h; y++) { let t = 0; for (let x = -r; x < w; x++) { t += x + r < w ? a[y * w + x + r] : 0; if (x > r) t -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = t / n; } } a = new Float32Array(b.length); for (let x = 0; x < w; x++) { let t = 0; for (let y = -r; y < h; y++) { t += y + r < h ? b[(y + r) * w + x] : 0; if (y > r) t -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = t / n; } } } return a; };
/* one face. draw(count, fired, lit): how many signs are stamped, 0 to 1 how far fired, and the signs picked out */
export async function face(s) {
  const m = await read(s), w = m.width, h = m.height, N = w * h, d = m.data, id = new Uint8Array(N), ink = new Uint8Array(N), when = new Uint8Array(N), mine = SIGNS.filter(k => k.side === s), k = FULL / TRACE[s].r, [cx, cy] = TRACE[s].c;
  const body = new Float32Array(N), cut = new Float32Array(N), line = new Float32Array(N), worn = new Float32Array(N);
  for (let i = 0; i < N; i++) { id[i] = d[i * 4]; const g = d[i * 4 + 1], b = d[i * 4 + 2]; body[i] = id[i] ? 1 : 0; if (g > 200) { cut[i] = 1; ink[i] = 1; } else if (g > 60) worn[i] = 1; if (b) line[i] = 1; when[i] = id[i] || b; }
  for (let pass = 0; pass < 14; pass++) { const p = when.slice(); for (let i = w; i < N - w; i++) if (!p[i]) when[i] = p[i - 1] || p[i + 1] || p[i - w] || p[i + w]; }          // the dent around a stamp shows with its sign
  const soft = blur(body, w, h, 2), wide = blur(body, w, h, 6), fine = blur(cut, w, h, 1), score = blur(line, w, h, 1), rough = blur(worn, w, h, 5);
  const skin = sheet(), bump = sheet(), map = new THREE.CanvasTexture(skin), rel = new THREE.CanvasTexture(bump); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = rel.anisotropy = 8;
  const px = new ImageData(w, h), o = px.data, layer = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); }, L = [layer(), layer(), layer()],   // one each: WebKit copies late, so a shared canvas tears
     noise = new Float32Array(N); for (let i = 0; i < N; i++) noise[i] = rnd() - .5; const grit = blur(noise, w, h, 2);
  const stamp = (g, n) => { L[n].putImageData(px, 0, 0); g.drawImage(L[n].canvas, C - cx * k, C - cy * k, w * k, h * k); }; let was = '';
  function draw(count, fired, lit) {
    const g = skin.getContext('2d'); g.globalAlpha = 1; g.drawImage(wet, 0, 0); if (fired) { g.globalAlpha = fired; g.drawImage(clay, 0, 0); g.globalAlpha = 1; }
    for (let i = 0, j = 0; i < N; i++, j += 4) {                  // dark in the cuts and dents, paler on the raised pictures, greyer where the clay is worn
      const on = when[i] && when[i] <= count, dark = on ? Math.min(.8, .95 * score[i] + .62 * fine[i] + .5 * Math.max(0, wide[i] - soft[i])) : 0, pale = on ? .2 * soft[i] : 0, bad = fired * Math.min(1, rough[i] * 2.2) * .34;
      if (dark > pale && dark > bad) { o[j] = 38; o[j + 1] = 22; o[j + 2] = 11; o[j + 3] = dark * 255; } else if (bad > pale) { o[j] = 196; o[j + 1] = 168; o[j + 2] = 132; o[j + 3] = bad * (190 + 900 * grit[i]); } else { o[j] = 226; o[j + 1] = 188; o[j + 2] = 136; o[j + 3] = pale * 255; }
    }
    stamp(g, 0);
    if (lit) { g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(0, 0, T, T); const is = new Uint8Array(256); mine.forEach((q, i) => { if (lit.has(q)) is[i + 1] = 1; }); for (let i = 0, j = 0; i < N; i++, j += 4) { const a = is[id[i]], c = ink[i] ? 0 : 255; o[j] = o[j + 1] = o[j + 2] = c; o[j + 3] = a ? 255 : 0; } stamp(g, 1); }
    map.needsUpdate = true; const key = count + (fired > .5 ? 'f' : ''); if (key === was) return; was = key;
    const b = bump.getContext('2d'); b.fillStyle = '#808080'; b.fillRect(0, 0, T, T);
    for (let i = 0, j = 0; i < N; i++, j += 4) { const on = when[i] && when[i] <= count, v = 128 + (on ? 82 * soft[i] - 62 * wide[i] - 58 * fine[i] - 96 * score[i] : 0) + (fired > .5 ? Math.min(1, rough[i] * 2) * (-16 + 300 * grit[i]) : 0); o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255; }
    stamp(b, 2); rel.needsUpdate = true;
  }
  const pick = (x, y) => { let best = null, near = .05; const X = Math.round(cx + x * TRACE[s].r), Y = Math.round(cy + y * TRACE[s].r), hit = id[Y * w + X]; if (hit) return mine[hit - 1]; for (const q of mine) { const e = Math.hypot(q.x - x, q.y - y) - q.size * .5; if (e < near) { near = e; best = q; } } return best; };
  return { map, rel, draw, mine, pick };
}
/* the disc itself: 15.8 to 16.5 cm across, about 2 cm thick, side A slightly hollow and side B slightly domed */
export function build(a, b) {
  const N = 180, M = 44, R = t => 80.7 * edge('A', t), disc = new THREE.Group();
  const cap = (f, sign) => { const pos = [], uv = [], idx = []; for (let j = 0; j <= M; j++) { const q = j / M; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, r = R(t) * q * .985, h = 9.6 + (sign > 0 ? -1.1 : 1) * (1 - q * q) - 1.5 * Math.pow(Math.max(0, (q - .9) / .1), 2); pos.push(r * Math.cos(t), r * Math.sin(t), sign * h); const u = sign > 0 ? t : Math.PI - t, e = q * .485 * .995 * edge(sign > 0 ? 'A' : 'B', u); uv.push(.5 + e * Math.cos(u), .5 + e * Math.sin(u)); if (j && i) { const p = j * (N + 1) + i, o = p - N - 1; if (sign > 0) idx.push(o - 1, p - 1, p, o - 1, p, o); else idx.push(o - 1, p, p - 1, o - 1, o, p); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: f.map, bumpMap: f.rel, bumpScale: 5, roughness: .72, metalness: 0 })); disc.add(m); return m; };
  cap(a, 1); cap(b, -1);
  const pos = [], idx = [], K = 14; for (let j = 0; j <= K; j++) { const p = (j / K - .5) * Math.PI; for (let i = 0; i <= N; i++) { const t = i / N * 2 * Math.PI, r = R(t) * .985 + 1.9 * Math.cos(p) + .12 * Math.cos(p) * Math.sin(t * 37 + j); pos.push(r * Math.cos(t), r * Math.sin(t), 8.1 * Math.sin(p)); if (j && i) { const c = j * (N + 1) + i, o = c - N - 1; idx.push(o - 1, o, c, o - 1, c, c - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const rim = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#86623f', roughness: .8 })); disc.add(rim); disc.userData.rim = rim; return disc;
}
