// Sparningen (localStorage «aceatoll.save»). Allt i spelet som ska finnas kvar nästa gång.
import { RIVALS, RACKETS, CHARS, PRODUCTS, DAILY, ISLANDS, CUP_SKIN0, GOLD_SKIN, bossOf } from './data.js';

const KEY = 'aceatoll.save';
const DEF = () => ({
  v: 1, coins: 150, xp: 0, plv: 1,
  beaten: {},              // rivalId → bästa stjärnor (1–3)
  rackets: ['driftwood'], racket: 'driftwood',
  ups: { power: 0, control: 0, speed: 0 },
  chars: ['kai'], char: 'kai', skins: {}, skin: {},   // skins: hjälte → köpta designer (index), skin: vald design
  kop: {}, tx: [],
  daily: { step: 0, last: '' },
  streak: { n: 0, last: '', best: 0, freeze: 1, freezeWeek: '' },
  missions: { day: '', list: [] },
  notis: { daily: true, back: true, friends: true, streak: true },
  notisAsked: false, pushToken: '',
  sound: true, music: true, lang: '',
  guide: { done: false, step: 0 },
  days: 0, lastDay: '', firstDay: '', matches: 0, wins: 0, perfects: 0, aces: 0, specials: 0, ultras: 0,
  offer: { shownAt: 0 }, sessions: 0,
  challenge: { day: '', best: 0, tries: 0 },
  name: '', seenIsland: 0, happy: 0,
  cup: { week: '', round: 0, tries: 0, lost: false },   // Ö-cupen: veckan, nästa runda (0 kvart, 1 semi, 2 final, 3 vunnen), försök
  cupWins: 0, cupSkins: [],                             // pokaler och vunna cupdesigner (ö-index)
  gold: {},                                             // Mästarserien: rivalId → guldstjärna
  hxp: {},                                              // hjältenivåer: hjälte → xp totalt
  drills: {},                                           // träningsplanen: övning → bästa stjärnor (0–3)
  vs: {},                                               // vänmatchen: vänkod → { w, l, day (senaste betalda vinsten) }
});
export let save = DEF();
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw && typeof raw === 'object') {
    const d = DEF();
    save = { ...d, ...raw };
    for (const k of ['ups', 'daily', 'streak', 'missions', 'notis', 'guide', 'offer', 'challenge', 'skins', 'skin', 'cup', 'gold', 'hxp', 'vs', 'drills']) save[k] = { ...d[k], ...(raw[k] || {}) };
    // 1.0 hade djurfigurer: köpta djur blir hjältarna med samma plats i listan
    const MAP = { otto: 'kai', kiki: 'lani', pingo: 'yuki', hops: 'jet' };
    save.chars = [...new Set(['kai', ...(save.chars || []).map((c) => MAP[c] || c)])];
    if (MAP[save.char]) save.char = MAP[save.char];
    if (!Array.isArray(save.cupSkins)) save.cupSkins = [];
  }
} catch { /* ny sparning */ }
export const hadSave = (() => { try { return !!localStorage.getItem(KEY); } catch { return false; } })();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* fullt/privat */ } }
export function resetSave() { save = DEF(); persist(); }

// ---------- datum ----------
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dayKey();
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const weekKey = () => { const d = new Date(); const j = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + '-' + Math.ceil(((d - j) / 864e5 + j.getDay() + 1) / 7); };

// ---------- mynt och xp ----------
export const doubleCoins = () => !!(save.kop.double || save.kop.allt);
export function addCoins(n, raw = false) { const c = Math.round(raw ? n : n * (doubleCoins() ? 2 : 1)); save.coins += c; persist(); return c; }
export function spend(n) { if (save.coins < n) return false; save.coins -= n; persist(); return true; }
export const xpNeed = (lvl) => 80 + (lvl - 1) * 60;
// → antal nya nivåer
export function addXp(n) {
  save.xp += n; let up = 0;
  while (save.xp >= xpNeed(save.plv)) { save.xp -= xpNeed(save.plv); save.plv++; up++; }
  persist(); return up;
}

// ---------- progression ----------
export const isBeaten = (id) => (save.beaten[id] | 0) > 0;
export const nextRival = () => RIVALS.find((r) => !isBeaten(r.id)) || null;
export const rivalOpen = (r) => r.idx === 0 || isBeaten(RIVALS[r.idx - 1].id) || !!save.kop.allt && r.slot === 0;
export const islandOpen = (i) => i === 0 || !!save.kop.allt || isBeaten(bossOf(i - 1).id);
export const islandsDone = () => ISLANDS.filter((_, i) => isBeaten(bossOf(i).id)).length;
export const totalStars = () => Object.values(save.beaten).reduce((a, b) => a + (b | 0), 0);
export const racketOwned = (id) => save.rackets.includes(id) || !!save.kop.allt && id !== 'goldace' || id === 'goldace' && isBeaten('rumble');
export const charOwned = (c) => save.chars.includes(c.id) || (c.boss ? isBeaten(c.boss) || !!save.kop.allt : !!save.kop.allt);
export const curRacket = () => RACKETS.find((r) => r.id === save.racket && racketOwned(r.id)) || RACKETS[0];
export const curChar = () => CHARS.find((c) => c.id === save.char && charOwned(c)) || CHARS[0];
export const skinOwned = (id, i) => i === GOLD_SKIN ? heroLevel(id).lvl >= HMAX : i >= CUP_SKIN0 ? save.cupSkins.includes(i - CUP_SKIN0) : i === 0 || !!save.kop.allt || (save.skins[id] || []).includes(i);
export const curSkin = (id = curChar().id) => { const i = save.skin[id] | 0; return skinOwned(id, i) ? i : 0; };

// ---------- hjältenivåer 1–10 (rapporten 19 dec, s3): xp av att spela med hjälten ----------
export const HMAX = 10;
export const hNeed = (l) => 80 + (l - 1) * 40;          // xp från nivå l till l + 1 (2 160 totalt till nivå 10)
export function heroLevel(id) {
  let x = save.hxp[id] | 0, l = 1;
  while (l < HMAX && x >= hNeed(l)) { x -= hNeed(l); l++; }
  return { lvl: l, xp: x, need: l < HMAX ? hNeed(l) : 0 };
}
// belöningen på nivå l: jubel (3), bollspår (5), guldversion (10), annars mynt
export const heroPerk = (l) => (l === 3 ? 'cheer' : l === 5 ? 'trail' : l === 10 ? 'gold' : 'coins');
export const levelCoins = (l) => l * 100;
// → nya nivåer (lista). Myntnivåerna betalas ut direkt.
export function addHeroXp(id, n) {
  const a = heroLevel(id).lvl;
  save.hxp[id] = (save.hxp[id] | 0) + n;
  const b = heroLevel(id).lvl, ups = [];
  for (let l = a + 1; l <= b; l++) { ups.push(l); if (heroPerk(l) === 'coins') save.coins += levelCoins(l); }
  persist(); return ups;
}
export function heroPerks(id) { const l = heroLevel(id).lvl; return { cheer: l >= 3, trail: l >= 5, gold: l >= HMAX }; }

// ---------- köp ----------
export { PRODUCTS };
export function grantProduct(k) {
  const p = PRODUCTS[k]; if (!p) return false;
  if (p.once) save.kop[k] = true; else save.kop[k] = (save.kop[k] | 0) + 1;
  if (p.coins) save.coins += p.coins;
  if (k === 'starter' && !save.rackets.includes('sunflare')) { save.rackets.push('sunflare'); save.racket = 'sunflare'; }
  if (p.hero) {                                           // Mästarpaketet: hjälten + alla hans designer, och han väljs
    if (!save.chars.includes(p.hero)) save.chars.push(p.hero);
    save.skins[p.hero] = [...new Set([...(save.skins[p.hero] || []), 1, 2])];
    save.char = p.hero; save.skin[p.hero] = 2;
  }
  if (k === 'allt') { for (const r of RACKETS) if (r.id !== 'goldace' && !save.rackets.includes(r.id)) save.rackets.push(r.id); }
  persist(); return true;
}

// ---------- dagens gåva + svit ----------
export function dailyState() {
  const t = today();
  return { ready: save.daily.last !== t, step: (save.daily.step % 7) + 1 };
}
export const dailyValue = (step) => { const d = DAILY[(step - 1) % 7]; return typeof d === 'number' ? d : d.coins; };
export function claimDaily() {
  const ds = dailyState(); if (!ds.ready) return null;
  const d = DAILY[ds.step - 1];
  const bonus = 1 + Math.min(1, streakState().n * 0.1);   // svitbonus: +10 % per dag, högst +100 %
  const coins = addCoins(Math.round((typeof d === 'number' ? d : d.coins) * bonus));
  save.daily.step = ds.step; save.daily.last = today();
  let extra = null;
  if (typeof d === 'object' && d.racketUp) { const k = ['power', 'control', 'speed'].sort((a, b) => save.ups[a] - save.ups[b])[0]; if (save.ups[k] < 10) { save.ups[k]++; extra = { up: k }; } }
  if (typeof d === 'object' && d.box) { const c = 150 + Math.floor(Math.random() * 4) * 50; save.coins += c; extra = { box: c }; }
  persist();
  return { coins, step: ds.step, extra };
}
// svit = dagar i rad med minst en match. Förlåtande: ett frysskydd per vecka räddar en missad dag, och bara bonusen
// nollas (dagskorten fortsätter där man var).
export function streakState() {
  const s = save.streak, t = today();
  if (!s.last) return { n: 0, today: false, atRisk: false };
  const gap = daysBetween(s.last, t);
  if (gap === 0) return { n: s.n, today: true, atRisk: false };
  if (gap === 1) return { n: s.n, today: false, atRisk: true };
  if (gap === 2 && s.freeze > 0) return { n: s.n, today: false, atRisk: true, frozen: true };
  return { n: 0, today: false, atRisk: false, lost: s.n };
}
// en match spelad i dag → { n, up, mile, usedFreeze }
export function touchDay() {
  const t = today(), s = save.streak;
  if (s.freezeWeek !== weekKey()) { s.freeze = 1; s.freezeWeek = weekKey(); }
  if (save.lastDay !== t) { save.days++; save.lastDay = t; if (!save.firstDay) save.firstDay = t; }
  if (s.last === t) return { n: s.n, up: false };
  let usedFreeze = false;
  const gap = s.last ? daysBetween(s.last, t) : 99;
  if (gap === 1) s.n++;
  else if (gap === 2 && s.freeze > 0) { s.freeze--; s.n++; usedFreeze = true; }
  else s.n = 1;
  s.last = t; s.best = Math.max(s.best, s.n);
  const mile = [3, 7, 14, 30].includes(s.n) ? s.n : 0;
  if (mile) save.coins += mile * 50;
  persist();
  return { n: s.n, up: true, mile, usedFreeze };
}

// ---------- dagens uppdrag (tre per dag) ----------
const MISSION_POOL = [
  { id: 'win', goal: 1, coins: 120 }, { id: 'win2', goal: 2, coins: 200 },
  { id: 'perfect', goal: 8, coins: 120 }, { id: 'perfect2', goal: 20, coins: 220 },
  { id: 'special', goal: 3, coins: 120 }, { id: 'ace', goal: 2, coins: 150 },
  { id: 'rally', goal: 1, coins: 140 }, { id: 'points', goal: 15, coins: 130 },
  { id: 'challenge', goal: 1, coins: 120 }, { id: 'drop', goal: 3, coins: 130 }, { id: 'lob', goal: 3, coins: 130 },
];
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const daySeed = (k = today()) => k.split('-').reduce((a, b) => a * 37 + Number(b), 7);
export function missions() {
  const t = today();
  if (save.missions.day !== t) {
    const r = rng(daySeed(t) + 11), pool = [...MISSION_POOL], list = [];
    while (list.length < 3) { const m = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (list.some((x) => x.id.replace(/\d/, '') === m.id.replace(/\d/, ''))) continue; list.push({ ...m, prog: 0, claimed: false }); }
    save.missions = { day: t, list }; persist();
  }
  return save.missions.list;
}
// händelse i spelet → uppdragen som räknar upp. kind: win, perfect, special, ace, rally (10+ slag), points, challenge, drop, lob
export function missionEvent(kind, n = 1) {
  let changed = false;
  for (const m of missions()) {
    const base = m.id.replace(/\d$/, '');
    if (base === kind && m.prog < m.goal) { m.prog = Math.min(m.goal, m.prog + n); changed = true; }
  }
  if (changed) persist();
}
export const missionReady = () => missions().some((m) => m.prog >= m.goal && !m.claimed);
export function claimMission(i) { const m = missions()[i]; if (!m || m.claimed || m.prog < m.goal) return 0; m.claimed = true; const c = addCoins(m.coins); persist(); return c; }

// ---------- startpaketet (G2): en gång efter första vinsten, från session 3, i 72 timmar ----------
export function offerState(now = Date.now()) {
  if (save.kop.starter || save.kop.allt) return { show: false, active: false };
  const o = save.offer;
  if (o.shownAt) { const left = o.shownAt + 72 * 3600e3 - now; return { show: false, active: left > 0, left }; }
  const show = save.wins >= 1 && save.sessions >= 3;
  return { show, active: false };
}
export function markOffer() { save.offer.shownAt = Date.now(); persist(); }
