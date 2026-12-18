/* ---------- UltraNautic Hub badges: what you do here earns badges on your hub profile ---------- */
(function () {
  const K = 'ultranautic.badges';
  const earn = id => { try { const b = JSON.parse(localStorage.getItem(K) || '{}'); if (b[id]) return; b[id] = Date.now(); localStorage.setItem(K, JSON.stringify(b)); } catch (e) { } };
  const on = (name, f) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = function () { try { f.apply(this, arguments); } catch (e) { } return o.apply(this, arguments); }; };
  on('importFiles', () => earn('studio.import'));
  on('addTextClip', () => earn('studio.text'));
  on('addEffect', () => earn('studio.effect'));
  on('addTransition', () => earn('studio.transition'));
  on('addShapeClip', () => earn('studio.shape'));
  on('addCameraClip', () => earn('studio.camera'));
  on('editorStart', id => { if (id === 'draw') earn('studio.draw'); if (id === 'photo') earn('studio.photo'); });
  on('phSetMode', id => { if (id === 'draw') earn('studio.draw'); if (id === 'photo') earn('studio.photo'); });
  on('open3D', () => earn('studio.3d'));
  on('runExport', () => earn('studio.export'));
})();
