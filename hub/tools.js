// Tools tab (for everyone since 12 December 2026): a download button for UltraNautic Tools, the Android screen recorder app.
(() => {
  const $ = id => document.getElementById(id);
  function owner() { let a = null; try { a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { } return !!a && String(a.name || '').toLowerCase() === 'outernautica'; }
  function build() {
    if ($('toolsTab')) return;
    const b = document.createElement('button'); b.dataset.tab = 'tools'; b.id = 'toolsTab'; b.textContent = 'Tools'; b.style.display = 'none';
    $('tabs').insertBefore(b, $('tabs').querySelector('[data-tab="updates"]'));
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-tools';
    const A = window.NauticApp, inApp = !!(A && A.openTools);
    // in the UltraNautic Hub app, Tools is built in: Screen recorder, Gallery and the tools open right here
    const BTNS = '<div class="row"><button class="pri" data-tool="0">Screen recorder</button><button data-tool="1">Gallery</button><button data-tool="2">All tools</button></div>';
    p.innerHTML = inApp ? '<div class="apps"><section class="app"><div class="top"><img src="icons/v2/tools.jpg" alt=""><div><div class="kind">Built into the app</div><h2>Tools</h2></div></div><p>Record your screen (video, sound or both, face cam, pen, screenshots), your recordings, a voice changer, GIFs, sound, video compressing, frames, images, PDFs, a colour picker and QR codes.</p>' + BTNS + '</section></div>'
      : '<div class="bar"><a class="btn pri" href="tools/UltraNauticTools.apk" download="UltraNauticTools.apk">Download UltraNautic Tools</a></div>';
    $('p-help').parentNode.insertBefore(p, $('p-help'));
    if (inApp) {
      // also a Tools card in the Apps list, since the top tabs are hidden on the Home layout
      const apps = document.querySelector('#p-apps .apps');
      if (apps && !$('toolsApp')) { const c = document.createElement('section'); c.className = 'app'; c.id = 'toolsApp'; c.innerHTML = '<div class="top"><img src="icons/v2/tools.jpg" alt=""><div><div class="kind">Screen recorder and tools</div><h2>Tools</h2></div></div><p>Record your screen, see your recordings, and use the voice changer, GIF maker, compressor and more.</p>' + BTNS; apps.prepend(c); }
      // and a Tools button in the bottom bar
      const nav = $('bnav');
      if (nav && !$('bnavTools')) { const t = document.createElement('button'); t.id = 'bnavTools'; t.dataset.tab = 'tools'; t.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.5-6.5a4 4 0 0 1-2-5z"/><path d="M3 21l6-6M7 3l4 4-2 2-4-4z"/></svg>Tools'; t.onclick = () => { if (window.goTab) goTab('tools'); }; const inbox = nav.querySelector('[data-tab="inbox"]'); nav.insertBefore(t, inbox ? inbox.nextSibling : null); }
      document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tool]'); if (b) A.openTools(+b.dataset.tool); });
    }
  }
  function check() { build(); const s = true; $('toolsTab').style.display = s ? '' : 'none'; if (!s && $('p-tools').classList.contains('on')) $('tabs').querySelector('[data-tab="apps"]').click(); }
  build();
  window.HubTools = { check };
})();
