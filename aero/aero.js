// Frutiger Aero look: Outernautica's beta (2026-12-22). Every app loads this first, in <head>:
//   <script src="../aero/aero.js" data-app="online"></script>
// For the owner's account only it adds html.aero, the shared look (aero.css) and the app's own sheet (aero/<app>.css),
// plus aero/<app>.js when that app has one. Everyone else gets nothing and sees the normal look.
(function () {
  var V = '1';
  var a = null; try { a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  if (!a || String(a.name || '').toLowerCase() !== 'outernautica') return;
  var s = document.currentScript, base = s.src.replace(/aero\.js(\?.*)?$/, ''), app = s.getAttribute('data-app') || '';
  var JS = { hub: 1, music: 1 };
  document.documentElement.classList.add('aero');
  window.HUB_AERO = true;
  var h = '<link rel="stylesheet" href="' + base + 'aero.css?v=' + V + '">';
  if (app) h += '<link rel="stylesheet" href="' + base + app + '.css?v=' + V + '">';
  if (JS[app]) h += '<script src="' + base + app + '.js?v=' + V + '"><\/script>';
  document.write(h);
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = '#1b7fd6';
})();
