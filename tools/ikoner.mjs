// Ritar ikonarket och ö-bilderna:  node tools/ikoner.mjs   (servern: node tools/serve.mjs 18971)   → img/ikoner.webp, img/o<n>.jpg, js/ikonkarta.js
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/')('playwright');
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1400 } }); p.on('pageerror', (e) => console.log('FEL', e.message, e.stack)); p.on('console', (m) => { if (m.type() === 'error') console.log('FEL', m.text()); });
await p.goto('http://localhost:18971/tools/ikoner.html'); await p.waitForFunction(() => window.__klar, null, { timeout: 40000 });
const { karta, N, rows } = await p.evaluate(() => window.__karta);
fs.mkdirSync('tools/out', { recursive: true }); fs.writeFileSync('tools/out/ikoner.png', Buffer.from((await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))).split(',')[1], 'base64'));
fs.writeFileSync('js/ikonkarta.js', `// Skriven av tools/ikoner.mjs: var i img/ikoner.webp varje ikon ligger (${N} per rad).\nexport const N = ${N}, ROWS = ${rows};\nexport const KARTA = ${JSON.stringify(karta)};\n`);
execFileSync('python', ['-c', "from PIL import Image; Image.open('tools/out/ikoner.png').save('img/ikoner.webp', quality=90, method=6)"]);
if (!process.argv.includes('--ikoner')) {
  await p.setViewportSize({ width: 1080, height: 1080 }); await p.goto('http://localhost:18971/tools/oar.html'); await p.waitForFunction(() => window.__klar, null, { timeout: 60000 });
  const bilder = await p.evaluate(() => window.__bilder); bilder.forEach((u, i) => fs.writeFileSync(`img/o${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
}
await b.close(); console.log('klart', Object.keys(karta).length, 'ikoner', fs.statSync('img/ikoner.webp').size);
