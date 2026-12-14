// 99 압전 점화기 — 3D 무대(2026-12-14 사용자: "파이프라인에 threejs를 정식으로 추가 하고, 압전소자도 리메이크 하자").
// 물체(점화기·버너·결정 격자·수정·전극)는 three.js 메시로 짓고 pipeline/render/three3d.mjs 의 drawThree 로 그린다.
// 좌표: 화면 px 와 같은 자를 쓴다 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). 카메라는 aim() 으로
// 한 점(pivot)을 그 화면 자리에 붙인 채 조금 돌려 입체를 보인다. 그래서 2D 글·계기·이름표는 예전 px 자리를 그대로 쓰고,
// 3D 물체의 자리가 필요하면 project() 로 받는다.
// 빛나는 것(전기 불꽃, 가스 불꽃)만 glowMat — HDR 빛 지도에 자동으로 찍힌다. 나머지는 무광(mat).
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const L3 = (x, y, z = 0) => new THREE.Vector3(x * U, -y * U, z * U);          // 묶음 안의 상대 좌표(px, y 아래로)
const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, q) => a + (b - a) * q;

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

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }

let last = null;
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { last = drawThree(stage, scene, cam, {rect: o.rect ?? [0, 520, 1080, 820], ...o}); return last; }
/** 3D 점(px 좌표 V 또는 Vector3) → 화면 px. draw() 뒤에 쓴다(같은 카메라). */
export function project(v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
const wp = (obj, local) => obj.localToWorld(local.clone());

// ---- 재질 -------------------------------------------------------------------------------------------
const M = {
  body: mat('#26262B', {roughness: 0.78}), bodyFront: mat('#26262B', {roughness: 0.78, opacity: 1, side: THREE.DoubleSide}),
  bodyIn: mat('#141417', {roughness: 0.9, side: THREE.DoubleSide}), rib: mat('#1A1A1E', {roughness: 0.85}),
  button: mat('#34343B', {roughness: 0.7}), metal: mat(PAL.metal, {roughness: 0.42, metalness: 0.55}), metalHi: mat(PAL.metalHi, {roughness: 0.4, metalness: 0.5}),
  rod: mat('#3E3E46', {roughness: 0.6}), spring: mat(PAL.metalHi, {roughness: 0.38, metalness: 0.6}), springHi: mat(PAL.warmHi, {roughness: 0.5}),
  hammer: mat('#5B5852', {roughness: 0.55, metalness: 0.3}), hammerHi: mat('#8A6A4C', {roughness: 0.55}),
  latch: mat('#7A766F', {roughness: 0.6}), latchHi: mat(PAL.warm, {roughness: 0.6}),
  crystal: mat(PAL.crystal, {roughness: 0.62}), crystalHi: mat('#F0DFBA', {roughness: 0.55}),
  wire: mat('#B8322A', {roughness: 0.6}), burner: mat('#3D3C39', {roughness: 0.55, metalness: 0.35}), port: flatMat('#0C0C0D'),
  pos: mat('#C0602A', {roughness: 0.55}), neg: mat('#3A6A9A', {roughness: 0.55}), bond: mat('#77746E', {roughness: 0.7}),
  plate: mat('#4A4844', {roughness: 0.5, metalness: 0.4}), quartz: mat('#A9B6BE', {roughness: 0.5}), pzt: mat('#4E4236', {roughness: 0.7}),
  air: mat('#6E6E74', {roughness: 0.7}), electron: flatMat(PAL.coolHi), elec: mat('#B9B4AA', {roughness: 0.45, metalness: 0.45}),
};
// 불꽃 한 줄기: 아래가 둥글고 위로 가늘어지는 회전체(높이 1, 지름 1)
const FLAME = (() => { const pts = []; for (let i = 0; i <= 16; i++) { const y = i / 16; pts.push(new THREE.Vector2(0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, y * 1.6 + 0.18) / 1) , 0.5) * Math.pow(1 - y, 0.75) + 0.001, y)); }
  return new THREE.LatheGeometry(pts, 16); })();
const flameOuter = glowMat(PAL.flame, 0.55, {opacity: 0.4}), flameCore = glowMat('#B5DBFF', 1.0, {opacity: 0.85});

// ---- 기하 도우미 -------------------------------------------------------------------------------------
const cylX = (r, len, seg = 32, open = false, thetaStart = 0, thetaLen = Math.PI * 2) => {
  const g = new THREE.CylinderGeometry(r * U, r * U, len * U, seg, 1, open, thetaStart, thetaLen); g.rotateZ(-Math.PI / 2); g.translate(len * U / 2, 0, 0); return g;
};
const box = (w, h, d) => new THREE.BoxGeometry(w * U, h * U, d * U);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, true);       // 막대·불꽃 줄기: 길이 1, 지름 1
const unitCylClosed = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false);
const Y = new THREE.Vector3(0, 1, 0);
function placeRod(mesh, a, b, w) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(Y, d.normalize()); mesh.scale.set(w * U, Math.max(1e-4, len), w * U);
}

// =====================================================================================================
// 점화기(축 방향 누름 버튼): 버튼 → 막대 → 용수철 → 망치(걸쇠) → 결정 두 장 → 금속 받침 → 금속 원통
// 2D 판과 같은 치수(px): 몸통 bx = x + 70, 길이 560, 높이 128 / 금속 원통 110 × 64
// =====================================================================================================
const IGN = group('igniter');
cam.aspect = 1080 / 1920; cam.updateProjectionMatrix();
const ig = {};
{
  const L = 560, R = 64, bx = 70;
  ig.button = new THREE.Mesh(cylX(40, 80), M.button); IGN.add(ig.button);
  ig.back = new THREE.Mesh(cylX(R, L, 40, true, Math.PI / 2, Math.PI), M.bodyIn); ig.back.position.x = bx * U; IGN.add(ig.back);
  ig.front = new THREE.Mesh(cylX(R, L, 40, true, -Math.PI / 2, Math.PI), M.bodyFront); ig.front.position.x = bx * U; IGN.add(ig.front);
  ig.ribs = [];
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(R * U, 3.2 * U, 6, 40), M.rib); r.rotation.y = Math.PI / 2; r.position.x = (bx + 40 + i * 18) * U; IGN.add(r); ig.ribs.push(r); }
  for (const xx of [bx, bx + L]) { const cap = new THREE.Mesh(new THREE.RingGeometry(26 * U, R * U, 40), M.body); cap.rotation.y = Math.PI / 2; cap.position.x = xx * U; cap.material = mat('#202024', {roughness: 0.8, side: THREE.DoubleSide}); IGN.add(cap); }
  ig.cyl = new THREE.Mesh(cylX(32, 110), M.metal); ig.cyl.position.x = (bx + L - 6) * U; IGN.add(ig.cyl);
  for (let i = 1; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(32.5 * U, 1.6 * U, 6, 32), M.metalHi); r.rotation.y = Math.PI / 2; r.position.x = (bx + L - 6 + i * 22) * U; IGN.add(r); }
  // 속
  ig.rod = new THREE.Mesh(box(30, 44, 44), M.rod); IGN.add(ig.rod);
  const turns = 9, pts = [];
  for (let i = 0; i <= turns * 24; i++) { const a = i / 24 * Math.PI * 2; pts.push(new THREE.Vector3(i / (turns * 24), Math.sin(a) * 30 * U, Math.cos(a) * 30 * U)); }
  ig.springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 24, 4 * U, 6, false);
  ig.spring = new THREE.Mesh(ig.springGeo, M.spring); IGN.add(ig.spring);
  ig.hammer = new THREE.Mesh(box(56, 68, 60), M.hammer); IGN.add(ig.hammer);
  ig.latch = new THREE.Mesh(new THREE.ConeGeometry(14 * U, 26 * U, 4), M.latch); IGN.add(ig.latch);
  ig.crys = [0, 1].map(() => { const m = new THREE.Mesh(box(44, 80, 70), M.crystal); IGN.add(m); return m; });
  ig.anvil = new THREE.Mesh(box(30, 52, 52), M.metal); IGN.add(ig.anvil);
}
/** 점화기 상태(2D 판과 같은 인자). 돌려주는 px 값도 2D 판과 같다(이름표 자리). */
export function setIgniter(o) {
  const s = o.s ?? 1, x = o.x ?? 60, y = o.y ?? 720, cut = clamp(o.cut ?? 0), press = o.press ?? 0, hm = o.hammer ?? 0, z = o.z ?? 70;
  const L = 560, bx = 70, push = press * 46;
  IGN.position.copy(V(x, y, z)); IGN.scale.setScalar(s);
  ig.button.position.x = push * U;
  ig.front.material.opacity = 1 - 0.94 * cut; ig.front.material.transparent = cut > 0.001; ig.front.visible = cut < 0.995;
  for (const r of ig.ribs) r.visible = cut < 0.6;
  const inside = cut > 0.01;
  for (const m of [ig.rod, ig.spring, ig.hammer, ig.latch, ...ig.crys, ig.anvil]) m.visible = inside;
  const crX = bx + L - 150;
  if (inside) {
    const ix0 = bx + 18, rodX = ix0 + push, springL = 150 - press * 70;
    ig.rod.position.set((rodX + 15) * U, 0, 0);
    const sp0 = rodX + 30, hamX0 = sp0 + springL + 4, hamX = lerp(hamX0, crX - 60, hm), sp1 = hamX - 4;
    ig.spring.position.set(sp0 * U, 0, 0); ig.spring.scale.set((sp1 - sp0) * U, 1, 1);
    ig.spring.material = o.hi === 'spring' ? M.springHi : M.spring;
    ig.hammer.position.set((hamX + 28) * U, 0, 0); ig.hammer.material = o.hi === 'hammer' ? M.hammerHi : M.hammer;
    const ld = (o.latch ?? 0) * 22;
    ig.latch.position.set((bx + 268 + 13) * U, -(33 + ld) * U, 0); ig.latch.material = o.hi === 'latch' ? M.latchHi : M.latch;
    ig.crys.forEach((m, k) => { m.position.set((crX + k * 50 + 22) * U, 0, 0); m.material = o.hi === 'crystal' ? M.crystalHi : M.crystal; });
    ig.anvil.position.set((crX + 96 + 15) * U, 0, 0);
  }
  IGN.updateMatrixWorld(true);
  const tipW = wp(IGN, L3(bx + L - 6 + 110, 0, 0));
  return {tip: tipW, crX, bx: x + bx * s, L: L * s, y, s, Hh: 128 * s,
    crystalPx: () => project(wp(IGN, L3(crX + 47, 0, 0))), facePx: k => project(wp(IGN, L3(k ? crX + 96 : crX - 4, 0, 40))),
    partPx: (px, py = 0, pz = 0) => project(wp(IGN, L3(px, py, pz)))};
}

// =====================================================================================================
// 무대: 버너(가스 구멍 30 개) + 전선 + 전선 끝 금속 심 + 틈의 전기 불꽃 + 가스 불꽃
// =====================================================================================================
export const B = {x0: 100, x1: 960, y: 1192, n: 30};
export const WIRE_END = [770, 1004];
export const GAP = [[770, 1076], [770, 1188]];
export const portX = i => lerp(B.x0 + 22, B.x1 - 22, i / (B.n - 1));
const BUR = group('burner');
const fl = {outer: [], core: []};
{
  const b = new THREE.Mesh(box(B.x1 - B.x0, 52, 150), M.burner); b.position.copy(V((B.x0 + B.x1) / 2, B.y + 26, 0)); BUR.add(b);
  for (let i = 0; i < B.n; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(6 * U, 14), M.port); p.rotation.x = -Math.PI / 2; p.position.copy(V(portX(i), B.y - 0.6, 0)); BUR.add(p);
    const o = new THREE.Mesh(FLAME, flameOuter), c = new THREE.Mesh(FLAME, flameCore);
    o.position.copy(V(portX(i), B.y, 0)); c.position.copy(V(portX(i), B.y, 0)); BUR.add(o, c); fl.outer.push(o); fl.core.push(c);
  }
}
const WIRE = group('wire');
let wireMesh = null;
const pin = new THREE.Mesh(unitCylClosed, M.metalHi); WIRE.add(pin);
placeRod(pin, V(WIRE_END[0], WIRE_END[1], 70), V(GAP[0][0], GAP[0][1], 70), 9);
/** 전선: 점화기 원통 끝(tip, 3D) → 전선 끝(WIRE_END). tip 이 바뀔 때만 다시 짓는다. */
export function setWire(tip) {
  const key = tip.toArray().map(v => v.toFixed(4)).join();
  if (wireMesh && wireMesh.userData.key === key) return;
  if (wireMesh) { WIRE.remove(wireMesh); wireMesh.geometry.dispose(); }
  const e = V(WIRE_END[0], WIRE_END[1], 70);
  const curve = new THREE.CubicBezierCurve3(tip, tip.clone().add(new THREE.Vector3(1.3, -0.1, 0)), e.clone().add(new THREE.Vector3(0.4, 2.2, 0)), e);
  wireMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 4.6 * U, 8, false), M.wire); wireMesh.userData.key = key; WIRE.add(wireMesh);
}

/** 가스 불꽃: hFn(i) = 구멍 i 의 불꽃 높이(px). (hook 의 고인 가스 덩어리는 scenes.mjs 가 2D lit 으로 그 뒤에 깐다.) */
export function setFlames(t, hFn) {
  const dx = (B.x1 - B.x0 - 44) / (B.n - 1);
  for (let i = 0; i < B.n; i++) {
    const h0 = hFn(i) * (0.8 + 0.2 * rnd(i + 7)), on = h0 > 2;
    const hh = h0 * (1 + Math.sin(t * 11 + i * 1.9) * 0.06 + Math.sin(t * 17 + i * 0.7) * 0.04), lean = Math.sin(t * 5 + i) * 0.05;
    for (const [m, w, hk] of [[fl.outer[i], dx * 1.5, 1], [fl.core[i], dx * 0.7, 0.36]]) {
      m.visible = on; if (!on) continue;
      m.scale.set(w * U, hh * hk * U, w * U); m.rotation.z = -lean;
    }
  }
}

// ---- 전기 불꽃(빛): 꺾인 줄기 8 마디 + 갈래 1 — 바깥 빛 줄기와 흰 심 -----------------------------------------
const SPK = group('spark');
const BOLTS = [0, 1].map(() => {
  const out = [], core = [], mo = glowMat(PAL.spark, 0.9, {opacity: 1}), mc = glowMat('#FFFFFF', 1.6, {opacity: 1});
  for (let i = 0; i < 9; i++) { const a = new THREE.Mesh(unitCyl, mo), b = new THREE.Mesh(unitCyl, mc); SPK.add(a, b); out.push(a); core.push(b); }
  const ends = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 8), mo); SPK.add(s); return s; });
  return {out, core, ends, mo, mc};
});
/** 전기 불꽃: a, b 는 3D 점. k = 세기(0..1). w = 굵기(px). */
export function setBolt(n, a, b, k, seed = 1, w = 6) {
  const B0 = BOLTS[n], on = k > 0.01;
  for (const m of [...B0.out, ...B0.core, ...B0.ends]) m.visible = on;
  if (!on) return;
  B0.mo.opacity = clamp(k); B0.mc.opacity = clamp(k);
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const side = new THREE.Vector3(-d.y, d.x, 0).normalize(), depth = new THREE.Vector3(0, 0, 1);
  const pts = [a.clone()], n7 = 7;
  for (let i = 1; i < n7; i++) pts.push(a.clone().addScaledVector(d, i / n7).addScaledVector(side, (rnd(seed * 13 + i) - 0.5) * w * 2.2 * U).addScaledVector(depth, (rnd(seed * 5 + i) - 0.5) * w * 1.2 * U));
  pts.push(b.clone());
  for (let i = 0; i < 7; i++) { placeRod(B0.out[i], pts[i], pts[i + 1], w * 0.95); placeRod(B0.core[i], pts[i], pts[i + 1], w * 0.36); }
  const br = pts[3].clone().addScaledVector(side, (rnd(seed * 3) - 0.5) * w * 7 * U).addScaledVector(d.clone().normalize(), -(w * 3.5 + rnd(seed) * w * 2) * U);
  placeRod(B0.out[7], pts[3], br, w * 0.5); placeRod(B0.core[7], pts[3], br, w * 0.2);
  B0.out[8].visible = B0.core[8].visible = false;
  B0.ends[0].position.copy(a); B0.ends[0].scale.setScalar(w * 1.1 * U); B0.ends[1].position.copy(b); B0.ends[1].scale.setScalar(w * 0.9 * U);
  void len;
}
export const gapA = () => V(GAP[0][0], GAP[0][1], 70), gapB = () => V(GAP[1][0], GAP[1][1], 70);

// =====================================================================================================
// 이온 격자(3D): 양이온(난색, 작게)과 음이온(한색, 크게)이 번갈아. 깊이 방향으로 층 3 장.
// 비대칭 결정: 누르면 양이온 묶음이 위로, 음이온 묶음이 아래로 조금 밀려 두 중심이 갈라진다(그림용 과장).
// =====================================================================================================
const LAT = group('lattice');
const lat = {atoms: [], bonds: [], plate: null};
for (let i = 0; i < 7 * 5 * 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 12), M.pos); LAT.add(m); lat.atoms.push(m); }
for (let i = 0; i < 520; i++) { const m = new THREE.Mesh(unitCyl, M.bond); LAT.add(m); lat.bonds.push(m); }
lat.plate = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M.plate); LAT.add(lat.plate);
/** o: {cx, cy, cols, rows, layers, dx, dy, dz, press, sym, r, plate:{y, w}}. 돌려주는 값(px): pc, nc(두 중심), top, bot, left, right, front(앞 층 원자의 화면 자리와 부호). */
export function setLattice(o) {
  const cols = o.cols ?? 6, rows = o.rows ?? 5, layers = o.layers ?? 3, dx = o.dx ?? 96, press = o.press ?? 0, sym = !!o.sym, r = o.r ?? 23;
  const dy = (o.dy ?? 88) * (1 - 0.14 * press), dz = o.dz ?? 96, split = sym ? 0 : press * 14, sx = 1 + 0.05 * press;
  const W0 = (cols - 1) * dx * sx, H0 = (rows - 1) * dy, cx = o.cx, cy = o.cy;
  const atoms = [];
  let n = 0;
  for (let k = 0; k < layers; k++) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const pos = (i + j + k) % 2 === 0, x = cx - W0 / 2 + i * dx * sx, y = cy - H0 / 2 + j * dy + (pos ? -split : split), z = (k - (layers - 1) / 2) * dz * sx;
    const m = lat.atoms[n++]; m.visible = true; m.material = pos ? M.pos : M.neg;
    const rr = (pos ? r * 0.9 : r * 1.15) * 2; m.scale.setScalar(rr * U); m.position.copy(V(x, y, z));
    atoms.push({x, y, z, pos, k, m});
  }
  for (; n < lat.atoms.length; n++) lat.atoms[n].visible = false;
  let b = 0;
  for (const a of atoms) if (a.pos) for (const c of atoms) if (!c.pos && Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z) < dx * 1.25 && b < lat.bonds.length) {
    const m = lat.bonds[b++]; m.visible = true; placeRod(m, a.m.position, c.m.position, 5);
  }
  for (; b < lat.bonds.length; b++) lat.bonds[b].visible = false;
  if (o.plate) { const py = o.plate.y ?? (cy - H0 / 2 - 40 + (o.plate.dy ?? 0)); lat.plate.visible = true; lat.plate.scale.set(o.plate.w * U, 24 * U, (layers - 1) * dz * sx * U + 90 * U); lat.plate.position.copy(V(cx, py - 12, 0)); }
  else lat.plate.visible = false;
  LAT.updateMatrixWorld(true);
  const avg = f => { const s = atoms.filter(f); return new THREE.Vector3(s.reduce((q, a) => q + a.m.position.x, 0) / s.length, s.reduce((q, a) => q + a.m.position.y, 0) / s.length, s.reduce((q, a) => q + a.m.position.z, 0) / s.length); };
  const ctr = V(cx, cy, 0);
  return {
    pc: () => project(sym ? ctr : avg(a => a.pos)), nc: () => project(sym ? ctr : avg(a => !a.pos)),
    top: cy - H0 / 2 - 40, bot: cy + H0 / 2 + 40, left: cx - W0 / 2, right: cx + W0 / 2,
    front: () => atoms.filter(a => a.k === layers - 1).map(a => ({p: project(a.m.position), pos: a.pos})),
    topPx: x => project(V(x, cy - H0 / 2 - 40, (layers - 1) / 2 * dz)), botPx: x => project(V(x, cy + H0 / 2 + 40, (layers - 1) / 2 * dz)),
  };
}

// =====================================================================================================
// 수정 결정(육각기둥 + 뾰족한 끝), 누름판 — history
// =====================================================================================================
const QTZ = group('quartz');
const qz = {};
{
  const prism = new THREE.CylinderGeometry(1, 1, 1, 6, 1); prism.translate(0, 0.5, 0);
  const tip = new THREE.ConeGeometry(1, 1, 6, 1); tip.translate(0, 0.5, 0);
  qz.prism = new THREE.Mesh(prism, M.quartz); qz.tip = new THREE.Mesh(tip, M.quartz); qz.plate = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M.plate);
  QTZ.add(qz.prism, qz.tip, qz.plate);
}
/** 수정: 가운데 (cx, cy), 폭 wd, 높이 hgt(누르면 줄어듦), 둘레 회전 spin(도). 돌려주는 값: 왼·오른 면의 화면 x, 위 끝 y. */
export function setQuartz(o) {
  const {cx, cy, wd, hgt} = o, r = wd / 2, body = hgt * 0.78, tipH = hgt * 0.22;
  QTZ.position.copy(V(cx, cy + hgt / 2, 0)); QTZ.rotation.y = (o.spin ?? 0) * D2R;
  qz.prism.scale.set(r * U, body * U, r * U); qz.prism.position.set(0, 0, 0);
  qz.tip.scale.set(r * U, tipH * U, r * U); qz.tip.position.set(0, body * U, 0);
  qz.plate.visible = !!o.plate;
  if (o.plate) { qz.plate.scale.set(wd * 1.5 * U, 18 * U, wd * 1.3 * U); qz.plate.position.set(0, (hgt + 12) * U, 0); qz.plate.rotation.y = -(o.spin ?? 0) * D2R; }
  QTZ.updateMatrixWorld(true);
  return {top: project(wp(QTZ, new THREE.Vector3(0, hgt * U, 0)))[1], left: project(V(cx - r, cy, 0))[0], right: project(V(cx + r, cy, 0))[0]};
}

// ---- 수정 대 피지티 덩어리(symmetry 둘째), 떨리는 수정(case) ----------------------------------------------
const BLK = group('blocks');
const blk = [0, 1].map(i => { const m = new THREE.Mesh(box(280, 330, 200), i ? M.pzt : M.quartz), p = new THREE.Mesh(box(300, 20, 220), M.plate); BLK.add(m, p); return {m, p}; });
export function setBlocks(press) {
  [[300, 0], [780, 1]].forEach(([x, i]) => {
    const top = 720 + press * 10;
    blk[i].m.scale.set(1, (330 - press * 10) / 330, 1); blk[i].m.position.copy(V(x, top + 165 - press * 5, 0));
    blk[i].p.position.copy(V(x, top - 12, 0));
  });
}
const VIB = group('vib');
const vb = {q: new THREE.Mesh(box(200, 240, 150), M.quartz), e: [0, 1].map(() => new THREE.Mesh(box(15, 260, 170), M.metal))};
VIB.add(vb.q, ...vb.e);
export function setVib(vib) {
  vb.q.scale.set((200 + vib) / 200, 1, 1); vb.q.position.copy(V(540, 800, 0));
  vb.e[0].position.copy(V(432 - vib / 2, 800, 0)); vb.e[1].position.copy(V(648 + vib / 2, 800, 0));
}

// =====================================================================================================
// spark 장면: 전선 끝(둥근 금속) — 틈 — 금속 덩어리, 공기 분자, 전자
// =====================================================================================================
const GAPS = group('gap');
const gs = {air: [], el: []};
export const GX0 = 260, GX1 = 800, GY = 860;
{
  const tipCyl = new THREE.Mesh(cylX(46, GX0 - 80 - 40), M.elec); tipCyl.position.copy(V(80, GY, 0)); GAPS.add(tipCyl);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(46 * U, 28, 18), M.elec); ball.position.copy(V(GX0 - 40, GY, 0)); ball.scale.x = 0.9; GAPS.add(ball);
  const w = new THREE.Mesh(cylX(9, 60), M.wire); w.position.copy(V(20, GY, 0)); GAPS.add(w);
  const blkm = new THREE.Mesh(box(140, 320, 220), M.plate); blkm.position.copy(V(GX1 + 70, GY, 0)); GAPS.add(blkm);
  for (let i = 0; i < 64; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(8 * U, 14, 8), M.air); m.position.copy(V(lerp(GX0 + 16, GX1 - 16, rnd(i)), GY - 130 + rnd(i + 99) * 260, (rnd(i + 51) - 0.5) * 200)); GAPS.add(m); gs.air.push(m); }
  for (let i = 0; i < 64; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(7 * U, 12, 8), M.electron); GAPS.add(m); gs.el.push(m); }
}
export const airPx = () => gs.air.map(m => project(m.position));
/** 전자 사태: 세대 g 에 2^g 개(2D 판과 같은 수식). firstAt = 첫 전자의 x(px) 또는 null. */
export function setElectrons(av, first) {
  let n = 0;
  if (av > 0.001) for (let gI = 0; gI < 6; gI++) {
    const cnt = 2 ** gI, xq = clamp(av * 6 - gI);
    if (xq <= 0 || (xq >= 1 && gI < 5)) continue;
    for (let k = 0; k < cnt && n < gs.el.length; k++) {
      const x = lerp(GX0 + gI * (GX1 - GX0) / 6, GX0 + (gI + 1) * (GX1 - GX0) / 6, xq), y = GY + (rnd(gI * 31 + k) - 0.5) * 26 * (gI + 1), z = (rnd(gI * 17 + k) - 0.5) * 20 * (gI + 1);
      const m = gs.el[n++]; m.visible = true; m.position.copy(V(x, y, z));
    }
  }
  if (first != null && n < gs.el.length) { const m = gs.el[n++]; m.visible = true; m.position.copy(V(first, GY, 0)); }
  for (; n < gs.el.length; n++) gs.el[n].visible = false;
}
// 작은 가스 불(spark 장면 끝): 5 개
const SGAS = group('sgas');
const sg = [];
for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(FLAME, flameOuter), c = new THREE.Mesh(FLAME, flameCore); SGAS.add(o, c); sg.push([o, c]); }
export function setSmallFlames(t, gf) {
  sg.forEach(([o, c], i) => {
    const x = 640 + i * 30, h = (70 + 14 * Math.sin(t * 10 + i)) * gf;
    o.position.copy(V(x, 1050, 30)); c.position.copy(V(x, 1050, 30));
    o.scale.set(36 * U, h * U, 36 * U); c.scale.set(16 * U, h * 0.55 * U, 16 * U); o.visible = c.visible = gf > 0.01;
  });
}
