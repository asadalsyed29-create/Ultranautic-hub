// NauticX mod mode (?mod=...): build Nautic Online mods with the whole of NauticX, right on the Nautic Online map.
// The map is the real Nautic Online world, drawn by Nautic Online's own engine in a frame behind NauticX's
// see-through 3D view. NauticX draws the map's shape into its depth so parts hide behind hills and buildings,
// and players, bots and falling parts stand on it.
(() => {
  'use strict';
  const K = 4; // 1 Nautic Online unit = 4 NauticX studs
  const RUN = /[?&]run=1/.test(location.search);
  const FROMGAME = (location.search.match(/[?&]fromgame=([A-Za-z0-9_-]{1,80})/) || [])[1]; // opened from NauticX's My Games: Make into a mod // running a mod inside a Nautic Online game (the game draws the map)
  const M = window.BX_MOD = { run: RUN, on: false, K, map: null, part: { f: {}, st: { Position: [0, 0, 0], Orientation: [0, 0, 0], Size: [1, 1, 1] }, isBase: 1, alive: true, map: true } };

  // ---------- the map frame ----------
  const view = cv.parentElement;
  if (!RUN) {
  const fr = document.createElement('iframe');
  fr.src = '../online/modmaker/map.html?v=5';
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
  // a brand new mod: stand the spawn pad on the ground
  function placeSpawn() {
    const map = M.map; if (!map) return;
    try {
      const sp = S.items.find(o => o.cls === 'Part' && o.props && o.props.Spawn);
      if (!sp && !S.modPlaced) { const g = map.ground(0, 10) * K; cam.tgt = [0, g + 4, 40]; S.modPlaced = 1; }
      if (sp && !S.modPlaced) { const g = map.ground(sp.props.Position[0] / K, sp.props.Position[2] / K) * K; sp.props.Position[1] = g + sp.props.Size[1] / 2; S.modPlaced = 1; cam.tgt = [sp.props.Position[0], g + 4, sp.props.Position[2]]; }
    } catch (e) { console.error(e); }
  }
  const dp = defaultPlace; defaultPlace = function () { const r = dp.apply(this, arguments); placeSpawn(); return r; };
  window.NMAP_READY = map => { M.map = map; M.win = fr.contentWindow; M.on = true; waitMsg.remove(); placeSpawn();
    if (FROMGAME && !M.fgDone) { M.fgDone = 1; setTimeout(() => M.convertGame(FROMGAME), 300); } };
  // the map page loads the game's scripts after it opens, so keep checking on it from the start
  // (not only after the frame says it has loaded: a file that hangs on a weak connection used to leave this stuck forever).
  // Give up after a minute with no progress at all.
  let t0 = Date.now(), lastN = -1, again = null;
  const look = () => {
    if (M.on) return;
    let W = null, map = null, prog = null, broken = false; try { W = fr.contentWindow; void W.location.href; map = W.NMAP; prog = W.NMAP_PROGRESS; } catch (e) { broken = true; }
    // the frame shows an error page (an old offline helper of Nautic Online used to cause this): get the new helper and open the frame again, once
    if (broken && !M.fixTried && Date.now() - t0 > 2000) { M.fixTried = 1; const again2 = () => { fr.src = fr.src.replace(/([?&])t=\d+/, '') + '&t=' + Date.now(); };
      try { navigator.serviceWorker.getRegistration('../online/').then(r => r && r.update()).catch(() => { }).then(() => setTimeout(again2, 1500)); } catch (e) { again2(); } }
    if (map && (map.ready || map.error)) { settle(map); return; }
    if (prog && prog[0] !== lastN) { lastN = prog[0]; t0 = Date.now(); if (again) { again = null; waitMsg.style.pointerEvents = 'none'; } waitMsg.textContent = 'Loading the Nautic Online map… ' + Math.round(100 * prog[0] / Math.max(1, prog[1])) + '%'; }
    if (!prog && !again && Date.now() - t0 > 8000 && waitMsg.textContent !== 'Loading the Nautic Online map… starting') waitMsg.textContent = 'Loading the Nautic Online map… starting';
    // after 20 s with no progress, offer Try again while it keeps waiting
    if (!again && Date.now() - t0 > 20000) { again = document.createElement('button'); again.textContent = 'Try again'; again.className = 'tb'; again.style.cssText = 'pointer-events:auto;display:block;margin:12px auto 0'; again.onclick = () => location.reload(); waitMsg.style.pointerEvents = 'auto'; waitMsg.appendChild(again); }
    if (Date.now() - t0 > 60000) { settle(map); return; }
    setTimeout(look, 300);
  };
  setTimeout(look, 300);
  const settle = map => {
    if (map && map.ready) { if (!M.on) window.NMAP_READY(map); }
    else if (map && map.error) failed(map.error === 'webgl' ? 'The Nautic Online map couldn\'t start. Close other apps or games that are open, then press Try again.' : 'The Nautic Online map couldn\'t load. Press Try again.');
    else if (!M.on) failed('The Nautic Online map couldn\'t load. Check your connection, then press Try again.');
  };
  }

  // ---------- make one of your NauticX games into a mod ----------
  // Copies the game into My Mods (the game itself stays as it is in NauticX), takes away its Baseplate if you want,
  // and stands it on the Nautic Online map where the camera is looking.
  M.fromGames = () => {
    let games = []; try { games = JSON.parse(localStorage.getItem('buildx-library') || '[]'); } catch (e) { }
    const body = document.getElementById('libbody');
    const esc2 = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    body.innerHTML = '<div class="lgb" style="margin:0 0 12px"><button id="libfgback">Back to My Mods</button></div>' +
      (games.length ? '<div class="hint" style="padding:0 2px 10px">Pick a game. A copy of it becomes a new mod, and your game stays as it is.</div>' : '<div class="hint" style="padding:30px 4px;font-size:15px">You have no saved NauticX games yet. Save one in NauticX first (My Games, then Save current game).</div>') +
      '<div class="libgrid">' + games.map(g => `<div class="lgc"><div class="lgt" style="background-image:url('${esc2(g.thumb || '')}')"></div><div class="lgn">${esc2(g.name)}</div><div class="lgd">${new Date(g.date).toLocaleDateString()} · ${g.parts || 0} parts · ${g.bots || 0} bots</div><div class="lgb"><button data-fg="${esc2(g.id)}" class="pl" style="flex:1">Make into a mod</button></div></div>`).join('') + '</div>';
    document.getElementById('libfgback').onclick = () => openLibrary();
    body.querySelectorAll('button[data-fg]').forEach(b => b.onclick = () => M.convertGame(b.dataset.fg));
  };
  // turn the NauticX game with this id (from My Games) into a new mod and open it
  M.convertGame = async gid => {
      let games = []; try { games = JSON.parse(localStorage.getItem('buildx-library') || '[]'); } catch (e) { }
      const g = games.find(x => x.id === gid); if (!g || !g.data) { bxAlert('That game wasn\'t found in My Games.'); return; }
      if (!M.map) { bxAlert('Wait for the Nautic Online map to finish loading, then try again.'); return; }
      let d; try { d = JSON.parse(g.data); } catch (e) { bxAlert('That game could not be read.'); return; }
      const items = d.S.items || [], byI = new Map(items.map(o => [o.id, o]));
      const inWs = o => { let p = o.parent, n = 0; while (typeof p === 'number' && n++ < 50) { const q = byI.get(p); if (!q) return false; p = q.parent; } return p === 'Workspace'; };
      const isBase = o => o.cls === 'Part' && inWs(o) && o.props && o.props.Size && (/^baseplate\d*$/i.test(o.name) || o.props.Size[0] * o.props.Size[2] > 20000);
      const bases = items.filter(isBase);
      if (bases.length && await bxConfirm('Take away the Baseplate so your game stands on the Nautic Online map? (Cancel keeps it.)')) d.S.items = items.filter(o => !bases.includes(o));
      // stand it on the map: its spawn (or its lowest part) goes on the ground where the camera is looking
      const parts = d.S.items.filter(o => o.cls === 'Part' && inWs(o) && o.props && o.props.Position && o.props.Size);
      const sp = parts.find(o => o.props.Spawn === true) || parts.find(o => o.props.Spawn == null && /spawn/i.test(o.name));
      const ref = sp || parts.slice().sort((a, b) => (a.props.Position[1] - a.props.Size[1] / 2) - (b.props.Position[1] - b.props.Size[1] / 2))[0];
      if (ref) {
        let cx = Math.round(cam.tgt[0]), cz = Math.round(cam.tgt[2]);
        if (Math.hypot(cx, cz) < 120) { cx = 0; cz = 140; } // not inside the plaza's fountain
        const dx = cx - ref.props.Position[0], dz = cz - ref.props.Position[2];
        let gy = 0; try { gy = M.map.ground(cx / K, cz / K) * K; } catch (e) { }
        const dy = gy - (ref.props.Position[1] - ref.props.Size[1] / 2);
        d.S.items.forEach(o => { const P = o.props && o.props.Position; if (Array.isArray(P) && P.length === 3) o.props.Position = [P[0] + dx, P[1] + dy, P[2] + dz]; });
      }
      const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      d.S.gameId = id; d.S.gameName = g.name; d.S.modPlaced = 1;
      const data = JSON.stringify(d), L = libGet();
      L.unshift({ id, name: g.name, date: Date.now(), thumb: g.thumb || '', data, parts: d.S.items.filter(o => o.cls === 'Part').length, bots: d.S.items.filter(o => o.cls === 'Bot').length });
      if (!libPut(L)) return;
      const unsaved = !S.gameId && S.items.length > 2;
      if (unsaved && !await bxConfirm('"' + g.name + '" is now in My Mods. Open it now? What you have open isn\'t saved in My Mods and will be replaced.')) { openLibrary(); return; }
      if (G) stopPlay(); restore(data); hist = []; fut = []; save(); document.getElementById('library').style.display = 'none';
      try { if (ref) { cam.tgt = [ref.props.Position[0], ref.props.Position[1] + 4, ref.props.Position[2]]; cam.dist = Math.max(cam.dist, 40); } } catch (e) { }
      toastEd('"' + g.name + '" is now a mod');
  };

  // ---------- you play as your Nautic Online ball (your own skin, colours and hat), not NauticX's cube ----------
  const look = () => { const g = (k, d) => { try { const v = localStorage.getItem('funz.' + k); return v == null ? d : v; } catch (e) { return d; } }; return { color: g('color', '#5aa9ff'), color2: g('color2', '#e8eef7'), skin: g('skin', 'band'), hat: g('hat', 'none'), name: g('name', '') || 'You' }; };
  let meBall = null;
  function ballFor(P) {
    const W = M.win, M4 = W && W.M4, p = [P.pos[0] / K, P.pos[1] / K + 0.45, P.pos[2] / K];
    if (!meBall || meBall.src !== P) meBall = Object.assign({ id: 'me', src: P, r: 0.45, R: [1, 0, 0, 0, 1, 0, 0, 0, 1], p, trail: 'none', og: [], hideLabel: true }, look());
    const dx = p[0] - meBall.p[0], dz = p[2] - meBall.p[2], d = Math.hypot(dx, dz);
    if (M4 && d > 1e-4 && d < 3) meBall.R = M4.ortho3(M4.mul3(M4.axisAngle(dz / d, 0, -dx / d, d / meBall.r), meBall.R));
    meBall.p = p; meBall.grounded = !!P.ground;
    return meBall;
  }
  if (!RUN) { const r0 = render; render = function () { const P = G && G.player, sz = P && P.size; if (P) P.size = 0.0001; try { return r0.apply(this, arguments); } finally { if (P) P.size = sz; } }; }
  // with no spawn pad, you start where the camera is looking, like Test in Nautic Online
  window.BX_MODSPAWNAT = () => { const x = cam.tgt[0], z = cam.tgt[2]; let y = cam.tgt[1]; try { if (M.map) y = M.map.ground(x / K, z / K) * K; } catch (e) { } return [x, y + 1, z]; };

  // the picture of a mod: NauticX's canvas is see-through here, so put the Nautic Online map under it (the pictures came out black)
  if (!RUN) {
    const th0 = thumbNow;
    thumbNow = function () {
      try {
        const doc = M.win && M.win.document, mc = doc && [...doc.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
        if (!M.map || !mc) return th0();
        render(false); // draws the map too, in the same moment, so both canvases still hold this frame
        const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d');
        const put = s => { const sw = s.width, sh = s.height, k = Math.max(320 / sw, 180 / sh); x.drawImage(s, (320 - sw * k) / 2, (180 - sh * k) / 2, sw * k, sh * k); };
        x.fillStyle = '#8fb8e0'; x.fillRect(0, 0, 320, 180); put(mc); put(cv);
        return c.toDataURL('image/jpeg', 0.62);
      } catch (e) { console.error('thumb', e); return th0(); }
    };
  }
  // ---------- drawing the map from NauticX's camera ----------
  const d2r = Math.PI / 180;
  M.draw = (eye, tgt, fov) => {
    const map = M.map; if (!map || RUN) return;
    // NauticX's clock (Lighting) sets the map's time of day
    const c = (S.lighting && S.lighting.ClockTime != null ? S.lighting.ClockTime : 14) % 24, sun = ((c - 6) / 24) * Math.PI * 2, el = Math.sin(sun);
    const dark = Math.max(0, Math.min(0.74, 0.74 * (0.35 - el) / 0.55));
    const me = G && G.player && !G.player.dead && !G.player.invis ? ballFor(G.player) : null; // hidden while you control something with Hide player M.balls = me ? [[me.p[0], me.p[1], me.p[2], me.r]] : [];
    map.draw([eye[0] / K, eye[1] / K, eye[2] / K], [tgt[0] / K, tgt[1] / K, tgt[2] / K], fov * d2r, G && G.player ? G.player.pos.map(v => v / K) : null, me ? [me] : [], dark, (sun + Math.PI * 2) % (Math.PI * 2));
  };

  // ---------- the map's shape in NauticX's depth ----------
  const DV = 'attribute vec3 aP;uniform mat4 uVP;uniform vec4 uS;void main(){gl_Position=uVP*vec4(aP*uS.w+uS.xyz,1.0);}', DF = 'precision mediump float;void main(){gl_FragColor=vec4(0.0);}';
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, DV)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, DF)); gl.bindAttribLocation(prog, 0, 'aP'); gl.linkProgram(prog);
  const uVP = gl.getUniformLocation(prog, 'uVP'), uS = gl.getUniformLocation(prog, 'uS');
  // a ball (for the game's players, so mod parts don't draw over them)
  const ball = (() => { const v = [], N = 10, M2 = 16, P = (i, j) => { const a = i / N * Math.PI, b = j / M2 * Math.PI * 2; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M2; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); v.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { buf, n: v.length / 3 }; })();
  M.balls = [];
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
  M.redepth = () => { mesh.at = null; }; // the ground changed (Terrain tools)
  M.depth = (vp, eye) => {
    if (!M.map) return;
    const f = M.view ? M.view.tgt : cam.tgt, cx = f[0] / K, cz = f[2] / K;
    if (!mesh.at || Math.hypot(cx - mesh.at[0], cz - mesh.at[1]) > 30) { try { rebuild(cx, cz); } catch (e) { console.error(e); mesh.n = 0; } }
    if (!mesh.n) return;
    gl.useProgram(prog); gl.uniformMatrix4fv(uVP, false, vp); gl.uniform4f(uS, 0, 0, 0, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    for (let a = 1; a < 8; a++) gl.disableVertexAttribArray(a);
    gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (M.balls.length) { gl.bindBuffer(gl.ARRAY_BUFFER, ball.buf); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); for (const q of M.balls) { gl.uniform4f(uS, q[0] * K, q[1] * K, q[2] * K, q[3] * K); gl.drawArrays(gl.TRIANGLES, 0, ball.n); } }
    gl.colorMask(true, true, true, true);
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
  if (!RUN) {
    rename();
    const bg = document.querySelector('#b_games .lbl'); if (bg) bg.textContent = ' My Mods';
    const lbl = document.querySelector('#lib_save .lbl'); if (lbl) lbl.textContent = ' Save current mod';
    const ln = document.querySelector('#lib_new .lbl'); if (ln) ln.textContent = ' New mod';
    const word = t => typeof t === 'string' ? t.replace(/My Games/g, 'My Mods').replace(/\bMy Game\b/g, 'My Mod').replace(/\bgames\b/g, 'mods').replace(/\bgame\b/g, 'mod').replace(/\bGame\b/g, 'Mod') : t;
    for (const k of ['bxAlert', 'bxConfirm']) { const f = window[k]; if (f) window[k] = m => f(word(m)); }
    const fp = window.bxPrompt; if (fp) window.bxPrompt = (m, d) => fp(word(m), word(d));
    const te = toastEd; toastEd = m => te(word(m));
  }
  // looking at someone else's mod (from the Mod Gallery or Mod requests): nothing is saved over your own mod
  if (!RUN && /[?&]review=1/.test(location.search)) {
    let r = null; try { r = JSON.parse(sessionStorage.getItem('nauticx-review') || 'null'); } catch (e) { }
    if (r && r.data) {
      save = function () {};
      try { restore(r.data); S.gameId = null; hist = []; fut = []; } catch (e) { console.error('review', e); }
      const bar = document.createElement('div');
      bar.style.cssText = 'position:fixed;left:50%;top:44px;transform:translateX(-50%);z-index:50;background:#1b1d22;color:#e8ecf2;border:1px solid #3a3f4a;padding:6px 12px;font:600 13px system-ui,sans-serif;pointer-events:none;max-width:90%;text-align:center';
      bar.textContent = 'Looking at ' + (r.title || 'a mod') + '. Nothing here is saved.';
      document.body.appendChild(bar);
    }
  }
  // opened from the hub's Mods screen: ?new=<name> starts a new mod, ?open=<id> opens one of My Mods.
  // Your mod in My Mods then keeps itself up to date as you build.
  if (!RUN && !/[?&]review=1/.test(location.search)) {
    const q = new URLSearchParams(location.search), newName = q.get('new'), openId = q.get('open');
    const keepUnsaved = () => { if (!S.gameId && S.items.length > 0) { const L = libGet(), id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); S.gameId = id; S.gameName = 'Unsaved mod'; L.unshift({ id, name: S.gameName, date: Date.now(), data: snapState(), parts: S.items.filter(o => o.cls === 'Part').length, bots: S.items.filter(o => o.cls === 'Bot').length, thumb: '' }); libPut(L); } };
    if (newName) {
      try { keepUnsaved(); defaultPlace(); sel = []; hist = []; fut = []; const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        S.gameId = id; S.gameName = newName.trim().slice(0, 60) || 'My Mod'; const L = libGet(); L.unshift({ id, name: S.gameName, date: Date.now(), data: snapState(), parts: 0, bots: 0, thumb: '' }); libPut(L); commit(); refreshAll(); } catch (e) { console.error('new mod', e); }
    } else if (openId) {
      const g = libGet().find(x => x.id === openId);
      if (g && S.gameId !== g.id) { try { keepUnsaved(); restore(g.data); S.gameId = g.id; S.gameName = g.name; hist = []; fut = []; save(); } catch (e) { console.error('open mod', e); } }
    }
    history.replaceState(null, '', location.pathname + '?app=1&mod=1');
    let syncT = 0;
    const s0 = save; save = function () { const r = s0.apply(this, arguments); clearTimeout(syncT); syncT = setTimeout(sync, 1500); return r; };
    function sync() {
      if (G || !S.gameId || /^gal_/.test(S.gameId)) return;
      try { const L = libGet(), g = L.find(x => x.id === S.gameId); if (!g) return; g.data = snapState(); g.date = Date.now(); if (M.map) { const t = thumbNow(); if (t) g.thumb = t; } g.parts = S.items.filter(o => o.cls === 'Part').length; g.bots = S.items.filter(o => o.cls === 'Bot').length; localStorage.setItem('nauticx-mod-library', JSON.stringify(L)); } catch (e) { }
    }
  }
  // File menu: play the mod in the real game (just you, nothing saved)
  if (!RUN) {
    const fm = document.getElementById('filemenu'), t = document.createElement('div');
    t.id = 'f_nmtest'; t.textContent = 'Test in Nautic Online';
    fm.insertBefore(t, fm.children[1] || null);
    t.onclick = async () => {
      fm.style.display = 'none'; if (G) stopPlay();
      let L = libGet(), g = S.gameId && L.find(x => x.id === S.gameId);
      if (!g) { await saveToLibrary(); L = libGet(); g = S.gameId && L.find(x => x.id === S.gameId); if (!g) return; }
      else { g.data = snapState(); g.date = Date.now(); g.parts = S.items.filter(o => o.cls === 'Part').length; g.bots = S.items.filter(o => o.cls === 'Bot').length; if (!libPut(L)) return; }
      const at = [cam.tgt[0] / K, cam.tgt[1] / K, cam.tgt[2] / K].map(v => v.toFixed(1)).join(',');
      location.href = '../online/index.html?app=1&modtest=' + encodeURIComponent(g.id) + '&at=' + at;
    };
  }

  // ================= commands that reach into Nautic Online =================
  // They act on the real game when the mod runs in Nautic Online; in the mod maker's Play they show what would happen.
  const api = () => (RUN && parent.NXHOST && parent.NXHOST.api) || null;
  const note = t => { try { if (G) showMsg('In Nautic Online: ' + t); else out('In Nautic Online: ' + t); } catch (e) {} };
  const txt = a => String(a == null ? '' : a).replace(/\{([a-z_0-9]+)\}/gi, (_, v) => { if (!G) return '{' + v + '}'; const x = getVar(v); return x == null ? '' : typeof x === 'number' ? +x.toFixed(2) : x; }).trim();
  const parts = a => String(a).split('|').map(x => x.trim()).filter(Boolean);
  const NC = (name, help, ex, fn, sim) => reg('Nautic Online', name, help, ex, (c, a) => { const A = api(); if (A) fn(A, a, c); else note(sim ? sim(a) : name.replace(/^nautic_/, '').replace(/_/g, ' ') + (a ? ': ' + a : '')); });
  NC('nautic_weather', 'changes the weather (clear, cloudy, rain, storm, auto)', '#nautic_weather = rain', (A, a) => A.weather(txt(a).toLowerCase()));
  NC('nautic_time', 'changes the time of day (day, sunrise, sunset, night)', '#nautic_time = night', (A, a) => A.time(txt(a).toLowerCase()));
  NC('nautic_music', 'plays a Nautic Online song (meadow, plaza, forest, beach, desert, snow, mountain, swamp, glow, ocean, cave, station, sky, volcano, night, off)', '#nautic_music = cave', (A, a) => { const m = txt(a).toLowerCase(); A.music(m === 'off' ? null : m); });
  NC('nautic_coins', 'gives the player real Nautic Online coins (up to 100 per server)', '#nautic_coins = 10', (A, a) => A.coins(num(a, 1)));
  NC('nautic_banner', 'shows a big banner across the game screen', '#nautic_banner = You found the secret cave!', (A, a) => A.banner(txt(a)));
  NC('nautic_chat', 'writes a line in the game chat', '#nautic_chat = The gate is open', (A, a) => A.chat(txt(a)));
  NC('nautic_gravity', 'changes how strong gravity is for the player (1 = normal)', '#nautic_gravity = 0.4', (A, a) => A.gravity(num(a, 1)));
  NC('nautic_waypoint', 'puts a waypoint on the screen and minimap (x,y,z in studs)', '#nautic_waypoint = 400,0,-800', (A, a) => { const v = parseVec(a, [0, 0, 0]); A.waypoint(v[0] / K, v[2] / K); });
  NC('nautic_go_to', 'sends the player to a place on the map by its name', '#nautic_go_to = Plaza', (A, a) => A.goTo(txt(a)));
  NC('nautic_dialogue', 'someone talks: name | line | line | choice -> signal | choice -> signal', '#nautic_dialogue = Old Keeper | The tower has been dark for years. | Will you light it? | Yes -> light_tower | Not now -> bye',
    (A, a) => { const [who, ...rest] = parts(txt(a)); const lines = rest.filter(x => !x.includes('->')), ch = rest.filter(x => x.includes('->')).map(x => { const [t, sg] = x.split('->'); return { t: t.trim(), sig: sg.trim().toLowerCase() }; });
      A.dialogue(who || 'Someone', lines.length ? lines : ['...'], ch, sg => fireAll('on_signal', sg, null)); },
    a => 'someone talks (' + parts(a)[0] + ')');
  NC('nautic_quest', 'shows a quest at the top of the screen (title | goal)', '#nautic_quest = Light the tower | Find 3 crystals', (A, a) => { const [t, g] = parts(txt(a)); A.quest(t || '', g || ''); });
  NC('nautic_quest_done', 'finishes the quest on screen', '#nautic_quest_done = Light the tower', (A, a) => A.questDone(txt(a)));
  NC('nautic_save', 'saves a value on this player\'s device for next time (name : value)', '#nautic_save = crystals : crystals', (A, a) => { const i = a.indexOf(':'), k = (i < 0 ? a : a.slice(0, i)).trim().toLowerCase(); const v = i < 0 ? getVar(k) : evalExpr(a.slice(i + 1)); A.save(k, v); });
  NC('nautic_load', 'loads a saved value into a variable (name : default)', '#nautic_load = crystals : 0', (A, a) => { const i = a.indexOf(':'), k = (i < 0 ? a : a.slice(0, i)).trim().toLowerCase(), d = i < 0 ? 0 : evalExpr(a.slice(i + 1)); const v = A.load(k); G.vars[k] = v == null ? d : v; });
  NC('nautic_shake', 'shakes the camera', '#nautic_shake = 1', (A, a) => A.shake(num(a, 1)));

  // ================= running inside the game =================
  // ---------- Terrain: shape the ground, paint it, clear and plant trees (js/worldedits.js in Nautic Online) ----------
  // What you do here is kept in the mod (S.worldEdits) and done to the world when the mod runs in Nautic Online.
  if (!RUN) {
    const WE = () => M.win && M.win.WorldEdits, GM = () => M.map && M.map.game;
    const edits = () => { if (!S.worldEdits) S.worldEdits = { g: [], p: [], c: [], t: [] }; for (const k of ['g', 'p', 'c', 't']) if (!Array.isArray(S.worldEdits[k])) S.worldEdits[k] = []; return S.worldEdits; };
    let lastPush = 0, pushT = 0;
    // send the mod's world changes to the map (quick = while dragging: the detailed world waits until you let go)
    const push = quick => {
      const W = WE(), g = GM(); if (!W || !g) return;
      const now = performance.now();
      if (quick && now - lastPush < 120) { clearTimeout(pushT); pushT = setTimeout(() => push(true), 130); return; }
      lastPush = now; clearTimeout(pushT);
      try { W.set(S.worldEdits || null, g, quick); if (M.redepth) M.redepth(); } catch (e) { console.error('terrain', e); }
    };
    M.pushWorld = push;
    const r0 = restore; restore = function () { const r = r0.apply(this, arguments); setTimeout(() => push(false), 0); return r; };
    const dp2 = defaultPlace; defaultPlace = function () { const r = dp2.apply(this, arguments); setTimeout(() => push(false), 0); return r; };
    const ready0 = window.NMAP_READY; window.NMAP_READY = map => { ready0(map); push(false); };
    if (M.map) push(false);

    // the panel
    const TOOLS = [['raise', 'Raise'], ['lower', 'Lower'], ['flatten', 'Flatten'], ['smooth', 'Smooth'], ['paint', 'Paint'], ['clear', 'Clear plants'], ['plant', 'Plant trees']];
    const T = { tool: null, size: 24, strength: 4, mat: 0, tree: 0, treeSize: 1 };
    const box = document.createElement('div'); box.id = 'nxTerrain';
    const st = document.createElement('style');
    st.textContent = '#nxTerrain{position:absolute;left:0;top:0;bottom:0;width:250px;max-width:70vw;background:var(--pn);border-right:1px solid var(--ln);z-index:41;display:none;flex-direction:column;overflow-y:auto;padding:8px;gap:8px;font-size:13px;color:var(--tx)}' +
      '#nxTerrain.open{display:flex}#nxTerrain h3{margin:0;font-size:14px;display:flex;align-items:center;justify-content:space-between}#nxTerrain .row{display:flex;flex-wrap:wrap;gap:4px}' +
      '#nxTerrain .row button{flex:1 1 30%;padding:7px 4px;background:var(--bg,#1e1f24);color:var(--tx);border:1px solid var(--ln);font:inherit;cursor:pointer}#nxTerrain .row button.on{background:#3b6fd8;border-color:#3b6fd8;color:#fff}' +
      '#nxTerrain label{display:flex;flex-direction:column;gap:3px}#nxTerrain input[type=range]{width:100%}#nxTerrain .sw{display:flex;align-items:center;gap:6px;justify-content:flex-start}#nxTerrain .sw i{display:inline-block;width:16px;height:16px;border:1px solid rgba(0,0,0,.4);flex:none}' +
      '#nxTerrain .hint{color:var(--mu);font-size:12px}body.playing #nxTerrain{display:none}';
    document.head.appendChild(st);
    const W0 = () => (M.win && M.win.WorldEdits) || null;
    const render2 = () => {
      const W = W0(), mats = W ? W.MATS : [], trees = W ? W.TREES : [];
      box.innerHTML = '<h3>Terrain <button class="tb" data-x="close">Close</button></h3>' +
        '<div class="row">' + TOOLS.map(([k, n]) => `<button data-t="${k}" class="${T.tool === k ? 'on' : ''}">${n}</button>`).join('') + '</div>' +
        `<label>Brush size: <b>${T.size}</b> studs<input type="range" min="8" max="240" step="4" value="${T.size}" data-r="size"></label>` +
        (T.tool !== 'plant' && T.tool !== 'clear' && T.tool !== 'paint' ? `<label>Strength: <b>${T.strength}</b><input type="range" min="1" max="10" step="1" value="${T.strength}" data-r="strength"></label>` : '') +
        (T.tool === 'paint' ? '<div>Material</div><div class="row">' + mats.map((m, i) => `<button data-m="${i}" class="sw ${T.mat === i ? 'on' : ''}"><i style="background:${m.c[0]}"></i>${m.n}</button>`).join('') + '</div>' : '') +
        (T.tool === 'plant' ? '<div>Tree</div><div class="row">' + trees.map((n, i) => `<button data-k="${i}" class="${T.tree === i ? 'on' : ''}">${n}</button>`).join('') + '</div>' +
          `<label>Tree size: <b>${T.treeSize.toFixed(1)}</b><input type="range" min="0.4" max="3" step="0.1" value="${T.treeSize}" data-r="treeSize"></label>` : '') +
        '<div class="hint">' + (T.tool ? 'Drag on the map with one finger to use it. Two fingers still move the camera. Undo takes back the last drag.' : 'Pick a tool, then drag on the map. Your changes go in this mod, and the world changes when the mod runs in Nautic Online.') + '</div>' +
        (T.tool ? '<div class="row"><button data-x="off">Stop using the tool</button></div>' : '');
      box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { T.tool = T.tool === b.dataset.t ? null : b.dataset.t; render2(); });
      box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { T.mat = +b.dataset.m; render2(); });
      box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { T.tree = +b.dataset.k; render2(); });
      box.querySelectorAll('[data-r]').forEach(r => r.oninput = () => { T[r.dataset.r] = +r.value; const b = r.previousElementSibling; if (b) b.textContent = r.dataset.r === 'treeSize' ? (+r.value).toFixed(1) : r.value; });
      box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (b.dataset.x === 'close') { box.classList.remove('open'); T.tool = null; } else T.tool = null; render2(); });
    };
    const view0 = cv.parentElement; view0.appendChild(box);
    const btn = document.createElement('button'); btn.className = 'tb'; btn.id = 'b_terrain'; btn.title = 'Terrain: shape, paint and plant the Nautic Online world';
    btn.innerHTML = '<span class="icw"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19l6.5-10 4 6 2.5-3.5L22 19z"/></svg></span><span class="lbl"> Terrain</span>';
    btn.onclick = () => { if (G) return; box.classList.toggle('open'); if (!box.classList.contains('open')) T.tool = null; render2(); };
    const after = document.getElementById('b_games'); if (after && after.parentNode) after.parentNode.insertBefore(btn, after.nextSibling);

    // using the tools on the map
    const K2 = K; let drag = null, hover = null;
    const hitAt = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height; const ray = rayAt(x, y), q = M.rayGround(ray.o, ray.d); return q ? [q[0] / K2, q[1] / K2, q[2] / K2] : null; };
    const land = (x, z) => { try { return M.map.land(x, z); } catch (e) { return 0; } };
    const round = v => Math.round(v * 100) / 100;
    const stroke = (p, first) => {
      const E = edits(), r = T.size / K2 / 2, s = T.strength, x = round(p[0]), z = round(p[2]);
      if (T.tool === 'raise') E.g.push([0, x, z, round(r), round(0.12 * s), 0]);
      else if (T.tool === 'lower') E.g.push([1, x, z, round(r), round(0.12 * s), 0]);
      else if (T.tool === 'flatten') { if (first) drag.h = land(x, z); E.g.push([2, x, z, round(r), round(0.07 * s), round(drag.h)]); }
      else if (T.tool === 'smooth') { let n = 0, sum = 0; for (let k = 0; k < 9; k++) { const a = k * 0.7, d = r * 0.7 * (k / 8); sum += land(x + Math.cos(a) * d, z + Math.sin(a) * d); n++; } E.g.push([3, x, z, round(r), round(0.05 * s), round(sum / n)]); }
      else if (T.tool === 'paint') E.p.push([T.mat, x, z, round(r)]);
      else if (T.tool === 'clear') E.c.push([x, z, round(r)]);
      else if (T.tool === 'plant') E.t.push([T.tree, x, z, round(T.treeSize), round(Math.random() * 6.283)]);
    };
    const spacing = () => T.tool === 'plant' ? Math.max(3, 5 * T.treeSize) : Math.max(0.6, T.size / K2 / 2 * 0.35);
    view0.addEventListener('pointerdown', e => {
      if (!T.tool || G || !M.map || (e.target !== cv && e.target !== document.getElementById('ov'))) return;
      if (drag) { drag.cancel = true; return; } // a second finger: leave it to the camera
      const p = hitAt(e); if (!p) return;
      e.stopImmediatePropagation(); e.preventDefault();
      drag = { id: e.pointerId, last: p }; try { view0.setPointerCapture(e.pointerId); } catch (_) { }
      stroke(p, true); push(true); hover = p;
    }, true);
    view0.addEventListener('pointermove', e => {
      if (T.tool && !drag && e.pointerType === 'mouse' && M.map && !G) { hover = hitAt(e); }
      if (!drag || e.pointerId !== drag.id) return; e.stopImmediatePropagation();
      if (drag.cancel) return; const p = hitAt(e); if (!p) return; hover = p;
      const d = Math.hypot(p[0] - drag.last[0], p[2] - drag.last[2]), sp = spacing();
      if (d < sp) return;
      const n = Math.min(40, Math.floor(d / sp));
      for (let k = 1; k <= n; k++) { const t = k / n; stroke([drag.last[0] + (p[0] - drag.last[0]) * t, 0, drag.last[2] + (p[2] - drag.last[2]) * t]); }
      drag.last = p; push(true);
    }, true);
    const end = e => { if (!drag || e.pointerId !== drag.id) return; e.stopImmediatePropagation(); drag = null; push(false); commit(); };
    view0.addEventListener('pointerup', end, true); view0.addEventListener('pointercancel', end, true);
    // the brush ring on the map
    const dov = drawOverlay; drawOverlay = function () {
      const r = dov.apply(this, arguments);
      if (T.tool && hover && !G && M.map) {
        try {
          const R = T.tool === 'plant' ? 1.5 * T.treeSize : T.size / K2 / 2, pts = [];
          for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.2832, x = hover[0] + Math.cos(a) * R, z = hover[2] + Math.sin(a) * R; const q = project([x * K2, (land(x, z) + 0.3) * K2, z * K2]); if (!q) { pts.length = 0; break; } pts.push(q); }
          if (pts.length) { oc.save(); oc.lineWidth = 2 * (ov.width / Math.max(1, ov.clientWidth)); oc.strokeStyle = T.tool === 'lower' ? '#ff8a6a' : T.tool === 'paint' && W0() ? W0().MATS[T.mat].c[0] : '#ffffff'; oc.beginPath(); pts.forEach((q, i) => i ? oc.lineTo(q[0], q[1]) : oc.moveTo(q[0], q[1])); oc.stroke(); oc.restore(); }
        } catch (e) { }
      }
      return r;
    };
  }

  if (!RUN) return;
  const host = parent.NXHOST;
  document.body.classList.add('bxrun');
  const css = document.createElement('style');
  css.textContent = `html,body{background:transparent!important}body.bxrun>*:not(#app){display:none!important}body.bxrun #app>*:not(#main){display:none!important}body.bxrun #app{position:fixed!important;inset:0!important;display:block!important;background:transparent!important}
body.bxrun #main{position:fixed!important;inset:0!important;display:block!important}body.bxrun #view{position:absolute!important;inset:0!important;background:transparent!important}
body.bxrun #left,body.bxrun #right,body.bxrun #dock,body.bxrun .edge,body.bxrun #keyshelp,body.bxrun #hpw,body.bxrun #lb,body.bxrun #joyb,body.bxrun #jumpb,body.bxrun #stopb,body.bxrun #pmbtn,body.bxrun #pmenu,body.bxrun #downb,body.bxrun #ctrlup,body.bxrun #ctrldn,body.bxrun #ctrlexit,body.bxrun #gmenu,body.bxrun #dead,body.bxrun #chatlog,body.bxrun #output{display:none!important}
body.bxrun #gl,body.bxrun #ov{pointer-events:none!important}body.bxrun #bxinv,body.bxrun #bxhot,body.bxrun #bxinvwin{display:none!important}`;
  document.head.appendChild(css);
  M.map = host.map; M.on = true; M.hold = true;
  save = function () {}; // never write the game's copy over the mod you are building
  // many mods at once: the first one's world settings, everyone's parts, bots, scripts and GUIs
  {
    const datas = host.datas || (host.data ? [host.data] : []); let first = true;
    for (const raw of datas) {
      let d; try { d = JSON.parse(raw); } catch (e) { console.error('mod data', e); continue; }
      if (!d || !d.S || !Array.isArray(d.S.items)) continue;
      if (first) { S = d.S; nextId = Math.max(d.nextId || 1, ...S.items.map(o => +o.id + 1 || 1)); first = false; continue; }
      const map = new Map(), base = nextId;
      for (const o of d.S.items) if (typeof o.id === 'number') map.set(o.id, base + o.id);
      for (const o of d.S.items) { const c = JSON.parse(JSON.stringify(o)); if (map.has(c.id)) c.id = map.get(c.id); if (typeof c.parent === 'number') c.parent = map.has(c.parent) ? map.get(c.parent) : 'Workspace'; S.items.push(c); }
      nextId = base + Math.max(0, ...d.S.items.map(o => +o.id || 0)) + 1;
      for (const k of Object.keys(d.S)) if (Array.isArray(d.S[k]) && k !== 'items') S[k] = (Array.isArray(S[k]) ? S[k] : []).concat(d.S[k]);
      if (d.S.playerCode) S.playerCode = (S.playerCode || '') + '\n' + d.S.playerCode;
    }
    if (first) { S = freshScene(); nextId = 1; }
  }
  // the game's own player stands in for NauticX's player, so hide the cube
  const r1 = render; render = function () { const P = G && G.player, sz = P && P.size; if (P) P.size = 0.0001; try { return r1.apply(this, arguments); } finally { if (P) P.size = sz; } };
  startPlay();
  const P = G.player; P.ext = 1; const baseJp = P.jp || 50, baseWalk = P.walk || 16;
  // does the mod have its own spawn? (NauticX's own rule: a part ticked Spawn here, or one named spawn)
  M.spawnPart = G.parts.find(Q => Q.st && (Q.st.Spawn === true || (Q.st.Spawn == null && Q.o && /spawn/i.test(Q.o.name)))) || null;
  window.BX_RUN = {
    // one frame, driven by the game: view and the player's ball in map units
    frame(dt, view, me, balls, inp) {
      resize(); M.balls = balls || [[me.p[0], me.p[1], me.p[2], me.r]];
      M.view = { eye: view.eye.map(v => v * K), tgt: view.tgt.map(v => v * K), fov: view.fov / d2r };
      const want = [me.p[0] * K, (me.p[1] - me.r) * K, me.p[2] * K], wv = me.v.map(v => v * K), out = {};
      const driving = () => G && G.ctrl && !G.ctrl.remote ? G.ctrl : null;
      // driving something (#control): the game's joystick, jump and down buttons and camera steer it, and your ball rides along
      let C = driving();
      if (C) {
        if (inp) { joy.x = inp.ix || 0; joy.y = inp.iy || 0; ctrlUpHeld = !!inp.up; ctrlDnHeld = !!inp.down; }
        const fx = view.tgt[0] - view.eye[0], fz = view.tgt[2] - view.eye[2]; if (Math.hypot(fx, fz) > 1e-4) cam.yaw = Math.atan2(-fx, -fz);
        // tilt: the game's normal camera angle means level flight, look up to climb and down to dive (it sank before)
        if (inp && typeof inp.pitch === 'number') cam.pitch = inp.pitch - 0.42;
      } else if (!M.wasCtrl) { P.pos = want.slice(); P.vel = wv.slice(); P.ground = !!me.grounded; }
      try { gameStep(dt); hud(); } catch (e) { console.error(e); }
      C = driving();
      if (C) {
        M.balls = M.balls.slice(1); // your own ball rides inside what you drive: it must not cut a see-through hole in it
        const st = C.P.kind === 'model' ? C.P.root.st : C.P.st; out.ride = [st.Position[0] / K, st.Position[1] / K, st.Position[2] / K]; out.hide = !!(C.opt && C.opt.hide); M.wasCtrl = true;
      } else if (M.wasCtrl) { // stopped driving: back to where your character is (it waited there, like in NauticX)
        M.wasCtrl = false; joy.x = joy.y = 0; ctrlUpHeld = ctrlDnHeld = false;
        out.teleport = [P.pos[0] / K, P.pos[1] / K + me.r, P.pos[2] / K];
      } else if (P.dead) {
        respawnHumanoid(P);
        if (M.spawnPart) out.teleport = [P.pos[0] / K, P.pos[1] / K + me.r, P.pos[2] / K]; // the mod's own spawn (or checkpoint)
        else { out.dead = true; P.pos = want.slice(); }
      } else if (!M.started && M.spawnPart) { // start on the mod's spawn, like in NauticX
        out.teleport = [P.spawn[0] / K, P.spawn[1] / K + me.r, P.spawn[2] / K]; P.pos = P.spawn.slice();
      } else {
        if (Math.hypot(P.pos[0] - want[0], P.pos[1] - want[1], P.pos[2] - want[2]) > 0.5) out.teleport = [P.pos[0] / K, P.pos[1] / K + me.r, P.pos[2] / K];
        if (Math.hypot(P.vel[0] - wv[0], P.vel[1] - wv[1], P.vel[2] - wv[2]) > 2) out.vel = P.vel.map(v => v / K);
      }
      M.started = true;
      // the mod's items go into Nautic Online's own slots (sent only when they change)
      if (window.bxInvApi) { try { const inv = bxInvApi.state(), sg2 = JSON.stringify(inv.map(o => [o.id, o.k, o.on, o.c, o.sh, o.ic.length])); if (sg2 !== M.invSig) { M.invSig = sg2; out.inv = inv; } } catch (e) { } }
      out.speed = (P.walk || baseWalk) / baseWalk; out.jump = (P.jp || baseJp) / baseJp; out.frozen = P.frozen > 0 || !!C;
      try { render(false); drawOverlay(); } catch (e) { console.error(e); }
      return out;
    },
    // the game's ball bumps into the mod's parts (ball in map units)
    collide(b, push) {
      if (!G || (G.ctrl && !G.ctrl.remote)) return; const c = b.p.map(v => v * K), r = b.r * K; // riding what you drive: no bumping into it
      for (const Q of G.parts) {
        if (!Q.alive || !Q.collide || !Q.obb || (Q.st.Transparency >= 1 && Q.f.nocollide)) continue;
        if (Math.abs(Q.st.Position[0] - c[0]) > Q.brad + r || Math.abs(Q.st.Position[2] - c[2]) > Q.brad + r || Math.abs(Q.st.Position[1] - c[1]) > Q.brad + r) continue;
        const q = closestOBB(c, Q.obb); if (Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < r) push(b, q.map(v => v / K), { bouncy: !!(Q.f && (Q.f.bouncy || Q.f.tramp)), part: { id: -1 } });
      }
    },
    // the game's camera stops in front of the mod's solid parts (not the thing you drive), so it never ends up inside a roof
    camRay(o, d, max) {
      if (!G) return max; const C = G.ctrl, oo = o.map(v => v * K), mk = max * K;
      const mine = Q => C && (Q === C.P || Q.model === C.P || (C.P.parts && C.P.parts.includes(Q)));
      let best = mk;
      for (const Q of G.parts) {
        if (!Q.alive || !Q.collide || !Q.obb || Q.st.Transparency >= 0.95 || mine(Q)) continue;
        const p = Q.st.Position; if (Math.hypot(p[0] - oo[0], p[2] - oo[2]) > Q.brad + mk + 2) continue;
        const t = rayOBB(oo, d, Q.obb, best); if (t != null && t > 0.5 && t < best) best = t;
      }
      return best < mk ? Math.max(0.6, best / K - 0.4) : max;
    },
    // a tap on the screen: the mod's buttons first, then its parts
    tap(x, y) {
      const el = document.elementFromPoint(x, y);
      if (el && el !== cv && el !== document.getElementById('ov') && el.closest && !el.closest('#gl') && el.tagName !== 'BODY' && el.id !== 'view' && el.id !== 'main') {
        for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
        el.click(); return true;
      }
      const r = cv.getBoundingClientRect(); if (!r.width) return false;
      const px = (x - r.left) * cv.width / r.width, py = (y - r.top) * cv.height / r.height, hit = pick(px, py);
      if (hit && hit.P && hit.P.kind === 'part') { tapQ.push([px, py]); return true; } return false;
    },
    invPick(n) { try { if (window.bxInvApi) bxInvApi.pick(n); M.invSig = ''; } catch (e) { } },
    stop() { try { stopPlay(); } catch (e) {} },
  };
  if (host.ready) host.ready(window.BX_RUN);
})();
