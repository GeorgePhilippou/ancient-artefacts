// Unpacks the detailed scan (see tools/bake.py): gzip, then byte planes of differences between neighbours.
export async function unpack({ verts, tris, lo, hi, data }) {
  const zipped = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const raw = new Uint8Array(await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = tris * 3, index = new Uint32Array(n), pos = new Float32Array(verts * 3), rgb = new Uint8Array(verts * 3);
  for (let i = 0, top = 0; i < n; i++) { const c = raw[i] | raw[n + i] << 8 | raw[2 * n + i] << 16; index[i] = top - c; if (!c) top++; }
  for (let c = 0; c < 3; c++) {
    const P = 3 * n + 2 * c * verts, C = 3 * n + (6 + c) * verts, k = (hi[c] - lo[c]) / 16383;
    for (let i = 0, p = 0, q = 0; i < verts; i++) { const z = raw[P + i] | raw[P + verts + i] << 8; p += z >> 1 ^ -(z & 1); pos[i * 3 + c] = lo[c] + p * k; q = q + raw[C + i] & 255; rgb[i * 3 + c] = q; }
  }
  return { index, pos, rgb };
}
