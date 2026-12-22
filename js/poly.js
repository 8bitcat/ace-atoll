// Low poly-verkstaden: formar kroppar av ringar, rör och blad och slår ihop allt till en enda mesh med färg per fasett.
// Färre ritanrop än en mesh per del, och varje fasett får sin egen ton (ljusare uppåt, liten variation) så att ytorna ser skurna ut.
import * as THREE from 'three';

export const VM = new THREE.MeshLambertMaterial({ vertexColors: true });
export const GM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
// figurerna har ett svagt kantljus i himlens ton, så att de syns mot banan
export const FM = new THREE.MeshLambertMaterial({ vertexColors: true });
export const rim = { value: new THREE.Color(0xbfe4ff) };
FM.onBeforeCompile = (s) => {
  s.uniforms.uRim = rim;
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uRim;\nvoid main() {')
    .replace('#include <opaque_fragment>', 'float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\noutgoingLight += uRim * rimF * (0.07 + 0.3 * diffuseColor.g);\n#include <opaque_fragment>');
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _k = new THREE.Color(), _k2 = new THREE.Color();
const hash = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };

// En del som växer: add(geometri, färg | (x,y,z,nx,ny,nz) => färg, { p, r, s, glow, top, shade, vary })
//   top: färg som ytan går mot uppåt · shade: hur mycket mörkare nedtill · vary: ton per fasett
export class Bit {
  constructor() { this.v = []; this.c = []; this.gv = []; this.gc = []; }
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position;
    const r = o.r || [0, 0, 0], p = o.p || [0, 0, 0], s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(...s));
    if (o.m) _m.premultiply(o.m);
    const flip = s[0] * s[1] * s[2] < 0, V = o.glow ? this.gv : this.v, C = o.glow ? this.gc : this.c;
    const pts = []; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < pos.count; i++) { _a.fromBufferAttribute(pos, i).applyMatrix4(_m); pts.push(_a.x, _a.y, _a.z); lo = Math.min(lo, _a.y); hi = Math.max(hi, _a.y); }
    const shade = o.shade ?? (o.glow ? 0 : 0.16), vary = o.vary ?? (o.glow ? 0 : 0.07), h = Math.max(1e-4, hi - lo);
    for (let i = 0; i < pts.length; i += 9) {
      _a.fromArray(pts, i); _b.fromArray(pts, i + 3); _c.fromArray(pts, i + 6);
      if (flip) { _n.copy(_b); _b.copy(_c); _c.copy(_n); }
      const mx = (_a.x + _b.x + _c.x) / 3, my = (_a.y + _b.y + _c.y) / 3, mz = (_a.z + _b.z + _c.z) / 3;
      const t = (my - lo) / h;
      let col = color;
      if (typeof color === 'function') { _n.copy(_b).sub(_a).cross(_s.copy(_c).sub(_a)).normalize(); col = color(mx, my, mz, _n.x, _n.y, _n.z); }
      _k.set(col); if (o.top != null) _k.lerp(_k2.set(o.top), t);
      _k.multiplyScalar(1 - shade + shade * 1.35 * t + (hash(mx, my, mz) - 0.5) * 2 * vary);
      V.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z);
      for (let k = 0; k < 3; k++) C.push(_k.r, _k.g, _k.b);
    }
    return this;
  }
  // slår ihop till en grupp: högst två meshar (vanlig + lysande)
  build(material = VM, target = new THREE.Group()) {
    for (const [v, c, mt] of [[this.v, this.c, material], [this.gv, this.gc, GM]]) {
      if (!v.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      const x = new THREE.Mesh(g, mt); x.castShadow = mt !== GM; x.receiveShadow = mt !== GM; target.add(x);
    }
    return target;
  }
}

// ---------- former ----------
const tri = (V, a, b, c) => V.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
const geoOf = (V) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); return g; };
function skin(R, closed = true) {   // R: ringar av punkter med samma antal
  const V = [], n = R[0].length;
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = R[i][k], b = R[i][(k + 1) % n], c = R[i + 1][(k + 1) % n], d = R[i + 1][k];
    if ((i + k) % 2) { tri(V, a, b, c); tri(V, a, c, d); } else { tri(V, a, b, d); tri(V, b, c, d); }
  }
  if (closed) for (const [ring, up] of [[R[0], false], [R[R.length - 1], true]]) {
    const m = [0, 1, 2].map((j) => ring.reduce((s, q) => s + q[j], 0) / n);
    for (let k = 0; k < n; k++) { const a = ring[k], b = ring[(k + 1) % n]; if (up) tri(V, a, b, m); else tri(V, b, a, m); }
  }
  return geoOf(V);
}
// ringar nerifrån och upp: [y, rx, rz = rx, zförskjutning = 0, xförskjutning = 0]. En plan yta pekar framåt (+z).
export function loft(rings, n = 8) {
  return skin(rings.map(([y, rx, rz = rx, zo = 0, xo = 0]) => Array.from({ length: n }, (_, k) => {
    const a = (k + 0.5) / n * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * rx + xo, y, -Math.sin(a) * rz + zo];
  })));
}
// rör längs en kurva: punkter [x,y,z], radie per punkt (svansar, horn, tentakler, stammar, grenar)
export function tube(pts, rad, n = 6) {
  const P = pts.map((q) => new THREE.Vector3(...q)), R = [], up = new THREE.Vector3(0.01, 0.02, 1).normalize();
  for (let i = 0; i < P.length; i++) {
    const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
    const u = up.clone().addScaledVector(t, -up.dot(t)); if (u.lengthSq() < 0.02) u.set(1, 0, 0).addScaledVector(t, -t.x); u.normalize(); up.copy(u);
    const w = t.clone().cross(u), r = Array.isArray(rad) ? rad[i] : rad;
    R.push(Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2; return P[i].clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r).toArray(); }));
  }
  return skin(R);
}
// platta med tjocklek ur en kontur [x,y] (konvex eller stjärnformad från mitten), tjocklek d i z
export function plate(pts, d = 0.05, bevel = 0) {
  let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const q = A < 0 ? [...pts].reverse() : pts, n = q.length, V = [];
  const cx = q.reduce((s, x) => s + x[0], 0) / n, cy = q.reduce((s, x) => s + x[1], 0) / n;
  const f = q.map(([x, y]) => [cx + (x - cx) * (1 - bevel), cy + (y - cy) * (1 - bevel), d / 2]), m = d * (bevel ? 0.15 : 0.5);
  const e1 = q.map(([x, y]) => [x, y, m]), e2 = q.map(([x, y]) => [x, y, -m]), bk = f.map(([x, y]) => [x, y, -d / 2]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(V, f[i], f[j], [cx, cy, d / 2]); tri(V, bk[j], bk[i], [cx, cy, -d / 2]);
    if (bevel) { tri(V, e1[i], e1[j], f[j]); tri(V, e1[i], f[j], f[i]); tri(V, bk[i], bk[j], e2[j]); tri(V, bk[i], e2[j], e2[i]); }
    tri(V, e2[i], e2[j], e1[j]); tri(V, e2[i], e1[j], e1[i]);
  }
  return geoOf(V);
}
// palmblad, fjäder, grässtrå: vikt längs mitten, böjer sig neråt. Växer längs +x. Syns från båda sidor.
export function blade(len, w, droop = 0.6, segs = 5, fold = 0.35, tooth = 0) {
  const V = [], P = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, x = Math.sin(t * droop * 1.2) / (droop * 1.2 || 1) * len, y = -(1 - Math.cos(t * droop * 1.6)) * len * 0.55;
    const b = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * (tooth && i % 2 ? 1 - tooth : 1);
    P.push([[x, y, 0], [x, y - b * fold, b], [x, y - b * fold, -b]]);
  }
  for (let i = 0; i < segs; i++) for (const s of [1, 2]) {
    const a = P[i][0], b = P[i][s], c = P[i + 1][s], d = P[i + 1][0];
    tri(V, a, b, c); tri(V, a, c, d); tri(V, a, c, b); tri(V, a, d, c);
  }
  return geoOf(V);
}
// tyg med veck: hänger neråt från y = 0, w0 bred uppe och w1 nere, sicksack i nederkanten. Syns från båda sidor.
export function cloth(w0, w1, len, n = 8, fold = 0.05) {
  const V = [], R = 3, P = (r, i) => { const t = r / R, x = (i / n - 0.5) * (w0 + (w1 - w0) * t); return [x, -len * t - (r === R && i % 2 ? 0.09 : 0), (i % 2 ? -1 : 1) * fold * (0.12 + t) - 0.05 - Math.abs(i / n - 0.5) * -0.12 * (1 - t * 0.4)]; };
  for (let r = 0; r < R; r++) for (let i = 0; i < n; i++) { const a = P(r, i), b = P(r, i + 1), c = P(r + 1, i + 1), d = P(r + 1, i); for (const [q, w, e] of [[a, b, c], [a, c, d]]) { tri(V, q, w, e); const k = (v) => [v[0], v[1], v[2] + 0.015]; tri(V, k(q), k(e), k(w)); } }
  return geoOf(V);
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
// låda med smalare topp
export const wedge = (x, y, z, tx = 0.7, tz = tx) => { const r = (Y, a, b) => [[-a, Y, -b], [-a, Y, b], [a, Y, b], [a, Y, -b]]; return skin([r(-y / 2, x / 2, z / 2), r(y / 2, x / 2 * tx, z / 2 * tz)]); };
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const octa = (r) => new THREE.OctahedronGeometry(r, 0);
export const dode = (r) => new THREE.DodecahedronGeometry(r, 0);
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const ring = (r, t, n = 12, m = 5, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, m, n, arc);
export function jitter(geo, amt, seed = 1) {
  const p = geo.attributes.position, map = new Map(); let s = seed * 7919 % 233280;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(k)) map.set(k, [r() * amt, r() * amt, r() * amt]);
    const d = map.get(k); p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  geo.computeVertexNormals(); return geo;
}
export const star = (R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const ngon = (R, n = 6, ry = R, rot = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + rot; return [Math.cos(a) * R, Math.sin(a) * ry]; });
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
export const darker = (c, f = 0.75) => new THREE.Color(c).multiplyScalar(f).getHex();
export const lighter = (c, t = 0.25) => mix(c, 0xfff2dc, t * 0.62);   // varmt ljus, så att rött inte blir rosa

// slår ihop en hel figur till en mesh (publiken, porträtten)
export function flatten(root) {
  root.updateMatrixWorld(true); const b = new Bit(), v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.color || !o.visible) return;
    const p = o.geometry.attributes.position, c = o.geometry.attributes.color, V = o.material === GM ? b.gv : b.v, C = o.material === GM ? b.gc : b.c;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); V.push(v.x, v.y, v.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); }
  });
  return b;
}
