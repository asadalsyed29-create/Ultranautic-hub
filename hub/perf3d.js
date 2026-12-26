// Shared speedups for the hub's three.js games (Mimic Planets, Thrustwalker, Star Garden, Gulper Night, Cosmic Coaster).
// HubPerf.wrap(renderer): while a frame is drawn, things smaller than about a pixel on screen are left out (they can't
// be seen, but each one still costs a draw, its shadow and its lighting); they are put back right after, so the
// games' own code never sees a change.
window.HubPerf = (() => {
  const T = window.THREE; if (!T) return { wrap() {} };
  const sph = new T.Sphere(), hidden = [];
  function cull(scene, cam, px, H) {
    if (!cam.isPerspectiveCamera) return;
    // a sphere of radius r at distance d covers r / d * k pixels (k from the field of view and the drawn height)
    const k = H / (2 * Math.tan(cam.fov * Math.PI / 360)) / (cam.zoom || 1), cp = cam.matrixWorld.elements, cx = cp[12], cy = cp[13], cz = cp[14];
    const walk = o => {
      if (!o.visible) return;
      if ((o.isMesh || o.isPoints || o.isLine) && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.userData.keep !== true) {
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        if (g.boundingSphere && g.boundingSphere.radius > 0) {
          sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
          const dx = sph.center.x - cx, dy = sph.center.y - cy, dz = sph.center.z - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - sph.radius;
          if (d > 0 && sph.radius / d * k < px) { o.visible = false; hidden.push(o); return; }
        }
      }
      const ch = o.children; for (let i = 0; i < ch.length; i++) walk(ch[i]);
    };
    walk(scene);
  }
  function wrap(R, opt = {}) {
    if (!R || R.__hubPerf) return; R.__hubPerf = true;
    const draw = R.render.bind(R), px = opt.px || 1.2, size = new T.Vector2();
    // smooth first: when frames come slower than about 45 a second, the picture is drawn a little less sharp (never
    // below the screen's own size), and sharp again when there's room. The game's own sharpness setting is the top.
    const setPR = R.setPixelRatio.bind(R); let cap = R.getPixelRatio(), k = 1, last = 0, sum = 0, n = 0, good = 0;
    const apply = () => setPR(Math.max(Math.min(1, cap), cap * k));
    R.setPixelRatio = v => { cap = v; apply(); };
    const meter = now => {
      const dt = now - last; last = now; if (dt <= 0 || dt > 250 || document.hidden) return; sum += dt; n++;
      if (n < 45) return; const avg = sum / n; sum = 0; n = 0; const floor = Math.min(1, 1 / cap);
      if (avg > 22 && k > floor + 0.001) { k = Math.max(floor, k - 0.1); good = 0; apply(); dispatchEvent(new Event('resize')); }
      else if (avg < 17.5 && k < 1) { if (++good >= 3) { k = Math.min(1, k + 0.1); good = 0; apply(); dispatchEvent(new Event('resize')); } }
      else good = 0;
    };
    R.render = (scene, cam) => {
      if (!scene || !scene.isScene || !cam.isPerspectiveCamera) return draw(scene, cam);
      if (opt.adapt !== false) { const t = performance.now(); if (t - last > 3) meter(t); }
      scene.updateMatrixWorld(); if (cam.parent === null) cam.updateMatrixWorld();
      R.getDrawingBufferSize(size); cull(scene, cam, px, size.y);
      try { draw(scene, cam); } finally { for (let i = 0; i < hidden.length; i++) hidden[i].visible = true; hidden.length = 0; }
    };
  }
  // HubPerf.bake(group, skip): the still pieces inside the group (at any depth) that share a material are merged into
  // one mesh per material and per patch of ground (cell metres), so a town of thousands of boxes is drawn in a few
  // dozen draws instead of thousands. Moving or game-handled pieces (in skip, or that the given tick moves) stay as
  // they are. Looks exactly the same: same geometry, same materials, same shadows.
  function bake(group, opt = {}) {
    const skip = opt.skip || new Set(), cell = opt.cell || 24, groups = new Map(), take = [];
    group.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(group.matrixWorld).invert(), m = new T.Matrix4(), nm = new T.Matrix3();
    const cands = [], walk = o => { if (skip.has(o) || !o.visible) return; if (o !== group && o.isMesh && !o.children.length) cands.push(o); else o.children.forEach(walk); };
    walk(group);
    for (const o of cands) {
      if (o.isInstancedMesh || o.isSkinnedMesh || o.isPoints || o.isLine || Array.isArray(o.material) || o.onBeforeRender !== T.Object3D.prototype.onBeforeRender || o.layers.mask !== 1) continue;
      const mat = o.material, g = o.geometry;
      if (!mat || mat.isShaderMaterial || mat.transparent || mat.side === T.BackSide || !g || !g.attributes.position || g.morphAttributes.position) continue;
      const names = Object.keys(g.attributes).sort().join(','); if (names !== 'normal,position,uv' && names !== 'normal,position') continue;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius > cell) continue; // big pieces (ground, sea) are culled fine on their own
      const c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      const k = mat.uuid + '|' + names + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + Math.floor(c.x / cell) + ',' + Math.floor(c.z / cell) + ',' + Math.floor(c.y / cell);
      let L = groups.get(k); if (!L) groups.set(k, L = []); L.push(o);
    }
    let made = 0, gone = 0;
    for (const L of groups.values()) {
      if (L.length < 2) continue;
      let nv = 0, ni = 0; for (const o of L) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const hasUV = !!L[0].geometry.attributes.uv, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = hasUV ? new Float32Array(nv * 2) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let v0 = 0, i0 = 0; const t = new T.Vector3();
      for (const o of L) {
        const g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv; m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
        for (let i = 0; i < pa.count; i++) {
          t.fromBufferAttribute(pa, i).applyMatrix4(m); P[(v0 + i) * 3] = t.x; P[(v0 + i) * 3 + 1] = t.y; P[(v0 + i) * 3 + 2] = t.z;
          t.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N[(v0 + i) * 3] = t.x; N[(v0 + i) * 3 + 1] = t.y; N[(v0 + i) * 3 + 2] = t.z;
          if (U) { U[(v0 + i) * 2] = ua.getX(i); U[(v0 + i) * 2 + 1] = ua.getY(i); }
        }
        // a mirrored piece (negative scale) turns its triangles inside out: flip their order back
        const flip = m.determinant() < 0;
        if (g.index) for (let i = 0; i < g.index.count; i += 3) { const a = g.index.getX(i), b = g.index.getX(i + 1), c = g.index.getX(i + 2); I[i0++] = v0 + a; I[i0++] = v0 + (flip ? c : b); I[i0++] = v0 + (flip ? b : c); }
        else for (let i = 0; i < pa.count; i += 3) { I[i0++] = v0 + i; I[i0++] = v0 + i + (flip ? 2 : 1); I[i0++] = v0 + i + (flip ? 1 : 2); }
        v0 += pa.count;
      }
      const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(P, 3)); ng.setAttribute('normal', new T.BufferAttribute(N, 3)); if (U) ng.setAttribute('uv', new T.BufferAttribute(U, 2)); ng.setIndex(new T.BufferAttribute(I, 1)); ng.computeBoundingSphere();
      const nmh = new T.Mesh(ng, L[0].material); nmh.castShadow = L[0].castShadow; nmh.receiveShadow = L[0].receiveShadow; nmh.name = 'baked'; nmh.userData.baked = L.length;
      group.add(nmh); made++;
      for (const o of L) { o.parent.remove(o); gone++; }
    }
    return { made, gone };
  }
  // bakeStill(root, refs, probe): bake what's under root, leaving out everything the game keeps a hold of (any object
  // found in refs, a few levels deep, with all inside it) and whatever probe() moves (it runs the world's animations once).
  function bakeStill(root, refs, probe, opt = {}) {
    const skip = new Set(opt.skip || []), seen = new Set();
    const scan = (v, d) => { if (!v || typeof v !== 'object' || d > 5 || seen.has(v)) return; seen.add(v); if (v.isObject3D) { if (v !== root) v.traverse(o => skip.add(o)); return; } if (v.isMaterial || v.isTexture || v.isBufferGeometry || ArrayBuffer.isView(v)) return; if (Array.isArray(v)) v.forEach(x => scan(x, d + 1)); else if (v instanceof Map || v instanceof Set) v.forEach(x => scan(x, d + 1)); else for (const k in v) { let x; try { x = v[k]; } catch (e) { continue; } scan(x, d + 1); } };
    (Array.isArray(refs) ? refs : [refs]).forEach(r => scan(r, 0));
    if (probe) { const key = o => o.position.toArray().concat(o.rotation.toArray().slice(0, 3), o.scale.toArray(), [o.visible]).join(','), was = new Map(); root.traverse(o => was.set(o, key(o))); try { probe(); } catch (e) {} was.forEach((k, o) => { if (key(o) !== k) o.traverse(c => skip.add(c)); }); }
    return bake(root, Object.assign({}, opt, { skip }));
  }
  return { wrap, bake, bakeStill };
})();
