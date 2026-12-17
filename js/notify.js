// Notiserna (grundregel 4 och 5): lokala påminnelser som får folk att komma tillbaka + kompisnotiser från vår server.
// - Lokala notiser schemaläggs när appen går i bakgrunden: svit i fara, dagens gåva, nästa rival, «kom tillbaka»
//   efter 3, 7 och 14 dagar. Högst 2 per dag, inga 21–08, roterande texter, inget efter 14 dagar utan appen.
// - Kompisnotiserna (vän spelar nu, present, vän slog ditt resultat) kommer som push från aceatoll.8bitcat.io.
// - Frågan ställs efter första vunna matchen med spelets egen ruta först (main.js), aldrig vid start.
import { save, persist, dailyState, dailyValue, streakState, nextRival } from './save.js';
import { RIVAL_NAMES } from './data.js';
import { pushToken } from './friends.js';
import { t, LANG } from './i18n.js';

const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const LN = () => plugins().LocalNotifications || null;
const PN = () => plugins().PushNotifications || null;
export const notifyApp = () => !!LN();
const H = 3600000, DAY = 24 * H;
const IDS = { streak: 401, streak2: 402, daily: 403, rival: 404, back3: 405, back7: 406, back14: 407, chal: 408 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
let onOpen = () => {};

function allowed(ms) {
  const d = new Date(ms);
  if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };
const usualHour = () => Math.min(20, Math.max(9, new Date().getHours()));
// roterande texter: välj en av varianterna utifrån dagen, så att samma text inte kommer två dagar i rad
const pick = (key, n, vars) => t(key + ((new Date().getDate() + n) % 3 + 1), vars);

export function plan(now = Date.now()) {
  const N = save.notis, out = [];
  const nr = nextRival(), rn = nr ? RIVAL_NAMES[nr.id] : '';
  if (N.streak !== false) {
    const ss = streakState();
    if (ss.today && ss.n >= 1) out.push({ id: IDS.streak, prio: 0, t: at(1, 18, 30), body: pick('nStreak', 0, { n: ss.n, m: ss.n + 1 }), data: { open: 'play' } });
    else if (ss.atRisk) { const late = new Date(now).getHours() >= 18 ? now + 45 * 60000 : at(0, 18, 30); if (new Date(late).getHours() < 21) out.push({ id: IDS.streak2, prio: 0, t: late, body: t('nStreakRisk', { n: ss.n }), data: { open: 'play' } }); }
  }
  if (N.daily) {
    const ds = dailyState(), next = ds.ready ? ds.step : (save.daily.step % 7) + 1;
    out.push({ id: IDS.daily, prio: 1, t: at(ds.ready ? 0 : 1, usualHour()), body: t('nDaily', { c: dailyValue(next), d: next }), data: { open: 'daily' } });
    out.push({ id: IDS.chal, prio: 2, t: at(1, 12), body: t('nChal'), data: { open: 'challenge' } });
  }
  if (N.back) {
    out.push({ id: IDS.rival, prio: 3, t: at(2, 17), body: nr ? pick('nRival', 1, { r: rn }) : t('nBack3'), data: { open: 'play' } });
    out.push({ id: IDS.back3, prio: 4, t: at(3, 17), body: t('nBack3'), data: { open: 'play' } });
    out.push({ id: IDS.back7, prio: 4, t: at(7, 17), body: t('nBack7'), data: { open: 'daily' } });
    out.push({ id: IDS.back14, prio: 5, t: at(14, 17), body: t('nBack14'), data: { open: 'play' } });
  }
  for (const n of out) { n.t = allowed(n.t); n.title = 'Poly Racket'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), c = perDay.get(d) || 0; if (c < 2) { perDay.set(d, c + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 15 * DAY).sort((a, b) => a.t - b.t);
}

async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
export async function schedule() {
  const ln = LN(); if (!ln || !(await granted())) return;
  try {
    await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }).catch(() => {});
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: n.data, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
async function clearLocal() { const ln = LN(); if (!ln) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }

// iOS-rutan en gång (efter spelets egen ruta), sedan push
export async function askOnce() {
  const ln = LN(); if (!ln) return 'web';
  if (save.notisAsked) return 'asked';
  save.notisAsked = true; persist();
  let res = 'nej';
  try {
    if ((await ln.checkPermissions())?.display === 'prompt') {
      const r = await ln.requestPermissions();
      res = r?.display === 'granted' ? 'ja' : 'nej';
      st8(res === 'ja' ? 'notis_ja' : 'notis_nej');
    }
  } catch { /* ok */ }
  registerPush();
  return res;
}
export const shouldAsk = () => notifyApp() && !save.notisAsked;
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try {
    const p = await pn.checkPermissions();
    if (p?.receive === 'prompt') await pn.requestPermissions();
    if ((await pn.checkPermissions())?.receive === 'granted') await pn.register();
  } catch { /* ok */ }
}
export function startNotify(open) {
  onOpen = open;
  const ln = LN(), pn = PN();
  if (ln) ln.addListener?.('localNotificationActionPerformed', (e) => { st8('notis_oppnad'); onOpen(e?.notification?.extra || {}); });
  if (pn) {
    pn.addListener?.('registration', (tok) => { if (tok?.value) { save.pushToken = tok.value; persist(); if (save.notis.friends) pushToken(tok.value, LANG); } });
    pn.addListener?.('pushNotificationActionPerformed', (e) => { st8('notis_oppnad'); onOpen(e?.notification?.data || {}); });
    if (save.notisAsked) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else clearLocal(); });
  clearLocal();
}
export function friendPush(on) { save.notis.friends = !!on; persist(); if (on && save.pushToken) pushToken(save.pushToken, LANG); else if (!on) pushToken(''); }
