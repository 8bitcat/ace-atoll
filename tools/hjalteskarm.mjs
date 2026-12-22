// Skärmbilder av hjälteväljaren (alla hjältar, en design var):  node tools/hjalteskarm.mjs [lang]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv';
const out = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/shots/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.route('https://aceatoll.8bitcat.io/**', (r) => r.abort());
await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/?lang=' + lang);
await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
await p.evaluate(() => { window.__aa.guideFinish(); window.__aa.save.coins = 4000; });
await p.waitForTimeout(800);
await p.screenshot({ path: out + `hs-${lang}-meny.png` });
await p.click('#tabHeroes'); await p.waitForTimeout(900);
for (let i = 0; i < 13; i++) {
  if (i === 0 || i === 4 || i === 7 || i === 9) { await p.screenshot({ path: out + `hs-${lang}-${i}.png` }); }
  if (i === 1) { await p.click('#hSkins [data-s="2"]'); await p.waitForTimeout(500); await p.screenshot({ path: out + `hs-${lang}-1-design.png` }); }
  await p.click('#hNext'); await p.waitForTimeout(450);
}
await p.click('#hx'); await p.waitForTimeout(500);
console.log('fel:', errs.length ? errs.join('\n') : 'inga');
await b.close();
