// The engraved plates, drawn on canvases. Units are millimetres; k is pixels per millimetre.
import * as THREE from './vendor/three.module.js';
import { ECLIPSES } from './start.js';
import { AXES, TAU } from './model.js';
export const PLATE = { w: 186, h: 316, cy: -12 };
export const FRONT = { zIn: 58, zOut: 68.5, eOut: 80 };
export const SPIRAL = { metonic: { r0: 37, pitch: 5.6, turns: 5, cells: 235 }, saros: { r0: 38, pitch: 6.5, turns: 4, cells: 223 } };
export const ZODIAC = [['ΚΡΙΟΣ', 'Aries'], ['ΤΑΥΡΟΣ', 'Taurus'], ['ΔΙΔΥΜΟΙ', 'Gemini'], ['ΚΑΡΚΙΝΟΣ', 'Cancer'], ['ΛΕΩΝ', 'Leo'], ['ΠΑΡΘΕΝΟΣ', 'Virgo'],
  ['ΧΗΛΑΙ', 'Libra'], ['ΣΚΟΡΠΙΟΣ', 'Scorpio'], ['ΤΟΞΟΤΗΣ', 'Sagittarius'], ['ΑΙΓΟΚΕΡΩΣ', 'Capricorn'], ['ΥΔΡΟΧΟΟΣ', 'Aquarius'], ['ΙΧΘΥΕΣ', 'Pisces']];
export const EGYPT = [['ΘΩΘ', 'Thoth'], ['ΦΑΩΦΙ', 'Phaophi'], ['ΑΘΥΡ', 'Hathyr'], ['ΧΟΙΑΚ', 'Choiak'], ['ΤΥΒΙ', 'Tybi'], ['ΜΕΧΕΙΡ', 'Mecheir'], ['ΦΑΜΕΝΩΘ', 'Phamenoth'],
  ['ΦΑΡΜΟΥΘΙ', 'Pharmouthi'], ['ΠΑΧΩΝ', 'Pachon'], ['ΠΑΥΝΙ', 'Payni'], ['ΕΠΙΦΙ', 'Epiphi'], ['ΜΕΣΟΡΗ', 'Mesore'], ['', 'extra days']];
const INK = '#2a1606', FONT = '"GFS Neohellenic", "Helvetica Neue", sans-serif';

// Spiral made of semicircles whose centre steps up and down by a quarter pitch. u is turns from the start, at the bottom.
export function spiralR(s, u) {
  const j = Math.floor(u * 2 + 1e-9), ra = s.r0 + j * s.pitch / 2, R = ra + s.pitch / 4, shift = (j % 2 ? -1 : 1) * s.pitch / 4;
  const c = Math.cos(Math.PI + u * TAU);
  return shift * c + Math.sqrt(R * R - shift * shift * (1 - c * c));
}
function sheet(w, h, k, base) {
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
  const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = base; g.fillRect(0, 0, w, h);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {                    // wear and patina
    const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 20, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, rnd() < .5 ? 'rgba(255,226,160,.07)' : 'rgba(70,40,10,.07)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.strokeStyle = g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'round';
  return [c, g];
}
const pt = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];   // a clockwise from the top
const ring = (g, r, w = .25) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
const spoke = (g, a, r1, r2, w = .2) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pt(a, r1)); g.lineTo(...pt(a, r2)); g.stroke(); };
function arcText(g, s, a, r, size, gap = .16) {
  g.font = `700 ${size}px ${FONT}`; const low = Math.cos(a) < -.05, ws = [...s].map(c => g.measureText(c).width + size * gap);
  let x = -ws.reduce((p, c) => p + c, 0) / 2;
  [...s].forEach((c, i) => { const b = a + (low ? -1 : 1) * (x + ws[i] / 2) / r; g.save(); g.translate(...pt(b, r)); g.rotate(b + (low ? Math.PI : 0)); g.fillText(c, 0, 0); g.restore(); x += ws[i]; });
}
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function frontPlate(k) {
  const [c, g] = sheet(PLATE.w, PLATE.h, k, '#b98d4c'), top = PLATE.cy + PLATE.h / 2;
  g.lineWidth = .5; g.strokeRect(3, 3, PLATE.w - 6, PLATE.h - 6);
  // lines of the star almanac that can be read or safely restored
  const A = ['Α  ΑΙΓΟΚΕΡΩΣ ΑΡΧΕΤΑΙ ΑΝΑΤΕΛΛΕΙΝ', 'ΤΡΟΠΑΙ ΧΕΙΜΕΡΙΝΑΙ', 'Ι  ΚΡΙΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΙΣΗΜΕΡΙΑ ΕΑΡΙΝΗ', 'Λ  ΥΑΔΕΣ ΔΥΝΟΥΣΙΝ ΕΣΠΕΡΙΑΙ', 'Ξ  ΠΛΕΙΑΣ ΕΠΙΤΕΛΛΕΙ ΕΩΙΑ', 'Ρ  ΑΕΤΟΣ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΟΣ'];
  const B = ['Α  ΧΗΛΑΙ ΑΡΧΟΝΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΙΣΗΜΕΡΙΑ ΦΘΙΝΟΠΩΡΙΝΗ', 'Ε  ΣΚΟΡΠΙΟΣ ΑΡΧΕΤΑΙ ΑΝΑΤΕΛΛΕΙΝ', 'Ι  ΤΟΞΟΤΗΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'Μ  ΚΑΡΚΙΝΟΣ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΤΡΟΠΑΙ ΘΕΡΙΝΑΙ', 'Ν  ΩΡΙΩΝ ΑΝΤΕΛΛΕΙ ΕΩΙΟΣ', 'Ξ  ΚΥΩΝ ΑΝΤΕΛΛΕΙ ΕΩΙΟΣ', 'Π  ΛΕΩΝ ΑΡΧΕΤΑΙ ΕΠΙΤΕΛΛΕΙΝ'];
  g.font = `400 5px ${FONT}`; g.textAlign = 'left';
  A.forEach((s, i) => g.fillText(s, 20, 11 + i * 7.1)); B.forEach((s, i) => g.fillText(s, 20, top + 90 + i * 8));
  g.textAlign = 'center';
  g.save(); g.translate(PLATE.w / 2, top);
  g.fillStyle = '#173f43'; g.beginPath(); g.arc(0, 0, FRONT.zIn, 0, TAU); g.fill(); g.fillStyle = INK;
  ring(g, FRONT.zIn, .5); ring(g, FRONT.zOut, .5); ring(g, FRONT.zOut - 3, .2);
  for (let d = 0; d < 360; d++) spoke(g, d * TAU / 360, FRONT.zOut - (d % 10 ? d % 5 ? 1.6 : 2.3 : 3), FRONT.zOut, .16);
  for (let s = 0; s < 12; s++) { spoke(g, s * TAU / 12, FRONT.zIn, FRONT.zOut, .5); arcText(g, ZODIAC[s][0], (s + .5) * TAU / 12, 61.6, 4.6, .08); }
  g.restore(); return tex(c);
}
export function dayRing(k) {
  const R = FRONT.eOut, [c, g] = sheet(2 * R, 2 * R, k, '#d9b878'); g.translate(R, R);
  ring(g, FRONT.zOut + .3, .4); ring(g, R - .3, .4); ring(g, FRONT.zOut + 3.2, .2);
  for (let d = 0; d < 365; d++) spoke(g, d * TAU / 365, FRONT.zOut, FRONT.zOut + (d % 30 ? d % 5 ? 1.5 : 2.3 : 11), d % 30 ? .16 : .4);
  EGYPT.forEach(([s], i) => s && arcText(g, s, (i * 30 + 15) * TAU / 365, 75.6, 4.6, .1));
  return tex(c);
}
export function backPlate(k) {
  const [c, g] = sheet(PLATE.w, PLATE.h, k, '#b98d4c'), top = PLATE.cy + PLATE.h / 2;
  g.lineWidth = .5; g.strokeRect(3, 3, PLATE.w - 6, PLATE.h - 6);
  const at = (a, fn) => { g.save(); g.translate(PLATE.w / 2 - a[0], top - a[1]); fn(); g.restore(); };
  const spiral = (s, cell) => {
    for (const [off, w] of [[0, .9], [-.9, .16]]) { g.lineWidth = w; g.beginPath(); for (let i = 0; i <= s.turns * 180; i++) { const u = i / 180; g.lineTo(...pt(Math.PI + u * TAU, spiralR(s, u) + off)); } g.stroke(); }
    g.lineWidth = .3; g.beginPath(); for (let i = 0; i <= 180; i++) { const u = s.turns - 1 + i / 180; g.lineTo(...pt(Math.PI + u * TAU, spiralR(s, u) + s.pitch)); } g.stroke();
    for (let i = 0; i <= s.cells; i++) {
      const u = Math.min(i / s.cells * s.turns, s.turns - 1e-6), r = spiralR(s, u), a = Math.PI + u * TAU; spoke(g, a, r + .5, r + s.pitch - .9, .2);
      if (i < s.cells) { const v = (i + .5) / s.cells * s.turns; g.save(); g.rotate(Math.PI + v * TAU); g.translate(0, -spiralR(s, v) - s.pitch / 2 + .2); cell(i); g.restore(); }
    }
  };
  at(AXES.n, () => {
    spiral(SPIRAL.metonic, i => { g.font = `${(i + 1) % 5 ? 400 : 700} 2.5px ${FONT}`; g.fillText(i + 1, 0, 0); });
  });
  at(AXES.g, () => spiral(SPIRAL.saros, i => {
    const e = ECLIPSES[i]; g.font = `700 2.7px ${FONT}`;
    if (e.lunar || e.solar) { g.fillStyle = '#7d1f12'; g.fillRect(-1.9, -2.6, 3.8, 5.2); g.fillStyle = '#f6e2b4'; if (e.lunar && e.solar) { g.fillText('Σ', 0, -1.1); g.fillText('Η', 0, 1.4); } else g.fillText(e.lunar ? 'Σ' : 'Η', 0, .2); g.fillStyle = INK; }
    else { g.beginPath(); g.arc(0, 0, .28, 0, TAU); g.fill(); }
  }));
  const small = (a, parts, dir, lines, size) => at(a, () => {
    g.fillStyle = '#d9b878'; g.beginPath(); g.arc(0, 0, 13.2, 0, TAU); g.fill(); g.fillStyle = INK; ring(g, 13.2, .5); ring(g, 7.4, .2);
    for (let i = 0; i < parts; i++) { spoke(g, i * TAU / parts, 0, 13.2, .3); lines[i].forEach((s, j) => arcText(g, s, dir * (i + .5) * TAU / parts, 11.7 - j * 2.6, size, .02)); }
  });
  small(AXES.o, 4, -1, [['ΙΣΘΜΙΑ', 'ΟΛΥΜΠΙΑ'], ['ΝΕΜΕΑ', 'ΝΑΑ'], ['ΙΣΘΜΙΑ', 'ΠΥΘΙΑ'], ['ΝΕΜΕΑ', 'ΑΛΙΕΙΑ']], 2.5);
  small(AXES.q, 4, 1, [['Α'], ['Β'], ['Γ'], ['Δ']], 3.4);
  small(AXES.i, 3, 1, [[''], ['Η'], ['Ις']], 3.6);
  return tex(c);
}
