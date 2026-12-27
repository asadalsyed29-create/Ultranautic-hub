// UltraNautic Hub: Chat (Everyone + your friends), Friends (search players, friend requests) and player profiles
// with an optional YouTube channel. Everything goes over one live connection to the hub's Cloudflare Worker
// (/api/social/ws, worker/social.js), opened when you first use Chat, Friends or a profile.
const HubChat = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  const HUES = [200, 170, 260, 320, 20, 45, 140, 290];
  const okImg = u => typeof u === 'string' && (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u) || /^https:\/\/lh\d\.googleusercontent\.com\/[^\s"'()<>]+$/.test(u) || /^https:\/\/yt3\.(googleusercontent|ggpht)\.com\/[^\s"'()<>]+$/.test(u));
  function avatar(p, size) {
    const n = (p && p.name) || '?';
    if (p && okImg(p.photo)) return `<div class="av" style="width:${size}px;height:${size}px"><img src="${esc(p.photo)}" alt="" referrerpolicy="no-referrer"></div>`;
    let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return `<div class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px;background:hsl(${HUES[h % HUES.length]} 55% 32%)">${esc(n[0].toUpperCase())}</div>`;
  }
  const tag = p => p && p.admin ? '<span class="tag">Admin</span>' : '';
  const ytUrl = yt => 'https://www.youtube.com/' + (yt[0] === '@' ? yt : yt.replace(/^channel\//, 'channel/'));
  // Outernautica's invite to Horizons, shown even while another app is open
  function showInvite(m) {
    const old = document.getElementById('hubInvite'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'hubInvite'; d.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9999;background:linear-gradient(#ffe7a3,#f2b93b);color:#4a2c00;border:2px solid #a8720f;border-radius:12px;padding:10px 14px;display:flex;gap:10px;align-items:center;font:700 14px system-ui;box-shadow:0 4px 18px rgba(0,0,0,.4);max-width:92vw';
    const t = document.createElement('span'); t.textContent = String(m.name || 'Outernautica') + ' invited you to play Horizons!';
    const j = document.createElement('button'); j.textContent = 'Join'; j.style.cssText = 'border:0;border-radius:8px;padding:7px 14px;background:#4a2c00;color:#ffe7a3;font:inherit';
    const x = document.createElement('button'); x.textContent = 'Later'; x.style.cssText = 'border:0;background:none;color:#4a2c00;font:inherit;text-decoration:underline';
    j.onclick = () => { d.remove(); if (typeof openApp === 'function') openApp('online/?app=1&server=' + encodeURIComponent(m.link)); };
    x.onclick = () => d.remove(); d.append(t, j, x); document.body.append(d); setTimeout(() => d.remove(), 60000);
  }
  const invite = to => ask('invite', { to: to === 'all' ? 'all' : 'friends', link: hereNow });
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3000); }

  // ---------- the live connection ----------
  let ws = null, opening = null, wanted = false, dropped = false, tries = 0, n = 0, pingT = 0, hideT = 0;
  const waiting = new Map();
  async function token() { const u = await HubAccount.user(); if (!u) { HubAccount.needSignIn(); throw new Error('Sign in again first.'); } return u.getIdToken(); }
  function connect() {
    if (ws && ws.readyState === 1) return Promise.resolve();
    if (opening) return opening;
    wanted = true;
    opening = (async () => {
      if (!navigator.onLine) throw new Error('No internet. Connect and try again.');
      const t = await token();
      const url = new URL('api/social/ws', location.href); url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; url.searchParams.set('t', t);
      await new Promise((res, rej) => {
        const s = new WebSocket(url.href); let done = false;
        s.onopen = () => { done = true; ws = s; tries = 0; res(); };
        s.onmessage = e => got(e.data);
        s.onclose = () => { if (ws === s) ws = null; for (const [, w] of waiting) w.rej(new Error('The connection dropped. Try again.')); waiting.clear(); if (!done) rej(new Error('Could not reach the chat. Check your internet and try again.')); else { dropped = true; again(); } };
      });
      pushSync(); loadBlocks();
      if (hereNow) call('here', { link: hereNow }).catch(() => { });
      if (appNow) call('app', { app: appNow }).catch(() => { });
      call('badges', { ids: HubBadges.mine(), first: true }).then(r => HubBadges.keep(r.badges)).catch(() => { });
      clearInterval(pingT); pingT = setInterval(() => { if (ws && ws.readyState === 1) ws.send('ping'); }, 30000);
      call('hello', { photo: (account() || {}).photo || undefined }).then(r => { me = r.me; if (me.linked) keep(me); if (!me.linked && (account() || {}).ytid) { HubAccount.rename({ ytid: '', yt: '', ytname: '' }); gate(() => { }); } }).catch(() => { });
      // after a drop, fill in what was missed
      if (dropped) { dropped = false; if (open) loadRoom(true); if (onPage === 'friends') paintFriends(); else if (onPage === 'chat') paintList(); }
    })().finally(() => { opening = null; });
    return opening;
  }
  // comes back by itself after a drop, waiting a little longer each time
  function again() { if (!wanted || document.hidden) return; const d = Math.min(30000, 1000 * 2 ** tries++); setTimeout(() => { if (wanted && !document.hidden) { dropped = true; connect().catch(() => again()); } }, d); }
  document.addEventListener('visibilitychange', () => {
    clearTimeout(hideT);
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'vis', on: !document.hidden }));
    if (document.hidden) hideT = setTimeout(() => { if (ws) { const s = ws; ws = null; s.close(); } }, 120000);
    else if (wanted && !ws) { dropped = true; connect().catch(() => { }); }
  });
  function call(t, o) {
    return new Promise((res, rej) => {
      if (!ws || ws.readyState !== 1) return rej(new Error('Not connected. Try again.'));
      const tagId = ++n; waiting.set(tagId, { res, rej });
      ws.send(JSON.stringify(Object.assign({ t, tag: tagId }, o || {})));
      setTimeout(() => { if (waiting.has(tagId)) { waiting.delete(tagId); rej(new Error('No answer. Try again.')); } }, 15000);
    });
  }
  const ask = async (t, o) => { await connect(); return call(t, o); };
  function got(data) {
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (m.t === 'invite') { showInvite(m); return; }
    if (m.t === 'feedback' || m.t === 'feedback-reply') { dispatchEvent(new CustomEvent('hubfeedback', { detail: m.t })); return; }
    if (m.t === 're') { const w = waiting.get(m.tag); if (!w) return; waiting.delete(m.tag); m.error ? w.rej(new Error(m.error)) : w.res(m); return; }
    if (m.t === 'msg') {
      const mine = m.msg.uid === (me && me.uid);
      readable(m.to, m.msg).then(msg => {
        if (open && open.to === m.to) addMsg(msg);
        else if (m.to !== 'all' && !mine) { unread.add(m.to); paintDots(); toast(msg.name + ': ' + msg.text.slice(0, 80)); }
      });
      return;
    }
    if (m.t === 'del') { const e = document.querySelector(`#chatMsgs [data-id="${m.id}"]`); if (e) e.remove(); return; }
    // your channel was linked to another account by its owner: link one again
    if (m.t === 'unlinked') { HubAccount.rename({ ytid: '', yt: '', ytname: '' }); gate(() => { }); return; }
    if (m.t === 'news') { toast(m.text); return; }
    // banned, unbanned, a warning, or an answer to a ban appeal (hub/standing.js shows them)
    if (['banned', 'unbanned', 'warned', 'appeal'].includes(m.t)) { dispatchEvent(new CustomEvent('hubstanding', { detail: m.t })); return; }
    if (m.t === 'report') { dispatchEvent(new CustomEvent('hubfeedback', { detail: 'report' })); return; }
    if (m.t === 'friends') { if (m.news) toast(m.news); if (onPage === 'friends') paintFriends(); if (onPage === 'chat') paintList(); }
  }

  // ---------- phone notifications ----------
  // The hub's offline helper (sw.js) gets a push with no text in it, asks the server what's new (names only) and shows it.
  const PUSH_BAR = id => `<div class="pushBar" id="${id}" style="display:none"><span>Get a notification on this phone when someone sends you a friend request, accepts yours, or messages you.<em></em></span><button class="pri">Turn on</button></div>`;
  const pushCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushWanted = () => localStorage.getItem('ultranautic.push') === '1';
  // the Android app's WebView has no web notifications at all (window.Notification is missing there)
  const perm = () => 'Notification' in window ? Notification.permission : 'default';
  const inApp = () => !!(window.HubApp && HubApp.inApp);
  function pushPaint() {
    const show = pushCan() && !(pushWanted() && perm() === 'granted');
    for (const id of ['chatPush', 'frPush']) if ($(id)) $(id).style.display = show ? '' : 'none';
    if ($('setPushT') && inApp() && window.NauticApp.desktop) { $('setPushT').textContent = 'Notifications aren\'t in the Windows app yet. You get them in the phone app.'; $('setPush').disabled = true; return; }
    if ($('setPushT') && inApp() && !$('setPushTest')) { const t = document.createElement('button'); t.id = 'setPushTest'; t.textContent = 'Send a test notification'; t.onclick = async () => { t.disabled = true; try { const A = window.NauticApp, tok = A && A.fcmToken && A.fcmToken(); if (tok) await call('push-on', { ep: 'fcm:' + tok }); const r = await call('push-test', {}); toast(r.sent ? 'Sent. It arrives in a few seconds.' : tok ? 'The hub\'s server could not reach this app. Try again in a minute.' : 'Google hasn\'t given this phone its notification address yet' + (A.fcmError && A.fcmError() ? ' (' + A.fcmError() + ')' : '') + '. Wait a minute, then tap this again.'); } catch (e) { toast(e.message); } t.disabled = false; }; $('setPush').after(t); }
    if ($('setPushT') && inApp()) { const A = window.NauticApp, on = !!(A && A.notifyOn && A.notifyOn()); $('setPushT').textContent = on ? 'On for this app.' : 'Off. Tap Turn on and allow notifications for UltraNautic Hub.'; $('setPush').textContent = on ? 'Phone settings' : 'Turn on'; $('setPush').disabled = !(A && A.askNotify); return; }
    if ($('setPushT')) { $('setPushT').textContent = !pushCan() ? 'This browser can\'t show notifications. On iPhone, add the hub to your Home Screen first.' : pushWanted() && perm() === 'granted' ? 'On for this phone.' : perm() === 'denied' ? 'Blocked. Allow notifications for this site in your browser settings.' : 'Off.'; $('setPush').textContent = pushWanted() && perm() === 'granted' ? 'Turn off' : 'Turn on'; $('setPush').disabled = !pushCan(); }
  }
  // a phone's push service can hang with no answer at all, so every step gives up after a while
  const within = (ms, p, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what)), ms))]);
  const NO_ANSWER = 'Your phone\'s notification service didn\'t answer. Make sure Google Play services is on and up to date, and that Chrome may run in the background (on Xiaomi: Settings, Apps, Chrome, Autostart on and Battery saver set to No restrictions). Then tap Try again.';
  async function pushSub(make) {
    const reg = await within(10000, navigator.serviceWorker.ready, 'The hub is still getting ready. Close it, open it again, and tap Try again.');
    const key = (await (await within(15000, fetch('api/social/vapid', { cache: 'no-store' }), 'No internet. Connect and try again.')).json()).key;
    const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let sub = await within(10000, reg.pushManager.getSubscription(), NO_ANSWER).catch(() => null);
    if (sub && sub.options && sub.options.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))) !== btoa(String.fromCharCode(...raw))) { await sub.unsubscribe(); sub = null; }
    // a phone's push service sometimes fails the first time ("push service error"): start clean and try again a few times
    for (let i = 0; !sub && make; i++) {
      try { sub = await within(20000, reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }), 'push service: no answer'); }
      catch (e) {
        if (i >= 2 || /no answer/.test(e.message)) throw new Error(/push service/i.test(e.message) ? NO_ANSWER : e.message);
        const old = await within(5000, reg.pushManager.getSubscription(), 'x').catch(() => null); if (old) await within(5000, old.unsubscribe(), 'x').catch(() => { });
        await new Promise(r => setTimeout(r, 1500 * (i + 1)));
      }
    }
    return sub;
  }
  async function pushOn() {
    if (!pushCan()) throw new Error('This browser can\'t show notifications. On iPhone, add the hub to your Home Screen first.');
    if (await within(60000, Notification.requestPermission(), 'No answer. Tap Try again.') !== 'granted') { pushPaint(); throw new Error('Notifications are blocked. Allow them for this site in your browser settings.'); }
    const sub = await pushSub(true);
    await ask('push-on', { ep: sub.endpoint });
    localStorage.setItem('ultranautic.push', '1'); pushPaint(); toast('Notifications are on.');
  }
  async function pushOff() {
    localStorage.removeItem('ultranautic.push');
    try { const sub = await pushSub(false); if (sub) { await ask('push-off', { ep: sub.endpoint }).catch(() => { }); await sub.unsubscribe(); } } catch (e) { }
    pushPaint();
  }
  // on every connect: make sure this phone's address belongs to whoever is signed in now
  async function pushSync() {
    // the Android app: its own notifications through Firebase (the app hands over its address when it has one)
    if (inApp()) { const A = window.NauticApp; for (let i = 0; i < 10 && A && A.fcmToken; i++) { const t = A.fcmToken(); if (t) { try { await call('push-on', { ep: 'fcm:' + t }); } catch (e) { } return; } await new Promise(r => setTimeout(r, 3000)); } return; }
    try { if (pushCan() && pushWanted() && perm() === 'granted') { const sub = await pushSub(true); if (sub) await call('push-on', { ep: sub.endpoint }); } } catch (e) { } }
  // tapping a notification opens the right place: a chat message opens that chat, an invite joins their Horizons server,
  // anything about a player opens their profile. An open app or window is closed first so the place shows on top.
  function hubGo(d) {
    d = d || {}; let go = String(d.hubGo || ''); if (!go) return;
    const who = String(d.who || '');
    // older notifications said only 'chat' and kept the friend in who
    if (go === 'chat' && /^[A-Za-z0-9_-]{6,64}$/.test(who)) go = 'chat=' + who;
    // the hub isn't ready yet (the app or page is still starting): it opens this place once it is (index.html fromHash)
    if (!window.hubReady) { history.replaceState(null, '', location.pathname + '#' + go); return; }
    const run = document.getElementById('run');
    if (run && run.classList.contains('on') && typeof closeApp === 'function') closeApp();
    ['chatOv', 'profOv'].forEach(id => { const o = document.getElementById(id); if (o) o.classList.remove('on'); });
    open = null;
    history.replaceState(null, '', location.pathname + '#' + go); window.fromHash();
  }
  // a chat with a player, from a notification (#chat=uid)
  function chatWith(uid) { ask('profile', { uid }).then(r => openChat(uid, r.person.name, r.person)).catch(e => toast(e.message || 'Couldn\'t open that chat.')); }
  // an invite notification (#join=uid): join the Horizons server they're on now, or show their profile if they left
  async function joinPlayer(uid) {
    let r; try { r = await ask('profile', { uid }); } catch (e) { toast(e.message || 'Couldn\'t open that game.'); return; }
    if (r.person.here && typeof openApp === 'function') openApp('online/?app=1&server=' + encodeURIComponent(r.person.here));
    else { toast(r.person.name + ' isn\'t in Horizons any more.'); profile(uid); }
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => hubGo(e.data));
  // notifications are required: the hub stays covered until they are on. Only a phone that really can't get them
  // (no support at all, or its push service keeps failing) gets a way past, and it is told why.
  // step-by-step help for turning notifications on, for each kind of phone and computer
  const GUIDES = [
    ['xiaomi', 'Xiaomi, Redmi, POCO', ['Open your phone\'s Settings.', 'Tap Apps, then Manage apps, then Chrome.', 'Tap Notifications and turn them on.', 'Go back and turn Autostart on.', 'Tap Battery saver and pick No restrictions.', 'Still failing? Open Settings, then Connection & sharing, then Private DNS, and pick Off. Turn off any VPN or ad blocker too, since they can block Google\'s notification service.', 'Come back to the hub and tap Turn on.']],
    ['samsung', 'Samsung', ['Open your phone\'s Settings.', 'Tap Apps, then Chrome.', 'Tap Notifications and turn on Allow notifications.', 'Go back, tap Battery and pick Unrestricted.', 'Still failing? Turn off Private DNS (Settings, Connections, More connection settings, Private DNS, Off), and any VPN or ad blocker.', 'Come back to the hub and tap Turn on.']],
    ['android', 'Other Android phones', ['Press and hold the UltraNautic Hub icon on your home screen, then tap App info (or the i).', 'Tap Notifications and turn them on.', 'If it still doesn\'t work: in your phone\'s Settings, open Apps, then Chrome, and turn Notifications on there too.', 'Still failing? Turn off Private DNS (in Settings, search for Private DNS), and any VPN or ad blocker, since they can block Google\'s notification service.', 'Come back to the hub and tap Turn on.']],
    ['iphone', 'iPhone and iPad', ['Open the hub in Safari.', 'Tap the Share button (the square with an arrow pointing up). On iPad it is at the top right, next to the web address.', 'Scroll down and tap Add to Home Screen, then Add.', 'Open the hub from the new icon on your Home Screen (not from Safari).', 'Tap Turn on, then Allow.', 'No Add to Home Screen, or no Turn on button? Your iPhone or iPad is too old for web notifications (it needs iOS or iPadOS 16.4 or newer). Tap Continue without notifications and play anyway.', 'Turned it off before? Open Settings, then Notifications, then UltraNautic Hub, and turn on Allow Notifications.']],
    ['windows', 'Windows', ['In Chrome or Edge, click the small icon left of the web address.', 'Set Notifications to Allow, then reload the hub.', 'If none show up: open Windows Settings, then System, then Notifications, and turn notifications on for Chrome or Edge.', 'Tap Turn on in the hub.']],
    ['mac', 'Mac', ['In Chrome, click the small icon left of the web address and set Notifications to Allow. In Safari: Safari menu, Settings, Websites, Notifications, Allow.', 'Open System Settings, then Notifications, then Google Chrome (or Safari), and turn on Allow notifications.', 'Reload the hub and tap Turn on.']],
  ];
  function myDevice() {
    const u = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iphone';
    if (/Android/.test(u)) return /Redmi|Xiaomi|\bMI\b|POCO|M210|2201|2211|2312/i.test(u) ? 'xiaomi' : /SM-|Samsung/i.test(u) ? 'samsung' : 'android';
    if (/Windows/.test(u)) return 'windows';
    if (/Mac/.test(u)) return 'mac';
    return 'android';
  }
  function guideHtml() {
    return `<div class="guide"><p><b>How to turn them on</b></p><div class="gTabs">${GUIDES.map(g => `<button data-g="${g[0]}">${esc(g[1])}</button>`).join('')}</div><ol class="gSteps"></ol></div>`;
  }
  function guideWire(box) {
    const pick = k => { const g = GUIDES.find(x => x[0] === k) || GUIDES[2]; box.querySelectorAll('.gTabs button').forEach(b => b.classList.toggle('on', b.dataset.g === g[0])); box.querySelector('.gSteps').innerHTML = g[2].map(t => `<li>${esc(t)}</li>`).join(''); };
    box.querySelectorAll('.gTabs button').forEach(b => b.onclick = () => pick(b.dataset.g));
    pick(myDevice());
    // Chrome can tell the exact phone model, which picks the right steps on a Xiaomi or Samsung
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) navigator.userAgentData.getHighEntropyValues(['model']).then(v => { const m = v.model || ''; if (/Redmi|Xiaomi|POCO|^M2|^2[0-9]{3}/i.test(m)) pick('xiaomi'); else if (/^SM-/i.test(m)) pick('samsung'); }).catch(() => { });
  }
  function askPush() {
    if (inApp()) return;
    if (pushWanted() && pushCan() && perm() === 'granted') return;
    const d = document.createElement('div'); d.className = 'ov on'; d.style.zIndex = 60;
    // iPhone and iPad only get notifications from the hub added to the Home Screen (iOS 16.4 or newer); a Safari or Chrome tab never can
    const ios = myDevice() === 'iphone', home = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const no = !pushCan() || (ios && !home);
    d.innerHTML = `<div class="hd"><h3>Notifications</h3></div><div class="bd"><p>${no ? (ios ? (home ? 'This iPhone or iPad is too old for web notifications (it needs iOS 16.4 or newer). You can still play: tap Continue without notifications.' : 'On iPhone and iPad, notifications only work after you add the hub to your Home Screen (steps below). You can also just play without them: tap Continue without notifications.') : 'This browser can\'t show notifications. You can still play: tap Continue without notifications.') : 'The hub needs notifications, so your phone can tell you when someone sends you a friend request, accepts yours, or messages you, even when the hub is closed.'}</p><p class="check bad pa-m"></p><div class="bar">${no ? '' : '<button class="pri pa-on">Turn on</button>'}<button class="pa-skip${no ? ' pri' : ''}" style="display:${no ? '' : 'none'}">Continue without notifications</button>${String((account() || {}).name || '').toLowerCase() === 'outernautica' ? '<button class="pa-dec">Decline</button>' : ''}</div>${guideHtml()}</div>`;
    document.body.append(d); guideWire(d);
    // only Outernautica can say no (asked again the next time the hub opens)
    const dec = d.querySelector('.pa-dec'); if (dec) dec.onclick = () => d.remove();
    d.querySelector('.pa-skip').onclick = () => d.remove();
    const on = d.querySelector('.pa-on'); if (!on) return;
    const m = d.querySelector('.pa-m');
    let busy = false, blocked = false, fails = 0;
    // the phone keeps saying no (Chrome can stop asking, or block it with no way to allow it): after 3 tries let them in;
    // the hub asks again the next time it opens
    const letIn = () => { if (++fails >= 3) d.querySelector('.pa-skip').style.display = ''; };
    const done = () => { d.remove(); removeEventListener('focus', recheck); document.removeEventListener('visibilitychange', recheck); };
    async function turnOn() {
      if (busy) return; busy = true; on.disabled = true; m.className = 'check pa-m'; m.textContent = blocked ? 'Checking…' : 'Turning on…';
      try { await pushOn(); done(); }
      catch (e) {
        m.className = 'check bad pa-m'; on.disabled = false;
        if (perm() !== 'granted') showBlocked();
        else { on.textContent = 'Try again'; m.textContent = 'Your phone didn\'t let the hub turn them on yet. Follow the steps below, then tap Try again.'; }
        // the phone's push service itself failed after several tries: let them in, the hub can't fix that phone
        if (ios || perm() === 'granted') d.querySelector('.pa-skip').style.display = '';
        letIn();
      }
      busy = false;
    }
    // blocked, or Chrome quietly hid the question: show how to allow them in the phone's settings, and check again by itself on return
    function showBlocked() {
      blocked = true; on.textContent = 'Check again';
      m.textContent = 'Notifications are blocked for the hub. Allow them, then come back.';
      if (!d.querySelector('.pa-blk')) {
        const ol = document.createElement('ol'); ol.className = 'gSteps pa-blk';
        ol.innerHTML = BLOCKED.map(t => `<li>${esc(t)}</li>`).join('');
        m.after(ol);
      }
    }
    async function recheck() {
      if (document.visibilityState !== 'visible' || !blocked || busy || !d.isConnected) return;
      if (perm() === 'granted') turnOn();
    }
    addEventListener('focus', recheck); document.addEventListener('visibilitychange', recheck);
    try { navigator.permissions.query({ name: 'notifications' }).then(st => { st.onchange = () => { if (d.isConnected && st.state === 'granted') turnOn(); }; }).catch(() => { }); } catch (e) { }
    on.onclick = () => { if (blocked && perm() === 'denied') { m.className = 'check bad pa-m'; m.textContent = 'Still blocked. Follow the steps below to allow notifications, then come back.'; letIn(); return; } turnOn(); };
    if (perm() === 'denied') showBlocked();
  }
  const BLOCKED = [
    'Using the hub in Chrome: tap the icon left of the web address (a lock, or two sliders), then Permissions (or Site settings), then Notifications, and pick Allow.',
    'See a small bell with a line through it in the address bar? Tap it, then Allow.',
    'Using the installed hub app: press and hold the UltraNautic Hub icon, tap App info (or the i), then Notifications, and turn them on.',
    'Still blocked? In Chrome, tap the three dots, then Settings, then Site settings, then Notifications. Find ultranautic.asadalsyed29.workers.dev under Blocked and set it to Allow.',
    'Come back to the hub. It checks by itself, or tap Check again.',
  ];
  function pushToggle() { if (inApp()) { if (window.NauticApp && NauticApp.askNotify) NauticApp.askNotify(); setTimeout(pushPaint, 1500); return; } (pushWanted() && perm() === 'granted' ? pushOff() : pushOn()).catch(e => { toast(e.message); pushPaint(); }); }
  // ---------- friend chats sent while the lock was on (18 Dec 2026) ----------
  // The lock was taken off the same day; this only opens the few messages sent locked, with the key from log in.
  const Lock = (() => {
    const te = new TextEncoder(), td = new TextDecoder();
    const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
    const EC = { name: 'ECDH', namedCurve: 'P-256' };
    const LS = () => 'ultranautic.chatkey.' + ((account() || {}).uid || '');
    let mine = null; const shared = new Map(), pubs = new Map();
    async function fromLocal() {
      if (mine) return mine;
      let j = null; try { j = JSON.parse(localStorage.getItem(LS()) || 'null'); } catch (e) { }
      if (!j || !j.d) return null;
      mine = { priv: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: j.d, x: j.x, y: j.y, ext: true }, EC, false, ['deriveBits']), pub: j.x + '.' + j.y };
      return mine;
    }
    async function passKey(pw, salt) {
      const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    // is the password really this account's? (so the key is never locked with a typo)
    async function passOk(pw) {
      const u = await HubAccount.user(), name = String((account() || {}).name || '').toLowerCase();
      try { await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(name + '@users.ultranautic.app', pw)); return true; }
      catch (e) { if (e.code === 'auth/too-many-requests') throw new Error('Too many tries. Wait a minute and try again.'); if (e.code === 'auth/network-request-failed') throw new Error('No internet. Connect and try again.'); return false; }
    }
    // opens (or makes, the first time) this player's key with their password
    async function unlock(pw) {
      const r = await ask('key');
      if (r.box) {
        const b = JSON.parse(r.box);
        let j; try { j = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(b.i) }, await passKey(pw, unb64(b.s)), unb64(b.c)))); }
        catch (e) { throw new Error('Wrong password.'); }
        localStorage.setItem(LS(), JSON.stringify(j)); mine = null; return fromLocal();
      }
      if (!(await passOk(pw))) throw new Error('Wrong password.');
      const kp = await crypto.subtle.generateKey(EC, true, ['deriveBits']), e = await crypto.subtle.exportKey('jwk', kp.privateKey), j = { d: e.d, x: e.x, y: e.y };
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pw, salt), te.encode(JSON.stringify(j)));
      const got = await ask('key-set', { pub: j.x + '.' + j.y, box: JSON.stringify({ v: 1, s: b64(salt), i: b64(iv), c: b64(c) }) });
      if (got.pub !== j.x + '.' + j.y) return unlock(pw); // another device made one first: open that one
      localStorage.setItem(LS(), JSON.stringify(j)); mine = null; return fromLocal();
    }
    async function keyFor(uid) {
      if (shared.has(uid)) return shared.get(uid);
      const me_ = await fromLocal(); if (!me_) throw new Error('locked');
      let pub = pubs.get(uid); if (!pub) { pub = (await ask('pubkey', { uid })).pub; if (!pub) throw new Error('nokey'); pubs.set(uid, pub); }
      const [x, y] = pub.split('.');
      const theirs = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, ext: true }, EC, false, []);
      const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, me_.priv, 256);
      const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
      const ids = [(account() || {}).uid, uid].sort().join(':');
      const k = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('ultranautic-dm-1'), info: te.encode(ids) }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      shared.set(uid, k); return k;
    }
    async function seal(uid, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); return 'e1:' + b64(iv) + ':' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(uid), te.encode(text))); }
    async function open_(uid, text) {
      const m = /^e1:([A-Za-z0-9+/=]{16}):([A-Za-z0-9+/=]+)$/.exec(String(text || ''));
      if (!m) return '(This message could not be opened.)';
      try { return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(m[1]) }, await keyFor(uid), unb64(m[2]))); }
      catch (e) { if (e.message === 'locked') throw e; return '(This message could not be opened.)'; }
    }
    return { has: async () => !!(await fromLocal()), unlock, seal, open: open_, forget(uid) { shared.delete(uid); pubs.delete(uid); } };
  })();
  // the password typed at sign-in opens the key right away, so most players never see the password box
  addEventListener('hubpassword', e => { const pw = e.detail; setTimeout(() => connect().then(() => Lock.has()).then(h => h || Lock.unlock(pw)).catch(() => { }), 0); });
  // a message as the reader sees it (friend chats are opened here)
  async function readable(to, m) {
    if (to === 'all') return m;
    // friend chats are plain again; only messages sent while the lock was on (18 Dec 2026) are opened here
    if (!/^e1:/.test(String(m.text || ''))) return m;
    let text; try { text = await Lock.open(to, m.text); } catch (e) { text = '(Locked message. Log out and back in to read it.)'; }
    return Object.assign({}, m, { text });
  }

  // ---------- pages ----------
  let me = null, onPage = '', open = null, friendsList = [];
  const unread = new Set();
  function build() {
    if ($('p-chat')) return;
    const c = document.createElement('div'); c.className = 'page'; c.id = 'p-chat';
    c.innerHTML = `${PUSH_BAR('chatPush')}<p class="note" id="chatNote">Chat with everyone in the hub, or with your friends.</p><div class="plist" id="chatList"></div>`;
    const f = document.createElement('div'); f.className = 'page'; f.id = 'p-friends';
    f.innerHTML = `${PUSH_BAR('frPush')}<div class="bar"><input id="frQ" maxlength="20" placeholder="Search for a name or username" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri" id="frGo">Search</button></div>
      <div class="plist" id="frFound"></div><div id="frLists"></div><div class="plist" id="frAll"></div>`;
    const up = $('p-updates'); up.parentNode.insertBefore(c, up); up.parentNode.insertBefore(f, up);
    document.body.insertAdjacentHTML('beforeend', `
      <div class="ov" id="chatOv"><div class="hd"><button id="chatBack">Back</button><h3 id="chatTitle"></h3><button id="chatProf">Profile</button></div>
        <div class="bd" id="chatBody"><button id="chatOlder" style="display:none">Show older messages</button><div id="chatMsgs"></div></div>
        <div class="chatIn"><textarea id="chatText" rows="1" placeholder="Message"></textarea><button class="pri" id="chatSend">Send</button></div></div>
      <div class="ov" id="profOv"><div class="hd"><button id="profBack">Back</button><h3>Profile</h3></div><div class="bd" id="profBody"></div></div>`);
    for (const id of ['chatPush', 'frPush']) $(id).querySelector('button').onclick = async () => { const bar = $(id), b = bar.querySelector('button'), m = bar.querySelector('em'); b.disabled = true; m.textContent = 'Turning on…'; try { await pushOn(); m.textContent = ''; } catch (e) { m.textContent = e.message; } b.disabled = false; };
    pushPaint();
    let qt = 0;
    $('frQ').oninput = () => { clearTimeout(qt); qt = setTimeout(search, 350); };
    $('frQ').onkeydown = e => { if (e.key === 'Enter') search(); };
    $('frGo').onclick = search;
    $('chatBack').onclick = () => history.back(); $('profBack').onclick = () => history.back();
    $('chatSend').onclick = send;
    $('chatText').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
    $('chatText').oninput = () => { const t = $('chatText'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; };
    $('chatOlder').onclick = () => loadRoom(false);
    $('chatProf').onclick = () => open && open.to !== 'all' && profile(open.to);
    addEventListener('popstate', () => {
      if ($('profOv').classList.contains('on') && !(history.state && history.state.ov === 'prof')) $('profOv').classList.remove('on');
      if ($('chatOv').classList.contains('on') && !(history.state && (history.state.ov === 'chat' || history.state.ov === 'prof'))) { $('chatOv').classList.remove('on'); open = null; }
    });
  }
  const say = (box, t) => { $(box).innerHTML = `<p class="note">${esc(t)}</p>`; };
  function row(p, buttons) {
    return `<div class="prow" data-uid="${esc(p.uid)}"><button class="pwho" data-prof="${esc(p.uid)}">${avatar(p, 40)}<span><b>${esc(p.name)}</b>${p.yt || p.user ? `<small>${esc([p.yt && p.yt[0] === '@' ? p.yt : '', p.user && p.user !== p.name ? p.user : ''].filter(Boolean).join(' · '))}</small>` : ''}${tag(p)}</span></button><div class="pbtns">${buttons || ''}</div></div>`;
  }
  function stateButtons(p) {
    if (p.state === 'friend') return `<button class="pri" data-act="chat" data-uid="${esc(p.uid)}">Message</button>`;
    if (p.state === 'asked') return `<button data-act="decline" data-uid="${esc(p.uid)}">Cancel request</button>`;
    if (p.state === 'asks-me') return `<button class="pri" data-act="accept" data-uid="${esc(p.uid)}">Accept</button><button data-act="decline" data-uid="${esc(p.uid)}">Decline</button>`;
    if (p.state === 'me') return '';
    return `<button class="pri" data-act="ask" data-uid="${esc(p.uid)}">Add friend</button>`;
  }
  function wire(box, people) {
    box.querySelectorAll('[data-prof]').forEach(b => b.onclick = () => profile(b.dataset.prof));
    box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act, b.dataset.uid, people.find(p => p.uid === b.dataset.uid), b));
  }
  async function act(a, uid, p, b) {
    if (a === 'chat') { openChat(uid, p ? p.name : '', p); return; }
    if (a === 'remove' && !await confirmBox('Remove ' + (p ? p.name : 'this player') + ' from your friends?')) return;
    if (b) b.disabled = true;
    try { await ask(a, { uid }); } catch (e) { show('Something went wrong', e.message); }
    if (b) b.disabled = false;
    if (onPage === 'friends') { paintFriends(); paintAll(); if ($('frQ').value.trim()) search(); }
    if ($('profOv').classList.contains('on')) profile(uid, true);
  }

  // ---------- keeping chat safe: block, report, ban ----------
  const blocks = new Set();
  async function loadBlocks() { try { const r = await call('blocks'); blocks.clear(); r.blocks.forEach(b => blocks.add(b)); return r; } catch (e) { return null; } }
  // a small hub panel with buttons (never the browser's own dialogs)
  function sheet(title, text, opts, input) {
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'ov on'; d.style.zIndex = 65;
      d.innerHTML = `<div class="hd"><button class="sh-x">Back</button><h3></h3></div><div class="bd"><p class="sh-t"></p>${input ? '<textarea class="sh-in" rows="3" maxlength="500" style="width:100%;box-sizing:border-box;padding:10px;font:inherit"></textarea>' : ''}<div class="sheetBtns"></div></div>`;
      d.querySelector('h3').textContent = title; d.querySelector('.sh-t').textContent = text || '';
      if (input) d.querySelector('.sh-in').placeholder = input;
      const end = v => { d.remove(); res(v); };
      for (const o of opts) { const b = document.createElement('button'); b.textContent = o.label; if (o.cls) b.className = o.cls; b.onclick = () => end(input ? { k: o.k, text: d.querySelector('.sh-in').value.trim() } : o.k); d.querySelector('.sheetBtns').append(b); }
      d.querySelector('.sh-x').onclick = () => end(null);
      document.body.append(d);
    });
  }
  async function msgMenu(m, el) {
    const mod = me && (me.admin || me.owner);
    const opts = [{ k: 'report', label: 'Report this message', cls: 'pri' }, { k: 'block', label: 'Block ' + m.name }, { k: 'profile', label: 'See profile' }];
    if (mod && open && open.to === 'all') opts.push({ k: 'delete', label: 'Delete for everyone', cls: 'bad' }, { k: 'warn', label: 'Warn ' + m.name }, { k: 'ban', label: 'Ban ' + m.name, cls: 'bad' });
    const k = await sheet(m.name, m.text.length > 300 ? m.text.slice(0, 300) + '…' : m.text, opts);
    if (k === 'profile') return profile(m.uid);
    if (k === 'delete') { try { await ask('delete', { id: m.id }); el.remove(); } catch (e) { toast(e.message); } return; }
    if (k) await safety(k, { uid: m.uid, name: m.name }, m);
  }
  async function safety(a, p, m) {
    try {
      if (a === 'block') {
        if (await sheet('Block ' + p.name + '?', 'They won\'t be able to message you or send you friend requests, they stop being your friend, and you won\'t see their messages in Everyone.', [{ k: 1, label: 'Block', cls: 'bad' }]) !== 1) return;
        await ask('block', { uid: p.uid }); blocks.add(p.uid); hideBlocked(); toast(p.name + ' is blocked.');
        if (open && open.to === p.uid) history.back();
      }
      if (a === 'unblock') { await ask('unblock', { uid: p.uid }); blocks.delete(p.uid); toast(p.name + ' is unblocked.'); }
      if (a === 'report') {
        const r = await sheet('Report ' + p.name, m ? 'Outernautica will see this message and the ones before it. Say what\'s wrong (you can leave this empty):' : 'Outernautica will see their last messages. Say what\'s wrong:', [{ k: 1, label: 'Send report', cls: 'pri' }], 'What happened?');
        if (!r || r.k !== 1) return;
        await ask('report', { uid: p.uid, to: m ? (open ? open.to : 'all') : '', id: m ? m.id : 0, why: r.text });
        toast('Report sent. Thank you.');
      }
      if (a === 'warn') {
        const r = await sheet('Warn ' + p.name, 'They see this warning the next time they open the hub, and have to tap I understand. Warnings are listed on their profile for you and the admins.', [{ k: 'warn', label: 'Send warning', cls: 'bad' }], 'Why are you warning them? They will see this.');
        if (!r || !r.k) return;
        if (!r.text) { toast('Write why you are warning them.'); return; }
        await ask('warn', { uid: p.uid, why: r.text });
        toast(p.name + ' got your warning.');
      }
      if (a === 'ban') {
        const r = await sheet('Ban ' + p.name + '?', 'They won\'t be able to use the hub or its apps, chat, comment or send anything. They can send you a ban appeal, which shows in your Inbox. You can unban them from their profile.', [{ k: 'ban', label: 'Ban', cls: 'bad' }, { k: 'wipe', label: 'Ban and delete all their Everyone messages', cls: 'bad' }], 'Why? (only admins see this)');
        if (!r || !r.k) return;
        const x = await ask('ban', { uid: p.uid, wipe: r.k === 'wipe', why: r.text });
        toast(p.name + ' is banned.' + (x.removed ? ' ' + x.removed + ' messages deleted.' : ''));
      }
      if (a === 'unban') { await ask('unban', { uid: p.uid }); toast(p.name + ' is unbanned.'); }
      if (onPage === 'friends') { paintFriends(); paintAll(); }
      if (onPage === 'chat') paintList();
    } catch (e) { toast(e.message); }
  }
  function hideBlocked() { document.querySelectorAll('#chatMsgs .msg').forEach(d => { const b = d.querySelector('[data-prof]'); if (b && blocks.has(b.dataset.prof)) d.style.display = 'none'; }); }
  // ---------- Friends ----------
  async function search() {
    const q = $('frQ').value.trim();
    $('frAll').style.display = q ? 'none' : '';
    if (!q) { $('frFound').innerHTML = ''; return; }
    say('frFound', 'Searching…');
    let r; try { r = await ask('search', { q }); } catch (e) { say('frFound', e.message); return; }
    if ($('frQ').value.trim() !== q) return;
    if (!r.people.length) { say('frFound', 'Nobody found with a name starting "' + q + '". Players show up here after they open the newest hub.'); return; }
    let all = r.people;
    const paint = more => {
      $('frFound').innerHTML = '<h3 class="sub">Players</h3>' + all.map(p => row(p, stateButtons(p))).join('') + (more ? '<button id="frMore">Show more</button>' : '');
      wire($('frFound'), all);
      if (more) $('frMore').onclick = async () => { $('frMore').disabled = true; try { const r2 = await ask('search', { q, after: more }); all = all.concat(r2.people); paint(r2.more); } catch (e) { toast(e.message); $('frMore').disabled = false; } };
    };
    paint(r.more);
  }
  // every player, to browse and add as friends
  async function paintAll() {
    let r; try { r = await ask('search', { q: '' }); } catch (e) { say('frAll', e.message); return; }
    let all = r.people;
    const paint = more => {
      $('frAll').innerHTML = '<h3 class="sub">All players</h3>' + (all.length ? all.map(p => row(p, stateButtons(p))).join('') : '<p class="note">No other players yet.</p>') + (more ? '<button id="frAllMore">Show more</button>' : '');
      wire($('frAll'), all);
      if (more) $('frAllMore').onclick = async () => { $('frAllMore').disabled = true; try { const r2 = await ask('search', { q: '', after: more }); all = all.concat(r2.people); paint(r2.more); } catch (e) { toast(e.message); $('frAllMore').disabled = false; } };
    };
    paint(r.more);
  }
  async function paintFriends() {
    if (!$('frLists').innerHTML) say('frLists', 'Loading…');
    let r; try { r = await ask('friends'); } catch (e) { say('frLists', e.message); return; }
    friendsList = r.friends;
    const part = (t, L) => L.length ? `<h3 class="sub">${t}</h3><div class="plist">${L.map(p => row(p, stateButtons(p))).join('')}</div>` : '';
    $('frLists').innerHTML = part('Friend requests', r.asks) + part('Friends', r.friends) + part('Requests you sent', r.sent) || '<p class="note">No friends yet. Search for a username above and tap Add friend.</p>';
    const bl = await loadBlocks(); const blocked = bl ? bl.people : [];
    if (blocked.length) $('frLists').insertAdjacentHTML('beforeend', `<h3 class="sub">Blocked</h3><div class="plist">${blocked.map(p => row(p, `<button data-unblock="${esc(p.uid)}">Unblock</button>`)).join('')}</div>`);
    $('frLists').querySelectorAll('[data-unblock]').forEach(b => b.onclick = () => { const p = blocked.find(x => x.uid === b.dataset.unblock); safety('unblock', p).then(() => paintFriends()); });
    wire($('frLists'), r.asks.concat(r.friends, r.sent, blocked));
    const tb = document.querySelector('#tabs [data-tab="friends"]'); if (tb) tb.classList.toggle('dot', r.asks.length > 0);
  }

  // ---------- Chat list ----------
  async function paintList() {
    let r = { friends: friendsList };
    try { r = await ask('friends'); friendsList = r.friends; } catch (e) { if (!friendsList.length) $('chatNote').textContent = e.message; }
    const everyone = { uid: 'all', name: 'Everyone' };
    $('chatList').innerHTML = `<div class="prow"><button class="pwho" data-open="all"><div class="av" style="width:40px;height:40px;background:#1b4a6e">${'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="9" r="3.2"/><circle cx="16.5" cy="10" r="2.6"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6M14.5 15.2c2.6-.4 4.9.9 5.6 3.8"/></svg>'}</div><span><b>Everyone</b><small>Everyone in the hub</small></span></button></div>`
      + r.friends.map(p => `<div class="prow${unread.has(p.uid) ? ' new' : ''}"><button class="pwho" data-open="${esc(p.uid)}">${avatar(p, 40)}<span><b>${esc(p.name)}</b>${p.yt || p.user ? `<small>${esc([p.yt && p.yt[0] === '@' ? p.yt : '', p.user && p.user !== p.name ? p.user : ''].filter(Boolean).join(' · '))}</small>` : ''}${tag(p)}</span></button></div>`).join('')
      + (r.friends.length ? '' : '<p class="note">Add friends in the Friends tab to chat with them here.</p>');
    $('chatList').querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const p = r.friends.find(x => x.uid === b.dataset.open) || everyone; openChat(p.uid, p.name, p); });
  }
  function paintDots() {
    const tb = document.querySelector('#tabs [data-tab="chat"]'); if (tb) tb.classList.toggle('dot', unread.size > 0);
    document.querySelectorAll('#chatList [data-open]').forEach(b => b.parentNode.classList.toggle('new', unread.has(b.dataset.open)));
  }

  // ---------- a chat ----------
  let oldest = 0;
  function openChat(to, name, p) {
    build(); open = { to, name, p }; oldest = 0; unread.delete(to); paintDots();
    $('chatTitle').innerHTML = esc(to === 'all' ? 'Everyone' : name) + (to === 'all' ? '' : tag(p));
    $('chatProf').style.display = to === 'all' ? 'none' : '';
    $('chatMsgs').innerHTML = '<p class="note">Loading…</p>'; $('chatOlder').style.display = 'none';
    if (!$('chatOv').classList.contains('on')) { $('chatOv').classList.add('on'); history.pushState({ ov: 'chat' }, ''); }
    loadRoom(true);
  }
  async function loadRoom(fresh) {
    if (!open) return;
    const to = open.to;
    let r; try { r = await ask('room', { to, before: fresh ? 0 : oldest }); } catch (e) { if (fresh) $('chatMsgs').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    if (!open || open.to !== to) return;
    r.msgs = await Promise.all(r.msgs.map(m => readable(to, m)));
    if (!open || open.to !== to) return;
    const box = $('chatMsgs');
    if (fresh) box.innerHTML = r.msgs.length ? '' : `<p class="note" id="chatEmpty">${to === 'all' ? 'No messages yet. Say hi to everyone.' : 'No messages yet. Say hi.'}</p>`;
    const h = $('chatBody').scrollHeight;
    if (fresh) r.msgs.forEach(m => box.append(msgEl(m))); else box.prepend(...r.msgs.map(msgEl));
    if (r.msgs.length) oldest = r.msgs[0].id;
    $('chatOlder').style.display = r.msgs.length >= 50 ? '' : 'none';
    $('chatBody').scrollTop = fresh ? 1e9 : $('chatBody').scrollHeight - h;
  }
  const when = t => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
  function msgEl(m) {
    const d = document.createElement('div'); d.className = 'msg' + (me && m.uid === me.uid ? ' mine' : ''); d.dataset.id = m.id;
    const mod = me && (me.admin || me.owner) && open && open.to === 'all';
    d.innerHTML = `<div class="mh"><button class="mn" data-prof="${esc(m.uid)}">${esc(m.name)}</button>${tag(m)}<span class="mt">${esc(when(m.at))}</span>${mod ? '<button class="mdel">Delete</button>' : ''}${me && m.uid !== me.uid ? '<button class="mmore">More</button>' : ''}</div><div class="mx"></div>`;
    if (blocks.has(m.uid)) d.style.display = 'none';
    const more = d.querySelector('.mmore'); if (more) more.onclick = () => msgMenu(m, d);
    d.querySelector('.mx').textContent = m.text;
    d.querySelector('.mn').onclick = () => profile(m.uid);
    const del = d.querySelector('.mdel'); if (del) del.onclick = async () => { if (!await confirmBox('Delete this message for everyone?')) return; try { await ask('delete', { id: m.id }); d.remove(); } catch (e) { show('Could not delete it', e.message); } };
    return d;
  }
  function addMsg(m) {
    const box = $('chatMsgs'); if (box.querySelector(`[data-id="${m.id}"]`)) return;
    const e = $('chatEmpty'); if (e) e.remove();
    const body = $('chatBody'), atEnd = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
    box.append(msgEl(m)); if (atEnd || (me && m.uid === me.uid)) body.scrollTop = 1e9;
  }
  async function send() {
    const t = $('chatText'), text = t.value.trim(); if (!text || !open) return;
    $('chatSend').disabled = true;
    try {
      let out = text;
      await ask('say', { to: open.to, text: out }); t.value = ''; t.style.height = 'auto';
    }
    catch (e) { toast(e.message); }
    $('chatSend').disabled = false; t.focus();
  }

  // ---------- a player's profile ----------
  // Banner (Outernautica's is a liquid galaxy), picture, name, badges, their YouTube channel, joining them in Nautic
  // Online, a note when they start playing it, the mods Outernautica accepted from them, and a link to the profile.
  const okBanner = b => typeof b === 'string' && /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b);
  const linkOf = p => new URL('./#p=' + encodeURIComponent(p.user || p.name), location.href.split('#')[0]).href;
  const YT_ICON = '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="5" width="20" height="14" rx="4" fill="#ff0000"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>';
  let profP = null;
  function badgeGrid(p) {
    const own = p.state === 'me', have = new Set(p.badges || []);
    let html = '', n = 0;
    if (p.owner) { const b = HubBadges.get('owner.galactic'); html += `<div class="pbapp"><div class="pbrow"><button class="pb gal" data-b="${b.id}"><img src="${HubBadges.img(b.id)}" alt=""><span>${esc(b.name)}</span></button></div></div>`; }
    if (p.supporter) { const b = HubBadges.get('supporter.citizen'); html += `<div class="pbapp"><div class="pbrow"><button class="pb gal cit" data-b="${b.id}"><img src="${HubBadges.img(b.id)}" alt=""><span>${esc(b.name)}</span></button></div></div>`; }
    for (const [app, name] of HubBadges.APPS) {
      const L = HubBadges.LIST.filter(b => b.app === app), got = L.filter(b => have.has(b.id));
      n += got.length;
      if (!own && !got.length) continue;
      html += `<div class="pbapp"><div class="pbname">${esc(name)} <small>${got.length} of ${L.length}</small></div><div class="pbrow">${(own ? L : got).map(b => `<button class="pb${have.has(b.id) ? '' : ' off'}" data-b="${b.id}"><img src="${HubBadges.img(b.id)}" alt=""><span>${esc(b.name)}</span></button>`).join('')}</div></div>`;
    }
    if (!html) html = '<p class="note">No badges yet.</p>';
    return { html, n };
  }
  async function profile(uid, again, byName) {
    build();
    if (!again) { $('profBody').innerHTML = '<p class="note">Loading…</p>'; $('profOv').classList.add('on'); history.pushState({ ov: 'prof' }, ''); }
    let r; try { r = await ask('profile', byName ? { name: byName } : { uid }); } catch (e) { $('profBody').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    const p = profP = r.person, mine = p.state === 'me', bg = badgeGrid(p);
    $('profBody').innerHTML = `<div class="pban${p.owner || p.supporter ? ' gx' : ''}"></div>
      <div class="prof">${avatar(p, 96)}<div><h2>${esc(p.name)}</h2>${tag(p)}${p.user && p.user !== p.name ? `<div style="color:var(--dim)">Username: ${esc(p.user)}</div>` : ''}${p.here ? '<div class="phere">Playing Horizons now</div>' : ''}</div></div>
      <div class="bar pacts">${p.blocked ? '' : stateButtons(p)}${p.state === 'friend' ? `<button data-act="remove" data-uid="${esc(p.uid)}">Remove friend</button>` : ''}
        ${p.here && !mine ? '<button class="pri" data-x="join">Join in Horizons</button>' : ''}
        ${p.yt ? `<a class="yt" href="${esc(ytUrl(p.yt))}" target="_blank" rel="noopener noreferrer">${YT_ICON}Visit channel${p.yt[0] === '@' ? ` <span>${esc(p.yt)}</span>` : ''}</a>` : ''}
        ${!mine ? `<button data-x="watch">${p.watching ? 'Stop telling me when they play Horizons' : 'Tell me when they play Horizons'}</button>` : ''}
        ${mine ? '<button data-x="link">Copy my profile link</button>' : ''}
        ${mine && !p.owner && !p.supporter ? `<button data-x="banner">${p.banner ? 'Change banner' : 'Add a banner'}</button>${p.banner ? '<button data-x="unbanner">Remove banner</button>' : ''}` : ''}</div>
      ${p.state === 'me' ? '' : `<div class="bar safe">${p.blocked ? `<button data-act="unblock">Unblock</button>` : `<button data-act="block">Block</button>`}<button data-act="report">Report</button>${me && (me.admin || me.owner) && !p.admin && !p.owner ? `<button data-act="warn">Warn</button>` + (p.banned ? `<button data-act="unban">Unban</button>` : `<button class="bad" data-act="ban">Ban</button>`) : ''}</div>${p.banned ? '<p class="check bad">Banned from the hub.</p>' : ''}${p.warns && p.warns.length ? `<div class="pwarns"><b>Warnings (${p.warns.length})</b>${p.warns.map(w => `<div class="pwarn"><span>${esc(new Date(w.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }))} by ${esc(w.by)}${w.seen ? '' : ' (not seen yet)'}</span>${esc(w.why)}</div>`).join('')}</div>` : ''}${p.blocked ? '<p class="check">You blocked this player.</p>' : ''}`}
      <h3 class="sub">Badges <small>${bg.n + (p.owner ? 1 : 0) + (p.supporter ? 1 : 0)}</small></h3><div class="pbadges">${bg.html}</div><p class="pbinfo" id="pbInfo"></p>
      <h3 class="sub">Accepted mods</h3><div id="profMods"><p class="note">Loading…</p></div>`;
    // the banner
    const ban = $('profBody').querySelector('.pban');
    if (p.owner) ban.append(HubGalaxy.make());
    else if (p.supporter) ban.append(HubGalaxy.make('star'));
    else if (okBanner(p.banner)) { const i = new Image(); i.alt = ''; i.src = p.banner; ban.append(i); }
    else ban.classList.add('none');
    $('profBody').querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      if (b.dataset.act === 'chat') { history.back(); setTimeout(() => openChat(p.uid, p.name, p), 50); return; }
      if (['block', 'unblock', 'report', 'warn', 'ban', 'unban'].includes(b.dataset.act)) return safety(b.dataset.act, p).then(() => profile(p.uid, true));
      act(b.dataset.act, p.uid, p, b);
    });
    $('profBody').querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
      const d = HubBadges.get(b.dataset.b); $('profBody').querySelectorAll('.pb.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
      $('pbInfo').innerHTML = `<b>${esc(d.name)}</b> ${esc(d.desc)}.${b.classList.contains('off') ? ' <span>Not earned yet.</span>' : ''}`;
    });
    $('profBody').querySelectorAll('[data-x]').forEach(b => b.onclick = () => profAct(b.dataset.x, p, b));
    profMods(p);
  }
  function profileByName(name) { return profile(null, false, name); }
  async function profAct(x, p, b) {
    if (x === 'join') { history.back(); setTimeout(() => openApp('online/?app=1&server=' + encodeURIComponent(p.here)), 60); return; }
    if (x === 'link') {
      const l = linkOf(p);
      try { await navigator.clipboard.writeText(l); toast('Your profile link is copied.'); } catch (e) { show('Your profile link', l); }
      return;
    }
    if (x === 'banner') { pickBanner(); return; }
    b.disabled = true;
    try {
      if (x === 'unbanner') { await ask('banner', { img: '' }); return profile(p.uid, true); }
      if (x === 'watch') {
        const on = !p.watching; await ask('watch', { uid: p.uid, on });
        // the note comes as a phone notification, so turn those on if they aren't yet
        if (on && pushCan() && !(pushWanted() && perm() === 'granted') && perm() !== 'denied') pushOn().catch(() => { });
        toast(on ? 'You\'ll get a notification when ' + p.name + ' plays Horizons.' : 'Okay, no more notifications about ' + p.name + '.');
        return profile(p.uid, true);
      }
    } catch (e) { toast(e.message); }
    b.disabled = false;
  }
  // a banner picture: cut to 3 by 1 and made small enough to keep on the server
  function pickBanner() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = async () => {
      const file = f.files[0]; if (!file) return;
      let data; try { data = await bannerJpeg(file); } catch (e) { toast('That picture could not be opened.'); return; }
      try { await ask('banner', { img: data }); toast('Banner saved.'); if (profP) profile(profP.uid, true); } catch (e) { toast(e.message); }
    };
    f.click();
  }
  function bannerJpeg(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file), i = new Image();
      i.onload = () => {
        URL.revokeObjectURL(u);
        const W = 1200, H = 400, c = document.createElement('canvas'); c.width = W; c.height = H;
        const s = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * s, h = i.naturalHeight * s;
        c.getContext('2d').drawImage(i, (W - w) / 2, (H - h) / 2, w, h);
        let q = .86, d = c.toDataURL('image/jpeg', q); while (d.length > 380000 && q > .4) { q -= .1; d = c.toDataURL('image/jpeg', q); }
        res(d);
      };
      i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bad')); }; i.src = u;
    });
  }
  // the mods Outernautica put in the Mod Gallery from this player
  async function profMods(p) {
    const box = $('profMods'); let j;
    try { const r = await fetch('api/mods/gallery?uid=' + encodeURIComponent(p.uid), { cache: 'no-store' }); j = await r.json(); if (!r.ok) throw new Error(j.error); }
    catch (e) { if (box.isConnected) box.innerHTML = '<p class="note">Could not load the mods. Try again later.</p>'; return; }
    if (!box.isConnected || !profP || profP.uid !== p.uid) return;
    if (!j.mods.length) { box.innerHTML = `<p class="note">${p.state === 'me' ? 'None yet. Make a mod in the Mods tab and send it to review.' : 'None yet.'}</p>`; return; }
    box.innerHTML = '<div class="plist">' + j.mods.map(m => `<div class="prow pmod">${/^data:image\/(jpeg|png|webp);base64,/.test(m.thumb || '') ? `<img src="${esc(m.thumb)}" alt="">` : ''}<span><b>${esc(m.name)}</b><small>${esc(m.about || '')}</small></span><div class="pbtns"><button class="pri" data-m="add" data-id="${esc(m.id)}">Download</button><button data-m="look" data-id="${esc(m.id)}">Look at it</button></div></div>`).join('') + '</div>';
    box.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      try { if (b.dataset.m === 'look') { history.back(); setTimeout(() => HubModReview.grab(b.dataset.id, 'look'), 60); } else { await HubModReview.grab(b.dataset.id, 'add'); b.textContent = 'Downloaded'; return; } }
      catch (e) { toast(e.message); }
      b.disabled = false;
    });
  }

  // ---------- your YouTube channel (Settings) ----------
  // ---------- linking your YouTube channel (every player must) ----------
  // You type your channel, the hub gives you a code, you put it in your channel description, the server reads your
  // channel's public page and links it. No YouTube password or Google sign-in is used, and nothing has a daily quota.
  async function post(path, body) {
    let r; try { r = await fetch('api/social/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' }); }
    catch (e) { throw new Error('No internet. Connect and try again.'); }
    let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
    return j;
  }
  // your channel's name and picture become your shown name and profile picture (your username stays for logging in)
  const keep = m => { HubAccount.rename({ ytid: m.linked ? 'yes' : '', yt: m.yt || '', ytname: m.ytname || '', ytpic: m.linked ? m.photo || '' : '' }); me = m; };
  let gateGo = null, gateCh = '', needPass = false;
  function gview(v) { ['ygWait', 'ygOne', 'ygTwo', 'ygDone'].forEach(id => $(id).style.display = id === v ? '' : 'none'); $('ygMsg').textContent = ''; }
  function gbusy(on) { document.querySelectorAll('#ytGate button, #ytGate input').forEach(b => b.disabled = on); }
  function gateDone() { $('ytGate').classList.remove('on'); const f = gateGo; gateGo = null; if (f) f(); }
  async function gate(go, change) {
    const a = account();
    if (a && a.ytid && !change) return go(); // linked before: open right away, even offline
    gateGo = go; $('ytGate').classList.add('on'); $('ygCancel').style.display = change ? '' : 'none'; gview('ygWait');
    if (!navigator.onLine) { $('ygWait').innerHTML = '<p class="check bad">Connect to the internet to link your YouTube channel.</p><div class="two"><button class="pri" id="ygRetry">Try again</button></div>'; $('ygRetry').onclick = () => { $('ygWait').innerHTML = '<p class="check">Checking…</p>'; gate(go, change); }; return; }
    try {
      const u = await HubAccount.user(); if (!u) { $('ytGate').classList.remove('on'); HubAccount.needSignIn(); return; }
      needPass = !u.providerData.some(p => p.providerId === 'password');
      const r = await post('hello', { photo: (a && a.photo) || '' });
      if (r.me.linked && !change) { keep(r.me); return gateDone(); }
      $('ygCh').value = change ? '' : (r.me.yt || ''); $('ygPassBox').style.display = needPass ? '' : 'none'; gview('ygOne'); $('ygCh').focus();
    } catch (e) { $('ygWait').innerHTML = `<p class="check bad">${esc(e.message)}</p><div class="two"><button class="pri" id="ygRetry">Try again</button></div>`; $('ygRetry').onclick = () => { $('ygWait').innerHTML = '<p class="check">Checking…</p>'; gate(go, change); }; }
  }
  async function gateNext() {
    const ch = $('ygCh').value.trim(); if (!ch) { $('ygMsg').textContent = 'Type your channel, like @YourChannel.'; return; }
    gbusy(true); $('ygMsg').textContent = '';
    try {
      // an account made with Google gets a password, since Google sign-in is gone from the hub
      if (needPass) {
        const pw = $('ygPass').value; if (pw.length < 6) throw new Error('Passwords need at least 6 letters or numbers.');
        const u = await HubAccount.user(), name = String((account() || {}).name || '').toLowerCase();
        try { await u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(name + '@users.ultranautic.app', pw)); }
        catch (e) { if (e.code !== 'auth/provider-already-linked') throw new Error(e.code === 'auth/weak-password' ? 'Passwords need at least 6 letters or numbers.' : 'That password could not be saved. Try again.'); }
        needPass = false; $('ygPassBox').style.display = 'none';
        dispatchEvent(new CustomEvent('hubpassword', { detail: pw }));
      }
      const r = await post('link-start', { channel: ch });
      gateCh = r.channel; $('ygCode').textContent = r.code; gview('ygTwo');
    } catch (e) { $('ygMsg').textContent = e.message; }
    gbusy(false);
  }
  async function gateCheck() {
    gbusy(true); $('ygMsg').textContent = 'Checking your channel…'; $('ygMsg').className = 'check';
    try { const r = await post('link-check', { channel: gateCh }); keep(r.me); $('ygDoneT').textContent = 'Your account is linked to ' + (r.me.ytname || r.me.yt) + '. You can take the code out of your description now.'; gview('ygDone'); }
    catch (e) { $('ygMsg').textContent = e.message; }
    $('ygMsg').className = 'check bad'; gbusy(false);
  }
  function gateInit() {
    $('ygNext').onclick = gateNext; $('ygCh').onkeydown = e => { if (e.key === 'Enter') gateNext(); };
    $('ygBack').onclick = () => gview('ygOne'); $('ygCheck').onclick = gateCheck; $('ygGo').onclick = gateDone;
    $('ygCancel').onclick = () => { $('ytGate').classList.remove('on'); gateGo = null; };
    $('ygOut').onclick = () => HubAccount.signOut();
    $('ygCopy').onclick = async () => { try { await navigator.clipboard.writeText($('ygCode').textContent); $('ygCopy').textContent = 'Copied'; setTimeout(() => $('ygCopy').textContent = 'Copy', 1500); } catch (e) { } };
  }

  function shown(t) {
    build(); onPage = t;
    if (t === 'chat') { paintList(); }
    if (t === 'friends') { paintFriends(); paintAll(); }
  }
  function init() { build(); gateInit(); }
  // where you are playing: the hub tells the server when Horizons joins or leaves a server
  let hereNow = '';
  function here(link) { link = String(link || ''); if (link === hereNow) return; hereNow = link; if (ws && ws.readyState === 1) call('here', { link }).catch(() => { }); else if (link) connect().catch(() => { }); }
  HubBadges.onSend(ids => { if (ws && ws.readyState === 1) call('badges', { ids }).catch(() => { }); else connect().catch(() => { }); });
  // which app is open ('' = the hub), so the Home screen can show who is where
  let appNow = '';
  function app(a) { appNow = String(a || ''); if (ws && ws.readyState === 1) call('app', { app: appNow }).catch(() => { }); }
  const home = () => ask('home');
  const person = uid => ask('profile', { uid }).then(r => r.person);
  const find = q => ask('search', { q }).then(r => r.people);
  return { invite, go: hubGo, chatWith, joinPlayer, rpc: ask, ban: p => safety('ban', p), warn: p => safety('warn', p), init, shown, profile, profileByName, gate, pushToggle, pushPaint, askPush, here, app, home, person, find, avatar, connect, openChat: (uid, name) => ask('profile', { uid }).then(r => openChat(uid, name, r.person)) };
})();
