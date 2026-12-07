// Inside a mothership: five decks stacked up (Hangar, Reactor, Command, Greenhouse, Living), each with a hallway down
// the middle, rooms off both sides with their names over the doors, a big room at the front, stairs at the back, an
// airlock on each side, and a lift room where conveyor belts carry you to the deck you pick.
const STATION_DECKS = [
  { key: 'hangar', name: 'Hangar', col: '#e8b030', floor: '#5a5c62', rooms: ['cargo', 'workshop', 'storage', 'fuel', 'dock'], front: 'hangarbay' },
  { key: 'reactor', name: 'Reactor', col: '#ff8a3a', floor: '#4e4a4a', rooms: ['engine', 'power', 'coolant', 'control', 'tools'], front: 'reactor' },
  { key: 'command', name: 'Command', col: '#5ad8ff', floor: '#3e4656', rooms: ['maproom', 'comms', 'captain', 'security', 'briefing'], front: 'bridge' },
  { key: 'greenhouse', name: 'Greenhouse', col: '#7aff8a', floor: '#5a4e3e', rooms: ['greenhouse', 'orchard', 'hydro', 'seedlab', 'flowers'], front: 'garden' },
  { key: 'living', name: 'Living', col: '#ffb0e0', floor: '#5e5068', rooms: ['quarters', 'mess', 'galley', 'lounge', 'gym'], front: 'observe' },
];
// every mothership has its own theme: its own decks, colours, rooms and big front rooms (bottom deck first).
// A deck: [name, colour, floor colour, five rooms, the big room at the front]; a room is a kind of room, or [kind, its own name].
const STATION_THEMES = {
  ark: [ // the garden ark: a ship that carries a whole countryside
    ['Roots', '#9ad86a', '#4e4436', [['hydro', 'Root tanks'], ['coolant', 'Water pumps'], ['storage', 'Soil store'], ['tools', 'Garden tools'], ['fuel', 'Nutrient tanks']], ['garden', 'Fern dome']],
    ['Orchard', '#ffb04a', '#5a4a36', [['orchard', 'Apple grove'], ['orchard', 'Pear grove'], ['flowers', 'Blossom walk'], ['seedlab', 'Grafting lab'], ['galley', 'Juice press']], ['garden', 'Orchard dome']],
    ['Command', '#5ad8ff', '#3e4656', [['maproom', 'Star charts'], 'comms', 'captain', ['greenhouse', 'Herb room'], 'briefing'], 'bridge'],
    ['Greenhouse', '#7aff8a', '#5a4e3e', [['greenhouse', 'Vegetable house'], ['greenhouse', 'Tomato house'], 'hydro', 'flowers', 'seedlab'], ['garden', 'Garden dome']],
    ['Canopy', '#ffe27a', '#5e5640', [['quarters', "Gardeners' rooms"], 'mess', ['lounge', 'Sun lounge'], ['flowers', 'Butterfly room'], ['orchard', 'Lemon grove']], ['observe', 'Sky deck']]],
  bastion: [ // a flying fortress town
    ['Docks', '#e8b030', '#5a5c62', ['dock', ['dock', 'Second dock'], 'cargo', 'fuel', 'workshop'], 'hangarbay'],
    ['Engines', '#ff8a3a', '#4e4a4a', ['engine', 'power', 'coolant', 'control', 'tools'], 'reactor'],
    ['Command', '#5ad8ff', '#3e4656', [['maproom', 'War room'], 'comms', 'captain', 'security', 'briefing'], 'bridge'],
    ['Barracks', '#e85a4a', '#4a4248', [['quarters', 'Barracks'], ['gym', 'Training hall'], 'mess', ['security', 'Armory'], 'galley'], ['observe', 'Watchtower']],
    ['Market', '#ffd27a', '#5a4a3a', [['storage', 'Market stalls'], ['galley', 'Food stalls'], ['lounge', 'Tavern'], ['cargo', 'Trade hold'], ['flowers', 'Courtyard']], ['garden', 'Town square']]],
  halcyon: [ // a peaceful cruise liner
    ['Service', '#a8b8c8', '#4e5258', [['galley', 'Kitchens'], ['storage', 'Linen room'], 'fuel', 'engine', ['tools', 'Repairs']], 'reactor'],
    ['Spa', '#9ae8ff', '#4a5a66', [['lounge', 'Spa lounge'], ['gym', 'Pool hall'], ['flowers', 'Rose garden'], ['hydro', 'Mint garden'], ['lounge', 'Tea room']], ['garden', 'Spa garden']],
    ['Command', '#5ad8ff', '#3e4656', ['maproom', 'comms', 'captain', 'security', ['briefing', 'Purser']], 'bridge'],
    ['Promenade', '#ffb0e0', '#5e5068', [['lounge', 'Ballroom'], ['mess', 'Grand dining'], ['lounge', 'Arcade'], ['flowers', 'Winter garden'], ['galley', 'Ice cream bar']], ['observe', 'Promenade']],
    ['Suites', '#e8d8ff', '#56506a', [['quarters', 'Suites'], ['quarters', 'Cabins'], ['lounge', 'Library'], ['gym', 'Fitness room'], ['orchard', 'Palm court']], ['observe', 'Sun deck']]],
  colossus: [ // a warship built round a forge
    ['Foundry', '#ff7a3a', '#4a4440', [['workshop', 'Foundry'], ['fuel', 'Ore bins'], 'tools', ['power', 'Smelters'], ['cargo', 'Metal store']], ['hangarbay', 'Launch bay']],
    ['Drives', '#ff5a3a', '#463e3e', [['engine', 'Main drive'], ['engine', 'Side drive'], 'coolant', 'power', 'control'], 'reactor'],
    ['Command', '#5ad8ff', '#3e4656', [['maproom', 'War room'], 'comms', 'captain', 'security', 'briefing'], 'bridge'],
    ['Crew', '#e8c040', '#4a4a50', ['quarters', 'mess', 'galley', 'gym', ['security', 'Armory']], ['observe', 'Gun deck']],
    ['Tactics', '#e85a5a', '#3e3e46', [['security', 'Brig'], ['briefing', 'Battle room'], ['maproom', 'Target room'], ['comms', 'Signals'], ['storage', 'Ammo store']], ['observe', 'Lookout']]],
  eclipse: [ // a flying observatory and science ship
    ['Labs', '#8ae8ff', '#40505a', [['seedlab', 'Bio lab'], ['control', 'Physics lab'], ['power', 'Energy lab'], 'tools', ['storage', 'Samples']], ['reactor', 'Fusion core']],
    ['Observatory', '#c8a8ff', '#3e3a56', [['maproom', 'Planetarium'], ['maproom', 'Star map room'], ['comms', 'Radio room'], ['briefing', 'Lecture hall'], ['lounge', 'Reading room']], ['observe', 'Telescope deck']],
    ['Command', '#5ad8ff', '#3e4656', ['maproom', 'comms', 'captain', 'security', 'briefing'], 'bridge'],
    ['Living', '#ffb0e0', '#5e5068', [['quarters', 'Scientists'], 'mess', 'galley', 'lounge', 'gym'], ['observe', 'Eclipse window']],
    ['Sun garden', '#ffe14a', '#5a5236', ['greenhouse', 'flowers', 'hydro', 'orchard', ['lounge', 'Sun lounge']], ['garden', 'Sun dome']]],
  hive: [ // a honey ship: vats, flower fields and a bakery
    ['Honey vats', '#ffc030', '#5a4a30', [['fuel', 'Honey vats'], ['coolant', 'Wax melters'], ['cargo', 'Jar store'], 'storage', 'tools'], ['hangarbay', 'Pollen dock']],
    ['Hive core', '#ff9a30', '#4e4232', ['engine', 'power', 'control', ['coolant', 'Pollen pumps'], 'tools'], ['reactor', 'Hive core']],
    ['Command', '#5ad8ff', '#3e4656', ['maproom', 'comms', ['captain', "Queen's room"], 'security', 'briefing'], 'bridge'],
    ['Flower fields', '#ffe86a', '#4e5a36', [['flowers', 'Clover field'], ['flowers', 'Lavender field'], 'orchard', ['greenhouse', 'Nectar house'], ['seedlab', 'Pollen lab']], ['garden', 'Meadow dome']],
    ['Cells', '#ffd890', '#5a5040', [['quarters', 'Cells'], 'mess', ['galley', 'Bakery'], 'lounge', 'gym'], ['observe', 'Honey window']]],
  starwhale: [ // an ocean ship: tanks, kelp and an aquarium
    ['Tanks', '#5ad8ff', '#344a56', [['coolant', 'Sea pumps'], ['hydro', 'Kelp farm'], ['storage', 'Net store'], 'fuel', 'tools'], ['garden', 'Reef dome']],
    ['Engines', '#7ab8ff', '#3a4652', ['engine', 'power', 'coolant', 'control', 'tools'], 'reactor'],
    ['Command', '#5ad8ff', '#3e4656', [['maproom', 'Sea charts'], 'comms', 'captain', 'security', 'briefing'], 'bridge'],
    ['Aquarium', '#4ae8d8', '#2e4a52', [['lounge', 'Aquarium'], ['hydro', 'Kelp beds'], ['greenhouse', 'Sea plants'], ['seedlab', 'Marine lab'], ['flowers', 'Coral garden']], ['garden', 'Lagoon']],
    ['Living', '#9ad8ff', '#3e4e62', ['quarters', 'mess', 'galley', 'lounge', 'gym'], ['observe', 'Whale watch']]],
  monolith: [ // a dark vault of strange things
    ['Vaults', '#c07aff', '#2a2830', [['storage', 'Vault one'], ['storage', 'Vault two'], 'security', ['cargo', 'Relic hold'], 'tools'], ['reactor', 'Crystal core']],
    ['Power', '#a05aff', '#2e2a36', [['power', 'Pulse room'], ['power', 'Beam room'], 'control', 'coolant', 'engine'], ['reactor', 'Void engine']],
    ['Command', '#c07aff', '#302c3a', ['maproom', 'comms', 'captain', 'security', ['briefing', 'Council room']], 'bridge'],
    ['Archive', '#d8a8ff', '#2e2a36', [['storage', 'Archive'], ['maproom', 'Glyph room'], ['comms', 'Signal room'], ['seedlab', 'Crystal lab'], ['briefing', 'Study hall']], ['observe', 'Dark window']],
    ['Living', '#e0c8ff', '#3a3444', ['quarters', 'mess', 'galley', 'lounge', 'gym'], ['garden', 'Night garden']]],
  seraph: [ // a calm white ship of music and sky gardens
    ['Hangar', '#f0e8ff', '#56566a', ['cargo', 'workshop', 'storage', 'fuel', 'dock'], 'hangarbay'],
    ['Reactor', '#ffd8f0', '#4e4a5a', ['engine', 'power', 'coolant', 'control', 'tools'], 'reactor'],
    ['Command', '#c8a8f0', '#4a4660', ['maproom', 'comms', 'captain', 'security', 'briefing'], 'bridge'],
    ['Sky gardens', '#ffffff', '#5a5a66', [['flowers', 'Cloud garden'], 'orchard', 'greenhouse', ['lounge', 'Music hall'], ['flowers', 'White roses']], ['garden', 'Halo garden']],
    ['Living', '#e8d8ff', '#56506a', ['quarters', 'mess', 'galley', ['lounge', 'Choir room'], 'gym'], ['observe', 'Sky window']]],
  gyre: [ // a spiral city on the move
    ['Spiral dock', '#ffcf7a', '#4e525a', ['dock', ['dock', 'Ferry dock'], 'cargo', 'fuel', 'workshop'], 'hangarbay'],
    ['Engines', '#ff9a4a', '#4a4646', ['engine', 'power', 'coolant', 'control', 'tools'], 'reactor'],
    ['Command', '#5ad8ff', '#3e4656', ['maproom', 'comms', 'captain', 'security', 'briefing'], 'bridge'],
    ['Habitat', '#9ad8ff', '#4a5260', [['quarters', 'Apartments'], 'mess', 'galley', ['lounge', 'Cafe'], 'gym'], ['garden', 'City park']],
    ['Fun deck', '#ff7ad8', '#4e4060', [['lounge', 'Arcade'], ['gym', 'Sports hall'], ['flowers', 'Park'], ['galley', 'Food court'], ['briefing', 'Cinema']], ['observe', 'Spiral view']]],
};
const ROOM_TITLE = { cargo: 'Cargo hold', workshop: 'Workshop', storage: 'Storage', fuel: 'Fuel depot', dock: 'Shuttle dock', engine: 'Engine room', power: 'Power room',
  coolant: 'Coolant pumps', control: 'Reactor control', tools: 'Tool store', maproom: 'Map room', comms: 'Comms', captain: "Captain's room", security: 'Security',
  briefing: 'Briefing room', greenhouse: 'Greenhouse', orchard: 'Orchard', hydro: 'Hydroponics', seedlab: 'Seed lab', flowers: 'Flower house', quarters: 'Quarters',
  mess: 'Mess hall', galley: 'Galley', lounge: 'Lounge', gym: 'Gym', hangarbay: 'Hangar bay', reactor: 'Reactor core', bridge: 'Bridge', garden: 'Garden dome',
  observe: 'Observation', airlock: 'Airlock', cockpit: 'Cockpit', cabin: 'Cabin', bunks: 'Bunks', lifts: 'Lifts', stairs: 'Stairs' };
const ST_P = 7, ST_HD = 6.4, ST_HW = 3; // deck pitch, room height, half the hallway width

// works out where everything goes; called by shipDesign for ships that live in space
function stationLayout(D) {
  const TH = (STATION_THEMES[D.id] || STATION_DECKS.map(d => [d.name, d.col, d.floor, d.rooms, d.front])).map(([name, col, floor, rooms, front]) => ({ name, col, floor, rooms: rooms.map(r => Array.isArray(r) ? r : [r, ROOM_TITLE[r]]), front: Array.isArray(front) ? front[0] : front, frontTitle: Array.isArray(front) ? front[1] : ROOM_TITLE[front] }));
  const L = D.L, N = TH.length, cx0 = D.x0 + L * (D.S.shape === 'saucer' ? 0.5 : 0.48), Lc = 140, X0 = cx0 - Lc / 2, X1 = X0 + Lc;
  const yc = D.S.shape === 'saucer' ? 0 : D.at(cx0).yc, f0 = yc - N * ST_P / 2;
  let W = 18; for (const x of [X0, cx0, X1]) for (const y of [f0, f0 + N * ST_P]) W = Math.min(W, D.halfW(x, y) - 2);
  W = Math.max(9, Math.floor(W));
  D.station = { X0, X1, W, N, f0 }; D.f = f0; D.h = N * ST_P - (ST_P - ST_HD); D.xa = X0; D.xb = X1; D.W = () => W; D.ws = [[X0, W], [X1, W]];
  D.cmdDeck = Math.max(0, TH.findIndex(d => d.front === 'bridge')); D.decks = TH.map((d, k) => ({ ...d, f: f0 + k * ST_P, h: ST_HD, n: k }));
  const xm = (X0 + 30 + X1 - 24) / 2, rooms = [];
  D.decks.forEach((dk, k) => {
    const add = (type, x0, x1, side, extra) => rooms.push({ type: Array.isArray(type) ? type[0] : type, title: Array.isArray(type) ? type[1] : ROOM_TITLE[type], deck: k, x0, x1, side, ...extra });
    add('stairs', X0, X0 + 20, 0, { full: true }); add('airlock', X0 + 20, X0 + 30, -1); add('airlock', X0 + 20, X0 + 30, 1);
    add([dk.front, dk.frontTitle], X1 - 24, X1, 0, { full: true }); add('lifts', xm - 8, xm + 8, -1);
    const R = dk.rooms; add(R[0], X0 + 30, xm - 8, -1); add(R[1], xm + 8, X1 - 24, -1);
    const b = (X1 - 24 - (X0 + 30)) / 3; for (let j = 0; j < 3; j++) add(R[2 + j], X0 + 30 + b * j, X0 + 30 + b * (j + 1), 1);
  });
  D.rooms = rooms; D.deckNames = D.decks.map(d => d.name);
  D.lifts = { x0: xm - 8, x1: xm + 8, lanes: D.decks.map((d, j) => xm - 6 + j * 3), z0: -(ST_HW + 2.2), z1: -(W - 2.6), zs: -(W - 1.3) };
  // airlocks on both sides of every deck; the one on the Command deck (left side) is the main door with the ramp
  const hzAt = (x, f, h) => { let m = 0; for (let k = 0; k <= 8; k++) m = Math.max(m, D.halfW(x, f + h * k / 8)); return m + 0.05; };
  D.openings = []; for (const dk of D.decks) for (const s of [-1, 1]) { const x = X0 + 25, h = 3.2; D.openings.push({ x, w: 1.6, f: dk.f, h, side: s, z: s * W, hz: s * Math.max(W + 0.6, hzAt(x, dk.f, h)), main: dk.n === D.cmdDeck && s < 0 }); }
  const m = D.openings.find(o => o.main); D.door = { x: m.x, w: m.w, h: m.h, z: m.z, hz: m.hz, f: m.f };
  const cmd = D.decks[D.cmdDeck]; D.seat = [X1 - 9, cmd.f, 0]; D.spawn = [xm, cmd.f + 1, 2]; D.windows = [];
  D.lights = rooms.filter(r => r.type !== 'airlock').map(r => { const dk = D.decks[r.deck], z = r.full ? 0 : r.side * (ST_HW + W) / 2;
    return { p: [(r.x0 + r.x1) / 2, dk.f + ST_HD - 0.6, z], r: Math.max(20, (r.x1 - r.x0) * 1.1), c: r.type === 'reactor' ? [1, 0.6, 0.3] : r.type === 'garden' || r.type === 'greenhouse' ? [0.85, 1, 0.8] : [0.9, 0.95, 1] }; });
  for (const dk of D.decks) for (let x = X0 + 26; x < X1 - 26; x += 16) D.lights.push({ p: [x, dk.f + ST_HD - 0.5, 0], r: 10, c: [0.45, 0.47, 0.5] }); // the hallways
}
// which deck a height is on
// the room (or hallway) a point is in, as [x0, z0, x1, z1]; the camera stays inside it
function stationCell(D, q) {
  const { X0, X1, W } = D.station, k = stationDeck(D, q[1]), x = q[0], z = q[2];
  if (x >= X0 + 20 && x <= X1 - 24 && Math.abs(z) <= ST_HW) return [X0 + 20, -ST_HW, X1 - 24, ST_HW];
  for (const r of D.rooms) { if (r.deck !== k || x < r.x0 || x > r.x1) continue; if (r.full) return [r.x0, -W, r.x1, W]; if (z * r.side >= ST_HW) return r.side > 0 ? [r.x0, ST_HW, r.x1, W] : [r.x0, -W, r.x1, -ST_HW]; }
  return null;
}
const shipFloorAt = (D, y) => D.decks ? D.decks[stationDeck(D, y)].f : D.f;
const stationDeck = (D, y) => D.decks ? Math.max(0, Math.min(D.decks.length - 1, Math.floor((y - D.f + 0.5) / ST_P))) : 0;

// ---------- building the inside ----------
function shipStation(gl, id) {
  const D = shipDesign(id), S = D.S, { X0, X1, W, N } = D.station, c1 = hex(S.c1), c2 = hex(S.c2), c3 = hex(S.c3), C = h => hex(h);
  const fm = new MeshBuilder(), wm = new MeshBuilder(), dm = new MeshBuilder(), gm = new MeshBuilder(), bm = new MeshBuilder(), col = new MeshBuilder().collect();
  for (const m of [fm, wm, dm, gm, bm]) m.lowpoly = false;
  const WB0 = { monolith: '#3e3846', colossus: '#9a948c', hive: '#ecdcaa', starwhale: '#c4e2ee', ark: '#e2ecd4', bastion: '#bcb2a4', halcyon: '#f6f2ea', eclipse: '#d4d8ec', seraph: '#faf8fe' }[id] || '#dfe3e8', wallC = mixC(hex(WB0), c1, 0.06), wallD = shadeC(wallC, 0.78), ceilC = hex('#e4e6ea'), white = glowC([1, 0.97, 0.9, 1]);
  const solid = fn => { fn(dm); fn(col); }, SB = (x0, y0, z0, x1, y1, z1, c) => { dm.box(x0, y0, z0, x1, y1, z1, c); col.box(x0, y0, z0, x1, y1, z1, c); };
  const WB = (x0, y0, z0, x1, y1, z1, c = wallC) => { wm.box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), c); col.box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), c); };
  const rects = (hole, z0 = -W, z1 = W) => { if (!hole) return [[X0, z0, X1, z1]]; const [hx0, hz0, hx1, hz1] = hole; return [[X0, z0, hx0, z1], [hx1, z0, X1, z1], [hx0, z0, hx1, hz0], [hx0, hz1, hx1, z1]].filter(r => r[2] - r[0] > 0.01 && r[3] - r[1] > 0.01); };
  const band = k => k % 2 === 0 ? [-W + 1, -W + 6.5] : [W - 6.5, W - 1], RX0 = X0 + 2, RX1 = X0 + 18;
  const holeOf = k => k >= 0 && k < N - 1 ? [RX0, band(k)[0], RX1, band(k)[1]] : null; // the opening the stairs from deck k go up through
  const lanes = D.lifts;

  for (const dk of D.decks) {
    const k = dk.n, f = dk.f, H = ST_HD, top = f + H, dc = hex(dk.col), floorC = hex(dk.floor), trim = mixC(dc, wallD, 0.5);
    // floor (with the stair opening from the deck below) and ceiling (with the opening for the stairs going up)
    for (const [a, b, c, d] of rects(holeOf(k - 1))) { fm.quad([a, f, b], [a, f, d], [c, f, d], [c, f, b], floorC); col.quad([a, f, b], [a, f, d], [c, f, d], [c, f, b], floorC, false);
      for (let x = Math.ceil(a / 4) * 4; x < c; x += 4) fm.quad([x - 0.02, f + 0.004, b], [x - 0.02, f + 0.004, d], [x + 0.02, f + 0.004, d], [x + 0.02, f + 0.004, b], shadeC(floorC, 0.8)); }
    for (const [a, b, c, d] of rects(holeOf(k))) { wm.quad([a, top, b], [c, top, b], [c, top, d], [a, top, d], ceilC); col.quad([a, top, b], [c, top, b], [c, top, d], [a, top, d], ceilC, false); }
    if (holeOf(k)) { const [hx0, hz0, hx1, hz1] = holeOf(k); wm.box(hx0, top, hz0 - 0.05, hx1, f + ST_P, hz0, wallD); wm.box(hx0, top, hz1, hx1, f + ST_P, hz1 + 0.05, wallD); wm.box(hx0 - 0.05, top, hz0, hx0, f + ST_P, hz1, wallD); }
    // the outer walls, with the airlock doors cut into the sides
    WB(X0 - 0.3, f, -W, X0, top, W, wallD); WB(X1, f, -W, X1 + 0.3, top, W, wallD);
    for (const s of [-1, 1]) { const zw = s * W, za = Math.min(zw, zw + s * 0.3), zb = Math.max(zw, zw + s * 0.3), ax = X0 + 25;
      WB(X0, f, za, ax - 1.6, top, zb, wallD); WB(ax + 1.6, f, za, X1, top, zb, wallD); WB(ax - 1.6, f + 3.2, za, ax + 1.6, top, zb, wallD);
      dm.box(X0, f + 1.1, s > 0 ? zw - 0.05 : zw, X1, f + 1.25, s > 0 ? zw : zw + 0.05, trim, true, true); }
    // the hallway walls, rooms off each side, their doors and name signs
    const hx0 = X0 + 20, hx1 = X1 - 24;
    for (const r of D.rooms.filter(r => r.deck === k && !r.full)) {
      const s = r.side, zh = s * ST_HW, xd = (r.x0 + r.x1) / 2, dw = r.type === 'lifts' ? 2.6 : 1.6, dh = 3.4, za = Math.min(zh, zh + s * 0.25), zb = Math.max(zh, zh + s * 0.25);
      WB(r.x0, f, za, xd - dw, top, zb); WB(xd + dw, f, za, r.x1, top, zb); WB(xd - dw, f + dh, za, xd + dw, top, zb);
      WB(r.x0 - 0.12, f, Math.min(s * ST_HW, s * W), r.x0 + 0.12, top, Math.max(s * ST_HW, s * W)); if (r.x1 >= hx1 - 0.01 || r.type === 'lifts') WB(r.x1 - 0.12, f, Math.min(s * ST_HW, s * W), r.x1 + 0.12, top, Math.max(s * ST_HW, s * W));
      for (const e of [-1, 1]) gm.box(xd + e * dw - 0.06, f, Math.min(zh - s * 0.03, zh - s * 0.06), xd + e * dw + 0.06, f + dh, Math.max(zh - s * 0.03, zh - s * 0.06), glowC(dc), false, true);
      gm.box(xd - dw, f + dh - 0.06, Math.min(zh - s * 0.03, zh - s * 0.06), xd + dw, f + dh, Math.max(zh - s * 0.03, zh - s * 0.06), glowC(dc), false, true);
      signText(gm, r.title, [xd, f + dh + 0.85, zh - s * 0.02], [0, 0, -s], 0.075, glowC(dc), SHC.black); // over the door, from the hallway
      signText(gm, r.title, [xd, f + dh + 0.85, zh + s * 0.27], [0, 0, s], 0.06, glowC(dc), SHC.black); // and inside
      room(r, dk);
    }
    // the hallway: a light strip, trim, and the deck's name at the back
    for (let x = hx0 + 2; x < hx1 - 1; x += 5) gm.box(x, top - 0.05, -0.5, x + 3, top - 0.01, 0.5, white, false, true);
    for (const s of [-1, 1]) dm.box(hx0, f + 0.02, s * (ST_HW - 0.1) - 0.05, hx1, f + 0.035, s * (ST_HW - 0.1) + 0.05, glowC(dc), true, true);
    signText(gm, 'Deck ' + (k + 1) + ' ' + dk.name, [X0 + 0.02, f + 4.6, 0], [1, 0, 0], 0.11, glowC(dc), SHC.black);
    for (const s of [-1, 1]) signText(gm, 'Deck ' + (k + 1), [hx1 - 0.3, f + 4.8, s * (ST_HW - 0.02)], [0, 0, -s], 0.07, glowC(dc), SHC.black);
    // the big room at the front: a wall across with a wide opening off the hallway
    for (const s of [-1, 1]) WB(hx1 - 0.15, f, Math.min(s * (ST_HW + 0.25), s * W), hx1 + 0.15, top, Math.max(s * (ST_HW + 0.25), s * W));
    WB(hx1 - 0.15, f + 4.2, -ST_HW - 0.25, hx1 + 0.15, top, ST_HW + 0.25);
    signText(gm, dk.frontTitle, [hx1 - 0.17, f + 5.05, 0], [-1, 0, 0], 0.08, glowC(dc), SHC.black);
    room(D.rooms.find(r => r.deck === k && r.type === dk.front), dk);
    stairs(k, dk);
    for (const s of [-1, 1]) airlock(s, dk);
  }
  // things you placed yourself (each keeps the deck it was put on)
  for (const [k, x, z, r, y] of cabinDecor(id)) { const d = DECOR[k], cx = Math.max(X0 + 0.5, Math.min(X1 - 0.5, x)), cz = Math.max(-W + 0.4, Math.min(W - 0.4, z)), fy = shipFloorAt(D, y ?? D.decks[D.cmdDeck].f + 1);
    dm.push([cx, fy, cz], M4.rotY(r || 0)); d.f(dm, h => hex(h)); dm.pop();
    if (DECOR_SOLID(k)) { col.push([cx, fy, cz], M4.rotY(r || 0)); col.box(-d.b[0], 0, -d.b[1], d.b[0], d.b[2], d.b[1], SHC.dark); col.pop(); } }
  shipNoFlat(col.tris);
  return { floor: fm.build(gl), walls: wm.build(gl), deco: dm.build(gl), glow: gm.build(gl), belt: bm.build(gl), tris: col.tris, D };

  // ---- stairs at the back: one flight up to the next deck, rails round the opening above ----
  function stairs(k, dk) {
    const f = dk.f, dc = hex(dk.col);
    signText(gm, 'Stairs', [X0 + 10, f + ST_HD - 0.5, 0], [1, 0, 0], 0.06, glowC(dc), SHC.black);
    if (k < N - 1) { const [z0, z1] = band(k), zi = k % 2 === 0 ? z1 : z0, rise = ST_P, run = RX1 - RX0, y = x => f + (x - RX0) / run * rise;
      fm.quad([RX0, f + 0.01, z0], [RX0, f + 0.01, z1], [RX1, f + rise, z1], [RX1, f + rise, z0], mixC(hex(dk.floor), SHC.metal, 0.4)); col.quad([RX0, f + 0.01, z0], [RX0, f + 0.01, z1], [RX1, f + rise, z1], [RX1, f + rise, z0], SHC.metal, false);
      for (let x = RX0 + 0.25; x < RX1; x += 0.5) dm.box(x, y(x) - 0.02, z0 + 0.1, x + 0.06, y(x) + 0.05, z1 - 0.1, k % 2 ? SHC.warn : SHC.dark, true, true); // the step edges
      // the side towards the room: a wall up to a handrail, all the way down to the floor
      const q = [[RX0, f, zi], [RX1, f, zi], [RX1, f + rise + 1.1, zi], [RX0, f + 1.1, zi]]; wm.quad(q[0], q[1], q[2], q[3], wallD); wm.quad(q[0], q[3], q[2], q[1], wallD); col.quad(q[0], q[1], q[2], q[3], wallD, false);
      dm.caps([RX0, f + 1.15, zi], [RX1, f + rise + 1.15, zi], 0.06, 0.06, 8, glowC(dc));
      signText(gm, 'Up to deck ' + (k + 2), [RX0 - 1.95 + 0.02, f + 2.6, (z0 + z1) / 2], [1, 0, 0], 0.05, glowC(hex(D.decks[k + 1].col)), SHC.black); }
    if (k > 0) { const [z0, z1] = band(k - 1), zi = k % 2 === 1 ? z1 : z0; // rails round the opening the stairs come up through
      SB(RX0, dk.f, Math.min(zi, zi + (zi > 0 ? 0.12 : -0.12)), RX1, dk.f + 1.1, Math.max(zi, zi + (zi > 0 ? 0.12 : -0.12)), SHC.steel);
      SB(RX0 - 0.12, dk.f, z0, RX0, dk.f + 1.1, z1, SHC.steel); }
  }
  // ---- an airlock: warning stripes, lockers for suits, and the way out ----
  function airlock(s, dk) {
    const f = dk.f, x0 = X0 + 20, x1 = X0 + 30, ax = X0 + 25, zw = s * W, dc = hex(dk.col);
    for (let k = 0; k < 8; k++) dm.box(ax - 1.6 + k * 0.4, f + 0.005, Math.min(zw - s * 1.5, zw), ax - 1.4 + k * 0.4, f + 0.015, Math.max(zw - s * 1.5, zw), k % 2 ? SHC.black : SHC.warn, true, true);
    signText(gm, 'Airlock', [ax, f + 4.1, zw - s * 0.02], [0, 0, -s], 0.07, glowC(hex('#ff5a4a')), SHC.black);
    for (let j = 0; j < 4; j++) { const x = x0 + 0.8 + j * 1.1; solid(m => m.box(x - 0.5, f, s > 0 ? ST_HW + 0.3 : -ST_HW - 1, x + 0.5, f + 2.2, s > 0 ? ST_HW + 1 : -ST_HW - 0.3, SHC.steel));
      gm.box(x - 0.3, f + 1.7, s > 0 ? ST_HW + 1 : -ST_HW - 1.02, x + 0.3, f + 1.78, s > 0 ? ST_HW + 1.02 : -ST_HW - 1, glowC(dc), false, true); }
    for (let j = 0; j < 3; j++) { const x = x1 - 1 - j * 1.4, z = s * (ST_HW + 0.9); dm.cyl(x, f + 1.9, z, 0.32, 0.32, 0.55, 12, SHC.white); dm.sph([x, f + 2.6, z], 0.3, 12, [0.2, 0.3, 0.4, 0.9]); dm.cyl(x, f + 0.6, z, 0.36, 0.3, 1.3, 12, SHC.white); }
    gm.box(ax - 1.7, f + 3.25, Math.min(zw - s * 0.05, zw - s * 0.08), ax + 1.7, f + 3.35, Math.max(zw - s * 0.05, zw - s * 0.08), glowC(hex('#ff5a4a')), false, true);
  }

  // ---- a room's things. Side rooms use a frame where a runs along the room and b goes in from the hallway wall ----
  function room(r, dk) {
    if (!r) return; const f = dk.f, dc = hex(dk.col), t = r.type;
    if (r.full) return front(r, dk);
    const s = r.side, Lr = r.x1 - r.x0, Dp = W - ST_HW, door = Lr / 2;
    const frame = m => { if (s > 0) m.push([r.x0, f, ST_HW]); else m.push([r.x1, f, -ST_HW], M4.rotY(Math.PI)); };
    const IN = fn => { for (const m of [dm, gm, col]) frame(m); fn(); for (const m of [dm, gm, col]) m.pop(); };
    const clear = (a, b, rr = 1) => !(Math.abs(a - door) < 2.6 + rr && b < 4.5 + rr);
    const box = (a0, y0, b0, a1, y1, b1, c, solidToo = true) => { dm.box(a0, y0, b0, a1, y1, b1, c); if (solidToo) col.box(a0, y0, b0, a1, y1, b1, c); };
    const deco = (k, a, b, rot = 0, sc = 1, solidToo = true) => { const d = DECOR[k]; dm.push([a, 0, b], M4.rotY(rot), sc); d.f(dm, C); dm.pop(); if (solidToo && DECOR_SOLID(k)) { col.push([a, 0, b], M4.rotY(rot), sc); col.box(-d.b[0], 0, -d.b[1], d.b[0], d.b[2], d.b[1], SHC.dark); col.pop(); } };
    const glow = (a0, y0, b0, a1, y1, b1, c) => gm.box(a0, y0, b0, a1, y1, b1, glowC(c), false, true);
    const R = k => { const v = Math.sin((r.x0 * 13.1 + k * 7.7 + dk.n * 31) * 12.9898) * 43758.5453; return v - Math.floor(v); };
    IN(() => {
      for (let a = 3; a < Lr - 2; a += 6) for (let b = 3; b < Dp - 1; b += 6) glow(a - 1.2, ST_HD - 0.05, b - 0.6, a + 1.2, ST_HD - 0.01, b + 0.6, [1, 0.97, 0.9, 1]); // ceiling lights
      box(0.3, 1.1, Dp - 0.06, Lr - 0.3, 1.22, Dp, mixC(dc, SHC.metal, 0.5), false);
      if (t === 'cargo') { for (let a = 2; a < Lr - 2; a += 2.4) for (const b of [Dp - 1.2, 1.2]) { if (!clear(a, b, 0.6)) continue; const n = 1 + Math.floor(R(a + b) * 4), cc = C(['#9a7250', '#5a6a7a', '#c87a3a', '#4a7a5a', '#8a8a92'][Math.floor(R(a * 3 + b) * 5)]);
          for (let q = 0; q < n; q++) { dm.push([a, q * 1.12, b], M4.rotY(R(a + q) * 0.3 - 0.15)); DECOR.crate.f(dm, () => cc); dm.pop(); } col.box(a - 0.6, 0, b - 0.6, a + 0.6, n * 1.12, b + 0.6, SHC.dark); }
        for (let a = 4; a < Lr - 4; a += 7) if (clear(a, Dp / 2, 1.5)) { box(a - 1.5, 0, Dp / 2 - 1, a + 1.5, 0.15, Dp / 2 + 1, C('#8a6a4a')); for (let q = 0; q < 3; q++) box(a - 1.3 + q * 0.95, 0.15, Dp / 2 - 0.8, a - 0.5 + q * 0.95, 0.95, Dp / 2 + 0.8, C(['#c87a3a', '#5a6a7a', '#4a7a5a'][q])); }
        box(Lr - 3.5, 0, 5, Lr - 1, 1.2, 6.6, SHC.warn); box(Lr - 3.4, 1.2, 5.1, Lr - 2.2, 2.2, 6.5, SHC.dark); box(Lr - 1, 0.1, 5.3, Lr - 0.2, 0.2, 6.3, SHC.steel, false); }
      else if (t === 'workshop') { for (let a = 2; a < Lr - 2; a += 4.5) { box(a - 1.6, 0, Dp - 1.3, a + 1.6, 0.95, Dp - 0.2, C('#6a5a4a')); box(a - 1.6, 0.95, Dp - 1.3, a + 1.6, 1.0, Dp - 0.2, SHC.steel, false);
          box(a - 1.5, 1.6, Dp - 0.12, a + 1.5, 3, Dp - 0.06, C('#3a3e46'), false); for (let q = 0; q < 6; q++) box(a - 1.3 + q * 0.5, 1.9 + (q % 2) * 0.4, Dp - 0.16, a - 1.15 + q * 0.5, 2.6 + (q % 3) * 0.1, Dp - 0.12, [SHC.warn, C('#c83a3a'), SHC.steel][q % 3], false);
          dm.cyl(a - 0.8, 1.0, Dp - 0.8, 0.15, 0.15, 0.3, 10, C('#c83a3a')); dm.box(a + 0.3, 1.0, Dp - 0.9, a + 1, 1.12, Dp - 0.5, SHC.dark); }
        const am = Lr * 0.5 + 6; if (clear(am, 6, 1)) { box(am - 0.8, 0, 5.2, am + 0.8, 0.5, 6.8, SHC.dark); dm.cyl(am, 0.5, 6, 0.25, 0.25, 1.4, 10, SHC.warn); dm.caps([am, 1.9, 6], [am + 1.2, 2.6, 6 - 0.5], 0.18, 0.15, 8, SHC.warn); dm.caps([am + 1.2, 2.6, 5.5], [am + 1.8, 1.7, 5.2], 0.14, 0.1, 8, SHC.warn); glow(am + 1.75, 1.6, 5.1, am + 1.85, 1.7, 5.3, [1, 0.6, 0.2, 1]); }
        for (let a = 4; a < Lr - 3; a += 8) if (clear(a, Dp * 0.45, 1)) { box(a - 0.4, 0, Dp * 0.45 - 0.4, a + 0.4, 0.9, Dp * 0.45 + 0.4, SHC.steel); dm.sph([a, 1.4, Dp * 0.45], [0.7, 0.22, 0.7], 14, SHC.white); for (const e of [-1, 1]) for (const g of [-1, 1]) dm.cyl(a + e * 0.6, 1.5, Dp * 0.45 + g * 0.6, 0.22, 0.22, 0.04, 10, SHC.dark); } }
      else if (t === 'storage' || t === 'tools') { for (let b = 3; b < Dp - 1; b += 3.4) for (let a = 1.5; a < Lr - 1.5; a += 2.2) { if (!clear(a, b, 0.4)) continue; dm.push([a, 0, b]); DECOR.shelf.f(dm, () => t === 'tools' ? C('#4a5058') : C('#7a5a42')); dm.pop(); col.box(a - 0.9, 0, b - 0.25, a + 0.9, 1.9, b + 0.25, SHC.dark);
          if (t === 'tools') for (let q = 0; q < 3; q++) box(a - 0.7 + q * 0.5, 0.42 + q * 0.47, b - 0.2, a - 0.4 + q * 0.5, 0.62 + q * 0.47, b + 0.1, [SHC.warn, C('#c83a3a'), C('#3a7ac8')][q], false); } }
      else if (t === 'fuel') { for (let a = 3; a < Lr - 2; a += 5) for (const b of [Dp - 2.4, 4]) { if (!clear(a, b, 1.3)) continue; box(a - 1.6, 0, b - 1.6, a + 1.6, 0.3, b + 1.6, SHC.dark); dm.cyl(a, 0.3, b, 1.4, 1.4, 4.2, 18, b > 5 ? C('#c83a3a') : C('#e8e8e8')); dm.sph([a, 4.5, b], [1.4, 0.5, 1.4], 16, b > 5 ? C('#c83a3a') : C('#e8e8e8')); col.box(a - 1.4, 0, b - 1.4, a + 1.4, 4.9, b + 1.4, SHC.dark);
          for (let q = 0; q < 5; q++) dm.box(a - 1.42, 1 + q * 0.6, b - 1.42, a + 1.42, 1.1 + q * 0.6, b + 1.42, q % 2 ? SHC.black : SHC.warn, true, true); }
        dm.caps([2, 4.9, Dp - 2.4], [Lr - 2, 4.9, Dp - 2.4], 0.25, 0.25, 8, SHC.steel); glow(Lr - 1.2, 1.2, Dp - 0.1, Lr - 0.4, 2.2, Dp - 0.05, [1, 0.3, 0.2, 1]); }
      else if (t === 'dock') { const a = Lr / 2, b = Dp * 0.6; dm.cyl(a, 0.006, b, 6, 6, 0.01, 32, SHC.warn, false); dm.cyl(a, 0.01, b, 5.7, 5.7, 0.01, 32, hex(dk.floor), false); dm.push([a, 1.6, b], M4.rotY(0.3), 0.75); DECOR_SHUTTLE(dm, c1, c2); dm.pop(); col.box(a - 4.6, 0, b - 2.2, a + 4.6, 2.9, b + 2.2, c1);
        for (let q = 0; q < 4; q++) glow(a - 7 + q * 4.6, 0.01, b - 6.5, a - 5.5 + q * 4.6, 0.02, b - 6.2, dc); box(1, 0, Dp - 2.5, 3.5, 1.1, Dp - 0.3, SHC.dark); glow(1.2, 1.1, Dp - 2.3, 3.3, 1.12, Dp - 0.5, [0.4, 0.9, 1, 1]); }
      else if (t === 'engine' || t === 'power' || t === 'coolant' || t === 'control') {
        if (t === 'engine') for (let a = 6; a < Lr - 4; a += 11) { const b = Dp * 0.55; if (!clear(a, b, 3)) continue; box(a - 3, 0, b - 2.2, a + 3, 0.5, b + 2.2, SHC.dark); dm.push([a, 2.4, b], M4.rotZ(Math.PI / 2)); dm.lathe([[1.7, -2.6], [1.9, -1.5], [1.9, 1.5], [1.4, 2.6], [0, 2.6]], 22, mixC(c1, SHC.metal, 0.4), 0.15); dm.pop(); col.box(a - 2.6, 0, b - 1.9, a + 2.6, 4.3, b + 1.9, SHC.dark);
          for (let q = -2; q <= 2; q++) glow(a + q * 0.9 - 0.1, 0.5, b - 1.95, a + q * 0.9 + 0.1, 4.2, b - 1.9, [1, 0.6, 0.25, 1]); dm.caps([a, 4.2, b], [a, ST_HD, b], 0.35, 0.35, 10, SHC.steel); }
        if (t === 'power') for (let b = 3; b < Dp - 1; b += 3.2) for (let a = 1.6; a < Lr - 1.5; a += 1.8) { if (!clear(a, b, 0.5)) continue; box(a - 0.75, 0, b - 0.55, a + 0.75, 2.3, b + 0.55, C('#2e323a'));
          for (let q = 0; q < 4; q++) glow(a - 0.55, 0.4 + q * 0.45, b - 0.57, a - 0.55 + 1.1 * (0.3 + 0.7 * R(a * 7 + b + q)), 0.6 + q * 0.45, b - 0.56, q === 3 ? [1, 0.8, 0.2, 1] : [0.3, 1, 0.5, 1]); }
        if (t === 'coolant') { for (let a = 3; a < Lr - 2; a += 6) { const b = Dp - 2.5; if (!clear(a, b, 1.5)) continue; dm.cyl(a, 0, b, 1.6, 1.6, 4.6, 18, C('#dfe6ee')); glow(a - 1.62, 0.6, b - 0.35, a - 1.58, 4, b + 0.35, [0.3, 0.8, 1, 1]); col.box(a - 1.6, 0, b - 1.6, a + 1.6, 4.6, b + 1.6, SHC.dark); }
          for (const y of [4.9, 5.5]) dm.caps([0.5, y, Dp - 2.5], [Lr - 0.5, y, Dp - 2.5], 0.3, 0.3, 10, y > 5 ? C('#3a7ac8') : SHC.steel); for (let a = 5; a < Lr - 3; a += 9) if (clear(a, 5, 1)) { box(a - 0.9, 0, 4.2, a + 0.9, 1.4, 5.8, C('#3a7ac8')); dm.cyl(a, 1.4, 5, 0.5, 0.5, 0.5, 12, SHC.steel); } }
        if (t === 'control') { for (let j = 0; j < 3; j++) { const b = 4 + j * 3; for (let a = 3; a < Lr - 3; a += 2.4) { if (!clear(a, b, 0.6)) continue; box(a - 1, 0, b - 0.4, a + 1, 0.95, b + 0.4, SHC.dark); dm.push([a, 0.95, b], M4.rotX(-0.4)); dm.box(-0.9, 0, -0.35, 0.9, 0.06, 0.35, SHC.black); gm.box(-0.8, 0.06, -0.3, 0.8, 0.07, 0.3, glowC(j === 1 ? [1, 0.6, 0.3, 1] : [0.3, 0.9, 1, 1]), false, true); dm.pop(); deco('chair', a, b - 1, Math.PI); } }
          box(2, 1.2, Dp - 0.15, Lr - 2, 4.6, Dp - 0.05, SHC.black, false); glow(2.2, 1.4, Dp - 0.16, Lr - 2.2, 4.4, Dp - 0.15, [0.1, 0.2, 0.35, 1]); for (let q = 0; q < 6; q++) glow(3 + q * (Lr - 6) / 6, 2 + R(q) * 1.5, Dp - 0.17, 3 + q * (Lr - 6) / 6 + 2, 2.1 + R(q) * 1.5, Dp - 0.165, [1, 0.6, 0.3, 1]); }
        dm.caps([0.5, ST_HD - 0.6, 1.5], [Lr - 0.5, ST_HD - 0.6, 1.5], 0.2, 0.2, 8, SHC.warn); dm.caps([0.5, ST_HD - 0.9, Dp - 0.6], [Lr - 0.5, ST_HD - 0.9, Dp - 0.6], 0.3, 0.3, 8, SHC.steel); }
      else if (t === 'maproom') { const a = Lr / 2, b = Dp * 0.55; box(a - 2.2, 0, b - 2.2, a + 2.2, 1, b + 2.2, SHC.dark); dm.cyl(a, 1, b, 2, 2, 0.05, 28, SHC.black); gm.cyl(a, 1.05, b, 1.9, 1.9, 0.01, 28, glowC([0.2, 0.5, 0.8, 1]), false);
        gm.sph([a, 2.3, b], 0.8, 18, glowC([0.4, 0.8, 1, 1]), 0); gm.tor([a, 2.3, b], 1.25, 0.02, 32, 4, glowC([1, 0.8, 0.4, 1])); for (let q = 0; q < 6; q++) { const g = q / 6 * 6.283; deco('chair', a + Math.cos(g) * 3.2, b + Math.sin(g) * 3.2, -g - Math.PI / 2); }
        box(2, 1.2, Dp - 0.15, Lr - 2, 4.8, Dp - 0.05, SHC.black, false); for (let q = 0; q < 40; q++) glow(2.5 + R(q) * (Lr - 5), 1.5 + R(q + 50) * 3, Dp - 0.16, 2.6 + R(q) * (Lr - 5), 1.6 + R(q + 50) * 3, Dp - 0.155, q % 5 ? [1, 1, 1, 1] : [1, 0.7, 0.3, 1]); }
      else if (t === 'comms') { for (let a = 2.5; a < Lr - 2; a += 3) { box(a - 1.2, 0, Dp - 1.2, a + 1.2, 0.95, Dp - 0.2, SHC.dark); for (const e of [-0.6, 0.6]) { box(a + e - 0.5, 1.3, Dp - 0.5, a + e + 0.5, 2.0, Dp - 0.42, SHC.black, false); glow(a + e - 0.45, 1.35, Dp - 0.52, a + e + 0.45, 1.95, Dp - 0.5, [0.2, 0.9, 0.5, 1]); } deco('chair', a, Dp - 2, Math.PI); }
        const a = Lr * 0.3, b = Dp * 0.4; if (clear(a, b, 1)) { box(a - 0.6, 0, b - 0.6, a + 0.6, 0.6, b + 0.6, SHC.steel); dm.cyl(a, 0.6, b, 0.08, 0.08, 2.4, 6, SHC.steel); dm.push([a, 3.1, b], M4.rotX(-0.8)); dm.lathe([[0, 0], [0.8, 0.25], [1.2, 0.6], [1.15, 0.64], [0, 0.1]], 20, SHC.white, 0.2); dm.pop(); } }
      else if (t === 'captain') { deco('bed', 3, Dp - 2, Math.PI); deco('rug', Lr * 0.45, Dp * 0.55); deco('shelf', Lr - 1.5, Dp - 0.6, 0); deco('globe', Lr - 4, Dp - 1.2); deco('plantbig', 1.2, 4.6); deco('lamp', 5, Dp - 0.6);
        box(Lr * 0.45 - 1.4, 0, Dp * 0.3 - 0.6, Lr * 0.45 + 1.4, 0.8, Dp * 0.3 + 0.6, C('#6a4a32')); deco('chair', Lr * 0.45, Dp * 0.3 + 1.2, 0); deco('trophy', Lr - 1.2, 4.6); deco('poster', Lr * 0.7, Dp - 0.05, Math.PI); deco('tank', Lr * 0.2, Dp - 0.6, Math.PI); }
      else if (t === 'security') { for (let a = 1.2; a < Lr * 0.4; a += 1.1) box(a - 0.5, 0, Dp - 0.8, a + 0.5, 2.1, Dp - 0.1, C('#4a5a6a')); for (let q = 0; q < 3; q++) { const a0 = Lr * 0.55 + q * 3; box(a0, 0, Dp - 3, a0 + 0.1, ST_HD, Dp, SHC.steel); for (let z = Dp - 2.9; z < Dp; z += 0.35) dm.cyl(a0 + 0.05, 0, z, 0.03, 0.03, 3, 6, SHC.steel); }
        box(Lr * 0.3 - 1.5, 0, 5, Lr * 0.3 + 1.5, 0.95, 6, SHC.dark); for (let q = 0; q < 6; q++) { box(Lr * 0.3 - 1.5 + q * 0.5, 2, 3.8, Lr * 0.3 - 1.05 + q * 0.5, 2.35, 3.85, SHC.black, false); glow(Lr * 0.3 - 1.48 + q * 0.5, 2.02, 3.79, Lr * 0.3 - 1.07 + q * 0.5, 2.33, 3.8, [0.3, 0.7, 1, 1]); } deco('chair', Lr * 0.3, 6.8, Math.PI); }
      else if (t === 'briefing') { box(1, 1.2, Dp - 0.15, Lr - 1, 4.4, Dp - 0.05, SHC.black, false); glow(1.2, 1.4, Dp - 0.16, Lr - 1.2, 4.2, Dp - 0.15, [0.15, 0.3, 0.5, 1]); signText(gm, r.title, [Lr / 2, 3.6, Dp - 0.2], [0, 0, -1], 0.07, glowC([1, 1, 1, 1]));
        box(Lr / 2 - 0.5, 0, Dp - 2.6, Lr / 2 + 0.5, 1.1, Dp - 2, C('#6a4a32')); for (let b = 4.5; b < Dp - 4; b += 1.6) for (let a = 2; a < Lr - 2; a += 1.2) if (clear(a, b, 0.4)) deco('chair', a, b, Math.PI); }
      else if (t === 'greenhouse' || t === 'hydro' || t === 'flowers' || t === 'orchard' || t === 'seedlab') {
        dm.box(0.2, 0.002, 0.2, Lr - 0.2, 0.012, Dp - 0.2, t === 'orchard' || t === 'flowers' ? C('#4a8a3a') : C('#5a4a36'), false, true);
        for (let a = 2; a < Lr - 2; a += 4) glow(a - 1.4, ST_HD - 0.08, 1, a + 1.4, ST_HD - 0.03, Dp - 1, t === 'hydro' ? [0.85, 0.4, 1, 1] : [1, 0.95, 0.75, 1]);
        if (t === 'greenhouse') for (let b = 3.5; b < Dp - 1; b += 3) for (let a = 2; a < Lr - 3; a += 5) { if (!clear(a + 1.5, b, 1)) continue; box(a, 0, b - 0.6, a + 3.5, 0.7, b + 0.6, C('#8a6a4a')); dm.box(a + 0.1, 0.7, b - 0.5, a + 3.4, 0.72, b + 0.5, C('#4a3a2a'));
          for (let q = 0; q < 6; q++) { const x = a + 0.3 + q * 0.55, h = 0.4 + R(a + q + b) * 0.6; dm.cyl(x, 0.72, b, 0.03, 0.03, h, 5, C('#3a7a3a')); dm.sph([x, 0.72 + h, b], [0.22, 0.18, 0.22], 8, q % 3 ? C('#5aa84a') : C(['#e85a5a', '#e8c040', '#8a5ae8'][Math.floor(R(q + b) * 3)]), 0.2); } }
        if (t === 'hydro') for (let b = 3; b < Dp - 1; b += 2.6) for (let a = 1.5; a < Lr - 3; a += 4) { if (!clear(a + 1.5, b, 0.5)) continue; for (let lv = 0; lv < 3; lv++) { const y = 0.5 + lv * 1.2; box(a, y, b - 0.4, a + 3, y + 0.1, b + 0.4, SHC.steel, lv === 0); glow(a + 0.1, y + 0.9, b - 0.3, a + 2.9, y + 0.93, b + 0.3, [0.85, 0.4, 1, 1]);
          for (let q = 0; q < 8; q++) dm.sph([a + 0.2 + q * 0.37, y + 0.2, b + (q % 2 ? 0.15 : -0.15)], [0.16, 0.12, 0.16], 6, C('#6ac85a'), 0.2); } for (const e of [0, 3]) box(a + e - 0.05, 0, b - 0.45, a + e + 0.05, 3.5, b + 0.45, SHC.steel); }
        if (t === 'flowers') { for (let a = 2; a < Lr - 2; a += 3.2) for (let b = 3.5; b < Dp - 1; b += 3.2) { if (!clear(a, b, 1)) continue; dm.cyl(a, 0, b, 1.1, 1.1, 0.5, 16, C('#c8b8a0')); dm.cyl(a, 0.5, b, 1, 1, 0.02, 16, C('#4a3a2a')); col.box(a - 1, 0, b - 1, a + 1, 0.5, b + 1, SHC.dark);
          for (let q = 0; q < 10; q++) { const g = q * 2.4, rr = 0.25 + R(q + a) * 0.6, x = a + Math.cos(g) * rr, z = b + Math.sin(g) * rr; dm.cyl(x, 0.52, z, 0.02, 0.02, 0.35, 4, C('#3a7a3a')); dm.sph([x, 0.9, z], 0.12, 6, C(['#ff6a8a', '#ffd24a', '#b88aff', '#ffffff', '#ff8a3a'][Math.floor(R(q * 3 + b) * 5)]), 0.2); } }
          deco('bench', Lr / 2 + 4, 4.2, Math.PI); }
        if (t === 'orchard') { for (let a = 3; a < Lr - 2; a += 5) for (let b = 4; b < Dp - 1.5; b += 5) { if (!clear(a, b, 1.5)) continue; dm.cyl(a, 0, b, 0.9, 1, 0.5, 14, C('#8a6a4a')); leafyTree(dm, a, 0.5, b, 0.7 + R(a + b) * 0.25, '#4f9e48', R(a * b), { fruit: '#e8503a' }); col.box(a - 0.9, 0, b - 0.9, a + 0.9, 4, b + 0.9, SHC.dark); }
          deco('bench', 3, 3.2, Math.PI); dm.box(Lr - 3, 0, 3, Lr - 1.5, 0.7, 4, C('#8a6a4a')); for (let q = 0; q < 6; q++) dm.sph([Lr - 2.9 + q * 0.25, 0.8, 3.5], 0.14, 6, C(q % 2 ? '#e85a3a' : '#ffb03a'), 0.2); }
        if (t === 'seedlab') { for (let a = 2.5; a < Lr - 2; a += 4) { box(a - 1.6, 0, Dp - 1.2, a + 1.6, 0.95, Dp - 0.2, SHC.white); for (let q = 0; q < 8; q++) { dm.cyl(a - 1.4 + q * 0.4, 0.95, Dp - 0.7, 0.12, 0.12, 0.3, 10, [0.7, 0.9, 0.95, 0.5]); dm.sph([a - 1.4 + q * 0.4, 1.05, Dp - 0.7], 0.07, 6, C(['#8a6a3a', '#d8c070', '#5a3a2a'][q % 3]), 0); }
            dm.box(a + 0.6, 0.95, Dp - 1, a + 0.9, 1.5, Dp - 0.8, SHC.dark); } deco('fridge', 1.2, 4, Math.PI / 2); deco('shelf', Lr - 1.5, 4.5, -Math.PI / 2); for (let b = 5; b < Dp - 3; b += 3) if (clear(Lr / 2, b, 1)) { box(Lr / 2 - 1.8, 0, b - 0.6, Lr / 2 + 1.8, 0.95, b + 0.6, SHC.white); deco('chair', Lr / 2 - 1, b + 1.1, 0); } } }
      else if (t === 'quarters') { for (let a = 2; a < Lr - 2; a += 3) { box(a - 1.05, 0.3, Dp - 2.1, a + 1.05, 0.45, Dp - 0.1, SHC.trim); dm.rbox(a - 1, 0.45, Dp - 2.05, a + 1, 0.65, Dp - 0.15, C('#eceef2')); dm.rbox(a - 0.8, 0.62, Dp - 2, a + 0.8, 0.72, Dp - 1.1, hex(['#4a6ab0', '#b04a6a', '#4ab06a', '#b0904a'][Math.floor(R(a) * 4)]));
          box(a - 1.05, 1.7, Dp - 2.1, a + 1.05, 1.85, Dp - 0.1, SHC.trim); dm.rbox(a - 1, 1.85, Dp - 2.05, a + 1, 2.05, Dp - 0.15, C('#eceef2')); for (const e of [-1.05, 1.05]) box(a + e - 0.05, 0, Dp - 2.1, a + e + 0.05, 2.6, Dp - 0.1, SHC.steel); glow(a - 0.8, 1.6, Dp - 0.12, a + 0.8, 1.64, Dp - 0.1, [1, 0.8, 0.5, 1]); }
        for (let a = 1.5; a < Lr - 1; a += 1.1) if (clear(a, 1, 0.3)) box(a - 0.5, 0, 0.15, a + 0.5, 2.1, 0.75, C('#5a6a7a')); deco('rug', Lr / 2, Dp * 0.45); }
      else if (t === 'mess') { for (let a = 4; a < Lr - 3; a += 7) for (let b = 4.5; b < Dp - 2; b += 4) { if (!clear(a, b, 2)) continue; box(a - 2.6, 0.75, b - 0.6, a + 2.6, 0.85, b + 0.6, C('#d8dce2')); dm.box(a - 2.4, 0, b - 0.1, a + 2.4, 0.75, b + 0.1, SHC.steel);
          for (const e of [-1, 1]) box(a - 2.4, 0.42, b + e * 1.05 - 0.2, a + 2.4, 0.5, b + e * 1.05 + 0.2, C('#a87a50')); for (let q = 0; q < 4; q++) dm.cyl(a - 1.8 + q * 1.2, 0.85, b, 0.2, 0.18, 0.05, 10, SHC.white); }
        box(1, 0, Dp - 1, Lr - 1, 1, Dp - 0.1, SHC.steel); for (let a = 2; a < Lr - 2; a += 1.5) dm.box(a - 0.5, 1, Dp - 0.9, a + 0.5, 1.08, Dp - 0.2, C(['#e8a040', '#8ad85a', '#e85a5a'][Math.floor(R(a) * 3)])); glow(1, 2.4, Dp - 0.08, Lr - 1, 2.5, Dp - 0.05, dc); }
      else if (t === 'galley') { box(0.5, 0, Dp - 0.8, Lr - 0.5, 0.95, Dp - 0.1, C('#e8ecf0')); dm.box(0.5, 0.95, Dp - 0.85, Lr - 0.5, 1.02, Dp - 0.1, C('#3a3e46')); for (let a = 2; a < Lr - 2; a += 3) { dm.cyl(a, 1.02, Dp - 0.45, 0.2, 0.2, 0.25, 10, SHC.steel); glow(a + 0.7, 1.03, Dp - 0.6, a + 1.1, 1.04, Dp - 0.3, [1, 0.35, 0.2, 1]); }
        for (let a = 1.5; a < Lr; a += 5) deco('fridge', a, Dp - 0.5, Math.PI); box(Lr / 2 - 3, 0, Dp * 0.5 - 0.8, Lr / 2 + 3, 0.95, Dp * 0.5 + 0.8, C('#4a5058')); dm.box(Lr / 2 - 3.1, 0.95, Dp * 0.5 - 0.9, Lr / 2 + 3.1, 1.02, Dp * 0.5 + 0.9, C('#e8ecf0'));
        for (let q = 0; q < 6; q++) dm.cyl(Lr / 2 - 2.5 + q, 0, Dp * 0.5 - 1.3, 0.2, 0.2, 0.7, 8, C('#c8503a')); for (let a = 2; a < Lr - 2; a += 2.5) dm.box(a - 0.8, 2.2, Dp - 0.5, a + 0.8, 3, Dp - 0.1, C('#d8dce2')); }
      else if (t === 'lounge') { deco('rug', Lr / 2, Dp * 0.55, 0, 1.6); for (const e of [-1, 1]) deco('sofa', Lr / 2 + e * 3.6, Dp * 0.55, e * Math.PI / 2); deco('sofa', Lr / 2, Dp * 0.55 + 2.8, Math.PI); deco('table', Lr / 2, Dp * 0.55); deco('screen', Lr / 2, Dp - 0.2, Math.PI, 1.3);
        deco('plantbig', 1.2, Dp - 1.2); deco('plantbig', Lr - 1.2, Dp - 1.2); deco('arcade', 1.4, 5); deco('arcade', 1.4, 6.6); deco('lamp', Lr - 1.5, 4.5); deco('tank', Lr - 1.2, Dp * 0.5, -Math.PI / 2); deco('poster', 0.06, Dp * 0.6, Math.PI / 2); }
      else if (t === 'gym') { for (let a = 2; a < Lr - 2; a += 2.6) { box(a - 0.5, 0, Dp - 2.4, a + 0.5, 0.25, Dp - 0.4, SHC.dark); dm.box(a - 0.45, 0.25, Dp - 2.3, a + 0.45, 0.28, Dp - 0.5, C('#2a2a2e')); for (const e of [-0.45, 0.45]) dm.cyl(a + e, 0.25, Dp - 0.6, 0.04, 0.04, 1.1, 6, SHC.steel); box(a - 0.5, 1.2, Dp - 0.75, a + 0.5, 1.6, Dp - 0.55, SHC.black, false); glow(a - 0.4, 1.25, Dp - 0.77, a + 0.4, 1.55, Dp - 0.76, [0.3, 1, 0.5, 1]); }
        for (let q = 0; q < 3; q++) { const a = 3 + q * 4, b = 5; if (!clear(a, b, 1)) continue; dm.box(a - 1.2, 0.005, b - 1.8, a + 1.2, 0.04, b + 1.8, C(['#3a6ab0', '#b04a4a', '#4ab06a'][q]), false, true); }
        const a = Lr - 4; dm.cyl(a, 0, 5, 0.5, 0.5, 0.1, 12, SHC.dark); dm.caps([a, ST_HD, 5], [a, 2.8, 5], 0.03, 0.03, 4, SHC.steel); dm.caps([a, 2.8, 5], [a, 1, 5], 0.35, 0.35, 12, C('#c83a3a')); box(Lr - 7, 0, 8, Lr - 2, 1.3, 8.6, SHC.steel); for (let q = 0; q < 6; q++) dm.cyl(Lr - 6.5 + q * 0.8, 1.3, 8.3, 0.12, 0.12, 0.25, 10, SHC.dark); }
      else if (t === 'lifts') lifts(r, dk);
    });
  }
  // ---- the lift room: a conveyor belt for each deck, running into a glass shaft ----
  function lifts(r, dk) {
    const f = dk.f; dm.pop(); gm.pop(); col.pop(); // this room is built in ship space
    for (let j = 0; j < N; j++) { const lx = lanes.lanes[j], here = j === dk.n, tc = hex(D.decks[j].col), z0 = lanes.z0, z1 = lanes.z1;
      dm.box(lx - 0.95, f, z1, lx + 0.95, f + 0.06, z0, here ? SHC.dark : C('#26282e')); col.box(lx - 0.95, f, z1, lx + 0.95, f + 0.06, z0, SHC.dark);
      for (const e of [-1, 1]) { dm.box(lx + e * 1.05 - 0.1, f, z1, lx + e * 1.05 + 0.1, f + 0.3, z0, SHC.steel); col.box(lx + e * 1.05 - 0.1, f, z1, lx + e * 1.05 + 0.1, f + 0.3, z0, SHC.steel); gm.box(lx + e * 1.05 - 0.04, f + 0.3, z1, lx + e * 1.05 + 0.04, f + 0.33, z0, glowC(tc), false, true); }
      if (!here) for (let z = z0 - 0.6; z > z1 + 1; z -= 1) { bm.tri([lx - 0.6, f + 0.07, z], [lx, f + 0.07, z - 0.45], [lx, f + 0.07, z - 0.25], glowC(tc), true); bm.tri([lx, f + 0.07, z - 0.45], [lx + 0.6, f + 0.07, z], [lx, f + 0.07, z - 0.25], glowC(tc), true); }
      const zs = lanes.zs; dm.cyl(lx, f, zs, 1.15, 1.15, 0.15, 20, SHC.dark); dm.cyl(lx, f + ST_HD - 0.15, zs, 1.15, 1.15, 0.15, 20, SHC.dark);
      dm.cyl(lx, f + 0.15, zs, 1.05, 1.05, ST_HD - 0.3, 20, [0.6, 0.85, 1, 0.18], false); for (let y = 0.8; y < ST_HD - 0.3; y += 1.1) gm.tor([lx, f + y, zs], 1.06, 0.025, 24, 4, glowC(tc));
      signText(gm, (j + 1) + ' ' + D.decks[j].name, [lx, f + 4.4, -W + 0.32], [0, 0, 1], 0.045, glowC(tc), SHC.black);
      if (here) signText(gm, 'Here', [lx, f + 3.7, -W + 0.32], [0, 0, 1], 0.045, glowC([1, 1, 1, 1]), SHC.black); }
    signText(gm, 'Roll onto a belt to pick a deck', [(r.x0 + r.x1) / 2, f + 5.4, -W + 0.32], [0, 0, 1], 0.05, glowC([1, 1, 1, 1]), SHC.black);
    for (let x = r.x0 + 2; x < r.x1 - 1; x += 4) gm.box(x, f + ST_HD - 0.05, -W + 2, x + 2, f + ST_HD - 0.01, -ST_HW - 1, glowC([1, 0.97, 0.9, 1]), false, true);
    dm.push([r.x1, f, -ST_HW], M4.rotY(Math.PI)); gm.push([r.x1, f, -ST_HW], M4.rotY(Math.PI)); col.push([r.x1, f, -ST_HW], M4.rotY(Math.PI)); // put the room frame back for room() to pop
  }
  // ---- the big room at the front of each deck ----
  function front(r, dk) {
    const f = dk.f, x0 = r.x0 + 0.2, x1 = r.x1, t = r.type, dc = hex(dk.col), mid = (x0 + x1) / 2;
    const box = (a0, y0, b0, a1, y1, b1, c, s = true) => { dm.box(a0, f + y0, b0, a1, f + y1, b1, c); if (s) col.box(a0, f + y0, b0, a1, f + y1, b1, c); };
    const glow = (a0, y0, b0, a1, y1, b1, c) => gm.box(a0, f + y0, b0, a1, f + y1, b1, glowC(c), false, true);
    const deco = (k, a, b, rot = 0, sc = 1) => { const d = DECOR[k]; dm.push([a, f, b], M4.rotY(rot), sc); d.f(dm, C); dm.pop(); if (DECOR_SOLID(k)) { col.push([a, f, b], M4.rotY(rot), sc); col.box(-d.b[0], 0, -d.b[1], d.b[0], d.b[2], d.b[1], SHC.dark); col.pop(); } };
    const stars = (n, c = [1, 1, 1, 1]) => { box(x1 - 0.12, 0.6, -W + 1, x1 - 0.02, ST_HD - 0.4, W - 1, [0.02, 0.03, 0.06, 1], false); for (let q = 0; q < n; q++) { const u = Math.sin(q * 91.3) * 0.5 + 0.5, v = Math.sin(q * 37.1 + 2) * 0.5 + 0.5, z = -W + 1.3 + u * (2 * W - 2.6), y = 0.9 + v * (ST_HD - 1.6), sz = q % 9 ? 0.03 : 0.07; glow(x1 - 0.13, y, z, x1 - 0.125, y + sz, z + sz, q % 7 ? c : [0.7, 0.8, 1, 1]); }
      for (let z = -W + 1; z <= W - 1; z += (2 * W - 2) / 6) box(x1 - 0.3, 0.4, z - 0.15, x1, ST_HD - 0.2, z + 0.15, SHC.dark, false); };
    for (let x = x0 + 3; x < x1 - 2; x += 6) for (let z = -W + 3; z < W - 2; z += 6) glow(x - 1.2, ST_HD - 0.05, z - 0.6, x + 1.2, ST_HD - 0.01, z + 0.6, [1, 0.97, 0.9, 1]);
    if (t === 'bridge') { stars(160); const sx = D.seat[0];
      box(sx - 1.2, 0, -0.8, sx + 0.8, 0.35, 0.8, SHC.dark); dm.rbox(sx - 0.5, f + 0.35, -0.6, sx + 0.5, f + 0.7, 0.6, c2); dm.rbox(sx - 0.65, f + 0.7, -0.6, sx - 0.45, f + 1.9, 0.6, c2); // the pilot seat
      box(sx + 1.6, 0, -2.5, sx + 2.4, 1.0, 2.5, SHC.dark); dm.push([sx + 2, f + 1, 0], M4.rotZ(0.5)); dm.box(-0.5, 0, -2.4, 0.5, 0.06, 2.4, SHC.black); gm.box(-0.45, 0.06, -2.3, 0.45, 0.07, 2.3, glowC([0.3, 0.9, 1, 1]), false, true); dm.pop();
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const z = s * (4 + j * 2.6), x = sx - 3 - j * 1.2; box(x - 0.8, 0, z - 1, x + 0.8, 0.95, z + 1, SHC.dark); dm.push([x, f + 0.95, z], M4.rotZ(0.45)); dm.box(-0.7, 0, -0.9, 0.7, 0.05, 0.9, SHC.black); gm.box(-0.6, 0.05, -0.8, 0.6, 0.06, 0.8, glowC(j % 2 ? [1, 0.7, 0.3, 1] : [0.3, 0.9, 1, 1]), false, true); dm.pop(); deco('chair', x - 1.3, z, -Math.PI / 2); }
      box(x0 + 5, 0, -2, x0 + 7, 0.4, 2, SHC.dark); dm.rbox(x0 + 5.4, f + 0.4, -0.9, x0 + 6.6, f + 0.9, 0.9, c1); dm.rbox(x0 + 5.3, f + 0.9, -0.9, x0 + 5.6, f + 2.3, 0.9, c1); glow(x0 + 0.3, ST_HD - 0.5, -W + 1, x0 + 0.35, ST_HD - 0.3, W - 1, dc);
      signText(gm, D.S.name, [x1 - 0.35, ST_HD - 0.9 + f - f, 0].map((v, i) => i === 1 ? f + ST_HD - 0.9 : v), [-1, 0, 0], 0.07, glowC(c3), null); }
    else if (t === 'observe') { stars(220, [1, 0.95, 0.85, 1]); for (let z = -W + 4; z < W - 3; z += 4.5) { deco('sofa', x1 - 5, z, -Math.PI / 2); deco('table', x1 - 7.5, z); } deco('plantbig', x0 + 1.5, -W + 1.5); deco('plantbig', x0 + 1.5, W - 1.5); deco('lamp', x1 - 2, -W + 1.2); deco('lamp', x1 - 2, W - 1.2);
      box(mid - 0.4, 0, 0, mid + 0.4, 0.5, 0.8, SHC.dark); dm.cyl(mid, f + 0.5, 0.4, 0.06, 0.06, 1.0, 6, SHC.steel); dm.push([mid, f + 1.6, 0.4], M4.rotZ(-1.2)); dm.cyl(0, -0.6, 0, 0.16, 0.22, 1.6, 14, SHC.white); dm.pop(); deco('rug', mid - 4, 0, 0, 1.5); }
    else if (t === 'garden') { dm.box(x0, f + 0.003, -W + 0.2, x1 - 0.2, f + 0.02, W - 0.2, C('#4a8a3a'), false, true); glow(x0 + 0.5, ST_HD - 0.04, -W + 0.5, x1 - 0.5, ST_HD - 0.02, W - 0.5, [0.55, 0.75, 1, 1]);
      dm.cyl(mid, f + 0.02, 0, 4.2, 4.2, 0.25, 28, SHC.white); gm.cyl(mid, f + 0.05, 0, 3.9, 3.9, 0.21, 28, glowC([0.25, 0.55, 0.85, 1]), false); col.cyl(mid, f, 0, 4.2, 4.2, 0.27, 16, SHC.white); dm.cyl(mid, f + 0.25, 0, 0.3, 0.2, 1.4, 10, SHC.white); gm.sph([mid, f + 1.75, 0], 0.25, 10, glowC([0.6, 0.9, 1, 1]), 0);
      for (let k = 0; k < 14; k++) { const g = k / 14 * 6.283 + 0.2, rr = 7 + (k % 3) * 1.6, x = mid + Math.cos(g) * rr * 0.9, z = Math.sin(g) * Math.min(rr, W - 2.5); if (x < x0 + 1.5 || x > x1 - 1.5) continue; leafyTree(dm, x, f, z, 0.75 + (k % 4) * 0.08, ['#4f9e48', '#6ab04a', '#3e8a52'][k % 3], k * 0.37, k % 3 === 0 ? { fruit: '#ffb03a' } : {}); col.box(x - 0.5, f, z - 0.5, x + 0.5, f + 3, z + 0.5, SHC.dark); }
      for (const s of [-1, 1]) deco('bench', mid, s * 5.5, s > 0 ? Math.PI : 0); for (let k = 0; k < 30; k++) { const x = x0 + 1 + (Math.sin(k * 7.1) * 0.5 + 0.5) * (x1 - x0 - 2), z = (Math.sin(k * 3.3) * 0.5 + 0.5) * (2 * W - 4) - W + 2; if (Math.hypot(x - mid, z) < 5) continue; dm.sph([x, f + 0.15, z], 0.14, 6, C(['#ff6a8a', '#ffd24a', '#b88aff', '#ffffff'][k % 4]), 0.2); } }
    else if (t === 'reactor') { const R0 = Math.min(5, W * 0.3); dm.cyl(mid, f, 0, R0 + 1.5, R0 + 1.5, 0.5, 32, SHC.dark); col.cyl(mid, f, 0, R0 + 0.5, R0 + 0.5, ST_HD, 20, SHC.dark);
      dm.cyl(mid, f + 0.5, 0, R0, R0, ST_HD - 0.5, 28, [0.7, 0.85, 1, 0.25], false); gm.cyl(mid, f + 0.5, 0, R0 * 0.45, R0 * 0.45, ST_HD - 0.5, 20, glowC(dk.name === 'Reactor' || dk.name === 'Engines' || dk.name === 'Drives' ? [1, 0.55, 0.2, 1] : mixC(dc, [1, 1, 1, 1], 0.2)), false); for (let y = 0.9; y < ST_HD; y += 0.9) dm.tor([mid, f + y, 0], R0 + 0.05, 0.12, 40, 6, SHC.steel);
      for (let k = 0; k < 8; k++) { const g = k / 8 * 6.283; dm.caps([mid + Math.cos(g) * (R0 + 0.2), f + 1, Math.sin(g) * (R0 + 0.2)], [mid + Math.cos(g) * (W - 1), f + 1, Math.sin(g) * (W - 1)], 0.3, 0.3, 8, k % 2 ? SHC.warn : SHC.steel); }
      dm.tor([mid, f + 0.02, 0], R0 + 2.2, 0.08, 40, 4, SHC.warn); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const x = mid - 6 + j * 6, z = s * (W - 1.6); box(x - 1.2, 0, z - 0.6, x + 1.2, 1, z + 0.6, SHC.dark); glow(x - 1, 1.0, z - 0.4, x + 1, 1.02, z + 0.4, [1, 0.6, 0.3, 1]); } }
    else if (t === 'hangarbay') { for (const s of [-1, 1]) { const z = s * W * 0.45, x = mid; dm.cyl(x, f + 0.006, z, 6, 6, 0.01, 32, SHC.warn, false); dm.cyl(x, f + 0.01, z, 5.7, 5.7, 0.01, 32, hex(dk.floor), false); dm.push([x, f + 1.6, z], M4.rotY(s * 0.2), 0.8); DECOR_SHUTTLE(dm, s > 0 ? c2 : c1, s > 0 ? c1 : c2); dm.pop(); col.box(x - 5, f, z - 2.3, x + 5, f + 3, z + 2.3, c1); }
      for (const s of [-1, 1]) dm.box(x0, f + ST_HD - 0.7, s * W * 0.45 - 0.25, x1, f + ST_HD - 0.4, s * W * 0.45 + 0.25, SHC.warn); dm.box(mid - 0.5, f + ST_HD - 0.8, -W + 1, mid + 0.5, f + ST_HD - 0.3, W - 1, SHC.dark);
      for (let z = -W + 1.5; z < W - 1; z += 2.4) { dm.push([x1 - 1.2, f, z]); DECOR.crate.f(dm, () => C('#5a6a7a')); dm.pop(); col.box(x1 - 1.8, f, z - 0.6, x1 - 0.6, f + 1.1, z + 0.6, SHC.dark); }
      for (let k = 0; k < 10; k++) glow(x0 + 1, 0.01, -1 + 0.2 * k - 1, x1 - 2, 0.02, -0.9 + 0.2 * k - 1, k % 2 ? [1, 0.8, 0.2, 1] : [0, 0, 0, 1]); }
  }
}
