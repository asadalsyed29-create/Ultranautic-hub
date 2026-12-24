// Talking to people: one box for everyone (Cumulus, the balloon merchant, the Storm Band).
// A picture of who's talking, their name, the words typed out as they speak them (their own recorded voice;
// the phone's voice only for people who ask for it), then choices. Tap the box to skip ahead.
const Talk = window.Talk = {
  on: false, who: null, lines: [], li: 0, typing: false, shown: 0, onEnd: null,
  init() {
    if (this.box) return;
    try { const S = window.speechSynthesis; if (S) { S.getVoices(); S.addEventListener && S.addEventListener('voiceschanged', () => S.getVoices()); } } catch (e) {}
    const css = document.createElement('style'); css.textContent = `
#tkBox{position:fixed;left:0;right:0;margin:0 auto;bottom:4%;z-index:41;box-sizing:border-box;width:min(640px,92vw);display:flex;gap:12px;align-items:stretch;background:#fbfaf6;color:#151515;border:1.5px solid #151515;border-radius:3px;padding:10px 12px;font:16px/1.42 Georgia,"Times New Roman",serif;box-shadow:0 2px 0 #151515;user-select:none;-webkit-user-select:none}
#tkBox canvas{flex:0 0 auto;width:78px;height:78px;border:1px solid #151515;background:#fff;align-self:flex-start}
#tkBox .tkR{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}
#tkBox .tkN{font-size:13px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700;display:flex;gap:8px;align-items:baseline}
#tkBox .tkN i{font-weight:400;letter-spacing:.3px;text-transform:none;font-size:12px;color:#666}
#tkBox .tkT{min-height:3.2em;margin-top:3px}
#tkBox .tkMore{align-self:flex-end;font-size:12px;color:#666;margin-top:2px;visibility:hidden}
#tkBox .tkC{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:7px;margin-top:6px}
#tkBox .tkC button{background:#151515;color:#fff;border:0;padding:7px 13px;font:600 14px Georgia,serif;border-radius:2px;cursor:pointer}
#tkBox .tkC button.alt{background:#fff;color:#151515;border:1px solid #151515}
#tkBox .tkC button:disabled{opacity:.4}
#tkBox .tkX{position:absolute;right:-1px;top:-30px;background:#fbfaf6;border:1.5px solid #151515;border-bottom:0;font:600 13px Georgia,serif;padding:4px 10px;border-radius:3px 3px 0 0;cursor:pointer;color:#151515}
.tkAsk{position:fixed;left:0;right:0;margin:0 auto;width:max-content;bottom:22%;z-index:40;background:#fbfaf6;color:#151515;border:1.5px solid #151515;padding:9px 20px;font:600 15px Georgia,"Times New Roman",serif;letter-spacing:.3px;border-radius:3px;box-shadow:0 2px 0 #151515}`;
    document.head.append(css);
    const b = document.createElement('div'); b.id = 'tkBox'; b.style.display = 'none';
    b.innerHTML = '<canvas width="156" height="156"></canvas><div class="tkR"><div class="tkN"><span></span><i></i></div><div class="tkT"></div><div class="tkMore">tap to go on</div><div class="tkC"></div></div><div class="tkX">Leave</div>';
    document.body.append(b); this.box = b; this.pic = b.querySelector('canvas'); this.txt = b.querySelector('.tkT'); this.more = b.querySelector('.tkMore'); this.ch = b.querySelector('.tkC');
    b.onclick = e => { if (e.target.closest('button') || e.target.closest('.tkX')) return; this.next(); };
    b.querySelector('.tkX').onclick = () => this.close();
    addEventListener('keydown', e => { if (!this.on) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.next(); } else if (e.key === 'Escape') this.close(); else if (/^[1-4]$/.test(e.key)) { const q = this.ch.querySelectorAll('button')[+e.key - 1]; if (q && !q.disabled) q.click(); } });
  },
  // a "Talk to ..." button that shows when you're near someone
  asker(label, f) { this.init(); const t = document.createElement('button'); t.className = 'tkAsk'; t.textContent = label; t.style.display = 'none'; t.onclick = f; document.body.append(t); return t; },
  // who = { name, title, voice: n => url, draw(ctx, size) }; lines = [[n, words], ...]; choices = [{ t, f, alt, off }] shown after the last line
  say(who, lines, choices, onEnd) {
    this.init(); if (this.who !== who) { this.who = who; this.paint(); }
    this.box.querySelector('.tkN span').textContent = who.name; this.box.querySelector('.tkN i').textContent = who.title || '';
    this.lines = lines; this.li = 0; this.choices = choices || null; this.onEnd = onEnd || null; this.on = true; this.box.style.display = ''; this.line();
  },
  paint() { const g = this.pic.getContext('2d'), S = this.pic.width; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); if (this.who && this.who.draw) { g.save(); this.who.draw(g, S); g.restore(); } },
  line() {
    const L = this.lines[this.li]; this.ch.textContent = ''; this.more.style.visibility = 'hidden';
    this.full = L[1]; this.shown = 0; this.typing = true; this.txt.textContent = ''; this.t0 = performance.now();
    this.speak(L); clearInterval(this.tm);
    this.tm = setInterval(() => { // about as fast as they talk
      if (!this.on) { clearInterval(this.tm); return; }
      this.shown = Math.min(this.full.length, Math.floor((performance.now() - this.t0) / 1000 * (this.cps || 17)));
      this.txt.textContent = this.full.slice(0, this.shown); if (this.shown >= this.full.length) this.done();
    }, 30);
  },
  done() { clearInterval(this.tm); this.typing = false; this.txt.textContent = this.full; const last = this.li >= this.lines.length - 1; if (!last) { this.more.style.visibility = ''; return; } this.showChoices(); },
  showChoices() {
    this.ch.textContent = ''; const cs = this.choices && this.choices.length ? this.choices : [{ t: 'Bye', f: () => this.close(), alt: true }];
    for (const c of cs) { const b = document.createElement('button'); b.textContent = c.t; if (c.alt) b.className = 'alt'; if (c.off) b.disabled = true; b.onclick = e => { e.stopPropagation(); if (window.Sound) Sound.play && Sound.play('click'); c.f(); }; this.ch.append(b); }
  },
  next() { if (!this.on) return; if (this.typing) { this.done(); return; } if (this.li < this.lines.length - 1) { this.li++; this.line(); } },
  close() { if (!this.on) return; this.on = false; clearInterval(this.tm); this.box.style.display = 'none'; this.stop(); const f = this.onEnd; this.onEnd = null; this.who = null; if (f) f(); },
  // ---------- voice ----------
  // Someone with recordings (who.voice) only ever speaks with their recordings: if a clip won't load it's tried once more,
  // and if it still won't play the words just show with no voice (never the phone's voice, which sounded like someone else).
  // The phone's voice is only for someone who asks for it (who.tts), like characters made in mods. Nobody else talks out loud (Riebeck).
  speak(L) {
    this.stop(); const who = this.who || {}, url = who.voice && L[0] != null && who.voice(L[0]);
    this.cps = 17; const id = this.say_id = (this.say_id || 0) + 1;
    if (url) { this.clip(url, L, id, 0); return; }
    if (who.tts) this.tts(L[1]);
  },
  clip(url, L, id, tries) {
    const a = new Audio(tries ? url + (url.includes('?') ? '&' : '?') + 'r=' + Date.now() : url);
    a.preload = 'auto'; a.volume = Math.max(0.2, Math.min(1, (window.Sound && Sound.sfx) || 0.8)); this.rec = a;
    const mine = () => this.rec === a && this.say_id === id && this.on;
    a.onloadedmetadata = () => { if (mine() && a.duration > 0.3) this.cps = Math.max(10, Math.min(40, L[1].length / (a.duration * 0.92))); };
    let failed = false; const fail = () => { if (failed || !mine()) return; failed = true; this.rec = null; if (tries < 1) setTimeout(() => { if (this.say_id === id && this.on) this.clip(url, L, id, tries + 1); }, 400); };
    a.onerror = fail;
    a.play().catch(e => { if (e && e.name === 'AbortError') return; fail(); });
  },
  tts(text) {
    this.cps = 15; const S = window.speechSynthesis; if (!S) return;
    try {
      const w = this.who || {}, u = new SpeechSynthesisUtterance(text), v = this.ttsPick(w);
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = w.rate || 1; u.pitch = w.pitch || 1; u.volume = Math.max(0.2, Math.min(1, (window.Sound && Sound.sfx) || 0.8));
      this.utt = u; // kept so the phone doesn't drop it half way
      if (S.paused) S.resume(); S.speak(u);
    } catch (e) {}
  },
  // the same phone voice for the same person every time (the list of voices loads late on Android, so it's remembered once found)
  ttsPick(w) {
    const S = window.speechSynthesis, key = w.name || '?'; this.ttsVoices = this.ttsVoices || {};
    if (this.ttsVoices[key]) return this.ttsVoices[key];
    const vs = S.getVoices().filter(v => /^en/i.test(v.lang)); if (!vs.length) return null;
    const pick = (w.ttsVoice && vs.find(v => w.ttsVoice.test(v.name))) || vs.find(v => v.default) || vs.find(v => v.localService) || vs[0];
    return (this.ttsVoices[key] = pick);
  },
  stop() { this.say_id = (this.say_id || 0) + 1; if (this.rec) { try { this.rec.pause(); } catch (e) {} this.rec = null; } try { const S = window.speechSynthesis; if (S && (S.speaking || S.pending)) S.cancel(); } catch (e) {} },
  // ---------- pictures ----------
  // a flat black cutout from bands [top, bottom, x0, x1, x0, x1...] (heights 0..1, x centred), fitted in the square
  drawBands(g, S, sil, fill = '#151515') {
    const w = sil.w, k = Math.min(S * 0.82, S * 0.82 / w), ox = S / 2, oy = S / 2 + k / 2;
    g.fillStyle = fill; for (const b of sil.b) for (let i = 2; i + 1 < b.length; i += 2) g.fillRect(ox + b[i] * k, oy - b[0] * k, (b[i + 1] - b[i]) * k + 0.6, (b[0] - b[1]) * k + 0.6);
  },
};
