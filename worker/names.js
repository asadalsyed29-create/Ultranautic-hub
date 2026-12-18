// A player's hub username, checked so nobody can pretend to be someone else.
// users/{uid} in Firestore can be written by its own account when it is made, so its name alone can't be trusted:
// the name only counts when usernames/{name} (which can only be taken once, by the account it points to) says the same uid.
const PROJECT = 'ultranautic-a5f48';
const DOC = p => 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/' + p;
const cache = new Map(); // uid -> name (a username never changes once taken)

export async function verifiedName(uid) {
  if (!uid || typeof uid !== 'string' || uid.length > 128) return null;
  if (cache.has(uid)) return cache.get(uid);
  const r = await fetch(DOC('users/' + encodeURIComponent(uid)));
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Firestore ' + r.status); // a hiccup is not a wrong name
  const f = (await r.json()).fields || {};
  const low = String((f.name && f.name.stringValue) || '').toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(low)) return null;
  const u = await fetch(DOC('usernames/' + low));
  if (u.status === 404) return null;
  if (!u.ok) throw new Error('Firestore ' + u.status);
  const who = (((await u.json()).fields || {}).uid || {}).stringValue;
  if (who !== uid) return null;
  // "shown" keeps the capital letters the player typed; it must still be the same name
  const shown = f.shown && f.shown.stringValue;
  const name = typeof shown === 'string' && shown.toLowerCase() === low ? shown : low;
  if (cache.size > 5000) cache.clear();
  cache.set(uid, name);
  return name;
}
