// UltraNautic Hub: the Home screen (for everyone since 18 Dec 2026). A featured row of the newest things, your friends and
// where they are, every app with how many people are in it right now, and what your friends did lately.
// Live numbers and friends come from the hub's Cloudflare Worker (worker/social.js, 'home' over the live connection);
// new mods come from the Mod Gallery (/api/mods/gallery). Nothing here uses Firebase.
const HubHome = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  const isOwner = () => String((account() || {}).name || '').toLowerCase() === 'outernautica';
  // the apps, by the folder they open from (the key is what the server counts)
  const APPS = [
    { key: 'online', name: 'Horizons', open: 'online/?app=1', img: 'hub/home/isles.jpg', verb: 'playing', kind: 'Online world' },
    { key: 'studio', name: 'Studio Prism', open: 'studio/', img: 'icons/v2/studio.jpg', verb: 'making', kind: 'Video, drawing, 3D and music' },
    { key: 'nauticx', name: 'BuildX', open: 'nauticx/index.html', img: 'icons/v2/nauticx.jpg', verb: 'building', kind: 'Game maker' },
    { key: 'carrier', name: 'Gulper Night', open: 'carrier/?app=1', img: 'icons/v2/carrier.jpg', verb: 'playing', kind: 'Survival game', when: () => typeof carrierShown !== 'function' || carrierShown() },
    { key: 'music', name: 'Nautic Music', open: 'music/', img: 'icons/v2/music.jpg', verb: 'making', kind: 'Music maker', when: () => typeof studioShown === 'function' && !studioShown() }
  ];
  const keyOf = u => { const m = String(u || '').match(/^(online\/modmaker|online|studio|nautic|music|nauticx|carrier|garden|tracks|mimic|thrust|library|ballz|translate|shape|tiles)\b/); return !m ? '' : m[1] === 'online/modmaker' ? 'modmaker' : m[1]; };
  // the featured row: newest first. Pictures are real screenshots from the games, or the hub's own painted badges.
  const FEATURED = [
    { img: 'hub/home/lorinix.jpg', tag: 'New in Horizons', title: 'Above the clouds!', text: 'Planet Lorinix is open: floating islands, a balloon merchant and the Storm Band.', btn: 'Play Horizons', app: 'online' },
    { img: 'hub/home/badges.jpg', tag: 'New in the hub', title: 'Profiles and badges', text: 'Earn 10 badges in every app, pick a banner, and join friends right from their profile.', btn: 'Open my profile', go: 'profile' },
    { img: 'hub/home/carrier.jpg', tag: 'Coming 26 January', title: 'Gulper Night', text: 'Your carrier can\'t fly. Grab supplies by day and be inside before the Space Gulper comes.', btn: 'Play Gulper Night', app: 'carrier', when: () => typeof carrierShown !== 'function' || carrierShown() },
    { img: 'hub/home/isles.jpg', tag: 'Mods', title: 'Make your own mod', text: 'Build on the real Horizons map, send it to review, and get it into the Mod Gallery.', btn: 'Open Mods', go: 'mods' }
  ];

  let data = null, mods = [], slide = 0, slideT = 0, built = false, onHome = false, refreshT = 0;
  const recent = () => { try { return JSON.parse(localStorage.getItem('ultranautic.recent') || '{}'); } catch (e) { return {}; } };
  function opened(u) { const k = keyOf(u); if (!k) return; const r = recent(); r[k] = Date.now(); try { localStorage.setItem('ultranautic.recent', JSON.stringify(r)); } catch (e) { } }
  function ago(t) {
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : d < 30 ? d + ' days ago' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  const app = k => APPS.find(a => a.key === k);
  const av = (p, n) => HubChat.avatar(p, n);

  function build() {
    if (built) return; built = true;
    $('p-home').innerHTML = `
      <div class="hmHero"><div class="hmSlides" id="hmSlides"></div><div class="hmDots" id="hmDots"></div></div>
      <div class="hmHead"><h3>Friends</h3><button class="hmLink" data-go="friends">All friends</button></div>
      <div class="hmFriends" id="hmFriends"></div>
      <div class="hmHead"><h3>Play and make</h3><span class="hmLive" id="hmHub"></span></div>
      <div class="hmGrid" id="hmGrid"></div>
      <div class="hmHead"><h3>Happening now</h3></div>
      <div class="hmFeed" id="hmFeed"><p class="note">Loading…</p></div>
      <div class="hmMore"><button data-go="updates">All updates</button><button data-go="help">Help</button></div>`;
    $('p-home').addEventListener('click', onClick);
    const s = $('hmSlides');
    s.addEventListener('scroll', () => { const i = Math.round(s.scrollLeft / Math.max(1, s.clientWidth)); if (i !== slide) { slide = i; dots(); } }, { passive: true });
    s.addEventListener('pointerdown', () => clearInterval(slideT));
  }

  function paintHero() {
    const L = FEATURED.filter(f => !f.when || f.when()), c = (data && data.counts) || {};
    $('hmSlides').innerHTML = L.map((f, i) => `<section class="hmSlide" style="background-image:url('${esc(f.img)}')"><div class="in">
      ${f.app && c[f.app] ? `<div class="hmChip">${c[f.app]} ${c[f.app] === 1 ? 'player' : 'players'} in ${esc(app(f.app).name)} now</div>` : `<div class="hmTag">${esc(f.tag)}</div>`}
      <h2>${esc(f.title)}</h2><p>${esc(f.text)}</p><button class="pri" data-f="${i}">${esc(f.btn)}</button></div></section>`).join('');
    $('hmDots').innerHTML = L.map((f, i) => `<i data-dot="${i}"></i>`).join('');
    dots(); clearInterval(slideT);
    slideT = setInterval(() => { if (!onHome || document.hidden) return; const s = $('hmSlides'), n = L.length; s.scrollTo({ left: ((slide + 1) % n) * s.clientWidth, behavior: 'smooth' }); }, 7000);
  }
  function dots() { document.querySelectorAll('#hmDots i').forEach((d, i) => d.classList.toggle('on', i === slide)); }

  function paintFriends() {
    const F = (data && data.friends) || [];
    const where = f => f.here ? 'Horizons' : f.app && app(f.app) ? app(f.app).name : f.app === 'modmaker' ? 'Mods' : f.inHub ? 'In the hub' : '';
    const L = F.slice().sort((a, b) => (!!b.inHub - !!a.inHub) || String(a.name).localeCompare(String(b.name)));
    $('hmFriends').innerHTML = L.map(f => `<button class="hmFr${f.inHub ? ' on' : ''}" data-uid="${esc(f.uid)}" title="${esc(where(f))}">${av(f, 52)}<b>${esc(f.name)}</b><span>${esc(where(f))}</span></button>`).join('')
      + `<button class="hmFr add" data-go="friends"><div class="av hmPlus" style="width:52px;height:52px">+</div><b>Add</b><span></span></button>`;
    if (!data) $('hmFriends').insertAdjacentHTML('afterbegin', '<p class="note" style="margin:6px 0">Connecting…</p>');
  }

  function paintGrid() {
    const c = (data && data.counts) || {}, r = recent();
    const whoIn = (d, k) => { const L = (d && d.who && d.who[k]) || []; return L.length ? ': ' + L.slice(0, 5).join(', ') + (L.length > 5 ? ` and ${L.length - 5} more` : '') : ''; };
    $('hmHub').textContent = c.hub ? c.hub + ' in the hub now' : '';
    const L = APPS.filter(a => !a.when || a.when());
    $('hmGrid').innerHTML = L.map(a => {
      const n = c[a.key] || (a.key === 'studio' ? c.nautic || 0 : 0);
      const line = n ? `<span class="g">${n} ${a.verb}${esc(whoIn(data, a.key))}</span>` : r[a.key] ? `<span>You: ${ago(r[a.key])}</span>` : `<span>${esc(a.kind)}</span>`;
      return `<button class="hmTile" data-app="${a.key}" style="background-image:url('${esc(a.img)}')"><div class="in"><b>${esc(a.name)}</b>${line}</div></button>`;
    }).join('') + (document.querySelector('#tabs [data-tab=mods]') && $('modsTab').style.display !== 'none'
      ? `<button class="hmTile hmMods" data-go="mods" style="background-image:url('icons/v2/online.jpg')"><div class="in"><b>Mods</b><span>${c.modmaker ? `<span class="g">${c.modmaker} making</span>` : mods.length ? mods.length + ' in the Mod Gallery' : 'Make and share mods'}</span></div></button>` : '');
  }

  function paintFeed() {
    const out = [];
    const played = new Set();
    for (const a of (data && data.acts) || []) {
      const who = a.who || { name: 'Someone' }, n = `<b>${esc(who.name)}</b>`;
      if (a.kind === 'play') {
        // one line per player: their newest time in Horizons
        if (played.has(who.uid)) continue; played.add(who.uid);
        const f = ((data && data.friends) || []).find(x => x.uid === who.uid), now = f && f.here;
        out.push({ at: a.at, av: av(who, 38), html: now ? `${n} is playing Horizons` : `${n} played Horizons`, btn: now ? `<button class="pri" data-join="${esc(f.here)}">Join</button>` : '', uid: who.uid });
      } else if (a.kind === 'badge') {
        const b = HubBadges.get(a.ref); if (!b) continue; const ap = HubBadges.APPS.find(x => x[0] === b.app);
        out.push({ at: a.at, av: av(who, 38), html: `${n} earned <b>${esc(b.name)}</b>${ap ? ' in ' + esc(ap[1]) : ''}`, img: HubBadges.img(b.id), uid: who.uid });
      } else if (a.kind === 'friend' && a.with) {
        out.push({ at: a.at, av: av(who, 38), html: `${n} and <b>${esc(a.with.name)}</b> are friends now`, uid: who.uid });
      }
    }
    for (const m of mods.slice(0, 6)) out.push({ at: m.at || 0, av: '', html: `<b>${esc(m.by || 'A player')}</b>'s mod <b>${esc(m.name)}</b> is in the Mod Gallery`, img: /^data:image\/(jpeg|png|webp);base64,/.test(m.thumb || '') ? m.thumb : '', go: 'mods' });
    // the newest entry of the Updates tab
    document.querySelectorAll('#p-updates section').forEach((s, i) => {
      if (i > 0) return; const d = Date.parse((s.querySelector('.d') || {}).textContent || ''), h = (s.querySelector('h3') || {}).textContent || '';
      if (h) out.push({ at: isNaN(d) ? 0 : d + 12 * 3600000, av: '<img class="hmUp" src="icons/v2/hub2-64.png" alt="">', html: `<b>Update:</b> ${esc(h)}`, go: 'updates', day: true });
    });
    out.sort((a, b) => b.at - a.at);
    $('hmFeed').innerHTML = out.length ? out.slice(0, 25).map(o => `<div class="hmAct"${o.go ? ` data-go="${o.go}"` : o.uid ? ` data-uid="${esc(o.uid)}"` : ''}>${o.av}<div class="t">${o.html}<div>${o.at ? (o.day ? new Date(o.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }) : ago(o.at)) : ''}</div></div>${o.btn || (o.img ? `<img class="r" src="${esc(o.img)}" alt="">` : '')}</div>`).join('')
      : '<p class="note">When your friends play, earn badges or make friends, it shows here.</p>';
  }

  function paint() { if (!built) return; paintHero(); paintFriends(); paintGrid(); paintFeed(); }

  async function load() {
    try { data = await HubChat.home(); } catch (e) { if (!data) $('hmFeed').innerHTML = `<p class="note">${esc(e.message)}</p>`; }
    paint();
  }
  async function loadMods() {
    try { const r = await fetch('api/mods/gallery', { cache: 'no-store' }); const j = await r.json(); mods = (j.mods || []).sort((a, b) => (b.at || 0) - (a.at || 0)); } catch (e) { }
    paint();
  }

  function onClick(e) {
    const t = e.target.closest('[data-f],[data-app],[data-go],[data-uid],[data-join],[data-dot]'); if (!t) return;
    if (t.dataset.dot) { const s = $('hmSlides'); clearInterval(slideT); s.scrollTo({ left: +t.dataset.dot * s.clientWidth, behavior: 'smooth' }); return; }
    if (t.dataset.join) { openApp('online/?app=1&server=' + encodeURIComponent(t.dataset.join)); return; }
    if (t.dataset.f) {
      const f = FEATURED.filter(x => !x.when || x.when())[+t.dataset.f]; if (!f) return;
      if (f.app) openApp(app(f.app).open);
      else if (f.go === 'profile') { const a = account(); if (a) HubChat.profile(a.uid); }
      else goTab(f.go);
      return;
    }
    if (t.dataset.app) { openApp(app(t.dataset.app).open); return; }
    if (t.dataset.go) { goTab(t.dataset.go); return; }
    if (t.dataset.uid) HubChat.profile(t.dataset.uid);
  }

  function shown(t) {
    if (typeof HubHome2 !== 'undefined' && HubHome2.on()) { onHome = false; return HubHome2.shown(t); }
    onHome = t === 'home'; if (!onHome) return;
    build(); paint(); load(); loadMods();
    clearInterval(refreshT); refreshT = setInterval(() => { if (onHome && !document.hidden && !$('run').classList.contains('on')) load(); }, 10000);
  }
  // the beta is only for Outernautica until it's released
  const on = () => true;
  return { shown, opened, on, keyOf };
})();
