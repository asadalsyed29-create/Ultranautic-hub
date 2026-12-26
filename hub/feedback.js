// Bug reports, app ideas and player reports. Any player can send one (with a picture if they like) from the picture menu
// or Help; only Outernautica reads them, in the Inbox tab, together with chat reports, mod requests and game requests. Kept by the hub's Cloudflare Worker (worker/social.js),
// sent over the hub's live connection. Outernautica can answer; the player sees the answer under "What you sent".
const HubFeedback = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const when = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const owner = () => { const a = HubAccount.get(); return !!a && String(a.name || '').toLowerCase() === 'outernautica'; };
  const rpc = (t, o) => HubChat.rpc(t, o);
  const APPS = ['The hub', 'Horizons', 'Studio Prism', 'BuildX', 'Nautic Music', 'Gulper Night', 'Something else'];
  const KIND = { bug: 'Bug report', idea: 'App idea', report: 'Player report', chat: 'Chat report', appeal: 'Ban appeal' };
  let kind = 'bug', app = 'The hub', pic = '', view = 'send', filter = 'open', reportWho = '';

  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }
  function seg(id, list, on) { return `<div class="seg" id="${id}">${list.map(([k, t]) => `<button data-k="${esc(k)}"${k === on ? ' class="on"' : ''}>${esc(t)}</button>`).join('')}</div>`; }

  function build() {
    if ($('fbOv')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="ov fbWrap" id="fbOv"><div class="hd"><button id="fbBack">Back</button><h3 id="fbTitle"></h3></div><div class="bd" id="fbBody"></div></div>`);
    const st = document.createElement('style'); st.textContent = `
#fbOv{z-index:40}
#fbOv .bd{max-width:640px;margin:0 auto;width:100%;box-sizing:border-box}
.fbWrap .seg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.fbWrap .seg button{min-height:38px;padding:6px 12px;font-size:14px}
.fbWrap .seg button.on{background:var(--acc);color:#04201b;border-color:var(--acc)}
#fbOv label{display:block;margin:12px 0 6px;color:var(--dim);font-size:13.5px}
#fbWho{width:100%;box-sizing:border-box;font:15px system-ui,sans-serif;background:#061428;color:var(--tx);border:1px solid var(--line);padding:10px;min-height:44px}
#fbText{width:100%;box-sizing:border-box;min-height:160px;resize:vertical;font:15px/1.45 system-ui,sans-serif;background:#061428;color:var(--tx);border:1px solid var(--line);padding:10px}
#fbPicBox{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#fbPicBox img{max-width:120px;max-height:90px;border:1px solid var(--line)}
.fbSend{display:flex;justify-content:flex-end;margin-top:14px}
.fbItem{background:var(--panel);border:1px solid var(--line);padding:10px 12px;margin:0 0 8px}
.fbItem.new{border-color:var(--acc)}
.fbItem .fh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--dim)}
.fbItem .fh b{color:var(--tx);font-size:14px}
.fbItem .fk{font-weight:600;color:var(--acc)}
.fbItem .fx{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0;line-height:1.45}
.fbItem .fr{margin:8px 0 0;padding:8px 10px;border-left:3px solid var(--acc);background:rgba(0,0,0,.18);white-space:pre-wrap;overflow-wrap:anywhere}
.fbItem .fd{margin-top:6px;font-size:12px;color:var(--dim);overflow-wrap:anywhere}
.fbItem .fp img{display:block;max-width:100%;max-height:60vh;object-fit:contain;margin-top:8px;border:1px solid var(--line)}
.fbItem .bar{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.fbItem .bar button{min-height:36px;padding:6px 12px;font-size:13.5px}
.fbTop{display:flex;align-items:baseline;gap:10px;margin:4px 0 12px}.fbTop h2{margin:0;font-size:22px}.fbTop span{color:var(--dim);font-size:13px}
.fbWait{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 14px}
.fbWait button{flex-direction:column;align-items:flex-start;gap:2px;min-height:64px;padding:10px 12px;text-align:left}
.fbWait b{font-size:20px}.fbWait span{font-size:12.5px;color:var(--dim);font-weight:400}
@media (max-width:520px){.fbWait{grid-template-columns:repeat(2,1fr)}}
.fbItem .fc{margin-top:8px;padding:8px 10px;background:rgba(0,0,0,.18);font-size:14px;line-height:1.4;overflow-wrap:anywhere}
.fbItem .fc .rt{color:#ffb3a3;margin-top:4px}
.inboxTab.has:after{content:"";display:inline-block;width:7px;height:7px;margin-left:6px;background:#ff7a5c;border-radius:50%;vertical-align:2px}
#bnav .inboxTab.has:after{display:none}
.fbItem textarea{width:100%;box-sizing:border-box;min-height:80px;margin-top:8px;font:14.5px/1.4 system-ui,sans-serif;background:#061428;color:var(--tx);border:1px solid var(--line);padding:8px}`;
    document.head.append(st);
    $('fbBack').onclick = () => history.back();
    addEventListener('popstate', () => $('fbOv').classList.remove('on'));
    addEventListener('hubfeedback', () => { if ($('fbOv').classList.contains('on') && view !== 'send') paint(); });
  }

  function open(v) {
    build();
    if (owner() && !v) { if (typeof goTab === 'function') goTab('inbox'); return; }
    view = v || 'send';
    if (!$('fbOv').classList.contains('on')) { $('fbOv').classList.add('on'); history.pushState({ ov: 'fb' }, ''); }
    paint();
  }

  function paint() {
    const own = owner();
    $('fbTitle').textContent = 'Bugs, ideas and reports';
    const tabs = [['send', 'Send'], ['mine', 'What you sent']];
    $('fbBody').innerHTML = seg('fbView', tabs, view) + '<div id="fbIn"></div>';
    $('fbView').querySelectorAll('button').forEach(b => b.onclick = () => { view = b.dataset.k; paint(); });
    if (view === 'mine') mine(); else form();
  }

  // ---------- a player sends a bug report or an idea ----------
  function form() {
    $('fbIn').innerHTML = `${seg('fbKind', [['bug', 'Bug report'], ['idea', 'App idea'], ['report', 'Report a player']], kind)}
      <div id="fbAppBox"><label>Which app is it about?</label>${seg('fbApp', APPS.map(a => [a, a]), app)}</div>
      <div id="fbWhoBox"><label>Who are you reporting? (their name or username)</label><input id="fbWho" autocomplete="off"></div>
      <label id="fbLab"></label><textarea id="fbText"></textarea>
      <label>A picture (if it helps)</label><div id="fbPicBox"><button id="fbPicBtn">Add a picture</button><input type="file" accept="image/*" id="fbFile" style="display:none"></div>
      <div class="fbSend"><button class="pri" id="fbGo">Send to Outernautica</button></div>`;
    const lab = () => {
      $('fbLab').textContent = kind === 'bug' ? 'What went wrong? What were you doing when it happened?' : kind === 'report' ? 'What did they do? Where did it happen?' : 'What is your idea?';
      $('fbAppBox').style.display = kind === 'report' ? 'none' : ''; $('fbWhoBox').style.display = kind === 'report' ? '' : 'none';
    };
    $('fbWho').value = reportWho; $('fbWho').oninput = () => { reportWho = $('fbWho').value; };
    lab();
    $('fbKind').querySelectorAll('button').forEach(b => b.onclick = () => { kind = b.dataset.k; $('fbKind').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); lab(); });
    $('fbApp').querySelectorAll('button').forEach(b => b.onclick = () => { app = b.dataset.k; $('fbApp').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
    const draft = sessionStorage.getItem('ultranautic.fbdraft'); if (draft) $('fbText').value = draft;
    $('fbText').oninput = () => sessionStorage.setItem('ultranautic.fbdraft', $('fbText').value);
    paintPic();
    $('fbPicBtn').onclick = () => $('fbFile').click();
    $('fbFile').onchange = async () => { const f = $('fbFile').files[0]; $('fbFile').value = ''; if (!f) return; try { pic = await shrink(f); paintPic(); } catch (e) { toast('That picture could not be opened.'); } };
    $('fbGo').onclick = async () => {
      const text = $('fbText').value.trim();
      if (!text && !pic) { toast(kind === 'bug' ? 'Write what went wrong first.' : kind === 'report' ? 'Write what they did first.' : 'Write your idea first.'); return; }
      if (kind === 'report' && !reportWho.trim()) { toast('Type who you are reporting.'); return; }
      $('fbGo').disabled = true; $('fbGo').textContent = 'Sending…';
      const device = `${navigator.userAgent} | screen ${screen.width}x${screen.height} | ${matchMedia('(display-mode: standalone)').matches ? 'downloaded app' : 'browser'}`;
      try {
        await rpc('feedback-send', { kind, app, text, pic, device, who: reportWho });
        sessionStorage.removeItem('ultranautic.fbdraft'); pic = ''; reportWho = '';
        toast(kind === 'bug' ? 'Bug report sent. Thank you!' : kind === 'report' ? 'Report sent. Thank you.' : 'Idea sent. Thank you!');
        view = 'mine'; paint();
      } catch (e) { toast(e.message); $('fbGo').disabled = false; $('fbGo').textContent = 'Send to Outernautica'; }
    };
  }
  function paintPic() {
    const box = $('fbPicBox'); if (!box) return;
    box.querySelectorAll('img,.fbRm').forEach(x => x.remove());
    $('fbPicBtn').textContent = pic ? 'Change picture' : 'Add a picture';
    if (pic) { const i = new Image(); i.src = pic; i.alt = ''; const rm = document.createElement('button'); rm.className = 'fbRm'; rm.textContent = 'Remove'; rm.onclick = () => { pic = ''; paintPic(); }; box.prepend(i); box.append(rm); }
  }
  // screenshots are made smaller (longest side 1600) so they send quickly
  function shrink(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file), i = new Image();
      i.onload = () => { URL.revokeObjectURL(u); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .82)); };
      i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bad')); }; i.src = u;
    });
  }

  // ---------- what a player sent, and Outernautica's answers ----------
  async function mine() {
    $('fbIn').innerHTML = '<p class="note">Loading…</p>';
    let r; try { r = await rpc('feedback-mine'); } catch (e) { $('fbIn').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    if (!r.sent.length) { $('fbIn').innerHTML = '<p class="note">You haven\'t sent anything yet.</p>'; return; }
    const ST = { new: 'Waiting', seen: 'Outernautica has seen it', done: 'Done' };
    $('fbIn').innerHTML = r.sent.map(x => `<div class="fbItem"><div class="fh"><span class="fk">${KIND[x.kind] || ''}</span><span>${esc(x.kind === 'report' ? x.who || '' : x.app)}</span><span>${esc(when(x.at))}</span><span style="margin-left:auto">${ST[x.status] || ''}</span></div>
      ${x.text ? `<div class="fx">${esc(x.text)}</div>` : ''}${x.reply ? `<div class="fr"><b>Outernautica:</b> ${esc(x.reply)}</div>` : ''}</div>`).join('');
  }

  // ---------- Outernautica's Inbox tab: bugs, ideas, player reports, chat reports, mod and game requests ----------
  async function api(path) {
    const u = await HubAccount.user(); if (!u) throw new Error('Sign in again first.');
    const r = await fetch(new URL('api/mods/' + path, location.href), { headers: { authorization: 'Bearer ' + await u.getIdToken() }, cache: 'no-store' });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Something went wrong.'); return j;
  }
  const waiting = async () => {
    const [mods, games, models] = await Promise.all([api('requests').then(j => j.requests.length).catch(() => 0), api('games/requests').then(j => j.requests.length).catch(() => 0), api('models/requests').then(j => j.requests.length).catch(() => 0)]);
    return { mods, games, models };
  };
  // the red dot on the Inbox tab
  async function check() {
    const own = owner();
    document.querySelectorAll('.inboxTab').forEach(b => b.style.display = own ? '' : 'none');
    if (!own) return;
    try {
      const [f, r, w, ap] = await Promise.all([rpc('feedback-list', { peek: 1 }), rpc('reports'), waiting(), rpc('appeal-list').catch(() => ({ list: [] }))]);
      const n = f.list.filter(x => x.status === 'new').length + r.reports.length + w.mods + w.games + w.models + ap.list.filter(x => x.status === 'wait').length;
      document.querySelectorAll('.inboxTab').forEach(b => b.classList.toggle('has', n > 0));
      const d = document.querySelector('#bnav .inboxTab .dot'); if (d) d.style.display = n ? 'block' : 'none';
    } catch (e) { }
  }
  addEventListener('hubfeedback', () => { if (owner()) { check(); const p = $('p-inbox'); if (p && p.classList.contains('on')) page(); } });

  let modsOpen = false, modelsOpen = false;
  async function page() {
    const box = $('p-inbox'); if (!box) return;
    if (!owner()) { box.innerHTML = '<p class="note">Only Outernautica has an Inbox.</p>'; return; }
    build(); box.classList.add('fbWrap');
    if (!box.firstChild) box.innerHTML = '<p class="note">Loading…</p>';
    let f, r, w, ap;
    try { [f, r, w, ap] = await Promise.all([rpc('feedback-list'), rpc('reports'), waiting(), rpc('appeal-list')]); } catch (e) { box.innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    check();
    const chat = r.reports.map(x => Object.assign({}, x, { kind: 'chat', status: 'new', chat: true }));
    // ban appeals: waiting ones are open, answered ones are done
    const appeals = ap.list.map(x => Object.assign({}, x, { kind: 'appeal', appeal: true, ast: x.status, status: x.status === 'wait' ? 'new' : 'done' }));
    const all = chat.concat(f.list, appeals).sort((a, b) => b.at - a.at);
    const open = x => x.status !== 'done', rep = x => x.kind === 'report' || x.kind === 'chat';
    const pick = k => all.filter(x => k === 'all' ? true : k === 'done' ? !open(x) : open(x) && (k === 'open' || (k === 'report' ? rep(x) : x.kind === k)));
    const F = [['open', 'Open'], ['bug', 'Bugs'], ['idea', 'Ideas'], ['report', 'Reports'], ['appeal', 'Appeals'], ['done', 'Done'], ['all', 'All']].map(([k, t]) => [k, `${t} (${pick(k).length})`]);
    const L = pick(filter);
    box.innerHTML = `<div class="fbTop"><h2>Inbox</h2><span>Only you can see this.</span></div>
      <div class="fbWait">
        <button data-go="mods"><b>${w.mods}</b><span>Mod request${w.mods === 1 ? '' : 's'}</span></button>
        <button data-go="games"><b>${w.games}</b><span>Game request${w.games === 1 ? '' : 's'}</span></button>
        <button data-go="models"><b>${w.models}</b><span>Model request${w.models === 1 ? '' : 's'}</span></button>
        <button data-go="chat"><b>Chat</b><span>Your messages</span></button>
      </div><div id="fbModReq" class="apps"${modsOpen ? '' : ' style="display:none"'}></div><div id="fbModelReq"${modelsOpen ? '' : ' style="display:none"'}></div>` + seg('fbF', F, filter) + (L.length ? L.map(x => x.chat ? chatCard(x) : x.appeal ? appealCard(x) : card(x)).join('') : '<p class="note">Nothing here.</p>');
    // mod requests open right here in the Inbox
    const mr = $('fbModReq');
    if (modsOpen) HubModReview.requests(mr);
    const ml = $('fbModelReq');
    if (modelsOpen) HubModels.requests(ml);
    box.querySelectorAll('.fbWait button').forEach(b => b.onclick = () => {
      if (b.dataset.go === 'mods') { modsOpen = !modsOpen; mr.style.display = modsOpen ? '' : 'none'; if (modsOpen) HubModReview.requests(mr); return; }
      // model requests open right here too: look at each one in 3D, with its parts and code, then accept or decline
      if (b.dataset.go === 'models') { modelsOpen = !modelsOpen; ml.style.display = modelsOpen ? '' : 'none'; if (modelsOpen) HubModels.requests(ml); return; }
      goTab(b.dataset.go);
    });
    $('fbF').querySelectorAll('button').forEach(b => b.onclick = () => { filter = b.dataset.k; page(); });
    box.querySelectorAll('.fbItem').forEach(el => {
      const x = all.find(y => (y.chat ? 'c' : y.appeal ? 'a' : 'f') + y.id === el.dataset.id);
      if (x.haspic) rpc('feedback-pic', { id: x.id }).then(p => { if (/^data:image\/(jpeg|png|webp);base64,/.test(p.pic)) { const i = new Image(); i.src = p.pic; i.alt = ''; el.querySelector('.fp').append(i); } }).catch(() => { });
      el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => act(x, b.dataset.k, b, el));
    });
  }
  function card(x) {
    const about = x.kind === 'report' ? 'about ' + (x.who || '?') : x.app;
    const from = x.from;
    return `<div class="fbItem${x.status === 'new' ? ' new' : ''}" data-id="f${x.id}">
      <div class="fh"><span class="fk">${KIND[x.kind] || ''}</span><b>${esc(from ? from.name : 'A player who left')}</b>${from && from.user && from.user !== from.name ? `<span>${esc(from.user)}</span>` : ''}<span>${esc(about)}</span><span style="margin-left:auto">${esc(when(x.at))}</span></div>
      ${x.text ? `<div class="fx">${esc(x.text)}</div>` : ''}${x.haspic ? '<div class="fp"></div>' : ''}
      ${x.reply ? `<div class="fr"><b>You answered:</b> ${esc(x.reply)}</div>` : ''}
      ${x.device ? `<div class="fd">${esc(x.device)}</div>` : ''}
      <div class="bar">${from ? '<button data-k="prof">Profile</button>' : ''}<button data-k="reply">${x.reply ? 'Change answer' : 'Answer'}</button><button data-k="done">${x.status === 'done' ? 'Open again' : 'Mark done'}</button><button class="bad" data-k="del">Delete</button></div></div>`;
  }
  function chatCard(x) {
    return `<div class="fbItem new" data-id="c${x.id}">
      <div class="fh"><span class="fk">Chat report</span><b>${esc(x.who ? x.who.name : '?')}</b><span>reported by ${esc(x.by ? x.by.name : '?')}${x.room === 'dm' ? ', in a friend chat' : x.room === 'all' ? ', in Everyone' : ''}</span><span style="margin-left:auto">${esc(when(x.at))}</span></div>
      ${x.why ? `<div class="fx">“${esc(x.why)}”</div>` : ''}
      <div class="fc"${x.context.length || x.text ? '' : ' style="display:none"'}>${x.context.map(c => `<div><b>${esc(c.name)}:</b> ${esc(c.text)}</div>`).join('')}${x.text ? `<div class="rt"><b>${esc(x.who ? x.who.name : '')}:</b> ${esc(x.text)}</div>` : ''}</div>
      <div class="bar">${x.who ? '<button data-k="cprof">Profile</button>' : ''}${x.room === 'all' && x.msgid ? '<button data-k="cdel">Delete message</button>' : ''}<button data-k="cwarn">Warn</button><button class="bad" data-k="ban">Ban</button><button data-k="dismiss">Dismiss</button></div></div>`;
  }
  function appealCard(x) {
    const from = x.from, wait = x.ast === 'wait';
    return `<div class="fbItem${wait ? ' new' : ''}" data-id="a${x.id}">
      <div class="fh"><span class="fk">Ban appeal</span><b>${esc(from ? from.name : 'A player who left')}</b>${from && from.user && from.user !== from.name ? `<span>${esc(from.user)}</span>` : ''}<span style="margin-left:auto">${esc(when(x.at))}</span></div>
      ${x.bat ? `<div class="fd">Banned ${esc(when(x.bat))}${x.bwhy ? ', your reason: ' + esc(x.bwhy) : ''}</div>` : ''}
      <div class="fx">${esc(x.text)}</div>
      ${wait ? '' : `<div class="fr"><b>${x.ast === 'yes' ? 'You unbanned them.' : 'You kept the ban.'}</b>${x.reply ? ' ' + esc(x.reply) : ''}</div>`}
      ${wait ? '<textarea class="apReply" placeholder="An answer (if you want). They see it on their ban screen."></textarea>' : ''}
      <div class="bar">${from ? '<button data-k="prof">Profile</button>' : ''}${wait ? '<button class="pri" data-k="aok">Unban</button><button class="bad" data-k="ano">Keep ban</button>' : ''}</div></div>`;
  }
  async function act(x, k, b, el) {
    try {
      if (k === 'prof') return HubChat.profile(x.from.uid);
      if (k === 'cprof') return HubChat.profile(x.who.uid);
      if (k === 'cdel') { await rpc('delete', { id: x.msgid }); b.remove(); toast('Deleted.'); return; }
      if (k === 'ban') { await HubChat.ban(x.who); return page(); }
      if (k === 'cwarn') { await HubChat.warn(x.who); return; }
      if (k === 'aok' || k === 'ano') {
        const t = el.querySelector('.apReply');
        await rpc('appeal-decide', { id: x.id, yes: k === 'aok', reply: t ? t.value : '' });
        toast(k === 'aok' ? (x.from ? x.from.name : 'They') + ' is unbanned.' : 'The ban stays.');
        return page();
      }
      if (k === 'dismiss') { await rpc('report-done', { id: x.id }); return page(); }
      if (k === 'reply') {
        if (el.querySelector('textarea')) return;
        const t = document.createElement('textarea'); t.value = x.reply || ''; t.placeholder = 'Your answer. The player sees it and gets a notification.';
        const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<button class="pri">Send answer</button><button>Cancel</button>';
        el.append(t, bar); t.focus();
        bar.children[1].onclick = () => { t.remove(); bar.remove(); };
        bar.children[0].onclick = async () => { try { await rpc('feedback-reply', { id: x.id, text: t.value }); toast('Answer sent.'); page(); } catch (e) { toast(e.message); } };
        return;
      }
      if (k === 'done') { await rpc('feedback-set', { id: x.id, status: x.status === 'done' ? 'seen' : 'done' }); return page(); }
      if (k === 'del') { if (b.dataset.sure) { await rpc('feedback-del', { id: x.id }); return page(); } b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; }
    } catch (e) { toast(e.message); }
  }

  return { open, page, check };
})();
window.HubFeedback = HubFeedback;
