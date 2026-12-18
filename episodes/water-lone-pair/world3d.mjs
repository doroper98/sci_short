// 답글 릴스 · 비공유 전자쌍 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 물 분자: 산소 핵 · 수소 핵 두 개(무광 공) + 전자쌍 네 덩어리(반투명 타원체 세 겹). 78 물 분자 편 model.mjs 의 기하를 그대로 쓴다:
// 단위 pm, O 원점, H–O–H 평면 = x·y 평면(결합은 아래쪽), 비공유 쌍은 y·z 평면(위쪽). 결합 길이 95.84 pm, 결합각 104.5°.
// 덩어리 모양은 설명 모형(그림용, 차이를 과장): 공유 쌍은 결합 축을 따라 가늘고 길게, 비공유 쌍은 산소 가까이에서 뭉툭하게 넓게.
// 색: 공유 쌍 = 한색(하늘색, 78편 cool), 비공유 쌍 = 난색(주황, 78편 warm), '네 쌍이 똑같다면' = 회색. 스스로 빛나는 것은 없다.
// 화면 자: V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). mushroom-wind world3d.mjs 의 틀을 옮겨 왔다.
import {THREE, drawThree, mat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
export function aim(yaw = 0, pitch = 0, pivot = [540, 960], zoom = 1) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST / zoom); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const dx = (pivot[0] - 540) * U / zoom, dy = (960 - pivot[1]) * U / zoom;
  cam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); cam.updateMatrixWorld(true);
}
export const RECT = [0, 420, 1080, 840];
export const draw = (stage, o = {}) => drawThree(stage, scene, cam, {rect: o.rect ?? RECT, ...o});
export function project(v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}

// ---- 기하(78편 model.mjs 와 같은 값) ----
export const R_OH = 95.84, ANG_REAL = 104.5, ANG_TET = 109.4712;
export const LAM_TET = ANG_TET / 2, LAM_WIDE = 58.5;   // 비공유 쌍 반각: 정사면체 54.7°, 넓게 퍼진 모습은 설명값(78편과 같음)
/** 결합 반각 beta, 비공유 반각 lam → 네 방향 [b1, b2, l1, l2](단위 벡터, 분자 좌표) */
export function dirs(beta, lam) {
  const b = beta * D2R, l = lam * D2R;
  return [[-Math.sin(b), -Math.cos(b), 0], [Math.sin(b), -Math.cos(b), 0], [0, Math.cos(l), Math.sin(l)], [0, Math.cos(l), -Math.sin(l)]]
    .map(a => new THREE.Vector3(...a));
}
// 덩어리 모양(pm, 그림값): d = 산소 핵에서 중심까지, sL = 축 방향 폭, sT = 옆 폭
export const SHAPE = {bond: {d: 60, sL: 27, sT: 14}, lone: {d: 44, sL: 20, sT: 24}};
export const mixShape = (a, b, q) => ({d: a.d + (b.d - a.d) * q, sL: a.sL + (b.sL - a.sL) * q, sT: a.sT + (b.sT - a.sT) * q});

const sph = new THREE.SphereGeometry(1, 28, 18), Yax = new THREE.Vector3(0, 1, 0);
const SHELLS = [[2.0, 0.14], [1.45, 0.2], [0.85, 0.36]];   // [σ 배수, 불투명도]
function makeLobe(parent, bias) {
  const g = new THREE.Group(); parent.add(g);
  const ms = SHELLS.map(([k, op], i) => { const m = mat('#FFFFFF', {roughness: 0.85, opacity: op}); m.transparent = true; m.depthWrite = false;
    const me = new THREE.Mesh(sph, m); me.userData.sortBias = bias - i * 0.01; g.add(me); return {me, k, op}; });
  return {g, set({dir, d, sL, sT, color, alpha = 1}) {
    g.visible = alpha > 0.01; if (!g.visible) return;
    g.position.copy(dir).multiplyScalar(d); g.quaternion.setFromUnitVectors(Yax, dir.clone().normalize());
    for (const {me, k, op} of ms) { me.scale.set(sT * k, sL * k, sT * k); me.material.color.set(color); me.material.opacity = op * alpha; }
  }};
}

// ---- 분자 ----
export const mol = new THREE.Group(); scene.add(mol);
const nucM = (c) => mat(c, {roughness: 0.5});
const O = new THREE.Mesh(sph, nucM(PAL.nucO)); O.scale.setScalar(11); mol.add(O);
const H = [0, 1].map(() => { const m = new THREE.Mesh(sph, nucM(PAL.nucH)); m.scale.setScalar(7.5); mol.add(m); return m; });
const lobes = [0, 1, 2, 3].map(i => makeLobe(mol, i * 0.002));
const ghost = makeLobe(mol, 0.05);                    // 비교용 잔상(공유 쌍 모양)
const dotM = mat(PAL.cream, {roughness: 0.6}), dots = Array.from({length: 8}, () => { const m = new THREE.Mesh(sph, dotM); m.scale.setScalar(3.6); mol.add(m); return m; });
const cloudM = mat(PAL.neutral, {roughness: 0.9, opacity: 0.2}); cloudM.transparent = true; cloudM.depthWrite = false;
const cloud = [new THREE.Mesh(sph, cloudM), new THREE.Mesh(sph, cloudM.clone()), new THREE.Mesh(sph, cloudM.clone())];
cloud.forEach(m => { m.userData.sortBias = 0.1; mol.add(m); });

/** 분자 놓기. S = {cx, cy, pxPerPm, spin(도, y 축), beta, lam, bond, lone(모양), lobeA[4], col[4], hA, oA,
 *  ghost:{k(어느 덩어리 자리), shape, color, alpha}, dots:[{p:Vector3(pm) | null}], cloud(0..1)} */
export function setMol(S) {
  mol.position.copy(V(S.cx, S.cy, 0)); mol.scale.setScalar((S.pxPerPm ?? 3) * U);
  mol.rotation.set((S.tilt ?? 0) * D2R, (S.spin ?? 0) * D2R, 0);
  const D = dirs(S.beta ?? ANG_REAL / 2, S.lam ?? LAM_WIDE);
  O.visible = (S.oA ?? 1) > 0.01; O.material.opacity = S.oA ?? 1; O.material.transparent = (S.oA ?? 1) < 1;
  H.forEach((m, k) => { m.position.copy(D[k]).multiplyScalar(R_OH); m.visible = (S.hA ?? 1) > 0.01; m.material.opacity = S.hA ?? 1; m.material.transparent = (S.hA ?? 1) < 1; });
  const shp = [S.bond ?? SHAPE.bond, S.bond2 ?? S.bond ?? SHAPE.bond, S.lone ?? SHAPE.lone, S.lone ?? SHAPE.lone];
  const col = S.col ?? [PAL.cool, PAL.cool, PAL.warm, PAL.warm], la = S.lobeA ?? [1, 1, 1, 1];
  lobes.forEach((L, k) => L.set({dir: D[k], ...shp[k], color: col[k], alpha: la[k]}));
  const gh = S.ghost; if (gh && gh.alpha > 0.01) ghost.set({dir: D[gh.k], ...gh.shape, color: gh.color, alpha: gh.alpha}); else ghost.g.visible = false;
  dots.forEach((m, i) => { const p = S.dots?.[i]; m.visible = !!p; if (p) m.position.copy(p); });
  const cq = S.cloud ?? 0;
  cloud.forEach((m, i) => { m.visible = cq > 0.01; m.material.opacity = 0.22 * cq; });
  if (cq > 0.01) { cloud[0].position.set(0, 10, 0); cloud[0].scale.set(76, 72, 70); cloud[1].position.copy(D[0]).multiplyScalar(R_OH * 0.7); cloud[2].position.copy(D[1]).multiplyScalar(R_OH * 0.7);
    cloud[1].scale.set(44, 52, 44); cloud[2].scale.set(44, 52, 44); }
  mol.updateMatrixWorld(true);
  return D;
}
/** 분자 좌표(pm) 한 점 → 화면 px. setMol 과 aim 뒤에 쓴다. */
export const molPx = v => project(mol.localToWorld(v.clone()));
export const THREE_V = THREE.Vector3;
export const C = s => new THREE.Color(s);
export const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
