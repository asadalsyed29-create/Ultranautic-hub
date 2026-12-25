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
    // in the UltraNautic Hub app, every tool is its own button right on this page
    const TOOLS = [
      ['recorder', 'Screen recorder', 'Record your screen as video, sound or both, with face cam, pen and screenshots.'],
      ['gallery', 'Gallery', 'Your recordings: watch, trim, share or delete them.'],
      ['voice', 'Voice recorder', 'Record your voice with noise removal, boost and pause.'],
      ['gif', 'Video to GIF', 'Turn part of a video into a GIF.'],
      ['sound', 'Video to sound', 'Take the sound out of a video as M4A or WAV.'],
      ['compress', 'Compress video', 'Make a video file smaller.'],
      ['frames', 'Video to pictures', 'Save frames from a video as pictures.'],
      ['image', 'Image converter', 'Resize, turn and change pictures to PNG, JPG or WEBP.'],
      ['pdf', 'Pictures to PDF', 'Put pictures into one PDF file.'],
      ['color', 'Colour picker', 'Get the exact colour of any spot in a picture.'],
      ['qr', 'QR code maker', 'Make a QR code for text, a link or Wi-Fi.']];
    p.innerHTML = inApp ? '<div class="apps toolList">' + TOOLS.map(t => '<section class="app"><div class="top"><div><h2>' + t[1] + '</h2></div></div><p>' + t[2] + '</p><div class="row"><button class="pri" data-tool="' + t[0] + '">Open</button></div></section>').join('') + '</div>'
      : '<div class="bar"><a class="btn pri" href="tools/UltraNauticTools.apk" download="UltraNauticTools.apk">Download UltraNautic Tools</a></div>';
    $('p-help').parentNode.insertBefore(p, $('p-help'));
    if (inApp) {
      // a Tools button in the bottom bar
      const nav = $('bnav');
      if (nav && !$('bnavTools')) { const t = document.createElement('button'); t.id = 'bnavTools'; t.dataset.tab = 'tools'; t.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.5-6.5a4 4 0 0 1-2-5z"/><path d="M3 21l6-6M7 3l4 4-2 2-4-4z"/></svg>Tools'; t.onclick = () => { if (window.goTab) goTab('tools'); }; const inbox = nav.querySelector('[data-tab="inbox"]'); nav.insertBefore(t, inbox ? inbox.nextSibling : null); }
      document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tool]'); if (!b) return; const k = b.dataset.tool; if (A.openTool) A.openTool(k); else A.openTools(k === 'recorder' ? 0 : k === 'gallery' ? 1 : 2); });
    }
  }
  function check() { build(); const s = true; $('toolsTab').style.display = s ? '' : 'none'; if (!s && $('p-tools').classList.contains('on')) $('tabs').querySelector('[data-tab="apps"]').click(); }
  build();
  window.HubTools = { check };
})();
