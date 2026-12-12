// Startup screens and the new hand-painted icons (beta: only the Outernautica account sees them for now)
(function () {
  function owner() { try { const a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); return !!a && String(a.name || '').toLowerCase() === 'outernautica'; } catch (e) { return false; } }
  const APPS = { hub: 1, studio: 1, music: 1, nauticx: 1, online: 1, carrier: 1 };
  function keyFor(u) {
    u = String(u || '');
    if (/^(nautic|studio)\//.test(u)) return 'studio';
    if (/^music\//.test(u)) return 'music';
    if (/^nauticx\//.test(u)) return 'nauticx';
    if (/^online\//.test(u)) return 'online';
    if (/^carrier\//.test(u)) return 'carrier';
    return null;
  }
  // each startup screen: the app's hand-painted icon pops in with a small bounce on a painted background, then the app opens
  const css = document.createElement('style');
  css.textContent = `
#boot{position:fixed;inset:0;z-index:50;background:#05070d;overflow:hidden;display:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
#boot.on{display:block}
#boot .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#boot .ic{position:absolute;left:50%;top:50%;width:min(62vw,52vh,360px);height:min(62vw,52vh,360px);margin:calc(min(62vw,52vh,360px)/-2) 0 0 calc(min(62vw,52vh,360px)/-2);border-radius:21%;transform:scale(0)}
#boot.go .ic{animation:bootpop .7s ease-out forwards}
@keyframes bootpop{0%{transform:scale(0)}55%{transform:scale(1.12)}78%{transform:scale(.95)}100%{transform:scale(1)}}
#boot.out{opacity:0;transition:opacity .35s ease}
`;
  document.head.appendChild(css);
  let el = null, timer = 0, run = 0;
  function build() {
    el = document.createElement('div'); el.id = 'boot';
    el.innerHTML = '<img class="bg" alt=""><img class="ic" alt="">';
    document.body.appendChild(el);
    el.addEventListener('click', hide);
  }
  function hide() { if (!el || !el.classList.contains('on')) return; clearTimeout(timer); run++; el.classList.add('out'); setTimeout(() => el.classList.remove('on', 'go', 'out'), 370); }
  function show(k) {
    if (!el) build();
    if (!APPS[k]) return;
    clearTimeout(timer); const me = ++run;
    el.classList.remove('out', 'go');
    const bg = el.querySelector('.bg'), ic = el.querySelector('.ic');
    bg.src = 'hub/boot/' + k + '-bg.jpg'; ic.src = 'icons/v2/' + k + '.jpg';
    el.classList.add('on');
    const go = () => { if (me !== run || el.classList.contains('go')) return; void ic.offsetWidth; el.classList.add('go'); timer = setTimeout(hide, 1250); };
    Promise.all([bg, ic].map(i => i.decode ? i.decode().catch(() => { }) : 0)).then(go);
    setTimeout(go, 700);
  }
  function icons() {
    const on = owner();
    document.querySelectorAll('.app').forEach(s => {
      const b = s.querySelector('[data-open]'), img = s.querySelector('.top img'); if (!b || !img) return;
      const k = keyFor(b.dataset.open); if (!k) return;
      if (!img.dataset.old) img.dataset.old = img.getAttribute('src');
      img.src = on ? 'icons/v2/' + k + '.jpg' : img.dataset.old;
    });
    document.querySelectorAll('header img, #acct .head img').forEach(img => { if (!img.dataset.old) img.dataset.old = img.getAttribute('src'); img.src = on ? 'icons/v2/hub2-192.png' : img.dataset.old; });
    const fav = document.querySelector('link[rel=icon]'), touch = document.querySelector('link[rel=apple-touch-icon]');
    if (on) { if (fav) fav.href = 'icons/v2/hub2-64.png'; if (touch) touch.href = 'icons/v2/hub2-touch.png'; }
  }
  window.HubBoot = { show, hide, icons, owner };
  function start() {
    icons();
    // the app tiles can change their open address later (Nautic Studio), so look again now and then
    new MutationObserver(icons).observe(document.getElementById('p-apps') || document.body, { subtree: true, attributes: true, attributeFilter: ['data-open'] });
    addEventListener('storage', icons); setInterval(icons, 5000);
    // opening an app shows its startup screen first
    if (typeof window.openApp === 'function') {
      const open = window.openApp;
      window.openApp = function (u) { const k = keyFor(u); if (k && owner()) show(k); return open.apply(this, arguments); };
    }
    // the hub's own startup screen, once each time the hub is opened
    let seen = false; try { seen = sessionStorage.getItem('ultranautic.boot') === '1'; sessionStorage.setItem('ultranautic.boot', '1'); } catch (e) { }
    if (owner() && !seen && !/[?&]app=/.test(location.search)) show('hub');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
