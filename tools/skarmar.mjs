// Skärmbilder av alla menyer (iPhone 390×844): node tools/skarmar.mjs [lang] [prefix]   (servern: node tools/serve.mjs 8971)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', pre = process.argv[3] || 's-' + lang + '-';
const out = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/shots/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.route('https://aceatoll.8bitcat.io/**', (r) => r.abort());
await p.addInitScript(() => { if (!localStorage.getItem('aceatoll.save')) localStorage.setItem('aceatoll.save', JSON.stringify({ coins: 2400, beaten: { shelly: 3, pip: 2, mango: 2, bigclaw: 1, ember: 1 }, wins: 6, matches: 8, days: 3, sessions: 4, guide: { done: true, step: 99 }, ups: { power: 2, control: 1, speed: 1 }, streak: { n: 3, last: new Date().toISOString().slice(0, 10), best: 3, freeze: 1 }, rackets: ['driftwood', 'palm'], racket: 'palm' })); });
await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/?lang=' + lang);
await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(1800);
await p.screenshot({ path: out + pre + '01-start.png' });
const shots = [['openMap', '02-oarna'], ['openLocker', '03-skapet'], ['openShop', '04-butik'], ['openDaily', '05-gava'], ['openMissions', '06-uppdrag'], ['openFriends', '07-vanner'], ['openSettings', '08-installningar'], ['openChallenge', '09-utmaning'], ['openMore', '10-flerspel']];
for (const [fn, name] of shots) { await p.evaluate((f) => window.__aa[f](), fn); await p.waitForTimeout(600); await p.screenshot({ path: out + pre + name + '.png' }); await p.evaluate(() => { document.querySelector('#sheet').hidden = true; }); }
await p.evaluate(() => window.__aa.openLocker('rackets')); await p.waitForTimeout(400); await p.screenshot({ path: out + pre + '11-racketar.png' });
await p.evaluate(() => window.__aa.openLocker('chars')); await p.waitForTimeout(400); await p.screenshot({ path: out + pre + '12-spelare.png' });
console.log('fel:', errs.length ? errs.join('\n') : 'inga');
await b.close();
