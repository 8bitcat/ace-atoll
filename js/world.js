// Scenen: renderare, kamera, ön med banan, havet, publiken och effekterna. En ö i taget (byggs om vid byte).
import * as THREE from 'three';
import { ISLANDS } from './data.js';
import { mat, makeTorch, makeCritter, animCritter, jitter, darker, mix, flatten, Bit, VM, FM, loft, tube, plate, box, wedge, ico, octa, cone, cyl, ring, star, ngon,
  drawPalm, drawRock, drawBush, drawTuft, drawPine, drawCoral, drawCrystal, drawCloud } from './models.js';
import { rim } from './poly.js';

export const COURT = { L: 10, W: 4, SL: 5.4, NET: 0.95 };
export let renderer, scene, camera;
let env = null, sea = null, seaBase = null, crowd = [], torches = [], clouds = [], flashT = 0, islandIdx = -1;
const fx = [];           // partiklar: { mesh, v, life, max }
let ballMesh, ballMat, rockMesh, windMesh, ballShadow, aura, trail = [], trailOn = false, trailCol = 0xffffff, sparkT = 0, styleFx = null, hue = 0;
const stat = [];         // fasta effekter som tonar bort: { mesh, life, max, grow }
const decoyMeshes = [], patches = [];
let shakeA = 0;

export function initWorld(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 1.25); hemi.name = 'hemi'; scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-11, 19, 9); sun.name = 'sun'; scene.add(sun);
  // solens skugga täcker banan och tribunerna
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -19, near: 1, far: 60 }); sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0004;
  // bollen + skugga
  ballMat = new THREE.MeshLambertMaterial({ color: 0xe8ff3a, emissive: 0x3a4a00, flatShading: true, transparent: true });
  ballMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 2), ballMat);
  ballMesh.castShadow = true;
  for (const s of [-1, 1]) { const seam = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 4, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); seam.position.x = s * 0.1; seam.rotation.y = Math.PI / 2; seam.rotation.x = s * 0.5; ballMesh.add(seam); }
  rockMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), mat(0x9a7a5a, { emissive: 0x2a1a0a })); rockMesh.visible = false; ballMesh.add(rockMesh);
  windMesh = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 7, 1, true), new THREE.MeshBasicMaterial({ color: 0xdff8ff, wireframe: true, transparent: true, opacity: 0.6 })); windMesh.visible = false; scene.add(windMesh);
  ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
  ballShadow.rotation.x = -Math.PI / 2;
  scene.add(ballMesh, ballShadow);
  // specialslagets glöd runt bollen (syns bara när ett specialslag är i luften)
  aura = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  aura.visible = false; ballMesh.add(aura);
  for (let i = 0; i < 10; i++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 * (1 - i / 12), 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); t.visible = false; scene.add(t); trail.push(t); }
  resize();
  window.addEventListener('resize', resize);
}
export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.7 ? 60 : 46;
  camera.updateProjectionMatrix();
}

// ---------- ön ----------
// Öns utseende: himmel, solens riktning, markens ringar inifrån och ut, tribunernas tyg, publiken.
const LOOK = [
  { sky: [0x2f8fe0, 0x7fcdf6, 0xfdf0cc], hemi: [0xdff2ff, 0xc8b478], sunC: 0xfff0cc, sun: 2.5, amb: 1.25, inner: 0x79bf4c, outer: 0xf6dc98, wet: 0xd8b878, shallow: 0x62e0d0, deep: 0x1583b0, foam: 0xffffff, cloth: [0xff6b5a, 0xfff4e0], wood: 0xc89860, crowd: ['turtle', 'parrot', 'otter', 'frog', 'monkey'], rim: 0xcfeaff },
  { sky: [0x7a3a5a, 0xf08058, 0xffdca0], hemi: [0xffd8c0, 0x6a4038], sunC: 0xffc890, sun: 2.4, amb: 1.2, inner: 0x6a5450, outer: 0x4e4044, wet: 0x382e36, shallow: 0x3a8a96, deep: 0x1c4a68, foam: 0xffe8d8, cloth: [0xff8a2a, 0x3a2a30], wood: 0x7a5442, crowd: ['salamander', 'goat', 'fox', 'otter', 'penguin'], rim: 0xffc8a0 },
  { sky: [0x6a5ac0, 0xff8fae, 0xffe2b4], hemi: [0xffe4ec, 0xe0b088], sunC: 0xffdcb8, sun: 2.35, amb: 1.3, inner: 0xffe2b0, outer: 0xffd49c, wet: 0xe0a884, shallow: 0x6af0dc, deep: 0x1688ac, foam: 0xffffff, cloth: [0xff7ab0, 0xfff0d8], wood: 0xe0a880, crowd: ['dolphin', 'seal', 'puffer', 'crab', 'frog'], rim: 0xffd8ec },
  { sky: [0x1e1c52, 0x5a4aa8, 0xb8a0e4], hemi: [0xd0ccff, 0x6a609a], sunC: 0xe8e4ff, sun: 2.0, amb: 1.3, inner: 0xc4c0ea, outer: 0xe4e2fa, wet: 0xa8a4d8, shallow: 0x6a6cc0, deep: 0x24285e, foam: 0xe8e4ff, cloth: [0xffd84a, 0x4a3aa8], wood: 0x8a7ab8, crowd: ['sheep', 'eagle', 'lizard', 'penguin', 'goat'], rim: 0xd8ccff },
  { sky: [0x2a78c8, 0x8cc8f0, 0xf4faff], hemi: [0xe4f4ff, 0xb8cce0], sunC: 0xfff4e4, sun: 2.2, amb: 1.25, inner: 0xf4f9ff, outer: 0xe4f0fa, wet: 0xb0d0e8, shallow: 0x8ae0f0, deep: 0x1e5a90, foam: 0xffffff, cloth: [0x3a8ae8, 0xffffff], wood: 0xa88468, crowd: ['penguin', 'seal', 'arcticfox', 'walrus', 'penguin'], rim: 0xe0f4ff },
];
const hs = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// kustlinjen: avståndet från mitten till vattnet i riktningen a (ön är avlång längs banan)
const shore = (a) => 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5 + 2.4) + 0.03 * Math.sin(a * 9);
const RX = 19, RZ = 27;
const groundY = (x, z) => {           // höjden på marken: platt runt banan, kullar utanför, ner i vattnet
  const r = Math.hypot(x / RX, z / RZ) / shore(Math.atan2(z / RZ, x / RX)), flat = Math.max(0, Math.max(Math.abs(x) - 10.2, (Math.abs(z) - 14.4) * 0.9));
  const hill = Math.min(1, flat / 3) * (0.35 + 0.3 * Math.sin(x * 0.7 + z * 0.3) + 0.18 * Math.sin(z * 0.9 - x * 0.4));
  return r > 0.86 ? -0.1 + hill * Math.max(0, 1 - (r - 0.86) / 0.14) - Math.max(0, r - 0.86) * 5.2 : -0.1 + hill;
};
function terrain(b, L, i) {
  const N = 44, K = 13, at = (k, n) => { const a = n / N * Math.PI * 2, r = (k / K) * 1.14 * shore(a), j = k && k < K ? (hs(k, n % N) - 0.5) * 0.045 : 0, x = Math.cos(a) * RX * (r + j), z = Math.sin(a) * RZ * (r + j); return [x, groundY(x, z), z]; };
  const V = [];
  for (let k = 0; k < K; k++) for (let n = 0; n < N; n++) { const p = at(k, n), q = at(k, n + 1), s = at(k + 1, n + 1), t = at(k + 1, n); if (k) V.push(...p, ...q, ...s); V.push(...p, ...s, ...t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
  const inn = new THREE.Color(L.inner), out = new THREE.Color(L.outer), wet = new THREE.Color(L.wet), c = new THREE.Color();
  b.add(g, (x, y, z) => {
    const r = Math.hypot(x / RX, z / RZ) / shore(Math.atan2(z / RZ, x / RX)) + (hs(x, z) - 0.5) * 0.1;
    if (y < -0.42) return wet.getHex();
    c.copy(inn).lerp(out, r < 0.66 ? 0 : r > 0.76 ? 1 : 0.45); return c.getHex();
  }, { shade: 0, vary: i === 4 || i === 3 ? 0.045 : 0.075 });
}
// banan: ram, spelyta med mönster, linjer och slitage
function courtOn(b, is, i) {
  const { W, L, SL } = COURT, ap = darker(is.court2, 0.8), A = is.court, C = is.court2;
  b.add(box(W * 2 + 5.4, 0.12, L * 2 + 7.4), darker(ap, 0.7), { p: [0, -0.075, 0], vary: 0 });
  // kantytan i rutor, spelytan i ränder eller plattor
  for (let x = -3; x < 3; x++) for (let z = -6; z < 6; z++) { const w = (W * 2 + 5) / 6, d = (L * 2 + 7) / 12, cx = (x + 0.5) * w, cz = (z + 0.5) * d; b.add(box(w, 0.04, d), ap, { p: [cx, 0.0, cz], vary: 0.035, shade: 0 }); }
  const nz = i === 0 ? 10 : 8, nx = i === 0 ? 1 : i === 1 ? 2 : 4;
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const d = L * 2 / nz, w = W * 2 / nx, k = (i === 0 ? z : x + z) % 2; b.add(box(w, 0.04, d), i === 1 ? mix(A, C, hs(x, z)) : k ? A : mix(A, C, i === 0 ? 1 : 0.55), { p: [-W + (x + 0.5) * w, 0.012, -L + (z + 0.5) * d], vary: 0.012, shade: 0 });
  }
  // slitage: ljusa fläckar vid baslinjerna, glidspår i gruset, sprickor i isen
  if (i === 0) for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1; b.add(cyl(0.3 + hs(k) * 0.35, 0.3, 0.01, 7), mix(C, 0xd8c078, 0.4), { p: [(hs(k, 2) - 0.5) * 3.4, 0.033, s * (L - 0.25 - hs(k, 3) * 0.5)], s: [1.4, 1, 0.6], shade: 0 }); }
  if (i === 1) for (let k = 0; k < 16; k++) { const s = k % 2 ? 1 : -1; b.add(box(0.9 + hs(k), 0.01, 0.07), mix(C, 0xffd0a0, 0.3), { p: [(hs(k, 2) - 0.5) * 6, 0.034, s * (L - 1 - hs(k, 3) * 5)], r: [0, (hs(k, 4) - 0.5) * 1.2, 0], shade: 0 }); }
  if (i === 4) for (let k = 0; k < 13; k++) { let x = (hs(k) - 0.5) * W * 2, z = (hs(k, 2) - 0.5) * L * 2, a = hs(k, 3) * 6; for (let q = 0; q < 3; q++) { const l = 0.5 + hs(k, q + 5) * 0.6; b.add(box(l, 0.01, 0.028), 0xe8f8ff, { p: [x + Math.cos(a) * l / 2, 0.034, z - Math.sin(a) * l / 2], r: [0, a, 0], shade: 0, vary: 0 }); x += Math.cos(a) * l; z -= Math.sin(a) * l; a += (hs(k, q + 9) - 0.5) * 1.8; } }
  const line = (w, d, x, z) => b.add(box(w, 0.02, d), 0xfffdf6, { p: [x, 0.036, z], shade: 0, vary: 0, glow: 1 }), lw = 0.09;
  line(W * 2 + lw, lw, 0, L); line(W * 2 + lw, lw, 0, -L); line(lw, L * 2, W, 0); line(lw, L * 2, -W, 0); line(W * 2, lw, 0, SL); line(W * 2, lw, 0, -SL); line(lw, SL * 2, 0, 0); line(lw, 0.3, 0, L - 0.15); line(lw, 0.3, 0, -L + 0.15);
}
function netOn(b, L) {
  const w = COURT.W + 0.5, H = COURT.NET;
  for (const s of [-1, 1]) { b.add(cyl(0.075, 0.095, H + 0.12, 8), L.cloth[0], { p: [s * w, (H + 0.12) / 2, 0] }); b.add(ico(0.1), 0xffe070, { p: [s * w, H + 0.16, 0] }); b.add(cyl(0.17, 0.2, 0.08, 8), 0x4a5260, { p: [s * w, 0.05, 0] }); b.add(tube([[s * w, H - 0.05, 0], [s * (w + 0.75), 0.02, 0]], 0.014, 4), 0xe8e8e0); }
  const sag = (x) => H - 0.055 * (1 - (x / w) ** 2);
  for (let i = -9; i < 9; i++) { const x0 = i / 9 * w, x1 = (i + 1) / 9 * w, y0 = sag(x0), y1 = sag(x1); b.add(box(w / 9 + 0.004, 0.1, 0.06), 0xfffaf0, { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0], r: [0, 0, Math.atan2(y1 - y0, w / 9)], shade: 0.1, vary: 0 }); }
  b.add(box(0.07, H - 0.08, 0.05), 0xfffaf0, { p: [0, (H - 0.08) / 2, 0] });
  for (let i = -31; i <= 31; i++) { const x = i / 32 * w; b.add(box(0.014, sag(x) - 0.08, 0.014), 0x2a323c, { p: [x, (sag(x) - 0.04) / 2 + 0.02, 0], shade: 0, vary: 0 }); }
  for (let j = 1; j < 8; j++) b.add(box(w * 2, 0.014, 0.014), 0x2a323c, { p: [0, j * 0.108, 0], shade: 0, vary: 0 });
}
// tribunen på sidan: tre bänkrader, räcke, stolpar och randigt tygtak
function stand(b, side, L) {
  const x0 = side * (COURT.W + 3.6), wd = L.wood;
  for (let r = 0; r < 3; r++) { const h = 0.45 + r * 0.5, x = x0 + side * r * 1.05; for (let k = 0; k < 7; k++) { b.add(box(1.05, h, 1.98), k % 2 ? wd : mix(wd, 0xffffff, 0.07), { p: [x + side * 0.5, h / 2 - 0.05, (k - 3) * 2] }); } b.add(box(0.5, 0.07, 14.1), r % 2 ? L.cloth[1] : L.cloth[0], { p: [x + side * 0.62, h + 0.0, 0], vary: 0.02 }); }
  const xb = x0 + side * 3.15, xf = x0 + side * 0.9;
  for (const z of [-7, 0, 7]) { b.add(cyl(0.08, 0.1, 4.2, 6), mix(wd, 0x3a2a20, 0.35), { p: [xb, 2.1, z] }); }
  for (let k = 0; k < 14; k++) { const c = k % 2 ? L.cloth[0] : L.cloth[1], z = (k - 6.5) * 1.04; b.add(box(2.5, 0.06, 1.04), c, { p: [(xb + xf) / 2 + side * 0.35, 4.0, z], r: [0, 0, side * 0.24], vary: 0.02 }); b.add(plate([[-0.52, 0], [0.52, 0], [0, -0.42]], 0.04), c, { p: [xf + side * -0.02, 3.72, z], r: [0, Math.PI / 2, 0] }); }
  // reklamskyltar längs banan
  for (let k = 0; k < 6; k++) { const z = (k - 2.5) * 2.4, c = k % 2 ? L.cloth[0] : darker(L.cloth[0], 0.6); b.add(box(0.12, 0.62, 2.3), c, { p: [side * (COURT.W + 2.95), 0.32, z] }); b.add(box(0.14, 0.06, 2.34), 0xfff8e8, { p: [side * (COURT.W + 2.95), 0.65, z] }); sign(b, side * (COURT.W + 2.88), 0.33, z, -side * Math.PI / 2, k); }
}
// märkena på skyltarna: boll, stjärna, vinkel
function sign(b, x, y, z, ry, k) {
  const p = (dx, dy) => [x + dx * Math.cos(ry), y + dy, z - dx * Math.sin(ry)];
  if (k % 3 === 0) { b.add(plate(ngon(0.2, 10), 0.04), 0xe8ff3a, { p: p(0, 0), r: [0, ry, 0], shade: 0.1 }); for (const s of [-1, 1]) b.add(tube([[s * 0.15, 0.12, 0.03], [s * 0.07, 0, 0.03], [s * 0.15, -0.12, 0.03]], 0.016, 4), 0xffffff, { m: new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z) }); }
  else if (k % 3 === 1) for (let i = -1; i <= 1; i++) b.add(plate([[-0.12, 0.16], [0.02, 0.16], [0.16, 0], [0.02, -0.16], [-0.12, -0.16], [0.02, 0]], 0.04), i ? 0xffffff : 0xffe070, { p: p(i * 0.34, 0), r: [0, ry, 0] });
  else b.add(plate(star(0.22, 0.1), 0.05, 0.3), 0xffe070, { p: p(0, 0), r: [0, ry, 0] });
}
function courtside(b, L) {
  const wd = L.wood, m = (x, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  // domarstolen
  let M0 = m(COURT.W + 1.55, 0, -Math.PI / 2);
  for (const [x, z] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.35], [0.35, 0.35]]) b.add(tube([[x * 1.25, 0, z * 1.25], [x * 0.8, 1.9, z * 0.75]], 0.045, 5), 0xfff4e0, { m: M0 });
  for (let i = 0; i < 5; i++) b.add(box(0.72 - i * 0.05, 0.05, 0.08), wd, { m: M0, p: [0, 0.3 + i * 0.36, 0.44 - i * 0.045] });
  b.add(box(0.7, 0.08, 0.6), L.cloth[0], { m: M0, p: [0, 1.93, 0] }); b.add(box(0.7, 0.62, 0.08), L.cloth[0], { m: M0, p: [0, 2.25, -0.28], r: [-0.12, 0, 0] });
  b.add(cyl(0.025, 0.025, 1.4, 5), 0xe8e0d0, { m: M0, p: [0, 2.9, -0.34] }); parasol(b, COURT.W + 1.9, 0, L.cloth, 1.35, 0.72, false);
  // bänkar med handduk, väska, flaska, bollkorg
  for (const [z, s] of [[4.6, 1], [-4.6, -1]]) { M0 = m(COURT.W + 1.7, z, -Math.PI / 2); for (let i = 0; i < 3; i++) b.add(box(1.8, 0.05, 0.15), i % 2 ? wd : mix(wd, 0xffffff, 0.12), { m: M0, p: [0, 0.45, -0.18 + i * 0.18] }); for (const x of [-0.7, 0.7]) b.add(box(0.08, 0.45, 0.45), darker(wd, 0.6), { m: M0, p: [x, 0.22, 0] }); b.add(box(0.42, 0.035, 0.5), 0xfffaf0, { m: M0, p: [-0.45, 0.49, 0] }); b.add(box(0.42, 0.04, 0.09), L.cloth[0], { m: M0, p: [-0.45, 0.492, 0.12] }); b.add(wedge(0.62, 0.32, 0.34, 0.85), s > 0 ? 0x2a6ac8 : 0xd8483a, { m: M0, p: [0.42, 0.64, 0] }); b.add(box(0.64, 0.05, 0.1), 0xffd84a, { m: M0, p: [0.42, 0.66, 0.15] }); b.add(cyl(0.055, 0.06, 0.24, 7), 0x58d0f0, { m: M0, p: [0.0, 0.6, 0] }); b.add(cyl(0.03, 0.03, 0.06, 6), 0xffffff, { m: M0, p: [0.0, 0.75, 0] }); }
  const bx = -COURT.W - 1.75, bz = 6.6; b.add(loft([[0.3, 0.3], [0.85, 0.42]], 8), 0xc8ccd4, { p: [bx, 0, bz] }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.7; b.add(tube([[bx + Math.cos(a) * 0.3, 0, bz + Math.sin(a) * 0.3], [bx + Math.cos(a) * 0.36, 0.7, bz + Math.sin(a) * 0.36]], 0.025, 4), 0x6a7280); } for (let i = 0; i < 12; i++) b.add(ico(0.13), 0xe4fa3a, { p: [bx + Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.88 + (12 - i) * 0.012, bz + Math.sin(i * 2.4) * 0.09 * Math.sqrt(i)] });
  for (const [x, z] of [[bx + 0.6, bz + 0.7], [bx - 0.3, bz - 0.9], [-COURT.W - 1.4, -7.5]]) b.add(ico(0.13), 0xe4fa3a, { p: [x, 0.13, z] });
}
// bortre kortsidan: låg skylt med märken, vimpelrad mellan två master
function backEnd(b, L) {
  const z = -COURT.L - 4.1;
  for (let k = 0; k < 7; k++) { const x = (k - 3) * 1.85; b.add(box(1.78, 0.78, 0.14), k % 2 ? darker(L.cloth[0], 0.6) : L.cloth[0], { p: [x, 0.38, z] }); b.add(box(1.82, 0.07, 0.18), 0xfff8e8, { p: [x, 0.8, z] }); sign(b, x, 0.4, z + 0.075, 0, k + 1); }
  for (const s of [-1, 1]) { b.add(cyl(0.08, 0.11, 3.4, 7), L.wood, { p: [s * 7.1, 1.7, z] }); b.add(ico(0.15), 0xffe070, { p: [s * 7.1, 3.5, z] }); }
  const P = []; for (let i = 0; i <= 18; i++) { const x = -7.1 + i / 18 * 14.2; P.push([x, 3.3 - 0.75 * (1 - (x / 7.1) ** 2), z]); } b.add(tube(P, 0.018, 4), 0xfff4e0);
  for (let i = 0; i < 18; i++) { const [x, y] = P[i], [x2, y2] = P[i + 1]; b.add(plate([[-0.3, 0], [0.3, 0], [0, -0.52]], 0.03), [L.cloth[0], L.cloth[1], 0xffd84a][i % 3], { p: [(x + x2) / 2, (y + y2) / 2, z], r: [0, 0, Math.atan2(y2 - y, x2 - x)] }); }
}
// natur per ö. put(x, z) ger markhöjden.
const nara = (x, z) => (Math.abs(x) < 10.6 && Math.abs(z) < 15.2) || (z > 12 && Math.abs(x) < 12.4);   // aldrig på banan eller mellan kameran och spelaren
const NATURE = [
  (b, L) => {
    [[-13.6, -14], [13.4, -15.5], [-14.6, -2], [14.8, 3], [-12.6, 16.5], [13, 17.5], [-15.6, 8], [15.4, -7], [-9.6, -19.5], [9, -20.5], [-14.9, -9]].forEach(([x, z], k) => drawPalm(b, x, groundY(x, z) - 0.1, z, k + 1, 3.8 + (k % 3) * 0.7, 1.1));
    for (let k = 0; k < 20; k++) { const a = k / 20 * 6.28 + 0.15, r = 0.68 + hs(k) * 0.12, x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r; if (nara(x, z)) continue; drawBush(b, x, groundY(x, z), z, k % 2 ? 0x3a9c46 : 0x58b04a, 1 + hs(k, 2) * 0.6, k + 3, [0xff6a8a, 0xffd84a, 0xffffff][k % 3]); drawTuft(b, x + 1.1, groundY(x + 1.1, z + 0.6), z + 0.6, 0x4aa84a, 1.2, k); }
    // stråhydda på pålar, brygga med segelbåt, surfbrädor, parasoll
    const hx = -9.8, hz = -23.6, hy = groundY(hx, hz) + 0.2; for (const [x, z] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]]) b.add(cyl(0.1, 0.12, 1.4, 6), 0x8a6240, { p: [hx + x, hy + 0.2, hz + z] }); b.add(box(3.4, 0.16, 2.8), 0xc89a64, { p: [hx, hy + 0.75, hz] }); b.add(box(2.7, 1.5, 2.1), 0xe8c48a, { p: [hx, hy + 1.55, hz] }); for (let i = 0; i < 9; i++) b.add(box(0.05, 1.5, 0.05), 0xb08450, { p: [hx - 1.3 + i * 0.325, hy + 1.55, hz + 1.06] }); b.add(box(0.75, 1.15, 0.06), 0x5a3a28, { p: [hx - 0.45, hy + 1.4, hz + 1.08] }); b.add(box(0.6, 0.5, 0.06), 0x6ad0e8, { p: [hx + 0.65, hy + 1.7, hz + 1.08] });
    for (let i = 0; i < 4; i++) b.add(cyl(1.9 - i * 0.45, 2.45 - i * 0.45, 0.5, 9), i % 2 ? 0xd8a850 : 0xf0c868, { p: [hx, hy + 2.5 + i * 0.36, hz], r: [0, i * 0.3, 0], shade: 0.3, vary: 0.12 });
    for (let i = 0; i < 8; i++) { b.add(box(1.5, 0.09, 0.8), i % 2 ? 0xb88a58 : 0xcaa06c, { p: [7.5, -0.25, -26.5 - i * 0.86] }); if (i % 2) for (const s of [-1, 1]) b.add(cyl(0.09, 0.09, 1.6, 6), 0x7a5638, { p: [7.5 + s * 0.75, -0.5, -26.5 - i * 0.86] }); }
    boat(b, 11.5, -33, 0xff6b5a, 0xfff8ec); boat(b, -26, -58, 0x3a8ae8, 0xffe070);
    [[0xff6b5a, 0xffffff], [0x3ac8d8, 0xffe070], [0xffc83d, 0xff6b9a]].forEach(([c, d], i) => { const x = -12.6 + i * 0.75, z = -11.4, y = groundY(x, z); b.add(plate([[0, 1.05], [0.24, 0.55], [0.28, -0.3], [0.16, -1], [-0.16, -1], [-0.28, -0.3], [-0.24, 0.55]], 0.1, 0.2), (px, py) => (Math.abs(py - y - 1.1) < 0.22 ? d : c), { p: [x, y + 1.0, z], r: [-0.1, 0.35, (i - 1) * 0.08] }); });
    parasol(b, 12.2, 11.5, L.cloth); parasol(b, -12, 11.8, [0x3ac8d8, 0xffffff]); far(b, 0x5ab8a8, 0x8ad0a0);
  },
  (b, L) => {
    // vulkanen med lavafloder, svarta klippor, brända träd, lavapölar
    const vx = -15, vz = -72; b.add(jitter(loft([[-3, 30, 26], [4, 21, 18], [12, 13.5, 11.5], [20, 7.5, 6.5], [26, 4.6, 4.0]], 14), 1.6, 8), (x, y) => (y > 21 ? 0x6a3a38 : y > 11 ? 0x4e363c : 0x3c2e38), { p: [vx, -1, vz], shade: 0.1, vary: 0.14 });
    b.add(cyl(4.2, 4.4, 0.6, 10), 0xffc040, { p: [vx, 24.8, vz], glow: 1 }); for (const [a, l] of [[1.2, 1], [1.75, 0.75], [2.3, 0.9], [0.6, 0.6]]) { const P = [], R2 = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * l, y = 25.3 - t * 23, r = 4.6 + t * 12 + t * t * 12, q = a + Math.sin(i * 1.7 + a) * 0.1; P.push([vx + Math.cos(q) * r, y, vz + Math.sin(q) * r * 0.86]); R2.push(0.8 - t * 0.25); } b.add(tube(P, R2, 5), (x, y) => (y > 16 ? 0xffb030 : y > 8 ? 0xff7a1a : 0xf0481a), { glow: 1 }); }
    for (let i = 0; i < 7; i++) drawCloud(b, vx + Math.sin(i * 1.3) * 2 + i * 1.7, 28 + i * 3.2, vz, mix(0x6a4a50, 0xd89080, i / 7), 1.5 + i * 0.35, i + 2);
    for (let k = 0; k < 22; k++) { const a = k / 22 * 6.28, r = 0.7 + hs(k) * 0.16, x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r; if (nara(x, z)) continue; if (k % 3) drawRock(b, x, groundY(x, z), z, k % 2 ? 0x4a3a42 : 0x5e484a, 1.1 + hs(k, 2) * 1.2, k + 2); else for (let i = 0; i < 4; i++) b.add(jitter(cone(0.32, 1.7 - i * 0.3, 5), 0.06, k + i), i % 2 ? 0x3a2c38 : 0x54404a, { p: [x + Math.cos(i * 1.9) * 0.4 * (i ? 1 : 0), groundY(x, z) + 0.6 - i * 0.1, z + Math.sin(i * 1.9) * 0.4 * (i ? 1 : 0)], r: [Math.sin(i * 1.9) * 0.3 * (i ? 1 : 0), i, -Math.cos(i * 1.9) * 0.3 * (i ? 1 : 0)] }); }
    for (const [x, z, s] of [[-12.4, 6, 1.1], [12.8, -10.6, 1.3], [-12.8, -12, 1], [12.4, 13.6, 1.2], [3, -20, 1.5]]) { const y = Math.max(groundY(x, z), 0) + 0.06; b.add(jitter(cyl(1.25, 1.35, 0.14, 9), 0.12, 4), 0x2c2228, { p: [x, y, z], s: [s, 1, s] }); b.add(cyl(1.0, 1.0, 0.1, 8), 0xff7a1a, { p: [x, y + 0.05, z], s: [s, 1, s], glow: 1 }); b.add(cyl(0.55, 0.55, 0.12, 7), 0xffd050, { p: [x + 0.1, y + 0.06, z], s: [s, 1, s], glow: 1 }); }
    for (const [x, z] of [[-14, -7], [14.4, 4], [-13.6, 14], [13.6, -17]]) { const y = groundY(x, z); b.add(tube([[x, y, z], [x + 0.2, y + 1.4, z], [x - 0.1, y + 2.6, z]], [0.22, 0.15, 0.06], 6), 0x2e242a); for (const [a, h] of [[0.4, 1.3], [2.6, 1.8], [4.3, 2.1]]) b.add(tube([[x + 0.15, y + h, z], [x + Math.cos(a) * 0.7, y + h + 0.5, z + Math.sin(a) * 0.7], [x + Math.cos(a) * 0.95, y + h + 1.0, z + Math.sin(a) * 0.95]], [0.09, 0.05, 0.015], 5), 0x3a2e34); }
    far(b, 0x5a3a48, 0x7a4a50);
  },
  (b, L) => {
    const C = [0xff5f86, 0xffa03c, 0xa45cff, 0x38d8c8, 0xffd84a];
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.28 + 0.1, r = 0.68 + hs(k) * 0.2, x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r; if (nara(x, z)) continue; drawCoral(b, x, groundY(x, z) - 0.05, z, C[k % 5], 1.15 + hs(k, 2) * 0.9, k + 1); }
    for (const [x, z, k] of [[-13.8, -14.5, 1], [14.2, -8, 4], [13.4, 15, 6], [-14.4, 4, 3]]) drawPalm(b, x, groundY(x, z) - 0.1, z, k, 4.2, 1.05);
    // jättemussla med pärla, sjöstjärnor, snäckor, klippbåge i havet, solen
    const mx = 11.9, mz = 7.6, my = groundY(mx, mz) + 0.05; for (const s of [0, 1]) for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36; b.add(loft([[0, 0.05, 0.04], [0.55, 0.2, 0.12], [1.0, 0.23, 0.1], [1.12, 0.06]], 6), i % 2 ? 0xffc0d8 : 0xffe0ec, { p: [mx, my + 0.1, mz], r: [0, -Math.PI / 2, s ? 0.2 : 1.35], m: null, s: [1, 1, 1], ...{ r: [Math.sin(a) * 1.2, -1.57, s ? 0.35 : 1.3] } }); } b.add(ico(0.3, 1), 0xffffff, { p: [mx - 0.45, my + 0.42, mz], shade: 0.1 });
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, x = Math.cos(a) * RX * 0.72, z = Math.sin(a) * RZ * 0.7; if (nara(x, z)) continue; b.add(plate(star(0.4, 0.17), 0.12, 0.5), [0xff7a4a, 0xff5f86, 0xffc83d][k % 3], { p: [x, groundY(x, z) + 0.1, z], r: [-Math.PI / 2, 0, k] }); }
    for (const [x, z, s] of [[-26, -52, 1], [24, -62, 1.3], [38, -44, 0.8]]) { b.add(jitter(tube([[-5, -2, 0], [-4.6, 5, 0], [-2, 8.4, 0], [1.6, 8.2, 0], [4, 5, 0], [4.4, -2, 0]], [2.4, 1.9, 1.5, 1.4, 1.5, 2.1], 7), 0.7, 5), 0xe08a90, { p: [x, -1, z], s, top: 0xffc8a8, shade: 0.3 }); for (let i = 0; i < 3; i++) drawBush(b, x - 2 * s + i * 1.8 * s, -1 + 9 * s, z, 0x58b08a, 1.4 * s, i); }
    for (const [r, c] of [[9, 0xffe8a8], [7.2, 0xfff6d8]]) b.add(plate(ngon(r, 20), 0.2), c, { p: [12, 10, -150 + (9 - r) * 0.3], glow: 1 }); far(b, 0xb87aa8, 0xe09aa8); boat(b, -9, -40, 0xffffff, 0xff7ab0);
  },
  (b, L) => {
    // Stormtoppen: öar i molnen, kristaller, tempelpelare med blixtledare
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.28, x = Math.cos(a) * RX * 1.02, z = Math.sin(a) * RZ * 1.02; drawCloud(b, x, -1.2 + hs(k) * 0.4, z, k % 2 ? 0xe8e6fc : 0xcac6f0, 1.7 + hs(k, 3) * 0.9, k + 1); }
    for (let k = 0; k < 20; k++) { const a = k / 20 * 6.28 + 0.2, r = 0.7 + hs(k) * 0.1, x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r; if (nara(x, z)) continue; if (k % 2) drawCrystal(b, x, groundY(x, z), z, [0x9a6aff, 0x5ac8ff, 0xffd84a][k % 3], 1 + hs(k, 2) * 0.7, k); else drawBush(b, x, groundY(x, z), z, 0x8a86d0, 1.1, k, 0xffe070); }
    for (const [x, z, h] of [[-13.2, -13, 5], [13.2, -13, 5], [-13.6, 0, 4.4], [13.6, 1, 4.4], [-13, 13, 5], [13, 14, 3]]) { const y = groundY(x, z); b.add(box(1.7, 0.4, 1.7), 0xd8d4f0, { p: [x, y + 0.2, z] }); b.add(cyl(0.5, 0.58, h, 10), (px, py, pz, nx, ny, nz) => (Math.floor(Math.atan2(nz, nx) * 3.2) % 2 ? 0xf0ecff : 0xc8c2ea), { p: [x, y + 0.4 + h / 2, z] }); b.add(box(1.5, 0.35, 1.5), 0xe8e4fa, { p: [x, y + h + 0.55, z] }); if (h > 4.5) { b.add(cyl(0.05, 0.08, 1.5, 5), 0xffd84a, { p: [x, y + h + 1.5, z] }); b.add(octa(0.28), 0xfff27a, { p: [x, y + h + 2.5, z], glow: 1 }); } }
    for (const [x, y, z, s] of [[-28, 10, -62, 1.6], [22, 15, -72, 2], [42, 6, -56, 1.3], [-46, 18, -80, 1.8]]) { b.add(jitter(loft([[-5, 0.4], [-2.4, 2.4], [-0.4, 4.2], [0, 4.3]], 9), 0.5, 4), 0x6a5a9a, { p: [x, y, z], s, top: 0x9a8ac8 }); b.add(cyl(4.2, 4.3, 0.4, 9), 0x8ac8b0, { p: [x, y + 0.1 * s, z], s }); drawCrystal(b, x - 1.5 * s, y + 0.2 * s, z, 0xb08aff, 1.4 * s, 2); for (const q of [-0.8, 1.2]) { b.add(cyl(0.35, 0.4, 3, 8), 0xf0ecff, { p: [x + q * s, y + 1.7 * s, z], s }); } b.add(wedge(3.4, 0.7, 1.2, 0.6), 0xe0daf8, { p: [x + 0.2 * s, y + 3.5 * s, z], s }); }
  },
  (b, L) => {
    for (const [x, z, h, r, k] of [[-44, -86, 34, 24, 1], [0, -104, 46, 30, 2], [44, -88, 32, 24, 3], [-76, -70, 26, 22, 4], [78, -72, 28, 24, 5]]) b.add(jitter(loft([[-3, r], [h * 0.3, r * 0.66], [h * 0.62, r * 0.36], [h * 0.86, r * 0.14], [h, 0.4]], 11), 2.4, k + 3), (px, py, pz, nx, ny) => (py > h * (0.42 + hs(px, pz) * 0.16) || ny > 0.72 ? 0xf6fbff : py > h * 0.2 ? 0x7c94b4 : 0x647c9c), { p: [x, -1, z], shade: 0, vary: 0.07 });
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.28 + 0.1, r = 0.7 + hs(k) * 0.13, x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r; if (nara(x, z)) continue; if (k % 3) drawPine(b, x, groundY(x, z) - 0.1, z, 1 + hs(k, 2) * 0.6, k, k % 2 ? 0x2f7068 : 0x3a8074); else drawRock(b, x, groundY(x, z), z, 0xa8c8e4, 1.4, k + 2, 0xffffff); }
    // isberg, igloo, snögubbe
    for (const [x, z, s] of [[-24, -42, 1.5], [18, -46, 2], [34, -36, 1.2], [-36, -30, 1.4], [6, -60, 1.6]]) { b.add(jitter(loft([[-1, 2.6], [0.6, 2.4], [2.4, 1.5], [3.8, 0.3]], 7), 0.6, Math.round(x + 50)), 0x9ad4f0, { p: [x, -0.8, z], s, top: 0xffffff, shade: 0.2 }); }
    const ix = -7.5, iz = -20.6, iy = groundY(ix, iz) - 0.05; for (let j = 0; j < 4; j++) { const r = [1.9, 1.75, 1.35, 0.7][j], r2 = [1.75, 1.35, 0.7, 0.1][j]; b.add(cyl(r2, r, [0.6, 0.6, 0.5, 0.25][j], 11), j % 2 ? 0xffffff : 0xe0f0fc, { p: [ix, iy + [0.3, 0.9, 1.45, 1.8][j], iz], r: [0, j * 0.28, 0], vary: 0.06 }); } b.add(cyl(0.7, 0.75, 1.0, 8), 0xe8f6ff, { p: [ix, iy + 0.35, iz + 1.8], r: [Math.PI / 2, 0, 0] }); b.add(plate(ngon(0.5, 8), 0.05), 0x2a4a6a, { p: [ix, iy + 0.4, iz + 2.32] });
    const sx = 9.4, sz = -19.4, sy = groundY(sx, sz); b.add(ico(0.75, 1), 0xffffff, { p: [sx, sy + 0.6, sz], shade: 0.15 }); b.add(ico(0.54, 1), 0xffffff, { p: [sx, sy + 1.55, sz], shade: 0.15 }); b.add(ico(0.4, 1), 0xffffff, { p: [sx, sy + 2.3, sz], shade: 0.12 }); b.add(cone(0.08, 0.5, 5), 0xff8a2a, { p: [sx, sy + 2.28, sz + 0.55], r: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) { b.add(ico(0.06), 0x1a1a22, { p: [sx + s * 0.15, sy + 2.42, sz + 0.34] }); b.add(tube([[sx + s * 0.45, sy + 1.65, sz], [sx + s * 1.0, sy + 2.05, sz + 0.1]], 0.04, 4), 0x6a4a34); } b.add(ring(0.42, 0.11, 10, 5), 0xff5a4a, { p: [sx, sy + 1.98, sz], r: [Math.PI / 2, 0, 0] }); b.add(cyl(0.3, 0.32, 0.42, 8), 0x2a2a38, { p: [sx, sy + 2.82, sz] }); b.add(cyl(0.5, 0.5, 0.06, 9), 0x2a2a38, { p: [sx, sy + 2.62, sz] });
  },
];
function boat(b, x, z, hull, sail) {
  b.add(loft([[-0.7, 0.5, 1.2], [-0.1, 0.85, 1.9], [0.15, 0.95, 2.2]], 8), (px, py) => (py > -0.72 ? 0xffffff : hull), { p: [x, -0.5, z], r: [0, 1.2, 0] }); b.add(cyl(0.07, 0.08, 5, 6), 0x9a7450, { p: [x, 1.9, z] });
  b.add(plate([[0.12, -1.6], [2.1, -1.5], [0.12, 2.1]], 0.05), sail, { p: [x, 1.9, z], r: [0, 0.35, 0] }); b.add(plate([[-0.12, -1.5], [-1.4, -1.5], [-0.12, 1.5]], 0.05), hull, { p: [x, 1.8, z], r: [0, 0.35, 0] });
}
function parasol(b, x, z, [a, c], y = groundY(x, z), R = 1.45, pole = true) { if (pole) b.add(cyl(0.05, 0.05, 2.3, 6), 0xfff4e0, { p: [x, y + 1.1, z], r: [0, 0, 0.12] }); for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283, q2 = (i + 1) / 10 * 6.283, g = new THREE.BufferGeometry(), t = [x - 0.14, y + 2.55, z], p = [x - 0.1 + Math.cos(q) * R, y + 1.95, z + Math.sin(q) * R], r = [x - 0.1 + Math.cos(q2) * R, y + 1.95, z + Math.sin(q2) * R]; g.setAttribute('position', new THREE.Float32BufferAttribute([...t, ...r, ...p, ...t, ...p, ...r], 3)); b.add(g, i % 2 ? a : c, { shade: 0.1 }); } if (pole) b.add(box(1.0, 0.05, 2), a, { p: [x + 1.3, y + 0.12, z] }); }
// avlägsna öar i diset
function far(b, c, top) { for (const [x, z, s] of [[-62, -112, 1.4], [30, -124, 1.8], [70, -104, 1.2], [-104, -70, 1.5], [108, -60, 1.6]]) { b.add(jitter(loft([[-2, 13, 8], [2.4, 8, 5.4], [5.4, 3.6, 2.6], [6.6, 0.6]], 9), 1.1, Math.round(x + 120)), c, { p: [x, -1, z], s, top, shade: 0.15 }); } }

// publiken: varje åskådare är en enda mesh i två lägen (sitter, jublar). Formerna delas mellan öarna.
const seatCache = new Map();
function seatGeo(sp) {
  if (!seatCache.has(sp)) {
    const f = makeCritter(sp); f.userData.armR.remove(f.userData.racket);
    seatCache.set(sp, [false, true].map((c) => { animCritter(f, { t: 0.17, run: 0, swing: -1, cheer: c }); f.userData.rig.position.y = 0; f.userData.armR.rotation.x = c ? -2.8 : -0.3; f.userData.legL.rotation.x = f.userData.legR.rotation.x = c ? 0 : -1.3; f.userData.rig.rotation.y = 0; const g = flatten(f).build(FM); return g.children.map((m) => { m.geometry.userData.shared = true; return m; }); }));
  }
  return seatCache.get(sp);
}
function spectator(sp, x, y, z, ry, k) {
  const g = new THREE.Group(), [sit, up] = seatGeo(sp).map((ms) => { const q = new THREE.Group(); for (const m of ms) { const c = m.clone(); c.castShadow = false; q.add(c); } g.add(q); return q; });
  up.visible = false; g.scale.setScalar(0.72); g.position.set(x, y, z); g.rotation.y = ry; env.add(g); crowd.push({ o: g, sit, up, y, ph: k * 1.37, cheer: 0 });
}

export function buildIsland(i) {
  if (i === islandIdx && env) return;
  islandIdx = i;
  if (env) { scene.remove(env); env.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); }
  crowd = []; torches = []; clouds = [];
  const is = ISLANDS[i], L = LOOK[i]; env = new THREE.Group(); scene.add(env);
  scene.background = new THREE.Color(L.sky[1]);
  scene.fog = new THREE.Fog(mix(L.sky[1], L.sky[2], 0.55), 55, 190);
  rim.value.set(L.rim); hemiBase = L.amb;
  const sun = scene.getObjectByName('sun'), hemi = scene.getObjectByName('hemi');
  sun.color.set(L.sunC); sun.intensity = L.sun; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]);
  // himlen i tre toner med fasetter
  const skyGeo = new THREE.SphereGeometry(185, 26, 22), cols = [], [t0, t1, t2] = L.sky.map((c) => new THREE.Color(c)), p = skyGeo.attributes.position;
  for (let k = 0; k < p.count; k++) { const y = Math.max(0, p.getY(k) / 185), c = y < 0.24 ? t2.clone().lerp(t1, y / 0.24) : t1.clone().lerp(t0, Math.min(1, (y - 0.24) / 0.5)); cols.push(c.r, c.g, c.b); }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  env.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  // havet: tätare rutor nära ön, grunt vatten vid stranden och djupt längre ut
  const sg = new THREE.PlaneGeometry(2, 2, 46, 46); sg.rotateX(-Math.PI / 2); const sp = sg.attributes.position, sc = [], sh = new THREE.Color(L.shallow), dp = new THREE.Color(L.deep), hz = new THREE.Color(mix(L.deep, L.sky[2], 0.35)), cc = new THREE.Color();
  for (let k = 0; k < sp.count; k++) {
    const u = sp.getX(k), v = sp.getZ(k), x = Math.sign(u) * (Math.abs(u) ** 1.9) * 175 + (hs(k) - 0.5) * 1.1, z = Math.sign(v) * (Math.abs(v) ** 1.9) * 175 + (hs(k, 2) - 0.5) * 1.1; sp.setXYZ(k, x, 0, z);
    const r = Math.hypot(x / RX, z / RZ) / shore(Math.atan2(z / RZ, x / RX)); if (r < 1.45) cc.copy(sh).lerp(dp, Math.max(0, (r - 0.98) / 0.47)); else cc.copy(dp).lerp(hz, Math.min(1, (r - 1.45) / 4)); cc.multiplyScalar(0.95 + hs(k, 5) * 0.1); sc.push(cc.r, cc.g, cc.b);
  }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  sea = new THREE.Mesh(sg, SEA); sea.position.y = -0.62; env.add(sea); seaBase = Float32Array.from(sp.array);
  // skummet: två band längs kusten som andas in och ut
  for (const [k0, w, o] of [[0.985, 0.035, 0.85], [1.05, 0.022, 0.45]]) { const V = [], N = 66, q = (n, e) => { const a = n / N * Math.PI * 2, r = shore(a) * (k0 + e * w * (0.5 + hs(n % N, k0 * 9))); return [Math.cos(a) * RX * r, 0, Math.sin(a) * RZ * r]; }; for (let n = 0; n < N; n++) V.push(...q(n, 0), ...q(n + 1, 1), ...q(n, 1), ...q(n, 0), ...q(n + 1, 0), ...q(n + 1, 1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: L.foam, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false })); f.position.y = -0.3; f.userData.foam = k0 > 1 ? 1.7 : 0; f.userData.op = o; env.add(f); }
  // marken och banan tar emot skuggor, allt annat kastar dem också
  const flat = new Bit(); terrain(flat, L, i); courtOn(flat, is, i); flat.build(VM, env); for (const m of env.children.slice(-2)) m.castShadow = false;
  const b = new Bit(); netOn(b, L); stand(b, -1, L); stand(b, 1, L); courtside(b, L); backEnd(b, L); NATURE[i](b, L); b.build(VM, env);
  // publiken: tre rader på varje sida
  for (const side of [-1, 1]) for (let k = 0; k < 21; k++) { const row = k % 3; if (hs(k, side + 3) < 0.12) continue; spectator(L.crowd[(k * 2 + (side > 0 ? 2 : 0) + row) % L.crowd.length], side * (COURT.W + 4.15 + row * 1.05), 0.36 + row * 0.5, -6.3 + Math.floor(k / 3) * 2.05 + row * 0.35, -side * Math.PI / 2, k + side * 9); }
  for (let k = 0; k < 4; k++) spectator(L.crowd[(k + 1) % L.crowd.length], (k < 2 ? -1 : 1) * (4.4 + (k % 2) * 1.6), 0, -COURT.L - 5.1, 0, k + 40);
  if (i === 1) for (const [x, z] of [[-7.1, -13.2], [7.1, -13.2], [-7.1, 13], [7.1, 13]]) { const t = makeTorch(); t.position.set(x, 0, z); env.add(t); torches.push(t); }
  for (let k = 0; k < 7; k++) { const cb = new Bit(); drawCloud(cb, 0, 0, 0, [0xffffff, 0xffc8a8, 0xffe4ec, 0x9a90d8, 0xffffff][i], 2.6 + (k % 3), k + 1); const c = cb.build(CLOUD); c.children.forEach((m) => { m.castShadow = m.receiveShadow = false; }); c.position.set(-90 + k * 31, 26 + (k % 3) * 9, -112 - (k % 2) * 22); env.add(c); clouds.push(c); }
}
const SEA = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const CLOUD = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x6a7080 });
let hemiBase = 1.25;
export const currentIsland = () => islandIdx;

// ---------- vädret: regn på Korallrevet, vind på Stormtoppen (rapporten 19 dec, s6) ----------
let rainMesh = null, flag = null, flagDir = 0, flagPow = 0;
// w: { rain: bool, wind: m/s² i sidled (+ = åt höger sett från spelaren), 0 = ingen flagga }
export function setWeather(w = {}) {
  if (w.rain && !rainMesh) {
    const n = 420, a = new Float32Array(n * 6);
    for (let k = 0; k < n; k++) { const x = (Math.random() - 0.5) * 30, y = Math.random() * 14, z = (Math.random() - 0.5) * 40; a.set([x, y, z, x + 0.04, y + 0.45, z], k * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.55 })); scene.add(rainMesh);
  }
  if (rainMesh) rainMesh.visible = !!w.rain;
  if (w.wind != null && !flag) {
    flag = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 6), mat(0xeeeeee)); pole.position.y = 1.7; flag.add(pole);
    const cloth = new THREE.Group(); cloth.position.y = 3.15; flag.add(cloth); flag.userData.cloth = cloth;
    const tri = new THREE.Shape(); tri.moveTo(0, 0.3); tri.lineTo(1.3, 0); tri.lineTo(0, -0.3); tri.lineTo(0, 0.3);
    const cl = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(0xff5a4a, { side: THREE.DoubleSide, emissive: 0x401010 })); cloth.add(cl);
    flag.position.set(-COURT.W - 1.3, 0, -3); scene.add(flag);
  }
  if (flag) {
    flag.visible = !!w.wind;
    // tyget pekar åt vinden: +x = höger; svagare vind = slakare flagga
    if (w.wind) { flagDir = w.wind > 0 ? 0 : Math.PI; flagPow = Math.min(1, Math.abs(w.wind) / 1.3); }
  }
}

// ---------- bollen ----------
export function setBall(p, show = true, alpha = 1) {
  ballMesh.visible = show && alpha > 0.02; ballShadow.visible = show && alpha > 0.02;
  ballMat.opacity = alpha; ballShadow.material.opacity = 0.32 * alpha;
  if (windMesh.visible) { windMesh.position.copy(p); windMesh.visible = show; }
  if (!show) return;
  ballMesh.position.copy(p); ballMesh.position.y += 0.05;   // synlig boll är större än fysikens R
  ballShadow.position.set(p.x, 0.04, p.z);
  const s = Math.max(0.4, 1 - p.y * 0.12); ballShadow.scale.setScalar(s); ballShadow.material.opacity = 0.32 * s * alpha;
}
// soft: hjältens eget färgade bollspår (nivå 5) – färg men inte specialslagets glöd och gnistor
export function setTrail(on, col = 0xffffff, soft = false) {
  trailOn = on; trailCol = col;
  const sp = on && col !== 0xffffff && !soft;   // specialslag: glöd, stora spår och gnistor
  aura.visible = sp; if (sp) aura.material.color.set(col);
  trail.forEach((t, i) => { t.material.color.set(col); t.material.opacity = sp ? 0.75 - i * 0.05 : soft ? 0.7 - i * 0.05 : 0.5; t.scale.setScalar(sp ? 2.2 : soft ? 1.5 : 1); if (!on) t.visible = false; });
}
// bollens utseende under ett specialslag: fire|bolt|wind|wave|ice|rock|ghost|star|rainbow|ink|null
export function ballStyle(fx, col = 0xffffff) {
  styleFx = fx;
  rockMesh.visible = fx === 'rock';
  windMesh.visible = fx === 'wind'; windMesh.material.color.set(col);
}
// ---------- skakning, blixt, chockvåg, is/bläck på banan, låtsasbollar ----------
export function shake(a) { shakeA = Math.max(shakeA, a); }
export function applyShake(cam, dt) {
  if (shakeA <= 0.001) return;
  cam.position.x += (Math.random() - 0.5) * shakeA; cam.position.y += (Math.random() - 0.5) * shakeA * 0.7;
  shakeA = Math.max(0, shakeA - dt * 2.2);
}
const statAdd = (mesh, max, grow = 0) => { scene.add(mesh); stat.push({ mesh, life: 0, max, grow }); return mesh; };
export function bolt(p, col = 0xfff040) {
  const g = new THREE.Group();
  let x = p.x, y = 16, z = p.z;
  const m0 = new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const ny = y - 2, nx = i === 7 ? p.x : p.x + (Math.random() - 0.5) * 1.6, nz = i === 7 ? p.z : p.z + (Math.random() - 0.5) * 1.2;
    const len = Math.hypot(nx - x, ny - y, nz - z);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.14, len, 0.14), m0);
    seg.position.set((x + nx) / 2, (y + ny) / 2, (z + nz) / 2);
    seg.lookAt(nx, ny, nz); seg.rotateX(Math.PI / 2);
    g.add(seg); x = nx; y = ny; z = nz;
  }
  statAdd(g, 0.35);
  shock(p, col, 2.5);
}
export function shock(p, col = 0xffffff, r = 3) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.08, p.z); ring.scale.setScalar(0.3);
  statAdd(ring, 0.5, r);
}
// täcker en planhalva (side: 1 = spelarens, −1 = rivalens) med is eller bläck tills poängen är slut
export function patch(side, kind, col) {
  const g = new THREE.Group();
  if (kind === 'ice') {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(COURT.W * 2 + 1, COURT.L + 0.5), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false }));
    pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.05, side * COURT.L / 2); g.add(pl);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), new THREE.MeshLambertMaterial({ color: 0xe8fbff, emissive: 0x3a7a9a, flatShading: true })); c.scale.y = 2.2; c.position.set((Math.random() * 2 - 1) * (COURT.W + 1.2), 0.3, side * (1 + Math.random() * (COURT.L - 1))); g.add(c); }
  } else {
    for (let i = 0; i < 7; i++) { const sp = new THREE.Mesh(new THREE.CircleGeometry(0.7 + Math.random() * 0.8, 9), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false })); sp.rotation.x = -Math.PI / 2; sp.position.set((Math.random() * 2 - 1) * COURT.W, 0.05 + i * 0.002, side * (1.5 + Math.random() * (COURT.L - 2))); g.add(sp); }
  }
  scene.add(g); patches.push(g);
}
export function clearPatches() { for (const g of patches) scene.remove(g); patches.length = 0; }
export function setDecoys(list, col = 0xffffff) {
  while (decoyMeshes.length < list.length) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshBasicMaterial({ color: 0xe8ff3a, transparent: true, opacity: 0.9 })); const a = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); d.add(a); d.userData.aura = a; scene.add(d); decoyMeshes.push(d); }
  decoyMeshes.forEach((d, i) => { const p = list[i]; d.visible = !!p; if (p) { d.position.copy(p); d.position.y += 0.05; d.userData.aura.material.color.set(col); d.rotation.y += 0.3; } });
}

let trailT = 0;
function updTrail(dt) {
  trailT += dt;
  if (!trailOn || trailT < 0.02) return;
  trailT = 0;
  for (let k = trail.length - 1; k > 0; k--) { trail[k].position.copy(trail[k - 1].position); trail[k].visible = trail[k - 1].visible; }
  trail[0].position.copy(ballMesh.position); trail[0].visible = ballMesh.visible;
}

// ---------- effekter ----------
export function burst(p, color = 0xffffff, n = 10, speed = 3, size = 0.08) {
  for (let k = 0; k < n; k++) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ color, transparent: true }));
    mesh.position.copy(p);
    const a = Math.random() * Math.PI * 2, u = Math.random();
    fx.push({ mesh, v: new THREE.Vector3(Math.cos(a) * speed * (0.4 + u), 1.5 + Math.random() * speed, Math.sin(a) * speed * (0.4 + u)), life: 0, max: 0.5 + Math.random() * 0.4 });
    scene.add(mesh);
  }
}
export function flash() { flashT = 0.25; }
export function cheer(amount = 1) { for (const c of crowd) c.cheer = Math.max(c.cheer, amount * (0.6 + Math.random() * 0.6)); }

// ---------- varje bildruta ----------
let time = 0;
export function tickWorld(dt) {
  time += dt;
  if (sea && seaBase) {
    const pos = sea.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = seaBase[k * 3], z = seaBase[k * 3 + 2];
      pos.array[k * 3 + 1] = Math.sin(x * 0.42 + time * 1.1) * 0.13 + Math.cos(z * 0.37 + time * 0.8) * 0.13;
    }
    pos.needsUpdate = true;   // fasetterna får sina normaler i skuggaren
  }
  for (const c of crowd) {
    c.cheer = Math.max(0, c.cheer - dt * 0.5);
    const on = c.cheer > 0.15; c.sit.visible = !on; c.up.visible = on;
    c.o.position.y = c.y + (on ? Math.abs(Math.sin(time * 9 + c.ph)) * 0.28 : 0); c.o.rotation.z = on ? 0 : Math.sin(time * 1.6 + c.ph) * 0.035;
  }
  for (const tch of torches) { const f = tch.userData.flame; f.scale.y = 1 + Math.sin(time * 14 + tch.position.x) * 0.2; }
  for (const c of clouds) { c.position.x += dt * 0.6; if (c.position.x > 110) c.position.x = -110; }
  env?.children.forEach((o) => { if (o.userData.foam != null) { const k = Math.sin(time * 0.9 + o.userData.foam); o.scale.set(1 + k * 0.012, 1, 1 + k * 0.012); o.material.opacity = o.userData.op * (0.75 + k * 0.25); } });
  for (let k = fx.length - 1; k >= 0; k--) {
    const f = fx[k]; f.life += dt;
    f.v.y -= 9 * dt; f.mesh.position.addScaledVector(f.v, dt); f.mesh.rotation.x += dt * 6;
    f.mesh.material.opacity = 1 - f.life / f.max;
    if (f.life >= f.max) { scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.material.dispose(); fx.splice(k, 1); }
  }
  // stormöns blixtar
  if (islandIdx === 3 && Math.random() < dt * 0.08) flashT = 0.18;
  if (flashT > 0) { flashT -= dt; scene.getObjectByName('hemi').intensity = hemiBase + Math.max(0, flashT) * 8; } else scene.getObjectByName('hemi').intensity = hemiBase;
  for (let k = stat.length - 1; k >= 0; k--) {
    const f = stat[k]; f.life += dt; const u = f.life / f.max;
    if (f.grow) f.mesh.scale.setScalar(0.3 + u * f.grow);
    f.mesh.traverse((o) => { if (o.material) o.material.opacity = Math.max(0, 1 - u); });
    if (f.life >= f.max) { scene.remove(f.mesh); f.mesh.traverse((o) => { o.geometry?.dispose(); }); stat.splice(k, 1); }
  }
  if (styleFx === 'rainbow' && trailOn) { hue = (hue + dt * 2.5) % 1; const c = new THREE.Color().setHSL(hue, 1, 0.6); aura.material.color.copy(c); trail.forEach((t, i) => t.material.color.setHSL((hue + i * 0.08) % 1, 1, 0.6)); trailCol = c.getHex(); }
  if (windMesh.visible) { windMesh.rotation.y += dt * 14; }
  // vädret (rapporten 19 dec, s6): regnet faller och flaggan fladdrar åt vindens håll
  if (rainMesh?.visible) {
    const a = rainMesh.geometry.attributes.position.array;
    for (let k = 0; k < a.length; k += 6) {
      let y = a[k + 1] - dt * 16; if (y < 0) y += 14;
      a[k + 1] = y; a[k + 4] = y + 0.45; a[k + 3] = a[k] + 0.04;
    }
    rainMesh.geometry.attributes.position.needsUpdate = true;
  }
  if (flag?.visible) { const c = flag.userData.cloth; c.rotation.y = flagDir + Math.sin(time * 9) * 0.12 * flagPow; c.scale.x = 0.7 + flagPow * 0.3 + Math.sin(time * 13) * 0.04; }
  updTrail(dt);
  ballMesh.rotation.x += dt * 10;
  if (aura.visible && ballMesh.visible) {
    aura.rotation.y += dt * 7; aura.scale.setScalar(1 + Math.sin(time * 30) * 0.15);
    sparkT += dt; if (sparkT > 0.035) { sparkT = 0; burst(ballMesh.position, styleFx === 'ink' ? 0x3a1a5a : styleFx === 'star' ? 0xfff4a0 : trailCol, styleFx === 'fire' ? 3 : 2, 1.2, styleFx === 'fire' ? 0.1 : 0.07); }
  }
}
export function render() { renderer.render(scene, camera); }
