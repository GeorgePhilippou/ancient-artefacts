// Web fonts load beside the page, never ahead of it: as plain stylesheets they held back the first paint until Google answered.
const sheet = q => new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + q + '&display=swap'; l.onload = l.onerror = r; document.head.append(l); });
window.greekFont = sheet('family=GFS+Neohellenic:wght@400;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600'); sheet('family=Noto+Sans+Egyptian+Hieroglyphs');
// The gallery and its rooms. Each artefact's page and code load only when it is opened.
const ROOMS = {
  mech: { title: 'Antikythera mechanism', at: ['then', 'real', 'front', 'gears', 'apart', 'back', 'covers'], load: () => import('./app.js') },
  rosetta: { title: 'Rosetta Stone', at: ['rosetta', 'rosetta-read', 'rosetta-compare', 'rosetta-code'], load: () => import('./rosetta/room.js') },
  phaistos: { title: 'Phaistos Disc', at: ['phaistos', 'phaistos-signs', 'phaistos-read'], load: () => import('./phaistos/room.js') },
};
const host = document.getElementById('room'), hall = document.getElementById('hall'), made = {};
function open() {
  const h = location.hash.slice(1), key = Object.keys(ROOMS).find(k => ROOMS[k].at.includes(h));
  document.querySelectorAll('#museum a').forEach(a => { const on = (a.dataset.k || undefined) === key; if (on) { a.setAttribute('aria-current', 'page'); const bar = a.closest('nav,#museum'); for (const x of [bar, bar.parentElement]) if (x.scrollWidth > x.clientWidth) x.scrollLeft = a.offsetLeft - 90; } else a.removeAttribute('aria-current'); });
  hall.hidden = !!key; host.hidden = !key; document.title = key ? ROOMS[key].title : 'Ancient artefacts';
  if (!key) return host.replaceChildren();          // a closed room stops drawing
  if (made[key]) { if (made[key].parentNode !== host) host.replaceChildren(made[key]); return; }
  const el = made[key] = document.createElement('div'); el.className = 'room'; el.id = 'room-' + key;
  el.append(document.getElementById('t-' + key).content.cloneNode(true)); host.replaceChildren(el);
  ROOMS[key].load().catch(e => { console.error(e); const p = document.createElement('p'); p.className = 'fail'; p.setAttribute('role', 'alert'); p.textContent = 'This page didn’t load fully. Check the connection and open it again.'; el.prepend(p); delete made[key]; });
}
// the gallery shows both at a similar height; one button brings the mechanism down to its real size beside the stone
const real = document.getElementById('true');
const scale = on => { hall.classList.toggle('real', on); real.setAttribute('aria-pressed', on); document.getElementById('shelf-note').textContent = (on ? 'All at the same scale. The stone is 112 cm tall, the mechanism’s case about 33 cm, and the disc 16 cm across.' : 'Not to scale: next to the stone, the mechanism is enlarged about 3.4 times and the disc about 5 times.') + ' The mechanism’s case is a reconstruction.'; };
real.onclick = () => scale(!hall.classList.contains('real')); scale(false);
// a source number opens the notes at that source, without leaving the room
host.addEventListener('click', e => { const a = e.target.closest('a.ref'); if (!a) return; e.preventDefault(); host.querySelector('#tab-notes').click(); const li = host.querySelector(a.getAttribute('href')); li.scrollIntoView({ block: 'center' }); li.classList.add('hit'); setTimeout(() => li.classList.remove('hit'), 1800); });
addEventListener('hashchange', open); open();
