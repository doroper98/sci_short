// 60 분말야금 — 3D 무대(2026-12-14 사용자: "threejs여야해"). 쇳가루 알갱이·금형과 펀치·도가니·소결로(관·히터·띠)·톱니바퀴·
// 원자 공·목이 자란 두 알갱이(회전체)·그 단면·베어링은 모두 three.js 메시이고 pipeline/render/three3d.mjs 의 drawThree 로 그린다.
// 좌표는 화면 px 와 같은 자: V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에
// 붙인 채 카메라를 돌린다(semi-oxidation 의 틀을 옮김). 프레임마다 reset() → 공·막대·상자·톱니를 부름 → draw().
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘): 쇳물, 달궈진 알갱이·부품(열), 히터, 전류가 흐르는 막대·필라멘트. 나머지는 무광.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';

const U = 0.01, D2R = Math.PI / 180, TAU = Math.PI * 2;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);

/** 카메라: pivot(화면 px)을 화면의 그 자리에 둔 채 yaw(좌우)·pitch(위에서 내려다봄) 만큼 돌린다. */
export function aim(yaw = 0, pitch = 0, pivot = [540, 960]) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const dx = (pivot[0] - 540) * U, dy = (960 - pivot[1]) * U;
  cam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); cam.updateMatrixWorld(true);
}
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { scene.updateMatrixWorld(true); return drawThree(stage, scene, cam, {rect: o.rect ?? [0, 400, 1080, 900], ...o}); }
const PC = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
/** 3D 점 → 화면 px [x, y]. aim() 뒤에 쓴다. */
export function project(v) {
  PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true);
  const p = v.clone().project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const px = (x, y, z = 0) => project(V(x, y, z));

// ---- 색: 톤 매핑(ACES)을 거꾸로 풀어 평평한 색이 화면에 의도한 sRGB 그대로 나오게(atom-model world3d 와 같다) ---------------
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const invTM = s => { const a = Math.min(0.995, s2l(s)), A = 2.51 - 2.43 * a, B = 0.03 - 0.59 * a, C = -0.14 * a; return a <= 0 ? 0 : (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A); };
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const INK = new Map();
/** 화면에 그대로 보일 색 → 선형 [r, g, b](평평한 재질의 정점 색용). k = 밝기 배수(0..1.2). */
export function ink(h, k = 1) {
  const key = h + '|' + Math.round(k * 100);
  let v = INK.get(key); if (!v) { v = hex3(h).map(x => invTM(Math.min(1, x * k))); INK.set(key, v); }
  return v;
}

// ---- 묶음과 풀(프레임마다 다시 채움) ----------------------------------------------------------------------
const POOLS = [];
function pool(n, make) {
  const G = new THREE.Group(); scene.add(G);
  const items = Array.from({length: n}, () => { const m = make(); m.visible = false; G.add(m); return m; });
  const P = {items, k: 0, next() { return P.k < items.length ? items[P.k++] : null; }, reset() { P.k = 0; items.forEach(m => { m.visible = false; }); }};
  POOLS.push(P); return P;
}
const fixed = [];   // 프레임마다 켜고 끄는 고정 묶음
/** 프레임 시작: 모든 풀과 고정 묶음을 숨긴다. */
export function reset() { for (const P of POOLS) P.reset(); for (const g of fixed) g.visible = false; }

const MATS = new Map();
function cmat(color, a = 1, rough = 0.62, metal = 0.05, side = THREE.FrontSide) {
  const key = `${color}|${Math.round(a * 20)}|${rough}|${metal}|${side}`;
  let m = MATS.get(key);
  if (!m) { m = mat(color, {roughness: rough, metalness: metal, opacity: Math.round(a * 20) / 20, side}); if (a < 0.999) { m.transparent = true; m.depthWrite = false; } MATS.set(key, m); }
  return m;
}
const GMATS = new Map();
function gmat(color, k = 1) {
  const key = `${color}|${Math.round(k * 20)}`;
  let m = GMATS.get(key); if (!m) { m = glowMat(color, Math.round(k * 20) / 20); GMATS.set(key, m); }
  return m;
}
const FMATS = new Map();
function fmat(color, a = 1) {
  const key = `${color}|${Math.round(a * 20)}`;
  let m = FMATS.get(key);
  if (!m) { m = flatMat('#ffffff', {opacity: Math.round(a * 20) / 20}); m.color.setRGB(...ink(color)); if (a < 0.999) { m.transparent = true; m.depthWrite = false; } FMATS.set(key, m); }
  return m;
}

// ---- 공 ---------------------------------------------------------------------------------------------------
const sphere = new THREE.SphereGeometry(1, 20, 14), sphereLo = new THREE.SphereGeometry(1, 10, 7);
const BALLS = pool(1500, () => new THREE.Mesh(sphereLo, cmat('#ffffff')));
const GBALLS = pool(700, () => new THREE.Mesh(sphereLo, gmat('#ffffff')));
/** 공: 세계 점 p(Vector3), 반지름 r(px), 색, 진하기. */
export function ball(p, r, color, a = 1, o = {}) {
  if (a <= 0.02 || r <= 0.2) return null; const m = BALLS.next(); if (!m) return null;
  m.visible = true; m.geometry = r > 10 ? sphere : sphereLo; m.position.copy(p); m.scale.set(r * U * (o.sx ?? 1), r * U * (o.sy ?? 1), r * U * (o.sz ?? 1));
  m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  m.material = cmat(color, a, o.rough ?? 0.55, o.metal ?? 0.05);
  return m;
}
/** 빛나는 공(에너지·신호). */
export function gball(p, r, color, k = 1, o = {}) {
  if (k <= 0.02 || r <= 0.2) return null; const m = GBALLS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U * (o.sx ?? 1), r * U * (o.sy ?? 1), r * U * (o.sz ?? 1)); m.material = gmat(color, k); return m;
}
/** 화면 px 자리의 공(z px). */
export const ballPx = (x, y, z, r, color, a = 1, o) => ball(V(x, y, z), r, color, a, o);

// ---- 막대(결합·점선·그래프 선·코일) -------------------------------------------------------------------------
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false), Yax = new THREE.Vector3(0, 1, 0);
const RODS = pool(1400, () => new THREE.Mesh(unitCyl, cmat('#ffffff')));
const TMP = new THREE.Vector3();
/** 막대 a → b(세계 점), 굵기 w(px), 색, 진하기. o.glow = 빛(에너지), o.flat = 빛을 받지 않는 평평한 색(눈금·그래프). */
export function rod(a, b, w, color, al = 1, o = {}) {
  if (al <= 0.02) return; const m = RODS.next(); if (!m) return;
  TMP.subVectors(b, a); const len = TMP.length(); if (len < 1e-5) return;
  m.visible = true; m.material = o.glow ? gmat(color, al * (o.k ?? 1)) : o.flat ? fmat(color, al) : cmat(color, al, o.rough ?? 0.6, o.metal ?? 0.05);
  m.position.copy(a).addScaledVector(TMP, 0.5); m.quaternion.setFromUnitVectors(Yax, TMP.normalize()); m.scale.set(w * U, len, w * U);
}
/** 점선(세계 점 a → b): 마디 길이 dash px, 빈칸 gap px. */
export function dashed(a, b, w, color, al = 1, dash = 16, gap = 10, o = {}) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length() / U, n = Math.floor(L / (dash + gap));
  d.normalize();
  for (let i = 0; i <= n; i++) {
    const s = i * (dash + gap), e = Math.min(L, s + dash); if (e <= s) continue;
    rod(a.clone().addScaledVector(d, s * U), a.clone().addScaledVector(d, e * U), w, color, al, o);
  }
}
/** 꺾은선(세계 점 배열). */
export function polyline(pts, w, color, a = 1, o = {}) { for (let i = 1; i < pts.length; i++) rod(pts[i - 1], pts[i], w, color, a, o); }

// ---- 상자(단면 덩어리·판·게이트) ---------------------------------------------------------------------------
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const BOXES = pool(160, () => new THREE.Mesh(unitBox, cmat('#ffffff')));
/**
 * 상자: 화면 px 로 왼쪽 위 (x, y), 폭 w, 높이 h, 깊이 d(z 가운데 z0), 색, 진하기.
 * o: {rough, metal, flat(빛 없이 평평한 색), glow(빛), bias(투명 정렬 치우침), ry(도, y 축으로 돌림 — 가운데 기준)}
 */
export function box(x, y, w, h, d, color, a = 1, o = {}) {
  if (a <= 0.02 || w <= 0.1 || h <= 0.1) return null; const m = BOXES.next(); if (!m) return null;
  m.visible = true; m.position.copy(V(x + w / 2, y + h / 2, o.z ?? 0)); m.scale.set(w * U, h * U, d * U); m.rotation.set(0, (o.ry ?? 0) * D2R, 0);
  m.material = o.glow ? gmat(color, a) : o.flat ? fmat(color, a) : cmat(color, a, o.rough ?? 0.7, o.metal ?? 0.05);
  m.userData.sortBias = o.bias ?? 0;
  return m;
}

// ---- 원판·원기둥(도가니·펀치·축·막대) · 관 · 고리 -----------------------------------------------------------
const discG = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false);
const DISCS = pool(110, () => new THREE.Mesh(discG, cmat('#ffffff')));
/** 원기둥: 가운데 p, 반지름 r, 높이 h(px), 색, 진하기, rot = [rx, ry, rz] 도(축은 처음에 y). o.glow = 빛. */
export function cyl(p, r, h, color, a = 1, rot = [0, 0, 0], o = {}) {
  if (a <= 0.02 || r <= 0.1 || h <= 0.1) return null; const m = DISCS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U * (o.sx ?? 1), h * U, r * U * (o.sz ?? 1)); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = o.glow ? gmat(color, a * (o.k ?? 1)) : cmat(color, a, o.rough ?? 0.6, o.metal ?? 0.15); m.userData.sortBias = o.bias ?? 0; return m;
}
const tubeG = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true);
const TUBES = pool(10, () => new THREE.Mesh(tubeG, cmat('#ffffff')));
/** 관(열린 원통): 가운데 p, 반지름 r, 길이 h(px), 색, 진하기, rot(도). */
export function tube(p, r, h, color, a = 0.3, rot = [0, 0, 0], o = {}) {
  if (a <= 0.02) return null; const m = TUBES.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U, h * U, r * U); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = cmat(color, a, o.rough ?? 0.5, o.metal ?? 0.1, THREE.DoubleSide); m.userData.sortBias = o.bias ?? 3; return m;
}
const TORI = new Map();
const torusFor = (R, w) => { const k = Math.round(R) + ':' + Math.round(w * 2); let g = TORI.get(k); if (!g) { g = new THREE.TorusGeometry(Math.round(R) * U, Math.max(0.5, Math.round(w * 2) / 4) * U, 8, 96); TORI.set(k, g); } return g; };
const RINGS = pool(40, () => new THREE.Mesh(torusFor(100, 4), cmat('#ffffff')));
/** 고리: 가운데 p, 반지름 R, 굵기 w(px), 색, 세기, rot(도 — 고리는 처음에 xy 면), glow 면 빛. */
export function ring(p, R, w, color, a = 1, rot = [90, 0, 0], glow = false) {
  if (a <= 0.02) return null; const m = RINGS.next(); if (!m) return null;
  m.visible = true; m.geometry = torusFor(R, w); m.position.copy(p); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = glow ? gmat(color, a) : cmat(color, a, 0.5, 0.3); return m;
}

// ---- 톱니바퀴(분말야금의 대표 부품) ---------------------------------------------------------------------
// 바깥 반지름 1, 이 n 개, 이 높이 0.16, 가운데 구멍 0.28. 두께 1(배율로 바꿈). 축은 z(화면을 봄) — rot 으로 눕힌다.
const GEARS = new Map();
export function gearOutline(n = 18, R = 1, depth = 0.16, steps = 6) {
  const pts = [], Rb = R - depth;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, w = TAU / n;
    const prof = [[0, Rb], [0.18, Rb], [0.3, R], [0.7, R], [0.82, Rb]];
    for (const [f, r] of prof) pts.push([Math.cos(a0 + f * w) * r, Math.sin(a0 + f * w) * r]);
  }
  return pts;
}
function gearGeom(n) {
  let g = GEARS.get(n); if (g) return g;
  const sh = new THREE.Shape(); gearOutline(n).forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.28, 0, TAU, true); sh.holes.push(hole);
  g = new THREE.ExtrudeGeometry(sh, {depth: 1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.015, bevelSegments: 1, curveSegments: 24});
  g.translate(0, 0, -0.5); GEARS.set(n, g); return g;
}
const GEARP = pool(20, () => new THREE.Mesh(gearGeom(18), cmat('#ffffff')));
/** 톱니바퀴: 가운데 p, 반지름 R(px), 두께 th(px), 색, 진하기, rot(도, 축은 처음에 z), spin(도, 축 둘레). o.glow = 빛(달궈짐), o.n = 이 수. */
export function gear(p, R, th, color, a = 1, rot = [0, 0, 0], spin = 0, o = {}) {
  if (a <= 0.02) return null; const m = GEARP.next(); if (!m) return null;
  m.visible = true; m.geometry = gearGeom(o.n ?? 18); m.position.copy(p); m.scale.set(R * U, R * U, th * U);
  m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R); m.rotateZ(spin * D2R);
  m.material = o.glow ? gmat(color, a * (o.k ?? 1)) : cmat(color, a, o.rough ?? 0.55, o.metal ?? 0.35); m.userData.sortBias = o.bias ?? 0; return m;
}

// ---- 목이 자란 두 알갱이(회전체) ------------------------------------------------------------------------
// 반지름 1 인 공 둘, 가운데 거리 2c(c ≤ 1), 목 반지름 xn. 목은 두 공에 닿는 원호(반지름 ρ)로 이어진다:
//   ρ = (xn² + c² − 1) / (2(1 − xn)), 닿는 점 높이 yt = cρ / (1 + ρ). 축은 y — rot 으로 눕힌다.
export function neckProfile(xn, c = 1, n = 90) {
  xn = Math.max(0.001, xn);
  const rho = Math.max(1e-4, (xn * xn + c * c - 1) / (2 * (1 - xn))), yt = c * rho / (1 + rho), top = c + 1, out = [];
  for (let i = 0; i <= n; i++) {
    const y = -top + 2 * top * i / n, ay = Math.abs(y);
    let r;
    if (ay >= yt) r = Math.sqrt(Math.max(0, 1 - (ay - c) ** 2));
    else r = xn + rho - Math.sqrt(Math.max(0, rho * rho - y * y));
    out.push([r, y]);
  }
  out[0][0] = 0; out[n][0] = 0;
  return out;
}
const NECKS = new Map();
function neckGeom(xn, c) {
  const k = Math.round(xn * 100) + ':' + Math.round(c * 100); let g = NECKS.get(k); if (g) return g;
  g = new THREE.LatheGeometry(neckProfile(Math.round(xn * 100) / 100, Math.round(c * 100) / 100).map(([r, y]) => new THREE.Vector2(r, y)), 64);
  g.computeVertexNormals(); NECKS.set(k, g); return g;
}
const DUMB = pool(12, () => new THREE.Mesh(neckGeom(0.05, 1), cmat('#ffffff')));
/** 두 알갱이 + 목: 가운데 p, 알갱이 반지름 R(px), 목 비율 xn(0..0.9), 가운데 거리 반 c(0.8..1), 색, 진하기, rot(도 — 축은 처음에 y). o.glow = 빛. */
export function dumbbell(p, R, xn, c, color, a = 1, rot = [0, 0, 90], o = {}) {
  if (a <= 0.02) return null; const m = DUMB.next(); if (!m) return null;
  m.visible = true; m.geometry = neckGeom(xn, c); m.position.copy(p); m.scale.setScalar(R * U * (o.s ?? 1)); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = o.glow ? gmat(color, a * (o.k ?? 1)) : cmat(color, a, o.rough ?? 0.6, o.metal ?? 0.2); m.userData.sortBias = o.bias ?? 0; return m;
}
const SLABS = new Map();
function slabGeom(xn, c) {
  const k = Math.round(xn * 100) + ':' + Math.round(c * 100); let g = SLABS.get(k); if (g) return g;
  const prof = neckProfile(Math.round(xn * 100) / 100, Math.round(c * 100) / 100), sh = new THREE.Shape();
  // 단면: 축(y)을 화면 가로(x)로 눕힌 윤곽 — 위쪽 반을 왼→오, 아래쪽 반을 오→왼
  prof.forEach(([r, y], i) => i ? sh.lineTo(y, r) : sh.moveTo(y, r));
  for (let i = prof.length - 1; i >= 0; i--) sh.lineTo(prof[i][1], -prof[i][0]);
  g = new THREE.ExtrudeGeometry(sh, {depth: 0.25, bevelEnabled: false, curveSegments: 24}); g.translate(0, 0, -0.25); SLABS.set(k, g); return g;
}
const SLABP = pool(4, () => new THREE.Mesh(slabGeom(0.4, 1), cmat('#ffffff')));
/** 두 알갱이 단면 판(앞면이 z = p.z): 가운데 p, 반지름 R(px), 목 비율 xn, c, 색. 축은 화면 가로. */
export function dumbSlab(p, R, xn, c, color, a = 1, rot = [0, 0, 0], o = {}) {
  if (a <= 0.02) return null; const m = SLABP.next(); if (!m) return null;
  m.visible = true; m.geometry = slabGeom(xn, c); m.position.copy(p); m.scale.set(R * U, R * U, (o.d ?? 60) * U / 0.25); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = cmat(color, a, o.rough ?? 0.65, o.metal ?? 0.15); return m;
}
