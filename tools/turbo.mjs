// Prov av specialslagen och superslagen: boten laddar mätaren, trycker Special/ULTRA och slår. Skärmbilder i shots/turbo-*.png
//   node tools/turbo.mjs [hjälte] [rival-index] [racket]     (servern: node tools/serve.mjs 8971)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const hero = process.argv[2] || 'kai', riv = +(process.argv[3] || 3), racket = process.argv[4] || 'driftwood';
const out = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/shots/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') { if (!/Failed to load resource/.test(m.text())) errs.push(m.text()); } });
await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.route('https://aceatoll.8bitcat.io/**', (r) => r.abort());
await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/?lang=sv');
await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
await p.evaluate(([hero, racket]) => { const a = window.__aa; a.guideFinish(); a.save.wxSeen = { wind: 1, rain: 1 }; a.save.coachUltra = a.save.coachCounter = true; a.save.kop.allt = true; a.save.char = hero; a.save.racket = racket; a.save.rackets.push(racket); }, [hero, racket]);
await p.evaluate((riv) => { window.__evlog = []; window.__aa.playRival(window.__aa.RIVALS[riv], true); }, riv);
await p.evaluate(() => {
  const { M } = window.__aa, cv = document.querySelector('#c');
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
  let busy = false, n = 0, k = 0;
  const sw = (dx) => { busy = true; ev('pointerdown', 195, 720); setTimeout(() => { ev('pointermove', 195 + dx, 470); ev('pointerup', 195 + dx, 470); busy = false; }, 60); };
  window.__bot = setInterval(() => {
    if (!M.on || busy) return;
    if (M.state === 'serve' && M.server === 0 && M.tossT >= 0 && M.t - M.tossT > 6 / 13 - 0.11) { sw((n++ % 3 - 1) * 60); return; }
    const c = M.pred?.contact;
    if (M.state === 'rally' && M.lastHitter === 1 && M.ball.live && c && !M.queued && M.players[0].swing < 0) {
      if (!M.armed && M.t - M.ball.born > 0.05) { k++; if (k % 2) { M.power[0] = 3; document.querySelector('#btnUltra').hidden = false; document.querySelector('#btnUltra').click(); } else { M.power[0] = Math.max(1, M.power[0]); document.querySelector('#btnPower').disabled = false; document.querySelector('#btnPower').click(); } }
      const left = c.t - (M.t - M.ball.born);
      if (left < 0.08) sw((n++ % 3 - 1) * 80);
    }
  }, 6);
});
// bilder: under superslaget (slowmotion) och mitt i specialslagets flygning
let shots = 0, tries = 0;
while (shots < 8 && tries < 1500) {
  tries++;
  const st = await p.evaluate(() => { const M = window.__aa.M; return { on: M.on, cine: M.cine ? M.cine.t : -1, who: M.cine?.who, fx: M.fxKey, age: M.t - M.ball.born, last: M.lastHitter, live: M.ball.live }; });
  if (!st.on) break;
  if (st.cine > 0.35 && st.cine < 0.6) { await p.screenshot({ path: out + `turbo-${hero}-${shots}-ultra.png` }); shots++; await p.waitForTimeout(900); continue; }
  if (st.fx && st.cine < 0 && st.live && st.age > 0.25 && st.age < 0.5) { await p.screenshot({ path: out + `turbo-${hero}-${shots}-${st.fx}-${st.last ? 'riv' : 'jag'}.png` }); shots++; await p.waitForTimeout(700); continue; }
  await p.waitForTimeout(15);
}
console.log('bilder', shots);
console.log('händelser', JSON.stringify(await p.evaluate(() => window.__evlog.filter((e) => /ultra|fx|counter|oppSpecial|point/.test(e)).slice(0, 60).join(' '))));
console.log('läge', JSON.stringify(await p.evaluate(() => ({ score: window.__aa.M.score, stats: window.__aa.M.stats }))));
console.log('fel:', errs.length ? errs.slice(0, 15).join('\n') : 'inga');
await b.close();
