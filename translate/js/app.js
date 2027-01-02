// Galaxy Translator: stack any number of languages, translate both ways, crack unknown codes
(() => {
  const $ = id => document.getElementById(id);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let acct = null; try { acct = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const KEY = 'galaxy-translator';

  // starry background, drawn once (and again when the screen size changes)
  function stars() {
    const c = $('stars'), d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d);
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0a0d1a'); g.addColorStop(1, '#0d1024'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [cx, cy, rad, col] of [[w * 0.78, h * 0.25, Math.max(w, h) * 0.35, 'rgba(90,70,170,0.16)'], [w * 0.15, h * 0.85, Math.max(w, h) * 0.3, 'rgba(40,110,150,0.12)']]) { const n = x.createRadialGradient(cx, cy, 0, cx, cy, rad); n.addColorStop(0, col); n.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = n; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < (w * h) / 2200; i++) { const a = r(), b = r(), z = r(); x.fillStyle = `rgba(${210 + z * 45 | 0},${215 + z * 40 | 0},255,${0.25 + z * 0.6})`; x.fillRect(a * w, b * h, z > 0.93 ? 2 : 1, z > 0.93 ? 2 : 1); }
  }
  stars(); addEventListener('resize', stars);

  $('hubBtn').onclick = () => { try { parent.postMessage({ t: 'ultranautic', close: true }, location.origin); } catch (e) { } if (window.parent === window) location.href = '../'; else history.back(); };
  if (!LOCAL && !(acct && String(acct.name || '').toLowerCase() === 'outernautica')) { $('app').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }

  // saved state: the chain of languages and both boxes
  let S = { chain: [{ id: 'keys', o: Langs.defaults('keys') }], plain: '', code: '', from: 'plain' };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.chain)) S = Object.assign(S, s, { chain: s.chain.filter(st => Langs.byId[st.id]).map(st => ({ id: st.id, o: Object.assign(Langs.defaults(st.id), st.o) })) }); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  // translate from whichever box was typed in last
  function run() {
    if (S.from === 'plain') { S.code = Langs.encode(S.plain, S.chain); $('code').value = S.code; }
    else { S.plain = Langs.decode(S.code, S.chain); $('plain').value = S.plain; }
    save();
  }
  $('plain').value = S.plain; $('code').value = S.code;
  $('plain').oninput = () => { S.plain = $('plain').value; S.from = 'plain'; run(); };
  $('code').oninput = () => { S.code = $('code').value; S.from = 'code'; run(); };
  let toastT = 0;
  const toast = t => { const e = $('toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.add('hidden'), 1500); };
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { const t = $(b.dataset.copy).value; try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (e) { const a = $(b.dataset.copy); a.focus(); a.select(); try { document.execCommand('copy'); toast('Copied'); } catch (e2) { } } });
  document.querySelectorAll('[data-clear]').forEach(b => b.onclick = () => { S.plain = ''; S.code = ''; $('plain').value = ''; $('code').value = ''; S.from = b.dataset.clear; save(); });

  // the chain of languages
  function numOpt(st, op, wrap) {
    const row = document.createElement('div'); row.className = 'numRow';
    const inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.value = st.o[op.k];
    const set = v => { let n = Math.round(Number(v)); if (!isFinite(n)) return; if (op.min != null) n = Math.max(op.min, n); st.o[op.k] = n; inp.value = n; changed(); drawQuick(); };
    const minus = document.createElement('button'); minus.textContent = '-'; minus.onclick = () => set(Langs.int(st.o[op.k], 0) - 1);
    const plus = document.createElement('button'); plus.textContent = '+'; plus.onclick = () => set(Langs.int(st.o[op.k], 0) + 1);
    inp.oninput = () => { if (/^-?\d+$/.test(inp.value.trim())) { let n = +inp.value.trim(); if (op.min != null && n < op.min) return; st.o[op.k] = n; changed(); drawQuick(); } };
    inp.onblur = () => { inp.value = st.o[op.k]; };
    row.append(minus, inp, plus);
    // quick picks 1 to 10 (any other number can be typed)
    const q = document.createElement('div'); q.className = 'quick';
    const picks = (op.min === 0 ? [0] : []).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const drawQuick = () => q.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === Langs.int(st.o[op.k], -99)));
    picks.forEach(v => { const b = document.createElement('button'); b.dataset.v = v; b.textContent = v === 0 && op.min === 0 ? 'Off' : v; b.onclick = () => set(v); q.append(b); });
    drawQuick();
    wrap.append(row, q);
  }
  function drawChain() {
    const box = $('chain'); box.innerHTML = '';
    $('chainCount').textContent = S.chain.length ? `(${S.chain.length})` : '';
    S.chain.forEach((st, i) => {
      const L = Langs.byId[st.id], el = document.createElement('div'); el.className = 'step';
      const top = document.createElement('div'); top.className = 'stepTop';
      top.innerHTML = `<span class="num">${i + 1}</span><b></b>`;
      top.querySelector('b').textContent = Langs.label(st);
      const btn = (t, f, dis) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!dis; b.onclick = f; top.append(b); };
      btn('Up', () => { [S.chain[i - 1], S.chain[i]] = [S.chain[i], S.chain[i - 1]]; changed(true); }, i === 0);
      btn('Down', () => { [S.chain[i + 1], S.chain[i]] = [S.chain[i], S.chain[i + 1]]; changed(true); }, i === S.chain.length - 1);
      btn('Copy', () => { S.chain.splice(i + 1, 0, { id: st.id, o: Object.assign({}, st.o) }); changed(true); });
      btn('Remove', () => { S.chain.splice(i, 1); changed(true); });
      const opts = document.createElement('div'); opts.className = 'stepOpts';
      const help = document.createElement('div'); help.className = 'stepHelp'; help.textContent = L.help;
      opts.append(help);
      (L.opts || []).forEach(op => {
        if (op.when && !op.when(st.o)) return;
        const w = document.createElement('div'); w.className = 'opt';
        if (op.type === 'chk') {
          const c = document.createElement('div'); c.className = 'chk' + (st.o[op.k] ? ' on' : ''); c.innerHTML = '<i></i><span></span>'; c.querySelector('span').textContent = op.label;
          c.onclick = () => { st.o[op.k] = !st.o[op.k]; changed(true); }; w.append(c);
        } else {
          const lab = document.createElement('span'); lab.textContent = op.label; w.append(lab);
          if (op.type === 'num') numOpt(st, op, w);
          else if (op.type === 'seg') { const sg = document.createElement('div'); sg.className = 'seg'; op.choices.forEach(([v, t]) => { const b = document.createElement('button'); b.textContent = t; b.classList.toggle('on', st.o[op.k] === v); b.onclick = () => { st.o[op.k] = v; changed(true); }; sg.append(b); }); w.append(sg); }
          else { const t = document.createElement('input'); t.type = 'text'; t.value = st.o[op.k] ?? ''; t.spellcheck = false; t.oninput = () => { st.o[op.k] = t.value; changed(); }; w.append(t); }
        }
        opts.append(w);
      });
      el.append(top, opts); box.append(el);
    });
  }
  // redraw: true when the step list or which options show changed; numbers and words only need the name updated
  function changed(redraw) {
    if (redraw) drawChain(); else document.querySelectorAll('#chain .step').forEach((el, i) => { const st = S.chain[i]; if (st) el.querySelector('.stepTop b').textContent = Langs.label(st); });
    if (!redraw) { const rd = S.chain.some((st, i) => { const L = Langs.byId[st.id]; const want = (L.opts || []).filter(op => !op.when || op.when(st.o)).length; const el = document.querySelectorAll('#chain .step')[i]; return el && el.querySelectorAll('.opt').length !== want; }); if (rd) drawChain(); }
    run();
  }
  $('clearChain').onclick = () => { S.chain = []; changed(true); };
  drawChain(); run();

  // language picker
  function drawPick() {
    const f = $('pickFind').value.trim().toLowerCase(), box = $('pickList'); box.innerHTML = '';
    let grp = '';
    const GO = ['Keyboard', 'Order', 'Letters', 'Ciphers', 'Codes', 'Secret talk', 'Alphabets', 'Looks', 'Fonts'], go = l => { const i = GO.indexOf(l.group); return i < 0 ? 99 : i; };
    Langs.L.filter(l => !f || (l.name + ' ' + l.help + ' ' + l.group).toLowerCase().includes(f)).map((l, i) => [l, i]).sort((a, b) => go(a[0]) - go(b[0]) || a[1] - b[1]).map(x => x[0]).forEach(l => {
      if (l.group !== grp) { grp = l.group; const g = document.createElement('div'); g.className = 'grp'; g.textContent = grp; box.append(g); }
      const b = document.createElement('button'); b.className = 'pick';
      let ex = ''; try { ex = l.enc('hello', Langs.defaults(l.id)); } catch (e) { }
      b.innerHTML = '<b></b> <em></em><span></span>'; b.querySelector('b').textContent = l.name; b.querySelector('em').textContent = 'hello = ' + (ex.length > 40 ? ex.slice(0, 40) + '...' : ex); b.querySelector('span').textContent = l.help;
      b.onclick = () => { S.chain.push({ id: l.id, o: Langs.defaults(l.id) }); $('picker').classList.add('hidden'); changed(true); const c = $('chain').lastElementChild; if (c) c.scrollIntoView({ block: 'nearest' }); };
      box.append(b);
    });
  }
  $('addBtn').onclick = () => { $('pickFind').value = ''; drawPick(); $('picker').classList.remove('hidden'); $('pickList').scrollTop = 0; };
  $('pickFind').oninput = drawPick;
  $('pickClose').onclick = () => $('picker').classList.add('hidden');
  $('picker').onclick = e => { if (e.target === $('picker')) $('picker').classList.add('hidden'); };

  // code cracker
  let stopCrack = null;
  const closeCrack = () => { if (stopCrack) stopCrack(); stopCrack = null; $('cracker').classList.add('hidden'); };
  $('crackBtn').onclick = () => { $('crackIn').value = $('code').value; $('crackOut').innerHTML = ''; $('crackBar').classList.add('hidden'); $('cracker').classList.remove('hidden'); };
  $('crackClose').onclick = closeCrack;
  $('cracker').onclick = e => { if (e.target === $('cracker')) closeCrack(); };
  $('crackGo').onclick = () => {
    const t = $('crackIn').value.trim(); if (!t) return;
    if (stopCrack) stopCrack();
    $('crackOut').innerHTML = ''; $('crackBar').classList.remove('hidden'); $('crackBar').firstChild.style.width = '0'; $('crackGo').disabled = true;
    stopCrack = Crack.run(t, res => {
      stopCrack = null; $('crackGo').disabled = false; $('crackBar').classList.add('hidden');
      const out = $('crackOut');
      if (!res.length) { out.innerHTML = '<p class="muted">No answer found. It may use more than 3 languages, a secret word or key, or a random key.</p>'; return; }
      res.forEach(r => {
        const d = document.createElement('div'); d.className = 'res';
        d.innerHTML = '<div><b></b><span></span></div><button>Use this</button>';
        d.querySelector('b').textContent = r.text;
        d.querySelector('span').textContent = r.chain.length ? r.chain.map(c => Langs.label(c)).join(', then ') : 'Already normal text';
        d.querySelector('button').onclick = () => { S.chain = r.chain.map(c => ({ id: c.id, o: Object.assign({}, c.o) })); S.code = t; S.from = 'code'; $('code').value = t; closeCrack(); changed(true); };
        out.append(d);
      });
    }, p => { $('crackBar').firstChild.style.width = (p * 100).toFixed(1) + '%'; });
  };

  if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
