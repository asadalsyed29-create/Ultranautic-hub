// inside UltraNautic Hub: the Hub button goes back to the hub
(() => { const b = document.getElementById('bHub'); if (!b || parent === window) return; b.style.display = ''; b.onclick = () => { try { parent.postMessage({ t: 'ultranautic' }, location.origin); } catch (e) { } }; })();
