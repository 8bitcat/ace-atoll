// Skärmbild av alla hjältar i alla designer (och rivalerna):  node tools/hjaltar.mjs   (servern: node tools/serve.mjs 8971)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const out = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/shots/';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1800, height: 900 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
for (const [q, f] of [['', 'hjaltar.png'], ['?rad=rivaler', 'rivaler.png'], ['?swing=0.5', 'hjaltar-slag.png'], ['?rad=nara', 'hjaltar-nara.png']]) {
  await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/tools/hjaltar.html' + q); await p.waitForFunction(() => window.__klar, null, { timeout: 30000 });
  await p.locator('#c').screenshot({ path: out + f });
}
console.log('fel:', errs.length ? errs.join('\n') : 'inga');
await b.close();
