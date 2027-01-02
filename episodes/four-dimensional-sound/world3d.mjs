// 131 4차원의 소리 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다'). 카메라·색·선·관·공 도구는 127 초끈이론 world3d.mjs 에서 옮겨 왔다.
// 이 편의 물체: 땅 한 덩이(들판 모형)·구름·번개·나무·집·마이크·풍선, 끝없는 줄, 유리판(단면), 물결 원판, 상자(5차원 줄의 단면 비유). 글·계기·자막만 2D(scenes.mjs).
// 빛나는 것(HDR 빛 지도): 번개, 소리의 물결(에너지), 소리 알갱이의 길. 나머지는 무광. 물결의 부피는 waves.mjs 가 같은 카메라로 계산해 더한다.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
export const vec = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, q) => a + (b - a) * q, smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 200);
const RIGHT = vec(1, 0, 0), UP = vec(0, 1, 0), FWD = vec(0, 0, -1);
let PXK = 1;            // 거리 1 에서 화면 1 px 의 세계 길이
/** 카메라: target 을 화면 자리 at 에 둔 채 yaw·pitch 로 돌린다. dist = 거리, fov = 세로 화각 */
export function view({yaw = 0, pitch = 0, target = vec(0, 0, 0), at = [540, 820], dist = 12, fov = 36} = {}) {
  cam.fov = fov; cam.clearViewOffset?.(); cam.aspect = 1080 / 1920; cam.updateProjectionMatrix(); PXK = 2 * Math.tan(fov / 2 * D2R) / 1920;
  const dir = vec(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(target).addScaledVector(dir, dist); cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
  cam.position.addScaledVector(RIGHT, -(at[0] - 540) * PXK * dist).addScaledVector(UP, (at[1] - 960) * PXK * dist); cam.updateMatrixWorld(true); cam.getWorldDirection(FWD); FOCUS = dist;
}
let FOCUS = 12;
const PC = new THREE.PerspectiveCamera();
export function project(v) { PC.fov = cam.fov; PC.aspect = 1080 / 1920; PC.near = 0.1; PC.far = 200; PC.updateProjectionMatrix(); PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true); const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920]; }

// ---- 색: 톤 매핑(AgX)을 거꾸로 풀어 평평한 색이 의도한 sRGB 로 나오게(120 world3d.mjs 와 같음) ----
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), enc = v => { const c = clamp(v); return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
const agxC = x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
function agx([r, g, b]) { r *= 1.25; g *= 1.25; b *= 1.25;
  const lg = v => (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(v, 1e-10)))) + 12.47393) / 16.499, pw = v => Math.pow(Math.max(agxC(lg(v)), 0), 1.15);
  let a = pw(0.842479 * r + 0.0784336 * g + 0.0792237 * b), c = pw(0.0423282 * r + 0.8784686 * g + 0.0791662 * b), d = pw(0.0423757 * r + 0.0784336 * g + 0.8791430 * b);
  const l = 0.2126 * a + 0.7152 * c + 0.0722 * d; a = l + (a - l) * 1.6; c = l + (c - l) * 1.6; d = l + (d - l) * 1.6;
  return [1.196879 * a - 0.0980209 * c - 0.0990297 * d, -0.0528969 * a + 1.1519031 * c - 0.0989612 * d, -0.0529716 * a - 0.0980435 * c + 1.1510737 * d].map(v => enc(Math.pow(Math.max(v, 0), 2.2))); }
export const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
function inkRGB(t) { const T = t.map(s => s2l(Math.max(0.02, s))); let v = T.slice(); for (let i = 0; i < 80; i++) { const o = agx(v).map(s2l); v = v.map((x, k) => clamp(x * Math.pow((T[k] + 1e-4) / (o[k] + 1e-4), 0.6), 1e-5, 12)); } return v; }
export function ink(h) { let v = CC.get(h); if (!v) CC.set(h, v = inkRGB(hex3(h))); return v; }
export const lin = h => hex3(h).map(s2l), glowInk = (h, k = 1) => hex3(h).map(s => s2l(s) * k);
/** 색 → 진하기 0~1 의 65단 표 [r, g, b, 진하기](선 층은 진하기로 바탕에 스러진다) */
const RAMPS = new Map();
function ramp(h) { let R = RAMPS.get(h); if (!R) RAMPS.set(h, R = Array.from({length: 65}, (_, i) => [...ink(h), i / 64])); return R; }

// ---- 물건 창고 ----
const groups = [], POOLS = []; let USED = new Set();
function group() { const g = new THREE.Group(); g.visible = false; scene.add(g); groups.push(g); return g; }
const use = g => { USED.add(g); g.visible = true; };
function pool(n, make) { const G = group(), items = []; const P = {k: 0, next() { use(G); if (P.k >= items.length) { if (items.length >= n) return null; const m = make(); G.add(m); items.push(m); } const m = items[P.k++]; m.visible = true; return m; }, reset() { for (let i = 0; i < P.k; i++) items[i].visible = false; P.k = 0; }}; POOLS.push(P); return P; }
const RIB = [];
/** 프레임 시작: 비우기. view() 뒤에 부른다. */
export function reset() { for (const g of USED) g.visible = false; USED = new Set(); PROBE.mask.length = 0; for (const p of POOLS) p.reset(); for (const r of RIB) r.k = 0; }
export function draw(stage, o = {}) { for (const r of RIB) r.end(); if (PROBE.on) return PROBE.on(lines, cam, PXK); const {feather: F, ...q} = o; q.dof ??= 0.22; q.focus ??= FOCUS - 0.4;
  if (!F) return drawThree(stage, scene, cam, q);
  const [rx, ry, rw, rh] = q.rect, ctx = stage.ctx, S = [[ry, F[0], 1], [ry + rh - F[1], F[1], -1]].filter(s => s[1] > 0).map(([y, h, d]) => ({y, h, d, img: ctx.getImageData(rx, y, rw, h)})), r = drawThree(stage, scene, cam, q);
  for (const s of S) { const now = ctx.getImageData(rx, s.y, rw, s.h), a = s.img.data, b = now.data; for (let y = 0; y < s.h; y++) { let k = (y + 0.5) / s.h; if (s.d < 0) k = 1 - k; k = smooth(k); for (let i = y * rw * 4, e = i + rw * 4; i < e; i++) b[i] = lerp(a[i], b[i], k); } ctx.putImageData(now, rx, s.y); }
  return r; }

// ---- 띠(카메라를 보는 가는 선) 묶음 ----
class Ribbons {
  constructor(n, glow) { this.n = n; this.k = 0; this.glow = glow; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 12); const nor = this.nor = new Float32Array(n * 12); if (glow) for (let i = 2; i < nor.length; i += 3) nor[i] = 1;
    this.idx = new Uint32Array(n * 6); for (let i = 0; i < n; i++) this.idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 0.01);
    const m = glow ? glowMat('#ffffff', 1) : flatMat('#ffffff'); m.vertexColors = true; this.g = g; this.mesh = new THREE.Mesh(g, m); this.mesh.userData.lines = !glow; this.G = group(); this.G.add(this.mesh); RIB.push(this); }
  /** 토막 a → b, 굵기 w(px, 거리 FOCUS 기준이 아니라 화면 px), 양 끝 색(선형) */
  seg(ax, ay, az, bx, by, bz, w, ca, cb) {
    if (this.k >= this.n) return; const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    const da = (ax - cx) * FWD.x + (ay - cy) * FWD.y + (az - cz) * FWD.z, db = (bx - cx) * FWD.x + (by - cy) * FWD.y + (bz - cz) * FWD.z; if (da < 0.2 && db < 0.2) return; use(this.G);
    const dx = bx - ax, dy = by - ay, dz = bz - az, vx = ax - cx, vy = ay - cy, vz = az - cz; let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
    const ha = w * PXK * Math.max(0.2, da) / 2, hb = w * PXK * Math.max(0.2, db) / 2, o = this.k++ * 12, p = this.pos, c = this.col;
    p[o] = ax - sx * ha; p[o + 1] = ay - sy * ha; p[o + 2] = az - sz * ha; p[o + 3] = ax + sx * ha; p[o + 4] = ay + sy * ha; p[o + 5] = az + sz * ha;
    p[o + 6] = bx - sx * hb; p[o + 7] = by - sy * hb; p[o + 8] = bz - sz * hb; p[o + 9] = bx + sx * hb; p[o + 10] = by + sy * hb; p[o + 11] = bz + sz * hb;
    for (let i = 0; i < 3; i++) { c[o + i] = c[o + 3 + i] = ca[i]; c[o + 6 + i] = c[o + 9 + i] = cb[i]; }
    if (!this.glow) { const N = this.nor; N[o] = N[o + 3] = ca[3]; N[o + 6] = N[o + 9] = cb[3]; }
  }
  end() { this.g.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.k * 6), 1)); }
}
const lines = new Ribbons(60000, false), glowLines = new Ribbons(26000, true);
/** 평평한 선: 점 목록, 굵기 px, 색, 진하기(바탕색으로 스러짐) */
export function polyline(P, w, color, a = 1) { const R = ramp(color), al = typeof a === 'function' ? a : () => a; let pa = al(0); for (let i = 1; i < P.length; i++) { const pb = al(i / (P.length - 1)); if (pa > 0.008 || pb > 0.008) lines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w, R[Math.round(clamp(pa) * 64)], R[Math.round(clamp(pb) * 64)]); pa = pb; } }
/** 물체(지구·사과·시계)를 선보다 앞에 두기. 선을 잘라내면 물체 가장자리 앞에서 끊겨 보이므로 자르지 않는다:
 *  물체 앞을 지나는 점을 보는 방향 그대로 물체 뒤로 민다(화면 자리는 같다) → 깊이 검사가 물체 윤곽에서 화소 단위로 가린다. mask = [[중심, 반지름], …] */
export const PROBE = {on: false, mask: []};   // tools/line_ends.mjs 가 켠다(선 끝 검사)
export function pusher(mask = []) { PROBE.mask.push(...mask);
  const c = cam.position, M = mask.filter(m => m[1] > 0.005).map(([q, r]) => { const x = q.x - c.x, y = q.y - c.y, z = q.z - c.z, L = Math.hypot(x, y, z); return [x / L, y / L, z / L, L, Math.min(0.9, (2.4 * r / L) ** 2), L + r * 1.35]; });
  return p => { const x = p[0] - c.x, y = p[1] - c.y, z = p[2] - c.z, L = Math.hypot(x, y, z); let T = L; for (const m of M) { const k = (x * m[0] + y * m[1] + z * m[2]) / L; if (k > 0 && 1 - k * k < m[4] && T < m[5]) T = m[5]; } if (T === L) return p; const k = T / L; return [c.x + x * k, c.y + y * k, c.z + z * k]; };
}
/** 물체 뒤로 돌아가는 직선 */
export function maskedLine(A, B, w, color, a, mask, n = 48) { const f = pusher(mask), L = []; for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); L.push(vec(...f([p.x, p.y, p.z]))); } polyline(L, w, color, a); }
/** 빛나는 선(지나온 길): 밝은 심 + 색 */
export function glowline(P, w, color, a = 1) { const al = typeof a === 'function' ? a : () => a; let pa = al(0); for (let i = 1; i < P.length; i++) { const pb = al(i / (P.length - 1)); for (const [k, f] of [[1, 0.5], [0.4, 1.1]]) glowLines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w * k, glowInk(color, pa * f), glowInk(color, pb * f)); pa = pb; } }

// ---- 기본 덩어리 ----
const hash = (x, y = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, sm = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 5, y * 2.1 + 3) * 0.27 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15 + noise(x * 8.9, y * 8.9) * 0.08;
export {hash, noise, fbm, clamp, lerp, smooth, D2R};
const SPH = new THREE.SphereGeometry(1, 56, 36), BOXG = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 56), CONE = new THREE.ConeGeometry(1, 1, 40);
const BALLS = pool(900, () => new THREE.Mesh(SPH, mat('#ffffff'))), BOXES = pool(500, () => new THREE.Mesh(BOXG, mat('#ffffff'))), CYLS = pool(300, () => new THREE.Mesh(CYL, mat('#ffffff'))), CONES = pool(24, () => new THREE.Mesh(CONE, mat('#ffffff')));
const set = (m, c, o) => { m.material.color.set(c); m.material.roughness = o.rough ?? 0.62; m.material.metalness = o.metal ?? 0; m.material.opacity = o.a ?? 1; m.material.transparent = (o.a ?? 1) < 0.999; m.userData.sortBias = o.bias ?? 0; if (o.em) { m.material.emissive = new THREE.Color(o.em); m.material.emissiveIntensity = o.emi ?? 1; } else m.material.emissiveIntensity = 0; return m; };
export function ball(p, r, c, o = {}) { const m = BALLS.next(); if (!m) return; m.position.copy(p); m.scale.setScalar(r); return set(m, c, o); }
export function box(p, s, c, o = {}) { const m = BOXES.next(); if (!m) return; m.position.copy(p); m.scale.set(...s); if (o.q) m.quaternion.copy(o.q); else m.rotation.set(0, 0, 0); return set(m, c, o); }
const Yv = vec(0, 1, 0);
export function cyl(a, b, r, c, o = {}) { const m = CYLS.next(); if (!m) return; const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yv, d.normalize()); m.scale.set(r, l, r); return set(m, c, o); }
export function arrow3(a, b, r, c, o = {}) { const d = b.clone().sub(a), l = d.length(); if (l < 1e-3) return; d.normalize(); const h = Math.min(l * 0.5, r * 4.2), e = b.clone().addScaledVector(d, -h); cyl(a, e, r, c, o); const m = CONES.next(); m.position.copy(e).addScaledVector(d, h / 2); m.quaternion.setFromUnitVectors(Yv, d); m.scale.set(r * 2.3, h, r * 2.3); set(m, c, o); }
const NS = 260, NR = 16;
function tubeMesh(n = NS, m = NR) { const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * (m + 1) * 3), nor = new Float32Array(pos.length), idx = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, mat('#ffffff', {roughness: 0.42, side: THREE.FrontSide})); o.userData = {n, m}; return o; }
const TUBES = pool(140, () => tubeMesh()), SMALL = pool(260, () => tubeMesh(110, 10)), OPEN = pool(40, () => tubeMesh(200, 12));
/** 점 목록(닫히면 첫 점 = 끝 점)을 따라 굵기 r(수 또는 i → r) 의 관 */
function sweep(o, C, r) { const {n, m} = o.userData, P = o.geometry.attributes.position.array, N = o.geometry.attributes.normal.array, T = vec(0), up = vec(0), B = vec(0), Nn = vec(0); let ref = null, minx = 1e9;
  const closed = C[0].distanceTo(C[n]) < 1e-6; let cx = 0, cy = 0, cz = 0; for (const p of C) { cx += p.x; cy += p.y; cz += p.z; } cx /= C.length; cy /= C.length; cz /= C.length; let R = 0;
  for (let i = 0; i <= n; i++) { const a = C[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = C[closed ? (i + 1) % n : Math.min(n, i + 1)]; T.subVectors(b, a).normalize();
    if (!ref) { ref = Math.abs(T.y) < 0.9 ? vec(0, 1, 0) : vec(1, 0, 0); ref.addScaledVector(T, -ref.dot(T)).normalize(); } else ref.addScaledVector(T, -ref.dot(T)).normalize();
    B.crossVectors(T, ref); const q = typeof r === 'function' ? r(i / n) : r, p = C[i]; R = Math.max(R, Math.hypot(p.x - cx, p.y - cy, p.z - cz) + q);
    for (let j = 0; j <= m; j++) { const t = j / m * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), k = (i * (m + 1) + j) * 3; const x = ref.x * c + B.x * s, y = ref.y * c + B.y * s, z = ref.z * c + B.z * s; P[k] = p.x + x * q; P[k + 1] = p.y + y * q; P[k + 2] = p.z + z * q; N[k] = x; N[k + 1] = y; N[k + 2] = z; } }
  o.geometry.boundingSphere = new THREE.Sphere(vec(cx, cy, cz), R); o.position.set(0, 0, 0); }
/** 떨리는 고리의 점들. modes = [[몇 번 접힘 n, 반지름 쪽 폭, 앞뒤 폭, 빠르기, 처음 위상, 도는 빠르기]] · q = 자세(사원수) */
function glowraw(P, w, color, a) { const c = glowInk(color, a); for (let i = 1; i < P.length; i++) glowLines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w, c, c); }
export const quat = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * D2R, ry * D2R, rz * D2R));
export function pipe(P, r, c, o = {}) { const m = OPEN.next(); if (!m) return; const C = []; const crv = new THREE.CatmullRomCurve3(P, false, 'centripetal'); for (let i = 0; i <= 200; i++) C.push(crv.getPoint(i / 200)); sweep(m, C, r); set(m, c, o); return C; }
const DISC = (() => { const n = 40, pos = [0, 0, 0], nor = [0, 0, 1], col = [1, 1, 1], idx = [], K = [[0.12, 0.62], [0.28, 0.30], [0.5, 0.11], [0.75, 0.03], [1, 0]]; for (const [r, k] of K) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; pos.push(Math.cos(a) * r, Math.sin(a) * r, 0); nor.push(0, 0, 1); col.push(k, k, k); } for (let i = 0; i < n; i++) { idx.push(0, 1 + i, 1 + (i + 1) % n); for (let j = 0; j < K.length - 1; j++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; })();
const DISCS = pool(120, () => { const m = glowMat('#ffffff', 1); m.vertexColors = true; return new THREE.Mesh(DISC, m); });
export function dot(p, s, color, a) { if (a < 0.01) return; const m = DISCS.next(); if (!m) return; m.position.copy(p); m.scale.setScalar(s); m.quaternion.copy(cam.quaternion); m.material.color.setRGB(...glowInk(color, a)); }

// ===================================================================================================================
// 들판 모형: 땅 한 덩이 + 구름 + 번개 + 나무 + 집 + 마이크 (크기와 거리는 실제 비율이 아님)
// ===================================================================================================================
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp(k));
const mesh = (geo, rough = 0.85, o = {}) => new THREE.Mesh(geo, mat('#ffffff', {roughness: rough, vertexColors: true, ...o}));
class Geo { constructor() { this.p = []; this.c = []; this.i = []; } v(x, y, z, c) { this.p.push(x, y, z); this.c.push(c[0], c[1], c[2]); return this.p.length / 3 - 1; } t(a, b, c) { this.i.push(a, b, c); }
  add(g, M, color) { const q = g.attributes.position, off = this.p.length / 3, v = vec(0); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const l = v.clone(); v.applyMatrix4(M); const c = typeof color === 'function' ? color(v, l) : color; this.v(v.x, v.y, v.z, c); } const ix = g.index ? g.index.array : null, n = ix ? ix.length : q.count; for (let i = 0; i < n; i++) this.i.push(off + (ix ? ix[i] : i)); return this; }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return g; } }
const M4 = (p, s = vec(1, 1, 1), q = new THREE.Quaternion()) => new THREE.Matrix4().compose(p, q, s);

export const LAND = {x0: -2.75, x1: 2.75, z0: -2.1, z1: 2.0, d: 0.62};
export const MIC = vec(-1.02, 0.93, 0.62), STRIKE = vec(0.72, 0.0, -0.35), BTOP = vec(0.34, 4.45, -0.62), HOUSE = vec(-1.85, 0, -1.05);
export const PEG = vec(1.15, 0, 0.62), BALLOON = vec(1.15, 0.98, 0.62), BR = 0.27;
export const gh = (x, z) => { const e = smooth((Math.hypot(x / 2.7, z / 2.1) - 0.45) / 0.8); let h = 0.26 * (fbm(x * 0.55 + 7.3, z * 0.55 + 2.1) - 0.5) * (0.4 + e) + 0.10 * e * noise(x * 1.1 + 31, z * 1.1 + 5); for (const q of [MIC, STRIKE, HOUSE, PEG]) { const d = Math.hypot(x - q.x, z - q.z), k = smooth((0.75 - d) / 0.45); h *= 1 - k; } return h; };
const PATHZ = x => 1.05 + 0.32 * Math.sin(x * 1.05 + 0.5);
const LANDG = (() => { const g = new Geo(), n = 190, m = 142, {x0, x1, z0, z1, d} = LAND, gA = lin('#55683F'), gB = lin('#3E5236'), gC = lin('#7A7A4C'), dirt = lin('#8A7355');
  const top = (x, z) => { const k = fbm(x * 2.3 + 3, z * 2.3), f = noise(x * 17, z * 17); let c = mixc(mixc(gA, gB, smooth((k - 0.35) / 0.35)), gC, smooth((noise(x * 0.9 + 9, z * 0.9 + 4) - 0.55) / 0.3) * 0.7); c = c.map(v => v * (0.84 + 0.32 * f)); const pd = Math.abs(z - PATHZ(x)) / 0.13; c = mixc(c, dirt.map(v => v * (0.85 + 0.3 * f)), smooth((1.15 - pd + 0.5 * (noise(x * 9, z * 9) - 0.5)) / 0.4)); const s = Math.hypot(x - STRIKE.x, z - STRIKE.z); return c.map(v => v * (0.35 + 0.65 * smooth((s - 0.02 - 0.05 * f) / 0.16))); };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, j / m); g.v(x, gh(x, z), z, top(x, z)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; g.t(a, c, b); g.t(b, c, e); }
  const L = [lin('#3A3527'), lin('#7B5C41'), lin('#5E4632'), lin('#8B7A62'), lin('#4C4239')], strata = (u, y, h) => { const k = (h - y) / d + 0.05 * (noise(u * 2.2, 3.3) - 0.5); let c = k < 0.07 ? L[0] : k < 0.34 ? L[1] : k < 0.58 ? L[2] : k < 0.8 ? L[3] : L[4]; const f = noise(u * 26, y * 42); return c.map(v => v * (0.78 + 0.42 * f)); };
  const side = (P, N) => { const rows = 26; const off = g.p.length / 3; for (let r = 0; r <= rows; r++) for (let i = 0; i <= N; i++) { const [x, z] = P(i / N), h = gh(x, z), y = lerp(h, -d, r / rows); g.v(x, y, z, strata(x * 1.3 + z * 1.7, y, h)); } for (let r = 0; r < rows; r++) for (let i = 0; i < N; i++) { const a = off + r * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1; g.t(a, c, b); g.t(b, c, e); } };
  side(u => [lerp(x0, x1, u), z1], n); side(u => [x1, lerp(z1, z0, u)], m); side(u => [lerp(x1, x0, u), z0], n); side(u => [x0, lerp(z0, z1, u)], m); return g.done(); })();
const TREES = [[-2.35, 0.35, 0.95], [-2.45, -0.25, 1.2], [-2.05, -1.72, 1.15], [-1.3, -1.78, 0.95], [-0.72, -1.55, 1.25], [-0.2, -1.85, 1.0], [1.5, -1.7, 1.3], [2.05, -1.35, 1.05], [2.42, -0.75, 1.3], [1.95, -0.55, 0.85], [2.45, 0.1, 0.95], [1.02, -1.9, 0.9], [2.45, 1.3, 0.8], [-2.45, 1.45, 0.8]];
const TREEG = (() => { const g = new Geo(), bark = lin('#4B3A2C'); TREES.forEach(([x, z, s], k) => { const y = gh(x, z), H = 0.78 * s; g.add(new THREE.CylinderGeometry(0.022 * s, 0.034 * s, 0.2 * s, 10), M4(vec(x, y + 0.08 * s, z)), bark); const A = lin(k % 3 ? '#35503C' : '#41593B'), B = lin('#1D2F25'), tiers = 7;
    for (let j = 0; j < tiers; j++) { const u = j / (tiers - 1), r = 0.235 * s * (1 - 0.84 * u), y0 = y + 0.13 * s + H * 0.86 * u, h = 0.26 * s * (1 - 0.35 * u), n = 26, off = g.p.length / 3; g.v(x, y0 + h, z, A.map(v => v * 1.15)); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + j * 0.7, jag = (i % 2 ? 0.80 : 1.08) * (0.9 + 0.22 * hash(i + j * 40, k)), c = mixc(A, B, 0.25 + 0.3 * hash(i * 3 + j, k + 9)); g.v(x + Math.cos(a) * r * jag, y0 - 0.03 * s * (i % 2 ? 0 : 1), z + Math.sin(a) * r * jag, c); } for (let i = 0; i < n; i++) g.t(off, off + 1 + (i + 1) % n, off + 1 + i); const cb = g.v(x, y0 + 0.06 * s, z, B); for (let i = 0; i < n; i++) g.t(cb, off + 1 + i, off + 1 + (i + 1) % n); } }); return g.done(); })();
const GRASSG = (() => { const g = new Geo(); for (let i = 0; i < 6400; i++) { const x = lerp(LAND.x0 + 0.03, LAND.x1 - 0.03, hash(i, 1)), z = lerp(LAND.z0 + 0.03, LAND.z1 - 0.02, hash(i, 2)); if (Math.abs(z - PATHZ(x)) < 0.16 || Math.hypot(x - STRIKE.x, z - STRIKE.z) < 0.14 || (Math.abs(x - HOUSE.x) < 0.3 && Math.abs(z - HOUSE.z) < 0.26)) continue; const d = fbm(x * 1.7 + 11, z * 1.7 + 4); if (hash(i, 3) > 0.35 + 0.9 * d) continue; const y = gh(x, z), h = 0.035 + 0.05 * hash(i, 4), a = hash(i, 5) * 6.28, w = 0.006, lx = (hash(i, 6) - 0.5) * 0.04, lz = (hash(i, 7) - 0.5) * 0.04, c = mixc(lin('#4C6038'), lin('#93935A'), hash(i, 8) * 0.8), b = g.v(x - Math.cos(a) * w, y - 0.004, z - Math.sin(a) * w, c.map(v => v * 0.6)), e = g.v(x + Math.cos(a) * w, y - 0.004, z + Math.sin(a) * w, c.map(v => v * 0.6)), t = g.v(x + lx, y + h, z + lz, c); g.t(b, e, t); } return g.done(); })();
const HOUSEG = (() => { const g = new Geo(), p = HOUSE, wall = lin('#CFC6B4'), roof = lin('#6B4A3E'), w = 0.25, d = 0.19, h = 0.27, H = 0.45, B = (x, y, z, sx, sy, sz, c) => g.add(new THREE.BoxGeometry(sx, sy, sz), M4(vec(p.x + x, p.y + y, p.z + z)), c);
  B(0, h / 2 - 0.02, 0, 2 * w, h + 0.04, 2 * d, wall); const T = (a, b, c, col) => { const A = [a, b, c].map(q => g.v(p.x + q[0], p.y + q[1], p.z + q[2], col)); g.t(...A); }; for (const s of [1, -1]) { const a = [s * w, h, -d], b = [s * w, h, d], c = [s * w, H, 0]; s > 0 ? T(a, c, b, wall) : T(a, b, c, wall); }
  const ov = 0.045, th = 0.022; for (const s of [1, -1]) { const len = Math.hypot(d + ov, (H - h) * (d + ov) / d), ang = Math.atan2(H - h, d) * s; const q = new THREE.Quaternion().setFromAxisAngle(vec(1, 0, 0), ang); g.add(new THREE.BoxGeometry(2 * (w + ov), th, len), M4(vec(p.x, p.y + H - (H - h) * (d + ov) / d / 2 + th * 0.55, p.z + s * (d + ov) / 2), vec(1, 1, 1), q), v => roof.map(c => c * (0.85 + 0.3 * noise(v.x * 40, v.z * 60)))); }
  B(0.13, H - 0.02, -0.07, 0.06, 0.16, 0.06, lin('#8A5D4C')); B(0.13, H + 0.065, -0.07, 0.075, 0.018, 0.075, lin('#5A4037')); B(-0.1, 0.085, d + 0.004, 0.09, 0.17, 0.012, lin('#5B4332')); B(0.1, 0.15, d + 0.003, 0.125, 0.105, 0.010, lin('#4A3A2E')); return g.done(); })();
const WIN = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.085, 0.004), glowMat('#FFC27A', 1)); WIN.position.set(HOUSE.x + 0.1, 0.15, HOUSE.z + 0.19 + 0.0125);
const WBAR = [new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.09, 0.006), mat('#4A3A2E')), new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.008, 0.006), mat('#4A3A2E'))]; for (const b of WBAR) b.position.set(HOUSE.x + 0.1, 0.15, HOUSE.z + 0.19 + 0.018);

// ---- 마이크: 삼각대 + 봉 + 집게 + 머리(쇠 그물) ----
const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
function micGroup() { const G = new THREE.Group(), dark = mat('#2C2D31', {roughness: 0.45, metalness: 0.35}), steel = mat('#9A9CA3', {roughness: 0.35, metalness: 0.75}), body = mat('#3B3D44', {roughness: 0.42, metalness: 0.45}); const put = (g, m, p, q) => { const o = new THREE.Mesh(g, m); o.position.copy(p); if (q) o.quaternion.copy(q); G.add(o); return o; };
  const rod = (a, b, r, m, r2 = r) => { const d = b.clone().sub(a), l = d.length(); put(new THREE.CylinderGeometry(r2, r, l, 20), m, a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), d.normalize())); };
  const hy = -MIC.y; for (let k = 0; k < 3; k++) { const a = 0.5 + k * 2.0944, f = vec(Math.cos(a) * 0.25, hy + 0.008, Math.sin(a) * 0.25); rod(vec(Math.cos(a) * 0.018, hy + 0.17, Math.sin(a) * 0.018), f, 0.0095, dark); put(new THREE.SphereGeometry(0.017, 16, 12), dark, f); }
  put(new THREE.CylinderGeometry(0.026, 0.030, 0.055, 24), dark, vec(0, hy + 0.17, 0)); rod(vec(0, hy + 0.12, 0), vec(0, hy + 0.45, 0), 0.0125, steel); put(new THREE.CylinderGeometry(0.019, 0.019, 0.05, 24), dark, vec(0, hy + 0.46, 0)); rod(vec(0, hy + 0.46, 0), vec(0, -0.265, 0), 0.0085, steel);
  const head = new THREE.Group(); head.rotation.set(0.16, 0.5, -0.20); G.add(head); const hp = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; head.add(o); return o; };
  hp(lathe([[0, -0.30], [0.022, -0.30], [0.026, -0.29], [0.030, -0.20], [0.038, -0.115], [0.046, -0.088], [0.050, -0.083]]), body); hp(lathe([[0.050, -0.084], [0.0585, -0.078], [0.0605, -0.070], [0.0585, -0.062], [0.05, -0.057]]), steel); hp(new THREE.CylinderGeometry(0.0345, 0.033, 0.05, 32), dark, -0.215);
  const nu = 150, nv = 110, g = new Geo(), A = lin('#B9BBC1'), D = lin('#2A2B2F'); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const ph = Math.PI * j / nv, th = 2 * Math.PI * i / nu, y = 0.083 * Math.cos(ph) + (Math.cos(ph) < 0 ? 0 : 0.006), r = 0.0795 * Math.pow(Math.sin(ph), 0.9), a = (i + j) % 3 === 0 || (i - j + 300) % 3 === 0; g.v(r * Math.cos(th), y, r * Math.sin(th), a ? A : D); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1; g.t(a, b, c); g.t(b, e, c); }
  head.add(mesh(g.done(), 0.42, {metalness: 0.5})); const band = new THREE.Mesh(new THREE.TorusGeometry(0.0812, 0.0055, 12, 72), steel); band.rotation.x = Math.PI / 2; band.position.y = 0.0; head.add(band); return G; }
const MICG = micGroup(); MICG.position.copy(MIC);

// ---- 구름: 뭉게 덩어리를 한 몸으로. 번개가 치면 속에서 밝아진다 ----
const CLOUDG = (() => { // 뭉게 덩어리들을 부드럽게 이은 한 겹(등위면). 표면 결은 3차원 잡음
  const h3 = (x, y, z) => hash(x + z * 157, y - z * 311), n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), L = (a, b, q) => a + (b - a) * q, f = c => L(L(h3(i, j, c), h3(i + 1, j, c), u), L(h3(i, j + 1, c), h3(i + 1, j + 1, c), u), v); return L(f(k), f(k + 1), w); };
  const B = []; for (let i = 0; i < 46; i++) { const a = hash(i, 21) * 6.283, q = Math.sqrt(hash(i, 22)), e = 1 - q * q * 0.9, up = hash(i, 23); B.push([2.15 * q * Math.cos(a), 4.74 + up * 0.95 * e, -0.35 + 1.1 * q * Math.sin(a), lerp(0.42, 0.72, hash(i, 24)) * (0.58 + 0.5 * e) * (1 - 0.2 * up)]); } const nb = B.length; for (let i = 0; i < 150; i++) { const [x, y, z, r] = B[Math.floor(hash(i, 41) * nb)], a = hash(i, 42) * 6.283, u = lerp(-0.2, 1, hash(i, 43)), c = Math.sqrt(1 - u * u); B.push([x + r * 0.62 * c * Math.cos(a), y + r * 0.62 * u, z + r * 0.62 * c * Math.sin(a), r * lerp(0.34, 0.6, hash(i, 44))]); }
  const h = 0.042, O = [-2.85, 4.18, -1.95], N = [136, 52, 78], F = new Float32Array(N[0] * N[1] * N[2]), at = (i, j, k) => (k * N[1] + j) * N[0] + i; for (const [bx, by, bz, r] of B) { const R = r * 1.0, lo = [bx, by, bz].map((c, q) => Math.max(0, Math.floor((c - R - O[q]) / h))), hi = [bx, by, bz].map((c, q) => Math.min(N[q] - 1, Math.ceil((c + R - O[q]) / h))); for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) { const d2 = ((O[0] + i * h - bx) ** 2 + (O[1] + j * h - by) ** 2 + (O[2] + k * h - bz) ** 2) / (R * R); if (d2 < 1) { const q = at(i, j, k), v = (1 - d2) ** 2; F[q] = Math.max(F[q], v) + 0.18 * Math.min(F[q], v); } } }
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) { const q = at(i, j, k); if (F[q] <= 0) { F[q] = -0.25; continue; } const x = O[0] + i * h, y = O[1] + j * h, z = O[2] + k * h, b1 = Math.abs(2 * n3(x * 3.1, y * 3.1, z * 3.1) - 1), b2 = Math.abs(2 * n3(x * 7.3 + 9, y * 7.3, z * 7.3) - 1), b3 = Math.abs(2 * n3(x * 14 + 3, y * 14, z * 14) - 1); F[q] += -0.21 + 0.20 * (b1 - 0.35) + 0.11 * (b2 - 0.35) + 0.05 * (b3 - 0.35) - 1.6 * smooth((4.52 + 0.06 * n3(x * 2, 1, z * 2) - y) / 0.22); }
  const g = new Geo(), lo = lin('#31343D'), hi = lin('#8D929D'), nor = [], E = new Map(), val = (i, j, k) => F[at(Math.max(0, Math.min(N[0] - 1, i)), Math.max(0, Math.min(N[1] - 1, j)), Math.max(0, Math.min(N[2] - 1, k)))]; const vert = (a, b) => { const key = a < b ? a * 1e7 + b : b * 1e7 + a; let v = E.get(key); if (v !== undefined) return v; const fa = F[a], fb = F[b], u = fa / (fa - fb), C = q => [q % N[0], Math.floor(q / N[0]) % N[1], Math.floor(q / (N[0] * N[1]))], A = C(a), D = C(b), p = A.map((c, i) => c + (D[i] - c) * u), y = O[1] + p[1] * h; const [I, J, K] = u < 0.5 ? A : D; let gx = 0, gy = 0, gz = 0; for (const s of [1, 2]) { gx += (val(I - s, J, K) - val(I + s, J, K)) / s; gy += (val(I, J - s, K) - val(I, J + s, K)) / s; gz += (val(I, J, K - s) - val(I, J, K + s)) / s; } const l = Math.hypot(gx, gy, gz) || 1; nor.push(gx / l, gy / l, gz / l); v = g.v(O[0] + p[0] * h, y, O[2] + p[2] * h, mixc(lo, hi, smooth((y - 4.35) / 1.15) * 0.85 + 0.15 * Math.max(0, gy / l))); E.set(key, v); return v; };
  const TET = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]], CO = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]; for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { const q = CO.map(c => at(i + c[0], j + c[1], k + c[2])); let s = 0; for (const v of q) if (F[v] > 0) s++; if (!s || s === 8) continue; for (const T of TET) { const P = T.map(v => q[v]), inn = P.filter(v => F[v] > 0), out = P.filter(v => F[v] <= 0); if (!inn.length || !out.length) continue; if (inn.length === 1) g.t(vert(inn[0], out[0]), vert(inn[0], out[1]), vert(inn[0], out[2])); else if (inn.length === 3) g.t(vert(out[0], inn[0]), vert(out[0], inn[1]), vert(out[0], inn[2])); else { const a = vert(inn[0], out[0]), b = vert(inn[0], out[1]), c = vert(inn[1], out[0]), d = vert(inn[1], out[1]); g.t(a, b, c); g.t(b, d, c); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setIndex(g.i); G.computeBoundingSphere(); return G; })();
const GROUND = mesh(LANDG, 0.92), CLOUD = mesh(CLOUDG, 0.97, {side: THREE.DoubleSide}), TREE = mesh(TREEG, 0.9), GRASS = mesh(GRASSG, 0.95, {side: THREE.DoubleSide}), HOUSEM = mesh(HOUSEG, 0.8);
const DIO = group(); DIO.add(GROUND, TREE, GRASS, HOUSEM, WIN, ...WBAR, MICG); const CLG = group(); CLG.add(CLOUD);
// 번개 빛: 정점 색에 빛을 더한다
const LIT = [[GROUND, 1.0], [TREE, 1.1], [GRASS, 1.0], [HOUSEM, 1.0], [CLOUD, 1.0]].map(([m, k]) => { const a = m.geometry.attributes, n = a.position.count, b = a.color.array.slice(), L = new Float32Array(n), v = vec(0); for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i); let d; if (m === CLOUD) { d = Math.hypot(v.x - BTOP.x, (v.y - 4.35) * 1.1, v.z - BTOP.z); L[i] = k * 5.5 / (1 + (d / 0.55) ** 2); } else { const y = clamp(v.y, 0, 4); d = Math.hypot(v.x - STRIKE.x, v.z - STRIKE.z) + 0.25; L[i] = k * 1.5 / (1 + (d / 0.9) ** 2); } } return {c: a.color.array, b, L, f: -1}; });
const FL = [0.72, 0.84, 1.0];
/** 모형을 놓는다. flash = 번개 빛 0..1, cloud = 구름 보임, win = 창문 불빛 */
export function diorama({flash = 0, cloud = true, win = 0.8, lift = 0} = {}) { use(DIO); if (cloud) { use(CLG); CLOUD.position.y = lift; } WIN.material.opacity = win; WIN.visible = win > 0.01; for (const q of LIT) { if (Math.abs(q.f - flash) < 1e-3) continue; q.f = flash; for (let i = 0; i < q.L.length; i++) for (let k = 0; k < 3; k++) q.c[i * 3 + k] = q.b[i * 3 + k] * (1 + 1.6 * flash * q.L[i] * FL[k]) + 0.012 * flash * q.L[i] * FL[k]; } }

// ---- 번개: 가운데 줄기(소리를 내는 줄) + 가지 ----
function jag(a, b, amp, seed, lev = 6) { let P = [a.clone(), b.clone()]; for (let l = 0; l < lev; l++) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const m = P[i - 1].clone().lerp(P[i], 0.42 + 0.16 * hash(i + l * 97, seed)), k = amp * Math.pow(0.56, l); m.x += (hash(i * 3 + l * 131, seed + 1) - 0.5) * k; m.z += (hash(i * 5 + l * 151, seed + 2) - 0.5) * k * 0.8; m.y += (hash(i * 7 + l * 171, seed + 3) - 0.5) * k * 0.22; Q.push(m, P[i]); } P = Q; } return P; }
export const BOLT = jag(BTOP, STRIKE, 1.25, 77);
const BRANCH = [[0.16, 0.9, -1.0, 0.55, 5], [0.30, -1.05, -0.9, 0.45, 6], [0.42, 0.95, -0.95, 0.4, 7], [0.55, -0.62, -0.7, 0.3, 8], [0.68, 0.5, -0.55, 0.25, 9], [0.24, 0.45, -0.45, 0.25, 12]].map(([u, dx, dy, am, sd]) => { const a = BOLT[Math.round(u * (BOLT.length - 1))]; return jag(a, a.clone().add(vec(dx, dy, 0.3 * (hash(sd, 3) - 0.5))), am, sd, 5); });
/** 번개. a = 밝기, br = 가지 밝기, P = 줄기 점들(펴지는 동안 바뀜), w = 굵기 배수 */
export function bolt(a, br = a, P = BOLT, w = 1, color = '#BFDCFF') { if (a > 0.01) { const S = P.filter((_, i) => i % 5 === 0 || i === P.length - 1); glowraw(S, 30 * w, '#4C8FE0', 0.10 * a); glowraw(S, 13 * w, '#7FB6F5', 0.26 * a); glowraw(P, 5.5 * w, color, 0.95 * a); glowraw(P, 2.4 * w, '#FFFFFF', 1.1 * a); } if (br > 0.01) for (const Q of BRANCH) { const al = u => br * (1 - 0.8 * u); glowline(Q, 6.5 * w, '#7FB6F5', u => 0.35 * al(u)); glowline(Q, 2.6 * w, '#E4F0FF', u => 0.8 * al(u)); } }
/** 줄기를 길이로 고르게 나눈 점 n 개 */
export function along(P, n) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); const T = L.at(-1), out = []; let j = 1; for (let k = 0; k < n; k++) { const s = T * (k + 0.5) / n; while (L[j] < s) j++; out.push(P[j - 1].clone().lerp(P[j], (s - L[j - 1]) / (L[j] - L[j - 1]))); } return out; }

// ---- 풍선: 고무 주머니 + 매듭 + 실 + 말뚝. 터지면 조각이 흩어진다 ----
const BSH = ph => [Math.pow(Math.sin(ph), 0.94) * (1 - 0.10 * Math.cos(ph) * -1 * (Math.cos(ph) < 0 ? 1.3 : 0)), Math.cos(ph) * (Math.cos(ph) < 0 ? 1.22 : 1.0)];
const BALG = (() => { const g = new Geo(), nu = 96, nv = 72, A = lin('#C9584E'), B = lin('#8E322D'); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const ph = Math.PI * j / nv, th = 2 * Math.PI * i / nu, [r, y] = BSH(ph); g.v(r * Math.cos(th), y, r * Math.sin(th), mixc(A, B, smooth((-y - 0.55) / 0.7))); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1; g.t(a, b, c); g.t(b, e, c); } g.add(lathe([[0, 0.03], [0.05, 0.02], [0.055, -0.01], [0.035, -0.035], [0.075, -0.085], [0.078, -0.095], [0, -0.07]], 24), M4(vec(0, -1.235, 0)), B); return g.done(); })();
const BAL = mesh(BALG, 0.30), BALGR = group(); BAL.material.side = THREE.DoubleSide; BALGR.add(BAL); const PEGM = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.16, 14), mat('#8B6B49')); PEGM.position.set(PEG.x, 0.045, PEG.z); const PEGR = group(); PEGR.add(PEGM);
const SHARD = (() => { const ico = new THREE.IcosahedronGeometry(1, 1), p = ico.attributes.position, L = []; for (let f = 0; f < p.count; f += 3) { const a = vec().fromBufferAttribute(p, f), b = vec().fromBufferAttribute(p, f + 1), c = vec().fromBufferAttribute(p, f + 2), g = new Geo(), n = 7, id = []; const C = a.clone().add(b).add(c).divideScalar(3); for (let i = 0; i <= n; i++) { id.push([]); for (let j = 0; j <= n - i; j++) { const v = a.clone().multiplyScalar(i / n).addScaledVector(b, j / n).addScaledVector(c, 1 - (i + j) / n).normalize(), e = Math.min(i, j, n - i - j) === 0 ? 1 + 0.10 * (hash(i * 9 + j, f) - 0.5) : 1; v.sub(C).multiplyScalar(e); id[i].push(g.v(v.x, v.y * 1.06, v.z, lin('#C9584E'))); } } for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { g.t(id[i][j], id[i + 1][j], id[i][j + 1]); if (j < n - i - 1) g.t(id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]); } const m = mesh(g.done(), 0.4, {side: THREE.DoubleSide}); m.userData.c = C; L.push(m); } return L; })();
const SHG = group(); SHG.add(...SHARD);
/** pop < 0: 온전한 풍선(살짝 흔들림), pop ≥ 0: 터진 뒤 지난 시간(느리게) */
export function balloon(t, pop, a = 1) { use(PEGR); const sw = 0.03 * Math.sin(t * 1.3), c = BALLOON.clone().add(vec(sw, 0, 0)); if (pop < 0) { use(BALGR); BAL.position.copy(c); BAL.scale.setScalar(BR); BAL.rotation.z = -sw * 1.2; const L = []; for (let i = 0; i <= 200; i++) { const u = i / 200; L.push(c.clone().add(vec(0, -1.31 * BR, 0)).lerp(vec(PEG.x, 0.11, PEG.z), u).add(vec(0.018 * Math.sin(u * 5 + t) * Math.sin(Math.PI * u), 0, 0))); } const m = OPEN.next(); sweep(m, L, 0.0042); set(m, '#CFC7B8', {rough: 0.9}); return; }
  if (pop > 1.25) return; use(SHG); SHARD.forEach((m, i) => { const q = m.userData.c, sp = 0.9 + 1.5 * hash(i, 51), d = (1 - Math.exp(-pop * 3.2)) / 3.2 * sp * 1.9, k = BR * (1 - 0.50 * smooth(pop / 0.22)) * (1 - smooth((pop - 0.85) / 0.4)); m.visible = k > 0.005; m.position.copy(c).addScaledVector(q, BR + d).add(vec(0.2 * (hash(i, 52) - 0.5) * pop, -0.55 * pop * pop, 0.2 * (hash(i, 53) - 0.5) * pop)); m.scale.setScalar(Math.max(k, 0.001)); const w = 9 * (1 - Math.exp(-pop * 1.6)); m.rotation.set(w * (hash(i, 54) - 0.5), w * (hash(i, 55) - 0.5), w * (hash(i, 56) - 0.5)); }); }

// ===================================================================================================================
// 줄과 단면
// ===================================================================================================================
/** 반지름마다 색이 다른 원판(물결의 단면). f(k, r) → 선형 RGB(더해지는 빛) , h(r) = 높낮이 */
class Disc { constructor(nr = 220, nt = 120) { this.nr = nr; this.nt = nt; const g = new THREE.BufferGeometry(), N = (nr + 1) * nt; this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); const nor = new Float32Array(N * 3), idx = []; for (let i = 1; i < nor.length; i += 3) nor[i] = 1; for (let r = 0; r < nr; r++) for (let k = 0; k < nt; k++) { const a = r * nt + k, b = r * nt + (k + 1) % nt, c = a + nt, e = b + nt; idx.push(a, c, b, b, c, e); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 3); const m = glowMat('#ffffff', 1); m.vertexColors = true; this.m = new THREE.Mesh(g, m); }
  set(R, f, h = null, sq = 0) { const {nr, nt, pos, col} = this; for (let r = 0; r <= nr; r++) { const q = R * r / nr, c = f(Math.min(1, r / nr), q), y = h ? h(q) : 0; for (let k = 0; k < nt; k++) { const a = k / nt * 2 * Math.PI, o = (r * nt + k) * 3; pos[o] = q * Math.cos(a); pos[o + 1] = y; pos[o + 2] = q * Math.sin(a); if (sq && (Math.abs(pos[o]) > sq || Math.abs(pos[o + 2]) > sq)) { pos[o] = clamp(pos[o], -sq, sq); pos[o + 2] = clamp(pos[o + 2], -sq, sq); } col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2]; } } this.m.geometry.boundingSphere.radius = R; } }
const DISKS = pool(12, () => { const d = new Disc(); d.m.userData.d = d; return d.m; });
export function disc(p, R, f, o = {}) { const m = DISKS.next(); if (!m) return; m.userData.d.set(R, f, o.h, o.sq); m.position.copy(p); m.material.opacity = o.a ?? 1; if (o.q) m.quaternion.copy(o.q); else m.quaternion.identity(); m.userData.sortBias = o.bias ?? 0; return m; }
/** 유리판: 얇은 판 + 가장자리 + 눈금 */
export function pane(p, s, a = 1, o = {}) { if (a < 0.02) return; box(p, [2 * s, 0.012, 2 * s], o.c ?? '#6E8AA3', {a: 0.16 * a, rough: 0.25, bias: 0.3}); const C = [[-s, -s], [s, -s], [s, s], [-s, s], [-s, -s]].map(([x, z]) => vec(p.x + x, p.y + 0.008, p.z + z)); for (let i = 0; i < 4; i++) polyline([C[i], C[i + 1]], 3, '#9FB6C8', 0.75 * a); const n = o.n ?? 8; for (let i = 1; i < n; i++) { const u = -s + 2 * s * i / n; polyline([vec(p.x + u, p.y + 0.008, p.z - s), vec(p.x + u, p.y + 0.008, p.z + s)], 1.6, '#7F97AA', 0.20 * a); polyline([vec(p.x - s, p.y + 0.008, p.z + u), vec(p.x + s, p.y + 0.008, p.z + u)], 1.6, '#7F97AA', 0.20 * a); } }
/** 상자 모서리(4차원 단면 하나를 나타내는 비유) */
export function frame3(p, s, a, color = '#9FB6C8', w = 2.6) { if (a < 0.02) return; const V = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push(vec(p.x + x * s, p.y + y * s, p.z + z * s)); for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) polyline([V[i], V[i | b]], w, color, a); }
/** 빛나는 줄(소리를 내는 곧은 줄) */
export function wire(a, b, al = 1, w = 1, color = '#FFE9CF') { if (al < 0.01) return; const P = [a, b]; glowraw(P, 22 * w, '#8FB9E8', 0.07 * al); glowraw(P, 8 * w, '#C9DDF5', 0.30 * al); glowraw(P, 3.2 * w, color, 1.0 * al); }
/** 소리 알갱이: 자취 a → b, 머리는 b */
export function bead(a, b, col, al = 1, w = 1) { if (al < 0.01) return; const L = []; for (let i = 0; i <= 12; i++) L.push(a.clone().lerp(b, i / 12)); glowline(L, 5 * w, col, u => 0.55 * al * u * u); dot(b, 0.085 * w, col, 0.9 * al); dot(b, 0.035 * w, '#FFFFFF', 0.9 * al); }
export const facing = () => cam.quaternion.clone();
export {glowraw};
