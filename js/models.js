// Low poly-modellerna, skulpterade i kod: hjältarna, djuren, racketarna och utrustningen. Ingen bildfil, inga köpta modeller.
// Varje rörlig del (kropp, huvud, armar, ben, svans) byggs med Bit (poly.js) till en mesh med färg per fasett.
import * as THREE from 'three';
import { SPECIES, HEROES, heroSkin } from './data.js';
import { Bit, FM, VM, GM, loft, tube, plate, blade, box, wedge, ico, octa, dode, cone, cyl, ring, jitter, star, ngon, mix, darker, lighter, flatten } from './poly.js';

const mats = new Map();
export function mat(color, opts = {}) {
  const k = color + JSON.stringify(opts);
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }));
  return mats.get(k);
}
const grp = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const PI = Math.PI;

// ---------- racket ----------
// Alla racketar har samma mått (greppet i origo, ramen kring y = 0,58). Varje modell har sina egna detaljer på ramen.
const STR = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
export function makeRacket(r = { col: 0xb08050, str: 0xf4ead0 }) {
  const g = new THREE.Group(), b = new Bit(), c = r.col, grip = darker(mix(c, 0x3a2a2a, 0.55), 0.7);
  b.add(cyl(0.052, 0.058, 0.04, 6), darker(c, 0.55), { p: [0, 0.0, 0] });
  for (let i = 0; i < 5; i++) b.add(cyl(0.04, 0.044, 0.056, 6), i % 2 ? lighter(grip, 0.16) : grip, { p: [0, 0.045 + i * 0.054, 0], r: [0, i * 0.5, 0], vary: 0.03 });
  b.add(cyl(0.05, 0.05, 0.022, 6), lighter(c, 0.35), { p: [0, 0.315, 0] });
  for (const s of [-1, 1]) b.add(tube([[s * 0.012, 0.32, 0], [s * 0.05, 0.38, 0], [s * 0.1, 0.43, 0]], [0.024, 0.022, 0.022], 5), c);
  const E = [], N = 16; for (let i = 0; i <= N; i++) { const a = -PI / 2 + i / N * PI * 2; E.push([Math.cos(a) * 0.172, 0.595 + Math.sin(a) * 0.208, 0]); }
  b.add(tube(E, 0.029, 5), (x, y) => (y > 0.7 ? lighter(c, 0.3) : Math.abs(x) > 0.15 ? c : darker(c, 0.88)));
  const st = new Bit(), sc = lighter(r.str, 0.35);
  for (let i = -3; i <= 3; i++) { const x = i * 0.041, h = Math.sqrt(1 - (x / 0.16) ** 2) * 0.195; b.add(box(0.007, h * 2, 0.007), sc, { p: [x, 0.595, 0], vary: 0, shade: 0 }); }
  for (let i = -4; i <= 4; i++) { const y = i * 0.041, w = Math.sqrt(1 - (y / 0.195) ** 2) * 0.16; b.add(box(w * 2, 0.007, 0.007), sc, { p: [0, 0.595 + y, 0], vary: 0, shade: 0 }); }
  st.add(plate(ngon(0.16, 14, 0.195), 0.004), r.str, { p: [0, 0.595, 0], vary: 0.05 });
  const rimAt = (a, k = 1) => [Math.cos(a) * 0.18 * k, 0.595 + Math.sin(a) * 0.216 * k, 0];
  const id = r.id;
  if (id === 'driftwood') for (const a of [0.5, 2.4, 3.7]) b.add(ico(0.034), 0x8a5e38, { p: rimAt(a), s: [1, 1, 1.2] });
  if (id === 'palm') for (const a of [1.57, 0.9, 2.24]) b.add(blade(0.17, 0.05, 0.4, 3), 0x58c860, { p: rimAt(a, 1.02), r: [0, 0, a] });
  if (id === 'boulder') for (let i = 0; i < 7; i++) b.add(jitter(dode(0.046), 0.018, i + 2), i % 2 ? 0x9a8a7a : 0x7a6a5e, { p: rimAt(0.2 + i * 0.45) });
  if (id === 'coral') for (const a of [0.4, 1.1, 2.0, 2.7]) b.add(tube([[0, 0, 0], [0.04, 0.06, 0], [0.03, 0.12, 0]], [0.022, 0.018, 0.012], 5), 0xff9aa6, { p: rimAt(a), r: [0, 0, a - PI / 2] });
  if (id === 'ghostwood') { for (const s of [-1, 1]) b.add(tube([[0, 0, 0], [s * 0.05, 0.07, 0], [s * 0.02, 0.15, 0]], [0.024, 0.017, 0.004], 5), 0x8a78b8, { p: rimAt(PI / 2 - s * 0.6) }); b.add(octa(0.03), 0xd0a0ff, { p: [0, 0.4, 0], glow: 1 }); }
  if (id === 'obsidian') for (let i = 0; i < 5; i++) b.add(cone(0.03, 0.11, 4), i % 2 ? 0xff9a30 : 0x3a3046, { p: rimAt(0.3 + i * 0.63, 1.12), r: [0, 0, 0.3 + i * 0.63 - PI / 2], glow: i % 2 });
  if (id === 'starfish') { b.add(plate(star(0.085, 0.036), 0.05, 0.4), 0xff8a3a, { p: [0, 0.83, 0] }); for (const s of [-1, 1]) b.add(plate(star(0.05, 0.022), 0.045, 0.4), 0xffd060, { p: rimAt(PI / 2 - s * 0.95, 1.03) }); }
  if (id === 'pearl') for (let i = 0; i < 9; i++) b.add(ico(0.026, 1), i % 2 ? 0xffffff : 0xd8ecff, { p: rimAt(i * PI / 8, 1.03), shade: 0.05 });
  if (id === 'sunflare') for (let i = 0; i < 7; i++) b.add(cone(0.028, i % 2 ? 0.09 : 0.14, 4), i % 2 ? 0xffe070 : 0xff8a20, { p: rimAt(0.15 + i * 0.475, 1.18), r: [0, 0, 0.15 + i * 0.475 - PI / 2], glow: i % 2 === 0 });
  if (id === 'stormcaller') for (const s of [-1, 1]) b.add(plate([[0, 0], [0.06, 0.02], [0.05, 0.07], [0.12, 0.09], [0.02, 0.2], [0.035, 0.11], [-0.02, 0.1]], 0.03), 0xb8f0ff, { p: rimAt(PI / 2 - s * 0.7, 1.0), s: [s, 1, 1], glow: 1 });
  if (id === 'goldace') { for (let i = -1; i <= 1; i++) b.add(cone(0.034, 0.12 + (i ? 0 : 0.03), 4), 0xffe070, { p: [i * 0.07, 0.86 - Math.abs(i) * 0.015, 0], r: [0, 0, -i * 0.25] }); b.add(octa(0.032), 0xff5a6a, { p: [0, 0.8, 0.02], glow: 1 }); for (const a of [0.2, PI - 0.2]) b.add(ico(0.03), 0xffffff, { p: rimAt(a) }); }
  b.build(FM, g); const face = st.build(STR, g).children.at(-1); face.castShadow = false; face.receiveShadow = false; g.userData.face = face;
  return g;
}

// ---------- ansiktsdelar ----------
// ett öga som sitter platt på ansiktet: vita, iris, pupill och en ljuspunkt. o: { r, iris, look, glow, lid }
function eye(b, x, y, z, o = {}) {
  const r = o.r || 0.055, ry = r * (o.tall || 1.2), yaw = o.yaw ?? x * 1.3;
  const e = (geo, c, dx, dy, dz, op = {}) => b.add(geo, c, { p: [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y + dy, z + dz * Math.cos(yaw) - dx * Math.sin(yaw)], r: [0, yaw, 0], vary: 0, shade: 0, ...op });
  if (o.glow != null) { e(plate(ngon(r * 1.05, 6, ry * 0.8), 0.03), o.glow, 0, 0, 0.008, { glow: 1 }); e(plate(ngon(r * 0.4, 5), 0.02), 0xffffff, 0, 0, 0.018, { glow: 1 }); return; }
  e(plate(ngon(r, 8, ry), 0.028), o.white ?? 0xffffff, 0, 0, 0.004);
  const lx = -Math.sign(x) * r * (o.look ?? 0.16);
  e(plate(ngon(r * 0.66, 8, ry * 0.72), 0.014), o.iris ?? 0x4a2c1c, lx, -r * 0.04, 0.019);
  e(plate(ngon(r * 0.36, 6, ry * 0.42), 0.012), 0x120c14, lx, -r * 0.04, 0.025);
  e(plate(ngon(r * 0.2, 5), 0.01), 0xffffff, lx + r * 0.22, r * 0.32, 0.031, { glow: 1 });
}
const brow = (b, x, y, z, c, tilt = 0.3, w = 0.11) => b.add(wedge(w, 0.032, 0.035, 0.85), c, { p: [x, y, z], r: [0, x * 1.3, Math.sign(x) * tilt], shade: 0 });

// ---------- djuren ----------
// Returnerar en grupp med delarna som animeras: body, head, armL, armR (håller racketen), legL, legR, tail.
const BIRD = new Set(['parrot', 'sandpiper', 'eagle', 'penguin', 'toucan']);
const FLIP = new Set(['dolphin', 'seal', 'walrus']);
const FUR = new Set(['otter', 'monkey', 'fox', 'arcticfox', 'gorilla', 'polarbear', 'yak']);
export function makeCritter(spName, racketDef, tint, gear = [], gc = 0xff4a3a) {
  const sp = SPECIES[spName] || SPECIES.otter, S = sp.size || 1, W = sp.wide || 1, slim = sp.slim || 1, X = sp.extra;
  const G = new Set(gear || []), root = new THREE.Group(), rig = new THREE.Group(); root.add(rig); rig.scale.setScalar(S);
  const bc = sp.body, hc = sp.head, be = sp.belly, dk = darker(bc, 0.62), bird = BIRD.has(spName), flip = FLIP.has(spName);
  const glowEye = G.has('glow') ? mix(tint || 0xff3020, 0xffffff, 0.15) : null;
  const inRival = !!racketDef;

  // kroppen: päronform med mage i egen färg på de främre fasetterna
  const body = grp(rig, 0, 0.72, 0), B = new Bit();
  const w = 0.36 * W * slim, belly = (x, y, z, nx, ny, nz) => (nz > 0.62 && y > -0.36 && y < 0.3 && Math.abs(x) < w * 0.75 ? be : y < -0.3 ? darker(bc, 0.88) : bc);
  if (spName === 'crab') {
    B.add(loft([[-0.3, 0.24, 0.2], [-0.16, 0.42, 0.33], [0.02, 0.54, 0.4], [0.16, 0.5, 0.37], [0.3, 0.34, 0.26], [0.36, 0.16, 0.12]], 12), (x, y, z, nx, ny, nz) => (y < -0.06 ? be : bc));
    for (let i = 0; i < 7; i++) B.add(cone(0.035, 0.09, 4), 0xffb48a, { p: [Math.cos(0.35 + i * 0.41) * 0.5, 0.09, Math.sin(0.35 + i * 0.41) * 0.37], r: [PI / 2 - 0.3, 0, -PI / 2 + 0.35 + i * 0.41] });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) B.add(tube([[s * 0.36, -0.08, 0.06 - i * 0.2], [s * 0.6, 0.02 - i * 0.05, 0.08 - i * 0.24], [s * 0.7, -0.24 - i * 0.03, 0.1 - i * 0.26]], [0.05, 0.042, 0.012], 5), i ? darker(bc, 0.8) : darker(bc, 0.9));
    for (const [x, z] of [[-0.2, -0.14], [0.17, -0.2], [0.02, -0.26]]) B.add(ico(0.06), 0xff9a78, { p: [x, 0.27, z], s: [1, 0.5, 1] });
  } else if (spName === 'puffer') {
    B.add(loft([[-0.38, 0.14, 0.13], [-0.28, 0.32, 0.3], [-0.08, 0.45, 0.42], [0.12, 0.46, 0.43], [0.3, 0.36, 0.33], [0.42, 0.16, 0.14]], 12), (x, y, z, nx, ny, nz) => (nz > 0.45 && y < 0.2 || y < -0.2 ? be : bc));
    for (let i = 0; i < 22; i++) { const a = i * 2.4, y = -0.26 + (i / 22) * 0.6, R = Math.sqrt(Math.max(0.04, 1 - (y / 0.46) ** 2)) * 0.45; if (Math.sin(a) > 0.55) continue; B.add(cone(0.035, 0.14, 4), 0xc88a18, { p: [Math.cos(a) * R, y, Math.sin(a) * R], r: [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5] }); }
  } else if (spName === 'octopus') {
    B.add(loft([[-0.3, 0.34, 0.32], [-0.12, 0.3, 0.27], [0.1, 0.26, 0.23], [0.34, 0.2, 0.18]], 10), belly);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.39, c = Math.cos(a), s = Math.sin(a), k = i % 2 ? 1 : -1, q = [-s * 0.1 * k, c * 0.1 * k];
      B.add(tube([[c * 0.24, -0.22, s * 0.22], [c * 0.42, -0.4, s * 0.4], [c * 0.58 + q[0], -0.62, s * 0.54 + q[1]], [c * 0.74 + q[0] * 2, -0.6, s * 0.7 + q[1] * 2], [c * 0.76 + q[0] * 3, -0.48, s * 0.72 + q[1] * 3]], [0.12, 0.105, 0.082, 0.055, 0.02], 6), (x, y, z, nx, ny) => (ny < -0.35 ? be : bc));
      B.add(ico(0.03), be, { p: [c * 0.52, -0.46, s * 0.5], s: [1, 0.6, 1] }); }
  } else {
    B.add(loft([[-0.4, w * 0.62, w * 0.58], [-0.3, w * 0.98, w * 0.88], [-0.1, w * 1.1, w * 0.98], [0.12, w * 0.98, w * 0.84], [0.3, w * 0.78, w * 0.66], [0.42, w * 0.5, w * 0.44]], 12), belly);
    // hals- och bröstpäls
    if (FUR.has(spName)) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36 + PI / 2; B.add(cone(0.075, 0.2, 4), i % 2 ? be : lighter(be, 0.25), { p: [Math.cos(a) * w * 0.62, 0.27, Math.sin(a) * w * 0.62], r: [PI - 0.35 * Math.sin(a), 0, 0.35 * Math.cos(a)] }); }
    if (bird) for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r % 2; i++) B.add(cone(0.05, 0.1, 3), r % 2 ? lighter(be, 0.3) : darker(be, 0.93), { p: [(i - (3 - r % 2) / 2) * 0.12, 0.16 - r * 0.14, w * (0.76 + r * 0.09)], r: [PI + 0.15, 0, 0], s: [1, 1, 0.5] });
  }
  if (X.includes('wool')) for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -0.32 + i / 26 * 0.66, R = w * (0.98 - Math.abs(y + 0.05) * 0.55); if (Math.sin(a) > 0.8 && y < 0.1) continue; B.add(jitter(ico(0.13), 0.03, i), i % 3 ? bc : 0xffffff, { p: [Math.cos(a) * R, y, Math.sin(a) * R], shade: 0.1 }); }
  if (X.includes('shell')) {
    const sc = sp.shell; B.add(loft([[-0.36, 0.3, 0.1, -0.24], [-0.26, 0.44, 0.2, -0.22], [0.02, 0.48, 0.3, -0.2], [0.26, 0.38, 0.24, -0.18], [0.4, 0.18, 0.12, -0.16]], 10), (x, y, z) => (y < -0.28 || y > 0.33 ? 0xe0c078 : sc));
    for (const [x, y, z, r] of [[0, 0.04, -0.49, 0.13], [-0.22, 0.14, -0.42, 0.1], [0.22, 0.14, -0.42, 0.1], [-0.2, -0.12, -0.42, 0.1], [0.2, -0.12, -0.42, 0.1], [0, 0.26, -0.41, 0.09]]) B.add(plate(ngon(r, 6), 0.06, 0.3), lighter(sc, 0.22), { p: [x, y, z], r: [y * 0.6, x * -1.2 + PI, 0] });
  }
  if (X.includes('fin')) B.add(plate([[0, -0.12], [0.3, -0.06], [0.16, 0.16], [0, 0.18]], 0.06, 0.3), darker(bc, 0.85), { p: [0, 0.16, -0.24], r: [0, PI / 2, 0] });
  if (X.includes('spikes') && spName !== 'puffer') for (let i = 0; i < 5; i++) B.add(cone(0.07, 0.2 - Math.abs(i - 2) * 0.02, 4), i % 2 ? sp.spots || dk : lighter(sp.spots || dk, 0.2), { p: [0, -0.2 + i * 0.14, -w * 0.9 + i * 0.025], r: [-1.1, 0, 0] });
  if (spName === 'salamander') for (const [x, y, z] of [[-0.22, 0.14, 0.18], [0.24, 0.02, 0.2], [-0.3, -0.1, 0.1], [0.28, -0.2, 0.12]]) B.add(ico(0.05), 0x5a2010, { p: [x, y, z], s: [1, 1, 0.5] });
  if (X.includes('lava')) { for (const [a, b2] of [[[-0.2, 0.2], [-0.08, 0.02]], [[-0.08, 0.02], [-0.16, -0.16]], [[0.22, 0.16], [0.1, -0.02]], [[0.1, -0.02], [0.18, -0.2]], [[-0.08, 0.02], [0.1, -0.02]]]) B.add(tube([[a[0], a[1], w * 0.93], [b2[0], b2[1], w * 1.0]], 0.022, 4), 0xff8a20, { glow: 1 }); }
  if (X.includes('mane')) for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; B.add(cone(0.1, 0.4, 4), i % 2 ? darker(bc, 0.75) : darker(bc, 0.95), { p: [Math.cos(a) * w * 0.98, -0.2 - (i % 3) * 0.04, Math.sin(a) * w * 0.88], r: [PI, 0, 0] }); }

  // huvudet
  const head = grp(rig, 0, 1.32, 0), H = new Bit(), hw = 0.34 * Math.sqrt(W) * (X.includes('tentacles') ? 1.12 : 1);
  const faceC = (x, y, z, nx, ny, nz) => (sp.face && nz > 0.45 && y < 0.17 && y > -0.2 ? sp.face : spName === 'penguin' && nz > 0.5 && y < 0.14 ? 0xf6f6f0 : (spName === 'fox' || spName === 'otter' || spName === 'seal') && nz > 0.25 && y < -0.06 ? be : hc);
  if (spName === 'octopus') { H.add(loft([[-0.26, 0.24, 0.22], [-0.1, 0.36, 0.33], [0.14, 0.42, 0.38, -0.02], [0.36, 0.36, 0.33, -0.06], [0.52, 0.18, 0.17, -0.1]], 12), (x, y) => (y > 0.32 ? lighter(hc, 0.12) : hc)); for (const [x, y, z] of [[-0.24, 0.32, 0.2], [0.27, 0.24, 0.22], [0.12, 0.42, 0.16], [-0.34, 0.1, 0.08]]) H.add(ico(0.055), 0xc890e8, { p: [x, y, z], s: [1, 1, 0.6] }); }
  else if (spName === 'crab') H.add(loft([[-0.3, 0.34, 0.26], [-0.2, 0.22, 0.18], [-0.12, 0.1, 0.08]], 10), bc);
  else if (spName === 'frog') H.add(loft([[-0.26, 0.22, 0.2], [-0.14, 0.38, 0.32, 0.03], [-0.02, 0.4, 0.34, 0.03], [0.14, 0.32, 0.27], [0.24, 0.16, 0.14]], 12), (x, y, z) => (y < -0.08 ? be : hc));
  else H.add(loft([[-0.31, hw * 0.42, hw * 0.4, 0.03], [-0.2, hw * 0.86, hw * 0.82, 0.02], [-0.02, hw * 1.04, hw * 0.98], [0.15, hw * 0.94, hw * 0.9], [0.27, hw * 0.62, hw * 0.6, -0.02], [0.33, hw * 0.25, hw * 0.24, -0.02]], 12), faceC);
  if (spName === 'fox' || spName === 'arcticfox') for (const s of [-1, 1]) for (let i = 0; i < 2; i++) H.add(cone(0.1 - i * 0.02, 0.24, 4), i ? be : hc, { p: [s * (hw * 0.98), -0.08 - i * 0.08, 0.02 + i * 0.03], r: [0, 0, -s * (2.0 + i * 0.25)] });
  // ögonen
  const bigE = X.includes('bigeyes'), stalk = X.includes('stalks'), ey = stalk ? 0.2 : bigE ? 0.2 : spName === 'octopus' ? 0.02 : 0.05;
  const ex = stalk ? 0.15 : bigE ? 0.2 : spName === 'octopus' ? 0.17 : 0.135 * Math.sqrt(W), ez = stalk ? 0.2 : bigE ? 0.17 : spName === 'octopus' ? 0.35 : hw * 0.93, er = stalk ? 0.075 : bigE ? 0.085 : spName === 'octopus' ? 0.08 : inRival ? 0.062 : 0.058;
  const IRIS = { parrot: 0x1a3a6a, eagle: 0xd08a10, fox: 0x7a4a10, arcticfox: 0x2a7ac8, goat: 0xb07a18, frog: 0x8a6a10, lizard: 0xc85a10, salamander: 0x8a1a1a, octopus: 0xb0205a, penguin: 0x2a4a7a, polarbear: 0x2a4a7a, dolphin: 0x1a4a7a };
  for (const s of [-1, 1]) {
    if (stalk) { H.add(tube([[s * 0.1, -0.16, 0.12], [s * 0.15, 0.02, 0.13], [s * ex, 0.16, 0.13]], [0.045, 0.036, 0.04], 6), bc); H.add(ico(0.1, 1), bc, { p: [s * ex, ey, 0.12] }); }
    if (bigE) H.add(ico(0.125, 1), hc, { p: [s * ex, ey, 0.08] });
    const dark = spName === 'sheep' || spName === 'gorilla' || spName === 'goat' || spName === 'yak' || spName === 'penguin';
    if (dark && glowEye == null && spName !== 'penguin') H.add(plate(ngon(er * 1.3, 8, er * 1.5), 0.02), lighter(hc, 0.18), { p: [s * ex, ey, ez - 0.012], r: [0, s * ex * 1.3, 0], shade: 0 });
    eye(H, s * ex, ey, ez, { r: er, iris: IRIS[spName], glow: glowEye });
    if (inRival) brow(H, s * ex, ey + er * 1.75, ez + (spName === 'gorilla' ? 0.05 : 0.012), stalk ? darker(bc, 0.55) : spName === 'penguin' || spName === 'sheep' ? 0x9aa0b0 : darker(hc, 0.42), G.has('glow') ? 0.5 : 0.34, er * 2.2);
  }
  // nos, mun, näbb
  const mouth = (y, z, w2 = 0.12, c = 0x3a1a1a) => { H.add(plate([[-w2 / 2, 0], [-w2 / 4, -0.028], [w2 / 4, -0.028], [w2 / 2, 0], [w2 / 4, -0.012], [-w2 / 4, -0.012]], 0.02), c, { p: [0, y, z], shade: 0, vary: 0 }); };
  if (sp.snout === 'beak') {
    const hook = spName === 'parrot' || spName === 'eagle', L = spName === 'sandpiper' ? 0.42 : 0.24, bw = spName === 'sandpiper' ? 0.05 : 0.095, bk = sp.beak;
    if (hook) { H.add(tube([[0, 0.0, hw * 0.78], [0, 0.0, hw * 0.78 + 0.16], [0, -0.07, hw * 0.78 + 0.24], [0, -0.16, hw * 0.78 + 0.22]], [0.1, 0.085, 0.05, 0.012], 6), (x, y) => (y < -0.1 ? darker(bk, 0.72) : bk)); H.add(tube([[0, -0.09, hw * 0.74], [0, -0.12, hw * 0.74 + 0.16]], [0.065, 0.02], 5), darker(bk, 0.75)); }
    else { H.add(tube([[0, -0.03, hw * 0.75], [0, -0.05, hw * 0.75 + L]], [bw, 0.008], 6), bk, { s: [1.15, 1, 1] }); H.add(tube([[0, -0.08, hw * 0.75], [0, -0.08, hw * 0.75 + L * 0.8]], [bw * 0.7, 0.008], 5), darker(bk, 0.72)); }
  } else if (spName === 'gorilla' || spName === 'monkey') {
    const go = spName === 'gorilla', fc = go ? 0x8a7a80 : sp.face;
    H.add(loft([[-0.17, 0.1, 0.07], [-0.09, 0.2, 0.13], [0.01, 0.19, 0.12], [0.08, 0.1, 0.06]], 10), fc, { p: [0, -0.1, hw * 0.8], s: go ? [1.15, 1, 1.1] : [0.86, 0.86, 0.95] });
    H.add(wedge(go ? 0.17 : 0.09, 0.05, 0.05, 0.7), darker(fc, go ? 0.55 : 0.75), { p: [0, -0.035, hw * 0.8 + 0.115] }); for (const s of [-1, 1]) H.add(ico(go ? 0.026 : 0.016), 0x1a1216, { p: [s * (go ? 0.045 : 0.022), -0.045, hw * 0.8 + 0.14] });
    H.add(box(go ? 0.28 : 0.19, 0.016, 0.02), 0x2a1418, { p: [0, -0.15, hw * 0.8 + (go ? 0.135 : 0.105)], shade: 0 }); for (const s of [-1, 1]) if (go) H.add(cone(0.025, 0.06, 4), 0xfff6e8, { p: [s * 0.09, -0.125, hw * 0.8 + 0.135] });
    if (go) { H.add(loft([[0.05, hw * 1.07, hw * 1.0], [0.12, hw * 1.05, hw * 1.06], [0.17, hw * 0.92, hw * 0.92]], 12), hc); H.add(loft([[0.1, 0.13, 0.26, -0.04], [0.36, 0.09, 0.2, -0.05], [0.46, 0.03, 0.1, -0.07]], 8), darker(hc, 0.85)); }
  } else if (sp.snout === 'muzzle') {
    const mc = spName === 'gorilla' ? sp.face : spName === 'polarbear' ? 0xffffff : be, big = spName === 'gorilla' || spName === 'yak' || spName === 'walrus' || spName === 'polarbear' ? 1.25 : 1;
    if (spName === 'walrus') for (const s of [-1, 1]) H.add(loft([[-0.12, 0.05], [-0.04, 0.12, 0.1], [0.06, 0.1, 0.09], [0.1, 0.04]], 8), be, { p: [s * 0.09, -0.12, hw * 0.96] });
    else H.add(loft([[-0.1, 0.06, 0.05], [-0.05, 0.125, 0.11], [0.04, 0.12, 0.1], [0.09, 0.06, 0.05]], 8), mc, { p: [0, -0.12, hw * 0.88], s: [big, big, big] });
    H.add(wedge(0.095 * big, 0.06 * big, 0.06, 1.35), sp.nose || 0x222222, { p: [0, -0.055, hw * 0.88 + 0.105 * big], r: [0.25, 0, 0] });
    H.add(box(0.03, 0.012, 0.01), 0xffffff, { p: [-0.018, -0.04, hw * 0.88 + 0.14 * big], glow: 1 });
    mouth(-0.145 * big, hw * 0.88 + 0.105 * big, 0.11 * big);
  } else if (sp.snout === 'snout') {
    const long = spName === 'fox' || spName === 'arcticfox' ? 0.3 : spName === 'dolphin' ? 0.3 : 0.2, r0 = spName === 'turtle' || spName === 'salamander' || spName === 'lizard' ? 0.17 : 0.13;
    H.add(tube([[0, -0.09, hw * 0.7], [0, -0.1, hw * 0.7 + long * 0.6], [0, -0.11, hw * 0.7 + long], [0, -0.11, hw * 0.7 + long + 0.02]], [r0, r0 * 0.72, r0 * 0.5, r0 * 0.3], 8), (x, y, z, nx, ny) => (ny < -0.25 ? be : hc), { s: [1.15, 1, 1] });
    if (spName === 'turtle' || spName === 'salamander' || spName === 'lizard' || spName === 'dolphin') { for (const s of [-1, 1]) if (spName !== 'dolphin') H.add(ico(0.016), sp.nose, { p: [s * 0.045, -0.06, hw * 0.7 + long + 0.0] }); H.add(box(r0 * 1.5, 0.012, 0.03), darker(hc, 0.5), { p: [0, -0.145, hw * 0.7 + long * 0.75], shade: 0 }); }
    else H.add(ico(0.045), sp.nose || 0x222222, { p: [0, -0.075, hw * 0.7 + long + 0.02], s: [1.2, 0.9, 1] });
  } else if (spName === 'frog') { H.add(box(0.46, 0.014, 0.02), darker(hc, 0.45), { p: [0, -0.085, 0.345], shade: 0 }); for (const s of [-1, 1]) { H.add(box(0.2, 0.014, 0.02), darker(hc, 0.45), { p: [s * 0.27, -0.07, 0.25], r: [0, s * 0.95, s * 0.12], shade: 0 }); H.add(ico(0.014), dk, { p: [s * 0.04, 0.0, 0.36] }); } }
  else if (spName === 'crab') { B.add(plate([[-0.16, 0.03], [-0.08, -0.05], [0.08, -0.05], [0.16, 0.03], [0.08, 0.0], [-0.08, 0.0]], 0.03), 0x5a1410, { p: [0, 0.12, 0.385], shade: 0 }); for (const s of [-1, 1]) B.add(ico(0.045), 0xff9a78, { p: [s * 0.24, 0.13, 0.32], s: [1, 0.7, 0.4] }); }
  else if (spName === 'puffer') { H.add(ring(0.06, 0.03, 8, 5), 0xf08a6a, { p: [0, -0.13, hw * 0.98] }); H.add(plate(ngon(0.05, 8), 0.02), 0x5a2020, { p: [0, -0.13, hw * 0.98] }); }
  else if (spName === 'octopus') mouth(-0.13, 0.35, 0.17, 0x3a0a3a);
  if (!inRival || spName === 'seal' || spName === 'otter') for (const s of [-1, 1]) if (FUR.has(spName) || flip) H.add(ico(0.035), mix(hc, 0xff7a7a, 0.4), { p: [s * hw * 0.72, -0.07, hw * 0.7], s: [1, 0.7, 0.4] });
  // öron
  if (sp.ears === 'round') for (const s of [-1, 1]) { const ape = spName === 'monkey' || spName === 'gorilla', R = spName === 'monkey' ? 0.13 : spName === 'gorilla' ? 0.075 : 0.1, x = s * hw * (ape ? 1.1 : 0.76), y = ape ? 0.04 : 0.25; H.add(plate(ngon(R, 8), 0.07, 0.25), hc, { p: [x, y, -0.03], r: [0, -s * 0.25, 0] }); H.add(plate(ngon(R * 0.6, 7), 0.03), spName === 'gorilla' ? sp.face : mix(be, 0xff8a7a, 0.3), { p: [x, y - 0.005, 0.015], r: [0, -s * 0.25, 0] }); }
  if (sp.ears === 'pointy') for (const s of [-1, 1]) { H.add(cone(0.12, 0.32, 4), (x, y) => (y > 0.47 ? 0x3a2420 : hc), { p: [s * 0.2, 0.36, -0.02], r: [0, PI / 4, -s * 0.22], s: [1, 1, 0.8] }); H.add(cone(0.07, 0.2, 3), 0xffd8c8, { p: [s * 0.195, 0.33, 0.055], r: [-0.12, 0, -s * 0.22], s: [1, 1, 0.5] }); }
  if (sp.ears === 'long') for (const s of [-1, 1]) { const E = [[0, 0.05], [0.16, 0.085], [0.32, 0.0], [0.36, -0.1], [0.2, -0.1], [0, -0.04]]; H.add(plate(E, 0.06, 0.2), lighter(hc, 0.12), { p: [s * hw * 0.86, 0.1, -0.02], r: [0.1, 0, -s * 0.3], s: [s, 1, 1] }); H.add(plate(E, 0.03), 0xe8a8a0, { p: [s * hw * 0.93, 0.09, 0.012], r: [0.1, 0, -s * 0.3], s: [s * 0.72, 0.6, 1] }); }
  // kam, horn, krona, päls
  if (X.includes('crest')) for (let i = 0; i < 4; i++) H.add(blade(0.3 - i * 0.03, 0.05, 0.5, 3), i % 2 ? (sp.beak || 0xffcc33) : darker(hc, 0.92), { p: [0, 0.28 - i * 0.05, 0.06 - i * 0.1], r: [0, PI / 2, 1.9 - i * 0.05] });
  if (X.includes('horns')) for (const s of [-1, 1]) { const yk = spName === 'yak', hr = sp.horn, P = yk ? [[s * 0.24, 0.2, 0], [s * 0.46, 0.22, 0.02], [s * 0.6, 0.38, 0.04], [s * 0.54, 0.58, 0.02]] : [[s * 0.13, 0.24, 0.02], [s * 0.2, 0.44, -0.04], [s * 0.34, 0.5, -0.18], [s * 0.42, 0.38, -0.28], [s * 0.38, 0.26, -0.26]]; H.add(tube(P, yk ? [0.095, 0.085, 0.06, 0.012] : [0.075, 0.068, 0.058, 0.04, 0.01], 6), (x, y) => (Math.floor(Math.hypot(x, y) * 14) % 2 ? hr : darker(hr, 0.84))); }
  if (X.includes('mane')) for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.4; H.add(cone(0.09, 0.32, 4), i % 2 ? darker(bc, 0.8) : lighter(bc, 0.12), { p: [Math.sin(a) * 0.22, 0.24 - Math.abs(i - 4) * 0.015, 0.1 - Math.abs(i - 4) * 0.05], r: [2.5, 0, -a * 0.7] }); }
  if (X.includes('wool')) for (let i = 0; i < 9; i++) H.add(jitter(ico(0.12), 0.03, i + 3), i % 2 ? bc : 0xffffff, { p: [Math.cos(i * 2.4) * 0.16, 0.26 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.14 - 0.02] });
  if (spName === 'goat') H.add(tube([[0, -0.2, 0.3], [0, -0.32, 0.33], [0, -0.46, 0.28]], [0.07, 0.055, 0.004], 5), 0xb8b8c0);
  if (X.includes('whiskers')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) H.add(box(0.2, 0.009, 0.009), spName === 'seal' ? 0x3a4450 : 0x5a3a2a, { p: [s * 0.2, -0.09 - i * 0.03, hw * 0.96], r: [0, s * 0.35, s * (0.16 - i * 0.16)], shade: 0 });
  if (X.includes('tusks')) for (const s of [-1, 1]) H.add(tube([[s * 0.085, -0.18, 0.36], [s * 0.095, -0.36, 0.39], [s * 0.08, -0.52, 0.34]], [0.042, 0.036, 0.008], 6), 0xfff8e4);
  if (X.includes('spark')) H.add(plate([[0, 0], [0.07, 0.03], [0.05, 0.09], [0.12, 0.12], [-0.01, 0.28], [0.02, 0.15], [-0.05, 0.13]], 0.05), 0xfff060, { p: [-0.02, 0.3, 0], glow: 1 });
  if (X.includes('frostaura')) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; H.add(octa(0.07), i % 2 ? 0xe8fbff : 0x8ad8ff, { p: [Math.cos(a) * 0.23, 0.36 + (i % 2) * 0.04, Math.sin(a) * 0.23 - 0.03], s: [0.75, i % 2 ? 2.4 : 1.8, 0.75], glow: i % 2 }); }
  if (X.includes('crown')) { H.add(loft([[0, 0.19, 0.18], [0.07, 0.205, 0.195]], 10), 0xf0a820, { p: [0, 0.44, -0.07] }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; H.add(cone(0.055, 0.17, 4), 0xffd040, { p: [Math.cos(a) * 0.185, 0.58, Math.sin(a) * 0.175 - 0.07] }); H.add(ico(0.026), i % 2 ? 0xff5a8a : 0x5ae0ff, { p: [Math.cos(a) * 0.19, 0.67, Math.sin(a) * 0.18 - 0.07], glow: 1 }); } }

  // armar: vingar, fenor, klor eller tassar
  const mkArm = (s) => {
    const g = grp(rig, s * 0.36 * W * (spName === 'crab' ? 1.05 : 1), 1.0, 0), A = new Bit(), hand = new THREE.Object3D(); hand.position.set(0, -0.43, 0); g.add(hand); g.userData.hand = hand;
    if (bird) {
      A.add(loft([[-0.42, 0.05, 0.07], [-0.24, 0.07, 0.15], [-0.04, 0.085, 0.16], [0.06, 0.05, 0.08]], 8), darker(bc, 0.9));
      for (let i = 0; i < 4; i++) A.add(blade(0.3 - i * 0.03, 0.065, 0.3, 3), i % 2 ? darker(bc, 0.72) : spName === 'parrot' ? 0x2a7ae0 : darker(bc, 0.82), { p: [s * 0.03, -0.18 - i * 0.05, -0.06 - i * 0.035], r: [0, 0, -PI / 2 + s * 0.12] });
    } else if (flip) A.add(loft([[-0.5, 0.05, 0.04, 0.03], [-0.38, 0.07, 0.13, 0.01], [-0.18, 0.075, 0.12], [0.04, 0.075, 0.09]], 8), (x, y) => (y < -0.36 ? darker(bc, 0.8) : bc));
    else {
      const big = spName === 'gorilla' || spName === 'polarbear' || spName === 'yak' ? 1.35 : 1, c = X.includes('wool') ? 0x4a4a52 : bc;
      A.add(loft([[-0.4, 0.062 * big], [-0.24, 0.082 * big], [-0.06, 0.09 * big], [0.05, 0.05 * big]], 7), c);
      if (X.includes('claws')) {
        A.add(ico(0.12, 1), bc, { p: [0, -0.42, 0], s: [1, 1.1, 0.8] });
        A.add(tube([[0.03, -0.46, 0], [0.13, -0.58, 0.01], [0.09, -0.74, 0.02], [0.0, -0.78, 0.02]], [0.09, 0.09, 0.055, 0.01], 6), (x, y) => (y < -0.68 ? 0xffd0b0 : bc), { s: [s, 1, 1] });
        A.add(tube([[-0.05, -0.46, 0], [-0.11, -0.56, 0], [-0.06, -0.68, 0]], [0.06, 0.05, 0.01], 5), darker(bc, 0.85), { s: [s, 1, 1] });
      } else { A.add(loft([[-0.52, 0.045 * big], [-0.46, 0.085 * big, 0.08 * big], [-0.38, 0.075 * big]], 7), X.includes('wool') ? 0x2e2e34 : spName === 'gorilla' ? sp.face : sp.snout === 'snout' && !FUR.has(spName) ? darker(bc, 0.85) : be); A.add(ico(0.035 * big), X.includes('wool') ? 0x2e2e34 : darker(be, 0.85), { p: [-s * 0.065 * big, -0.44, 0.04] }); }
      if (spName === 'yak' || spName === 'gorilla' || spName === 'polarbear') for (let i = 0; i < 4; i++) A.add(cone(0.05, 0.16, 4), darker(c, 0.85 + (i % 2) * 0.15), { p: [s * 0.09, -0.1 - i * 0.07, (i % 2 - 0.5) * 0.08], r: [PI, 0, s * 0.3] });
    }
    if (inRival && !G.has('pads') && !X.includes('claws')) A.add(cyl(0.088, 0.088, 0.075, 8), tint || gc || 0xffffff, { p: [0, bird ? -0.3 : -0.33, 0], s: [1, 1, bird ? 1.5 : flip ? 1.4 : 1] });
    if (G.has('pads')) { const pc = gc || 0x8a8a90; A.add(loft([[-0.09, 0.15, 0.16], [0.02, 0.18, 0.18], [0.1, 0.12, 0.13], [0.13, 0.04]], 8), pc, { p: [s * 0.03, 0.03, 0], r: [0, 0, -s * 0.2] }); A.add(loft([[-0.03, 0.165, 0.175], [0.01, 0.17, 0.18]], 8), lighter(pc, 0.4), { p: [s * 0.03, -0.05, 0], r: [0, 0, -s * 0.2] }); A.add(cone(0.05, 0.18, 5), 0xf4ead0, { p: [s * 0.13, 0.12, 0], r: [0, 0, -s * 0.9] }); }
    A.build(FM, g); return g;
  };
  const armL = mkArm(1), armR = mkArm(-1);   // racketarmen är figurens högra (−x när den tittar mot +z)
  const racket = makeRacket(racketDef); racket.position.set(0, -0.45, 0.02); racket.rotation.x = -0.2; racket.scale.setScalar(1.35); armR.add(racket);

  // ben
  const mkLeg = (s) => {
    const g = grp(rig, s * 0.17 * W, 0.4, 0), L = new Bit();
    if (spName !== 'octopus') {
      const big = W > 1.1 ? 1.2 : 1, fc = bird ? (sp.beak && spName !== 'sandpiper' ? sp.beak : 0xe08a30) : darker(X.includes('wool') ? 0x4a4a52 : bc, 0.72);
      if (bird) { L.add(loft([[-0.12, 0.06], [0.04, 0.1]], 7), bc); L.add(cyl(0.028, 0.028, 0.26, 5), fc, { p: [0, -0.2, 0] }); for (let i = -1; i <= 1; i++) L.add(tube([[0, -0.345, 0.0], [i * 0.075, -0.35, 0.17]], [0.032, 0.018], 5), fc); L.add(tube([[0, -0.345, 0], [0, -0.35, -0.08]], [0.03, 0.012], 5), fc); }
      else { L.add(loft([[-0.3, 0.07 * big], [-0.16, 0.085 * big], [0.05, 0.11 * big]], 7), X.includes('wool') ? 0x4a4a52 : darker(bc, 0.9)); if (flip || spName === 'frog' || spName === 'puffer') L.add(plate([[-0.06, -0.08], [0.06, -0.08], [0.13, 0.2], [0.05, 0.17], [0, 0.23], [-0.05, 0.17], [-0.13, 0.2]], 0.05, 0.2), fc, { p: [0, -0.35, 0], r: [PI / 2, 0, 0], s: [1, 1, 1] }); else if (spName === 'goat' || spName === 'yak' || spName === 'sheep') { L.add(loft([[-0.38, 0.105 * big, 0.115 * big, 0.02], [-0.25, 0.075 * big]], 7), 0x2a2428); L.add(box(0.012, 0.1, 0.05), 0x0e0a0c, { p: [0, -0.33, 0.1 * big] }); L.add(loft([[-0.26, 0.1 * big], [-0.19, 0.105 * big]], 7), X.includes('wool') ? bc : lighter(bc, 0.2)); } else { L.add(loft([[-0.38, 0.1 * big, 0.15 * big, 0.05], [-0.33, 0.1 * big, 0.15 * big, 0.05], [-0.27, 0.07 * big, 0.08 * big, 0.01]], 8), fc); for (let i = -1; i <= 1; i++) L.add(ico(0.034 * big), spName === 'polarbear' || spName === 'gorilla' ? 0x2a2a30 : lighter(fc, 0.25), { p: [i * 0.055 * big, -0.352, 0.05 + 0.14 * big] }); } }
    }
    L.build(FM, g); return g;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);

  // svans
  let tail = null;
  if (X.includes('tail') || flip || spName === 'turtle' || spName === 'monkey') {
    tail = grp(rig, 0, 0.5, -0.26 * W); const T = new Bit();
    if (spName === 'fox' || spName === 'arcticfox') T.add(tube([[0, 0, 0], [0, -0.06, -0.2], [0, 0.04, -0.42], [0, 0.26, -0.56], [0, 0.46, -0.58]], [0.06, 0.13, 0.17, 0.13, 0.01], 8), (x, y) => (y > 0.24 ? (spName === 'fox' ? 0xfff4e4 : 0xb8d8f0) : bc));
    else if (bird) for (let i = -2; i <= 2; i++) T.add(blade(0.42 - Math.abs(i) * 0.05, 0.065, 0.3, 3), i % 2 ? darker(bc, 0.75) : spName === 'parrot' ? 0xe8433b : bc, { p: [i * 0.045, 0.05, 0], r: [0, PI / 2 + i * 0.2, -0.45] });
    else if (flip) { T.add(tube([[0, 0.02, 0.05], [0, -0.1, -0.2], [0, -0.14, -0.4]], [0.14, 0.09, 0.05], 7), bc); for (const s of [-1, 1]) T.add(plate([[0, 0.04], [0.22, -0.1], [0.1, -0.12], [0, -0.05]], 0.05, 0.2), darker(bc, 0.82), { p: [0, -0.15, -0.38], r: [-PI / 2, 0, 0], s: [s, 1, 1] }); }
    else if (spName === 'monkey') T.add(tube([[0, 0, 0], [0, -0.12, -0.22], [0.04, 0.02, -0.44], [0.08, 0.26, -0.46], [0.02, 0.38, -0.36], [-0.04, 0.32, -0.28]], [0.05, 0.045, 0.042, 0.04, 0.036, 0.02], 6), bc);
    else if (spName === 'turtle') T.add(cone(0.06, 0.18, 5), bc, { p: [0, -0.14, -0.1], r: [-2.2, 0, 0] });
    else T.add(tube([[0, 0, 0.02], [0, -0.16, -0.2], [0, -0.2, -0.44], [0, -0.1, -0.66]], spName === 'otter' ? [0.12, 0.1, 0.075, 0.03] : [0.12, 0.085, 0.05, 0.008], 7), (x, y, z) => (X.includes('spikes') && Math.floor(z * 10) % 2 ? sp.spots || darker(bc, 0.75) : bc));
    T.build(FM, tail);
  }
  if (X.includes('wings')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.add(blade(0.46 - i * 0.07, 0.09, 0.5, 4), i % 2 ? darker(bc, 0.8) : darker(bc, 1.05), { p: [s * 0.2, 0.2 - i * 0.12, -0.24], r: [0, s > 0 ? 0.6 : PI - 0.6, 0.35 - i * 0.2] });

  // utrustningen
  if (tint && !X.includes('crown') && !X.includes('frostaura') && !stalk) { H.add(loft([[0, hw * 1.0, hw * 0.96], [0.075, hw * 0.96, hw * 0.92]], 12), tint, { p: [0, 0.13, 0] }); H.add(octa(0.055), 0xfff4c0, { p: [0, 0.17, hw * 0.98], glow: 1, s: [1, 1.2, 0.5] }); }
  if (G.has('headband')) { H.add(loft([[0, hw * 1.02, hw * 0.98], [0.085, hw * 0.98, hw * 0.94]], 12), (x, y) => (y > 0.185 ? lighter(gc, 0.3) : gc), { p: [0, 0.12, 0] }); for (const s of [0, 1]) H.add(blade(0.3, 0.045, 0.8, 3), s ? darker(gc, 0.85) : gc, { p: [0.03 - s * 0.06, 0.16, -hw * 0.94], r: [0, PI / 2 + (s ? 0.35 : -0.25), -0.5] }); }
  if (G.has('cap')) { H.add(loft([[0.08, hw * 1.06, hw * 1.02], [0.2, hw * 1.0, hw * 0.96], [0.33, hw * 0.66, hw * 0.63], [0.37, hw * 0.2]], 10), (x, y, z, nx) => (Math.abs(nx) > 0.6 ? darker(gc, 0.88) : gc)); H.add(ico(0.035), 0xffffff, { p: [0, 0.38, 0] }); H.add(plate([[-0.2, 0], [0.2, 0], [0.17, 0.16], [0, 0.22], [-0.17, 0.16]], 0.035, 0.1), darker(gc, 0.82), { p: [0, 0.12, hw * 0.86], r: [PI / 2 + 0.12, 0, 0] }); H.add(plate(ngon(0.055, 8), 0.03), 0xe8ff3a, { p: [0, 0.23, hw * 0.9], r: [-0.35, 0, 0] }); }
  if (G.has('shades')) { for (const s of [-1, 1]) { H.add(plate([[-0.09, 0.05], [0.09, 0.055], [0.085, -0.02], [0.03, -0.065], [-0.05, -0.06], [-0.09, -0.01]], 0.04, 0.12), 0x15151f, { p: [s * ex, ey, ez + 0.035], r: [0, s * 0.18, 0], s: [s, 1, 1], shade: 0 }); H.add(plate([[-0.05, 0.03], [-0.02, 0.03], [-0.045, -0.02], [-0.065, -0.02]], 0.01), 0x9adcff, { p: [s * ex + 0.01, ey, ez + 0.06], r: [0, s * 0.18, 0], glow: 1 }); H.add(tube([[s * (ex + 0.075), ey + 0.03, ez + 0.02], [s * hw * 1.04, ey + 0.03, hw * 0.3], [s * hw * 1.0, ey, -0.04]], 0.016, 4), gc && gc !== 0xff4a3a ? gc : 0x2a2a38); } H.add(box(0.1, 0.025, 0.03), gc && gc !== 0xff4a3a ? gc : 0x2a2a38, { p: [0, ey + 0.03, ez + 0.045] }); }
  if (G.has('mohawk')) for (let i = 0; i < 6; i++) H.add(cone(0.075, 0.34 - Math.abs(i - 2) * 0.03, 4), i % 2 ? gc : lighter(gc, 0.35), { p: [0, 0.36 - Math.abs(i - 2) * 0.03, 0.2 - i * 0.095], r: [0.55 - i * 0.28, PI / 4, 0], s: [0.55, 1, 1] });
  if (G.has('mask')) { for (const s of [-1, 1]) { H.add(plate([[0.03, 0.05], [0.22, 0.085], [0.2, -0.04], [0.04, -0.05]], 0.03, 0.1), gc, { p: [0, ey, ez - 0.012], r: [0, s * 0.35, 0], s: [s, 1, 1] }); eye(H, s * ex, ey, ez + 0.012, { r: er * 0.85, iris: IRIS[spName], glow: glowEye }); } H.add(loft([[0, hw * 1.03, hw * 0.99], [0.05, hw * 1.02, hw * 0.98]], 12), (x, y, z) => (z > hw * 0.5 ? gc : darker(gc, 0.85)), { p: [0, ey, 0] }); }
  if (G.has('scarf')) { B.add(loft([[0, 0.25 * W, 0.23], [0.07, 0.29 * W, 0.27], [0.15, 0.24 * W, 0.22]], 10), (x, y, z) => (Math.floor(Math.atan2(z, x) * 3) % 2 ? gc : lighter(gc, 0.3)), { p: [0, 0.3, 0.01] }); for (let i = 0; i < 2; i++) B.add(blade(0.46, 0.065, 0.4, 4, 0.1), i ? lighter(gc, 0.3) : gc, { p: [0.12 - i * 0.05, 0.36, -0.2], r: [0, PI / 2 - 0.3 + i * 0.4, -0.55] }); }
  if (G.has('chain')) { for (let i = 0; i < 13; i++) { const a = -0.15 + i / 12 * (PI + 0.3); B.add(octa(0.045), i % 2 ? 0xffd040 : 0xffb020, { p: [Math.cos(a) * w * 0.82, 0.3 - Math.sin(a) * 0.12, Math.sin(a) * w * 0.86] }); } B.add(plate(star(0.12, 0.055), 0.05, 0.35), 0xffe060, { p: [0, 0.07, w * 1.04] }); }
  let cape = null;
  if (G.has('cape')) {
    cape = grp(rig, 0, 1.08, -0.3); const C = new Bit(), cw = 0.33 * W;
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * cw * 0.5; C.add(wedge(cw * 0.56, 0.9, 0.05, 0.66, 0.8), i % 2 ? darker(gc, 0.8) : gc, { p: [x * 1.12, -0.44, (i % 2) * 0.03 - 0.02], r: [0, 0, x * 0.28] }); C.add(cone(cw * 0.27, 0.16, 4), i % 2 ? darker(gc, 0.7) : darker(gc, 0.9), { p: [x * 1.42, -0.95, (i % 2) * 0.03 - 0.02], r: [PI, PI / 4, 0], s: [1, 1, 0.2] }); }
    C.build(FM, cape); for (const s of [-1, 1]) B.add(ico(0.06), 0xffd040, { p: [s * w * 0.68, 0.32, 0.08] });
  }
  B.build(FM, body); H.build(FM, head);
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
// Samma delar som djuren (rig, body, head, armL, armR, legL, legR, racket, cape) så att animCritter fungerar.
const BUILD = { normal: { sh: 0.34, ch: 0.29, wa: 0.2, lg: 0.094 }, slim: { sh: 0.305, ch: 0.25, wa: 0.172, lg: 0.082 }, bulky: { sh: 0.47, ch: 0.42, wa: 0.31, lg: 0.135 } };
// vem som har shorts, åtsittande byxor, dräkt, robotben eller stenben
const LEGS = { kai: 'shorts', lani: 'skirt', mika: 'skirt', yuki: 'wrap', nyx: 'suit', jet: 'suit', ronin: 'hakama', bolt9: 'robot', rex: 'stone' };
export function makeHero(id, skinIdx = 0, racketDef) {
  const H = HEROES[id] || HEROES.kai, k = heroSkin(H, skinIdx), B = BUILD[H.build] || BUILD.normal, legs = LEGS[id] || 'shorts';
  const G = new Set(H.gear || []), robot = H.head === 'robot', golem = H.head === 'golem';
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const topL = lighter(k.top, 0.3), topD = darker(k.top, 0.7), pantD = darker(k.pants, 0.75), pantL = lighter(k.pants, 0.18), skinD = darker(k.skin, 0.82);

  // ---- ben och skor ----
  const mkLeg = (s) => {
    const g = grp(rig, s * B.wa * 0.56, 0.56, 0), L = new Bit(), r = B.lg;
    if (legs === 'robot') {
      L.add(loft([[-0.24, r * 0.95], [-0.05, r * 1.25], [0.06, r * 0.9]], 6), k.pants); L.add(ico(r * 0.95), k.hair, { p: [0, -0.27, 0] }); L.add(cyl(0.05, 0.05, r * 2.3, 6), k.acc, { p: [0, -0.27, 0], r: [0, 0, PI / 2] });
      L.add(loft([[-0.5, r * 1.35, r * 1.45], [-0.36, r * 1.1, r * 1.2], [-0.29, r * 0.7]], 6), k.top); L.add(box(0.05, 0.12, 0.02), k.glow, { p: [0, -0.42, r * 1.22], glow: 1 });
      L.add(wedge(r * 2.7, 0.1, 0.32, 0.8, 0.75), k.shoe, { p: [0, -0.55, 0.05] });
    } else if (legs === 'stone') {
      L.add(jitter(dode(r * 1.35), 0.04, 3 + s), k.pants, { p: [0, -0.1, 0], s: [1, 1.1, 1] }); L.add(jitter(dode(r * 1.3), 0.04, 6 + s), k.top, { p: [0, -0.33, 0], s: [1, 1.1, 1] }); L.add(jitter(box(r * 2.5, 0.16, 0.36), 0.04, 8 + s), k.shoe, { p: [0, -0.51, 0.05] });
      for (let i = -1; i <= 1; i++) L.add(ico(0.045), k.acc, { p: [i * 0.085, -0.53, 0.23] }); L.add(box(r * 1.5, 0.022, 0.02), k.glow, { p: [0, -0.215, r * 0.98], r: [0, 0, 0.2 * s], glow: 1 });
    } else {
      if (legs === 'shorts' || legs === 'skirt') {
        L.add(loft([[-0.33, r * 0.74], [-0.24, r * 0.82], [-0.08, r * 0.98], [0.05, r]], 8), k.skin);
        if (legs === 'shorts') L.add(loft([[-0.2, r * 1.38, r * 1.4], [-0.02, r * 1.28, r * 1.3], [0.06, r * 1.1]], 8), (x, y, z, nx) => (nx * s > 0.75 ? k.acc : k.pants));
        else L.add(loft([[-0.12, r * 1.12], [0.04, r * 1.08]], 8), pantD);
        L.add(loft([[-0.47, r * 0.62, r * 0.66, -0.005], [-0.36, r * 0.84, r * 0.9, -0.012], [-0.29, r * 0.72]], 8), k.skin);
        L.add(loft([[-0.49, r * 0.74], [-0.38, r * 0.86, r * 0.92, -0.01]], 8), 0xfaf6ee); L.add(loft([[-0.405, r * 0.9, r * 0.96, -0.01], [-0.38, r * 0.92, r * 0.98, -0.01]], 8), k.acc);
      } else {
        const pc = k.pants;
        L.add(loft([[-0.28, r * 0.88], [-0.08, r * 1.12], [0.06, r * 1.08]], 8), pc); L.add(loft([[-0.5, r * 0.72], [-0.36, r * 0.92, r * 0.98, -0.01], [-0.26, r * 0.86]], 8), legs === 'hakama' ? pantD : pc);
        if (legs === 'hakama') L.add(loft([[-0.32, r * 1.55, r * 1.6], [0.04, r * 1.2]], 7), (x, y, z) => (Math.floor(Math.atan2(z, x) * 2.4) % 2 ? k.pants : pantL));
        if (legs === 'wrap') for (let i = 0; i < 4; i++) L.add(loft([[0, r * 0.93, r], [0.028, r * 0.96, r * 1.02]], 7), i % 2 ? 0xf4ecd8 : 0xdcd0b8, { p: [0, -0.49 + i * 0.05, -0.005], r: [0, 0, 0.09 * (i % 2 ? 1 : -1)] });
        if (legs === 'suit' || legs === 'hakama') { L.add(plate([[-0.06, 0.05], [0.06, 0.05], [0.045, -0.05], [0, -0.085], [-0.045, -0.05]], 0.05, 0.25), legs === 'hakama' ? k.acc : k.acc, { p: [0, -0.27, r * 0.9] }); L.add(loft([[-0.5, r * 1.02], [-0.37, r * 1.08, r * 1.12, -0.01]], 7), legs === 'hakama' ? k.top : darker(k.shoe, 0.85)); }
      }
      if (G.has('glowlines')) L.add(tube([[s * r * (legs === 'shorts' ? 1.36 : 1.14), 0.03, 0], [s * r * (legs === 'shorts' ? 1.44 : 1.0), legs === 'shorts' ? -0.19 : -0.34, 0]], 0.014, 4), k.glow, { glow: 1 });
      // skon: sula, ovandel, tåkappa, snören
      const sh = k.shoe, w = r * 1.02;
      L.add(loft([[-0.6, w * 0.95, 0.165, 0.055], [-0.56, w * 1.04, 0.175, 0.055]], 8), lighter(sh, 0.6)); L.add(loft([[-0.56, w * 0.98, 0.165, 0.055], [-0.515, w * 0.96, 0.145, 0.045], [-0.46, w * 0.78, 0.09, 0.0], [-0.425, w * 0.78, 0.08, -0.01]], 8), (x, y, z) => (z > 0.16 ? lighter(sh, 0.35) : z < -0.06 ? k.acc : sh));
      for (let i = 0; i < 2; i++) L.add(box(w * 0.9, 0.012, 0.02), k.acc, { p: [0, -0.487 - i * 0.022, 0.095 + i * 0.035], r: [0.5, 0, 0], shade: 0 });
    }
    L.build(FM, g); return g;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);

  // ---- bålen: höfter, midja, bröst, axlar, krage ----
  const body = grp(rig, 0, 0.97, 0), T = new Bit(), c = B.ch, wa = B.wa, dz = 0.7;
  const suit = (x, y, z, nx, ny, nz) => {
    if (y > 0.235 && nz > 0.3 && Math.abs(x) < 0.09) return k.acc;                                     // krage
    if (Math.abs(nx) > 0.82 && y < 0.18) return k.acc;                                                 // sidpanel
    return y < -0.12 ? darker(k.top, 0.88) : k.top;
  };
  if (golem) {
    T.add(jitter(loft([[-0.44, wa * 0.95, wa * 0.8], [-0.24, wa * 1.05, wa * 0.85], [0.02, c * 1.0, c * 0.78], [0.2, c * 1.08, c * 0.8], [0.34, c * 0.62, c * 0.5]], 8), 0.05, 5), k.top);
    for (const [x, y, z, r2] of [[-0.19, 0.12, 0.27, 0.15], [0.19, 0.12, 0.27, 0.15], [0, -0.13, 0.27, 0.13], [-0.2, 0.18, -0.26, 0.17], [0.18, 0.1, -0.28, 0.18]]) T.add(jitter(dode(r2), 0.03, Math.round(x * 90 + 40)), k.acc, { p: [x, y, z], s: [1, 0.9, 0.55] });
    T.add(octa(0.085), k.glow, { p: [0, 0.07, 0.35], s: [1, 1.35, 0.6], glow: 1 });
    for (const P of [[[0, -0.02, 0.36], [-0.07, -0.12, 0.35], [-0.16, -0.18, 0.3]], [[0, 0.0, 0.36], [0.09, -0.08, 0.34], [0.1, -0.24, 0.29]], [[0.04, 0.12, 0.35], [0.13, 0.26, 0.26]], [[-0.04, 0.12, 0.35], [-0.13, 0.27, 0.25]]]) T.add(tube(P, 0.017, 4), k.glow, { glow: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) T.add(jitter(cone(0.09, 0.26 - i * 0.04, 5), 0.02, i + 2), i % 2 ? k.acc : k.pants, { p: [s * (0.24 + i * 0.09), 0.34 - i * 0.05, -0.1 + i * 0.05], r: [-0.25, 0, -s * (0.25 + i * 0.3)] });
  } else {
    T.add(loft([[-0.44, wa * 1.08, wa * 0.86], [-0.34, wa * 1.1, wa * 0.86]], 10), k.pants);
    T.add(loft([[-0.34, wa * 1.06, wa * 0.82], [-0.2, wa, wa * 0.76], [0.02, c * 0.93, c * dz * 0.98], [0.15, c * 1.02, c * dz * 1.02], [0.25, c * 0.82, c * dz * 0.82], [0.31, c * 0.34, c * 0.34]], 10), robot ? k.top : suit);
    T.add(loft([[-0.325, wa * 1.13, wa * 0.9], [-0.27, wa * 1.12, wa * 0.89]], 10), robot ? k.acc : id === 'ronin' ? k.acc : darker(k.acc, 0.92)); T.add(plate(ngon(0.04, 6), 0.03, 0.2), lighter(k.acc, 0.5), { p: [0, -0.297, wa * 0.9] });
    if (robot) {
      T.add(plate([[-0.2, 0.13], [0.2, 0.13], [0.15, -0.08], [0, -0.14], [-0.15, -0.08]], 0.09, 0.2), lighter(k.top, 0.22), { p: [0, 0.1, c * dz * 0.95] }); T.add(plate(ngon(0.085, 8), 0.05, 0.1), k.acc, { p: [0, 0.09, c * dz * 0.95 + 0.05] }); T.add(plate(ngon(0.06, 6), 0.03), k.glow, { p: [0, 0.09, c * dz * 0.95 + 0.085], glow: 1 }); T.add(plate(ngon(0.028, 6), 0.02), 0xffffff, { p: [0, 0.09, c * dz * 0.95 + 0.105], glow: 1 });
      for (let i = 0; i < 3; i++) T.add(box(0.2, 0.018, 0.03), k.acc, { p: [0, -0.1 - i * 0.045, wa * 0.78] }); T.add(wedge(0.3, 0.32, 0.14, 0.8), k.hair, { p: [0, 0.06, -c * dz - 0.03] }); for (const s of [-1, 1]) { T.add(cyl(0.045, 0.06, 0.14, 6), k.acc, { p: [s * 0.09, -0.12, -c * dz - 0.05] }); T.add(cyl(0.035, 0.02, 0.04, 6), k.glow, { p: [s * 0.09, -0.2, -c * dz - 0.05], glow: 1 }); }
    } else {
      if (id === 'kai') { T.add(plate([[0, 0.12], [0.05, 0.03], [0.075, -0.04], [0.03, -0.09], [-0.035, -0.09], [-0.07, -0.03], [-0.03, 0.03]], 0.035, 0.2), k.glow, { p: [0, 0.07, c * dz + 0.0], glow: 1 }); T.add(plate([[0, 0.05], [0.03, -0.01], [0, -0.055], [-0.03, -0.01]], 0.02), 0xfff0a0, { p: [0.0, 0.045, c * dz + 0.025], glow: 1 }); }
      if (id === 'lani') { for (let i = 0; i < 2; i++) T.add(tube([[-c * 0.8, 0.02 - i * 0.05, c * dz * 0.72], [-c * 0.35, 0.07 - i * 0.05, c * dz * 1.02], [0, 0.0 - i * 0.05, c * dz * 1.04], [c * 0.35, 0.07 - i * 0.05, c * dz * 1.02], [c * 0.8, 0.02 - i * 0.05, c * dz * 0.72]], 0.016, 4), i ? k.glow : 0xffffff); }
      if (id === 'yuki') { for (const s of [-1, 1]) T.add(plate([[0, -0.28], [0.045, -0.28], [0.16, 0.2], [0.09, 0.22]], 0.03), k.acc, { p: [0, 0.03, c * dz * 0.98], r: [-0.05, 0, 0], s: [-s, 1, 1] }); T.add(plate([[0, 0.08], [0.05, 0], [0, -0.08], [-0.05, 0]], 0.03, 0.3), k.glow, { p: [0, -0.2, wa * 0.9], glow: 1 }); }
      if (id === 'jet') { T.add(plate([[-0.03, 0.11], [0.07, 0.11], [0.02, 0.02], [0.08, 0.02], [-0.05, -0.13], [-0.01, -0.02], [-0.07, -0.02]], 0.035), k.acc, { p: [0, 0.07, c * dz + 0.01] }); for (const s of [-1, 1]) T.add(plate([[0, 0.05], [0.16, 0.05], [0.13, -0.02], [0.03, -0.02]], 0.05, 0.2), k.acc, { p: [s * 0.08, 0.24, c * 0.4], s: [s, 1, 1], r: [-0.7, 0, 0] }); }
      if (id === 'mika') { T.add(plate(star(0.115, 0.05), 0.04, 0.3), k.acc, { p: [0, 0.06, c * dz + 0.01] }); for (const s of [-1, 1]) T.add(plate(star(0.04, 0.018), 0.03), k.glow, { p: [s * 0.13, 0.17, c * dz * 0.78], r: [0, s * 0.4, 0], glow: 1 }); }
      if (id === 'ronin') { for (let i = 0; i < 3; i++) T.add(plate([[-0.18 + i * 0.012, 0.035], [0.18 - i * 0.012, 0.035], [0.165 - i * 0.012, -0.04], [-0.165 + i * 0.012, -0.04]], 0.05, 0.12), i % 2 ? topL : k.top, { p: [0, 0.15 - i * 0.085, c * dz + 0.01 - i * 0.012] }); for (let i = 0; i < 3; i++) T.add(box(0.33 - i * 0.02, 0.014, 0.02), k.acc, { p: [0, 0.11 - i * 0.085, c * dz + 0.034 - i * 0.012], shade: 0 }); for (let i = -2; i <= 2; i++) T.add(wedge(0.095, 0.17, 0.035, 0.85), i % 2 ? topD : k.top, { p: [i * 0.085, -0.42, wa * 0.95 - Math.abs(i) * 0.03], r: [-0.18, i * 0.28, 0] }); }
      if (id === 'nyx') { T.add(plate([[0, 0.1], [0.045, 0.04], [0.045, -0.04], [0, -0.1], [0.012, -0.04], [0.012, 0.04]], 0.03), k.glow, { p: [-0.015, 0.07, c * dz + 0.015], s: [1.5, 1.2, 1], glow: 1 }); for (const s of [-1, 1]) T.add(tube([[s * 0.03, -0.24, wa * 0.8], [s * c * 0.6, -0.04, c * dz * 0.86], [s * c * 0.62, 0.17, c * dz * 0.8]], 0.012, 4), k.glow, { glow: 1 }); }
      if (id === 'kai') for (const s of [-1, 1]) T.add(tube([[s * wa * 0.88, -0.24, wa * 0.42], [s * c * 0.86, 0.04, c * dz * 0.52], [s * c * 0.72, 0.22, c * dz * 0.5]], 0.013, 4), k.glow, { glow: 1 });
      // ryggen: nummer eller märke
      if (id === 'kai' || id === 'lani' || id === 'mika' || id === 'jet') { T.add(plate(ngon(0.1, 6), 0.03, 0.1), k.acc, { p: [0, 0.06, -c * dz - 0.005] }); T.add(plate(ngon(0.062, 6), 0.02), k.top, { p: [0, 0.06, -c * dz - 0.022] }); }
      if (legs === 'skirt') for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; T.add(wedge(0.125, 0.19, 0.03, 0.72), i % 2 ? k.pants : pantL, { p: [Math.cos(a) * wa * 1.2, -0.41, Math.sin(a) * wa * 1.02], r: [-0.3 * Math.sin(a), -a + PI / 2, 0.3 * Math.cos(a)] }); }
    }
  }
  if (id === 'ronin' || id === 'yuki' || id === 'nyx') T.add(cyl(0.022, 0.022, 0.66, 6), id === 'nyx' ? k.glow : 0x3a2a24, { p: [0, 0.06, -c * dz - 0.06], r: [0, 0, 0.75], glow: id === 'nyx' });
  T.build(FM, body);

  // ---- armar (axel → hand); högra armen håller racketen ----
  const mkArm = (s) => {
    const g = grp(rig, s * B.sh, 1.2, 0), A = new Bit(), r = B.lg, hand = new THREE.Object3D(); hand.position.set(0, -0.54, 0); g.add(hand); g.userData.hand = hand;
    if (golem) {
      A.add(jitter(dode(0.21), 0.05, 4 + s), k.acc, { p: [s * 0.02, 0.05, 0] }); A.add(jitter(dode(r * 0.98), 0.03, 7), k.top, { p: [0, -0.17, 0], s: [1, 1.2, 1] }); A.add(jitter(dode(r * 1.25), 0.04, 9 + s), k.acc, { p: [0, -0.38, 0], s: [1, 1.15, 1] }); A.add(jitter(dode(r * 1.0), 0.03, 12), k.skin, { p: [0, -0.55, 0.01] });
      A.add(tube([[s * 0.05, 0.17, 0.15], [s * 0.0, 0.05, 0.2], [s * 0.07, -0.06, 0.16]], 0.016, 4), k.glow, { glow: 1 }); A.add(tube([[-0.05, -0.3, r * 1.12], [0.03, -0.38, r * 1.2], [-0.01, -0.47, r * 1.08]], 0.015, 4), k.glow, { glow: 1 });
    } else if (robot) {
      A.add(ico(r * 1.0), k.hair); A.add(cyl(r * 0.62, r * 0.62, 0.24, 6), k.hair, { p: [0, -0.15, 0] }); for (let i = 0; i < 3; i++) A.add(cyl(r * 0.72, r * 0.72, 0.025, 6), k.acc, { p: [0, -0.1 - i * 0.055, 0] });
      A.add(loft([[-0.48, r * 1.22], [-0.36, r * 1.12], [-0.26, r * 0.8]], 6), k.top); A.add(box(0.03, 0.12, 0.02), k.glow, { p: [0, -0.39, r * 1.08], glow: 1 }); A.add(wedge(r * 1.7, 0.11, r * 1.5, 0.85), k.acc, { p: [0, -0.54, 0] }); for (let i = -1; i <= 1; i++) A.add(box(0.035, 0.07, 0.04), k.hair, { p: [i * 0.045, -0.61, 0.03] });
    } else {
      const long = legs === 'suit' || legs === 'wrap' || legs === 'hakama';
      A.add(loft([[-0.5, r * 0.56], [-0.42, r * 0.66], [-0.32, r * 0.82, r * 0.8], [-0.24, r * 0.68]], 8), long && id !== 'ronin' && id !== 'yuki' ? k.top : k.skin); A.add(loft([[-0.26, r * 0.7], [-0.14, r * 0.86], [0, r * 0.95]], 8), long ? k.top : k.skin);
      A.add(loft([[-0.17, r * 1.14, r * 1.18], [-0.02, r * 1.16, r * 1.2], [0.07, r * 0.82, r * 0.88], [0.1, r * 0.3]], 8), k.top); A.add(loft([[-0.185, r * 1.17, r * 1.2], [-0.15, r * 1.18, r * 1.22]], 8), k.acc);
      if (id === 'yuki') for (let i = 0; i < 4; i++) A.add(loft([[0, r * 0.78], [0.026, r * 0.8]], 7), i % 2 ? 0xf4ecd8 : k.acc, { p: [0, -0.47 + i * 0.05, 0], r: [0, 0, i % 2 ? 0.1 : -0.1] });
      else if (id === 'ronin') { A.add(plate([[-0.075, 0.1], [0.075, 0.1], [0.06, -0.1], [-0.06, -0.1]], 0.05, 0.2), k.top, { p: [0, -0.38, r * 0.72] }); for (let i = 0; i < 2; i++) A.add(loft([[0, r * 0.92], [0.025, r * 0.94]], 8), k.acc, { p: [0, -0.45 + i * 0.11, 0] }); }
      else A.add(loft([[-0.475, r * 0.84], [-0.4, r * 0.9]], 8), G.has('glowlines') ? k.glow : 0xffffff, { glow: G.has('glowlines') });
      const hc = id === 'jet' || id === 'nyx' ? k.acc : k.skin;
      A.add(loft([[-0.615, r * 0.5, r * 0.5], [-0.575, r * 0.8, r * 0.72], [-0.52, r * 0.78, r * 0.68], [-0.485, r * 0.52]], 7), hc); A.add(ico(r * 0.34), darker(hc, 0.92), { p: [-s * r * 0.68, -0.535, r * 0.42], s: [0.9, 1.4, 0.9] });
      if (id === 'lani') for (let i = 0; i < 3; i++) A.add(ring(r * 0.72, 0.012, 8, 4), [k.acc, 0xffffff, k.glow][i], { p: [0, -0.36 - i * 0.012, 0], r: [PI / 2, 0, 0] });
    }
    if (G.has('pads')) { const pc = robot ? k.top : k.acc; for (let i = 0; i < (robot ? 1 : 3); i++) A.add(loft([[-0.06, 0.15 - i * 0.012, 0.16], [0.04, 0.13 - i * 0.012, 0.14], [0.08, 0.05]], 7), robot ? pc : i % 2 ? k.top : pc, { p: [s * (0.05 + i * 0.012), 0.07 - i * 0.055, 0], r: [0, 0, -s * (0.28 + i * 0.1)] }); if (robot) { A.add(plate(ngon(0.05, 6), 0.03), k.glow, { p: [s * 0.155, 0.05, 0], r: [0, PI / 2, 0], glow: 1 }); } }
    if (G.has('shards')) for (let i = 0; i < 4; i++) A.add(octa(0.062), i % 2 ? 0xffffff : k.glow, { p: [s * (0.03 + i * 0.045), 0.15 - i * 0.03 + (i % 2) * 0.03, (i % 2 - 0.5) * 0.1], r: [0, i, -s * (0.25 + i * 0.3)], s: [0.6, 2.1 - i * 0.2, 0.6], glow: i % 2 === 0 });
    if (id === 'jet') A.add(plate([[0, 0.05], [0.14, 0.13], [0.09, 0.0], [0.0, -0.05]], 0.05, 0.2), k.acc, { p: [s * 0.06, 0.05, 0], s: [s, 1, 1] });
    A.build(FM, g); return g;
  };
  const armL = mkArm(1), armR = mkArm(-1);
  const racket = makeRacket(racketDef); racket.position.set(0, -0.56, 0.02); racket.rotation.x = -0.2; racket.scale.setScalar(1.3); armR.add(racket);

  // ---- huvudet ----
  const head = grp(rig, 0, 1.55, 0), h = new Bit(), R = 0.29;
  const fz = R * 0.9, hairL = id === 'kai' ? mix(k.hair, k.acc, 0.6) : lighter(k.hair, 0.4), hairD = darker(k.hair, 0.72);
  h.add(cyl(0.075, 0.095, 0.16, 7), robot ? k.hair : golem ? k.top : skinD, { p: [0, -0.28, -0.01] });
  const lock = (P, r, col, o = {}) => h.add(tube(P, r, 5), col, o);          // hårlock
  if (robot) {
    h.add(loft([[-0.2, 0.18, 0.17], [-0.12, 0.25, 0.22], [0.12, 0.26, 0.23], [0.22, 0.2, 0.18]], 8), k.skin); h.add(plate([[-0.2, 0.09], [0.2, 0.09], [0.21, -0.02], [0.13, -0.09], [-0.13, -0.09], [-0.21, -0.02]], 0.07, 0.12), 0x141a26, { p: [0, 0.03, 0.2], shade: 0 });
    for (const s of [-1, 1]) { h.add(plate([[-0.045, 0.02], [0, 0.05], [0.045, 0.02], [0.045, -0.025], [-0.045, -0.025]], 0.02), k.glow, { p: [s * 0.085, 0.035, 0.24], glow: 1 }); h.add(cyl(0.075, 0.075, 0.06, 8), k.acc, { p: [s * 0.26, 0.0, 0], r: [0, 0, PI / 2] }); h.add(cyl(0.04, 0.04, 0.07, 6), k.glow, { p: [s * 0.262, 0.0, 0], r: [0, 0, PI / 2], glow: 1 }); }
    for (let i = -1; i <= 1; i++) h.add(box(0.045, 0.02, 0.02), k.glow, { p: [i * 0.055, -0.03 - (i ? 0 : 0.012), 0.24], glow: 1 }); h.add(wedge(0.2, 0.07, 0.1, 0.8), k.hair, { p: [0, -0.15, 0.15] }); h.add(wedge(0.12, 0.06, 0.34, 0.7), k.acc, { p: [0, 0.235, -0.01] });
  } else if (golem) {
    h.add(jitter(loft([[-0.22, 0.2, 0.19, 0.03], [-0.1, 0.3, 0.27, 0.02], [0.1, 0.29, 0.26], [0.24, 0.16, 0.15]], 8), 0.05, 13), k.skin); h.add(jitter(box(0.46, 0.09, 0.12), 0.025, 4), k.acc, { p: [0, 0.095, 0.24], r: [0.15, 0, 0] }); h.add(jitter(box(0.3, 0.12, 0.12), 0.025, 6), k.acc, { p: [0, -0.18, 0.2] });
    for (const s of [-1, 1]) { h.add(plate([[-0.055, 0.0], [0.055, 0.035], [0.05, -0.035], [-0.04, -0.035]], 0.03), k.glow, { p: [s * 0.105, 0.02, 0.285], s: [s, 1, 1], glow: 1 }); h.add(jitter(cone(0.07, 0.24, 5), 0.02, 3), k.acc, { p: [s * 0.2, 0.24, -0.04], r: [0, 0, -s * 0.45] }); }
    for (let i = 0; i < 3; i++) h.add(jitter(cone(0.07, 0.2 - Math.abs(i - 1) * 0.04, 5), 0.02, i + 4), k.pants, { p: [(i - 1) * 0.1, 0.28 - Math.abs(i - 1) * 0.02, 0.02] }); h.add(tube([[-0.09, -0.09, 0.27], [-0.03, -0.115, 0.285], [0.03, -0.095, 0.285], [0.09, -0.115, 0.27]], 0.014, 4), k.glow, { glow: 1 });
  } else {
    const helmet = H.head === 'helmet', dark = H.head === 'hood' && id === 'nyx';
    if (!helmet) {
      h.add(loft([[-0.255, 0.08, 0.075, 0.09], [-0.2, 0.165, 0.17, 0.05], [-0.1, 0.235, 0.225, 0.02], [0.02, 0.26, 0.25], [0.14, 0.25, 0.24], [0.24, 0.16, 0.155]], 12), dark ? 0x120e1a : k.skin);
      for (const s of [-1, 1]) if (!H.head) { h.add(plate(ngon(0.055, 7, 0.07), 0.05, 0.2), k.skin, { p: [s * 0.265, -0.03, -0.01], r: [0, -s * 0.5, 0] }); }
      if (dark) for (const s of [-1, 1]) h.add(plate([[-0.06, -0.012], [0.055, 0.045], [0.06, -0.012], [0.015, -0.03]], 0.03), k.glow, { p: [s * 0.095, -0.005, fz - 0.005], r: [0, s * 0.3, 0], s: [s, 1, 1], glow: 1 });
      else {
        const IR = { kai: 0xb8481a, lani: 0x1a8a8a, yuki: 0x3a7ad0, mika: 0x8a3ad0, ronin: 0x4a2a1a };
        for (const s of [-1, 1]) { eye(h, s * 0.103, -0.015, fz - 0.03, { r: 0.054, tall: 1.32, iris: IR[id] ?? 0x4a2c1c, yaw: s * 0.32 }); h.add(wedge(0.12, 0.02, 0.03, 0.9), 0x2a1a1c, { p: [s * 0.108, 0.053, fz - 0.018], r: [0, s * 0.32, s * 0.12], shade: 0 }); brow(h, s * 0.108, 0.092, fz - 0.018, id === 'ronin' ? 0x2a2020 : hairD, id === 'lani' || id === 'mika' ? 0.12 : 0.3, 0.115); }
        h.add(wedge(0.045, 0.06, 0.045, 0.45, 0.4), darker(k.skin, 0.9), { p: [0, -0.075, fz + 0.012] });
        if (!G.has('mask')) { h.add(plate([[-0.055, 0.012], [-0.03, -0.018], [0.03, -0.018], [0.055, 0.012], [0.03, 0.0], [-0.03, 0.0]], 0.016), id === 'lani' || id === 'mika' ? 0xc84a5a : darker(k.skin, 0.32), { p: [0.005, -0.142, fz - 0.018], r: [0.15, 0, 0], shade: 0 }); for (const s of [-1, 1]) h.add(plate(ngon(0.034, 6, 0.022), 0.012), mix(k.skin, 0xff5a5a, 0.35), { p: [s * 0.16, -0.095, fz - 0.063], r: [0, s * 0.62, 0], shade: 0 }); }
      }
    } else {
      h.add(loft([[-0.25, 0.15, 0.16, 0.03], [-0.15, 0.27, 0.28], [0.04, 0.31, 0.32], [0.18, 0.26, 0.28, -0.01], [0.28, 0.12, 0.15, -0.02]], 12), (x, y, z, nx) => (Math.abs(x) < 0.09 && y > 0.05 ? k.acc : y < -0.13 ? k.acc : k.top));
      const V = (y, r2) => Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.33; return [Math.sin(a) * r2, y, Math.cos(a) * r2 * 1.03]; }), v1 = V(-0.07, 0.3), v2 = V(0.09, 0.318);
      for (let i = 0; i < 6; i++) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...v1[i], ...v1[i + 1], ...v2[i + 1], ...v1[i], ...v2[i + 1], ...v2[i]], 3)); h.add(q, i === 1 ? 0xffffff : i % 2 ? k.glow : darker(k.glow, 0.82), { p: [0, 0, 0.02], glow: 1 }); }
      h.add(plate([[-0.32, 0], [-0.2, 0.05], [0.12, 0.1], [0.2, 0.02], [0.14, -0.02], [-0.2, -0.03]], 0.045, 0.2), k.acc, { p: [0, 0.29, -0.06], r: [0, PI / 2, 0] }); for (const s of [-1, 1]) h.add(plate([[0, 0.04], [0.2, 0.1], [0.14, 0], [0, -0.04]], 0.04, 0.2), k.acc, { p: [s * 0.3, 0.02, 0.0], r: [0, s * 1.35, 0], s: [1, 1, 1] }); h.add(wedge(0.13, 0.06, 0.06, 0.7), k.acc, { p: [0, -0.17, 0.27] });
    }
    // frisyrer: hjässa av fasetter och lockar som rör
    const crown = (y0 = 0.02) => h.add(loft([[y0, 0.272, 0.262, -0.035], [0.13, 0.278, 0.27, -0.025], [0.24, 0.2, 0.2, -0.02], [0.3, 0.07, 0.07, -0.02]], 12), (x, y, z) => (y > 0.24 ? hairL : z < -0.1 ? hairD : k.hair));
    const nape = () => h.add(loft([[-0.17, 0.17, 0.1, -0.13], [-0.06, 0.255, 0.17, -0.1], [0.06, 0.272, 0.2, -0.085]], 10), hairD);
    if (H.hair === 'spiky') {
      crown(0.09); nape(); const fl = id === 'kai';
      for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.05 + (i / 13) * 0.19, x = Math.cos(a) * q, z = Math.sin(a) * q - 0.04, L = 0.36 - q * 0.7; lock([[x, 0.2, z], [x * 1.5, 0.2 + L * 0.55, z * 1.35 - 0.02], [x * 1.65 + 0.02, 0.2 + L, z * 1.3 - 0.07]], [0.085, 0.056, 0.004], i % 3 === 0 && fl ? mix(k.glow, 0xffd040, 0.45) : i % 2 ? k.hair : hairL, { glow: fl && i % 3 === 0 }); }
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.095; lock([[x, 0.21, 0.13], [x * 1.12 + 0.02, 0.17, 0.262 - Math.abs(x) * 0.25], [x * 1.1 + 0.04, 0.1 - (i % 2) * 0.03, 0.262 - Math.abs(x) * 0.35]], [0.075, 0.05, 0.004], i % 2 ? hairL : k.hair); }
      h.add(loft([[0, 0.283, 0.273], [0.05, 0.283, 0.274]], 12), k.acc, { p: [0, 0.095, -0.012] });
    } else if (H.hair === 'ponytail') {
      crown(0.08); nape(); lock([[0, 0.2, -0.22], [0, 0.26, -0.4], [0.02, 0.06, -0.52], [0.05, -0.2, -0.5], [0.03, -0.4, -0.42]], [0.07, 0.11, 0.115, 0.08, 0.005], (x, y, z) => (y > 0.1 ? hairL : y < -0.2 ? hairL : k.hair)); h.add(ring(0.075, 0.028, 8, 5), k.acc, { p: [0, 0.215, -0.265], r: [0.4, 0, 0] });
      lock([[-0.03, 0.27, 0.1], [0.09, 0.2, 0.25], [0.2, 0.08, 0.2], [0.245, -0.06, 0.13]], [0.05, 0.062, 0.05, 0.005], hairL); lock([[-0.03, 0.27, 0.1], [-0.12, 0.2, 0.24], [-0.22, 0.09, 0.18], [-0.255, -0.1, 0.12]], [0.05, 0.062, 0.05, 0.005], k.hair); lock([[0.02, 0.26, 0.12], [-0.02, 0.19, 0.27], [-0.09, 0.12, 0.27]], [0.05, 0.05, 0.005], hairL);
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; h.add(plate(ngon(0.045, 6, 0.03), 0.018), k.acc, { p: [-0.21 + Math.cos(a) * 0.045, 0.17 + Math.sin(a) * 0.045, 0.19], r: [0, -0.75, a] }); } h.add(ico(0.026), 0xffe070, { p: [-0.215, 0.17, 0.205] });
    } else if (H.hair === 'buns') {
      crown(0.08); nape(); for (const s of [-1, 1]) { h.add(jitter(ico(0.135, 1), 0.018, 5), (x, y) => (y > 0.33 ? hairL : k.hair), { p: [s * 0.2, 0.31, -0.05] }); h.add(ring(0.085, 0.024, 8, 5), k.acc, { p: [s * 0.155, 0.235, -0.04], r: [PI / 2, s * 0.75, 0] }); lock([[s * 0.22, 0.16, 0.12], [s * 0.275, 0.0, 0.12], [s * 0.25, -0.17, 0.12]], [0.05, 0.042, 0.004], hairL); }
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.09; lock([[x * 0.7, 0.25, 0.12], [x, 0.18, 0.25 - Math.abs(x) * 0.25], [x * 1.05, 0.09, 0.262 - Math.abs(x) * 0.35]], [0.06, 0.056, 0.02], i % 2 ? k.hair : hairL); }
    }
    if (H.head === 'hood') {
      const hc = k.hair, q = (a, r2, y, z) => [Math.sin(a) * r2, y, Math.cos(a) * r2 * 1.02 + z];
      h.add(loft([[0.13, 0.3, 0.29, -0.045], [0.24, 0.24, 0.24, -0.06], [0.33, 0.09, 0.1, -0.09]], 12), (x, y) => (y > 0.22 ? lighter(hc, 0.14) : hc));
      const W2 = []; for (const [y, r2, z] of [[-0.27, 0.2, -0.05], [-0.12, 0.29, -0.03], [0.02, 0.31, -0.03], [0.14, 0.302, -0.04]]) W2.push(Array.from({ length: 12 }, (_, i) => q(0.86 + i / 11 * (PI * 2 - 1.72), r2, y, z)));
      for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) { const [a, b2, c2, d] = [W2[j][i], W2[j][i + 1], W2[j + 1][i + 1], W2[j + 1][i]], F = [a, b2, c2, a, c2, d, a, c2, b2, a, d, c2].flat(), g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); h.add(g2, j === 1 ? hc : darker(hc, 0.88)); }
      const rimP = []; for (let i = 0; i <= 10; i++) { const a = PI + 0.0 + i / 10 * PI; rimP.push([Math.cos(a) * -0.235, 0.0 - Math.sin(a) * 0.195, 0.175 + Math.abs(Math.sin(a)) * 0.055]); } h.add(tube([[-0.21, -0.22, 0.14], ...rimP, [0.21, -0.22, 0.14]], 0.028, 5), id === 'nyx' ? k.acc : lighter(hc, 0.25));
      lock([[0, 0.17, -0.2], [0, 0.17, -0.34], [0, 0.03, -0.47]], [0.15, 0.1, 0.006], darker(hc, 0.9));
    }
    if (H.head === 'kabuto') {
      h.add(loft([[0.075, 0.315, 0.305, -0.01], [0.17, 0.3, 0.29, -0.01], [0.28, 0.2, 0.19, -0.01], [0.33, 0.07, 0.07, -0.01]], 12), (x, y, z) => (Math.floor(Math.atan2(z, x) * 3.82 + 0.5) % 2 ? k.top : lighter(k.top, 0.14))); h.add(ico(0.05), k.acc, { p: [0, 0.35, -0.01] }); h.add(plate([[-0.25, 0], [0.25, 0], [0.19, 0.1], [0, 0.135], [-0.19, 0.1]], 0.04, 0.1), topD, { p: [0, 0.095, 0.2], r: [PI / 2 + 0.3, 0, 0] });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = 1.05 + i / 8 * (PI * 2 - 2.1); h.add(wedge(0.15, 0.095, 0.035, 0.85), j === 1 ? k.acc : j ? topD : k.top, { p: [Math.sin(a) * (0.31 + j * 0.025), 0.05 - j * 0.082, Math.cos(a) * (0.3 + j * 0.025) - 0.01], r: [-0.3 * Math.cos(a), a, 0] }); }
      for (const s of [-1, 1]) h.add(tube([[s * 0.03, 0.16, 0.29], [s * 0.15, 0.24, 0.3], [s * 0.24, 0.4, 0.27], [s * 0.22, 0.58, 0.22]], [0.03, 0.036, 0.028, 0.004], 5), k.acc); h.add(plate(ngon(0.062, 8), 0.05, 0.25), k.acc, { p: [0, 0.165, 0.305] }); h.add(plate(ngon(0.034, 6), 0.03), k.glow, { p: [0, 0.165, 0.335], glow: 1 });
    }
    if (G.has('mask')) { const mc = id === 'yuki' ? k.acc : darker(k.top, 0.75); h.add(loft([[-0.265, 0.1, 0.1, 0.085], [-0.19, 0.19, 0.19, 0.045], [-0.075, 0.25, 0.242, 0.014], [-0.06, 0.24, 0.23, 0.014]], 12), (x, y, z, nx) => (Math.abs(nx) < 0.2 ? lighter(mc, 0.14) : mc)); if (id === 'ronin') for (const s of [-1, 1]) { h.add(cone(0.024, 0.07, 4), 0xfff4e0, { p: [s * 0.055, -0.13, 0.235] }); h.add(box(0.08, 0.016, 0.02), k.acc, { p: [s * 0.055, -0.175, 0.235], r: [0, s * 0.3, s * 0.2] }); } }
    if (G.has('stars')) { for (const s of [-1, 1]) h.add(plate(star(0.088, 0.05), 0.02, 0.1), k.acc, { p: [s * 0.107, -0.015, fz - 0.003], r: [0, s * 0.25, 0], s: [1, 1, 1] }); for (const s of [-1, 1]) h.add(plate(star(0.06, 0.035), 0.012), mix(k.glow, 0x6a2ab0, 0.45), { p: [s * 0.108, -0.015, fz + 0.012], r: [0, s * 0.25, 0] }); for (const s of [-1, 1]) h.add(plate([[-0.03, 0.005], [-0.005, 0.03], [0.0, 0.018], [-0.018, -0.005]], 0.01), 0xffffff, { p: [s * 0.105, -0.01, fz + 0.022], r: [0, s * 0.25, 0], glow: 1 }); h.add(box(0.05, 0.018, 0.02), k.acc, { p: [0, -0.01, fz + 0.005] }); }
    if (G.has('headphones')) { h.add(ring(0.3, 0.026, 12, 5, PI), k.acc, { p: [0, 0.02, -0.02] }); h.add(ring(0.3, 0.018, 12, 4, PI * 0.6), 0xffffff, { p: [0, 0.05, -0.02], r: [0, 0, PI * 0.2] }); for (const s of [-1, 1]) { h.add(cyl(0.09, 0.1, 0.085, 8), k.acc, { p: [s * 0.29, -0.01, -0.015], r: [0, 0, -s * PI / 2] }); h.add(plate(ngon(0.055, 8), 0.03), k.glow, { p: [s * 0.338, -0.01, -0.015], r: [0, PI / 2, 0], glow: 1 }); } }
  }
  if (G.has('antenna')) { h.add(cyl(0.013, 0.02, 0.22, 5), k.acc, { p: [0.13, 0.32, -0.02], r: [0, 0, -0.15] }); h.add(ico(0.045), k.glow, { p: [0.147, 0.44, -0.02], glow: 1 }); }
  h.build(FM, head);
  let cape = null;
  if (G.has('scarf') || G.has('cape')) {
    cape = grp(rig, 0, 1.25, -B.ch * 0.66); const C = new Bit(), N = new Bit();
    N.add(loft([[-0.04, 0.17, 0.16], [0.03, 0.2, 0.19], [0.09, 0.15, 0.14]], 9), (x, y, z) => (z > 0.05 ? lighter(k.acc, 0.15) : k.acc), { p: [0, 1.29, 0.01] });
    if (G.has('cape')) for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.12, c1 = i % 2 ? darker(k.acc, 0.8) : k.acc, L = i % 2 ? 0.86 : 0.94; C.add(wedge(0.15, L, 0.035, 0.62, 0.8), c1, { p: [x * 1.15, -L / 2 + 0.03, (i % 2) * 0.03 - 0.02], r: [0, 0, x * 0.45] }); C.add(cone(0.075, 0.14, 4), darker(c1, 0.88), { p: [x * 1.55, -L - 0.01, (i % 2) * 0.03 - 0.02], r: [PI, PI / 4, 0], s: [1, 1, 0.25] }); }
    else for (let i = 0; i < 2; i++) C.add(tube([[(i ? 0.05 : -0.05), 0.04, 0.02], [(i ? 0.11 : -0.03), -0.12, -0.12], [(i ? 0.13 : 0.0), -0.32, -0.16], [(i ? 0.18 : 0.03), -0.56 + i * 0.1, -0.2]], [0.05, 0.065, 0.07, 0.04], 4), i ? lighter(k.acc, 0.2) : k.acc, { s: [1, 1, 0.7] });
    N.build(FM, rig); C.build(FM, cape);
  }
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
  // racketen: utåt med ytan framåt i vila, sträckt som en förlängning av armen i slag och serve
  { const want = st.swing >= 0 || st.toss >= 0 || (st.cheer && st.swing < 0) ? 1 : 0; u.rk = u.rk == null ? want : u.rk + (want - u.rk) * 0.4; const k = u.rk; u.racket.rotation.set(-0.12 + k * 2.75, st.swing >= 0 && !st.over ? k * Math.PI / 2 : 0, 0.8 * (1 - k)); }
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

// ---------- miljön: allt ritas in i en Bit (o.m = plats), så att hela ön blir få meshar ----------
const M4 = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
export function drawPalm(b, x, y, z, seed = 1, h = 4, s = 1) {
  const m = M4(x, y, z, seed * 1.7, s), lean = 0.5 + (seed % 3) * 0.35, P = [], Rr = [], n = 8;
  for (let i = 0; i <= n; i++) { const t = i / n; P.push([lean * t * t, t * h, 0]); Rr.push(0.2 - t * 0.1 + (i === 0 ? 0.08 : 0)); }
  b.add(tube(P, Rr, 7), 0xa07a4c, { m, vary: 0.12, top: 0xc8a068 });
  for (let i = 1; i < 11; i++) { const t = i / 11; b.add(cyl(0.2 - t * 0.095, 0.215 - t * 0.095, 0.05, 7), 0x7e5c38, { m, p: [lean * t * t, t * h, 0], r: [0, i, -0.15 * t] }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + seed, L = 1.9 + (i % 3) * 0.25; b.add(blade(L, 0.36, 1.05 + (i % 2) * 0.3, 7, 0.45, 0.35), i % 2 ? 0x2f9a48 : 0x4cb856, { m, p: [lean, h + 0.02, 0], r: [0, a, 0.42 - (i % 2) * 0.22], top: 0x9ad860, shade: 0.25 }); }
  for (let i = 0; i < 4; i++) b.add(ico(0.14), i % 2 ? 0x7a4e2c : 0x8e6238, { m, p: [lean + Math.cos(i * 1.6) * 0.19, h - 0.16, Math.sin(i * 1.6) * 0.19] });
}
export function drawRock(b, x, y, z, color, s = 1, seed = 3, top = null) {
  b.add(jitter(dode(0.62), 0.2, seed), color, { p: [x, y + 0.18 * s, z], r: [0, seed, 0], s: [s, s * 0.78, s], shade: 0.3, top, vary: 0.09 });
  b.add(jitter(dode(0.32), 0.12, seed + 5), darker(color, 0.92), { p: [x + Math.cos(seed) * 0.62 * s, y + 0.06 * s, z + Math.sin(seed) * 0.62 * s], s, shade: 0.3, top });
}
export function drawBush(b, x, y, z, color, s = 1, seed = 5, flower = null) {
  for (let i = 0; i < 5; i++) { const a = i * 1.35 + seed; b.add(jitter(ico(0.34 - (i % 2) * 0.05, 0), 0.1, seed + i), i % 2 ? color : lighter(color, 0.12), { p: [x + Math.cos(a) * 0.32 * s * (i ? 1 : 0), y + (0.2 + (i ? 0 : 0.18)) * s, z + Math.sin(a) * 0.32 * s * (i ? 1 : 0)], s, shade: 0.35 }); }
  if (flower != null) for (let i = 0; i < 6; i++) { const a = i * 1.05 + seed; b.add(octa(0.075), i % 2 ? flower : lighter(flower, 0.4), { p: [x + Math.cos(a) * 0.42 * s, y + (0.36 + (i % 3) * 0.12) * s, z + Math.sin(a) * 0.42 * s], s }); }
}
export function drawTuft(b, x, y, z, color, s = 1, seed = 1) { for (let i = 0; i < 6; i++) b.add(blade(0.5, 0.06, 0.8, 3), i % 2 ? color : lighter(color, 0.2), { p: [x, y, z], r: [0, i * 1.05 + seed, 1.05], s }); }
export function drawPine(b, x, y, z, s = 1, seed = 1, c = 0x2f6a5a, snow = 0xf6fbff) {
  const m = M4(x, y, z, seed, s); b.add(cyl(0.12, 0.17, 0.6, 6), 0x6a4a34, { m, p: [0, 0.3, 0] });
  for (let i = 0; i < 4; i++) { const r = 1.0 - i * 0.21; b.add(jitter(cone(r, 0.95, 8), 0.08, seed + i), c, { m, p: [0, 0.95 + i * 0.58, 0], r: [0, i, 0], shade: 0.35 }); if (snow != null) b.add(jitter(cone(r * 0.72, 0.62, 8), 0.05, seed + i + 9), snow, { m, p: [0, 1.17 + i * 0.58, 0], r: [0, i, 0], shade: 0.1 }); }
}
export function drawCoral(b, x, y, z, color, s = 1, seed = 2) {
  const m = M4(x, y, z, seed, s);
  if (seed % 3 === 0) { b.add(plate([[-0.08, 0], [0.08, 0], [0.62, 0.7], [0.5, 1.05], [0.2, 1.22], [-0.2, 1.2], [-0.52, 1.0], [-0.6, 0.66]], 0.09, 0.15), color, { m, top: lighter(color, 0.4) }); for (let i = -2; i <= 2; i++) b.add(tube([[0, 0.05, 0.05], [i * 0.12, 0.6, 0.06], [i * 0.22, 1.02 - Math.abs(i) * 0.05, 0.06]], [0.04, 0.03, 0.015], 4), darker(color, 0.75), { m }); }
  else if (seed % 3 === 1) for (let i = 0; i < 6; i++) { const a = i * 1.05, h = 0.5 + (i * 7 % 4) * 0.17; b.add(tube([[Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [Math.cos(a) * 0.3, h * 0.6, Math.sin(a) * 0.3], [Math.cos(a) * 0.36, h, Math.sin(a) * 0.36]], [0.1, 0.105, 0.13], 7), color, { m, top: lighter(color, 0.4) }); b.add(cyl(0.075, 0.075, 0.03, 7), darker(color, 0.45), { m, p: [Math.cos(a) * 0.36, h + 0.005, Math.sin(a) * 0.36] }); }
  else for (let i = 0; i < 5; i++) { const a = i * 1.26, c = Math.cos(a), sn = Math.sin(a), h = 0.75 + (i % 3) * 0.2; b.add(tube([[0, 0, 0], [c * 0.2, h * 0.5, sn * 0.2], [c * 0.36, h, sn * 0.36]], [0.12, 0.085, 0.05], 6), color, { m, top: lighter(color, 0.45) }); b.add(tube([[c * 0.2, h * 0.5, sn * 0.2], [c * 0.42, h * 0.72, sn * 0.12], [c * 0.5, h * 0.95, sn * 0.1]], [0.06, 0.05, 0.03], 5), lighter(color, 0.15), { m }); }
}
export function drawCrystal(b, x, y, z, color, s = 1, seed = 1) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed, h = i ? 0.7 + (i % 3) * 0.25 : 1.6; b.add(loft([[0, 0.16], [h * 0.75, 0.2], [h, 0.01]], 6), i % 2 ? color : lighter(color, 0.3), { p: [x + (i ? Math.cos(a) * 0.28 * s : 0), y - 0.05, z + (i ? Math.sin(a) * 0.28 * s : 0)], r: [i ? Math.sin(a) * 0.35 : 0, a, i ? -Math.cos(a) * 0.35 : 0], s, shade: 0.35 }); } }
export function drawCloud(b, x, y, z, color, s = 1, seed = 1) { for (let i = 0; i < 7; i++) { const r = [1.0, 0.8, 0.85, 0.6, 0.55, 0.7, 0.45][i], a = [0, 1.05, -1.1, 1.95, -1.9, 0.4, -0.55][i]; b.add(jitter(ico(r, 1), 0.12, seed + i), color, { p: [x + a * s, y + (r * 0.45 + (i > 4 ? 0.35 : 0)) * s, z + ((i * 7 + seed) % 3 - 1) * 0.35 * s], s: [s, s * 0.72, s], shade: 0.22, vary: 0.03 }); } }
export const mkBit = () => new Bit();
export { Bit, VM, GM, FM, loft, tube, plate, blade, box, wedge, ico, octa, dode, cone, cyl, ring, star, ngon, mix, flatten, lighter };
export function makeTorch() {
  const g = new THREE.Group(), b = new Bit(); b.add(tube([[0, 0, 0], [0.02, 0.8, 0], [0, 1.5, 0]], [0.1, 0.075, 0.09], 6), 0x5a3c2c); for (let i = 0; i < 3; i++) b.add(cyl(0.1, 0.1, 0.05, 6), 0xc89a50, { p: [0.01, 0.5 + i * 0.36, 0] }); b.add(loft([[0, 0.09], [0.14, 0.2], [0.24, 0.17]], 7), 0x3a3038, { p: [0, 1.44, 0] }); b.build(VM, g);
  const f = new THREE.Group(); f.position.y = 1.62; const q = new Bit(); q.add(loft([[0, 0.13], [0.16, 0.17], [0.42, 0.08], [0.62, 0.005]], 6), 0xff7a1a, { glow: 1 }); q.add(loft([[0.02, 0.09], [0.16, 0.11], [0.34, 0.005]], 6), 0xffe070, { glow: 1, p: [0, 0, 0.08] }); q.build(VM, f); g.add(f); g.userData.flame = f; return g;
}
// äldre namn (ikonen, proven)
const solo = (f) => (...a) => { const b = new Bit(); f(b, ...a); return b.build(); };
export const makePalm = (seed = 1, h = 3.2) => solo(drawPalm)(0, 0, 0, seed, h);
export const makeCloud = (c = 0xffffff, s = 1) => solo(drawCloud)(0, 0, 0, c, s);
export { jitter, darker };
