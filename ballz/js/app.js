// Ballz: set up the scene, watch it run.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), TEST = LOCAL && /[?&]test\b/.test(location.search);
  let acct = null; try { acct = JSON.parse(localStorage.getItem('ultranautic.account') || 'null'); } catch (e) { }
  // owner-only until it's released
  if (!LOCAL && !(acct && String(acct.name || '').toLowerCase() === 'outernautica')) { $('setup').classList.add('hidden'); $('gate').classList.remove('hidden'); return; }

  const DEFAULTS = {
    balls: 1, size: 6, sizeMode: 'same', speed: 1.2, bounce: 1.0, ballHits: false, speedUp: 0, grow: 0, popAfter: 0, life: 0, maxSpeed: 5, drag: 0, colorBounce: false, startPos: 'middle', startDir: 'random',
    shape: 'circle', spin: 1.0, spinDir: 'right', spinUp: 0, reverseOnEscape: false, shrink: 0, pulse: 0, move: 0, pegs: 0, pegSize: 3,
    mode: 'escape', gaps: 1, gapSize: 40, spikes: 8, spikeLen: 12, spikeAction: 'pop',
    dup: { escapeOne: true, escapeAll: false, spikeOne: false, spikeAll: false, bounceOne: false, bounceAll: false, popOne: false, touch: false, timer: false }, copies: 2, spawnAt: 'center', timerSec: 3, maxGen: 0, newSmaller: false,
    limit: 500, atLimit: 'explode', explodeForce: 1, slowmo: true, afterEnd: 'results', timeLimit: 0,
    gravity: true, gravityStr: 1.6, gravityDir: 'down', wind: 0,
    colors: 'rainbow', color: '#e5533d', ballStyle: 'plain', wall: 'steel', bg: 'slate', trails: false, showCount: true, tapAdd: false, zoom: 1, hideHud: false,
    sound: 'piano', tune: 'scale', octave: 0, pitch: 'normal', bounceWhich: 'all', volByHit: true, clackSound: 'pingpong', pegSound: 'glock', popSound: 'pop', spikeSound: 'metal', escapeSound: 'whoosh', dupSound: 'off', explodeSound: true,
    volume: 80, musicPick: 'pluck', musicVol: 55,
  };
  const PRESETS = [
    ['Escape ring', {}],
    ['Spike storm', { balls: 3, shape: 'hexagon', mode: 'spikes', spikes: 12, spin: 0.6, gravity: false, dup: { spikeOne: true }, copies: 2, limit: 300, sound: 'marimba', tune: 'random' }],
    ['Double trouble', { shape: 'square', mode: 'closed', spin: 0.4, dup: { bounceAll: true }, copies: 1, limit: 256, sound: 'harp' }],
    ['Spikes + escape', { balls: 2, mode: 'both', spikes: 10, gapSize: 50, dup: { escapeOne: true, spikeOne: true }, copies: 1, limit: 400, tune: 'ode' }],
    ['Shrinking trap', { balls: 4, shape: 'triangle', mode: 'closed', shrink: 2, grow: 1.5, gravity: false, spin: 0.8, dup: {}, limit: 100, sound: 'musicbox', tune: 'twinkle' }],
    ['Zero gravity', { balls: 10, shape: 'octagon', gaps: 3, gapSize: 25, gravity: false, ballHits: true, spin: 0.5, dup: { escapeAll: true }, copies: 2, limit: 800, sound: 'pingpong' }],
    ['Bounce splitter', { balls: 1, mode: 'spikes', spikes: 6, spikeLen: 16, dup: { bounceOne: true }, copies: 1, limit: 300, speed: 1.6, sound: 'marimba', tune: 'canon' }],
    ['Peg garden', { balls: 3, mode: 'escape', gaps: 2, gapSize: 30, pegs: 14, pegSize: 4, spin: 0.4, dup: { escapeOne: true }, copies: 2, limit: 600, sound: 'kalimba', tune: 'perball', wall: 'wood', bg: 'paper' }],
    ['Golden spin-up', { balls: 2, shape: 'pentagon', mode: 'both', spikes: 5, spin: 0.5, spinUp: 40, dup: { escapeOne: true, spikeAll: true }, copies: 2, limit: 700, wall: 'gold', bg: 'night', sound: 'bells', tune: 'minuet' }],
    ['Glass marbles', { balls: 20, shape: 'circle', mode: 'closed', spin: 0.3, ballHits: true, dup: { timer: true }, timerSec: 2, copies: 3, limit: 250, wall: 'glass', bg: 'ocean', sound: 'marble', clackSound: 'marble', pitch: 'size', sizeMode: 'mixed' }],
    ['Drifting box', { balls: 4, shape: 'square', mode: 'escape', gaps: 1, gapSize: 35, move: 1.2, spin: 0.6, gravity: false, dup: { escapeOne: true }, copies: 2, limit: 400, sound: 'steeldrum', tune: 'rowboat', wall: 'copper' }],
  ];
  const clone = o => JSON.parse(JSON.stringify(o));
  const withDefaults = o => { const c = Object.assign(clone(DEFAULTS), clone(o || {})); c.v2 = 1; c.dup = Object.assign({ escapeOne: false, escapeAll: false, spikeOne: false, spikeAll: false, bounceOne: false, bounceAll: false, popOne: false, touch: false, timer: false }, (o && o.dup) || DEFAULTS.dup); return c; };
  let cfg; try { const o = JSON.parse(localStorage.getItem('ballz.last') || 'null') || {}; if (!o.v2) { o.tapAdd = false; o.ballStyle = 'plain'; o.trails = false; } cfg = withDefaults(o); } catch (e) { cfg = withDefaults({}); }
  cfg.v2 = 1;
  const saveLast = () => { try { localStorage.setItem('ballz.last', JSON.stringify(cfg)); } catch (e) { } };

  // ---------- the options ----------
  const hasGap = () => cfg.mode === 'escape' || cfg.mode === 'both', hasSpk = () => cfg.mode === 'spikes' || cfg.mode === 'both';
  const ONOFF = v => v ? 'On' : 'Off';
  const INSTR_L = [['piano', 'Piano'], ['marimba', 'Marimba'], ['harp', 'Harp'], ['musicbox', 'Music box'], ['xylo', 'Xylophone'], ['glock', 'Glockenspiel'], ['vibes', 'Vibraphone'], ['celesta', 'Celesta'], ['guitar', 'Guitar'], ['pizz', 'Plucked strings'], ['koto', 'Koto'], ['kalimba', 'Kalimba'], ['steeldrum', 'Steel drum'], ['bells', 'Tubular bells'], ['dulcimer', 'Dulcimer'], ['timpani', 'Timpani']];
  const REC_L = [['rubber', 'Rubber ball'], ['pingpong', 'Ping pong'], ['basketball', 'Basketball'], ['golf', 'Golf ball'], ['marble', 'Marble'], ['wood', 'Wood block'], ['drip', 'Water drop'], ['clink', 'Glass clink'], ['coin', 'Coin'], ['knock', 'Knock'], ['clap', 'Clap'], ['snare', 'Snare drum'], ['metal', 'Metal tink']];
  const SMALL_L = [['off', 'Off'], ...REC_L, ['pop', 'Balloon pop'], ['spike', 'Metal hit'], ['whoosh', 'Whoosh'], ...INSTR_L];
  const isInstr = () => INSTR_L.some(x => x[0] === cfg.sound), isRec = () => REC_L.some(x => x[0] === cfg.sound);
  const TABS = [
    ['Balls', [
      { k: 'balls', t: 'range', l: 'Balls at the start', min: 1, max: 100, step: 1 },
      { k: 'startPos', t: 'seg', l: 'They start', o: [['middle', 'In the middle'], ['random', 'Spread out'], ['top', 'In a row at the top']] },
      { k: 'startDir', t: 'seg', l: 'Going', o: [['random', 'Any way'], ['down', 'Down'], ['up', 'Up'], ['side', 'Sideways']] },
      { k: 'size', t: 'range', l: 'Ball size', min: 1, max: 20, step: 0.5 },
      { k: 'sizeMode', t: 'seg', l: 'Sizes', o: [['same', 'All the same'], ['mixed', 'Mixed']] },
      { k: 'speed', t: 'range', l: 'Starting speed', min: 0.2, max: 4, step: 0.1 },
      { k: 'bounce', t: 'range', l: 'Bounce intensity', min: 0.5, max: 1.3, step: 0.01, fmt: v => Math.round(v * 100) + '%', help: 'Under 100% balls lose speed on every bounce, over 100% they gain it.' },
      { k: 'maxSpeed', t: 'range', l: 'Top speed', min: 1, max: 10, step: 0.5 },
      { k: 'speedUp', t: 'range', l: 'Speed up on every bounce', min: 0, max: 15, step: 0.5, fmt: v => v ? '+' + v + '%' : 'Off' },
      { k: 'grow', t: 'range', l: 'Size change on every bounce', min: -10, max: 10, step: 0.5, fmt: v => v > 0 ? 'Grow ' + v + '%' : v < 0 ? 'Shrink ' + (-v) + '%' : 'Off' },
      { k: 'colorBounce', t: 'chk', l: 'Change colour on every bounce' },
      { k: 'popAfter', t: 'range', l: 'Pop after this many bounces', min: 0, max: 100, step: 1, fmt: v => v ? v : 'Never' },
      { k: 'life', t: 'range', l: 'Pop after this many seconds', min: 0, max: 60, step: 1, fmt: v => v ? v + ' s' : 'Never' },
      { k: 'drag', t: 'range', l: 'Air slowing', min: 0, max: 40, step: 1, fmt: v => v ? v + '%' : 'Off' },
      { k: 'ballHits', t: 'chk', l: 'Balls bounce off each other' },
    ]],
    ['Container', [
      { k: 'shape', t: 'seg', l: 'Shape', o: [['circle', 'Circle'], ['triangle', 'Triangle'], ['square', 'Square'], ['pentagon', 'Pentagon'], ['hexagon', 'Hexagon'], ['octagon', 'Octagon']] },
      { k: 'mode', t: 'seg', l: 'Kind', o: [['closed', 'Closed'], ['escape', 'Ball escape'], ['spikes', 'Spikes'], ['both', 'Spikes + ball escape']] },
      { k: 'gaps', t: 'range', l: 'Escape holes', min: 1, max: 6, step: 1, on: hasGap },
      { k: 'gapSize', t: 'range', l: 'Hole size', min: 5, max: 120, step: 1, fmt: v => v + '°', on: hasGap },
      { k: 'spin', t: 'range', l: 'Spin speed', min: 0, max: 4, step: 0.1, fmt: v => v ? v.toFixed(1) : 'Still' },
      { k: 'spinDir', t: 'seg', l: 'Spin direction', o: [['right', 'Clockwise'], ['left', 'Anticlockwise']] },
      { k: 'spinUp', t: 'range', l: 'Spin gets faster', min: 0, max: 100, step: 5, fmt: v => v ? '+' + v + '% every 10 s' : 'Off' },
      { k: 'reverseOnEscape', t: 'chk', l: 'Spin flips every time a ball escapes', on: hasGap },
      { k: 'shrink', t: 'range', l: 'Container shrinks', min: 0, max: 10, step: 0.5, fmt: v => v ? v + '% a second' : 'Off' },
      { k: 'pulse', t: 'range', l: 'Container breathes in and out', min: 0, max: 30, step: 1, fmt: v => v ? v + '%' : 'Off' },
      { k: 'move', t: 'range', l: 'Container drifts round the screen', min: 0, max: 3, step: 0.1, fmt: v => v ? v.toFixed(1) : 'Off' },
      { k: 'pegs', t: 'range', l: 'Pegs inside', min: 0, max: 40, step: 1, fmt: v => v || 'None' },
      { k: 'pegSize', t: 'range', l: 'Peg size', min: 1, max: 10, step: 0.5, on: () => cfg.pegs > 0 },
    ]],
    ['Spikes', [
      { k: 'spikes', t: 'range', l: 'How many spikes', min: 1, max: 40, step: 1, on: hasSpk },
      { k: 'spikeLen', t: 'range', l: 'Spike length', min: 4, max: 30, step: 1, on: hasSpk },
      { k: 'spikeAction', t: 'seg', l: 'When a ball hits a spike', o: [['pop', 'It pops'], ['bounce', 'It bounces off'], ['stick', 'It gets stuck']], on: hasSpk },
      { t: 'note', l: () => hasSpk() ? '' : 'Pick Spikes or Spikes + ball escape under Container to use spikes.' },
    ]],
    ['Duplicate', [
      { t: 'note', l: () => 'New balls appear when:' },
      { k: 'dup.escapeOne', t: 'chk', l: 'One ball escapes' },
      { k: 'dup.escapeAll', t: 'chk', l: 'All balls have escaped' },
      { k: 'dup.spikeOne', t: 'chk', l: 'A ball hits a spike' },
      { k: 'dup.spikeAll', t: 'chk', l: 'All balls have hit a spike' },
      { k: 'dup.bounceOne', t: 'chk', l: 'A ball bounces' },
      { k: 'dup.bounceAll', t: 'chk', l: 'All balls have bounced' },
      { k: 'dup.popOne', t: 'chk', l: 'A ball pops' },
      { k: 'dup.touch', t: 'chk', l: 'Two balls touch (they bounce off each other)' },
      { k: 'dup.timer', t: 'chk', l: 'Every few seconds' },
      { k: 'timerSec', t: 'range', l: 'Seconds between', min: 0.5, max: 20, step: 0.5, fmt: v => v + ' s', on: () => cfg.dup.timer },
      { k: 'copies', t: 'range', l: 'New balls each time', min: 1, max: 10, step: 1, help: 'For the "all balls" rules, every ball that counted makes this many.' },
      { k: 'spawnAt', t: 'seg', l: 'New balls appear', o: [['center', 'In the middle'], ['ball', 'At the ball'], ['random', 'Anywhere inside']] },
      { k: 'newSmaller', t: 'chk', l: 'New balls are smaller than the one that made them' },
      { k: 'maxGen', t: 'range', l: 'Stop after this many generations', min: 0, max: 30, step: 1, fmt: v => v || 'Never' },
    ]],
    ['Limit', [
      { k: 'limit', t: 'range', l: 'Container limit (balls inside)', min: 5, max: 3000, step: 5 },
      { k: 'atLimit', t: 'seg', l: 'At the limit', o: [['explode', 'Container explodes'], ['stop', 'Stop making balls'], ['nothing', 'Nothing']] },
      { k: 'explodeForce', t: 'range', l: 'Explosion strength', min: 0.3, max: 3, step: 0.1, fmt: v => Math.round(v * 100) + '%', on: () => cfg.atLimit === 'explode' },
      { k: 'slowmo', t: 'chk', l: 'Slow motion when it explodes', on: () => cfg.atLimit === 'explode' },
      { k: 'timeLimit', t: 'range', l: 'Stop after', min: 0, max: 600, step: 10, fmt: v => v ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : 'Never' },
      { k: 'afterEnd', t: 'seg', l: 'When it ends', o: [['results', 'Show the results'], ['restart', 'Start again by itself']] },
    ]],
    ['Gravity', [
      { k: 'gravity', t: 'chk', l: 'Gravity on' },
      { k: 'gravityStr', t: 'range', l: 'Gravity strength', min: 0.2, max: 6, step: 0.1, on: () => cfg.gravity },
      { k: 'gravityDir', t: 'seg', l: 'Pulls', o: [['down', 'Down'], ['up', 'Up'], ['center', 'To the middle']], on: () => cfg.gravity },
      { k: 'wind', t: 'range', l: 'Wind', min: -3, max: 3, step: 0.1, fmt: v => v > 0 ? 'Right ' + v.toFixed(1) : v < 0 ? 'Left ' + (-v).toFixed(1) : 'Off' },
    ]],
    ['Bounce sounds', [
      { k: 'sound', t: 'grid', l: 'Instruments (real recorded notes)', o: INSTR_L, try: 1 },
      { k: 'sound', t: 'grid', l: 'Real objects', o: [...REC_L, ['off', 'Off']], try: 1 },
      { k: 'tune', t: 'seg', l: 'Notes play', o: [['scale', 'Up and down'], ['rising', 'Keep rising'], ['random', 'Random'], ['perball', 'Each ball its own note'], ['ode', 'Ode to Joy'], ['twinkle', 'Twinkle Twinkle'], ['elise', 'Für Elise'], ['canon', 'Canon in D'], ['mary', 'Mary Had a Little Lamb'], ['frere', 'Frère Jacques'], ['greensleeves', 'Greensleeves'], ['mountain', 'Hall of the Mountain King'], ['lullaby', "Brahms' Lullaby"], ['minuet', 'Minuet in G'], ['rowboat', 'Row Your Boat']], on: isInstr },
      { k: 'octave', t: 'seg', l: 'Octave', o: [[-1, 'Low'], [0, 'Middle'], [1, 'High']], on: isInstr },
      { k: 'pitch', t: 'seg', l: 'Pitch', o: [['normal', 'Normal'], ['random', 'Random'], ['up', 'Goes up'], ['size', 'By ball size'], ['speed', 'By speed']], on: isRec },
      { k: 'bounceWhich', t: 'seg', l: 'Which bounces make a sound', o: [['all', 'Every bounce'], ['hard', 'Only hard bounces'], ['first', 'Only the first ball']] },
      { k: 'volByHit', t: 'chk', l: 'Harder bounces are louder' },
      { k: 'clackSound', t: 'pick', l: 'Balls hitting each other', o: SMALL_L },
      { k: 'pegSound', t: 'pick', l: 'Hitting a peg', o: SMALL_L },
      { k: 'popSound', t: 'pick', l: 'A ball popping', o: SMALL_L },
      { k: 'spikeSound', t: 'pick', l: 'Hitting a spike', o: SMALL_L },
      { k: 'escapeSound', t: 'pick', l: 'A ball escaping', o: SMALL_L },
      { k: 'dupSound', t: 'pick', l: 'New balls appearing', o: SMALL_L },
      { k: 'explodeSound', t: 'chk', l: 'Explosion sound' },
      { k: 'volume', t: 'range', l: 'Sound volume', min: 0, max: 100, step: 1, fmt: v => v + '%' },
      { k: 'musicPick', t: 'seg', l: 'Music', o: [['pluck', 'Plucked strings'], ['calm', 'Calm piano'], ['off', 'Off']] },
      { k: 'musicVol', t: 'range', l: 'Music volume', min: 0, max: 100, step: 1, fmt: v => v + '%', on: () => cfg.musicPick !== 'off' },
    ]],
    ['Look', [
      { k: 'colors', t: 'seg', l: 'Ball colours', o: [['rainbow', 'Rainbow'], ['random', 'Random'], ['generation', 'By generation'], ['one', 'One colour']] },
      { k: 'color', t: 'swatch', l: 'The one colour', on: () => cfg.colors === 'one' },
      { k: 'ballStyle', t: 'seg', l: 'Ball look', o: [['plain', 'Plain'], ['glossy', 'Shiny'], ['matte', 'Rubber'], ['glass', 'Glass'], ['metal', 'Metal']] },
      { k: 'wall', t: 'seg', l: 'Container look', o: [['steel', 'Steel'], ['gold', 'Gold'], ['copper', 'Copper'], ['wood', 'Wood'], ['dark', 'Dark iron'], ['white', 'White'], ['glass', 'Glass']] },
      { k: 'bg', t: 'seg', l: 'Background', o: [['slate', 'Slate'], ['night', 'Night sky'], ['ocean', 'Deep sea'], ['plum', 'Plum'], ['paper', 'Paper'], ['black', 'Black']] },
      { k: 'trails', t: 'chk', l: 'Trails behind balls' },
      { k: 'showCount', t: 'chk', l: 'Big ball count in the middle' },
      { k: 'zoom', t: 'range', l: 'Zoom', min: 0.5, max: 1.4, step: 0.05, fmt: v => Math.round(v * 100) + '%' },
      { k: 'hideHud', t: 'chk', l: 'Hide the counters and buttons while it runs (tap the top to show them)' },
      { k: 'tapAdd', t: 'chk', l: 'Let me tap to drop in more balls (off = pure simulation)' },
    ]],
  ];
  const get = k => k.split('.').reduce((o, p) => o[p], cfg);
  const set = (k, v) => { const p = k.split('.'); let o = cfg; while (p.length > 1) o = o[p.shift()]; o[p[0]] = v; };
  const fmtNum = v => Number.isInteger(v) ? String(v) : (+v).toFixed(v < 10 ? 1 : 0).replace(/\.0$/, '');
  let tab = 0;
  function buildTabs() {
    $('tabs').innerHTML = '';
    TABS.forEach(([name], i) => { const b = document.createElement('button'); b.textContent = name; if (i === tab) b.className = 'on'; b.onclick = () => { tab = i; buildTabs(); buildPanel(); }; $('tabs').appendChild(b); });
  }
  function buildPanel() {
    const P = $('panel'), keep = P.scrollTop, same = P.dataset.tab == tab; P.innerHTML = ''; P.dataset.tab = tab;
    for (const o of TABS[tab][1]) {
      const d = document.createElement('div'); d.className = 'opt';
      if (o.on && !o.on()) d.classList.add('off');
      if (o.t === 'note') { const s = o.l(); if (!s) continue; d.innerHTML = `<div class="help" style="font-size:13px;color:#b6b2a8">${s}</div>`; d.style.borderBottom = '0'; P.appendChild(d); continue; }
      if (o.t === 'range') {
        const v = get(o.k), f = o.fmt || fmtNum;
        d.innerHTML = `<div class="lab"><span>${o.l}</span><b>${f(v)}</b></div><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" value="${v}">` + (o.help ? `<div class="help">${o.help}</div>` : '');
        const inp = d.querySelector('input'), lb = d.querySelector('b');
        inp.oninput = () => { const x = +inp.value; set(o.k, x); lb.textContent = f(x); changed(); };
      } else if (o.t === 'seg') {
        d.innerHTML = `<div class="lab"><span>${o.l}</span></div><div class="seg"></div>`;
        const s = d.querySelector('.seg');
        for (const [val, lab] of o.o) { const b = document.createElement('button'); b.textContent = lab; if (get(o.k) === val) b.className = 'on'; b.onclick = () => { set(o.k, val); changed(true); buildPanel(); }; s.appendChild(b); }
      } else if (o.t === 'grid' || o.t === 'pick') {
        d.innerHTML = `<div class="lab"><span>${o.l}</span>${o.t === 'pick' ? '<b></b>' : ''}</div><div class="seg"></div>`;
        const sg = d.querySelector('.seg'), cur = get(o.k);
        if (o.t === 'pick') { d.querySelector('b').textContent = (o.o.find(x => x[0] === cur) || ['', ''])[1]; sg.classList.add('pick'); }
        for (const [val, lab] of o.o) { const b = document.createElement('button'); b.textContent = lab; if (cur === val) b.className = 'on'; b.onclick = () => { set(o.k, val); changed(true); Sound.prep(cfg); if (val !== 'off') Sound.sample(val, cfg); buildPanel(); }; sg.appendChild(b); }
        if (o.t === 'pick') { sg.classList.add('folded'); const more = document.createElement('button'); more.className = 'more'; more.textContent = 'Change'; more.onclick = () => { sg.classList.toggle('folded'); more.textContent = sg.classList.contains('folded') ? 'Change' : 'Done'; }; d.querySelector('.lab').appendChild(more); }
      } else if (o.t === 'chk') {
        d.innerHTML = `<div class="chk${get(o.k) ? ' on' : ''}"><i></i><span>${o.l}</span></div>`;
        d.firstChild.onclick = () => { set(o.k, !get(o.k)); changed(true); buildPanel(); };
      } else if (o.t === 'swatch') {
        d.innerHTML = `<div class="lab"><span>${o.l}</span></div><div class="sw"></div>`;
        for (const c of PALETTE) { const b = document.createElement('button'); b.style.background = c; if (cfg.color === c) b.className = 'on'; b.onclick = () => { cfg.color = c; changed(true); buildPanel(); }; d.querySelector('.sw').appendChild(b); }
      }
      P.appendChild(d);
    }
    P.scrollTop = same ? keep : 0;
  }
  function buildPresets() {
    const P = $('presets'); P.innerHTML = '';
    for (const [name, o] of PRESETS) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { cfg = withDefaults(Object.assign({}, o, { volume: cfg.volume, musicPick: cfg.musicPick, musicVol: cfg.musicVol })); changed(true); buildPanel(); }; P.appendChild(b); }
  }
  // ---------- my setups ----------
  const mine = () => { try { return JSON.parse(localStorage.getItem('ballz.mine') || '[]'); } catch (e) { return []; } };
  const putMine = a => { try { localStorage.setItem('ballz.mine', JSON.stringify(a)); } catch (e) { } };
  function buildMine() {
    const L = $('mineList'), a = mine(); L.innerHTML = '';
    if (!a.length) { L.innerHTML = '<div class="empty">Setups you save show up here.</div>'; return; }
    a.forEach((s, i) => {
      const r = document.createElement('div'); r.className = 'mineRow';
      r.innerHTML = `<input value="" maxlength="30"><button>Load</button><button>Delete</button>`;
      const inp = r.querySelector('input'); inp.value = s.name;
      inp.onchange = () => { const b = mine(); if (b[i]) { b[i].name = inp.value.trim() || b[i].name; putMine(b); } };
      const [ld, del] = r.querySelectorAll('button');
      ld.onclick = () => { cfg = withDefaults(s.cfg); changed(true); buildPanel(); };
      del.onclick = () => { if (del.dataset.sure) { const b = mine(); b.splice(i, 1); putMine(b); buildMine(); } else { del.dataset.sure = 1; del.textContent = 'Sure?'; setTimeout(() => { if (del.isConnected) { del.textContent = 'Delete'; delete del.dataset.sure; } }, 2500); } };
      L.appendChild(r);
    });
  }
  $('saveBtn').onclick = () => { const a = mine(); a.unshift({ name: 'Setup ' + (a.length + 1), cfg: clone(cfg) }); putMine(a.slice(0, 30)); buildMine(); const f = $('mineList').querySelector('input'); if (f) { f.focus(); f.select(); } };

  // ---------- preview on the setup screen ----------
  const pc = $('prev'), pg = pc.getContext('2d');
  let psim = new BallSim(cfg, { quiet: true }), pdirty = 0;
  // undo / redo: every change keeps the setup as it was before (a slider drag counts as one change)
  const undoS = [], redoS = []; let before = JSON.stringify(cfg), lastPush = 0, lastSlide = false;
  function urButtons() { $('undoBtn').disabled = !undoS.length; $('redoBtn').disabled = !redoS.length; }
  function changed(now) {
    const t = performance.now(), cur = JSON.stringify(cfg);
    if (cur !== before) { if (now || !lastSlide || t - lastPush > 600 || !undoS.length) undoS.push(before); lastPush = t; lastSlide = !now; if (undoS.length > 100) undoS.shift(); redoS.length = 0; before = cur; urButtons(); }
    saveLast(); pdirty = now ? 1 : 0.25;
  }
  function restore(json) { cfg = withDefaults(JSON.parse(json)); before = JSON.stringify(cfg); saveLast(); pdirty = 1; buildPanel(); urButtons(); }
  $('undoBtn').onclick = () => { if (!undoS.length) return; redoS.push(JSON.stringify(cfg)); restore(undoS.pop()); };
  $('redoBtn').onclick = () => { if (!redoS.length) return; undoS.push(JSON.stringify(cfg)); restore(redoS.pop()); };
  // ---------- the game screen ----------
  const vc = $('view'), vg = vc.getContext('2d');
  let sim = null, paused = false, speed = 1, running = false, scale = 1, soundOn = true;
  const SPEEDS = [0.25, 0.5, 1, 2, 4];
  const simMusic = () => ({ pluck: 'sim', calm: 'menu' })[cfg.musicPick] || '', menuMusic = () => cfg.musicPick === 'off' ? '' : 'menu';
  let slow = 0, oy = 0;
  function fit(c) { const dpr = Math.min(2, window.devicePixelRatio || 1), r = c.getBoundingClientRect(), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return dpr; }
  function start() {
    Sound.init(); Sound.prep(cfg); Sound.resetTune(); Sound.setMusicVol(soundOn ? cfg.musicVol / 100 : 0); slow = 0;
    $('setup').classList.add('hidden'); $('play').classList.remove('hidden'); $('endBox').classList.add('hidden');
    sim = new BallSim(clone(cfg)); Draw.clear(); paused = false; running = true; $('pauseBtn').textContent = 'Pause';
    $('sLim').textContent = cfg.atLimit === 'nothing' ? '' : '/ ' + cfg.limit;
    $('play').classList.toggle('clean', !!cfg.hideHud);
    $('tapHint').classList.toggle('hidden', !cfg.tapAdd); if (cfg.tapAdd) setTimeout(() => $('tapHint').classList.add('hidden'), 3500);
    Sound.playMusic(soundOn ? simMusic() : '');
  }
  function toSetup() {
    running = false; sim = null; $('play').classList.add('hidden'); $('setup').classList.remove('hidden');
    psim = new BallSim(cfg, { quiet: true }); Sound.playMusic(soundOn ? menuMusic() : '');
  }
  $('startBtn').onclick = start;
  $('restartBtn').onclick = start; $('againBtn').onclick = start;
  $('backBtn').onclick = toSetup; $('endSetupBtn').onclick = toSetup;
  $('pauseBtn').onclick = () => { paused = !paused; $('pauseBtn').textContent = paused ? 'Play' : 'Pause'; };
  $('speedBtn').onclick = () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; $('speedBtn').textContent = speed + 'x'; };
  $('soundBtn').onclick = () => { soundOn = !soundOn; $('soundBtn').textContent = soundOn ? 'Sound on' : 'Sound off'; Sound.setMusicVol(soundOn ? cfg.musicVol / 100 : 0); if (!soundOn) Sound.playMusic(''); else Sound.playMusic(simMusic()); };
  vc.addEventListener('pointerdown', e => {
    if (cfg.hideHud) { const r0 = vc.getBoundingClientRect(); if (e.clientY - r0.top < 70) { $('play').classList.toggle('clean'); return; } }
    if (!sim || !cfg.tapAdd || sim.exploded) return; Sound.init();
    const r = vc.getBoundingClientRect(), dpr = vc.width / r.width;
    const x = ((e.clientX - r.left) * dpr - vc.width / 2) / scale - sim.cx, y = ((e.clientY - r.top) * dpr - vc.height / 2 - oy) / scale - sim.cy;
    // only inside the container (in its own turned frame)
    const ct = Math.cos(sim.theta), st = Math.sin(sim.theta), qx = x * ct + y * st, qy = -x * st + y * ct, a = Math.atan2(qy, qx);
    const lim = (sim.geo.N ? sim.geo.ray(a).d : sim.R) - 0.05; if (Math.hypot(qx, qy) > lim) return;
    sim.addAt(x + sim.cx, y + sim.cy);
  });
  $('hubBtn').onclick = () => { try { parent.postMessage({ t: 'ultranautic', close: true }, location.origin); } catch (e) { } if (window.parent === window) location.href = '../'; else history.back(); };
  // the first tap anywhere starts sound (phones need a tap first)
  document.addEventListener('pointerdown', () => { if (!Sound.ready) { Sound.init(); if (!running) Sound.playMusic(menuMusic()); Sound.prep(cfg); } }, { once: false, passive: true });

  const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let lastHud = 0;
  function hud(now) {
    if (now - lastHud < 100) return; lastHud = now;
    const n = sim.inside; $('sIn').textContent = n; $('sTime').textContent = fmtT(sim.t); $('sEsc').textContent = sim.stats.escaped; $('sPop').textContent = sim.stats.popped; $('sBnc').textContent = sim.stats.bounces;
    const f = cfg.atLimit === 'nothing' ? 0 : Math.min(1, n / cfg.limit); $('sBar').style.width = (f * 100) + '%'; $('sBar').classList.toggle('hot', f > 0.8);
  }
  function showEnd() {
    const s = sim.stats;
    if (cfg.afterEnd === 'restart') { const me = sim; setTimeout(() => { if (running && sim === me) start(); }, 900); return; }
    $('endTitle').textContent = sim.over === 'explode' ? 'The container exploded!' : sim.over === 'time' ? 'Time is up' : 'Every ball is gone';
    $('endStats').innerHTML = [['Time', fmtT(sim.t)], ['Most balls inside', s.most], ['Balls made', s.made], ['Escaped', s.escaped], ['Popped', s.popped], ['Spike hits', s.spikeHits], ['Bounces', s.bounces]].map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
    $('endBox').classList.remove('hidden');
  }
  // ---------- main loop ----------
  const STEP = 1 / 240; let prev = performance.now(), acc = 0, pacc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (running && sim) {
      if (!paused) {
        if (sim.exploded && cfg.slowmo && slow === 0) slow = 1.6;
        const sm = slow > 0 ? 0.25 : 1; if (slow > 0) slow = Math.max(-1, slow - dt); if (slow < 0) slow = -1;
        acc += dt * speed * sm; let n = 0; const maxN = Math.max(12, Math.round(48 * speed));
        while (acc >= STEP && n < maxN) { sim.step(STEP); acc -= STEP; n++; }
        if (n >= maxN) acc = 0;
        const ev = sim.events; sim.events = [];
        if (soundOn) Sound.events(sim, ev); Draw.onEvents(sim, ev);
        if (sim.over && !sim.ended) { sim.ended = true; showEnd(); }
      }
      const dpr = fit(vc), clean = $('play').classList.contains('clean');
      // keep the container clear of the counters at the top
      const hudH = clean ? 0 : Math.min(vc.height * 0.3, ($('play').querySelector('.hud').offsetHeight + 4) * dpr), land = vc.width > vc.height;
      oy = hudH / 2; const fitK = land ? (vc.height - hudH) / vc.height * 0.45 : 0.42;
      scale = Draw.frame(vg, sim, vc.width, vc.height, { dpr, dt: paused ? 0 : dt * speed * (slow > 0 ? 0.25 : 1), fit: Math.min(0.42, fitK), oy });
      hud(now);
    } else if (!$('setup').classList.contains('hidden')) {
      if (pdirty > 0) { pdirty -= dt; if (pdirty <= 0) { psim = new BallSim(clone(cfg), { quiet: true }); pdirty = 0; } }
      pacc += dt; let n = 0; while (pacc >= STEP && n < 24) { psim.step(STEP); pacc -= STEP; n++; } if (n >= 24) pacc = 0;
      psim.events = [];
      // the preview starts over once it's finished or crowded
      if (psim.over || psim.t > 25) psim = new BallSim(clone(cfg), { quiet: true });
      const dpr = fit(pc); Draw.frame(pg, psim, pc.width, pc.height, { dpr, dt, fit: 0.44, preview: true });
    }
  }
  buildTabs(); buildPanel(); buildPresets(); buildMine();
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(() => { });
  if (TEST) window.__b = { get sim() { return sim; }, get psim() { return psim; }, get cfg() { return cfg; }, set cfg(v) { cfg = withDefaults(v); }, start, toSetup, withDefaults };
})();
