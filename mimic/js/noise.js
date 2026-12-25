// Mimic Planets: smooth 3D noise for planet ground (value noise on a hashed lattice, summed in octaves).
const Noise3 = (() => {
  function hash(x, y, z, s) { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function value(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const c = (a, b, d) => hash(xi + a, yi + b, zi + d, s);
    const x00 = c(0, 0, 0) + (c(1, 0, 0) - c(0, 0, 0)) * u, x10 = c(0, 1, 0) + (c(1, 1, 0) - c(0, 1, 0)) * u;
    const x01 = c(0, 0, 1) + (c(1, 0, 1) - c(0, 0, 1)) * u, x11 = c(0, 1, 1) + (c(1, 1, 1) - c(0, 1, 1)) * u;
    const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v; return y0 + (y1 - y0) * w;
  }
  // 0..1, about 0.5 on average
  function fbm(x, y, z, s, oct = 5, gain = 0.5) { let a = 1, t = 0, sum = 0; for (let o = 0; o < oct; o++) { sum += value(x, y, z, s + o * 31) * a; t += a; a *= gain; x *= 2.03; y *= 2.03; z *= 2.03; } return sum / t; }
  // ridges: sharp crests where the noise crosses the middle (mountain spines, ice ridges)
  function ridge(x, y, z, s, oct = 4) { let a = 1, t = 0, sum = 0; for (let o = 0; o < oct; o++) { const n = 1 - Math.abs(value(x, y, z, s + o * 17) * 2 - 1); sum += n * n * a; t += a; a *= 0.5; x *= 2.1; y *= 2.1; z *= 2.1; } return sum / t; }
  return { value, fbm, ridge };
})();
