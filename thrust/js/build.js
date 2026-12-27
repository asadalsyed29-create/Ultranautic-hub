// Thrustwalker world kit. Everything still is collected per material and merged into a few big meshes at the
// end (few draw calls on phones). Buildings are real: hollow walls with real doorways cut in them, a floor
// inside, and a roof made from the same numbers as the walls so it always fits them exactly.
const Build = (() => {
  let scene, batches, roofGroups, buildings, anims, solid;
  const A = () => Art;
  function begin(sc) { scene = sc; batches = new Map(); buildings = []; anims = []; solid = true; }
  // ---------- geometry helpers ----------
  // a box whose texture keeps its real size (tile = metres per texture repeat)
  function boxGeo(w, h, d, tile = 2) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile); }
    return g;
  }
  // a box with rounded edges (for props and robots): a subdivided box pulled towards a rounded shape
  function rbox(w, h, d, r, seg = 3) {
    r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3();
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); const dd = v.clone().sub(c); if (dd.lengthSq() > 1e-9) dd.setLength(r); p.setXYZ(i, c.x + dd.x, c.y + dd.y, c.z + dd.z); }
    g.computeVertexNormals(); return g;
  }
  // add a mesh's geometry (with its transform) to the merge batch of its material
  function put(geo, matKey, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sc = null, into = null) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    m.compose(new THREE.Vector3(x, y, z), q, sc || new THREE.Vector3(1, 1, 1));
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    const map = into || batches; let a = map.get(matKey); if (!a) map.set(matKey, a = []); a.push(g);
    return g;
  }
  function merge(list) {
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = list.some(g => g.attributes.color) ? new Float32Array(n * 3) : null; let o = 0;
    for (const g of list) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); if (col) { if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + c) * 3); } o += c; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere(); out.computeBoundingBox(); return out;
  }
  function flush(map, parent, shadows) {
    for (const [k, list] of map) { if (!list.length) continue; const g = merge(list); let mt = A().mat(k); if (g.attributes.color && !mt.vertexColors) { mt = mt.clone(); mt.vertexColors = true; } const me = new THREE.Mesh(g, mt); me.castShadow = shadows && !mt.transparent && k !== 'dark' && !k.startsWith('win'); me.receiveShadow = true; me.matrixAutoUpdate = false; parent.add(me); }
  }
  function finish(shadows) {
    flush(batches, scene, shadows);
    for (const b of buildings) if (b.roofMap) { b.roof = new THREE.Group(); flush(b.roofMap, b.roof, shadows); scene.add(b.roof); b.roofMap = null; }
    return { buildings, anims };
  }
  // ---------- solid pieces ----------
  // box standing on y (its bottom), turned ry round its centre
  function box(w, h, d, mk, x, y, z, ry = 0, o = {}) {
    put(boxGeo(w, h, d, o.tile || 2), mk, x, y + h / 2, z, ry, 0, 0, null, o.into);
    if (o.solid !== false) return Col.add({ x, y: y + h / 2, z, hx: w / 2, hy: h / 2, hz: d / 2, ry, top: o.top, cam: o.cam, slip: o.slip, tag: o.tag });
  }
  function cyl(r, h, mk, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(o.r2 != null ? o.r2 : r, r, h, o.seg || 14, 1, !!o.open), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * r * 2 / (o.tile || 2), uv.getY(i) * h / (o.tile || 2));
    put(g, mk, x, y + h / 2, z, o.ry || 0, 0, 0, null, o.into);
    if (o.solid !== false) { const s = r * 0.86; return Col.add({ x, y: y + h / 2, z, hx: s, hy: h / 2, hz: s, ry: Math.PI / 8, cam: o.cam }), Col.add({ x, y: y + h / 2, z, hx: s, hy: h / 2, hz: s, ry: Math.PI / 8 + Math.PI / 4, cam: false }); }
  }
  // stairs going up along local +z from (x, y, z) (the bottom step's front edge centre)
  // a flat round slab with world-sized texture (squares, fountains)
  function disc(r, h, mk, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(r, r, h, o.seg || 32), uv = g.attributes.uv, pos = g.attributes.position, n = g.attributes.normal, t = o.tile || 3;
    for (let i = 0; i < uv.count; i++) { if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, pos.getX(i) / t, pos.getZ(i) / t); else uv.setXY(i, uv.getX(i) * Math.PI * 2 * r / t, uv.getY(i) * h / t); }
    put(g, mk, x, y + h / 2, z); if (o.solid !== false) { const s = r * 0.93; Col.add({ x, y: y + h / 2, z, hx: s * 0.92, hy: h / 2, hz: s * 0.92, ry: Math.PI / 8, cam: false, slip: o.slip }); Col.add({ x, y: y + h / 2, z, hx: s * 0.92, hy: h / 2, hz: s * 0.92, ry: Math.PI / 8 + Math.PI / 4, cam: false, slip: o.slip }); }
  }
  function stairs(w, n, rise, run, mk, x, y, z, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < n; i++) { const lz = run * (i + 0.5); box(w, rise * (i + 1), run, mk, x + lz * s, y, z + lz * c, ry, { tile: 1 }); }
  }
  // a gable roof over a w x d rectangle whose walls top out at height y0, ridge along local x
  function gableRoof(cx, cz, ry, w, d, y0, rise, mk, wallMk, o = {}) {
    const into = o.into, ov = o.ov != null ? o.ov : 0.45, th = 0.18, hd = d / 2, slope = rise / hd, len = hd + ov, sl = len * Math.hypot(1, slope), ang = Math.atan(slope);
    const c = Math.cos(ry), s = Math.sin(ry), W = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    for (const sd of [1, -1]) {
      // the top of this slab runs along y0 + rise*(1 - |lz|/hd); its centre sits half way down the slope
      const mz = sd * len / 2, my = y0 + rise * (1 - len / 2 / hd) - th / 2 / Math.cos(ang); const [px, pz] = W(0, mz);
      put(boxGeo(w + ov * 2, th, sl, 1.6), mk, px, my, pz, ry, sd * ang, 0, null, into);
    }
    const [rx, rz] = W(0, 0); put(new THREE.CylinderGeometry(0.12, 0.12, w + ov * 2 + 0.1, 8), mk, rx, y0 + rise + 0.02, rz, ry, 0, Math.PI / 2, null, into);
    // gable ends: solid triangles exactly the wall's depth, as thick as the wall
    const t = o.wallT || 0.3, shape = new THREE.Shape(); const tr = rise - th * 1.3; shape.moveTo(-hd, 0); shape.lineTo(hd, 0); shape.lineTo(0, tr); shape.closePath();
    const tg = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false }); const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
    for (const sd of [1, -1]) { const [gx, gz] = W(sd * (w / 2 - (sd > 0 ? t : 0)), 0); put(tg, wallMk, gx, y0, gz, ry + Math.PI / 2, 0, 0, null, into); }
    // you can stand and run on it from outside
    const [bx, bz] = W(0, 0);
    Col.add({ x: bx, y: y0 - 0.1, z: bz, hx: w / 2 + ov, hy: 0.1, hz: hd + ov, ry, top: (lx, lz) => Math.max(-0.1, rise * (1 - Math.abs(lz) / hd)), cam: false, tag: 'roof' });
  }
  // a four-sided pointed roof over a square of side a (or a cone over a circle of radius a/2 when round)
  function pointRoof(cx, cz, ry, a, y0, rise, mk, o = {}) {
    const ov = o.ov != null ? o.ov : 0.4, r = o.round ? a / 2 + ov : (a / 2 + ov) * Math.SQRT2, seg = o.round ? 24 : 4;
    const g = new THREE.ConeGeometry(r, rise * (r / (o.round ? a / 2 : a / 2 * Math.SQRT2)), seg, 1, true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 3, uv.getY(i) * rise / 1.4);
    const hh = g.parameters.height; put(g, mk, cx, y0 + rise - hh / 2, cz, ry + (o.round ? 0 : Math.PI / 4), 0, 0, null, o.into);
    put(new THREE.CircleGeometry(r, seg), 'woodDark', cx, y0 + rise - hh + 0.01, cz, ry + (o.round ? 0 : Math.PI / 4), Math.PI / 2, 0, null, o.into);
    const half = o.round ? a / 2 * 0.86 : a / 2;
    Col.add({ x: cx, y: y0 - 0.1, z: cz, hx: half, hy: 0.1, hz: half, ry, top: (lx, lz) => Math.max(0, rise * (1 - Math.max(Math.abs(lx), Math.abs(lz)) / half)), cam: false, tag: 'roof' });
  }
  // ---------- buildings ----------
  // a rectangular hollow building. o: {x, z, y, w, d, h, ry, wall, roof ('gable'|'point'|'flat'|'none'), roofMat, rise,
  // doors: [{side:'s'|'n'|'e'|'w', at, w, h}], windows: true, floor, plinth}
  // sides: s = local +z (front), n = -z, e = +x, w = -x
  function house(o) {
    const { x, z, w, d, h } = o, y = o.y || 0, ry = o.ry || 0, t = o.t || 0.3, wall = o.wall, c = Math.cos(ry), s = Math.sin(ry), W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const rec = { x, z, w, d, ry, y, h, top: y + h + (o.rise || 0), roofMap: o.roof && o.roof !== 'none' && o.roof !== 'flat' ? new Map() : null, doors: [], name: o.name };
    const sides = { s: [0, d / 2 - t / 2, w, 0], n: [0, -d / 2 + t / 2, w, Math.PI], e: [w / 2 - t / 2, 0, d - t * 2, Math.PI / 2], w: [-w / 2 + t / 2, 0, d - t * 2, -Math.PI / 2] };
    for (const [k, [lx, lz, len, a]] of Object.entries(sides)) {
      const ds = (o.doors || []).filter(q => q.side === k).sort((p, q) => (p.at || 0) - (q.at || 0));
      // wall pieces between the doorways, and a lintel over each doorway
      let u = -len / 2; const along = k === 's' || k === 'n' ? [c, -s] : [-s, -c];
      const seg = (u0, u1, y0, y1) => { if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return; const um = (u0 + u1) / 2, sx = k === 'n' || k === 'w' ? -1 : 1; const llx = k === 's' || k === 'n' ? lx + um * sx : lx, llz = k === 's' || k === 'n' ? lz : lz + um * (k === 'e' ? -1 : 1); const [px, pz] = W(llx, llz); box(k === 's' || k === 'n' ? u1 - u0 : t, y1 - y0, k === 's' || k === 'n' ? t : u1 - u0, wall, px, y + y0, pz, ry, { tile: 3 }); };
      for (const dq of ds) { const dw = dq.w || 1.6, dh = dq.h || 2.5, u0 = (dq.at || 0) - dw / 2, u1 = (dq.at || 0) + dw / 2; seg(u, u0, 0, h); seg(u0, u1, dh, h); u = u1; const sx = k === 'n' || k === 'w' ? -1 : 1; const dlx = k === 's' || k === 'n' ? lx + (dq.at || 0) * sx : lx + (k === 'e' ? t / 2 : -t / 2), dlz = k === 's' || k === 'n' ? lz + (k === 's' ? t / 2 : -t / 2) : lz + (dq.at || 0) * (k === 'e' ? -1 : 1); const [dx, dz] = W(dlx, dlz); rec.doors.push(Object.assign({ x: dx, z: dz, y, ry: ry + a, w: dw, h: dh, b: rec }, dq)); }
      seg(u, len / 2, 0, h);
      // windows: pictures on both faces of the solid wall pieces, one per floor every ~3 m
      if (o.windows !== false) {
        const floors = Math.max(1, Math.floor(h / 2.9));
        for (let f = 0; f < floors; f++) { const n = Math.max(1, Math.floor(len / 3)); for (let i = 0; i < n; i++) {
          const um = -len / 2 + (i + 0.5) * len / n; if (ds.some(dq => Math.abs(um - (dq.at || 0)) < (dq.w || 1.6) / 2 + 0.8) && f === 0) continue;
          const wy = y + 1.45 + f * 2.9, sx = k === 'n' || k === 'w' ? -1 : 1;
          for (const face of [1, -1]) {
            const off = (t / 2 + 0.012) * face, llx = k === 's' || k === 'n' ? lx + um * sx : lx + (k === 'e' ? off : -off), llz = k === 's' || k === 'n' ? lz + (k === 's' ? off : -off) : lz + um * (k === 'e' ? -1 : 1);
            const [px, pz] = W(llx, llz); put(new THREE.PlaneGeometry(0.95, 1.4), o.arch === false ? 'win' : 'winArch', px, wy, pz, ry + a + (face < 0 ? Math.PI : 0));
            if (face > 0) { const [qx, qz] = W(llx + (k === 'e' ? 0.08 : k === 'w' ? -0.08 : 0), llz + (k === 's' ? 0.08 : k === 'n' ? -0.08 : 0)); put(boxGeo(1.15, 0.1, 0.18, 1), 'woodDark', qx, wy - 0.72, qz, ry + a); }
          }
        } }
      }
    }
    // brick plinth round the bottom outside, a floor inside, a beam round the top
    if (o.plinth !== false) for (const [k, [lx, lz, len, a]] of Object.entries(sides)) { const out = k === 's' || k === 'n' ? [0, k === 's' ? 0.04 : -0.04] : [k === 'e' ? 0.04 : -0.04, 0]; const ds = (o.doors || []).filter(q => q.side === k); let u = -len / 2 - (k === 's' || k === 'n' ? 0 : t); const L = len + (k === 's' || k === 'n' ? 0 : t * 2); const sx = k === 'n' || k === 'w' ? -1 : 1;
      const pseg = (u0, u1) => { if (u1 - u0 < 0.05) return; const um = (u0 + u1) / 2, llx = k === 's' || k === 'n' ? lx + um * sx + out[0] : lx + out[0], llz = k === 's' || k === 'n' ? lz + out[1] : lz + um * (k === 'e' ? -1 : 1) + out[1]; const [px, pz] = W(llx, llz); put(boxGeo(k === 's' || k === 'n' ? u1 - u0 : t + 0.02, 0.8, k === 's' || k === 'n' ? t + 0.02 : u1 - u0, 1.5), o.plinthMat || 'bricks', px, y + 0.4, pz, ry); };
      for (const dq of ds) { pseg(u, (dq.at || 0) - (dq.w || 1.6) / 2); u = (dq.at || 0) + (dq.w || 1.6) / 2; } pseg(u, -len / 2 + L); }
    if (o.floor !== false) box(w - t * 2, 0.12, d - t * 2, o.floorMat || 'deck', x, y, z, ry, { tile: 2 });
    for (const [k, [lx, lz, len, a]] of Object.entries(sides)) { const [px, pz] = W(lx * 1.0, lz * 1.0); put(boxGeo(k === 's' || k === 'n' ? w + 0.12 : t + 0.12, 0.22, k === 's' || k === 'n' ? t + 0.12 : d, 1.5), o.trim || 'woodDark', px, y + h - 0.11, pz, ry); }
    // the roof
    if (o.roof === 'gable') gableRoof(x, z, ry, w, d, y + h, o.rise || Math.min(d * 0.42, 3), o.roofMat, wall, { into: rec.roofMap, wallT: t });
    else if (o.roof === 'point') pointRoof(x, z, ry, Math.max(w, d), y + h, o.rise || w * 0.6, o.roofMat, { into: rec.roofMap });
    else if (o.roof === 'flat') { box(w + 0.2, 0.25, d + 0.2, o.roofMat || 'stone', x, y + h, z, ry); for (const [k, [lx, lz, len]] of Object.entries(sides)) { const [px, pz] = W(lx, lz); box(k === 's' || k === 'n' ? w + 0.2 : 0.3, 0.6, k === 's' || k === 'n' ? 0.3 : d, o.trim || wall, px, y + h + 0.25, pz, ry, { tile: 2 }); } }
    rec.inside = (px, py, pz) => { const dx = px - x, dz = pz - z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < w / 2 - 0.05 && Math.abs(lz) < d / 2 - 0.05 && py > y - 0.5 && py < y + h + 0.5; };
    buildings.push(rec); return rec;
  }
  // a round hollow tower made of wall pieces, doorways where asked, a cone roof
  function tower(o) {
    const { x, z, r, h } = o, y = o.y || 0, n = o.seg || 20, t = o.t || 0.4, step = Math.PI * 2 / n;
    // turn the ring of wall pieces so the first doorway is exactly whole pieces, centred where it was asked for
    const d0 = (o.doors || [])[0], a0 = (o.ry || 0) + (d0 ? d0.a - (((d0.segs || 1) % 2 ? 0.5 : 0) + Math.round(d0.a / step - ((d0.segs || 1) % 2 ? 0.5 : 0))) * step : 0);
    const rec = { x, z, r, y, h, round: true, top: y + h + (o.rise || 0), roofMap: o.roof ? new Map() : null, doors: [], name: o.name };
    const segW = 2 * (r + t / 2) * Math.tan(Math.PI / n) + 0.04;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5) / n * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      const dq = (o.doors || []).find(q => { const ca = (o.ry || 0) + q.a, dd = Math.atan2(Math.sin(a - ca), Math.cos(a - ca)); return Math.abs(dd) < step / 2 * (q.segs || 1) - 1e-4; });
      if (dq) { const dh = dq.h || 2.6; box(segW, h - dh, t, o.wall, px, y + dh, pz, a, { tile: 3 }); continue; }
      box(segW, h, t, o.wall, px, y, pz, a, { tile: 3 });
      if (o.windows && i % 3 === 1) for (let f = 1; f * 3.2 + 1 < h; f += 1) { for (const face of [1, -1]) { const rr = r + (t / 2 + 0.012) * face; put(new THREE.PlaneGeometry(0.8, 1.2), 'winArch', x + Math.sin(a) * rr, y + f * 3.2, z + Math.cos(a) * rr, a + (face < 0 ? Math.PI : 0)); } }
    }
    for (const q of o.doors || []) { const a = (o.ry || 0) + q.a, k = q.segs || 1, R2 = (r + t / 2) / Math.cos(step / 2), rr = k % 2 ? r : R2 * Math.cos(k * step / 2) - t / 2; rec.doors.push(Object.assign({}, q, { x: x + Math.sin(a) * rr, z: z + Math.cos(a) * rr, y, ry: a, w: k % 2 ? segW - 0.04 : 2 * R2 * Math.sin(k * step / 2), h: q.h || 2.6, b: rec })); } // the door fills the whole opening, set in the middle of the wall
    if (o.floor !== false) { put(new THREE.CylinderGeometry(r, r, 0.12, n), o.floorMat || 'deck', x, y + 0.06, z); Col.add({ x, y: y + 0.06, z, hx: r * 0.92, hy: 0.06, hz: r * 0.92, ry: Math.PI / 4, cam: false }); Col.add({ x, y: y + 0.06, z, hx: r * 0.92, hy: 0.06, hz: r * 0.92, cam: false }); }
    put(new THREE.TorusGeometry(r + t / 2, 0.14, 6, n), o.trim || 'woodDark', x, y + h - 0.05, z, 0, Math.PI / 2);
    if (o.roof) pointRoof(x, z, 0, (r + t / 2) * 2, y + h, o.rise || r * 1.2, o.roofMat, { round: true, into: rec.roofMap, ov: 0.5 });
    rec.inside = (px, py, pz) => Math.hypot(px - x, pz - z) < r - 0.1 && py > y - 0.5 && py < y + h + 0.5;
    buildings.push(rec); return rec;
  }
  // ---------- props ----------
  function lamp(x, y, z) { cyl(0.07, 3.1, 'iron', x, y, z, { seg: 8 }); put(rbox(0.36, 0.46, 0.36, 0.05, 1), 'iron', x, y + 3.35, z); put(new THREE.BoxGeometry(0.26, 0.32, 0.26), 'glow', x, y + 3.33, z); put(new THREE.ConeGeometry(0.3, 0.22, 4), 'iron', x, y + 3.69, z, Math.PI / 4); }
  function bench(x, y, z, ry) { const c = Math.cos(ry), s = Math.sin(ry); box(1.9, 0.08, 0.5, 'woodPale', x, y + 0.42, z, ry, { solid: false }); put(boxGeo(1.9, 0.4, 0.06, 1), 'woodPale', x - s * 0.24, y + 0.8, z - c * 0.24, ry, -0.15); for (const sd of [-0.8, 0.8]) box(0.08, 0.42, 0.45, 'iron', x + c * sd, y, z - s * sd, ry, { solid: false }); Col.add({ x, y: y + 0.25, z, hx: 0.95, hy: 0.25, hz: 0.25, ry, cam: false }); }
  function crate(x, y, z, sz = 0.9, ry = 0) { box(sz, sz, sz, 'woodPale', x, y, z, ry, { tile: sz }); for (const yy of [0.06, sz - 0.06]) put(boxGeo(sz + 0.02, 0.1, sz + 0.02, 1), 'woodDark', x, y + yy, z, ry); }
  function barrel(x, y, z) { cyl(0.36, 0.95, 'wood', x, y, z, { seg: 12 }); for (const yy of [0.18, 0.77]) put(new THREE.TorusGeometry(0.37, 0.025, 4, 14), 'iron', x, y + yy, z, 0, Math.PI / 2); }
  function bush(x, y, z, s = 1) { for (let k = 0; k < 3; k++) put(new THREE.IcosahedronGeometry(0.55 * s, 1), 'bush', x + (k - 1) * 0.35 * s, y + 0.45 * s + (k === 1 ? 0.15 * s : 0), z + Math.sin(k * 2.1) * 0.2 * s, k); }
  function tree(x, y, z, s = 1) { cyl(0.18 * s, 2.4 * s, 'bark', x, y, z, { seg: 7, r2: 0.12 * s }); for (const [ox, oy, oz, r] of [[0, 3.0, 0, 1.3], [0.7, 2.6, 0.3, 0.9], [-0.6, 2.7, -0.4, 0.95], [0.1, 3.6, -0.2, 0.9]]) put(new THREE.IcosahedronGeometry(r * s, 1), 'crown', x + ox * s, y + oy * s, z + oz * s); }
  // a cylinder from point a to point b
  function rod(a, b, r1, r2, mk, seg = 8) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r2, r1, L, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1));
    const gg = g.toNonIndexed().applyMatrix4(m); let arr = batches.get(mk); if (!arr) batches.set(mk, arr = []); arr.push(gg);
  }
  function palm(x, y, z, h = 6, lean = 0.2, seed = 1) {
    const r = Art.rng(seed), dir = r() * 6.28, n = 8, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, bend = lean * t * t * h; pts.push([x + Math.cos(dir) * bend, y + h * t, z + Math.sin(dir) * bend]); }
    for (let i = 0; i < n; i++) { const t = i / n; rod(pts[i], pts[i + 1], 0.2 - t * 0.06, 0.19 - (t + 1 / n) * 0.06, 'palmBark'); put(new THREE.TorusGeometry(0.19 - t * 0.06, 0.03, 4, 10), 'palmBark', pts[i][0], pts[i][1] + 0.05, pts[i][2], 0, Math.PI / 2); }
    Col.add({ x, y: y + h / 2, z, hx: 0.2, hy: h / 2, hz: 0.2, cam: false });
    const top = pts[n];
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + r() * 0.3; put(frond(2.0 + r() * 0.5), 'crown', top[0], top[1], top[2], a, 0, (r() - 0.5) * 0.2); }
    put(new THREE.IcosahedronGeometry(0.28, 0), 'palmBark', top[0], top[1] - 0.05, top[2]);
    for (let k = 0; k < 3; k++) put(new THREE.SphereGeometry(0.11, 8, 6), 'woodDark', top[0] + Math.cos(k * 2.1) * 0.2, top[1] - 0.22, top[2] + Math.sin(k * 2.1) * 0.2);
  }
  // a palm frond: a curved strip of leaflets made as a bent ribbon
  function frond(L) { const segs = 6, pos = [], uv = [], idx = []; for (let i = 0; i <= segs; i++) { const t = i / segs, x = t * L, y = Math.sin(t * 1.6) * 0.45 - t * t * 0.9, w = Math.sin(Math.min(1, t * 1.3) * Math.PI) * 0.42 + 0.05; pos.push(x, y, -w, x, y + 0.05, w); uv.push(t, 0, t, 1); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  function pine(x, y, z, s = 1, snowy = false) { cyl(0.2 * s, 1.4 * s, 'bark', x, y, z, { seg: 7 }); for (let k = 0; k < 4; k++) { put(new THREE.ConeGeometry((1.7 - k * 0.35) * s, 1.6 * s, 9), 'pine', x, y + (1.6 + k * 0.95) * s, z, k); if (snowy) put(new THREE.ConeGeometry((1.0 - k * 0.22) * s, 0.5 * s, 9), 'snow', x, y + (2.2 + k * 0.95) * s, z, k); } }
  function rockAt(x, y, z, s = 1, mk = 'rock', seed = 1) { const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position, r = Art.rng(seed); for (let i = 0; i < p.count; i++) { const k = 0.8 + r() * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } g.computeVertexNormals(); put(g, mk, x, y + s * 0.3, z, r() * 6); Col.add({ x, y: y + s * 0.35, z, hx: s * 0.7, hy: s * 0.5, hz: s * 0.7, ry: r() * 3 }); }
  function fence(pts, y = null, mk = 'woodPale') { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2)); for (let k = 0; k <= n; k++) { const t = k / n, px = ax + (bx - ax) * t, pz = az + (bz - az) * t, gy = y != null ? y : Col.ground(px, pz); box(0.12, 1.0, 0.12, mk, px, gy, pz, a, { solid: false }); } const mx = (ax + bx) / 2, mz = (az + bz) / 2, gy = y != null ? y : Col.ground(mx, mz); for (const hh of [0.45, 0.85]) put(boxGeo(0.06, 0.1, L, 1), mk, mx, gy + hh, mz, a); Col.add({ x: mx, y: gy + 0.5, z: mz, hx: 0.08, hy: 0.5, hz: L / 2, ry: a, cam: false }); } }
  function sign(text, x, y, z, ry, w = 2.2) {
    const c = Art.canvas(512, 128), g = c.getContext('2d'); g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#5a4430'; g.fillRect(8, 8, 496, 112); g.fillStyle = '#f2e6c8'; g.font = 'bold 58px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  }
  function bunting(a, b, sag = 1) {
    const cols = ['#d8443a', '#f0c040', '#3a8ad8', '#4aa86a', '#f4f0e6', '#9a62c8'], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(4, Math.floor(L / 0.7)), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2;
    const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]); }
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); put(new THREE.CylinderGeometry(0.012, 0.012, l, 3), 'rope', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, yaw - Math.PI / 2, 0, Math.PI / 2 - Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]))); }
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.2, 0, 0, 0.2, 0, 0, 0, -0.38, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); tri.computeVertexNormals();
    for (let i = 1; i < n; i++) put(tri, cols[i % cols.length], pts[i][0], pts[i][1], pts[i][2], yaw);
  }
  function awning(x, y, z, ry, w, col) { put(new THREE.BoxGeometry(w, 0.05, 1.2), 'awn:' + col, x, y, z, ry, 0.32); }

  // ---------- ground, sea and sky ----------
  // a terrain grid from a height function; colour comes from colorAt (vertex colours over a light painted texture)
  function terrain(size, res, h, colorAt, cx = 0, cz = 0) {
    const g = new THREE.PlaneGeometry(size, size, res, res); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz, y = h(x, z); p.setXYZ(i, x, y, z); uv.setXY(i, x / 5, z / 5); const c = colorAt(x, z, y); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, Art.mat('terrain')); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); return m;
  }
  function sea(level, size = 1800, col = 0x2aa6c8) { const g = new THREE.PlaneGeometry(size, size, 1, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size / 14, uv.getY(i) * size / 14); const m = new THREE.Mesh(g, Art.mat('sea')); m.position.y = level; m.receiveShadow = true; scene.add(m); anims.push(t => { m.material.map.offset.set(t * 0.01, t * 0.006); }); return m; }
  function sky(top, mid, low, clouds = 18, seed = 3, snowy = false) {
    const g = new THREE.SphereGeometry(800, 24, 14), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(top), b = new THREE.Color(mid), c = new THREE.Color(low), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 800; if (y > 0.25) t.copy(b).lerp(a, Math.min(1, (y - 0.25) / 0.6)); else t.copy(c).lerp(b, Math.max(0, (y + 0.05) / 0.3)); col[i * 3] = t.r; col[i * 3 + 1] = t.g; col[i * 3 + 2] = t.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; scene.add(m);
    // flat painted clouds: white heaps with a pale blue underside, no glow
    const r = Art.rng(seed), cm = [];
    for (let k = 0; k < 4; k++) { const W = 512, H = 200, cv = Art.canvas(W, H), x = cv.getContext('2d'), blobs = []; for (let i = 0; i < 9; i++) { const bx = 70 + r() * (W - 140), br = 30 + r() * 45 * (1 - Math.abs(bx - W / 2) / W); blobs.push([bx, H - 40 - br * 0.6 - r() * 30, br]); }
      x.fillStyle = snowy ? '#c4cfe0' : '#c8dcef'; for (const [bx, by, br] of blobs) { x.beginPath(); x.arc(bx, by + 8, br, 0, 7); x.fill(); } x.fillRect(60, H - 48, W - 120, 22);
      x.fillStyle = '#ffffff'; for (const [bx, by, br] of blobs) { x.beginPath(); x.arc(bx - 3, by - 2, br * 0.92, 0, 7); x.fill(); }
      const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; cm.push(new THREE.MeshBasicMaterial({ map: tx, transparent: true, fog: false, depthWrite: false })); }
    for (let k = 0; k < clouds; k++) { const a2 = r() * 6.28, d = 380 + r() * 260, s = 70 + r() * 80, q = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.39), cm[k % 4]); q.position.set(Math.cos(a2) * d, 70 + r() * 90, Math.sin(a2) * d); q.lookAt(0, q.position.y * 0.6, 0); q.renderOrder = -9; scene.add(q); }
    return m;
  }
  // floor strips filling a circle of radius r (for round towers), between x0 and x1 (local, before turning by ry)
  function discFloor(cx, cz, r, y, th, mk, x0 = -r, x1 = r, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), n = Math.max(2, Math.ceil((x1 - x0) / 0.5));
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, xm = Math.abs(a) > Math.abs(b) ? a : b, half = Math.sqrt(Math.max(0, r * r - xm * xm)); if (half < 0.05) continue; const lx = (a + b) / 2; box(b - a + 0.01, th, half * 2, mk, cx + lx * c, y - th, cz - lx * s, ry, { tile: 2 }); }
  }
  function squash(g) { g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), rel = new THREE.Matrix4(); const by = new Map(); g.traverse(o => { if (o.isMesh) { const k = o.material.uuid; if (!by.has(k)) by.set(k, { m: o.material, list: [] }); let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); by.get(k).list.push(geo.applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld))); } }); const out = new THREE.Group(); for (const { m, list } of by.values()) { const me = new THREE.Mesh(Build.merge(list), m); me.castShadow = true; out.add(me); } return out; }
  function addBuilding(rec) { buildings.push(rec); return rec; }
  return { disc, squash, terrain, sea, sky, discFloor, addBuilding, begin, finish, put, rod, boxGeo, rbox, box, cyl, stairs, gableRoof, pointRoof, house, tower, lamp, bench, crate, barrel, bush, tree, palm, pine, rockAt, fence, sign, bunting, awning, merge, get buildings() { return buildings; }, get anims() { return anims; } };
})();
