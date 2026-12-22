// Granskningsfilmen till App Review (engelska, stående iPhone 390×844), inspelad ur spelet med Playwright:
//   node tools/serve.mjs 8971   (i ett annat fönster)
//   node tools/granskningsfilm.mjs [ut.mp4]        → app/store/granskningsfilm.mp4
// Visar första starten med guiden (PLAY, serve, retur, sikte, specialslaget), en hel match mot Shelly med ett ULTRA, hjältarna och deras designer, spelets egen
// fråga om notiser efter matchen, skåpet med uppgraderingen, dagens gåva, öarna, butiken och inställningarna.
// Alla tryck görs på skärmen (en ring visar var). Spelet körs i webbläsaren med samma kod som ligger i appen.
// Inga köp görs (i appen går de via StoreKit). Servrarna (statistik, vänner) är låtsade, så inget skickas någonstans.
// Ladda upp: node app/tools/asc-app.mjs film app/store/granskningsfilm.mp4
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const ROOT = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/';
const UT = path.resolve(process.argv[2] || ROOT + 'app/store/granskningsfilm.mp4');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'aafilm-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US', recordVideo: { dir: DIR, size: { width: 390, height: 844 } } });
const p = await ctx.newPage();
const fel = [];
p.on('pageerror', (e) => fel.push(e.message));
await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await p.route('https://aceatoll.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"K7P2QX","vanner":[],"saker":[]}' }));
// en ring som visar var fingret trycker
await p.addInitScript(() => {
  addEventListener('pointerdown', (e) => {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;border:4px solid rgba(255,255,255,.95);background:rgba(255,255,255,.25);z-index:99999;pointer-events:none;transition:transform .45s,opacity .45s`;
    document.documentElement.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = 'scale(1.6)'; d.style.opacity = '0'; });
    setTimeout(() => d.remove(), 600);
  }, true);
});
const tryck = async (sel) => {
  const box = await p.locator(sel).first().boundingBox();
  if (!box) { fel.push('hittar inte ' + sel); return; }
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await sleep(900);
};
await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/?lang=en');
await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
await sleep(2500);
// guiden steg 1: PLAY
await tryck('#btnPlay');
// boten sveper som en spelare (samma som tools/prov.mjs) och syns med ringen via pointerdown på canvasen
await p.evaluate(() => {
  const { M } = window.__aa, cv = document.querySelector('#c');
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
  let busy = false, n = 0;
  const sw = (dx) => { busy = true; ev('pointerdown', 195, 720); setTimeout(() => { ev('pointermove', 195 + dx, 470); ev('pointerup', 195 + dx, 470); busy = false; }, 120); };
  setInterval(() => {
    if (!M.on || busy) return;
    if (M.state === 'serve' && M.server === 0 && M.tossT >= 0 && M.t - M.tossT > 6 / 13 - 0.11) { sw((n++ % 3 - 1) * 60); return; }
    const c = M.pred?.contact;
    if (M.state === 'rally' && M.lastHitter === 1 && M.ball.live && c && !M.queued && M.players[0].swing < 0) {
      const left = c.t - (M.t - M.ball.born);
      if (left < 0.12) sw((n++ % 3 - 1) * 80);
    }
  }, 8);
});
// guiden steg 4: specialslaget – tryck på knappen när guiden pekar på den
await p.waitForFunction(() => { const g = document.querySelector('#guide'); return g && !g.hidden && document.querySelector('#gNum')?.textContent === '4/6'; }, null, { timeout: 120000 }).catch(() => fel.push('steg 4 kom aldrig'));
await sleep(1200);
await tryck('#btnPower');
// resten av matchen: när alla tre laddningarna är fulla trycks ULTRA en gång
for (let i = 0, ultra = false; i < 600; i++) {
  if (await p.locator('#modal:not([hidden]) #rMenu').count()) break;
  if (!ultra && await p.locator('#btnUltra:not([hidden]):not(.armed)').count()) { ultra = true; await sleep(400); await tryck('#btnUltra'); }
  await sleep(500);
}
await p.waitForSelector('#modal:not([hidden]) #rMenu', { timeout: 60000 }).catch(() => fel.push('matchen tog inte slut'));
await sleep(3000);
await tryck('#rMenu');
// spelets egen fråga om notiser (innan iOS-frågan)
if (await p.locator('#modal:not([hidden]) #aYes').count()) { await sleep(1800); await tryck('#aYes'); }
await sleep(1500);
// guiden steg 5: skåpet → uppgradera Kraft → stäng, steg 6: dagens gåva
await tryck('#tabLocker'); await sleep(600);
await tryck('#up_power'); await sleep(900);
await tryck('#sx'); await sleep(600);
await tryck('#btnDaily'); await sleep(1500);
if (await p.locator('#sheet:not([hidden]) #claim').count()) await tryck('#claim');
await sleep(800);
if (await p.locator('#sheet:not([hidden]) #sx').count()) await tryck('#sx');
if (await p.locator('#gNext:not([hidden])').count()) { await sleep(1500); await tryck('#gNext'); }
// hjältarna: bläddra, titta på en design och stäng
await tryck('#tabHeroes'); await sleep(1500);
await tryck('#hNext'); await sleep(1200);
await tryck('#hNext'); await sleep(1200);
await tryck('#hSkins [data-s="1"]'); await sleep(1500);
await tryck('#hx'); await sleep(600);
// öarna, butiken (köpen syns, inget köps), inställningarna
await tryck('#tabMap'); await sleep(1500); await tryck('#sx');
await tryck('#tabShop'); await sleep(1200);
await p.mouse.wheel(0, 500); await p.evaluate(() => document.querySelector('#sheet .scroll, #sheet')?.scrollBy?.(0, 600)); await sleep(1500);
await tryck('#sx');
await tryck('#btnSettings'); await sleep(2500); await tryck('#sx');
await sleep(1500);
const video = p.video();
await ctx.close(); await b.close();
const webm = await video.path();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-vf', 'scale=780:1688:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '24', '-movflags', '+faststart', UT]);
fs.rmSync(DIR, { recursive: true, force: true });
console.log(`✓ ${UT} (${(fs.statSync(UT).size / 1e6).toFixed(1)} MB)`);
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'inga fel');
