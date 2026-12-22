// Poly Racket – menyerna, guiden, resultaten och kopplingen mellan match, sparning, köp, notiser och statistik.
import * as THREE from 'three';
import { initWorld, buildIsland, tickWorld, render, camera, scene, resize, renderer, currentIsland } from './world.js';
import { startMatch, tickMatch, endMatch, M, MAXP, inputStart, inputMove, inputEnd, pressPower, setPause } from './match.js';
import { makeFigure, animCritter, addGoldEdge } from './models.js';
import { ISLANDS, RIVALS, RIVAL_NAMES, RACKETS, CHARS, CHAR_NAMES, UPS, MAXUP, upCost, PRODUCTS, DAILY, SPECIES, HEROES, ULTRAS, SPECIALS, CUP_SKINS, CUP_SKIN0, GOLD_SKIN, heroSkin, bossOf } from './data.js';
import { cupDef, cupRival, cupState, cupResult, cupStartTry, CUP_TRIES } from './cup.js';
import { masterOpen, hasGold, islandMastered, goldEdges, goldCount, masterRival, masterWin } from './master.js';
import {
  save, persist, hadSave, addCoins, spend, addXp, xpNeed, isBeaten, nextRival, rivalOpen, islandOpen, totalStars, racketOwned, charOwned,
  curRacket, curChar, curSkin, skinOwned, dailyState, dailyValue, claimDaily, streakState, touchDay, missions, missionEvent, missionReady, claimMission,
  offerState, markOffer, today, daySeed, doubleCoins, islandsDone, HMAX, heroLevel, heroPerk, heroPerks, levelCoins, addHeroXp,
} from './save.js';
import { initAudio, sfx, playMusic, setSound, setMusic, duckMusic } from './audio.js';
import { t, LANG, LANGS, LANG_NAMES } from './i18n.js';
import { buy, restore, canBuy, priceText, startShop, shopOpened, showProduct } from './shop.js';
import { startNotify, askOnce, shouldAsk, friendPush, schedule } from './notify.js';
import { V as FR, startFriends, addFriend, removeFriend, gift, takeMail, mailbox, firstWin, rename, chalSave, chalFetch, profileSave, list as friendList } from './friends.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering } from './appupdate.js';
import { VERSION, APP_STORE_ID, BUNDLE, STATS_APP } from './config.js';

const $ = (s) => document.querySelector(s);
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SP_ICON = { blaze: '🔥', gust: '🌪️', tide: '🌊', thunder: '⚡', frost: '❄️', quake: '🪨', phantom: '👻', split: '✨' };
const UL_ICON = { inferno: '☄️', tsunami: '🌊', glacier: '🧊', overdrive: '⚡', overload: '🤖', rainbow: '🌈', trickster: '🗡️', shadow: '🌑', landslide: '🌋', pincer: '🦀', volcano: '🌋', inkstorm: '🐙', stampede: '🐃' };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const SP_EMOJI = { otter: '🦦', parrot: '🦜', crab: '🦀', turtle: '🐢', sandpiper: '🐦', monkey: '🐒', salamander: '🦎', goat: '🐐', fox: '🦊', gorilla: '🦍', dolphin: '🐬', puffer: '🐡', seal: '🦭', octopus: '🐙', eagle: '🦅', sheep: '🐑', lizard: '🦎', yak: '🐃', penguin: '🐧', frog: '🐸', walrus: '🦭', arcticfox: '🦊', polarbear: '🐻‍❄️' };
const ISLE_ICON = ['🥥', '🌋', '🐚', '⛈️', '🧊'];

// ---------- start ----------
save.sessions++; persist();
if (!save.name) { save.name = 'Otto' + (10 + Math.floor(Math.random() * 89)); persist(); }
try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: hadSave && save.matches > 0, forsta: save.firstDay || undefined }); } catch { /* ok */ }
startaAppuppdatering();
initWorld($('#c'));
initAudio(save);
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
document.documentElement.lang = LANG;

// ---------- menyscenen: ön med spelaren och nästa rival ----------
let menuObjs = [], menuT = 0, inMenu = true;
function buildMenuScene() {
  for (const o of menuObjs) scene.remove(o);
  menuObjs = [];
  const nr = nextRival() || RIVALS[RIVALS.length - 1];
  buildIsland(nr.island);
  const me = makeFigure(curChar(), curRacket(), curSkin());
  if (goldEdges()) addGoldEdge(me, goldEdges());
  me.position.set(-1.3, 0, 3.2); me.rotation.y = 0.4;
  const op = makeFigure(nr, { col: nr.tint || nr.gc || 0x888888, str: 0xffffff });
  op.position.set(1.4, 0, 1.6); op.rotation.y = -0.5; if (nr.boss) op.scale.setScalar(1.25);
  scene.add(me, op); menuObjs = [me, op];
}
function menuCam(dt) {
  menuT += dt;
  if (heroView) return heroCam(dt);
  const a = Math.sin(menuT * 0.12) * 0.5;
  // figurerna står i den öppna ytan mellan logotypen och korten
  const tall = window.innerWidth / window.innerHeight < 0.7;
  camera.position.set(Math.sin(a) * 9, 3.0, 9 + Math.cos(a) * 2);
  camera.lookAt(0, tall ? -0.75 : 0.4, 1.5);
  menuObjs.forEach((o, i) => animCritter(o, { t: menuT + i * 2, run: 0, swing: -1, cheer: false }));
}

// ---------- spelslingan ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (M.on) { if (!window.__stopp) tickMatch(dt); } else menuCam(dt);   // __stopp: fryser matchen för butiksbilderna
  tickWorld(dt);
  render();
  if (M.on) { dimButtons(); lobDropTip(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// knapparna blir genomskinliga när bollens ring eller figuren hamnar bakom dem (rapporten 19 dec)
const _v = new THREE.Vector3();
function behind(el, pts) {
  if (el.hidden) return false;
  const r = el.getBoundingClientRect();
  return pts.some(([x, y]) => x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14);
}
// lobb och stoppboll lärs ut i match 2 och 3, när rivalens läge gör dem rätt (rapporten 19 dec, m4)
function lobDropTip() {
  if (M.tut || cur?.chal || M.state !== 'rally' || save.matches < 1 || save.matches > 4) return;
  const op = M.players?.[1], c = M.pred?.contact;
  if (!op || !c || c.p.z <= 0) return;                          // bara när bollen är på väg till mig
  if (!save.tipLob && op.z > -6) { save.tipLob = true; persist(); hint(t('tipLob')); }
  else if (save.tipLob && !save.tipDrop && save.matches >= 2 && op.z < -11) { save.tipDrop = true; persist(); hint(t('tipDrop')); }
}
function dimButtons() {
  const pts = [], c = M.pred?.contact, me = M.players?.[0];
  const toScr = (x, y, z) => { _v.set(x, y, z).project(camera); pts.push([(_v.x + 1) / 2 * innerWidth, (1 - _v.y) / 2 * innerHeight]); };
  if (c && M.state === 'rally') toScr(c.p.x, 0, c.p.z);
  if (me) { toScr(me.x, 0.2, me.z); toScr(me.x, 1.6, me.z); }
  for (const id of ['#btnPower', '#btnUltra']) { const el = $(id); el.classList.toggle('dim', behind(el, pts)); }
}

// ---------- inmatning i matchen ----------
const cv = $('#c');
cv.addEventListener('pointerdown', (e) => { if (M.on) inputStart(e.clientX, e.clientY); });
cv.addEventListener('pointermove', (e) => { if (M.on) inputMove(e.clientX, e.clientY); });
cv.addEventListener('pointerup', (e) => { if (M.on) inputEnd(e.clientX, e.clientY); });
cv.addEventListener('pointercancel', (e) => { if (M.on) inputEnd(e.clientX, e.clientY); });
$('#btnPower').addEventListener('click', () => { if (pressPower('sp')) guideEvent('power'); });
$('#btnUltra').addEventListener('click', () => { pressPower('ultra'); });
$('#btnPause').addEventListener('click', () => { sfx('click'); setPause(true); renderToggles($('#pToggles')); $('#pause').hidden = false; });
$('#pResume').addEventListener('click', () => { sfx('click'); $('#pause').hidden = true; setPause(false); });
$('#pQuit').addEventListener('click', () => { sfx('click'); $('#pause').hidden = true; if (cur?.cup != null) cupResult(false); endMatch(); showMenu(); });

// ---------- toast och «säg» ----------
let toastT = 0;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }
let sayT = 0;
function say(big, small = '', cls = '') { const el = $('#say'); el.className = cls; el.innerHTML = esc(big) + (small ? `<small>${esc(small)}</small>` : ''); void el.offsetWidth; el.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => el.classList.remove('on'), cls ? 1300 : 900); }
const hint = (s) => { $('#hint').textContent = cur?.drill ? t('tr_' + cur.drill + '_h') : s || ''; };   // träningsplanen: övningens tips står kvar

// ---------- startskärmen ----------
function showMenu() {
  inMenu = true;
  syncProfile();
  $('#hud').hidden = true; $('#menu').hidden = false;
  playMusic('menu');
  buildMenuScene();
  updateMenu();
  setTimeout(() => guideResume(), 300);
}
function updateMenu() {
  $('#coins').textContent = save.coins.toLocaleString();
  $('#plv').textContent = save.plv;
  $('#xpFill').style.width = Math.min(100, (save.xp / xpNeed(save.plv)) * 100) + '%';
  const nr = nextRival();
  if (nr) {
    $('#nextIsland').textContent = `${ISLE_ICON[nr.island]} ${t('isl_' + ISLANDS[nr.island].id)} · ${nr.slot + 1}/${ISLANDS[nr.island].rivals.length}`;
    $('#nextName').textContent = `${SP_EMOJI[nr.sp]} ${t('vs')} ${RIVAL_NAMES[nr.id]}${nr.boss ? ' 👑' : ''}`;
    $('#nextInfo').textContent = t('riv_' + nr.id);
  } else {
    $('#nextIsland').textContent = '🏆 ' + t('champion');
    $('#nextName').textContent = t('allBeaten');
    $('#nextInfo').textContent = t('allBeatenD');
  }
  const ds = dailyState(), ss = streakState();
  $('#bDaily').hidden = !ds.ready;
  $('#streak').hidden = ss.n < 1; $('#streakN').textContent = ss.n;
  $('#bMis').hidden = !missionReady();
  $('#bChal').hidden = save.challenge.day === today();
  { const cs = cupState(); $('#bCup').hidden = save.wins < 1 || cs.over; }
  $('#bLocker').hidden = !UPS.some((k) => save.ups[k] < MAXUP && upCost(save.ups[k]) <= save.coins);
  $('#bShop').hidden = !offerState().active;
  $('#bFriends').hidden = !FR.mail.length;
  $('#bHeroes').hidden = !CHARS.some((c) => !c.boss && !charOwned(c) && c.price <= save.coins);
  // nästa hjälte att spara till (rapporten 19 dec, m17/p4)
  const nh = CHARS.filter((c) => !c.boss && !charOwned(c)).sort((a, b) => a.price - b.price)[0];
  $('#nextHero').hidden = !nh;
  if (nh) {
    $('#nextHero').dataset.id = nh.id;
    $('#nhTx').textContent = t('nextHero', { n: CHAR_NAMES[nh.id] });
    $('#nhFill').style.width = Math.min(100, (save.coins / nh.price) * 100) + '%';
    $('#nhNum').textContent = save.coins >= nh.price ? '✓' : `${save.coins.toLocaleString()} / ${nh.price.toLocaleString()}`;
    $('#nextHero').classList.toggle('ready', save.coins >= nh.price);
  }
}
$('#nextHero').addEventListener('click', () => { sfx('open'); openHeroes($('#nextHero').dataset.id); });
$('#btnPlay').addEventListener('click', () => { sfx('click'); const nr = nextRival(); if (nr) playRival(nr); else openMap(); });
$('#btnQuick').addEventListener('click', () => { sfx('click'); quickMatch(); });
$('#btnDouble').addEventListener('click', () => { sfx('open'); openDouble(); });
$('#btnChallenge').addEventListener('click', () => { sfx('open'); openChallenge(); });
$('#btnCup').addEventListener('click', () => { sfx('open'); openCup(); });
$('#btnDaily').addEventListener('click', () => { sfx('open'); openDaily(); });
$('#btnMissions').addEventListener('click', () => { sfx('open'); openMissions(); });
$('#btnSettings').addEventListener('click', () => { sfx('open'); openSettings(); });
$('#btnCoins').addEventListener('click', () => { sfx('open'); openShop(null, 'meny'); });
$('#btnLvl').addEventListener('click', () => { sfx('open'); openMap(); });
$('#tabMap').addEventListener('click', () => { sfx('open'); openMap(); });
$('#tabLocker').addEventListener('click', () => { sfx('open'); openLocker(); });
$('#tabHeroes').addEventListener('click', () => { sfx('open'); openHeroes(); });
$('#tabShop').addEventListener('click', () => { sfx('open'); openShop(null, 'meny'); });
$('#tabFriends').addEventListener('click', () => { sfx('open'); openFriends(); });

// ---------- skivor ----------
let onClose = null;
function sheet(title, html, bind, closeCb) {
  $('#sheetBody').innerHTML = `<div class="shead"><h2>${title}</h2><button class="x" id="sx">✕</button></div>${html}`;
  $('#sheet').hidden = false; $('#sheetBody').scrollTop = 0;
  onClose = closeCb || null;
  $('#sx').addEventListener('click', closeSheet);
  bind?.($('#sheetBody'));
}
function closeSheet() { sfx('click'); $('#sheet').hidden = true; updateMenu(); onClose?.(); onClose = null; guideEvent('close'); }
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
function modal(html, bind) { $('#modalBody').innerHTML = html; $('#modal').hidden = false; bind?.($('#modalBody')); }
const closeModal = () => { $('#modal').hidden = true; };
function reward(icon, title, text, cb) {
  sfx('reward');
  modal(`<div class="big-ic">${icon}</div><h2>${esc(title)}</h2><p>${esc(text)}</p><button class="btn go" id="rOk">${t('ok')}</button>`, (b) => b.querySelector('#rOk').addEventListener('click', () => { sfx('click'); closeModal(); cb?.(); guideEvent('close'); }));
}

// ---------- ökartan ----------
let mapIsle = null, mapMode = 'career';
// små bilder av öarna, ritade en gång med spelets egen 3D-scen (rapporten 19 dec, m19)
let isleShots = null;
function islandShots() {
  if (isleShots) return isleShots;
  isleShots = [];
  try {
    const keep = currentIsland(), pos = camera.position.clone(), q = camera.quaternion.clone();
    for (const o of menuObjs) o.visible = false;
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 150;
    const g = cv.getContext('2d'), src = renderer.domElement;
    ISLANDS.forEach((_, i) => {
      buildIsland(i);
      camera.position.set(9, 15, 24); camera.lookAt(0, 0, -1);
      renderer.render(scene, camera);
      const sw = src.width, sh = Math.round(sw * 150 / 360), sy = Math.max(0, Math.round(src.height * 0.42 - sh / 2));
      g.drawImage(src, 0, sy, sw, Math.min(sh, src.height - sy), 0, 0, 360, 150);
      isleShots[i] = cv.toDataURL('image/jpeg', 0.75);
    });
    for (const o of menuObjs) o.visible = true;
    buildIsland(keep); camera.position.copy(pos); camera.quaternion.copy(q);
  } catch { isleShots = []; }
  return isleShots;
}
function openMap() {
  const nr = nextRival();
  if (mapIsle == null) mapIsle = nr ? nr.island : 0;
  const is = ISLANDS[mapIsle];
  const tabs = ISLANDS.map((x, i) => `<button data-i="${i}" class="${i === mapIsle ? 'on' : ''}">${ISLE_ICON[i]}<span class="nm">${esc(t('isl_' + x.id))}</span>${islandOpen(i) ? '' : '🔒'}</button>`).join('');
  const nodes = is.rivals.map((r0) => {
    const r = RIVALS.find((x) => x.id === r0.id), open = rivalOpen(r) && islandOpen(r.island), st = save.beaten[r.id] | 0;
    const stars = [1, 2, 3].map((k) => `<span class="${k <= st ? '' : 'off'}">★</span>`).join('');
    return `<button class="node ${r.boss ? 'boss' : ''} ${open ? '' : 'lock'} ${nr && nr.id === r.id ? 'next' : ''}" data-r="${r.id}">
      <span class="face">${open ? SP_EMOJI[r.sp] : '🔒'}</span>
      <span class="tx" style="text-align:left;flex:1"><b>${esc(RIVAL_NAMES[r.id])}${r.boss ? ' 👑' : ''}</b><br><small>${esc(t('riv_' + r.id))}</small><br><small>${t('firstTo', { n: r.to })} · <i class="coin"></i> ${r.coins}${r.special ? ' · ' + SP_ICON[r.special] : ''}</small></span>
      <span class="stars">${stars}</span></button>`;
  }).join('');
  const lockTxt = islandOpen(mapIsle) ? '' : `<p class="fine">${t('isleLock', { b: RIVAL_NAMES[bossOf(mapIsle - 1).id] })}</p>`;
  const mOpen = masterOpen(mapIsle), master = mapMode === 'master' && mOpen;
  const mseg = islandOpen(mapIsle) ? `<div class="seg mseg"><button data-m="career" class="${master ? '' : 'on'}">🗺️ ${t('mCareer')}</button><button data-m="master" class="${master ? 'on' : ''} ${mOpen ? '' : 'lk'}">${mOpen ? '👑' : '🔒'} ${t('mMode')}</button></div>` : '';
  const mNodes = master ? is.rivals.map((r0) => {
    const r = RIVALS.find((x) => x.id === r0.id), m = masterRival(r), g = hasGold(r.id);
    return `<button class="node master ${r.boss ? 'boss' : ''}" data-mr="${r.id}"><span class="face">${SP_EMOJI[r.sp]}</span>
      <span class="tx" style="text-align:left;flex:1"><b>${esc(RIVAL_NAMES[r.id])}${r.boss ? ' 👑' : ''}</b><br><small>${t('firstTo', { n: m.to })} · <i class="coin"></i> ${m.coins}</small><br><small>ULTRA ${UL_ICON[m.ultra] || '💥'} ${esc(t('ul_' + m.ultra))}</small></span>
      <span class="gstar ${g ? '' : 'off'}">★</span></button>`;
  }).join('') : '';
  const mInfo = master ? `<p class="mdesc">${t('mD')}</p><p class="fine" style="margin-top:0">${t('mGoldN', { n: is.rivals.filter((r) => hasGold(r.id)).length, m: is.rivals.length })} · ${islandMastered(mapIsle) ? '👑 ' + t('mEdgeN', { n: goldEdges() }) : t('mEdgeD')}</p>` : '';
  const shot = islandShots()[mapIsle];
  const pic = shot ? `<div class="islepic ${islandOpen(mapIsle) ? '' : 'lock'}"><img src="${shot}" alt=""><b>${ISLE_ICON[mapIsle]} ${esc(t('isl_' + is.id))}</b></div>` : '';
  const trN = DRILLS.reduce((a, k) => a + (save.drills[k] | 0), 0);
  const trCard = `<button class="card trc" id="mTrain"><span class="ic">📋</span><span class="tx"><b>${t('trT')}</b><small>${t('trD')}</small></span><b class="trs">★ ${trN}/9</b></button>`;
  sheet(t('tMap'), `${trCard}<div class="isles">${tabs}</div>${pic}${master ? '' : `<p style="text-align:center">${esc(t('isd_' + is.id))} · ⭐ ${totalStars()}/${RIVALS.length * 3}</p>`}${lockTxt}${mseg}${mInfo}<div class="path">${master ? mNodes : nodes}</div>`, (b) => {
    b.querySelectorAll('.mseg button').forEach((x) => x.addEventListener('click', () => {
      sfx('click');
      if (x.dataset.m === 'master' && !mOpen) { toast(t('mLock', { b: RIVAL_NAMES[bossOf(mapIsle).id] })); return; }
      mapMode = x.dataset.m; openMap();
    }));
    b.querySelectorAll('[data-mr]').forEach((x) => x.addEventListener('click', () => { sfx('click'); $('#sheet').hidden = true; playRival(masterRival(RIVALS.find((y) => y.id === x.dataset.mr)), false, { master: true }); }));
    b.querySelectorAll('.isles button').forEach((x) => x.addEventListener('click', () => { sfx('click'); mapIsle = +x.dataset.i; openMap(); }));
    b.querySelector('#mTrain').addEventListener('click', () => { sfx('open'); openTraining(); });
    b.querySelectorAll('.isles .nm').forEach((n) => { let f = 12; while (n.scrollWidth > n.clientWidth + 1 && f > 8) n.style.fontSize = (--f) + 'px'; });
    b.querySelectorAll('.node[data-r]').forEach((x) => x.addEventListener('click', () => {
      const r = RIVALS.find((y) => y.id === x.dataset.r);
      if (!(rivalOpen(r) && islandOpen(r.island))) { sfx('click'); toast(islandOpen(r.island) ? t('beatPrev') : t('isleLock', { b: RIVAL_NAMES[bossOf(r.island - 1).id] })); return; }
      sfx('click'); $('#sheet').hidden = true; playRival(r);
    }));
  });
}

// ---------- skåpet: racketar, figurer, uppgraderingar ----------
let lockerTab = 'up';
function openLocker(tab) {
  if (tab) lockerTab = tab;
  if (lockerTab === 'chars') { lockerTab = 'up'; $('#sheet').hidden = true; openHeroes(); return; }
  const seg = ['up', 'rackets', 'chars'].map((k) => `<button data-k="${k}" class="${k === lockerTab ? 'on' : ''}">${t('lk_' + k)}</button>`).join('');
  let body = '';
  if (lockerTab === 'up') {
    body = UPS.map((k) => {
      const lv = save.ups[k], max = lv >= MAXUP, c = upCost(lv);
      const pips = Array.from({ length: MAXUP }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
      return `<div class="card"><span class="ic">${{ power: '💪', control: '🎯', speed: '👟' }[k]}</span><span class="tx"><b>${t('up_' + k)}</b><small>${t('upd_' + k)}</small><span class="pips">${pips}</span></span>
        ${max ? `<b>${t('max')}</b>` : `<button class="btn ${save.coins >= c ? 'go' : 'ghost'} tiny" id="up_${k}" data-k="${k}"><i class="coin"></i> ${c}</button>`}</div>`;
    }).join('') + `<p class="fine">${t('upHint')}</p>`;
  } else if (lockerTab === 'rackets') {
    body = RACKETS.map((r) => {
      const own = racketOwned(r.id), sel = curRacket().id === r.id;
      const need = r.need && !(islandsDone() >= r.need) && !own;
      let act;
      if (sel) act = `<b class="tag g">${t('chosen')}</b>`;
      else if (own) act = `<button class="btn sea tiny" data-sel="${r.id}">${t('choose')}</button>`;
      else if (r.reward) act = `<small>${t('rkReward')}</small>`;
      else if (r.pack === 'starter' && !own && save.coins < r.price) act = `<button class="btn ghost tiny" data-buy="${r.id}"><i class="coin"></i> ${r.price}</button>`;
      else if (need) act = `<small>🔒 ${t('rkNeed', { i: t('isl_' + ISLANDS[r.need - 1].id) })}</small>`;
      else act = `<button class="btn ${save.coins >= r.price ? 'go' : 'ghost'} tiny" data-buy="${r.id}"><i class="coin"></i> ${r.price}</button>`;
      return `<div class="card ${sel ? 'sel' : ''}"><span class="ic">${SP_ICON[r.special]}</span><span class="tx"><b>${t('rk_' + r.id)}</b><small>${t('sp_' + r.special)}</small><small>💪 ${'▮'.repeat(r.pow)}${'▯'.repeat(5 - r.pow)} 🎯 ${'▮'.repeat(r.ctl)}${'▯'.repeat(5 - r.ctl)}</small></span>${act}</div>`;
    }).join('');
  } else {
    body = CHARS.map((c) => {
      const own = charOwned(c), sel = curChar().id === c.id;
      let act;
      if (sel) act = `<b class="tag g">${t('chosen')}</b>`;
      else if (own) act = `<button class="btn sea tiny" data-csel="${c.id}">${t('choose')}</button>`;
      else if (c.boss) act = `<small>🔒 ${t('chBoss', { b: RIVAL_NAMES[c.boss] })}</small>`;
      else act = `<button class="btn ${save.coins >= c.price ? 'go' : 'ghost'} tiny" data-cbuy="${c.id}"><i class="coin"></i> ${c.price}</button>`;
      return `<div class="card ${sel ? 'sel' : ''}"><span class="ic">${SP_EMOJI[c.sp]}</span><span class="tx"><b>${esc(CHAR_NAMES[c.id])}</b><small>${t('spc_' + c.sp)}</small></span>${act}</div>`;
    }).join('') + `<p class="fine">${t('chHint')}</p>`;
  }
  sheet(t('tLocker'), `<div class="seg">${seg}</div>${body}`, (b) => {
    b.querySelectorAll('.seg button').forEach((x) => x.addEventListener('click', () => { sfx('click'); openLocker(x.dataset.k); }));
    b.querySelectorAll('[data-k][id^="up_"]').forEach((x) => x.addEventListener('click', () => {
      const k = x.dataset.k, c = upCost(save.ups[k]);
      if (!spend(c)) { sfx('click'); needCoins(c); return; }
      save.ups[k]++; persist(); sfx('buy'); toast(t('upDone', { u: t('up_' + k), n: save.ups[k] })); guideEvent('upgrade'); openLocker();
    }));
    b.querySelectorAll('[data-sel]').forEach((x) => x.addEventListener('click', () => { sfx('click'); save.racket = x.dataset.sel; persist(); buildMenuScene(); openLocker(); }));
    b.querySelectorAll('[data-buy]').forEach((x) => x.addEventListener('click', () => {
      const r = RACKETS.find((y) => y.id === x.dataset.buy);
      if (!spend(r.price)) { sfx('click'); needCoins(r.price); return; }
      st8('racket_kopt'); st8('racket_kopt:' + r.id);
      save.rackets.push(r.id); save.racket = r.id; persist(); sfx('unlock'); buildMenuScene(); openLocker();
      reward(SP_ICON[r.special], t('rk_' + r.id), t('sp_' + r.special));
    }));
    b.querySelectorAll('[data-csel]').forEach((x) => x.addEventListener('click', () => { sfx('click'); save.char = x.dataset.csel; persist(); buildMenuScene(); openLocker(); }));
    b.querySelectorAll('[data-cbuy]').forEach((x) => x.addEventListener('click', () => {
      const c = CHARS.find((y) => y.id === x.dataset.cbuy);
      if (!spend(c.price)) { sfx('click'); needCoins(c.price); return; }
      save.chars.push(c.id); save.char = c.id; persist(); sfx('unlock'); buildMenuScene(); openLocker();
    }));
  });
}
function needCoins(c, plats = 'skap') { toast(t('needCoins', { c: c - save.coins })); setTimeout(() => openShop(null, plats), 700); }

// ---------- hjältarna: välj figur och design ----------
let heroView = null;   // { i: index i CHARS, skin, fig }
function openHeroes(id) {
  const i = Math.max(0, CHARS.findIndex((c) => c.id === (id || curChar().id)));
  heroView = { i, skin: curSkin(CHARS[i].id), fig: null, spin: 0 };
  $('#menu').hidden = true; $('#heroes').hidden = false; $('#sheet').hidden = true;
  showHero();
}
function closeHeroes() { sfx('click'); heroView = null; $('#heroes').hidden = true; showMenu(); }
function heroFig() {
  const c = CHARS[heroView.i];
  for (const o of menuObjs) scene.remove(o);
  const f = makeFigure(c, curRacket(), heroView.skin);
  if (goldEdges()) addGoldEdge(f, goldEdges());
  f.position.set(0, 0, 2); f.rotation.y = 0.35; if (c.sp) f.scale.setScalar(0.85);
  scene.add(f); menuObjs = [f]; heroView.fig = f; heroView.swingT = 0;
}
function showHero() {
  const c = CHARS[heroView.i], H = c.hero ? HEROES[c.hero] : null, own = charOwned(c), sel = curChar().id === c.id;
  heroFig();
  $('#hName').textContent = CHAR_NAMES[c.id];
  $('#hNum').textContent = `${heroView.i + 1}/${CHARS.length}`;
  // hjältenivån: mätare och vad nästa nivå ger (rapporten 19 dec, s3)
  $('#hLvl').hidden = !H;
  if (H) {
    const L = heroLevel(c.id), pct = L.need ? Math.round((L.xp / L.need) * 100) : 100;
    $('#hLvl').innerHTML = `<b>${t('hLvl', { n: L.lvl })}<small>/${HMAX}</small></b><span class="bar"><i style="width:${pct}%"></i></span><small>${L.need ? `${L.xp}/${L.need} xp` : '★'}</small>
      <em>${esc(L.lvl < HMAX ? t('hNext', { r: perkText(L.lvl + 1) }) : t('hLvlMax'))}${L.lvl === 1 && !(save.hxp[c.id] | 0) ? ' · ' + esc(t('hHow')) : ''}</em>`;
  }
  const ge = goldEdges();                                    // Mästarseriens guldkant
  $('#hEdge').hidden = !ge; $('#hEdge').textContent = '👑 ' + t('mEdgeN', { n: ge });
  document.querySelector('.hpanel').classList.toggle('goldedge', ge > 0);
  $('#hUltIc').textContent = UL_ICON[c.ultra] || '💥';
  $('#hUlt').textContent = 'ULTRA · ' + t('ul_' + c.ultra);
  $('#hUltD').textContent = t('uld_' + c.ultra);
  const bar = (n) => `<span class="bar5">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  $('#hStats').innerHTML = `<span>👟 ${t('up_speed')}</span>${bar(c.spd)}<span>💪 ${t('up_power')}</span>${bar(c.pow)}<span>🎯 ${t('up_control')}</span>${bar(c.ctl)}`;
  // designerna
  // designerna: tre i HEROES och de vunna Ö-cupdesignerna
  const idx = H ? [0, 1, 2, GOLD_SKIN, ...[...save.cupSkins].sort().map((i) => CUP_SKIN0 + i)] : [];
  $('#hSkins').innerHTML = idx.map((i) => {
    const k = heroSkin(H, i), ok = own && skinOwned(c.id, i), on = heroView.skin === i, cup = i >= CUP_SKIN0;
    const name = cup ? cupSkinName(i - CUP_SKIN0) : t('sk_' + k.key), gold = i === GOLD_SKIN;
    const tag = i === 0 ? '' : ok ? (curSkin(c.id) === i && sel ? '✓' : cup ? '🏆' : gold ? '★10' : '') : gold ? '🔒 ★10' : `<i class="coin"></i> ${k.price}`;
    return `<button data-s="${i}" class="${on ? 'on' : ''} ${gold ? 'gold' : ''}"><span class="sw" style="background:linear-gradient(135deg, ${hex(k.top)} 50%, ${hex(k.glow)} 50%)"></span>${esc(name)}<em>${tag}</em></button>`;
  }).join('');
  // knappen
  let act;
  const sk = H ? heroSkin(H, heroView.skin) : null;
  if (!own) act = c.boss ? `<p class="fine">🔒 ${t('chBoss', { b: RIVAL_NAMES[c.boss] })}</p>` : `<button class="btn ${save.coins >= c.price ? 'go' : 'ghost'}" id="hBuy"><i class="coin"></i> ${c.price.toLocaleString()}</button>`
    + (save.coins < c.price ? `<p class="fine hmiss">${t('needCoins', { c: (c.price - save.coins).toLocaleString() })} · <a href="#" id="hGet">${t('getCoins')}</a></p>` : '');
  else if (H && heroView.skin === GOLD_SKIN && !skinOwned(c.id, GOLD_SKIN)) act = `<p class="fine">🔒 ${t('hNeed10', { h: CHAR_NAMES[c.id] })}</p>`;
  else if (H && !skinOwned(c.id, heroView.skin)) act = `<button class="btn ${save.coins >= sk.price ? 'go' : 'ghost'}" id="hSkinBuy">${esc(t('sk_' + sk.key))} · <i class="coin"></i> ${sk.price.toLocaleString()}</button>`;
  else if (sel && curSkin(c.id) === heroView.skin) act = `<b class="tag g">✓ ${t('chosen')}</b>`;
  else act = `<button class="btn go" id="hSel">${t('choose')}</button>`;
  // Mästarpaketet på Rex sida (p7): Rex, tre designer och 3 000 mynt för riktiga pengar
  if (c.id === PRODUCTS.masterpack.hero && !save.kop.masterpack && !save.kop.allt && showProduct('masterpack'))
    act += `<p class="fine hpack"><a href="#" id="hPack">👑 ${t('p_masterpack')} · ${esc(canBuy() ? priceText('masterpack') : t('inApp'))}</a></p>`;
  $('#hAct').innerHTML = act;
  $('#hSkins').querySelectorAll('[data-s]').forEach((x) => x.addEventListener('click', () => { sfx('click'); heroView.skin = +x.dataset.s; showHero(); }));
  $('#hGet')?.addEventListener('click', (e) => { e.preventDefault(); sfx('open'); openShop(null, 'hjalte'); });
  $('#hPack')?.addEventListener('click', (e) => { e.preventDefault(); sfx('open'); st8('mastarpaket_visat'); openShop('masterpack', 'rex'); });
  $('#hBuy')?.addEventListener('click', () => {
    if (!spend(c.price)) { sfx('click'); needCoins(c.price, 'hjalte'); return; }
    st8('hjalte_kopt'); st8('hjalte_kopt:' + c.id);
    save.chars.push(c.id); save.char = c.id; save.skin[c.id] = 0; heroView.skin = 0; persist(); sfx('unlock'); showHero();
    reward(UL_ICON[c.ultra] || '🦸', CHAR_NAMES[c.id], 'ULTRA · ' + t('ul_' + c.ultra));
  });
  $('#hSkinBuy')?.addEventListener('click', () => {
    if (!spend(sk.price)) { sfx('click'); needCoins(sk.price, 'hjalte'); return; }
    st8('design_kopt');
    (save.skins[c.id] ||= []).push(heroView.skin); save.skin[c.id] = heroView.skin; save.char = c.id; persist(); sfx('unlock'); showHero();
  });
  $('#hSel')?.addEventListener('click', () => { sfx('buy'); save.char = c.id; save.skin[c.id] = heroView.skin; persist(); showHero(); });
}
function heroCam(dt) {
  const f = heroView.fig; if (!f) return;
  heroView.spin += dt; heroView.swingT += dt;
  f.rotation.y = 0.35 + Math.sin(heroView.spin * 0.6) * 0.5;
  const sw = heroView.swingT % 3.2 < 0.4 ? (heroView.swingT % 3.2) / 0.4 : -1;
  animCritter(f, { t: menuT, run: 0, swing: sw, side: 1 });
  const portrait = window.innerWidth / window.innerHeight < 0.8;
  const dist = (portrait ? 4.3 : 4.6) * (camera.fov < 50 ? 1.4 : 1);
  camera.position.set(0, portrait ? 1.25 : 1.6, 2 + dist);
  camera.lookAt(0, portrait ? 0.15 : 0.8, 2);
}
$('#hx').addEventListener('click', closeHeroes);
$('#hPrev').addEventListener('click', () => { sfx('click'); heroView.i = (heroView.i + CHARS.length - 1) % CHARS.length; heroView.skin = curSkin(CHARS[heroView.i].id); showHero(); });
$('#hNext').addEventListener('click', () => { sfx('click'); heroView.i = (heroView.i + 1) % CHARS.length; heroView.skin = curSkin(CHARS[heroView.i].id); showHero(); });

// ---------- butiken ----------
function openShop(focus, plats) {
  shopOpened();
  if (plats) st8('butik_oppnad:' + plats);   // varifrån butiken öppnas (rapporten 19 dec, p2)
  const web = !canBuy();
  const of = offerState();
  const row = (k, ic, name, desc) => {
    const p = PRODUCTS[k], own = p.once && save.kop[k];
    const tag = p.tag ? `<span class="tag ${p.tag === 'best' ? 'g' : ''}">${t(p.tag === 'best' ? 'tagBest' : 'tagPopular')}</span>` : '';
    return `<div class="card ${focus === k ? 'hl' : ''}"><span class="ic">${ic}</span><span class="tx"><b>${name}${tag}</b><small>${desc}</small></span>${own ? `<b class="tag g">✓ ${t('owned')}</b>` : `<button class="btn buy tiny" data-p="${k}">${web ? t('inApp') : esc(priceText(k))}</button>`}</div>`;
  };
  const allOwn = !!save.kop.allt;
  const parts = `<div class="shopparts"><span>🎾 ${RACKETS.filter((x) => x.id !== 'goldace').length}</span><span>🧑 ${CHARS.length}</span><span>🏝️ ${ISLANDS.length}</span><span>🪙 ×2</span></div>`;
  const big = `<div class="shopbig"><b>🏝️ ${t('p_allt')}</b>${parts}<p>${t('pd_allt')}</p>${allOwn ? `<b>✓ ${t('owned')}</b>` : `<button class="btn coral" data-p="allt">${web ? t('inApp') : esc(priceText('allt'))}</button>`}</div>`;
  const starter = row('starter', '🎁', t('p_starter') + (of.active ? ` <span class="tag">⏱ ${Math.ceil(of.left / 3600e3)} h</span>` : ''), t('pd_starter'));
  const first = of.active && !save.kop.starter;            // erbjudandet först när det gäller, annars Allt överst (rapporten 19 dec)
  const pack = showProduct('masterpack') && !allOwn ? row('masterpack', '👑', t('p_masterpack'), t('pd_masterpack')) : '';   // p7
  const html = (first ? starter + big : big + starter) + pack
    + `<h3>${t('foreverH')}</h3>` + row('double', '✖️2', t('p_double'), t('pd_double'))
    + `<h3>${t('coinsH')}</h3>` + row('coins_s', '🪙', t('p_coins', { c: PRODUCTS.coins_s.coins.toLocaleString() }), t('pd_coins_s'))
    + row('coins_m', '💰', t('p_coins', { c: PRODUCTS.coins_m.coins.toLocaleString() }), t('pd_coins_m'))
    + row('coins_l', '🏆', t('p_coins', { c: PRODUCTS.coins_l.coins.toLocaleString() }), t('pd_coins_l'))
    + `<p class="fine">${web ? t('shopWeb') : t('realMoney')}</p><div style="text-align:center"><button class="btn ghost tiny" id="restore">${t('restore')}</button></div><p class="fine">${t('oneTime')}</p>`;
  sheet(t('tShop'), html, (b) => {
    b.querySelectorAll('[data-p]').forEach((x) => x.addEventListener('click', async () => {
      const k = x.dataset.p; sfx('click');
      if (web) { toast(t('shopWeb')); return; }
      x.disabled = true;
      const r = await buy(k);
      x.disabled = false;
      if (r === 'ok') { sfx('buy'); afterBuy(k); }
      else if (r === 'pending') toast(t('buyPending'));
      else if (r === 'error') toast(t('buyErr'));
      else if (r === 'owned') toast(t('owned'));
    }));
    b.querySelector('#restore').addEventListener('click', async () => { sfx('click'); const n = await restore(); toast(typeof n === 'number' ? t('restored', { n }) : t('buyErr')); openShop(); });
  });
}
function afterBuy(k) {
  updateMenu();
  const p = PRODUCTS[k];
  if (k === 'masterpack') { reward('👑', CHAR_NAMES.rex, t('pd_masterpack'), () => { if (!$('#sheet').hidden) openShop(); }); buildMenuScene(); return; }
  reward(k === 'allt' ? '🏝️' : k === 'double' ? '✖️2' : '🪙', t('bought'), p.coins ? t('gotCoins', { c: p.coins.toLocaleString() }) : t('pd_' + k), () => { if (!$('#sheet').hidden) openShop(); });
  buildMenuScene();
}
startShop((k) => { if (k) afterBuy(k); else updateMenu(); });

// ---------- dagens gåva ----------
function openDaily() {
  const ds = dailyState(), ss = streakState();
  const cards = DAILY.map((d, i) => {
    const step = i + 1, done = ds.ready ? step < ds.step : step <= save.daily.step % 7 || (save.daily.step % 7 === 0 && save.daily.step > 0 && !ds.ready);
    const now = ds.ready && step === ds.step;
    const ic = typeof d === 'object' ? (d.box ? '🎁' : '🎾') : '🪙';
    return `<div class="day ${done ? 'done' : ''} ${now ? 'now' : ''} ${step === 7 ? 'big' : ''}">${t('dayN', { d: step })}<b>${ic}</b>${dailyValue(step)}</div>`;
  }).join('');
  const bonus = Math.min(100, ss.n * 10);
  sheet(t('dailyT'), `<div class="days">${cards}</div>
    <div class="card"><span class="ic">🔥</span><span class="tx"><b>${t('streakDays', { n: ss.n })}</b><small>${t('streakD', { p: bonus })}</small><small>${t('freeze', { n: save.streak.freeze })}</small></span></div>
    <div style="text-align:center;margin-top:10px">${ds.ready ? `<button class="btn go" id="claim">${t('claim', { c: dailyValue(ds.step) })}</button>` : `<p>${t('dailyDone')}</p>`}</div>`, (b) => {
    b.querySelector('#claim')?.addEventListener('click', () => {
      const r = claimDaily(); if (!r) return;
      sfx('coin');
      const extra = r.extra?.up ? ' + ' + t('upDone', { u: t('up_' + r.extra.up), n: save.ups[r.extra.up] }) : r.extra?.box ? ' + ' + t('boxGot', { c: r.extra.box }) : '';
      reward('🎁', t('dayN', { d: r.step }), t('gotCoins', { c: r.coins }) + extra, () => { openDaily(); guideEvent('daily'); });
    });
  });
}

// ---------- uppdrag ----------
function openMissions() {
  const ms = missions();
  const html = ms.map((m, i) => `<div class="card"><span class="ic">${{ win: '🏆', perfect: '✨', special: '🔥', ace: '💥', rally: '🔁', points: '🎾', challenge: '🎯', drop: '🪶', lob: '🌈' }[m.id.replace(/\d$/, '')]}</span>
    <span class="tx"><b>${t('m_' + m.id.replace(/\d$/, ''), { n: m.goal })}</b><span class="bar"><i style="width:${(m.prog / m.goal) * 100}%"></i></span><small>${m.prog}/${m.goal} · <i class="coin"></i> ${m.coins}</small></span>
    ${m.claimed ? '<b class="tag g">✓</b>' : m.prog >= m.goal ? `<button class="btn go tiny" data-i="${i}">${t('take')}</button>` : ''}</div>`).join('');
  sheet(t('missionsT'), `<p style="text-align:center">${t('missionsD')}</p>${html}`, (b) => {
    b.querySelectorAll('[data-i]').forEach((x) => x.addEventListener('click', () => { const c = claimMission(+x.dataset.i); if (c) { sfx('coin'); toast(t('gotCoins', { c })); openMissions(); } }));
  });
}

// ---------- vänner ----------
function openFriends() {
  const mail = takeMail();
  if (mail.length) { const c = mail.reduce((a, m) => a + (m.coins | 0), 0); if (c) { addCoins(c, true); sfx('coin'); toast(t('giftGot', { c })); } }
  const list = FR.friends.map((f) => {
    // vänmatchen (s4): vännens hjälte som spöke, och ställningen mellan er
    const p = ghostChar(f), vs = save.vs[f.kod], lead = vs && vs.w > vs.l;
    const info = p ? `<small class="fvh">${esc(CHAR_NAMES[p.c.id])}${p.c.hero ? ' · ' + t('hLvl', { n: p.lvl }) : ''}${vs ? ` · ${lead ? '👑 ' : ''}${t('fvRec', { w: vs.w, l: vs.l })}` : ''}</small>` : '';
    return `<div class="card"><span class="ic">${f.inne ? '🟢' : '⚪'}</span><span class="tx"><b>${esc(f.namn)}${lead ? ' 👑' : ''}</b><small>${f.inne ? t('playingNow') : t('offlineNow')} · ${esc(f.kod)}</small>${info}</span>`
      + `${p ? `<button class="btn go tiny" data-v="${esc(f.kod)}">⚔️ ${t('fvPlay')}</button>` : ''}<button class="btn sun tiny" data-g="${esc(f.kod)}">🎁 100</button></div>`;
  }).join('');
  const html = `<div class="card hl"><span class="ic">🎾</span><span class="tx"><b>${t('yourCode')}: ${esc(FR.code || '…')}</b><small>${t('yourName')}: ${esc(save.name)}</small></span><button class="btn sea tiny" id="share">${t('share')}</button></div>
    ${FR.online || FR.code ? '' : `<p class="fine">${t('noServer')}</p>`}
    <div style="display:flex;gap:8px;margin:10px 0"><input class="code" id="fcode" maxlength="6" placeholder="${t('friendCode')}"><button class="btn go" id="fadd">${t('add')}</button></div>
    <h3>${t('yourFriends')}</h3>${list || `<p class="fine">${t('noFriends')}</p>`}
    ${list && FR.friends.some(ghostChar) ? `<p class="fine">${t('fvD')}</p>` : ''}
    <div style="text-align:center;margin-top:10px"><button class="btn ghost tiny" id="fname">✏️ ${t('changeName')}</button></div>`;
  sheet(t('tFriends'), html, (b) => {
    b.querySelector('#share').addEventListener('click', () => { sfx('click'); window.flerspel8?.dela({ id: APP_STORE_ID, text: t('shareText', { c: FR.code || '' }) }); });
    b.querySelector('#fadd').addEventListener('click', async () => {
      const code = b.querySelector('#fcode').value; sfx('click');
      const f = await addFriend(code);
      if (f) { toast(t('friendAdded', { n: f.namn })); openFriends(); } else toast(FR.error === 'DET ÄR DIN EGEN KOD' ? t('ownCode') : t('notFound'));
    });
    b.querySelectorAll('[data-g]').forEach((x) => x.addEventListener('click', async () => { sfx('click'); const ok = await gift(x.dataset.g); toast(ok ? t('giftSent') : t('giftLater')); }));
    b.querySelectorAll('[data-v]').forEach((x) => x.addEventListener('click', () => { const f = FR.friends.find((v) => v.kod === x.dataset.v); if (!f) return; sfx('open'); $('#sheet').hidden = true; playFriend(f); }));
    b.querySelector('#fname').addEventListener('click', () => {
      const n = prompt(t('changeName'), save.name);
      if (n && n.trim()) { save.name = n.trim().slice(0, 16); persist(); rename(); openFriends(); }
    });
  });
  friendList().then(() => { if (!$('#sheet').hidden && $('#fcode')) { /* uppdaterad lista visas nästa gång */ } });
}

// ---------- dagens utmaning ----------
async function openChallenge() {
  const c = save.challenge, played = c.day === today();
  sheet(t('chalT'), `<p style="text-align:center">${t('chalD')}</p>
    <div class="card hl"><span class="ic">🎯</span><span class="tx"><b>${played ? t('chalBest', { s: c.best }) : t('chalNone')}</b><small>${t('chalRules')}</small></span></div>
    <h3>${t('chalFriends')}</h3><div id="chalList"><p class="fine">…</p></div>
    <div style="text-align:center;margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${gcBtn('chalGc')}<button class="btn go big" id="chalGo">${t('play')}</button></div>`, (b) => {
    b.querySelector('#chalGo').addEventListener('click', () => { sfx('click'); $('#sheet').hidden = true; playChallenge(); });
    b.querySelector('#chalGc')?.addEventListener('click', () => { sfx('click'); gcShow('utmaning'); });
  });
  const j = await chalFetch(today());
  const el = $('#chalList'); if (!el) return;
  const rows = (j?.vanner || []).map((v, i) => `<div class="card"><span class="ic">${i + 1}</span><span class="tx"><b>${esc(v.namn)}</b></span><b>${v.poang}</b></div>`).join('');
  el.innerHTML = rows || `<p class="fine">${FR.code ? t('chalNoFriends') : t('noServer')}</p>`;
}

// ---------- Ö-cupen: veckans turnering (rapporten 19 dec, s1) ----------
const CUP_COINS = 1000;                                   // pris när öns cupdesign redan är vunnen
const cupSkinName = (i) => `${t('sk_cup')} ${ISLE_ICON[i]}`;
function cupChip(r, cls = '') {
  if (r === null) return `<span class="chip me ${cls}">🧑 ${esc(t('cupYou'))}</span>`;
  if (!r) return '<span class="chip unk">?</span>';
  return `<span class="chip ${cls}">${SP_EMOJI[r.sp]} ${esc(RIVAL_NAMES[r.id])}</span>`;
}
function openCup() {
  if (save.wins < 1) { toast(t('cupLock')); return; }
  const def = cupDef(), st = cupState(), { slots, q, s: sf, opp } = def;
  const at = st.round, lost = st.lost ? save.cup.lostAt ?? -1 : -1;
  const done = (k) => at > k || lost >= k;                 // rundan k är spelad i det här försöket
  const meWon = (k) => at > k || lost > k;
  const cls = (r, w, k) => (done(k) ? (r === w ? 'win' : 'out') : '');
  // kvartsfinalen: alla åtta, sedan de som gått vidare
  const qW = [meWon(0) ? null : opp[0], q[1], q[2], q[3]];
  const col1 = [0, 1, 2, 3].map((p) => `<div class="pair">${cupChip(slots[p * 2], cls(slots[p * 2], qW[p], 0))}${cupChip(slots[p * 2 + 1], cls(slots[p * 2 + 1], qW[p], 0))}</div>`).join('');
  const semi = done(0) ? qW : [undefined, undefined, undefined, undefined];
  const sW = [meWon(1) ? null : opp[1], sf[1]];
  const col2 = [0, 1].map((p) => `<div class="pair">${cupChip(semi[p * 2], done(0) ? cls(semi[p * 2], sW[p], 1) : '')}${cupChip(semi[p * 2 + 1], done(0) ? cls(semi[p * 2 + 1], sW[p], 1) : '')}</div>`).join('');
  const fin = done(1) ? sW : [undefined, undefined];
  const fW = meWon(2) ? null : opp[2];
  const col3 = `<div class="pair">${cupChip(fin[0], done(1) ? cls(fin[0], fW, 2) : '')}${cupChip(fin[1], done(1) ? cls(fin[1], fW, 2) : '')}</div>`;
  const tree = `<div class="bhead"><small>${t('cupR0')}</small><small>${t('cupR1')}</small><small>${t('cupR2')}</small></div><div class="bracket"><div class="col">${col1}</div><div class="col">${col2}</div><div class="col">${col3}</div></div>`;
  const coinPrize = st.won ? save.cup.got === 'coins' : save.cupSkins.includes(def.island);
  const prize = coinPrize ? t('cupPrizeC', { c: CUP_COINS.toLocaleString() }) : t('cupPrize', { d: cupSkinName(def.island) });
  let go;
  if (st.won) go = `<div class="card hl"><span class="ic">🏆</span><span class="tx"><b>${t('cupWon')}</b><small>${t('cupNew')}</small></span></div>`;
  else if (st.over) go = `<div class="card"><span class="ic">🌊</span><span class="tx"><b>${t('cupLost')}</b><small>${t('cupNew')}</small></span></div>`;
  else if (st.lost) go = `<div class="cupgo"><button class="btn go" id="cupGo">${t('cupRetry', { n: st.left })}</button></div>`;
  else go = `<div class="cupgo"><button class="btn go" id="cupGo">▶ ${t('cupR' + at)}</button></div>`;
  sheet('🏆 ' + t('cupT'), `<p class="cuphead">${t('cupWeek', { w: def.wk.w, i: ISLE_ICON[def.island] + ' ' + t('isl_' + ISLANDS[def.island].id) })}</p>
    <div class="card hl cupprize"><span class="ic">🏆</span><span class="tx"><b>${esc(prize)}</b><small>${t('cupD')}</small></span></div>
    ${tree}${go}<p class="fine">${t('cupTries', { n: CUP_TRIES })} · ${t('cupDays', { d: st.days })}${save.cupWins ? ' · ' + t('cupTrophies', { n: save.cupWins }) : ''}</p>${gcOk() ? `<div style="text-align:center">${gcBtn('cupGc')}</div>` : ''}`, (b) => {
    b.querySelector('#cupGo')?.addEventListener('click', () => { sfx('click'); playCup(); });
    b.querySelector('#cupGc')?.addEventListener('click', () => { sfx('click'); gcShow('cup'); });
  });
}
function playCup() {
  const def = cupDef(), st = cupState();
  if (st.over) { openCup(); return; }
  if (cupStartTry()) st8('cup_start');
  $('#sheet').hidden = true;
  const k = save.cup.round;
  playRival(cupRival(def, k), false, { cup: k, island: def.island });
}
function cupOver(c, won, streak) {
  const r = c.r, sc = M.score, res = cupResult(won);
  let coins = won ? r.coins : Math.round(r.coins * 0.3), prize = '', design = false;
  const xp = 20 + sc[0] * 4 + (won ? 25 : 0);
  if (won) { save.wins++; missionEvent('win'); }
  coins += M.stats.perfect * 4;
  if (res.champion) {
    save.cupWins++; st8('cup_vunnen');
    const isl = save.cup.island;
    if (!save.cupSkins.includes(isl)) { save.cupSkins.push(isl); prize = t('cupWonD', { d: cupSkinName(isl) }); design = true; save.cup.got = 'design'; }
    else { coins += CUP_COINS; prize = t('cupWonC', { c: CUP_COINS.toLocaleString() }); save.cup.got = 'coins'; }
  } else if (won) st8('cup_runda' + (res.round + 1));
  const got = addCoins(coins), lv = addXp(xp), hg = heroGain(xp);
  persist();
  sfx(won ? 'win' : 'lose');
  const left = CUP_TRIES - save.cup.tries;
  let act;
  if (res.champion) act = design ? `<button class="btn go" id="cuDesign">${t('cupShow')}</button>` : `<button class="btn go" id="cuCup">🏆 ${t('cupT')}</button>`;
  else if (won) act = `<button class="btn go" id="cuNext">▶ ${t('cupR' + (res.round + 1))}</button>`;
  else if (res.retry) act = `<button class="btn go" id="cuNext">${t('cupRetry', { n: left })}</button>`;
  else act = `<button class="btn sea" id="cuCup">🏆 ${t('cupT')}</button>`;
  modal(`<div class="big-ic">${res.champion ? '🏆' : won ? '🎾' : '🌊'}</div><h2>${res.champion ? t('cupWon') : won ? t('cupOn') : t('cupLost')}</h2>
    <p class="res-cup">🏆 ${esc(t('cupT'))} · ${esc(t('cupR' + res.round))}</p>
    <p><b>${sc[0]} – ${sc[1]}</b> ${t('vs')} ${esc(RIVAL_NAMES[r.id])}</p>
    <p class="res-gain"><i class="coin fly"></i> +<b id="rCoins">0</b> · ★ +<b id="rXp">0</b> xp${doubleCoins() ? ' · ×2' : ''}</p>
    ${hg}${prize ? `<div class="card hl"><span class="ic">🏆</span><span class="tx"><b>${esc(prize)}</b></span></div>` : ''}
    ${lv ? `<div class="card hl"><span class="ic">★</span><span class="tx"><b>${esc(t('lvUp', { n: save.plv }))}</b></span></div>` : ''}
    ${!won ? `<p class="fine">${res.retry ? t('cupRetryD') : t('cupNew')}</p>` : ''}
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" id="rMenu">${t('menu')}</button>${act}</div>`, (b) => {
    countUp(b, got, xp, 0);
    b.querySelector('#rMenu').addEventListener('click', () => { sfx('click'); closeModal(); afterMatch(won, false); });
    b.querySelector('#cuNext')?.addEventListener('click', () => { sfx('click'); closeModal(); if (!afterMatch(won, false, true)) playCup(); });
    b.querySelector('#cuCup')?.addEventListener('click', () => { sfx('open'); closeModal(); showMenu(); openCup(); });
    b.querySelector('#cuDesign')?.addEventListener('click', () => { sfx('open'); closeModal(); if (curChar().hero) { save.skin[curChar().id] = CUP_SKIN0 + save.cup.island; persist(); } showMenu(); openHeroes(); });
  });
  if (res.champion) cheerMoment('cup');
}

// ---------- Mästarserien (rapporten 19 dec, s2) ----------
function masterOver(c, won, streak) {
  const r = c.r, sc = M.score;
  let coins = 0, gold = null;
  const xp = 20 + sc[0] * 4 + (won ? 30 : 0);
  if (won) {
    save.wins++; missionEvent('win');
    gold = masterWin(r);
    coins = gold.first ? r.coins : Math.round(r.coins * 0.4);
    st8('mastare_vunnen'); if (gold.first) st8('mastare_guld:' + r.id);
    if (gold.edge >= 0) st8('mastare_o' + (gold.edge + 1));
  } else coins = Math.round(r.coins * 0.2);
  coins += M.stats.perfect * 4;
  const got = addCoins(coins), lv = addXp(xp), hg = heroGain(xp);
  persist();
  sfx(won ? 'win' : 'lose');
  const cards = [];
  if (gold?.first) cards.push(['⭐', t('mGold')]);
  if (gold && gold.edge >= 0) cards.push(['👑', t('mEdge', { i: t('isl_' + ISLANDS[gold.edge].id) })]);
  if (lv) cards.push(['★', t('lvUp', { n: save.plv })]);
  modal(`<div class="big-ic">${won ? '👑' : '🌊'}</div><h2>${won ? t('youWon') : t('youLost')}</h2>
    ${won ? `<div class="res-stars gold"><span class="pop" style="animation-delay:.5s">★</span></div>` : ''}
    <p class="res-cup">👑 ${esc(t('mMode'))} · ${ISLE_ICON[r.island]} ${esc(t('isl_' + ISLANDS[r.island].id))}</p>
    <p><b>${sc[0]} – ${sc[1]}</b> ${t('vs')} ${esc(RIVAL_NAMES[r.id])}</p>
    <p class="res-gain"><i class="coin fly"></i> +<b id="rCoins">0</b> · ★ +<b id="rXp">0</b> xp${doubleCoins() ? ' · ×2' : ''}</p>
    ${hg}${cards.map(([i, s]) => `<div class="card hl"><span class="ic">${i}</span><span class="tx"><b>${esc(s)}</b></span></div>`).join('')}
    ${!won ? `<p class="fine">${t('loseTip' + (1 + (save.matches % 3)))}</p>` : ''}
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" id="rMenu">${t('menu')}</button>
    ${won ? `<button class="btn go" id="mMap">🗺️ ${t('mMode')}</button>` : `<button class="btn go" id="rAgain">${t('again')}</button>`}</div>`, (b) => {
    countUp(b, got, xp, 0);
    b.querySelector('#rMenu').addEventListener('click', () => { sfx('click'); closeModal(); afterMatch(won, false); });
    b.querySelector('#mMap')?.addEventListener('click', () => { sfx('open'); closeModal(); if (!afterMatch(won, false, true)) { showMenu(); mapIsle = r.island; mapMode = 'master'; openMap(); } });
    b.querySelector('#rAgain')?.addEventListener('click', () => { sfx('click'); closeModal(); if (!afterMatch(won, false, true)) playRival(masterRival(RIVALS[r.idx]), false, { master: true }); });
  });
  if (won && gold?.edge >= 0) cheerMoment('mastare');
}

// ---------- vänmatchen: en väns hjälte som datorstyrt spöke (rapporten 19 dec, s4) ----------
const FV_COINS = 100, FV_AGAIN = 20;                      // vinst: 100 mynt första gången per vän och dag, sedan 20
// vännens profil från servern → { c (CHARS-post), lvl, p } eller null
function ghostChar(f) {
  const p = f?.profil, c = p && CHARS.find((x) => x.id === p.hjalte);
  return c ? { c, lvl: Math.max(1, Math.min(10, p.niva | 0 || 1)), p } : null;
}
// rivalens värden ur vännens hjälte (1–5), racket (1–5), uppgraderingar (0–10) och hjältenivå (1–10)
function ghostRival(f) {
  const { c, lvl, p } = ghostChar(f), rk = RACKETS.find((x) => x.id === p.racket) || RACKETS[0], u = p.ups || {};
  const v = (x) => Math.max(0.2, Math.min(0.92, x));
  const id = 'v_' + f.kod;
  RIVAL_NAMES[id] = f.namn;
  // ön: vännens kod väljer en av de öppna öarna, så att olika vänner spelas på olika banor
  const open = ISLANDS.map((_, i) => i).filter((i) => islandOpen(i));
  const island = open[[...f.kod].reduce((a, ch) => a + ch.charCodeAt(0), 0) % open.length] || 0;
  return {
    id, ghost: true, kod: f.kod, island, to: 5, coins: FV_COINS,
    hero: c.hero, sp: c.sp, gear: c.gear, gc: c.gc || rk.col, skin: c.hero ? p.design | 0 : 0, racketDef: rk,
    spd: v(0.35 + (c.spd - 1) * 0.09 + (u.speed | 0) * 0.02), pow: v(0.3 + (c.pow - 1) * 0.06 + (rk.pow - 1) * 0.05 + (u.power | 0) * 0.02),
    acc: v(0.45 + (c.ctl - 1) * 0.05 + (rk.ctl - 1) * 0.04 + (u.control | 0) * 0.02), smart: v(0.4 + lvl * 0.035), lob: 0.3, drop: 0.25,
    special: rk.special, ultra: c.ultra,
  };
}
function playFriend(f) {
  if (!ghostChar(f)) return;
  st8('vanmatch');
  playRival(ghostRival(f), false, { friend: f.kod });
}
function friendOver(c, won, streak) {
  const r = c.r, sc = M.score, kod = r.kod;
  const vs = save.vs[kod] || (save.vs[kod] = { w: 0, l: 0, day: '' });
  let coins;
  if (won) {
    save.wins++; missionEvent('win'); vs.w++;
    coins = vs.day === today() ? FV_AGAIN : FV_COINS; vs.day = today();
    st8('vanmatch_vunnen');
  } else { vs.l++; coins = 10; st8('vanmatch_forlust'); }
  coins += M.stats.perfect * 4;
  const xp = 20 + sc[0] * 4 + (won ? 25 : 0);
  const got = addCoins(coins), lv = addXp(xp), hg = heroGain(xp);
  persist();
  sfx(won ? 'win' : 'lose');
  modal(`<div class="big-ic">${won ? '🏆' : '👻'}</div><h2>${won ? t('youWon') : t('youLost')}</h2>
    <p class="res-cup">⚔️ ${esc(t('fvT'))}</p>
    <p><b>${sc[0]} – ${sc[1]}</b> ${t('vs')} ${esc(RIVAL_NAMES[r.id])}</p>
    <p class="res-gain"><i class="coin fly"></i> +<b id="rCoins">0</b> · ★ +<b id="rXp">0</b> xp${doubleCoins() ? ' · ×2' : ''}</p>
    ${hg}<div class="card ${won ? 'hl' : ''}"><span class="ic">${vs.w > vs.l ? '👑' : '⚔️'}</span><span class="tx"><b>${esc(t('fvRec', { w: vs.w, l: vs.l }))}</b><small>${esc(won && coins >= FV_COINS ? t('fvWon', { n: RIVAL_NAMES[r.id], c: FV_COINS }) : t('fvDaily', { c: FV_COINS }))}</small></span></div>
    ${lv ? `<div class="card hl"><span class="ic">★</span><span class="tx"><b>${esc(t('lvUp', { n: save.plv }))}</b></span></div>` : ''}
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" id="rMenu">${t('menu')}</button>
    <button class="btn sea" id="fvList">👥 ${t('tFriends')}</button><button class="btn go" id="rAgain">${t('again')}</button></div>`, (b) => {
    countUp(b, got, xp, 0);
    b.querySelector('#rMenu').addEventListener('click', () => { sfx('click'); closeModal(); afterMatch(won, false); });
    b.querySelector('#fvList').addEventListener('click', () => { sfx('open'); closeModal(); if (!afterMatch(won, false, true)) { showMenu(); openFriends(); } });
    b.querySelector('#rAgain').addEventListener('click', () => { sfx('click'); closeModal(); const f = FR.friends.find((v) => v.kod === kod); if (!afterMatch(won, false, true)) { if (f) playFriend(f); else showMenu(); } });
  });
}
// spelarens egen profil upp till servern när hjälte, design, racket, uppgraderingar eller nivå ändrats
function syncProfile() {
  if (!FR.code) return;
  const c = curChar();
  const p = { hjalte: c.id, design: curSkin(c.id), racket: curRacket().id, ups: { ...save.ups }, niva: c.hero ? heroLevel(c.id).lvl : 1, vunna: save.wins };
  const key = JSON.stringify({ ...p, vunna: 0 });
  if (key === save.profSent && Date.now() - (save.profT || 0) < 864e5) return;
  profileSave(p).then((j) => { if (j) { save.profSent = key; save.profT = Date.now(); persist(); } });
}

// ---------- dubbel med datorpartner (rapporten 19 dec, s8) ----------
// partnerns värden ur hjältens 1–5, spelarens racket och uppgraderingar och partnerns hjältenivå
function mateDef(c) {
  const rk = curRacket(), u = save.ups, lvl = c.hero ? heroLevel(c.id).lvl : 5, v = (x) => Math.max(0.2, Math.min(0.92, x));
  return { spd: v(0.35 + (c.spd - 1) * 0.09 + u.speed * 0.02), pow: v(0.3 + (c.pow - 1) * 0.06 + (rk.pow - 1) * 0.05 + u.power * 0.02),
    acc: v(0.45 + (c.ctl - 1) * 0.05 + (rk.ctl - 1) * 0.04 + u.control * 0.02), smart: v(0.4 + lvl * 0.035), lob: 0.3, drop: 0.25, special: rk.special, ultra: c.ultra };
}
// alla nio hjältar kan vara partner (även de som inte är köpta: ett sätt att prova dem), bossar när de är spelbara
const mateList = () => CHARS.filter((c) => c.id !== curChar().id && (c.hero || charOwned(c)));
function openDouble() {
  if (save.wins < 1) { toast(t('dblLock')); return; }
  const cards = mateList().map((c) => {
    const own = charOwned(c);
    return `<button class="card dm" data-m="${c.id}"><span class="ic">${c.hero ? '🦸' : SP_EMOJI[c.sp]}</span><span class="tx"><b>${esc(CHAR_NAMES[c.id])}${c.hero ? ' · ' + t('hLvl', { n: heroLevel(c.id).lvl }) : ''}</b><small class="ul">ULTRA ${UL_ICON[c.ultra] || '💥'} ${esc(t('ul_' + c.ultra))}</small>${own ? '' : `<small>${t('dblTry')}</small>`}</span><b class="tag g">${t('dblPick')}</b></button>`;
  }).join('');
  sheet('👥 ' + t('dblT'), `<p style="text-align:center">${t('dblD')}</p><h3>${t('dblMate')}</h3>${cards}`, (b) => {
    b.querySelectorAll('[data-m]').forEach((x) => x.addEventListener('click', () => { sfx('click'); $('#sheet').hidden = true; save.mate = x.dataset.m; persist(); playDouble(x.dataset.m); }));
  });
}
function playDouble(mateId) {
  const mc = CHARS.find((c) => c.id === mateId); if (!mc) return;
  // två rivaler som spelaren redan mött (eller kan möta), helst inte bossar
  const open = RIVALS.filter((r) => isBeaten(r.id) || (rivalOpen(r) && islandOpen(r.island)));
  let pool = open.filter((r) => !r.boss); if (pool.length < 2) pool = open.length >= 2 ? open : RIVALS.slice(0, 2);
  const a = pool[Math.floor(Math.random() * pool.length)], rest = pool.filter((r) => r.id !== a.id), b2 = rest[Math.floor(Math.random() * rest.length)];
  const r = { ...a, to: 5, name: RIVAL_NAMES[a.id] }, r2 = { ...b2, name: RIVAL_NAMES[b2.id] };
  inMenu = false;
  for (const o of menuObjs) scene.remove(o); menuObjs = [];
  cur = { r, quick: true, dbl: { mate: mateId, r2 } };
  hudFor(`${CHAR_NAMES[curChar().id]} & ${CHAR_NAMES[mateId]}`, `${RIVAL_NAMES[a.id]} & ${RIVAL_NAMES[b2.id]}`, t('firstToShort', { n: 5 }));
  $('#oppPower').hidden = false;
  $('#mateP').hidden = false; $('#mateN').textContent = CHAR_NAMES[mateId]; $('#mateP').classList.remove('full'); $('#mateP').querySelectorAll('i').forEach((x) => x.classList.remove('on'));
  playMusic('match');
  st8('dubbel'); st8('dubbel_partner:' + mateId);
  const mate = { char: mc, def: mateDef(mc), racket: curRacket(), skin: mc.hero ? curSkin(mc.id) : 0, name: CHAR_NAMES[mateId] };
  startMatch({ rival: r, rival2: r2, mate, racket: curRacket(), ups: save.ups, char: curChar(), skin: curSkin(), mode: 'double', island: r.island, edge: goldEdges() > 0, perks: matchPerks(), on: onEvent });
  setPowerIcons();
}
function dblOver(c, won, streak) {
  const r = c.r, r2 = c.dbl.r2, sc = M.score;
  let coins;
  if (won) { save.wins++; missionEvent('win'); coins = Math.round((r.coins + r2.coins) * 0.4); st8('dubbel_vunnen'); }
  else { coins = Math.round((r.coins + r2.coins) * 0.12); st8('dubbel_forlust'); }
  coins += M.stats.perfect * 4;
  const xp = 20 + sc[0] * 4 + (won ? 25 : 0);
  const got = addCoins(coins), lv = addXp(xp), hg = heroGain(xp);
  persist();
  sfx(won ? 'win' : 'lose');
  modal(`<div class="big-ic">${won ? '🏆' : '🌊'}</div><h2>${won ? t('youWon') : t('youLost')}</h2>
    <p class="res-cup">👥 ${esc(t('dblT'))} · ${esc(CHAR_NAMES[curChar().id])} & ${esc(CHAR_NAMES[c.dbl.mate])}</p>
    <p><b>${sc[0]} – ${sc[1]}</b> ${t('vs')} ${esc(RIVAL_NAMES[r.id])} & ${esc(RIVAL_NAMES[r2.id])}</p>
    <p class="res-gain"><i class="coin fly"></i> +<b id="rCoins">0</b> · ★ +<b id="rXp">0</b> xp${doubleCoins() ? ' · ×2' : ''}</p>
    ${hg}${lv ? `<div class="card hl"><span class="ic">★</span><span class="tx"><b>${esc(t('lvUp', { n: save.plv }))}</b></span></div>` : ''}
    ${!won ? `<p class="fine">${t('loseTip' + (1 + (save.matches % 3)))}</p>` : ''}
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" id="rMenu">${t('menu')}</button>
    <button class="btn grape" id="dMate">👥 ${t('dblMate')}</button><button class="btn go" id="rAgain">${t('again')}</button></div>`, (b) => {
    countUp(b, got, xp, 0);
    b.querySelector('#rMenu').addEventListener('click', () => { sfx('click'); closeModal(); afterMatch(won, false); });
    b.querySelector('#dMate').addEventListener('click', () => { sfx('open'); closeModal(); if (!afterMatch(won, false, true)) { showMenu(); openDouble(); } });
    b.querySelector('#rAgain').addEventListener('click', () => { sfx('click'); closeModal(); if (!afterMatch(won, false, true)) playDouble(c.dbl.mate); });
  });
}

// ---------- inställningar ----------
function renderToggles(el) {
  const items = [['sound', t('sound'), save.sound], ['music', t('music'), save.music]];
  el.innerHTML = items.map(([k, n, v]) => `<button class="tog ${v ? '' : 'off'}" data-k="${k}">${n}<i>${v ? t('on') : t('off')}</i></button>`).join('');
  el.querySelectorAll('.tog').forEach((x) => x.addEventListener('click', () => {
    const k = x.dataset.k; save[k] = !save[k]; persist();
    if (k === 'sound') setSound(save.sound); else { setMusic(save.music); if (save.music) playMusic(M.on ? 'match' : 'menu', true); }
    sfx('click'); renderToggles(el);
  }));
}
function openSettings() {
  const nt = [['daily', t('nsDaily')], ['streak', t('nsStreak')], ['back', t('nsBack')], ['friends', t('nsFriends')]];
  const html = `<div class="toggles" id="sTog"></div><h3>${t('notifs')}</h3><div class="toggles">${nt.map(([k, n]) => `<button class="tog ${save.notis[k] ? '' : 'off'}" data-n="${k}">${n}<i>${save.notis[k] ? t('on') : t('off')}</i></button>`).join('')}</div>
    <h3>${t('more')}</h3><div class="toggles">
      <button class="tog" id="sLang">🌐 ${t('language')}<i>${LANG_NAMES[LANG]}</i></button>
      <button class="tog" id="sGuide">❓ ${t('gOpen')}<i>▶</i></button>
      <button class="tog" id="sMore">🎮 ${t('moreGames')}<i>▶</i></button>
      ${gcOk() ? `<button class="tog" id="sGc">🏆 Game Center<i>▶</i></button>` : ''}
      <button class="tog" id="sRate">⭐ ${t('rateUs')}<i>▶</i></button>
      <button class="tog" id="sRestore">↺ ${t('restore')}<i>▶</i></button>
      <button class="tog" id="sPriv">🔒 ${t('privacy')}<i>▶</i></button>
    </div><p class="fine">Poly Racket ${VERSION} · 8bitcat</p>`;
  sheet(t('settings'), html, (b) => {
    renderToggles(b.querySelector('#sTog'));
    b.querySelectorAll('[data-n]').forEach((x) => x.addEventListener('click', async () => {
      const k = x.dataset.n; save.notis[k] = !save.notis[k]; persist(); sfx('click');
      if (k === 'friends') friendPush(save.notis.friends);
      if (save.notis[k] && shouldAsk()) await askOnce();
      openSettings();
    }));
    b.querySelector('#sLang').addEventListener('click', () => { sfx('click'); openLang(); });
    b.querySelector('#sGuide').addEventListener('click', () => { sfx('click'); save.guide = { done: false, step: 0 }; persist(); $('#sheet').hidden = true; guideResume(); });
    b.querySelector('#sMore').addEventListener('click', () => { sfx('click'); openMore(); });
    b.querySelector('#sGc')?.addEventListener('click', () => { sfx('click'); gcShow('installningar'); });
    b.querySelector('#sRate').addEventListener('click', () => { sfx('click'); openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`); });
    b.querySelector('#sRestore').addEventListener('click', async () => { sfx('click'); const n = await restore(); toast(typeof n === 'number' ? t('restored', { n }) : n === 'web' ? t('shopWeb') : t('buyErr')); });
    b.querySelector('#sPriv').addEventListener('click', () => { sfx('click'); openUrl('https://8bitcat.github.io/ace-atoll/privacy.html'); });
  });
}
function openLang() {
  sheet(t('language'), `<div class="lang">${LANGS.map((l) => `<button data-l="${l}" class="${l === LANG ? 'on' : ''}">${LANG_NAMES[l]}</button>`).join('')}</div>`, (b) => {
    b.querySelectorAll('[data-l]').forEach((x) => x.addEventListener('click', () => { save.lang = x.dataset.l; persist(); location.reload(); }));
  });
}
function openUrl(u) { try { window.open(u, '_blank'); } catch { location.href = u; } }
// Game Center (s9, 1.1): topplistorna Dagens utmaning och Ö-cupen. Knapparna syns bara i appen med pluginet (js/gamecenter.js).
const gcOk = () => { try { return !!window.AAGC?.available(); } catch { return false; } };
const gcBtn = (id) => gcOk() ? `<button class="btn ghost" id="${id}">🏆 ${t('gcBoard')}</button>` : '';
function gcShow(kalla) {
  st8('gc_' + kalla);
  window.AAGC?.show().then((r) => { if (r && r.ok === false && r.inloggad === false) toast(t('gcLogin')); });
}

// ---------- fler spel från 8bitcat ----------
const RESERV = [
  { id: '6818844405', namn: 'Pixelcity' }, { id: '6839119728', namn: 'Smartphone Empire' }, { id: '6840295031', namn: 'Imperium: Laws & Nations' },
  { id: '6843512242', namn: 'Last Fire: Survive the Night' }, { id: '6843474604', namn: 'Moon Dust Inc' }, { id: '6845627013', namn: 'Kurvkungen' },
  { id: '6846173985', namn: 'Santa Surfer: Sled Race' }, { id: '6846837323', namn: 'Pebblepond Curl' },
];
async function openMore() {
  sheet(t('moreGames'), `<div class="mg" id="mgList"><p class="fine">…</p></div>`);
  let list = [];
  try { list = await window.flerspel8.hamta({ app: STATS_APP, bundle: BUNDLE, reserv: RESERV.map((r) => ({ ...r, url: `https://apps.apple.com/app/id${r.id}?pt=129555837&ct=aceatoll-flerspel&mt=8` })) }); } catch { list = []; }
  const el = $('#mgList'); if (!el) return;
  el.innerHTML = list.map((a) => `<a href="${esc(a.url)}" target="_blank" rel="noopener">${a.ikon ? `<img src="${esc(a.ikon)}" alt="" loading="lazy">` : '<img alt="">'}${esc(a.namn)}</a>`).join('') || `<p class="fine">${t('noServer')}</p>`;
}

// ---------- matcher ----------
let cur = null;
function hudFor(name, opName, to) {
  $('#menu').hidden = true; $('#hud').hidden = false; $('#sheet').hidden = true;
  $('#scMeName').textContent = name; $('#scOpName').textContent = opName; $('#scTo').textContent = to;
  document.querySelector('.score').classList.toggle('dbl', name.includes('&'));   // dubbel: två namn per lag
  $('#scMe').textContent = '0'; $('#scOp').textContent = '0';
  $('#wx').hidden = true; $('#mateP').hidden = true;
  updPower(); hint('');
}
// x: { cup: runda, island } för Ö-cupen, { master: true } för Mästarserien
function playRival(r, quick = false, x = {}) {
  inMenu = false;
  for (const o of menuObjs) scene.remove(o); menuObjs = [];
  const tut = !save.guide.done && save.matches === 0 && r.idx === 0 && x.cup == null;
  cur = { r, quick, chal: false, tut, cup: x.cup ?? null, island: x.island, master: !!x.master, friend: x.friend || null };
  hudFor(CHAR_NAMES[curChar().id], RIVAL_NAMES[r.id], t('firstToShort', { n: r.to }));
  $('#oppPower').hidden = !r.special;
  playMusic(r.boss || x.cup === 2 || x.master ? 'boss' : 'match');
  startMatch({ rival: r, racket: curRacket(), ups: save.ups, char: curChar(), skin: curSkin(), mode: quick ? 'quick' : x.cup != null ? 'cup' : x.master ? 'master' : x.friend ? 'friend' : 'career', tutorial: tut, island: cur.island ?? r.island, edge: goldEdges() > 0, perks: matchPerks(), on: onEvent });
  setPowerIcons();
  if (save.matches === 0) st8('forsta_match');
}
function quickMatch() {
  const open = RIVALS.filter((r) => isBeaten(r.id) || (rivalOpen(r) && islandOpen(r.island)));
  const r = open[Math.floor(Math.random() * open.length)] || RIVALS[0];
  playRival(r, true);
}
function playChallenge() {
  inMenu = false;
  for (const o of menuObjs) scene.remove(o); menuObjs = [];
  const isl = daySeed() % Math.max(1, Math.min(4, islandsDone() + 1));
  cur = { chal: true };
  hudFor(CHAR_NAMES[curChar().id], '🎯', '');
  $('#scOpName').textContent = '0/20'; $('#scTo').textContent = '🎯';
  $('#oppPower').hidden = true;
  playMusic('match');
  st8('utmaning');
  startMatch({ rival: null, racket: curRacket(), ups: save.ups, char: curChar(), skin: curSkin(), mode: 'challenge', island: isl, seed: daySeed(), perks: matchPerks(), on: onEvent });
  setPowerIcons();
  hint(t('chalHint'));
}
// hjältenivåernas belöningar i matchen: jubel (3) och eget bollspår i designens glödfärg (5)
function matchPerks() {
  const c = curChar(); if (!c.hero) return null;
  const p = heroPerks(c.id), col = heroSkin(HEROES[c.hero], curSkin()).glow;
  return { cheer: p.cheer, trail: p.trail ? col : 0, col };
}
const perkText = (l) => (heroPerk(l) === 'coins' ? t('hPc', { n: l, c: levelCoins(l) }) : t('hP' + l));
// xp till hjälten efter matchen → raden i resultatet (mätare + nya nivåer)
function heroGain(xp) {
  const c = curChar(); if (!c.hero) return '';
  const ups = addHeroXp(c.id, xp), L = heroLevel(c.id);
  if (ups.length) { st8('hjalte_niva'); st8('hjalte_niva:' + L.lvl); }
  const pct = L.need ? Math.round((L.xp / L.need) * 100) : 100;
  return `<div class="hres"><b>${esc(CHAR_NAMES[c.id])} · ${t('hLvl', { n: L.lvl })}</b><span class="bar"><i style="width:${pct}%"></i></span><small>+${xp} xp</small></div>`
    + ups.map((l) => `<div class="card hl"><span class="ic">⬆️</span><span class="tx"><b>${esc(t('hUp', { h: CHAR_NAMES[c.id], n: l }))}</b><small>${esc(perkText(l))}</small></span></div>`).join('');
}
function setPowerIcons() {
  $('#powIcon').textContent = SP_ICON[curRacket().special];
  $('#powLabel').textContent = t('sp_' + curRacket().special + '_n');
  $('#ultIcon').textContent = UL_ICON[curChar().ultra] || '💥';
  $('#rally').hidden = true;
}
let ultraShown = false;
function updPower() {
  const p = M.power?.[0] || 0, btn = $('#btnPower');
  const frac = p >= MAXP ? 1 : p - Math.floor(p);
  $('#powFill').style.clipPath = `inset(${(1 - (p >= 1 ? 1 : frac)) * 100}% 0 0 0)`;
  btn.querySelectorAll('.pips i').forEach((el, i) => { el.className = p >= i + 1 ? 'on' : p > i ? 'part' : ''; el.style.setProperty('--p', Math.round(frac * 100) + '%'); });
  btn.disabled = p < 1 && M.armed !== 'sp';
  btn.classList.toggle('ready', p >= 1 && !M.armed);
  btn.classList.toggle('armed', M.armed === 'sp');
  const ub = $('#btnUltra'), full = p >= MAXP && !cur?.chal;
  ub.hidden = !full && M.armed !== 'ultra'; ub.classList.toggle('armed', M.armed === 'ultra');
  if (full && !ultraShown && M.on) {
    ultraShown = true; sfx('ultra_ready');
    if (!save.coachUltra && !M.tut && !coach && !(save.ultras | 0)) { save.coachUltra = true; persist(); requestAnimationFrame(() => coachShow({ kind: 'click', sel: '#btnUltra', text: 'hUltra' })); }
    else if (save.ultras < 3) hint(t('hUltra'));
  }
  if (!full) ultraShown = false;
  if (M.power) $('#oppPower').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', M.power[1] >= i + 1));
}
function fxFlash(col) { const el = $('#fxFlash'); el.style.setProperty('--fc', hex(col)); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 60); }
let banT = 0;
function ultraBanner(name, ul, col) {
  const el = $('#ultraBan'); el.style.setProperty('--uc', hex(col)); $('#ubName').textContent = name.toUpperCase(); $('#ubUlt').textContent = (UL_ICON[ul] || '') + ' ' + t('ul_' + ul);
  el.hidden = true; void el.offsetWidth; el.hidden = false; clearTimeout(banT); banT = setTimeout(() => { el.hidden = true; }, 950);
}
let shotsShown = 0;
function onEvent(ev, d) {
  if (window.__evlog) window.__evlog.push(ev + (d.q ? ':' + d.q : '') + (d.why ? ':' + d.why : ''));
  switch (ev) {
    // vädret (rapporten 19 dec, s6): märket under pausknappen, och en förklaring första gången
    case 'weather': {
      const k = d.wind ? 'wind' : 'rain';
      if (d.rain) { $('#wx').hidden = false; $('#wx').innerHTML = `🌧️ ${esc(t('wxRain'))}`; }
      // första gången: coachen pausar och förklarar (bara förklaring, därför «Nästa»)
      if (!save.wxSeen?.[k]) { save.wxSeen = { ...(save.wxSeen || {}), [k]: 1 }; persist(); setTimeout(() => { if (M.on && !coach && !M.tut) coachShow({ kind: 'next', text: d.wind ? 'wxWindD' : 'wxRainD' }); }, 700); }
      st8(d.wind ? 'vader_vind' : 'vader_regn');
      break;
    }
    case 'wind': {
      const el = $('#wx'), n = Math.abs(d.w) > 1.05 ? 3 : Math.abs(d.w) > 0.75 ? 2 : 1;
      el.hidden = false; el.innerHTML = `🚩 <span class="ar ${d.w < 0 ? 'l' : ''}">➜</span><span class="pw">${'›'.repeat(n)}</span> ${esc(t('wxWind'))}`;
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      break;
    }
    case 'score':
      if (cur?.chal) { $('#scMe').textContent = M.chal.score; $('#scOp').textContent = ''; $('#scOpName').textContent = `${M.chal.balls}/${M.chal.max}`; }
      else { $('#scMe').textContent = M.score[0]; $('#scOp').textContent = M.score[1]; }
      break;
    case 'serve':
      if (d.me) { hint(shotsShown < 3 || M.tut ? t('hServe') : ''); guideEvent('myServe'); }
      else hint('');
      if (d.second) say(t('secondServe'));
      break;
    case 'shot':
      shotsShown++;
      hint('');
      if (d.ul) { /* banderollen visar superslaget */ }
      else if (d.q === 'perfect') { say(t('qPerfect'), d.sp ? t('sp_' + d.sp + '_n') : ''); missionEvent('perfect'); save.perfects++; }
      else if (d.q === 'weak') say(d.type === 'serve' ? t('qWeakServe') : t('qWeak'));
      else if (d.sp) say(t('sp_' + d.sp + '_n'));
      else if (d.type === 'lob') say(t('qLob'));
      else if (d.type === 'drop') say(t('qDrop'));
      if (d.sp || d.ul) { missionEvent('special'); save.specials++; }
      if (d.ul) save.ultras = (save.ultras | 0) + 1;
      if (d.counter && !d.ul) say(t('counter'), t('sp_' + d.sp + '_n'));
      if (d.type === 'drop') missionEvent('drop');
      if (d.type === 'lob') missionEvent('lob');
      guideEvent(d.type === 'serve' ? 'served' : 'hit');
      break;
    case 'early': hint(t('hEarly')); break;
    case 'ultra': {
      if (d.who === 0) st8('ultra');
      const name = d.name || (d.who === 0 ? CHAR_NAMES[curChar().id] : RIVAL_NAMES[cur?.r?.id] || '');
      if (d.mate) { $('#mateP').classList.remove('full'); st8('dubbel_partner_ultra'); }
      ultraBanner(name, d.ul, d.col); fxFlash(d.col); hint('');
      break;
    }
    case 'fx': fxFlash(d.col); break;
    case 'counter': break;
    case 'mpower': { const n = Math.floor(d.v); $('#mateP').querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i < n)); $('#mateP').classList.toggle('full', n >= MAXP); break; }
    case 'mateSpecial': say(t('sp_' + d.sp + '_n'), d.name || ''); break;
    case 'oppSpecial': {
      const who = d.name || RIVAL_NAMES[cur?.r?.id] || '';
      if (d.counter) say(t('counter'), who, 'opp');
      else if (d.sp) {
        say(t('sp_' + d.sp + '_n'), who, 'opp');
        if (!save.coachCounter && !M.tut && !coach) { save.coachCounter = true; persist(); setTimeout(() => { if (M.on) coachShow({ kind: 'next', text: 'counterTip' }); }, 250); }
      }
      break;
    }
    case 'rally': { const el = $('#rally'); el.hidden = false; el.textContent = t('rally', { n: d.n }) + (d.n >= 10 ? ' 🔥' : ''); el.classList.toggle('hot', d.n >= 10); break; }
    case 'far': say(t('qFar')); break;
    case 'fault': say(t('fault')); break;
    case 'power': case 'armed': updPower(); if (M.power[0] >= 1 && !M.armed) guideEvent('powerFull'); break;
    case 'point': {
      (window.__pts ||= []).push(d);
      $('#rally').hidden = true;
      const me = d.winner === 0;
      const why = { ace: t('wAce'), out: t('wOut'), net: t('wNet'), winner: t('wWinner'), fault: t('wFault'), far: t('wWinner') }[d.why] || '';
      say(me ? t('pointYou') : t('pointThem'), why);
      if (me && d.why === 'ace') { missionEvent('ace'); save.aces++; }
      if (d.rally >= 10) missionEvent('rally');
      if (me) missionEvent('points');
      updPower();
      break;
    }
    case 'chalhit':
      if (d.drill) say(d.pts ? t('hitT') : t('miss'), d.why === 'type' ? t('tr_type_' + d.drill) : '');
      else say(d.pts === 3 ? t('bull') : d.pts ? t('hitT') : t('miss'), d.pts ? '+' + d.pts : '');
      chalHud(); break;
    case 'chal': chalHud(); break;
    case 'matchpoint': say(t('matchPoint'), d.me ? '' : RIVAL_NAMES[cur?.r?.id] || '', d.me ? '' : 'opp'); duckMusic(1.3); break;
    case 'over':
      // firandet: «MATCHEN!» och konfetti medan kameran åker in mot vinnaren (rapporten 19 dec, a7)
      if (d.won && !cur?.chal) { say(t('matchWon'), '', 'big'); }
      setTimeout(() => matchOver(d.won), d.won && !cur?.chal ? 1900 : cur?.chal ? 600 : 1200);
      break;
  }
}

// räknaren i dagens utmaning: poäng och bollar (rapporten 19 dec: stod still på 0 och 0/20)
function chalHud() { if (!cur?.chal || !M.chal) return; $('#scMe').textContent = M.chal.score; $('#scOp').textContent = ''; $('#scOpName').textContent = `${M.chal.balls}/${M.chal.max}`; }

// ---------- efter matchen ----------
let dblShown = false;   // Dubbla mynt-raden visas högst en gång per speltillfälle
function matchOver(won) {
  const c = cur; endMatch();
  save.matches++;
  const streak = touchDay();
  if (c.drill) return drillOver(c);
  if (c.chal) return chalOver(streak);
  if (c.cup != null) return cupOver(c, won, streak);
  if (c.master) return masterOver(c, won, streak);
  if (c.friend) return friendOver(c, won, streak);
  if (c.dbl) return dblOver(c, won, streak);
  const r = c.r, sc = M.score;
  let stars = 0, coins = 0, xp = 20 + sc[0] * 4, firstBeat = false;
  if (won) {
    save.wins++;
    stars = sc[1] <= Math.floor(r.to * 0.4) ? 3 : sc[0] - sc[1] >= 2 ? 2 : 1;
    firstBeat = !isBeaten(r.id);
    save.beaten[r.id] = Math.max(save.beaten[r.id] | 0, stars);
    coins = r.coins * (c.quick ? 0.5 : firstBeat ? 1 : 0.6);
    missionEvent('win');
    if (save.wins === 1) { st8('forsta_vinst'); firstWin(); }
    if (firstBeat && !c.quick) st8(`rival${r.idx + 1}_klar`);
    xp += 25;
  } else { coins = Math.round(r.coins * 0.25); st8('forlust'); }
  coins += M.stats.perfect * 4;
  const got = addCoins(coins), lv = addXp(xp), hg = heroGain(xp);
  persist();
  sfx(won ? 'win' : 'lose');
  const starHtml = won ? `<div class="res-stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? 'pop' : 'off'}" style="animation-delay:${0.25 + k * 0.28}s">★</span>`).join('')}</div>` : '';
  const unlocks = [];
  if (won && firstBeat) {
    if (r.boss) {
      const ch = CHARS.find((x) => x.boss === r.id);
      if (ch) unlocks.push(['🔓', t('unlChar', { n: CHAR_NAMES[ch.id] })]);
      if (r.island < ISLANDS.length - 1) unlocks.push([ISLE_ICON[r.island + 1], t('unlIsle', { i: t('isl_' + ISLANDS[r.island + 1].id) })]);
      if (r.id === 'rumble') unlocks.push(['🏆', t('unlGold')]);
      st8(`o${r.island + 1}_klar`);
    }
    if (streak.mile) unlocks.push(['🔥', t('streakMile', { n: streak.mile, c: streak.mile * 50 })]);
  }
  if (lv) unlocks.push(['★', t('lvUp', { n: save.plv })]);
  const nr = nextRival();
  const dbl = won && !doubleCoins() && !dblShown && got > 0;
  if (dbl) { dblShown = true; st8('dubbla_visat'); }
  modal(`<div class="big-ic">${won ? '🏆' : '🌊'}</div><h2>${won ? t('youWon') : sc[1] - sc[0] <= 2 ? t('youLost') : t('youLostBig', { r: RIVAL_NAMES[r.id] })}</h2>${starHtml}
    <p><b>${sc[0]} – ${sc[1]}</b> ${t('vs')} ${esc(RIVAL_NAMES[r.id])}</p>
    <p class="res-gain"><i class="coin fly"></i> +<b id="rCoins">0</b> · ★ +<b id="rXp">0</b> xp${doubleCoins() ? ' · ×2' : ''}</p>
    <p class="fine">${t('resStats', { p: M.stats.perfect, l: M.stats.longest })} · ${t('resSpecials', { s: M.stats.specials + M.stats.ultras, u: M.stats.ultras })}</p>
    ${hg}${unlocks.map(([i, s]) => `<div class="card hl"><span class="ic">${i}</span><span class="tx"><b>${esc(s)}</b></span></div>`).join('')}
    ${dbl ? `<div class="res-dbl"><span>✖️2 ${t('dblMore', { c: got.toLocaleString() })}</span><button class="btn buy tiny" id="rDbl">${t('dblBtn')}</button></div>` : ''}
    ${!won ? `<p class="fine">${t('loseTip' + (1 + (save.matches % 3)))}</p>` : ''}
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn ghost" id="rMenu">${t('menu')}</button>
      ${won && nr && !c.quick ? `<button class="btn go" id="rNext">${t('nextMatch')} ▶</button>` : `<button class="btn go" id="rAgain">${t('again')}</button>`}
    </div>`, (b) => {
    countUp(b, got, xp, won ? stars : 0);
    b.querySelector('#rMenu').addEventListener('click', () => { sfx('click'); closeModal(); afterMatch(won, firstBeat); });
    b.querySelector('#rDbl')?.addEventListener('click', () => { sfx('open'); closeModal(); showMenu(); openShop('double', 'resultat'); });
    b.querySelector('#rNext')?.addEventListener('click', () => { sfx('click'); closeModal(); if (!afterMatch(won, firstBeat, true)) playRival(nextRival()); });
    b.querySelector('#rAgain')?.addEventListener('click', () => { sfx('click'); closeModal(); if (!afterMatch(won, firstBeat, true)) c.quick ? quickMatch() : playRival(r); });
  });
  if (won) cheerMoment(firstBeat ? 'rival' : 'vinst');
}
// stjärnorna ploppar in en i taget och mynt och xp räknas upp (rapporten 19 dec, a8)
function countUp(b, coins, xp, stars) {
  for (let k = 1; k <= stars; k++) setTimeout(() => sfx('star'), (0.25 + k * 0.28) * 1000 + 150);
  const c = b.querySelector('#rCoins'), x = b.querySelector('#rXp'), t0 = performance.now() + 250 + stars * 280, dur = 900;
  let ticks = 0;
  const step = (now) => {
    if (!c.isConnected) return;
    const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - (1 - k) ** 3;
    c.textContent = Math.round(coins * e).toLocaleString(); x.textContent = Math.round(xp * e);
    if (k > 0 && Math.floor(k * 8) > ticks) { ticks = Math.floor(k * 8); sfx('coin', 0.5); }
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// glada ögonblick: betygsfrågan (bara riktigt glada, aldrig ny spelare) och notisfrågan efter första vinsten
function cheerMoment(why) { if (save.wins >= 2) happyMoment(why, save.days); }
// → true om en ruta visas (notisfrågan, startpaketet) och matchen inte ska startas direkt
function afterMatch(won, firstBeat, wantPlay = false) {
  const go = () => { showMenu(); };
  if (won && shouldAsk() && save.wins >= 1) {
    modal(`<div class="big-ic">🔔</div><h2>${t('askT')}</h2><p>${t('askD')}</p><button class="btn go" id="aYes">${t('askYes')}</button><button class="btn ghost tiny" id="aNo">${t('askNo')}</button>`, (b) => {
      b.querySelector('#aYes').addEventListener('click', async () => { closeModal(); await askOnce(); go(); });
      b.querySelector('#aNo').addEventListener('click', () => { closeModal(); save.notisAsked = false; persist(); st8('notis_nej_egen'); go(); });
    });
    return true;
  }
  const of = offerState();
  if (won && of.show) {
    markOffer(); st8('erbjudande_visat'); st8('butik_oppnad:erbjudande');
    modal(`<div class="big-ic">🎁</div><h2>${t('offerT')}</h2><p>${t('offerD')}</p><p><b>${t('pd_starter')}</b></p><button class="btn coral" id="oBuy">${canBuy() ? esc(priceText('starter')) : t('inApp')}</button><button class="btn ghost tiny" id="oNo">${t('later')}</button>`, (b) => {
      b.querySelector('#oBuy').addEventListener('click', async () => { if (!canBuy()) { toast(t('shopWeb')); return; } const r = await buy('starter'); closeModal(); if (r === 'ok') afterBuy('starter'); go(); });
      b.querySelector('#oNo').addEventListener('click', () => { closeModal(); go(); });
    });
    return true;
  }
  if (!wantPlay) go();
  else { inMenu = false; }
  return false;
}
function chalOver(streak) {
  const s = M.chal.score, c = save.challenge, first = c.day !== today();
  if (first) { c.day = today(); c.best = 0; c.tries = 0; missionEvent('challenge'); }
  c.tries++;
  const best = s > c.best; if (best) c.best = s;
  const coins = addCoins(Math.min(300, 40 + s * 6)), hg = heroGain(15 + s * 2);
  persist();
  if (best) chalSave(today(), s);
  sfx('win');
  modal(`<div class="big-ic">🎯</div><h2>${t('chalT')}</h2><p><b style="font-size:34px">${s}</b></p><p>${best ? t('chalNew') : t('chalBest', { s: c.best })}</p><p><i class="coin"></i> +${coins}</p>${hg}
    <div style="display:flex;gap:8px;justify-content:center"><button class="btn ghost" id="cMenu">${t('menu')}</button><button class="btn sea" id="cShare">${t('share')}</button><button class="btn go" id="cAgain">${t('again')}</button></div>`, (b) => {
    b.querySelector('#cMenu').addEventListener('click', () => { closeModal(); showMenu(); });
    b.querySelector('#cShare').addEventListener('click', () => { window.flerspel8?.dela({ id: APP_STORE_ID, text: t('chalShare', { s }) + (FR.code ? ' · ' + t('yourCode') + ': ' + FR.code : '') }); });
    b.querySelector('#cAgain').addEventListener('click', () => { closeModal(); playChallenge(); });
  });
  if (best && s >= 15) cheerMoment('rekord');
}

// ---------- träningsplanen: tre korta övningar med stjärnor (rapporten 19 dec, s7) ----------
const DRILLS = ['serve', 'lob', 'drop'];
const DRILL_STARS = { serve: [4, 7, 9], lob: [3, 5, 7], drop: [3, 5, 7] };   // träffar för 1, 2 och 3 stjärnor
const DRILL_ICON = { serve: '🎾', lob: '🌈', drop: '🪶' };
const DRILL_COINS = 60;                                                      // per ny stjärna
const drillStars = (k, s) => DRILL_STARS[k].filter((n) => s >= n).length;
function openTraining() {
  const cards = DRILLS.map((k) => {
    const st = save.drills[k] | 0, stars = [1, 2, 3].map((n) => `<span class="${n <= st ? '' : 'off'}">★</span>`).join('');
    return `<button class="card trd" data-d="${k}"><span class="ic">${DRILL_ICON[k]}</span><span class="tx"><b>${t('tr_' + k)}</b><small>${t('tr_' + k + '_d')}</small></span><span class="stars">${stars}</span></button>`;
  }).join('');
  sheet('📋 ' + t('trT'), `<p style="text-align:center">${t('trD')}</p>${cards}<p class="fine">${t('trCoins', { c: DRILL_COINS })}</p>`, (b) => {
    b.querySelectorAll('[data-d]').forEach((x) => x.addEventListener('click', () => { sfx('click'); $('#sheet').hidden = true; playDrill(x.dataset.d); }));
  });
}
function playDrill(k) {
  inMenu = false;
  for (const o of menuObjs) scene.remove(o); menuObjs = [];
  cur = { chal: true, drill: k };
  hudFor(CHAR_NAMES[curChar().id], DRILL_ICON[k], '');
  $('#scTo').textContent = '📋'; $('#oppPower').hidden = true;
  playMusic('match');
  st8('traning_' + k);
  startMatch({ rival: null, racket: curRacket(), ups: save.ups, char: curChar(), skin: curSkin(), mode: 'drill', drill: k, island: 0, seed: (Date.now() & 0xffff) + 1, perks: matchPerks(), on: onEvent });
  chalHud(); setPowerIcons(); hint('');
}
function drillOver(c) {
  const k = c.drill, s = M.chal.score, m = M.chal.max, stars = drillStars(k, s), best = save.drills[k] | 0;
  const fresh = Math.max(0, stars - best), coins = addCoins(fresh * DRILL_COINS + 10), xp = 10 + s * 2;
  addXp(xp); const hg = heroGain(xp);
  save.drills[k] = Math.max(best, stars); persist();
  if (stars) st8('traning_' + k + '_' + stars);
  sfx(stars ? 'win' : 'lose');
  const next = DRILL_STARS[k].find((n) => n > s);
  const starHtml = `<div class="res-stars">${[1, 2, 3].map((n) => `<span class="${n <= stars ? 'pop' : 'off'}" style="animation-delay:${0.25 + n * 0.28}s">★</span>`).join('')}</div>`;
  modal(`<div class="big-ic">${DRILL_ICON[k]}</div><h2>${t('tr_' + k)}</h2>${starHtml}
    <p><b style="font-size:30px">${t('trRes', { s, m })}</b></p>
    <p><i class="coin"></i> +${coins}${fresh ? ' · ' + esc(t('trNew', { n: fresh })) : ''}</p>${hg}
    <p class="fine">${next ? t('trNext', { n: next }) : t('trAll')}</p>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" id="dMenu">${t('menu')}</button><button class="btn sea" id="dPlan">📋 ${t('trT')}</button><button class="btn go" id="dAgain">${t('again')}</button></div>`, (b) => {
    b.querySelector('#dMenu').addEventListener('click', () => { sfx('click'); closeModal(); cur = null; showMenu(); });
    b.querySelector('#dPlan').addEventListener('click', () => { sfx('open'); closeModal(); cur = null; showMenu(); openTraining(); });
    b.querySelector('#dAgain').addEventListener('click', () => { sfx('click'); closeModal(); playDrill(k); });
  });
}

// ---------- guiden (grundregel 1c: spelaren gör för att gå vidare) ----------
// kind: click = tryck på den utpekade knappen · event = gör saken i spelet · next = bara förklaring
const STEPS = [
  { id: 'play', n: 1, kind: 'click', sel: '#btnPlay', text: 'gPlay', where: 'menu' },
  { id: 'serve', n: 2, kind: 'event', ev: 'served', text: 'gServe', where: 'match', swipe: true, waitFor: 'myServe' },
  { id: 'return', n: 3, kind: 'event', ev: 'hit', text: 'gReturn', where: 'match', swipe: true },
  { id: 'aim', n: 4, kind: 'event', ev: 'hit', text: 'gAim', where: 'match', swipe: true, aim: true },
  { id: 'power', n: 5, kind: 'click', sel: '#btnPower', text: 'gPower', where: 'match', ev: 'power', waitFor: 'powerFull' },
  { id: 'locker', n: 6, kind: 'click', sel: '#tabLocker', text: 'gLocker', where: 'menu' },
  { id: 'upgrade', n: 6, kind: 'click', sel: '#up_power', text: 'gUpgrade', where: 'sheet', ev: 'upgrade' },
  { id: 'closeLocker', n: 6, kind: 'click', sel: '#sx', text: 'gClose', where: 'sheet' },
  { id: 'daily', n: 7, kind: 'click', sel: '#btnDaily', text: 'gDaily', where: 'menu' },
  { id: 'done', kind: 'next', text: 'gDone', where: 'menu' },   // först när gåvan och belöningen är stängda (rapporten 19 dec)
];
let gCur = null, gWaiting = null;
// coach: en pausad ruta mitt i matchen första gången något händer (rapporten 19 dec: kontring och ULTRA)
let coach = null;
function coachShow(step, onDone) { coach = onDone || (() => {}); setPause(true); showStep({ ...step, coach: true, where: 'match' }); $('#gSkip').hidden = true; $('#gNum').textContent = ''; }
function coachEnd() { const f = coach; coach = null; gCur = null; $('#guide').hidden = true; setPause(false); f?.(); }
function guideResume() {
  if (coach) return;
  if (save.guide.done) { $('#guide').hidden = true; return; }
  const s = STEPS[save.guide.step];
  if (!s) return guideFinish();
  const where = M.on ? 'match' : !$('#modal').hidden ? 'modal' : !$('#sheet').hidden ? 'sheet' : 'menu';
  if (s.where !== 'any' && s.where !== where) { $('#guide').hidden = true; gCur = null; return; }
  if (s.waitFor && gWaiting !== s.waitFor) { $('#guide').hidden = true; gCur = null; return; }
  showStep(s);
}
function showStep(s) {
  gCur = s;
  const g = $('#guide'), hole = $('#gHole'), hand = $('#gHand'), box = $('#gBox');
  g.hidden = false;
  $('#gText').textContent = t(s.text);
  $('#gNum').textContent = s.n ? s.n + '/7' : '';
  $('#gNext').hidden = s.kind !== 'next';
  $('#gNext').textContent = s.id === 'done' ? t('play') : t('gNext');
  $('#gSkip').hidden = s.id === 'done';
  hand.classList.toggle('swipe', !!s.swipe && !s.aim); hand.classList.toggle('aim', !!s.aim);
  g.classList.toggle('block', s.kind !== 'event');
  if (s.sel) {
    const el = $(s.sel);
    if (!el) { hole.className = 'full'; hole.style.cssText = 'left:50%;top:50%;width:0;height:0'; return; }
    const r = el.getBoundingClientRect(), pad = 6;
    hole.className = '';
    hole.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const low = r.bottom > window.innerHeight - 60;            // knappar längst ner: handen ovanför, annars hamnar den utanför skärmen
    hand.style.cssText = `left:${r.left + r.width / 2 - 14}px;top:${low ? r.top - 50 : r.bottom - 6}px`;
    hand.hidden = false;
    const below = r.top < window.innerHeight * 0.5;
    box.style.top = below ? `${Math.min(window.innerHeight - 170, r.bottom + 56)}px` : 'auto';
    box.style.bottom = below ? 'auto' : `${window.innerHeight - r.top + (low ? 62 : 18)}px`;
  } else {
    hole.className = 'full'; hole.style.cssText = 'left:50%;top:50%;width:0;height:0';
    hand.hidden = !s.swipe;
    hand.style.cssText = 'left:calc(50% - 20px);top:62%';
    box.style.top = s.where === 'match' ? 'calc(env(safe-area-inset-top,0px) + 86px)' : '30%'; box.style.bottom = 'auto';
  }
  if (s.where === 'match' && s.kind === 'event') $('#gHole').className = 'full';
}
function guideAdvance() {
  const s = STEPS[save.guide.step];
  save.guide.step++; persist();
  gCur = null; $('#guide').hidden = true;
  if (s?.id === 'aim' && M.on && M.tut) { M.power[0] = 1; updPower(); guideEvent('powerFull'); return; }
  setTimeout(guideResume, 250);
}
function guideFinish() { save.guide.done = true; persist(); $('#guide').hidden = true; gCur = null; st8('intro_klar'); }
function guideEvent(ev) {
  if (save.guide.done) return;
  if (ev === 'myServe' || ev === 'powerFull') { gWaiting = ev; if (!gCur) guideResume(); return; }
  const s = gCur;
  if (s && s.kind === 'event' && s.ev === ev) { guideAdvance(); return; }
  if (s && s.kind === 'click' && s.ev && s.ev === ev) { guideAdvance(); return; }
  if (ev === 'close' && !gCur) setTimeout(guideResume, 200);
}
// tryck under guiden: bara den utpekade knappen fungerar
$('#guide').addEventListener('pointerup', (e) => {
  if (!gCur || gCur.kind !== 'click' || e.target.closest('#gBox')) return;
  const el = $(gCur.sel); if (!el) return;
  const r = el.getBoundingClientRect();
  if (e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) {
    const s = gCur;
    if (s.coach) { coachEnd(); el.click(); return; }
    if (s.ev) { el.click(); if (gCur === s) guideAdvance(); }
    else { guideAdvance(); el.click(); }
  }
});
$('#gSkip').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); guideFinish(); });
$('#gNext').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); if (gCur?.coach) coachEnd(); else guideAdvance(); });
window.addEventListener('resize', () => { if (gCur) showStep(gCur); });

// ---------- notiser, vänner, start ----------
startNotify((data) => {
  const o = data?.open;
  if (M.on) return;
  if (o === 'daily') openDaily(); else if (o === 'challenge') openChallenge(); else if (o === 'brevlada') openFriends();
});
startFriends({ name: () => save.name }).then(() => { mailbox().then(updateMenu); updateMenu(); syncProfile(); }).catch(() => {});

// testkrok för proven (Playwright)
window.__aa = { save, M, FR, playDouble, openDouble, playFriend, ghostRival, playRival, openCup, playCup, cupDef, cupState, masterRival, heroLevel, openHeroes, RIVALS, showMenu, openShop, openLocker, openMap, openDaily, openMissions, openFriends, openSettings, openChallenge, openMore, guideFinish, matchOver, camera };

setTimeout(() => { $('#boot').classList.add('off'); setTimeout(() => $('#boot').remove(), 500); }, 350);
showMenu();
