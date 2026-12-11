// Startup screens and the new hand-painted icons (beta: only the Outernautica account sees them for now)
(function () {
  function owner() { try { const a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); return !!a && String(a.name || '').toLowerCase() === 'outernautica'; } catch (e) { return false; } }
  const APPS = {
    hub: { name: 'UltraNautic Hub', pos: '70% 60%' },
    studio: { name: 'Nautic Studio', pos: '45% 50%' },
    music: { name: 'Nautic Music', pos: '45% 50%' },
    nauticx: { name: 'NauticX', pos: '55% 50%' },
    online: { name: 'Nautic Online', pos: '47% 50%' },
    carrier: { name: 'Carrier Night', pos: '50% 45%' }
  };
  function keyFor(u) {
    u = String(u || '');
    if (/^(nautic|studio)\//.test(u)) return 'studio';
    if (/^music\//.test(u)) return 'music';
    if (/^nauticx\//.test(u)) return 'nauticx';
    if (/^online\//.test(u)) return 'online';
    if (/^carrier\//.test(u)) return 'carrier';
    return null;
  }
  const css = document.createElement('style');
  css.textContent = `
#boot{position:fixed;inset:0;z-index:50;background:#02040a;overflow:hidden;display:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
#boot.on{display:block}
#boot .pic{position:absolute;inset:-2%;width:104%;height:104%;object-fit:cover;opacity:0;transform:scale(1.14);transition:opacity .9s ease,transform 3.6s cubic-bezier(.15,.6,.25,1)}
#boot.go .pic{opacity:1;transform:scale(1)}
#boot .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(2,4,10,0) 45%,rgba(2,4,10,.72) 100%);opacity:0;transition:opacity 1s ease .3s}
#boot.go .shade{opacity:1}
#boot .mid{position:absolute;left:0;right:0;bottom:12%;display:flex;flex-direction:column;align-items:center;gap:14px;padding:0 16px}
#boot .ic{width:78px;height:78px;border-radius:18px;opacity:0;transform:translateY(18px) scale(.85);transition:opacity .6s ease .55s,transform .8s cubic-bezier(.2,1.4,.4,1) .55s;box-shadow:0 0 0 1px rgba(255,255,255,.18)}
#boot.go .ic{opacity:1;transform:none}
#boot h1{margin:0;font:800 clamp(28px,6vw,54px)/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;letter-spacing:.5px;text-align:center;text-shadow:0 2px 18px rgba(0,0,0,.55)}
#boot h1 span{display:inline-block;opacity:0;transform:translateY(22px);transition:opacity .5s ease,transform .7s cubic-bezier(.2,1,.3,1)}
#boot.go h1 span{opacity:1;transform:none}
#boot .bar{width:min(220px,50vw);height:3px;background:rgba(255,255,255,.18);overflow:hidden;opacity:0;transition:opacity .4s ease 1s}
#boot.go .bar{opacity:1}
#boot .bar i{display:block;height:100%;width:0;background:#fff;transition:width 2s cubic-bezier(.4,0,.2,1) 1s}
#boot.go .bar i{width:100%}
#boot.out{opacity:0;transition:opacity .55s ease}
@media (max-height:500px){#boot .ic{width:54px;height:54px;border-radius:13px}#boot .mid{bottom:6%;gap:8px}#boot h1{font-size:34px}}
`;
  document.head.appendChild(css);
  let el = null, timer = 0;
  function build() {
    el = document.createElement('div'); el.id = 'boot';
    el.innerHTML = '<img class="pic" alt=""><div class="shade"></div><div class="mid"><img class="ic" alt=""><h1></h1><div class="bar"><i></i></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', hide);
  }
  function hide() { if (!el || !el.classList.contains('on')) return; clearTimeout(timer); el.classList.add('out'); setTimeout(() => { el.classList.remove('on', 'go', 'out'); }, 560); }
  function show(k, ms) {
    if (!el) build();
    const a = APPS[k]; if (!a) return;
    clearTimeout(timer); el.classList.remove('go', 'out');
    const pic = el.querySelector('.pic'); pic.src = 'hub/boot/' + k + '.jpg'; pic.style.objectPosition = a.pos;
    el.querySelector('.ic').src = 'icons/v2/' + k + '.jpg';
    const h = el.querySelector('h1'); h.textContent = '';
    [...a.name].forEach((c, i) => { const s = document.createElement('span'); s.textContent = c === ' ' ? ' ' : c; s.style.transitionDelay = (0.75 + i * 0.045) + 's'; h.appendChild(s); });
    el.classList.add('on');
    const go = () => requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('go')));
    if (pic.complete && pic.naturalWidth) go(); else { pic.onload = go; pic.onerror = go; }
    timer = setTimeout(hide, ms || 3200);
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
      window.openApp = function (u) { const k = keyFor(u); if (k && owner()) show(k, 3000); return open.apply(this, arguments); };
    }
    // the hub's own startup screen, once each time the hub is opened
    let seen = false; try { seen = sessionStorage.getItem('ultranautic.boot') === '1'; sessionStorage.setItem('ultranautic.boot', '1'); } catch (e) { }
    if (owner() && !seen && !/[?&]app=/.test(location.search)) show('hub', 3400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
