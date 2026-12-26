// Tools tab (for everyone). Every tool is right here in the hub, each on its own sub tab: there is no separate Tools
// app and nothing opens outside the hub. In the UltraNautic Hub Android app (window.NauticApp.toolsApi) the page asks
// the app for what a web page can't do: the screen recorder, the Gallery of recordings and the heavy video jobs
// (compress, video to GIF, video to sound, trim; see android-hub tools/WebTools.java). In a browser and the Windows
// app the tools a browser can do work here too; the rest say they're in the hub's Android app.
(() => {
  const $ = id => document.getElementById(id);
  const TOOLS = [
    ['recorder', 'Screen recorder', 'Record your screen as video, sound or both, with face cam, pen and screenshots.'],
    ['gallery', 'Gallery', 'Your recordings: watch, trim, share or delete them.'],
    ['voice', 'Voice recorder', 'Record your voice with noise removal and pause.'],
    ['gif', 'Video to GIF', 'Turn part of a video into a GIF.'],
    ['sound', 'Video to sound', 'Take the sound out of a video as M4A or WAV.'],
    ['compress', 'Compress video', 'Make a video file smaller.'],
    ['frames', 'Video to pictures', 'Save frames from a video as pictures.'],
    ['image', 'Image converter', 'Resize, turn and change pictures to PNG, JPG or WEBP.'],
    ['pdf', 'Pictures to PDF', 'Put pictures into one PDF file.'],
    ['color', 'Colour picker', 'Get the exact colour of any spot in a picture.'],
    ['qr', 'QR code maker', 'Make a QR code for text, a link or Wi-Fi.']];
  const A = window.NauticApp || null;
  const nat = !!(A && A.toolsApi);                       // this app can do every tool inside the page
  const oldApp = !nat && !!(A && (A.openTool || A.openTools)); // an older hub app: its tools open on their own screen until it updates
  const phone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const md = navigator.mediaDevices || {};
  const WEB = {
    recorder: () => !phone && !!md.getDisplayMedia && !!window.MediaRecorder,
    voice: () => !!md.getUserMedia && !!window.MediaRecorder,
    sound: () => !!(window.AudioContext || window.webkitAudioContext),
    frames: () => true, image: () => true, pdf: () => true, color: () => true, qr: () => true
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function stamp() { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }
  function pickFile(accept, multiple) { return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multiple; i.onchange = () => res([...i.files]); i.click(); }); }
  function loadImg(file) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
  function seg(id, opts, on) { return '<div class="seg" id="' + id + '">' + opts.map(o => '<button data-v="' + o[0] + '"' + (o[0] === on ? ' class="on"' : '') + '>' + o[1] + '</button>').join('') + '</div>'; }
  function segVal(id) { const b = $(id).querySelector('.on'); return b ? b.dataset.v : ''; }
  function segWire(id, cb) { $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); if (cb) cb(b.dataset.v); }; }
  const recMime = kinds => { for (const t of kinds) if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t; return ''; };

  let stopAll = null, pollT = 0; // stops whatever the open tool is doing when you pick another tool
  function leave() { if (stopAll) { try { stopAll(); } catch (e) { } stopAll = null; } clearInterval(pollT); pollT = 0; }
  function view(title, html) { leave(); const v = $('toolView'); v.innerHTML = '<h2 style="margin:0;font-size:20px">' + esc(title) + '</h2><div class="toolBody">' + html + '</div>'; }
  const st = (id, t) => { const e = $(id); if (e) e.textContent = t; };

  // ---------- Screen recorder (PC browsers and the Windows app) ----------
  function recorder() {
    view('Screen recorder', '<p class="tdim">Pick what to record: the whole screen, a window or a tab. The video is saved to your Downloads when you stop.</p>'
      + '<div class="bar">' + seg('trMode', [['both', 'Video and sound'], ['video', 'Video only'], ['audio', 'Sound only']], 'both') + '</div>'
      + '<div class="bar">' + seg('trMic', [['0', 'Microphone off'], ['1', 'Microphone on']], '0') + seg('trFps', [['30', '30 fps'], ['60', '60 fps']], '60') + '</div>'
      + '<div class="bar"><button class="pri" id="trGo">Start recording</button><button id="trPause" style="display:none">Pause</button><span id="trSt" class="tdim"></span></div>');
    ['trMode', 'trMic', 'trFps'].forEach(i => segWire(i));
    let rec = null, streams = [], ac = null, timer = 0, t0 = 0, paused = 0, pauseAt = 0;
    const clean = () => { clearInterval(timer); streams.forEach(s => s.getTracks().forEach(t => t.stop())); streams = []; if (ac) { ac.close().catch(() => { }); ac = null; } };
    const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); else clean(); };
    stopAll = stop;
    $('trPause').onclick = () => { if (!rec) return; if (rec.state === 'recording') { rec.pause(); pauseAt = Date.now(); $('trPause').textContent = 'Go on'; } else if (rec.state === 'paused') { rec.resume(); paused += Date.now() - pauseAt; $('trPause').textContent = 'Pause'; } };
    $('trGo').onclick = async () => {
      if (rec) { stop(); return; }
      const mode = segVal('trMode'), mic = segVal('trMic') === '1', fps = +segVal('trFps');
      let scr;
      try { scr = await md.getDisplayMedia({ video: { frameRate: fps }, audio: mode !== 'video' }); } catch (e) { st('trSt', 'Recording was not started.'); return; }
      streams.push(scr);
      const tracks = mode === 'audio' ? [] : scr.getVideoTracks();
      const sounds = [];
      if (mode !== 'video' && scr.getAudioTracks().length) sounds.push(new MediaStream(scr.getAudioTracks()));
      if (mic) { try { const m = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); streams.push(m); sounds.push(m); } catch (e) { st('trSt', 'The microphone was not allowed, recording without it.'); } }
      if (sounds.length === 1) tracks.push(...sounds[0].getAudioTracks());
      else if (sounds.length > 1) { ac = new (window.AudioContext || window.webkitAudioContext)(); const dst = ac.createMediaStreamDestination(); sounds.forEach(s => ac.createMediaStreamSource(s).connect(dst)); tracks.push(...dst.stream.getAudioTracks()); }
      if (!tracks.length) { clean(); st('trSt', mode === 'audio' ? 'No sound to record: tick "Share audio" when you pick what to share, or turn the microphone on.' : 'Nothing to record.'); return; }
      const audioOnly = mode === 'audio';
      const mime = audioOnly ? recMime(['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']) : recMime(['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']);
      const chunks = [];
      try { rec = new MediaRecorder(new MediaStream(tracks), mime ? { mimeType: mime, videoBitsPerSecond: 12e6 } : {}); } catch (e) { clean(); st('trSt', 'This browser can\'t record this.'); return; }
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        clean(); const type = rec.mimeType || mime || 'video/webm'; const ext = /mp4/.test(type) ? (audioOnly ? 'm4a' : 'mp4') : 'webm';
        save(new Blob(chunks, { type }), 'UltraNautic_' + stamp() + '.' + ext); rec = null;
        $('trGo').textContent = 'Start recording'; $('trPause').style.display = 'none'; $('trPause').textContent = 'Pause'; st('trSt', 'Saved to your Downloads.');
      };
      scr.getVideoTracks().forEach(t => t.onended = stop);
      rec.start(1000); t0 = Date.now(); paused = 0;
      $('trGo').textContent = 'Stop and save'; $('trPause').style.display = '';
      timer = setInterval(() => { if (!rec || rec.state !== 'recording') return; const s = Math.floor((Date.now() - t0 - paused) / 1000); st('trSt', 'Recording ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); }, 250);
    };
  }

  // ---------- Voice recorder ----------
  function voice() {
    view('Voice recorder', '<div class="bar">' + seg('tvNoise', [['1', 'Noise removal on'], ['0', 'Noise removal off']], '1') + '</div>'
      + '<div class="bar"><button class="pri" id="tvGo">Start recording</button><button id="tvPause" style="display:none">Pause</button><span id="tvSt" class="tdim"></span></div><div id="tvOut"></div>');
    segWire('tvNoise');
    let rec = null, s = null, timer = 0, t0 = 0, paused = 0, pauseAt = 0;
    const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); if (s) s.getTracks().forEach(t => t.stop()); clearInterval(timer); };
    stopAll = stop;
    $('tvPause').onclick = () => { if (!rec) return; if (rec.state === 'recording') { rec.pause(); pauseAt = Date.now(); $('tvPause').textContent = 'Go on'; } else { rec.resume(); paused += Date.now() - pauseAt; $('tvPause').textContent = 'Pause'; } };
    $('tvGo').onclick = async () => {
      if (rec) { stop(); return; }
      const n = segVal('tvNoise') === '1';
      try { s = await md.getUserMedia({ audio: { noiseSuppression: n, echoCancellation: n, autoGainControl: true } }); } catch (e) { st('tvSt', 'The microphone was not allowed.'); return; }
      const mime = recMime(['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']), chunks = [];
      rec = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 192000 } : {});
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        s.getTracks().forEach(t => t.stop()); clearInterval(timer);
        const type = rec.mimeType || mime || 'audio/webm', blob = new Blob(chunks, { type }), name = 'Voice_' + stamp() + '.' + (/mp4/.test(type) ? 'm4a' : 'webm');
        const url = URL.createObjectURL(blob);
        $('tvOut').innerHTML = '<div class="bar"><audio controls src="' + url + '"></audio><button class="pri" id="tvSave">Save</button></div>';
        $('tvSave').onclick = () => save(blob, name);
        rec = null; $('tvGo').textContent = 'Start recording'; $('tvPause').style.display = 'none'; $('tvPause').textContent = 'Pause'; st('tvSt', '');
      };
      rec.start(1000); t0 = Date.now(); paused = 0; $('tvGo').textContent = 'Stop'; $('tvPause').style.display = '';
      timer = setInterval(() => { if (!rec || rec.state !== 'recording') return; const x = Math.floor((Date.now() - t0 - paused) / 1000); st('tvSt', 'Recording ' + Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0')); }, 250);
    };
  }

  // ---------- Video to sound (WAV) ----------
  function wav(buf) {
    const ch = Math.min(2, buf.numberOfChannels), rate = buf.sampleRate, len = buf.length, out = new DataView(new ArrayBuffer(44 + len * ch * 2));
    const w = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); out.setUint32(4, 36 + len * ch * 2, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
    out.setUint32(24, rate, true); out.setUint32(28, rate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, len * ch * 2, true);
    const d = []; for (let c = 0; c < ch; c++) d.push(buf.getChannelData(c));
    let o = 44; for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, d[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([out], { type: 'audio/wav' });
  }
  function sound() {
    view('Video to sound', '<div class="bar"><button class="pri" id="tsPick">Pick a video</button><span id="tsSt" class="tdim"></span></div><div id="tsOut"></div>');
    $('tsPick').onclick = async () => {
      const [f] = await pickFile('video/*,audio/*'); if (!f) return;
      st('tsSt', 'Taking the sound out…'); $('tsOut').innerHTML = '';
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const buf = await ac.decodeAudioData(await f.arrayBuffer()); ac.close().catch(() => { });
        const blob = wav(buf), name = f.name.replace(/\.[^.]+$/, '') + '.wav';
        $('tsOut').innerHTML = '<div class="bar"><audio controls src="' + URL.createObjectURL(blob) + '"></audio><button class="pri" id="tsSave">Save WAV</button></div>';
        $('tsSave').onclick = () => save(blob, name); st('tsSt', '');
      } catch (e) { st('tsSt', 'This video has no sound, or this browser can\'t read it.'); }
    };
  }

  // ---------- Video to pictures ----------
  function frames() {
    view('Video to pictures', '<div class="bar"><button class="pri" id="tfPick">Pick a video</button></div><div id="tfBox" style="display:none"><video id="tfV" playsinline muted style="display:block;max-width:100%;max-height:60vh;margin-top:14px;background:#000"></video>'
      + '<input type="range" id="tfPos" min="0" max="1000" value="0" style="width:100%;margin-top:10px"><div class="bar"><span id="tfT" class="tdim">0:00.0</span><button id="tfPrev">Back a frame</button><button id="tfNext">Next frame</button>' + seg('tfFmt', [['png', 'PNG'], ['jpg', 'JPG']], 'png') + '<button class="pri" id="tfSave">Save this picture</button></div></div>');
    segWire('tfFmt');
    const v = $('tfV'); let name = 'video';
    const show = () => { const t = v.currentTime; st('tfT', Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0')); if (v.duration) $('tfPos').value = Math.round(t / v.duration * 1000); };
    v.onseeked = show; v.onloadeddata = show;
    $('tfPick').onclick = async () => { const [f] = await pickFile('video/*'); if (!f) return; name = f.name.replace(/\.[^.]+$/, ''); v.src = URL.createObjectURL(f); $('tfBox').style.display = ''; };
    $('tfPos').oninput = () => { if (v.duration) v.currentTime = $('tfPos').value / 1000 * v.duration; };
    $('tfPrev').onclick = () => { v.currentTime = Math.max(0, v.currentTime - 1 / 30); };
    $('tfNext').onclick = () => { v.currentTime = Math.min(v.duration || 0, v.currentTime + 1 / 30); };
    $('tfSave').onclick = () => {
      if (!v.videoWidth) return;
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
      const jpg = segVal('tfFmt') === 'jpg';
      c.toBlob(b => save(b, name + '_' + v.currentTime.toFixed(2).replace('.', '_') + (jpg ? '.jpg' : '.png')), jpg ? 'image/jpeg' : 'image/png', 0.95);
    };
  }

  // ---------- Image converter ----------
  function image() {
    view('Image converter', '<div class="bar"><button class="pri" id="tiPick">Pick a picture</button><span id="tiSt" class="tdim"></span></div><div id="tiBox" style="display:none">'
      + '<canvas id="tiC" style="display:block;max-width:100%;max-height:50vh;margin-top:14px;background:repeating-conic-gradient(#888 0 25%,#bbb 0 50%) 0 0/16px 16px"></canvas>'
      + '<div class="bar"><button id="tiL">Turn left</button><button id="tiR">Turn right</button><button id="tiF">Flip</button></div>'
      + '<div class="bar"><label class="tdim">Width <input id="tiW" type="number" min="1" max="16000" style="width:100px"></label><label class="tdim">Height <input id="tiH" type="number" min="1" max="16000" style="width:100px"></label></div>'
      + '<div class="bar">' + seg('tiFmt', [['png', 'PNG'], ['jpg', 'JPG'], ['webp', 'WEBP']], 'png') + '<button class="pri" id="tiSave">Save</button></div></div>');
    segWire('tiFmt');
    let im = null, rot = 0, flip = false, name = 'picture';
    const draw = () => {
      const c = $('tiC'), side = rot % 180 !== 0, w = +$('tiW').value || 1, h = +$('tiH').value || 1;
      c.width = w; c.height = h; const g = c.getContext('2d'); g.save(); g.translate(w / 2, h / 2); g.rotate(rot * Math.PI / 180); if (flip) g.scale(-1, 1);
      const dw = side ? h : w, dh = side ? w : h; g.imageSmoothingQuality = 'high'; g.drawImage(im, -dw / 2, -dh / 2, dw, dh); g.restore();
    };
    const sizeFromImg = () => { const side = rot % 180 !== 0; $('tiW').value = side ? im.naturalHeight : im.naturalWidth; $('tiH').value = side ? im.naturalWidth : im.naturalHeight; draw(); };
    $('tiPick').onclick = async () => { const [f] = await pickFile('image/*'); if (!f) return; try { im = await loadImg(f); } catch (e) { st('tiSt', 'This picture can\'t be opened.'); return; } st('tiSt', ''); name = f.name.replace(/\.[^.]+$/, ''); rot = 0; flip = false; $('tiBox').style.display = ''; sizeFromImg(); };
    $('tiL').onclick = () => { rot = (rot + 270) % 360; sizeFromImg(); };
    $('tiR').onclick = () => { rot = (rot + 90) % 360; sizeFromImg(); };
    $('tiF').onclick = () => { flip = !flip; draw(); };
    // keep the shape when one side changes
    $('tiW').oninput = () => { const side = rot % 180 !== 0, r = side ? im.naturalWidth / im.naturalHeight : im.naturalHeight / im.naturalWidth; $('tiH').value = Math.max(1, Math.round($('tiW').value * r)); draw(); };
    $('tiH').oninput = () => { const side = rot % 180 !== 0, r = side ? im.naturalHeight / im.naturalWidth : im.naturalWidth / im.naturalHeight; $('tiW').value = Math.max(1, Math.round($('tiH').value * r)); draw(); };
    $('tiSave').onclick = () => {
      const fmt = segVal('tiFmt'), c = $('tiC');
      let src = c;
      if (fmt === 'jpg') { src = document.createElement('canvas'); src.width = c.width; src.height = c.height; const g = src.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); }
      src.toBlob(b => { if (!b) { st('tiSt', 'This browser can\'t make ' + fmt.toUpperCase() + ' pictures.'); return; } save(b, name + '.' + fmt); }, fmt === 'jpg' ? 'image/jpeg' : 'image/' + fmt, 0.92);
    };
  }

  // ---------- Pictures to PDF ----------
  function pdfFrom(pages) {
    // pages: [{jpg: Uint8Array, w, h}] -> a PDF with one picture per page, page sized to the picture (fit in A4 width)
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; put(n + ' 0 obj\n'); body(); put('\nendobj\n'); };
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const n = pages.length, kids = [];
    for (let i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => put('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>'));
    pages.forEach((p, i) => {
      const pg = 3 + i * 3, img = pg + 1, cs = pg + 2, pw = 595, ph = Math.round(595 * p.h / p.w);
      obj(pg, () => put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /I' + i + ' ' + img + ' 0 R >> >> /Contents ' + cs + ' 0 R >>'));
      obj(img, () => { put('<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n'); put(p.jpg); put('\nendstream'); });
      const c = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /I' + i + ' Do Q';
      obj(cs, () => put('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream'));
    });
    const xref = len, total = 3 + n * 3;
    let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    put(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function pdf() {
    view('Pictures to PDF', '<div class="bar"><button class="pri" id="tpPick">Add pictures</button><button id="tpClear">Clear</button><span id="tpSt" class="tdim"></span></div><div id="tpList" class="chips"></div><div class="bar"><button class="pri" id="tpSave" disabled>Save PDF</button></div>');
    const list = [];
    const render = () => {
      $('tpList').innerHTML = list.map((f, i) => '<span class="chip" style="display:inline-flex;gap:8px;align-items:center;border:1px solid var(--line)">' + (i + 1) + '. ' + esc(f.name) + '<button data-up="' + i + '" style="min-height:28px;padding:2px 8px">Up</button><button data-rm="' + i + '" style="min-height:28px;padding:2px 8px">Remove</button></span>').join('');
      $('tpSave').disabled = !list.length; st('tpSt', list.length ? list.length + ' picture' + (list.length > 1 ? 's' : '') : '');
    };
    $('tpList').onclick = e => { const u = e.target.closest('[data-up]'), r = e.target.closest('[data-rm]'); if (u) { const i = +u.dataset.up; if (i > 0) list.splice(i - 1, 0, list.splice(i, 1)[0]); } if (r) list.splice(+r.dataset.rm, 1); render(); };
    $('tpPick').onclick = async () => { list.push(...await pickFile('image/*', true)); render(); };
    $('tpClear').onclick = () => { list.length = 0; render(); };
    $('tpSave').onclick = async () => {
      st('tpSt', 'Making the PDF…'); const pages = [];
      for (const f of list) {
        let im; try { im = await loadImg(f); } catch (e) { continue; }
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0);
        const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); pages.push({ jpg: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height });
      }
      if (!pages.length) { st('tpSt', 'None of these pictures could be opened.'); return; }
      save(pdfFrom(pages), 'Pictures_' + stamp() + '.pdf'); render();
    };
  }

  // ---------- Colour picker ----------
  function color() {
    view('Colour picker', '<div class="bar"><button class="pri" id="tcPick">Pick a picture</button><span class="tdim">Then tap any spot in it.</span></div>'
      + '<canvas id="tcC" style="display:none;max-width:100%;max-height:60vh;margin-top:14px;cursor:crosshair;touch-action:none"></canvas>'
      + '<div class="bar" id="tcOut" style="display:none"><span id="tcSw" style="width:44px;height:44px;border:1px solid var(--line)"></span><b id="tcHex" style="font-size:18px"></b><span id="tcRgb" class="tdim"></span><button id="tcCopy">Copy</button></div>');
    const c = $('tcC'), g = c.getContext('2d', { willReadFrequently: true });
    $('tcPick').onclick = async () => { const [f] = await pickFile('image/*'); if (!f) return; const im = await loadImg(f).catch(() => null); if (!im) return; c.width = im.naturalWidth; c.height = im.naturalHeight; g.drawImage(im, 0, 0); c.style.display = 'block'; };
    const pick = e => {
      const r = c.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * c.width), y = Math.floor((e.clientY - r.top) / r.height * c.height);
      if (x < 0 || y < 0 || x >= c.width || y >= c.height) return;
      const d = g.getImageData(x, y, 1, 1).data, hex = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      $('tcOut').style.display = ''; $('tcSw').style.background = hex; st('tcHex', hex); st('tcRgb', 'RGB ' + d[0] + ', ' + d[1] + ', ' + d[2]);
    };
    c.onpointerdown = e => { pick(e); c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (e.buttons) pick(e); };
    $('tcCopy').onclick = () => { const t = $('tcHex').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => st('tcCopy', 'Copied'), () => { }); setTimeout(() => st('tcCopy', 'Copy'), 1500); };
  }


  // ---------- QR code maker (everywhere) ----------
  function qr() {
    view('QR code maker', '<div class="bar">' + seg('tqKind', [['0', 'Text or link'], ['1', 'Wi-Fi']], '0') + '</div>'
      + '<div id="tqText"><textarea id="tqT" rows="3" placeholder="Type text or paste a link" class="tin" style="width:100%;margin-top:12px"></textarea></div>'
      + '<div id="tqWifi" style="display:none"><div class="bar"><input id="tqN" class="tin" placeholder="Wi-Fi name"><input id="tqP" class="tin" placeholder="Password"></div><div class="bar">' + seg('tqSec', [['WPA', 'WPA/WPA2/WPA3'], ['WEP', 'WEP'], ['nopass', 'None']], 'WPA') + '</div></div>'
      + '<p class="tlab">Damage it can survive</p><div class="bar" style="margin-top:6px">' + seg('tqE', [['0', 'Low 7%'], ['1', 'Medium 15%'], ['2', 'High 25%'], ['3', 'Highest 30%']], '1') + '</div>'
      + '<p class="tlab">Colours</p><div class="bar" style="margin-top:6px">' + seg('tqC', [['0', 'Black on white'], ['1', 'White on black'], ['2', 'Navy on white'], ['3', 'Green on white']], '0') + '</div>'
      + '<p class="tlab">Picture size</p><div class="bar" style="margin-top:6px">' + seg('tqS', [['512', '512 px'], ['1024', '1024 px'], ['2048', '2048 px']], '1024') + '</div>'
      + '<canvas id="tqCv" width="512" height="512" style="display:block;width:min(260px,70vw);height:auto;margin-top:14px;image-rendering:pixelated"></canvas><p id="tqSt" class="tdim"></p>'
      + '<div class="bar"><button class="pri" id="tqSave">Save picture</button></div>');
    const COL = [['#000000', '#ffffff'], ['#ffffff', '#000000'], ['#071a33', '#ffffff'], ['#0b6b5d', '#ffffff']];
    const wesc = s => s.replace(/([\\;,:"])/g, '\\$1');
    const content = () => {
      if (segVal('tqKind') === '0') return $('tqT').value;
      const n = $('tqN').value; if (!n) return '';
      const t = segVal('tqSec'); return 'WIFI:T:' + t + ';S:' + wesc(n) + ';' + (t === 'nopass' ? '' : 'P:' + wesc($('tqP').value) + ';') + ';';
    };
    const draw = (c, px) => {
      const t = content(); if (!t) return 0;
      const q = HubQr.make(t, +segVal('tqE')); if (!q) return -1;
      const n = q.size + 8, cell = Math.max(1, Math.floor(px / n)), side = cell * n, col = COL[+segVal('tqC')];
      c.width = side; c.height = side; const g = c.getContext('2d');
      g.fillStyle = col[1]; g.fillRect(0, 0, side, side); g.fillStyle = col[0];
      for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark[y][x]) g.fillRect((x + 4) * cell, (y + 4) * cell, cell, cell);
      return 1;
    };
    const redraw = () => { const r = draw($('tqCv'), 512); $('tqCv').style.visibility = r === 1 ? '' : 'hidden'; st('tqSt', r === -1 ? 'Too long for a QR code. Use less text or less damage protection.' : ''); };
    segWire('tqKind', v => { $('tqText').style.display = v === '0' ? '' : 'none'; $('tqWifi').style.display = v === '1' ? '' : 'none'; redraw(); });
    ['tqSec', 'tqE', 'tqC'].forEach(i => segWire(i, redraw)); segWire('tqS');
    ['tqT', 'tqN', 'tqP'].forEach(i => $(i).oninput = redraw);
    redraw();
    $('tqSave').onclick = () => {
      const c = document.createElement('canvas'), r = draw(c, +segVal('tqS'));
      if (r !== 1) { st('tqSt', r === 0 ? 'Type something first.' : 'Too long for a QR code.'); return; }
      const px = +segVal('tqS'); let out = c;
      if (c.width !== px) { out = document.createElement('canvas'); out.width = out.height = px; const g = out.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, px, px); }
      out.toBlob(b => save(b, 'QR_' + stamp() + '.png'), 'image/png');
    };
  }

  // ---------- the app's native parts ----------
  const jobs = {};   // job id -> { prog(f), done(ok, msg) }
  let pickCb = null; // waiting for the app's file picker
  const newJob = (prog, done) => { const id = 'j' + Date.now() + Math.random().toString(36).slice(2, 6); jobs[id] = { prog, done }; return id; };
  const fmtT = ms => { const s = Math.max(0, ms / 1000); return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
  const fmtSize = b => b >= 1 << 30 ? (b / 1073741824).toFixed(1) + ' GB' : b >= 1 << 20 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  function appPick(accept, cb) { pickCb = cb; A.toolPick(accept, false); }
  // a progress bar with a Stop button, for jobs the app does
  function progressHtml(p) { return '<div id="' + p + 'Prog" style="display:none;margin-top:14px"><div style="height:10px;border:1px solid var(--line)"><div id="' + p + 'Bar" style="height:100%;width:0;background:var(--acc)"></div></div><div class="bar"><span id="' + p + 'Pct" class="tdim"></span><button id="' + p + 'Stop">Stop</button></div></div><p id="' + p + 'Msg" class="tdim"></p>'; }
  function runJob(p, goId, start) {
    $(p + 'Msg').textContent = ''; $(p + 'Prog').style.display = ''; $(p + 'Bar').style.width = '0'; st(p + 'Pct', 'Working…'); $(goId).disabled = true;
    const id = newJob(f => { if ($(p + 'Bar')) { $(p + 'Bar').style.width = Math.round(f * 100) + '%'; st(p + 'Pct', Math.round(f * 100) + '%'); } },
      (ok, msg) => { if (!$(p + 'Prog')) return; $(p + 'Prog').style.display = 'none'; $(goId).disabled = false; st(p + 'Msg', msg); stopAll = null; });
    $(p + 'Stop').onclick = () => A.toolCancel(id);
    stopAll = () => A.toolCancel(id);
    start(id);
  }
  // a picked video with a start and end to pick
  function rangeHtml(p) {
    return '<div id="' + p + 'Box" style="display:none"><p id="' + p + 'Name" class="tdim" style="margin-top:12px"></p><video id="' + p + 'V" playsinline controls style="display:block;max-width:100%;max-height:45vh;margin-top:10px;background:#000"></video>'
      + '<div class="bar"><button id="' + p + 'SetA">Start here</button><span id="' + p + 'A" class="tdim">0:00.0</span><button id="' + p + 'SetB">End here</button><span id="' + p + 'B" class="tdim"></span></div></div>';
  }
  function rangeWire(p, file) {
    const v = $(p + 'V'), r = { a: 0, b: file.dur || 0 };
    $(p + 'Box').style.display = ''; st(p + 'Name', file.name + (file.size > 0 ? ' (' + fmtSize(file.size) + ')' : ''));
    v.src = '/__app/pick/' + file.t;
    v.onloadedmetadata = () => { if (!r.b && isFinite(v.duration)) r.b = Math.round(v.duration * 1000); show(); };
    const show = () => { st(p + 'A', fmtT(r.a)); st(p + 'B', fmtT(r.b)); };
    $(p + 'SetA').onclick = () => { r.a = Math.round(v.currentTime * 1000); if (r.b <= r.a) r.b = Math.min(file.dur || r.a + 5000, r.a + 5000); show(); };
    $(p + 'SetB').onclick = () => { r.b = Math.round(v.currentTime * 1000); if (r.b <= r.a) r.a = Math.max(0, r.b - 1000); show(); };
    show(); return r;
  }

  function natGif() {
    view('Video to GIF', '<div class="bar"><button class="pri" id="tgPick">Pick a video</button></div>' + rangeHtml('tg')
      + '<p class="tlab">Width</p><div class="bar" style="margin-top:6px">' + seg('tgW', [['240', '240 px'], ['320', '320 px'], ['480', '480 px'], ['640', '640 px']], '480') + '</div>'
      + '<p class="tlab">Smoothness (frames per second)</p><div class="bar" style="margin-top:6px">' + seg('tgF', [['5', '5'], ['10', '10'], ['15', '15'], ['20', '20'], ['25', '25']], '15') + '</div>'
      + '<p class="tlab">Speed</p><div class="bar" style="margin-top:6px">' + seg('tgS', [['0.5', '0.5x'], ['1', '1x'], ['1.5', '1.5x'], ['2', '2x']], '1') + '</div>'
      + '<p class="tlab">Colours</p><div class="bar" style="margin-top:6px">' + seg('tgC', [['32', '32'], ['64', '64'], ['128', '128'], ['256', '256']], '256') + '</div>'
      + '<p class="tlab">Dithering (smoother shading, bigger file)</p><div class="bar" style="margin-top:6px">' + seg('tgD', [['0', 'Off'], ['1', 'On']], '1') + '</div>'
      + '<p class="tlab">Play</p><div class="bar" style="margin-top:6px">' + seg('tgL', [['0', 'Forever'], ['-1', 'Once'], ['2', '3 times']], '0') + '</div>'
      + '<div class="bar"><button class="pri" id="tgGo" disabled>Make GIF</button></div>' + progressHtml('tg'));
    ['tgW', 'tgF', 'tgS', 'tgC', 'tgD', 'tgL'].forEach(i => segWire(i));
    let file = null, r = null;
    $('tgPick').onclick = () => appPick('video/*', fs => { if (!fs[0]) return; file = fs[0]; r = rangeWire('tg', file); if (!file.dur || file.dur > 5000) r.b = Math.min(file.dur || 5000, 5000); st('tgB', fmtT(r.b)); $('tgGo').disabled = false; });
    $('tgGo').onclick = () => runJob('tg', 'tgGo', id => A.toolGif(id, file.t, r.a, r.b, +segVal('tgW'), +segVal('tgF'), +segVal('tgS'), +segVal('tgC'), segVal('tgD') === '1', +segVal('tgL')));
  }
  function natSound() {
    view('Video to sound', '<div class="bar"><button class="pri" id="tnPick">Pick a video</button></div>' + rangeHtml('tn')
      + '<p class="tlab">Save as</p><div class="bar" style="margin-top:6px">' + seg('tnF', [['m4a', 'M4A (small)'], ['wav', 'WAV (exact)']], 'm4a') + '</div>'
      + '<div class="bar"><button class="pri" id="tnGo" disabled>Take out the sound</button></div>' + progressHtml('tn'));
    segWire('tnF');
    let file = null, r = null;
    $('tnPick').onclick = () => appPick('video/*', fs => { if (!fs[0]) return; file = fs[0]; r = rangeWire('tn', file); $('tnGo').disabled = false; });
    $('tnGo').onclick = () => runJob('tn', 'tnGo', id => A.toolSound(id, file.t, r.a, r.b || 0, segVal('tnF') === 'wav'));
  }
  function natCompress() {
    view('Compress video', '<div class="bar"><button class="pri" id="tkPick">Pick a video</button><span id="tkName" class="tdim"></span></div>'
      + '<p class="tlab">Size</p><div class="bar" style="margin-top:6px">' + seg('tkS', [['0', 'Same'], ['1', '1080p'], ['2', '720p'], ['3', '480p']], '2') + '</div>'
      + '<p class="tlab">Sharpness</p><div class="bar" style="margin-top:6px">' + seg('tkQ', [['0', 'High'], ['1', 'Normal'], ['2', 'Smallest file']], '1') + '</div>'
      + '<p class="tlab">Frames per second</p><div class="bar" style="margin-top:6px">' + seg('tkF', [['0', 'Same'], ['1', '30'], ['2', '24']], '0') + '</div>'
      + '<p class="tlab">Sound</p><div class="bar" style="margin-top:6px">' + seg('tkA', [['1', 'Keep'], ['0', 'Remove']], '1') + '</div>'
      + '<div class="bar"><button class="pri" id="tkGo" disabled>Compress</button></div>' + progressHtml('tk'));
    ['tkS', 'tkQ', 'tkF', 'tkA'].forEach(i => segWire(i));
    let file = null;
    $('tkPick').onclick = () => appPick('video/*', fs => { if (!fs[0]) return; file = fs[0]; st('tkName', file.name + (file.size > 0 ? ' (' + fmtSize(file.size) + ')' : '')); $('tkGo').disabled = false; });
    $('tkGo').onclick = () => runJob('tk', 'tkGo', id => A.toolCompress(id, file.t, +segVal('tkS'), +segVal('tkF'), +segVal('tkQ'), segVal('tkA') === '1'));
  }

  // the screen recorder: settings here, recording by the app (Android's own screen capture)
  function natRecorder() {
    let P = {}; try { P = JSON.parse(A.recPrefs() || '{}'); } catch (e) { }
    const sg = (id, key, opts) => seg(id, opts, String(P[key] === true ? 1 : P[key] === false ? 0 : P[key]));
    const row = (label, html) => '<p class="tlab">' + label + '</p><div class="bar" style="margin-top:6px">' + html + '</div>';
    const onoff = [['1', 'On'], ['0', 'Off']];
    view('Screen recorder', '<div class="bar" style="margin-top:12px"><button class="pri" id="trGo" style="min-width:180px">Start recording</button><span id="trSt" class="tdim"></span></div><div id="trAsk"></div>'
      + row('What to record', sg('trMode', 'mode', [['both', 'Video and sound'], ['video', 'Video only'], ['audio', 'Sound only'], ['shots', 'Screenshots']]))
      + row('Microphone (your voice mixed in)', sg('trMic', 'mic', onoff))
      + '<h3 class="tsec">Recording</h3>'
      + row('Countdown before it starts', sg('trCd', 'countdown', [['0', 'Off'], ['1', '3 s'], ['2', '5 s'], ['3', '10 s']]))
      + row('Stop by itself after', sg('trAs', 'autoStop', [['0', 'Off'], ['1', '30 s'], ['2', '1 min'], ['3', '5 min'], ['4', '10 min'], ['5', '30 min']]))
      + '<h3 class="tsec">Video quality</h3>'
      + row('Size', sg('trRes', 'res', [['0', '1080p'], ['1', '720p'], ['2', '480p']]))
      + row('Frames per second', sg('trFps', 'fps', [['0', '60'], ['1', '30'], ['2', '24']]))
      + row('Sharpness (bigger files look better)', sg('trQ', 'quality', [['0', 'High'], ['1', 'Normal'], ['2', 'Small file']]))
      + row('Leave out the top bar (time, battery)', sg('trCt', 'cropTop', onoff))
      + row('Leave out the navigation bar', sg('trCn', 'cropNav', onoff))
      + '<h3 class="tsec">Stopping</h3><p class="tdim">Nothing floats over the screen. Give the phone two quick shakes to stop and save, even inside a game. In Screenshots mode a shake takes a screenshot instead. Stop in the notification works too; then the last 2 seconds are cut.</p>'
      + row('Shake the phone to stop and save', sg('trSh', 'shake', onoff))
      + row('How hard to shake', sg('trShH', 'shakeHard', [['0', 'Light'], ['1', 'Normal'], ['2', 'Hard']]))
      + '<p class="tdim" style="margin-top:12px">Extra buttons in the notification:</p>'
      + row('Screenshot button', sg('trSb', 'shotBtn', onoff))
      + row('Screenshots per tap', sg('trBu', 'burst', [['0', '1'], ['1', '3'], ['2', '5'], ['3', '10']]))
      + row('Time between them', sg('trBg', 'burstGap', [['0', '0.5 s'], ['1', '1 s'], ['2', '2 s']]))
      + row('Pen button (draw on the screen)', sg('trPen', 'penBtn', onoff))
      + '<h3 class="tsec">Face cam</h3><p class="tdim">Your front camera in a small bubble you can drag. It shows in the video.</p>'
      + row('Face cam', sg('trFc', 'faceCam', onoff))
      + row('Size', sg('trFs', 'camSize', [['0', 'Small'], ['1', 'Medium'], ['2', 'Big']]))
      + row('Shape', sg('trFh', 'camShape', [['0', 'Round'], ['1', 'Square']]))
      + '<h3 class="tsec">Show taps</h3><p class="tdim">Android can draw a dot wherever you touch, and it shows in recordings. Turn on "Show taps" in Developer options. If you don\'t see Developer options: Settings, About phone, tap "Build number" (on Xiaomi: "OS version") 7 times.</p><div class="bar"><button id="trDev">Open Developer options</button></div>');
    const KEYS = { trMode: 'mode', trMic: 'mic', trCd: 'countdown', trAs: 'autoStop', trRes: 'res', trFps: 'fps', trQ: 'quality', trCt: 'cropTop', trCn: 'cropNav', trSh: 'shake', trShH: 'shakeHard', trSb: 'shotBtn', trBu: 'burst', trBg: 'burstGap', trPen: 'penBtn', trFc: 'faceCam', trFs: 'camSize', trFh: 'camShape' };
    Object.keys(KEYS).forEach(id => segWire(id, v => A.recSet(KEYS[id], v)));
    $('trDev').onclick = () => A.recOpenDevOptions();
    const paint = () => {
      let s = {}; try { s = JSON.parse(A.recState() || '{}'); } catch (e) { }
      if (!$('trGo')) return;
      $('trGo').textContent = s.running ? 'Stop and save' : 'Start recording';
      st('trSt', s.running ? (s.shots ? 'Taking screenshots. Shake the phone or tap Screenshot in the notification.' : 'Recording. Shake the phone or tap Stop in the notification.') : s.last ? 'Saved to ' + s.last + '. It\'s in the Gallery tab.' : '');
      $('trGo').dataset.on = s.running ? '1' : '';
    };
    $('trGo').onclick = () => { $('trAsk').innerHTML = ''; if ($('trGo').dataset.on) A.recStop(); else A.recStart(); setTimeout(paint, 400); };
    paint(); pollT = setInterval(paint, 1000);
  }
  function recAsk(kind) {
    const box = $('trAsk'); if (!box) return;
    const T = {
      mic: ['Sound needs the microphone. Pick Video only to record without sound, or allow the microphone in the app\'s settings.', ''],
      overlay: ['The countdown, pen and face cam show over other apps. Allow "Display over other apps" for UltraNautic Hub, then come back and tap Start recording.', 'Allow'],
      xiaomi: ['On Xiaomi phones the pen and face cam also need "Display pop-up windows while running in the background". Tap Open settings, turn it on in Other permissions, then come back and tap Start recording.', 'Open settings']
    }[kind];
    if (!T) return;
    box.innerHTML = '<div class="app" style="margin-top:12px"><p>' + T[0] + '</p>' + (T[1] ? '<div class="row"><button class="pri" id="trAskGo">' + T[1] + '</button></div>' : '') + '</div>';
    if ($('trAskGo')) $('trAskGo').onclick = () => { box.innerHTML = ''; if (kind === 'overlay') A.recOpenOverlay(); else A.recOpenXiaomi(); };
  }

  // the Gallery: recordings, sound and pictures the tools saved (Movies, Music and Pictures / UltraNautic)
  function natGallery() {
    view('Gallery', '<div id="tlList" class="tgal"></div><div id="tlOne" style="display:none"></div>');
    const list = () => {
      let items = []; try { items = JSON.parse(A.galleryList() || '[]'); } catch (e) { }
      if (!$('tlList')) return;
      $('tlOne').style.display = 'none'; $('tlList').style.display = '';
      $('tlList').innerHTML = items.length ? items.map(it => '<button class="tgi" data-k="' + it.k + '" data-id="' + esc(it.id) + '" data-name="' + esc(it.name) + '" data-dur="' + it.dur + '">'
        + (it.k === 'a' ? '<span class="tgt tga">Sound</span>' : '<img class="tgt" loading="lazy" src="/__app/thumb/' + it.k + '/' + encodeURIComponent(it.id) + '" alt="">')
        + '<span class="tgn"><b>' + esc(it.name) + '</b><span class="tdim">' + (it.k === 'i' ? 'Picture' : fmtT(it.dur).replace(/\.\d$/, '')) + ' · ' + fmtSize(it.size) + ' · ' + new Date(it.date * 1000).toLocaleDateString() + '</span></span></button>').join('')
        : '<p class="tdim">Your screen recordings, sound recordings and pictures show here.</p>';
    };
    $('tlList').onclick = e => { const b = e.target.closest('.tgi'); if (b) one(b.dataset.k, b.dataset.id, b.dataset.name, +b.dataset.dur); };
    function one(k, id, name, dur) {
      $('tlList').style.display = 'none'; const o = $('tlOne'); o.style.display = '';
      const src = '/__app/media/' + k + '/' + encodeURIComponent(id);
      o.innerHTML = '<div class="bar" style="margin-top:12px"><button id="tlBack">All recordings</button><b>' + esc(name) + '</b></div>'
        + (k === 'i' ? '<img src="' + src + '" style="display:block;max-width:100%;max-height:60vh;margin-top:12px">' : k === 'a' ? '<audio id="tlM" controls src="' + src + '" style="width:100%;margin-top:12px"></audio>' : '<video id="tlM" controls playsinline src="' + src + '" style="display:block;max-width:100%;max-height:55vh;margin-top:12px;background:#000"></video>')
        + (k === 'i' ? '' : '<h3 class="tsec">Trim</h3><p class="tdim">Play to a spot and set the start and end of a part. The trimmed copy is saved next to the recording.</p><div class="bar"><button id="tlSetA">Start here</button><span id="tlA" class="tdim">0:00.0</span><button id="tlSetB">End here</button><span id="tlB" class="tdim">' + fmtT(dur) + '</span></div><div class="bar"><button class="pri" id="tlKeep">Keep this part</button><button id="tlCut">Cut this part out</button></div>' + progressHtml('tl'))
        + '<div class="bar"><button id="tlShare">Share</button><button id="tlDel">Delete</button></div>';
      $('tlBack').onclick = list;
      $('tlShare').onclick = () => A.mediaShare(k, id);
      $('tlDel').onclick = () => { if ($('tlDel').dataset.sure) { A.mediaDelete(k, id); } else { $('tlDel').dataset.sure = '1'; $('tlDel').textContent = 'Tap again to delete'; setTimeout(() => { if ($('tlDel')) { delete $('tlDel').dataset.sure; $('tlDel').textContent = 'Delete'; } }, 3000); } };
      if (k === 'i') return;
      const m = $('tlM'), r = { a: 0, b: dur };
      m.onloadedmetadata = () => { if (!r.b && isFinite(m.duration)) { r.b = Math.round(m.duration * 1000); st('tlB', fmtT(r.b)); } };
      $('tlSetA').onclick = () => { r.a = Math.round(m.currentTime * 1000); if (r.b <= r.a) r.b = Math.max(r.a + 1000, dur); st('tlA', fmtT(r.a)); st('tlB', fmtT(r.b)); };
      $('tlSetB').onclick = () => { r.b = Math.round(m.currentTime * 1000); if (r.b <= r.a) r.a = Math.max(0, r.b - 1000); st('tlA', fmtT(r.a)); st('tlB', fmtT(r.b)); };
      const trim = keep => { if (r.b - r.a < 200) { st('tlMsg', 'Pick a longer part first.'); return; } runJob('tl', keep ? 'tlKeep' : 'tlCut', jid => A.mediaTrim(jid, k, id, r.a, r.b, keep)); };
      $('tlKeep').onclick = () => trim(true); $('tlCut').onclick = () => trim(false);
    }
    galleryRefresh = list;
    list();
  }
  let galleryRefresh = null;

  // what only the hub's Android app can do
  function appOnly(t) {
    const android = /Android/i.test(navigator.userAgent);
    view(t[1], '<p class="tdim" style="margin-top:8px">' + esc(t[2]) + '</p><p style="margin-top:12px">This tool is in the UltraNautic Hub app for Android.</p>'
      + (android ? '<div class="bar"><button class="pri" id="taGet">Get the hub app</button></div>' : ''));
    if ($('taGet')) $('taGet').onclick = () => { if (window.HubApp && HubApp.download) HubApp.download(); };
  }
  // an older hub app: the tool opens on its own screen until the app updates
  function oldOpen(t) {
    view(t[1], '<p class="tdim" style="margin-top:8px">' + esc(t[2]) + '</p><div class="bar"><button class="pri" id="toOpen">Open</button></div><p class="tdim">Update the hub app to use this tool right here.</p>');
    $('toOpen').onclick = () => { if (A.openTool) A.openTool(t[0]); else A.openTools(t[0] === 'recorder' ? 0 : t[0] === 'gallery' ? 1 : 2); };
  }

  const WEBOPEN = { recorder, voice, sound, frames, image, pdf, color, qr };
  const NATOPEN = { recorder: natRecorder, gallery: natGallery, voice, gif: natGif, sound: natSound, compress: natCompress, frames, image, pdf, color, qr };
  function open(k) {
    const t = TOOLS.find(x => x[0] === k) || TOOLS[0];
    try { localStorage.setItem('hub.tool', t[0]); } catch (e) { }
    document.querySelectorAll('#toolTabs button').forEach(b => b.classList.toggle('on', b.dataset.tool === t[0]));
    if (nat) NATOPEN[t[0]]();
    else if (oldApp && !['frames', 'image', 'pdf', 'color', 'qr', 'voice'].includes(t[0])) oldOpen(t);
    else if (WEB[t[0]] && WEB[t[0]]()) WEBOPEN[t[0]]();
    else appOnly(t);
  }

  function build() {
    if ($('toolsTab')) return;
    const b = document.createElement('button'); b.dataset.tab = 'tools'; b.id = 'toolsTab'; b.textContent = 'Tools';
    $('tabs').insertBefore(b, $('tabs').querySelector('[data-tab="updates"]'));
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-tools';
    p.innerHTML = '<style>#p-tools .tdim{color:var(--dim);margin:0}#p-tools .toolBody{margin-top:4px}#p-tools .toolBody>p{margin:10px 0 0}#p-tools .tlab{margin:14px 0 0;font-weight:600}#p-tools .tsec{margin:22px 0 0;font-size:16px}'
      + '#p-tools input[type=number],#p-tools .tin{font:15px system-ui,sans-serif;background:transparent;color:var(--tx);border:1px solid var(--line);padding:8px;margin-left:6px;box-sizing:border-box}#p-tools textarea.tin{margin-left:0}#p-tools .seg{flex-wrap:wrap}'
      + '#toolTabs{display:flex;overflow-x:auto;border-bottom:1px solid var(--line);margin-top:14px;scrollbar-width:none}#toolTabs::-webkit-scrollbar{display:none}#toolTabs button{flex:none;border:0;border-bottom:3px solid transparent;min-height:42px;padding:8px 14px;color:var(--dim);font-size:14px}#toolTabs button.on{color:var(--tx);border-bottom-color:var(--acc)}'
      + '#toolView{margin-top:16px}.tgal{display:flex;flex-direction:column;gap:8px;margin-top:12px}.tgi{display:flex;gap:12px;align-items:center;justify-content:flex-start;text-align:left;padding:8px;width:100%}.tgt{width:112px;height:63px;object-fit:cover;background:#000;flex:none;display:flex;align-items:center;justify-content:center;color:var(--dim);font-size:13px}.tgn{display:flex;flex-direction:column;gap:2px;min-width:0}.tgn b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}</style>'
      + '<nav id="toolTabs">' + TOOLS.map(t => '<button data-tool="' + t[0] + '">' + t[1] + '</button>').join('') + '</nav><div id="toolView"></div>';
    $('p-help').parentNode.insertBefore(p, $('p-help'));
    $('toolTabs').onclick = e => { const x = e.target.closest('button'); if (x) { open(x.dataset.tool); x.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
    let first = 'recorder'; try { first = localStorage.getItem('hub.tool') || first; } catch (e) { }
    open(first);
    if (A && (nat || oldApp)) {
      // a Tools button in the bottom bar of the app
      const nav = $('bnav');
      if (nav && !$('bnavTools')) { const t = document.createElement('button'); t.id = 'bnavTools'; t.dataset.tab = 'tools'; t.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.5-6.5a4 4 0 0 1-2-5z"/><path d="M3 21l6-6M7 3l4 4-2 2-4-4z"/></svg>Tools'; t.onclick = () => { if (window.goTab) goTab('tools'); }; const inbox = nav.querySelector('[data-tab="inbox"]'); nav.insertBefore(t, inbox ? inbox.nextSibling : null); }
    }
  }
  function check() { build(); }
  build();
  window.HubTools = {
    check, pdfFrom, wav, open,
    onPick: arr => { const cb = pickCb; pickCb = null; if (cb) cb(arr || []); },
    onProg: (id, f) => { const j = jobs[id]; if (j) j.prog(f); },
    onDone: (id, ok, msg) => { const j = jobs[id]; delete jobs[id]; if (j) j.done(ok, msg); },
    onRecAsk: recAsk, onRecState: () => { },
    onGallery: () => { if (galleryRefresh && $('tlList')) galleryRefresh(); }
  };
})();
