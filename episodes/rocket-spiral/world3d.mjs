// 113 로켓 나선 — 3D 무대(AGENTS.md '3D 층', 스킬 4단계 '무대는 반드시 three.js 3D 로 짓는다').
// 무대는 모두 three.js 메시이고 pipeline/render/three3d.mjs 의 drawThree 로 그린다:
//   땅 시점(산등성이) · 지구본(태평양, 낮과 밤) · 두 단 로켓과 2단(탱크 속 연료) · 스프링클러 · 그림자 단면도(지구 띠·햇빛 줄).
// 알갱이(햇빛을 받은 얼음 — 빛나는 것)는 3D 자리를 같은 카메라로 투영해 scenes.mjs 가 lit() 빛 번짐으로 찍는다 —
// drawThree 는 메시만 그리고 점(Points)을 그리지 못한다(pipeline/render/README.md '3D 층'). 물방울(스프링클러, 비유)은 작은 무광 구 메시다.
// 빛나는 것(glowMat): 엔진 불꽃, 햇빛 줄, 해가 진 경계선. 로켓·지구·산·스프링클러는 무광(mat) 또는 직접 음영을 계산한 평평한 색(지구).
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';

const D2R = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = x => { const q = clamp(x); return q * q * (3 - 2 * q); };
const lerp = (a, b, q) => a + (b - a) * q;
const C = s => new THREE.Color(s);
function projectWith(cam, v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920, p.z];
}

// =====================================================================================================
// 1) 화면 자 무대(로켓·2단·스프링클러): V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). 110 해파리와 같은 방식.
// =====================================================================================================
const U = 0.01;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
export const px = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const pxCam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 400);
/** 카메라: pivot(화면 px)을 그 자리에 둔 채 yaw·pitch 만큼 돌린다. zoom > 1 이면 다가간다. */
/** screen: pivot 세계점이 화면의 어디에 오게 할지(기본 = pivot 자리 그대로). */
export function aim(yaw = 0, pitch = 0, pivot = [540, 960], zoom = 1, screen = pivot) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  pxCam.position.copy(pv).addScaledVector(dir, DIST / zoom); pxCam.up.set(0, 1, 0); pxCam.lookAt(pv); pxCam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(pxCam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(pxCam.matrixWorld, 1);
  const dx = (screen[0] - 540) * U / zoom, dy = (960 - screen[1]) * U / zoom;
  pxCam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); pxCam.updateMatrixWorld(true);
}
aim();
const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; px.add(g); groups[name] = g; return g; }
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
export const RECT = [0, 280, 1080, 1000];
export function drawPx(stage, o = {}) { return drawThree(stage, px, pxCam, {rect: o.rect ?? RECT, ...o}); }
export const project = v => projectWith(pxCam, v);
export const projectObj = (obj, local = new THREE.Vector3()) => { obj.updateMatrixWorld(true); return project(obj.localToWorld(local.clone())); };

// ---- 로켓 부품(단위: 2단 지름 = 1). 축은 +Y(머리 쪽), 노즐은 −Y. ----------------------------------------------
const M = {
  body: mat('#D8D5CE', {roughness: 0.82}), band: mat('#2B2B30', {roughness: 0.7}), bell: mat('#4A4540', {roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide}),
  first: mat('#CFCBC3', {roughness: 0.85}), sat: mat('#B9B3A6', {roughness: 0.7}), panel: mat('#2E3A52', {roughness: 0.6, side: THREE.DoubleSide}),
  fair: mat('#E2DFD8', {roughness: 0.8, side: THREE.DoubleSide}), liquid: mat('#7FA9D0', {roughness: 0.6}),
  glass: mat('#D8D5CE', {roughness: 0.82, opacity: 0.3, side: THREE.DoubleSide}),
  flame: glowMat('#FF9A4A', 1.6), flameCore: glowMat('#FFE6C4', 2.4),
};
const bellGeo = (() => { const pts = []; for (let i = 0; i <= 10; i++) { const s = i / 10; pts.push(new THREE.Vector2(0.16 + 0.3 * s ** 1.6, -s)); } return new THREE.LatheGeometry(pts, 28); })();
const halfGeo = phi0 => { const pts = []; for (let i = 0; i <= 14; i++) { const s = i / 14; pts.push(new THREE.Vector2(0.52 * Math.sqrt(Math.max(0, 1 - s * s)) + 1e-3, s * 1.9)); } return new THREE.LatheGeometry(pts, 20, phi0, Math.PI); };
const cyl = (r, h, seg = 32, open = false) => new THREE.CylinderGeometry(r, r, h, seg, 1, open);
const flameGeo = (() => { const pts = []; for (let i = 0; i <= 12; i++) { const s = i / 12; pts.push(new THREE.Vector2(0.28 * Math.sin(Math.PI * Math.min(1, 0.15 + s)) * (1 - 0.7 * s) + 1e-3, -s)); } return new THREE.LatheGeometry(pts, 20); })();

/** 2단: 몸통(탱크) + 띠 + 엔진 종(노즐). glass 이면 몸통이 반투명해 속의 연료(액체 기둥)가 보인다. */
function makeSecond(parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(cyl(0.5, 3.0), M.body); body.position.y = 1.5;
  const glassBody = new THREE.Mesh(cyl(0.5, 3.0, 32, true), M.glass); glassBody.position.y = 1.5;
  const top = new THREE.Mesh(cyl(0.5, 0.12), M.band); top.position.y = 3.02;
  const ring = new THREE.Mesh(cyl(0.51, 0.18), M.band); ring.position.y = 0.06;
  const bell = new THREE.Mesh(bellGeo, M.bell); bell.scale.set(1, 1.25, 1);
  const liquid = new THREE.Mesh(cyl(0.44, 1, 28), M.liquid);
  const flame = new THREE.Group(), f1 = new THREE.Mesh(flameGeo, M.flame), f2 = new THREE.Mesh(flameGeo, M.flameCore);
  f2.scale.set(0.5, 0.75, 0.5); flame.add(f1, f2); flame.position.y = -1.25;
  g.add(body, glassBody, top, ring, bell, liquid, flame);
  /** st: {pos: Vector3, scale(px 지름), rot: [x, y, z] 도, glass 0..1, level 0..1(연료 높이), flame 0..1} */
  function set(st) {
    g.visible = st.visible ?? true; if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar((st.scale ?? 60) * U);
    const r = st.rot || [0, 0, 0]; g.rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'ZYX');
    const gl = st.glass ?? 0;
    body.visible = gl < 0.5; glassBody.visible = gl >= 0.5;
    const lv = clamp(st.level ?? 1); liquid.visible = gl >= 0.5 && lv > 0.01;
    liquid.scale.set(1, Math.max(1e-3, 2.8 * lv), 1); liquid.position.y = 0.12 + 1.4 * lv;
    const fl = clamp(st.flame ?? 0); flame.visible = fl > 0.02; flame.scale.set(0.8 + 0.3 * fl, 0.3 + 1.7 * fl, 0.8 + 0.3 * fl);
    M.flame.opacity = fl; M.flameCore.opacity = fl;
    g.updateMatrixWorld(true);
  }
  /** 2단 좌표(지름 = 1)의 점 → 세계 좌표. */
  const at = (x, y, z) => { g.updateMatrixWorld(true); return g.localToWorld(new THREE.Vector3(x, y, z)); };
  return {g, set, at};
}
/** 1단(긴 몸통 + 단 사이 띠 + 아래 치마). 2단 아래에 붙는다. 단위 = 2단 지름. */
function makeFirst(parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(cyl(0.5, 7.4), M.first); body.position.y = -4.4;
  const inter = new THREE.Mesh(cyl(0.505, 1.2), M.band); inter.position.y = -0.3;
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.5, 32), M.band); skirt.position.y = -8.3;
  g.add(body, inter, skirt);
  return {g};
}
/** 위성 덮개(반쪽 둘) + 위성(상자 + 태양 전지판). */
function makePayload(parent) {
  const g = new THREE.Group(); parent.add(g);
  const h1 = new THREE.Mesh(halfGeo(0), M.fair), h2 = new THREE.Mesh(halfGeo(Math.PI), M.fair);   // h1 = +x 쪽 반, h2 = −x 쪽 반
  const sat = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.62), M.sat);
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.36), M.panel), p2 = p1.clone(); p1.position.set(0.78, 0, 0); p2.position.set(-0.78, 0, 0);
  sat.add(box, p1, p2); sat.position.y = 0.6;
  g.add(h1, h2, sat);
  return {g, h1, h2, sat};
}

// ---- 무대: 로켓(옆에서) — 지구 가장자리 위를 나는 두 단 로켓 -----------------------------------------
const rocketG = group('rocket');
// 지구 가장자리는 빛을 받지 않는 평평한 색이라 따로 'base' 경로로 먼저 그리고(빠름), 로켓은 그 위에 고급 경로로 그린다(로켓이 늘 앞).
export const limbScene = new THREE.Scene();
export function drawLimb(stage, o = {}) { return drawThree(stage, limbScene, pxCam, {rect: [0, 280, 1080, 1640], quality: 'base', ...o}); }
export const limb = (() => {   // 지구 가장자리(큰 구). 위치·크기는 scenes.mjs 가 정한다.
  const geo = new THREE.SphereGeometry(1, 160, 80), p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 0.5 + 0.5 * Math.sin(x * 37 + z * 11) * Math.sin(y * 29);
    const k = 0.55 + 0.45 * smooth((y - 0.985) / 0.015);   // 가장자리(위)가 조금 밝다 — 햇빛이 비스듬히 닿는 낮 쪽
    const c = C('#18242F').lerp(C('#27394A'), 0.35 * w).multiplyScalar(k); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const em = flatMat('#FFFFFF'); em.vertexColors = true;   // 빛을 받지 않는 평평한 색(어두운 바다) — 고급 경로의 환경광이 지구를 밝게 띄우지 않게
  const m = new THREE.Mesh(geo, em); limbScene.add(m); return m;
})();
export const second = makeSecond(rocketG), first = makeFirst(second.g), payload = makePayload(second.g);
payload.g.position.y = 3.08;

// ---- 무대: 2단만(정면·회전) — 나선을 뿌리는 2단 ------------------------------------------------------
const tumbleG = group('tumble');
export const tumbler = makeSecond(tumbleG);

// ---- 무대: 스프링클러(위에서 비스듬히) — 잔디 원판 + 받침 + 도는 팔(노즐) + 물방울(작은 무광 구) ------------------
const sprG = group('sprinkler');
export const sprinkler = (() => {
  const lawnGeo = new THREE.CircleGeometry(1, 96, 0, Math.PI * 2), lp = lawnGeo.attributes.position, lc = new Float32Array(lp.count * 3);
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i), n = 0.5 + 0.25 * Math.sin(x * 23 + y * 7) + 0.25 * Math.sin(y * 19 - x * 5); const c = C('#222C25').lerp(C('#2E3B33'), n); lc[i * 3] = c.r; lc[i * 3 + 1] = c.g; lc[i * 3 + 2] = c.b; }
  lawnGeo.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lawn = new THREE.Mesh(lawnGeo, mat('#FFFFFF', {roughness: 0.95, vertexColors: true, side: THREE.DoubleSide})); lawn.rotation.x = -Math.PI / 2;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.08, 24), mat('#3C3F45', {roughness: 0.6}));
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), mat('#8A8C90', {roughness: 0.5, metalness: 0.3}));
  const arm = new THREE.Group(), bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.034), mat('#C8762E', {roughness: 0.6}));
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.05, 12), mat('#8A8C90', {roughness: 0.5, metalness: 0.3}));
  bar.position.x = 0.13; tip.rotation.z = -Math.PI / 2; tip.position.x = 0.27; arm.add(bar, tip); arm.position.y = 0.13;
  base.position.y = 0.04; post.position.y = 0.1;
  const root = new THREE.Group(); root.add(lawn, base, post, arm); sprG.add(root);
  const dropMat = mat('#CFE3F2', {roughness: 0.55}), ghostMat = mat('#CFE3F2', {roughness: 0.6, opacity: 0.28}), drops = [];
  const dg = new THREE.SphereGeometry(1, 10, 7);
  for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(dg, dropMat); m.visible = false; root.add(m); drops.push(m); }
  return {root, arm, drops, lawn, dropMat, ghostMat};
})();

// =====================================================================================================
// 2) 땅 시점 — 관측자(원점)에서 새벽하늘을 올려다본다. 단위 km, y 가 위. 산등성이는 3D 높이 띠(무광, 아주 어둡다).
//    나선의 자리·카메라는 samples/rocket-spiral/ground.mjs 와 같다(2026-12-18 사용자가 본 땅 시점).
// =====================================================================================================
export const ground = new THREE.Scene();
export const G = {alt_km: 240, x0_km: 520, x1_km: 250, z0_km: 90, z1_km: -30, scale_km: 13, face_deg: 35, pitch_deg: 42, vfov_deg: 62, flux: 4.0, dref_km: 300};
export const groundCam = new THREE.PerspectiveCamera(G.vfov_deg, 1080 / 1920, 0.5, 5000);
groundCam.position.set(0, 0, 0);
groundCam.lookAt(Math.cos(G.pitch_deg * D2R), Math.sin(G.pitch_deg * D2R), 0);
groundCam.updateMatrixWorld(); groundCam.updateProjectionMatrix();
export const ridge = (() => {   // 앞쪽 9~14 km 의 산등성이(방위 ±42°)
  const NA = 140, NR = 6, pos = [], idx = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const azd = -42 + 84 * i / NA, az = azd * D2R, d = 9 + 5 * j / NR;
    const crest = 3.1 + 0.9 * Math.exp(-(((azd + 12) / 13) ** 2)) + 0.3 * Math.sin(az * 9) + 0.14 * Math.sin(az * 27 + 1);
    const h = j === NR ? -3 : crest * (1 - 0.5 * (j / NR) ** 2) - 0.6;
    pos.push(d * Math.cos(az), h, d * Math.sin(az));
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat('#0B0D12', {roughness: 1, side: THREE.DoubleSide})); ground.add(m); return m;
})();
/** 땅 시점에서 2단(나선 가운데)의 자리(km): q = 0..1 로 x0 → x1 을 곧게 지난다. */
export function groundCenter(q) { return [lerp(G.x0_km, G.x1_km, q), G.alt_km, lerp(G.z0_km, G.z1_km, q)]; }
export const groundBasis = (() => {
  const m = groundCenter(0.5), n = Math.hypot(...m), s = m.map(v => -v / n);
  let e1 = [s[2], 0, -s[0]]; const n1 = Math.hypot(...e1); e1 = e1.map(v => v / n1);
  const e2 = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const a = G.face_deg * D2R, b2 = e2.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)), nn = s.map((v, i) => v * Math.cos(a) - e2[i] * Math.sin(a));
  return [e1, b2, nn];
})();
export function groundWorld(l, c, B = groundBasis, scale = G.scale_km) { return [0, 1, 2].map(i => c[i] + scale * (l[0] * B[0][i] + l[1] * B[1][i] + l[2] * B[2][i])); }
export const RIDGE_RECT = [0, 1300, 1080, 620];
export function drawGround(stage, o = {}) { return drawThree(stage, ground, o.camera ?? groundCam, {rect: RIDGE_RECT, quality: 'base', ...o}); }
export const projectGround = v => projectWith(groundCam, Array.isArray(v) ? new THREE.Vector3(...v) : v);

// =====================================================================================================
// 3) 지구본 — 태평양 북쪽을 본다. 낮·밤은 그 시각의 실제 해 아래 점으로 정점마다 직접 음영(평평한 색 — 빛을 받지 않는 재질).
//    땅의 모양은 북아메리카·동아시아를 거칠게 줄인 윤곽(그림 — 지도 자료 아님). 하와이 섬은 실제 자리의 작은 점.
//    고급 경로의 초점 흐림이 둥근 면을 흐리므로 지구본은 'base' 경로로 그린다(빛을 받지 않는 색이라 잃는 것이 없다).
// =====================================================================================================
export const globe = new THREE.Scene();
export const globeCam = new THREE.PerspectiveCamera(26, 1080 / 1920, 0.1, 100);
const NAM = [[70, -165], [71, -156], [70, -141], [69, -128], [68, -115], [70, -100], [68, -85], [62, -80], [58, -94], [55, -82], [60, -64], [52, -56], [47, -53], [44, -66], [41, -70], [35, -75], [30, -81], [25, -80], [30, -84], [29, -90], [26, -97], [21, -97], [18, -95], [21, -87], [15, -88], [10, -84], [8, -77], [7, -80], [9, -85], [13, -88], [16, -95], [19, -105], [23, -106], [31, -113], [23, -110], [28, -114], [32, -117], [34.5, -120.6], [38, -123], [42, -124.3], [46, -124], [48.5, -124.7], [55, -131], [58, -136], [60, -146], [60, -152], [57, -157], [55, -163], [60, -165], [65, -168], [70, -165]];
const ASIA = [[72, 180], [66, 180], [62, 179], [60, 170], [58, 163], [51, 157], [55, 155], [59, 155], [59, 143], [53, 141], [46, 138], [42, 131], [39, 128], [35, 126], [35, 120], [30, 122], [24, 118], [22, 114], [21, 108], [10, 106], [10, 99], [20, 92], [22, 90], [30, 90], [45, 90], [60, 90], [72, 110], [72, 140], [72, 180]];
const JAPAN = [[45, 142], [43, 145], [41, 141], [38, 141], [35, 140], [33, 131], [34, 130], [36, 136], [39, 140], [41, 140], [45, 142]];
const AUS = [[-11, 131], [-12, 137], [-17, 141], [-11, 142], [-19, 146], [-25, 153], [-33, 152], [-38, 147], [-38, 140], [-35, 136], [-32, 133], [-34, 123], [-34, 115], [-22, 114], [-18, 122], [-14, 127], [-11, 131]];
const SAM = [[12, -72], [10, -62], [5, -52], [-5, -35], [-23, -41], [-34, -53], [-41, -63], [-55, -67], [-53, -75], [-40, -73], [-18, -70], [-5, -81], [1, -80], [8, -77], [12, -72]];
function inPoly(lat, lon, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [yi, xi0] = P[i], [yj, xj0] = P[j];
    const xi = ((xi0 - lon + 540) % 360) - 180, xj = ((xj0 - lon + 540) % 360) - 180;   // 날짜변경선 둘레: 기준 경도에서 잰 차
    if ((yi > lat) !== (yj > lat) && 0 < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export const ll = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * D2R) * Math.sin(lon * D2R), r * Math.sin(lat * D2R), r * Math.cos(lat * D2R) * Math.cos(lon * D2R));
export const earth = (() => {
  const tilt = new THREE.Group(), spin = new THREE.Group(); tilt.add(spin); globe.add(tilt);
  const geo = new THREE.SphereGeometry(1, 160, 110), p = geo.attributes.position, n = p.count;
  const land = new Uint8Array(n), nrm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lat = Math.asin(clamp(y, -1, 1)) / D2R, lon = Math.atan2(x, z) / D2R;
    land[i] = [NAM, ASIA, JAPAN, AUS, SAM].some(P => inPoly(lat, lon, P)) ? 1 : 0;
    nrm[i * 3] = x; nrm[i * 3 + 1] = y; nrm[i * 3 + 2] = z;
  }
  const col = new Float32Array(n * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const em = flatMat('#FFFFFF'); em.vertexColors = true;
  const mesh = new THREE.Mesh(geo, em); spin.add(mesh);
  // 하와이 섬(평평한 원판, 대략의 크기 — 지도 자료 아님): 카우아이·오아후·몰로카이·마우이·하와이섬
  const isl = [[22.05, -159.5, 0.0040], [21.45, -157.95, 0.0042], [21.13, -157.0, 0.0030], [20.8, -156.3, 0.0050], [19.6, -155.5, 0.0100]];
  const islM = flatMat('#6E6A5C');
  const islands = isl.map(([a, b, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), islM); m.position.copy(ll(a, b, 1.0012)); m.lookAt(ll(a, b, 2)); spin.add(m); return m; });
  // 2단이 지구를 도는 길(설명 모형 — 실제 궤도 자료 아님): 가는 원기둥 토막 사슬. k = 0 발사 → 하와이, 1~3 사례.
  const trackMats = [0, 1, 2, 3].map(() => flatMat('#BFE0FF', {opacity: 0.85})), tracks = [];
  for (let k = 0; k < 4; k++) { const segs = []; for (let s = 0; s < 64; s++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 1, 6, 1, true), trackMats[k]); m.visible = false; spin.add(m); segs.push(m); } tracks.push(segs); }
  let sun = new THREE.Vector3(1, 0, 0);
  /** 그 시각(UTC 시)의 해 아래 점 → 지구에 고정된 좌표의 해 방향. 12월 11일 적위 −23.0°, 균시차 +6.8분(NOAA 간이식, brief 출처 9). */
  function setSunUTC(h) { const lon = -(h - 12) * 15 - 6.8 / 4; sun = ll(-23.0, lon); recolor(); }
  function recolor() {
    const lb = C('#8A8470'), sb = C('#2F5574'), ln = C('#0E0F12'), sn = C('#091320'), tmp = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const d = nrm[i * 3] * sun.x + nrm[i * 3 + 1] * sun.y + nrm[i * 3 + 2] * sun.z;
      const day = smooth((d + 0.05) / 0.14), k = 0.5 + 0.5 * clamp(d);
      const base = land[i] ? lb : sb, night = land[i] ? ln : sn;
      tmp.copy(base).multiplyScalar(k); tmp.lerpColors(night, tmp, day);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.attributes.color.needsUpdate = true;
    const hw = ll(20.5, -156.5), dh = hw.dot(sun), dd = smooth((dh + 0.05) / 0.14);   // 섬 색도 낮·밤을 따른다
    islM.color.copy(C('#1A1A1D')).lerp(C('#8A8470').multiplyScalar(0.5 + 0.5 * clamp(dh)), dd);
  }
  setSunUTC(15.9);
  /** 보는 가운데(위도, 경도) — 그 점이 카메라 쪽(+z)을 보게 돌린다. */
  function center(lat, lon) { spin.rotation.set(0, -lon * D2R, 0); tilt.rotation.set(lat * D2R, 0, 0); tilt.updateMatrixWorld(true); }
  /** 지구에 고정된 점(위도·경도·반지름) → 화면 [x, y, z]. z 가 앞쪽이면 보인다(앞면 여부는 facing 으로). */
  function screen(lat, lon, r = 1) { spin.updateMatrixWorld(true); return projectWith(globeCam, spin.localToWorld(ll(lat, lon, r))); }
  function facing(lat, lon) { spin.updateMatrixWorld(true); const w = spin.localToWorld(ll(lat, lon)); return w.clone().normalize().dot(new THREE.Vector3().subVectors(globeCam.position, w).normalize()); }
  /** 길 k: 점 목록([위도, 경도, 반지름])을 따라 토막을 놓는다(q = 0..1 만큼). */
  function setTrack(k, pts, q, op = 0.85) {
    const segs = tracks[k], m = pts.length - 1, upto = clamp(q) * m;
    for (let s = 0; s < segs.length; s++) {
      const on = s < m && s < upto; segs[s].visible = on; if (!on) continue;
      const a = ll(...pts[s]), b = ll(...pts[s + 1]); if (s + 1 > upto) b.lerpVectors(a, b, upto - s);
      const d = new THREE.Vector3().subVectors(b, a), len = d.length();
      segs[s].position.copy(a).addScaledVector(d, 0.5); segs[s].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); segs[s].scale.set(1, Math.max(1e-4, len), 1);
    }
    trackMats[k].opacity = op;
  }
  return {tilt, spin, mesh, islands, setSunUTC, center, screen, facing, setTrack, get sun() { return sun; }};
})();
/** 대원(큰 원) 위의 점들: (lat0, lon0) → (lat1, lon1) 을 n 토막, 높이 r. 2단이 지구를 도는 길 그림에 쓴다. */
export function greatArc(a, b, n = 48, r = 1.012, extend = 1) {
  const A = ll(a[0], a[1]).normalize(), B = ll(b[0], b[1]).normalize(), om = Math.acos(clamp(A.dot(B), -1, 1)), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n * extend, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
    const v = A.clone().multiplyScalar(s1).addScaledVector(B, s2).normalize();
    out.push([Math.asin(v.y) / D2R, Math.atan2(v.x, v.z) / D2R, r]);
  }
  return out;
}
/** 지구본 카메라: 지름이 화면 폭의 frac 이 되도록, 지구 가운데를 화면 (cx, cy) 에. */
export function aimGlobe(cy = 820, frac = 0.84, cx = 540) {
  const t = Math.tan(13 * D2R), d = 2 / (frac * (1080 / 1920) * 2 * t) * 1.0;
  const sy = (cy - 960) / 960 * t * d, sx = (cx - 540) / 540 * t * (1080 / 1920) * d;
  globeCam.position.set(-sx, sy, d); globeCam.up.set(0, 1, 0); globeCam.lookAt(-sx, sy, 0); globeCam.updateMatrixWorld(true);
}
export const GLOBE_RECT = [0, 280, 1080, 1360];
export function drawGlobe(stage, o = {}) { return drawThree(stage, globe, globeCam, {rect: GLOBE_RECT, quality: 'base', ...o}); }

// =====================================================================================================
// 4) 그림자 단면도(높이 과장) — samples/rocket-spiral/shadow.mjs 를 옮겼다(2026-12-18 사용자: "그림자 부분은 좀 과장이 필요할거 같아",
//    "shadow spiral에 나선이 너무 누워있는 느낌이고 이동하는게 없긴 해"). 지구 반지름 = 1, 햇빛은 왼쪽(−x)에서, 해가 진 경계 = y = 1 접선.
// =====================================================================================================
export const S = {EX: 6, alt_km: 240, earth_km: 6371, dep_deg: 13, px_per_unit: 1300, left: -0.12, tangent_y_px: 900};
export function shadowGeometry(s = S) {
  const dep = s.dep_deg * D2R, need = s.EX * (1 / Math.cos(dep) - 1);
  const depX = Math.acos(1 / (1 + need)), alt = s.EX * s.alt_km / s.earth_km;
  return {depX, alt, obs: [Math.sin(depX), Math.cos(depX)], litFrom_km: s.earth_km * (1 / Math.cos(dep) - 1)};
}
export const shadow = (() => {
  const scene = new THREE.Scene(), U2 = S.px_per_unit, VW = 1080 / U2, VH = 1920 / U2;
  const CX = S.left + VW / 2, CY = 1 + S.tangent_y_px / U2 - VH / 2;
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(VH / 2 / 50) / D2R, 1080 / 1920, 1, 200);
  cam.position.set(CX, CY, 50); cam.lookAt(CX, CY, 0); cam.updateMatrixWorld(true);
  const cl = (x, a, b) => clamp((x - a) / (b - a));
  const ring = new THREE.RingGeometry(0, 1, 1800, 24), p = ring.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) || 1e-6, cosz = -x / r;
    const day = smooth(cl(cosz, -0.02, 0.05)) * cl(r, 0.955, 0.995) ** 1.5, k = 0.45 + 0.55 * cl(r, 0.9, 1);
    col[i * 3] = (0.022 + 0.20 * day) * k; col[i * 3 + 1] = (0.028 + 0.27 * day) * k; col[i * 3 + 2] = (0.045 + 0.26 * day) * k;
  }
  ring.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const em = flatMat('#FFFFFF'); em.vertexColors = true;
  scene.add(new THREE.Mesh(ring, em));
  const rays = [];
  for (let y = 1.06; y < CY + VH / 2; y += 0.085) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0028), glowMat('#FFD9A0', 0.6, {opacity: 0.35})); rays.push({m, y, tan: false}); scene.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0045), glowMat('#FFE2B0', 2.0, {opacity: 0})); rays.push({m, y: 1, tan: true}); scene.add(m); }
  // 2단이 지나는 궤도(고도 240 km × 과장) — 짧은 판 토막의 점선
  const g = shadowGeometry(), dashes = [], dm = flatMat('#BFE0FF', {opacity: 0.55});
  for (let d = 6; d <= 33; d += 1.1) { const a = d * D2R, b = (d + 0.6) * D2R, ra = 1 + g.alt;
    const A = new THREE.Vector3(ra * Math.sin(a), ra * Math.cos(a), 0.01), B = new THREE.Vector3(ra * Math.sin(b), ra * Math.cos(b), 0.01);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.0022), dm); m.position.copy(A).add(B).multiplyScalar(0.5); m.rotation.z = Math.atan2(B.y - A.y, B.x - A.x); m.scale.x = A.distanceTo(B); scene.add(m); dashes.push(m); }
  const xR = S.left + VW;
  const sx = x => (x - S.left) * U2, sy = y => (CY + VH / 2 - y) * U2;
  /** sweep: 햇빛 줄이 왼쪽에서 뻗은 정도, tan: 해가 진 경계선, orbit: 궤도 점선 투명도 */
  function set(sweep, tan, orbit) {
    for (const r of rays) {
      const L = (xR - S.left) * (r.tan ? tan : sweep);
      r.m.visible = L > 1e-3; r.m.scale.set(Math.max(L, 1e-4), 1, 1); r.m.position.set(S.left + L / 2, r.y, 0);
      if (r.tan) r.m.material.opacity = 0.9 * clamp(tan * 3);
    }
    dm.opacity = 0.55 * orbit; for (const d of dashes) d.visible = orbit > 0.01;
  }
  return {scene, cam, set, sx, sy, geometry: g};
})();
export function drawShadow(stage, o = {}) { return drawThree(stage, shadow.scene, shadow.cam, {quality: 'base', ...o}); }
