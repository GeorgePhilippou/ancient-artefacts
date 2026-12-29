// Which squares a piece can reach on an empty 8 by 8 board, in about 1200 and today. f and r run from 0 to 7. No screen code here, so it can be tested.
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], HORSE = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const RULES = {           // [directions, how far] or a list of jumps
  king: { then: [[...DIAG, ...STRAIGHT], 1] }, knight: { then: [HORSE, 1] }, rook: { then: [STRAIGHT, 7] },
  queen: { then: [DIAG, 1], now: [[...DIAG, ...STRAIGHT], 7] }, bishop: { then: [DIAG.map(([a, b]) => [a * 2, b * 2]), 1], now: [DIAG, 7] },
};
export function reach(kind, era, f, r) {
  if (kind === 'pawn') return r > 6 ? [] : era === 'now' && r === 1 ? [[f, 2], [f, 3]] : [[f, r + 1]];
  const [dirs, far] = RULES[kind][era] ?? RULES[kind].then, out = [];
  for (const [a, b] of dirs) for (let n = 1; n <= far; n++) { const x = f + a * n, y = r + b * n; if (x < 0 || y < 0 || x > 7 || y > 7) break; out.push([x, y]); }
  return out;
}
export const START = { king: [4, 3], queen: [3, 3], bishop: [3, 3], knight: [3, 3], rook: [3, 3], pawn: [3, 1] };
export const HOW = {
  king: ['One step in any direction.', 'The same, with one special move with a rook, called castling, added later.'],
  queen: ['One step, only on a slant. She was one of the weakest pieces.', 'Any distance, in any direction. She is now the strongest piece.'],
  bishop: ['A jump of exactly two squares on a slant, over anything in between.', 'Any distance on a slant, but it can no longer jump.'],
  knight: ['Two squares one way and one to the side, jumping over anything.', 'Exactly the same. Its move has not changed since the game was invented in India.'],
  rook: ['Any distance in a straight line.', 'Exactly the same.'],
  pawn: ['One step forward. It takes on a slant.', 'It may go two steps on its first move.'],
};
