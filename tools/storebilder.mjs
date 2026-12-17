// Stående skärmbilder till App Store ur spelet självt, med en rubrik i spelets typsnitt överst.
//   node tools/serve.mjs 8971   (i ett annat fönster)
//   node tools/storebilder.mjs [en|sv|…|all] [iphone|ipad]   → app/store/skarmbilder/<lang>/iphone-N.png (1206×2622) + ipad-N.png (2064×2752)
//   GRANSKNING=1 node tools/storebilder.mjs en iphone        → också app/store/iap/granskning.jpg (butiken, till köpens granskning)
//   BARA=2,3 → bara de bilderna
// En bot spelar matcherna (samma som tools/prov.mjs). Servern mockas.
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
import { execFileSync } from 'child_process';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const ROOT = 'D:/GamesProjects/gor-ett-spel-likande-racket-rivals/';
const base = process.env.BASE || 'http://localhost:8971/';
const RUBRIK = {
  en: ['Fast arcade tennis!', 'Swipe to hit – time it perfectly', 'ULTRA super shots', 'Beat the island bosses', '9 heroes – pick your style', 'Collect 11 magic rackets'],
  sv: ['Snabb arkadtennis!', 'Svep för att slå – pricka tajmingen', 'ULTRA-superslag', 'Slå öarnas bossar', '9 hjältar – välj din stil', 'Samla 11 magiska racketar'],
  de: ['Rasantes Arcade-Tennis!', 'Wischen zum Schlagen – perfekt getimt', 'ULTRA-Superschläge', 'Besiege die Inselbosse', '9 Helden – wähle deinen Stil', 'Sammle 11 magische Schläger'],
  fr: ['Du tennis arcade ultra rapide !', 'Glisse pour frapper au bon moment', 'Super coups ULTRA', 'Bats les boss des îles', '9 héros – choisis ton style', 'Collectionne 11 raquettes magiques'],
  es: ['¡Tenis arcade a toda velocidad!', 'Desliza para golpear en el momento justo', 'Supergolpes ULTRA', 'Vence a los jefes de las islas', '9 héroes: elige tu estilo', 'Colecciona 11 raquetas mágicas'],
  it: ['Tennis arcade velocissimo!', 'Scorri per colpire al momento giusto', 'Super colpi ULTRA', 'Batti i boss delle isole', '9 eroi – scegli il tuo stile', 'Colleziona 11 racchette magiche'],
  pt: ['Tênis arcade em alta velocidade!', 'Deslize para rebater na hora certa', 'Supergolpes ULTRA', 'Vença os chefões das ilhas', '9 heróis – escolha seu estilo', 'Colecione 11 raquetes mágicas'],
  nl: ['Razendsnel arcadetennis!', 'Swipe om te slaan – perfecte timing', 'ULTRA-superslagen', 'Versla de eilandbazen', '9 helden – kies je stijl', 'Verzamel 11 magische rackets'],
  nb: ['Lynrask arkadetennis!', 'Sveip for å slå – treff timingen', 'ULTRA-superslag', 'Slå øyenes bosser', '9 helter – velg din stil', 'Samle 11 magiske racketer'],
  da: ['Lynhurtig arkadetennis!', 'Swipe for at slå – ram timingen', 'ULTRA-superslag', 'Slå øernes bosser', '9 helte – vælg din stil', 'Saml 11 magiske ketsjere'],
  fi: ['Vauhdikasta arcade-tennistä!', 'Pyyhkäise ja lyö oikealla hetkellä', 'ULTRA-superlyönnit', 'Voita saarten pomot', '9 sankaria – valitse tyylisi', 'Kerää 11 taikamailaa'],
  pl: ['Szybki tenis arcade!', 'Przesuń, by uderzyć w idealnym momencie', 'Superuderzenia ULTRA', 'Pokonaj bossów wysp', '9 bohaterów – wybierz styl', 'Zbierz 11 magicznych rakiet'],
  tr: ['Hızlı arcade tenis!', 'Kaydır ve tam zamanında vur', 'ULTRA süper vuruşlar', 'Ada patronlarını yen', '9 kahraman – tarzını seç', '11 sihirli raket topla'],
  id: ['Tenis arcade super cepat!', 'Geser untuk memukul tepat waktu', 'Pukulan super ULTRA', 'Kalahkan bos pulau', '9 pahlawan – pilih gayamu', 'Kumpulkan 11 raket ajaib'],
  cs: ['Rychlý arkádový tenis!', 'Švihni a odpal v pravou chvíli', 'Superúdery ULTRA', 'Poraz bossy ostrovů', '9 hrdinů – vyber si styl', 'Sbírej 11 kouzelných raket'],
};
const SPRAK = process.argv[2] === 'all' ? Object.keys(RUBRIK) : process.argv[2] ? process.argv[2].split(',') : ['en', 'sv'];
const ENHETER = process.argv[3] ? [process.argv[3]] : ['iphone', 'ipad'];
const BARA = process.env.BARA ? process.env.BARA.split(',').map(Number) : null;
const med = (n) => !BARA || BARA.includes(n);
const ENHET = { iphone: { vp: [402, 874], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 } };
const LOCALE = { en: 'en-US', sv: 'sv-SE', da: 'da-DK', de: 'de-DE', es: 'es-ES', fi: 'fi-FI', fr: 'fr-FR', it: 'it-IT', nb: 'nb-NO', nl: 'nl-NL', pl: 'pl-PL', pt: 'pt-BR', cs: 'cs-CZ', tr: 'tr-TR', id: 'id-ID' };
const idag = new Date().toISOString().slice(0, 10);
const START = { coins: 6400, beaten: { shelly: 3, pip: 3, mango: 2, bigclaw: 2, ember: 3, basalt: 2, cinder: 3 }, wins: 9, matches: 11, days: 4, sessions: 6, guide: { done: true, step: 99 },
  ups: { power: 4, control: 3, speed: 3 }, streak: { n: 4, last: idag, best: 4, freeze: 1 }, rackets: ['driftwood', 'palm', 'coral'], racket: 'coral', notis: { asked: true }, name: 'Kai', chars: ['kai', 'nyx', 'ronin', 'lani', 'mika'], char: 'kai' };

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
const fel = [];
async function sida(enhet, lang, save) {
  const E = ENHET[enhet];
  const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr, isMobile: true, hasTouch: true, locale: LOCALE[lang] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fel.push(`${enhet}/${lang}: ${e.message}`));
  await p.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await p.route('https://aceatoll.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await p.addInitScript((s) => { localStorage.setItem('aceatoll.save', JSON.stringify(s)); }, save);
  await p.goto(`${base}?lang=${lang}`);
  await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelector('#sheet').hidden = true; document.querySelector('#modal') && (document.querySelector('#modal').hidden = true); });
  return p;
}
async function rubrik(p, text) {
  await p.evaluate((text) => {
    let el = document.getElementById('__rubrik');
    if (!el) {
      el = document.createElement('div'); el.id = '__rubrik';
      el.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:500;padding:calc(env(safe-area-inset-top) + 4vh) 6vw 6vh;text-align:center;font-family:Fredoka,sans-serif;font-weight:700;font-size:min(9vw,70px);line-height:1.05;color:#fff8ec;pointer-events:none;' +
        'background:linear-gradient(rgba(13,42,74,.94) 0%,rgba(30,90,150,.8) 70%,rgba(30,90,150,0) 100%);' +
        'text-shadow:0 4px 0 #0d2a4a,0 8px 16px rgba(0,0,0,.35)';
      document.body.appendChild(el);
    }
    el.textContent = text;
    for (const s of ['.hudtop', 'header.top', '.logo', '.hhead']) document.querySelectorAll(s).forEach((x) => { x.style.visibility = 'hidden'; });
  }, text);
  await p.waitForTimeout(300);
}
// boten från tools/prov.mjs: sveper vid rätt tid
async function bot(p) {
  await p.evaluate(() => {
    const { M } = window.__aa, cv = document.querySelector('#c');
    const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
    const W = innerWidth, H = innerHeight;
    let busy = false, n = 0;
    const sw = (dx) => { busy = true; ev('pointerdown', W / 2, H * 0.85); setTimeout(() => { ev('pointermove', W / 2 + dx, H * 0.55); ev('pointerup', W / 2 + dx, H * 0.55); busy = false; }, 90); };
    setInterval(() => {
      if (!M.on || busy || window.__frys) return;
      if (M.state === 'serve' && M.server === 0 && M.tossT >= 0 && M.t - M.tossT > 6 / 13 - 0.11) { sw((n++ % 3 - 1) * 60); return; }
      const c = M.pred?.contact;
      if (M.state === 'rally' && M.lastHitter === 1 && M.ball.live && c && !M.queued && M.players[0].swing < 0) {
        const left = c.t - (M.t - M.ball.born);
        if (left < 0.1) sw((n++ % 3 - 1) * 80);
      }
    }, 8);
  });
}
// vänta tills bollen är i luften på väg mot motståndaren (snyggast bild)
const iRally = (p, min = 3) => p.waitForFunction((min) => { const M = window.__aa.M; return M.on && M.state === 'rally' && M.hits >= min && M.lastHitter === 0 && M.ball.live && (M.t - M.ball.born) > 0.25; }, min, { timeout: 90000, polling: 'raf' });

for (const lang of SPRAK) for (const enhet of ENHETER) {
  const ut = `${ROOT}app/store/skarmbilder/${lang}/`; mkdirSync(ut, { recursive: true });
  const R = RUBRIK[lang];
  const spara = async (p, n) => { await p.screenshot({ path: `${ut}${enhet}-${n}.png` }); console.log(`${lang}/${enhet}-${n}`); };
  let p;
  // 1 match på Kokosviken, 2 samma match med slaget precis gjort
  if (med(1) || med(2)) {
    p = await sida(enhet, lang, START);
    await p.evaluate(() => window.__aa.playRival(window.__aa.RIVALS.find((r) => r.id === 'mango')));
    await bot(p);
    if (med(1)) { await iRally(p, 2).catch(() => fel.push(`${enhet}/${lang}: ingen bollduell 1`)); await p.evaluate(() => { window.__frys = 1; window.__stopp = true; }); await rubrik(p, R[0]); await spara(p, 1); await p.evaluate(() => { window.__frys = 0; window.__stopp = false; document.getElementById('__rubrik')?.remove(); }); }
    if (med(2)) {
      await p.waitForFunction(() => { const M = window.__aa.M; return M.on && M.state === 'rally' && M.lastHitter === 0 && M.ball.live && (M.t - M.ball.born) < 0.12 && M.players[0].swing >= 0; }, null, { timeout: 90000, polling: 'raf' }).catch(() => fel.push(`${enhet}/${lang}: inget slag 2`));
      await p.evaluate(() => { window.__stopp = true; }); await rubrik(p, R[1]); await spara(p, 2);
    }
    await p.context().close();
  }
  // 3 ULTRA: Mikas superslag i slowmotion
  if (med(3)) {
    p = await sida(enhet, lang, { ...START, char: 'mika' });
    await p.evaluate(() => window.__aa.playRival(window.__aa.RIVALS.find((r) => r.id === 'pip')));
    await bot(p);
    await p.waitForFunction(() => { const M = window.__aa.M; return M.on && M.state === 'rally' && M.lastHitter === 1 && M.ball.live; }, null, { timeout: 60000, polling: 'raf' });
    await p.evaluate(() => { const M = window.__aa.M; M.power[0] = 3; M.armed = 'ultra'; });
    await p.waitForFunction(() => { const M = window.__aa.M; return M.cine && M.cine.t > 0.3; }, null, { timeout: 30000, polling: 'raf' }).catch(() => fel.push(`${enhet}/${lang}: inget superslag`));
    await p.evaluate(() => { window.__stopp = true; }); await rubrik(p, R[2]);
    await p.evaluate(() => { const b = document.querySelector('#ultraBan'); b.hidden = false; b.style.animation = 'none'; b.style.transform = 'skewY(-6deg)'; });
    await spara(p, 3);
    await p.context().close();
  }
  // 4 boss: Magmo vid vulkanen
  if (med(4)) {
    p = await sida(enhet, lang, { ...START, char: 'ronin' });
    await p.evaluate(() => window.__aa.playRival(window.__aa.RIVALS.find((r) => r.id === 'magmo')));
    await bot(p);
    await iRally(p, 3).catch(() => fel.push(`${enhet}/${lang}: ingen bollduell 4`));
    await p.evaluate(() => { window.__stopp = true; }); await rubrik(p, R[3]); await spara(p, 4);
    await p.context().close();
  }
  // 5 hjälteväljaren, 6 racketarna
  if (med(5) || med(6)) {
    p = await sida(enhet, lang, START);
    if (med(5)) { await p.evaluate(() => window.__aa.openHeroes('lani')); await p.waitForTimeout(1500); await rubrik(p, R[4]); await spara(p, 5); await p.evaluate(() => { document.querySelector('#hx').click(); }); await p.waitForTimeout(400); }
    if (med(6)) { await p.evaluate(() => window.__aa.openLocker('rackets')); await p.waitForTimeout(800); await rubrik(p, R[5]); await spara(p, 6); }
    await p.context().close();
  }
  if (process.env.GRANSKNING && enhet === 'iphone' && lang === 'en') {
    p = await sida(enhet, lang, START);
    await p.evaluate(() => window.__aa.openShop()); await p.waitForTimeout(800);
    mkdirSync(`${ROOT}app/store/iap`, { recursive: true });
    const tmp = `${ROOT}app/store/iap/granskning.png`;
    await p.screenshot({ path: tmp });
    execFileSync('python', ['-c', `from PIL import Image; Image.open(r'${tmp}').convert('RGB').resize((1242, 2208)).save(r'${ROOT}app/store/iap/granskning.jpg', quality=90)`]);
    console.log('app/store/iap/granskning.jpg');
    await p.context().close();
  }
}
await browser.close();
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'inga fel');
