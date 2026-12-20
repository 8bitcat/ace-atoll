// Ö-cupen: veckans turnering. Åtta spelare i ett utslagsträd (kvartsfinal, semifinal, final), en ny cup varje
// ISO-vecka med en annan ö och andra rivaler. Rivalerna skalas ner till det spelaren redan klarar, så att cupen går
// att vinna. Bara spelarens matcher spelas, de andra lottas fram (samma resultat hela veckan).
import { RIVALS, ISLANDS } from './data.js';
import { save, persist, isBeaten, islandOpen, islandsDone } from './save.js';

export const CUP_TRIES = 2;          // försök per vecka: en förlust ger ett nytt försök från kvartsfinalen, sedan är veckan slut
const TO = [5, 5, 7];                // poäng till vinst per runda
const BONUS = [-0.05, 0, 0.05];      // rivalens styrka mot det spelaren klarar, per runda
const STATS = ['spd', 'pow', 'acc', 'lob', 'drop', 'smart'];

// ISO-veckan (måndag–söndag). window.__cupWeek = 'ÅÅÅÅ-Wnn' styr veckan i proven.
export function isoWeek(d = new Date()) {
  const o = typeof window !== 'undefined' && window.__cupWeek;
  if (o) { const [y, w] = o.split('-W').map(Number); return { y, w, key: o, days: 3 }; }
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return { y, w, key: `${y}-W${String(w).padStart(2, '0')}`, days: 8 - day };   // days: dagar kvar till nästa cup
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const power = (r) => r.spd + r.pow + r.acc + r.smart;

// veckans cup: ön, de sju rivalerna, lottningen och spelarens motståndare per runda
export function cupDef() {
  const wk = isoWeek();
  const st = cupState(), r = rng(wk.y * 100 + wk.w + 4242);
  const island = st.island, cap = RIVALS[st.cap] || RIVALS[0];
  const pool = [...RIVALS];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const seven = pool.slice(0, 7);
  // slottarna: 0 = spelaren. Kvart: 0–1, 2–3, 4–5, 6–7. Semi: vinnare 01–23, 45–67. Final.
  const slots = [null, ...seven];
  const sim = (a, b) => { if (a == null) return a; if (b == null) return b; const p = Math.max(0.25, Math.min(0.75, 0.5 + (power(a) - power(b)) * 0.4)); return r() < p ? a : b; };
  const q = [sim(slots[0], slots[1]), sim(slots[2], slots[3]), sim(slots[4], slots[5]), sim(slots[6], slots[7])];
  const s = [sim(q[0], q[1]), sim(q[2], q[3])];
  const champ = sim(s[0], s[1]);
  const opp = [slots[1], q[1], s[1]];                              // spelarens motståndare i kvart, semi och final
  return { wk, island, cap, slots, q, s, champ, opp };
}
// rivalen nedskalad till rundan: aldrig svårare än det spelaren klarar (+ lite i finalen), aldrig boss-storlek
export function cupRival(def, round) {
  const base = def.opp[round], c = def.cap, o = { ...base, boss: false, cup: round, to: TO[round] };
  for (const k of STATS) o[k] = Math.max(0.12, Math.min(base[k], c[k] + BONUS[round]));
  if (round < 2 || islandsDone() < 1) delete o.ultra;              // ULTRA bara i finalen, och först när en ö är klar
  o.coins = Math.round(80 + round * 60 + c.coins * 0.5);
  return o;
}
// cupens läge för den här veckan (ny vecka = ny cup)
export function cupState() {
  const wk = isoWeek();
  if (save.cup.week !== wk.key || save.cup.island == null) {
    // ön och svårigheten låses när veckan börjar, så att cupen inte ändras mitt i
    const open = ISLANDS.map((_, i) => i).filter((i) => islandOpen(i));
    const beat = RIVALS.filter((x) => isBeaten(x.id));
    save.cup = { week: wk.key, round: 0, tries: 0, lost: false, island: open[wk.w % open.length], cap: beat.length ? beat[beat.length - 1].idx : 0 };   // öarna turas om vecka för vecka
    persist();
  }
  const c = save.cup;
  return { ...c, won: c.round >= 3, over: c.round >= 3 || (c.lost && c.tries >= CUP_TRIES), left: CUP_TRIES - c.tries, days: wk.days };
}
// en match i cupen är klar → { round (den spelade), won, champion, retry }
export function cupResult(won) {
  const c = save.cup, round = c.round;
  if (won) { c.round++; c.lost = false; }
  else { c.lost = true; c.lostAt = round; c.round = 0; }
  persist();
  return { round, won, champion: won && round === 2, retry: !won && c.tries < CUP_TRIES };
}
// ett nytt försök (första gången eller efter en förlust) räknas när kvartsfinalen startar
export function cupStartTry() { const c = save.cup; if (c.round === 0) { c.tries++; c.lost = false; delete c.lostAt; persist(); return true; } return false; }
