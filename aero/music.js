// Frutiger Aero (owner beta): Nautic Music draws its arrange view and piano roll on canvases with fixed dark colours.
// This swaps exactly those UI colours for light Aero ones as they are set, only on canvases shown on the page.
(() => {
  const M = {
    '#0e0f11': '#e6f2fb', '#0b0c0d': '#d6e7f4', '#0b0c0e': '#dfeef9', '#111': '#cfe6f8', '#111214': '#eef6fd', '#0f1012': '#e7f2fb', '#121315': '#e4f0fa',
    '#131417': '#e6f1fa', '#141518': '#e2eff9', '#16171a': '#eef6fd', '#17181b': '#f6fafe', '#17191c': '#d4e9fa', '#191a1d': '#edf5fc', '#1a1c1f': '#d3e4f2',
    '#1b1c1f': '#2a4a68', '#1b1d21': '#d9e8f4', '#1b2422': '#d4efe9', '#1c1e22': '#eaf3fb', '#1d1f23': '#bcd4e9', '#202226': '#e1edf7', '#24262b': '#d7e7f4', '#25272c': '#cfe2f1',
    '#25282d': '#bcd4e9', '#2a2c31': '#c9deef', '#2a2d33': '#bdd5ea', '#363a41': '#8fb3d4', '#3a3d44': '#b3cde3', '#4a4e57': '#9dbbd6', '#4d515a': '#9fc0dd',
    '#7a7f89': '#5d8bb5', '#62666e': '#7d9bb6', '#8d919a': '#46698a', '#9ea2aa': '#3d6283', '#a5a9b1': '#3d6283', '#c9ccd2': '#0d2b48', '#d9dbe0': '#ffffff',
    '#e4e6ea': '#ffffff', '#3fd6c0': '#1580d6', '#04201b': '#ffffff', '#00000088': 'rgba(10,50,100,.45)', '#00000055': 'rgba(10,50,100,.25)',
    'rgba(63,214,192,.08)': 'rgba(21,128,214,.08)', 'rgba(63,214,192,0.35)': 'rgba(21,128,214,.35)', 'rgba(0,0,0,0.45)': 'rgba(120,170,215,.35)'
  };
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillStyle', 'strokeStyle']) {
    const d = Object.getOwnPropertyDescriptor(P, k); if (!d || !d.set) continue;
    Object.defineProperty(P, k, {
      configurable: true, enumerable: d.enumerable, get: d.get,
      set(v) { d.set.call(this, typeof v === 'string' && M[v] && this.canvas && this.canvas.isConnected ? M[v] : v); }
    });
  }
})();
