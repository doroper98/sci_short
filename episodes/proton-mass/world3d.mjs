// 118 양성자의 질량 — 3D 무대. 93 원자 모형 → 119 수소 분자 world3d.mjs 의 도구를 옮겨 와 이 편의 물체를 더했다. 모두 three.js 메시이고 drawThree 로 그린다.
// V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에 붙인 채 카메라를 돌린다.
// 이 편에서 더한 것: 양성자(proton — 껍질 · 소용돌이치는 에너지 점 · 쿼크 셋 · 글루온 끈), 블록 벽(blocks), 거울 상자(mirrorBox),
//   용수철 저울(springScale), 물결 띠(ribbon), 화살표(arrow3), 사람(person), 격자(lattice).
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘): 갇힌 에너지(글루온 끈 · 밝은 점)와 거울 상자 속 빛. 쿼크 · 껍질 · 블록 · 저울 · 사람은 무광.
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
export const dots = new SoftDots(16000, DOTG);
/** 빛(더해지는 빛, HDR) — 갇힌 에너지의 밝은 점, 빛 알갱이 */
export const glows = new SoftDots(2400, GLOWG, glowMat('#ffffff', 1));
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
const BALLS = pool('balls', 140, () => new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.6})));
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

// ---- 격자 면: 물결 띠 ----------------------------------------------------------------------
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

/** 에너지 관: 밑 y1 · 위 y0, 채움 f 0..1(난색, 무광) */
export function tube(x, y0, y1, f, a = 1, r = 30, color = '#E8763A') {
  if (a <= 0.01) return; const H = y1 - y0;
  cyl(V(x, y1 + 12, 0), V(x, y1, 0), r + 12, '#4A4C55', a, {rough: 0.7}); cyl(V(x, y1, 0), V(x, y1 - Math.max(3, H * clamp(f)), 0), r - 6, color, a, {rough: 0.55});
  cyl(V(x, y1, 0), V(x, y0, 0), r, '#B9C6D6', 0.16 * a, {rough: 0.35, bias: -1}); ring(V(x, y0, 0), r, 4, '#8D97A6', 0.8 * a, [90, 0, 0]);
}

// ---- 양성자 ---------------------------------------------------------------------------------------------------------
import {FIELD, NF, flow, quarkAt, BODY, NB} from './model.mjs';
import {buildBody} from './body.mjs';
export const QCOL = ['#5FA6EA', '#5FA6EA', '#3FC0B4'];   // 업 · 업 · 다운
const E3 = ['#7A3414', '#C85A24', '#F08A48', '#FFC592'].map(c => ink(c));
const T3 = [0, 0, 0];
/** 에너지 점: 중심 c(px), 반지름 R(px). n 개, 진하기 a, 밝은 점 비율 lit. map(i, out) 으로 자리를 바꿀 수 있다(out = 단위 공 안 자리). */
export function energy(c, R, t, o = {}) {
  const n = Math.min(NF, o.n ?? 5200), a = o.a ?? 1, r = o.r ?? 3.2, sp = o.speed ?? 1, k = R * U, x0 = (c[0] - 540) * U, y0 = (960 - c[1]) * U, z0 = (c[2] ?? 0) * U, litK = o.lit ?? 1;
  if (a <= 0.02) return;
  for (let i = 0; i < n; i++) {
    flow(i, t * sp, T3); if (o.map && o.map(i, T3) === false) continue;
    const q = clamp((T3[2] + 1) * 0.5), e = FIELD[i * 5 + 3], s = r * (0.7 + 0.6 * e) * a;
    if (s < 0.4) continue;
    dots.add(x0 + T3[0] * k, y0 + T3[1] * k, z0 + T3[2] * k, s, E3[Math.min(3, Math.floor(q * 2.2 + e * 1.8))]);
    if (litK > 0 && i % 7 === 0) glows.add(x0 + T3[0] * k, y0 + T3[1] * k, z0 + T3[2] * k, s * 2.1, GL[Math.round(clamp(litK * a) * 10)]);
  }
}
const GL = Array.from({length: 11}, (_, i) => glowInk('#FF9A4E', 0.34 * i / 10));
/** 글루온 끈: 세계 점 p → q, 떨림. 빛(에너지). tension 1 = 팽팽(곧고 밝음) */
export function gluon(p, q, t, o = {}) {
  const a = o.a ?? 1; if (a <= 0.02) return; const n = 26, amp = (o.amp ?? 16) * U, d = new THREE.Vector3().subVectors(q, p), L = d.length(); if (L < 0.02) return; d.normalize();
  const s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0.2, 0.3, 1)).normalize(), u = new THREE.Vector3().crossVectors(d, s), pts = [], turns = o.turns ?? 4;
  for (let i = 0; i <= n; i++) { const f = i / n, e = Math.sin(Math.PI * f), th = f * turns * 6.2832 - t * 9 + (o.ph ?? 0); pts.push(p.clone().addScaledVector(d, L * f).addScaledVector(s, amp * e * Math.cos(th)).addScaledVector(u, amp * e * Math.sin(th))); }
  polyline(pts, (o.w ?? 7) * 2.1, '#E8662C', 0.34 * a, true); polyline(pts, o.w ?? 7, '#FFB070', a, true);
}
/** 양성자 한 벌: c 중심 px, R 반지름 px. shell 0..1(무광 껍질), open 0..1(속이 보이는 정도). 쿼크의 세계 자리 셋을 돌려준다. */
export function proton(c, R, t, o = {}) {
  const a = o.a ?? 1, open = o.open ?? 1, z = c[2] ?? 0, pc = V(c[0], c[1], z);
  if (open < 0.995) ball(pc, R * (o.shellR ?? 1), o.col ?? '#D2632C', a * (1 - open), {rough: 0.62});
  if (open > 0.02 && (o.glass ?? 1) > 0.01) ball(pc, R * 1.03, '#F0A070', (o.glassA ?? 0.13) * a * open * (o.glass ?? 1), {rough: 0.4, bias: 3});
  const Q = [0, 1, 2].map(k => { const q = o.quarks ? o.quarks[k] : quarkAt(k, t * (o.qs ?? 1)); return new THREE.Vector3(pc.x + q[0] * R * U, pc.y + q[1] * R * U, pc.z + q[2] * R * U); });
  if (open > 0.02) {
    energy(c, R * 0.98, t, {a: a * open * (o.e ?? 1), n: o.n, r: o.r, speed: o.speed, lit: o.lit, map: o.map});
    const qa = a * open * (o.q ?? 1);
    if (qa > 0.02) {
      const J = Q[0].clone().add(Q[1]).add(Q[2]).multiplyScalar(1 / 3), g = o.g ?? 1;
      if (g > 0.02) Q.forEach((q, k) => gluon(q, J, t, {a: g * qa, amp: R * 0.05, w: Math.max(3, R * 0.02), ph: k * 2.1}));
      Q.forEach((q, k) => ball(q, (o.qr ?? 0.1) * R, QCOL[k], Math.min(0.998, qa), {rough: 0.42, bias: -6}));
    }
  }
  return Q;
}

// ---- 블록 벽: 10 × 10. at(i) → {p: 세계 점, s: 한 변 px, c: '#hex', a, ry} --------------------------------------------------

const BLK = pool('blocks', 104, () => new THREE.Mesh(boxG, mat('#ffffff', {roughness: 0.7})));
export function block(p, s, color, a = 1, ry = 0, rx = 0) {
  if (a <= 0.02 || s < 0.5) return; const m = BLK.next(); if (!m) return; m.visible = true; m.position.copy(p); m.scale.setScalar(s * U); m.rotation.set(rx, ry, 0);
  m.material.color.set(color); m.material.opacity = a; m.material.transparent = a < 0.999; m.material.depthWrite = a >= 0.999;
}

// ---- 용수철 저울 · 거울 상자 -----------------------------------------------------------------------------------------------
/** 저울: 받침 (x, y1) 위 용수철, 접시 높이 y. 접시 반지름 r */
export function springScale(x, y, y1, r, a = 1) {
  cyl(V(x, y1 + 26, 0), V(x, y1, 0), r * 0.8, '#54565F', a, {rough: 0.7}); cyl(V(x, y + 16, 0), V(x, y, 0), r, '#A3A7B1', a, {rough: 0.55});
  const pts = [], n = 84, H = y1 - (y + 16); for (let i = 0; i <= n; i++) { const f = i / n, th = f * 6 * 6.2832; pts.push(V(x + Math.cos(th) * r * 0.32, y1 - H * f, Math.sin(th) * r * 0.32)); }
  for (let i = 1; i <= n; i++) bar(pts[i - 1], pts[i], 9, '#8D93A0', a);
}
const BARS = pool('bars', 260, () => new THREE.Mesh(unitCyl, mat('#ffffff', {roughness: 0.6})));
export function bar(a, b, w, color, al = 1, bias = 0) { if (al <= 0.01) return; const m = BARS.next(); if (!m) return; const d = new THREE.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-4) return; m.visible = true; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(w * U, L * 1.02, w * U); m.material.color.set(color); m.material.opacity = al; m.material.transparent = al < 0.999; m.userData.sortBias = bias; }
/** 거울 상자: 가운데 (x, y), 한 변 s px. 뒤 · 아래 면은 은빛 판, 앞은 비치는 유리, 모서리는 막대 */
export function mirrorBox(x, y, s, a = 1, lid = 1) {
  const h = s / 2; slab(V(x, y, -h), s, s, 10, '#8F9AA8', a, {rough: 0.35, metal: 0.35}); slab(V(x, y + h, 0), s, 10, s, '#9AA5B3', a, {rough: 0.35, metal: 0.35});
  slab(V(x - h, y, 0), 8, s, s, '#A9B7C6', 0.30 * a, {rough: 0.3, bias: 1}); slab(V(x + h, y, 0), 8, s, s, '#A9B7C6', 0.30 * a, {rough: 0.3, bias: 1});
  if (lid > 0.02) slab(V(x, y - h - (1 - lid) * 160, 0), s, 10, s, '#B4C0CD', 0.55 * a * lid, {rough: 0.3, bias: 1});
  const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [i, j] of e) bar(V(x + i * h, y + j * h, -h), V(x + i * h, y + j * h, h), 9, '#C9D2DC', a);
  for (const z of [-h, h]) e.forEach(([i, j], k) => { const [p, q] = e[(k + 1) % 4]; bar(V(x + i * h, y + j * h, z), V(x + p * h, y + q * h, z), 9, '#C9D2DC', a); });
}

// ---- 사람 ------------------------------------------------------------------------------------------------------------------
/** 사람: 발 가운데 (x, y) px, 키 H px. solid 0..1 옷 입은 몸(이어진 한 겹의 메시), fill 0..1 속을 채운 에너지 점. ry 는 몸을 돌리는 각 */
const MAN = (() => { const b = buildBody(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(b.col, 3)); g.setIndex(new THREE.BufferAttribute(b.idx, 1));
  const m = mat('#ffffff', {roughness: 0.8}); m.vertexColors = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false;
  group('man').add(o); return o; })();
export function person(x, y, H, t, o = {}) {
  const a = o.a ?? 1, sol = (o.solid ?? 1) * a, k = H * U, ox = (x - 540) * U, oy = (960 - y) * U, ry = o.ry ?? 0, cr = Math.cos(ry), sr = Math.sin(ry);
  MAN.visible = sol > 0.02; MAN.position.set(ox, oy, 0); MAN.scale.setScalar(k); MAN.rotation.set(0, ry, 0);
  MAN.material.opacity = sol; MAN.material.transparent = sol < 0.999; MAN.material.depthWrite = true;
  const pt = v => new THREE.Vector3(ox + (v[0] * cr + v[2] * sr) * k, oy + v[1] * k, (v[2] * cr - v[0] * sr) * k);
  const f = (o.fill ?? 0) * a; if (f > 0.02) for (let i = 0; i < NB; i++) {
    const w = 0.003 * Math.sin(t * 5 + i), v = pt([BODY[i * 3] + w, BODY[i * 3 + 1] + 0.003 * Math.cos(t * 4.3 + i * 1.7), BODY[i * 3 + 2]]), up = clamp((f * 1.25 - BODY[i * 3 + 1]) * 8); if (up <= 0.05) continue;
    dots.add(v.x, v.y, v.z, 2.9 * up, E3[1 + i % 3]); if (i % 9 === 0) glows.add(v.x, v.y, v.z, 6.5 * up, GL[8]);
  }
}
/** 격자: 가운데 (x, y), n 칸, 간격 g px. 점(무광)과 선 */
export function lattice(x, y, n, g, a = 1) {
  if (a <= 0.02) return; const h = (n - 1) / 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const A = (i - h) * g, B = (j - h) * g, L = h * g;
    for (const [p, q] of [[[A, B, -L], [A, B, L]], [[A, -L, B], [A, L, B]], [[-L, A, B], [L, A, B]]]) rod(V(x + p[0], y + p[1], p[2]), V(x + q[0], y + q[1], q[2]), 2.4, '#8D97A6', 0.42 * a);
  }
}
/** 빛 알갱이(거울 상자 · 전자 빔의 부딪힘): 자취가 있는 밝은 점 */
export function photon(trail, r = 13, a = 1) { for (let i = trail.length - 1; i >= 0; i--) { const q = 1 - i / trail.length; glows.add(trail[i].x, trail[i].y, trail[i].z, r * (0.35 + 0.65 * q) * 1.9, PH[Math.round(clamp(a * q * q) * 10)]); glows.add(trail[i].x, trail[i].y, trail[i].z, r * (0.25 + 0.55 * q), PW[Math.round(clamp(a * q * q) * 10)]); } }
const PH = Array.from({length: 11}, (_, i) => glowInk('#FFB45E', 0.7 * i / 10)), PW = Array.from({length: 11}, (_, i) => glowInk('#FFF1D8', 1.1 * i / 10));
