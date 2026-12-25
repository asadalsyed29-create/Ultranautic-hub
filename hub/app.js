// UltraNautic Hub Android app (app/UltraNauticHub.apk, built from android-hub/).
// In the browser: Outernautica's Download button downloads the app (owner only for now).
// In the app (window.NauticApp is there): what the browser did by itself, done through the app: downloads are saved
// to the phone, games lock the screen sideways, the screen stays on while an app or game is open, and players
// bring their stuff over from the hub in their browser (hub/appmove.js).
(() => {
  const A = window.NauticApp, $ = id => document.getElementById(id);
  const account = () => { try { return JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { return null; } };
  const owner = () => String((account() || {}).name || '').toLowerCase() === 'outernautica';
  const android = /android/i.test(navigator.userAgent);
  const APK = 'app/UltraNauticHub.apk';

  // ---------- in the browser ----------
  if (!A) {
    // the app (since 2.0) runs the hub inside the phone's own Chrome; it opens the hub as ?twa=<its versionCode>
    const q = new URLSearchParams(location.search);
    if (q.has('twa') || document.referrer.startsWith('android-app://com.ultranautic.hub')) {
      try { sessionStorage.setItem('ultranautic.twa', q.get('twa') || sessionStorage.getItem('ultranautic.twa') || '4'); } catch (e) { }
      if (q.has('twa')) { q.delete('twa'); history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); }
    }
    let twa = null; try { twa = sessionStorage.getItem('ultranautic.twa'); } catch (e) { }
    if (twa) {
      document.documentElement.classList.add('in-app');
      const hide = () => { const b = $('hubInstall'); if (b) b.style.display = 'none'; };
      hide();
      // a newer app on the hub's site: one tap downloads it, then Android installs it over this one
      fetch(APK.replace('UltraNauticHub.apk', 'version.txt'), { cache: 'no-store' }).then(r => r.text()).then(t => {
        if (+t > +twa) (f => document.readyState === 'complete' ? f() : addEventListener('load', f))(() => {
          const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#0d2442;border-top:1px solid #21406a;color:#eef4fb;padding:12px 16px;display:flex;gap:12px;align-items:center;font:15px system-ui,sans-serif';
          b.innerHTML = '<span style="flex:1">A new version of the UltraNautic Hub app is ready.</span><a class="btn pri" href="' + APK + '" download="UltraNauticHub.apk">Update</a>';
          document.body.appendChild(b);
        });
      }).catch(() => { });
      window.HubApp = { inApp: true, apkShown: () => false, check: hide, download: () => { } };
      return;
    }
    // the app download is for everyone on Android (since 25 December 2026): the hub's Download button gets the app
    const apkShown = () => android;
    // for Outernautica the whole hub page in the browser is the app's download screen (the hub itself is in the app)
    // iPhone and iPad: no app (that needs Apple's paid account), so the hub is added to the Home Screen instead.
    // Outernautica only for now; ?iphone=1 shows Outernautica the screen on any phone to look at it
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const home = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const iosShown = () => (ios && !home) || (owner() && /[?&]iphone=1/.test(location.search));
    function iosPage() {
      if ($('iosPage')) return;
      const chromeIos = /CriOS/.test(navigator.userAgent);
      const pg = document.createElement('div'); pg.id = 'iosPage';
      pg.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#071a33 linear-gradient(180deg,#071a33 0%,#0b3558 45%,#12506f 100%);color:#eef4fb;overflow:auto;padding:28px 20px 40px;font:15px/1.5 system-ui,-apple-system,sans-serif';
      const share = '<svg viewBox="0 0 24 24" style="width:20px;height:20px;vertical-align:-4px;fill:none;stroke:#3fd6c0;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v9h14v-9"/></svg>';
      const plus = '<svg viewBox="0 0 24 24" style="width:20px;height:20px;vertical-align:-4px;fill:none;stroke:#3fd6c0;stroke-width:2;stroke-linecap:round"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
      const steps = chromeIos
        ? ['Tap ' + share + ' <b>Share</b> at the top right, next to the address.', 'Tap ' + plus + ' <b>Add to Home Screen</b> (scroll down if you don\'t see it).', 'Tap <b>Add</b>.', 'Open <b>UltraNautic Hub</b> from your Home Screen.']
        : ['Tap ' + share + ' <b>Share</b> at the bottom of Safari (at the top on iPad).', 'Scroll down and tap ' + plus + ' <b>Add to Home Screen</b>.', 'If you see <b>Open as Web App</b>, keep it on. Tap <b>Add</b>.', 'Open <b>UltraNautic Hub</b> from your Home Screen.'];
      const miss = ['Instant notifications from the app. On iPhone, notifications only work once the hub is on your Home Screen.', 'Tools: the screen recorder and the other tools are in the Android app only.', 'Automatic app updates (the hub on your Home Screen still gets every new version by itself).', 'Safe saves: Safari can delete saved games after about a week without opening the hub. On the Home Screen, or signed in, your stuff stays.', 'Some speed in big 3D games like Nautic Online: iPhone browsers draw graphics a bit slower.'];
      pg.innerHTML = '<div style="max-width:440px;margin:0 auto"><img src="icons/v2/hub2-512.png" alt="" style="width:104px;height:104px;display:block;margin:0 auto 14px;border-radius:22px"><h1 style="margin:0 0 4px;font-size:26px;text-align:center">UltraNautic Hub</h1><p style="margin:0 0 20px;color:#a9bcd3;text-align:center">Put the hub on your Home Screen. It opens full screen like an app.</p>'
        + '<div style="background:#0d2442;border:1px solid #21406a;padding:14px 16px"><h2 style="margin:0 0 8px;font-size:18px">How to add it</h2><ol style="margin:0;padding-left:22px;display:flex;flex-direction:column;gap:8px">' + steps.map(t => '<li>' + t + '</li>').join('') + '</ol></div>'
        + '<div style="margin-top:14px;background:#0d2442;border:1px solid #21406a;padding:14px 16px"><h2 style="margin:0 0 4px;font-size:18px">What you miss on iPhone</h2><p style="margin:0 0 8px;color:#a9bcd3">The Android app has a few things an iPhone can\'t do:</p><ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;color:#d9e4f1">' + miss.map(t => '<li>' + t + '</li>').join('') + '</ul><p style="margin:10px 0 0;color:#a9bcd3">Everything else, like the games, chat, profiles and NauticX, works the same.</p></div>' + (owner() ? '' : '<button id="iosX" style="display:block;width:100%;margin-top:16px;min-height:46px;background:none;border:1px solid #3a5f8c;color:#eef4fb;font-size:15px">Keep using the hub in the browser</button>') + '</div>';
      document.body.appendChild(pg); if ($('iosX')) $('iosX').onclick = () => { pg.remove(); try { localStorage.setItem('hub.platSeen', '1'); } catch (e) { } };
    }
    // Windows PCs: the Windows app (desktop/UltraNauticHub.exe, built from windows-hub/). Outernautica only for now;
    // ?windows=1 shows Outernautica the screen on any device to look at it
    const EXE = 'desktop/UltraNauticHub.exe';
    const pc = /Windows NT/.test(navigator.userAgent) && !/Windows Phone/.test(navigator.userAgent);
    const winShown = () => pc || (owner() && /[?&]windows=1/.test(location.search));
    function winPage() {
      if ($('winPage')) return;
      const edge = /Edg\//.test(navigator.userAgent);
      const pg = document.createElement('div'); pg.id = 'winPage';
      pg.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#071a33 linear-gradient(180deg,#071a33 0%,#0b3558 45%,#12506f 100%);color:#eef4fb;overflow:auto;padding:36px 20px 48px;font:15px/1.5 system-ui,sans-serif';
      const steps = [
        'Click <b>Download for Windows</b>.',
        edge ? 'If Edge says the file isn\'t commonly downloaded: point at the download, click <b>…</b>, then <b>Keep</b>, then <b>Show more</b> and <b>Keep anyway</b>.' : 'If your browser warns about the file: in the downloads list click <b>Keep</b> (in Edge: <b>…</b>, <b>Keep</b>, <b>Show more</b>, <b>Keep anyway</b>).',
        'Open <b>UltraNauticHub.exe</b>. If a blue box says <b>Windows protected your PC</b>, click <b>More info</b>, then <b>Run anyway</b>. Windows shows this for apps from small makers. It\'s safe.',
        'The app installs itself, puts an icon on your Desktop and in the Start menu, and opens.',
        'In the app, click <b>Bring my stuff from my browser</b> so your account, games and saves come with you.'];
      pg.innerHTML = '<div style="max-width:520px;margin:0 auto"><img src="icons/v2/hub2-512.png" alt="" style="width:112px;height:112px;display:block;margin:0 auto 14px;border-radius:22px"><h1 style="margin:0 0 4px;font-size:28px;text-align:center">UltraNautic Hub for Windows</h1><p style="margin:0 0 20px;color:#a9bcd3;text-align:center">Every app and game of the hub in its own window. It updates by itself.</p>'
        + '<button class="pri" id="winGo" style="width:100%;min-height:52px;font-size:17px">Download for Windows</button><p id="winSt" style="color:#a9bcd3;text-align:center;margin:8px 0 0"></p>'
        + '<div style="margin-top:18px;background:#0d2442;border:1px solid #21406a;padding:14px 16px"><h2 style="margin:0 0 8px;font-size:18px">How to install</h2><ol style="margin:0;padding-left:22px;display:flex;flex-direction:column;gap:8px">' + steps.map(t => '<li>' + t + '</li>').join('') + '</ol></div>'
        + '<p style="color:#a9bcd3;font-size:13.5px;margin:12px 0 0">Needs Windows 10 or 11. To remove it: Settings, Apps, UltraNautic Hub, Uninstall.</p>' + (owner() ? '' : '<button id="winX" style="display:block;width:100%;margin-top:16px;min-height:46px;background:none;border:1px solid #3a5f8c;color:#eef4fb;font-size:15px">Keep using the hub in the browser</button>') + '</div>';
      document.body.appendChild(pg); if ($('winX')) $('winX').onclick = () => { pg.remove(); try { localStorage.setItem('hub.platSeen', '1'); } catch (e) { } };
      $('winGo').onclick = () => { const a = document.createElement('a'); a.href = EXE; a.download = 'UltraNauticHub.exe'; document.body.appendChild(a); a.click(); a.remove(); $('winSt').textContent = 'Downloading… then follow the steps below.'; };
    }
    function check() {
      // everyone on iPhone/Windows sees the screen once (Outernautica always); the Download button opens it again
      let seen = false; try { seen = !!localStorage.getItem('hub.platSeen'); } catch (e) { }
      const auto = owner() || !seen || /[?&](iphone|windows)=1/.test(location.search);
      if (iosShown()) { const b = $('hubInstall'); if (b) b.style.display = ''; if (auto) iosPage(); return; }
      if (winShown()) { const b = $('hubInstall'); if (b) b.style.display = ''; if (auto) winPage(); return; }
      const b = $('hubInstall'); if (b && apkShown()) b.style.display = '';
      if (!apkShown() || !owner() || /[?&](appsignin|move)=/.test(location.search) || $('apkPage')) return;
      const pg = document.createElement('div'); pg.id = 'apkPage';
      pg.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#071a33 linear-gradient(180deg,#071a33 0%,#0b3558 45%,#12506f 100%);color:#eef4fb;display:flex;align-items:center;justify-content:center;padding:24px;font:15px/1.5 system-ui,sans-serif;text-align:center';
      pg.innerHTML = '<div style="width:min(420px,100%)"><img src="icons/v2/hub2-512.png" alt="" style="width:132px;height:132px;display:block;margin:0 auto 18px;border-radius:24px"><h1 style="margin:0 0 6px;font-size:28px">UltraNautic Hub</h1><p style="margin:0 0 22px;color:#a9bcd3">Every app and game of the hub in one Android app.</p><button id="apkGo" style="width:100%;min-height:58px;font:700 19px system-ui,sans-serif;background:#3fd6c0;border:0;color:#04201b;cursor:pointer">Download the app</button><p id="apkSt" style="margin:14px 0 0;color:#a9bcd3"></p></div>';
      document.body.appendChild(pg);
      $('apkGo').onclick = () => { const a = document.createElement('a'); a.href = APK; a.download = 'UltraNauticHub.apk'; document.body.appendChild(a); a.click(); a.remove(); $('apkSt').textContent = 'Open UltraNauticHub.apk when it has downloaded and tap Install. Then open the app and tap “Bring my stuff from my browser”.'; };
    }
    function download() {
      const a = document.createElement('a'); a.href = APK; a.download = 'UltraNauticHub.apk'; document.body.appendChild(a); a.click(); a.remove();
      if (window.show) show('Downloading the app', 'Open UltraNauticHub.apk when it has downloaded and tap Install. Then open the app and tap “Bring my stuff from my browser”: your account, games and saves come with you.');
    }
    window.HubApp = { inApp: false, apkShown, check, download, platPage: () => iosShown() ? (iosPage(), true) : winShown() ? (winPage(), true) : false };
    addEventListener('storage', check);
    return;
  }

  // ---------- in the app ----------
  document.documentElement.classList.add('in-app');
  // what goes wrong in the app on a phone is sent to the hub's server (errors and phone details only, no saves),
  // so it can be fixed without guessing
  const LOGC = '7a1e0c4b9d2f4e6a8b3c5d7e9f1a2b3c', logq = [];
  const logIt = (kind, msg, where) => { if (logq.length < 60) logq.push({ kind, msg: String(msg).slice(0, 400), where: String(where || '').slice(0, 160) }); };
  function sendLog(extra) {
    if (!logq.length && !extra) return;
    const body = JSON.stringify(Object.assign({ v: A.version ? A.version() : 0, ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, who: (account() || {}).name || '', page: location.pathname + location.hash.slice(0, 30), errs: logq.splice(0) }, extra || {}));
    fetch('api/move/log?c=' + LOGC, { method: 'POST', body, keepalive: true }).catch(() => { });
  }
  const watchErr = w => { try { w.addEventListener('error', e => logIt('error', e.message + (e.error && e.error.stack ? ' | ' + e.error.stack.split('\n').slice(0, 3).join(' / ') : ''), (e.filename || '') + ':' + (e.lineno || '')), true); w.addEventListener('unhandledrejection', e => logIt('promise', e.reason && (e.reason.stack || e.reason.message) || e.reason, w.location.pathname)); } catch (e) { } };
  watchErr(window);
  setInterval(() => sendLog(), 8000);
  addEventListener('load', () => setTimeout(() => sendLog({ fcmLater: 1, fcm: !!(A.fcmToken && A.fcmToken()), fcmErr: (A.fcmError && A.fcmError()) || '' }), 45000));
  addEventListener('load', () => setTimeout(() => sendLog({ hello: 1, homeOn: document.body.classList.contains('homeOn'), signedIn: !!account(), acct: !!($('acct') && $('acct').classList.contains('on')), gate: !!($('ytGate') && $('ytGate').classList.contains('on')), fcm: !!(A.fcmToken && A.fcmToken()), fcmErr: (A.fcmError && A.fcmError()) || '' }), 4000));
  // a phone whose Android System WebView is old can't run the hub properly: say how to update it
  const wv = +((navigator.userAgent.match(/Chrome\/(\d+)/) || [0, 999])[1]);
  if (wv < 120) addEventListener('load', () => {
    const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#3fd6c0;color:#04201b;padding:12px 16px;font:600 15px system-ui,sans-serif';
    b.innerHTML = 'Your phone\'s Android System WebView is old (version ' + wv + '), so parts of the hub break in the app. Tap here to update it in the Play Store, then open the app again.';
    b.onclick = () => A.openInBrowser('https://play.google.com/store/apps/details?id=com.google.android.webview'); document.body.appendChild(b);
  });
  const hideInstall = () => { const hi = $('hubInstall'); if (hi) hi.style.display = 'none'; };
  hideInstall();

  // downloads from any app in the hub (a[download] with a blob: or data: link) are saved to the phone's Download folder
  async function send(blob, name) {
    if (!A.saveStart(name || 'download', blob.type || '')) return;
    const CH = 393216;
    for (let i = 0; i < blob.size; i += CH) {
      const u = new Uint8Array(await blob.slice(i, i + CH).arrayBuffer()); let s = '';
      for (let k = 0; k < u.length; k += 0x8000) s += String.fromCharCode.apply(null, u.subarray(k, k + 0x8000));
      A.saveChunk(btoa(s));
    }
    A.saveEnd();
  }
  const isData = h => /^(blob|data):/.test(h || '');
  function save(a) { fetch(a.href).then(r => r.blob()).then(b => send(b, a.download)).catch(() => { }); }
  // the same text font as in Chrome. Chrome draws system-ui with the phone's real Roboto, but a WebView on Xiaomi phones
  // swaps in the phone's theme font. The app hands out the phone's own Roboto at /__app/roboto-400/500/700.ttf, and every rule whose
  // font starts with a plain sans font (system-ui, Roboto, sans-serif…) gets HubRoboto in front; monospace and the apps'
  // own fonts stay as they are
  const SANS = /^\s*(system-ui|-apple-system|BlinkMacSystemFont|"?Segoe UI"?|Roboto|"?Helvetica Neue"?|Helvetica|Arial|sans-serif)\s*(,|$)/i;
  const fam = f => !f || f.indexOf('HubRoboto') >= 0 || !SANS.test(f) ? null : 'HubRoboto, ' + f;
  function font(w) {
    try {
      const d = w.document;
      const st = d.createElement('style'); st.id = 'hubRobotoFace';
      st.textContent = "@font-face{font-family:'HubRoboto';src:url('/__app/roboto-400.ttf') format('truetype');font-weight:100 450}@font-face{font-family:'HubRoboto';src:url('/__app/roboto-500.ttf') format('truetype');font-weight:451 550}@font-face{font-family:'HubRoboto';src:url('/__app/roboto-700.ttf') format('truetype');font-weight:551 900}html{font-family:HubRoboto,sans-serif}button,input,select,textarea{font-family:HubRoboto,sans-serif}";
      const put = () => { if (!d.getElementById('hubRobotoFace')) (d.head || d.documentElement).prepend(st); };
      put();
      const rules = list => { for (const r of list) { try {
        if (r.type === 5) continue; // @font-face
        if (r.style && r.style.fontFamily) { const f = fam(r.style.fontFamily); if (f) r.style.fontFamily = f; }
        if (r.cssRules) rules(r.cssRules);
      } catch (e) { } } };
      const inline = root => { try { (root.querySelectorAll ? root.querySelectorAll('[style*="font"]') : []).forEach(el => { const f = fam(el.style.fontFamily); if (f) el.style.fontFamily = f; }); if (root.style && root.style.fontFamily) { const f = fam(root.style.fontFamily); if (f) root.style.fontFamily = f; } } catch (e) { } };
      const seen = new WeakSet();
      const sheets = () => { put(); for (const s of d.styleSheets) { if (seen.has(s)) continue; let l; try { l = s.cssRules; } catch (e) { continue; } if (!l) continue; seen.add(s); rules(l); } };
      // a sheet whose text changes later is checked again
      const again = n => { for (const s of d.styleSheets) if (s.ownerNode === n) seen.delete(s); };
      let q = 0; const soon = () => { if (!q) q = w.requestAnimationFrame(() => { q = 0; sheets(); }); };
      new w.MutationObserver(ms => { for (const m of ms) {
        if (m.type === 'characterData' || (m.target && m.target.nodeName === 'STYLE')) { again(m.target.nodeName === 'STYLE' ? m.target : m.target.parentNode); soon(); continue; }
        for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; if (n.nodeName === 'STYLE') soon(); else if (n.nodeName === 'LINK') { n.addEventListener('load', soon); soon(); } else inline(n); }
      } }).observe(d.documentElement, { childList: true, subtree: true });
      d.addEventListener('DOMContentLoaded', () => { sheets(); inline(d); });
      w.addEventListener('load', () => { sheets(); inline(d); });
      sheets(); inline(d);
      // text drawn on a canvas (games) too
      const C = w.CanvasRenderingContext2D && w.CanvasRenderingContext2D.prototype, desc = C && Object.getOwnPropertyDescriptor(C, 'font');
      if (desc && desc.set) Object.defineProperty(C, 'font', { configurable: true, get: desc.get, set(v) { desc.set.call(this, String(v).replace(/((?:^|\s)[\d.]+(?:px|pt|em|rem|%)(?:\/\S+)?\s+)(system-ui|-apple-system|sans-serif|Roboto|Arial|Helvetica)\b/i, '$1HubRoboto, $2')); } });
      if (d.fonts && d.fonts.load) d.fonts.load('16px HubRoboto').catch(() => { });
    } catch (e) { }
  }
  // the app is always full screen: a game asking for full screen just carries on, and locking the screen
  // sideways (screen.orientation.lock) goes to the app
  function patch(w) {
    try {
      if (!w || w.__nauticApp) return; w.__nauticApp = 1;
      if (w !== window) watchErr(w);
      const P = w.HTMLAnchorElement.prototype, click = P.click;
      P.click = function () { if (this.hasAttribute('download') && isData(this.href)) { save(this); return; } return click.call(this); };
      w.document.addEventListener('click', e => { const a = e.target && e.target.closest && e.target.closest('a[download]'); if (a && isData(a.href)) { e.preventDefault(); save(a); } }, true);
      // copy/paste and sharing go through the app
      if (A.copy) try {
        const cb = w.navigator.clipboard || {};
        const fake = { writeText: t => { A.copy(String(t)); return Promise.resolve(); }, readText: () => Promise.resolve(A.paste()), write: cb.write ? cb.write.bind(cb) : () => Promise.reject(new Error('no')), read: cb.read ? cb.read.bind(cb) : () => Promise.reject(new Error('no')) };
        Object.defineProperty(w.navigator, 'clipboard', { value: fake, configurable: true });
      } catch (e) { }
      if (A.share) try {
        Object.defineProperty(w.navigator, 'share', { configurable: true, value: async d => {
          d = d || {};
          if (d.files && d.files.length) { for (const f of d.files) await send(f, f.name); return; } // files are saved to the phone
          A.share(String(d.title || ''), [d.text, d.url].filter(Boolean).join(' '));
        } });
        Object.defineProperty(w.navigator, 'canShare', { configurable: true, value: () => true });
      } catch (e) { }
      // a WebView has no web notifications: code that reads Notification.permission must not crash
      if (!('Notification' in w)) try { const N = function () { throw new TypeError('no notifications in the app'); }; N.permission = 'denied'; N.requestPermission = () => Promise.resolve('denied'); w.Notification = N; } catch (e) { }
      if (!A.desktop) font(w); // Windows draws system-ui with its own font, like Chrome there
      // on Windows a game asking for full screen makes the app's window full screen (F11 or Esc to leave)
      if (A.desktop) {
        const top = window; w.Element.prototype.requestFullscreen = function () { top.__ndF = true; if (top.__ndFull) top.__ndFull(true); return Promise.resolve(); };
        try { w.document.exitFullscreen = function () { top.__ndF = false; if (top.__ndFull) top.__ndFull(false); return Promise.resolve(); }; } catch (e) { }
      } else
      w.Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
      if (w.Element.prototype.webkitRequestFullscreen) w.Element.prototype.webkitRequestFullscreen = function () { };
      if (w.screen && w.screen.orientation) {
        const o = w.screen.orientation;
        try { o.lock = t => { A.setOrientation(String(t || 'any')); return Promise.resolve(); }; o.unlock = () => A.setOrientation('any'); }
        catch (e) { try { Object.defineProperty(o, 'lock', { value: t => { A.setOrientation(String(t || 'any')); return Promise.resolve(); } }); Object.defineProperty(o, 'unlock', { value: () => A.setOrientation('any') }); } catch (er) { } }
      }
      const hook = f => { if (f.__nh) return; f.__nh = 1; f.addEventListener('load', () => { try { patch(f.contentWindow); } catch (e) { } }); try { if (f.contentDocument && f.contentDocument.readyState !== 'loading') patch(f.contentWindow); } catch (e) { } };
      const scan = () => w.document.querySelectorAll('iframe').forEach(hook);
      new w.MutationObserver(scan).observe(w.document.documentElement, { childList: true, subtree: true }); scan();
    } catch (e) { }
  }
  patch(window);

  // an app or game open = keep the screen on; back in the hub = the screen turns sideways or back as the phone likes
  function watchRun() {
    const r = $('run'); if (!r) return;
    let was = null;
    const look = () => { const on = r.classList.contains('on'); if (on === was) return; was = on; A.keepScreenOn(on); if (!on) A.setOrientation('any'); };
    new MutationObserver(look).observe(r, { attributes: true, attributeFilter: ['class'] }); look();
  }

  // ---------- bringing stuff over from the browser ----------
  function bring() {
    const ov = document.createElement('div'); ov.id = 'appBring';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#071a33;color:#eef4fb;overflow:auto;font:15px/1.5 system-ui,sans-serif';
    ov.innerHTML = '<div style="max-width:440px;margin:0 auto;padding:28px 16px"><img src="icons/v2/hub2-192.png" alt="" style="width:64px;height:64px;display:block;margin-bottom:12px"><h2 style="margin:0 0 8px;font-size:22px">Welcome to the UltraNautic Hub app</h2>' +
      '<p style="color:#a9bcd3;margin:0 0 8px">Already play in your browser? Bring everything here: your account, Nautic Online, NauticX games, Carrier Night, gardens, tracks, music, projects and settings.</p>' +
      '<p style="color:#a9bcd3;margin:0" id="abSt">Your browser opens and sends your stuff. Then tap <b>Open the app</b> there.</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px;margin-top:16px"><button class="pri" id="abGo">Bring my stuff from my browser</button><button id="abOther">I use a different browser</button><button id="abNew">I\'m new, start fresh</button></div></div>';
    document.body.appendChild(ov);
    const close = () => { try { localStorage.setItem('ultranautic.appstart', String(Date.now())); } catch (e) { } ov.remove(); };
    $('abGo').onclick = () => { A.openHub('app/send', false); $('abSt').innerHTML = 'Chrome opened. When it says Ready, tap <b>Open the app</b>. If your stuff is in another browser, tap below.'; };
    $('abOther').onclick = () => { A.openHub('app/send', true); $('abSt').innerHTML = 'Pick the browser you play the hub in. When it says Ready, tap <b>Open the app</b>.'; };
    $('abNew').onclick = close;
  }
  window.HubApp = { inApp: true, bring, check: hideInstall, apkShown: () => false, download: () => { } };

  function ready() {
    watchRun();
    // first time in the app: offer to bring everything from the browser
    // 3.0 (25 Dec 2026) replaced 2.x, which used Chrome's saves: what this app kept from 1.x is older than Chrome's, so
    // everyone who brought their stuff before that is offered it once more
    const since = k => { try { return +(localStorage.getItem(k) || 0) > 1798212000000; } catch (e) { return false; } };
    const seen = since('ultranautic.appmoved') || since('ultranautic.appstart');
    if (!seen) bring();
    // also on the sign-in screen and in the Tools tab, for later
    const fine = document.querySelector('#acMain .fine');
    if (fine && !$('acFromBrowser')) { const b = document.createElement('button'); b.id = 'acFromBrowser'; b.textContent = 'Bring my stuff from my browser'; b.style.cssText = 'width:100%;margin-top:14px'; b.onclick = bring; fine.after(b); }
    const tools = document.querySelector('#p-tools .bar');
    if (tools && !$('toolsBring')) { const b = document.createElement('button'); b.id = 'toolsBring'; b.textContent = 'Bring my stuff from my browser'; b.onclick = bring; tools.appendChild(b); }
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ready); else ready();
})();
