// UltraNautic Hub badges: 10 for each app and game, plus Outernautica's own Galactic owner badge.
// The apps run on the same site, so they mark what you did in localStorage 'ultranautic.badges' ({id: time});
// Horizons and Gulper Night badges are read from their own saves. The hub sends them to the server,
// which keeps every badge you earned on any device, and your profile shows them.
const HubBadges = (() => {
  const APPS = [
    ['studio', 'Studio Prism'], ['music', 'Nautic Music'], ['nauticx', 'BuildX'], ['online', 'Horizons'], ['carrier', 'Gulper Night']
  ];
  const LIST = [
    ['studio.import', 'First footage', 'Bring a photo, video or sound into Studio Prism'],
    ['studio.text', 'Wordsmith', 'Add text to a video'],
    ['studio.effect', 'Effects artist', 'Add an effect to a clip'],
    ['studio.transition', 'Smooth cut', 'Add a transition between clips'],
    ['studio.shape', 'Shape shifter', 'Add a shape to a video'],
    ['studio.camera', 'Director', 'Add a camera to a video'],
    ['studio.draw', 'Painter', 'Paint in the Draw studio'],
    ['studio.photo', 'Photo fixer', 'Edit a picture in the Photo studio'],
    ['studio.3d', 'Sculptor', 'Make something in the 3D studio'],
    ['studio.export', 'Premiere', 'Export a video'],

    ['music.play', 'First beat', 'Play a song in Nautic Music'],
    ['music.track', 'Band leader', 'Add a track to a song'],
    ['music.notes', 'Melody maker', 'Write notes in the piano roll'],
    ['music.drums', 'Drummer', 'Make a drum beat'],
    ['music.import', 'Sampler', 'Bring in a sound of your own'],
    ['music.record', 'Recording artist', 'Record a sound'],
    ['music.cut', 'Audio surgeon', 'Cut a sound in the audio editor'],
    ['music.mixer', 'Mixing engineer', 'Open the mixer'],
    ['music.save', 'Songwriter', 'Save a song file'],
    ['music.export', 'Released', 'Export a song'],

    ['nauticx.play', 'Press play', 'Play a game you are making in BuildX'],
    ['nauticx.save', 'Saved it', 'Save a game to your library'],
    ['nauticx.builder', 'Builder', 'Build a game with 100 parts'],
    ['nauticx.megabuilder', 'Master builder', 'Build a game with 1,000 parts'],
    ['nauticx.coder', 'Coder', 'Write code for something in your game'],
    ['nauticx.model', 'Model maker', 'Group parts into a model'],
    ['nauticx.bot', 'Bot maker', 'Put a bot in your game'],
    ['nauticx.animator', 'Animator', 'Make an animation'],
    ['nauticx.gui', 'Screen designer', 'Make a GUI for your game'],
    ['nauticx.roblox', 'Roblox exporter', 'Export a game for Roblox'],

    ['online.roll', 'First roll', 'Roll 300 metres in Horizons'],
    ['online.swim', 'Splash!', 'Swim 200 metres'],
    ['online.chests', 'Treasure hunter', 'Open 5 treasure chests'],
    ['online.biomes', 'Seen it all', 'Find 8 different kinds of land'],
    ['online.explorer', 'Great explorer', 'Discover 40 places'],
    ['online.space', 'Into space', 'Ride the space elevator'],
    ['online.sea', 'Deep diver', 'Dive into the Coral kingdom'],
    ['online.chaser', 'Storm chaser', 'Go on a storm chase'],
    ['online.intercept', 'Intercept!', 'Nail yourself down inside a tornado'],
    ['online.legend', 'Legend of the deep', 'Catch a legendary fish'],
    ['online.signed', 'Signed by Outernautica', 'Get a signed group photo from Outernautica'],

    ['carrier.night1', 'First night', 'Survive a night in Gulper Night'],
    ['carrier.night5', 'Five nights', 'Survive 5 nights'],
    ['carrier.night10', 'Night watch', 'Survive 10 nights'],
    ['carrier.night30', 'Gulper proof', 'Survive 30 nights'],
    ['carrier.furnish', 'Moving in', 'Put furniture in your carrier'],
    ['carrier.decorator', 'Interior designer', 'Place 25 pieces of furniture'],
    ['carrier.extend', 'Expansion', 'Build an extension on your carrier'],
    ['carrier.architect', 'Architect', 'Build 10 extensions'],
    ['carrier.rich', 'Saver', 'Have 1,000 coins'],
    ['carrier.home', 'Dream home', 'Have 100 things built on your carrier']
  ];
  const OWNER_BADGE = ['owner.galactic', 'Galactic owner', 'The owner of UltraNautic Hub'];
  const CITIZEN_BADGE = ['supporter.citizen', 'Galactic citizens', 'A supporter of Outernautica'];
  const BY_ID = new Map(LIST.concat([OWNER_BADGE, CITIZEN_BADGE]).map(b => [b[0], { id: b[0], name: b[1], desc: b[2], app: b[0].split('.')[0] }]));
  const K = 'ultranautic.badges';
  const json = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const img = id => 'hub/badges/' + id.replace('.', '-') + '.webp';

  // Horizons: its quests; Gulper Night: its save
  const ONLINE = { roll: 'roll', swim: 'swim', chests: 'chests', biomes: 'biomes', explorer: 'explorer', space: 'space', sea: 'sea', chaser: 'chaser', intercept: 'intercept', legend: 'legend' };
  function fromSaves() {
    const out = [];
    const done = (json('funz.progress', {}) || {}).done || {};
    for (const [b, q] of Object.entries(ONLINE)) if (done[q]) out.push('online.' + b);
    const c = json('carrier.save.v1', null);
    if (c) {
      const n = c.nights | 0, build = Array.isArray(c.build) ? c.build : [], f = build.filter(e => e && e.t === 'f').length, x = build.filter(e => e && e.t === 'e').length;
      if (n >= 1) out.push('carrier.night1'); if (n >= 5) out.push('carrier.night5'); if (n >= 10) out.push('carrier.night10'); if (n >= 30) out.push('carrier.night30');
      if (f >= 1) out.push('carrier.furnish'); if (f >= 25) out.push('carrier.decorator');
      if (x >= 1) out.push('carrier.extend'); if (x >= 10) out.push('carrier.architect');
      if ((c.coins | 0) >= 1000) out.push('carrier.rich'); if (build.length >= 100) out.push('carrier.home');
    }
    return out;
  }
  // every badge earned on this device
  function mine() { return [...new Set(Object.keys(json(K, {})).concat(fromSaves()))].filter(id => BY_ID.has(id) && id !== OWNER_BADGE[0] && id !== CITIZEN_BADGE[0]); }
  // the server's list (from every device) is kept here too
  function keep(ids) {
    const b = json(K, {}); let ch = false;
    for (const id of ids || []) if (BY_ID.has(id) && !b[id]) { b[id] = Date.now(); ch = true; }
    if (ch) { known = new Set([...known, ...ids]); try { localStorage.setItem(K, JSON.stringify(b)); } catch (e) { } }
  }

  // a new badge while you play: a short note, and it goes to the server
  let known = new Set(mine()), send = () => { };
  function check() {
    const now = mine(), fresh = now.filter(id => !known.has(id));
    known = new Set(now);
    if (!fresh.length) return;
    for (const id of fresh) note(BY_ID.get(id));
    send(now);
  }
  function note(b) {
    const d = document.createElement('div'); d.className = 'toast badgeToast';
    d.innerHTML = `<img src="${img(b.id)}" alt=""><span>New badge<b></b></span>`; d.querySelector('b').textContent = b.name;
    document.body.append(d); setTimeout(() => d.remove(), 4000);
  }
  addEventListener('storage', e => { if (e.key === K || e.key === 'funz.progress' || e.key === 'carrier.save.v1') check(); });
  setInterval(check, 20000);

  // the badges a profile shows, in app order (Outernautica's own badge first)
  function shown(ids, owner) {
    const have = new Set(ids || []), out = [];
    if (owner) out.push(BY_ID.get(OWNER_BADGE[0]));
    for (const [id] of LIST) if (have.has(id)) out.push(BY_ID.get(id));
    return out;
  }
  return { APPS, LIST: LIST.map(b => BY_ID.get(b[0])), get: id => BY_ID.get(id), img, mine, keep, shown, check, onSend(f) { send = f; } };
})();
