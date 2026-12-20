// Low poly-modellerna, byggda i kod: figurerna (djur från ön), racketar, palmer, stenar, moln m.m.
// Platta ytor (flatShading), få hörn och en färg per del. Ingen bildfil, inga köpta modeller.
import * as THREE from 'three';
import { SPECIES, HEROES, heroSkin } from './data.js';

const mats = new Map();
export function mat(color, opts = {}) {
  const k = color + JSON.stringify(opts);
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }));
  return mats.get(k);
}
const m = (geo, color, opts) => { const x = new THREE.Mesh(geo, mat(color, opts)); return x; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
// gör en geometri knölig så att den ser handgjord/låg-poly ut (deterministiskt)
function jitter(geo, amt, seed = 1) {
  const p = geo.attributes.position, map = new Map();
  let s = seed;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(k)) map.set(k, [r() * amt, r() * amt, r() * amt]);
    const d = map.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  geo.computeVertexNormals();
  return geo;
}
const darker = (c, f = 0.75) => { const col = new THREE.Color(c); col.multiplyScalar(f); return col.getHex(); };

// ---------- racket ----------
export function makeRacket(r = { col: 0xb08050, str: 0xf4ead0 }) {
  const g = new THREE.Group();
  const handle = at(m(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 6), darker(r.col, 0.6)), 0, 0.16, 0);
  const neck = at(m(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 5), r.col), 0, 0.37, 0);
  const rim = at(m(new THREE.TorusGeometry(0.17, 0.028, 4, 9), r.col), 0, 0.58, 0);
  rim.scale.set(1, 1.22, 1);
  const face = at(m(new THREE.CircleGeometry(0.155, 9), r.str, { transparent: true, opacity: 0.75, side: THREE.DoubleSide }), 0, 0.58, 0);
  face.scale.set(1, 1.22, 1);
  g.add(handle, neck, rim, face);
  g.userData.face = face;
  return g;
}

// ---------- figuren ----------
// Returnerar en grupp med delarna som animeras: body, head, armL, armR (håller racketen), legL, legR, tail.
export function makeCritter(spName, racketDef, tint, gear = [], gc = 0xff4a3a) {
  const sp = SPECIES[spName] || SPECIES.otter;
  const S = sp.size || 1, W = sp.wide || 1, slim = sp.slim || 1;
  const root = new THREE.Group(), rig = new THREE.Group();
  root.add(rig); rig.scale.setScalar(S);
  const bodyCol = tint && spName !== 'crab' ? sp.body : sp.body;
  // kropp: åttakantig «päron»-form
  const body = m(jitter(new THREE.CylinderGeometry(0.3 * W * slim, 0.4 * W, 0.75, 7, 1), 0.04, 3), bodyCol);
  at(body, 0, 0.72, 0); rig.add(body);
  const belly = m(new THREE.CylinderGeometry(0.22 * W * slim, 0.3 * W, 0.55, 7, 1, false, -0.9, 1.8), sp.belly);
  at(belly, 0, 0.7, 0.07); rig.add(belly);
  // huvud
  const head = new THREE.Group(); at(head, 0, 1.32, 0); rig.add(head);
  const skull = m(jitter(new THREE.IcosahedronGeometry(0.34 * (sp.extra.includes('tentacles') ? 1.15 : 1), 1), 0.05, 7), sp.head);
  skull.scale.set(1.05 * W, 0.95, 1); head.add(skull);
  if (sp.face) head.add(at(m(new THREE.IcosahedronGeometry(0.24, 0), sp.face), 0, -0.04, 0.17));
  // ögon (stora i frog)
  const eyeR = sp.extra.includes('bigeyes') ? 0.1 : 0.065;
  for (const s of [-1, 1]) {
    const ey = sp.extra.includes('stalks') ? 0.42 : sp.extra.includes('bigeyes') ? 0.25 : 0.06;
    if (sp.extra.includes('stalks')) head.add(at(m(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 5), sp.body), s * 0.13, 0.27, 0.12));
    const white = at(m(new THREE.IcosahedronGeometry(eyeR, 0), 0xffffff), s * 0.13, ey, 0.27 + (sp.extra.includes('bigeyes') ? -0.05 : 0));
    const pupil = at(m(new THREE.IcosahedronGeometry(eyeR * 0.55, 0), 0x1a1418), s * 0.13, ey, 0.27 + eyeR * 0.75 + (sp.extra.includes('bigeyes') ? -0.05 : 0));
    head.add(white, pupil);
  }
  // nos / näbb
  if (sp.snout === 'beak') { const b = m(new THREE.ConeGeometry(0.1, 0.28, 5), sp.beak); b.rotation.x = Math.PI / 2; at(b, 0, -0.05, 0.38); head.add(b); }
  else if (sp.snout === 'muzzle') { head.add(at(m(new THREE.IcosahedronGeometry(0.14, 0), sp.belly), 0, -0.1, 0.27)); head.add(at(m(new THREE.IcosahedronGeometry(0.05, 0), sp.nose || 0x222222), 0, -0.05, 0.4)); }
  else if (sp.snout === 'snout') { const sn = m(new THREE.ConeGeometry(0.13, 0.3, 6), sp.head); sn.rotation.x = Math.PI / 2; at(sn, 0, -0.08, 0.38); head.add(sn); head.add(at(m(new THREE.IcosahedronGeometry(0.04, 0), sp.nose || 0x222222), 0, -0.06, 0.53)); }
  // öron
  if (sp.ears === 'round') for (const s of [-1, 1]) head.add(at(m(new THREE.IcosahedronGeometry(0.1, 0), sp.head), s * 0.26, 0.24, -0.02));
  if (sp.ears === 'pointy') for (const s of [-1, 1]) { const e = m(new THREE.ConeGeometry(0.1, 0.26, 4), sp.head); e.rotation.z = -s * 0.25; at(e, s * 0.2, 0.36, 0); head.add(e); }
  if (sp.ears === 'long') for (const s of [-1, 1]) { const e = m(new THREE.ConeGeometry(0.07, 0.3, 4), sp.head); e.rotation.z = s * 1.9; at(e, s * 0.38, 0.05, 0); head.add(e); }
  // extra delar
  const ex = sp.extra;
  if (ex.includes('crest')) for (let i = 0; i < 3; i++) { const c = m(new THREE.ConeGeometry(0.06, 0.28, 4), i === 1 ? (sp.beak || 0xffcc33) : sp.head); c.rotation.x = -0.5 + i * 0.25; at(c, 0, 0.36, -0.05 - i * 0.1); head.add(c); }
  if (ex.includes('horns')) for (const s of [-1, 1]) { const h = m(new THREE.ConeGeometry(0.07, 0.4, 5), sp.horn || 0xe0d0a8); h.rotation.z = -s * 0.9; h.rotation.x = -0.3; at(h, s * 0.3, 0.3, -0.05); head.add(h); }
  if (ex.includes('crown')) for (let i = 0; i < 5; i++) { const c = m(new THREE.ConeGeometry(0.05, 0.18, 4), 0xffd040); const a = (i / 5) * Math.PI * 2; at(c, Math.cos(a) * 0.18, 0.4, Math.sin(a) * 0.18); head.add(c); }
  if (ex.includes('mane')) head.add(at(m(jitter(new THREE.IcosahedronGeometry(0.3, 0), 0.06, 5), darker(sp.body, 0.7)), 0, 0.12, -0.12));
  if (ex.includes('wool')) { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; body.add(at(m(new THREE.IcosahedronGeometry(0.2, 0), sp.body), Math.cos(a) * 0.3 * W, (i % 2) * 0.15, Math.sin(a) * 0.3)); } head.add(at(m(new THREE.IcosahedronGeometry(0.22, 0), sp.body), 0, 0.28, -0.05)); }
  if (ex.includes('shell')) rig.add(at(m(jitter(new THREE.IcosahedronGeometry(0.42, 0), 0.05, 9), sp.shell || 0x6b4a2a), 0, 0.82, -0.2));
  if (ex.includes('fin')) { const f = m(new THREE.ConeGeometry(0.12, 0.4, 3), sp.body); at(f, 0, 1.0, -0.3); f.rotation.x = -0.6; rig.add(f); }
  if (ex.includes('spikes')) for (let i = 0; i < 4; i++) { const sp2 = m(new THREE.ConeGeometry(0.06, 0.2, 4), sp.spots || darker(sp.body)); at(sp2, 0, 0.55 + i * 0.18, -0.32); sp2.rotation.x = -1.2; rig.add(sp2); }
  if (ex.includes('whiskers')) for (const s of [-1, 1]) { const w = m(new THREE.BoxGeometry(0.22, 0.012, 0.012), 0x222222); at(w, s * 0.2, -0.08, 0.33); head.add(w); }
  if (ex.includes('tentacles')) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const t = m(new THREE.ConeGeometry(0.07, 0.45, 4), sp.body); at(t, Math.cos(a) * 0.32, 0.25, Math.sin(a) * 0.3); t.rotation.z = Math.cos(a) * 0.4; t.rotation.x = Math.PI - Math.sin(a) * 0.4; rig.add(t); }
  if (ex.includes('wings')) for (const s of [-1, 1]) { const w = m(new THREE.ConeGeometry(0.18, 0.55, 3), darker(sp.body, 0.9)); at(w, s * 0.38, 0.8, -0.12); w.rotation.z = s * 2.6; rig.add(w); }
  if (ex.includes('lava')) for (let i = 0; i < 3; i++) body.add(at(m(new THREE.IcosahedronGeometry(0.06, 0), 0xff8a20, { emissive: 0xff4a00 }), (i - 1) * 0.18, 0.1 + i * 0.08, 0.36));
  if (ex.includes('tusks')) for (const s of [-1, 1]) { const tk = m(new THREE.ConeGeometry(0.035, 0.32, 5), 0xfff8e8); tk.rotation.x = Math.PI; at(tk, s * 0.07, -0.3, 0.36); head.add(tk); }
  if (ex.includes('frostaura')) for (let i = 0; i < 5; i++) { const c = m(new THREE.OctahedronGeometry(0.07, 0), 0xbfeaff, { emissive: 0x3a8ac8 }); const a = (i / 5) * Math.PI * 2; at(c, Math.cos(a) * 0.2, 0.36 + (i % 2) * 0.05, Math.sin(a) * 0.2 - 0.04); c.scale.y = 1.8; head.add(c); }
  if (ex.includes('spark')) head.add(at(m(new THREE.OctahedronGeometry(0.09, 0), 0xfff060, { emissive: 0xaaaa00 }), 0, 0.42, 0));
  let tail = null;
  if (ex.includes('tail')) { tail = m(new THREE.ConeGeometry(0.1, 0.5, 5), sp.body); tail.rotation.x = -2.2; at(tail, 0, 0.45, -0.38); rig.add(tail); }
  if (spName === 'penguin' || spName === 'puffer') { /* inga extra */ }
  // armar och ben
  const limbCol = spName === 'crab' ? sp.body : sp.body;
  const mkArm = (s) => {
    const g = new THREE.Group(); at(g, s * 0.36 * W, 1.0, 0);
    const a = m(new THREE.CylinderGeometry(0.07, 0.085, 0.42, 5), limbCol); at(a, 0, -0.2, 0); g.add(a);
    const hand = ex.includes('claws') ? m(new THREE.ConeGeometry(0.12, 0.22, 4), sp.body) : m(new THREE.IcosahedronGeometry(0.085, 0), ex.includes('wool') ? 0x3a3a40 : sp.belly);
    at(hand, 0, -0.43, 0); g.add(hand); g.userData.hand = hand;
    rig.add(g); return g;
  };
  const armL = mkArm(1), armR = mkArm(-1);   // racketarmen är figurens högra (−x när den tittar mot +z)
  const racket = makeRacket(racketDef);
  racket.position.set(0, -0.45, 0.02); racket.rotation.x = -0.2; racket.scale.setScalar(1.35);
  armR.add(racket);
  const mkLeg = (s) => {
    const g = new THREE.Group(); at(g, s * 0.17 * W, 0.4, 0);
    const l = m(new THREE.CylinderGeometry(0.08, 0.09, 0.32, 5), darker(limbCol, 0.85)); at(l, 0, -0.16, 0); g.add(l);
    const foot = m(new THREE.BoxGeometry(0.16, 0.08, 0.24), spName === 'penguin' || spName === 'parrot' || spName === 'eagle' || spName === 'sandpiper' ? (sp.beak || 0xffa020) : darker(limbCol, 0.7)); at(foot, 0, -0.34, 0.05); g.add(foot);
    rig.add(g); return g;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  if (tint) { const band = m(new THREE.TorusGeometry(0.3, 0.05, 4, 8), tint); band.rotation.x = Math.PI / 2; at(band, 0, 0.36, 0); head.add(band); }
  // ögonbryn: bestämd blick (alla utom publiken)
  if (racketDef) for (const s of [-1, 1]) { const br = m(new THREE.BoxGeometry(0.13, 0.03, 0.03), darker(sp.head, 0.45)); br.rotation.z = s * 0.35; at(br, s * 0.13, 0.15 + (sp.extra.includes('bigeyes') ? 0.2 : 0), 0.3); head.add(br); }
  // utrustning (rivalerna): pannband, keps, solglasögon, tuppkam, axelskydd, mask, halsduk, mantel, kedja, lysande ögon
  const G = new Set(gear || []);
  const ey = sp.extra.includes('bigeyes') ? 0.25 : 0.06;
  if (G.has('headband')) { const hb = m(new THREE.TorusGeometry(0.33 * W, 0.045, 4, 10), gc); hb.rotation.x = Math.PI / 2 - 0.15; at(hb, 0, 0.17, 0); head.add(hb); const knot = m(new THREE.BoxGeometry(0.06, 0.2, 0.05), gc); knot.rotation.z = 0.5; at(knot, 0.08, 0.1, -0.34); head.add(knot); }
  if (G.has('cap')) { const c = m(new THREE.SphereGeometry(0.33, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), gc); c.scale.set(W, 0.8, 1); at(c, 0, 0.12, 0); head.add(c); const brim = m(new THREE.BoxGeometry(0.32, 0.03, 0.26), darker(gc, 0.8)); at(brim, 0, 0.14, -0.36); head.add(brim); }
  if (G.has('shades')) { const sh = m(new THREE.BoxGeometry(0.4 * W, 0.09, 0.05), 0x14141c); at(sh, 0, ey, 0.31); head.add(sh); const gl = m(new THREE.BoxGeometry(0.08, 0.02, 0.01), 0x9ad8ff, { emissive: 0x3a6a8a }); at(gl, -0.1, ey + 0.02, 0.34); head.add(gl); }
  if (G.has('mohawk')) for (let i = 0; i < 5; i++) { const c = m(new THREE.ConeGeometry(0.06, 0.26, 4), gc, { emissive: darker(gc, 0.35) }); c.rotation.x = -0.6 + i * 0.3; at(c, 0, 0.36 - Math.abs(i - 2) * 0.03, 0.2 - i * 0.1); head.add(c); }
  if (G.has('mask')) { const mk = m(new THREE.BoxGeometry(0.42 * W, 0.1, 0.06), gc); at(mk, 0, ey, 0.29); head.add(mk); }
  if (G.has('scarf')) { const sc = m(new THREE.TorusGeometry(0.26 * W, 0.07, 4, 9), gc); sc.rotation.x = Math.PI / 2; at(sc, 0, 1.08, 0); rig.add(sc); const tl = m(new THREE.BoxGeometry(0.12, 0.4, 0.04), gc); tl.rotation.x = 0.5; at(tl, 0.12, 0.95, -0.3); rig.add(tl); }
  if (G.has('pads')) for (const a of [armL, armR]) { const pd = m(new THREE.BoxGeometry(0.24, 0.12, 0.26), gc || 0x8a8a90); pd.rotation.z = 0.2 * Math.sign(a.position.x); at(pd, 0, 0.02, 0); a.add(pd); }
  if (G.has('chain')) { const ch = m(new THREE.TorusGeometry(0.24 * W, 0.035, 4, 12), 0xffd040, { emissive: 0x6a4a00 }); ch.rotation.x = Math.PI / 2 - 0.4; at(ch, 0, 1.0, 0.06); rig.add(ch); }
  let cape = null;
  if (G.has('cape')) { cape = new THREE.Group(); at(cape, 0, 1.08, -0.3); const cl = m(new THREE.BoxGeometry(0.62 * W, 0.85, 0.03), gc); at(cl, 0, -0.42, 0); cape.add(cl); rig.add(cape); }
  if (G.has('glow')) head.traverse((o) => { if (o.isMesh && o.geometry.type === 'IcosahedronGeometry' && o.material.color.getHex() === 0x1a1418) o.material = mat(0xff3020, { emissive: tint || 0xff3020 }); });
  root.userData = { rig, body, head, armL, armR, legL, legR, tail, racket, S, cape, sp: spName };
  return root;
}
// arternas egna reaktioner efter poäng (rapporten 19 dec, a12)
const REACT = { crab: 'clap', gorilla: 'slam', yak: 'slam', goat: 'slam', eagle: 'flap', sandpiper: 'flap', parrot: 'flap', toucan: 'flap', penguin: 'flap', seal: 'flap', dolphin: 'flap', octopus: 'spin', puffer: 'puff', monkey: 'hop' };
// stjärnor och blixtar runt huvudet när figuren är bedövad (a9)
function stunRing(u) {
  if (u.stars) return u.stars;
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const star = i % 2 === 0;
    const o = new THREE.Mesh(star ? new THREE.OctahedronGeometry(0.075, 0) : new THREE.BoxGeometry(0.035, 0.16, 0.035), mat(star ? 0xffe040 : 0x8ae0ff, { emissive: star ? 0xaa8800 : 0x2a7aaa }));
    const a = (i / 5) * Math.PI * 2; o.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34); if (!star) o.rotation.z = 0.5;
    g.add(o);
  }
  g.position.y = u.head.position.y + 0.42; g.visible = false;
  u.rig.add(g); u.stars = g; return g;
}

// ---------- hjältarna (människolika, low poly) ----------
// Samma delar som figurerna (rig, body, head, armL, armR, legL, legR, racket, cape) så att animCritter fungerar.
const BUILD = { normal: { sh: 0.36, ch: 0.3, wa: 0.21, lg: 0.095, hd: 0.25 }, slim: { sh: 0.32, ch: 0.26, wa: 0.18, lg: 0.082, hd: 0.245 }, bulky: { sh: 0.47, ch: 0.42, wa: 0.3, lg: 0.125, hd: 0.24 } };
export function makeHero(id, skinIdx = 0, racketDef) {
  const H = HEROES[id] || HEROES.kai, k = heroSkin(H, skinIdx), B = BUILD[H.build] || BUILD.normal;
  const G = new Set(H.gear || []);
  const glow = (c, f = 0.85) => mat(c, { emissive: darker(c, f) });
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  // ben och skor
  const mkLeg = (s) => {
    const g = new THREE.Group(); at(g, s * B.wa * 0.55, 0.56, 0);
    g.add(at(m(new THREE.CylinderGeometry(B.lg * 1.15, B.lg, 0.3, 6), k.pants), 0, -0.13, 0));
    g.add(at(m(new THREE.CylinderGeometry(B.lg, B.lg * 0.8, 0.26, 6), darker(k.pants, 0.9)), 0, -0.38, 0));
    const shoe = at(m(new THREE.BoxGeometry(B.lg * 1.9, 0.1, 0.3), k.shoe), 0, -0.52, 0.05); g.add(shoe);
    g.add(at(m(new THREE.BoxGeometry(B.lg * 1.95, 0.035, 0.31), 0xf4f4f4), 0, -0.575, 0.05));
    if (G.has('glowlines')) g.add(at(m(new THREE.BoxGeometry(0.025, 0.5, 0.025), k.glow, { emissive: k.glow }), s * B.lg * 1.05, -0.25, 0));
    rig.add(g); return g;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  // höfter och bål (V-form)
  rig.add(at(m(new THREE.CylinderGeometry(B.wa * 1.05, B.wa * 1.1, 0.16, 6), k.pants), 0, 0.6, 0));
  const body = m(jitter(new THREE.CylinderGeometry(B.ch, B.wa, 0.6, 6), 0.015, 11), k.top);
  body.scale.z = 0.72; at(body, 0, 0.97, 0); rig.add(body);
  // bröstets emblem eller kärna
  if (G.has('core')) body.add(at(m(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6), k.glow, { emissive: k.glow }), 0, 0.08, B.ch * 0.95).rotateX(Math.PI / 2));
  else { const em = m(new THREE.OctahedronGeometry(0.07, 0), k.acc); em.scale.set(1, 1.3, 0.4); at(em, 0, 0.1, B.ch * 0.92); body.add(em); }
  if (G.has('glowlines')) for (const s of [-1, 1]) body.add(at(m(new THREE.BoxGeometry(0.03, 0.55, 0.03), k.glow, { emissive: k.glow }), s * (B.ch * 0.8), 0, B.ch * 0.5));
  // bälte
  rig.add(at(m(new THREE.CylinderGeometry(B.wa * 1.08, B.wa * 1.08, 0.06, 6), k.acc), 0, 0.68, 0));
  if (G.has('plates')) {
    for (const s of [-1, 1]) rig.add(at(m(jitter(new THREE.DodecahedronGeometry(0.2, 0), 0.05, 4 + s), k.acc), s * B.sh * 0.95, 1.22, 0));
    body.add(at(m(jitter(new THREE.DodecahedronGeometry(0.2, 0), 0.04, 9), k.acc), 0, 0.12, B.ch * 0.6));
    for (let i = 0; i < 5; i++) { const cr = m(new THREE.BoxGeometry(0.03, 0.16, 0.03), k.glow, { emissive: k.glow }); cr.rotation.z = (i - 2) * 0.5; at(cr, (i - 2) * 0.09, -0.08 + (i % 2) * 0.12, B.ch * 0.74); body.add(cr); }
  }
  // armar (axel → hand); högra armen håller racketen
  const mkArm = (s) => {
    const g = new THREE.Group(); at(g, s * B.sh, 1.2, 0);
    const robot = H.head === 'robot', golem = H.head === 'golem';
    g.add(at(m(new THREE.IcosahedronGeometry(B.lg * 1.15, 0), k.top), 0, 0, 0));
    g.add(at(m(new THREE.CylinderGeometry(B.lg * 0.95, B.lg * 0.85, 0.26, 6), robot || golem ? k.top : k.top), 0, -0.14, 0));
    g.add(at(m(new THREE.CylinderGeometry(B.lg * 0.8, B.lg * 0.7, 0.26, 6), robot ? k.hair : golem ? k.acc : k.skin), 0, -0.38, 0));
    const hand = at(m(new THREE.IcosahedronGeometry(B.lg * 0.95, 0), robot ? k.acc : golem ? k.acc : k.skin), 0, -0.54, 0); g.add(hand); g.userData.hand = hand;
    if (G.has('glowlines') || H.head === 'helmet') g.add(at(m(new THREE.TorusGeometry(B.lg * 0.85, 0.022, 4, 8), k.glow, { emissive: k.glow }), 0, -0.45, 0).rotateX(Math.PI / 2));
    if (G.has('pads')) { const pd = m(new THREE.BoxGeometry(0.26, 0.1, 0.28), k.acc); pd.rotation.z = s * 0.3; at(pd, s * 0.03, 0.06, 0); g.add(pd); }
    if (G.has('shards')) for (let i = 0; i < 3; i++) { const sh = m(new THREE.OctahedronGeometry(0.07, 0), k.glow, { emissive: darker(k.glow, 0.6), transparent: true, opacity: 0.9 }); sh.scale.set(0.6, 1.8, 0.6); sh.rotation.z = s * (0.3 + i * 0.35); at(sh, s * (0.02 + i * 0.05), 0.12 + (i === 1 ? 0.06 : 0), (i - 1) * 0.07); g.add(sh); }
    rig.add(g); return g;
  };
  const armL = mkArm(1), armR = mkArm(-1);
  const racket = makeRacket(racketDef);
  racket.position.set(0, -0.56, 0.02); racket.rotation.x = -0.2; racket.scale.setScalar(1.3);
  armR.add(racket);
  // hals och huvud
  rig.add(at(m(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 6), H.head === 'robot' ? k.hair : k.skin), 0, 1.3, 0));
  const head = new THREE.Group(); at(head, 0, 1.52, 0); rig.add(head);
  const R0 = B.hd;
  const eyes = (col, emissive) => {
    for (const s of [-1, 1]) {
      const e = m(new THREE.BoxGeometry(0.055, 0.04, 0.02), col, emissive ? { emissive: col } : {}); at(e, s * 0.085, 0.0, R0 * 0.93); head.add(e);
      if (!emissive) head.add(at(m(new THREE.BoxGeometry(0.018, 0.016, 0.01), 0xffffff), s * 0.085 + 0.012, 0.008, R0 * 0.93 + 0.012));
    }
  };
  const brows = (col) => { for (const s of [-1, 1]) { const br = m(new THREE.BoxGeometry(0.09, 0.022, 0.02), col); br.rotation.z = s * 0.32; at(br, s * 0.085, 0.06, R0 * 0.9); head.add(br); } };
  if (H.head === 'robot') {
    head.add(m(new THREE.BoxGeometry(0.42, 0.36, 0.38), k.skin));
    head.add(at(m(new THREE.BoxGeometry(0.34, 0.1, 0.02), k.glow, { emissive: k.glow }), 0, 0.03, 0.2));
    for (const s of [-1, 1]) head.add(at(m(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6), k.acc), s * 0.23, 0, 0).rotateZ(Math.PI / 2));
    head.add(at(m(new THREE.BoxGeometry(0.2, 0.04, 0.02), k.acc), 0, -0.1, 0.2));
  } else if (H.head === 'golem') {
    head.add(m(jitter(new THREE.DodecahedronGeometry(0.29, 0), 0.05, 13), k.skin));
    for (const s of [-1, 1]) head.add(at(m(new THREE.BoxGeometry(0.08, 0.04, 0.02), k.glow, { emissive: k.glow }), s * 0.09, 0.02, 0.26));
    head.add(at(m(new THREE.BoxGeometry(0.16, 0.03, 0.02), k.glow, { emissive: k.glow }), 0, -0.12, 0.25));
  } else {
    const skull = m(new THREE.IcosahedronGeometry(R0, 1), k.skin); skull.scale.set(0.95, 1.05, 0.95); head.add(skull);
    head.add(at(m(new THREE.IcosahedronGeometry(0.045, 0), darker(k.skin, 0.85)), 0, -0.04, R0 * 0.97));
    for (const s of [-1, 1]) head.add(at(m(new THREE.IcosahedronGeometry(0.05, 0), k.skin), s * R0 * 0.95, -0.01, 0));
    if (H.head === 'hood' && id === 'nyx') eyes(k.glow, true); else if (H.head !== 'helmet') { eyes(0x1a1418); brows(darker(k.hair, 0.6)); }
  }
  // frisyrer
  const capTop = (col, cover = 0.55) => { const c = m(new THREE.SphereGeometry(R0 * 1.08, 8, 5, 0, Math.PI * 2, 0, Math.PI * cover), col); c.rotation.x = -0.35; at(c, 0, 0.02, -0.02); head.add(c); return c; };
  if (H.hair === 'spiky') {
    capTop(k.hair, 0.42);
    const hm = id === 'kai' ? glow(k.hair, 0.5) : mat(k.hair);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3 + (i % 3) * 0.06, 4), hm);
      at(c, Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13 - 0.05); c.rotation.z = -Math.cos(a) * 0.7; c.rotation.x = Math.sin(a) * 0.7 - 0.25; head.add(c); }
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 4), hm); at(top, 0, 0.32, -0.05); top.rotation.x = -0.4; head.add(top);
  } else if (H.hair === 'ponytail') {
    capTop(k.hair, 0.5);
    const tail = m(new THREE.ConeGeometry(0.09, 0.5, 5), k.hair); tail.rotation.x = 2.5; at(tail, 0, 0.08, -0.34); head.add(tail);
    head.add(at(m(new THREE.TorusGeometry(0.05, 0.02, 4, 6), k.acc), 0, 0.12, -0.25));
    const bang = m(new THREE.BoxGeometry(0.34, 0.07, 0.08), k.hair); bang.rotation.z = 0.25; at(bang, 0.02, 0.17, R0 * 0.78); head.add(bang);
  } else if (H.hair === 'buns') {
    capTop(k.hair, 0.5);
    for (const s of [-1, 1]) head.add(at(m(new THREE.IcosahedronGeometry(0.11, 0), k.hair), s * 0.17, 0.24, -0.04));
    const bang = m(new THREE.BoxGeometry(0.36, 0.07, 0.08), k.hair); at(bang, 0, 0.17, R0 * 0.78); head.add(bang);
  }
  // huvudbonader
  if (H.head === 'hood') {
    const top = m(new THREE.SphereGeometry(R0 * 1.22, 9, 4, 0, Math.PI * 2, 0, Math.PI * 0.36), k.hair, { side: THREE.DoubleSide });
    top.rotation.x = 0.25; at(top, 0, 0.02, -0.01); head.add(top);
    const hood = m(new THREE.SphereGeometry(R0 * 1.25, 9, 5, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.3, Math.PI * 0.45), k.hair, { side: THREE.DoubleSide });
    at(hood, 0, 0.03, -0.02); head.add(hood);
    const tip = m(new THREE.ConeGeometry(0.12, 0.3, 5), k.hair); tip.rotation.x = -2.2; at(tip, 0, 0.16, -0.3); head.add(tip);
  }
  if (H.head === 'helmet') {
    const hel = m(new THREE.SphereGeometry(R0 * 1.15, 9, 6), k.top); hel.scale.set(1, 1.02, 1.08); head.add(hel);
    const vis = m(new THREE.SphereGeometry(R0 * 1.17, 9, 4, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9 - Math.PI * 0.8, Math.PI * 0.38, Math.PI * 0.2), k.glow, { emissive: darker(k.glow, 0.7), side: THREE.DoubleSide });
    head.add(vis);
    const visor = m(new THREE.BoxGeometry(0.36, 0.1, 0.05), k.glow, { emissive: darker(k.glow, 0.7) }); at(visor, 0, 0.0, R0 * 1.08); head.add(visor);
    const fin = m(new THREE.BoxGeometry(0.04, 0.12, 0.4), k.acc); at(fin, 0, R0 * 1.1, -0.04); head.add(fin);
  }
  if (H.head === 'kabuto') {
    const dome = m(new THREE.SphereGeometry(R0 * 1.15, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), k.top); at(dome, 0, 0.03, 0); head.add(dome);
    for (const s of [-1, 1]) { const fl = m(new THREE.BoxGeometry(0.06, 0.2, 0.3), k.top); fl.rotation.z = s * 0.5; at(fl, s * 0.3, -0.02, -0.04); head.add(fl); }
    const horn = m(new THREE.TorusGeometry(0.2, 0.03, 4, 10, Math.PI), k.acc, { emissive: darker(k.acc, 0.3) }); at(horn, 0, 0.2, 0.2); head.add(horn);
    head.add(at(m(new THREE.OctahedronGeometry(0.05, 0), k.glow, { emissive: k.glow }), 0, 0.18, 0.27));
  }
  // utrustning på huvudet
  if (G.has('mask')) { const mk = m(new THREE.CylinderGeometry(R0 * 1.0, R0 * 0.85, 0.15, 8, 1, true, -1.3, 2.6), id === 'yuki' ? k.acc : darker(k.pants, 0.8), { side: THREE.DoubleSide }); at(mk, 0, -0.1, 0.01); head.add(mk); }
  if (G.has('stars')) for (const s of [-1, 1]) { const st = m(new THREE.CircleGeometry(0.075, 5), k.acc, { emissive: darker(k.acc, 0.5), side: THREE.DoubleSide }); at(st, s * 0.09, 0.0, R0 * 0.98); st.rotation.z = Math.PI / 2; head.add(st); }
  if (G.has('stars')) head.add(at(m(new THREE.BoxGeometry(0.06, 0.02, 0.02), k.acc), 0, 0.0, R0 * 0.99));
  if (G.has('headphones')) {
    const band = m(new THREE.TorusGeometry(R0 * 1.12, 0.025, 4, 10, Math.PI), k.acc); at(band, 0, 0.02, 0); head.add(band);
    for (const s of [-1, 1]) head.add(at(m(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 7), k.acc), s * R0 * 1.08, 0, 0).rotateZ(Math.PI / 2));
    for (const s of [-1, 1]) head.add(at(m(new THREE.CylinderGeometry(0.05, 0.05, 0.075, 7), k.glow, { emissive: darker(k.glow, 0.6) }), s * R0 * 1.09, 0, 0).rotateZ(Math.PI / 2));
  }
  if (G.has('antenna')) { head.add(at(m(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), k.acc), 0.12, 0.28, 0)); head.add(at(m(new THREE.IcosahedronGeometry(0.04, 0), k.glow, { emissive: k.glow }), 0.12, 0.4, 0)); }
  if (G.has('scarf')) { const sc = m(new THREE.TorusGeometry(0.13, 0.055, 4, 9), k.acc); sc.rotation.x = Math.PI / 2; at(sc, 0, 1.31, 0); rig.add(sc); const tl = m(new THREE.BoxGeometry(0.1, 0.42, 0.03), k.acc); tl.rotation.x = 0.6; at(tl, 0.07, 1.16, -0.22); rig.add(tl); }
  let cape = null;
  if (G.has('cape')) { cape = new THREE.Group(); at(cape, 0, 1.25, -B.ch * 0.72); const cl = m(new THREE.CylinderGeometry(B.sh * 0.55, B.sh * 0.95, 0.85, 5, 1, true, Math.PI * 0.6, Math.PI * 0.8), k.acc, { side: THREE.DoubleSide }); cl.scale.z = 0.5; at(cl, 0, -0.42, 0.05); cape.add(cl);
     rig.add(cape); }
  rig.scale.setScalar(1);
  root.userData = { rig, body, head, armL, armR, legL, legR, tail: null, racket, S: 1, cape, hero: id };
  return root;
}
// en figur ur en CHARS-post (hjälte eller monster) eller en rival
// Mästarseriens guldkant: en guldring runt figurens fötter (n = antal öar med guld, fler ringar)
export function addGoldEdge(fig, n = 1) {
  for (let i = 0; i < Math.min(2, n); i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.62 + i * 0.13, 0.045, 5, 28), new THREE.MeshBasicMaterial({ color: i ? 0xfff0a0 : 0xffc830 }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.04; r.name = 'goldedge'; fig.add(r);
  }
  return fig;
}
export function makeFigure(def, racketDef, skinIdx = 0) {
  if (def.hero) return makeHero(def.hero, skinIdx, racketDef);
  return makeCritter(def.sp, racketDef, def.boss ? (def.tint || def.gc) : null, def.gear, def.gc);
}

// animera figuren. st: { run (0–1 fart), t (tid), swing (0–1 slagets fas, -1 = inget), side (1 forehand, -1 backhand), cheer, sad }
export function animCritter(o, st) {
  const u = o.userData, t = st.t;
  const run = Math.min(1, st.run || 0);
  const ph = t * 12;
  u.legL.rotation.x = Math.sin(ph) * 0.8 * run;
  u.legR.rotation.x = -Math.sin(ph) * 0.8 * run;
  u.rig.position.y = Math.abs(Math.sin(ph)) * 0.08 * run + (st.cheer ? Math.abs(Math.sin(t * 9)) * 0.3 : 0);
  u.body.rotation.z = Math.sin(t * 2) * 0.03;
  u.head.rotation.x = st.sad ? 0.45 : Math.sin(t * 1.7) * 0.05;
  u.armL.rotation.x = -Math.sin(ph) * 0.6 * run;
  u.armL.rotation.z = st.cheer ? -2.6 + Math.sin(t * 9) * 0.3 : -0.15;
  if (u.tail) u.tail.rotation.y = Math.sin(t * 5) * 0.4;
  if (u.cape) u.cape.rotation.x = 0.15 + run * 0.7 + Math.sin(t * 6) * 0.06;
  u.rig.rotation.z = 0; u.rig.scale.setScalar(u.S || 1);
  // serven: vänstra armen kastar upp bollen och racketen går upp bakom huvudet (a6)
  if (st.toss >= 0 && st.swing < 0) {
    const k = Math.min(1, st.toss * 2.2);
    u.armL.rotation.x = -2.9 * Math.min(1, st.toss * 3.5) + (st.toss > 0.5 ? (st.toss - 0.5) * 2.4 : 0);
    u.armL.rotation.z = -0.15;
    u.armR.rotation.x = -3.3 * k; u.armR.rotation.y = 0.2; u.armR.rotation.z = 0.35 + 0.35 * k;
    u.rig.rotation.y = 0.35 * k;
    u.legL.rotation.x = -0.25 * k;
  } else if (st.swing >= 0 && st.over) {
    // slaget ovanifrån: racketen kommer ner framför kroppen
    const s = st.swing, e = 1 - (1 - s) * (1 - s);
    u.armR.rotation.x = -3.3 + 3.0 * e; u.armR.rotation.y = 0.2 - 0.6 * e; u.armR.rotation.z = 0.7 - 0.5 * e;
    u.armL.rotation.x = -1.2 * (1 - e); u.armL.rotation.z = -0.15;
    u.rig.rotation.y = 0.35 - 0.7 * e;
    u.rig.position.y += Math.sin(Math.PI * Math.min(1, s * 1.6)) * 0.12;
  } else if (st.swing >= 0) {
    // slaget: armen dras bakåt och sveper fram över kroppen
    const s = st.swing, side = st.side || 1;
    const back = s < 0.35 ? s / 0.35 : 1 - (s - 0.35) / 0.65;
    u.armR.rotation.x = -1.4 * (s < 0.35 ? back : 1) + (s >= 0.35 ? 1.4 * (1 - back) * 0.4 : 0);
    u.armR.rotation.y = side * (s < 0.35 ? 1.2 * back : 1.2 - 2.8 * ((s - 0.35) / 0.65));
    u.armR.rotation.z = side > 0 ? 0.5 + back * 0.6 : -0.2;
    u.rig.rotation.y = side * (s < 0.35 ? 0.5 * back : 0.5 - 1.1 * ((s - 0.35) / 0.65));
    // sträckning mot en boll långt bort, med ett litet hopp (a10)
    const r = st.reach || 0;
    if (r > 0) {
      const h = Math.sin(Math.PI * Math.min(1, s * 1.3));
      u.rig.position.y += h * 0.32 * r;
      u.rig.rotation.z = side * 0.42 * r * h;
      u.armR.rotation.z += side * 0.5 * r;
      u.legL.rotation.x = -0.6 * r * h; u.legR.rotation.x = 0.5 * r * h;
    }
  } else {
    u.armR.rotation.x = st.cheer ? -2.8 : -0.5 + Math.sin(t * 1.5) * 0.05;
    u.armR.rotation.y = 0.2; u.armR.rotation.z = st.cheer ? 0.3 : 0.35;
    // sidosteg: kroppen vänds åt det håll figuren springer (a10)
    u.rig.rotation.y += ((st.turn || 0) - u.rig.rotation.y) * 0.2;
  }
  // bedövad: stjärnor och blixtar runt huvudet och en vinglande figur (a9)
  if (st.stun > 0 || u.stars) {
    const g = stunRing(u); g.visible = st.stun > 0;
    if (g.visible) {
      g.rotation.y = t * 7;
      u.rig.rotation.z = Math.sin(t * 11) * 0.2;
      u.head.rotation.z = Math.sin(t * 11 + 1) * 0.25;
      u.armL.rotation.z = -0.5 + Math.sin(t * 9) * 0.3;
    } else u.head.rotation.z = 0;
  }
  // arternas egna reaktioner efter poängen (a12)
  const re = (st.cheer || st.sad) && st.swing < 0 && REACT[u.sp];
  if (re) {
    const c = !!st.cheer, w = Math.sin(t * 14);
    if (re === 'clap') {
      // krabban klickar med klorna ovanför huvudet, eller hänger med dem
      u.armL.rotation.x = u.armR.rotation.x = c ? -2.5 : -0.2;
      u.armL.rotation.z = c ? -0.5 - w * 0.45 : -0.05; u.armR.rotation.z = c ? 0.5 + w * 0.45 : 0.05;
      if (!c) u.rig.rotation.y = Math.sin(t * 3) * 0.3;
    } else if (re === 'slam') {
      // gorillan slår i marken med båda armarna (jubel) eller sjunker ihop
      const p = Math.max(0, Math.sin(t * 7));
      if (c) { u.armL.rotation.x = u.armR.rotation.x = -2.6 + p * 2.9; u.rig.position.y = Math.abs(Math.sin(t * 7)) * 0.2; u.body.rotation.x = p * 0.3; }
      else { u.armL.rotation.x = u.armR.rotation.x = 0.25; u.body.rotation.x = 0.35; u.rig.position.y = 0; }
    } else if (re === 'flap') {
      // fåglarna flaxar med vingarna, eller låter dem hänga
      u.armL.rotation.x = u.armR.rotation.x = 0;
      u.armL.rotation.z = c ? -1.3 - w * 0.9 : -0.1; u.armR.rotation.z = c ? 1.3 + w * 0.9 : 0.1;
      if (c) u.rig.position.y = Math.abs(w) * 0.18;
    } else if (re === 'spin') {
      u.rig.rotation.y = c ? t * 9 : Math.sin(t * 2) * 0.2;
    } else if (re === 'puff') {
      u.rig.scale.setScalar((u.S || 1) * (c ? 1 + Math.abs(Math.sin(t * 6)) * 0.3 : 0.85));
    } else if (re === 'hop') {
      if (c) { u.rig.position.y = Math.abs(Math.sin(t * 10)) * 0.4; u.armL.rotation.z = -2.4 + w * 0.5; u.armR.rotation.x = -2.6; }
    }
  } else if (u.sp) u.body.rotation.x = 0;
  // hjältenivå 3: jubel efter vunnen poäng – ett snurrhopp med båda armarna upp
  if (st.flair > 0 && st.swing < 0) {
    const k = 1 - st.flair;
    u.rig.rotation.y = k * Math.PI * 2; u.rig.position.y += Math.sin(Math.PI * k) * 0.55;
    u.armL.rotation.x = -2.9; u.armL.rotation.z = -0.4; u.armR.rotation.x = -2.9; u.armR.rotation.z = 0.4; u.fl = true;
  } else if (u.fl) { u.rig.rotation.y = 0; u.fl = false; }
}

// ---------- miljön ----------
export function makePalm(seed = 1, h = 3.2) {
  const g = new THREE.Group();
  const segs = 6, lean = ((seed * 37) % 10) / 10 - 0.5;
  for (let i = 0; i < segs; i++) {
    const s = m(new THREE.CylinderGeometry(0.13 - i * 0.012, 0.16 - i * 0.012, h / segs + 0.04, 6), i % 2 ? 0x8a6a44 : 0x9a7a50);
    at(s, lean * i * i * 0.04, (i + 0.5) * h / segs, 0); s.rotation.z = -lean * i * 0.07; g.add(s);
  }
  const top = new THREE.Vector3(lean * segs * segs * 0.04, h, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed;
    const leaf = m(new THREE.ConeGeometry(0.28, 1.7, 3), i % 2 ? 0x2f9a3f : 0x3fb04a);
    leaf.position.copy(top); leaf.position.x += Math.cos(a) * 0.65; leaf.position.z += Math.sin(a) * 0.65; leaf.position.y -= 0.15;
    leaf.rotation.order = 'YXZ'; leaf.rotation.y = -a + Math.PI / 2; leaf.rotation.x = 0; leaf.rotation.z = 1.9;
    leaf.scale.set(1, 1, 0.35); g.add(leaf);
  }
  for (let i = 0; i < 3; i++) { const c = m(new THREE.IcosahedronGeometry(0.12, 0), 0x6a4a2a); c.position.copy(top); c.position.x += Math.cos(i * 2.1) * 0.15; c.position.z += Math.sin(i * 2.1) * 0.15; c.position.y -= 0.2; g.add(c); }
  return g;
}
export function makeRock(color = 0x8a8a90, s = 1, seed = 3) {
  const r = m(jitter(new THREE.DodecahedronGeometry(0.6 * s, 0), 0.18 * s, seed), color); r.scale.y = 0.7; return r;
}
export function makeBush(color = 0x3a9a3a, s = 1, seed = 5) { return m(jitter(new THREE.IcosahedronGeometry(0.5 * s, 0), 0.15 * s, seed), color); }
export function makeCloud(color = 0xffffff, s = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) g.add(at(m(new THREE.IcosahedronGeometry((0.6 + (i % 3) * 0.25) * s, 0), color), (i - 2) * 0.7 * s, Math.sin(i * 2) * 0.2 * s, Math.cos(i * 3) * 0.3 * s));
  return g;
}
export function makeCoral(color, s = 1, seed = 2) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const c = m(new THREE.ConeGeometry(0.12 * s, (0.6 + (i * seed % 3) * 0.3) * s, 5), color); at(c, Math.cos(i * 1.7 + seed) * 0.2 * s, 0.3 * s, Math.sin(i * 1.7 + seed) * 0.2 * s); c.rotation.z = (i - 1.5) * 0.25; g.add(c); }
  return g;
}
export function makeTorch() {
  const g = new THREE.Group();
  g.add(at(m(new THREE.CylinderGeometry(0.05, 0.07, 1.4, 5), 0x6a4a2a), 0, 0.7, 0));
  const f = at(m(new THREE.ConeGeometry(0.13, 0.35, 5), 0xffa020, { emissive: 0xff6000 }), 0, 1.55, 0); g.add(f); g.userData.flame = f;
  return g;
}
export { jitter, darker };
