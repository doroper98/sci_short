// 119 수소 분자 — 3D 무대. 93 원자 모형 world3d.mjs 를 옮겨 와 이 편의 물체를 더했다. 모두 three.js 메시이고 drawThree 로 그린다.
// V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에 붙인 채 카메라를 돌린다.
// 이 편에서 더한 것: 전자 구름의 점(molDots — 앞뒤로 줄 세운 반투명 점, 앞쪽이 밝고 뒤쪽이 어둡다), 등밀도 껍질(molShell — 조명을 받는
//   얇은 막 세 겹), 물결 띠(ribbon), 확률 능선(ridge), 에너지 골짜기(valley), 화살표(arrow3), 에너지 관(tube), 불꽃(flame), 풍선(balloon).
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘)은 둘뿐: 수소가 타는 불꽃, 분자를 떼어 놓으려고 넣는 에너지. 나머지는 모두 무광.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
const RIGHT = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);

/** 카메라: pivot(화면 px)을 화면의 그 자리에 둔 채 yaw(좌우)·pitch(위에서 내려다봄) 만큼 돌린다. */
export function aim(yaw = 0, pitch = 0, pivot = [540, 960]) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const dx = (pivot[0] - 540) * U, dy = (960 - pivot[1]) * U;
  cam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
}

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { for (const c of clouds) c.end(); return drawThree(stage, scene, cam, {rect: o.rect ?? [0, 430, 1080, 830], ...o}); }
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
/** 3D 점 → 화면 px [x, y]. aim() 뒤에 쓴다. */
export function project(v) {
  PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true);
  const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const projPx = (x, y, z = 0) => project(V(x, y, z));

// ---- 색: 톤 매핑(ACES)을 거꾸로 풀어 평평한 색이 화면에 의도한 sRGB 그대로 나오게(우리은하 world3d 와 같다) ---------------
// 옅은 점이 섞이는 바탕색: film 바탕의 가운데(#2B2A30)와 가장자리 사이 — 어두운 #141416 으로 섞으면 나타나는 구름이 바탕보다 검은 덩어리로 보였다
const BG = [0x26 / 255, 0x25 / 255, 0x2B / 255];
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
// 고급 렌더 경로는 AgX 로 톤을 매핑한다: 색마다 되풀이 계산으로 거꾸로 풀어, 평평한 색이 화면에 의도한 sRGB 로 나오게 한다.
const l2s = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const agxC = x => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; };
function agx([r, g, b]) {
  r *= 1.25; g *= 1.25; b *= 1.25;
  const lg = v => (Math.min(4.026069, Math.max(-12.47393, Math.log2(Math.max(v, 1e-10)))) + 12.47393) / 16.499999;
  let c = [0.842479062253094 * r + 0.0784335999999992 * g + 0.0792237451477643 * b, 0.0423282422610123 * r + 0.878468636469772 * g + 0.0791661274605434 * b, 0.0423756549057051 * r + 0.0784336 * g + 0.879142973793104 * b]
    .map(v => Math.pow(Math.max(agxC(lg(v)), 0), 1.15));
  const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; c = c.map(v => L + (v - L) * 1.6);
  return [1.19687900512017 * c[0] - 0.0980208811401368 * c[1] - 0.0990297440797205 * c[2], -0.0528968517574562 * c[0] + 1.15190312990417 * c[1] - 0.0989611768448433 * c[2], -0.0529716355144438 * c[0] - 0.0980434501171241 * c[1] + 1.15107367264116 * c[2]]
    .map(v => Math.min(1, l2s(Math.pow(Math.max(v, 0), 2.2))));
}
function invAgx(t) {
  let x = t.map(v => s2l(v) * 0.8 + 0.002);
  for (let k = 0; k < 60; k++) { const y = agx(x); x = x.map((v, i) => Math.min(12, Math.max(1e-5, v * Math.pow((t[i] + 0.004) / (y[i] + 0.004), 1.1)))); }
  return x;
}
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
/** 화면에 그대로 보일 색(바탕 숯색과 a 만큼 섞음) → [r, g, b] 선형. */
export function ink(h, a = 1) {
  const key = h + '|' + Math.round(clamp(a) * 200);
  let v = CC.get(key);
  if (!v) { const c = hex3(h), q = Math.round(clamp(a) * 200) / 200; v = invAgx(c.map((x, i) => x * q + BG[i] * (1 - q))); CC.set(key, v); }
  return v;
}
/** 빛(더해지는 색) — glows 구름용 선형 색. */
export const glowInk = (h, k = 1) => hex3(h).map(s => s2l(s) * k);
const flatInk = (h, a = 1, o = {}) => { const m = flatMat('#ffffff', o); m.color.setRGB(...ink(h, a)); return m; };

// ---- 점 무리: 카메라를 보는 작은 네모 n 개를 한 메시로 ---------------------------------------------------------
const clouds = [];
const DOTG = group('dots'), GLOWG = group('glow');
/** 무광 점: 육각 점을 앞뒤로 줄 세워(뒤 → 앞) 한 메시로. 반투명이라 그림자·가림 지도에 들어가지 않는다. */
class SoftDots {
  constructor(n, parent, material = null) {
    this.n = n; this.k = 0; this.D = new Float32Array(n * 7); this.Z = new Uint16Array(n); this.ord = new Uint32Array(n);
    const g = new THREE.BufferGeometry(), nv = n * 6;
    this.pos = new Float32Array(nv * 3); this.col = new Float32Array(nv * 3);
    const nor = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) nor[i * 3 + 2] = 1;
    const idx = new Uint32Array(n * 12);
    for (let i = 0; i < n; i++) { const b = i * 6; idx.set([b, b + 1, b + 2, b, b + 2, b + 3, b, b + 3, b + 4, b, b + 4, b + 5], i * 12); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); this.index = new THREE.BufferAttribute(idx, 1); this.full = idx; g.setIndex(this.index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
    const m = material ?? flatMat('#ffffff', {opacity: 0.92}); m.vertexColors = true; m.transparent = true;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.userData.sortBias = 2; parent.add(this.mesh); this.g = g; clouds.push(this);
  }
  begin() { this.k = 0; }
  add(x, y, z, r, c) { if (this.k >= this.n) return; const o = this.k * 7, D = this.D; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = r * U; D[o + 4] = c[0]; D[o + 5] = c[1]; D[o + 6] = c[2]; this.k++; }
  end() {
    const n = this.k, D = this.D, cnt = new Uint32Array(1025), fx = cam.matrixWorld.elements[8], fy = cam.matrixWorld.elements[9], fz = cam.matrixWorld.elements[10];
    for (let i = 0; i < n; i++) { const d = D[i * 7] * fx + D[i * 7 + 1] * fy + D[i * 7 + 2] * fz, q = Math.max(0, Math.min(1023, Math.floor((d + 8) * 64))); this.Z[i] = q; cnt[q + 1]++; }
    for (let q = 0; q < 1024; q++) cnt[q + 1] += cnt[q];
    for (let i = 0; i < n; i++) this.ord[cnt[this.Z[i]]++] = i;
    const p = this.pos, q = this.col;
    for (let j = 0; j < n; j++) {
      const o = this.ord[j] * 7, x = D[o], y = D[o + 1], z = D[o + 2], s = D[o + 3];
      for (let v = 0; v < 6; v++) { const e = (j * 6 + v) * 3, a = HEX[v][0] * s, b = HEX[v][1] * s; p[e] = x + RIGHT.x * a + UP.x * b; p[e + 1] = y + RIGHT.y * a + UP.y * b; p[e + 2] = z + RIGHT.z * a + UP.z * b; q[e] = D[o + 4]; q[e + 1] = D[o + 5]; q[e + 2] = D[o + 6]; }
    }
    this.index.array = this.full.subarray(0, n * 12); this.index.count = n * 12; this.mesh.visible = n > 0;
  }
}
const HEX = Array.from({length: 6}, (_, v) => [Math.cos(v * Math.PI / 3 + 0.3), Math.sin(v * Math.PI / 3 + 0.3)]);
export const dots = new SoftDots(20000, DOTG);
/** 빛(더해지는 빛, HDR) — 분자를 떼어 놓으려고 넣는 에너지 알갱이 */
export const glows = new SoftDots(600, GLOWG, glowMat('#ffffff', 1));
/** 프레임 시작: 점 비우기 + 공·고리·막대·판·안개 비우기. aim() 뒤에 부른다. */
export function reset() {
  for (const c of clouds) c.begin();
  for (const pool of POOLS) pool.reset();
}

// ---- 원자 좌표: 화면 중심 (cx, cy) px, 배율 A px/a0, 점 (x, y, z) a0 → 세계 ---------------------------------------
export const atomV = (cx, cy, A, x, y, z) => V(cx + x * A, cy - y * A, z * A);
/** 구름의 점 n 개를 dots 에 올린다: P = 점 배열(a0), 중심 cx·cy, 배율 A, 색 col, 진하기 a, 반지름 r px.
 *  move(i, out) 가 있으면 점마다 자리를 바꾼다(out = [x, y, z] a0 — 그 자리를 덮어쓴다), alphaOf(i) → 0..1 점마다의 진하기 배수. */
const TMP = [0, 0, 0];
export function cloudDots(P, n, cx, cy, A, col, a = 1, r = 2.6, move = null, alphaOf = null) {
  const steps = 8, cache = [];
  for (let k = 0; k <= steps; k++) cache.push(ink(col, a * k / steps));
  const c0 = V(cx, cy, 0), k = A * U;
  for (let i = 0; i < n; i++) {
    TMP[0] = P[i * 3]; TMP[1] = P[i * 3 + 1]; TMP[2] = P[i * 3 + 2];
    if (move) move(i, TMP);
    const q = alphaOf ? clamp(alphaOf(i)) : 1; if (q < 0.06) continue;
    dots.add(c0.x + TMP[0] * k, c0.y + TMP[1] * k, c0.z + TMP[2] * k, r, cache[Math.round(q * steps)]);
  }
}

// ---- 공 -----------------------------------------------------------------------------------------------------
const POOLS = [];
function pool(name, n, make, hide = m => { m.visible = false; }) {
  const G = group(name), items = Array.from({length: n}, () => { const m = make(); m.visible = false; G.add(m); return m; });
  const P = {G, items, k: 0, next() { return P.k < items.length ? items[P.k++] : null; }, reset() { P.k = 0; items.forEach(hide); }};
  POOLS.push(P); return P;
}
const sphere = new THREE.SphereGeometry(1, 48, 32);
const BALLS = pool('balls', 90, () => new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.6})));
/** 공: 세계 점 p, 반지름 r(px), 색, 진하기(1 미만이면 반투명). */
export function ball(p, r, color, a = 1, o = {}) {
  if (a <= 0.01) return null; const m = BALLS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.rotation.set(0, 0, 0); m.scale.set(r * U, r * U * (o.sy ?? 1), r * U);
  m.material.color.set(color); m.material.roughness = o.rough ?? 0.6; m.material.opacity = a; m.material.transparent = a < 0.999;
  m.material.depthWrite = a >= 0.999; m.userData.sortBias = o.bias ?? 0;
  return m;
}
/** 핵: 양성자(난색)·중성자(회색) 공 n 개를 덩어리로. 수소면 n = 1. 세계 점 p, 덩어리 반지름 R(px). */
const NUC = (() => { const o = []; const ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 14 * 2, r = Math.sqrt(1 - y * y), th = ga * i; o.push([Math.cos(th) * r, y, Math.sin(th) * r]); } return o; })();
export function nucleus(p, R, n = 12, a = 1, PALc = {p: '#C8673A', n: '#8E8A84'}) {
  if (n <= 1) { ball(p, R, PALc.p, a, {rough: 0.55}); return; }
  ball(p, R * 0.55, PALc.n, a);
  for (let i = 0; i < n; i++) { const [x, y, z] = NUC[i % NUC.length]; ball(new THREE.Vector3(p.x + x * R * 0.55 * U, p.y + y * R * 0.55 * U, p.z + z * R * 0.55 * U), R * 0.5, i % 2 ? PALc.n : PALc.p, a, {rough: 0.55}); }
}

// ---- 고리(궤도, 퍼지는 빛) ---------------------------------------------------------------------------------------
const TCACHE = new Map();
function torusFor(R, w) { const key = Math.round(R) + ':' + Math.round(w * 2); let g = TCACHE.get(key); if (!g) { g = new THREE.TorusGeometry(Math.round(R) * U, Math.max(0.5, Math.round(w * 2) / 4) * U, 6, 160); TCACHE.set(key, g); if (TCACHE.size > 600) TCACHE.delete(TCACHE.keys().next().value); } return g; }
const RINGS = pool('rings', 16, () => new THREE.Mesh(torusFor(100, 4), flatMat('#ffffff', {opacity: 0.8})));
const GRINGS = pool('grings', 16, () => new THREE.Mesh(torusFor(100, 4), glowMat('#ffffff', 1)));
const EUL = new THREE.Euler();
/** 궤도 고리(무광): 중심 p, 반지름 R(px), 굵기 w(px), 색, 진하기, rot = [rx, ry, rz](도) — 고리는 처음에 화면 면(xy)에 있다. */
export function ring(p, R, w, color, a = 1, rot = [0, 0, 0], lit = false) {
  if (a <= 0.01 || R < 1) return null; const m = (lit ? GRINGS : RINGS).next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.geometry = torusFor(R, w);
  m.rotation.copy(EUL.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, 'ZXY'));
  if (lit) { m.material.color.setRGB(...glowInk(color, clamp(a) * 1.4)); }
  else { m.material.color.setRGB(...ink(color, 1)); m.material.opacity = clamp(a); m.material.transparent = true; }
  return m;
}
/** 고리 위의 한 점(세계): 같은 rot 로 돌린 원의 각 ang(라디안) 자리. */
export function ringPoint(p, R, rot, ang) {
  const v = new THREE.Vector3(Math.cos(ang) * R * U, Math.sin(ang) * R * U, 0).applyEuler(EUL.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, 'ZXY'));
  return v.add(p);
}

// ---- 막대(곡선·축·자취) ---------------------------------------------------------------------------------------
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false), Yax = new THREE.Vector3(0, 1, 0);
const RODS = pool('rods', 900, () => new THREE.Mesh(unitCyl, flatMat('#ffffff')));
const ROD_M = new Map();
function rodMat(color, a) { const key = color + '|' + Math.round(clamp(a) * 40); let m = ROD_M.get(key); if (!m) { m = flatInk(color, 1, {opacity: Math.round(clamp(a) * 40) / 40}); m.transparent = a < 0.999; ROD_M.set(key, m); } return m; }
const GROD_M = new Map();
function grodMat(color, k) { const key = color + '|' + Math.round(k * 20); let m = GROD_M.get(key); if (!m) { m = glowMat('#ffffff', 1); m.color.setRGB(...glowInk(color, Math.round(k * 20) / 20)); GROD_M.set(key, m); } return m; }
/** 막대 a → b(세계 점), 굵기 w(px), 색, 진하기. lit = 빛(glow). */
export function rod(a, b, w, color, al = 1, lit = false) {
  if (al <= 0.01) return; const m = RODS.next(); if (!m) return;
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); if (len < 1e-5) return;
  m.visible = true; m.material = lit ? grodMat(color, clamp(al) * 1.4) : rodMat(color, al);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(w * U, len, w * U);
}
/** 꺾은선(세계 점 배열). */
export function polyline(pts, w, color, a = 1, lit = false) { for (let i = 1; i < pts.length; i++) rod(pts[i - 1], pts[i], w, color, a, lit); }

// ---- 판(금박, 그래프 판, 돌턴의 물질 상자) -------------------------------------------------------------------------
const boxG = new THREE.BoxGeometry(1, 1, 1);
const SLABS = pool('slabs', 24, () => new THREE.Mesh(boxG, mat('#ffffff', {roughness: 0.8})));
/** 판: 중심 p, 크기 w·h·d(px), 색, 진하기, flat = 빛 없이 평평한 색, rough·metal. */
export function slab(p, w, h, d, color, a = 1, o = {}) {
  if (a <= 0.01) return null; const m = SLABS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(w * U, h * U, d * U); m.rotation.set(0, (o.ry ?? 0) * D2R, 0);
  m.material = o.flat ? flatInk(color, 1, {opacity: a}) : mat(color, {roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, opacity: a});
  if (a < 0.999) { m.material.transparent = true; m.material.depthWrite = false; }
  if (o.bias != null) m.userData.sortBias = o.bias;
  return m;
}

// ---- 안개(구름의 짙기 — 확률 밀도를 옅은 공 여러 겹으로) ----------------------------------------------------------------
// 우리은하 world3d 의 가스 구름과 같은 방식: 크기를 줄여 가며 옅은 공을 겹쳐 가운데가 짙고 가장자리가 흐리다.
const HAZE_L = [[1.0, 0.035], [0.82, 0.045], [0.64, 0.055], [0.48, 0.07], [0.33, 0.085], [0.2, 0.1]];
const HAZES = pool('haze', 6, () => { const g = new THREE.Group(); HAZE_L.forEach(([k], j) => { const m = new THREE.Mesh(sphere, mat('#8EC3F5', {roughness: 1, opacity: 0.05})); m.scale.setScalar(k); m.material.depthWrite = false; m.userData.sortBias = 2 - 0.02 * j; g.add(m); }); return g; });
/** 안개: 중심 p, 반지름 r(px), 진하기 a, 색, sy = 세로 배율. */
export function haze(p, r, a = 1, color = '#8EC3F5', sy = 1) {
  if (a <= 0.01) return; const g = HAZES.next(); if (!g) return;
  g.visible = true; g.position.copy(p); g.scale.set(r * U, r * U * sy, r * U);
  g.children.forEach((m, j) => { m.material.color.set(color); m.material.opacity = HAZE_L[j][1] * a; m.material.transparent = true; });
}

// =====================================================================================================================
// 119 수소 분자의 물체
// =====================================================================================================================
import {N, PHI, TW, sampler, rho} from './model.mjs';
const mixHex = (a, b, q) => { const x = hex3(a), y = hex3(b); return '#' + x.map((v, i) => Math.round((v * (1 - q) + y[i] * q) * 255).toString(16).padStart(2, '0')).join(''); };
export const mixColor = mixHex;

// ---- 전자 구름의 점 -----------------------------------------------------------------------------------------------
export const TINT = [['#27517F', '#5FA6EA', '#D6EBFF'], ['#235C6B', '#4FB7C9', '#CFF4F6']];   // [뒤쪽·성긴 곳, 가운데, 앞쪽·짙은 곳] — 전자 1, 전자 2(둘 다 한색)
const PALS = new Map();
function palette(tint, a) {
  const key = tint.join() + Math.round(a * 50); let P = PALS.get(key);
  if (!P) { P = Array.from({length: 17}, (_, k) => { const q = k / 16; return ink(q < 0.5 ? mixHex(tint[0], tint[1], q * 2) : mixHex(tint[1], tint[2], q * 2 - 1), Math.round(a * 50) / 50); }); PALS.set(key, P); if (PALS.size > 400) PALS.delete(PALS.keys().next().value); }
  return P;
}
const XS = [0, 0], PT = [0, 0, 0];
/** 분자(또는 두 원자)의 점 구름. c = 가운데(화면 px), A = px/a0, R·w = 상태.
 *  o: n(전자 하나의 점 수), a(진하기), r(점 반지름 px), t(반짝임), who [전자1, 전자2] 켜기, tints, edge(점마다 (sx, sy) → 0..1), move(e, i, p) 자리 바꾸기, dim(e, i, p) → 0..1 */
export function molDots(c, A, R, w, o = {}) {
  const n = Math.min(N, o.n ?? 6500), a = o.a ?? 1, r = o.r ?? 2.7, t = o.t ?? 0, who = o.who ?? [1, 1], tints = o.tints ?? TINT;
  if (a <= 0.01) return;
  const get = sampler(R, w), c0 = V(c[0], c[1], 0), k = A * U;
  for (let e = 0; e < 2; e++) {
    if (!who[e]) continue;
    const pals = Array.from({length: 9}, (_, q) => palette(tints[e], a * q / 8)), sg = e ? -1 : 1;
    for (let i = 0; i < n; i++) {
      get(i, XS); const ph = PHI[i] + (e ? 2.1 : 0);
      PT[0] = XS[0] * sg; PT[1] = XS[1] * Math.cos(ph); PT[2] = XS[1] * Math.sin(ph);
      if (o.move) o.move(e, i, PT);
      const ra = Math.hypot(PT[0] + R / 2, PT[1], PT[2]), rb = Math.hypot(PT[0] - R / 2, PT[1], PT[2]), near = Math.exp(-Math.min(ra, rb) * 0.8);
      let q = 0.78 + 0.22 * Math.sin(t * 1.9 + TW[i] * 6.283 * 3);
      if (o.dim) q *= o.dim(e, i, PT);
      if (o.edge) q *= o.edge(c[0] + PT[0] * A, c[1] - PT[1] * A);
      if (q < 0.05) continue;
      const lit = clamp((o.boost ? 0.3 * o.boost(e, i, PT) : 0) + 0.24 + 0.2 * PT[2] + 0.62 * near + 0.06 * PT[1]);
      dots.add(c0.x + PT[0] * k, c0.y + PT[1] * k, c0.z + PT[2] * k, r * (0.8 + 0.5 * TW[(i * 7) % N]), pals[Math.round(clamp(q) * 8)][Math.round(lit * 16)]);
    }
  }
}

// ---- 등밀도 껍질: 축 둘레로 돌린 면. 밀도 = iso 인 곳 ---------------------------------------------------------------
const LX = 30, LP = 44;
function lathe() {
  const g = new THREE.BufferGeometry(), nv = (LX + 1) * (LP + 1), idx = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(1), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  for (let i = 0; i < LX; i++) for (let j = 0; j < LP; j++) { const a = i * (LP + 1) + j, b = a + LP + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
  return g;
}
const SHELLS = pool('shell', 40, () => { const m = new THREE.Mesh(lathe(), flatMat('#ffffff', {opacity: 0.1, side: THREE.FrontSide})); m.material.vertexColors = true; m.material.depthWrite = false; m.frustumCulled = false; return m; });
export const ISO = [[2.6, 0.07], [2.15, 0.08], [1.7, 0.09], [1.25, 0.10], [0.8, 0.12]];   // [떨어진 원자에서의 반지름 a0, 불투명도]
const CD = new THREE.Vector3(0, 0, 1);
const SHC = Array.from({length: 33}, (_, k) => ink(mixHex(k < 16 ? '#1B3A63' : '#3F86CE', k < 16 ? '#3F86CE' : '#C2E2FF', k < 16 ? k / 16 : (k - 16) / 16)));
export function molShell(c, A, R, w, a = 1, o = {}) {
  if (a <= 0.01) return; CD.setFromMatrixColumn(cam.matrixWorld, 2);
  const c0 = V(c[0], c[1], 0), k = A * U;
  (o.iso ?? ISO).forEach(([ri, op], li) => {
    const iso = Math.exp(-2 * ri) / 2, f = (x, s) => rho(x, s, R, w), X0 = R / 2 + ri + 0.9, seg = [];
    // 축 위에서 밀도가 iso 를 넘는 구간(하나 또는 둘)
    let prev = -X0, inn = false, st = 0; const refine = (a0, b0) => { for (let q = 0; q < 24; q++) { const m = (a0 + b0) / 2; if ((f(m, 0) > iso) === (f(a0, 0) > iso)) a0 = m; else b0 = m; } return (a0 + b0) / 2; };
    for (let q = 1; q <= 240; q++) { const x = -X0 + 2 * X0 * q / 240, v = f(x, 0) > iso; if (v && !inn) { st = refine(prev, x); inn = true; } else if (!v && inn) { seg.push([st, refine(prev, x)]); inn = false; } prev = x; }
    for (const [xa, xb] of seg) {
      if (o.side && (xa + xb) * o.side < 0) continue;
      const m = SHELLS.next(); if (!m) return;
      const pos = m.geometry.attributes.position.array, colr = m.geometry.attributes.color.array;
      for (let i = 0; i <= LX; i++) {
        const x = (xa + xb) / 2 - (xb - xa) / 2 * Math.cos(Math.PI * i / LX); let s = 0;
        if (i > 0 && i < LX) { let lo = 0, hi = ri + 1.2; for (let q = 0; q < 22; q++) { const md = (lo + hi) / 2; if (f(x, md) > iso) lo = md; else hi = md; } s = (lo + hi) / 2; }
        const h = 1e-3; let nx = -(f(x + h, s) - f(x - h, s)), ns = -(f(x, s + h) - f(x, Math.abs(s - h))); if (i === 0) { nx = -1; ns = 0; } if (i === LX) { nx = 1; ns = 0; }
        const l = Math.hypot(nx, ns) || 1; nx /= l; ns /= l;
        for (let j = 0; j <= LP; j++) { const th = 2 * Math.PI * j / LP, cs = Math.cos(th), sn = Math.sin(th), e = (i * (LP + 1) + j) * 3; pos[e] = x * k; pos[e + 1] = s * cs * k; pos[e + 2] = s * sn * k; 
          // 조명을 꼭짓점 색에 미리 굽는다(위 왼쪽 키 + 오른쪽 뒤 윤곽 + 가장자리) — 겹겹의 반투명 막을 화소마다 음영하지 않아 빠르다
          const ny = ns * cs, nz = ns * sn, kl = Math.max(0, -0.42 * nx + 0.75 * ny + 0.51 * nz), vf = Math.abs(nx * CD.x + ny * CD.y + nz * CD.z), rim = Math.pow(1 - vf, 2.2);
          const g = SHC[Math.round(clamp(0.18 + 0.52 * kl + 0.42 * rim) * 32)]; colr[e] = g[0]; colr[e + 1] = g[1]; colr[e + 2] = g[2]; }
      }
      m.visible = true; m.position.copy(c0); m.scale.set(1, 1, 1); m.material.opacity = op * a * (o.k ?? 1); m.material.transparent = true; m.userData.sortBias = 4 - 0.05 * li;
    }
  });
}
/** 핵(무광 난색 공) — 구름 속에서도 보이게 맨 나중에 얹는다(bias) */
export function core(p, r, a = 1) { ball(p, r, '#E8662C', Math.min(a, 0.998), {rough: 0.5, bias: -6}); }
export function nuclei(c, A, R, r = 15, a = 1) { core(V(c[0] - R * A / 2, c[1], 0), r, a); core(V(c[0] + R * A / 2, c[1], 0), r, a); }

// ---- 격자 면: 물결 띠 · 에너지 골짜기 · 확률 능선 ----------------------------------------------------------------------
class Grid {
  constructor(name, nx, nz, o = {}) {
    this.nx = nx; this.nz = nz; const g = new THREE.BufferGeometry(), nv = (nx + 1) * (nz + 1), idx = [];
    this.p = new Float32Array(nv * 3); this.nr = new Float32Array(nv * 3); this.c = new Float32Array(nv * 3);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nr, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat('#ffffff', {roughness: o.rough ?? 0.7, side: THREE.DoubleSide, vertexColors: true})); this.mesh.frustumCulled = false; this.mesh.visible = false; this.g = g;
    (groups[name] ?? group(name)).add(this.mesh); POOLS.push(this);
  }
  reset() { this.mesh.visible = false; }
  /** f(u, v, out) — out = [x px, y px, z px, r, g, b(선형)] */
  set(f, a = 1) {
    if (a <= 0.01) return; const {nx, nz, p, nr, c} = this, o = [0, 0, 0, 1, 1, 1];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { f(i / nx, j / nz, o); const e = (i * (nz + 1) + j) * 3; p[e] = (o[0] - 540) * U; p[e + 1] = (960 - o[1]) * U; p[e + 2] = o[2] * U; c[e] = o[3]; c[e + 1] = o[4]; c[e + 2] = o[5]; }
    const at = (i, j) => (Math.max(0, Math.min(nx, i)) * (nz + 1) + Math.max(0, Math.min(nz, j))) * 3;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const a0 = at(i - 1, j), a1 = at(i + 1, j), b0 = at(i, j - 1), b1 = at(i, j + 1), ux = p[a1] - p[a0], uy = p[a1 + 1] - p[a0 + 1], uz = p[a1 + 2] - p[a0 + 2], vx = p[b1] - p[b0], vy = p[b1 + 1] - p[b0 + 1], vz = p[b1 + 2] - p[b0 + 2];
      let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) || 1, e = (i * (nz + 1) + j) * 3; nr[e] = x / l; nr[e + 1] = y / l; nr[e + 2] = z / l;
    }
    this.g.computeBoundingSphere(); this.mesh.visible = true; const m = this.mesh.material; m.opacity = a; m.transparent = a < 0.999; m.depthWrite = a >= 0.999;
  }
}
const lin = h => hex3(h).map(s2l);
export const linMix = (a, b, q) => { const x = lin(a), y = lin(b); return x.map((v, i) => v * (1 - q) + y[i] * q); };
const RIB = [0, 1].map(() => new Grid('ribbon', 150, 10, {rough: 0.55}));
/** 물결 띠: 가운데 (cx, cy), 폭 L, 깊이 D, 반파장 수 n, 진폭 A(px), 위상 cos 값 */
export function ribbon(k, cx, cy, L, D, n, amp, cs, a = 1, cols = ['#2E6AA8', '#A9D6FF']) {
  RIB[k].set((u, v, o) => { const h = Math.sin(n * Math.PI * u) * cs; o[0] = cx + (u - 0.5) * L; o[1] = cy - amp * h; o[2] = (v - 0.5) * D; const q = clamp(0.5 + 0.5 * h), c = linMix(cols[0], cols[1], q); o[3] = c[0]; o[4] = c[1]; o[5] = c[2]; }, a);
}
const VAL = new Grid('valley', 170, 26, {rough: 0.8}), VSK = new Grid('valley', 170, 1, {rough: 0.9}), VSR = new Grid('valley', 1, 26, {rough: 0.9}), VSL = new Grid('valley', 1, 26, {rough: 0.9});
/** 에너지 골짜기: 덩어리 지형. X(u) → px, Y(u) → px(앞뒤 가운데 줄의 높이), H(u) → 0..1 색(0 낮음 · 1 높음), D 깊이 px, yB 바닥 px */
export function valley(X, Y, H, D, yB, a = 1) {
  const lo = '#33506F', md = '#6A6F7D', hi = '#D9763E';
  const col = q => q < 0.55 ? linMix(lo, md, q / 0.55) : linMix(md, hi, (q - 0.55) / 0.45), yy = (u, v) => Y(u) - 30 * Math.pow(2 * v - 1, 2);
  VAL.set((u, v, o) => { o[0] = X(u); o[1] = yy(u, v); o[2] = (v - 0.5) * D; const c = col(clamp(H(u))); o[3] = c[0]; o[4] = c[1]; o[5] = c[2]; }, a);
  const sk = linMix('#23262E', '#23262E', 0);
  VSK.set((u, v, o) => { o[0] = X(u); o[1] = v ? yy(u, 1) : yB; o[2] = D / 2; const c = v ? col(clamp(H(u))).map(q => q * 0.45) : sk; o[3] = c[0]; o[4] = c[1]; o[5] = c[2]; }, a);
  for (const [G, u0] of [[VSL, 0], [VSR, 1]]) G.set((u, v, o) => { o[0] = X(u0); o[1] = u ? yy(u0, v) : yB; o[2] = (v - 0.5) * D; o[3] = sk[0]; o[4] = sk[1]; o[5] = sk[2]; }, a);
}
const RDG = [0, 1, 2].map(() => ({top: new Grid('ridge', 140, 1, {rough: 0.6}), front: new Grid('ridge', 140, 1, {rough: 0.75})}));
/** 확률 능선: 단면 h(u) px 를 앞뒤 z0~z1 로 뽑은 덩어리. X(u) px, 바닥 yB. mark(u) → 0..1 이면 그 자리를 난색으로. */
export function ridge(k, X, h, yB, z0, z1, cols, a = 1, mark = null, base = null) {
  const T = RDG[k], c0 = lin(cols[0]), c1 = lin(cols[1]), cm = lin('#F08A48');
  const cc = (u, b, o) => { const m = mark ? clamp(mark(u)) : 0; for (let q = 0; q < 3; q++) o[3 + q] = b[q] * (1 - m) + cm[q] * m; };
  if (!base) T.top.set((u, v, o) => { o[0] = X(u); o[1] = yB - h(u); o[2] = z0 + (z1 - z0) * v; cc(u, c1, o); }, a);
  T.front.set((u, v, o) => { o[0] = X(u); const h0 = base ? Math.min(base(u), h(u)) : 0; o[1] = yB - h0 - (h(u) - h0) * v; o[2] = z1; const b = v ? c1 : c0; o[3] = b[0]; o[4] = b[1]; o[5] = b[2]; }, a);
}

// ---- 화살표 · 세로 원기둥 · 관 -------------------------------------------------------------------------------------
const cylG = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false), coneG = new THREE.ConeGeometry(1, 1, 40, 1, false);
const CYLS = pool('cyls', 40, () => new THREE.Mesh(cylG, mat('#ffffff', {roughness: 0.6}))), CONES = pool('cyls2', 24, () => new THREE.Mesh(coneG, mat('#ffffff', {roughness: 0.6})));
const setM = (m, color, a, o = {}) => { m.visible = true; m.material.color.set(color); m.material.roughness = o.rough ?? 0.6; m.material.metalness = o.metal ?? 0; m.material.opacity = a; m.material.transparent = a < 0.999; m.material.depthWrite = a >= 0.999; m.userData.sortBias = o.bias ?? 0; };
/** 두 점(세계) 사이 원기둥, 반지름 r px */
export function cyl(p, q, r, color, a = 1, o = {}) {
  if (a <= 0.01) return; const d = new THREE.Vector3().subVectors(q, p), l = d.length(); if (l < 1e-4) return; const m = CYLS.next(); if (!m) return;
  setM(m, color, a, o); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(r * U, l, r * U);
}
/** 입체 화살표(무광): 세계 점 p → q, 굵기 w px */
export function arrow3(p, q, w, color, a = 1, top = false) {
  if (a <= 0.01) return; if (top) a = Math.min(a, 0.998); const o = {bias: top ? -7 : 0}; const d = new THREE.Vector3().subVectors(q, p), l = d.length(), h = Math.min(l * 0.55, w * 2.4 * U); if (l < 0.03) return;
  d.normalize(); const nk = q.clone().addScaledVector(d, -h); cyl(p, nk, w * 0.5, color, a, o); const m = CONES.next(); if (!m) return;
  setM(m, color, a, o); m.position.copy(q).addScaledVector(d, -h / 2); m.quaternion.setFromUnitVectors(Yax, d); m.scale.set(w * 1.25 * U, h, w * 1.25 * U);
}
/** 에너지 관: 밑 (x, y1) · 위 y0, 채움 f 0..1(난색, 무광), 처음 높이 자국 g */
export function tube(x, y0, y1, f, g = null, a = 1, r = 30, color = '#E8763A') {
  if (a <= 0.01) return; const H = y1 - y0;
  cyl(V(x, y1 + 12, 0), V(x, y1, 0), r + 12, '#4A4C55', a, {rough: 0.7}); cyl(V(x, y1, 0), V(x, y1 - Math.max(3, H * clamp(f)), 0), r - 6, color, a, {rough: 0.55});
  cyl(V(x, y1, 0), V(x, y0, 0), r, '#B9C6D6', 0.16 * a, {rough: 0.35, bias: -1});
  ring(V(x, y0, 0), r, 4, '#8D97A6', 0.8 * a, [90, 0, 0]);
  if (g != null) ring(V(x, y1 - H * g, 0), r + 7, 5, '#F5A066', a, [90, 0, 0]);
}

// ---- 불꽃(빛) · 풍선 -----------------------------------------------------------------------------------------------
const flameP = Array.from({length: 25}, (_, i) => { const q = i / 24; return new THREE.Vector2(Math.max(0.0005, Math.pow(Math.sin(Math.PI * Math.pow(q, 0.62)), 1.05) * 0.5), q); });
const FLG = new THREE.LatheGeometry(flameP, 36), FLAMES = pool('flame', 8, () => new THREE.Mesh(FLG, glowMat('#ffffff', 1)));
/** 불꽃: 밑 (x, y), 폭 w, 높이 h(px). 겹겹의 빛 — 바깥은 옅은 푸른빛, 속은 희다(수소 불꽃) */
export function flame(x, y, w, h, t, a = 1) {
  if (a <= 0.01) return;
  [[1, 1, '#2F62D0', 0.07], [0.88, 0.92, '#3C78E8', 0.09], [0.75, 0.83, '#4A88F5', 0.11], [0.62, 0.73, '#5E9CFF', 0.13], [0.49, 0.62, '#86B6FF', 0.16], [0.36, 0.5, '#B4D2FF', 0.2], [0.23, 0.37, '#FFFFFF', 0.26]].forEach(([kw, kh, col, k], i) => {
    const m = FLAMES.next(); if (!m) return; m.visible = true; const f = 1 + 0.06 * Math.sin(t * 11 + i) + 0.04 * Math.sin(t * 17.3 + 2 * i);
    m.position.copy(V(x, y, 0)); m.scale.set(w * kw * U * (2 - f), h * kh * U * f, w * kw * U * (2 - f)); m.rotation.z = 0.03 * Math.sin(t * 6.1 + i * 0.4); m.material.color.setRGB(...glowInk(col, k * a));
  });
}
const balP = Array.from({length: 41}, (_, i) => { const th = Math.PI * i / 40, y = -Math.cos(th), r = Math.sin(th) * (y < 0 ? 1 - 0.16 * y * y : 1); return new THREE.Vector2(Math.max(0.0005, r), y < 0 ? y * 1.16 : y); });
const BALN = pool('balloon', 4, () => { const g = new THREE.LatheGeometry(balP, 64); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); const m = new THREE.Mesh(g, flatMat('#ffffff', {opacity: 0.2, side: THREE.FrontSide})); m.material.vertexColors = true; return m; });
/** 풍선: 가운데 (x, y), 반지름 R px, 색 [어두운 쪽, 밝은 쪽]. 꼭지와 실까지. 조명과 가장자리 밝기는 꼭짓점 색에 굽는다. */
export function balloon(x, y, R, cols, t, a = 1) {
  if (a <= 0.01) return; const m = BALN.next(); if (!m) return; CD.setFromMatrixColumn(cam.matrixWorld, 2);
  const nr = m.geometry.attributes.normal.array, c = m.geometry.attributes.color.array, pal = Array.from({length: 25}, (_, k) => ink(mixHex(cols[0], cols[1], k / 24)));
  for (let i = 0; i < c.length; i += 3) { const kl = Math.max(0, -0.42 * nr[i] + 0.75 * nr[i + 1] + 0.51 * nr[i + 2]), rim = Math.pow(1 - Math.abs(nr[i] * CD.x + nr[i + 1] * CD.y + nr[i + 2] * CD.z), 1.8), p = pal[Math.round(clamp(0.12 + 0.35 * kl + 0.95 * rim) * 24)]; c[i] = p[0]; c[i + 1] = p[1]; c[i + 2] = p[2]; }
  m.visible = true; m.material.opacity = 0.36 * a; m.material.transparent = true; m.material.depthWrite = false; m.userData.sortBias = 6; m.position.copy(V(x, y, 0)); m.scale.set(R * U, R * U, R * U);
  const h = ball(V(x - R * 0.42, y - R * 0.55, R * 0.72), 46, '#FFFFFF', 0.16 * a, {rough: 1, bias: -8}); if (h) { h.scale.set(0.2, 0.5, 0.1); h.rotation.z = -0.65; }
  const k = CONES.next(); if (k) { setM(k, cols[1], a, {rough: 0.6}); k.position.copy(V(x, y + R * 1.16 + 9, 0)); k.quaternion.identity(); k.scale.set(15 * U, 26 * U, 15 * U); }
  const pts = []; for (let i = 0; i <= 14; i++) { const q = i / 14; pts.push(V(x + 10 * Math.sin(q * 5 + t * 1.2) * q, y + R * 1.16 + 20 + q * 90, 0)); } polyline(pts, 3, '#A3A19B', 0.8 * a);
}
/** 헬륨 핵(양성자 둘·중성자 둘) — 구름 위에 얹는다 */
export function heCore(p, r, a = 1) { [[-1, 1, 0, 1], [1, 1, 0.3, 0], [-1, -1, 0.3, 0], [1, -1, 0, 1]].forEach(([x, y, z, q]) => ball(new THREE.Vector3(p.x + x * r * 0.62 * U, p.y + y * r * 0.62 * U, p.z + z * r * U), r, q ? '#E8662C' : '#A09B93', Math.min(a, 0.998), {rough: 0.5, bias: -6})); }
export {glowMat};
