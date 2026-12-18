// Bug reports and app ideas. Any player can send one (with a picture if they like) from the picture menu or Help;
// only Outernautica reads them, in an inbox in the same place. Kept by the hub's Cloudflare Worker (worker/social.js),
// sent over the hub's live connection. Outernautica can answer; the player sees the answer under "What you sent".
const HubFeedback = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const when = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const owner = () => { const a = HubAccount.get(); return !!a && String(a.name || '').toLowerCase() === 'outernautica'; };
  const rpc = (t, o) => HubChat.rpc(t, o);
  const APPS = ['The hub', 'Nautic Online', 'Nautic Studio', 'NauticX', 'Nautic Music', 'Carrier Night', 'Something else'];
  const KIND = { bug: 'Bug report', idea: 'App idea' };
  let kind = 'bug', app = 'The hub', pic = '', view = 'send', filter = 'open';

  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }
  function seg(id, list, on) { return `<div class="seg" id="${id}">${list.map(([k, t]) => `<button data-k="${esc(k)}"${k === on ? ' class="on"' : ''}>${esc(t)}</button>`).join('')}</div>`; }

  function build() {
    if ($('fbOv')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="ov" id="fbOv"><div class="hd"><button id="fbBack">Back</button><h3 id="fbTitle"></h3></div><div class="bd" id="fbBody"></div></div>`);
    const st = document.createElement('style'); st.textContent = `
#fbOv{z-index:40}
#fbOv .bd{max-width:640px;margin:0 auto;width:100%;box-sizing:border-box}
#fbOv .seg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
#fbOv .seg button{min-height:38px;padding:6px 12px;font-size:14px}
#fbOv .seg button.on{background:var(--acc);color:#04201b;border-color:var(--acc)}
#fbOv label{display:block;margin:12px 0 6px;color:var(--dim);font-size:13.5px}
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
.fbItem textarea{width:100%;box-sizing:border-box;min-height:80px;margin-top:8px;font:14.5px/1.4 system-ui,sans-serif;background:#061428;color:var(--tx);border:1px solid var(--line);padding:8px}`;
    document.head.append(st);
    $('fbBack').onclick = () => history.back();
    addEventListener('popstate', () => $('fbOv').classList.remove('on'));
    addEventListener('hubfeedback', () => { if ($('fbOv').classList.contains('on') && view !== 'send') paint(); });
  }

  function open(v) {
    build();
    view = v || (owner() ? 'inbox' : 'send');
    if (!$('fbOv').classList.contains('on')) { $('fbOv').classList.add('on'); history.pushState({ ov: 'fb' }, ''); }
    paint();
  }

  function paint() {
    const own = owner();
    $('fbTitle').textContent = own ? 'Bug reports and ideas' : 'Report a bug or share an idea';
    const tabs = own ? [['inbox', 'Inbox'], ['send', 'Send one'], ['mine', 'What you sent']] : [['send', 'Send'], ['mine', 'What you sent']];
    $('fbBody').innerHTML = seg('fbView', tabs, view) + '<div id="fbIn"></div>';
    $('fbView').querySelectorAll('button').forEach(b => b.onclick = () => { view = b.dataset.k; paint(); });
    if (view === 'inbox') inbox(); else if (view === 'mine') mine(); else form();
  }

  // ---------- a player sends a bug report or an idea ----------
  function form() {
    $('fbIn').innerHTML = `${seg('fbKind', [['bug', 'Bug report'], ['idea', 'App idea']], kind)}
      <label>Which app is it about?</label>${seg('fbApp', APPS.map(a => [a, a]), app)}
      <label id="fbLab"></label><textarea id="fbText"></textarea>
      <label>A picture (if it helps)</label><div id="fbPicBox"><button id="fbPicBtn">Add a picture</button><input type="file" accept="image/*" id="fbFile" style="display:none"></div>
      <div class="fbSend"><button class="pri" id="fbGo">Send to Outernautica</button></div>`;
    const lab = () => { $('fbLab').textContent = kind === 'bug' ? 'What went wrong? What were you doing when it happened?' : 'What is your idea?'; };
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
      if (!text && !pic) { toast(kind === 'bug' ? 'Write what went wrong first.' : 'Write your idea first.'); return; }
      $('fbGo').disabled = true; $('fbGo').textContent = 'Sending…';
      const device = `${navigator.userAgent} | screen ${screen.width}x${screen.height} | ${matchMedia('(display-mode: standalone)').matches ? 'downloaded app' : 'browser'}`;
      try {
        await rpc('feedback-send', { kind, app, text, pic, device });
        sessionStorage.removeItem('ultranautic.fbdraft'); pic = '';
        toast(kind === 'bug' ? 'Bug report sent. Thank you!' : 'Idea sent. Thank you!');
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
    $('fbIn').innerHTML = r.sent.map(x => `<div class="fbItem"><div class="fh"><span class="fk">${KIND[x.kind] || ''}</span><span>${esc(x.app)}</span><span>${esc(when(x.at))}</span><span style="margin-left:auto">${ST[x.status] || ''}</span></div>
      ${x.text ? `<div class="fx">${esc(x.text)}</div>` : ''}${x.reply ? `<div class="fr"><b>Outernautica:</b> ${esc(x.reply)}</div>` : ''}</div>`).join('');
  }

  // ---------- Outernautica's inbox ----------
  async function inbox() {
    if (!owner()) { view = 'send'; return paint(); }
    $('fbIn').innerHTML = '<p class="note">Loading…</p>';
    let r; try { r = await rpc('feedback-list'); } catch (e) { $('fbIn').innerHTML = `<p class="note">${esc(e.message)}</p>`; return; }
    const n = k => r.list.filter(x => k === 'open' ? x.status !== 'done' : k === 'all' ? true : k === 'done' ? x.status === 'done' : x.kind === k && x.status !== 'done').length;
    const F = [['open', `Open (${n('open')})`], ['bug', `Bugs (${n('bug')})`], ['idea', `Ideas (${n('idea')})`], ['done', `Done (${n('done')})`], ['all', `All (${n('all')})`]];
    const L = r.list.filter(x => filter === 'all' ? true : filter === 'done' ? x.status === 'done' : x.status !== 'done' && (filter === 'open' || x.kind === filter));
    $('fbIn').innerHTML = seg('fbF', F, filter) + (L.length ? L.map(x => `<div class="fbItem${x.status === 'new' ? ' new' : ''}" data-id="${x.id}">
      <div class="fh"><span class="fk">${KIND[x.kind] || ''}</span><b>${esc(x.who ? x.who.name : 'A player who left')}</b>${x.who && x.who.user && x.who.user !== x.who.name ? `<span>${esc(x.who.user)}</span>` : ''}<span>${esc(x.app)}</span><span style="margin-left:auto">${esc(when(x.at))}</span></div>
      ${x.text ? `<div class="fx">${esc(x.text)}</div>` : ''}${x.haspic ? '<div class="fp"></div>' : ''}
      ${x.reply ? `<div class="fr"><b>You answered:</b> ${esc(x.reply)}</div>` : ''}
      ${x.device ? `<div class="fd">${esc(x.device)}</div>` : ''}
      <div class="bar">${x.who ? '<button data-k="prof">Profile</button>' : ''}<button data-k="reply">${x.reply ? 'Change answer' : 'Answer'}</button><button data-k="done">${x.status === 'done' ? 'Open again' : 'Mark done'}</button><button class="bad" data-k="del">Delete</button></div></div>`).join('') : '<p class="note">Nothing here.</p>');
    $('fbF').querySelectorAll('button').forEach(b => b.onclick = () => { filter = b.dataset.k; inbox(); });
    $('fbIn').querySelectorAll('.fbItem').forEach(el => {
      const x = r.list.find(y => y.id === +el.dataset.id);
      if (x.haspic) rpc('feedback-pic', { id: x.id }).then(p => { if (/^data:image\/(jpeg|png|webp);base64,/.test(p.pic)) { const i = new Image(); i.src = p.pic; i.alt = ''; el.querySelector('.fp').append(i); } }).catch(() => { });
      el.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
        try {
          const k = b.dataset.k;
          if (k === 'prof') return HubChat.profile(x.who.uid);
          if (k === 'reply') {
            if (el.querySelector('textarea')) return;
            const t = document.createElement('textarea'); t.value = x.reply || ''; t.placeholder = 'Your answer. The player sees it and gets a notification.';
            const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<button class="pri">Send answer</button><button>Cancel</button>';
            el.append(t, bar); t.focus();
            bar.children[1].onclick = () => { t.remove(); bar.remove(); };
            bar.children[0].onclick = async () => { try { await rpc('feedback-reply', { id: x.id, text: t.value }); toast('Answer sent.'); inbox(); } catch (e) { toast(e.message); } };
            return;
          }
          if (k === 'done') { await rpc('feedback-set', { id: x.id, status: x.status === 'done' ? 'seen' : 'done' }); return inbox(); }
          if (k === 'del') { if (b.dataset.sure) { await rpc('feedback-del', { id: x.id }); return inbox(); } b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; }
        } catch (e) { toast(e.message); }
      });
    });
  }

  return { open };
})();
window.HubFeedback = HubFeedback;
