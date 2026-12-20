// Game Center för Poly Racket via App Store Connect API (rapportval s9, version 1.1). Kopia av santa-surfer/app/tools/asc-gamecenter.mjs,
// bara topplistor (inga prestationer). Nyckeln (94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-gamecenter.mjs forutsattning     GAME_CENTER på App ID:t (slås på om den saknas, gratis) och profilerna
//   node app/tools/asc-gamecenter.mjs profil [--om]     skapa om App Store-profilen om den aktiva saknar game-center
//   node app/tools/asc-gamecenter.mjs lage              Game Center och topplistorna
//   node app/tools/asc-gamecenter.mjs skapa             slå på Game Center och skapa/uppdatera topplistorna med texter
//   node app/tools/asc-gamecenter.mjs koppla <version>  Game Center på appversionen + topplistorna med i inskicket
//     Ordning inför inskick (APPLE-FEL BUILD_INDICATES_GAME_CENTER_ENABLED): koppla → asc-app.mjs skicka
// Id:na här och i js/gamecenter.js måste vara samma. Ett vendorIdentifier kan aldrig återanvändas – byt aldrig namn på dem.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6848499832', BUNDLE = 'io.eightbitcat.aceatoll';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// samma API-nyckel används av flera verktyg samtidigt: vid 429 (RATE_LIMIT_EXCEEDED) väntar vi och försöker igen
async function call(method, p, body, forsok = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (r.status === 429 && forsok < 12) {
    const s = 20 + forsok * 20;
    console.log(`  (429 för många anrop – väntar ${s} s)`);
    await new Promise((ok) => setTimeout(ok, s * 1000));
    return call(method, p, body, forsok + 1);
  }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); return true; } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; return false; } };

// appens språk i App Store Connect: en/sv här i filen, de övriga 13 ur app/store/sprak/data/<locale>.json { gc: { <id>: [...] } }
const LOC = { en: 'en-US', sv: 'sv' };
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'sprak', 'data');
const EXTRA = fs.existsSync(DATA) ? Object.fromEntries(fs.readdirSync(DATA).filter((x) => x.endsWith('.json')).sort().map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')).gc || {}])) : {};

const PRESTATIONER = [];
// ---------- topplistorna: [namn, ändelse (många), ändelse (en)] ----------
// js/gamecenter.js: challenge = save.challenge.best i dag (dagslista, börjar om 00:00 UTC), cupwins = save.cupWins
export const TOPPLISTOR = [
  { id: 'aceatoll.lb.dailychallenge', ref: 'Dagens utmaning – dagens bästa', dag: true, text: {
    en: ['Daily Challenge', ' points', ' point'], sv: ['Dagens utmaning', ' poäng', ' poäng'] } },
  { id: 'aceatoll.lb.islandcup', ref: 'Ö-cupen – vunna pokaler', text: {
    en: ['Island Cup Trophies', ' trophies', ' trophy'], sv: ['Pokaler i Ö-cupen', ' pokaler', ' pokal'] } },
];
// översättningarna in i text-objekten (nyckeln = App Store-locale, t.ex. de-DE)
for (const p of [...PRESTATIONER, ...TOPPLISTOR]) for (const [loc, gc] of Object.entries(EXTRA)) { if (gc[p.id]) { p.text[loc] = gc[p.id]; LOC[loc] ||= loc; } else console.log(`(${loc} saknar ${p.id})`); }

// kontroller: båda språken, inga emojier, titlar högst 30 tecken, högst 100 poäng var och 1000 totalt
{
  let summa = 0;
  for (const p of [...PRESTATIONER, ...TOPPLISTOR]) {
    for (const l of ['en', 'sv']) if (!p.text[l]) throw new Error(`${p.id}: saknar ${l}`);
    if (/\p{Extended_Pictographic}/u.test(JSON.stringify(p.text))) throw new Error(`${p.id}: emojier`);
    for (const [l, [t, d]] of Object.entries(p.text)) {
      if ([...t].length > 30) throw new Error(`${p.id} ${l}: titeln är ${[...t].length} tecken`);
      if (p.poang && [...d].length > 255) throw new Error(`${p.id} ${l}: beskrivningen är för lång`);
    }
    if (p.poang) { if (p.poang > 100) throw new Error(`${p.id}: över 100 poäng`); summa += p.poang; }
  }
  if (summa > 1000) throw new Error(`prestationerna har ${summa} poäng (högst 1000)`);
}
const texterPa = (p) => Object.entries(LOC).filter(([k]) => p.text[k]).map(([k, locale]) => [locale, p.text[k]]);

async function detalj() {
  try { return (await get(`/v1/apps/${APP}/gameCenterDetail`)).data; } catch (e) { if (e.status === 404) return null; throw e; }
}
async function appId() {
  const bid = (await get(`/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=5`)).data.find((b) => b.attributes.identifier === BUNDLE);
  if (!bid) throw new Error(`inget App ID ${BUNDLE}`);
  return bid;
}
const harGC = (p) => Buffer.from(p.attributes.profileContent || '', 'base64').toString('latin1').includes('com.apple.developer.game-center');

const OM = process.argv.includes('--om');
const [, , cmd, a1] = process.argv.filter((x) => x !== '--om');

if (cmd === 'forutsattning') {
  const bid = await appId();
  const caps = await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`);
  console.log('förmågor på App ID:', caps.map((c) => c.attributes.capabilityType).join(', '));
  if (!caps.some((c) => c.attributes.capabilityType === 'GAME_CENTER')) {
    await steg('GAME_CENTER på App ID:t', async () => {
      await call('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'GAME_CENTER' }, relationships: { bundleId: rel('bundleIds', bid.id) } } });
      return 'påslagen';
    });
  }
  for (const p of await alla(`/v1/bundleIds/${bid.id}/profiles?limit=50`)) {
    if (p.attributes.profileType !== 'IOS_APP_STORE') continue;
    const inn = Buffer.from(p.attributes.profileContent, 'base64').toString('latin1');
    console.log(`profil ${p.attributes.name} (${p.id}) ${p.attributes.profileState} giltig till ${p.attributes.expirationDate}: game-center ${harGC(p) ? 'JA' : 'NEJ'}, aps ${inn.includes('aps-environment') ? 'JA' : 'NEJ'}`);
  }
}

if (cmd === 'profil') {
  // App ID:ts förmågor bakas in i profilen när den skapas: efter GAME_CENTER måste profilen skapas om, annars stoppar
  // ios-linux/paketera.sh («profilen tillåter inte com.apple.developer.game-center»).
  const bid = await appId();
  const profiler = (await alla(`/v1/bundleIds/${bid.id}/profiles?limit=50`)).filter((p) => p.attributes.profileType === 'IOS_APP_STORE');
  const aktiva = profiler.filter((p) => p.attributes.profileState === 'ACTIVE');
  if (aktiva.some(harGC) && !OM) {
    for (const p of aktiva.filter(harGC)) console.log(`✓ ${p.attributes.name} (${p.id}) har redan game-center`);
  } else {
    const gammal = aktiva.find((p) => !harGC(p)) || profiler[0];
    if (!gammal) throw new Error('ingen App Store-profil att utgå från – kör node ios-linux/asc-xtool.mjs signering <mapp>');
    const certs = (await get(`/v1/profiles/${gammal.id}/certificates?limit=50`)).data.map((c) => ({ type: 'certificates', id: c.id }));
    if (!certs.length) throw new Error(`profilen ${gammal.id} har inga certifikat`);
    for (const p of aktiva.filter((x) => !harGC(x) || OM)) {
      await steg(`ta bort profilen ${p.attributes.name} (${p.id}, utan game-center)`, async () => { await call('DELETE', `/v1/profiles/${p.id}`); return 'borta'; });
    }
    await steg('ny App Store-profil', async () => {
      const ny = (await call('POST', '/v1/profiles', { data: { type: 'profiles', attributes: { name: `${BUNDLE} xtool ${new Date().toISOString().slice(0, 10)} gc`, profileType: 'IOS_APP_STORE' }, relationships: { bundleId: rel('bundleIds', bid.id), certificates: { data: certs } } } })).data;
      return `${ny.attributes.name} (${ny.id}) ${ny.attributes.profileState} game-center ${harGC(ny) ? 'JA' : 'NEJ'}, giltig till ${ny.attributes.expirationDate}`;
    });
  }
}

if (cmd === 'lage') {
  const d = await detalj();
  if (!d) { console.log('Game Center är inte påslaget för appen'); process.exit(0); }
  console.log('gameCenterDetail', d.id, JSON.stringify(d.attributes));
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`)) console.log(' topplista', x.attributes.vendorIdentifier, x.id, x.attributes.referenceName);
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`)) {
    const lok = await alla(`/v1/gameCenterAchievements/${x.id}/localizations?limit=50`);
    let bilder = 0;
    for (const l of lok) { try { const b = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data; if (b?.attributes?.assetDeliveryState?.state === 'COMPLETE') bilder++; } catch { /* ingen */ } }
    console.log(' prestation', x.attributes.vendorIdentifier, x.id, `${x.attributes.points}p`, `${lok.length} språk, ${bilder} bilder klara`);
  }
}

if (cmd === 'skapa') {
  let d = await detalj();
  if (!d) {
    await steg('Game Center på appen', async () => {
      d = (await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', APP) } } })).data;
      return d.id;
    });
  }
  if (!d) throw new Error('inget gameCenterDetail');
  const harLb = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`);
  for (const t of TOPPLISTOR) {
    let lb = harLb.find((x) => x.attributes.vendorIdentifier === t.id);
    const attrs = { referenceName: t.ref, defaultFormatter: 'INTEGER', submissionType: 'BEST_SCORE', scoreSortType: 'DESC',
      ...(t.dag ? { recurrenceStartDate: '2026-12-21T00:00:00Z', recurrenceDuration: 'PT24H', recurrenceRule: 'FREQ=DAILY;INTERVAL=1' } : {}) };
    await steg(`topplista ${t.id}`, async () => {
      if (lb) { await call('PATCH', `/v1/gameCenterLeaderboards/${lb.id}`, { data: { type: 'gameCenterLeaderboards', id: lb.id, attributes: { referenceName: t.ref } } }); return `finns ${lb.id}`; }
      lb = (await call('POST', '/v1/gameCenterLeaderboards', { data: { type: 'gameCenterLeaderboards', attributes: { ...attrs, vendorIdentifier: t.id }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${lb.id}`;
    });
    if (!lb) continue;
    const lok = await alla(`/v1/gameCenterLeaderboards/${lb.id}/localizations?limit=50`);
    for (const [locale, [name, formatterSuffix, formatterSuffixSingular]] of texterPa(t)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${t.id} ${locale}`, async () => {
        const at = { name, formatterSuffix, formatterSuffixSingular };
        if (f) { await call('PATCH', `/v1/gameCenterLeaderboardLocalizations/${f.id}`, { data: { type: 'gameCenterLeaderboardLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale, ...at }, relationships: { gameCenterLeaderboard: rel('gameCenterLeaderboards', lb.id) } } });
        return 'ny';
      });
    }
  }
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  for (const p of PRESTATIONER) {
    let a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    await steg(`prestation ${p.id}`, async () => {
      if (a) { await call('PATCH', `/v1/gameCenterAchievements/${a.id}`, { data: { type: 'gameCenterAchievements', id: a.id, attributes: { referenceName: p.ref, points: p.poang, showBeforeEarned: true, repeatable: false } } }); return `finns ${a.id}`; }
      a = (await call('POST', '/v1/gameCenterAchievements', { data: { type: 'gameCenterAchievements', attributes: { referenceName: p.ref, vendorIdentifier: p.id, points: p.poang, showBeforeEarned: true, repeatable: false }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${a.id}`;
    });
    if (!a) continue;
    const lok = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`);
    for (const [locale, [name, besk]] of texterPa(p)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${p.id} ${locale}`, async () => {
        const at = { name, beforeEarnedDescription: besk, afterEarnedDescription: besk };
        if (f) { await call('PATCH', `/v1/gameCenterAchievementLocalizations/${f.id}`, { data: { type: 'gameCenterAchievementLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations', attributes: { locale, ...at }, relationships: { gameCenterAchievement: rel('gameCenterAchievements', a.id) } } });
        return 'ny';
      });
    }
  }
}


if (cmd === 'koppla') {
  // Game Center på appversionen; nya topplistor och prestationer följer med versionen in till App Review
  if (!a1) throw new Error('ange versionen, t.ex. 1.1');
  const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[versionString]=${a1}&filter[platform]=IOS&limit=5`)).data[0];
  if (!v) throw new Error(`ingen appversion ${a1}`);
  let gv = null;
  try { gv = (await get(`/v1/appStoreVersions/${v.id}/gameCenterAppVersion`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!gv) {
    await steg(`Game Center på version ${a1}`, async () => {
      gv = (await call('POST', '/v1/gameCenterAppVersions', { data: { type: 'gameCenterAppVersions', relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } })).data;
      return gv.id;
    });
  } else console.log(`✓ Game Center finns redan på version ${a1} (${gv.id})`);
  const d = await detalj();
  for (const [typ, lista, relTyp] of [['gameCenterLeaderboards', TOPPLISTOR, 'gameCenterLeaderboard'], ['gameCenterAchievements', PRESTATIONER, 'gameCenterAchievement']]) {
    const finns = await alla(`/v1/gameCenterDetails/${d.id}/${typ}?limit=200`);
    const slapptyp = relTyp + 'Releases';
    const slappta = new Set();
    try { for (const r of await alla(`/v1/gameCenterDetails/${d.id}/${typ === 'gameCenterLeaderboards' ? 'leaderboardReleases' : 'achievementReleases'}?limit=200&include=${relTyp}`)) slappta.add(r.relationships?.[relTyp]?.data?.id); } catch { /* inga än */ }
    for (const x of lista) {
      const o = finns.find((f) => f.attributes.vendorIdentifier === x.id);
      if (!o) { console.log(`✗ ${x.id} finns inte – kör skapa`); process.exitCode = 1; continue; }
      if (slappta.has(o.id)) { console.log(`✓ ${x.id} redan med`); continue; }
      await steg(`${x.id} med i inskicket`, async () => {
        await call('POST', `/v1/${slapptyp}`, { data: { type: slapptyp, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id), [relTyp]: rel(typ, o.id) } } });
        return 'ok';
      });
    }
  }
}

if (!['forutsattning', 'profil', 'lage', 'skapa', 'koppla'].includes(cmd)) {
  console.log('kommandon: forutsattning | profil [--om] | lage | skapa | koppla <version>');
  process.exitCode = 1;
}
