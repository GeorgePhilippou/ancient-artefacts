// The timeline page. Everything on it comes from objects.js.
import { OBJECTS, EVENTS } from './objects.js';
const NOW = new Date().getFullYear(), FROM = -2999, num = y => y < 0 ? y + 1 : y;                    // there is no year 0, so BC years move up by one for sums
export const label = n => n > 0 ? 'AD ' + n : 1 - n + ' BC', at = n => (n - FROM) / (NOW - FROM) * 100;
const L = OBJECTS.map(o => ({ ...o, a: num(o.made[0]), b: num(o.made[1]), f: num(o.found) })).sort((p, q) => p.a + p.b - q.a - q.b), th = n => n.toLocaleString('en-GB');
const near = n => Math.round(n / 50) * 50, span = o => o.a < 1 && o.b < 1 ? `${1 - o.a} and ${1 - o.b} BC` : `${label(o.a)} and ${label(o.b)}`;
// where the object is in year n, and how old: [stage, where, age]
export function state(o, n) {
  if (n < o.a) return ['yet', 'Not made yet', ''];
  if (n < o.b) return ['maybe', 'Perhaps not made yet', `Experts can only date it to between ${span(o)}`];
  if (n === o.a) return ['is', o.born ?? 'Made this year', ''];
  const lo = n - o.b, hi = n - o.a, t = o.then.filter(x => num(x[0]) <= n).pop();
  return ['is', t ? t[1] : '', lo === hi ? `${th(lo)} year${lo === 1 ? '' : 's'} old` : near(lo) ? `About ${th(near(lo))} to ${th(near(hi))} years old` : `Up to ${th(near(hi))} years old`];
}
export function timeline(root, start = NOW) {
  const marks = []; for (let y = -2999; y <= 2001; y += 500) marks.push(y === 1 ? 1 : y > 0 ? y - 1 : y);
  root.innerHTML = `<div class="in"><h1>Timeline</h1><p class="lead">Drag the slider to any year to see where each object was, and how old it was.</p>
    <div class="head"><div id="when" aria-live="polite"><strong></strong><span></span></div>
    <div class="grid"><div class="line slide"><input id="year" type="range" min="${FROM}" max="${NOW}" step="1" aria-label="Year"></div>
    <div class="line axis" aria-hidden="true">${marks.map((n, i) => `<span style="left:${at(n)}%"${i % 2 ? ' class="odd"' : ''}>${n === 1 || n === 500 ? 'AD ' + n : n > 0 ? n : 1 - n + ' BC'}</span>`).join('')}</div></div></div>
    <p class="key"><span><i class="made"></i>Made at some point in this time</span><span><i class="life"></i>In use, buried or lost</span><span><i class="found"></i>Found again</span><span><i class="kept"></i>Known since then</span></p>
    <div class="grid">${L.map((o, i) => `<a class="who" href="#${o.at}"><img src="${o.img}" alt=""><b>${o.name}</b></a><div class="track" data-i="${i}"><div class="line"><i class="life" style="left:${at(o.b)}%"></i><i class="made" style="left:${at(o.a)}%;width:max(4px,${at(o.b) - at(o.a)}%)"></i><i class="kept" style="left:${at(o.f)}%"></i><i class="found" style="left:${at(o.f)}%"></i><i class="now"></i></div><p><em></em> <b></b> <span></span></p><dl>${['Made', 'Found', 'Now'].map((k, j) => `<div><dt>${k}</dt><dd>${o.trail[j][0]}${o.trail[j][1] ? `<small>${o.trail[j][1]}</small>` : ''}</dd></div>`).join('')}</dl></div>`).join('')}</div>
    <h2>Jump to a moment</h2><div id="jump">${[...EVENTS.map(([y, t]) => [num(y), t]), ...L.flatMap(o => [...(o.a === o.b ? [[o.a, o.name + ' made']] : []), [o.f, o.name + ' found']]), [NOW, 'Today']].sort((p, q) => p[0] - q[0]).map(([n, t]) => `<button data-y="${n}"><b>${label(n)}</b> ${t}</button>`).join('')}</div>
    <h2>Why each one matters</h2><div class="three">${L.map(o => `<article><h3>${o.name}</h3><p>${o.why}</p><p>${o.unique}</p><a href="#${o.at}">Open</a></article>`).join('')}</div></div>`;
  const year = root.querySelector('#year'), big = root.querySelector('#when strong'), small = root.querySelector('#when span');
  function show(n) {
    year.value = n; year.setAttribute('aria-valuetext', label(n)); big.textContent = label(n); small.textContent = n === NOW ? 'Today' : `${th(NOW - n)} years ago`;
    root.querySelectorAll('.track').forEach(t => { const [k, a, b] = state(L[t.dataset.i], n); t.querySelector('.now').style.left = at(n) + '%'; t.querySelector('p em').textContent = n === NOW ? 'Today:' : `In ${label(n)}:`; t.querySelector('p b').textContent = a + '.'; t.querySelector('p span').textContent = b && b + '.'; t.dataset.is = t.previousElementSibling.dataset.is = k; });
    root.querySelectorAll('#jump button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === n));
  }
  year.oninput = () => show(+year.value); root.querySelector('#jump').onclick = e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.y); root.scrollTop = 0; } }; show(start);
}
