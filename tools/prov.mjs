// Provkörning i Chromium (iPhone 390×844) med en bot som servar och slår. Skärmbilder i shots/.
//   node tools/prov.mjs [prefix] [lang]      (servern: node tools/serve.mjs 8971)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const pre = process.argv[2] || 'p', lang = process.argv[3] || 'sv';
const out = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/shots/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { if (!/Failed to load resource/.test(m.text())) errs.push(m.type() + ' ' + m.text()); } });
await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.route('https://aceatoll.8bitcat.io/**', (r) => r.abort());
await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/?lang=' + lang);
await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(1500);
await p.screenshot({ path: out + pre + '0-meny.png' });
await p.evaluate(() => { const a = window.__aa; a.guideFinish(); Object.assign(a.save, { coachUltra: true, coachCounter: true, coachPower: true, wxSeen: { wind: 1, rain: 1 } }); });
await p.evaluate(() => { window.__evlog = []; });
await p.click('#btnPlay');
// boten: svep vid rätt tid
await p.evaluate(() => {
  const { M } = window.__aa, cv = document.querySelector('#c');
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
  let busy = false, n = 0;
  const sw = (dx) => { busy = true; ev('pointerdown', 195, 720); setTimeout(() => { ev('pointermove', 195 + dx, 470); ev('pointerup', 195 + dx, 470); busy = false; }, 90); };
  window.__bot = setInterval(() => {
    if (!M.on || busy) return;
    if (M.state === 'serve' && M.server === 0 && M.tossT >= 0 && M.t - M.tossT > 6 / 13 - 0.11) { sw((n++ % 3 - 1) * 60); return; }
    const c = M.pred?.contact;
    if (M.state === 'rally' && M.lastHitter === 1 && M.ball.live && c && !M.queued && M.players[0].swing < 0) {
      const left = c.t - (M.t - M.ball.born);
      if (left < 0.1) sw((n++ % 3 - 1) * 80);
    }
  }, 8);
});
for (let i = 1; i <= 6; i++) { await p.waitForTimeout(i === 1 ? 2500 : 1700); await p.screenshot({ path: out + pre + i + '-match.png' }); }
const st = await p.evaluate(() => ({ score: window.__aa.M.score, state: window.__aa.M.state, hits: window.__aa.M.hits }));
console.log('läge', JSON.stringify(st));
await p.waitForFunction(() => !window.__aa.M.on || window.__aa.M.state === 'over', null, { timeout: 75000 }).catch(() => console.log('matchen tog slut på tid'));
await p.waitForTimeout(1500);
await p.screenshot({ path: out + pre + '7-resultat.png' });
console.log('slut', JSON.stringify(await p.evaluate(() => ({ score: window.__aa.M.score, hits: window.__aa.M.hits, stats: window.__aa.M.stats }))));
console.log('poäng', JSON.stringify(await p.evaluate(() => (window.__pts || []).map((x) => x.winner + ':' + x.why + ':' + x.rally))));
console.log('händelser', JSON.stringify(await p.evaluate(() => window.__evlog.filter((e) => !/^(score|power)/.test(e)).slice(0, 120).join(' '))));
console.log('fel:', errs.length ? errs.slice(0, 15).join('\n') : 'inga');
await b.close();
