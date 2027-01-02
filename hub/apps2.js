// UltraNautic Hub: the reworked Apps section (Outernautica's beta, like the reworked Home). A big swipeable showcase,
// Games / Create filters, every app as a full card (live players, your badges for it, when you last opened it, what's
// new), then games by players and mods for Horizons. Data: HubChat.home (live counts), HubBadges, HubGames, /api/mods/gallery.
const HubApps2 = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  // released to everyone (user, 2026-12-19)
  const on = () => true;
  const recent = () => { try { return JSON.parse(localStorage.getItem('ultranautic.recent') || '{}'); } catch (e) { return {}; } };
  const num = n => (n | 0).toLocaleString();
  function ago(t) { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 3600) return 'Opened ' + Math.max(1, Math.floor(s / 60)) + ' min ago'; if (s < 86400) return 'Opened ' + Math.floor(s / 3600) + ' h ago'; const d = Math.floor(s / 86400); return d === 1 ? 'Opened yesterday' : 'Opened ' + d + ' days ago'; }
  const APPS = [
    { key: 'online', group: 'games', name: 'Horizons', kind: 'Online world', open: 'online/?app=1', icon: 'icons/v2/online.jpg', still: 'hub/home/lorinix.jpg', verb: 'playing', btn: 'Play',
      line: 'Explore a big world and floating islands with your friends.', about: 'A big online world: Berekor, the floating isles of Lorinix and secret places to find. Join any server, or make your own.' },
    { key: 'carrier', group: 'games', name: 'Gulper Night', kind: 'Survival game', open: 'carrier/?app=1', icon: 'icons/v2/carrier.jpg', still: 'hub/home/carrier.jpg', verb: 'playing', btn: 'Play',
      line: 'Build your carrier into a home before the Space Gulper comes.', about: 'Your carrier can\'t fly. Grab supplies by day, build rooms and floors, and be inside before night.', when: () => typeof carrierShown !== 'function' || carrierShown() },
    { key: 'chess', group: 'games', name: 'Chess Multiverse', kind: 'Board game', open: 'chess/', icon: 'icons/v2/chess.jpg', still: 'hub/home/chess.jpg', verb: 'playing', btn: 'Play',
      line: 'Play a bot you set up, or break every rule.', about: 'Pick any bot and Elo, move anywhere, spawn and transform pieces, grow the board and watch famous checkmates.' },
    { key: 'garden', group: 'games', name: 'Star Garden', kind: 'Garden game', open: 'garden/', icon: 'icons/v2/garden.jpg', still: 'hub/home/garden.jpg', verb: 'gardening', btn: 'Play',
      line: 'Combine space seeds and grow fruits nobody has seen yet.', about: 'Roll round a garden island in space with up to 6 players. 650 free seeds, a combiner for 2 to 10 seeds, and a plot of your own to grow brand new alien fruits.', when: () => typeof gardenShown === 'function' && gardenShown() },
    { key: 'tracks', group: 'games', name: 'Cosmic Coaster', kind: 'Building game', open: 'tracks/', icon: 'icons/v2/tracks.jpg', still: 'hub/home/tracks.jpg', verb: 'building tracks', btn: 'Play',
      line: 'Build your own space track and ride it in a little spaceship.', about: 'Every player gets a base with a gate to their own track. Free snap-on parts (loops, vertical, boosts and more), up to 5 million of them, and a ship with six speeds.', when: () => typeof tracksShown === 'function' && tracksShown() },
    { key: 'mimic', group: 'games', name: 'Mimic Planets', kind: 'Stealth game', open: 'mimic/', icon: 'icons/v2/mimic.jpg', still: 'hub/home/mimic.jpg', verb: 'sneaking', btn: 'Play',
      line: 'Sneak past planets that open like flowers and eat you.', about: 'Fly between planets and spot the mimics. Land round the blind back, cut the nerve seals, calm the brain inside, and the mimic becomes your base. Tame six to unlock the Colossus.', when: () => typeof mimicShown === 'function' && mimicShown() },
    { key: 'thrust', group: 'games', name: 'Thrustwalker', kind: 'Platform game', open: 'thrust/', icon: 'icons/v2/thrust.jpg', still: 'hub/home/thrust.jpg', verb: 'thrusting', btn: 'Play',
      line: 'A walking robot with a thruster for a head.', about: 'Collect fuel round a seaside town to open new places, finish their quests for Fuel Cores, then upgrade your thrusters at the ship to fly to the next world. Find face chips, paint your robot and help everyone you meet.', when: () => typeof thrustShown === 'function' && thrustShown() },
    { key: 'ballz', group: 'games', name: 'Ballz', kind: 'Simulation game', open: 'ballz/', icon: 'icons/v2/ballz.jpg', still: 'hub/home/ballz.jpg', verb: 'bouncing', btn: 'Play',
      line: 'Balls bouncing in a spinning container.', about: 'Set up the scene first: how many balls, the container shape, escape holes, spikes, gravity and bounce. Pick when balls duplicate (one escapes, all escape, a spike hit, a bounce and more) and how many balls the container holds before it explodes. Every bounce can play a real instrument note.', when: () => typeof ballzShown === 'function' && ballzShown() },
    { key: 'tiles', group: 'games', name: 'Extraterrestrial Tiles', kind: 'Music game', open: 'tiles/', icon: 'icons/v2/tiles.jpg', still: 'hub/home/tiles.jpg', verb: 'tapping tiles', btn: 'Play',
      line: 'Tap the falling tiles to play the song.', about: 'Four lanes, one glowing line: tap each tile as it reaches the line and it plays the next note of the tune. Hold the long tiles. 17 songs of our own, played on real recorded instruments, from Nautara to the Storm Band, plus a chaotic bonus song.', when: () => typeof tilesShown === 'function' && tilesShown() },
    { key: 'library', group: 'games', name: 'Offline Library', kind: 'Offline games', open: 'library/', icon: 'icons/v2/library.jpg', still: 'hub/home/library.jpg', verb: 'playing', btn: 'Open',
      line: 'Games that play with no internet.', about: 'A shelf of games saved on your device, so they work anywhere with no internet. Storm Tamer is first: you are a tornado that starts as a thin rope in the fields and grows by swallowing fences, cars, houses and finally the towers downtown.', when: () => typeof libraryShown === 'function' && libraryShown() },
    { key: 'nauticx', group: 'make', name: 'BuildX', kind: 'Game maker', open: 'nauticx/index.html', icon: 'icons/v2/nauticx.jpg', still: 'hub/home/poster-nauticx.jpg?v=3', verb: 'building', btn: 'Open',
      line: 'Make your own 3D games and publish them to the hub.', about: 'Parts, bots, one-line code, models, animations and GUIs. Publish a game and everyone in the hub can play it.' },
    { key: 'studio', group: 'make', name: 'Studio Prism', kind: 'Video, drawing, 3D and music', open: 'studio/', icon: 'icons/v2/studio.jpg', still: 'hub/home/poster-studio.jpg?v=3', verb: 'making', btn: 'Open',
      line: 'Animate, draw, edit photos, model in 3D and make music.', about: 'Video editing with keyframes, painting with rulers and symmetry, pro photo tools, 3D models and a music maker, all in one.' },
    { key: 'translate', group: 'make', name: 'Galaxy Translator', kind: 'Code maker', open: 'translate/', icon: 'icons/v2/translate.jpg', still: 'hub/home/translate.jpg', verb: 'translating', btn: 'Open',
      line: 'Turn text into secret code and back.', about: 'Stack as many languages as you like, in any order: Reversed, Symbols, Right and Left by any number of keys (both at once take turns, or go random), Morse, binary, star glyphs and lots more. Paste a code to decode it, or let the code cracker work it out.', when: () => typeof translateShown === 'function' && translateShown() },
    { key: 'shape', group: 'make', name: 'Text to Shape', kind: '3D maker', open: 'shape/', icon: 'icons/v2/shape.jpg', still: 'hub/home/shape.jpg', verb: 'shaping', btn: 'Open',
      line: 'Type a word and it turns into a 3D shape.', about: 'Pick a line, a sphere or a cube. Soft-sounding words like bob go lumpy, sharp ones like koala go spiky. On a line, each word can make its own shape.', when: () => typeof shapeShown === 'function' && shapeShown() },
  ];
  const shownApps = () => APPS.filter(a => !a.when || a.when());
  const whoIn = (d, k) => { const L = (d && d.who && d.who[k]) || []; return L.length ? ': ' + L.slice(0, 5).join(', ') + (L.length > 5 ? ` and ${L.length - 5} more` : '') : ''; };
  let homeData = null, counts = {}, games = [], mods = [], group = 'all', built = false, slide = 0, slideT = 0, here = false;

  function build() {
    if (built) return; built = true;
    const p = $('p-apps');
    p.classList.add('ap2On');
    p.insertAdjacentHTML('afterbegin', `<div id="ap2">
      <div class="ap2Show" id="ap2Show"></div><div class="ap2Dots" id="ap2Dots"></div>
      <div class="ap2Head"><h2>Apps and games</h2><span class="hmLive" id="ap2Live"></span></div>
      <div class="ap2Seg" id="ap2Seg"><button data-g="all" class="on">All</button><button data-g="games">Games</button><button data-g="make">Create</button></div>
      <div id="ap2List"></div>
      <div class="hmHead"><h3>Mods for Horizons</h3><button class="hmLink" data-go="mods">Mod Gallery</button></div>
      <div class="ap2Mods" id="ap2Mods"><p class="note">Loading…</p></div>
    </div>`);
    p.addEventListener('click', onClick);
    $('ap2Seg').querySelectorAll('button').forEach(b => b.onclick = () => { group = b.dataset.g; $('ap2Seg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); paintList(); });
    const sh = $('ap2Show');
    sh.addEventListener('scroll', () => { const i = Math.round(sh.scrollLeft / Math.max(1, sh.clientWidth)); if (i !== slide) { slide = i; dots(); } }, { passive: true });
    sh.addEventListener('pointerdown', () => clearInterval(slideT));
  }

  // ---------- the showcase: one big picture per app, swipe or let it turn by itself ----------
  function paintShow() {
    const L = shownApps();
    $('ap2Show').innerHTML = L.map(a => { const n = counts[a.key] || 0;
      return `<div class="ap2Slide" style="background-image:url('${esc(a.still)}')"><div class="in">
        <img src="${esc(a.icon)}" alt=""><div class="t"><i>${esc(a.kind)}</i><b>${esc(a.name)}</b><span>${esc(a.line)}</span>${n ? `<em><i class="dot"></i>${num(n)} ${a.verb} now${esc(whoIn(homeData, a.key))}</em>` : ''}</div>
        <button class="pri" data-app="${a.key}">${a.btn}</button></div></div>`; }).join('');
    dots();
  }
  function dots() { const L = shownApps(); $('ap2Dots').innerHTML = L.map((a, i) => `<i${i === slide ? ' class="on"' : ''}></i>`).join(''); }
  function turn() { const sh = $('ap2Show'); if (!sh || !here || document.hidden) return; const n = shownApps().length; slide = (slide + 1) % n; sh.scrollTo({ left: slide * sh.clientWidth, behavior: 'smooth' }); dots(); }

  // ---------- every app as a full card ----------
  function paintList() {
    const r = recent(), have = typeof HubBadges !== 'undefined' ? new Set(HubBadges.mine()) : new Set();
    const L = shownApps().filter(a => group === 'all' || a.group === group);
    $('ap2List').innerHTML = L.map(a => {
      const n = counts[a.key] || 0;
      const all = typeof HubBadges !== 'undefined' ? HubBadges.LIST.filter(b => b.app === a.key) : [], got = all.filter(b => have.has(b.id)).length;
      return `<div class="ap2Card">
        <div class="top"><img src="${esc(a.icon)}" alt=""><div class="t"><i>${esc(a.kind)}</i><b>${esc(a.name)}</b>
          <div class="st">${n ? `<span class="live"><i class="dot"></i>${num(n)} ${a.verb}${esc(whoIn(homeData, a.key))}</span>` : '<span>Nobody in it right now</span>'}${r[a.key] ? `<span>${ago(r[a.key])}</span>` : ''}</div></div>
          <button class="pri" data-app="${a.key}">${a.btn}</button></div>
        <p>${esc(a.about)}</p>
        ${all.length ? `<div class="bd"><div class="row"><span>Your badges</span><span>${got} of ${all.length}</span></div><div class="bar"><i style="width:${Math.round(100 * got / all.length)}%"></i></div></div>` : ''}
      </div>`; }).join('');
  }
  function paintGames() {
    if (!$('ap2Games')) return; // games by players are only on the Games tab
    $('ap2Games').innerHTML = games.length ? games.slice(0, 12).map(HubGames.tile).join('') + `<button class="gmTile gmMake" data-open="nauticx/index.html?library=1"><div class="im"><b>+</b></div><b>Publish yours</b><i>Make it in BuildX</i></button>`
      : `<p class="note" style="margin:0">No games yet. Make one in BuildX and tap Publish to the hub in My Games.</p>`;
  }
  function paintMods() {
    $('ap2Mods').innerHTML = mods.length ? mods.slice(0, 6).map(m => `<button class="ap2Mod" data-go="mods">${/^data:image\/(jpeg|png|webp);base64,/.test(m.thumb || '') ? `<img src="${esc(m.thumb)}" alt="">` : '<div class="ph"></div>'}<span><b>${esc(m.name)}</b><i>by ${esc(m.by)}</i></span></button>`).join('')
      : '<p class="note" style="margin:0">No mods yet. Make one in the Mod Editor and send it to review.</p>';
  }
  function paint() { $('ap2Live').textContent = counts.hub ? num(counts.hub) + ' in the hub now' : ''; paintShow(); paintList(); paintGames(); paintMods(); }
  async function load() {
    await Promise.all([
      HubChat.home().then(d => { homeData = d; counts = (d && d.counts) || {}; }).catch(() => { }),
      fetch('api/mods/gallery', { cache: 'no-store' }).then(r => r.json()).then(j => { mods = j.mods || []; }).catch(() => { }),
      HubGames.all(true).then(L => { games = L; }).catch(() => { })
    ]);
    if (here) paint();
  }
  function onClick(e) {
    const t = e.target.closest('#ap2 [data-app],#ap2 [data-go],#ap2 [data-play],#ap2 [data-game],#ap2 [data-open]'); if (!t) return;
    if (t.dataset.play || t.dataset.game) return HubGames.show(t.dataset.play || t.dataset.game);
    if (t.dataset.open) return openApp(t.dataset.open);
    if (t.dataset.app) return openApp(APPS.find(a => a.key === t.dataset.app).open);
    if (t.dataset.go) goTab(t.dataset.go);
  }
  function shown(t) {
    here = t === 'apps' && on(); clearInterval(slideT);
    const p = $('p-apps'); if (p) p.classList.toggle('ap2On', here);
    if (!here) return;
    build(); paint(); load();
    slideT = setInterval(turn, 6000);
  }
  return { on, shown };
})();
window.HubApps2 = HubApps2;
