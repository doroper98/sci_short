// 배, 잠수함, 초계기, 부표, 예인 줄, 사람 머리 — 모두 수식으로 만든 일반 모형(실제 급, 나라, 표지 없음). 단위 m, +x = 앞, y = 0 이 물높이.
import {THREE, M, rng} from './engine.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
/** 격자 면: f(i, j) → [x, y, z] */
export function grid(nu, nv, f, {flip = false, uv = null, out = null} = {}) {
  const p = [], t = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); p.push(...q); t.push(...(uv ? uv(i / nu, j / nv, q) : [i / nu, j / nv])); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1; flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); }
  if (out) { // 바깥쪽을 스스로 맞춘다: 넓이를 실은 법선이 out(자리)과 같은 쪽인지 센다
    let s = 0; for (let k = 0; k < ix.length; k += 3) { const [a, b, c] = [ix[k] * 3, ix[k + 1] * 3, ix[k + 2] * 3], e = [0, 1, 2].map(i => p[b + i] - p[a + i]), f2 = [0, 1, 2].map(i => p[c + i] - p[a + i]), n = [e[1] * f2[2] - e[2] * f2[1], e[2] * f2[0] - e[0] * f2[2], e[0] * f2[1] - e[1] * f2[0]], o = out([0, 1, 2].map(i => (p[a + i] + p[b + i] + p[c + i]) / 3)); s += n[0] * o[0] + n[1] * o[1] + n[2] * o[2]; }
    if (s < 0) for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
/** 두 점을 잇는 둥근 막대 */
export function rod(a, b, r, m, r2 = r, n = 10) { const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r2, r, d.length(), n), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; }
/** 위로 좁아지는 기둥: 아래 윤곽 A(y0)와 위 윤곽 B(y1), 점 수가 같다([x, z]). 모서리는 각지게 */
export function prism(A, B, y0, y1, m, cap = true) {
  const g = new THREE.BufferGeometry(), p = [], n = A.length, tri = (a, b, c) => p.push(...a, ...b, ...c); let ar = 0; A.forEach((q, i) => { const r = A[(i + 1) % n]; ar += q[0] * r[1] - r[0] * q[1]; });
  if (ar < 0) { A = [...A].reverse(); B = [...B].reverse(); }
  const a = A.map(q => [q[0], y0, q[1]]), b = B.map(q => [q[0], y1, q[1]]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(a[i], b[i], a[j]); tri(a[j], b[i], b[j]); } if (cap) for (let i = 1; i < n - 1; i++) { tri(b[0], b[i + 1], b[i]); tri(a[0], a[i], a[i + 1]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return mesh(g, m);
}
const rect = (x0, x1, w0, w1 = w0) => [[x0, -w0 / 2], [x1, -w1 / 2], [x1, w1 / 2], [x0, w0 / 2]];
/** 날개꼴(뿌리 시위 cr, 끝 시위 ct, 길이 s, 뒤로 젖힘 sw, 두께비 th). 뿌리는 원점, 끝은 +y. 앞은 +x */
export function foil(cr, ct, s, sw, m, {th = 0.13, tip = true, dih = 0, twist = 0, n = 12, bury = 0} = {}) {
  const prof = []; for (let k = 0; k <= 2 * 14; k++) { const a = k / 28 * 2 * Math.PI, x = 0.5 * (1 + Math.cos(a)), y = 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4); prof.push([x, a <= Math.PI ? y : -y]); }
  const g = grid(n, 28, (u, v) => { const uu = tip && u > 0.93 ? 0.93 + 0.07 * Math.sin((u - 0.93) / 0.07 * Math.PI / 2) : u, c = lerp(cr, ct, uu) * (tip && u > 0.93 ? Math.sqrt(Math.max(0.02, 1 - ((u - 0.93) / 0.07) ** 2)) : 1), q = prof[Math.round(v * 28)], lead = -sw * uu, c0 = lerp(cr, ct, uu), xx = lead - (c0 - c) * 0.35 - q[0] * c; return [xx, -bury + (s + bury) * uu, q[1] * c + dih * uu]; }, {out: q => [0, 0, q[2]]});
  return mesh(g, m);
}
/** 프로펠러: 날 n장, 반지름 R, 축은 +x. skew = 초승달처럼 휜 정도(rad) */
export function propeller(n, R, m, {hub = 0.2, skew = 0.5, chord = 0.62, pitch = 1.1, cap = 1.2} = {}) {
  const G = new THREE.Group(), nr = 34, nc = 12, r0 = hub * R * 0.8;
  const side = s => grid(nr, nc, (u0, v) => { const u = Math.sin(u0 * Math.PI / 2), r = lerp(r0, R, u), x = (r - r0) / (R - r0), c = chord * R * (0.45 + 1.25 * x - 1.15 * x * x) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (x - 0.72) / 0.28) ** 2.4)), ph = Math.atan(pitch * 2 * R / (2 * Math.PI * r)), q = (v - 0.5) * c, t = s * 0.045 * R * (1 - 0.75 * x) * 4 * v * (1 - v) * 0.5, sk = skew * x * x, ax = q * Math.sin(ph) + t * Math.cos(ph) - 0.1 * R * x, tn = (q * Math.cos(ph) - t * Math.sin(ph)) / r + sk; return [ax, r * Math.cos(tn), r * Math.sin(tn)]; }, {out: () => [s, 0, 0]});
  const a = side(1), b = side(-1); for (let i = 0; i < n; i++) for (const g of [a, b]) { const o = mesh(g, m); o.rotation.x = i / n * 2 * Math.PI; G.add(o); }
  const h = new THREE.LatheGeometry([[0.001, -cap * hub * R * 1.5], [hub * R * 0.45, -cap * hub * R * 1.25], [hub * R * 0.8, -cap * hub * R * 0.6], [hub * R, 0], [hub * R, hub * R * 1.3]].map(q => new THREE.Vector2(...q)), 24), o = mesh(h, m); o.rotation.z = -Math.PI / 2; G.add(o); return G;
}
// ---------- 캔버스 무늬: 강판 이음, 얼룩 ----------
function plateTex(w, h, {nx = 8, ny = 4, base = 236, dirt = 14, line = 30, seed = 3, tiles = false, rep = [1, 1]} = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = rng(seed); g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = base + (r() - 0.5) * dirt; g.fillStyle = `rgba(${v},${v},${v},1)`; g.fillRect(i * w / nx, j * h / ny, w / nx + 1, h / ny + 1); }
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 10 + r() * 90, a = r() * 0.05; g.fillStyle = `rgba(40,45,50,${a})`; g.fillRect(x, y, 1 + r() * 3, l); }
  g.strokeStyle = `rgba(30,36,40,${line / 255})`; g.lineWidth = tiles ? 1.6 : 1.3; for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(0, j * h / ny); g.lineTo(w, j * h / ny); g.stroke(); for (let i = 0; i < nx; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * w / nx; g.beginPath(); g.moveTo(x, j * h / ny); g.lineTo(x, (j + 1) * h / ny); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ============================================================ 군함 ============================================================
const lathe = (P, n = 44, k = 60) => new THREE.LatheGeometry(new THREE.SplineCurve(P.map(q => new THREE.Vector2(...q))).getPoints(k).map(q => new THREE.Vector2(Math.max(0.0005, q.x), q.y)), n);
export const SHIP = {L: 122, B: 14.4, T: 4.9, stern: -61, tow: [-61.6, 2.35, 0], prop: [[-52.6, -4.75, -3.5], [-52.6, -4.75, 3.5]]};
export function makeShip() {
  const S = new THREE.Group(), {T} = SHIP, hullTex = plateTex(1024, 512, {nx: 7, ny: 5, dirt: 9, line: 20, rep: [1 / 26, 1 / 11]});
  const grey = M('#7c8993', {rough: 0.62, map: hullTex, env: 0.7}), grey2 = M('#87949e', {rough: 0.6, env: 0.7}), deckM = M('#4f5a61', {rough: 0.88, env: 0.4}), boot = M('#15181b', {rough: 0.55}), red = M('#74302a', {rough: 0.7, map: plateTex(512, 512, {nx: 5, ny: 5, dirt: 22, line: 22, seed: 9, rep: [1 / 22, 1 / 9]})}), dark = M('#1b2126', {rough: 0.7}), glass = M('#10202b', {rough: 0.12, metal: 0.3, env: 1.6}), white = M('#dfe4e6', {rough: 0.7}), bronze = M('#b5793a', {rough: 0.36, metal: 0.55, env: 1.2}), steel = M('#6d777e', {rough: 0.45, metal: 0.4});
  // --- 선체: s(0 고물 → 1 이물), y 로 반폭을 정한다
  const yd = s => 5.7 + 0.2 * sm((s - 0.2) / 0.3) + 3.6 * Math.max(0, (s - 0.5) / 0.5) ** 1.9, yk = s => s < 0.3 ? lerp(-1.15, -T, sm(s / 0.3) ** 0.8) : s > 0.9 ? lerp(-T, -T * 0.86, (s - 0.9) / 0.1) : -T;
  const xb = y => y >= 0 ? 57.5 + 0.86 * y - 0.01 * y * y : 57.5 + 0.55 * y * (1 - 0.25 * y / T), xs = y => -61 - 0.10 * y;
  const Bw = s => 7.0 * (s < 0.42 ? lerp(0.80, 1, sm(s / 0.42)) : Math.pow(Math.max(0, 1 - ((s - 0.42) / 0.58) ** 2.15), 0.92)), Bd = s => 7.25 * (s < 0.4 ? lerp(0.9, 1, sm(s / 0.4)) : Math.pow(Math.max(0, 1 - ((s - 0.4) / 0.6) ** 3.1), 0.62));
  const half = (s, y) => { const a = Bw(s); if (y >= 0) return lerp(a, Math.max(Bd(s), a), Math.pow(cl(y / yd(s)), lerp(1, 1.5, s))); const k = cl(-y / -yk(s)), n = lerp(3.4, 1.25, sm((s - 0.35) / 0.6)) * lerp(0.62, 1, sm(s / 0.3)); return a * Math.pow(Math.max(0, 1 - Math.pow(k, n)), lerp(0.55, 0.9, s)); };
  const PX = (s, y) => lerp(xs(y), xb(y), s), su = u => 1 - Math.pow(1 - u, 1.55);   // 이물 쪽을 촘촘히
  const strip = (f0, f1, nv, mat) => { for (const sg of [1, -1]) S.add(mesh(grid(110, nv, (u, v) => { const s = su(u), y = lerp(f0(s), f1(s), v); return [PX(s, y), y, sg * half(s, y)]; }, {out: () => [0, -0.01, sg], uv: (u, v, q) => [q[0], q[1]]}), mat)); };
  strip(yk, s => Math.max(-0.75, yk(s) * 0.6), 12, red); strip(s => Math.max(-0.75, yk(s) * 0.6), () => 0.55, 3, boot); strip(() => 0.55, yd, 12, grey);
  S.add(mesh(grid(110, 8, (u, v) => { const s = su(u), y = yd(s); return [PX(s, y), y + 0.02, lerp(-1, 1, v) * half(s, y)]; }, {out: () => [0, 1, 0]}), deckM));
  // 고물 벽(트랜섬)
  for (const [a, b, m] of [[yk(0), -0.69, red], [-0.69, 0.55, boot], [0.55, yd(0), grey]]) S.add(mesh(grid(8, 24, (u, v) => { const y = lerp(a, b, u); return [xs(y) + 0.02, y, lerp(-1, 1, v) * half(0, y)]; }, {out: () => [-1, 0, 0], uv: (u, v, q) => [q[2], q[1]]}), m));
  // 물막이 난간턱(이물)
  for (const sg of [1, -1]) S.add(mesh(grid(50, 1, (u, v) => { const s = lerp(0.74, 1, u), y = yd(s) + v * lerp(0.1, 1.15, sm(u * 3)); return [PX(s, y), y, sg * (half(s, yd(s)) + v * 0.06)]; }, {flip: sg < 0}), Object.assign(M('#7c8993', {rough: 0.62, side: THREE.DoubleSide}), {})));
  // --- 예인 줄이 나오는 구멍
  S.add(box(0.5, 2.1, 3.0, dark, -61.0, 2.5, 0)); const ring = mesh(new THREE.TorusGeometry(0.5, 0.15, 16, 40), steel, -61.35, 2.35, 0); ring.rotation.y = Math.PI / 2; S.add(ring); const bell = mesh(new THREE.LatheGeometry([[0.3, 0.5], [0.32, 0.25], [0.38, 0.06], [0.5, 0]].map(q => new THREE.Vector2(...q)), 28), M('#6d777e', {rough: 0.45, metal: 0.4, side: THREE.DoubleSide})); bell.rotation.z = Math.PI / 2; bell.position.set(-61.45, 2.35, 0); S.add(bell);
  for (const z of [-4.3, 4.3]) S.add(box(0.14, 1.5, 2.2, grey2, -61.33, 3.6, z));                                  // 고물 문 두 짝
  // --- 위 구조물
  const d0 = 5.85;
  S.add(prism(rect(6, 37, 13.6, 10.6), rect(7, 35.2, 11.9, 9.2), d0 - 0.2, 12.2, grey2));                            // 앞 구조물
  S.add(prism([[13, -5.6], [29, -5.6], [32.2, -3.2], [32.2, 3.2], [29, 5.6], [13, 5.6]], [[13.4, -5.0], [28.2, -5.0], [30.9, -2.8], [30.9, 2.8], [28.2, 5.0], [13.4, 5.0]], 12.2, 15.9, grey2));   // 함교
  S.add(prism([[16, -5.48], [28.9, -5.48], [31.95, -3.12], [31.95, 3.12], [28.9, 5.48], [16, 5.48]], [[16, -5.26], [28.6, -5.26], [31.42, -2.98], [31.42, 2.98], [28.6, 5.26], [16, 5.26]], 13.62, 14.98, glass, false));
  for (const [x, z, a] of [[19, 5.42, 0], [22.2, 5.42, 0], [25.4, 5.42, 0], [19, -5.42, 0], [22.2, -5.42, 0], [25.4, -5.42, 0], [31.75, 1.05, 1], [31.75, -1.05, 1]]) S.add(box(a ? 0.14 : 0.16, 1.5, a ? 0.16 : 0.14, grey2, x, 14.3, z));
  S.add(prism(rect(12.4, 33.0, 11.9, 7), rect(12.4, 33.0, 11.9, 7), 15.9, 16.15, grey2));
  // 통합 마스트
  const oct = (x, a, b) => { const k = 0.42; return [[x - a, -b * k], [x - a * k, -b], [x + a * k, -b], [x + a, -b * k], [x + a, b * k], [x + a * k, b], [x - a * k, b], [x - a, b * k]]; };
  S.add(prism(oct(16.5, 3.9, 3.9), oct(16.1, 2.3, 2.3), 16.1, 24.6, grey2)); S.add(prism(oct(16.1, 2.5, 2.5), oct(16.1, 2.5, 2.5), 24.6, 24.95, grey2));
  for (const a of [0.25, 0.75, 1.25, 1.75]) { const p = new THREE.Group(); p.position.set(16.35, 19.6, 0); p.rotation.y = a * Math.PI; const q = box(0.12, 3.0, 3.0, M('#59656d', {rough: 0.5}), 3.27, 0, 0); q.rotation.z = 0.185; p.add(q); S.add(p); }
  S.add(rod(V(16.1, 24.9, 0), V(16.1, 32.5, 0), 0.26, grey2, 0.12)); S.add(rod(V(16.1, 28.2, -2.6), V(16.1, 28.2, 2.6), 0.1, grey2)); S.add(rod(V(14.8, 30.2, 0), V(17.4, 30.2, 0), 0.08, grey2)); for (const z of [-2.5, -1.3, 1.3, 2.5]) S.add(rod(V(16.1, 28.2, z), V(16.1, 29.6, z), 0.06, grey2));
  S.add(mesh(new THREE.SphereGeometry(1.05, 28, 18), white, 19.0, 26.1, 0)); S.add(rod(V(17.6, 24.95, 0), V(19, 25.2, 0), 0.3, grey2));
  const radar = new THREE.Group(); radar.add(box(0.5, 0.85, 4.6, steel, 0, 0, 0), rod(V(0, -1, 0), V(0, 0, 0), 0.22, grey2)); radar.position.set(13.7, 26.1, 0); S.add(radar); S.userData.radar = radar;
  for (const z of [-4.4, 4.4]) { S.add(mesh(new THREE.SphereGeometry(0.95, 24, 16), white, 9.8, 13.6, z)); S.add(rod(V(9.8, 12, z), V(9.8, 13, z), 0.45, grey2)); }
  // 가운데: 보트 자리와 굴뚝
  S.add(prism(rect(-14, 6.2, 10.2, 13.2), rect(-13.4, 6.2, 9.0, 11.8), d0 - 0.2, 9.4, grey2));
  S.add(prism([[-10, -3.3], [-1.2, -3.9], [-1.2, 3.9], [-10, 3.3]], [[-9.2, -2.3], [-2.8, -2.7], [-2.8, 2.7], [-9.2, 2.3]], 9.4, 17.4, grey2)); S.add(prism([[-9.0, -2.1], [-3.0, -2.5], [-3.0, 2.5], [-9.0, 2.1]], [[-8.8, -1.9], [-3.3, -2.3], [-3.3, 2.3], [-8.8, 1.9]], 17.3, 18.2, dark));
  for (const sg of [-1, 1]) for (let k = 0; k < 5; k++) { const q = box(3.6, 0.16, 0.12, dark, -5.9, 11.2 + k * 0.42, sg * (3.42 - k * 0.07)); q.rotation.y = sg * 0.068; S.add(q); }
  for (const sg of [-1, 1]) { const b = new THREE.Group(); const hullB = mesh(grid(18, 8, (u, v) => { const w = 1.15 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.55) / 0.45) ** 2.4)), a = (v - 0.5) * Math.PI; return [lerp(-3.3, 3.3, u), -0.75 * Math.cos(a) * (1 - 0.35 * Math.max(0, u - 0.6) / 0.4), w * Math.sin(a)]; }), M('#d46a2c', {rough: 0.6, side: THREE.DoubleSide})); b.add(hullB, box(1.3, 0.8, 1.2, white, -0.8, 0.35, 0), mesh(grid(18, 1, (u, v) => { const w = 1.15 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.55) / 0.45) ** 2.4)); return [lerp(-3.3, 3.3, u), 0.0, lerp(-w, w, v)]; }), M('#3a4147', {side: THREE.DoubleSide}))); b.position.set(-9.0, 7.5, sg * 5.95); S.add(b); S.add(rod(V(-11.2, 6, sg * 5.2), V(-11.2, 9.6, sg * 5.4), 0.14, grey2), rod(V(-6.8, 6, sg * 5.2), V(-6.8, 9.6, sg * 5.4), 0.14, grey2), rod(V(-11.2, 9.6, sg * 5.4), V(-11.2, 9.5, sg * 6.5), 0.12, grey2), rod(V(-6.8, 9.6, sg * 5.4), V(-6.8, 9.5, sg * 6.5), 0.12, grey2)); for (let k = 0; k < 4; k++) { const r = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 16), white, 1.2 + k * 1.75 - 2.6, 9.95, sg * 4.9); r.rotation.z = Math.PI / 2; S.add(r); } }
  // 격납고와 비행갑판
  S.add(prism(rect(-35.5, -14, 13.0, 13.0), rect(-35.0, -14, 11.6, 11.4), d0 - 0.2, 12.4, grey2)); const door = new THREE.Group(); for (let k = 0; k < 9; k++) door.add(box(0.1, 0.46, 7.2, k % 2 ? M('#808c95', {rough: 0.65}) : M('#8a969f', {rough: 0.65}), 0.055 * k * 0.5 - 0.02, k * 0.5, 0)); door.position.set(-35.52, 6.35, 0); S.add(door); S.add(box(0.08, 0.14, 7.6, dark, -35.35, 10.9, 0));
  S.add(box(4.2, 1.9, 5.0, grey2, -22, 13.3, 0), mesh(new THREE.SphereGeometry(1.15, 26, 16), white, -22, 15.0, 0)); S.add(rod(V(-28, 12.3, 3), V(-28, 17, 3), 0.07, grey2), rod(V(-28, 12.3, -3), V(-28, 17, -3), 0.07, grey2));
  const paint = M('#d7dbd6', {rough: 0.85}); const ringP = mesh(new THREE.RingGeometry(4.3, 4.62, 64), paint, -48, 5.86, 0); ringP.rotation.x = -Math.PI / 2; S.add(ringP); S.add(box(20, 0.02, 0.22, paint, -48.5, 5.85, 0), box(0.22, 0.02, 8, paint, -48, 5.85, 0), box(0.25, 0.02, 11.4, paint, -38, 5.85, 0), box(0.25, 0.02, 11, paint, -58.6, 5.85, 0)); for (const sg of [-1, 1]) S.add(box(20.6, 0.02, 0.2, paint, -48.3, 5.85, sg * 5.5));
  // 앞갑판: 수직 덮개 판과 포
  const yf = x => yd(cl((x + 61) / 126)); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) S.add(box(1.25, 0.16, 1.6, M('#7d8991', {rough: 0.6}), 38.4 + i * 1.45, yf(39) + 0.42, (j - 0.5) * 2.0)); S.add(box(6.6, 0.7, 4.8, grey2, 40.6, yf(40.5) + 0.05, 0));
  const gun = new THREE.Group(); gun.add(prism([[-2.4, -1.5], [1.6, -1.5], [2.6, -0.7], [2.6, 0.7], [1.6, 1.5], [-2.4, 1.5]], [[-1.7, -0.95], [0.5, -0.95], [1.0, -0.45], [1.0, 0.45], [0.5, 0.95], [-1.7, 0.95]], 0, 2.5, grey2), rod(V(1.0, 1.35, 0), V(6.2, 1.95, 0), 0.15, steel, 0.1), mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.5, 28), grey2, -0.1, -0.1, 0)); gun.position.set(48.4, yf(48.4) + 0.35, 0); S.add(gun);
  S.add(rod(V(55, yf(55), -1.2), V(55, yf(55) + 0.7, -1.2), 0.32, dark), rod(V(55, yf(55), 1.2), V(55, yf(55) + 0.7, 1.2), 0.32, dark));
  // 창문과 문
  for (const sg of [-1, 1]) { for (const [x, y] of [[9.5, 7.2], [-19, 7.3], [-30, 7.3]]) { const q = box(0.95, 2.0, 0.08, M('#7b8790', {rough: 0.6}), x, y, 0); q.position.z = sg * (x > 0 ? 6.52 : 6.36) ; q.rotation.x = -sg * 0.12; S.add(q); } for (let k = 0; k < 5; k++) { const q = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 16), glass, 14 + k * 3.6, 9.3, sg * (6.13 - k * 0.19)); q.rotation.x = Math.PI / 2 - sg * 0.13; S.add(q); } }
  // 난간: 기둥과 줄 세 가닥
  const posts = [], ropes = []; for (const sg of [-1, 1]) for (let x = -59.8, pv = null; x < 50; x += 2.05) { const s = (x - xs(5.8)) / (xb(5.8) - xs(5.8)), y = yd(s), z = sg * (half(s, y) - 0.16); const p = V(x, y, z); posts.push(p); if (pv) for (const h of [0.36, 0.72, 1.06]) ropes.push([pv.clone().setY(pv.y + h), p.clone().setY(p.y + h)]); pv = p; } for (let z = -5.7; z <= 5.75; z += 1.9) { posts.push(V(-61.45, 5.72, z)); if (z < 5) for (const h of [0.36, 0.72, 1.06]) ropes.push([V(-61.45, 5.72 + h, z), V(-61.45, 5.72 + h, z + 1.9)]); }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), steel, posts.length), mt = new THREE.Matrix4(); posts.forEach((p, i) => im.setMatrixAt(i, mt.makeTranslation(p.x, p.y + 0.55, p.z))); S.add(im); const ir = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 4), steel, ropes.length), qt = new THREE.Quaternion(); ropes.forEach(([a, b], i) => { const d = b.clone().sub(a), l = d.length(); ir.setMatrixAt(i, mt.compose(a.clone().addScaledVector(d, 0.5), qt.setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, l, 1))); }); S.add(ir); im.frustumCulled = ir.frustumCulled = false;
  const bottomAt = (x, z) => { const s = cl((x + 61) / 118.5); let y = -0.1; for (; y > yk(s); y -= 0.02) if (half(s, y) < Math.abs(z)) break; return y; };   // 그 자리의 배 밑바닥 높이
  // --- 물밑: 축, 받침, 프로펠러, 키, 빌지 킬, 가운데 핀
  S.userData.props = []; for (const [x, y, z] of SHIP.prop) { S.add(rod(V(-33, -3.9, z * 0.86), V(x + 0.4, y, z), 0.21, steel)); for (const dz of [-0.75, 0.75]) S.add(rod(V(x + 2.2, y + 0.05, z), V(x + 2.4, bottomAt(x + 2.4, z + dz * 1.4) + 0.25, z + dz * 1.4), 0.12, red)); S.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.3, 20).rotateZ(Math.PI / 2), red, x + 2.1, y + 0.05, z)); const p = propeller(5, 1.95, bronze, {hub: 0.19, skew: 0.42}); p.position.set(x, y, z); S.add(p); S.userData.props.push(p); const r = foil(2.5, 1.7, 3.6, 0.35, red, {th: 0.16, bury: 0.9}); r.rotation.x = Math.PI; r.position.set(x - 2.6, bottomAt(x - 3.8, z * 0.98) - 0.02, z * 0.98); S.add(r); S.userData.rudders = [...(S.userData.rudders || []), r]; }
  const skeg = mesh(grid(20, 1, (u, v) => { const x = lerp(-47, -24, u), s = (x + 61) / 118, top = yk(s) + 0.25, bot = lerp(top - 0.3, -T - 0.02, Math.pow(u, 0.7)); return [x, lerp(top, bot, v), 0]; }), M('#74302a', {rough: 0.7, side: THREE.DoubleSide})); S.add(skeg);
  for (const sg of [-1, 1]) S.add(mesh(grid(24, 1, (u, v) => { const x = lerp(-16, 18, u), e = Math.sin(u * Math.PI) ** 0.3, s = (x + 61) / 118, y = -3.3, z = half(s, y); return [x, y - v * 0.55 * e, sg * (z - 0.12 + v * 0.62 * e)]; }), M('#74302a', {rough: 0.7, side: THREE.DoubleSide})));
  return S;
}

// ============================================================ 잠수함 ============================================================
export const SUB = {L: 72, R: 4.3, prop: -35.2};
export function makeSub() {
  const S = new THREE.Group(), R = SUB.R, tx = plateTex(1024, 512, {nx: 40, ny: 18, base: 226, dirt: 16, line: 60, seed: 21, tiles: true}), skin = M('#39444c', {rough: 0.74, map: tx, env: 0.55}), skin2 = M('#35404850'.slice(0, 7), {rough: 0.74, env: 0.55}), dark = M('#12171b', {rough: 0.6}), bronze = M('#a8743a', {rough: 0.4, metal: 0.5});
  const rad = x => x > 24 ? R * Math.pow(Math.max(0, 1 - ((x - 24) / 12) ** 2.2), 0.5) : x > -8 ? R : R * (1 - 0.86 * Math.pow((-8 - x) / 26.6, 1.75));
  const xs = []; for (let i = 0; i <= 90; i++) { const u = i / 90; xs.push(u > 0.84 ? 24 + 12 * Math.sin((u - 0.84) / 0.16 * Math.PI / 2) : lerp(-34.6, 24, u / 0.84)); }
  S.add(mesh(grid(90, 56, (u, v) => { const x = xs[Math.round(u * 90)], r = rad(x), a = v * 2 * Math.PI; return [x, -r * Math.cos(a), r * Math.sin(a)]; }, {uv: (u, v, q) => [q[0] / 36, v * 1.5], out: q => [0, q[1], q[2]]}), skin));
  // 세일(함교탑)과 받침 살
  const sail = mesh(grid(30, 40, (u, v) => { const h = u, c = lerp(13.2, 10.6, sm(h * 1.1)), th = lerp(2.35, 1.75, h) * (h > 0.9 ? Math.sqrt(Math.max(0.02, 1 - ((h - 0.9) / 0.1) ** 2)) : 1), fil = 1 + 0.55 * Math.exp(-h * 13), a = v * 2 * Math.PI, ex = Math.cos(a), x = ex > 0 ? Math.pow(ex, 0.85) * c * 0.36 : -Math.pow(-ex, 1.0) * c * 0.64, z = Math.sin(a) * th * 0.5 * (ex < 0 ? Math.pow(Math.max(0, 1 - (-ex) ** 2.6), 0.0) * (1 - 0.25 * (-ex)) : 1); return [11.5 + x * (1 + 0.1 * Math.exp(-h * 9)), R - 0.55 + 5.6 * (h > 0.9 ? 0.9 + 0.1 * Math.sin((h - 0.9) / 0.1 * Math.PI / 2) : h), z * fil]; }, {out: q => [q[0] - 11, 0, q[2] * 6]}), skin2); S.add(sail); S.add(mesh(grid(1, 40, (u, v) => { const a = v * 2 * Math.PI, ex = Math.cos(a), c = 10.6, x = ex > 0 ? ex ** 0.85 * c * 0.36 : ex * c * 0.64, z = Math.sin(a) * 0.875 * (ex < 0 ? 1 - 0.25 * -ex : 1); return [11.5 + x * u * 0.98, R + 5.03, z * u * 0.2]; }, {out: () => [0, 1, 0]}), skin2));
  for (const sg of [-1, 1]) { const f = foil(3.2, 2.1, 4.4, 0.8, skin2, {th: 0.15, bury: 0.5}); f.rotation.x = sg * Math.PI / 2; f.position.set(14.2, R + 2.9, sg * 0.75); S.add(f); }
  for (const [dx, h] of [[1.6, 3.4], [0.4, 2.6]]) S.add(rod(V(11.5 + dx, R + 4.6, 0), V(11.5 + dx, R + 4.9 + h * 0.35, 0), 0.16, dark));
  // 꼬리날개 넷과 프로펠러
  for (let k = 0; k < 4; k++) { const f = foil(5.6, 3.3, 5.0, 2.2, skin2, {th: 0.13, bury: 1.6}); const g = new THREE.Group(); f.position.set(-24.6, 1.55, 0); g.add(f); g.rotation.x = k * Math.PI / 2; S.add(g); }
  S.add(mesh(new THREE.CylinderGeometry(0.5, 0.64, 1.3, 28).rotateZ(Math.PI / 2), dark, -35.0, 0, 0)); const p = propeller(7, 2.5, bronze, {hub: 0.2, skew: 1.05, chord: 0.5, cap: 2.0}); p.position.set(-35.6, 0, 0); S.add(p); S.userData.props = [p];
  for (const sg of [-1, 1]) S.add(box(9, 0.32, 0.18, dark, -4, -1.5, sg * 4.05));
  return S;
}

// ============================================================ 초계기 ============================================================
export function makePlane() {
  const S = new THREE.Group(), skin = M('#c9d1d6', {rough: 0.42, map: plateTex(1024, 512, {nx: 16, ny: 8, base: 240, dirt: 7, line: 26, seed: 31}), env: 1}), skin2 = M('#bcc5cb', {rough: 0.45}), dark = M('#14191d', {rough: 0.35, env: 1.2}), met = M('#8b949a', {rough: 0.3, metal: 0.7, env: 1.2}), R = 1.95;
  const rad = x => x > 11 ? R * Math.pow(Math.max(0, 1 - ((x - 11) / 6.2) ** 2), 0.56) : x > -6 ? R : R * (1 - 0.9 * Math.pow((-6 - x) / 13.2, 1.7)), cy = x => x > 11 ? -0.35 * ((x - 11) / 6.2) ** 2 : x < -6 ? 1.15 * ((-6 - x) / 13.2) ** 1.7 : 0;
  const xs = []; for (let i = 0; i <= 80; i++) { const u = i / 80; xs.push(u > 0.8 ? 11 + 6.2 * Math.sin((u - 0.8) / 0.2 * Math.PI / 2) : lerp(-19.2, 11, u / 0.8)); } S.add(mesh(grid(80, 44, (u, v) => { const x = xs[Math.round(u * 80)], r = rad(x), a = v * 2 * Math.PI; return [x, cy(x) - r * Math.cos(a) * 1.04, r * Math.sin(a)]; }, {uv: (u, v, q) => [q[0] / 18, v], out: q => [0, q[1] - cy(q[0]), q[2]]}), skin));
  const on = (x, a, o = 0.012) => { const r = rad(x) + o; return [x, cy(x) - r * Math.cos(a) * 1.04, r * Math.sin(a)]; };
  for (const sg of [-1, 1]) S.add(mesh(grid(8, 8, (u, v) => on(lerp(14.0, 15.35, u) - v * 0.0, sg * (Math.PI - lerp(0.05, 0.85, v) * (1 - 0.12 * u))), {out: q => [0, q[1], q[2]]}), dark)); for (const sg of [-1, 1]) for (const x of [9.6, 4.4, -3.4]) S.add(mesh(grid(4, 24, (u, v) => on(x + 0.3 * Math.cos(v * 6.2832) * u, sg * (1.78 + 0.16 * Math.sin(v * 6.2832) * u), 0.02), {out: q => [0, q[1], q[2]]}), dark));
  for (const sg of [-1, 1]) { const w = foil(6.6, 1.75, 16.6, 8.0, skin2, {th: 0.115, n: 18, bury: 1.4}); w.rotation.x = sg * (Math.PI / 2 - 0.1); w.position.set(5.0, -0.95, sg * 1.0); S.add(w); const wl = foil(1.7, 0.8, 1.7, 1.2, skin2, {th: 0.09}); wl.rotation.x = sg * 0.22; wl.position.set(5.0 - 8.0 * 0.985, -0.95 + 16.6 * Math.sin(0.1) * 0.985, sg * (1.0 + 16.35)); S.add(wl);
    const e = new THREE.Group(); const nac = mesh(lathe([[0.9, 2.35], [1.0, 2.34], [1.1, 2.0], [1.16, 1.2], [1.14, 0.3], [1.0, -0.9], [0.76, -1.8]]), M('#bcc5cb', {rough: 0.45, side: THREE.DoubleSide})); nac.rotation.z = -Math.PI / 2; const inl = mesh(new THREE.LatheGeometry([[0.9, 2.35], [0.88, 1.5], [0.86, 1.2]].map(q => new THREE.Vector2(...q)), 36), M('#9aa3a9', {rough: 0.3, metal: 0.6, side: THREE.DoubleSide})); inl.rotation.z = -Math.PI / 2; const fan = mesh(new THREE.CircleGeometry(0.88, 36), M('#22282d', {rough: 0.5}), 1.3, 0, 0); fan.rotation.y = Math.PI / 2; const sp = mesh(new THREE.ConeGeometry(0.28, 0.6, 20), met, 1.6, 0, 0); sp.rotation.z = -Math.PI / 2; const ex = mesh(new THREE.ConeGeometry(0.66, 1.9, 24, 1), met, -2.2, 0, 0); ex.rotation.z = Math.PI / 2; e.add(nac, inl, fan, sp, ex); for (let k = 0; k < 18; k++) { const bl = box(0.05, 0.62, 0.11, met, 1.33, 0, 0); const g = new THREE.Group(); bl.position.y = 0.55; bl.rotation.y = 0.6; g.add(bl); g.rotation.x = k / 18 * 6.2832; e.add(g); } e.position.set(4.3, -2.15, sg * 5.6); S.add(e); const py = foil(3.4, 2.7, 1.05, 0.5, skin2, {th: 0.09, tip: false, bury: 0.25}); py.position.set(5.2, -1.2, sg * 5.6); S.add(py);
    const h = foil(3.3, 1.5, 5.9, 3.1, skin2, {th: 0.1, bury: 0.8}); h.rotation.x = sg * (Math.PI / 2 - 0.1); h.position.set(-14.6, 0.95, sg * 0.5); S.add(h); }
  const v = foil(5.4, 2.1, 6.6, 4.5, skin2, {th: 0.1, bury: 1.0}); v.position.set(-11.9, 1.7, 0); S.add(v); S.add(mesh(new THREE.SphereGeometry(0.75, 24, 16).scale(2.3, 0.62, 1), skin2, 7.6, -1.95, 0)); S.add(rod(V(-18.6, cy(-18.6), 0), V(-22.8, cy(-19.2) + 0.1, 0), 0.24, skin2, 0.1));
  return S;
}

// ============================================================ 소노부이 ============================================================
export function makeBuoy() {
  const S = new THREE.Group(), F = new THREE.Group(), orange = M('#e0702a', {rough: 0.55}), grey = M('#aab3b8', {rough: 0.5}), dark = M('#1d2328', {rough: 0.6});
  F.add(mesh(lathe([[0.001, -0.34], [0.2, -0.33], [0.42, -0.2], [0.5, 0], [0.43, 0.2], [0.27, 0.33], [0.14, 0.41], [0.12, 0.49], [0.001, 0.52]]), orange)); F.add(mesh(new THREE.TorusGeometry(0.5, 0.035, 10, 48).rotateX(Math.PI / 2), M('#f1ede4', {rough: 0.7}))); F.add(rod(V(0, 0.48, 0), V(0, 1.55, 0), 0.02, grey, 0.012), mesh(new THREE.SphereGeometry(0.045, 14, 10), dark, 0, 1.56, 0)); F.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 24), grey, 0, -0.55, 0), mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 24), dark, 0, -0.3, 0));
  const can = new THREE.Group(); can.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 28), grey), mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.12, 28), orange, 0, 0.3, 0), mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.05, 28), dark, 0, -0.5, 0));
  const chute = mesh(grid(10, 32, (u, v) => { const a = v * 2 * Math.PI, r = 0.95 * Math.sin(u * Math.PI / 2) * (1 - 0.06 * Math.abs(Math.sin(a * 4)) * u); return [r * Math.cos(a), 2.3 + 0.62 * Math.cos(u * Math.PI / 2), r * Math.sin(a)]; }), M('#e9e5da', {rough: 0.85, side: THREE.DoubleSide})); can.add(chute); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 2 * Math.PI; can.add(rod(V(0, 0.6, 0), V(0.93 * Math.cos(a), 2.31, 0.93 * Math.sin(a)), 0.006, grey, 0.006, 4)); }
  const hyd = new THREE.Group(); hyd.add(mesh(new THREE.CapsuleGeometry(0.13, 0.42, 8, 24), dark), mesh(new THREE.TorusGeometry(0.135, 0.02, 10, 32).rotateX(Math.PI / 2), grey, 0, 0.12, 0), mesh(new THREE.TorusGeometry(0.135, 0.02, 10, 32).rotateX(Math.PI / 2), grey, 0, -0.12, 0)); const core = mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.17, 28), M('#ffb061', {glow: 1})); hyd.add(core); hyd.userData.core = core;
  const line = mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), M('#20282d', {rough: 0.6})); S.add(F, can, hyd, line); S.userData = {float: F, can, chute, hyd, line}; return S;
}

// ============================================================ 사람 머리(마네킹) ============================================================
// 여러 타원체를 부드럽게 이은 거리장을 마칭 큐브 대신 '중심에서 쏜 광선'으로 표면화한다. 귀는 따로 만든다. +x = 얼굴이 보는 쪽, +z = 오른쪽
export function makeHead() {
  const S = new THREE.Group(), m = M('#c8cdcf', {rough: 0.48, env: 0.9}), smin = (a, b, k) => { const h = cl(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); }, el = (p, c, r) => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], k0 = Math.hypot(...q), k1 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]); return k0 * (k0 - 1) / Math.max(k1, 1e-6); };
  const sdf = p => { const z = Math.abs(p[2]), q = [p[0], p[1], z]; let d = el(q, [-0.012, 0.035, 0], [0.098, 0.092, 0.077]); d = smin(d, el(q, [0.028, -0.03, 0], [0.068, 0.088, 0.06]), 0.045); { const ny = cl((q[1] + 0.3) / 0.28, 0, 1), ax = lerp(-0.045, -0.02, ny), hx = Math.hypot((q[0] - ax), q[2] * 1.0), nd = Math.max(hx - 0.0535, q[1] + 0.02, -0.145 - q[1]); d = smin(d, nd, 0.022); } d = smin(d, el(q, [0.052, -0.083, 0], [0.034, 0.03, 0.033]), 0.035); d = smin(d, el(q, [0.03, -0.068, 0.04], [0.04, 0.03, 0.016]), 0.03); d = smin(d, el(q, [0.072, 0.03, 0.03], [0.022, 0.012, 0.03]), 0.022);
    const nz = [q[0] - 0.097, q[1] + 0.012 + (q[0] - 0.097) * 0.9, z]; d = smin(d, el([nz[0], nz[1], nz[2]], [0, 0, 0], [0.019, 0.026, 0.0125]), 0.014); d = smin(d, el(q, [0.088, 0.008, 0], [0.012, 0.026, 0.0075]), 0.012); d = smin(d, el(q, [0.083, -0.05, 0], [0.013, 0.0072, 0.022]), 0.01); d = -smin(-d, el(q, [0.101, 0.006, 0.033], [0.014, 0.011, 0.018]), 0.016); return d; };
  const C = [0.0, 0.0, 0], ray = dir => { let t = 0.16; for (let i = 0; i < 60; i++) { const d = sdf([C[0] + dir[0] * t, C[1] + dir[1] * t, C[2] + dir[2] * t]); t -= d * 0.7; if (Math.abs(d) < 2e-5) break; } return [C[0] + dir[0] * t, C[1] + dir[1] * t, C[2] + dir[2] * t]; };
  const NU = 150, NV = 190, hg = grid(NU, NV, (u, v) => { const th = u * Math.PI, a = v * 2 * Math.PI; return ray([Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)]); }, {out: q => q}); S.add(mesh(hg, m));
  // 목과 어깨
  const neck = grid(40, 60, (u, v) => { const a = v * 2 * Math.PI, y = lerp(-0.12, -0.36, u), k = sm(u), rx = lerp(0.0533, 0.105, k) * (1 - 0.02 * Math.cos(a)), rz = lerp(0.0533, 0.215, Math.pow(k, 1.25)), cx = lerp(-0.0305, -0.045, u); return [cx + rx * Math.cos(a), y - 0.05 * k * Math.abs(Math.sin(a)) ** 2.2, rz * Math.sin(a)]; }, {out: q => [q[0] + 0.03, 0, q[2]]}); S.add(mesh(neck, m));
  // 귀: 바깥 테(귓바퀴)와 오목한 안쪽
  S.userData.ears = []; for (const sg of [-1, 1]) { const E = new THREE.Group(), pts = []; for (let k = 0; k <= 26; k++) { const a = lerp(-2.0, 2.75, k / 26), r = lerp(0.0235, 0.0165, sm((k - 15) / 11)); pts.push(V(-Math.cos(a) * r * 0.74 + 0.0, Math.sin(a) * r * 1.22, 0.004 + 0.0045 * Math.sin((k / 26) * Math.PI))); }
    E.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0036, 12), m)); E.add(mesh(new THREE.SphereGeometry(0.0036, 12, 10), m, pts[0].x, pts[0].y, pts[0].z), mesh(new THREE.SphereGeometry(0.0036, 12, 10), m, pts[26].x, pts[26].y, pts[26].z));
    E.add(mesh(grid(14, 32, (u, v) => { const a = v * 2 * Math.PI; return [u * 0.0165 * Math.cos(a), u * 0.0262 * Math.sin(a) - 0.0005, 0.004 - 0.0062 * (1 - u * u)]; }), M('#b9bfc2', {rough: 0.55, side: THREE.DoubleSide}))); const ant = V(0.006, 0.002, 0.0035); E.add(mesh(new THREE.SphereGeometry(0.0046, 14, 10).scale(1, 1.3, 0.8), m, ant.x + 0.0055, ant.y - 0.004, ant.z), mesh(new THREE.SphereGeometry(0.0062, 16, 12).scale(1, 1.1, 0.7), m, 0.004, -0.027, 0.003)); E.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.006, -0.013, 0.003), V(-0.0095, 0.0, 0.0045), V(-0.005, 0.012, 0.004), V(0.004, 0.017, 0.003)]), 30, 0.0026, 10), m));
    E.scale.set(1.12, 1.12, 1.5); const g = new THREE.Group(); g.add(E); E.rotation.y = -0.3; g.scale.z = sg; g.position.set(-0.010, 0.002, sg * 0.0705); S.add(g); const em = M('#c8cdcf', {rough: 0.48, env: 0.9, side: THREE.DoubleSide}); em.emissive = new THREE.Color('#ff9a3c'); em.emissiveIntensity = 0; g.traverse(o => { if (o.isMesh) o.material = em; }); S.userData.ears.push(em); }
  return S;
}
// ============================================================ 예인 줄 ============================================================
/** 줄의 길: 배의 구멍에서 나와 물속으로 내려가 곧게 펴진다. s = 구멍에서 잰 길이(m) → [x, y] (배의 좌표, 뒤쪽이 -x) */
export function towPath({len = 420, depth = 62, lead = 190, x0 = SHIP.tow[0], y0 = SHIP.tow[1]} = {}) { const n = 220, P = [[x0, y0]]; let x = x0, y = y0; const ds = len / n, b = depth + y0; for (let i = 1; i <= n; i++) { const d = y0 - y, a = Math.atan2(b * 1.0, lead * 0.52) * Math.pow(Math.max(0, 1 - d / b), 0.8); x -= Math.cos(a) * ds; y -= Math.sin(a) * ds; P.push([x, y]); } return P; }
export {V, mesh, box, lerp, sm, cl};
