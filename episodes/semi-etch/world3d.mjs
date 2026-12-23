// 104 반도체 공정 4 식각 — 3D 무대(2026-12-14 규칙: 무대는 three.js). 웨이퍼 단면 덩어리(규소·산화막·감광액)·쇠판·밀랍·약품 통·
// 진공 통·전극·플라스마·이온·깊은 구멍 덩어리는 모두 three.js 메시이고 pipeline/render/three3d.mjs 의 drawThree 로 그린다(103 포토의 world3d 틀).
// 좌표는 화면 px 와 같은 자: V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에
// 붙인 채 카메라를 돌린다(piezo-igniter·atom-model 의 틀). 프레임마다 reset() → 공·막대·상자·원판을 부름 → draw() 의 즉시 그리기.
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘): 플라스마 빛, 이온·전자, 산소 플라스마. 나머지(웨이퍼·감광액·쇠판·밀랍·약품·중성 입자·
// 보호막)는 무광.
// 깎인 막(산화막·쇠판·규소)은 slab() — 단면 윤곽(깊이 함수)을 z 로 밀어낸 기하. 습식은 등방(가장자리 밑으로 깊이만큼 둥글게),
// 건식은 이방(거의 수직 벽, 기울기 0.5°). 같은 윤곽이면 기하를 다시 쓴다(캐시).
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
const BALLS = pool(400, () => new THREE.Mesh(sphereLo, cmat('#ffffff')));
const GBALLS = pool(160, () => new THREE.Mesh(sphereLo, gmat('#ffffff')));
/** 공: 세계 점 p(Vector3), 반지름 r(px), 색, 진하기. */
export function ball(p, r, color, a = 1, o = {}) {
  if (a <= 0.02 || r <= 0.2) return null; const m = BALLS.next(); if (!m) return null;
  m.visible = true; m.geometry = r > 10 ? sphere : sphereLo; m.position.copy(p); m.scale.set(r * U, r * U * (o.sy ?? 1), r * U);
  m.material = cmat(color, a, o.rough ?? 0.55, o.metal ?? 0.05);
  return m;
}
/** 빛나는 공(에너지·신호). */
export function gball(p, r, color, k = 1) {
  if (k <= 0.02 || r <= 0.2) return null; const m = GBALLS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.setScalar(r * U); m.material = gmat(color, k); return m;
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
const BOXES = pool(900, () => new THREE.Mesh(unitBox, cmat('#ffffff')));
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

// ---- 원판(가열로 속 웨이퍼, 작은 웨이퍼) · 관(석영관) · 고리(코일) -----------------------------------------------
const discG = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false);
const DISCS = pool(40, () => new THREE.Mesh(discG, cmat('#ffffff')));
/** 원판: 가운데 p, 반지름 r, 두께 th(px), 색, 진하기, rot = [rx, ry, rz] 도(원판의 축은 처음에 y). */
export function disc(p, r, th, color, a = 1, rot = [0, 0, 0], o = {}) {
  if (a <= 0.02) return null; const m = DISCS.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U, th * U, r * U); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = cmat(color, a, o.rough ?? 0.35, o.metal ?? 0.4); return m;
}
const tubeG = new THREE.CylinderGeometry(1, 1, 1, 64, 1, true);
const TUBES = pool(8, () => new THREE.Mesh(tubeG, cmat('#ffffff')));
/** 관(열린 원통): 가운데 p, 반지름 r, 길이 h(px), 색, 진하기, rot(도). */
export function tube(p, r, h, color, a = 0.3, rot = [0, 0, 0]) {
  const m = TUBES.next(); if (!m) return null;
  m.visible = true; m.position.copy(p); m.scale.set(r * U, h * U, r * U); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = cmat(color, a, 0.25, 0.1, THREE.DoubleSide); m.userData.sortBias = 3; return m;
}
const TORI = new Map();
const torusFor = (R, w) => { const k = Math.round(R) + ':' + Math.round(w * 2); let g = TORI.get(k); if (!g) { g = new THREE.TorusGeometry(Math.round(R) * U, Math.max(0.5, Math.round(w * 2) / 4) * U, 8, 96); TORI.set(k, g); } return g; };
const RINGS = pool(80, () => new THREE.Mesh(torusFor(100, 4), cmat('#ffffff')));
/** 고리: 가운데 p, 반지름 R, 굵기 w(px), 색, 세기, rot(도 — 고리는 처음에 xy 면), glow 면 빛. */
export function ring(p, R, w, color, a = 1, rot = [90, 0, 0], glow = false) {
  if (a <= 0.02) return null; const m = RINGS.next(); if (!m) return null;
  m.visible = true; m.geometry = torusFor(R, w); m.position.copy(p); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R);
  m.material = glow ? gmat(color, a) : cmat(color, a, 0.5, 0.3); return m;
}

// ---- 깎인 막(slab): 단면 윤곽을 z 로 밀어낸 덩어리 ---------------------------------------------------------------------
// 윤곽: 윗면 y0(px), 두께 h(px), x 범위 [xa, xb] 의 막에 openings = [[o0, o1], …](감광액의 틈) 아래로 깊이 d 만큼 판 홈.
//   mode 'iso'  — 등방(습식): 틈 바로 아래는 깊이 d, 틈 가장자리 밑으로는 반지름 d 의 사분원(가장자리 (o0, y0) 가 중심). 옆 파고듦 = d.
//   mode 'aniso' — 이방(건식): 틈 폭 그대로 깊이 d(벽은 수직에 가깝게 — 기울기 tp px).
// 깊이가 h 를 넘으면 아래 막(규소)에서 멈춘다(바닥은 y0 + h). 남은 막이 끊기면 조각마다 따로 만든다.
export function depthAt(x, openings, d, mode, tp = 0.6) {
  let dep = 0;
  for (const [o0, o1] of openings) {
    let v = 0;
    if (mode === 'iso') {
      if (x >= o0 && x <= o1) v = d;
      else if (x < o0 && o0 - x < d) v = Math.sqrt(d * d - (o0 - x) ** 2);
      else if (x > o1 && x - o1 < d) v = Math.sqrt(d * d - (x - o1) ** 2);
    } else {
      if (x >= o0 + tp && x <= o1 - tp) v = d;
      else if (x >= o0 && x < o0 + tp) v = d * (x - o0) / tp;
      else if (x > o1 - tp && x <= o1) v = d * (o1 - x) / tp;
    }
    if (v > dep) dep = v;
  }
  return dep;
}
const SLABG = new Map();
function slabGeom(y0, h, xa, xb, openings, d, mode, D) {
  const key = [y0, h, xa, xb, openings.map(o => o.map(v => v.toFixed(1)).join(',')).join(';'), d.toFixed(1), mode, D].join('|');
  let g = SLABG.get(key); if (g) return g;
  if (SLABG.size > 600) { for (const v of SLABG.values()) v.forEach(x => x.dispose()); SLABG.clear(); }
  // x 표본: 2 px 마다 + 틈 가장자리·사분원 끝(정확한 꺾임)
  const xs = new Set();
  for (let x = xa; x <= xb; x += 2) xs.add(+x.toFixed(2));
  xs.add(xb);
  for (const [o0, o1] of openings) for (const x of [o0, o1, o0 - d, o1 + d, o0 + 0.6, o1 - 0.6]) if (x > xa && x < xb) xs.add(+x.toFixed(2));
  const X = [...xs].sort((a, b) => a - b), dep = X.map(x => Math.min(h, depthAt(x, openings, d, mode)));
  const pieces = []; let cur = null;
  X.forEach((x, i) => {
    if (dep[i] < h - 0.25) { (cur ||= []).push([x, y0 + dep[i]]); }
    else if (cur) { cur.push([x, y0 + h]); pieces.push(cur); cur = null; }
  });
  if (cur) pieces.push(cur);
  const out = [];
  for (const pc of pieces) {
    if (pc.length < 2) continue;
    const sh = new THREE.Shape(), bot = y0 + h, P2 = (x, y) => [(x - 540) * U, (960 - y) * U];
    sh.moveTo(...P2(pc[0][0], bot));
    for (const [x, y] of pc) sh.lineTo(...P2(x, y));
    sh.lineTo(...P2(pc[pc.length - 1][0], bot)); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {depth: D * U, bevelEnabled: false, curveSegments: 1});
    geo.translate(0, 0, -D * U / 2);
    out.push(geo);
  }
  SLABG.set(key, out); return out;
}
const SLABS = pool(320, () => new THREE.Mesh(unitBox, cmat('#ffffff')));
/** 깎인 막: o = {y0, h, xa, xb, openings, d, mode, D(깊이 px), z(가운데 z px), color, a, rough, metal}. 돌려주는 값 없음. */
export function slab(o) {
  const geos = slabGeom(o.y0, o.h, o.xa, o.xb, o.openings || [], Math.max(0, o.d || 0), o.mode || 'aniso', o.D);
  for (const g of geos) {
    const m = SLABS.next(); if (!m) return;
    m.visible = true; m.geometry = g; m.position.set(0, 0, (o.z ?? 0) * U); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    m.material = cmat(o.color, o.a ?? 1, o.rough ?? 0.72, o.metal ?? 0.04); m.userData.sortBias = o.bias ?? 0;
  }
}
