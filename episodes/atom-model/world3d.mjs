// 93 원자 모형 — 3D 무대(2026-12-14 사용자: "헉시 우리은하편 같은 애들도 threejs로 만들었어? threejs여야해").
// 핵·전자·궤도 고리·옛 모형(돌턴의 공, 톰슨의 덩어리)·금박·알파 입자·전자 구름의 점·그래프 판은 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 100 우리은하 world3d.mjs 와 같은 자를 쓴다:
// V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에 붙인 채 카메라를 돌린다.
// 구름의 점은 카메라를 보는 작은 네모 수천 개를 한 메시로 묶어 그린다(우리은하의 별 무리와 같은 방식).
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘)은 둘뿐: 도는 전하가 내보내는 빛(퍼지는 고리, 광자 줄기), 잰 순간 발견된 자리의 번쩍임.
// 나머지(핵·전자·궤도·구름의 점·옛 모형·금박·판)는 무광.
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
const invTM = s => { const a = Math.min(0.995, s2l(s)), A = 2.51 - 2.43 * a, B = 0.03 - 0.59 * a, C = -0.14 * a; return a <= 0 ? 0 : (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A); };
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
/** 화면에 그대로 보일 색(바탕 숯색과 a 만큼 섞음) → [r, g, b] 선형. */
export function ink(h, a = 1) {
  const key = h + '|' + Math.round(clamp(a) * 200);
  let v = CC.get(key);
  if (!v) { const c = hex3(h), q = Math.round(clamp(a) * 200) / 200; v = c.map((x, i) => invTM(x * q + BG[i] * (1 - q))); CC.set(key, v); }
  return v;
}
/** 빛(더해지는 색) — glows 구름용 선형 색. */
export const glowInk = (h, k = 1) => hex3(h).map(s => s2l(s) * k);
const flatInk = (h, a = 1, o = {}) => { const m = flatMat('#ffffff', o); m.color.setRGB(...ink(h, a)); return m; };

// ---- 점 무리: 카메라를 보는 작은 네모 n 개를 한 메시로 ---------------------------------------------------------
const clouds = [];
class Cloud {
  constructor(n, material, parent, lift = 0) {
    this.n = n; this.lift = lift; this.k = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 12);
    const nor = new Float32Array(n * 12); for (let i = 0; i < n * 4; i++) nor[i * 3 + 2] = 1;
    const idx = new Uint32Array(n * 6);
    for (let i = 0; i < n; i++) { const b = i * 4; idx.set([b, b + 1, b + 2, b, b + 2, b + 3], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    material.vertexColors = true;
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; parent.add(this.mesh);
    clouds.push(this);
  }
  begin() { this.k = 0; }
  /** 점 하나: 세계 좌표(x, y, z), 반지름 r(px), 색 c([r, g, b] 선형). */
  add(x, y, z, r, c) {
    if (this.k >= this.n) return;
    const i = this.k++, p = this.pos, q = this.col, s = r * U;
    if (this.lift) { const d = this.lift; x += (cam.position.x - x) * d; y += (cam.position.y - y) * d; z += (cam.position.z - z) * d; }
    const rx = RIGHT.x * s, ry = RIGHT.y * s, rz = RIGHT.z * s, ux = UP.x * s, uy = UP.y * s, uz = UP.z * s, o = i * 12;
    p[o] = x - rx - ux; p[o + 1] = y - ry - uy; p[o + 2] = z - rz - uz;
    p[o + 3] = x + rx - ux; p[o + 4] = y + ry - uy; p[o + 5] = z + rz - uz;
    p[o + 6] = x + rx + ux; p[o + 7] = y + ry + uy; p[o + 8] = z + rz + uz;
    p[o + 9] = x - rx + ux; p[o + 10] = y - ry + uy; p[o + 11] = z - rz + uz;
    for (let j = 0; j < 4; j++) { q[o + j * 3] = c[0]; q[o + j * 3 + 1] = c[1]; q[o + j * 3 + 2] = c[2]; }
  }
  end() { this.pos.fill(0, this.k * 12); }
}
const DOTG = group('dots'), GLOWG = group('glow');
/** 무광 점(구름의 점, 쌓인 측정 자리) */
export const dots = new Cloud(19000, flatMat('#ffffff'), DOTG);
/** 빛(더해지는 빛, HDR) — 잰 순간 발견된 자리의 번쩍임. 같은 자리에서 카메라 쪽으로 조금 띄운다. */
export const glows = new Cloud(400, glowMat('#ffffff', 1), GLOWG, 0.002);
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
const sphere = new THREE.SphereGeometry(1, 24, 16);
const BALLS = pool('balls', 48, () => new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.6})));
/** 공: 세계 점 p, 반지름 r(px), 색, 진하기(1 미만이면 반투명). */
export function ball(p, r, color, a = 1, o = {}) {
  if (a <= 0.01) return null; const m = BALLS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U, r * U * (o.sy ?? 1), r * U);
  m.material.color.set(color); m.material.roughness = o.rough ?? 0.6; m.material.opacity = a; m.material.transparent = a < 0.999;
  m.material.depthWrite = a >= 0.999;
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
