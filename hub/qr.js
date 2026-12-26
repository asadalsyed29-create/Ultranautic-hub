// QR code maker for the hub's Tools tab (byte mode, versions 1-40, error levels L/M/Q/H, best of the 8 masks).
// The same code as the app's own Qr.java, in JavaScript. HubQr.make(text, ecl) -> { size, dark[y][x] } or null if too long.
(() => {
  const ECC = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
  const BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
  const FORMAT_ECL = [1, 0, 3, 2];
  const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCodewords = (v, e) => Math.floor(rawModules(v) / 8) - ECC[e][v] * BLOCKS[e][v];
  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  function mul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xff; }
  function rsDivisor(deg) { const r = new Uint8Array(deg); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
  function rsRemainder(data, div) { const r = new Uint8Array(div.length); for (const b of data) { const f = b ^ r[0]; r.copyWithin(0, 1); r[r.length - 1] = 0; for (let i = 0; i < r.length; i++) r[i] ^= mul(div[i], f); } return r; }

  function build(v, e, data, countBits) {
    const size = v * 4 + 17;
    const dark = Array.from({ length: size }, () => new Array(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, d) => { dark[y][x] = d; fixed[y][x] = true; };
    const cap = dataCodewords(v, e), cw = new Uint8Array(cap); let pos = 0;
    const put = (val, n) => { for (let i = n - 1; i >= 0; i--, pos++) if ((val >>> i) & 1) cw[pos >>> 3] |= 0x80 >>> (pos & 7); };
    put(4, 4); put(data.length, countBits); for (const b of data) put(b, 8);
    put(0, Math.min(4, cap * 8 - pos)); put(0, (8 - pos % 8) % 8);
    for (let p = 0xEC; pos < cap * 8; p ^= 0xEC ^ 0x11) put(p, 8);
    function drawFormat(mask) {
      const d = FORMAT_ECL[e] << 3 | mask; let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const bits = (d << 10 | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
      set(8, 7, bit(bits, 6)); set(8, 8, bit(bits, 7)); set(7, 8, bit(bits, 8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
      set(8, size - 8, true);
    }
    function finder(cx, cy) { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= size || y >= size) continue; const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } }
    function alignPos() {
      if (v === 1) return [];
      const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.floor((v * 4 + n * 2 + 1) / (n * 2 - 2)) * 2, r = new Array(n);
      r[0] = 6; for (let i = n - 1, p = size - 7; i >= 1; i--, p -= step) r[i] = p; return r;
    }
    // function patterns
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = alignPos(), n = al.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    drawFormat(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const bits = v << 12 | r;
      for (let i = 0; i < 18; i++) { const b = bit(bits, i), a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b); set(c, a, b); }
    }
    // interleave blocks with error correction
    const nb = BLOCKS[e][v], ecLen = ECC[e][v], raw = Math.floor(rawModules(v) / 8);
    const shortCount = nb - raw % nb, shortLen = Math.floor(raw / nb), gen = rsDivisor(ecLen), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dlen = shortLen - ecLen + (i < shortCount ? 0 : 1), d = cw.slice(k, k + dlen); k += dlen;
      const ec = rsRemainder(d, gen), b = new Uint8Array(shortLen + 1); b.set(d, 0); b.set(ec, b.length - ecLen); blocks.push(b);
    }
    const out = new Uint8Array(raw); let o = 0;
    for (let i = 0; i < blocks[0].length; i++) for (let j = 0; j < nb; j++) if (i !== shortLen - ecLen || j >= shortCount) out[o++] = blocks[j][i];
    // place the bits
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fixed[y][x] && bi < out.length * 8) { dark[y][x] = bit(out[bi >>> 3], 7 - (bi & 7)); bi++; }
      }
    }
    function applyMask(m) {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (fixed[y][x]) continue; let inv;
        switch (m) {
          case 0: inv = (x + y) % 2 === 0; break; case 1: inv = y % 2 === 0; break; case 2: inv = x % 3 === 0; break;
          case 3: inv = (x + y) % 3 === 0; break; case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: inv = x * y % 2 + x * y % 3 === 0; break; case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
          default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
        if (inv) dark[y][x] = !dark[y][x];
      }
    }
    const addHist = (run, h) => { if (h[0] === 0) run += size; h.copyWithin(1, 0, 6); h[0] = run; };
    const finderLike = h => { const n = h[1], core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n; return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0); };
    function penalty() {
      let p = 0;
      for (let pass = 0; pass < 2; pass++) for (let a = 0; a < size; a++) {
        let runColor = false, run = 0; const hist = new Int32Array(7);
        for (let b = 0; b < size; b++) {
          const c = pass === 0 ? dark[a][b] : dark[b][a];
          if (c === runColor) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
          else { addHist(run, hist); if (!runColor) p += finderLike(hist) * 40; runColor = c; run = 1; }
        }
        if (runColor) { addHist(run, hist); run = 0; }
        run += size; addHist(run, hist); p += finderLike(hist) * 40;
      }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = dark[y][x]; if (c === dark[y][x + 1] && c === dark[y + 1][x] && c === dark[y + 1][x + 1]) p += 3; }
      let dn = 0; for (const row of dark) for (const c of row) if (c) dn++;
      const total = size * size, k = Math.floor((Math.abs(dn * 20 - total * 10) + total - 1) / total) - 1;
      return p + k * 10;
    }
    let best = 0, bestPen = Infinity;
    for (let m = 0; m < 8; m++) { applyMask(m); drawFormat(m); const p = penalty(); if (p < bestPen) { bestPen = p; best = m; } applyMask(m); }
    applyMask(best); drawFormat(best);
    return { size, dark };
  }
  function make(text, ecl) {
    const data = new TextEncoder().encode(text);
    for (let v = 1; v <= 40; v++) {
      const countBits = v <= 9 ? 8 : 16, bits = 4 + countBits + data.length * 8;
      if (data.length < (1 << countBits) && bits <= dataCodewords(v, ecl) * 8) return build(v, ecl, data, countBits);
    }
    return null;
  }
  window.HubQr = { make };
})();
