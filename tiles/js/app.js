// Extraterrestrial Tiles: song list, settings, loading, pause and results
const App = (() => {
  const $ = id => document.getElementById(id);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let acct = null; try { acct = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  const KEY = 'extraterrestrial-tiles';
  let D = { best: {}, speed: {}, lives: 3, vol: 80, off: 0, tab: 'All', open: null };
  try { Object.assign(D, JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const GROUPS = ['All', 'Nautara', 'Storm Band', 'More', 'Bonus'];
  const SPEEDS = [[0.85, 'Slow'], [1, 'Normal'], [1.2, 'Fast'], [1.4, 'Faster']];
  const NAMES = { grand: 'piano', grand_bright: 'bright piano', grand_mellow: 'soft piano', honky: 'honky-tonk piano', mandolin: 'mandolin', flute: 'flute', tine: 'electric piano', oboe: 'oboe', distgtr: 'electric guitar', pizz: 'plucked strings', musicbox: 'music box', marimba: 'marimba', trumpet: 'trumpet', cello: 'cello', violin: 'violin', kalimba: 'kalimba', xylo: 'xylophone' };
  let current = null;

  $('hubBtn').onclick = () => { try { parent.postMessage({ t: 'ultranautic', close: true }, location.origin); } catch (e) { } if (window.parent === window) location.href = '../'; else history.back(); };
  const owner = LOCAL || (acct && String(acct.name || '').toLowerCase() === 'outernautica');
  if (!owner) { $('menu').classList.add('hidden'); $('gate').classList.remove('hidden'); return { showPause() { } }; }

  const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.4l-5.9 3.4 1.4-6.7-5-4.6 6.7-.8z"/></svg>`;
  const starsHtml = n => star(n >= 1) + star(n >= 2) + star(n >= 3);
  const lenOf = s => { const a = Arrange.build(s); return { sec: Math.round(a.lenBeats * a.spb), tiles: a.tune.reduce((k, n) => k + n.ps.length, 0) }; };
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const INFO = {}; SONGS.forEach(s => INFO[s.id] = lenOf(s));

  function tabs() {
    $('tabs').innerHTML = GROUPS.map(g => `<button data-g="${g}" class="${D.tab === g ? 'on' : ''}">${g}</button>`).join('');
    $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { D.tab = b.dataset.g; save(); tabs(); list(); });
  }
  function list() {
    const L = $('list'); L.innerHTML = '';
    SONGS.filter(s => D.tab === 'All' || s.group === D.tab).forEach(s => {
      const b = D.best[s.id], row = document.createElement('div'); row.className = 'song' + (D.open === s.id ? ' open' : '');
      const inf = INFO[s.id];
      row.innerHTML = `<div class="head"><canvas width="120" height="80"></canvas><div class="txt"><b></b><span class="sub"></span><span class="meta">${mmss(inf.sec)} · ${inf.tiles} tiles${b ? ' · best ' + b.score.toLocaleString() : ''}</span></div><div class="stars">${starsHtml(b ? b.stars : 0)}</div></div>
        <div class="more"><div class="lbl">Speed</div><div class="seg">${SPEEDS.map(([v, n]) => `<button data-v="${v}" class="${(D.speed[s.id] || 1) === v ? 'on' : ''}">${n}</button>`).join('')}</div><button class="pri play">Play</button></div>`;
      row.querySelector('b').textContent = s.title;
      row.querySelector('.sub').textContent = s.group + ' · ' + (NAMES[s.lead.set] || s.lead.set) + (b && b.full ? ' · no misses' : '');
      const c = row.querySelector('canvas'), x = c.getContext('2d');
      requestAnimationFrame(() => { x.drawImage(Scenes.thumb(s.scene, 120, 80), 0, 0); });
      row.querySelector('.head').onclick = () => { D.open = D.open === s.id ? null : s.id; save(); list(); };
      row.querySelectorAll('.seg button').forEach(bt => bt.onclick = () => { D.speed[s.id] = +bt.dataset.v; save(); row.querySelectorAll('.seg button').forEach(z => z.classList.toggle('on', z === bt)); });
      row.querySelector('.play').onclick = () => play(s);
      L.appendChild(row);
    });
  }

  async function play(s) {
    current = s; Sound.init(); if (Sound.ctx.state === 'suspended') Sound.ctx.resume(); Sound.setVolume(D.vol / 100);
    const keys = Game.needs(s);
    $('loadTitle').textContent = s.title; $('loadBar').style.width = '0%'; $('loading').classList.remove('hidden');
    await Sound.load(keys, n => { $('loadBar').style.width = Math.round(n / keys.length * 100) + '%'; });
    $('loading').classList.add('hidden');
    $('menu').classList.add('hidden'); $('cv').classList.remove('hidden');
    Game.start(s, { speed: D.speed[s.id] || 1, lives: D.lives, off: D.off }, results);
  }
  function toMenu() { Game.quit(); $('cv').classList.add('hidden'); ['pause', 'results'].forEach(k => $(k).classList.add('hidden')); $('menu').classList.remove('hidden'); list(); }
  function results(r) {
    const s = current, prev = D.best[s.id];
    let newBest = false;
    if (!r.failed && (!prev || r.score > prev.score)) { D.best[s.id] = { score: r.score, stars: Math.max(r.stars, prev ? prev.stars : 0), full: r.full || !!(prev && prev.full) }; newBest = true; }
    else if (prev && !r.failed) { prev.stars = Math.max(prev.stars, r.stars); prev.full = prev.full || r.full; }
    save();
    $('resKind').textContent = r.failed ? 'Out of lives' : newBest && prev ? 'New best score' : r.full ? 'No misses' : 'Song done';
    $('resTitle').textContent = s.title;
    $('resStars').innerHTML = starsHtml(r.stars);
    const cells = [['Score', r.score.toLocaleString()], ['Tiles hit', r.hits + ' / ' + r.total], ['Perfect', r.perfect], ['Best combo', r.best], ['Missed', r.misses]];
    if (r.failed) cells.push(['Got to', Math.round(r.reached * 100) + '%']);
    $('resGrid').innerHTML = cells.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    $('results').classList.remove('hidden');
  }
  $('resSongs').onclick = toMenu;
  $('resAgain').onclick = () => { $('results').classList.add('hidden'); Game.quit(); play(current); };
  $('resumeBtn').onclick = () => { $('pause').classList.add('hidden'); Game.resume(); };
  $('restartBtn').onclick = () => { $('pause').classList.add('hidden'); Game.quit(); play(current); };
  $('songsBtn').onclick = toMenu;
  addEventListener('popstate', () => { if (Game.running) toMenu(); });

  // settings
  function segSet(id, val, fn) { const el = $(id); el.querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.v === val); b.onclick = () => { fn(+b.dataset.v); segSet(id, +b.dataset.v, fn); save(); }; }); }
  $('setBtn').onclick = () => { segSet('livesSeg', D.lives, v => D.lives = v); segSet('offSeg', D.off, v => D.off = v); $('vol').value = D.vol; $('settings').classList.remove('hidden'); };
  $('vol').oninput = e => { D.vol = +e.target.value; save(); if (Sound.ctx) Sound.setVolume(D.vol / 100); };
  $('setClose').onclick = () => $('settings').classList.add('hidden');

  if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(() => { });
  Game.setup($('cv'));
  tabs(); list();
  return { showPause() { $('pause').classList.remove('hidden'); } };
})();
