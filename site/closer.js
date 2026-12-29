// Looking closer, shared by every room: scroll or pinch zooms to the point of the surface under the pointer, and once close, dragging slides along the surface.
import * as THREE from './vendor/three.module.js';
export function closer({ canvas, stage, cam, orbit, scene, min, reset, start, calm }) {
  orbit.enableZoom = false; orbit.enablePan = false; orbit.minDistance = 1;
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), plane = new THREE.Plane(), dir = new THREE.Vector3(), home = { to: new THREE.Vector3(), d: 1 }, box = new THREE.Box3(), A = new THREE.Vector3(), B = new THREE.Vector3(), seen = new THREE.Vector3();
  let P = null, spot = null, rest = 0, when = 0, move = true, close = false, held = 0;

  /* what is under a point of the screen */
  const solid = limit => { const L = []; (function walk(o) { if (!o.visible) return; if (o.isMesh && [o.material].flat()[0].depthWrite !== false && !(limit && (o.geometry.index?.count ?? o.geometry.attributes.position.count) > limit)) L.push(o); o.children.forEach(walk); })(scene); return L; };
  const aim = (x, y) => { const r = canvas.getBoundingClientRect(); at.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); cam.updateMatrixWorld(); ray.setFromCamera(at, cam); ray.near = 0; ray.far = Infinity; };
  const face = p => plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(dir), p);
  function touch(x, y) {
    aim(x, y); const L = solid(), h = ray.intersectObjects(L, false)[0]; box.makeEmpty(); for (const o of L) box.expandByObject(o); box.expandByPoint(home.to);
    return h ? h.point.clone() : ray.ray.intersectPlane(face(orbit.target), new THREE.Vector3()) ?? orbit.target.clone();      // beside the object: level with its middle
  }
  const middle = () => { const r = canvas.getBoundingClientRect(); A.copy(orbit.target).project(cam); return [r.left + (A.x + 1) / 2 * r.width, r.top + (1 - A.y) / 2 * r.height]; };

  /* moving the camera */
  const shift = v => { cam.position.add(v); orbit.target.add(v); };
  const fence = () => { if (box.isEmpty()) return; box.clampPoint(orbit.target, B); shift(B.sub(orbit.target)); };
  function scale(f, p) {                              // everything shrinks towards p, so p stays exactly where it is on the screen
    const was = cam.position.distanceTo(orbit.target), deep = cam.position.distanceTo(p);
    if (f < 1) f = Math.min(1, Math.max(f, min / deep)); else f = Math.max(1, Math.min(f, home.d * 1.5 / was));
    A.copy(orbit.target).sub(home.to); for (const v of [cam.position, orbit.target]) v.sub(p).multiplyScalar(f).add(p);
    if (f > 1) { const z = was / home.d, k = z < .999 ? Math.min(1, Math.max(0, (1 - z * f) / (1 - z))) : 0; shift(A.multiplyScalar(k).add(home.to).sub(orbit.target)); }       // going out, drift back to the middle
    else fence();
    tell();
  }
  const pin = (p, x, y) => { aim(x, y); if (!ray.ray.intersectPlane(face(p), B)) return; shift(B.sub(p).negate()); fence(); tell(); };       // slide until p is under the pointer
  function guard() {                                  // never inside an object, never right against one
    if (!close || seen.equals(cam.position)) return; const L = solid(3e5), n = new THREE.Vector3(), sides = L.map(o => o.material.side); L.forEach(o => o.material.side = THREE.DoubleSide);
    cam.getWorldDirection(dir); ray.near = 0; ray.far = Infinity; ray.set(cam.position, B.copy(dir).negate()); const out = ray.intersectObjects(L, false)[0];
    if (out && n.copy(out.face.normal).transformDirection(out.object.matrixWorld).dot(B) > 0) cam.position.addScaledVector(dir, -out.distance - min);
    else { ray.set(cam.position, dir); const h = ray.intersectObjects(L, false)[0]; if (h && h.distance < min * .5) cam.position.addScaledVector(dir, h.distance - min * .5); }
    L.forEach((o, i) => o.material.side = sides[i]); seen.copy(cam.position);
  }

  /* the small row of buttons */
  const bar = document.createElement('div'); bar.className = 'closer'; bar.innerHTML = '<button data-c="in" aria-label="Zoom in">+</button><button data-c="out" aria-label="Zoom out">−</button><span>Scroll or pinch on any part to look closer</span><div role="group" aria-label="Dragging" hidden><button data-c="move">Move</button><button data-c="turn">Turn</button></div><button data-c="all" hidden>Whole view</button>';
  canvas.after(bar); const [note, pair, all] = [bar.querySelector('span'), bar.querySelector('div'), bar.querySelector('[data-c=all]')];
  const panes = [...stage.querySelectorAll('#story,#hint,#play')], sit = () => { const p = panes.find(p => p.offsetHeight); bar.hidden = !p; if (p) bar.style.bottom = p.offsetHeight + 12 + 'px'; }, ro = new ResizeObserver(sit); panes.forEach(p => ro.observe(p));
  function tell() {
    const z = cam.position.distanceTo(orbit.target) / home.d, now = z < (close ? .85 : .8); if (now && !close) { move = true; note.hidden = true; } close = now;
    const slide = close && move; if (held < 2) orbit.enableRotate = !slide; canvas.classList.toggle('slide', slide); pair.hidden = !close; all.hidden = !close && orbit.target.distanceTo(home.to) < home.d * .01;
    bar.classList.toggle('on', !all.hidden); for (const b of pair.children) b.setAttribute('aria-pressed', (b.dataset.c === 'move') === move);
  }
  bar.onclick = e => { const c = e.target.dataset.c; if (!c) return; start(); if (c === 'all') { rest = 0; reset(); } else if (c === 'move' || c === 'turn') { move = c === 'move'; tell(); } else { cam.updateMatrixWorld(); P = touch(...middle()); spot = null; push(c === 'in' ? -.45 : .45); } };

  /* wheel and trackpad */
  const push = l => { rest = Math.max(-2, Math.min(2, rest + l)); if (calm) { scale(Math.exp(rest), P); rest = 0; } };
  const find = e => { const t = performance.now(); if (!P || !spot || t - when > 300 || Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) > 4) { P = touch(e.clientX, e.clientY); spot = [e.clientX, e.clientY]; } when = t; };
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (!orbit.enabled) return; start(); find(e); const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1); push(Math.max(-.35, Math.min(.35, d * (e.ctrlKey ? .01 : .0022)))); }, { passive: false });
  let g = 1; const fingers = new Map();               // Safari on a Mac sends a trackpad pinch as its own kind of event
  canvas.addEventListener('gesturestart', e => { e.preventDefault(); g = 1; }); canvas.addEventListener('gestureend', e => e.preventDefault());
  canvas.addEventListener('gesturechange', e => { e.preventDefault(); if (fingers.size || !(e.scale > 0)) return; start(); find(e); push(Math.log(g / e.scale)); g = e.scale; });

  /* fingers and mouse */
  let grip = null; const mid = () => { const [a, b = a] = [...fingers.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
  const regrip = () => { grip = null; if (!fingers.size) return; const [x, y, d] = mid(); if (fingers.size > 1 || fingers.slide || (close && move)) grip = { p: touch(x, y), d }; };
  canvas.addEventListener('pointerdown', e => { rest = 0; P = null; if (!fingers.size) { held = 0; api.pinched = false; } fingers.set(e.pointerId, [e.clientX, e.clientY]); fingers.slide = e.button === 1 || e.button === 2 || e.shiftKey; held = Math.max(held, fingers.size); if (held > 1) { orbit.enableRotate = false; api.pinched = true; } regrip(); });
  canvas.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (!grip) return; const [x, y, d] = mid(); if (fingers.size > 1 && d > 0 && grip.d > 0) { scale(grip.d / d, grip.p); grip.d = d; } pin(grip.p, x, y); });
  const up = e => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size) { held = 0; tell(); } regrip(); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, up);

  const api = {
    pinched: false, get close() { return close; }, touch, middle,
    home(pos, to) { home.to.copy(to); home.d = pos.distanceTo(to); rest = 0; P = null; tell(); },       // where this view starts, and where "Whole view" goes
    grow(k, dy = 0) { home.d *= k; home.to.y += dy; },
    part: () => Math.min(1, cam.position.distanceTo(orbit.target) / home.d),
    tick(dt) { if (rest && P) { let l = rest * (1 - Math.exp(-dt * 16)); if (Math.abs(rest) < .002) l = rest; rest -= l; scale(Math.exp(l), P); } guard(); if (close || !all.hidden) tell(); },
  };
  return api;
}
