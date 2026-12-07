// NauticX mod mode (?mod=...): build Nautic Online mods with the whole of NauticX, right on the Nautic Online map.
// The map is the real Nautic Online world, drawn by Nautic Online's own engine in a frame behind NauticX's
// see-through 3D view. NauticX draws the map's shape into its depth so parts hide behind hills and buildings,
// and players, bots and falling parts stand on it.
(() => {
  'use strict';
  const K = 4; // 1 Nautic Online unit = 4 NauticX studs
  const M = window.BX_MOD = { on: false, K, map: null, part: { f: {}, st: { Position: [0, 0, 0], Orientation: [0, 0, 0], Size: [1, 1, 1] }, isBase: 1, alive: true, map: true } };

  // ---------- the map frame ----------
  const view = cv.parentElement;
  const fr = document.createElement('iframe');
  fr.src = '../online/modmaker/map.html?v=1';
  fr.setAttribute('tabindex', '-1'); fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;background:#0b0d12';
  view.insertBefore(fr, view.firstChild);
  cv.style.background = 'transparent';
  const waitMsg = document.createElement('div');
  waitMsg.style.cssText = 'position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);color:#cfd6e4;font:600 15px system-ui,sans-serif;text-align:center;pointer-events:none;z-index:3;max-width:80%';
  waitMsg.textContent = 'Loading the Nautic Online map…';
  view.appendChild(waitMsg);
  function failed(text) {
    waitMsg.textContent = ''; const t = document.createElement('div'); t.textContent = text; const b = document.createElement('button');
    b.textContent = 'Try again'; b.className = 'tb'; b.style.cssText = 'pointer-events:auto;margin-top:12px'; b.onclick = () => location.reload();
    waitMsg.style.pointerEvents = 'auto'; waitMsg.append(t, b);
  }
  window.NMAP_READY = map => {
    M.map = map; M.on = true; waitMsg.remove();
    // a brand new mod: stand the spawn pad on the ground
    try {
      const sp = S.items.find(o => o.cls === 'Part' && o.props && o.props.Spawn);
      if (sp && !S.modPlaced) { const g = map.ground(sp.props.Position[0] / K, sp.props.Position[2] / K) * K; sp.props.Position[1] = g + sp.props.Size[1] / 2; S.modPlaced = 1; cam.tgt = [sp.props.Position[0], g + 4, sp.props.Position[2]]; }
    } catch (e) { console.error(e); }
  };
  fr.addEventListener('load', () => {
    const W = fr.contentWindow, map = W && W.NMAP;
    if (map && map.ready) window.NMAP_READY(map);
    else if (map && map.error) failed(map.error === 'webgl' ? 'The Nautic Online map couldn\'t start. Close other apps or games that are open, then press Try again.' : 'The Nautic Online map couldn\'t load. Press Try again.');
    else if (!M.on) failed('The Nautic Online map couldn\'t load. Check your connection, then press Try again.');
  });

  // ---------- drawing the map from NauticX's camera ----------
  const d2r = Math.PI / 180;
  M.draw = (eye, tgt, fov) => {
    const map = M.map; if (!map) return;
    // NauticX's clock (Lighting) sets the map's time of day
    const c = (S.lighting && S.lighting.ClockTime != null ? S.lighting.ClockTime : 14) % 24, sun = ((c - 6) / 24) * Math.PI * 2, el = Math.sin(sun);
    const dark = Math.max(0, Math.min(0.74, 0.74 * (0.35 - el) / 0.55));
    map.drawAt([eye[0] / K, eye[1] / K, eye[2] / K], [tgt[0] / K, tgt[1] / K, tgt[2] / K], fov * d2r, G && G.player ? G.player.pos.map(v => v / K) : null, dark, (sun + Math.PI * 2) % (Math.PI * 2));
  };

  // ---------- the map's shape in NauticX's depth ----------
  const DV = 'attribute vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.0);}', DF = 'precision mediump float;void main(){gl_FragColor=vec4(0.0);}';
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, DV)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, DF)); gl.bindAttribLocation(prog, 0, 'aP'); gl.linkProgram(prog);
  const uVP = gl.getUniformLocation(prog, 'uVP');
  const mesh = { buf: gl.createBuffer(), n: 0, at: null };
  function rebuild(cx, cz) {
    const map = M.map, v = [];
    const tri = t => { for (const q of t) v.push(q[0] * K, q[1] * K, q[2] * K); };
    // near: real triangles of the land, landmarks and buildings
    const near = map.tris(cx, cz, 90); for (const t of near) tri(t);
    // far: a coarser land surface out to the horizon, in rings
    const rings = [[90, 400, 8], [400, 1600, 32]];
    for (const [r0, r1, st] of rings) {
      const n = Math.ceil(r1 / st), x0 = Math.round(cx / st) * st, z0 = Math.round(cz / st) * st;
      for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
        const ax = x0 + i * st, az = z0 + j * st, mx = Math.max(Math.abs(ax + st / 2 - cx), Math.abs(az + st / 2 - cz));
        if (mx < r0 - st || mx > r1) continue;
        const h = (x, z) => [x, map.land(x, z) - (st > 8 ? 0.6 : 0.2), z], a = h(ax, az), b = h(ax + st, az), c2 = h(ax + st, az + st), d = h(ax, az + st);
        tri([a, b, c2]); tri([a, c2, d]);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); mesh.n = v.length / 3; mesh.at = [cx, cz];
  }
  M.depth = (vp, eye) => {
    if (!M.map) return;
    const cx = cam.tgt[0] / K, cz = cam.tgt[2] / K;
    if (!mesh.at || Math.hypot(cx - mesh.at[0], cz - mesh.at[1]) > 30) { try { rebuild(cx, cz); } catch (e) { console.error(e); mesh.n = 0; } }
    if (!mesh.n) return;
    gl.useProgram(prog); gl.uniformMatrix4fv(uVP, false, vp);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    for (let a = 1; a < 8; a++) gl.disableVertexAttribArray(a);
    gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
  };

  // ---------- standing on the map ----------
  function rayTri(o, d, a, b, c) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
    if (Math.abs(det) < 1e-9) return null; const inv = 1 / det, s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) * inv; if (u < 0 || u > 1) return null;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * inv; if (w < 0 || u + w > 1) return null;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * inv; return t >= 0 ? t : null;
  }
  // the highest ground (land, landmarks, buildings) under x,z that is below fromY (all in studs)
  M.groundBelow = (x, z, fromY) => {
    const map = M.map; if (!map) return null;
    const mx = x / K, mz = z / K, top = fromY / K;
    let best = map.land(mx, mz); if (best > top) best = null;
    const tris = map.solids(mx, mz, 1.5), o = [mx, top, mz], d = [0, -1, 0];
    for (const t of tris) { const h = rayTri(o, d, t[0], t[1], t[2]); if (h != null) { const y = top - h; if (best == null || y > best) best = y; } }
    return best == null ? null : best * K;
  };
  // walls of landmarks and buildings push players out
  M.walls = (np, h, hs) => {
    const map = M.map; if (!map) return;
    const tris = map.solids(np[0] / K, np[2] / K, 2.5);
    if (!tris.length) return;
    const rr = 1.0 * hs;
    for (const hy of [2.1, 3.7]) {
      const c = [np[0] / K, (np[1] + hy * hs) / K, np[2] / K];
      for (const t of tris) {
        const n = triNormal(t); if (Math.abs(n[1]) > 0.6) continue; // floors and roofs are ground, not walls
        const q = closestOnTri(c, t[0], t[1], t[2]); const dx = (c[0] - q[0]) * K, dy = (c[1] - q[1]) * K, dz = (c[2] - q[2]) * K;
        if (Math.abs(dy) > 0.95 * hs) continue; const L = Math.hypot(dx, dz); if (L >= rr) continue;
        const nx = L > 1e-4 ? dx / L : n[0], nz = L > 1e-4 ? dz / L : n[2], push = rr - L;
        np[0] += nx * push; np[2] += nz * push; const vn = h.vel[0] * nx + h.vel[2] * nz; if (vn < 0) { h.vel[0] -= vn * nx; h.vel[2] -= vn * nz; }
      }
    }
  };
  function triNormal(t) { const a = t[0], b = t[1], c = t[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
  function closestOnTri(p, a, b, c) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    const D = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], d1 = D(ab, ap), d2 = D(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
    const bp = [p[0] - b[0], p[1] - b[1], p[2] - b[2]], d3 = D(ab, bp), d4 = D(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v]; }
    const cp = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], d5 = D(ab, cp), d6 = D(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w]; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w]; }
    const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; return [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w];
  }
  // falling parts land on the map
  M.bodyGround = b => {
    if (!M.map || !b.dyn) return;
    const A = bodyShape(b), pts = A.sphere ? [[A.c[0], A.c[1] - A.r, A.c[2]]] : boxCorners(A);
    for (const p of pts) { const g = M.groundBelow(p[0], p[2], p[1] + 6); if (g != null && p[1] < g) resolveContact(b, null, p, [0, 1, 0], g - p[1]); }
  };
  // where a ray from the camera meets the map (for placing new things)
  M.rayGround = (o, d, partT) => {
    if (!M.map) return null; let t = 0, step = 1, prev = 0;
    const maxT = partT != null ? partT : 3000;
    while (t < maxT) { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t; const g = M.map.land(x / K, z / K) * K;
      if (y < g) { let a = prev, b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (o[1] + d[1] * m < M.map.land((o[0] + d[0] * m) / K, (o[2] + d[2] * m) / K) * K) b = m; else a = m; } return [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b]; }
      prev = t; t += step; step = Math.min(24, step * 1.08); }
    return null;
  };

  // ---------- names: this is the Nautic Online mod maker ----------
  document.title = 'NauticX · Nautic Online mods';
  const rename = () => { for (const id of ['libtitle']) { const e = document.getElementById(id); if (e) e.textContent = 'My Mods'; } const h = document.querySelector('#libhero h1'); if (h) h.textContent = 'My Mods'; const f = document.getElementById('f_lib'); if (f) f.textContent = 'My Mods'; const s = document.getElementById('f_save'); if (s) s.textContent = 'Save to My Mods'; };
  rename();
})();
