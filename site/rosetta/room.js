import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { closer } from '../closer.js';
import { W, H, OUTLINE } from './shape.js';
import { SCRIPTS, EDGE, WORDS } from './text.js';
import { DECREE } from './decree.js';
import { GREEK_TEXT } from './greek.js';
import { crack } from './crack.js';

const root = window.rooms.rosetta, $ = id => root.querySelector('#' + id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const K = 1123 / 1579, FOOT = 1609, X = x => (x - 637) * K, Y = y => (FOOT - y) * K, DEEP = 284, TALL = 1490;   // picture pixels to mm, measured up from the foot
const LEFT = 16, RIGHT = 1258, SPLIT = 20, TOP = FOOT - TALL / K;
const canvas = $('c'), stage = $('stage');
let view = 'whole', era = 0, eraTo = null, chalk = false, part = null, zoom = null, dirty = true, camTo = null;

let has3D = true, gl; const trouble = on => { $('no3d').hidden = !on; };
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch { has3D = false; trouble(true); gl = { setPixelRatio() {}, setSize() {}, render() {}, capabilities: { getMaxAnisotropy: () => 1 } }; }
canvas.addEventListener('webglcontextlost', () => trouble(true)); canvas.addEventListener('webglcontextrestored', () => { trouble(false); dirty = true; });
$('retry').onclick = () => location.reload();
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 20, 20000), orbit = new OrbitControls(cam, canvas);
orbit.enableDamping = !calm; orbit.dampingFactor = .12; orbit.enablePan = false; orbit.maxDistance = 7000; orbit.addEventListener('change', () => dirty = true);
const key = new THREE.DirectionalLight('#fff4e2', 3.4); key.position.set(-1.1, 1.5, 1.6); const fill = new THREE.DirectionalLight('#dce9ff', 1.1); fill.position.set(1.6, .3, .8);
const rear = new THREE.DirectionalLight('#fff4e2', 2); rear.position.set(.6, .9, -1.4); scene.add(key, fill, rear, new THREE.AmbientLight('#ffffff', .95));

/* the lettering, once as white ink with see-through ground */
const ink = document.createElement('canvas'); ink.width = W; ink.height = H;
const picture = new Image(); picture.src = new URL('./ink.jpg', import.meta.url).href; await picture.decode();
{ const g = ink.getContext('2d', { willReadFrequently: true }); g.drawImage(picture, 0, 0, W, H); const d = g.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i + 3] = p[i]; p[i] = p[i + 1] = p[i + 2] = 255; } g.putImageData(d, 0, 0); }
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const speck = (g, w, h, n, tones) => { for (let i = 0; i < n; i++) { g.fillStyle = tones[i % tones.length]; const r = .5 + rnd() * rnd() * 2.6; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); g.fill(); } };
const Q = 1.5, face = document.createElement('canvas'), rock = document.createElement('canvas'); face.width = rock.width = W * Q; face.height = rock.height = H * Q;
{ const g = rock.getContext('2d'); g.fillStyle = '#4b4e51'; g.fillRect(0, 0, rock.width, rock.height); speck(g, rock.width, rock.height, 26000, ['#5d6164aa', '#3a3d40aa', '#6f7376aa', '#2e3134aa', '#75696688']);
  for (let i = 0; i < 70; i++) { const x = rnd() * rock.width, y = rnd() * rock.height, r = 90 + rnd() * 260, t = g.createRadialGradient(x, y, 0, x, y, r), c = i % 2 ? '110,114,116' : '30,33,36'; t.addColorStop(0, `rgba(${c},.2)`); t.addColorStop(1, `rgba(${c},0)`); g.fillStyle = t; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.scale(Q, Q); for (let i = 0; i < 2600; i++) { const u = rnd(), off = (rnd() + rnd() - 1) * (9 + 13 * Math.abs(Math.sin(u * 9))); g.fillStyle = `rgba(176,146,138,${.02 + rnd() * .09})`; g.beginPath(); g.ellipse(236 + u * 330 + off * .5 + Math.sin(u * 14) * 5, 345 - u * 215 + off, 2 + rnd() * 9, 1 + rnd() * 2.5, -.58, 0, 7); g.fill(); } }   // the pink vein
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); return t; };
const PARTS = DECREE.flatMap(([, list]) => list).map(([title, en, greek, dem, hier, note]) => ({ title, en, note, greek, dem, hier }));
function lines(p) { const out = []; for (const s in SCRIPTS) if (p[s]) for (let n = p[s][0]; n <= p[s][1]; n++) out.push([s, n]); return out; }
const letters = document.createElement('canvas'); letters.width = W; letters.height = H;
function paintFace() {
  const g = face.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(rock, 0, 0); if (chalk) { g.fillStyle = 'rgba(14,16,17,.86)'; g.fillRect(0, 0, face.width, face.height); }
  const l = letters.getContext('2d'); l.globalCompositeOperation = 'copy'; l.drawImage(ink, 0, 0); l.globalCompositeOperation = 'source-in'; l.fillStyle = chalk ? '#f3f5f2' : '#b9b6ac'; l.fillRect(0, 0, W, H);
  const lit = chalk && part ? lines(part) : []; g.globalAlpha = lit.length ? .34 : chalk ? 1 : .82; g.drawImage(letters, 0, 0, face.width, face.height); g.globalAlpha = 1;
  if (lit.length) {          // the rest dims, the matching lines stay bright between two rules
    g.save(); g.scale(Q, Q); const trace = ([s, n]) => { const [a, b] = EDGE[s](n), t = SCRIPTS[s].pitch / 2, N = 14, P = []; for (let i = 0; i <= N; i++) { const x = a + (b - a) * i / N; P.push([x, SCRIPTS[s].at(n, x)]); } P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y - t)); P.reverse().forEach(([x, y]) => g.lineTo(x, y + t)); g.closePath(); };
    g.beginPath(); lit.forEach(trace); g.fillStyle = '#5a5a5a'; g.fill(); g.clip(); g.drawImage(letters, 0, 0); g.restore();
  }
  if (faceMap) faceMap.needsUpdate = true; dirty = true;
}
let faceMap = null; paintFace(); faceMap = tex(face);

/* the stone: traced front, plain worked sides, rough back */
const stone = new THREE.Group(), stele = new THREE.Group(); scene.add(stone, stele);
const uvFront = geo => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / K + 637) / W, 1 - (FOOT - p.getY(i) / K) / H); return geo; };
const edge = OUTLINE.map(([x, y]) => new THREE.Vector2(X(x), Y(y))).reverse(), F = DEEP / 2;   // counter-clockwise, seen from the front
const front = new THREE.Mesh(uvFront(new THREE.ShapeGeometry(new THREE.Shape(edge))), new THREE.MeshStandardMaterial({ map: faceMap, bumpScale: -1.6, roughness: .62, metalness: .04 })); front.position.z = F; stone.add(front);
front.material.bumpMap = (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(ink, 0, 0); const t = new THREE.CanvasTexture(c); return t; })();
{
  const N = edge.length, mid = new THREE.Vector2(0, 560), rings = [[F, 1], [F - 7, 1.001], [F - 60, .997], [0, .994], [-F + 70, .994], [-F + 30, .992], [-F, .985]], pos = [], col = [], idx = [], rough = (x, y) => .6 * (21 + 9 * Math.sin(x / 61 + Math.sin(y / 83) * 2) + 8 * Math.sin(y / 47 + Math.sin(x / 71) * 2.2) + 4 * Math.sin(x / 19 + y / 27) * Math.sin(y / 23 - x / 31)), noise = (i, j) => { const s = Math.sin(i * 12.9 + j * 78.2) * 43758.5; return s - Math.floor(s) - .5; };
  rings.forEach(([z, k], j) => edge.forEach((p, i) => { const r = j ? 1 + noise(i, j) * (j > 1 ? .008 : .002) : 1; pos.push((p.x - mid.x) * k * r + mid.x, (p.y - mid.y) * k * r + mid.y, j === rings.length - 1 ? z + rough((p.x - mid.x) * k, (p.y - mid.y) * k) : z + (j > 1 ? noise(j, i) * 10 : 0)); const c = .085 + noise(i + 3, j) * .02; col.push(c, c * 1.02, c * 1.04); }));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
  const last = (rings.length - 1) * N, steps = 26; let prev = last;   // the back, drawn in towards the middle and left uneven. Hollows only, so the thickness never passes the published 28.4 cm
  for (let q = 1; q <= steps; q++) { const base = pos.length / 3, k = .985 * (1 - q / (steps + .4)); edge.forEach((p, i) => { pos.push((p.x - mid.x) * k + mid.x, (p.y - mid.y) * k + mid.y, -F + rough((p.x - mid.x) * k, (p.y - mid.y) * k)); const c = .092 - rough((p.x - mid.x) * k + 90, (p.y - mid.y) * k) * .0011; col.push(c, c, c * 1.03); }); for (let i = 0; i < N; i++) { const a = prev + i, b = prev + (i + 1) % N, c = base + i, d = base + (i + 1) % N; idx.push(a, c, b, b, c, d); } prev = base; }
  const centre = pos.length / 3; pos.push(mid.x, mid.y, -F + rough(0, 0)); col.push(.08, .08, .083); for (let i = 0; i < N; i++) idx.push(prev + i, centre, prev + (i + 1) % N);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  stone.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: .02 })));
}

/* the lost parts, in a paler stone so they are never mistaken for the real thing */
const GH = Math.ceil(FOOT - TOP) + 6, guess = document.createElement('canvas'); guess.width = W; guess.height = GH;
{
  const g = guess.getContext('2d'); g.fillStyle = '#b7bcbf'; g.fillRect(0, 0, W, GH); speck(g, W, GH, 5000, ['#aab0b3aa', '#c4c9cbaa']); g.translate(0, -TOP); g.fillStyle = '#7f888d';
  const dashes = (y, h, a, b, f) => { let x = a; while (x < b) { const w = h * (.7 + rnd() * 2.2) * f; g.fillRect(x, y - h / 2, Math.min(w, b - x), h); x += w + h * .5; } };
  for (let n = 14; n > -14; n--) dashes(52 + 29.55 * (n - 1), 15, 56, 1218, .8);
  for (let n = 1; n <= 32; n++) dashes(SCRIPTS.dem.at(n, 1100), 6, 56, 1226, 1.6); for (let n = 1; n <= 54; n++) dashes(SCRIPTS.greek.at(n, 900), 5, 56, 1226, 1.4);
  const cy = TOP + 62; g.strokeStyle = g.fillStyle = '#6d767b'; g.beginPath(); g.arc(637, cy, 19, 0, 7); g.fill(); g.lineWidth = 2.4;      // winged sun disc
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(637 + s * 24, cy - 10 + i * 6); g.quadraticCurveTo(637 + s * 160, cy - 24 + i * 9, 637 + s * (330 - i * 38), cy + 4 + i * 8); g.stroke(); }
}
const lost = tex(guess), parts = [];
const pt = (x, y) => new THREE.Vector2(X(x), Y(y));
const arch = [pt(LEFT, SPLIT), pt(RIGHT, SPLIT)]; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; arch.push(pt(637 + (RIGHT - LEFT) / 2 * Math.cos(a), TOP + 96 - 96 * Math.sin(a))); }
const body = new THREE.Shape([pt(LEFT, FOOT + 6), pt(RIGHT, FOOT + 6), pt(RIGHT, SPLIT), pt(LEFT, SPLIT)]); body.holes.push(new THREE.Path([...edge].reverse()));
for (const shape of [body, new THREE.Shape(arch)]) {
  const g = new THREE.Group(), side = new THREE.MeshStandardMaterial({ color: '#a9aeb1', roughness: .9, transparent: true }), top = new THREE.MeshStandardMaterial({ map: lost, roughness: .85, transparent: true });
  const block = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: DEEP - 2, bevelEnabled: false }), side); block.position.z = -F; const plate = new THREE.ShapeGeometry(shape), p = plate.attributes.position;
  for (let i = 0; i < p.count; i++) plate.attributes.uv.setXY(i, (p.getX(i) / K + 637) / W, 1 - (FOOT - p.getY(i) / K - TOP) / GH); const lid = new THREE.Mesh(plate, top); lid.position.z = F - 1; g.add(block, lid); stele.add(g); parts.push({ g, mats: [side, top] });
}

/* views */
const STAGES = [['Today', 'The stone as it is now: 112 cm tall, with its top and its lower right corner broken away.'], ['Corners filled', 'The sides and lower corner put back. Other copies of the decree give most of the lost words.'], ['Whole stele', 'About 149 cm tall, with 14 or 15 more lines of hieroglyphs. The rounded top and winged disc are guesses.']];
const VIEWS = { whole: ['Broken to whole', 'rosetta', 'mean'], read: ['Translation', 'rosetta-read', 'read'], sides: ['Side by side', 'rosetta-sides', 'mean'], compare: ['Compare scripts', 'rosetta-compare', 'mean'], code: ['Decode a name', 'rosetta-code', 'story'] };
const target = new THREE.Vector3();
const look = closer({ canvas, stage, cam, orbit, scene, calm, min: 110, start: () => camTo = null, reset: () => frame() });
const flat = () => view === 'code' || view === 'compare' || view === 'sides';
function frame(now) {
  const w0 = stage.clientWidth, h0 = stage.clientHeight; if (!w0 || !h0) return; const pane = flat() ? 0 : $(view === 'whole' ? 'story' : 'hint').offsetHeight, tan = Math.tan(cam.fov * Math.PI / 360), k = Math.min(1, Math.max(0, era - 1));
  stage.style.setProperty('--cap', pane + 'px'); if (pane) cam.setViewOffset(w0, h0, 0, pane / 2, w0, h0); else cam.clearViewOffset();
  let h = view === 'whole' ? 1123 + (TALL - 1123) * k : 1123, w = 885, dir = view === 'whole' ? [-.42, .13, 1] : [0, .02, 1]; if (view === 'whole') w = 1000; target.set(0, h / 2, 0);
  if (view === 'read' && zoom) { const [n, m] = part[zoom], S = SCRIPTS[zoom], [a, b] = EDGE[zoom](n), x = S.rtl ? b - 180 : a + 180; h = S.pitch * K * (m - n + 10); w = 230; target.set(X(x), Y(S.at((n + m) / 2 | 0, x)), F); }
  const d = Math.max(h / 2 / tan * h0 / Math.max(120, h0 - pane - 56), w / 2 / tan / cam.aspect * 1.06) + (zoom ? 0 : F), pos = new THREE.Vector3(...dir).normalize().multiplyScalar(d).add(target);
  look.home(pos, target); if (now || calm) { cam.position.copy(pos); orbit.target.copy(target); camTo = null; } else camTo = { pos, target: target.clone() }; dirty = true;
}
function setEra(s) {
  const was = Math.max(0, era - 1), now = Math.max(0, s - 1); era = s; const i = Math.round(s);
  parts.forEach(({ g, mats }, j) => { const k = Math.min(1, Math.max(0, s - j)), q = k * k * (3 - 2 * k); g.visible = q > .01; for (const m of mats) { m.opacity = q; m.depthWrite = q > .98; } g.position.y = j ? (1 - q) * 160 : 0; });
  $('era').value = s; $('era').setAttribute('aria-valuetext', STAGES[i][0]); if ($('say').dataset.i !== String(i)) { $('say').dataset.i = i; $('say').textContent = STAGES[i][1]; }
  root.querySelectorAll('#stops button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  if (view === 'whole' && was !== now) { const dy = (now - was) * (TALL - 1123) / 2, f = (1123 + (TALL - 1123) * now) / (1123 + (TALL - 1123) * was); look.grow(f, dy); for (const c of [{ pos: cam.position, target: orbit.target }, camTo].filter(Boolean)) { c.pos.sub(c.target).multiplyScalar(f); c.target.y += dy; c.pos.add(c.target); } }
  dirty = true;
}
const showTab = k => { for (const x of ['mean', 'read', 'story', 'notes']) { $('tab-' + x).setAttribute('aria-selected', x === k); $('p-' + x).hidden = x !== k; } root.querySelector('aside').scrollTop = 0; };
function setChalk(on) { if (chalk === on) return; chalk = on; $('chalk').setAttribute('aria-pressed', on); paintFace(); }
function setView(v, now) {
  view = v; zoom = null; eraTo = null; $('story').hidden = v !== 'whole'; $('hint').hidden = v !== 'read'; $('crack').hidden = v !== 'code'; $('compare').hidden = v !== 'compare'; $('sides').hidden = v !== 'sides'; $('chalk').hidden = flat() || !has3D; $('scale').hidden = flat() || !has3D;
  root.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); showTab(VIEWS[v][2]);
  stele.visible = v === 'whole'; if (v === 'read') setChalk(true); else if (v === 'whole') setChalk(false);
  if (v !== 'read') choose(null); if (v === 'compare') compare(word); tell(); frame(now);
}
const tell = () => { $('hint-text').textContent = zoom ? `Close up: ${SCRIPTS[zoom].name}.` : part ? `Bright lines: ${part.title.charAt(0).toLowerCase() + part.title.slice(1)}${part.hier ? '' : '. The hieroglyphs for this part are lost'}.` : 'Select a heading in the translation to find it on the stone.'; };
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v[0]}</button>`).join('');
$('views').onclick = e => { const v = e.target.dataset.v; if (v) { history.replaceState(null, '', '#' + VIEWS[v][1]); setView(v); } };
addEventListener('hashchange', () => { if (!root.isConnected) return; const v = Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)); if (v && v !== view) setView(v); });
$('stops').innerHTML = STAGES.map((x, i) => `<button data-i="${i}">${x[0]}</button>`).join('');
$('stops').onclick = e => { const i = e.target.dataset.i; if (i) { eraTo = +i; if (calm) { setEra(eraTo); eraTo = null; } dirty = true; } };
$('era').oninput = e => { eraTo = null; setEra(+e.target.value); };
$('chalk').onclick = () => setChalk(!chalk);
$('tabs').onclick = e => { if (e.target.id) showTab(e.target.id.slice(4)); };
$('tabs').onkeydown = e => { const L = [...$('tabs').children], i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; b.focus(); showTab(b.id.slice(4)); } };

/* the translation */
{ let i = 0; $('decree').innerHTML = DECREE.map(([title, list]) => `<h2>${title}</h2>` + list.map(() => { const p = PARTS[i]; return `<article><h3><button data-p="${i++}" aria-pressed="false">${p.title}</button></h3><p>${p.en}</p>${p.note ? `<p class="note">${p.note}</p>` : ''}</article>`; }).join('')).join(''); }
const span = ([a, b]) => a === b ? `line ${a}` : `lines ${a} to ${b}`;
$('decree').onclick = e => { const { p, z } = e.target.dataset; if (p) choose(part === PARTS[p] ? null : PARTS[p]); else if (z) { zoom = zoom === z ? null : z; $('decree').querySelectorAll('[data-z]').forEach(b => b.setAttribute('aria-pressed', b.dataset.z === zoom)); tell(); frame(); } };
function choose(p) {
  if (p === part && !zoom) return; part = p; zoom = null; $('decree').querySelector('.where')?.remove();
  $('decree').querySelectorAll('[data-p]').forEach(b => { const on = PARTS[b.dataset.p] === p; b.setAttribute('aria-pressed', on); if (on) b.parentNode.insertAdjacentHTML('afterend', `<div class="where">${Object.keys(SCRIPTS).map(s => p[s] ? has3D ? `<button data-z="${s}" aria-pressed="false">${SCRIPTS[s].name}, ${span(p[s])}</button>` : `<span>${SCRIPTS[s].name}, ${span(p[s])}</span>` : `<span>${SCRIPTS[s].name}: lost</span>`).join('')}</div>`); });
  if (p) { if (!chalk) { chalk = true; $('chalk').setAttribute('aria-pressed', true); } if (view !== 'read') { history.replaceState(null, '', '#rosetta-read'); const at = root.querySelector('aside').scrollTop; setView('read'); root.querySelector('aside').scrollTop = at; } }
  paintFace(); tell(); frame();
}
root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => $('views').querySelector(`[data-v=${b.dataset.go}]`).click());

/* the same words in three scripts */
let word = 'name';
$('compare').innerHTML = `<div class="in"><h2>The same words, three ways</h2><p>Hieroglyphs and Demotic are two ways of writing Egyptian. Greek is a different language. Choose some words to see how each version puts them.</p>
  <div id="words" role="group" aria-label="Words to compare">${WORDS.map(w => `<button data-w="${w.id}">${w.en}</button>`).join('')}</div><div class="cols"></div><p class="point" aria-live="polite"></p>
  <h2>One name, sound by sound</h2><p>The king’s name in the two scripts that a computer can type. Demotic is joined-up handwriting: it spells the name P, T, L, W, M, Y, A, S.</p>
  <div class="scroller"><table class="sounds"><tbody><tr><th>Sound</th>${['P', 'T', 'O', 'L', 'M', 'I', 'S'].map(x => `<td>${x}</td>`).join('')}</tr><tr><th>Hieroglyphs</th>${['𓊪', '𓏏', '𓍯', '𓃭', '𓐝', '𓇋𓇋', '𓋴'].map(x => `<td class="hg">${x}</td>`).join('')}</tr><tr><th>Greek</th>${['Π', 'Τ', 'Ο', 'Λ', 'ΕΜ', 'ΑΙ', 'ΟΣ'].map(x => `<td class="gk" lang="grc">${x}</td>`).join('')}</tr></tbody></table></div>
  <h2>How the scripts differ</h2>
  <div class="scroller"><table class="kinds"><thead><tr><th></th><th>Hieroglyphs</th><th>Demotic</th><th>Greek</th></tr></thead><tbody>
  ${[['Language', 'Egyptian, in an old and formal style', 'Egyptian, close to everyday speech', 'Greek'], ['Used for', 'Temples and the gods', 'Letters, contracts and records', 'The government'], ['Signs', 'Hundreds of pictures. Some are sounds, some whole words', 'Quick, joined strokes that grew out of hieroglyphs', 'An alphabet of 24 letters, vowels included'], ['Direction', 'Right to left here', 'Right to left', 'Left to right'], ['In use', 'From about 3200 BC to AD 394', 'From about 650 BC to AD 452', 'Still written today'], ['On the stone', '14 lines, all broken', '32 lines, the first 14 damaged', '54 lines, the last 27 broken']].map(r => `<tr><th>${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
$('words').onclick = e => { if (e.target.dataset.w) compare(e.target.dataset.w); };
function compare(id) {
  word = id; const w = WORDS.find(w => w.id === id), el = $('compare'); $('words').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === id));
  el.querySelector('.cols').innerHTML = Object.entries(SCRIPTS).map(([s, S]) => { const x = w[s]; return `<article><h3>${S.name}</h3>${x ? `<p class="note">${x.lines.length > 1 ? 'Lines' : 'Line'} ${x.lines.join(' and ')}, read ${S.rtl ? 'right to left' : 'left to right'}. ${x.box ? 'The words are in white.' : 'Slide to see it all. The exact words are not marked.'}</p><div class="scroll" tabindex="0" data-s="${s}" aria-label="${S.name}, cut from the stone"></div><p class="lit">“${x.lit}”</p>${x.gr ? `<p class="gk" lang="grc">${x.gr}</p>` : x.say ? `<p class="tr" lang="egy">${x.say}</p>` : ''}` : '<p class="note">Lost with the top of the stone.</p>'}</article>`; }).join('');
  el.querySelector('.point').textContent = w.note; el.querySelectorAll('.scroll').forEach(b => slice(b, b.dataset.s, w[b.dataset.s]));
}
// a strip cut from the picture, levelled, at reading size
function slice(box, s, { lines, box: b }) {
  const S = SCRIPTS[s], z = s === 'greek' && b ? Math.min(2.8, Math.max(1.6, (box.clientWidth - 20) / (b[1] - b[0]))) : s === 'dem' ? 2.2 : 1.7, tall = S.pitch * 1.3; let goal = null;
  for (const n of lines) {
    const [a, e] = EDGE[s](n), c = document.createElement('canvas'), x0 = a - 14, w = e - a + 28; c.width = w * z; c.height = tall * z; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    for (let x = 0; x < w; x += 4) g.drawImage(ink, x0 + x, S.at(n, x0 + x + 2) - tall / 2, 4, tall, x * z, 0, 4 * z + .5, c.height); if (b) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect((b[0] - x0) * z, 0, (b[1] - b[0]) * z, c.height); goal = b[0] - x0; } box.append(c);
  }
  requestAnimationFrame(() => { box.scrollLeft = goal !== null ? goal * z - Math.max(10, (box.clientWidth - (b[1] - b[0]) * z) / 2) : S.rtl ? 1e5 : 0; });
}
{ let i = 0; $('sides').innerHTML = `<div class="in"><h2>Side by side</h2><p>The whole decree, part by part: the Greek, then the same part in plain English. Words in [brackets] are broken off the stone and were restored by editors.<a href="#r3" class="ref">3</a> For the two Egyptian scripts, <button class="link" data-v="compare">compare chosen words</button> or <button class="link" data-v="read">find each part on the stone</button>.</p>` +
  DECREE.map(([title, list]) => `<h2>${title}</h2>` + list.map(() => { const p = PARTS[i]; return `<article class="pair"><h3>${p.title}<small>${span(p.greek)}</small></h3><p class="gk" lang="grc">${GREEK_TEXT[i++].replace(/\[(.*?)\]/g, '<i>[$1]</i>')}</p><p>${p.en}</p></article>`; }).join('')).join('') + '</div>'; $('sides').onclick = e => { const v = e.target.dataset.v; if (v) { history.replaceState(null, '', '#' + VIEWS[v][1]); setView(v); } }; }
const game = crack($('crack'));

/* loop */
let barKey = '', prev = performance.now();
function draw() {
  gl.render(scene, cam); const px = stage.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.position.distanceTo(orbit.target) - (zoom ? 0 : F * look.part()))), mm = [500, 200, 100, 50, 20, 10].find(m => m * px <= 170) ?? 10, k = mm + ' ' + Math.round(mm * px);
  if (k !== barKey) { barKey = k; $('scale').firstElementChild.style.width = mm * px + 'px'; $('scale').lastElementChild.textContent = mm / 10 + ' cm'; }
}
canvas.addEventListener('pointerdown', () => camTo = null);
function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(true); }
const ro = new ResizeObserver(size); ro.observe(stage);
function tick(now) {
  requestAnimationFrame(tick); if (!root.isConnected) { prev = now; return; } const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (eraTo !== null) { const d = eraTo - era, st = dt * .9; setEra(Math.abs(d) <= st ? eraTo : era + Math.sign(d) * st); if (era === eraTo) eraTo = null; }
  if (camTo) { const k = 1 - Math.exp(-dt * 5); cam.position.lerp(camTo.pos, k); orbit.target.lerp(camTo.target, k); if (cam.position.distanceTo(camTo.pos) < 1.5) camTo = null; dirty = true; }
  look.tick(dt); orbit.update(); if (dirty && !flat()) { dirty = false; draw(); }
}
$('stops').children[0] && setEra(0); setView(Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)) ?? 'whole', true); size(); requestAnimationFrame(tick);
if (new URLSearchParams(location.search).has('debug')) window.__r = { setView: v => { setView(v, true); draw(); }, setEra: s => { setEra(s); draw(); }, choose, setChalk, game, cam, orbit, look, draw, scene, stone, stele, PARTS };
