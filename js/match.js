// Matchmotorn: bollfysik, svepslag med tajming, AI-rivalerna, serven, specialslagen och poängen.
// Spelaren står på z > 0 (närmast kameran), rivalen på z < 0. Nätet ligger vid z = 0. Enheter ≈ meter, sekunder.
import * as THREE from 'three';
import { COURT, scene, camera, setBall, setTrail, burst, flash, cheer, buildIsland } from './world.js';
import { makeCritter, animCritter, mat } from './models.js';
import { ISLANDS, RACKETS } from './data.js';
import { sfx } from './audio.js';

const { L, W, SL, NET } = COURT;
const G = 13, R = 0.11;
const SURF = { grass: { e: 0.62, f: 0.8 }, clay: { e: 0.74, f: 0.68 }, hard: { e: 0.68, f: 0.76 }, cloud: { e: 0.8, f: 0.82 } };
export const SPECIAL_COL = { blaze: 0xff7a20, gust: 0xb8f0ff, tide: 0x30d0ff, thunder: 0xfff040, frost: 0xd0f4ff };

export const M = { on: false };
let opts = null, ring = null, ringMat = null, aimLine = null, target = null;
const tmp = new THREE.Vector3();

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;

// ---------- start ----------
// o: { rival (data), racket (data), ups, charSp, mode: 'career'|'quick'|'challenge', tutorial, seed, island, on(ev, data) }
export function startMatch(o) {
  opts = o;
  const isl = o.island ?? o.rival?.island ?? 0;
  buildIsland(isl);
  cleanup();
  const surf = SURF[ISLANDS[isl].surface];
  const r = rnd(o.seed || (Date.now() & 0xffffff));
  const ctl = (o.racket.ctl || 1) + (o.ups.control || 0) * 0.5;      // 1.5–10
  const pow = (o.racket.pow || 1) + (o.ups.power || 0) * 0.5;
  Object.assign(M, {
    on: true, mode: o.mode, tut: !!o.tutorial, r, surf, t: 0, pause: false,
    score: [0, 0], to: o.mode === 'challenge' ? 99 : (o.rival?.to || 5), server: 0, serveSide: 1, faults: 0,
    state: 'pre', stateT: 0, hits: 0, rallyHits: 0, lastHitter: -1, bounces: 0, netHit: false, serveBall: false,
    ball: { p: new THREE.Vector3(0, 1, L), v: new THREE.Vector3(), g: G, ax: 0, flip: 0, e: surf.e, f: surf.f, live: false, special: null, born: 0 },
    pred: null, power: [0, 0], armed: false, aiArmed: false, ctl, pow,
    stats: { perfect: 0, aces: 0, specials: 0, drops: 0, lobs: 0, points: 0, longest: 0, oppErrors: 0 },
    players: [], swipe: null, queued: null, hint: '', chal: o.mode === 'challenge' ? { balls: 0, max: 20, score: 0, targets: [], seed: o.seed } : null,
  });
  // figurerna
  const me = makeCritter(o.charSp, o.racket);
  me.rotation.y = Math.PI; me.scale.setScalar(1.4); scene.add(me);   // större figurer syns bättre på telefonen
  const rivSp = o.mode === 'challenge' ? 'turtle' : o.rival.sp;
  const rivRacket = { col: o.rival?.tint || 0x888888, str: 0xffffff };
  const op = makeCritter(rivSp, rivRacket, o.rival?.boss ? o.rival.tint : null);
  op.scale.setScalar(o.rival?.boss ? 1.55 : 1.4); scene.add(op);
  const mk = (obj, side) => ({ obj, side, x: 0, z: side * (L + 0.6), tx: 0, tz: side * (L + 0.6), speed: 5, stun: 0, slow: 1, swing: -1, swingSide: 1, cheer: 0, sad: 0, moved: 0, react: 0 });
  M.players = [mk(me, 1), mk(op, -1)];
  M.players[0].speed = 5.2 + (o.ups.speed || 0) * 0.28;
  if (o.rival) M.players[1].speed = 4.4 + o.rival.spd * 3.8;
  if (M.tut) M.players[1].speed = 3.6;
  if (M.chal) { M.players[1].z = -L - 0.6; M.players[1].x = 0; makeTargets(); }
  // tajmingringen på marken
  ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
  ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 20), ringMat); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  target = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); target.rotation.x = -Math.PI / 2; target.visible = false; scene.add(target);
  setState('pre');
  emit('score');
}
function cleanup() {
  for (const p of M.players || []) scene.remove(p.obj);
  if (ring) scene.remove(ring);
  if (target) scene.remove(target);
  for (const t of M.chal?.targets || []) scene.remove(t.mesh);
  setTrail(false);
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
    const g = new THREE.Group();
    const rr = big ? 1.3 : 0.9;
    const o1 = new THREE.Mesh(new THREE.RingGeometry(rr * 0.66, rr, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    const o2 = new THREE.Mesh(new THREE.CircleGeometry(rr * 0.4, 14), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.9, depthWrite: false }));
    o1.rotation.x = o2.rotation.x = -Math.PI / 2; o1.position.y = 0.05; o2.position.y = 0.06;
    g.add(o1, o2); g.position.set(x, 0, z); scene.add(g);
    M.chal.targets.push({ x, z, r: rr, mesh: g });
  }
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
  const need = (pt, tt) => { if (!P) return -1; const d = Math.hypot(pt.x - 0.5 * receiverSide - P.x, pt.z + receiverSide * 0.15 - P.z); return Math.max(0, d - 0.9) / (P.speed * P.slow) + delay - tt; };
  for (let k = 0; k < 900; k++) {
    t += dt;
    const ph = b.flip && t > b.flip ? -1 : 1;
    v.x += ax * ph * dt; v.y -= g * dt;
    const pz = p.z;
    p.addScaledVector(v, dt);
    if (!net && Math.sign(pz) !== Math.sign(p.z) && p.y < NET) { net = true; v.z *= -0.15; v.x *= 0.3; }
    if (p.y <= R && v.y < 0) {
      p.y = R;
      if (!bounce) { bounce = { p: p.clone(), t }; v.y = -v.y * e; v.x *= f; v.z *= f; if (b.special === 'frost') { v.y *= 0.5; v.x /= f * 1.05; v.z /= f * 1.05; } }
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

// ---------- slå bollen ----------
// who 0 = spelaren, 1 = rivalen. shot: { type: drive|lob|drop|smash, tx (-1..1), power (0–1), quality, special }
function strike(who, shot) {
  const b = M.ball, P = M.players[who], s = P.side, isMe = who === 0;
  const from = b.p.clone();
  const pw = isMe ? M.pow : 1 + (opts.rival?.pow || 0.3) * 6;
  let err = 0, speedMul = 1;
  const q = shot.quality;
  if (q === 'perfect') { err = 0.05; speedMul = 1.12; }
  else if (q === 'good') err = 0.35;
  else if (q === 'weak') { err = 0.9; speedMul = 0.75; }
  if (isMe) err *= 1 - Math.min(0.45, M.ctl * 0.045);
  else err = shot.err ?? err;
  let type = shot.type;
  if (type === 'drive' && from.y > 1.55 && shot.power > 0.3) type = 'smash';
  const sp = shot.special || null;
  let tx = clamp(shot.tx, -1.15, 1.15) * (W - 0.45);
  let depth, T, g = G;
  if (type === 'lob') { depth = L - 1.0 - (1 - shot.power) * 1.5; T = 1.55 + 0.2 * (1 - shot.power); g = G * 0.85; }
  else if (type === 'drop') { depth = 1.6 + M.r() * 1.3; T = 0.95; g = G; }
  else {
    depth = L - 1.3 - (1 - shot.power) * 2.6;
    const hs = (13 + shot.power * 8 + pw * 1.1) * speedMul * (type === 'smash' ? 1.3 : 1);
    T = Math.hypot(tx - from.x, -s * depth - from.z) / hs; g = G * 1.3;
  }
  // specialslag
  b.ax = 0; b.flip = 0; b.special = sp; b.e = M.surf.e; b.f = M.surf.f;
  if (sp === 'blaze') { T *= 0.68; g = G * 1.5; depth = Math.min(depth, L - 1.2); }
  if (sp === 'thunder') { T *= 0.6; g = G * 1.6; depth = L - 2; }
  if (sp === 'gust') { depth = L - 0.7; tx = (tx >= 0 ? 1 : -1) * (W - 0.5); T = 1.25; g = G * 1.1; }
  if (sp === 'frost') { T *= 0.85; }
  // felet: lite slump runt målet, mer vid dålig tajming
  tx += gauss(M.r) * err * 1.2;
  depth += gauss(M.r) * err * 1.1;
  if (q === 'weak' && M.r() < 0.35) depth += isMe ? 1.2 : 1.4;   // en svag träff går ofta lång
  const tz = -s * depth;
  b.g = g;
  b.v.copy(safeShot(from, tx, tz, T, g, sp ? 0.1 : 0.22 + (q === 'weak' ? -0.25 : 0)));
  if (sp === 'tide') { const Tu = lastT; b.ax = (tx > from.x ? -1 : 1) * 10; b.flip = Tu * 0.5; b.v.x -= b.ax * Tu / 4; }
  if (q === 'weak' && M.r() < 0.18) b.v.y *= 0.6;   // ibland i nätet
  if (shot.ue === 'net') { b.v.y *= 0.45; b.v.z *= 0.85; }
  if (shot.ue === 'long') b.v.multiplyScalar(1.22);
  if (shot.ue === 'wide') b.v.x += (b.v.x >= 0 ? 1 : -1) * 3.2;
  M.lastHitter = who; M.bounces = 0; M.netHit = false; M.hits++; M.rallyHits++;
  b.live = true; b.born = M.t;
  P.swing = 0; P.swingSide = Math.sign(from.x - P.x) || 1;
  setTrail(!!sp || type === 'smash', sp ? SPECIAL_COL[sp] : 0xffffff);
  if (sp) { burst(from, SPECIAL_COL[sp], 16, 4); if (sp === 'thunder') flash(); }
  sfx(sp ? 'special_' + sp : type === 'smash' ? 'smash' : q === 'perfect' ? 'hit_perfect' : type === 'drop' || type === 'lob' ? 'hit_soft' : 'hit');
  if (isMe && q === 'perfect') burst(from, 0xffffff, 8, 2.5, 0.06);
  // mottagaren planerar
  const rec = M.players[1 - who];
  const delay = isMe ? (0.22 - (opts.rival?.smart || 0) * 0.1 + (sp === 'tide' ? 0.35 : 0)) : (sp === 'tide' ? 0.3 : 0);
  rec.react = M.t + delay;
  rec.slow = sp === 'gust' ? 0.7 : 1;
  if (sp === 'thunder') rec.stun = 0.45;
  M.pred = predict(b, rec.side, rec, delay + rec.stun);
  if (isMe) {
    M.power[0] = Math.min(1, M.power[0] + (q === 'perfect' ? 0.28 : 0.17));
    if (q === 'perfect') { M.stats.perfect++; emit('perfect'); }
    if (sp) M.stats.specials++;
    if (type === 'drop') M.stats.drops++;
    if (type === 'lob') M.stats.lobs++;
    emit('shot', { q, type, sp });
    emit('power');
  } else if (opts.rival?.special) M.power[1] = Math.min(1, M.power[1] + 0.11);
  return true;
}

// ---------- serven ----------
function beginServe() {
  const srv = M.players[M.server], b = M.ball;
  M.serveSide = (M.score[0] + M.score[1]) % 2 === 0 ? 1 : -1;
  srv.x = srv.side * M.serveSide * 1.0; srv.z = srv.side * (L + 0.5); srv.tx = srv.x; srv.tz = srv.z;
  const rec = M.players[1 - M.server];
  rec.x = rec.tx = -srv.x * 1.6; rec.z = rec.tz = rec.side * (L + 0.8);
  b.p.set(srv.x + 0.35 * srv.side, 1.0, srv.z - srv.side * 0.3); b.v.set(0, 0, 0); b.live = false; b.special = null; b.ax = 0;
  M.tossT = -1; M.rallyHits = 0; M.serveBall = true; M.queued = null; M.swipe = null;
  setTrail(false);
  setState('serve');
  emit('serve', { me: M.server === 0, second: M.faults > 0 });
}
function toss() { const b = M.ball; b.v.set(0, 6, 0); b.g = G; M.tossT = M.t; b.live = false; sfx('toss'); }
// serven till rutan diagonalt
function serve(who, aim, power, quality) {
  const b = M.ball, P = M.players[who], s = P.side;
  const boxX = -M.serveSide * s;   // diagonalt
  let tx = boxX * (W / 2) + clamp(aim, -1, 1) * (W / 2 - 0.45);
  let tz = -s * (SL - 0.9 - (1 - power) * 1.6);
  const pw = who === 0 ? M.pow : 1 + (opts.rival?.pow || 0.3) * 6;
  let err = quality === 'perfect' ? 0.08 : quality === 'good' ? 0.4 : 1.0;
  if (who === 0) err *= 1 - Math.min(0.45, M.ctl * 0.045);
  else err = (1 - (opts.rival?.acc || 0.5)) * 0.9;
  if (M.tut && who === 1) { err = 0; tx = boxX * W / 2; power = 0.1; }
  tx += gauss(M.r) * err; tz += gauss(M.r) * err * 0.8;
  const hs = (15 + power * 9 + pw * 1.3) * (quality === 'perfect' ? 1.1 : quality === 'weak' ? 0.8 : 1);
  const from = b.p.clone();
  const T = Math.hypot(tx - from.x, tz - from.z) / hs;
  b.g = G * 1.25; b.ax = 0; b.special = null; b.e = M.surf.e; b.f = M.surf.f;
  b.v.copy(safeShot(from, tx, tz, T, b.g, quality === 'weak' ? -0.1 : 0.12));
  M.lastHitter = who; M.bounces = 0; M.netHit = false; b.live = true; b.born = M.t; M.rallyHits = 1;
  P.swing = 0; P.swingSide = 1;
  sfx(quality === 'perfect' ? 'serve_perfect' : 'serve');
  const rec = M.players[1 - who], dl = who === 0 ? 0.25 : 0;
  rec.react = M.t + dl;
  M.pred = predict(b, rec.side, rec, dl);
  setState('rally');
  if (who === 0) emit('shot', { q: quality, type: 'serve' });
}

// ---------- poängen ----------
function point(winner, why) {
  if (M.state === 'point' || M.state === 'over') return;
  if (M.chal) { M.ball.live = false; emit('chalhit', { pts: 0 }); setState('point'); M.stateT = 0.5; return; }
  M.ball.live = false;
  M.score[winner]++;
  M.stats.longest = Math.max(M.stats.longest, M.rallyHits);
  if (winner === 0) { M.stats.points++; if (why === 'ace') M.stats.aces++; if (why === 'out' || why === 'net') M.stats.oppErrors++; }
  M.players[winner].cheer = 1.2; M.players[1 - winner].sad = 1.2;
  cheer(winner === 0 ? 1 : 0.4);
  sfx(winner === 0 ? 'point_win' : 'point_lose');
  setState('point');
  M.faults = 0; M.armedUsed = false;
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
  const sp = M.ball.special;
  const win = (sp === 'blaze' || sp === 'frost' ? 0.62 : 1) * (M.tut ? 1.5 : 1);
  const perf = (0.075 + M.ctl * 0.006) * win, good = (0.19 + M.ctl * 0.01) * win, weak = 0.42 * win;
  if (dtc < -weak - 0.25) { emit('early'); return; }     // alldeles för tidigt: inget händer, svep igen
  let q;
  const a = Math.abs(dtc);
  q = a <= perf ? 'perfect' : a <= good ? 'good' : 'weak';
  if (a > weak) q = 'weak';
  const special = M.armed ? (opts.racket.special || 'blaze') : null;
  if (special) { M.armed = false; M.power[0] = 0; emit('power'); }
  const shot = { type: s.type, tx: s.aim, power: s.power, quality: q, special, timing: dtc };
  if (dtc < 0) { M.queued = shot; me.swing = 0; me.swingSide = Math.sign(c.p.x - me.x) || 1; }
  else tryHit(0, shot);
}
// slaget träffar om figuren är framme
function tryHit(who, shot) {
  const P = M.players[who], b = M.ball;
  const reach = (b.special === 'blaze' ? 1.0 : who === 0 ? 1.5 : 1.35) * (who === 0 && M.tut ? 1.5 : 1);
  const d = Math.hypot(P.x - b.p.x, P.z - b.p.z);
  if (d > reach + 0.3 || b.p.y > 2.9) { if (who === 0) { emit('far'); sfx('whiff'); } P.swing = 0; return false; }
  return strike(who, shot);
}
export function pressPower() {
  if (!M.on || M.power[0] < 1 || M.armed) return false;
  M.armed = true; sfx('power_ready'); emit('power'); emit('armed');
  return true;
}
export function setPause(p) { M.pause = p; }

// ---------- AI ----------
function aiShot() {
  const rv = opts.rival, me = M.players[0], b = M.ball;
  const r = M.r;
  if (M.mode === 'challenge') return null;
  let type = 'drive';
  const deep = me.z > L - 0.5;
  if (r() < rv.drop * (deep ? 0.35 : 0.12)) type = 'drop';
  else if (r() < rv.lob * 0.25) type = 'lob';
  let tx = (r() * 2 - 1) * 0.8;
  if (r() < rv.smart) tx = -Math.sign(me.x || (r() - 0.5)) * (0.55 + r() * 0.45);
  const P = M.players[1];
  const pressure = clamp(P.moved / 6, 0, 1) * 0.5 + clamp(b.v.length() / 30, 0, 1) * 0.4 + (b.special ? 0.6 : 0);
  let err = (1 - rv.acc) * 1.4 + pressure * (1.2 - rv.acc);
  let quality = 'good';
  if (r() < rv.acc * 0.35 && pressure < 0.4) quality = 'perfect';
  if (r() < pressure * 0.35) quality = 'weak';
  if (M.tut) { type = 'drive'; tx = (me.x / W) * 0.6 + (r() - 0.5) * 0.3; err = 0.15; quality = 'good'; }
  let special = null;
  if (rv.special && M.power[1] >= 1 && r() < 0.5) { special = rv.special; M.power[1] = 0; err *= 0.5; }
  const power = clamp(rv.pow * 0.8 + r() * 0.3, 0, 1) * (M.tut ? 0.2 : 1);
  // egna misstag: svagare rivaler och pressade lägen ger fler bollar i nätet eller ut
  const pUE = M.tut ? 0.16 : 0.05 + (1 - rv.acc) * 0.13 + pressure * (1 - rv.acc) * 0.35 + (M.rallyHits > 12 ? 0.05 : 0);
  const ue = !special && r() < pUE ? ['net', 'long', 'wide'][Math.floor(r() * 3)] : null;
  return { type, tx, power, quality, err, special, ue };
}

// ---------- varje bildruta ----------
export function tickMatch(dt) {
  if (!M.on || M.pause) return;
  dt = Math.min(dt, 1 / 30);
  M.t += dt; M.stateT += dt;
  const b = M.ball, [me, op] = M.players;

  if (M.state === 'pre') { if (M.stateT > 0.8) { if (M.chal) feed(); else beginServe(); } }
  else if (M.state === 'faultwait') { stepBall(dt, true); if (M.stateT > 1.0) beginServe(); }
  else if (M.state === 'serve') {
    const srv = M.players[M.server];
    if (M.tossT >= 0) {
      b.v.y -= G * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.9 && b.v.y < 0) { M.tossT = -1; b.p.set(srv.x + 0.35 * srv.side, 1.0, srv.z - srv.side * 0.3); b.v.set(0, 0, 0); }
    }
    if (M.server === 1) {
      if (M.tossT < 0 && M.stateT > 1.0) toss();
      else if (M.tossT >= 0 && M.t - M.tossT > 6 / G - 0.02) {
        const rv = opts.rival;
        const q = M.tut ? 'good' : M.r() < (1 - rv.acc) * 0.22 ? 'weak' : M.r() < rv.acc * 0.4 ? 'perfect' : 'good';
        serve(1, (M.r() * 2 - 1), clamp(rv.pow + (M.r() - 0.5) * 0.3, 0, 1), q);
      }
    } else if (M.tossT < 0 && M.stateT > (M.tut ? 1.6 : 0.9) && !M.holdToss) toss();
  } else if (M.state === 'rally') {
    stepBall(dt);
  } else if (M.state === 'point') {
    stepBall(dt, true);
    if (M.stateT > 1.5) {
      if (M.overPending) { M.overPending = false; setState('over'); sfx(M.winner === 0 ? 'win' : 'lose'); emit('over', { won: M.winner === 0 }); }
      else if (M.chal) { if (M.chal.balls >= M.chal.max) { setState('over'); emit('over', { won: true }); } else feed(); }
      else { if ((M.score[0] + M.score[1]) % 2 === 1) M.server = 1 - M.server; beginServe(); }
    }
  } else if (M.state === 'chalfeed') {
    if (M.stateT > 0.7) feedShot();
  }
  // kön: ett tidigt svep slår när bollen kommer fram
  if (M.queued && M.pred?.contact && (M.t - b.born) >= M.pred.contact.t - 0.005) { const s = M.queued; M.queued = null; tryHit(0, s); }
  // rivalen slår
  if (M.state === 'rally' && M.lastHitter === 0 && b.live && M.pred?.contact && !M.chal) {
    if ((M.t - b.born) >= M.pred.contact.t - 0.005 && !M.aiSwung) {
      M.aiSwung = true;
      const shot = aiShot();
      const d = Math.hypot(op.x - b.p.x, op.z - b.p.z);
      if (shot && d < 1.5) strike(1, shot); else op.swing = 0;
    }
  }
  if (M.lastHitter !== 0) M.aiSwung = false;
  moveP(me, 0, dt); moveP(op, 1, dt);
  // ringen: krymper mot bollens kontaktpunkt
  updRing();
  // kameran bakom spelaren
  const cx = me.x * 0.3, cz = L + 11.5 + Math.max(0, me.z - L) * 0.7;
  camera.position.lerp(tmp.set(cx, 12.5, cz), Math.min(1, dt * 4));
  camera.lookAt(me.x * 0.12, 0, 1.6 + Math.max(0, me.z - L) * 0.5);
  setBall(b.p, true);
  for (const P of M.players) {
    if (P.swing >= 0) { P.swing += dt / 0.38; if (P.swing >= 1) P.swing = -1; }
    P.cheer = Math.max(0, P.cheer - dt); P.sad = Math.max(0, P.sad - dt);
    P.obj.position.set(P.x, 0, P.z);
    animCritter(P.obj, { t: M.t + P.side, run: P.runV / P.speed, swing: P.swing, side: P.swingSide * P.side, cheer: P.cheer > 0 && M.state !== 'rally', sad: P.sad > 0 && M.state !== 'rally' });
  }
}

function stepBall(dt, after = false) {
  const b = M.ball;
  if (!b.live && !after) return;
  const steps = 3, h = dt / steps;
  for (let k = 0; k < steps; k++) {
    const age = M.t - b.born;
    const ph = b.flip && age > b.flip ? -1 : 1;
    b.v.x += b.ax * ph * h; b.v.y -= b.g * h;
    const pz = b.p.z;
    b.p.addScaledVector(b.v, h);
    if (!M.netHit && Math.sign(pz) !== Math.sign(b.p.z) && b.p.y < NET && Math.abs(b.p.x) < W + 0.6) {
      M.netHit = true; b.v.z *= -0.15; b.v.x *= 0.3; b.p.z = pz; sfx('net');
    }
    if (b.p.y <= R && b.v.y < 0) {
      b.p.y = R; b.v.y = -b.v.y * b.e; b.v.x *= b.f; b.v.z *= b.f;
      if (b.special === 'frost' && M.bounces === 0) { b.v.y *= 0.5; b.v.x /= b.f * 1.05; b.v.z /= b.f * 1.05; }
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
    tx = P.x * 0.5; tz = P.side * (L + 0.6);              // tillbaka mot mitten efter slaget
    if (M.lastHitter === who && M.t - b.born < 0.25) { tx = P.x; tz = P.z; }
  } else if (M.state === 'point' || M.state === 'over') { tx = P.x; tz = P.z; }
  else if (M.state === 'serve' || M.state === 'pre' || M.state === 'faultwait' || M.state === 'chalfeed') { tx = P.tx; tz = P.tz; }
  if (who === 0 && M.chal && M.state !== 'rally') { tx = 0; tz = L + 0.6; }
  const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
  const sp = P.stun > 0 ? 0 : P.speed * P.slow;
  const step = Math.min(d, sp * dt);
  if (d > 0.01) { P.x += dx / d * step; P.z += dz / d * step; }
  P.runV = d > 0.05 ? sp : 0;
  P.moved = isRec ? P.moved + step : 0;
  P.x = clamp(P.x, -W - 3.5, W + 3.5);
  P.z = P.side > 0 ? clamp(P.z, 1.5, L + 6) : clamp(P.z, -L - 6, -1.5);
}

function updRing() {
  const me = M.players[0], b = M.ball;
  const c = M.state === 'rally' && M.lastHitter === 1 && b.live ? M.pred?.contact : null;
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
  const left = c.t - (M.t - b.born);
  ring.visible = true; ring.position.set(c.p.x, 0.06, c.p.z);
  ring.scale.setScalar(0.35 + Math.max(0, left) * 1.6);
  const perf = 0.075 + M.ctl * 0.006, good = 0.19 + M.ctl * 0.01;
  ringMat.color.set(Math.abs(left) < perf ? 0x4cff6a : Math.abs(left) < good ? 0xffe040 : 0xffffff);
  ringMat.opacity = M.queued ? 0.35 : 0.85;
}
