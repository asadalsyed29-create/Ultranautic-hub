// Tools tab (beta, Outernautica only): Screen recorder toggle. Android web apps can't record the whole phone screen,
// so the toggle hands off to the UltraNautic Tools Android app (tools/UltraNauticTools.apk), which records with no watermark.
(() => {
  const $ = id => document.getElementById(id);
  const APK = 'tools/UltraNauticTools.apk';
  function owner() { let a = null; try { a = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { } return !!a && String(a.name || '').toLowerCase() === 'outernautica'; }
  let mode = localStorage.getItem('ultranautic.recMode') || 'both', on = false, mic = localStorage.getItem('ultranautic.recMic') !== '0';
  const note = () => { const snd = mic ? 'the phone\'s sound and your microphone' : 'the phone\'s sound'; return mode === 'video' ? 'Records the screen, with no sound.' : mode === 'audio' ? 'Records ' + snd + ', with no picture.' : (mic ? 'Records the screen, ' : 'Records the screen and ') + snd + '.'; };
  function build() {
    if ($('toolsTab')) return;
    const b = document.createElement('button'); b.dataset.tab = 'tools'; b.id = 'toolsTab'; b.textContent = 'Tools'; b.style.display = 'none';
    $('tabs').insertBefore(b, $('tabs').querySelector('[data-tab="updates"]'));
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-tools';
    p.innerHTML = `<div class="log"><section>
      <div class="tl"><h3>Screen recorder</h3><button id="recSw" class="sw" role="switch" aria-checked="false" aria-label="Screen recorder"><i></i></button></div>
      <div class="seg" id="recMode" style="margin-top:12px;display:inline-flex"><button data-m="video">Video</button><button data-m="audio">Audio</button><button data-m="both">Both</button></div>
      <div class="tl" style="margin-top:12px"><span style="flex:1">Microphone</span><button id="micSw" class="sw" role="switch" aria-checked="true" aria-label="Microphone"><i></i></button></div>
      <p id="recNote" style="margin:10px 0 0;color:var(--dim)"></p>
      <p style="margin:10px 0 0;color:var(--dim)">Records your whole screen, in every app, with no watermark. Tap the floating stop button to stop. Recordings go to Movies/UltraNautic, or Music/UltraNautic for Audio.</p>
      <p style="margin:10px 0 0;color:var(--dim)">The recorder is the UltraNautic Tools app for Android. Get it once, then this switch starts and stops it.</p>
      <div class="bar"><a class="btn" id="recGet" href="${APK}" download="UltraNauticTools.apk">Get UltraNautic Tools</a></div>
    </section></div>`;
    $('p-help').parentNode.insertBefore(p, $('p-help'));
    const st = document.createElement('style');
    st.textContent = '.tl{display:flex;align-items:center;gap:12px}.tl h3{flex:1}.sw{width:56px;min-height:30px;height:30px;padding:0;position:relative;background:#061428;border:1px solid var(--line)}.sw i{position:absolute;top:3px;left:3px;width:22px;height:22px;background:var(--dim)}.sw.on{background:var(--acc);border-color:var(--acc)}.sw.on i{left:29px;background:var(--acc2)}';
    document.head.appendChild(st);
    $('recSw').onclick = () => { on = !on; paint(); go(); };
    $('micSw').onclick = () => { if (on || mode === 'video') return; mic = !mic; localStorage.setItem('ultranautic.recMic', mic ? '1' : '0'); paint(); };
    p.querySelectorAll('#recMode button').forEach(x => x.onclick = () => { if (on) return; mode = x.dataset.m; localStorage.setItem('ultranautic.recMode', mode); paint(); });
    paint();
  }
  function paint() {
    $('recSw').classList.toggle('on', on); $('recSw').setAttribute('aria-checked', on);
    document.querySelectorAll('#recMode button').forEach(x => x.classList.toggle('on', x.dataset.m === mode));
    $('micSw').classList.toggle('on', mic); $('micSw').setAttribute('aria-checked', mic); $('micSw').style.opacity = mode === 'video' ? .45 : 1;
    $('recNote').textContent = note();
  }
  // opens UltraNautic Tools; if it isn't installed yet, Chrome downloads it instead
  function go() {
    const fb = new URL(APK, location.href).href;
    const a = document.createElement('a');
    a.href = 'intent://record?on=' + (on ? 1 : 0) + '&mode=' + mode + '&mic=' + (mic ? 1 : 0) + '#Intent;scheme=ultranautic-tools;package=com.ultranautic.tools;S.browser_fallback_url=' + encodeURIComponent(fb) + ';end';
    if (!/android/i.test(navigator.userAgent)) { on = false; paint(); if (window.show) show('Android only', 'The screen recorder is an Android app. Open the hub on your Android phone.'); return; }
    a.click();
  }
  function check() { build(); const s = owner(); $('toolsTab').style.display = s ? '' : 'none'; if (!s && $('p-tools').classList.contains('on')) $('tabs').querySelector('[data-tab="apps"]').click(); }
  build();
  window.HubTools = { check };
})();
