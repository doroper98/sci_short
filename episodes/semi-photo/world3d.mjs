// 103 반도체 공정 3 포토 — 3D 무대(2026-12-14 규칙: 무대는 three.js). 웨이퍼(감광액 칸·무늬)·마스크·렌즈·투영 통·돌판·금속판·
// 단면 덩어리·극자외선 거울은 모두 three.js 메시이고 pipeline/render/three3d.mjs 의 drawThree 로 그린다(102 산화의 world3d 틀).
// 좌표는 화면 px 와 같은 자: V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점(pivot)을 그 화면 자리에
// 붙인 채 카메라를 돌린다(piezo-igniter·atom-model 의 틀). 프레임마다 reset() → 공·막대·상자·원판을 부름 → draw() 의 즉시 그리기.
// 빛나는 것(glowMat, HDR 빛 지도에 찍힘): 노광 빛(빛 띠·광로·회절광), 햇빛, 극자외선과 그 광원. 나머지(웨이퍼·감광액·마스크·렌즈·돌판·
// 거울·현상액)는 무광.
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

// ---- 큰 웨이퍼(윗면의 색 = 산화막 두께의 간섭색) -----------------------------------------------------------------
// 윗면은 반지름·둘레로 잘게 나눈 원(RingGeometry)에 정점 색을 매 프레임 칠한다: 색(두께) × 은은한 반사 띠(입체감).
const WAF = (() => {
  const G = new THREE.Group(); G.visible = false; scene.add(G); fixed.push(G);
  const R = 1, top = new THREE.RingGeometry(0.0005, R, 120, 14), n = top.attributes.position.count;
  top.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const topM = flatMat('#ffffff'); topM.vertexColors = true;
  const T = new THREE.Mesh(top, topM); T.position.z = 0.0005; G.add(T);
  const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, TAU, false);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 0.02, bevelEnabled: false, curveSegments: 96}), mat('#5A5E66', {roughness: 0.5, metalness: 0.5}));
  body.position.z = -0.02; G.add(body);
  return {G, T, top, body, n, key: ''};
})();
/**
 * 큰 웨이퍼: 가운데 (cx, cy) px, 반지름 r, tilt(도, 앞으로 눕힘 — 0 = 화면을 봄), spin(도), color(css, 윗면 색), th(px 두께), sheen(반사 띠 세기 0..1).
 * 103: color2(css) 와 front(0..1.02) — 가운데에서 반지름 front 안쪽은 color2(감광액), 바깥은 color(산화막). 감광액이 퍼지는 모습.
 * 돌려주는 값: at(u, v) → 원판 위 점(반지름 배율 u, v — 오른쪽·위)의 화면 px.
 */
export function bigWafer(o) {
  const {G, T, top, body, n} = WAF, r = o.r, th = o.th ?? 14;
  G.visible = true; G.position.copy(V(o.cx, o.cy, o.z ?? 0)); G.rotation.set(-(o.tilt ?? 0) * D2R, 0, (o.spin ?? 0) * D2R, 'XYZ');
  G.scale.set(r * U, r * U, 1); body.scale.set(1, 1, th * U / 0.02); body.position.z = -th * U;
  const fr = o.color2 && (o.front ?? 0) > 0.005 ? Math.round(o.front * 100) / 100 : -1;
  const key = `${o.color}|${o.color2}|${fr}|${Math.round((o.sheen ?? 0.6) * 50)}|${Math.round((o.spin ?? 0) * 2)}`;
  if (key !== WAF.key) {
    WAF.key = key;
    const pos = top.attributes.position, col = top.attributes.color, base0 = hex3(o.color), base2 = o.color2 ? hex3(o.color2) : base0, sh = o.sheen ?? 0.6, sp = (o.spin ?? 0) * D2R;
    for (let i = 0; i < n; i++) {
      // 화면 기준 대각선(왼쪽 위 → 오른쪽 아래) 반사 띠: 원판을 돌려도 빛은 화면에 고정되게 spin 만큼 되돌려 잰다
      const x0 = pos.getX(i), y0 = pos.getY(i), x = x0 * Math.cos(sp) - y0 * Math.sin(sp), y = x0 * Math.sin(sp) + y0 * Math.cos(sp);
      const dg = (x - y) * 0.7071, band = Math.exp(-((dg + 0.25) ** 2) / 0.05), rim = 1 - 0.12 * (x * x + y * y);
      const k = (0.9 + 0.22 * sh * band) * rim + 0.06 * sh * (y - x) * 0.3;
      const m2 = fr < 0 ? 0 : clamp((fr - Math.hypot(x0, y0)) / 0.04 + 0.5), base = [0, 1, 2].map(c => base0[c] + (base2[c] - base0[c]) * m2);
      for (let c = 0; c < 3; c++) col.array[i * 3 + c] = invTM(Math.min(1, base[c] * k));
    }
    col.needsUpdate = true;
  }
  G.updateMatrixWorld(true);
  return {at: (u, v, z = 0) => project(T.localToWorld(new THREE.Vector3(u, v, z)))};
}

// ---- 웨이퍼 위 상자(칸·무늬): bigWafer 의 판 좌표(u, v = 반지름 배율, 오른쪽·위)에 붙는다 ---------------------------------------
const WB = (() => { const items = []; for (let i = 0; i < 700; i++) { const m = new THREE.Mesh(unitBox, cmat('#ffffff')); m.visible = false; WAF.G.add(m); items.push(m); } return {items, k: 0}; })();
POOLS.push({reset() { WB.k = 0; WB.items.forEach(m => { m.visible = false; }); }});
/** 웨이퍼 위 상자: 가운데 (u, v), 폭 w·높이 h(반지름 배율), 두께 th px(윗면에서 위로), 색, 진하기. bigWafer() 뒤에 부른다. */
export function onWafer(u, v, w, h, th, color, a = 1, o = {}) {
  if (a <= 0.02 || w <= 0 || h <= 0) return null; const m = WB.items[WB.k++]; if (!m) return null;
  m.visible = true; m.position.set(u, v, (th / 2 + (o.z ?? 0)) * U); m.scale.set(w, h, Math.max(0.2, th) * U);
  m.material = o.glow ? gmat(color, a) : cmat(color, a, o.rough ?? 0.75, o.metal ?? 0.02); m.userData.sortBias = o.bias ?? 1; return m;
}
