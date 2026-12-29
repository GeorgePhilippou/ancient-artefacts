import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { closer } from './closer.js';
import { TEETH, LOST, RATE, YEAR, DAYS_PER_CRANK, TAU, TRAINS, readings } from './model.js';
import { START, EPOCH, SYNODIC, ECLIPSES } from './start.js';
import { sky, fromJD, toJD, phaseTime } from './sky.js';
import { ZODIAC, EGYPT, PLATE } from './faces.js';
import { build, FOUND } from './machine.js';
import { words as inscriptions } from './words.js';
import { buildCovers, MANUAL, LOWER, FRONT_WORDS } from './covers.js';

const root = window.rooms.mech, $ = id => root.querySelector('#' + id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mod = (x, k) => ((x % k) + k) % k, wrap = x => mod(x + 180, 360) - 180;
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const STAGE_END = 4;
let t = 40, view = 'then', train = null, picked = null, playing = 0, tween = null, dirty = true, era = 0, eraTo = null;
try { const s = JSON.parse(localStorage.antikythera || '{}'); if (Number.isFinite(s.t)) t = s.t; } catch {}
const MIN = toJD(-499, 1, 1) - EPOCH, MAX = toJD(2200, 1, 1) - EPOCH;

/* scene */
const canvas = $('c'), stage = $('stage');
// without 3D graphics the readings, catalogue and notes still work, and the page says what is wrong
let has3D = true, gl; const trouble = on => { $('no3d').hidden = !on; };
try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) { has3D = false; trouble(true); gl = { setPixelRatio() {}, setSize() {}, render() {}, capabilities: { maxTextureSize: 512 } }; }
canvas.addEventListener('webglcontextlost', () => trouble(true)); canvas.addEventListener('webglcontextrestored', () => { trouble(false); dirty = true; });
$('retry').onclick = () => location.reload();
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 10, 4000), orbit = new OrbitControls(cam, canvas);
orbit.enableDamping = !calm; orbit.dampingFactor = .12; orbit.enablePan = false; orbit.maxDistance = 2200; orbit.addEventListener('change', () => dirty = true);
if (has3D) { // soft studio light for the metal to reflect
  const room = new THREE.Scene(); room.background = new THREE.Color('#3a4146');
  for (const [x, y, z, w, h, c, i] of [[-6, 8, 5, 7, 5, '#fff3d6', 7], [8, 3, 5, 3, 8, '#d9f3ff', 4], [0, 4, -9, 12, 4, '#ffe2b0', 4], [0, -8, 3, 10, 3, '#8b979e', 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .03).texture; pm.dispose();
}
const key = new THREE.DirectionalLight('#fff1d0', 1.7); key.position.set(-.6, .9, 1.2); const rear = new THREE.DirectionalLight('#fff1d0', 1.7); rear.position.set(.6, .9, -1.2); scene.add(key, rear);
await Promise.race([Promise.resolve(window.greekFont).then(() => Promise.all([400, 700].map(w => document.fonts?.load(w + ' 20px "GFS Neohellenic"', 'ΑΒΓΣΩ abc 123')))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
const mc = build(Math.min(8, Math.floor(gl.capabilities.maxTextureSize / PLATE.h))); scene.add(mc.root);

const look = closer({ canvas, stage, cam, orbit, scene, calm, min: 55, start: () => camTo = null, reset: () => frame(view) });

/* views */
const STAGES = [
  ['Fragment', 'Fragment A, the largest surviving piece, from an X‑ray CT scan. The main wheel is still visible, with three of its four arms showing in the scan.'],
  ['Real gears', 'Thirteen real gears, cut out of the scan and shown exactly where they lie in the corroded metal.'],
  ['Overlay', 'The modelled gears laid over the real ones. Fragment A holds 27 of the 30 known gears.'],
  ['Rebuilt', 'The complete gearing. Seven lost gears are shown in pale green, and gear o1 comes from Fragment B.'],
  ['Working', 'The case and dials in place. Turn the crank to move the Sun, Moon, calendar and eclipse pointers.']];
const VIEWS = { then: ['Fragment to machine', [.2, .08, 1], 1, 1], real: ['Real gears', [.05, .06, 1], 2, 0], front: ['Front dial', [.22, .1, 1], 1, 1], gears: ['Gearing', [.3, .14, 1], 1, 0], apart: ['Exploded', [1, .32, .95], 6.5, 0], back: ['Back dial', [-.18, .1, -1], 1, 1], covers: ['Covers', [0, .02, 1], 1, 1], words: ['Side by side', [.22, .1, 1], 1, 1] };
const CAPTION = { real: 'The metal of 13 real gears, separated digitally and laid out at one scale, seen from the front. Select a piece for details.', front: 'Zodiac and calendar dial with the Sun and Moon pointers. Drag the handle to turn the machine.', gears: 'The gearing with the case removed. Lost gears are pale green. Select a gear for details.', apart: 'The gears spread apart along their axles. Select a gear for details.', back: 'The 19‑year calendar dial (top) and the 18‑year eclipse dial (bottom).', covers: 'Front cover (left) and the inside of the back cover (right). Dark letters survive, red ones are restored. Select a cover to enlarge it.' };
const NARROW = () => stage.clientWidth < stage.clientHeight * 1.15;
let covers = null, lid = 0, lidTo = 0, near = null;
function setLid(k) {
  lid = k; const q = k * k * (3 - 2 * k), n = NARROW(), away = 1 - q; if (!covers) return;
  covers.front.position.set((n ? -102 : -205) * away, 0, mc.front.position.z + 15); covers.back.position.set((n ? 102 : 262) * away, 0, (mc.back.position.z - 15) * q + (mc.front.position.z + 15) * away);
  covers.root.visible = view === 'covers'; mc.root.visible = view !== 'covers' || !n || k > .02; dirty = true;
}
const SHUT = 'The case closed. The front cover may have hidden only the central dial. The wood is a reconstruction.';
let spread = 1, spreadTo = 1, camTo = null;
function frame(v, now) {
  const [, dir, ex] = VIEWS[v], target = v === 'real' ? new THREE.Vector3(-3, -12, 0) : new THREE.Vector3(8, v === 'apart' ? 2 : PLATE.cy, v === 'apart' ? -8 * 3.1 * ex / 2 + 10 : 0);
  const h = (v === 'real' ? 222 : v === 'apart' ? 215 : v === 'gears' ? 270 : 345) * (stage.clientWidth < 600 ? 1.14 : 1), w = v === 'apart' ? 300 : v === 'real' ? 318 : 275, tan = Math.tan(cam.fov * Math.PI / 360), top = Math.min(.2, 60 / stage.clientHeight);
  const d = Math.max(h / 2 / tan / (1 - top), w / 2 / tan / cam.aspect) + 40, pos = new THREE.Vector3(...dir).normalize().multiplyScalar(d).add(target);
  const pane = $(v === 'then' ? 'story' : 'hint').offsetHeight, W0 = stage.clientWidth, H0 = stage.clientHeight; stage.style.setProperty('--cap', pane + 'px'); if (pane) cam.setViewOffset(W0, H0, 0, pane / 2 - (v === 'then' ? 8 : 0), W0, H0); else cam.clearViewOffset();
  if (v !== 'then') pos.sub(target).multiplyScalar(H0 / (H0 - pane * .9)).add(target);
  if (v === 'then') { const z = eraScale(era); pos.sub(target).multiplyScalar(z * H0 / (H0 - pane * .9)).add(target); }
  if (v === 'covers') {
    const n = NARROW(), one = near && covers?.[near], closed = lidTo === 1, [w, h] = one ? [PLATE.w + 14, 150] : closed ? [275, 350] : n ? [404, 335] : [690, 345];
    target.set(one ? one.position.x : closed ? 8 : n ? 0 : 30, one ? PLATE.cy + (near === 'back' ? 62 : 0) : PLATE.cy, one ? one.position.z : 0);
    const free = H0 - pane; pos.set(...(closed ? [.42, .16, 1] : dir)).normalize().multiplyScalar(Math.max(h / 2 / tan * H0 / (free - 50), w / 2 / tan / cam.aspect * 1.04) + (one ? 0 : 50)).add(target);
  }
  look.home(pos, target); if (now || calm) { cam.position.copy(pos); orbit.target.copy(target); camTo = null; } else camTo = { pos, target };
  dirty = true;
}
// the lump is smaller than the finished machine, so step back as the case arrives
const eraScale = s => .55 + .45 * Math.min(1, Math.max(0, (s - 2.1) / 1.2));
function setEra(s) {
  const k = eraScale(s) / eraScale(era); era = s; mc.story(s); if (view === 'then') { look.grow(k); cam.position.sub(orbit.target).multiplyScalar(k).add(orbit.target); if (camTo) camTo.pos.sub(camTo.target).multiplyScalar(k).add(camTo.target); }
  const i = Math.round(s); $('era').value = s; $('era').setAttribute('aria-valuetext', STAGES[i][0]); if ($('say').dataset.i !== String(i)) { $('say').dataset.i = i; $('say').textContent = STAGES[i][1]; }
  root.querySelectorAll('#stops button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('wheel').hidden = view === 'then' && s < 3.95; dirty = true;
}
function setView(v, now) {
  mc.story(v === 'then' ? era : v === 'real' ? -1 : STAGE_END); if (v === 'covers' && !covers) { covers = buildCovers(Math.min(8, Math.floor(gl.capabilities.maxTextureSize / PLATE.h))); scene.add(covers.root); }
  $('hint-text').textContent = CAPTION[v] ?? ''; $('lid').hidden = v !== 'covers'; $('lid').textContent = 'Close the case'; near = null; lidTo = 0; if (v === 'covers') showTab('text'); else if (!$('p-text').hidden) showTab('read'); $('story').hidden = v !== 'then'; $('hint').hidden = v === 'then'; $('wheel').hidden = v === 'real' || v === 'covers' || (v === 'then' && era < 3.95); eraTo = null;
  $('compare').hidden = v !== 'words'; if (v === 'words' && !$('compare').firstChild) inscriptions($('compare')); if (v === 'words') $('wheel').hidden = true;
  view = v; setLid(0); spreadTo = VIEWS[v][2]; if (now || calm) { spread = spreadTo; mc.explode(spread); }
  const cased = !!VIEWS[v][3]; if (v !== 'then' && v !== 'real') mc.front.visible = mc.back.visible = mc.wood.visible = cased;
  $('views').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); frame(v, now); paint();
}
$('lid').onclick = () => { lidTo = lidTo ? 0 : 1; near = null; $('lid').textContent = lidTo ? 'Open the case' : 'Close the case'; $('hint-text').textContent = lidTo ? SHUT : CAPTION.covers; if (calm) setLid(lidTo); frame('covers'); };
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v[0]}</button>`).join('');
$('views').onclick = e => { const v = e.target.dataset.v; if (v) { history.replaceState(null, '', '#' + v); setView(v); } };
$('stops').innerHTML = STAGES.map((x, i) => `<button data-i="${i}">${x[0]}</button>`).join('');
$('stops').onclick = e => { const i = e.target.dataset.i; if (i) { eraTo = +i; if (calm) { setEra(eraTo); eraTo = null; } dirty = true; } };
$('era').oninput = e => { eraTo = null; setEra(+e.target.value); };
addEventListener('hashchange', () => { if (!root.isConnected) return; const v = location.hash.slice(1); if (VIEWS[v] && v !== view) setView(v); });

/* following a train */
function paint() {
  const on = train && new Set([...TRAINS[train].gears, ...(TRAINS[train].extra ?? [])]);
  for (const g in mc.gears) { const m = mc.gears[g].material, b = mc.gears[g].userData.base; m.color.copy(b); m.emissive.set('#000');
    if (on && !on.has(g)) m.color.multiplyScalar(.16); if (g === picked) { m.color.set('#fff'); m.emissive.set('#4a4a4a'); } }
  for (const g in mc.real) { const m = mc.real[g].material; m.color.set(g === picked && view === 'real' ? '#fff' : '#fff'); m.emissive.set(g === picked && view === 'real' ? '#4a4a4a' : '#000'); }
  root.querySelectorAll('#cat tr').forEach(r => r.classList.toggle('on', r.dataset.g === picked));
  if (view === 'real') tags.replaceChildren(leadSvg, ...Object.keys(mc.real).filter(g => stage.clientWidth > 600 || g === picked).map(g => { const b = document.createElement('b'); b.textContent = g; b.dataset.g = g; if (g === picked) b.className = 'sel'; return b; })); else
  tags.replaceChildren(leadSvg, ...(VIEWS[view][3] ? [] : [...new Set([...(train && stage.clientWidth > 600 ? TRAINS[train].gears : []), ...(picked ? [picked] : [])])]).map(g => { const b = document.createElement('b'); b.textContent = `${g} · ${TEETH[g]}`; b.dataset.g = g; if (g === picked) b.className = 'sel'; return b; }));
  root.querySelectorAll('#reads button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === train)); dirty = true;
}
const tags = $('tags'), leadSvg = tags.firstElementChild, leads = leadSvg.firstElementChild, V = new THREE.Vector3();

/* words */
const ROWS = { sun: 'Sun', moon: 'Moon', metonic: 'Calendar', games: 'Games', callippic: '76-year cycle', saros: 'Eclipses', exeligmos: 'Eclipse hour' };
$('reads').innerHTML = Object.entries(ROWS).map(([k, v]) => `<button data-k="${k}" aria-pressed="false"><span>${v}</span><b id="r-${k}"></b></button>`).join('');
const zod = x => `${ZODIAC[Math.floor(x / 30)][1]} ${Math.floor(x % 30)}°`;
const PHASE = ['new', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full', 'waning gibbous', 'last quarter', 'waning crescent'];
const GAMES = ['Isthmian and Olympic', 'Nemean and Naa', 'Isthmian and Pythian', 'Nemean and Halieia'];
const year = y => y > 0 ? (y < 1000 ? `AD ${y}` : y) : `${1 - y} BC`, dateText = jd => { const d = fromJD(jd); return `${d.d} ${MONTHS[d.m - 1]} ${year(d.y)}`; };
const egyptDay = jd => mod(jd - 1448637.5, 365);      // counted from 1 Thoth, 26 February 747 BC
const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function words() {
  const r = readings(t, START), jd = EPOCH + t, ed = egyptDay(jd), sm = mod(Math.abs(wrap(r.phase)) < 20 ? Math.round(r.saros) : Math.floor(r.saros), 223), e = ECLIPSES[sm], real = sky(jd);
  put('day', dateText(jd)); put('egypt', ed >= 360 ? `Egyptian calendar: extra day ${Math.floor(ed - 359)}` : `Egyptian calendar: ${Math.floor(ed % 30) + 1} ${EGYPT[Math.floor(ed / 30)][1]}`);
  put('r-sun', zod(r.sun)); put('r-moon', `${zod(r.moon)}, ${PHASE[Math.floor(mod(r.phase + 22.5, 360) / 45)]}`);
  put('r-metonic', `month ${Math.floor(r.metonic) + 1} of 235, year ${Math.floor(r.metonic * 19 / 235) + 1} of 19`);
  put('r-games', `${GAMES[Math.floor(r.games)]}, year ${Math.floor(r.games) + 1} of 4`); put('r-callippic', `19-year round ${Math.floor(r.callippic) + 1} of 4`);
  put('r-saros', `month ${sm + 1} of 223, ${e.lunar && e.solar ? 'Moon and Sun may be eclipsed' : e.lunar ? 'Moon may be eclipsed' : e.solar ? 'Sun may be eclipsed' : 'none expected'}`);
  put('r-exeligmos', ['add nothing', 'add 8 hours', 'add 16 hours'][Math.floor(r.exeligmos)]);
  const em = wrap(r.moon - real.moon), turns = Math.abs(t / DAYS_PER_CRANK);
  $('check').innerHTML = `The Moon’s true position was <b>${zod(real.moon)}</b>. The pointer reads <b>${Math.abs(em).toFixed(1)}°</b> ${em < 0 ? 'behind' : 'ahead'}, after ${Math.round(turns).toLocaleString('en-GB')} turns of the crank ${t < 0 ? 'back ' : ''}from 28 April 205 BC.${Math.abs(em) > 12 ? ' Small errors in the gear ratio add up over centuries, so the machine would have needed resetting.' : ''}`;
  $('arm').setAttribute('transform', `rotate(${t / DAYS_PER_CRANK * 360})`); $('wheel').setAttribute('aria-valuenow', Math.round(t)); $('wheel').setAttribute('aria-valuetext', dateText(jd));
}
{ const n = k => ECLIPSES.filter(k).length; put('ecl', `${n(e => e.lunar)} lunar and ${n(e => e.solar)} solar, in ${n(e => e.lunar || e.solar)} months.`); }

const EXPLAIN = {
  sun: ['The Sun', [['b1', 'a1']], 'The crank turns the big wheel, b1. One full turn of b1 is one year, so its pointer shows both the date and the Sun’s place in the zodiac.', 'turns of the crank per year'],
  moon: ['The Moon', [['b2', 'c1'], ['c2', 'd1'], ['d2', 'e2'], ['e1', 'b3']], 'The Moon speeds up and slows down each month. To copy that, k1 pushes a pin along a slot in k2, and the two wheels sit 1.1 mm off centre. The pair rides on e3, which turns once in 8.88 years because the Moon’s fast point drifts too.', 'trips round the zodiac per year'],
  metonic: ['The calendar', [['b2', 'l1'], ['l2', 'm1'], ['m2', 'n1']], '235 Moon months almost exactly fill 19 years. The pointer goes round five times in 19 years, while a bead slides along the spiral to show which ring to read.', 'turns per year (5 turns in 19 years)'],
  games: ['The games', [['b2', 'l1'], ['l2', 'm1'], ['m2', 'n1'], ['n2', 'o1']], 'A four-year dial for the great athletic festivals, including the Olympics. It is the only pointer that turns anticlockwise.', 'turns per year (once in 4 years)'],
  callippic: ['The 76-year cycle', [['b2', 'l1'], ['l2', 'm1'], ['m2', 'n1'], ['n3', 'p1'], ['p2', 'q1']], 'After four 19-year rounds, or 76 years, the calendar is one day out. This dial says when to drop a day. All its gears are lost, but the dial survives.', 'turns per year (once in 76 years)'],
  saros: ['Eclipses', [['b2', 'l1'], ['l2', 'm1'], ['m3', 'e3'], ['e4', 'f1'], ['f2', 'g1']], 'Eclipses repeat after 223 Moon months, just over 18 years. The pointer goes round four times in that time. Cells marked Σ warn of a lunar eclipse, and Η of a solar one.', 'turns per year (4 turns in 18 years)'],
  exeligmos: ['Eclipse hour', [['b2', 'l1'], ['l2', 'm1'], ['m3', 'e3'], ['e4', 'f1'], ['f2', 'g1'], ['g2', 'h1'], ['h2', 'i1']], 'Each 18-year round is 8 hours longer than a whole number of days. This dial says how many hours to add to the time of a repeated eclipse.', 'turns per year (once in 54 years)'],
};
const JOB = { a1: 'Takes the turn of the crank round a right angle.', b1: 'The main wheel. One turn is one year.', b2: 'Sits on b1 and feeds every other train.', b3: 'Carries the Moon pointer.', e3: 'A turntable that carries k1 and k2 round once in 8.88 years.', e4: 'A ring fixed to e3 that drives the eclipse dials.', k1: 'Holds the pin that pushes k2.', k2: 'Has the slot. Its uneven turning gives the Moon its changing speed.', e6: 'Picks up the uneven motion of k2.', e1: 'Sends the Moon’s motion back to the front.', n1: 'Carries the calendar pointer.', o1: 'Carries the games pointer.', q1: 'Carries the 76-year pointer.', g1: 'Carries the eclipse pointer.', i1: 'Carries the eclipse hour pointer.' };
const chip = g => `<button data-g="${g}" class="${LOST.has(g) ? 'lost' : ''}">${g}<small>${TEETH[g]} teeth</small></button>`;
const MATE = {}; for (const p of 'a1b1 b2c1 c2d1 d2e2 e5k1 k2e6 e1b3 b2l1 l2m1 m3e3 m2n1 n2o1 n3p1 p2q1 e4f1 f2g1 g2h1 h2i1'.split(' ')) { const a = p.slice(0, 2), b = p.slice(2); (MATE[a] ??= []).push(b); (MATE[b] ??= []).push(a); }
const span = d => d < 60 ? `${d.toFixed(2)} days` : d < 1000 ? `${d.toFixed(1)} days` : `${(d / YEAR).toFixed(2)} years`;
function info() {
  let h = '';
  if (picked) {
    const g = picked, k = { a1: 'a', b3: 'moon', e1: 'e1', e6: 'e1', e2: 'e2', e5: 'e2', e3: 'e3', e4: 'e3' }[g] ?? g[0];
    h += `<h3>Gear ${g}, ${TEETH[g]} teeth</h3><p>${JOB[g] ?? 'Passes the motion on and changes its speed.'} ${LOST.has(g) ? 'Lost. Its tooth count is inferred from the dials.' : g === 'o1' ? 'Survives in Fragment B.' : 'Survives in Fragment A.'}</p><p>One turn takes <span class="sum">${span(1 / Math.abs(RATE[k]))}</span>${g[0] === 'k' ? ', measured on its turntable' : ''}. It meshes with ${MATE[g].map(x => `${x} (${TEETH[x]})`).join(' and ')}.</p>`;
    if (mc.real[g]) h += `<p>${{ b3: 'Counted on the scanned metal: 32 teeth, with 22 of them clear.', e1: 'Counted on the scanned metal: 32 teeth, with 18 of them clear.', e5: 'The real piece was recovered from the scan. It may be e5 or its neighbour e6.', k1: 'The real piece was recovered from the scan. It may be k1 or its neighbour k2.' }[g] ?? 'The real piece was recovered from the scan, but too little clean edge survives to count its teeth.'}</p>`;
  } else if (train) {
    const [name, pairs, text, unit] = EXPLAIN[train], v = pairs.reduce((a, [x, y]) => a * TEETH[x] / TEETH[y], 1);
    h += `<h3>${name}</h3><p>${text}</p><div class="chain">${TRAINS[train].gears.map(chip).join('')}</div><p class="sum">${pairs.map(([x, y]) => `${TEETH[x]}/${TEETH[y]}`).join(' × ')} = ${v.toFixed(v < 1 ? 5 : 3)} ${unit}</p>`;
    if (VIEWS[view][3]) h += '<p>Open Gearing or Exploded to see these wheels highlighted.</p>';
  }
  $('info').innerHTML = h;
}
function follow(k) { picked = null; train = train === k ? null : k; if (train && VIEWS[view][3]) { const dial = view === 'then' && era > 3.95 && (k === 'sun' || k === 'moon') ? 'then' : k === 'sun' || k === 'moon' ? 'front' : 'back'; if (view !== dial) setView(dial); } paint(); info(); }
$('reads').onclick = e => { const b = e.target.closest('button'); if (b) follow(b.dataset.k); };
$('info').onclick = e => { const b = e.target.closest('[data-g]'); if (b) pick(b.dataset.g); };
function pick(g) { picked = picked === g ? null : g; if (picked && (VIEWS[view][3] || (view === 'real' && !mc.real[g]))) setView('gears'); paint(); info(); }

/* moving through time */
const clampT = x => Math.min(MAX, Math.max(MIN, x));
const set = x => { t = clampT(x); dirty = true; };
const wake = () => { if (view === 'then' && era < 3.95 && eraTo !== STAGE_END) { eraTo = STAGE_END; if (calm) { setEra(STAGE_END); eraTo = null; } } };   // moving time needs a working machine
function go(x) { stop(); wake(); x = clampT(x); if (calm) return set(x); tween = { a: t, b: x, s: performance.now(), d: Math.min(2600, 500 + 260 * Math.log10(1 + Math.abs(x - t))) }; dirty = true; }
const stop = () => { playing = 0; tween = null; const p = $('play'); if (p) { p.textContent = 'Run'; p.setAttribute('aria-pressed', false); } };
const STEPS = { day: 1, month: SYNODIC, year: YEAR };
$('steps').innerHTML = Object.keys(STEPS).map(k => `<div><button data-s="-${k}" aria-label="Back one ${k}">−</button><span>${k}</span><button data-s="${k}" aria-label="Forward one ${k}">+</button></div>`).join('');
$('steps').onclick = e => { const s = e.target.dataset.s; if (s) go((tween ? tween.b : t) + (s[0] === '-' ? -STEPS[s.slice(1)] : STEPS[s])); };
$('jumps').innerHTML = '<button id="play" aria-pressed="false">Run</button><button id="ecl-next">Next eclipse</button><button id="home">Return to 205 BC</button><button id="today">Today’s date</button>';
$('play').onclick = () => { const on = !playing; stop(); if (on) { wake(); playing = 6; $('play').textContent = 'Stop'; $('play').setAttribute('aria-pressed', true); dirty = true; } };
$('home').onclick = () => go(0); $('today').onclick = () => go(Date.now() / 86400000 + 2440587.5 - EPOCH);
$('ecl-next').onclick = () => {
  const cell = 4 / 223 / RATE.g; let k = Math.floor(t / cell - .02);
  for (let i = 0; i < 40; i++, k++) { const e = ECLIPSES[mod(k, 223)]; for (const [on, f, a] of [[e.solar, 0, 0], [e.lunar, .5, 180]]) if (on) {
    let x = (k + f) * cell; for (let j = 0; j < 20; j++) x -= wrap(readings(x, START).phase - a) / 12.19; if (x > t + .6) { if (view !== 'back') setView('back'); if (train !== 'saros') follow('saros'); return go(x); } } }
};

/* hands */
const ray = new THREE.Raycaster(), P2 = new THREE.Vector2(); let hold = null, down = null;
const canGrab = () => mc.root.visible && !(view === 'covers' && lidTo) && (view !== 'then' || era > 3.95);
const cast = (e, o) => { const r = canvas.getBoundingClientRect(); P2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(P2, cam); return ray.intersectObjects(o, false); };
const used = () => {};
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.pointerId]; camTo = null;
  if (canGrab() && cast(e, [mc.grab]).length) { stop(); hold = { y: e.clientY, t }; orbit.enabled = false; canvas.setPointerCapture(e.pointerId); used(); e.stopImmediatePropagation(); } }, true);
canvas.addEventListener('pointermove', e => { if (hold) return set(hold.t + (e.clientY - hold.y) / 260 * DAYS_PER_CRANK); if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = canGrab() && cast(e, [mc.grab]).length ? 'grab' : ''; });
const lift = e => { if (hold) { hold = null; orbit.enabled = true; } else if (look.pinched) down = null; else if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && view === 'covers') { if (!lidTo) { const hit = near ? null : ['front', 'back'].find(k => cast(e, covers[k].children).length); near = hit ?? null; $('hint-text').textContent = near ? 'Dark letters survive, red ones are restored, and faint lines mark lost text. Select the cover again to go back.' : CAPTION.covers; if (near === 'front') $('hint-text').textContent = 'Words reported from the front cover. Their places on the plate are not known. Select the cover again to go back.'; frame('covers'); } }
  else if (!hold && down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && !VIEWS[view][3]) { const h = cast(e, Object.values(view === 'real' ? mc.real : mc.gears).filter(m => m.visible))[0]; if (h) pick(h.object.userData.gear); else if (picked) pick(picked); } down = null; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
const W = $('wheel'); let last = null; const at = e => { const r = W.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
W.onpointerdown = e => { stop(); last = at(e); W.setPointerCapture(e.pointerId); used(); };
W.onpointermove = e => { if (last === null) return; const a = at(e); let d = a - last; d -= TAU * Math.round(d / TAU); last = a; set(t + d / TAU * DAYS_PER_CRANK); };
W.onpointerup = W.onpointercancel = () => last = null;
W.onkeydown = e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: SYNODIC, PageDown: -SYNODIC }[e.key]; if (s) { e.preventDefault(); stop(); used(); set(t + s); } };

/* side panel */
const showTab = k => { for (const x of ['read', 'gears', 'text', 'mean', 'story', 'notes']) { $('tab-' + x).setAttribute('aria-selected', x === k); $('p-' + x).hidden = x !== k; } if (k === 'gears') $('cat').before($('info')); else if (k === 'read') $('reads').after($('info')); $('tabs').parentElement.scrollTop = 0; };
root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.go); setView(b.dataset.go); });
$('tabs').onclick = e => { if (e.target.id) showTab(e.target.id.slice(4)); };
$('tabs').onkeydown = e => { const L = [...$('tabs').children], i = L.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && i >= 0) { const b = L[(i + d + L.length) % L.length]; b.focus(); showTab(b.id.slice(4)); } };
const period = g => span(1 / Math.abs(RATE[{ a1: 'a', b3: 'moon', e1: 'e1', e6: 'e1', e2: 'e2', e5: 'e2', e3: 'e3', e4: 'e3' }[g] ?? g[0]])).replace(/(\.\d)\d* days/, '$1 days');
const catalogue = () => { $('cat').tBodies[0].innerHTML = Object.keys(TEETH).map(g => `<tr data-g="${g}"${g === picked ? ' class="on"' : ''}><td><button data-g="${g}">${g}</button></td><td>${TEETH[g]}</td><td>${period(g)}</td><td>${LOST.has(g) ? 'Lost' : g === 'o1' ? 'Fragment B' : mc.real[g] ? 'Recovered' : 'Fragment A'}</td></tr>`).join(''); };
$('cat').onclick = e => { const g = e.target.closest('tr')?.dataset.g; if (g) { pick(g); if (picked) $('info').scrollIntoView({ block: 'nearest' }); } }; catalogue();

// the cover text, as readable lines
const gk = s => `<span lang="grc">${s.replace(/\[(.*?)\]/g, '<i>[$1]</i>')}</span>`;
const lines = (L, num) => L.filter(x => x[3]).map(([n, , g, en]) => `<li>${num ? `<b>${n}</b>` : ''}${gk(g)}<span>${en}</span></li>`).join('');
$('t-front').innerHTML = FRONT_WORDS.map(([g, en]) => `<li>${gk(g)}<span>${en}</span></li>`).join(''); $('t-back').innerHTML = lines(MANUAL, true); $('t-low').innerHTML = lines(LOWER);

// a true scale bar, measured at the middle of the model
let barKey = '';
function scaleBar() {
  const px = stage.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(orbit.target)), mm = [100, 50, 20, 10, 5].find(m => m * px <= 170) ?? 5, k = mm + ' ' + Math.round(mm * px);
  if (k !== barKey) { barKey = k; $('scale').firstElementChild.style.width = mm * px + 'px'; $('scale').lastElementChild.textContent = mm + ' mm'; }
}

/* loop */
function size() { setLid(lid); const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(view, true); paint(); }
const ro = new ResizeObserver(size); ro.observe(stage);
let prev = performance.now(), wordsAt = 0, shown = NaN, saved = 0;
function draw(now = performance.now()) {
  const T = view === 'then' && era < 3.02 ? FOUND : t; mc.pose(T, egyptDay(EPOCH + T) / 365); if (shown !== t) { words(); shown = t; } gl.render(scene, cam); scaleBar();
  placeTags();
}
// labels sit on their gears, stepping aside where they would overlap, with a line back to the gear
function placeTags() {
  const w = stage.clientWidth, h = stage.clientHeight, done = []; let lines = '';
  const L = [...tags.querySelectorAll('b')].map(b => { if (view === 'real') { const m = mc.real[b.dataset.g]; V.copy(m.userData.c).add(m.position); V.y -= m.userData.low + 6; } else mc.gears[b.dataset.g].getWorldPosition(V); V.project(cam); b.w ??= b.offsetWidth / 2 + 3; return { b, x: (V.x + 1) / 2 * w, y: (1 - V.y) / 2 * h }; }).sort((p, q) => p.x - q.x);
  for (const p of L) {
    let best = null; for (let i = 0; i < 24 && !best; i++) { const y = p.y + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 25; if (y > 16 && y < h - 80 && !done.some(o => Math.abs(o.x - p.x) < o.b.w + p.b.w && Math.abs(o.Y - y) < 24)) best = y; }
    p.Y = best ?? p.y; done.push(p); p.b.style.transform = `translate(${p.x}px,${p.Y}px) translate(-50%,-50%)`; if (Math.abs(p.Y - p.y) > 12) lines += `M${p.x} ${p.y}V${p.Y}`;
  }
  leads.setAttribute('d', lines);
}
function tick(now) {
  requestAnimationFrame(tick); if (!root.isConnected) { prev = now; return; } const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (playing) { set(t + playing * dt); if (t >= MAX) stop(); }
  if (tween) { const u = Math.min(1, (now - tween.s) / tween.d), q = u * u * u * (u * (6 * u - 15) + 10); set(tween.a + (tween.b - tween.a) * q); if (u >= 1) tween = null; }
  if (Math.abs(spread - spreadTo) > .002) { spread += (spreadTo - spread) * (1 - Math.exp(-dt * 5)); if (Math.abs(spread - spreadTo) < .01) spread = spreadTo; mc.explode(spread); dirty = true; }
  if (lid !== lidTo) setLid(Math.abs(lidTo - lid) <= dt * .7 ? lidTo : lid + Math.sign(lidTo - lid) * dt * .7);
  if (eraTo !== null) { const d = eraTo - era, st = dt * .75; setEra(Math.abs(d) <= st ? eraTo : era + Math.sign(d) * st); if (era === eraTo) eraTo = null; }
  if (camTo) { const k = 1 - Math.exp(-dt * 5); cam.position.lerp(camTo.pos, k); orbit.target.lerp(camTo.target, k); const len = camTo.pos.distanceTo(camTo.target); cam.position.sub(orbit.target).setLength(len).add(orbit.target); if (cam.position.distanceTo(camTo.pos) < .6) camTo = null; dirty = true; }
  look.tick(dt); orbit.update(); if (dirty && view !== 'words') { dirty = false; draw(now); }
  if (now - saved > 1500) { saved = now; try { localStorage.antikythera = JSON.stringify({ t }); } catch {} }
}
window.claude?.hot?.snapshot?.(() => ({ t }));
const h0 = location.hash.slice(1); mc.explode(1); setEra(0); setView(VIEWS[h0] ? h0 : 'then', true); size(); info(); requestAnimationFrame(tick);
if (new URLSearchParams(location.search).has('debug')) window.__m = { set, setEra: s => { setEra(s); draw(); }, setView: v => { setView(v, true); draw(); }, follow, pick, draw, cam, orbit, look, mc, readings: () => readings(t, START), get t() { return t; } };

// the real gears follow once the page is up
if (has3D) import('./recovered.js').then(async ({ default: list }) => { const { unpack } = await import('./scan.js'); for (const p of list) mc.addReal(p.g, await unpack(p)); mc.story(view === 'then' ? era : view === 'real' ? -1 : STAGE_END); paint(); catalogue(); info(); document.body.dataset.real = list.length; }).catch(e => console.warn('Real gears did not load', e));

// Mac and iPad get the scan at six times the detail, fetched once the page is up. Phones keep the light one.
if (has3D && Math.min(screen.width, screen.height) >= 700 && 'DecompressionStream' in window) setTimeout(async () => {
  try {
    const [pack, { unpack }] = await Promise.all([import('./fragment-fine.js'), import('./scan.js')]), fine = await unpack(pack);
    mc.refine(fine); document.body.dataset.scan = 'fine'; dirty = true;
  } catch (e) { console.warn('Keeping the light scan', e); }
}, 400);
