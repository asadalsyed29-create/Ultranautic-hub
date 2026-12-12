// Tools tab (for everyone since 12 December 2026): a download button for UltraNautic Tools, the Android screen recorder app.
(() => {
  const $ = id => document.getElementById(id);
  function owner() { let a = null; try { a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { } return !!a && String(a.name || '').toLowerCase() === 'outernautica'; }
  function build() {
    if ($('toolsTab')) return;
    const b = document.createElement('button'); b.dataset.tab = 'tools'; b.id = 'toolsTab'; b.textContent = 'Tools'; b.style.display = 'none';
    $('tabs').insertBefore(b, $('tabs').querySelector('[data-tab="updates"]'));
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-tools';
    p.innerHTML = '<div class="bar"><a class="btn pri" href="tools/UltraNauticTools.apk" download="UltraNauticTools.apk">Download UltraNautic Tools</a></div>';
    $('p-help').parentNode.insertBefore(p, $('p-help'));
  }
  function check() { build(); const s = true; $('toolsTab').style.display = s ? '' : 'none'; if (!s && $('p-tools').classList.contains('on')) $('tabs').querySelector('[data-tab="apps"]').click(); }
  build();
  window.HubTools = { check };
})();
