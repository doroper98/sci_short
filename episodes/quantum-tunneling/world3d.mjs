// 69 양자 터널링 — 3D 무대. 나선(복소 파동함수)·뒷벽의 그림자·벽(판)·양성자·에너지 언덕·원자핵·암모니아·점은 모두 three.js 메시(drawThree).
// 93 원자 모형 world3d.mjs 의 자와 도구(V, 공·막대·고리·판 묶음)를 옮기고 관(Tube)·그림자 면(Fill)·언덕(hill)·확대(zoom)를 더했다.
// V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). 긴 축 x = 위치, y = 실수부, z(보는 쪽) = 허수부, 뒷벽은 z = BACK.
// 빛나는 것(glowMat → HDR 빛 지도)은 파동(나선·그림자)과 합쳐질 때 나오는 빛, 발견된 순간의 번쩍임뿐.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
const RIGHT = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);

/** 카메라: 세계의 pivot(화면 px, z)을 화면의 at 자리에 둔 채 yaw·pitch 만큼 돌리고 zoom 배로 당긴다. */
export function aim(yaw = 0, pitch = 0, pivot = [540, 880, 0], zoom = 1, at = null) {
  const pv = V(pivot[0], pivot[1], pivot[2] || 0), q = at || [pivot[0], pivot[1]];
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST / zoom); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  cam.position.addScaledVector(right, -(q[0] - 540) * U / zoom).addScaledVector(up, -(960 - q[1]) * U / zoom); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
}

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { for (const c of clouds) c.end(); return drawThree(stage, scene, cam, {...o, rect: o.rect ?? [0, 430, 1080, 830]}); }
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

// ---- 점 무리: 카메라를 보는 작은 육각 판 n 개를 한 메시로 ---------------------------------------------------------
const clouds = [], HEX = Array.from({length: 6}, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)]);
class Cloud {
  constructor(n, material, parent) {
    this.n = n; this.k = 0; const g = new THREE.BufferGeometry(), M = 6;
    this.pos = new Float32Array(n * M * 3); this.col = new Float32Array(n * M * 3); const nor = new Float32Array(n * M * 3); for (let i = 0; i < n * M; i++) nor[i * 3 + 2] = 1;
    const idx = new Uint32Array(n * 12); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) idx.set([i * M, i * M + j + 1, i * M + j + 2], i * 12 + j * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100); material.vertexColors = true;
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; parent.add(this.mesh); clouds.push(this);
  }
  begin() { this.k = 0; }
  add(p, r, c) {
    if (this.k >= this.n) return; const o = this.k++ * 18, s = r * U;
    HEX.forEach(([a, b], j) => { const q = o + j * 3; this.pos[q] = p.x + (RIGHT.x * a + UP.x * b) * s; this.pos[q + 1] = p.y + (RIGHT.y * a + UP.y * b) * s; this.pos[q + 2] = p.z + (RIGHT.z * a + UP.z * b) * s; this.col[q] = c[0]; this.col[q + 1] = c[1]; this.col[q + 2] = c[2]; });
  }
  end() { this.pos.fill(0, this.k * 18); }
}
export const dots = new Cloud(1200, flatMat('#ffffff'), group('dots'));
/** 프레임 시작: aim() 뒤에 부른다. */
export function reset() { for (const c of clouds) c.begin(); for (const p of POOLS) p.reset(); }

// ---- 공 -----------------------------------------------------------------------------------------------------
const POOLS = [];
function pool(name, n, make, hide = m => { m.visible = false; }) {
  const G = group(name), items = Array.from({length: n}, () => { const m = make(); m.visible = false; G.add(m); return m; });
  const P = {G, items, k: 0, next() { return P.k < items.length ? items[P.k++] : null; }, reset() { P.k = 0; items.forEach(hide); }};
  POOLS.push(P); return P;
}
const sphere = new THREE.SphereGeometry(1, 20, 14);
const BALLS = pool('balls', 220, () => new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.6})));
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

// ---- 관: 점 줄을 따라가는 관(나선·그림자 줄·곡선) ------------------------------------------------------------------
export class Tube {
  constructor(name, n, sides, material) {
    this.n = n; this.s = sides; const g = new THREE.BufferGeometry(), N = n * sides;
    this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); const idx = new Uint32Array((n - 1) * sides * 6); let q = 0;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c; }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    material.side = THREE.DoubleSide; this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; (groups[name] || group(name)).add(this.mesh); this.P = new Float64Array(n * 3);
  }
  /** P(i, out) 가 세계 점, rad(i) 가 반지름 px. */
  set(P, rad) {
    const {n, s, pos, nor} = this, C = this.P, o = [0, 0, 0]; for (let i = 0; i < n; i++) { P(i, o); C[i * 3] = o[0]; C[i * 3 + 1] = o[1]; C[i * 3 + 2] = o[2]; }
    let nx = 0, ny = 0.6, nz = 0.8;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3; let tx = C[b] - C[a], ty = C[b + 1] - C[a + 1], tz = C[b + 2] - C[a + 2]; const L = Math.hypot(tx, ty, tz) || 1; tx /= L; ty /= L; tz /= L;
      const k = nx * tx + ny * ty + nz * tz; nx -= k * tx; ny -= k * ty; nz -= k * tz; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, r = rad(i) * U;
      for (let j = 0; j < s; j++) { const th = j / s * 6.28318, c = Math.cos(th), d = Math.sin(th), q = (i * s + j) * 3, X = nx * c + bx * d, Y = ny * c + by * d, Z = nz * c + bz * d;
        nor[q] = X; nor[q + 1] = Y; nor[q + 2] = Z; pos[q] = C[i * 3] + X * r; pos[q + 1] = C[i * 3 + 1] + Y * r; pos[q + 2] = C[i * 3 + 2] + Z * r; }
    }
  }
}
// ---- 띠: 축과 곡선 사이의 면(그림자) ------------------------------------------------------------------------------
export class Fill {
  constructor(name, n, material) {
    this.n = n; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); const nor = new Float32Array(n * 6); for (let i = 0; i < n * 2; i++) nor[i * 3 + 2] = 1;
    const idx = new Uint32Array((n - 1) * 6); for (let i = 0; i < n - 1; i++) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    material.side = THREE.DoubleSide; this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; (groups[name] || group(name)).add(this.mesh);
  }
  set(A, B) { const o = [0, 0, 0]; for (let i = 0; i < this.n; i++) { A(i, o); this.pos.set(o, i * 6); B(i, o); this.pos.set(o, i * 6 + 3); } }
}

// ---- 파동 무대: 축(위치) · 나선 · 살(축에서 나선까지) · 뒷벽 · 그림자 ------------------------------------------------------
export const BACK = -250, M = 361;
const WAVE = '#6FBDF2', WAVEHI = '#CDEBFF';
const helix = new Tube('helix', M, 6, mat(WAVE, {roughness: 0.55, emissive: WAVE, emissiveIntensity: 0.22}));
const helixGlow = new Tube('helix', M, 5, glowMat(WAVEHI, 0.22));
const spokeN = 91, SP = new Fill('spokes', spokeN * 4, flatMat('#7FB4D8', {opacity: 0.3})); SP.mesh.material.transparent = true; SP.mesh.material.depthWrite = false;
const shLine = new Tube('shadow', M, 5, mat(WAVE, {roughness: 0.8, emissive: WAVE, emissiveIntensity: 0.15})), shGlow = new Tube('shadow', M, 4, glowMat(WAVEHI, 0.16));
const shFill = new Fill('shadow', M, flatMat('#3E7FB0', {opacity: 0.34})); shFill.mesh.material.transparent = true; shFill.mesh.material.depthWrite = false;
// 뒷벽은 빛을 받지 않는 평평한 판(반투명 경로): 넓은 불투명 면의 가림·심도 계산을 빼 렌더가 약 3배 빠르다
const backM = flatMat('#6A6D7C', {opacity: 0.5}), backG = group('back'), backMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backM); backMesh.userData.sortBias = 20; backG.add(backMesh);
const gridM = flatMat('#5B5F6B', {opacity: 0.55}); for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), gridM); m.userData.grid = i; backG.add(m); }
/** 뒷벽: 가로 x0..x1, 세로 y0..y1(px). 눈금줄은 step px. */
export function backWall(x0, x1, y0, y1, step = 90, op = 0.5) {
  backM.opacity = op;
  const c = V((x0 + x1) / 2, (y0 + y1) / 2, BACK - 6); backMesh.position.copy(c); backMesh.scale.set((x1 - x0) * U, (y1 - y0) * U, 1);
  let k = 1; const kids = backG.children; for (let i = 1; i < kids.length; i++) kids[i].visible = false;
  const put = (x, y, w, h) => { const m = kids[k++]; if (!m) return; m.visible = true; m.position.copy(V(x, y, BACK - 4)); m.scale.set(w * U, h * U, 0.01); };
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) put(x, (y0 + y1) / 2, 1.6, y1 - y0);
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) put((x0 + x1) / 2, y, x1 - x0, 1.6);
}
/** 파동을 그린다: psi = [re, im]×M, xOf(i) = 화면 px, ay = 축의 y px, R = |ψ| 1 의 px. o.r 관 굵기, o.vis(x) 0..1 끝 흐림(굵기로). */
export function wave(psi, xOf, ay, R, o = {}) {
  const r = o.r ?? 6, sr = o.sr ?? 4.5, k = o.amp ?? 1, X = i => (xOf(i) - 540) * U, Y0 = (960 - ay) * U, B = BACK * U, vis = o.vis || (() => 1);
  const at = (i, q) => { q[0] = X(i); q[1] = Y0 + psi[2 * i] * R * k * U; q[2] = psi[2 * i + 1] * R * k * U * (o.im ?? 1); };
  helix.set(at, i => r * vis(xOf(i))); helixGlow.set(at, i => (r + 1.2) * vis(xOf(i)));
  const sh = (i, q) => { q[0] = X(i); q[1] = Y0 + psi[2 * i] * R * k * U; q[2] = B + 0.03; };
  shLine.set(sh, i => sr * vis(xOf(i))); shGlow.set(sh, i => (sr + 1) * vis(xOf(i))); shFill.set((i, q) => { q[0] = X(i); q[1] = Y0; q[2] = B; }, (i, q) => { sh(i, q); q[2] = B; });
  // 살: 넷 중 셋째·넷째 점을 접어 살과 살 사이를 잇지 않는다
  const w = 0.012, sx = i => { const f = i & 3, j = Math.min(M - 1, ((i >> 2) + (f === 3 ? 1 : 0)) * 4); return [j, X(j) + (f === 1 || f === 2 ? w : -w), f < 2]; };
  SP.set((i, q) => { q[0] = sx(i)[1]; q[1] = Y0; q[2] = 0; }, (i, q) => { const [j, x, up] = sx(i); if (up && vis(xOf(j)) > 0.05) at(j, q); else { q[1] = Y0; q[2] = 0; } q[0] = x; });
}
/** 벽(에너지 벽을 나타내는 반투명 판): x px 부터 폭 w px. 뒷벽까지 이어진다. */
export function barrier(x, w, ay, h, a = 0.42, color = '#E08A5B', o = {}) { return slab(V(x + w / 2, ay, o.z ?? -20), w, h, o.dep ?? 440, color, a, {rough: 0.85}); }

// ---- 에너지 언덕: 가운데 양성자가 만드는 밀어내는 벽(높이 ∝ 1/거리), 가운데는 핵력의 우물 ------------------------------------------
const HN = 40, HA = 72, hillGeo = new THREE.BufferGeometry(), hp = new Float32Array((HN + 1) * (HA + 1) * 3), hnr = new Float32Array(hp.length), hc = new Float32Array(hp.length), hi = [];
for (let i = 0; i < HN; i++) for (let j = 0; j < HA; j++) { const a = i * (HA + 1) + j, b = a + 1, c = a + HA + 1, d = c + 1; hi.push(a, b, c, b, d, c); }
hillGeo.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hillGeo.setAttribute('normal', new THREE.BufferAttribute(hnr, 3)); hillGeo.setAttribute('color', new THREE.BufferAttribute(hc, 3)); hillGeo.setIndex(hi); hillGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
const hillMesh = new THREE.Mesh(hillGeo, mat('#ffffff', {roughness: 0.9, vertexColors: true, side: THREE.DoubleSide})); hillMesh.frustumCulled = false; group('hill').add(hillMesh);
export const HILL = {rw: 34, rMax: 470, h: 330, y: 1130};
/** 언덕의 높이(px): 가운데에서 r px. */
export const hillH = (r, k = 1) => { const H = HILL.h * k; return r < HILL.rw ? H * (r / HILL.rw) ** 3 * 0.98 : H * HILL.rw / r * (1 + 0) ; };
const c0 = new THREE.Color('#3A3C45'), c1 = new THREE.Color('#D9804F'), cc = new THREE.Color();
export function hill(cx, k = 1, cut = 0, alpha = 1) {
  hillMesh.material.opacity = alpha; hillMesh.material.transparent = alpha < 0.999; hillMesh.material.depthWrite = alpha >= 0.999;
  let q = 0; for (let i = 0; i <= HN; i++) { const f = i / HN, r = i < 12 ? HILL.rw * i / 12 : HILL.rw + (HILL.rMax - HILL.rw) * ((i - 12) / (HN - 12)) ** 1.7, h = hillH(r, k);
    for (let j = 0; j <= HA; j++) { const th = cut + (6.28318 - 2 * cut) * j / HA + Math.PI / 2, p = V(cx + Math.cos(th) * r, HILL.y - h, Math.sin(th) * r); hp[q] = p.x; hp[q + 1] = p.y; hp[q + 2] = p.z; cc.copy(c0).lerp(c1, Math.min(1, Math.max(0, (h / HILL.h - 0.06) / 0.94) ** 0.9)); if (i % 4 === 0 && i > 12) cc.multiplyScalar(1.35); hc[q] = cc.r; hc[q + 1] = cc.g; hc[q + 2] = cc.b; q += 3; } }
  hillGeo.computeVertexNormals();
}

// ---- 태양 · 번쩍임 · 우물 곡선 --------------------------------------------------------------------------------
const sunG = group('sun'), sunM = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat('#F0A24A', {roughness: 1, emissive: '#F08A30', emissiveIntensity: 0.9})), sunH = [1.08, 1.2, 1.36].map((k, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), glowMat('#FFB25E', [0.10, 0.05, 0.028][i], {side: THREE.FrontSide})); m.userData.k = k; return m; });
sunG.add(sunM, ...sunH);
export function sun(p, r, glow = 1) { sunM.position.copy(p); sunM.scale.setScalar(r * U); sunH.forEach((m, i) => { m.position.copy(p); m.scale.setScalar(r * U * m.userData.k); m.material.color.set('#FFB25E').multiplyScalar([0.10, 0.05, 0.028][i] * glow); }); }
const FL = pool('flash', 24, () => { const m = new THREE.Mesh(sphere, glowMat('#FFE2B8', 0.4)); return m; });
/** 빛: 세계 점 p, 반지름 r, 세기 a — 합쳐질 때의 빛·발견된 순간. */
export function flash(p, r, a, color = '#FFE2B8') { if (a <= 0.01) return; for (const [k, q] of [[1, 0.16], [0.6, 0.3], [0.32, 0.7]]) { const m = FL.next(); if (!m) return; m.visible = true; m.position.copy(p); m.scale.setScalar(r * k * U); m.material.color.set(color).multiplyScalar(q * a); } }
const HILO = [new Tube('curve', 121, 6, mat('#C9C6C0', {roughness: 0.8})), new Tube('curve', 121, 6, mat(WAVE, {roughness: 0.7, emissive: WAVE, emissiveIntensity: 0.25}))];
/** 곡선 관 k 번: f(u) → [x, y, z] px (u 0..1). */
export function curve(k, f, r) { HILO[k].set((i, q) => { const p = f(i / 120), v = V(p[0], p[1], p[2] || 0); q[0] = v.x; q[1] = v.y; q[2] = v.z; }, () => r); }
const coneT = [0, 1, 2].map(() => new Tube('cones', 81, 14, mat(WAVE, {roughness: 0.6, emissive: WAVE, emissiveIntensity: 0.2})));
/** 굵기가 바뀌는 관(파동의 굵기): k 번, x0..x1 px, y, 굵기 f(u) px. */
export function cone(k, x0, x1, y, f) { coneT[k].set((i, q) => { const v = V(x0 + (x1 - x0) * i / 80, y, 0); q[0] = v.x; q[1] = v.y; q[2] = v.z; }, i => Math.max(0.05, f(i / 80))); }
