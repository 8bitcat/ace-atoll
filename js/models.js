// Low poly-modellerna, byggda i kod: figurerna (djur från ön), racketar, palmer, stenar, moln m.m.
// Platta ytor (flatShading), få hörn och en färg per del. Ingen bildfil, inga köpta modeller.
import * as THREE from 'three';
import { SPECIES } from './data.js';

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
export function makeCritter(spName, racketDef, tint) {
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
  root.userData = { rig, body, head, armL, armR, legL, legR, tail, racket, S };
  return root;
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
  // slaget: armen dras bakåt och sveper fram över kroppen
  if (st.swing >= 0) {
    const s = st.swing, side = st.side || 1;
    const back = s < 0.35 ? s / 0.35 : 1 - (s - 0.35) / 0.65;
    u.armR.rotation.x = -1.4 * (s < 0.35 ? back : 1) + (s >= 0.35 ? 1.4 * (1 - back) * 0.4 : 0);
    u.armR.rotation.y = side * (s < 0.35 ? 1.2 * back : 1.2 - 2.8 * ((s - 0.35) / 0.65));
    u.armR.rotation.z = side > 0 ? 0.5 + back * 0.6 : -0.2;
    u.rig.rotation.y = side * (s < 0.35 ? 0.5 * back : 0.5 - 1.1 * ((s - 0.35) / 0.65));
  } else {
    u.armR.rotation.x = st.cheer ? -2.8 : -0.5 + Math.sin(t * 1.5) * 0.05;
    u.armR.rotation.y = 0.2; u.armR.rotation.z = st.cheer ? 0.3 : 0.35;
    u.rig.rotation.y *= 0.85;
  }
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
