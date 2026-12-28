// The timeline page. Everything on it comes from objects.js.
import { OBJECTS, EVENTS } from './objects.js';
const NOW = new Date().getFullYear(), FROM = -2999, num = y => y < 0 ? y + 1 : y;                    // there is no year 0, so BC years move up by one for sums
export const label = n => n > 0 ? 'AD ' + n : 1 - n + ' BC', at = n => (n - FROM) / (NOW - FROM) * 100;
const L = OBJECTS.map(o => ({ ...o, a: num(o.made[0]), b: num(o.made[1]), f: num(o.found) })).sort((p, q) => p.a + p.b - q.a - q.b), th = n => n.toLocaleString('en-GB');
export function state(o, n) {
  if (n < o.a) return ['Not made yet', '']; if (n < o.b) return ['It may exist by now', 'It was made at some point in the thick band'];
  const lo = n - o.b, hi = n - o.a, t = o.then.filter(x => num(x[0]) <= n).pop(); return [hi === 0 ? 'Being made' : (lo === hi ? `${th(lo)} years` : `${th(lo)} to ${th(hi)} years`) + ' old', hi && t ? t[1] : ''];
}
export function timeline(root, start = -195) {
  const marks = []; for (let y = -2999; y <= 2001; y += 500) marks.push(y === 1 ? 1 : y > 0 ? y - 1 : y);
  root.innerHTML = `<div class="in"><h1>Timeline</h1><p class="lead">Drag through 5,000 years to see how old each object was at any moment.</p>
    <div id="when" aria-live="polite"><strong></strong><span></span></div>
    <div class="grid"><div class="line slide"><input id="year" type="range" min="${FROM}" max="${NOW}" step="1" aria-label="Year"></div>
    <div class="line axis" aria-hidden="true">${marks.map((n, i) => `<span style="left:${at(n)}%"${i % 2 ? ' class="odd"' : ''}>${n === 1 || n === 500 ? 'AD ' + n : n > 0 ? n : 1 - n + ' BC'}</span>`).join('')}</div>
    ${L.map((o, i) => `<a class="who" href="#${o.at}"><img src="${o.img}" alt=""><b>${o.name}</b></a><div class="track" data-i="${i}"><div class="line"><i class="life" style="left:${at(o.b)}%"></i><i class="made" style="left:${at(o.a)}%;width:max(4px,${at(o.b) - at(o.a)}%)"></i><i class="found" style="left:${at(o.f)}%"></i><i class="now"></i></div><p><b></b> <span></span></p></div>`).join('')}</div>
    <p class="key"><span><i class="made"></i>When it could have been made</span><span><i class="life"></i>Survives</span><span><i class="found"></i>Found again</span></p>
    <h2>Jump to a moment</h2><div id="jump">${[...EVENTS.map(([y, t]) => [num(y), t]), ...L.flatMap(o => [...(o.a === o.b ? [[o.a, o.name + ' made']] : []), [o.f, o.name + ' found']]), [NOW, 'Today']].sort((p, q) => p[0] - q[0]).map(([n, t]) => `<button data-y="${n}"><b>${label(n)}</b> ${t}</button>`).join('')}</div>
    <h2>Why each one matters</h2><div class="three">${L.map(o => `<article><h3>${o.name}</h3><p>${o.why}</p><p>${o.unique}</p><a href="#${o.at}">Open</a></article>`).join('')}</div></div>`;
  const year = root.querySelector('#year'), big = root.querySelector('#when strong'), small = root.querySelector('#when span');
  function show(n) {
    year.value = n; year.setAttribute('aria-valuetext', label(n)); big.textContent = label(n); small.textContent = n === NOW ? 'Today' : `${th(NOW - n)} years ago`;
    root.querySelectorAll('.track').forEach(t => { const [a, b] = state(L[t.dataset.i], n); t.querySelector('.now').style.left = at(n) + '%'; t.querySelector('p b').textContent = a; t.querySelector('p span').textContent = b; t.classList.toggle('yet', n < L[t.dataset.i].a); });
    root.querySelectorAll('#jump button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === n));
  }
  year.oninput = () => show(+year.value); root.querySelector('#jump').onclick = e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.y); root.querySelector('#when').scrollIntoView({ block: 'nearest' }); } }; show(start);
}
