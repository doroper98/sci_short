// 127 초끈이론 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다'). 카메라·색·선 도구와 지구·사과는 123 시공간 world3d.mjs 에서 옮겨 왔다.
// 이 편의 물체: 떨리는 끈, 기타 앞판, 끈이 만나는 면, 말린 여섯 차원의 단면, 머리카락, 은하, 원자 구름, 가속기 터널, 검출기. 글·계기·자막만 2D(scenes.mjs).
// 빛나는 것(glowMat → HDR 빛 지도): 끈의 떨림(에너지), 별빛, 전자 구름, 충돌에서 나온 입자의 자취. 나머지는 무광.
import {createRequire} from 'node:module'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas, loadImage} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');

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

// ---- 지구 ----
const EMAP = await (async () => { const im = await loadImage(path.join(here, 'earth.jpg')), c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); return {w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data}; })();
function sphereGeo(nu, nv, color) { const g = new THREE.SphereGeometry(1, nu, nv), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(color(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const eColor = (x, y, z) => { const lat = Math.asin(clamp(y, -1, 1)), lon = Math.atan2(x, z), u = (lon / (2 * Math.PI) + 0.5) * EMAP.w, v = (0.5 - lat / Math.PI) * EMAP.h, i = ((Math.floor(v) < EMAP.h ? Math.floor(v) : EMAP.h - 1) * EMAP.w + (Math.floor(u) % EMAP.w)) * 4; return [EMAP.d[i], EMAP.d[i + 1], EMAP.d[i + 2]].map(q => s2l(q / 255) * 0.92); };
let EG = null; const EARTH = pool(2, () => new THREE.Mesh(EG ??= sphereGeo(560, 300, eColor), mat('#ffffff', {roughness: 0.85, vertexColors: true})));
/** 지구: 중심 p, 반지름 r, lon = 앞에 보이는 경도(도), tilt */
export function earth(p = vec(0, 0, 0), r = 1, lon = 127, tilt = 18) { const m = EARTH.next(); m.position.copy(p); m.scale.setScalar(r); m.rotation.set(tilt * D2R, -lon * D2R, 0, 'XYZ'); return m; }

// ---- 사과 ----
const AP = (() => { // 회전체 + 다섯 골, 위아래 꼭지가 패임. 빛깔은 붉은 바탕에 노란 줄무늬
  const nu = 120, nv = 70, pos = [], col = [], idx = [], rd = lin('#A81F1C'), dk = lin('#7E1218'), yl = lin('#D99A3E'), gr = lin('#8E8A3A');
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const ph = Math.PI * j / nv, th = 2 * Math.PI * i / nu; // ph 0 = 꼭지
    const R = 1.0 * (1 - 0.0 * Math.cos(ph)) * Math.pow(Math.sin(ph), 0.82) * (1 + 0.10 * Math.cos(ph)), lobe = 1 + 0.035 * Math.cos(5 * th) * Math.pow(Math.max(0, -Math.cos(ph)), 1.2) + 0.018 * Math.cos(5 * th + 0.6) * Math.max(0, Math.cos(ph));
    let y = 0.90 * Math.cos(ph) - 0.42 * Math.exp(-((ph / 0.34) ** 2)) + 0.24 * Math.exp(-(((Math.PI - ph) / 0.30) ** 2)); pos.push(R * lobe * Math.cos(th), y, R * lobe * Math.sin(th));
    const st = 0.5 + 0.5 * Math.sin(th * 23 + 3 * Math.sin(th * 5) + ph * 1.5), top = Math.exp(-((ph / 0.62) ** 2)), side = 0.5 + 0.5 * Math.cos(th - 0.9); let c = rd.map((v, k) => lerp(v, dk[k], 0.35 * side + 0.15 * st)); c = c.map((v, k) => lerp(v, yl[k], clamp(0.30 * st * (0.35 + 0.65 * Math.exp(-(((ph - 1.0) / 0.7) ** 2))) * (1 - side) + 0.5 * top * (0.6 + 0.4 * st)))); c = c.map((v, k) => lerp(v, gr[k], 0.75 * Math.exp(-((ph / 0.24) ** 2)))); col.push(...c); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const STEM = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec(0, 0.42, 0), vec(0.02, 0.72, 0), vec(0.10, 1.02, 0.02), vec(0.22, 1.24, 0.04)]), 24, 0.045, 10), STEMTOP = new THREE.SphereGeometry(0.062, 14, 10);
const LEAF = (() => { const n = 24, m = 8, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m * 2 - 1, w = 0.24 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.9); pos.push(0.1 + 0.78 * u, 0.98 + 0.36 * u - 0.30 * u * u + 0.10 * v * v * (0.4 + u) * 0.6, v * w + 0.02); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const APPLES = pool(6, () => { const G = new THREE.Group(); G.add(new THREE.Mesh(AP, mat('#ffffff', {roughness: 0.5, vertexColors: true, side: THREE.DoubleSide})), new THREE.Mesh(STEM, mat('#5A3E28', {roughness: 0.8})), new THREE.Mesh(LEAF, mat('#4E7A33', {roughness: 0.6, side: THREE.DoubleSide}))); const e = new THREE.Mesh(STEMTOP, mat('#6B4A30', {roughness: 0.8})); e.position.set(0.22, 1.24, 0.04); G.add(e); return G; });
/** 사과: 중심 p, 반지름 r, 회전(도), 위쪽 방향 up */
export function apple(p, r, spin = 0, up = null) { const g = APPLES.next(); if (!g) return; g.position.copy(p); g.scale.setScalar(r); g.quaternion.setFromUnitVectors(vec(0, 1, 0), up ? up.clone().normalize() : vec(0, 1, 0)); g.rotateY(spin * D2R); return g; }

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
export function halo(p, R, w, color, a) { const P = []; for (let i = 0; i <= 64; i++) { const q = i / 64 * 2 * Math.PI; P.push(p.clone().addScaledVector(RIGHT, Math.cos(q) * R).addScaledVector(UP, Math.sin(q) * R)); } polyline(P, w, color, a); }
/** 화면을 보는 빛나는 점 무리(은하의 별, 알갱이) */
class Dots { constructor(n) { this.n = n; this.k = 0; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 12); const nor = new Float32Array(n * 12); for (let i = 2; i < nor.length; i += 3) nor[i] = 1; this.idx = new Uint32Array(n * 6); for (let i = 0; i < n; i++) this.idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
  g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.boundingSphere = new THREE.Sphere(vec(0, 0, 0), 0.01); const m = glowMat('#ffffff', 1); m.vertexColors = true; this.g = g; this.G = group(); this.G.add(new THREE.Mesh(g, m)); RIB.push(this); }
  put(x, y, z, s, r, g, b) { if (this.k >= this.n) return; use(this.G); const o = this.k++ * 12, p = this.pos, c = this.col; let i = 0; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p[o + i] = x + (RIGHT.x * u + UP.x * v) * s; p[o + i + 1] = y + (RIGHT.y * u + UP.y * v) * s; p[o + i + 2] = z + (RIGHT.z * u + UP.z * v) * s; c[o + i] = r; c[o + i + 1] = g; c[o + i + 2] = b; i += 3; } }
  end() { this.g.setIndex(new THREE.BufferAttribute(this.idx.subarray(0, this.k * 6), 1)); } }
const DOTS = new Dots(120000);

// ---- 끈: 닫힌 곡선을 따라 두른 관 + 밝은 심 ----
export const STR = {warm: '#FF8A3A', warmEm: '#C2410A', core: '#FFE3C8', cool: '#5BA8F0', coolEm: '#1B5FB0', coolCore: '#D5EBFF'};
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
export function loopPts(c, R, modes, t, q = null, n = NS) { const P = []; for (let i = 0; i <= n; i++) { const th = (i % n) / n * 2 * Math.PI; let r = 1, z = 0, dt = 0; for (const [k, ar, az, w, ph = 0, sp = 0] of modes) { const s = Math.cos(w * t + ph); r += ar * Math.cos(k * (th - sp * t)) * s; dt -= ar * 0.35 * Math.sin(k * (th - sp * t)) * s; z += az * Math.sin(k * (th - sp * t) + ph) * Math.cos(w * t + ph + 0.9); }
  const v = vec(Math.cos(th + dt) * r * R, Math.sin(th + dt) * r * R, z * R); if (q) v.applyQuaternion(q); P.push(v.add(c)); } return P; }
/** 끈 하나. o: {cool: 0..1, a, core, small} */
export function string(P, r, o = {}) { const a = o.a ?? 1; if (a < 0.02) return; const m = (P.length - 1 === NS ? TUBES : P.length - 1 === 110 ? SMALL : OPEN).next(); if (!m) return; sweep(m, P, r); const k = o.cool ?? 0, C = new THREE.Color(STR.warm).lerp(new THREE.Color(STR.cool), k), E = new THREE.Color(STR.warmEm).lerp(new THREE.Color(STR.coolEm), k); if (o.grey) { const g = new THREE.Color('#77736C'); C.lerp(g, o.grey); E.multiplyScalar(1 - o.grey); }
  m.material.color.copy(C); m.material.emissive = E; m.material.emissiveIntensity = 0.55 * (o.em ?? 1); m.material.opacity = a; m.material.transparent = a < 0.999; m.material.roughness = 0.38; m.userData.sortBias = 0;
  const g = (o.core ?? 1) * a * (1 - (o.grey ?? 0)); if (g > 0.02) { const col = k > 0.5 ? STR.coolCore : STR.core, h = k > 0.5 ? STR.cool : STR.warm; const nn = P.length - 1, shut = P[0].distanceTo(P[nn]) < 1e-6; const Q = P.map((p, i) => { const d = cam.position.clone().sub(p).normalize(), T = P[shut ? (i + 1) % nn : Math.min(nn, i + 1)].clone().sub(P[shut ? (i - 1 + nn) % nn : Math.max(0, i - 1)]).normalize(), c = d.dot(T); if (c * c < 0.985) d.addScaledVector(T, -c).normalize(); return p.clone().addScaledVector(d, (typeof r === 'function' ? r(0.5) : r) * 1.05); }); let dm = 0; for (let i = 0; i < P.length; i += 13) dm += (P[i].x - cam.position.x) * FWD.x + (P[i].y - cam.position.y) * FWD.y + (P[i].z - cam.position.z) * FWD.z; dm = Math.max(1, dm / Math.ceil(P.length / 13)); const px = (typeof r === 'function' ? r(0.5) : r) * 2 / (PXK * dm); glowraw(Q, px * 0.26, col, 0.85 * g); glowraw(Q, px * 0.7, h, 0.35 * g); } }
function glowraw(P, w, color, a) { const c = glowInk(color, a); for (let i = 1; i < P.length; i++) glowLines.seg(P[i - 1].x, P[i - 1].y, P[i - 1].z, P[i].x, P[i].y, P[i].z, w, c, c); }
export const quat = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * D2R, ry * D2R, rz * D2R));
/** 굵기 있는 선(관) */
export function pipe(P, r, c, o = {}) { const m = OPEN.next(); if (!m) return; const C = []; const crv = new THREE.CatmullRomCurve3(P, false, 'centripetal'); for (let i = 0; i <= 200; i++) C.push(crv.getPoint(i / 200)); sweep(m, C, r); set(m, c, o); return C; }

// ---- 기타: 앞판(가문비나무 결), 울림구멍, 장식 고리, 여섯 줄 ----
export const GTR = {hole: 1.9, y: [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25], r: [0.062, 0.052, 0.043, 0.034, 0.023, 0.018], z: 0.42, L: 14};
const WOOD = (() => { const nx = 260, ny = 700, sx = 15, sy = 11, pos = [], col = [], nor = [], idx = [], a = lin('#B98A55'), b = lin('#7A4F2A'); const id = new Int32Array((nx + 1) * (ny + 1)).fill(-1); let k = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * 2 * sx, y = (j / ny - 0.5) * 2 * sy; pos.push(x, y, 0); nor.push(0, 0, 1); const w = y + 0.05 * noise(x * 0.16, y * 0.5), ln = w / 0.155 + 0.9 * noise(3, w * 1.3), f = ln - Math.floor(ln), g = Math.pow(f, 5) * (0.5 + 0.5 * hash(Math.floor(ln), 4)), h = g * 0.62 + 0.20 * fbm(x * 0.22, y * 9) + 0.10 * fbm(x * 0.12 + 4, y * 0.35); col.push(...a.map((v, q) => lerp(v, b[q], clamp(h)))); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = ((i + 0.5) / nx - 0.5) * 2 * sx, y = ((j + 0.5) / ny - 0.5) * 2 * sy; if (Math.hypot(x, y) < GTR.hole + 0.03) continue; const p = j * (nx + 1) + i, q = p + nx + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; })();
const annulus = (r0, r1, z, f) => { const n = 220, m = 6, pos = [], col = [], nor = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI, r = lerp(r0, r1, j / m); pos.push(Math.cos(t) * r, Math.sin(t) * r, z); nor.push(0, 0, 1); col.push(...f(t, j / m, i)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; };
const GUITAR = pool(1, () => { const G = new THREE.Group(), vc = o => mat('#ffffff', {vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, ...o}); G.add(new THREE.Mesh(WOOD, vc()));
  const dk = lin('#1A1210'), iv = lin('#D9CBAA'), rd = lin('#7A2E1C'); G.add(new THREE.Mesh(annulus(GTR.hole - 0.14, GTR.hole + 0.16, 0.010, () => dk), vc())); G.add(new THREE.Mesh(annulus(2.18, 2.24, 0.012, () => iv), vc())); G.add(new THREE.Mesh(annulus(2.24, 2.52, 0.012, (t, v, i) => ((Math.floor(i / 2) + Math.floor(v * 6)) % 3 === 0 ? iv : (Math.floor(i / 2) + Math.floor(v * 6)) % 3 === 1 ? rd : dk)), vc())); G.add(new THREE.Mesh(annulus(2.52, 2.58, 0.012, () => iv), vc()));
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(GTR.hole + 0.02, GTR.hole + 0.02, 0.16, 120, 1, true), mat('#8A5A2C', {roughness: 0.7, side: THREE.DoubleSide})); wall.rotation.x = Math.PI / 2; wall.position.z = -0.08; G.add(wall); const back = new THREE.Mesh(new THREE.CircleGeometry(4.5, 60), mat('#2A170C', {roughness: 0.95})); back.position.z = -2.6; G.add(back); return G; });
/** 기타 앞판. amp(k, u) = k번째 줄의 자리 u(0~1)에서 앞뒤·위아래로 벗어난 양 */
export function guitar(o, amp) { const g = GUITAR.next(); g.position.set(...(o.p ?? [0, 0, 0])); g.scale.setScalar(o.s ?? 1); const B = vec(...(o.p ?? [0, 0, 0])), s = o.s ?? 1;
  GTR.y.forEach((y, k) => { const m = OPEN.next(), C = [], wound = k < 4; for (let i = 0; i <= 200; i++) { const u = i / 200, d = amp ? amp(k, u) : 0; C.push(vec(lerp(-GTR.L, GTR.L, u), y + d, GTR.z + d * 0.25).multiplyScalar(s).add(B)); } sweep(m, C, GTR.r[k] * s); set(m, wound ? '#C08A4A' : '#D8D8DA', {rough: 0.28, metal: 0.85}); }); }

// ---- 칼라비–야우 단면(페르마 n차식 z1^n + z2^n = 1 의 3차원 그림자) ----
const cpow = (re, im, p) => { const r = Math.hypot(re, im); if (r < 1e-12) return [0, 0]; const a = Math.atan2(im, re) * p, q = Math.pow(r, p); return [q * Math.cos(a), q * Math.sin(a)]; };
export function cyGeo(n = 5, alpha = 0.8, yr = 1.0, res = 18, hue = 0) { const pos = [], col = [], idx = [], ca = Math.cos(alpha), sa = Math.sin(alpha), A = lin('#D8763A'), B = lin('#3E78B8'), Cc = lin('#E8D8BC');
  for (let k1 = 0; k1 < n; k1++) for (let k2 = 0; k2 < n; k2++) { const base = pos.length / 3, e1 = 2 * Math.PI * k1 / n, e2 = 2 * Math.PI * k2 / n;
    for (let j = 0; j <= res; j++) for (let i = 0; i <= res; i++) { const x = i / res * Math.PI / 2, y = (j / res * 2 - 1) * yr, c = [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)], s = [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)]; let u = cpow(c[0], c[1], 2 / n), v = cpow(s[0], s[1], 2 / n);
      u = [u[0] * Math.cos(e1) - u[1] * Math.sin(e1), u[0] * Math.sin(e1) + u[1] * Math.cos(e1)]; v = [v[0] * Math.cos(e2) - v[1] * Math.sin(e2), v[0] * Math.sin(e2) + v[1] * Math.cos(e2)]; pos.push(u[0], v[0], ca * u[1] + sa * v[1]); const zz = ca * u[1] + sa * v[1], q = smooth(0.5 + 0.42 * zz + 0.26 * u[0] - 0.22 * v[0]), w = Math.abs(y) / yr; col.push(...A.map((a, m) => lerp(lerp(a, B[m], q), Cc[m], 0.30 * Math.pow(w, 4) + 0.10))); }
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) { const a = base + j * (res + 1) + i, b = a + res + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
const CYC = new Map(); const cyOf = (n, a, y, res) => { const k = [n, a.toFixed(3), y, res].join(); let g = CYC.get(k); if (!g) { if (CYC.size > 260) CYC.clear(); CYC.set(k, g = cyGeo(n, a, y, res)); } return g; };
const CYS = pool(700, () => new THREE.Mesh(BOXG, mat('#ffffff', {vertexColors: true, roughness: 0.5, side: THREE.DoubleSide})));
/** 말린 여섯 차원의 단면 하나 */
export function cy(p, s, o = {}) { const m = CYS.next(); if (!m) return; m.geometry = cyOf(o.n ?? 5, o.alpha ?? 0.8, o.y ?? 1, o.res ?? 18); m.position.copy(p); m.scale.setScalar(s); m.quaternion.copy(o.q ?? quat(0, 0, 0)); const d = o.dim ?? 1; m.material.color.setRGB(d, d, d); m.material.opacity = o.a ?? 1; m.material.transparent = (o.a ?? 1) < 0.999; return m; }

// ---- 만나는 자리: 끈 둘 → 끈 둘(매끈한 면). 높이 h 의 단면 = 카시니 곡선 ----
/** 높이 h(-1~1)에서 두 초점 사이 반거리 a, 고리 크기 b: 가운데에서는 하나로 합쳐진다. 가운데를 지나면 방향이 바뀐다 */
const NA = h => 1.55 * Math.pow(smooth((Math.abs(h) - 0.10) / 0.75), 1.15), NB = h => { const a = NA(h); return Math.sqrt(a * a * 0.62 + 0.62); };
const fld = (x, z, h) => { const a = NA(h), b = NB(h), X = h < 0 ? x : x, d1 = (X - a) ** 2 + z * z, d2 = (X + a) ** 2 + z * z; return Math.sqrt(d1 * d2) - (b * b) * 0.62; };
/** 등위면을 사면체로 나눠 만든 매끈한 면 */
function isoSurface(F, lo, hi, N) { const pos = [], idx = [], ec = new Map(), [nx, ny, nz] = N, st = [0, 1, 2].map(k => (hi[k] - lo[k]) / N[k]), V = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), id = (i, j, k) => (k * (ny + 1) + j) * (nx + 1) + i, P = (i, j, k) => [lo[0] + i * st[0], lo[1] + j * st[1], lo[2] + k * st[2]];
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V[id(i, j, k)] = F(...P(i, j, k));
  const C = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], T = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];
  const edge = (a, b, pa, pb) => { const key = a < b ? a * 1e8 + b : b * 1e8 + a; let e = ec.get(key); if (e === undefined) { const t = V[a] / (V[a] - V[b]); e = pos.length / 3; pos.push(...pa.map((v, q) => v + (pb[q] - v) * t)); ec.set(key, e); } return e; };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const I = C.map(c => id(i + c[0], j + c[1], k + c[2])); let s = 0; for (const q of I) if (V[q] < 0) s++; if (!s || s === 8) continue; const Q = C.map(c => P(i + c[0], j + c[1], k + c[2]));
    for (const t of T) { const inn = t.filter(q => V[I[q]] < 0), ot = t.filter(q => V[I[q]] >= 0); if (!inn.length || !ot.length) continue; const E = (a, b) => edge(I[a], I[b], Q[a], Q[b]); if (inn.length === 1) idx.push(...ot.map(b => E(inn[0], b))); else if (inn.length === 3) idx.push(...inn.map(a => E(a, ot[0]))); else { const a = E(inn[0], ot[0]), b = E(inn[0], ot[1]), c = E(inn[1], ot[1]), d = E(inn[1], ot[0]); idx.push(a, b, c, a, c, d); } } }
  const nor = new Float32Array(pos.length), e = 1e-3; for (let q = 0; q < pos.length; q += 3) { const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]]; let a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e); const l = Math.hypot(a, b, c) || 1; nor[q] = a / l; nor[q + 1] = b / l; nor[q + 2] = c / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g; }
export const HH = 2.7;
let NECK = null; const NECKS = pool(1, () => new THREE.Mesh(NECK ??= isoSurface((x, y, z) => fld(x, z, y / HH), [-3, -HH, -1.4], [3, HH, 1.4], [150, 130, 70]), mat('#44637D', {roughness: 0.4, side: THREE.DoubleSide})));
export function neck(p, s, o = {}) { const m = NECKS.next(); m.position.copy(p); m.scale.setScalar(s); m.quaternion.copy(o.q ?? quat(0, 0, 0)); return set(m, o.c ?? '#44637D', {rough: 0.36, a: o.a ?? 1}); }
/** 높이 h 의 단면 고리들(끈의 지금 모습): 떨어져 있으면 둘, 만나는 동안은 하나 */
export function neckRings(h, p, s, q) { const a = NA(h), b2 = NB(h) ** 2 * 0.62, out = [], w = v => { v.multiplyScalar(s); if (q) v.applyQuaternion(q); return v.add(p); }; const e4 = a ** 4, b4 = b2 * b2; if (a * a < b2) { const P = []; for (let i = 0; i <= NS; i++) { const t = (i % NS) / NS * 2 * Math.PI, c = Math.cos(2 * t), r = Math.sqrt(a * a * c + Math.sqrt(Math.max(0, b4 - e4 * Math.sin(2 * t) ** 2))); P.push(w(vec(r * Math.cos(t), h * HH, r * Math.sin(t)))); } out.push(P); }
  else { const tm = 0.5 * Math.asin(Math.min(1, b2 / (a * a))); for (const sg of [1, -1]) { const P = []; for (let i = 0; i <= NS; i++) { const u = (i % NS) / NS * 2 * Math.PI, t = tm * Math.sin(u), d = Math.sqrt(Math.max(0, b4 - e4 * Math.sin(2 * t) ** 2)), r = Math.sqrt(Math.max(0, a * a * Math.cos(2 * t) + (Math.cos(u) >= 0 ? 1 : -1) * d)); P.push(w(vec(sg * r * Math.cos(t), h * HH, r * Math.sin(t)))); } out.push(P); } } return out; }

// ---- 머리카락: 겹겹이 포갠 비늘(큐티클) ----
const HAIR = (() => { const nu = 300, nv = 1500, L = 7, pos = [], col = [], idx = [], a = lin('#7A5640'), b = lin('#452C1E'), e = lin('#B08A66'); const cs = [], sn = []; for (let i = 0; i <= nu; i++) { const th = (i % nu) / nu * 2 * Math.PI; cs.push(Math.cos(th)); sn.push(Math.sin(th)); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const c = cs[i], q = sn[i], y = (j / nv - 0.5) * 2 * L, wob = 0.62 * noise(c * 1.7 + 7, q * 1.7 + y * 0.22 + 9) + 0.10 * noise(c * 6 + 20, q * 6 + y * 0.5 + 20) + 0.03 * noise(c * 17 + 40, q * 17 + y * 2 + 40), s = (y + wob) / 0.21, k = Math.floor(s), f = s - k, r = 1 + 0.017 * Math.pow(f, 1.3) * (0.6 + 0.8 * noise(c * 5 + k * 0.37 + 9, q * 5 + 9)) + 0.004 * noise(c * 30 + 40, q * 30 + 40 + y * 2);
    pos.push(c * r, y, q * r); const n = 0.6 * noise(c * 14 + 30, q * 14 + 30 + y * 0.3) + 0.4 * noise(c * 5 + 9, y * 1.1 + 40), h = clamp(0.12 + 0.6 * n); col.push(...a.map((v, m) => lerp(lerp(v, b[m], h), e[m], 0.28 * Math.pow(f, 8)))); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i, q = p + nu + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const HAIRS = pool(2, () => new THREE.Mesh(HAIR, mat('#ffffff', {vertexColors: true, roughness: 0.42, side: THREE.DoubleSide})));
export function hair(p, s, o = {}) { const m = HAIRS.next(); m.position.copy(p); m.scale.setScalar(s); m.quaternion.copy(o.q ?? quat(0, 0, 0)); return m; }

// ---- 우리은하(막대나선, 설명용): 별빛 점 ----
const GAL = (() => { const S = []; let k = 1; const R = () => hash(k++, 77), G = () => (R() + R() + R() + R() - 2) * 0.86; const push = (x, y, z, s, c, a) => S.push([x, y, z, s, c[0] * a, c[1] * a, c[2] * a]); const Wm = lin('#FFC98A'), Cl = lin('#A9C8F5'), Pk = lin('#F08A8A'), Wh = lin('#FFE9CF');
  for (let i = 0; i < 9000; i++) { const r = 0.11 * Math.abs(G()) + 0.008, t = R() * 6.2832; push(r * Math.cos(t), G() * 0.055 * Math.exp(-r * 5), r * Math.sin(t), 0.004 + 0.004 * R(), Wm, 0.036); }
  for (let i = 0; i < 5000; i++) { const x = (R() * 2 - 1) * 0.25, z = G() * 0.075 * (1.15 - 3 * Math.abs(x)); push(x * 0.9 - z * 0.43, G() * 0.02, x * 0.43 + z * 0.9, 0.003 + 0.004 * R(), Wm, 0.028); }
  for (let i = 0; i < 44000; i++) { const arm = Math.floor(R() * 4), u = Math.pow(R(), 0.62), r = 0.21 + 0.79 * u, t0 = 0.45 + Math.log(r / 0.21) / Math.tan(13.5 * D2R) + arm * Math.PI / 2, cl = noise(r * 26 + arm * 9, arm * 5.3 + 2), w2 = noise(r * 7 + arm * 13, 40), wd = 0.030 + 0.045 * u + 0.035 * w2, t = t0 + G() * wd / r * 2.0, rr = r + G() * wd * 0.9, major = arm % 2 ? 0.62 : 1, f = major * (1 - 0.78 * u) * (0.30 + 1.25 * cl * cl); if (R() > 0.35 + 0.75 * f) continue;
    const q = R(), c = q < 0.03 ? Pk : q < 0.66 ? Cl : Wh; push(rr * Math.cos(t), G() * 0.010, rr * Math.sin(t), 0.0016 + 0.0030 * R() * R(), c, (0.30 + 1.6 * Math.pow(R(), 12)) * (0.42 + 1.0 * f)); }
  for (let i = 0; i < 16000; i++) { const r = 0.12 + 0.9 * Math.pow(R(), 0.75), t = R() * 6.2832; push(r * Math.cos(t), G() * 0.016, r * Math.sin(t), 0.002 + 0.0025 * R(), R() < 0.5 ? Wh : Cl, 0.16 * Math.exp(-r * 1.8)); } return S; })();
export function galaxy(p, s, q, a = 1) { const v = vec(0); for (const g of GAL) { v.set(g[0], g[1], g[2]).multiplyScalar(s).applyQuaternion(q).add(p); DOTS.put(v.x, v.y, v.z, g[3] * s, g[4] * a, g[5] * a, g[6] * a); } }
/** 원자: 전자가 있을 자리의 구름(가운데로 갈수록 짙음) */
const CLOUD = (() => { const S = []; let k = 5; const R = () => hash(k++, 311); while (S.length < 34000) { const r = -Math.log(R() * R() * R() + 1e-9) * 0.150; if (r > 1) continue; const c = 2 * R() - 1, t = 6.2832 * R(), s = Math.sqrt(1 - c * c); S.push([r * s * Math.cos(t), r * c, r * s * Math.sin(t), 0.0026 + 0.0030 * R()]); } return S; })();
export function atomCloud(p, s, a = 1, rot = 0) { const c = glowInk('#6FB2F5', 0.17 * a), C = Math.cos(rot), Sn = Math.sin(rot); for (const g of CLOUD) DOTS.put(p.x + (g[0] * C + g[2] * Sn) * s, p.y + g[1] * s, p.z + (g[2] * C - g[0] * Sn) * s, g[3] * Math.min(s, 2.9 + 0.04 * s), ...c); }
// 큰 빛점: 가운데가 밝고 가장자리로 스러지는 원판(카메라를 봄)
const DISC = (() => { const n = 40, pos = [0, 0, 0], nor = [0, 0, 1], col = [1, 1, 1], idx = [], K = [[0.12, 0.62], [0.28, 0.30], [0.5, 0.11], [0.75, 0.03], [1, 0]]; for (const [r, k] of K) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; pos.push(Math.cos(a) * r, Math.sin(a) * r, 0); nor.push(0, 0, 1); col.push(k, k, k); } for (let i = 0; i < n; i++) { idx.push(0, 1 + i, 1 + (i + 1) % n); for (let j = 0; j < K.length - 1; j++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; })();
const DISCS = pool(120, () => { const m = glowMat('#ffffff', 1); m.vertexColors = true; return new THREE.Mesh(DISC, m); });
export function dot(p, s, color, a) { if (a < 0.01) return; const m = DISCS.next(); if (!m) return; m.position.copy(p); m.scale.setScalar(s); m.quaternion.copy(cam.quaternion); m.material.color.setRGB(...glowInk(color, a)); }

// ---- 가속기 터널: 굽은 길을 따라 놓인 파란 전자석 통 ----
const TR = 60;   // 터널이 휘는 반지름(화면용)
export const onRing = (th, x, y) => vec(-TR + (TR + x) * Math.cos(th), y, -(TR + x) * Math.sin(th));
function lathePath(shape, th0, th1, n, colF, two = true) { const pos = [], col = [], idx = [], m = shape.length; for (let i = 0; i <= n; i++) { const th = lerp(th0, th1, i / n); shape.forEach(([x, y], j) => { const v = onRing(th, x, y); pos.push(v.x, v.y, v.z); col.push(...colF(j / (m - 1), th, x, y)); }); } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return new THREE.Mesh(g, mat('#ffffff', {vertexColors: true, roughness: 0.75, side: THREE.DoubleSide})); }
const circ = (cx, cy, r, n = 40, a0 = 0, a1 = 360) => Array.from({length: n + 1}, (_, i) => { const a = lerp(a0, a1, i / n) * D2R; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export const BEAM = {x: 0.55, y: -0.25};
const TUNNEL = pool(1, () => { const G = new THREE.Group(), N = 260, t0 = -0.09, t1 = 1.0, g1 = lin('#8C8A85'), g2 = lin('#5E5C59'), blue = lin('#2F62A8'), steel = lin('#B9BCC0'), add = (sh, f, o = {}) => { const m = lathePath(sh, o.t0 ?? t0, o.t1 ?? t1, o.n ?? N, f); if (o.rough !== undefined) m.material.roughness = o.rough; if (o.metal) m.material.metalness = o.metal; G.add(m); return m; };
  add(circ(0, 0.2, 2.35, 64, -48, 228), (u, th, x, y) => { const s = 0.75 + 0.25 * fbm(th * 90, u * 14 + 3), k = (th * TR / 2.2) % 1 < 0.03 ? 0.6 : 1; return g1.map((v, q) => lerp(g2[q], v, s) * 0.34 * k); });
  add([[-1.62, -1.52], [-0.2, -1.5], [1.62, -1.52]], (u, th) => g2.map(v => v * 0.26 * (0.65 + 0.55 * fbm(th * 60, u * 9))), {rough: 0.55});
  // 전자석 통: 15 m 짜리가 이어진 모습(이음매마다 은색 벨로스)
  const seg = 0.118; for (let i = -1; i < 8; i++) { const a = i * seg + 0.006, b = (i + 1) * seg - 0.010; add(circ(BEAM.x, BEAM.y, 0.62, 56), (u, th) => { const e = Math.min(th - a, b - th) * TR; return (e < 0.10 || Math.abs(e - 0.55) < 0.05 ? steel : blue).map(v => v * 0.9); }, {t0: a, t1: b, n: 46, rough: 0.42}); add(circ(BEAM.x, BEAM.y, 0.52, 40), (u, th) => steel.map(v => v * (0.55 + 0.45 * (Math.sin(th * TR * 70) > 0 ? 1 : 0.55))), {t0: b - 0.004, t1: b + 0.020, n: 40, rough: 0.3, metal: 0.6});
    for (const q of [0.2, 0.8]) { const th = lerp(a, b, q), o = {t0: th - 0.0045, t1: th + 0.0045, n: 2, rough: 0.6}, c = () => lin('#8E8A80').map(v => v * 0.55); add([[BEAM.x - 0.40, -1.52], [BEAM.x - 0.40, -0.72], [BEAM.x + 0.40, -0.72], [BEAM.x + 0.40, -1.52]], c, o); for (const e of [o.t0, o.t1]) { const S = []; for (let k = 0; k <= 1; k++) S.push([BEAM.x - 0.40, k ? -0.72 : -1.52, e], [BEAM.x + 0.40, k ? -0.72 : -1.52, e]); const P4 = S.map(([x, y, h]) => onRing(h, x, y)), g = new THREE.BufferGeometry(), cc = c(); g.setAttribute('position', new THREE.Float32BufferAttribute(P4.flatMap(v => [v.x, v.y, v.z]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([...cc, ...cc, ...cc, ...cc], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals(); G.add(new THREE.Mesh(g, mat('#ffffff', {vertexColors: true, roughness: 0.6, side: THREE.DoubleSide}))); } } }
  add([[-0.36, -1.495], [-0.30, -1.495]], () => lin('#C9A23A').map(v => v * 0.55), {rough: 0.7}); add([[-1.36, -1.505], [-1.22, -1.505]], () => lin('#1A1A1C'), {rough: 0.9});
  // 벽을 따라가는 관과 케이블 받침
  for (const [x, y, r, c] of [[-1.72, 0.55, 0.10, '#B8B2A6'], [-1.80, 0.85, 0.07, '#A8502E'], [-1.84, 1.05, 0.05, '#3E6E9E'], [-1.30, 1.62, 0.13, '#9A9DA2']]) add(circ(x, y, r, 14), () => lin(c), {rough: 0.5, n: 160});
  add([[1.42, 1.38], [1.80, 1.02]], () => lin('#6E7074'), {rough: 0.5}); for (let i = 0; i < 6; i++) add(circ(1.50 + i * 0.052, 1.38 - i * 0.052, 0.034, 8), () => lin(['#1E1E22', '#2E4A2E', '#6A2A22', '#22262E', '#3A3A3E', '#5A4A22'][i]), {rough: 0.8, n: 120});
  return G; });
const LAMP = pool(16, () => new THREE.Mesh(BOXG, glowMat('#FFF1DC', 1.5)));
export function tunnel() { const g = TUNNEL.next(); for (let i = 0; i < 9; i++) { const th = 0.05 + i * 0.105, p = onRing(th, -0.15, 2.42), m = LAMP.next(); m.position.copy(p); m.scale.set(0.14, 0.05, 1.5); m.rotation.set(0, th, 0); } return g; }

// ---- 검출기: 여러 겹의 통을 앞쪽만 잘라 낸 모습. 축은 z ----
const DET = [[0.62, '#CFCBC2', 0.035], [0.98, '#AFA695', 0.05], [1.42, '#8C8F96', 0.20], [1.95, '#8F6C56', 0.34], [2.62, '#55687F', 0.16]];
export const DETR = DET.map(d => d[0]);
const DETECT = pool(1, () => { const G = new THREE.Group(), L = 2.6; DET.forEach(([r, c, w], k) => { const nS = [16, 22, 32, 36, 16][k], c0 = lin(c), a0 = 140, a1 = 402, n = 180, pos = [], col = [], idx = []; const zs = L * (0.62 + 0.12 * k); const ringv = (rr, a, z) => [rr * Math.cos(a * D2R), rr * Math.sin(a * D2R), z]; const quad = (A, B, C, D, f) => { const b = pos.length / 3; pos.push(...A, ...B, ...C, ...D); for (let i = 0; i < 4; i++) col.push(...c0.map(v => v * f)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const step = 360 / nS; for (let a = a0; a < a1 - 0.01; a += step) { const b = Math.min(a1, a + step * 0.93), M = 6; for (let q = 0; q < M; q++) { const u = lerp(a, b, q / M), v = lerp(a, b, (q + 1) / M), sh = 0.92 + 0.16 * hash(Math.round(a), k); const nz = k < 2 ? 5 : 3; for (let z = 0; z < nz; z++) { const z0 = -zs + 2 * zs * z / nz + 0.02, z1 = -zs + 2 * zs * (z + 1) / nz - 0.02; quad(ringv(r, u, z0), ringv(r, v, z0), ringv(r, v, z1), ringv(r, u, z1), sh * 0.75); quad(ringv(r + w, u, z0), ringv(r + w, v, z0), ringv(r + w, v, z1), ringv(r + w, u, z1), sh); if (z === nz - 1) quad(ringv(r, u, z1), ringv(r, v, z1), ringv(r + w, v, z1), ringv(r + w, u, z1), sh * 1.12); if (q === 0) quad(ringv(r, u, z0), ringv(r + w, u, z0), ringv(r + w, u, z1), ringv(r, u, z1), sh * 1.05); if (q === M - 1) quad(ringv(r, v, z0), ringv(r + w, v, z0), ringv(r + w, v, z1), ringv(r, v, z1), sh * 1.05); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, mat('#ffffff', {vertexColors: true, roughness: 0.55, side: THREE.DoubleSide}))); });
  const pipeM = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 9, 40), mat('#C9CCD0', {roughness: 0.3, metalness: 0.5})); pipeM.rotation.x = Math.PI / 2; G.userData.pipe = pipeM; return G; });
export function detector(p, s, q) { const g = DETECT.next(); g.position.copy(p); g.scale.setScalar(s); g.quaternion.copy(q); return v => v.clone().multiplyScalar(s).applyQuaternion(q).add(p); }
/** 자기장에서 휘는 입자의 자취: 각 a0, 휘는 세기 k, 바깥 반지름 r1 까지 */
export function trackPts(a0, k, r1, zs = 0, n = 60) { const P = []; for (let i = 0; i <= n; i++) { const r = r1 * i / n, a = a0 * D2R + k * r; P.push(vec(r * Math.cos(a), r * Math.sin(a), zs * r)); } return P; }

// ---- 빨대: 줄무늬가 감긴 관 ----
const STRAW = (() => { const nu = 120, nv = 1000, L = 36, pos = [], col = [], nor = [], idx = [], a = lin('#E6DFD2'), b = lin('#D8763A'); for (const [r, s] of [[1, 1], [0.93, -1]]) { const base = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = i / nu * 2 * Math.PI, y = (j / nv - 0.5) * 2 * L; pos.push(Math.cos(t) * r, y, Math.sin(t) * r); nor.push(Math.cos(t) * s, 0, Math.sin(t) * s); const w = ((t / (2 * Math.PI) + y / 3.6) % 1 + 1) % 1, k = smooth((0.27 - Math.abs(w - 0.5)) / 0.045 + 0.5); col.push(...a.map((v, q) => lerp(v, b[q], k))); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = base + j * (nu + 1) + i, q = p + nu + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; })();
const STRAWS = pool(1, () => new THREE.Mesh(STRAW, mat('#ffffff', {vertexColors: true, roughness: 0.35, side: THREE.DoubleSide})));
export function straw(p, r, q) { const m = STRAWS.next(); m.position.copy(p); m.scale.set(r, r, r); m.quaternion.copy(q); return m; }

// ---- 눈동자(첫 화면): iris.mjs 가 계산해 둔 그림. 동공 자리는 뚫어 두어 그 너머 3D 가 보인다 ----
const EYE = await (async () => { const im = await loadImage(path.join(here, 'iris.jpg')), n = im.width, c = createCanvas(n, n), x = c.getContext('2d'); x.drawImage(im, 0, 0); const R = n / 2 / 1.42 * 0.30, g = x.createRadialGradient(n / 2, n / 2, R * 0.90, n / 2, n / 2, R * 1.035); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.beginPath(); x.arc(n / 2, n / 2, R * 1.035, 0, 7); x.fill(); return {c, n}; })();
/** 홍채 반지름이 S px 인 눈동자를 (cx, cy) 에. rot = 도, blur = px */
export function eye(ctx, cx, cy, S, {rot = 0, blur = 0, a = 1} = {}) { const h = S * 1.42; ctx.save(); ctx.globalAlpha = a; if (blur > 0.6) ctx.filter = `blur(${blur.toFixed(1)}px)`; ctx.translate(cx, cy); ctx.rotate(rot * D2R); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(EYE.c, -h, -h, 2 * h, 2 * h); ctx.restore(); }

// ---- 천(시공간의 비유): 높이 h(x, z) 로 휘는 면 + 격자. 마루일수록 밝다 ----
const SHN = 190, SHEET = pool(1, () => { const g = new THREE.BufferGeometry(), n = SHN + 1, idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); for (let j = 0; j < SHN; j++) for (let i = 0; i < SHN; i++) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); } g.setIndex(idx); const m = new THREE.Mesh(g, (() => { const q = flatMat('#ffffff'); q.vertexColors = true; return q; })()); m.frustumCulled = false; return m; });
/** size = 반폭, y = 바탕 높이, h = 높이 함수, a = 나타난 정도(가장자리부터 어둠으로), cells = 격자 간격 */
export function sheet(h, {size = 13, y = -1.2, cells = 0.65, a = 1, amp = 0.3, r0 = 1.4, r1 = 8.6, sh = null} = {}) {
  const m = SHEET.next(); if (!m || a < 0.02) return; const g = m.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, n = SHN + 1, lo = ink('#0B1626'), md = ink('#1B3454'), hi = ink('#6DB4F7'), bg = ink('#1D1C20'), e = 0.03;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 3, x = lerp(-size, size, i / SHN), z = lerp(-size, size, j / SHN), v = h(x, z), dx = (h(x + e, z) - v) / e, dz = (h(x, z + e) - v) / e, L = Math.hypot(dx, 1, dz), q = clamp(v / amp, -1, 1), f = a * (1 - smooth((Math.hypot(x, z) - r0) / (r1 - r0))); P[k] = x; P[k + 1] = y + v; P[k + 2] = z; N[k] = -dx / L; N[k + 1] = 1 / L; N[k + 2] = -dz / L; for (let c = 0; c < 3; c++) { const b = (q > 0 ? lerp(md[c], hi[c], q * q) : lerp(md[c], lo[c], Math.min(1, -q * 1.2))) * clamp(0.62 + 0.42 * (-dx * 0.55 + 0.75 + dz * 0.75) / L, 0.35, 1.5) * (sh ? sh(x, z) : 1); C[k + c] = lerp(bg[c], b, f); } }
  for (const k of ['position', 'normal', 'color']) g.attributes[k].needsUpdate = true; g.computeBoundingSphere();
  const K = Math.floor(size / cells); for (let i = -K; i <= K; i++) for (const s of [0, 1]) { const L = [], al = []; for (let j = 0; j <= 150; j++) { const u = lerp(-size, size, j / 150), w = i * cells, x = s ? w : u, z = s ? u : w; L.push(vec(x, y + h(x, z) + 0.012, z)); } polyline(L, 2.2, '#7FB2EA', u => 0.8 * a * (1 - smooth((Math.hypot(lerp(-size, size, u), i * cells) - r0 * 0.8) / (r1 - r0)))); }
}
