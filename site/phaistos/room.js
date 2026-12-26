import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { NAMES, GROUPS, glyph } from './text.js';
const root = document.getElementById('room-phaistos'), $ = id => root.querySelector('#' + id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// the signs come from a web font: wait a little for it, then carry on and redraw when it arrives
const sheet = () => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Symbols+2&display=swap'; l.onload = () => r(true); l.onerror = () => { l.remove(); r(false); }; document.head.append(l); });
let styled = false; const signs = async () => { for (let n = 0; n < 8; n++) { try { styled ||= await sheet(); const all = await Promise.all(NAMES.map((_, i) => document.fonts.load('40px "Noto Sans Symbols 2"', glyph(i + 1)))); if (all.every(x => x.length)) return true; } catch {} await new Promise(r => setTimeout(r, 400 * 2 ** n)); } return false; };
const coming = signs(), ready = await Promise.race([coming, new Promise(r => setTimeout(r, 1200))]);
const { SIGNS, LAST, face, build, font } = await import('./disc.js'); font.ready = !!ready;
const canvas = $('c'), stage = $('stage'); let view = 'make', era = 3, eraTo = null, dirty = true, camTo = null, spin = 0, spinTo = 0, lit = null, pick = null, has3D = true, gl;
const trouble = on => { $('no3d').hidden = !on; };
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { has3D = false; trouble(true); gl = { setPixelRatio() {}, setSize() {}, render() {} }; }
canvas.addEventListener('webglcontextlost', () => trouble(true)); canvas.addEventListener('webglcontextrestored', () => { trouble(false); dirty = true; }); $('retry').onclick = () => location.reload();
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 20, 4000), orbit = new OrbitControls(cam, canvas); orbit.enableDamping = !calm; orbit.dampingFactor = .12; orbit.enablePan = false; orbit.minDistance = 120; orbit.maxDistance = 1500; orbit.addEventListener('change', () => dirty = true);
const lamp = (c, p, ...at) => { const l = new THREE.DirectionalLight(c, p); l.position.set(...at); cam.add(l); }; scene.add(cam, new THREE.AmbientLight('#fff', .55)); lamp('#fff1dc', 3.6, -1.6, 1.3, .75); lamp('#e4ecff', .7, 1.5, -.4, .9);
const A = face('A'), B = face('B'), disc = build(A, B); scene.add(disc);

/* making it: 0 soft clay, 1 side A stamped, 2 side B stamped, 3 fired */
const STAGES = ['Soft clay', 'Side A', 'Side B', 'Fired'], ease = k => k * k * (3 - 2 * k), clamp = v => Math.min(1, Math.max(0, v));
const say = s => s < .02 ? 'A flat disc of soft, fine clay, about 16 cm across.' : s < .98 ? `Side A: sign ${A0(s)} of ${LAST.A}. Each is pressed in with its own stamp, from the edge towards the centre.` : s < 1.3 ? 'Side A is full: 31 groups of signs. The disc is turned over.' : s < 1.98 ? `Side B: sign ${B0(s)} of ${LAST.B}. The same stamps are used again.` : s < 2.6 ? 'Both sides are full: 61 groups, 242 signs, 45 different stamps.' : 'Fired hard on purpose. Most clay tablets on Crete were only baked by accident, in fires.';
const A0 = s => Math.round(clamp(s / .97) * LAST.A), B0 = s => Math.round(clamp((s - 1.3) / .67) * LAST.B);
let key = ''; function paint() { const m = view === 'make' ? era : 3, a = A0(m), b = B0(m), f = ease(clamp((m - 2.2) / .8)), k = [a, b, f.toFixed(2), lit ? [...lit].length + (pick || '') : ''].join(); if (k !== key) { key = k; A.draw(a, f, lit); B.draw(b, f, lit); disc.userData.rim.material.color.set('#8b7f70').lerp(new THREE.Color('#86623f'), f); if (lit) disc.userData.rim.material.color.multiplyScalar(.2); } dirty = true; }
function setEra(s, auto) { era = s; $('era').value = s; const i = Math.round(s); $('era').setAttribute('aria-valuetext', STAGES[i]); $('say').textContent = say(s); root.querySelectorAll('#stops button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (view === 'make') turn(s >= 1.05 && s < 2.6 ? 1 : 0); paint(); }
function turn(side) { spinTo = side * Math.PI; $('flip').textContent = side ? 'Show side A' : 'Show side B'; if (calm) spin = spinTo; dirty = true; }
$('flip').onclick = () => turn(spinTo ? 0 : 1);

/* views */
const VIEWS = { make: ['How it was made', 'phaistos', 'mean'], find: ['Find a sign', 'phaistos-signs', 'signs'], read: ['Can it be read?', 'phaistos-read', 'mean'] }, TABS = ['mean', 'signs', 'story', 'notes'];
function frame(now) {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const pane = view === 'read' ? 0 : $(view === 'make' ? 'story' : 'hint').offsetHeight, tan = Math.tan(cam.fov * Math.PI / 360); if (pane) cam.setViewOffset(w, h, 0, pane / 2, w, h); else cam.clearViewOffset();
  const d = Math.max(86 / tan * h / Math.max(120, h - pane - 40), 88 / tan / cam.aspect) + 10, pos = new THREE.Vector3(...(view === 'make' ? [-.2, .16, 1] : [0, 0, 1])).normalize().multiplyScalar(d); if (now || calm) { cam.position.copy(pos); orbit.target.set(0, 0, 0); camTo = null; } else camTo = pos; dirty = true;
}
const showTab = k => { for (const x of TABS) { $('tab-' + x).setAttribute('aria-selected', x === k); $('p-' + x).hidden = x !== k; } root.querySelector('aside').scrollTop = 0; };
function setView(v, now) {
  view = v; eraTo = null; $('story').hidden = v !== 'make'; $('hint').hidden = v !== 'find'; $('compare').hidden = v !== 'read'; $('scale').hidden = $('flip').hidden = v === 'read' || !has3D; root.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); showTab(VIEWS[v][2]);
  if (v === 'find' && !pick) choose('refrain', true); if (v !== 'find') choose(null, true); if (v === 'make') setEra(era); paint(); frame(now);
}
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v[0]}</button>`).join('');
const go = v => { history.replaceState(null, '', '#' + VIEWS[v][1]); setView(v); };
$('views').onclick = e => { const v = e.target.dataset.v; if (v) go(v); };
addEventListener('hashchange', () => { if (!root.isConnected) return; const v = Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)); if (v && v !== view) setView(v); });
$('stops').innerHTML = STAGES.map((x, i) => `<button data-i="${i}">${x}</button>`).join('');
$('stops').onclick = e => { const i = e.target.dataset.i; if (i) { eraTo = +i; if (calm) { setEra(eraTo); eraTo = null; } dirty = true; } };
$('era').oninput = e => { eraTo = null; setEra(+e.target.value); };
$('tabs').onclick = e => { if (e.target.id) showTab(e.target.id.slice(4)); };
$('tabs').onkeydown = e => { const L = [...$('tabs').children], i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; b.focus(); showTab(b.id.slice(4)); } };
root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));

/* finding signs and patterns */
const run = ids => { const out = new Set(); let times = 0; for (const s of ['A', 'B']) { const L = SIGNS.filter(k => k.side === s); for (let i = 0; i + ids.length <= L.length; i++) if (ids.every((n, j) => L[i + j].n === n)) { times++; ids.forEach((_, j) => out.add(L[i + j])); } } return { out, times }; };
const PATTERNS = {
  refrain: { title: 'The refrain', ids: [2, 27, 25, 10, 23, 18, 28, 1, 2, 12, 31, 26], note: 'Three groups in a row come twice on side A, sign for sign. A repeat like this could be a chorus, a prayer or a formula.' },
  head: { title: 'Head, then shield', ids: [2, 12], note: 'These two signs always come at the start of a group, never in the middle. Perhaps a title, or a word like “the”.' },
  arrow: { title: 'Arrow, head, rosette', ids: [10, 3, 38], note: 'The same three signs come twice near the centre of side A, and nowhere else.' },
  cat: { title: 'Five signs on side B', ids: [22, 29, 36, 7, 8], note: 'A whole group that comes twice, on side B only. A third group has the same signs without the first.' },
};
$('patterns').innerHTML = Object.entries(PATTERNS).map(([k, p]) => `<button data-p="${k}">${p.title}</button>`).join('');
$('signs').innerHTML = NAMES.map((n, i) => `<button data-n="${i + 1}" aria-label="${n}, sign ${i + 1}"><span class="ph">${glyph(i + 1)}</span></button>`).join('');
$('text').innerHTML = ['A', 'B'].map(s => { let i = SIGNS.findIndex(k => k.side === s); return `<h3>Side ${s}</h3><p class="run">${GROUPS[s].map(g => `<span class="grp">${g.signs.map(n => `<span class="ph" data-i="${i++}">${n ? glyph(n) : '?'}</span>`).join('')}</span>`).join(' ')}</p>`; }).join('');
function choose(k, quiet) {
  if (k !== null && k === pick) k = null; pick = k; const p = PATTERNS[k], n = +k; root.querySelectorAll('#patterns button,#signs button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.p ?? b.dataset.n) === String(k)));
  const hit = p ? run(p.ids) : n ? { out: new Set(SIGNS.filter(x => x.n === n)) } : null; lit = hit?.out ?? null; root.querySelectorAll('#text [data-i]').forEach(e => e.classList.toggle('on', !!lit?.has(SIGNS[e.dataset.i])));
  const count = s => [...(lit ?? [])].filter(x => x.side === s).length, a = count('A'), b = count('B'), times = c => c === 0 ? 'not at all' : c === 1 ? 'once' : c === 2 ? 'twice' : c + ' times';
  $('what').innerHTML = p ? `<h3>${p.title}</h3><p class="big ph">${p.ids.map(glyph).join('')}</p><p>${p.note}</p><p class="note">Found ${times(hit.times)}.</p>` : n ? `<h3>${NAMES[n - 1]}</h3><p class="big ph">${glyph(n)}</p><p>Sign ${n}. On side A ${times(a)}, on side B ${times(b)}.</p>` : '<p class="note">Choose a sign or a pattern.</p>';
  $('hint').textContent = lit ? `White marks ${p ? 'the pattern' : 'the sign'}: ${a} on side A, ${b} on side B.` : 'Choose a sign or a pattern to find it on the disc.';
  if (lit && has3D) { const here = spinTo ? b : a, there = spinTo ? a : b; if (!here && there) turn(spinTo ? 0 : 1); } if (k !== null && view !== 'find' && !quiet) { const top = root.querySelector('aside').scrollTop; history.replaceState(null, '', '#phaistos-signs'); setView('find'); root.querySelector('aside').scrollTop = top; } paint();
}
$('p-signs').onclick = e => { const b = e.target.closest('button'), i = e.target.dataset.i; if (b) choose(b.dataset.p ?? b.dataset.n); else if (i && SIGNS[i].n) choose(String(SIGNS[i].n)); };
{ let from = null; canvas.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; camTo = null; }); const ray = new THREE.Raycaster();       // a tap on the disc picks the sign under it
  canvas.addEventListener('pointerup', e => { if (view !== 'find' || !from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObject(disc)[0]; if (!h?.uv) return; const s = h.object === disc.children[0] ? 'A' : 'B', x = (h.uv.x - .5) / .485, y = (.5 - h.uv.y) / .485, k = SIGNS.filter(k => k.side === s && k.n).map(k => [Math.hypot(k.x - x, k.y - y) / k.size, k]).sort((p, q) => p[0] - q[0])[0]; if (k[0] < .7) choose(String(k[1].n)); }); }

/* loop */
let bar = '', prev = performance.now();
function draw() { disc.rotation.y = spin; gl.render(scene, cam); const px = stage.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.position.length() - 10)), mm = [50, 20, 10, 5].find(m => m * px <= 170) ?? 5, k = mm + ' ' + Math.round(mm * px); if (k !== bar) { bar = k; $('scale').firstElementChild.style.width = mm * px + 'px'; $('scale').lastElementChild.textContent = mm / 10 + ' cm'; } }
function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(true); }
new ResizeObserver(size).observe(stage);
function tick(now) {
  requestAnimationFrame(tick); if (!root.isConnected) { prev = now; return; } const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (eraTo !== null) { const d = eraTo - era, st = dt * .35 * Math.max(1, Math.abs(d)); setEra(Math.abs(d) <= st ? eraTo : era + Math.sign(d) * st); if (era === eraTo) eraTo = null; }
  if (spin !== spinTo) { const d = spinTo - spin; spin = Math.abs(d) < .004 ? spinTo : spin + d * (1 - Math.exp(-dt * 6)); dirty = true; }
  if (camTo) { cam.position.lerp(camTo, 1 - Math.exp(-dt * 5)); if (cam.position.distanceTo(camTo) < .5) camTo = null; dirty = true; }
  orbit.update(); if (dirty && view !== 'read') { dirty = false; draw(); }
}
const note = m => { $('fontnote').textContent = m; $('fontnote').hidden = !m; };
if (!ready) { note('The signs are still loading.'); coming.then(ok => { if (ok) { font.ready = true; key = ''; A.fresh(); B.fresh(); paint(); note(''); } else note('The sign font could not load, so the signs are blank. Check the connection and open the page again.'); }); }
setView(Object.keys(VIEWS).find(k => VIEWS[k][1] === location.hash.slice(1)) ?? 'make', true); size(); requestAnimationFrame(tick);
if (new URLSearchParams(location.search).has('debug')) window.__p = { font, setView: v => { setView(v, true); draw(); }, setEra: s => { setEra(s); spin = spinTo; draw(); }, turn: s => { turn(s); spin = spinTo; draw(); }, cam, orbit, draw, SIGNS, run };
