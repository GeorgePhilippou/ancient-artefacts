// "Side by side" for the disc: what is stamped, what the pictures show, and how far reasoning can take us.
import { GROUPS, NAMES, glyph } from './text.js';
const all = ['A', 'B'].flatMap(s => GROUPS[s].map((g, i) => ({ id: s + (i + 1), side: s, ...g, key: g.signs.join(' ') }))), count = n => all.reduce((t, g) => t + g.signs.filter(x => x === n).length, 0);
const ph = L => `<span class="ph">${L.map(n => n ? glyph(n) : '?').join('')}</span>`;
// kinds of sign: [number, what else it could be]
const KINDS = [
  ['People', [[1, 'A man walking or running'], [2, 'A head with a crest of feathers or hair'], [3, 'A bald head with marks on the cheek'], [4, 'A man with his arms behind his back'], [5, 'A small standing figure'], [6, 'A woman in a full skirt']]],
  ['Animals and parts of them', [[26, 'An animal’s horn'], [27, 'A skin stretched out flat'], [28, 'A leg with a hoof'], [29, 'A cat’s head'], [30, 'A ram’s head'], [31, 'A bird in flight, carrying something'], [32, 'A standing bird'], [33, 'A fish'], [34, 'An insect seen from above'], [40, 'Perhaps the back of an ox']]],
  ['Plants', [[35, 'A branch or a tree'], [36, 'A branch with leaves or fruit'], [37, 'A flower on a long stem'], [38, 'A flower with eight petals, or a star'], [39, 'A lily, or a crocus']]],
  ['Clothes and weapons', [[7, 'A helmet, a bell or a breast'], [8, 'A hand wrapped for boxing'], [9, 'A pointed hat'], [10, 'An arrow'], [11, 'A bow'], [12, 'A round shield, or a loaf'], [13, 'A club with studs'], [14, 'Handcuffs, or two hills'], [22, 'A sling, or a forked stick']]],
  ['Tools and things', [[15, 'A pick for digging'], [16, 'A saw or a knife'], [17, 'A lid'], [18, 'A boomerang, or a carpenter’s square'], [19, 'A plane, or a forked branch'], [20, 'A big jar, or a shell'], [21, 'A comb, or the plan of a building'], [23, 'A column, or a mallet'], [24, 'A beehive, or a house on posts'], [25, 'A ship with a high bow'], [41, 'A flute, or a bone'], [42, 'A grater'], [43, 'A strainer'], [44, 'A small axe'], [45, 'Flowing water']]]];
const SHAPE = 'PQRSTRPQR'.split(''), REFRAIN = all.slice(13, 22);        // groups A14 to A22
const REASON = [
  ['45 different signs', 'Each sign is probably a syllable, like “ka” or “to”', 'Likely', 'Too many for an alphabet, too few for a picture for every word.'],
  ['61 groups of 2 to 7 signs', 'Each group is probably one word, or a short phrase', 'Likely', 'Most groups have 3 to 5 signs, about the length of a word written in syllables.'],
  [ph([2, 12]) + ' starts 13 groups', 'It could mark a kind of word, such as a person’s name or a title', 'Possible', 'It is always first, and 12 of the 13 are on side A. So side A may name many people.'],
  ['Nine groups that run P Q R S T R P Q R', 'It could be a verse with a chorus: a hymn, a prayer or a spell', 'Possible', 'Lists of goods rarely repeat like this. Songs and prayers do.'],
  ['A scratched stroke under the last sign of 18 groups', 'It could mark the end of a line, or a sound left out', 'Possible', 'It was added by hand, so someone thought it was needed.'],
  ['No signs that look like numbers', 'It is probably not a list or a bill', 'Possible', 'Most clay tablets from Crete are accounts, and those are full of numbers.'],
  ['A cat, a ship, a bee', 'They probably do not mean cat, ship and bee', 'Likely', 'If signs stand for sounds, a picture gives its sound and not its meaning, as in a rebus.']];
const rows = s => all.filter(g => g.side === s).map(g => { const twin = all.filter(x => x !== g && x.key === g.key).map(x => x.id); return `<tr><th>${g.id}</th><td>${ph(g.signs)}</td><td>${g.signs.map(n => n ? NAMES[n - 1].toLowerCase() : 'lost').join(', ')}${g.stroke ? ' <i>+ stroke</i>' : ''}${twin.length ? `<small>Same as ${twin.join(' and ')}</small>` : ''}</td></tr>`; }).join('');
export function sides(el, side = 'A') {
  el.innerHTML = `<div class="in"><h2>Side by side</h2><p>For the other objects here, this page shows the original beside its translation. For the disc there is no translation to show. What follows is what can be seen, and what can fairly be guessed from it.</p>
  <h2>What it could say</h2><p>None of this is a reading. It is reasoning from the counts and patterns, and new finds could overturn it.</p>
  <div class="scroller"><table class="kinds reason"><thead><tr><th>What we can see</th><th>What it could mean</th><th>How sure</th><th>Why</th></tr></thead><tbody>${REASON.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div>
  <h2>The chorus</h2><p>Groups A14 to A22, in order. Each letter stands for one group of signs, and groups with the same letter are identical. Think of P Q R as a chorus that comes back, with R also closing the part between.</p>
  <ol class="chorus">${REFRAIN.map((g, i) => `<li data-l="${SHAPE[i]}"><b>${SHAPE[i]}</b>${ph(g.signs)}<small>${g.id}</small></li>`).join('')}</ol>
  <h2>The whole text, group by group</h2><p>On the left, the signs. On the right, what the pictures are called. The names are nicknames, not a translation.</p>
  <div class="two" role="group" aria-label="Side of the disc"><button data-s="A">Side A</button><button data-s="B">Side B</button></div>
  <div class="scroller"><table class="groups"><thead><tr><th>Group</th><th>Signs</th><th>What they show</th></tr></thead><tbody></tbody></table></div>
  <h2>The 45 signs, by kind</h2><p>What each picture seems to show, and how often it is stamped. Many could be more than one thing.</p>
  ${KINDS.map(([t, L]) => `<h3>${t}</h3><ul class="signlist">${L.map(([n, d]) => `<li><span class="ph">${glyph(n)}</span><div><b>${NAMES[n - 1]}</b> <small>× ${count(n)}</small><br>${d}</div></li>`).join('')}</ul>`).join('')}</div>`;
  const pick = s => { el.querySelector('.groups tbody').innerHTML = rows(s); el.querySelectorAll('.two button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s)); }; el.querySelector('.two').onclick = e => { if (e.target.dataset.s) pick(e.target.dataset.s); }; pick(side);
}
export const CHECK = { KINDS, SHAPE, REFRAIN, all };
