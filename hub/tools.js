// Tools tab (for everyone). The tools are part of the hub itself: there is no separate Tools app any more.
// In the UltraNautic Hub Android app every tool opens natively (NauticApp.openTool). In a browser (and the Windows app)
// the tools a browser can do open right here; the rest say they're in the hub's Android app.
(() => {
  const $ = id => document.getElementById(id);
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
  // what a browser can do, with the browser's own words for the tool
  const phone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const md = navigator.mediaDevices || {};
  const WEB = {
    recorder: () => !phone && !!md.getDisplayMedia && !!window.MediaRecorder,
    voice: () => !!md.getUserMedia && !!window.MediaRecorder,
    sound: () => !!(window.AudioContext || window.webkitAudioContext),
    frames: () => true, image: () => true, pdf: () => true, color: () => true
  };
  const WEB_TEXT = {
    recorder: 'Record your screen, a window or a tab as video, with its sound and your microphone.',
    voice: 'Record your voice with noise removal and pause.',
    sound: 'Take the sound out of a video as WAV.'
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

  let stopAll = null; // stops whatever the open tool is recording when you go back
  function back() { if (stopAll) { try { stopAll(); } catch (e) { } stopAll = null; } $('toolView').style.display = 'none'; $('toolView').innerHTML = ''; $('toolList').style.display = ''; }
  function view(title, html) { $('toolList').style.display = 'none'; const v = $('toolView'); v.style.display = ''; v.innerHTML = '<div class="bar" style="margin-top:0"><button id="toolBack">Back</button><h2 style="margin:0;font-size:20px">' + esc(title) + '</h2></div><div class="toolBody">' + html + '</div>'; $('toolBack').onclick = back; }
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

  const OPEN = { recorder, voice, sound, frames, image, pdf, color };

  function build() {
    if ($('toolsTab')) return;
    const b = document.createElement('button'); b.dataset.tab = 'tools'; b.id = 'toolsTab'; b.textContent = 'Tools';
    $('tabs').insertBefore(b, $('tabs').querySelector('[data-tab="updates"]'));
    const p = document.createElement('div'); p.className = 'page'; p.id = 'p-tools';
    const A = window.NauticApp, inApp = !!(A && (A.openTool || A.openTools));
    const android = /Android/i.test(navigator.userAgent);
    const card = (t, btn, note) => '<section class="app"><div class="top"><div><h2>' + t[1] + '</h2></div></div><p>' + t[2] + '</p>' + (note ? '<p class="tdim" style="font-size:13.5px">' + note + '</p>' : '') + (btn ? '<div class="row">' + btn + '</div>' : '') + '</section>';
    let html;
    if (inApp) html = TOOLS.map(t => card(t, '<button class="pri" data-tool="' + t[0] + '">Open</button>')).join('');
    else {
      // tools the browser can do first, then the ones only the hub's Android app has
      const web = TOOLS.filter(t => WEB[t[0]] && WEB[t[0]]()), rest = TOOLS.filter(t => !(WEB[t[0]] && WEB[t[0]]()));
      html = web.map(t => card([t[0], t[1], WEB_TEXT[t[0]] || t[2]], '<button class="pri" data-webtool="' + t[0] + '">Open</button>')).join('')
        + rest.map(t => card(t, android ? '<button data-getapp="1">Get the hub app</button>' : '', 'In the UltraNautic Hub app for Android.')).join('');
    }
    p.innerHTML = '<style>#p-tools .tdim{color:var(--dim);margin:0}#p-tools .toolBody{margin-top:8px}#p-tools .toolBody>p{margin:10px 0 0}#p-tools input[type=number]{font:15px system-ui,sans-serif;background:transparent;color:var(--tx);border:1px solid var(--line);padding:8px;margin-left:6px}</style>'
      + '<div id="toolList" class="apps toolList">' + html + '</div><div id="toolView" style="display:none;margin-top:18px"></div>';
    $('p-help').parentNode.insertBefore(p, $('p-help'));
    document.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('[data-tool],[data-webtool],[data-getapp]'); if (!t) return;
      if (t.dataset.tool) { const k = t.dataset.tool; if (A.openTool) A.openTool(k); else A.openTools(k === 'recorder' ? 0 : k === 'gallery' ? 1 : 2); }
      else if (t.dataset.webtool) OPEN[t.dataset.webtool]();
      else if (window.HubApp && HubApp.download) HubApp.download();
    });
    if (inApp) {
      // a Tools button in the bottom bar
      const nav = $('bnav');
      if (nav && !$('bnavTools')) { const t = document.createElement('button'); t.id = 'bnavTools'; t.dataset.tab = 'tools'; t.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.5-6.5a4 4 0 0 1-2-5z"/><path d="M3 21l6-6M7 3l4 4-2 2-4-4z"/></svg>Tools'; t.onclick = () => { if (window.goTab) goTab('tools'); }; const inbox = nav.querySelector('[data-tab="inbox"]'); nav.insertBefore(t, inbox ? inbox.nextSibling : null); }
    }
  }
  function check() { build(); }
  build();
  window.HubTools = { check, pdfFrom, wav };
})();
