// Thrustwalker icon and hub picture: a screenshot of the game itself (Playwright, local server on :8765).
// node tools/icon.js 512 512 icon.png -1.5 108 0.2 2.6 0.12 "Bot.show(__t.me(),'happy',30)"   (hub picture: 800 375 still.png -0.5 100 0.3 3.3 0.05 ...)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const [w, h, out, x, z, yaw, dist, pitch, extra] = process.argv.slice(2);
  const pg = await b.newPage({ viewport: { width: +w, height: +h } });
  pg.on('pageerror', e => console.log('PAGE ' + e.message));
  await pg.addInitScript(() => { localStorage.clear(); localStorage.setItem('thrust.settings', JSON.stringify({ q: 'high' })); });
  await pg.goto('http://localhost:8765/thrust/?test&go', { waitUntil: 'load' });
  await pg.waitForTimeout(9000);
  await pg.evaluate(`(()=>{const p=__t.p; p.x=${x}; p.z=${z}; p.y=__t.Phys.heightAt(${x},${z},'out')+0.05; p.vx=p.vy=p.vz=0; p.yaw=${yaw}; __t.cam.yaw=${yaw}; __t.cam.dist=${dist}; __t.cam.pitch=${pitch}; ${extra || ''}; document.querySelectorAll('body > *:not(canvas)').forEach(e=>{ if(!e.querySelector('canvas')) e.style.visibility='hidden'});})()`);
  await pg.waitForTimeout(2500);
  await pg.evaluate(`(()=>{const p=__t.p; p.yaw=${yaw}; __t.cam.yaw=${yaw}; Bot && __t.me && 0})()`);
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: out });
  await b.close();
})();
