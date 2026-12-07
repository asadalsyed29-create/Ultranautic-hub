// The Nautic Online map as NauticX sees it: ground heights and solid triangles (in Nautic Online units).
// Used by the NauticX mod maker (modmaker/map.html) and by NauticX mods running inside the game.
function makeNMap(game) {
  const N = { K: 4, game, SEA, LIMIT };
  N.ground = (x, z) => Math.max(game.T.ground(x, z), SEA);
  N.land = (x, z) => game.T.ground(x, z);
  N.solids = (x, z, r, out) => { out = out || []; if (game.realm || game.cave) return out; game.St.grid.near(x, z, r, out); return out; };
  N.tris = (x, z, r, out) => {
    out = out || [];
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) game.T.cellTris(i, j, out);
    N.solids(x, z, r, out);
    return out;
  };
  return N;
}
