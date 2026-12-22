// Före- och efterbilder till omritningen, samma scener båda gångerna:
//   node tools/omritning.mjs <port> <fore|efter> [filter]   → tools/out/omritning/<scen>-<fore|efter>.png
// Fyra sidor åt gången. Matcherna spelas av boten i prov.mjs och fryses med __stopp i samma läge.
import { createRequire } from 'node:module'; import fs from 'node:fs';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const [port = 18971, typ = 'efter', filt = ''] = process.argv.slice(2);
const out = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/tools/out/omritning/'; fs.mkdirSync(out, { recursive: true });
const idag = new Date().toISOString().slice(0, 10);
const ALLA = ['shelly', 'pip', 'mango', 'bigclaw', 'ember', 'basalt', 'cinder', 'magmo', 'finn', 'puff', 'sola', 'queenink', 'gale', 'nimbus', 'volt', 'rumble', 'marlo', 'flurry', 'tusk', 'nix', 'polaris'];
const slagna = (n) => Object.fromEntries(ALLA.slice(0, n).map((k, i) => [k, 1 + (i % 3)]));
const START = { coins: 6400, beaten: slagna(5), wins: 9, matches: 11, days: 4, sessions: 6, guide: { done: true, step: 99 }, ups: { power: 4, control: 3, speed: 3 }, streak: { n: 4, last: idag, best: 4, freeze: 1 },
  rackets: ['driftwood', 'palm', 'coral'], racket: 'palm', notis: { asked: true }, name: 'Kai', chars: ['kai', 'nyx', 'ronin', 'lani', 'mika'], char: 'kai', tipLob: true, tipDrop: true };
const S = [];
const meny = (namn, save, fn, vanta = 700) => S.push({ namn, save, gor: async (p) => { if (fn) await p.evaluate(fn); await p.waitForTimeout(vanta); } });
for (const [i, n] of [2, 5, 9, 13, 18].entries()) meny('start-' + ['kokosviken', 'lavaklippan', 'korallrevet', 'stormtoppen', 'isfjorden'][i], { beaten: slagna(n), char: ['kai', 'ronin', 'lani', 'nyx', 'yuki'][i] });
for (const [i, r] of ['shelly', 'pip', 'mango', 'bigclaw', 'ember', 'basalt', 'cinder', 'magmo', 'finn', 'puff', 'sola', 'queenink', 'gale', 'nimbus', 'volt', 'rumble', 'marlo', 'flurry', 'tusk', 'nix', 'polaris'].entries())
  S.push({ namn: `match-${String(i + 1).padStart(2, '0')}-${r}`, save: { char: ['kai', 'lani', 'yuki', 'jet', 'bolt9', 'mika', 'ronin', 'nyx', 'rex'][i % 9], chars: ['kai', 'lani', 'yuki', 'jet', 'bolt9', 'mika', 'ronin', 'nyx', 'rex'] }, match: r });
S.push({ namn: 'ultra', save: { char: 'mika' }, match: 'pip', ultra: true });
S.push({ namn: 'ultra-rex', save: { char: 'rex', chars: ['kai', 'rex'] }, match: 'magmo', ultra: true });
for (const h of ['kai', 'lani', 'yuki', 'jet', 'bolt9', 'mika', 'ronin', 'nyx', 'rex', 'kip', 'magmo', 'ink', 'rumble', 'polaris']) meny('hjalte-' + h, {}, `window.__aa.openHeroes('${h}')`, 500);
for (const [fn, n] of [['openMap', 'oarna'], ['openShop', 'butik'], ['openDaily', 'gava'], ['openMissions', 'uppdrag'], ['openFriends', 'vanner'], ['openSettings', 'installningar'], ['openChallenge', 'utmaning'], ['openMore', 'flerspel'], ['openCup', 'cupen'], ['openDouble', 'dubbel']]) meny('meny-' + n, {}, `window.__aa.${fn}()`, 900);
meny('meny-racketar', {}, "window.__aa.openLocker('rackets')"); meny('meny-uppgradera', {}, "window.__aa.openLocker('ups')"); meny('meny-traning', {}, "window.__aa.openMap(); document.querySelector('#mTrain').click()", 900);
S.push({ namn: 'paus', save: {}, match: 'mango', efter: "document.querySelector('#btnPause').click()" });
S.push({ namn: 'guide', save: { guide: { done: false, step: 0 }, matches: 0, wins: 0, beaten: {}, coins: 0 }, gor: (p) => p.waitForTimeout(1200) });
S.push({ namn: 'resultat', save: {}, match: 'basalt', efter: 'const a=window.__aa; window.__stopp=false; a.M.score=[5,1]; a.matchOver(true)', vanta: 2600 });
S.push({ namn: 'dubbelmatch', save: {}, start: "window.__aa.openDouble(); document.querySelector('.card.dm').click()", rally: true });
const val = S.filter((s) => !filt || new RegExp(filt).test(s.namn));
const starta = () => chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });   // en webbläsare per arbetare: flera 3D-sidor i samma står stilla
const fel = []; const t0 = Date.now();
const BOT = () => {
  const { M } = window.__aa, cv = document.querySelector('#c');
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
  let busy = false, n = 0;
  const sw = (dx) => { busy = true; ev('pointerdown', 195, 720); setTimeout(() => { ev('pointermove', 195 + dx, 470); ev('pointerup', 195 + dx, 470); busy = false; }, 90); };
  setInterval(() => {
    if (!M.on || busy || window.__stopp) return;
    if (M.state === 'serve' && M.server === 0 && M.tossT >= 0 && M.t - M.tossT > 6 / 13 - 0.11) { sw((n++ % 3 - 1) * 60); return; }
    const c = M.pred?.contact;
    if (M.state === 'rally' && M.lastHitter === 1 && M.ball.live && c && !M.queued && M.players[0].swing < 0 && c.t - (M.t - M.ball.born) < 0.1) sw((n++ % 3 - 1) * 80);
  }, 8);
};
async function kor(b, s) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv' });
  const p = await c.newPage(); p.on('pageerror', (e) => fel.push(s.namn + ': ' + e.message)); p.on('response', (r) => { if (r.status() === 404 && !/\/audio\//.test(r.url())) fel.push(s.namn + ' 404 ' + r.url()); });
  await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' })); await p.route('https://aceatoll.8bitcat.io/**', (r) => r.abort());
  await p.addInitScript((x) => localStorage.setItem('aceatoll.save', JSON.stringify(x)), { ...START, ...s.save });
  await p.goto(`http://localhost:${port}/?lang=sv`); await p.waitForSelector('#menu:not([hidden])', { timeout: 12000 }); await p.waitForTimeout(1100);
  if (s.gor) await s.gor(p);
  if (s.match || s.start) {
    await p.evaluate(s.start || `window.__aa.playRival(window.__aa.RIVALS.find((r) => r.id === '${s.match}'))`); await p.evaluate(BOT);
    if (s.ultra) {
      await p.waitForFunction(() => { const M = window.__aa.M; return M.on && M.state === 'rally' && M.lastHitter === 1 && M.ball.live; }, null, { timeout: 30000, polling: 'raf' });
      await p.evaluate(() => { const M = window.__aa.M; M.power[0] = 3; M.armed = 'ultra'; });
      await p.waitForFunction(() => window.__aa.M.cine?.t > 0.45, null, { timeout: 20000, polling: 'raf' });
    } else await p.waitForFunction(() => { const M = window.__aa.M; return M.on && M.state === 'rally' && M.hits >= 2 && M.lastHitter === 0 && M.ball.live && M.t - M.ball.born > 0.3; }, null, { timeout: 25000, polling: 'raf' }).catch(() => {});
    await p.evaluate(() => { window.__stopp = true; }); if (s.efter) { await p.evaluate(s.efter); await p.waitForTimeout(s.vanta || 500); }
  }
  await p.screenshot({ path: `${out}${s.namn}-${typ}.png` }); await c.close();
}
const ko = [...val]; await Promise.all(Array.from({ length: Math.min(4, val.length) }, async () => { const b = await starta(); let s; while ((s = ko.shift())) { const c0 = s; await kor(b, s).catch(async (e) => { fel.push(c0.namn + ': ' + e.message.split('\n')[0]); for (const c of b.contexts()) await c.close(); }); } await b.close(); }));
console.log(val.length, 'scener', Math.round((Date.now() - t0) / 1000) + ' s', 'fel:', fel.length ? fel.join('\n') : 'inga');
