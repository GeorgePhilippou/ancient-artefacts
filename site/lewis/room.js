import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { closer } from '../closer.js';
import { build, sharp, SQ } from './model.js';
import { PARTS } from './mesh.js';
import { PIECES } from './pieces.js';
import { reach, START, HOW } from './moves.js';
import { sides } from './sides.js';
const root = window.rooms.lewis, $ = id => root.querySelector('#' + id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z);
const canvas = $('c'), stage = $('stage'); let view = 'meet', at = -1, spin = 0, spinTo = 0, dirty = true, camTo = null, has3D = true, gl, kind = 'set', era = 'then', sq = null, hop = null;
const trouble = on => { $('no3d').hidden = !on; };
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { has3D = false; trouble(true); gl = { setPixelRatio() {}, setSize() {}, render() {} }; }
canvas.addEventListener('webglcontextlost', () => trouble(true)); canvas.addEventListener('webglcontextrestored', () => { trouble(false); dirty = true; }); $('retry').onclick = () => location.reload();
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 10, 9000), orbit = new OrbitControls(cam, canvas); orbit.enableDamping = !calm; orbit.dampingFactor = .12; orbit.enablePan = false; orbit.maxDistance = 5000; orbit.maxPolarAngle = 1.62; orbit.addEventListener('change', () => dirty = true);
const { group, board, solo, army, lone, mark, spot, tiles } = await build(); scene.add(group, board);
const look = closer({ canvas, stage, cam, orbit, scene, calm, min: 55, start: () => camTo = null, reset: () => frame() });

/* where the pieces stand: one row on a wide screen, two on a narrow one */
let tight = null;
function stand() {
  const t = cam.aspect < 2.1; if (t === tight) return; tight = t; const men = PIECES.filter(p => p.tall > 60), low = PIECES.filter(p => p.tall <= 60);
  men.forEach((p, i) => { const n = t ? 4 : 8, row = t ? i >> 2 : 0, k = i % n - (n - 1) / 2; solo[p.id].position.set(k * (t ? 74 : 68), 0, t ? (row ? 25 : -75) : -Math.abs(k) * 3); if (t && !row) solo[p.id].position.y = 62; solo[p.id].userData.yaw = p.id === 'knight' ? -.85 : -k * (t ? .1 : .05); });
  low.forEach((p, i) => { solo[p.id].position.set((i - 1) * 74, 0, t ? 100 : 85); solo[p.id].userData.yaw = 0; });
}
const step = new THREE.Mesh(new THREE.BoxGeometry(310, 62, 74), new THREE.MeshBasicMaterial({ color: '#8d8d8d' })); step.position.set(0, 31, -75); group.add(step);

/* the camera: close enough to fill the space, far enough to hold every point */
const VIEWS = { meet: ['Meet the pieces', 'lewis', 'mean'], board: ['On the board', 'lewis-board', 'mean'], sides: ['Side by side', 'lewis-sides', 'mean'], where: ['Where from?', 'lewis-where', 'mean'] }, flat = () => view === 'sides' || view === 'where', TABS = ['mean', 'scenes', 'story', 'notes'];
function frame(now) {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || flat()) return; stand(); const pane = $(view === 'board' ? 'play' : 'hint').offsetHeight, tan = Math.tan(cam.fov * Math.PI / 360), free = Math.max(110, h - pane - 12); if (pane) cam.setViewOffset(w, h, 0, pane / 2, w, h); else cam.clearViewOffset();
  let to, dir, P = []; const ring = (x, y, z, r) => { for (let i = 0; i < 12; i++) P.push(V(x + r * Math.cos(i * Math.PI / 6), y, z + r * Math.sin(i * Math.PI / 6))); };
  if (view === 'board') { const e = SQ * 4 + 16, tall = kind === 'set' ? 100 : 60; to = V(0, kind === 'set' ? 20 : 0, 0); dir = V(kind === 'set' ? .34 : 0, .82, 1); for (const x of [-e, e]) for (const z of [-e, e]) P.push(V(x, -12, z), V(x, tall, z * .9)); }
  else if (at >= 0) { const p = PIECES[at], s = solo[p.id].position, r = Math.hypot(PARTS[p.id].span[0], PARTS[p.id].span[2]) / 2; to = V(s.x, s.y + p.tall / 2, s.z); dir = V(0, p.kind ? .13 : 1, 1); ring(s.x, s.y, s.z, r); ring(s.x, s.y + p.tall, s.z, r * .7); }
  else { to = V(0, tight ? 68 : 45, 0); dir = V(0, tight ? .3 : .22, 1); for (const p of PIECES) { const s = solo[p.id].position, r = PARTS[p.id].span[0] / 2 + 4; for (const x of [-r, r]) P.push(V(s.x + x, s.y, s.z + 16), V(s.x + x, s.y + p.tall, s.z)); } }
  dir.normalize(); const right = V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right); let d = 0, lo = 9, hi = -9; const need = () => { d = 0; for (const p of P) { const q = p.clone().sub(to), z = q.dot(dir); d = Math.max(d, z + Math.abs(q.dot(right)) / tan / cam.aspect * 1.05, z + Math.abs(q.dot(up)) / tan * h / free * 1.05); } }; need();
  for (let i = 0; i < 6; i++) { lo = 9; hi = -9; for (const p of P) { const q = p.clone().sub(to), y = q.dot(up) / (d - q.dot(dir)); lo = Math.min(lo, y); hi = Math.max(hi, y); } to.addScaledVector(up, (lo + hi) / 2 * d); need(); }
  const pos = dir.multiplyScalar(d).add(to); look.home(pos, to); if (now || calm) { cam.position.copy(pos); orbit.target.copy(to); camTo = null; } else camTo = { pos, to }; dirty = true;
}
const showTab = k => { for (const x of TABS) { $('tab-' + x).setAttribute('aria-selected', x === k); $('p-' + x).hidden = x !== k; } root.querySelector('aside').scrollTop = 0; };
function show(i, now) {
  at = i; const p = PIECES[i]; $('cap').textContent = p ? p.see : 'Eleven pieces from the hoard, shown at their real sizes. Tap one to pick it up and turn it round.'; $('count').textContent = p ? `${i + 1} of ${PIECES.length}` : ''; $('all').hidden = $('prev').hidden = !p; $('next').textContent = p ? 'Next' : 'Start'; $('next').disabled = i === PIECES.length - 1; $('prev').disabled = i === 0;
  $('what').innerHTML = p ? `<h3>${p.t}</h3><p><b>What you see.</b> ${p.see}</p><p><b>What it may mean.</b> ${p.mean}</p><p class="note">${p.kind ? p.tall + ' mm tall.' : '53 mm across.'} British Museum 1831,1101.${p.bm}.${p.kind ? ` <button class="link" data-play="${p.kind}">See how it moved</button>` : ''}</p>` : '';
  root.querySelectorAll('#list button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i)); spin = spinTo = 0; $('flip').textContent = 'Show the back'; $('flip').hidden = !has3D || !p; if (p) { showTab('scenes'); if (has3D) sharp(solo[p.id]).then(ok => { if (ok) dirty = true; }); } frame(now);
}
const NAME = { king: 'king', queen: 'queen', bishop: 'bishop', knight: 'knight', rook: 'warder', pawn: 'pawn' }, n = (k, s) => `${k} ${k === 1 ? s : s + 's'}`;
function play(k, now) {
  const fresh = k !== undefined; if (fresh) { kind = k; sq = START[k]?.slice(); hop = null; } root.querySelectorAll('#kinds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === kind)); root.querySelectorAll('#eras button').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === era)); army.visible = kind === 'set'; for (const x in lone) lone[x].visible = x === kind; $('eras').hidden = kind === 'set';
  if (kind === 'set') { mark([]); $('rule').textContent = 'A full set, set out to play. One side is shown in red, because some pieces were still red in 1832. Choose a piece to see how it moved.'; }
  else { const a = reach(kind, 'then', ...sq), b = reach(kind, 'now', ...sq); if (!hop) lone[kind].position.copy(spot(...sq)); mark(era === 'then' ? a : b); $('rule').innerHTML = kind === 'pawn' && sq[1] === 7 ? 'At the far side, a pawn becomes a queen. Choose Pawn again to start over.' : `<b>${era === 'then' ? 'About 1200' : 'Today'}: ${n((era === 'then' ? a : b).length, 'square')}.</b> ${HOW[kind][era === 'then' ? 0 : 1]} ${a.length === b.length ? '' : era === 'then' ? `Today: ${b.length} from here. ` : `In 1200: ${a.length} from here. `}Tap a dot to move the ${NAME[kind]}.`; }
  if (fresh) frame(now); dirty = true;
}
function setView(v, now) {
  view = v; $('hint').hidden = v !== 'meet'; $('play').hidden = v !== 'board'; $('compare').hidden = v !== 'where'; $('sides').hidden = v !== 'sides'; if (v === 'sides' && !$('sides').firstChild) sides($('sides')); $('scale').hidden = v !== 'meet' || !has3D; root.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); showTab(VIEWS[v][2]);
  group.visible = v === 'meet'; board.visible = v === 'board'; $('flip').hidden = true; if (v === 'meet') show(at, now); if (v === 'board') play(kind, now);
}
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v[0]}</button>`).join('');
const go = v => { history.replaceState(null, '', '#' + VIEWS[v][1]); setView(v); };
$('views').onclick = e => { const v = e.target.dataset.v; if (!v) return; if (v === 'meet') at = -1; go(v); };
addEventListener('hashchange', () => { if (!root.isConnected) return; const v = Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)); if (v && v !== view) setView(v); });
$('tabs').onclick = e => { if (e.target.id) showTab(e.target.id.slice(4)); };
$('tabs').onkeydown = e => { const L = [...$('tabs').children], i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; b.focus(); showTab(b.id.slice(4)); } };
root.addEventListener('click', e => { const d = e.target.dataset; if (d.go) go(d.go); else if (d.play) { kind = d.play; go('board'); } else if (d.s) { at = +d.s; go('meet'); } });
$('list').innerHTML = `<ol class="scenes">${PIECES.map((p, i) => `<li><button data-i="${i}">${p.t}</button></li>`).join('')}</ol>`;
$('list').onclick = e => { const i = e.target.dataset.i; if (!i) return; at = +i; if (view === 'meet') show(at); else go('meet'); };
$('prev').onclick = () => at > 0 && show(at - 1); $('next').onclick = () => at < PIECES.length - 1 && show(at + 1); $('all').onclick = () => { show(-1); showTab('mean'); };
$('flip').onclick = () => { if (look.close) frame(); spinTo = spinTo ? 0 : Math.PI; $('flip').textContent = spinTo ? 'Show the front' : 'Show the back'; if (calm) spin = spinTo; dirty = true; };
$('kinds').onclick = e => { const k = e.target.dataset.k; if (k) play(k); }; $('eras').onclick = e => { const k = e.target.dataset.e; if (k) { era = k; play(); } };
{ let from = null; canvas.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; camTo = null; }); const ray = new THREE.Raycaster();       // tap a piece to pick it up, or a dot to move there
  canvas.addEventListener('pointerup', e => { if (look.pinched || !from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    if (view === 'meet' && at < 0) { const h = ray.intersectObjects(Object.values(solo), false)[0]; if (h) show(PIECES.findIndex(p => p.id === h.object.name)); }
    else if (view === 'board' && kind !== 'set' && !hop) { const h = ray.intersectObject(tiles)[0]; if (!h) return; const f = h.instanceId % 8, q = h.instanceId >> 3; if (!reach(kind, era, ...sq).some(([a, b]) => a === f && b === q)) return; hop = calm ? null : { a: spot(...sq), b: spot(f, q), k: 0 }; sq = [f, q]; play(); } }); }

/* loop */
let bar = '', prev = performance.now();
function draw() {
  for (const p of PIECES) { const m = solo[p.id]; m.visible = at < 0 || PIECES[at] === p; m.rotation.y = at < 0 ? m.userData.yaw ?? 0 : (p.id === 'knight' ? -.95 : 0) + spin; } step.visible = at < 0 && !!tight; gl.render(scene, cam);
  const px = stage.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.position.distanceTo(orbit.target))), mm = [200, 100, 50, 20, 10].find(m => m * px <= 170) ?? 10, k = mm + ' ' + Math.round(mm * px); $('scale').style.visibility = at < 0 && stage.clientWidth < 600 ? 'hidden' : ''; if (k !== bar) { bar = k; $('scale').firstElementChild.style.width = mm * px + 'px'; $('scale').lastElementChild.textContent = mm / 10 + ' cm'; }
}
function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(true); }
new ResizeObserver(size).observe(stage);
function tick(now) {
  requestAnimationFrame(tick); if (!root.isConnected) { prev = now; return; } const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (spin !== spinTo) { const d = spinTo - spin; spin = Math.abs(d) < .004 ? spinTo : spin + d * (1 - Math.exp(-dt * 6)); dirty = true; }
  if (hop) { hop.k = Math.min(1, hop.k + dt * 2.4); const m = lone[kind], k = hop.k * hop.k * (3 - 2 * hop.k); m.position.copy(hop.a).lerp(hop.b, k); m.position.y = Math.sin(k * Math.PI) * 45; if (hop.k === 1) hop = null; dirty = true; }
  if (camTo) { const k = 1 - Math.exp(-dt * 5); cam.position.lerp(camTo.pos, k); orbit.target.lerp(camTo.to, k); if (cam.position.distanceTo(camTo.pos) < .5) { cam.position.copy(camTo.pos); orbit.target.copy(camTo.to); camTo = null; } dirty = true; }
  look.tick(dt); orbit.update(); if (dirty && !flat()) { dirty = false; draw(); }
}
{ const v = Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)) ?? 'meet'; setView(v, true); size(); requestAnimationFrame(tick); }
if (new URLSearchParams(location.search).has('debug')) window.__l = { setView: v => { setView(v, true); draw(); }, show: i => { show(i, true); draw(); }, play: (k, e) => { era = e ?? era; play(k, true); draw(); }, solo, group, step, scene, cam, orbit, look, gl, draw, at: () => ({ at, kind, era, sq }), xy: (f, r) => { const p = spot(f, r).project(cam), b = canvas.getBoundingClientRect(); return [b.x + (p.x + 1) / 2 * b.width, b.y + (1 - p.y) / 2 * b.height]; } };
