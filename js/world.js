// Scenen: renderare, kamera, ön med banan, havet, publiken och effekterna. En ö i taget (byggs om vid byte).
import * as THREE from 'three';
import { ISLANDS } from './data.js';
import { mat, makePalm, makeRock, makeBush, makeCloud, makeCoral, makeTorch, makeCritter, animCritter, jitter } from './models.js';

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
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 1.25); hemi.name = 'hemi'; scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-8, 14, 6); sun.name = 'sun'; scene.add(sun);
  // bollen + skugga
  ballMat = new THREE.MeshLambertMaterial({ color: 0xe8ff3a, emissive: 0x3a4a00, flatShading: true, transparent: true });
  ballMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), ballMat);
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
export function buildIsland(i) {
  if (i === islandIdx && env) return;
  islandIdx = i;
  if (env) { scene.remove(env); env.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  crowd = []; torches = []; clouds = [];
  const is = ISLANDS[i]; env = new THREE.Group(); scene.add(env);
  scene.background = new THREE.Color(is.sky[0]);
  scene.fog = new THREE.Fog(is.fog, 45, 140);
  scene.getObjectByName('sun').color.set(is.light);
  scene.getObjectByName('hemi').groundColor.set(is.sand);
  // himmelskupol med två toner
  const skyGeo = new THREE.SphereGeometry(180, 12, 8);
  const cols = []; const top = new THREE.Color(is.sky[0]), bot = new THREE.Color(is.sky[1]);
  const p = skyGeo.attributes.position;
  for (let k = 0; k < p.count; k++) { const y = Math.max(0, p.getY(k) / 180); const c = bot.clone().lerp(top, Math.pow(y, 0.6)); cols.push(c.r, c.g, c.b); }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  env.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  // havet: låg-poly vågor
  const sg = new THREE.PlaneGeometry(320, 320, 40, 40); sg.rotateX(-Math.PI / 2);
  sea = new THREE.Mesh(sg, mat(is.sea, { transparent: true, opacity: 0.94 })); sea.position.y = -0.9; env.add(sea);
  seaBase = Float32Array.from(sg.attributes.position.array);
  // ön (sand/sten) under banan
  const isl = new THREE.Mesh(jitter(new THREE.CylinderGeometry(19, 23, 2.2, 14, 1), 0.5, 4), mat(is.sand)); isl.position.y = -1.45; isl.scale.z = 1.5; env.add(isl);
  // en låg sandplatå runt banan (platt, så att inget sticker upp genom banan)
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(16, 18.5, 0.6, 12, 1), mat(is.sand)); plat.position.y = -0.42; plat.scale.z = 1.45; env.add(plat);
  // banan
  const surround = new THREE.Mesh(new THREE.BoxGeometry(COURT.W * 2 + 5, 0.1, COURT.L * 2 + 7), mat(is.court2)); surround.position.y = -0.05; env.add(surround);
  const stripes = 8;
  for (let s = 0; s < stripes; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(COURT.W * 2 + 1.2, 0.1, (COURT.L * 2 + 1.2) / stripes), mat(s % 2 ? is.court : is.court2));
    st.position.set(0, -0.02, -COURT.L - 0.6 + (s + 0.5) * (COURT.L * 2 + 1.2) / stripes); env.add(st);
  }
  const line = (w, d, x, z) => { const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), mat(0xffffff, { emissive: 0x555555 })); l.position.set(x, 0.035, z); env.add(l); };
  const lw = 0.08;
  line(COURT.W * 2 + lw, lw, 0, COURT.L); line(COURT.W * 2 + lw, lw, 0, -COURT.L);
  line(lw, COURT.L * 2, COURT.W, 0); line(lw, COURT.L * 2, -COURT.W, 0);
  line(COURT.W * 2, lw, 0, COURT.SL); line(COURT.W * 2, lw, 0, -COURT.SL);
  line(lw, COURT.SL * 2, 0, 0);
  // nätet
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 6), mat(0xeeeeee)); post.position.set(s * (COURT.W + 0.5), 0.55, 0); env.add(post); }
  const net = new THREE.Mesh(new THREE.BoxGeometry(COURT.W * 2 + 1, COURT.NET - 0.1, 0.03), mat(0x222a30, { transparent: true, opacity: 0.55 }));
  net.position.set(0, (COURT.NET - 0.1) / 2 + 0.05, 0); env.add(net);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(COURT.W * 2 + 1, 0.08, 0.05), mat(0xffffff)); tape.position.set(0, COURT.NET, 0); env.add(tape);
  // läktare med publik (djur från ön) på sidorna
  const crowdSp = [['turtle', 'parrot', 'otter', 'frog', 'monkey'], ['salamander', 'goat', 'fox', 'otter', 'penguin'], ['dolphin', 'seal', 'puffer', 'crab', 'frog'], ['sheep', 'eagle', 'lizard', 'penguin', 'goat'], ['penguin', 'seal', 'arcticfox', 'walrus', 'penguin']][i];
  for (const side of [-1, 1]) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 14), mat(0xd8c8a8)); stand.position.set(side * (COURT.W + 4.2), 0.3, 0); env.add(stand);
    const stand2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 14), mat(0xc8b898)); stand2.position.set(side * (COURT.W + 5.0), 0.6, 0); env.add(stand2);
    for (let k = 0; k < 6; k++) {
      const row = k % 2;
      const c = makeCritter(crowdSp[(k + (side > 0 ? 2 : 0)) % crowdSp.length]);
      c.userData.armR.remove(c.userData.racket);
      c.scale.setScalar(0.62);
      c.position.set(side * (COURT.W + 3.8 + row * 0.85), 0.6 + row * 0.6, -5.5 + k * 2.2);
      c.rotation.y = -side * Math.PI / 2;
      env.add(c); crowd.push({ o: c, ph: k * 1.3 + side, cheer: 0 });
    }
  }
  // palmer, stenar och öns särdrag
  const deco = (o, x, z, y = 0) => { o.position.set(x, y, z); env.add(o); return o; };
  const palmSpots = [[-11, -14], [11, -15], [-12.5, 3], [12.5, 6], [-9, 16], [10, 17], [-15, -5], [15, -6]];
  palmSpots.forEach(([x, z], k) => {
    if (i === 3) deco(makeCloud(0xe8e8ff, 1.1), x, z, 1 + (k % 3)).userData.drift = k;
    else if (i === 4) deco(makeRock(k % 2 ? 0xdff2ff : 0xb8e0f8, 1.2 + (k % 3) * 0.4, k + 21), x, z, 0.1);
    else if (i === 1) deco(makeRock(0x3a2e30, 1.4, k + 2), x, z, 0.2);
    else deco(makePalm(k + 1, 3 + (k % 3) * 0.6), x, z, 0);
  });
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, rr = 17 + (k % 3) * 2;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr * 1.45;
    if (i === 2) deco(makeCoral([0xff6a8a, 0xffa040, 0xa060ff][k % 3], 1.3, k + 1), x, z, -0.3);
    else deco(makeBush(i === 1 ? 0x5a3a2a : i === 3 ? 0x9a9ad8 : i === 4 ? 0xf4faff : 0x3a9a3a, 1 + (k % 2) * 0.5, k + 3), x, z, 0);
  }
  if (i === 1) {
    const vol = new THREE.Mesh(jitter(new THREE.ConeGeometry(22, 26, 9, 2), 1.5, 8), mat(0x4a3638)); vol.position.set(-20, 10, -70); env.add(vol);
    const glow = new THREE.Mesh(new THREE.ConeGeometry(4, 3, 9), mat(0xff6a20, { emissive: 0xff4400 })); glow.position.set(-20, 22.5, -70); glow.rotation.x = Math.PI; env.add(glow);
    for (const [x, z] of [[-7.5, -12], [7.5, -12], [-7.5, 12], [7.5, 12]]) torches.push(deco(makeTorch(), x, z));
  }
  if (i === 4) {   // Isfjorden: fjällväggar med snötoppar och isberg i fjorden
    for (const [x, z, h, r] of [[-34, -78, 30, 20], [6, -92, 38, 24], [40, -74, 26, 18]]) {
      const mt = new THREE.Mesh(jitter(new THREE.ConeGeometry(r, h, 8, 2), 1.2, 11 + x), mat(0x6a7a8e)); mt.position.set(x, h / 2 - 2, z); env.add(mt);
      const cap = new THREE.Mesh(jitter(new THREE.ConeGeometry(r * 0.42, h * 0.42, 8, 1), 0.5, 13 + x), mat(0xf8fcff)); cap.position.set(x, h - 2 - h * 0.21 + 0.3, z); env.add(cap);
    }
    for (let k = 0; k < 6; k++) deco(makeRock(0xe8f6ff, 1 + (k % 3) * 0.6, k + 31), -32 + k * 13, -48 - (k % 2) * 10, -0.4);
  }
  if (i === 2) { for (let k = 0; k < 6; k++) deco(makeRock(0xe8a0b0, 0.6 + k % 3 * 0.3, k + 9), -30 + k * 12, -60 - (k % 2) * 8, -0.5); }
  if (i === 0) { const hut = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 2.5), mat(0xc89a60)); base.position.y = 1; const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.8, 4), mat(0xe8c870)); roof.position.y = 2.9; roof.rotation.y = Math.PI / 4; hut.add(base, roof); hut.position.set(-14, 0, -20); env.add(hut); }
  for (let k = 0; k < 7; k++) { const c = makeCloud(i === 3 ? 0x8a8ac8 : 0xffffff, 2 + (k % 3)); c.position.set(-80 + k * 28, 30 + (k % 3) * 8, -110 - (k % 2) * 20); env.add(c); clouds.push(c); }
}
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
      pos.array[k * 3 + 1] = Math.sin(x * 0.18 + time * 1.1) * 0.25 + Math.cos(z * 0.21 + time * 0.8) * 0.25;
    }
    pos.needsUpdate = true; sea.geometry.computeVertexNormals();
  }
  for (const c of crowd) {
    c.cheer = Math.max(0, c.cheer - dt * 0.5);
    animCritter(c.o, { t: time + c.ph, run: 0, swing: -1, cheer: c.cheer > 0.15 });
  }
  for (const tch of torches) { const f = tch.userData.flame; f.scale.y = 1 + Math.sin(time * 14 + tch.position.x) * 0.2; }
  for (const c of clouds) { c.position.x += dt * 0.6; if (c.position.x > 110) c.position.x = -110; }
  env?.children.forEach((o) => { if (o.userData.drift != null) o.position.y = 1.5 + Math.sin(time * 0.6 + o.userData.drift) * 0.4; });
  for (let k = fx.length - 1; k >= 0; k--) {
    const f = fx[k]; f.life += dt;
    f.v.y -= 9 * dt; f.mesh.position.addScaledVector(f.v, dt); f.mesh.rotation.x += dt * 6;
    f.mesh.material.opacity = 1 - f.life / f.max;
    if (f.life >= f.max) { scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.material.dispose(); fx.splice(k, 1); }
  }
  // stormöns blixtar
  if (islandIdx === 3 && Math.random() < dt * 0.08) flashT = 0.18;
  if (flashT > 0) { flashT -= dt; scene.getObjectByName('hemi').intensity = 1.25 + Math.max(0, flashT) * 8; } else scene.getObjectByName('hemi').intensity = 1.25;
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
