import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { closer } from '../closer.js';
import { build, onFace, LEAN, LONG, SLANT } from './box.js';
import { SCENES } from './scenes.js';
import { sides } from './sides.js';
const root = window.rooms.ur, $ = id => root.querySelector('#' + id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('c'), stage = $('stage'); let view = 'whole', era = 2, eraTo = null, dirty = true, camTo = null, spin = 0, spinTo = 0, side = 0, at = 0, has3D = true, gl;
const trouble = on => { $('no3d').hidden = !on; };
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { has3D = false; trouble(true); gl = { setPixelRatio() {}, setSize() {}, render() {} }; }
canvas.addEventListener('webglcontextlost', () => trouble(true)); canvas.addEventListener('webglcontextrestored', () => { trouble(false); dirty = true; }); $('retry').onclick = () => location.reload();
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 20, 9000), orbit = new OrbitControls(cam, canvas); orbit.enableDamping = !calm; orbit.dampingFactor = .12; orbit.enablePan = false; orbit.maxDistance = 4000; orbit.addEventListener('change', () => dirty = true);
const lamp = (c, p, ...at) => { const l = new THREE.DirectionalLight(c, p); l.position.set(...at); cam.add(l); }; scene.add(cam, new THREE.AmbientLight('#fff', .7)); lamp('#fff1dc', 2.6, -1.4, 1.5, .8); lamp('#e4ecff', .8, 1.5, -.3, .9);
const { box, pose, light, picks } = await build(); scene.add(box);
const look = closer({ canvas, stage, cam, orbit, scene, calm, min: 110, start: () => camTo = null, reset: () => frame() });

/* from the ground to the museum: 0 in the grave, 1 lifted, 2 rebuilt */
const STAGES = ['In the grave', 'Lifted out', 'Rebuilt'];
const say = s => s < .5 ? 'As it lay in the grave: the wood had rotted away, and falling earth had crushed the two big panels together. The exact scatter here is imagined.' : s < 1.5 ? 'Lifted in small squares, each covered in wax, so that the pieces kept their places.' : 'Rebuilt around a new core, 50 cm long and 22 cm high. The sloping shape is a best guess. Turn it to see all four sides.';
function setEra(s) { era = s; $('era').value = s; const i = Math.round(s); $('era').setAttribute('aria-valuetext', STAGES[i]); root.querySelectorAll('#stops button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('flip').hidden = !has3D || flat() || s < 1.5; if (s < 1.5) turn(0); tell(); if (has3D) pose(view === 'whole' ? s : 2); dirty = true; }
const ENDS = { 1: 'One end. Goats at a plant, two figures with a goat, and eagles with lions’ heads. The order is a modern guess.', 3: 'The other end. Flowers, a leopard behind a resting animal, and a ram. The order is a modern guess.' };
const tell = () => { $('say').textContent = era > 1.98 && ENDS[side] || say(era); };
function turn(q) { side = q; const full = Math.PI * 2; spinTo = q * Math.PI / 2; spin = (spin % full + full) % full; if (spinTo - spin > Math.PI * 1.01) spin += full; else if (spin - spinTo > Math.PI * 1.01) spin -= full; $('flip').textContent = ['Show one end', 'Show peace side', 'Show other end', 'Show war side'][q]; if (calm) spin = spinTo; tell(); dirty = true; }

/* views */
const VIEWS = { whole: ['Grave to museum', 'ur', 'mean'], tour: ['Read the story', 'ur-story', 'scenes'], sides: ['Side by side', 'ur-sides', 'mean'], use: ['What was it for?', 'ur-use', 'mean'] }, flat = () => view === 'sides' || view === 'use', TABS = ['mean', 'scenes', 'story', 'notes'], O = new THREE.Vector3();
function frame(now) {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || flat()) return; const pane = $(view === 'whole' ? 'story' : 'hint').offsetHeight, tan = Math.tan(cam.fov * Math.PI / 360), free = Math.max(110, h - pane); $('scale').style.visibility = view === 'whole' && side % 2 && w < 600 ? 'hidden' : ''; if (pane) cam.setViewOffset(w, h, 0, pane / 2, w, h); else cam.clearViewOffset();
  let to = O.clone(), dir, d; if (view === 'tour') { const [a, b, c, e] = SCENES[at].at, W = (c - a) * LONG * 1.16, H = (e - b) * SLANT * 1.3; to = onFace((a + c) / 2, (b + e) / 2); dir = new THREE.Vector3(0, Math.sin(LEAN), Math.cos(LEAN)); d = Math.max(H / 2 / tan * h / free, W / 2 / tan / cam.aspect); }
  else { const k = Math.min(1, Math.max(0, 1.4 - era)); dir = new THREE.Vector3(-.3 * (1 - k), .2 + .9 * k, 1).normalize(); to.y = -60 * k; const wide = Math.max(0, 1 - Math.abs(era - 1.1)); d = Math.max((135 + 75 * k + 45 * wide) / tan * h / free, (270 + 120 * k + 70 * wide) / tan / cam.aspect) + 60; if (era > 1.5) d = Math.max(d, 130 / tan * h / free + LONG / 2); if (era > 1.5 && side % 2) { dir.set(0, .06, 1).normalize(); d = 128 / tan * h / free + LONG / 2; } }       // far enough back to turn it end on without cutting it off
  const pos = dir.multiplyScalar(d).add(to); look.home(pos, to); if (now || calm) { cam.position.copy(pos); orbit.target.copy(to); camTo = null; } else camTo = { pos, to }; dirty = true;
}
const showTab = k => { for (const x of TABS) { $('tab-' + x).setAttribute('aria-selected', x === k); $('p-' + x).hidden = x !== k; } root.querySelector('aside').scrollTop = 0; };
function setView(v, now) {
  view = v; eraTo = null; $('story').hidden = v !== 'whole'; $('hint').hidden = v !== 'tour'; $('compare').hidden = v !== 'use'; $('sides').hidden = v !== 'sides'; if (v === 'sides' && !$('sides').firstChild) sides($('sides')); $('scale').hidden = flat() || !has3D; root.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); showTab(VIEWS[v][2]);
  if (v === 'tour') { if (has3D) pose(2); show(at, now); } else { light(null); setEra(era); if (v === 'whole') turn(0); frame(now); } $('flip').hidden = !has3D || v !== 'whole' || era < 1.5; if (now) spin = spinTo;
}
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v[0]}</button>`).join('');
const go = v => { history.replaceState(null, '', '#' + VIEWS[v][1]); setView(v); };
$('views').onclick = e => { const v = e.target.dataset.v; if (v) go(v); };
addEventListener('hashchange', () => { if (!root.isConnected) return; const v = Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)); if (v && v !== view) setView(v); });
$('flip').onclick = () => { turn((side + 1) % 4); frame(); };
$('stops').innerHTML = STAGES.map((x, i) => `<button data-i="${i}">${x}</button>`).join('');
$('stops').onclick = e => { const i = e.target.dataset.i; if (i) { eraTo = +i; if (calm) { setEra(eraTo); eraTo = null; frame(true); } dirty = true; } };
$('era').oninput = e => { eraTo = null; setEra(+e.target.value); frame(); };
$('tabs').onclick = e => { if (e.target.id) showTab(e.target.id.slice(4)); };
$('tabs').onkeydown = e => { const L = [...$('tabs').children], i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; b.focus(); showTab(b.id.slice(4)); } };
root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$('sides').onclick = e => { const i = e.target.dataset.s; if (i) { at = +i; go('tour'); } };

/* the story, one scene at a time */
$('list').innerHTML = [['war', 'War side'], ['peace', 'Peace side']].map(([k, t]) => `<h2>${t}</h2><ol start="${SCENES.findIndex(s => s.side === k) + 1}" class="scenes">${SCENES.map((s, i) => s.side === k ? `<li><button data-i="${i}">${s.t}</button></li>` : '').join('')}</ol>`).join('');
function show(i, now) {
  at = i; const s = SCENES[i]; $('cap').textContent = s.see; $('count').textContent = `${i + 1} of ${SCENES.length}`; $('prev').disabled = i === 0; $('next').disabled = i === SCENES.length - 1; $('what').innerHTML = `<h3>${s.t}</h3><p><b>What you see.</b> ${s.see}</p><p><b>What it may mean.</b> ${s.mean}</p>`;
  root.querySelectorAll('#list button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i)); light(s); turn(s.side === 'peace' ? 2 : 0); frame(now);
}
$('prev').onclick = () => at && show(at - 1); $('next').onclick = () => at < SCENES.length - 1 && show(at + 1);
$('list').onclick = e => { const i = e.target.dataset.i; if (!i) return; if (view === 'tour') { show(+i); root.querySelector('aside').scrollTop = 0; } else { at = +i; go('tour'); } };
{ let from = null; canvas.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; camTo = null; }); const ray = new THREE.Raycaster();       // a tap on the box opens the scene under it
  canvas.addEventListener('pointerup', e => { if (look.pinched || !from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6 || view === 'whole' && era < 1.98) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObjects(picks)[0]; if (!h?.uv) return; const side = h.object === picks[0] ? 'war' : 'peace', u = h.uv.x, v = 1 - h.uv.y, i = SCENES.findIndex(s => s.side === side && u >= s.at[0] && u <= s.at[2] && v >= s.at[1] && v <= s.at[3]); if (i < 0) return; if (view === 'tour') show(i); else { at = i; go('tour'); } }); }

/* loop */
let bar = '', prev = performance.now();
function draw() { box.rotation.y = spin; gl.render(scene, cam); const px = stage.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.position.distanceTo(orbit.target))), mm = [200, 100, 50, 20, 10].find(m => m * px <= 170) ?? 10, k = mm + ' ' + Math.round(mm * px); if (k !== bar) { bar = k; $('scale').firstElementChild.style.width = mm * px + 'px'; $('scale').lastElementChild.textContent = mm / 10 + ' cm'; } }
function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(true); }
new ResizeObserver(size).observe(stage);
function tick(now) {
  requestAnimationFrame(tick); if (!root.isConnected) { prev = now; return; } const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (eraTo !== null) { const d = eraTo - era, st = dt * .5; setEra(Math.abs(d) <= st ? eraTo : era + Math.sign(d) * st); if (era === eraTo) eraTo = null; frame(); }
  if (spin !== spinTo) { const d = spinTo - spin; spin = Math.abs(d) < .004 ? spinTo : spin + d * (1 - Math.exp(-dt * 6)); dirty = true; }
  if (camTo) { const k = 1 - Math.exp(-dt * 4); cam.position.lerp(camTo.pos, k); orbit.target.lerp(camTo.to, k); if (cam.position.distanceTo(camTo.pos) < .5) { cam.position.copy(camTo.pos); orbit.target.copy(camTo.to); camTo = null; } dirty = true; }
  look.tick(dt); orbit.update(); if (dirty && !flat()) { dirty = false; draw(); }
}
{ const v = Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)) ?? 'whole'; setView(v, true); size(); requestAnimationFrame(tick); }
if (new URLSearchParams(location.search).has('debug')) window.__u = { setView: v => { setView(v, true); draw(); }, setEra: s => { setEra(s); spin = spinTo; frame(true); draw(); }, show: i => { show(i, true); spin = spinTo; draw(); }, turn: q => { turn(q); spin = spinTo; frame(true); draw(); }, cam, orbit, look, draw };
