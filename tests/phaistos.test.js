import test from 'node:test'; import assert from 'node:assert'; import { GROUPS, TURN, NAMES } from '../site/phaistos/text.js';
test('the disc has the published numbers of groups and signs', () => {
  const n = s => GROUPS[s].flatMap(g => g.signs); assert.deepEqual([GROUPS.A.length, GROUPS.B.length, n('A').length, n('B').length], [31, 30, 123, 119]);
  const all = [...n('A'), ...n('B')]; assert.equal(new Set(all.filter(Boolean)).size, 45); assert.equal(NAMES.length, 45); assert.equal([...GROUPS.A, ...GROUPS.B].filter(g => g.stroke).length, 18);
  for (const [id, k] of [[2, 19], [7, 18], [12, 17], [27, 15]]) assert.equal(all.filter(x => x === id).length, k);
  for (const s of 'AB') { assert.equal(TURN[s].length, GROUPS[s].length); TURN[s].forEach((d, i) => i && assert(d > TURN[s][i - 1])); }
});
