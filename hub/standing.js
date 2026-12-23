// Bans and warnings, as the player sees them. A banned player gets a screen over the whole hub (and its apps can't
// open: their gate scripts send them back here), with a form to send Outernautica one ban appeal at a time.
// A warning from Outernautica or an admin shows once, and stays until the player taps I understand.
// The server side is in worker/social.js ('standing', 'warn-ok', 'appeal-send').
const HubStanding = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const when = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  let st = null, draft = '', busy = false;

  function build() {
    if ($('banOv')) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="banOv"><div class="box" id="banBox"></div></div><div id="warnOv"><div class="box" id="warnBox"></div></div>`);
    const css = document.createElement('style'); css.textContent = `
#banOv,#warnOv{position:fixed;inset:0;z-index:90;background:var(--bg) linear-gradient(180deg,#071a33 0%,#0b3558 45%,#12506f 100%);display:none;overflow:auto;color:var(--tx)}
#warnOv{z-index:91}
#banOv.on,#warnOv.on{display:block}
#banOv .box,#warnOv .box{max-width:480px;margin:0 auto;padding:28px 16px 40px}
#banOv h2,#warnOv h2{margin:0 0 8px;font-size:22px}
#banOv p,#warnOv p{line-height:1.45}
#banOv .dim,#warnOv .dim{color:var(--dim);font-size:13.5px}
#banOv label{display:block;color:var(--dim);font-size:13px;font-weight:600;margin:18px 0 6px}
#banOv textarea{width:100%;box-sizing:border-box;min-height:150px;resize:vertical;font:15px/1.45 system-ui,sans-serif;background:#061428;color:var(--tx);border:1px solid var(--line);padding:10px}
.stQuote{margin:10px 0 0;padding:10px 12px;border-left:3px solid var(--acc);background:rgba(0,0,0,.22);white-space:pre-wrap;overflow-wrap:anywhere}
.stQuote.bad{border-left-color:#ff7a5c}
.stRow{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.stRow button{flex:1;min-height:44px}
#banMsg{min-height:20px;margin-top:8px;color:#ffb3a3;font-size:13.5px}`;
    document.head.append(css);
  }

  // the screen a banned player sees instead of the hub
  function paintBan() {
    build();
    const on = !!(st && st.banned);
    $('banOv').classList.toggle('on', on);
    if (!on) return;
    const a = st.appeal, waiting = a && a.status === 'wait', kept = a && a.status === 'no';
    let html = `<h2>You are banned from UltraNautic Hub</h2>
      <p>While you are banned you can't use the hub or its apps, chat, send friend requests, comment, or send games and mods.</p>`;
    if (waiting) html += `<label>Your appeal</label><p>Sent ${esc(when(a.at))}. Outernautica will read it and decide.</p><div class="stQuote">${esc(a.text)}</div>`;
    else {
      if (kept) html += `<label>Your last appeal</label><p>Outernautica kept your ban${a.rat ? ' on ' + esc(when(a.rat)) : ''}.</p><div class="stQuote">${esc(a.text)}</div>${a.reply ? `<div class="stQuote bad"><b>Outernautica:</b> ${esc(a.reply)}</div>` : ''}`;
      html += `<label for="banText">${kept ? 'Send a new appeal' : 'Send an appeal'}</label>
        <p class="dim">Say why you should be unbanned. Outernautica reads every appeal. You can have one appeal waiting at a time.</p>
        <textarea id="banText" maxlength="5000"></textarea>
        <div class="stRow"><button class="pri" id="banSend">Send appeal</button></div>`;
    }
    html += `<div id="banMsg"></div><div class="stRow"><button id="banOut">Sign out</button></div>`;
    $('banBox').innerHTML = html;
    $('banOut').onclick = () => HubAccount.signOut();
    const t = $('banText');
    if (t) {
      t.value = draft; t.oninput = () => { draft = t.value; };
      $('banSend').onclick = async () => {
        if (busy) return;
        if (!t.value.trim()) { $('banMsg').textContent = 'Write why you should be unbanned first.'; return; }
        busy = true; $('banSend').disabled = true; $('banSend').textContent = 'Sending…'; $('banMsg').textContent = '';
        try { set(await HubChat.rpc('appeal-send', { text: t.value })); draft = ''; }
        catch (e) { $('banMsg').textContent = e.message; $('banSend').disabled = false; $('banSend').textContent = 'Send appeal'; }
        busy = false;
      };
    }
  }

  // a warning, one at a time, until each is tapped
  function paintWarn() {
    build();
    const w = st && !st.banned && st.warns && st.warns[0];
    $('warnOv').classList.toggle('on', !!w);
    if (!w) return;
    $('warnBox').innerHTML = `<h2>You got a warning</h2>
      <p class="dim">From ${esc(w.by)}, ${esc(when(w.at))}${st.warns.length > 1 ? ` (${st.warns.length} warnings to read)` : ''}</p>
      <div class="stQuote bad">${esc(w.why)}</div>
      <p>Please follow the hub's rules. If it happens again, you can be banned from UltraNautic Hub.</p>
      <div class="stRow"><button class="pri" id="warnOk">I understand</button></div>`;
    $('warnOk').onclick = async () => {
      $('warnOk').disabled = true;
      try { set(await HubChat.rpc('warn-ok', { id: w.id })); } catch (e) { $('warnOk').disabled = false; }
    };
  }

  function set(s) {
    st = { banned: !!s.banned, appeal: s.appeal || null, warns: s.warns || [] };
    // kept on the phone, so the ban screen shows right away next time and the apps' gates can see it
    const a = HubAccount.get(); if (a && !!a.banned !== st.banned) HubAccount.rename({ banned: st.banned ? 1 : 0 });
    // an app that is open closes
    if (st.banned && $('run') && $('run').classList.contains('on')) history.back();
    paintBan(); paintWarn();
  }
  async function check() {
    try { await HubChat.connect(); set(await HubChat.rpc('standing')); } catch (e) { }
  }
  function start() {
    const a = HubAccount.get();
    if (a && a.banned) { st = { banned: true, appeal: null, warns: [] }; paintBan(); }
    check();
  }
  addEventListener('hubstanding', check);
  return { start, check };
})();
window.HubStanding = HubStanding;
