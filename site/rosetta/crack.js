// Crack the code: match royal names sign by sign, in the order Budge describes.
const S = { p: ['𓊪', 'mat', 'P'], t: ['𓏏', 'loaf', 'T'], o: ['𓍯', 'lasso', 'O'], l: ['𓃭', 'lion', 'L'], m: ['𓐝', 'bar', 'M'], ee: ['𓇋𓇋', 'two reeds', 'E'], s: ['𓋴', 'cloth', 'S'], q: ['𓈎', 'slope', 'K'], e: ['𓇋', 'reed', 'E'], a: ['𓄿', 'vulture', 'A'], d: ['𓂧', 'hand', 'T'], r: ['𓂋', 'mouth', 'R'], egg: ['𓆇', 'egg', ''], k: ['𓎡', 'basket', 'K'], n: ['𓈖', 'water', 'N'], ra: ['𓇳', 'sun', 'RA'], ms: ['𓄟', 'three skins', 'MES'] };
// columns of the ring, each a list of [slot id, sign]
const ROUNDS = [
  { title: 'The king', ring: [['p', 't'], ['o'], ['l', 'm'], ['ee'], ['s']], known: '', letters: 'PTOLMES',
    ask: 'The Greek text names one king, Ptolemy, so the ring should hold his name. The Egyptians spelled it P, T, O, L, M, E, S. Read from the left, top sign before the one below. Give each sign its letter.',
    done: 'PTOLMES. The signs spell sounds, and most vowels are left out. But one name could be luck, so it needs a test.' },
  { title: 'The queen', ring: [['q'], ['l'], ['e'], ['o'], ['p'], ['a'], ['d', 'r'], ['a2'], ['t', 'egg']], known: 'l e o p t egg', letters: 'KATR',
    ask: 'This ring is on an obelisk from Philae. Its Greek text names Ptolemy and a queen. Your letters are already in place. Who is she?',
    who: ['Berenice', 'Cleopatra', 'Arsinoe'], is: 'Cleopatra', no: { Berenice: 'Berenice has no L, O or P.', Arsinoe: 'Arsinoe has no L, and no P.' }, yes: 'Cleopatra fits: L, E, O and P fall just where they should. Now give the other signs their letters.',
    done: 'KLEOPATRA. The hand and the loaf both write T, so one sound can have two signs. The loaf and egg at the end mark a woman’s name.' },
  { title: 'The conqueror', ring: [['a'], ['l'], ['k'], ['s'], ['e'], ['n'], ['d'], ['r'], ['s2']], known: 'a l s e d r s2', letters: 'KN',
    ask: 'Two names have given you ten sounds. Try them on a ring no one has explained to you.', who: ['Caesar', 'Philip', 'Alexander'], is: 'Alexander', no: { Caesar: 'Caesar has no L or T.', Philip: 'Philip has no S, T or R in the middle.' }, yes: 'Alexander, or Aleksandros in Greek. Two signs are still blank.',
    done: 'ALKSENTRS. The method works on a new name. But all three are Greek names. Did Egyptians write their own words this way?' },
  { title: 'The pharaoh', ring: [['ra'], ['ms'], ['s'], ['s2']], known: 's s2', letters: ['RA', 'MES'],
    ask: 'This name is on temples built long before the Greeks came. It ends S, S. The first sign is a sun, and in Coptic, the last form of Egyptian, the sun is “re”. Who is it?', who: ['Thutmose', 'Ramesses', 'Darius'], is: 'Ramesses', no: { Thutmose: 'Thutmose starts with an ibis, the bird of the god Thoth.', Darius: 'Darius does not start with the sun, and has only one S.' }, yes: 'Ramesses. Now give the first two signs their sounds.',
    done: 'RA-MES-S-S. This was Champollion’s breakthrough in 1822. Some signs stand for one sound, some for a whole word or group of sounds, and Egyptians had always written that way.' },
];
export function crack(el) {
  let round = 0, begun = false, got = {}, at = null, named = false, msg = ''; const best = new Set();
  const sign = id => S[id.replace('2', '')], order = r => r.ring.flat(), start = i => { round = i; const r = ROUNDS[i]; got = {}; for (const k of r.known.split(' ').filter(Boolean)) got[k] = 1; named = !r.who; msg = ''; at = order(r).find(k => !got[k]); };
  const done = () => order(ROUNDS[round]).every(k => got[k]);
  function draw(focus) {
    if (!begun) { el.innerHTML = `<div class="in intro"><h2>How were hieroglyphs read again?</h2><p>For some 1,400 years nobody could read them. This is a short version of the puzzle Jean-François Champollion solved in 1822.</p><div class="ring" aria-hidden="true">${ROUNDS[0].ring.map(c => `<div>${c.map(k => `<span class="sign"><span class="hg">${S[k][0]}</span></span>`).join('')}</div>`).join('')}</div><ol><li>Hieroglyphs put a ring around a royal name.</li><li>The Greek on the stone tells you whose name it is.</li><li>So you can work out which sound each sign makes, then use those sounds to read other names.</li></ol><button class="main" data-begin>Start with the king’s name</button></div>`; return; }
    const r = ROUNDS[round], end = done(); if (end) best.add(round);
    const slot = id => { const [g, name, L] = sign(id), on = got[id]; return `<button class="sign${id === at && named && !end ? ' at' : ''}" data-id="${id}" aria-label="${name} sign${on ? ', ' + (L || 'marks a woman') : ', unknown'}"${on || !named ? ' disabled' : ''}><span class="hg">${g}</span><b>${on ? L || '♀' : '?'}</b></button>`; };
    el.innerHTML = `<div class="in"><ol class="rounds">${ROUNDS.map((x, i) => `<li><button data-r="${i}"${i === round ? ' aria-current="step"' : ''}${i > best.size ? ' disabled' : ''}>${x.title}</button></li>`).join('')}</ol>
      <p class="ask">${r.ask}</p>
      <div class="ring" role="group" aria-label="Royal name in a ring">${r.ring.map(c => `<div>${c.map(slot).join('')}</div>`).join('')}</div>
      <p class="msg" aria-live="polite">${end ? r.done : msg}</p>
      <div class="keys">${end ? round < ROUNDS.length - 1 ? '<button class="main" data-next>Next name</button>' : '<button class="main" data-r="0">Start again</button>' : named ? [...r.letters].sort().map(x => `<button data-l="${x}">${x}</button>`).join('') : r.who.map(x => `<button data-w="${x}">${x}</button>`).join('')}</div>
      <p class="tip">${end || !named ? '' : `Which sound is the ${sign(at)[1]}?`}</p></div>`;
    if (focus) el.querySelector(focus)?.focus({ preventScroll: true });
  }
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const r = ROUNDS[round], d = b.dataset;
    if ('begin' in d) { begun = true; draw('.keys button'); el.scrollTop = 0; } else if ('next' in d) { start(round + 1); draw('.keys button'); el.scrollTop = 0; } else if (d.r) { if (+d.r === 0 && done() && round === ROUNDS.length - 1) best.clear(); start(+d.r); draw('.keys button'); }
    else if (d.w) { if (d.w === r.is) { named = true; msg = r.yes; } else msg = r.no[d.w]; draw(d.w === r.is ? '.keys button' : `[data-w="${d.w}"]`); }
    else if (d.id) { at = d.id; msg = ''; draw('.keys button'); }
    else if (d.l) {
      const [, name, L] = sign(at);
      if (d.l === L) { for (const k of order(r)) if (sign(k)[0] === sign(at)[0]) got[k] = 1; msg = `The ${name} is ${L}.`; at = order(r).find(k => !got[k]); draw(done() ? '.main' : `[data-l="${d.l}"]`); }
      else { const name = r.is ?? 'Ptolemy'; msg = `Not ${d.l}. Count along the name ${name === 'Ptolemy' ? 'Ptolmes' : { Cleopatra: 'Kleopatra', Alexander: 'Aleksandros', Ramesses: 'Ra-mes-s-s' }[name]} to this place.`; draw(`[data-l="${d.l}"]`); }
    }
  };
  start(0); draw(); return { start: i => { begun = true; start(i); draw(); }, get round() { return round; } };
}
export const SIGNS = S;
