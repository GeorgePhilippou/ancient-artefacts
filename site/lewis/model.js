// Unpacks the scanned pieces and lays out the board. Sizes in millimetres.
import * as THREE from '../vendor/three.module.js';
import { PARTS, DATA } from './mesh.js';
export const SQ = 62; const RED = '#cf5a48';
const pic = (name, big) => new Promise((ok, no) => new THREE.TextureLoader().load(new URL(name + (big ? '' : '-s') + '.webp', import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; ok(t); }, undefined, no));
export const sharp = async m => { if (m.userData.sharp) return; m.userData.sharp = true; try { m.material.map = await pic(m.name, true); return true; } catch { m.userData.sharp = false; } };
export async function build() {
  const raw = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)).buffer, shapes = {}, maps = {}, group = new THREE.Group(), board = new THREE.Group();
  for (const [k, p] of Object.entries(PARTS)) { const q = new Uint16Array(raw, p.at, p.v * 3), u = new Uint16Array(raw, p.at + p.v * 6, p.v * 2), pos = new Float32Array(p.v * 3); for (let i = 0; i < pos.length; i++) pos[i] = p.lo[i % 3] + q[i] / 65535 * p.span[i % 3]; const g = shapes[k] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, p.at + p.v * 10, p.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); }
  await Promise.all(Object.keys(PARTS).map(async k => maps[k] = await pic(k)));
  const skin = (k, color = '#fff') => new THREE.MeshBasicMaterial({ map: maps[k], color, side: THREE.DoubleSide });
  const c = document.createElement('canvas'); c.width = c.height = 128; { const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 10, 64, 64, 64); f.addColorStop(0, '#0009'); f.addColorStop(.6, '#0004'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); } const soft = new THREE.CanvasTexture(c);
  const shade = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7, d * 1.9), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .4; return m; };
  const solo = {}; for (const k of Object.keys(PARTS)) { const m = solo[k] = new THREE.Mesh(shapes[k], skin(k)); m.name = k; m.add(shade(PARTS[k].span[0], PARTS[k].span[2])); group.add(m); }
  // the board
  const M = new THREE.Matrix4(), tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(SQ - .8, 6, SQ - .8), new THREE.MeshBasicMaterial(), 64), spot = (f, r, y = 0) => new THREE.Vector3((f - 3.5) * SQ, y, (3.5 - r) * SQ);
  for (let i = 0; i < 64; i++) { const f = i % 8, r = i >> 3; tiles.setMatrixAt(i, M.makeTranslation(spot(f, r, -3))); tiles.setColorAt(i, new THREE.Color((f + r) % 2 ? '#d2d2d2' : '#7d7d7d')); }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(SQ * 8 + 24, 12, SQ * 8 + 24), new THREE.MeshBasicMaterial({ color: '#2b2b2b' })); rim.position.y = -7; board.add(rim, tiles);
  const army = new THREE.Group(), sides = [[0, '#fff', ['warder', 'knight', 'bishop', 'queen2', 'king1', 'bishop', 'knight', 'warder'], 'pawn4'], [7, RED, ['berserker', 'knight', 'bishop', 'queen4', 'king3', 'bishop', 'knight', 'berserker'], 'pawn1']];
  for (const [row, color, back, pawn] of sides) for (let f = 0; f < 8; f++) for (const [k, r] of [[back[f], row], [pawn, row ? 6 : 1]]) { const m = new THREE.Mesh(shapes[k], skin(k, color)); m.position.copy(spot(f, r)); m.rotation.y = row ? 0 : Math.PI; m.add(shade(PARTS[k].span[0], PARTS[k].span[2])); army.add(m); }
  const lone = {}; for (const [kind, k] of [['king', 'king1'], ['queen', 'queen2'], ['bishop', 'bishop'], ['knight', 'knight'], ['rook', 'warder'], ['pawn', 'pawn4']]) { const m = lone[kind] = new THREE.Mesh(shapes[k], skin(k)); m.rotation.y = kind === 'knight' ? .5 : 0; m.visible = false; m.add(shade(PARTS[k].span[0], PARTS[k].span[2])); board.add(m); }
  const dot = (r, y, color) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, y, 40), new THREE.MeshBasicMaterial({ color }), 32); m.count = 0; m.frustumCulled = false; board.add(m); return m; }, dots = [dot(18, 1.6, '#fff'), dot(13, 2.6, '#000')];
  const mark = list => dots.forEach(d => { list.forEach(([f, r], i) => d.setMatrixAt(i, M.makeTranslation(spot(f, r, .8)))); d.count = list.length; d.instanceMatrix.needsUpdate = true; });
  board.add(army); return { group, board, solo, army, lone, mark, spot, tiles };
}
