// 100 우리은하 원반의 출렁임 — 3D 무대(2026-12-14 사용자: "헉시 우리은하편 같은 애들도 threejs로 만들었어? threejs여야해").
// 은하(위에서 본 모습·옆모습)·별 무리·높이-위아래 속도 그림의 면·위성·궁수자리 왜소은하·가스 구름은 three.js 메시로 짓고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 99 압전 점화기 world3d.mjs 와 같은 자를 쓴다:
// V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에 붙인 채 카메라를 돌린다.
// 별은 model.mjs 가 주는 자리 그대로 — 작은 네모(카메라를 보는 판) 수천 개를 한 메시로 묶어 프레임마다 자리만 바꾼다.
// 빛나는 것은 둘뿐(glowMat, HDR 빛 지도에 찍힘): 은하 중심의 빛, 높이-위아래 속도 그림에서 나선의 밝은 심(별빛을 더함).
// 나머지(별 점, 위성, 왜소은하, 가스 구름, 암흑물질 덩어리)는 무광.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
cam.aspect = 1080 / 1920; cam.updateProjectionMatrix();
const RIGHT = new THREE.Vector3(), UP = new THREE.Vector3();

/** 카메라: pivot(화면 px)을 화면의 그 자리에 둔 채 yaw(좌우)·pitch(위에서 내려다봄) 만큼 돌린다. */
export function aim(yaw = 0, pitch = 0, pivot = [540, 960]) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const dx = (pivot[0] - 540) * U, dy = (960 - pivot[1]) * U;
  cam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1);
  for (const c of clouds) c.begin();
}

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. gain = 빛 지도 세기. */
export function draw(stage, o = {}) { for (const c of clouds) c.end(); return drawThree(stage, scene, cam, {rect: o.rect ?? [0, 400, 1080, 1000], ...o}); }
/** 3D 점 → 화면 px [x, y]. aim() 뒤에 쓴다. */
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
export function project(v) {
  PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true);
  const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const projPx = (x, y, z = 0) => project(V(x, y, z));

// ---- 색 -----------------------------------------------------------------------------------------------
// 무광 별 점은 빛을 받지 않는 평평한 색이고, 합성 단계의 톤 매핑(ACES)을 거꾸로 풀어 두어 화면에 의도한 sRGB 색 그대로 나온다.
// a < 1 은 바탕 숯색과 섞은 색(2D 판의 투명도와 같은 겉모습).
const BG = [0x14 / 255, 0x14 / 255, 0x16 / 255];
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const invTM = s => { const a = Math.min(0.995, s2l(s)), A = 2.51 - 2.43 * a, B = 0.03 - 0.59 * a, C = -0.14 * a; return a <= 0 ? 0 : (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A); };
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const CC = new Map();
/** 화면에 그대로 보일 색(톤 매핑 보정, 바탕과 a 만큼 섞음). 돌려주는 값은 [r, g, b] 선형. */
export function ink(h, a = 1) {
  const key = h + '|' + Math.round(clamp(a) * 200);
  let v = CC.get(key);
  if (!v) { const c = hex3(h), q = Math.round(clamp(a) * 200) / 200; v = c.map((x, i) => invTM(x * q + BG[i] * (1 - q))); CC.set(key, v); }
  return v;
}
export const mixHex = (a, b, q) => { const A = hex3(a), B = hex3(b); return '#' + A.map((x, i) => Math.round((x + (B[i] - x) * clamp(q)) * 255).toString(16).padStart(2, '0')).join(''); };
const flatInk = (h, a = 1, o = {}) => { const m = flatMat('#ffffff', o); m.color.setRGB(...ink(h, a)); return m; };

// ---- 별 무리: 카메라를 보는 작은 네모 n 개를 한 메시로 -------------------------------------------------------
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
  /** 별 하나: 세계 좌표(x, y, z), 반지름 r(px), 색 c([r, g, b] 선형). */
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
  addPx(x, y, z, r, c) { this.add((x - 540) * U, (960 - y) * U, z * U, r, c); }
  end() { this.pos.fill(0, this.k * 12); }          // 쓰지 않은 네모는 넓이 0(그리지 않음)
}
const STARG = group('stars'), GLOWG = group('glow');
/** 무광 별 점 */
export const stars = new Cloud(9000, flatMat('#ffffff'), STARG);
/** 별빛(더해지는 빛, HDR) — 같은 자리에서 카메라 쪽으로 조금 띄운다(별 점에 가려지지 않게). */
export const glows = new Cloud(9000, glowMat('#ffffff', 1), GLOWG, 0.0015);

// =====================================================================================================
// 높이-위아래 속도 그림의 면: 반투명 판 + 축(막대 + 원뿔 머리). 별은 stars 에 plane 좌표로 올린다.
// =====================================================================================================
const PLN = group('plane');
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, false), Yax = new THREE.Vector3(0, 1, 0);
function placeRod(m, a, b, w) { const d = new THREE.Vector3().subVectors(b, a), len = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Yax, d.normalize()); m.scale.set(w * U, Math.max(1e-4, len), w * U); }
const cone = new THREE.ConeGeometry(0.5, 1, 14);
const pl = {
  panel: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flatMat('#23242B', {opacity: 0.42})),
  edges: [0, 1, 2, 3].map(() => new THREE.Mesh(unitCyl, flatInk(PAL.border, 1))),
  ax: [0, 1].map(() => new THREE.Mesh(unitCyl, flatInk(PAL.grey, 0.6))),
  heads: [0, 1].map(() => new THREE.Mesh(cone, flatInk(PAL.grey, 0.6))),
};
pl.panel.userData.sortBias = 5;
for (const m of [pl.panel, ...pl.edges, ...pl.ax, ...pl.heads]) PLN.add(m);
/** 그림 면 자리: o = {cx, cy, S}(화면 px). axesA = 축 진하기(0 = 축 없음), panel = 판을 보일지. */
export function setPlane(o, {axesA = 0.6, panel = true} = {}) {
  const {cx, cy, S} = o, L = S * 1.18, P2 = S * 1.32;
  pl.panel.visible = panel; pl.panel.position.copy(V(cx, cy, -3)); pl.panel.scale.set(2 * P2 * U, 2 * P2 * U, 1);
  const cs = [[-P2, -P2], [P2, -P2], [P2, P2], [-P2, P2]];
  pl.edges.forEach((m, i) => { m.visible = panel; const a = cs[i], b = cs[(i + 1) % 4]; placeRod(m, V(cx + a[0], cy + a[1], -3), V(cx + b[0], cy + b[1], -3), 2.2); });
  const ax = axesA > 0.01;
  const mAx = flatInk(PAL.grey, axesA);
  const ends = [[V(cx - L, cy, 1), V(cx + L - 22, cy, 1), V(cx + L, cy, 1)], [V(cx, cy + L, 1), V(cx, cy - L + 22, 1), V(cx, cy - L, 1)]];
  ends.forEach(([a, b, tip], i) => {
    pl.ax[i].visible = pl.heads[i].visible = ax; pl.ax[i].material = mAx; pl.heads[i].material = mAx;
    placeRod(pl.ax[i], a, b, 3.2);
    const h = pl.heads[i], d = new THREE.Vector3().subVectors(tip, b);
    h.position.copy(b).addScaledVector(d, 0.5); h.quaternion.setFromUnitVectors(Yax, d.clone().normalize()); h.scale.set(20 * U, d.length(), 20 * U);
  });
  return {right: project(V(cx + L, cy, 0)), top: project(V(cx, cy - L, 0))};
}
/** 별 점 올리기: pts = [[x, y], …] 정규화, col = '#hex', a = 진하기, r = 반지름 px, glow = 별빛(0..1). keep(x, y) → 0..1 진하기 배수. */
export function plotStars(o, pts, col, a = 1, r = 2.6, glow = 0, keep = null) {
  const {cx, cy, S} = o, base = ink(col, a), dimC = keep ? ink(col, a * 0.26) : null, gcol = hex3(col).map(s2l), gk = clamp(glow) * 0.33;
  const gc = [gcol[0] * gk, gcol[1] * gk, gcol[2] * gk];
  for (const [x, y] of pts) {
    const px = cx + x * S, py = cy - y * S, wx = (px - 540) * U, wy = (960 - py) * U;
    const on = keep ? keep(px, py) : 1;
    stars.add(wx, wy, 0, r, on ? base : dimC);
    if (gk > 0.004 && on) glows.add(wx, wy, 0, r * 0.75, gc);
  }
}

// =====================================================================================================
// 은하: 나선팔 두 개 + 원반 + 막대 + 불룩한 중심. 은하 면은 세계의 가로면(XZ), 위가 +Y. 반지름 1 = R px.
// =====================================================================================================
const gauss = i => { const u = Math.max(1e-6, rnd(i * 2 + 1)), v = rnd(i * 2 + 2); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
export const GAL = (() => {
  const P = [];
  for (let i = 0; i < 1700; i++) {
    const arm = i % 2, u = rnd(i * 3 + 1), r = 0.12 + 0.88 * Math.pow(u, 0.8);
    const th = arm * Math.PI + Math.log(r / 0.12) / Math.tan(0.42) + (rnd(i * 5 + 2) - 0.5) * 0.55;
    const rr = r * (1 + (rnd(i * 7 + 3) - 0.5) * 0.12);
    P.push([rr * Math.cos(th), rr * Math.sin(th), gauss(i * 3 + 11) * 0.018 * (1 - 0.5 * rr), rnd(i * 11 + 4)]);
  }
  for (let i = 0; i < 520; i++) { const r = Math.sqrt(rnd(i * 13 + 5)), th = rnd(i * 17 + 6) * 6.2832; P.push([r * Math.cos(th), r * Math.sin(th), gauss(i * 5 + 77) * 0.02 * (1 - 0.5 * r), rnd(i * 19 + 7) * 0.6]); }
  for (let i = 0; i < 160; i++) { const g1 = rnd(i * 23 + 8) + rnd(i * 47 + 1) - 1, g2 = rnd(i * 29 + 9) + rnd(i * 53 + 2) - 1; P.push([g1 * 0.26, g2 * 0.07, gauss(i * 7 + 91) * 0.025, 0.75]); }
  // 불룩한 중심(옆모습에서 보이는 공 모양): 납작한 타원체
  for (let i = 0; i < 300; i++) {
    const a = gauss(i * 11 + 201), b = gauss(i * 13 + 301), c = gauss(i * 17 + 401);
    P.push([a * 0.07, b * 0.07, c * 0.045, 0.55 + 0.4 * rnd(i * 31 + 9)]);
  }
  return P;
})();
export const SUN_FACE = {r: 0.54, th: 3.0};
/** 은하 별을 stars 에 올린다. o = {cx, cy, R(px), rot, a(진하기), ripple(x) → 높이(R 단위), r(점 px)}.
 *  돌려주는 값: at(x, y, h) → 세계 점(은하 좌표, R 단위). */
export function galaxy(o) {
  const {cx, cy, R, rot = 0, a = 1, ripple = null, r = 2.1} = o, cs = Math.cos(rot), sn = Math.sin(rot), c0 = V(cx, cy, 0), k = R * U;
  const cache = new Map();
  const colOf = b => { const key = Math.round((0.35 + 0.5 * b) * a * 40); let v = cache.get(key + (b > 0.7 ? 'h' : 'l')); if (!v) { v = ink(b > 0.7 ? PAL.star : PAL.starDim, key / 40); cache.set(key + (b > 0.7 ? 'h' : 'l'), v); } return v; };
  const at = (x, y, h = 0) => { const X = x * cs - y * sn, Z = x * sn + y * cs; return new THREE.Vector3(c0.x + X * k, c0.y + h * k, c0.z + Z * k); };
  for (const [x, y, h, b] of GAL) {
    const X = x * cs - y * sn, Z = x * sn + y * cs, hh = h + (ripple ? ripple(X) : 0);
    stars.add(c0.x + X * k, c0.y + hh * k, c0.z + Z * k, r, colOf(b));
  }
  return {at, sun: at(SUN_FACE.r * Math.cos(SUN_FACE.th), SUN_FACE.r * Math.sin(SUN_FACE.th), 0)};
}
// 은하 중심의 빛: 카메라를 보는 원판, 가운데가 밝고 가장자리가 0(꼭짓점 색으로 결을 낸다). HDR 빛 지도에 찍힌다.
const COREG = group('core');
const coreMesh = (() => {
  const rings = 10, seg = 48, pos = [], colA = [], nor = [], idx = [];
  const fall = r => r < 0.4 ? 0.95 + (0.35 - 0.95) * r / 0.4 : 0.35 * (1 - (r - 0.4) / 0.6);
  for (let k = 0; k <= rings; k++) { const r = k / rings; for (let s = 0; s < seg; s++) { const th = s / seg * 6.2832; pos.push(r * Math.cos(th), r * Math.sin(th), 0); const f = Math.max(0, fall(r)); colA.push(f, f, f); nor.push(0, 0, 1); } }
  for (let k = 0; k < rings; k++) for (let s = 0; s < seg; s++) { const a = k * seg + s, b = k * seg + (s + 1) % seg, c = (k + 1) * seg + s, d = (k + 1) * seg + (s + 1) % seg; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = glowMat('#ffffff', 1); m.vertexColors = true;
  const mesh = new THREE.Mesh(g, m); COREG.add(mesh); return mesh;
})();
const CORE_LIN = new THREE.Color(PAL.core);
/** 중심 빛: 세계 점 p, 화면 반지름 rx·ry(px), 세기 k. */
export function setCore(p, rx, ry, k = 1) {
  coreMesh.position.copy(p); coreMesh.quaternion.copy(cam.quaternion); coreMesh.scale.set(rx * U, ry * U, 1);
  coreMesh.material.color.copy(CORE_LIN).multiplyScalar(k);
}
// 가운데 면(옆모습에서 보이는 얇고 투명한 원판)과 그 테두리
const MIDG = group('mid');
const midDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), flatMat('#5BA8F0', {opacity: 0.1})); MIDG.add(midDisc);
const midRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.003, 4, 96).rotateX(Math.PI / 2), flatMat('#5BA8F0', {opacity: 0.45})); MIDG.add(midRim);
midDisc.userData.sortBias = 8;
export function setMid(p, R, a = 1) { for (const m of [midDisc, midRim]) { m.position.copy(p); m.scale.set(R * U, R * U, R * U); } midDisc.material.opacity = 0.1 * a; midRim.material.opacity = 0.45 * a; midRim.scale.set(R * U, R * U, R * U); }

// ---- 공(별·태양·암흑물질 덩어리) --------------------------------------------------------------------------
const BALLG = group('balls');
const sphere = new THREE.SphereGeometry(1, 20, 14);
const balls = Array.from({length: 24}, () => { const m = new THREE.Mesh(sphere, mat('#ffffff', {roughness: 0.55})); m.visible = false; BALLG.add(m); return m; });
let nBall = 0;
export function resetBalls() { nBall = 0; for (const b of balls) b.visible = false; }
/** 공 하나: 세계 점 p, 반지름 r(px), 색, 진하기(1 미만이면 반투명). sy = 세로 배율(납작하게). */
export function ball(p, r, color, a = 1, o = {}) {
  if (nBall >= balls.length || a <= 0.01) return null;
  const m = balls[nBall++]; m.visible = true; m.position.copy(p); m.scale.set(r * U, r * U * (o.sy ?? 1), r * U);
  m.material.color.set(color); m.material.roughness = o.rough ?? 0.55; m.material.opacity = a; m.material.transparent = a < 0.999;
  if (o.emissive) { m.material.emissive.set(o.emissive); m.material.emissiveIntensity = o.ei ?? 0.4; } else m.material.emissive.setRGB(0, 0, 0);
  return m;
}

// ---- 고리(위상 그림의 궤도 고리, 원반을 지날 때 퍼지는 물결) ----------------------------------------------------
const RINGG = group('rings');
const torus = new THREE.TorusGeometry(1, 1, 5, 96);
const rings = Array.from({length: 6}, () => { const m = new THREE.Mesh(torus, flatMat('#ffffff', {opacity: 0.5})); m.visible = false; RINGG.add(m); return m; });
let nRing = 0;
export function resetRings() { nRing = 0; for (const r of rings) r.visible = false; }
/** 고리: 중심 p, 반지름 R(px), 굵기 w(px), 색, 진하기, flat = 가로면에 눕힘(아니면 화면 면 z = 상수). */
export function ringAt(p, R, w, color, a = 1, flat = false) {
  if (nRing >= rings.length || a <= 0.01) return;
  const m = rings[nRing++]; m.visible = true; m.position.copy(p);
  m.rotation.set(flat ? Math.PI / 2 : 0, 0, 0); m.scale.set(1, 1, 1);
  m.geometry = torusFor(R, w);      // 관 반지름 = w/2 px(반지름과 따로)
  m.material.color.setRGB(...ink(color, 1)); m.material.opacity = clamp(a); m.material.transparent = true;
}
const TCACHE = new Map();
function torusFor(R, w) { const key = Math.round(R) + ':' + Math.round(w * 2); let g = TCACHE.get(key); if (!g) { g = new THREE.TorusGeometry(Math.round(R) * U, Math.round(w * 2) / 4 * U, 5, 120); TCACHE.set(key, g); if (TCACHE.size > 400) TCACHE.delete(TCACHE.keys().next().value); } return g; }

// ---- 막대·판(위 띠의 원반 단면, 두 갈래 비교의 원반) -------------------------------------------------------
const SLABG = group('slabs');
const boxG = new THREE.BoxGeometry(1, 1, 1);
const slabs = Array.from({length: 4}, () => { const m = new THREE.Mesh(boxG, mat('#ffffff', {roughness: 0.8})); m.visible = false; SLABG.add(m); return m; });
let nSlab = 0;
export function resetSlabs() { nSlab = 0; for (const s of slabs) s.visible = false; }
/** 판: 중심 p, 크기 w·h·d(px), 색, 진하기, flat = 빛 없이 평평한 색. */
export function slab(p, w, h, d, color, a = 1, flat = false) {
  if (nSlab >= slabs.length || a <= 0.01) return;
  const m = slabs[nSlab++]; m.visible = true; m.position.copy(p); m.scale.set(w * U, h * U, d * U);
  m.material = flat ? flatInk(color, 1, {opacity: a}) : mat(color, {roughness: 0.8, opacity: a});
  if (a < 0.999) m.material.transparent = true;
}

// =====================================================================================================
// 가이아 위성: 넓은 햇빛 가리개(12각 치마) + 원통 몸통 + 망원경 구멍. 천천히 제자리에서 돈다.
// =====================================================================================================
const GAIA = group('gaia');
const gaia = {};
{
  const shieldM = mat('#25303A', {roughness: 0.55, metalness: 0.25}), rimM = mat('#5C7286', {roughness: 0.5, metalness: 0.3});
  gaia.shield = new THREE.Mesh(new THREE.CylinderGeometry(150 * U, 150 * U, 7 * U, 12), shieldM); GAIA.add(gaia.shield);
  for (let k = 0; k < 12; k++) { const th = (k + 0.5) / 12 * 6.2832, r = new THREE.Mesh(boxG, rimM); r.scale.set(142 * U, 2.5 * U, 3 * U); r.position.set(Math.cos(th) * 75 * U, 4.5 * U, Math.sin(th) * 75 * U); r.rotation.y = -th; GAIA.add(r); }
  gaia.rim = new THREE.Mesh(new THREE.TorusGeometry(150 * U, 2.2 * U, 4, 12).rotateX(Math.PI / 2), rimM); GAIA.add(gaia.rim);
  gaia.body = new THREE.Mesh(new THREE.CylinderGeometry(46 * U, 50 * U, 112 * U, 24), mat('#3B3D44', {roughness: 0.6, metalness: 0.2})); gaia.body.position.y = 60 * U; GAIA.add(gaia.body);
  gaia.top = new THREE.Mesh(new THREE.CylinderGeometry(40 * U, 46 * U, 10 * U, 24), mat('#4A4D55', {roughness: 0.6})); gaia.top.position.y = 121 * U; GAIA.add(gaia.top);
  for (const ang of [0.35, -0.35]) {
    const ap = new THREE.Group(); ap.rotation.y = ang;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(15 * U, 15 * U, 8 * U, 24).rotateX(Math.PI / 2), mat('#121317', {roughness: 0.9}));
    hole.position.set(0, 88 * U, 47 * U); ap.add(hole);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(16 * U, 2.4 * U, 6, 32), flatInk(PAL.coolHi, 1)); lip.position.set(0, 88 * U, 51 * U); ap.add(lip);
    GAIA.add(ap);
  }
}
/** 위성 자리: 햇빛 가리개 가운데가 화면 (x, y) z 깊이, 배율 s, 돈 각 spin(라디안). 돌려주는 값: 망원경 자리 px. */
export function setGaia(x, y, s, spin, z = 60) {
  GAIA.position.copy(V(x, y, z)); GAIA.scale.setScalar(s); GAIA.rotation.set(0.08, spin, 0); GAIA.updateMatrixWorld(true);
  return project(GAIA.localToWorld(new THREE.Vector3(0, 88 * U, 52 * U)));
}

// =====================================================================================================
// 가스 구름(fade): 반투명 공 두 겹. 암흑물질 덩어리(doubt)도 같은 공을 쓴다(ball).
// =====================================================================================================
const GASG = group('gas');
// 12-15: 공 두 겹은 가장자리가 딱딱해 보였다 → 크기를 줄여 가며 옅은 공 여섯 겹을 겹쳐 가장자리를 부드럽게 흐린다.
const GAS_LAYERS = [[1.0, 0.05], [0.86, 0.06], [0.72, 0.07], [0.58, 0.08], [0.44, 0.09], [0.3, 0.1]];
const gas = Array.from({length: 5}, () => { const g = new THREE.Group(); GAS_LAYERS.forEach(([k, o], j) => { const m = new THREE.Mesh(sphere, mat(j < 3 ? '#6E6A72' : '#7A7680', {roughness: 1, opacity: o})); m.scale.setScalar(k); m.userData.sortBias = -0.02 * j; g.add(m); }); GASG.add(g); return g; });
export function setGas(i, x, y, z, r, a) { const g = gas[i]; g.visible = a > 0.01; g.position.copy(V(x, y, z)); g.scale.set(r * U, r * 0.8 * U, r * U); g.children.forEach((m, j) => { m.material.opacity = GAS_LAYERS[j][1] * a; }); }

/** 장면 시작마다: 공·고리·판 비우기. */
export function reset() { resetBalls(); resetRings(); resetSlabs(); }
