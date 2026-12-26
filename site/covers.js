// The two bronze covers. Text in [square brackets] is restored by scholars, everything else survives at least in part.
import * as THREE from './vendor/three.module.js';
import { PLATE } from './faces.js';

// line, letters lost at the start, Greek, English (null where too little is left to translate)
export const MANUAL = [
  [2, 0, 'ΤΑΥΤΗΝ Δ'], [3, 0, 'ΔΕΙ Δ ΥΠΟΛΑΒ[ΕΙΝ]', 'and one must suppose'], [9, 11, 'ΝΗΡΜΟΣ'], [10, 11, 'ΕΠΑΚΡΟΥΔ'], [12, 12, 'ΕΜΕΛΑΝΟΤ'], [14, 13, 'Δ ΥΠΟΛΑΒΕΙ[Ν]'],
  [15, 9, 'ΤΟ ΣΦΑΙΡΙΟΝ ΦΕΡΕ', 'the little sphere moves'],
  [16, 0, 'ΠΡΟΕΧΟΝ ΑΥΤΟΥ ΓΝΩΜΟΝΙΟΝ Σ', 'little pointer projecting from it'],
  [17, 0, 'ΦΕΡΕΙΩΝ Η ΜΕΝ ΕΧΟΜΕΝΗ ΤΩΙ ΤΗΣ', '[circum]ferences, the one next to the'],
  [18, 0, 'ΤΟΣ ΤΟ ΔΕ ΔΙ ΑΥΤΟΥ ΦΕΡΟΜΕΝ[ΟΝ]', '[probably Mercury], and the one moving through it'],
  [19, 0, 'ΤΗΣ ΑΦΡΟΔΙΤΗ ΦΩΣΦΟΡΟΥ', 'of Venus, the light-bringer'],
  [20, 0, 'ΤΟΥ [ΦΩ]ΣΦΟΡΟΥ ΠΕΡΙΦΕΡΕΙΑΝ', 'circumference of the light-bringer'],
  [21, 0, 'ΓΝΩΜΩ[Ν] ΚΕΙΤΑΙ ΧΡΥΣΟΥΝ ΣΦΑΙΡΙΟΝ', 'pointer lies a little golden sphere'],
  [22, 0, 'ΗΛΙ[ΟΥ] ΑΚΤΙΝ ΥΠΕΡ ΔΕ ΤΟΝ ΗΛΙΟΝ ΕΣΤΙΝ ΚΥ[ΚΛΟΣ]', 'ray of the Sun, and above the Sun is a circle'],
  [23, 3, '[ΤΟ]Υ ΑΡΕΩΣ ΠΥΡΟΕΝΤΟΣ ΤΟ ΔΕ ΔΙΑΠΟΡΕ[ΥΟΜΕΝΟΝ]', 'of Mars, the fiery one, and the one travelling through'],
  [24, 0, '[ΔΙΟΣ ΦΑ]ΕΘΟΝΤΟΣ ΤΟ ΔΕ ΔΙΑΠΟΡΕΥΟΜΕΝΟΝ', 'of [Jupiter], the radiant one, and the one travelling through'],
  [25, 0, '[ΝΟΥ ΦΑ]ΙΝΟΝΤΟΣ ΚΥΚΛΟΣ ΤΟ ΔΕ ΣΦΑΙΡΙΟΝ', 'circle of [Saturn], the shining one, and the little sphere'],
  [26, 7, 'ΡΑ ΔΕ ΤΟΥ ΚΟΣΜΟΥ ΚΕΙΤΑΙ', 'by the cosmos lies'],
  [27, 10, 'ΜΕΝ ΣΤΟΙΧΕΙΑ ΠΑΡΑΚΕΙΜ[ΕΝΑ]', 'letters set beside'], [28, 13, 'ΑΥΤΑΤΑΙΣΑΣΠΙΔ'], [29, 12, 'ΠΡΟΕΙΡΗΜΕΝΑ', 'already mentioned']];
// lower half, about the back dials; only the lines quoted in the sources used
export const LOWER = [[0, 3, 'ΠΕΡΟΝΗΝ ΟΘΕΝ ΕΞΗΛΚΥΣ[ΘΗ]', 'pin from where it was pulled out'], [1, 3, 'ΤΗΣ ΠΡΩΤΗΣ ΧΩΡΑΣ', 'of the first space'], [5, 8, 'ΣΚΓ', '223, the months of the eclipse dial']];
export const FRONT_WORDS = [['ΣΤΗΡΙΓΜΟΣ', 'stationary point, where a planet seems to stop and turn back'], ['ΜΕΓΙΣΤΟΝ ΑΠΟΣΤΗΜΑ', 'greatest distance from the Sun, for Mercury and Venus'], ['ΑΦΡΟΔΙΤΗ', 'Venus (a tentative reading)'], ['ΥΞΒ', '462, a number in the cycle of Venus'], ['ΥΜΒ', '442, a number in the cycle of Saturn']];

const FONT = '"GFS Neohellenic", "Helvetica Neue", sans-serif', INK = '#1d0f04', RED = '#a3160f', PITCH = 3.45, STEP = 2.4;
function sheet(k, paint) {
  const c = document.createElement('canvas'); c.width = PLATE.w * k; c.height = PLATE.h * k; const g = c.getContext('2d'); g.scale(k, k);
  g.fillStyle = '#c39a5a'; g.fillRect(0, 0, PLATE.w, PLATE.h); g.textBaseline = 'middle'; g.textAlign = 'center';
  g.strokeStyle = 'rgba(60,30,5,.16)'; g.lineWidth = .25; g.beginPath(); for (let r = 0; r < 90; r++) { g.moveTo(3, 5 + r * PITCH + PITCH / 2); g.lineTo(PLATE.w - 3, 5 + r * PITCH + PITCH / 2); } g.stroke();   // where lines of lost text ran
  paint(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function carve(g, row, skip, text) {
  let red = false, x = 4 + skip * STEP; g.font = `700 3.3px ${FONT}`;
  for (const ch of text) { if (ch === '[' || ch === ']') { red = ch === '['; continue; } if (ch === ' ') continue; g.fillStyle = red ? RED : INK; g.fillText(ch, x + STEP / 2, 5 + row * PITCH); x += STEP; }
}
const manual = k => sheet(k, g => { for (const [n, s, t] of MANUAL) carve(g, 12 + n, s, t); for (const [n, s, t] of LOWER) carve(g, 58 + n, s, t); });
const words = k => sheet(k, g => FRONT_WORDS.forEach(([t], i) => {
  g.font = `700 9px ${FONT}`; const w = g.measureText(t).width + 12, y = 62 + i * 48; g.fillStyle = '#c39a5a'; g.fillRect(PLATE.w / 2 - w / 2, y - 9, w, 18);
  g.setLineDash([2, 1.6]); g.strokeStyle = INK; g.lineWidth = .5; g.strokeRect(PLATE.w / 2 - w / 2, y - 9, w, 18); g.setLineDash([]); g.fillStyle = INK; g.fillText(t, PLATE.w / 2, y); }));

export function buildCovers(k) {
  const root = new THREE.Group(), bronze = new THREE.MeshStandardMaterial({ color: '#8d6228', metalness: .5, roughness: .4 }), wood = new THREE.MeshStandardMaterial({ color: '#6b3f22', roughness: .72 });
  const make = (map, side) => {                       // side 1: writing faces out (front). -1: writing faces in (back)
    const g = new THREE.Group(), box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + PLATE.cy, z); g.add(b); return b; }, W = PLATE.w + 10, H = PLATE.h + 10;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(PLATE.w, PLATE.h), new THREE.MeshStandardMaterial({ map, metalness: .25, roughness: .6 })); face.position.set(0, PLATE.cy, .8); g.add(face);
    box(PLATE.w, PLATE.h, 1.4, 0, 0, 0, bronze); if (side < 0) box(W, H, 3, 0, 0, -2.3, wood);
    const d = 17, z = side > 0 ? -d / 2 + .7 : d / 2 - .8;
    for (const [w, h, x, y] of [[5, H, W / 2 - 2.5, 0], [5, H, -W / 2 + 2.5, 0], [W, 5, 0, H / 2 - 2.5], [W, 5, 0, -H / 2 + 2.5]]) box(w, h, d, x, y, z, wood);
    if (side < 0) box(16, 5, 1.6, -W / 2 + 16, -H / 2 + 2.5, d - .2, bronze);   // the one sliding catch that is attested
    root.add(g); return g;
  };
  return { root, front: make(words(k), 1), back: make(manual(k), -1) };
}
