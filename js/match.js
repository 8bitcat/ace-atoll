// Matchmotorn: bollfysik, svepslag med tajming, AI-rivalerna, serven, specialslagen och poängen.
// Spelaren står på z > 0 (närmast kameran), rivalen på z < 0. Nätet ligger vid z = 0. Enheter ≈ meter, sekunder.
import * as THREE from 'three';
import { COURT, scene, camera, setBall, setTrail, burst, flash, cheer, buildIsland, ballStyle, shake, applyShake, bolt, shock, patch, clearPatches, setDecoys } from './world.js';
import { makeFigure, animCritter, mat, addGoldEdge } from './models.js';
import { Bit, VM, cyl } from './poly.js';
import { setWeather } from './world.js';
import { ISLANDS, RACKETS, SPECIALS, ULTRAS } from './data.js';
import { sfx } from './audio.js';

const { L, W, SL, NET } = COURT;
const G = 13, R = 0.11;
const SURF = { grass: { e: 0.62, f: 0.8 }, clay: { e: 0.74, f: 0.68 }, hard: { e: 0.68, f: 0.76 }, cloud: { e: 0.8, f: 0.82 }, ice: { e: 0.56, f: 0.95 } };   // is: låg studs, bollen glider och behåller farten
export const MAXP = 3;   // mätaren: tre laddningar. Ett specialslag kostar 1, ett superslag (ULTRA) alla 3.
const fxOf = (sp, ul) => (ul ? ULTRAS[ul] : sp ? SPECIALS[sp] : null);

export const M = { on: false };
let opts = null, ring = null, ringMat = null, aimLine = null, target = null;
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;

// ---------- start ----------
// o: { rival (data), racket (data), ups, char (CHARS-post), skin, mode: 'career'|'quick'|'challenge'|'cup'|'master', tutorial, seed, island,
//      edge (guldkant), perks: { cheer, trail (färg), col } (hjältenivåer), on(ev, data) }
export function startMatch(o) {
  opts = o;
  const isl = o.island ?? o.rival?.island ?? 0;
  buildIsland(isl);
  cleanup();
  const r = rnd(o.seed || (Date.now() & 0xffffff));
  // vädret (rapporten 19 dec, s6): vind på Stormtoppen (byter för varje poäng), regn på Korallrevet i varannan match
  // som gör studsen lägre. Inte i guiden eller dagens utmaning.
  const calm = o.tutorial || o.mode === 'challenge' || o.mode === 'drill';
  const wx = { wind: !calm && isl === 3, rain: !calm && isl === 2 && r() < 0.5 };
  const s0 = SURF[ISLANDS[isl].surface], surf = wx.rain ? { e: s0.e * 0.8, f: s0.f * 0.96 } : s0;
  const ch = o.char || {};
  const ctl = (o.racket.ctl || 1) + (o.ups.control || 0) * 0.5 + ((ch.ctl || 3) - 3) * 0.6;      // ~0,3–11
  const pow = (o.racket.pow || 1) + (o.ups.power || 0) * 0.5 + ((ch.pow || 3) - 3) * 0.6;
  Object.assign(M, {
    on: true, wx, wind: 0, mode: o.mode, tut: !!o.tutorial, r, surf, t: 0, pause: false,
    score: [0, 0], to: o.mode === 'challenge' || o.mode === 'drill' ? 99 : (o.rival?.to || 5), server: 0, serveSide: 1, faults: 0,
    state: 'pre', stateT: 0, hits: 0, rallyHits: 0, lastHitter: -1, bounces: 0, netHit: false, serveBall: false,
    ball: { p: new THREE.Vector3(0, 1, L), v: new THREE.Vector3(), g: G, ax: 0, flip: 0, e: surf.e, f: surf.f, live: false, special: null, born: 0 },
    pred: null, power: [0, 0], armed: null, ctl, pow, fx: null, fxKey: null, cine: null, camArc: null, finale: null, mp: false, hs: 0, decoys: [], ultraKey: ch.ultra || 'inferno',
    stats: { perfect: 0, aces: 0, specials: 0, ultras: 0, counters: 0, drops: 0, lobs: 0, points: 0, longest: 0, oppErrors: 0 },
    players: [], swipe: null, queued: null, hint: '', chal: o.mode === 'challenge' ? { balls: 0, max: 20, score: 0, targets: [], seed: o.seed }
      : o.mode === 'drill' ? { balls: 0, max: o.drill === 'serve' ? 10 : 8, score: 0, targets: [], seed: o.seed || 1, drill: o.drill } : null,
  });
  // figurerna
  const me = makeFigure(ch.hero || ch.sp ? ch : { hero: 'kai' }, o.racket, o.skin || 0);
  me.rotation.y = Math.PI; me.scale.setScalar(ch.sp ? 1.45 : 1.3); scene.add(me);   // större figurer syns bättre på telefonen
  if (o.edge) addGoldEdge(me);                                                        // Mästarseriens guldkant
  const rivDef = o.mode === 'challenge' ? { sp: 'turtle' } : o.mode === 'drill' ? { sp: 'otter', gear: ['cap'], gc: 0xff5a4a } : o.rival;
  const rivRacket = o.rival?.racketDef || { col: o.rival?.tint || o.rival?.gc || 0x888888, str: 0xffffff };
  const op = makeFigure(rivDef, rivRacket, o.rival?.skin || 0);       // vänmatchen: vännens hjälte med design och racket
  op.scale.setScalar(o.rival?.boss ? 1.8 : o.rival?.hero ? 1.35 : 1.45); scene.add(op);
  const mk = (obj, side) => ({ obj, side, x: 0, z: side * (L + 0.6), tx: 0, tz: side * (L + 0.6), speed: 5, stun: 0, slow: 1, slowR: 1, swing: -1, swingSide: 1, cheer: 0, sad: 0, moved: 0, react: 0 });
  M.players = [mk(me, 1), mk(op, -1)];
  M.hero = M.players[0]; M.players[1].bot = true; M.players[1].def = o.rival; M.players[1].name = o.rival?.name;
  // dubbel (rapporten 19 dec, s8): två figurer per lag. Den som har bollen på sin halva (lane) tar den.
  // M.players[lag] är den som är aktiv just nu, M.bench[lag] den andra. Partnern styrs som rivalerna och har eget ULTRA.
  M.dbl = o.mode === 'double' && !!o.mate && !!o.rival2; M.bench = [];
  if (M.dbl) {
    const mt = makeFigure(o.mate.char, o.mate.racket, o.mate.skin || 0); mt.rotation.y = Math.PI; mt.scale.setScalar(o.mate.char.sp ? 1.45 : 1.3); scene.add(mt);
    const r2 = makeFigure(o.rival2, { col: o.rival2.tint || o.rival2.gc || 0x888888, str: 0xffffff }); r2.scale.setScalar(1.45); scene.add(r2);
    const pm = mk(mt, 1), pr = mk(r2, -1);
    Object.assign(pm, { bot: true, def: o.mate.def, meter: 0, name: o.mate.name, lane: -1 });
    Object.assign(pr, { bot: true, def: o.rival2, name: o.rival2.name, lane: -1 });
    pm.speed = 5.6 + o.mate.def.spd * 4.2; pr.speed = 5.6 + o.rival2.spd * 4.2;
    M.players[0].lane = 1; M.players[1].lane = 1;
    M.bench = [pm, pr]; M.teams = [[M.players[0], pm], [M.players[1], pr]];
    for (const P of [...M.players, ...M.bench]) { P.x = P.tx = P.lane * W * 0.55; }
  }
  M.players[0].speed = 6.6 + (o.ups.speed || 0) * 0.3 + ((ch.spd || 3) - 3) * 0.45;
  if (o.rival) M.players[1].speed = 5.6 + o.rival.spd * 4.2;
  if (M.tut) M.players[1].speed = 4.2;
  if (M.chal && !M.chal.drill) { M.players[1].z = -L - 0.6; M.players[1].x = 0; makeTargets(); }
  // träningsplanen (s7): tränaren står vid nätet (lobb) eller långt bak (stoppboll); serven tar emot som vanligt
  if (M.chal?.drill) { const op = M.players[1]; op.x = op.tx = 0; op.z = op.tz = M.chal.drill === 'lob' ? -2.4 : -L - 1.6; drillZone(); }
  // tajmingringen på marken
  ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false });
  ring = new THREE.Mesh(taktGeo(), ringMat); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  target = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); target.rotation.x = -Math.PI / 2; target.visible = false; scene.add(target);
  setState('pre');
  emit('score');
  setWeather({ rain: wx.rain, wind: wx.wind ? 0 : null });
  if (wx.rain || wx.wind) emit('weather', { rain: wx.rain, wind: wx.wind });
}
function cleanup() {
  setWeather({});
  for (const p of [...(M.players || []), ...(M.bench || [])]) scene.remove(p.obj);
  if (ring) scene.remove(ring);
  if (target) scene.remove(target);
  for (const t of M.chal?.targets || []) scene.remove(t.mesh);
  clearFx();
}
// specialslagets effekter tas bort när poängen är slut
function clearFx() { setTrail(false); ballStyle(null); clearPatches(); M.decoys = []; setDecoys([]); M.fx = null; M.fxKey = null; for (const P of [...(M.players || []), ...(M.bench || [])]) { P.slowR = 1; } }
// tajmingringen: slipad ring med fyra pilar in mot bollen och mörk kant, så att den syns på alla öarnas banor
function taktGeo() {
  const V = [], C = [], n = 24, P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const f = (a, b, c, k, z = 0) => { V.push(...a, z, ...b, z, ...c, z); for (let i = 0; i < 3; i++) C.push(k, k, k); };
  const band = (r0, r1, k0, k1, z) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, k = i % 2 ? k0 : k1; f(P(a, r0), P(a, r1), P(b, r1), k, z); f(P(a, r0), P(b, r1), P(b, r0), k, z); } };
  band(0.78, 1.07, 0.12, 0.12, 0); band(0.84, 1.01, 1, 0.82, 0.01);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; f(P(a, 0.5), P(a + 0.24, 0.88), P(a - 0.24, 0.88), 0.12, 0); f(P(a, 0.58), P(a + 0.16, 0.86), P(a, 0.86), 1, 0.01); f(P(a, 0.58), P(a, 0.86), P(a - 0.16, 0.86), 0.78, 0.01); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
export function endMatch() { cleanup(); M.on = false; setBall(new THREE.Vector3(), false); }
const emit = (ev, d) => { try { opts?.on?.(ev, d || {}); } catch (e) { console.warn(e); } };

function setState(s) { M.state = s; M.stateT = 0; }

// ---------- dagens utmaning: måltavlor ----------
function makeTargets() {
  const r = rnd(M.chal.seed + M.chal.balls * 97);
  for (const t of M.chal.targets) scene.remove(t.mesh);
  M.chal.targets = [];
  for (let k = 0; k < 3; k++) {
    const x = (r() * 2 - 1) * (W - 1), z = -(2.5 + r() * (L - 3.5)), big = k === 0;
    const rr = big ? 1.3 : 0.9;
// tavlan: röda och vita slipade ringar med guldmitt, lite upphöjd
    const b = new Bit(); [[1, 0xf0503f], [0.76, 0xfff8ec], [0.52, 0xf0503f], [0.27, 0xffc83d]].forEach(([q, c], i) => b.add(cyl(rr * q, rr * q * 1.03, 0.05 + i * 0.03, 14), c, { p: [0, 0.03 + i * 0.015, 0], vary: 0.09 }));
    const g = b.build(VM); g.children.forEach((m) => { m.castShadow = false; }); g.position.set(x, 0, z); scene.add(g);
    M.chal.targets.push({ x, z, r: rr, mesh: g });
  }
}

// ---------- träningsplanen (rapporten 19 dec, s7): målzonen som lyser på banan ----------
// serve: rätt serveruta · lob: bakre zonen bakom tränaren · drop: zonen närmast nätet
const DROP_Z = 3.2, LOB_Z = L - 4.2;
function drillZone() {
  for (const t of M.chal.targets) scene.remove(t.mesh);
  M.chal.targets = [];
  const d = M.chal.drill;
  let x0 = -W, x1 = W, z0, z1;
  if (d === 'serve') { const bx = -M.serveSide; x0 = bx > 0 ? 0 : -W; x1 = bx > 0 ? W : 0; z0 = -SL; z1 = -0.05; }
  else if (d === 'lob') { z0 = -L; z1 = -LOB_Z; }
  else { z0 = -DROP_Z; z1 = -0.3; }
  const w = x1 - x0, h = z1 - z0, g = new THREE.Group();
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.32, depthWrite: false }));
  fill.rotation.x = -Math.PI / 2; fill.position.y = 0.05; g.add(fill);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), new THREE.LineBasicMaterial({ color: 0xffe58a }));
  edge.rotation.x = -Math.PI / 2; edge.position.y = 0.07; g.add(edge);
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); scene.add(g);
  M.chal.targets.push({ mesh: g, x0, x1, z0, z1 });
}
function drillNext() {
  if (M.chal.drill === 'serve') { M.chal.balls++; beginServe(); drillZone(); emit('chal'); }
  else feed();
}
// bollens första studs efter spelarens slag: träff = i zonen, utan nät, med rätt slag
function drillScore() {
  const b = M.ball, z = M.chal.targets[0], d = M.chal.drill;
  const inZone = !!z && !M.netHit && b.p.x >= z.x0 - 0.06 && b.p.x <= z.x1 + 0.06 && b.p.z >= z.z0 - 0.06 && b.p.z <= z.z1 + 0.06;
  const rightType = d === 'serve' || M.chal.lastType === d;
  const ok = inZone && rightType;
  if (ok) { M.chal.score++; burst(b.p, 0xffd040, 16, 3); sfx('target_bull'); cheer(0.6); }
  emit('chalhit', { pts: ok ? 1 : 0, drill: d, why: inZone && !rightType ? 'type' : '' });
  M.ball.live = false; setState('point'); M.stateT = 0.6;
}

// ---------- slaget: hastighet mot en punkt ----------
function shotVel(from, tx, tz, T, g) {
  const v = new THREE.Vector3((tx - from.x) / T, 0, (tz - from.z) / T);
  v.y = (R - from.y + 0.5 * g * T * T) / T;
  return v;
}
// höj bågen tills bollen går över nätet med marginal
let lastT = 1;
function safeShot(from, tx, tz, T, g, clear = 0.25) {
  let v;
  for (let k = 0; k < 12; k++) {
    v = shotVel(from, tx, tz, T, g); lastT = T;
    if (Math.sign(from.z) === Math.sign(tz) || Math.abs(v.z) < 0.01) return v;
    const tn = -from.z / v.z;
    const yn = from.y + v.y * tn - 0.5 * g * tn * tn;
    if (yn > NET + clear) return v;
    T *= 1.1;
  }
  return v;
}
// simulera bollens bana framåt → { bounce (första studsen), contact (där mottagaren slår), ok }
// Kontaktpunkten väljs efter studsen där mottagaren hinner fram (P: figuren, delay: reaktionstid), helst på väg ner
// under 1,2 m, men gärna tidigare (på uppåtväg) om det är enda sättet att hinna.
function predict(b, receiverSide, P = null, delay = 0) {
  const p = b.p.clone(), v = b.v.clone();
  let g = b.g, ax = b.ax, e = b.e, f = b.f, t = 0, bounce = null, contact = null, net = false, best = null, bestD = 1e9, ideal = null;
  const dt = 1 / 120;
  const need = (pt, tt) => { if (!P) return -1; const d = Math.hypot(pt.x - 0.5 * receiverSide - P.x, pt.z + receiverSide * 0.15 - P.z); return Math.max(0, d - 0.9) / (P.speed * P.slow * P.slowR) + delay - tt; };
  for (let k = 0; k < 900; k++) {
    t += dt;
    v.x += (ax * axSign(b.flips, t) + (p.y > R ? M.wind : 0)) * dt; v.y -= g * dt;   // vinden flyttar bollen i luften
    const pz = p.z;
    p.addScaledVector(v, dt);
    if (!net && Math.sign(pz) !== Math.sign(p.z) && p.y < NET) { net = true; v.z *= -0.15; v.x *= 0.3; }
    if (p.y <= R && v.y < 0) {
      p.y = R;
      if (!bounce) { bounce = { p: p.clone(), t }; v.y = -v.y * e; v.x *= f; v.z *= f; if (b.skid) { v.y *= 0.5; v.x /= f * 1.05; v.z /= f * 1.05; } }
      else break;
    }
    if (bounce && Math.sign(p.z) === receiverSide && Math.abs(p.z) < L + 7.5) {
      const okH = (v.y < 0 && p.y <= 1.25) || (p.y >= 0.45 && p.y <= 1.8);
      if (okH) {
        const n = need(p, t);
        if (v.y < 0 && p.y <= 1.25 && n <= 0) { ideal = { p: p.clone(), t }; break; }
        if (n <= 0 && !contact) contact = { p: p.clone(), t };
        if (n < bestD) { bestD = n; best = { p: p.clone(), t }; }
      }
    }
    if (Math.abs(p.z) > L + 9) break;
  }
  contact = ideal || contact || best;
  const okBounce = bounce && Math.sign(bounce.p.z) === receiverSide && Math.abs(bounce.p.x) <= W + 0.06 && Math.abs(bounce.p.z) <= L + 0.06 && !net;
  return { bounce, contact: okBounce ? contact : null, ok: okBounce, net };
}

// sidoskruvens tecken vid tiden t: byter tecken vid varje tid i flips
function axSign(flips, t) { let s = 1; if (flips) for (const f of flips) if (t > f) s = -s; return s; }
// hur långt sidoskruven flyttar bollen under T sekunder (för att justera så att bollen ändå landar på målet)
function axDrift(ax, flips, T) { let v = 0, x = 0; const dt = 1 / 240; for (let t = 0; t < T; t += dt) { v += ax * axSign(flips, t) * dt; x += v * dt; } return x; }

// ---------- slå bollen ----------
// who 0 = spelaren, 1 = rivalen. shot: { type: drive|lob|drop|smash, tx (-1..1), power (0–1), quality, special, ultra, counter }
function strike(who, shot) {
  const b = M.ball, P = M.players[who], s = P.side, isMe = who === 0 && !P.bot;   // partnern i dubbel är who 0 men inte spelaren
  const from = b.p.clone();
  const pw = isMe ? M.pow : 1 + ((P.def || opts.rival)?.pow || 0.3) * 6;
  let err = 0, speedMul = 1;
  const q = shot.quality;
  if (q === 'perfect') { err = 0.05; speedMul = 1.12; }
  else if (q === 'good') err = 0.35;
  else if (q === 'weak') { err = 0.9; speedMul = 0.75; }
  if (isMe) err *= 1 - Math.min(0.45, M.ctl * 0.045);
  else err = shot.err ?? err;
  let type = shot.type;
  if (type === 'drive' && from.y > 1.55 && shot.power > 0.3) type = 'smash';
  const sp = shot.special || null, ul = shot.ultra || null, D = fxOf(sp, ul);
  if (D && type === 'drop') type = 'drive';     // ett specialslag blir aldrig en stoppboll
  if (isMe && M.chal) M.chal.lastType = type;   // träningsplanen: vilket slag det var
  let tx = clamp(shot.tx, -1.15, 1.15) * (W - 0.45);
  let depth, T, g = G;
  if (type === 'lob') { depth = L - 1.0 - (1 - shot.power) * 1.5; T = 1.25 + 0.15 * (1 - shot.power); g = G * 0.9; }
  else if (type === 'drop') { depth = 1.6 + M.r() * 1.3; T = 0.8; g = G * 1.1; }
  else {
    depth = L - 1.3 - (1 - shot.power) * 2.6;
    const hs = (17 + shot.power * 10 + pw * 1.3) * speedMul * (type === 'smash' ? 1.3 : 1);
    T = Math.hypot(tx - from.x, -s * depth - from.z) / hs; g = G * 1.45;
  }
  // specialslag och superslag (data i SPECIALS/ULTRAS)
  b.ax = 0; b.flips = null; b.special = sp || ul; b.skid = !!D?.skid; b.phantom = null; b.e = M.surf.e; b.f = M.surf.f;
  if (D) {
    if (D.meteor) { depth = L - 2.2; T = 1.45; g = G * 3.4; }
    else if (D.corner) { depth = L - 0.7; tx = (tx >= 0 ? 1 : -1) * (W - 0.5); if (D.T) T = D.T; else if (D.speed) T /= D.speed; g = G * (D.g || 1.3); }
    else {
      if (type === 'lob') { T = 1.0; g = G * 1.1; }
      if (D.speed) T /= D.speed;
      if (D.g && type !== 'lob') g = G * D.g;
      if (D.deep) depth = L - 2; else depth = Math.min(depth, L - 1.2);
    }
  }
  // felet: lite slump runt målet, mer vid dålig tajming
  tx += gauss(M.r) * err * 1.2;
  depth += gauss(M.r) * err * 1.1;
  if (q === 'weak' && M.r() < 0.35) depth += isMe ? 1.2 : 1.4;   // en svag träff går ofta lång
  const tz = -s * depth;
  b.g = g;
  b.v.copy(safeShot(from, tx, tz, T, g, D ? 0.1 : 0.22 + (q === 'weak' ? -0.25 : 0)));
  const Tu = lastT;
  if (D?.curve || D?.zig) {
    if (D.zig) { b.ax = (M.r() < 0.5 ? -1 : 1) * 16; b.flips = Array.from({ length: D.zig }, (_, i) => Tu * (i + 1) / (D.zig + 1)); }
    else { b.ax = (tx > from.x ? -1 : 1) * D.curve; b.flips = [Tu * 0.5]; }
    b.v.x -= axDrift(b.ax, b.flips, Tu) / Tu;
  }
  if (D?.phantom) b.phantom = [D.phantom[0] * Tu, D.phantom[1] * Tu];
  if (q === 'weak' && M.r() < 0.18) b.v.y *= 0.6;   // ibland i nätet
  if (shot.ue === 'net') { b.v.y *= 0.45; b.v.z *= 0.85; }
  if (shot.ue === 'long') b.v.multiplyScalar(1.22);
  if (shot.ue === 'wide') b.v.x += (b.v.x >= 0 ? 1 : -1) * 3.2;
  M.lastHitter = who; M.bounces = 0; M.netHit = false; M.hits++; M.rallyHits++;
  b.live = true; b.born = M.t;
  P.swing = 0; P.swingSide = Math.sign(from.x - P.x) || 1; P.over = false;
  P.reach = clamp((Math.hypot(from.x - P.x, from.z - P.z) - 0.75) / 0.9, 0, 1);   // sträcker sig mot bollar långt bort (a10)
  // effekterna
  if (M.dbl) pickRec(1 - who, tx);                  // dubbel: den som har bollens halva tar emot
  const rec = M.players[1 - who];
  clearPatches(); M.decoys = []; setDecoys([]);
  M.fx = D; M.fxKey = sp || ul;
  const myTrail = isMe && !D && opts.perks?.trail;   // hjältenivå 5: eget färgat bollspår
  setTrail(!!D || type === 'smash' || !!myTrail, D ? D.col : myTrail || 0xffffff, !D && !!myTrail);
  ballStyle(D ? D.fx : null, D ? D.col : 0xffffff);
  if (D) {
    burst(from, D.col, ul ? 34 : 18, ul ? 6 : 4, ul ? 0.12 : 0.09);
    shock(from, D.col, ul ? 5 : 3);
    shake(ul ? 0.9 : 0.4);
    if (D.fx === 'bolt') { flash(); bolt(from, D.col); }
    if (D.ice) patch(rec.side, 'ice', D.col);
    if (D.ink) patch(rec.side, 'ink', 0x2a0a3a);
    if (D.decoys) makeDecoys(from, D.decoys, T, g, s);
    M.hs = ul ? 0 : 0.08;
    if (ul) { M.cine = { t: 0, dur: 1.0, who }; M.stats.ultras += isMe ? 1 : 0; }
  } else if (type === 'smash') { shake(0.25); M.hs = 0.05; }
  else if (q === 'perfect') M.hs = 0.04;
  sfx(ul ? 'ultra' : D ? 'special_' + sp : type === 'smash' ? 'smash' : q === 'perfect' ? 'hit_perfect' : type === 'drop' || type === 'lob' ? 'hit_soft' : 'hit');
  if (shot.counter) sfx('counter');
  if (q === 'perfect') burst(from, 0xffffff, 10, 3, 0.07);
  // mottagaren planerar (reaktion, fart och stopp efter effekten)
  let delay = who === 0 ? (0.16 - ((rec.def || opts.rival)?.smart || 0) * 0.08) : 0;
  if (D) delay += (D.delay || 0) + (D.quake || 0) * 0.6 + (who === 0 && (D.decoys || D.phantom) ? 0.15 : 0);
  rec.react = M.t + delay;
  rec.slow = D?.slow || 1;
  rec.stun = D?.stun || 0;
  if (D?.ice) rec.slowR = 0.6;
  M.pred = predict(b, rec.side, rec, delay + rec.stun);
  // mätaren
  if (isMe) {
    gain(0, q === 'perfect' ? 0.55 : q === 'good' ? 0.34 : 0.15);
    if (q === 'perfect') { M.stats.perfect++; emit('perfect'); }
    if (sp) M.stats.specials++;
    if (shot.counter) M.stats.counters++;
    if (type === 'drop') M.stats.drops++;
    if (type === 'lob') M.stats.lobs++;
    emit('shot', { q, type, sp, ul, counter: !!shot.counter });
  } else if (who === 0) {
    // partnerns egen mätare: tre laddningar, ULTRA när den är full
    P.meter = ul ? 0 : Math.min(MAXP, (P.meter || 0) + (q === 'perfect' ? 0.75 : 0.5));
    emit('mpower', { v: P.meter });
    if (D && !ul) emit('mateSpecial', { sp, name: P.name });
  } else {
    const rv = P.def || opts.rival;
    if (rv?.special && !M.tut) gain(1, rv.boss || rv.master ? 0.32 : 0.24);
    if (D) emit('oppSpecial', { sp, ul, counter: !!shot.counter, name: P.name });
  }
  if (D && who === 1) gain(0, 0.25);    // ett specialslag mot dig laddar din mätare
  if (ul) emit('ultra', { who, ul, col: D.col, name: P.name, mate: who === 0 && !isMe });
  else if (D) emit('fx', { col: D.col, who });
  if (M.rallyHits >= 4) emit('rally', { n: M.rallyHits });
  return true;
}

function gain(who, n) { M.power[who] = Math.min(MAXP, M.power[who] + n); if (who === 0) emit('power'); }
// låtsasbollar: flyger mot andra hörn och försvinner innan de landar
function makeDecoys(from, n, T, g, s) {
  for (let i = 0; i < n; i++) {
    const tx = ((i % 2 ? 1 : -1) * (0.45 + 0.5 * M.r())) * (W - 0.5), tz = -s * (L - 1.5 - M.r() * 4);
    const v = safeShot(from, tx, tz, T * (0.95 + M.r() * 0.15), g, 0.1);
    M.decoys.push({ p: from.clone(), v, g, until: lastT * 0.8, born: M.t });
  }
}
function stepDecoys(dt) {
  if (!M.decoys.length) return;
  const alive = [];
  for (const d of M.decoys) {
    if (M.t - d.born > d.until) { burst(d.p, M.fx?.col || 0xffffff, 8, 2, 0.07); continue; }
    d.v.y -= d.g * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < R) { d.p.y = R; d.v.y = Math.abs(d.v.y) * 0.6; }
    alive.push(d);
  }
  M.decoys = alive;
  setDecoys(alive.map((d) => d.p), M.fx?.col || 0xffffff);
}

// ---------- serven ----------
function beginServe() {
  if (M.dbl) {
    // spelaren servar alltid för sitt lag; rivalerna turas om (två poäng var)
    setActive(0, M.server === 0 ? M.hero : M.players[0]);
    if (M.server === 1) setActive(1, M.teams[1][Math.floor((M.score[0] + M.score[1]) / 4) % 2]);
  }
  const srv = M.players[M.server], b = M.ball;
  M.serveSide = ((M.chal ? M.chal.balls + 1 : M.score[0] + M.score[1]) % 2 === 0) ? 1 : -1;
  srv.x = srv.side * M.serveSide * 1.0; srv.z = srv.side * (L + 0.5); srv.tx = srv.x; srv.tz = srv.z;
  if (M.dbl) {
    pickRec(1 - M.server, -M.serveSide * srv.side);   // den som står på serverutans sida tar emot
    for (const P of M.bench) { P.x = P.tx = P.lane * W * 0.55; P.z = P.tz = P.side * (L + 0.4); }
    const sp = M.bench[M.server]; sp.x = sp.tx = -srv.x * 0.2 + sp.lane * W * 0.5; sp.z = sp.tz = sp.side * 3.2;   // serverns partner vid nätet
  }
  const rec = M.players[1 - M.server];
  rec.x = rec.tx = -srv.x * 1.6; rec.z = rec.tz = rec.side * (L + 0.8);
  b.p.set(srv.x - 0.35 * srv.side, 1.0, srv.z - srv.side * 0.3); b.v.set(0, 0, 0); b.live = false; b.special = null; b.ax = 0; b.flips = null; b.skid = false; b.phantom = null;
  M.tossT = -1; M.rallyHits = 0; M.serveBall = true; M.queued = null; M.swipe = null;
  clearFx();
  if (M.wx?.wind) { M.wind = (M.r() < 0.5 ? -1 : 1) * (0.5 + M.r() * 0.8); setWeather({ wind: M.wind }); emit('wind', { w: M.wind }); }
  setState('serve');
  // matchboll: en av dem är en poäng från vinsten (rapporten 19 dec, a11)
  M.mp = !M.chal && !M.tut && M.faults === 0 && (M.score[0] === M.to - 1 || M.score[1] === M.to - 1);
  if (M.mp) emit('matchpoint', { me: M.score[0] === M.to - 1 });
  emit('serve', { me: M.server === 0, second: M.faults > 0 });
}
function toss() { const b = M.ball; b.v.set(0, 6, 0); b.g = G; M.tossT = M.t; b.live = false; sfx('toss'); }
// serven till rutan diagonalt
function serve(who, aim, power, quality) {
  const b = M.ball, P = M.players[who], s = P.side;
  const boxX = -M.serveSide * s;   // diagonalt
  let tx = boxX * (W / 2) + clamp(aim, -1, 1) * (W / 2 - 0.45);
  let tz = -s * (SL - 0.9 - (1 - power) * 1.6);
  const rv = P.def || opts.rival;
  const pw = who === 0 ? M.pow : 1 + (rv?.pow || 0.3) * 6;
  let err = quality === 'perfect' ? 0.08 : quality === 'good' ? 0.4 : 1.0;
  if (who === 0) err *= 1 - Math.min(0.45, M.ctl * 0.045);
  else err = (1 - (rv?.acc || 0.5)) * 0.9;
  if (M.tut && who === 1) { err = 0; tx = boxX * W / 2; power = 0.1; }
  tx += gauss(M.r) * err; tz += gauss(M.r) * err * 0.8;
  const hs = (19 + power * 10 + pw * 1.4) * (quality === 'perfect' ? 1.12 : quality === 'weak' ? 0.8 : 1);
  const from = b.p.clone();
  const T = Math.hypot(tx - from.x, tz - from.z) / hs;
  b.g = G * 1.35; b.ax = 0; b.flips = null; b.special = null; b.skid = false; b.phantom = null; b.e = M.surf.e; b.f = M.surf.f;
  b.v.copy(safeShot(from, tx, tz, T, b.g, quality === 'weak' ? -0.1 : 0.12));
  M.lastHitter = who; M.bounces = 0; M.netHit = false; b.live = true; b.born = M.t; M.rallyHits = 1;
  P.swing = 0; P.swingSide = 1; P.over = true; P.reach = 0;   // serven slås ovanifrån (a6)
  sfx(quality === 'perfect' ? 'serve_perfect' : 'serve');
  const rec = M.players[1 - who], dl = who === 0 ? 0.2 : 0;   // dubbel: mottagaren valdes i beginServe
  if (quality === 'perfect') { M.hs = 0.05; shake(0.2); }
  rec.react = M.t + dl;
  M.pred = predict(b, rec.side, rec, dl);
  setState('rally');
  if (who === 0) emit('shot', { q: quality, type: 'serve' });
}

// ---------- dubbel: vem i laget är aktiv ----------
function setActive(k, P) { if (!M.dbl || !P || M.players[k] === P) return; M.bench[k] = M.players[k]; M.players[k] = P; }
// bollen landar vid x: den i laget vars halva (lane) det är tar emot
function pickRec(k, x) { if (!M.dbl) return; const want = x >= 0 ? 1 : -1; setActive(k, M.teams[k].find((P) => P.lane === want)); }
// den som inte har bollen går tillbaka till sin halva
function moveBench(P, dt) {
  if (M.state === 'serve' || M.state === 'pre' || M.state === 'faultwait') { P.runV = 0; return; }
  const tx = P.lane * W * 0.55, tz = P.side * (Math.abs(P.z) < 4 ? 3.2 : L + 0.4);
  const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), sp = P.speed * 0.8, step = Math.min(d, sp * dt);
  if (d > 0.01) { P.x += dx / d * step; P.z += dz / d * step; }
  P.runV = d > 0.05 ? sp : 0; P.vx = d > 0.05 ? dx / d * sp : 0;
}

// ---------- poängen ----------
function point(winner, why) {
  if (M.state === 'point' || M.state === 'over') return;
  if (M.chal) { M.ball.live = false; emit('chalhit', { pts: 0 }); setState('point'); M.stateT = 0.5; return; }
  M.ball.live = false; M.decoys = []; setDecoys([]);
  M.score[winner]++;
  M.stats.longest = Math.max(M.stats.longest, M.rallyHits);
  if (winner === 0) { M.stats.points++; if (why === 'ace') M.stats.aces++; if (why === 'out' || why === 'net') M.stats.oppErrors++; }
  M.players[winner].cheer = 1.2; M.players[1 - winner].sad = 1.2;
  if (M.dbl) { M.bench[winner].cheer = 1.2; M.bench[1 - winner].sad = 1.2; }
  if (winner === 0 && opts.perks?.cheer) {                 // hjältenivå 3: jubel med snurrhopp och gnistor i hjältens färg
    const P = M.hero; P.flair = 1;
    burst(tmp2.set(P.x, 2.2, P.z), opts.perks.col || 0xffd040, 22, 4, 0.1); sfx('star');
  }
  cheer(winner === 0 ? 1 : 0.4);
  sfx(winner === 0 ? 'point_win' : 'point_lose');
  setState('point');
  M.faults = 0; M.armedUsed = false;
  gain(1 - winner, 0.4); gain(winner, 0.15);     // den som tappar poängen laddar mest (comeback)
  shake(0.3);
  emit('point', { winner, why, rally: M.rallyHits });
  emit('score');
  if (M.score[winner] >= M.to && M.mode !== 'challenge') { M.winner = winner; M.overPending = true; }
}

// ---------- inmatning: svep ----------
export function inputStart(x, y) { if (!M.on || M.pause) return; M.swipe = { x0: x, y0: y, x, y, t0: performance.now() }; }
export function inputMove(x, y) { if (M.swipe) { M.swipe.x = x; M.swipe.y = y; } }
export function inputEnd(x, y) {
  const sw = M.swipe; M.swipe = null;
  if (!sw || !M.on || M.pause) return;
  const H = window.innerHeight, dx = x - sw.x0, dy = y - sw.y0, dur = Math.max(30, performance.now() - sw.t0);
  const up = -dy / H, len = Math.hypot(dx, dy) / H;
  const tap = len < 0.035;
  const aim = tap ? 0 : clamp(dx / Math.max(H * 0.06, -dy) / 1.1, -1.2, 1.2);
  const speed = len / (dur / 1000);
  let type = 'drive';
  if (!tap && up > 0 && len < 0.1 && dur < 260) type = 'drop';
  else if (!tap && dur > 280 && len > 0.17) type = 'lob';
  const power = tap ? 0.35 : clamp((speed - 0.7) / 2.6, 0, 1);
  if (!tap && up < 0.02 && Math.abs(dx) < H * 0.1) return;   // svep neråt räknas inte
  swing({ aim, type, power });
}
function swing(s) {
  const me = M.players[0];
  if (me.bot && !(M.state === 'serve' && M.server === 0)) return;   // dubbel: partnern har bollen
  if (M.state === 'serve' && M.server === 0) {
    if (M.tossT < 0) { toss(); M.pendingServe = null; return; }
    const tt = M.t - M.tossT, apex = 6 / G;
    const d = Math.abs(tt - apex);
    const q = d < 0.09 + M.ctl * 0.004 ? 'perfect' : d < 0.22 ? 'good' : 'weak';
    serve(0, s.aim, s.power, q);
    return;
  }
  if (M.state !== 'rally' || M.lastHitter !== 1 || !M.ball.live) return;
  if (M.queued || me.swing >= 0) return;
  const c = M.pred?.contact;
  if (!c) { me.swing = 0; sfx('whiff'); return; }
  const dtc = (M.t - M.ball.born) - c.t;     // < 0 = före kontakten
  const inc = M.fx;
  const win = (inc?.win || 1) * (M.tut ? 1.5 : 1);
  const perf = (0.075 + M.ctl * 0.006) * win, good = (0.19 + M.ctl * 0.01) * win, weak = 0.42 * win;
  if (dtc < -weak - 0.25) { emit('early'); return; }     // alldeles för tidigt: inget händer, svep igen
  let q;
  const a = Math.abs(dtc);
  q = a <= perf ? 'perfect' : a <= good ? 'good' : 'weak';
  if (a > weak) q = 'weak';
  let special = null, ultra = null, counter = false;
  if (M.armed === 'ultra') { ultra = M.ultraKey; M.power[0] = 0; }
  else if (M.armed === 'sp') { special = opts.racket.special || 'blaze'; M.power[0] = Math.max(0, M.power[0] - 1); }
  else if (inc && q === 'perfect' && !M.tut) { special = opts.racket.special || 'blaze'; counter = true; emit('counter'); }   // kontra: perfekt träff på ett specialslag
  if (M.armed) { M.armed = null; emit('power'); }
  const shot = { type: s.type, tx: s.aim, power: s.power, quality: q, special, ultra, counter, timing: dtc };
  if (dtc < 0) { M.queued = shot; me.swing = 0; me.swingSide = Math.sign(c.p.x - me.x) || 1; }
  else tryHit(0, shot);
}
// slaget träffar om figuren är framme
function tryHit(who, shot) {
  const P = M.players[who], b = M.ball;
  const reach = (who === 0 ? 1.8 : 1.6) * (M.fx?.reach || 1) * (who === 0 && M.tut ? 1.5 : 1);
  const d = Math.hypot(P.x - b.p.x, P.z - b.p.z);
  if (d > reach + 0.3 || b.p.y > 2.9) { if (who === 0) { emit('far'); sfx('whiff'); } P.swing = 0; return false; }
  return strike(who, shot);
}
// knappen Special (kostar 1) och knappen ULTRA (kräver full mätare). Ett nytt tryck ångrar.
export function pressPower(kind = 'sp') {
  if (!M.on) return false;
  if (M.armed === kind) { M.armed = null; emit('power'); return true; }
  if (kind === 'ultra' ? M.power[0] < MAXP : M.power[0] < 1) return false;
  M.armed = kind; sfx(kind === 'ultra' ? 'ultra_ready' : 'power_ready'); emit('power'); emit('armed', { kind });
  return true;
}
export function setPause(p) { M.pause = p; }

// ---------- AI ----------
function aiShot(k = 1) {
  const P = M.players[k], rv = P.def || opts.rival, me = M.players[1 - k], b = M.ball;   // me = den som ska ta emot
  const r = M.r;
  if (M.mode === 'challenge') return null;
  let type = 'drive';
  const deep = Math.abs(me.z) > L - 0.5;
  if (r() < rv.drop * (deep ? 0.35 : 0.12)) type = 'drop';
  else if (r() < rv.lob * 0.25) type = 'lob';
  let tx = (r() * 2 - 1) * 0.8;
  if (r() < rv.smart) tx = -Math.sign(me.x || (r() - 0.5)) * (0.55 + r() * 0.45);
  const pressure = clamp(P.moved / 6, 0, 1) * 0.5 + clamp(b.v.length() / 30, 0, 1) * 0.4 + (b.special ? 0.6 : 0);
  let err = (1 - rv.acc) * 1.4 + pressure * (1.2 - rv.acc);
  let quality = 'good';
  if (r() < rv.acc * 0.35 && pressure < 0.4) quality = 'perfect';
  if (r() < pressure * 0.35) quality = 'weak';
  if (M.tut) { type = 'drive'; tx = (me.x / W) * 0.6 + (r() - 0.5) * 0.3; err = 0.15; quality = 'good'; }
  let special = null, ultra = null, counter = false;
  if (!M.tut) {
    const pw = k === 1 ? M.power[1] : P.meter || 0;                // partnern har egen mätare
    const use = (n) => { if (k === 1) M.power[1] = n; else P.meter = n; };
    if (rv.ultra && pw >= MAXP && r() < 0.7) { ultra = rv.ultra; use(0); err *= 0.4; }
    else if (k === 1 && rv.special && pw >= 1 && r() < 0.45) { special = rv.special; use(pw - 1); err *= 0.5; }   // partnern sparar till ULTRA
    else if (M.fx && rv.special && r() < rv.smart * 0.3) { special = rv.special; counter = true; err *= 0.6; }
  }
  const power = clamp(rv.pow * 0.8 + r() * 0.3, 0, 1) * (M.tut ? 0.2 : 1);
  // egna misstag: svagare rivaler och pressade lägen ger fler bollar i nätet eller ut
  const pUE = M.tut ? 0.16 : 0.05 + (1 - rv.acc) * 0.13 + pressure * (1 - rv.acc) * 0.35 + (M.rallyHits > 12 ? 0.05 : 0);
  const ue = !special && !ultra && r() < pUE ? ['net', 'long', 'wide'][Math.floor(r() * 3)] : null;
  return { type, tx, power, quality, err, special, ultra, counter, ue };
}

// ---------- varje bildruta ----------
export function tickMatch(rdt) {
  if (!M.on || M.pause) return;
  rdt = Math.min(rdt, 1 / 30);
  // träffstopp (hit-stop) och superslagets slowmotion
  let ts = 1;
  if (M.hs > 0) { M.hs -= rdt; ts = 0; }
  else if (M.cine) { M.cine.t += rdt; ts = M.cine.t < 0.75 ? 0.12 : 0.5; if (M.cine.t > M.cine.dur) { if (M.cine.who === 1) M.camArc = { t: 0, from: camera.position.clone() }; M.cine = null; } }
  const dt = rdt * ts;
  const b = M.ball, me = M.hero || M.players[0];
  if (dt > 0) simStep(dt);
  // kameran bakom spelaren (eller nära den som slår superslaget)
  if (M.finale) {
    // vinnaren jublar, kameran åker in framför vinnaren och konfettin regnar i öns färger
    const F = M.finale, P = M.players[F.who]; F.t += rdt;
    const k = Math.min(1, F.t / 0.9), side = P.x > 0 ? -1 : 1;
    camera.position.lerp(tmp.set(P.x + side * (2.6 + (1 - k) * 2), 2.8 + (1 - k) * 4, P.z - P.side * (7.4 + (1 - k) * 4)), Math.min(1, rdt * 3.5));
    camera.lookAt(P.x, 1.0, P.z);
    if (F.who === 0 && F.t > F.n * 0.22 && F.n < 7) {
      const is = ISLANDS[opts.island ?? opts.rival?.island ?? 0], cols = [is.court2, is.sand, is.sea, 0xffcf4d, 0xff5a4a, 0xffffff];
      tmp2.set(P.x + (Math.random() - 0.5) * 3, 3.2 + Math.random(), P.z + (Math.random() - 0.5) * 2);
      burst(tmp2, cols[F.n % cols.length], 16, 4, 0.1); F.n++;
    }
    P.cheer = Math.max(P.cheer, 0.5);
  } else if (M.cine) {
    const P = M.players[M.cine.who];
    // framför och snett ovanför figuren, så att ansiktet och slaget syns
    const k = Math.min(1, M.cine.t / 0.75), side = P.x > 0 ? -1 : 1;
    const cx = P.x + side * (2.6 + k * 0.8), cz = P.z - P.side * (6.2 - k * 0.8);
    camera.position.lerp(tmp.set(cx, 2.4 + k * 0.5, cz), Math.min(1, rdt * 7));
    camera.lookAt(P.x, 1.3, P.z);
  } else {
    // kameran följer figuren i sidled så att den alltid syns (rapporten 19 dec: 0,3 × tappade figuren vid breda bollar)
    const cx = me.x * (M.dbl ? 0.4 : 0.78), cz = L + 11.5 + Math.max(0, me.z - L) * 0.7 - (M.mp ? 1.6 : 0);
    if (M.camArc) {
      // tillbaka från rivalens sida i en båge högt över nätet, aldrig genom banan (rapporten 19 dec, a2)
      const A = M.camArc; A.t += rdt;
      const k = Math.min(1, A.t / 0.45), e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(A.from, tmp.set(cx, 12.5, cz), e); camera.position.y += Math.sin(Math.PI * e) * 9;
      if (k >= 1) M.camArc = null;
    } else camera.position.lerp(tmp.set(cx, 12.5, cz), Math.min(1, rdt * 6));
    camera.lookAt(camera.position.x * 0.7, 0, 1.6 + Math.max(0, me.z - L) * 0.5);
  }
  applyShake(camera, rdt);
  // fantombollen syns inte mitt i flygningen
  const age = M.t - b.born, ph = b.live && b.phantom && age > b.phantom[0] && age < b.phantom[1];
  setBall(b.p, true, ph ? (Math.sin(M.t * 40) > 0.85 ? 0.25 : 0) : 1);
  for (const P of M.dbl ? [...M.players, ...M.bench] : M.players) {
    if (dt > 0) { if (P.swing >= 0) { P.swing += dt / 0.3; if (P.swing >= 1) P.swing = -1; } P.cheer = Math.max(0, P.cheer - dt); P.sad = Math.max(0, P.sad - dt); if (P.flair > 0) P.flair = Math.max(0, P.flair - dt / 0.9); }
    P.obj.position.set(P.x, 0, P.z);
    const srv = M.state === 'serve' && M.players[M.server] === P && M.tossT >= 0 ? (M.t - M.tossT) / (6 / G) : -1;
    const turn = M.state === 'rally' && P.runV > 0 ? clamp((P.vx || 0) * -P.side / P.speed, -1, 1) * 0.9 : 0;
    animCritter(P.obj, { t: M.t + P.side, run: P.runV / P.speed, swing: P.swing, side: P.swingSide * P.side, cheer: P.cheer > 0 && M.state !== 'rally', sad: P.sad > 0 && M.state !== 'rally', toss: srv, over: !!P.over, reach: P.reach || 0, turn, stun: P.stun, flair: M.state !== 'rally' ? P.flair || 0 : 0 });
  }
}
function simStep(dt) {
  M.t += dt; M.stateT += dt;
  const b = M.ball, [me, op] = M.players;

  if (M.state === 'pre') { if (M.stateT > 0.45) { if (M.chal?.drill) drillNext(); else if (M.chal) feed(); else beginServe(); } }
  else if (M.state === 'faultwait') { stepBall(dt, true); if (M.stateT > 0.7) beginServe(); }
  else if (M.state === 'serve') {
    const srv = M.players[M.server];
    if (M.tossT >= 0) {
      b.v.y -= G * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.9 && b.v.y < 0) { M.tossT = -1; b.p.set(srv.x - 0.35 * srv.side, 1.0, srv.z - srv.side * 0.3); b.v.set(0, 0, 0); }
    }
    if (M.server === 1) {
      if (M.tossT < 0 && M.stateT > 0.55) toss();
      else if (M.tossT >= 0 && M.t - M.tossT > 6 / G - 0.02) {
        const rv = M.players[1].def || opts.rival;
        const q = M.tut ? 'good' : M.r() < (1 - rv.acc) * 0.22 ? 'weak' : M.r() < rv.acc * 0.4 ? 'perfect' : 'good';
        serve(1, (M.r() * 2 - 1), clamp(rv.pow + (M.r() - 0.5) * 0.3, 0, 1), q);
      }
    } else if (M.tossT < 0 && M.stateT > (M.tut ? 1.4 : 0.5) && !M.holdToss) toss();
  } else if (M.state === 'rally') {
    stepBall(dt); stepDecoys(dt);
  } else if (M.state === 'point') {
    stepBall(dt, true);
    if (M.stateT > 1.05) {
      if (M.overPending) { M.overPending = false; setState('over'); M.finale = { t: 0, who: M.winner, n: 0 }; M.players[M.winner].cheer = 3; M.players[1 - M.winner].sad = 3; sfx(M.winner === 0 ? 'win' : 'lose'); emit('over', { won: M.winner === 0 }); }
      else if (M.chal) { if (M.chal.balls >= M.chal.max) { setState('over'); emit('over', { won: true }); } else if (M.chal.drill) drillNext(); else feed(); }
      else { if ((M.score[0] + M.score[1]) % 2 === 1) M.server = 1 - M.server; beginServe(); }
    }
  } else if (M.state === 'chalfeed') {
    if (M.stateT > 0.7) feedShot();
  }
  // kön: ett tidigt svep slår när bollen kommer fram
  if (M.queued && M.pred?.contact && (M.t - b.born) >= M.pred.contact.t - 0.005) { const s = M.queued; M.queued = null; tryHit(0, s); }
  // rivalen slår
  // rivalen (och partnern i dubbel) slår
  const k = M.lastHitter >= 0 ? 1 - M.lastHitter : -1, R = k >= 0 ? M.players[k] : null;
  if (M.state === 'rally' && R?.bot && b.live && M.pred?.contact && !M.chal) {
    if ((M.t - b.born) >= M.pred.contact.t - 0.005 && !M.aiSwung) {
      M.aiSwung = true;
      const shot = aiShot(k);
      const d = Math.hypot(R.x - b.p.x, R.z - b.p.z);
      if (shot && d < 1.9) strike(k, shot); else { R.swing = 0; R.over = false; R.reach = 1; }
    }
  }
  if (M.aiHitter !== M.lastHitter || M.aiBorn !== b.born) { M.aiSwung = false; M.aiHitter = M.lastHitter; M.aiBorn = b.born; }
  moveP(M.players[0], 0, dt); moveP(M.players[1], 1, dt);
  for (const P of M.bench) moveBench(P, dt);
  // ringen: krymper mot bollens kontaktpunkt
  updRing();
}

function stepBall(dt, after = false) {
  const b = M.ball;
  if (!b.live && !after) return;
  const steps = 3, h = dt / steps;
  for (let k = 0; k < steps; k++) {
    const age = M.t - b.born;
    b.v.x += (b.ax * axSign(b.flips, age) + (b.p.y > R ? M.wind : 0)) * h; b.v.y -= b.g * h;
    const pz = b.p.z;
    b.p.addScaledVector(b.v, h);
    if (!M.netHit && Math.sign(pz) !== Math.sign(b.p.z) && b.p.y < NET && Math.abs(b.p.x) < W + 0.6) {
      M.netHit = true; b.v.z *= -0.15; b.v.x *= 0.3; b.p.z = pz; sfx('net');
    }
    if (b.p.y <= R && b.v.y < 0) {
      b.p.y = R; b.v.y = -b.v.y * b.e; b.v.x *= b.f; b.v.z *= b.f;
      if (b.skid && M.bounces === 0 && !after) { b.v.y *= 0.5; b.v.x /= b.f * 1.05; b.v.z /= b.f * 1.05; }
      if (Math.abs(b.v.y) < 0.6) b.v.y = 0;
      if (!after && b.live) bounce();
      if (after) sfx('bounce', 0.4);
    }
    if (b.p.y <= R && b.v.y === 0) { b.v.x *= 0.98; b.v.z *= 0.98; }
  }
  if (!after && b.live && (Math.abs(b.p.z) > L + 14 || Math.abs(b.p.x) > W + 14)) {
    // ingen tog bollen
    point(M.bounces > 0 ? M.lastHitter : 1 - M.lastHitter, 'far');
  }
}
function bounce() {
  const b = M.ball, hitter = M.lastHitter, recSide = -M.players[hitter].side;
  sfx('bounce');
  burst(b.p, 0xffffff, 4, 1.2, 0.04);
  if (M.bounces === 0) {
    const inSide = Math.sign(b.p.z) === recSide;
    let inside = Math.abs(b.p.x) <= W + 0.06 && Math.abs(b.p.z) <= L + 0.06;
    if (M.serveBall) {
      const boxX = -M.serveSide * M.players[hitter].side;
      inside = inside && Math.abs(b.p.z) <= SL + 0.06 && Math.sign(b.p.x || boxX) === boxX;
    }
    if (M.chal && hitter === 0) { chalScore(); return; }
    if (!inSide || !inside || M.netHit) {
      if (M.serveBall && M.faults === 0 && !M.chal) { M.faults = 1; M.ball.live = false; emit('fault', { me: hitter === 0 }); sfx('fault'); setState('faultwait'); return; }
      point(1 - hitter, M.netHit || !inSide ? 'net' : M.serveBall ? 'fault' : 'out');
      emit(M.netHit || !inSide ? 'net' : 'out', { me: hitter === 0 });
      return;
    }
    M.bounces = 1;
    if (M.serveBall) { M.serveBall = false; }
    const F = M.fx;
    if (F) {
      if (F.quake || F.meteor) { shock(b.p, F.col, 6); shake(F.meteor ? 1.0 : 0.6); burst(b.p, 0x8a6a4a, 16, 4, 0.12); sfx('shock'); }
      if (F.fx === 'bolt') bolt(b.p, F.col);
      if (F.fx === 'fire') burst(b.p, 0xff6a10, 12, 3, 0.1);
      if (F.fx === 'ice' || F.skid) burst(b.p, 0xe8fbff, 10, 2.5, 0.08);
    }
    // ess: mottagaren når inte bollen
    if (M.pred && !M.pred.contact) { /* bollen går inte att nå: avgörs vid andra studsen */ }
  } else {
    // andra studsen: slagaren vinner
    point(hitter, M.rallyHits <= 1 ? 'ace' : 'winner');
  }
}

// ---------- utmaningen ----------
function feed() {
  M.chal.balls++;
  setState('chalfeed');
  const op = M.players[1];
  M.ball.p.set(op.x, 1.1, op.z + 0.4); M.ball.v.set(0, 0, 0); M.ball.live = false;
  emit('chal');
}
function feedShot() {
  const r = rnd(M.chal.seed + M.chal.balls * 31);
  const b = M.ball;
  const tx = (r() * 2 - 1) * (W - 1.2), tz = L - 2.5 - r() * 3;
  b.g = G; b.ax = 0; b.special = null; b.e = M.surf.e; b.f = M.surf.f;
  b.v.copy(safeShot(b.p, tx, tz, 1.15, G, 0.35));
  M.lastHitter = 1; M.bounces = 0; M.netHit = false; b.live = true; b.born = M.t; M.serveBall = false; M.rallyHits = 0;
  M.players[1].swing = 0; sfx('hit_soft');
  M.players[0].react = M.t + 0.1;
  M.pred = predict(b, 1, M.players[0], 0.1);
  setState('rally');
}
function chalScore() {
  if (M.chal.drill) return drillScore();
  const b = M.ball; let pts = 0;
  for (const t of M.chal.targets) {
    const d = Math.hypot(b.p.x - t.x, b.p.z - t.z);
    if (d < t.r * 0.4) pts = Math.max(pts, 3); else if (d < t.r) pts = Math.max(pts, 1);
  }
  const inside = Math.abs(b.p.x) <= W + 0.06 && Math.abs(b.p.z) <= L + 0.06 && b.p.z < 0 && !M.netHit;
  if (inside && pts === 0) pts = 0;
  M.chal.score += pts;
  if (pts) { burst(b.p, pts === 3 ? 0xff5a4a : 0xffffff, 14, 3); sfx(pts === 3 ? 'target_bull' : 'target'); cheer(pts / 3); }
  emit('chalhit', { pts, inside });
  M.ball.live = false; setState('point'); M.stateT = 0.6;
  makeTargets();
}

// ---------- rörelse ----------
function moveP(P, who, dt) {
  const b = M.ball, isRec = M.state === 'rally' && M.lastHitter === 1 - who && b.live;
  P.stun = Math.max(0, P.stun - dt);
  let tx = P.tx, tz = P.tz;
  if (M.chal && who === 1) { P.runV = 0; return; }
  if (isRec && M.t >= P.react) {
    const c = M.pred?.contact;
    if (c) { tx = c.p.x - 0.5 * P.side; tz = c.p.z + P.side * 0.15; }
    else { tx = b.p.x * 0.3; tz = P.side * (L + 0.6); }   // bollen går ut: stanna kvar
  } else if (M.state === 'rally' && M.lastHitter === who) {
    tx = M.dbl ? P.lane * W * 0.55 : P.x * 0.5; tz = P.side * (L + 0.6);   // tillbaka mot mitten (dubbel: till sin halva) efter slaget
    if (M.lastHitter === who && M.t - b.born < 0.25) { tx = P.x; tz = P.z; }
  } else if (M.state === 'point' || M.state === 'over') { tx = P.x; tz = P.z; }
  else if (M.state === 'serve' || M.state === 'pre' || M.state === 'faultwait' || M.state === 'chalfeed') { tx = P.tx; tz = P.tz; }
  if (who === 0 && M.chal && M.chal.drill !== 'serve' && M.state !== 'rally') { tx = 0; tz = L + 0.6; }
  const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
  const sp = P.stun > 0 ? 0 : P.speed * P.slow * P.slowR;
  const step = Math.min(d, sp * dt);
  if (d > 0.01) { P.x += dx / d * step; P.z += dz / d * step; }
  P.runV = d > 0.05 ? sp : 0;
  P.vx = d > 0.05 ? dx / d * sp : 0;
  P.moved = isRec ? P.moved + step : 0;
  P.x = clamp(P.x, -W - 3.5, W + 3.5);
  P.z = P.side > 0 ? clamp(P.z, 1.5, L + 6) : clamp(P.z, -L - 6, -1.5);
}

function updRing() {
  const me = M.players[0], b = M.ball;
  const c = M.state === 'rally' && M.lastHitter === 1 && b.live && !me.bot ? M.pred?.contact : null;
  if (!c || M.t < me.react) {
    // serven: ringen runt bollen visar tajmingen
    if (M.state === 'serve' && M.server === 0 && M.tossT >= 0) {
      const tt = M.t - M.tossT, apex = 6 / G, d = tt - apex;
      ring.visible = true; ring.position.set(b.p.x, 0.06, b.p.z);
      const s = 0.4 + Math.max(0, -d) * 2.2;
      ring.scale.setScalar(s);
      ringMat.color.set(Math.abs(d) < 0.09 ? 0x4cff6a : Math.abs(d) < 0.22 ? 0xffe040 : 0xffffff);
    } else ring.visible = false;
    target.visible = false;
    return;
  }
  const left = c.t - (M.t - b.born), age = M.t - b.born;
  ring.visible = !(b.phantom && age > b.phantom[0] && age < b.phantom[1]);
  ring.position.set(c.p.x, 0.06, c.p.z);
  ring.scale.setScalar(0.35 + Math.max(0, left) * 1.6);
  const w = M.fx?.win || 1, perf = (0.075 + M.ctl * 0.006) * w, good = (0.19 + M.ctl * 0.01) * w;
  ringMat.color.set(Math.abs(left) < perf ? 0x4cff6a : Math.abs(left) < good ? 0xffe040 : 0xffffff);
  ringMat.opacity = M.queued ? 0.35 : 0.85;
}
