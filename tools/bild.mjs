// En eller flera bilder av figurerna:  node tools/bild.mjs "rad=hjalte&id=kai,lani" shots/a.png ["rad=…" fil …]
import { createRequire } from 'node:module';
const { chromium } = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/')('playwright');
const a = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1800, height: 900 } }); p.on('pageerror', (e) => console.log('FEL', e.message, e.stack?.split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') console.log('FEL', m.text()); });
for (let i = 0; i < a.length; i += 2) { await p.goto(`http://localhost:18971/tools/hjaltar.html?${a[i]}`); await p.waitForFunction(() => window.__klar, null, { timeout: 15000 }).catch(() => console.log('inte klar', a[i])); await p.locator('#c').screenshot({ path: a[i + 1] }); }
await b.close(); console.log('klart');
