// Appikonen och startbilden: spelets egen utter Otto (js/models.js) med racketen i ett slag, en stor tennisboll och
// en palm mot den tropiska himlen – samma low poly-figurer och färger som i spelet. Renderas med three.js i Playwright
// (servern: node tools/serve.mjs 8971) och görs till RGB utan alfa med PIL (Apple nekar ikoner med alfakanal).
//   node app/tools/ikon.mjs
//   → app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png   1024×1024 RGB
//   → Splash.imageset/splash-2732x2732*.png                                    startbild (himmel + ikonen i mitten)
//   → app/out/ikon.png                                                         för granskning
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XC = path.join(APP, 'ios/App/App/Assets.xcassets'), OUT = path.join(APP, 'out');
fs.mkdirSync(OUT, { recursive: true });
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');

const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.goto('http://localhost:' + (process.env.PORT || 8971) + '/tools/ikon.html');
await p.waitForFunction(() => window.__klar === true, null, { timeout: 30000 });
const rå = path.join(OUT, 'ikon-rgba.png');
await p.locator('#c').screenshot({ path: rå });
await b.close();

const ikon = path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png');
const py = `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2]); im.save(sys.argv[3])
# startbilden: himmelsfärg med ikonen (rundad) i mitten
bg = (127, 200, 240)
s = Image.new('RGB', (2732, 2732), bg)
ic = im.resize((620, 620), Image.LANCZOS)
m = Image.new('L', (620, 620), 0)
from PIL import ImageDraw
ImageDraw.Draw(m).rounded_rectangle((0, 0, 619, 619), radius=140, fill=255)
s.paste(ic, ((2732 - 620) // 2, (2732 - 620) // 2), m)
for f in sys.argv[4:]: s.save(f)
`;
const sp = path.join(XC, 'Splash.imageset');
execFileSync('python', ['-c', py, rå, ikon, path.join(OUT, 'ikon.png'), ...['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'].map((f) => path.join(sp, f))], { stdio: 'inherit' });
fs.rmSync(rå);
console.log('✓ appikon 1024×1024 RGB och startbilder skrivna');
