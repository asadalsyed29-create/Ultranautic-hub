// The new painted icons (beta: only the Outernautica account sees them for now)
(function () {
  function owner() { try { const a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); return !!a && String(a.name || '').toLowerCase() === 'outernautica'; } catch (e) { return false; } }
  function keyFor(u) {
    u = String(u || '');
    if (/^(nautic|studio)\//.test(u)) return 'studio';
    if (/^music\//.test(u)) return 'music';
    if (/^nauticx\//.test(u)) return 'nauticx';
    if (/^online\//.test(u)) return 'online';
    if (/^carrier\//.test(u)) return 'carrier';
    return null;
  }
  function icons() {
    const on = owner();
    document.querySelectorAll('.app').forEach(s => {
      const b = s.querySelector('[data-open]'), img = s.querySelector('.top img'); if (!b || !img) return;
      const k = keyFor(b.dataset.open); if (!k) return;
      if (!img.dataset.old) img.dataset.old = img.getAttribute('src');
      const want = on ? 'icons/v2/' + k + '.jpg' : img.dataset.old;
      if (img.getAttribute('src') !== want) img.src = want;
    });
    document.querySelectorAll('header img, #acct .head img').forEach(img => {
      if (!img.dataset.old) img.dataset.old = img.getAttribute('src');
      const want = on ? 'icons/v2/hub2-192.png' : img.dataset.old;
      if (img.getAttribute('src') !== want) img.src = want;
    });
    const fav = document.querySelector('link[rel=icon]'), touch = document.querySelector('link[rel=apple-touch-icon]');
    if (on) { if (fav) fav.href = 'icons/v2/hub2-64.png'; if (touch) touch.href = 'icons/v2/hub2-touch.png'; }
  }
  function start() {
    icons();
    // the app tiles can change their open address later (Nautic Studio), so look again now and then
    new MutationObserver(icons).observe(document.getElementById('p-apps') || document.body, { subtree: true, attributes: true, attributeFilter: ['data-open'] });
    addEventListener('storage', icons); setInterval(icons, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
