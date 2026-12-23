// UltraNautic Hub: the reworked Home screen (Outernautica's beta). Your profile first (banner, level, badges), one search
// for players, games, mods and apps, Continue, the apps as posters with live counts, games by players, events,
// today's numbers, and your friends. Data: worker/social.js ('home', 'profile', 'search'), /api/mods/gallery, HubGames.
const HubHome2 = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  // released to everyone (user, 2026-12-19)
  const on = () => true;
  const APPS = [
    { key: 'online', name: 'Nautic Online', open: 'online/?app=1', poster: 'hub/home/poster-online.jpg?v=3', icon: 'icons/v2/online.jpg', still: 'hub/home/lorinix.jpg', verb: 'playing', kind: 'Online world' },
    { key: 'studio', name: 'Nautic Studio', open: 'studio/', poster: 'hub/home/poster-studio.jpg?v=3', icon: 'icons/v2/studio.jpg', verb: 'making', kind: 'Video, drawing, 3D and music' },
    { key: 'nauticx', name: 'NauticX', open: 'nauticx/index.html', poster: 'hub/home/poster-nauticx.jpg?v=3', icon: 'icons/v2/nauticx.jpg', verb: 'building', kind: 'Game maker' },
    { key: 'carrier', name: 'Carrier Night', open: 'carrier/?app=1', poster: 'hub/home/poster-carrier.jpg?v=3', icon: 'icons/v2/carrier.jpg', still: 'hub/home/carrier.jpg', verb: 'playing', kind: 'Survival game', when: () => typeof carrierShown !== 'function' || carrierShown() }
  ];
  const CARRIER_AT = Date.UTC(2027, 0, 25, 21, 0, 0);
  const app = k => APPS.find(a => a.key === k);
  const recent = () => { try { return JSON.parse(localStorage.getItem('ultranautic.recent') || '{}'); } catch (e) { return {}; } };
  function ago(t) { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : d + ' days ago'; }
  const num = n => (n | 0).toLocaleString();
  let data = null, me = null, mods = [], games = [], built = false, onHome = false, tickT = 0, refreshT = 0;

  function build() {
    if (built) return; built = true;
    const p = $('p-home');
    p.innerHTML = `
      <div class="h2Ban" id="h2Ban"></div>
      <div class="h2Who"><div id="h2Pic"></div><div class="t"><b id="h2Name"></b><span id="h2Tag"></span></div><button id="h2Prof">Profile</button></div>
      <div class="h2Lvl"><div class="row"><b id="h2Level"></b><span id="h2Count"></span></div><div class="bar"><i id="h2Bar"></i></div><div class="bdg" id="h2Bdg"></div></div>
      <button class="h2Search" id="h2Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>Search players, games, mods and apps</button>
      <div id="h2Cont"></div>
      <div class="hmHead"><h3>Play and make</h3><span class="hmLive" id="h2Hub"></span></div>
      <div class="h2Posters" id="h2Posters"></div>
      <div class="hmHead"><h3>Games by players</h3><button class="hmLink" data-go="games">Browse all</button></div>
      <div class="h2Games" id="h2Games"><p class="note">Loading…</p></div>
      <div id="h2Events"></div>
      <div class="hmHead"><h3>Today in the hub</h3></div>
      <div class="h2Today" id="h2Today"></div>
      <div class="hmHead"><h3>Friends</h3><button class="hmLink" data-go="friends">All friends</button></div>
      <div class="hmFeed" id="h2Friends"><p class="note">Loading…</p></div>
      <div class="hmMore"><button data-go="updates">All updates</button><button data-go="help">Help</button></div>`;
    p.addEventListener('click', onClick);
  }

  // ---------- your profile at the top ----------
  function paintMe() {
    const a = account() || {}, p = me || { name: a.ytname || a.name || '', photo: a.photo || '' };
    const ban = $('h2Ban');
    if (me && me.owner && typeof HubGalaxy !== 'undefined') { if (!ban.querySelector('canvas.galaxy')) { ban.innerHTML = ''; ban.append(HubGalaxy.make()); } }
    else if (me && me.supporter && typeof HubGalaxy !== 'undefined') { if (!ban.querySelector('canvas.lstar')) { ban.innerHTML = ''; ban.append(HubGalaxy.make('star')); } }
    else { ban.innerHTML = ''; if (me && /^data:image\/jpeg;base64,/.test(me.banner || '')) { const i = new Image(); i.alt = ''; i.src = me.banner; ban.append(i); } }
    $('h2Pic').innerHTML = HubChat.avatar(p, 84);
    $('h2Name').textContent = p.name || '';
    $('h2Tag').textContent = me && me.owner ? 'Galactic owner' : me && me.supporter ? 'Galactic citizen' : me && me.admin ? 'Admin' : me && me.yt ? me.yt : '';
    const have = (me && me.badges) || (typeof HubBadges !== 'undefined' ? HubBadges.mine() : []), total = typeof HubBadges !== 'undefined' ? HubBadges.LIST.length : 50;
    const n = have.filter(id => id !== 'owner.galactic').length, lvl = 1 + Math.floor(n / 3);
    const title = n >= 40 ? 'legend' : n >= 25 ? 'voyager' : n >= 12 ? 'explorer' : n >= 4 ? 'traveller' : 'newcomer';
    $('h2Level').textContent = 'Level ' + lvl + ' ' + title; $('h2Count').textContent = n + ' of ' + total + ' badges';
    $('h2Bar').style.width = Math.round(100 * n / Math.max(1, total)) + '%';
    $('h2Bdg').innerHTML = have.slice(-7).reverse().map(id => { const b = HubBadges.get(id); return b ? `<img src="${esc(HubBadges.img(id))}" alt="" title="${esc(b.name)}">` : ''; }).join('') || '<span class="note" style="margin:0">Play and make things in the apps to earn badges.</span>';
  }

  // ---------- Continue: the app you used last ----------
  function paintCont() {
    const r = recent(), k = Object.keys(r).filter(x => app(x) && (!app(x).when || app(x).when())).sort((a, b) => r[b] - r[a])[0];
    if (!k) { $('h2Cont').innerHTML = ''; return; }
    const a = app(k), f = data && data.friends || [];
    $('h2Cont').innerHTML = `<div class="hmHead"><h3>Continue</h3></div><div class="h2C"><div class="th" style="background-image:url('${esc(a.still || a.icon)}')"></div><div class="t"><b>${esc(a.name)}</b><div>${esc(a.kind)}. ${ago(r[k])}</div></div><button class="pri" data-app="${k}">Resume</button></div>`;
  }
  function paintPosters() {
    const c = (data && data.counts) || {};
    $('h2Hub').textContent = c.hub ? num(c.hub) + ' in the hub now' : '';
    $('h2Posters').innerHTML = APPS.filter(a => !a.when || a.when()).map(a => { const n = c[a.key] || 0;
      return `<button class="h2P" data-app="${a.key}"><div class="im" style="background-image:url('${esc(a.poster)}')">${n ? `<span><i class="dot"></i>${num(n)} ${a.verb}</span>` : ''}</div><b>${esc(a.name)}</b><i>${esc(a.kind)}</i></button>`; }).join('');
  }
  function paintGames() {
    $('h2Games').innerHTML = games.length ? games.slice(0, 12).map(HubGames.tile).join('') + `<button class="gmTile gmMake" data-open="nauticx/index.html?library=1"><div class="im"><b>+</b></div><b>Publish yours</b><i>Make it in NauticX</i></button>`
      : `<p class="note" style="margin:0">No games yet. Make one in NauticX and tap Publish to the hub in My Games.</p>`;
  }
  // events: things coming up, with a countdown
  function paintEvents() {
    const L = [];
    if (Date.now() < CARRIER_AT) L.push({ img: 'hub/home/carrier.jpg', at: CARRIER_AT, tag: 'Coming 26 January', title: 'Carrier Night opens', text: 'Your carrier can\'t fly. Be inside before the Space Gulper comes.' });
    $('h2Events').innerHTML = L.length ? `<div class="hmHead"><h3>Events</h3></div>` + L.map(e => `<div class="h2Ev" style="background-image:url('${esc(e.img)}')"><div class="cd" data-at="${e.at}"></div><div class="in"><div class="hmTag">${esc(e.tag)}</div><b>${esc(e.title)}</b><div>${esc(e.text)}</div></div></div>`).join('') : '';
    tick();
  }
  function tick() { document.querySelectorAll('#h2Events .cd').forEach(d => { let s = Math.max(0, Math.floor((+d.dataset.at - Date.now()) / 1000)); const D = Math.floor(s / 86400); s %= 86400; const p = x => String(x).padStart(2, '0'); d.textContent = D + 'd ' + p(Math.floor(s / 3600)) + ':' + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60); }); }
  function paintToday() {
    const c = (data && data.counts) || {}, st = (data && data.stats) || {}, week = Date.now() - 7 * 86400000;
    const busy = Object.keys(c).filter(k => k !== 'hub' && app(k)).sort((a, b) => c[b] - c[a])[0];
    const T = [[num(c.hub || 0), 'players online now'], [num(st.badges || 0), 'badges earned today'], [num(mods.filter(m => (m.at || 0) > week).length), 'new mods this week'], [busy ? app(busy).name : num(games.length), busy ? 'busiest app right now' : 'games by players']];
    $('h2Today').innerHTML = T.map(t => `<div><b>${esc(t[0])}</b><span>${esc(t[1])}</span></div>`).join('');
  }
  function paintFriends() {
    const F = ((data && data.friends) || []).slice().sort((a, b) => (!!b.inHub - !!a.inHub) || String(a.name).localeCompare(String(b.name)));
    const acts = (data && data.acts) || [];
    if (!data) return;
    $('h2Friends').innerHTML = F.length ? F.slice(0, 12).map(f => {
      const where = f.here ? 'Nautic Online' : f.app && app(f.app) ? app(f.app).name : f.app === 'modmaker' ? 'Mods' : f.inHub ? 'In the hub' : '';
      const last = acts.find(a => a.who && a.who.uid === f.uid && a.kind === 'badge'), b = last && HubBadges.get(last.ref);
      const line = where || (b ? 'Earned ' + b.name + ', ' + ago(last.at) : 'Offline');
      return `<div class="hmAct" data-uid="${esc(f.uid)}"><div class="h2Av${f.inHub ? ' on' : ''}">${HubChat.avatar(f, 40)}</div><div class="t"><b>${esc(f.name)}</b><div>${esc(line)}</div></div>${f.here ? `<button class="pri" data-join="${esc(f.here)}">Join</button>` : f.inHub ? `<button data-chat="${esc(f.uid)}" data-name="${esc(f.name)}">Message</button>` : ''}</div>`;
    }).join('') : `<div class="hmAct" data-go="friends"><div class="t"><b>Add friends</b><div>Find players in Friends, then see here where they are and join them.</div></div></div>`;
  }
  function paint() { if (!built) return; paintMe(); paintCont(); paintPosters(); paintGames(); paintEvents(); paintToday(); paintFriends(); }

  async function load() {
    const a = account();
    await Promise.all([
      HubChat.home().then(d => { data = d; }).catch(() => { }),
      a ? HubChat.person(a.uid).then(p => { me = p; }).catch(() => { }) : null,
      fetch('api/mods/gallery', { cache: 'no-store' }).then(r => r.json()).then(j => { mods = j.mods || []; }).catch(() => { }),
      HubGames.all(true).then(L => { games = L; }).catch(() => { })
    ]);
    paint();
  }

  // ---------- one search for everything ----------
  let sT = 0, sN = 0;
  function openSearch() {
    let d = $('h2SearchOv');
    if (!d) {
      d = document.createElement('div'); d.id = 'h2SearchOv'; d.className = 'ov';
      d.innerHTML = `<div class="hd"><button data-x="close">Back</button><input id="h2Q" placeholder="Search players, games, mods and apps" autocomplete="off" autocapitalize="off" spellcheck="false"></div><div class="bd" id="h2Res"></div>`;
      document.body.append(d);
      d.addEventListener('click', e => { const t = e.target.closest('[data-x],[data-app],[data-play],[data-uid],[data-mod]'); if (!t) return;
        if (t.dataset.x === 'close') return history.back();
        const go = f => { closeSearch(); setTimeout(f, 60); };
        if (t.dataset.app) return go(() => openApp(app(t.dataset.app).open));
        if (t.dataset.play) return go(() => HubGames.show(t.dataset.play));
        if (t.dataset.uid) return go(() => HubChat.profile(t.dataset.uid));
        if (t.dataset.mod) return go(() => goTab('mods'));
      });
      $('h2Q').oninput = () => { clearTimeout(sT); sT = setTimeout(search, 250); };
    }
    d.classList.add('on'); history.pushState({ ov: 'search' }, ''); $('h2Q').value = ''; search(); setTimeout(() => $('h2Q').focus(), 50);
  }
  function closeSearch() { const d = $('h2SearchOv'); if (d && d.classList.contains('on')) { d.classList.remove('on'); history.back(); } }
  addEventListener('popstate', () => { const d = $('h2SearchOv'); if (d) d.classList.remove('on'); });
  async function search() {
    const q = $('h2Q').value.trim().toLowerCase(), my = ++sN, has = s => String(s || '').toLowerCase().includes(q);
    const A = APPS.filter(a => (!a.when || a.when()) && (!q || has(a.name) || has(a.kind)));
    const Gm = games.filter(g => !q || has(g.name) || has(g.by) || has(g.about));
    const M = mods.filter(m => !q || has(m.name) || has(m.by) || has(m.about));
    const sec = (t, h) => h ? `<div class="hmHead"><h3>${t}</h3></div><div class="hmFeed">${h}</div>` : '';
    const row = (attr, img, title, sub) => `<div class="hmAct" ${attr}>${img}<div class="t"><b>${esc(title)}</b><div>${esc(sub)}</div></div></div>`;
    const html = pl => sec('Apps', A.map(a => row(`data-app="${a.key}"`, `<img class="r" src="${esc(a.icon)}" alt="">`, a.name, a.kind)).join(''))
      + sec('Players', pl)
      + sec('Games by players', Gm.slice(0, 30).map(g => row(`data-play="${esc(g.id)}"`, HubGames.okIcon(g.icon) ? `<img class="r" src="${esc(g.icon)}" alt="">` : '', g.name, 'by ' + g.by + ' · ' + HubGames.plays(g.plays))).join(''))
      + sec('Mods', M.slice(0, 30).map(m => row(`data-mod="${esc(m.id)}"`, /^data:image\//.test(m.thumb || '') ? `<img class="r" src="${esc(m.thumb)}" alt="">` : '', m.name, 'Mod by ' + (m.by || 'a player'))).join(''));
    $('h2Res').innerHTML = html(q ? '<p class="note" style="margin:0;padding:12px">Looking for players…</p>' : '') || '<p class="note">Nothing found.</p>';
    if (!q) return;
    let P = []; try { P = (await HubChat.find(q)) || []; } catch (e) { }
    if (my !== sN) return;
    const pl = P.slice(0, 30).map(p => row(`data-uid="${esc(p.uid)}"`, HubChat.avatar(p, 40), p.name, p.user && p.user !== p.name ? '@' + p.user : (p.online ? 'Online' : ''))).join('');
    $('h2Res').innerHTML = html(pl) || `<p class="note">Nothing found for "${esc(q)}".</p>`;
  }

  function onClick(e) {
    const t = e.target.closest('[data-app],[data-go],[data-uid],[data-join],[data-play],[data-game],[data-open],[data-chat],#h2Search,#h2Prof'); if (!t) return;
    if (t.id === 'h2Search') return openSearch();
    if (t.id === 'h2Prof') { const a = account(); if (a) HubChat.profile(a.uid); return; }
    if (t.dataset.join) return openApp('online/?app=1&server=' + encodeURIComponent(t.dataset.join));
    if (t.dataset.chat) return HubChat.openChat(t.dataset.chat, t.dataset.name);
    if (t.dataset.play || t.dataset.game) return HubGames.show(t.dataset.play || t.dataset.game);
    if (t.dataset.open) return openApp(t.dataset.open);
    if (t.dataset.app) return openApp(app(t.dataset.app).open);
    if (t.dataset.go) return goTab(t.dataset.go);
    if (t.dataset.uid) HubChat.profile(t.dataset.uid);
  }
  function shown(t) {
    onHome = t === 'home'; clearInterval(tickT); clearInterval(refreshT); if (!onHome) return;
    build(); paint(); load();
    tickT = setInterval(tick, 1000);
    refreshT = setInterval(() => { if (onHome && !document.hidden && !$('run').classList.contains('on')) load(); }, 30000);
  }
  return { on, shown, openSearch };
})();
