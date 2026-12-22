// Ritar loggan: node tools/logga.mjs   (servern: node tools/serve.mjs 18971)   → img/logga.webp
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/')('playwright');
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('FEL', e.message));
await p.goto('http://localhost:18971/tools/logga.html'); await p.waitForFunction(() => window.__bild, null, { timeout: 20000 });
fs.writeFileSync('tools/out/logga.png', Buffer.from((await p.evaluate(() => window.__bild)).split(',')[1], 'base64')); console.log(await p.evaluate(() => window.__mat)); await b.close();
execFileSync('python', ['-c', "from PIL import Image; Image.open('tools/out/logga.png').save('img/logga.webp', quality=90, method=6)"]);
