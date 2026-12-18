// 답글 릴스 · 비공유 전자쌍 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 물 분자: 산소 핵 · 수소 핵 두 개(무광 공, three.js) + 전자쌍 네 개를 점 구름(전자 밀도)으로. 78 물 분자 편 model.mjs 의 기하를 그대로 쓴다:
// 단위 pm, O 원점, H–O–H 평면 = x·y 평면(결합은 아래쪽), 비공유 쌍은 y·z 평면(위쪽). 결합 길이 95.84 pm, 결합각 104.5°.
// 점 구름의 모양은 설명 모형(그림용, 차이를 과장): 공유 쌍은 결합 축을 따라 가늘고 길게, 비공유 쌍은 산소 가까이에서 뭉툭하게 넓게.
// 점(파티클)은 분자 좌표에서 뽑고 three.js 카메라로 투영해, 산소 핵보다 먼 점은 3D 층 아래, 가까운 점은 위에 찍는다(2026-12-18 YK '파티클로 다시 만들어').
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

const sph = new THREE.SphereGeometry(1, 28, 18);

// ---- 점 구름(전자 밀도) ----
// 덩어리 하나 = N 개의 점. 점마다 고정된 표준정규 표본(g: 축 방향, 옆 두 방향)을 갖고, 모양 {d, sL, sT} 로 늘려 놓는다.
// 같은 점이 매 프레임 같은 자리라서 깜빡이지 않는다. 아주 작게 떨리고(전자 구름이 살아 있는 느낌) 밝기가 조금씩 바뀐다.
export const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const gauss = i => { const u = Math.max(1e-6, rnd(i * 2 + 1)), v = rnd(i * 2 + 2); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const tg = i => { let g = gauss(i), k = 1; while (Math.abs(g) > 2.4) g = gauss(i + 7919 * k++); return g; };
const N_LOBE = 380, N_GHOST = 150;
export const SIG = 0.8;
const HAZE_R = 4.4, HAZE_A = 0.11;   // 표본 σ = 모양 폭 × SIG. 구름 가장자리(2σ) = 폭 × 1.6
const mkSet = (n, seed) => Array.from({length: n}, (_, j) => { const i = seed * 10007 + j * 13;
  return {gL: tg(i), gA: tg(i + 3), gB: tg(i + 5), ph: rnd(i + 9) * 6.283, w: 0.6 + rnd(i + 11) * 0.9, r: rnd(i + 17), hi: rnd(i + 19),
    // 하나로 이어진 구름(model 장면) 쪽 자리: 산소 둘레 큰 구름 또는 수소 쪽 작은 구름
    cz: rnd(i + 23), c1: tg(i + 29), c2: tg(i + 31), c3: tg(i + 37)}; });
const SETS = [0, 1, 2, 3].map(k => mkSet(N_LOBE, k + 1)), GSET = mkSet(N_GHOST, 9);
let T = 0; export const setT = t => { T = t; };
const PTS = [];   // 이번 프레임의 점: {v(분자 좌표), col, a, s}
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), Yax = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion();
function basis(dir) { _q.setFromUnitVectors(Yax, dir.clone().normalize()); _y.set(0, 1, 0).applyQuaternion(_q); _x.set(1, 0, 0).applyQuaternion(_q); _z.set(0, 0, 1).applyQuaternion(_q); }
const C = s => new THREE.Color(s);
function pushSet(set, {dir, d, sL, sT, color, alpha = 1}, D, cq = 0, sz = 1) {
  if (alpha <= 0.01) return;
  basis(dir); const c0 = C(color), cH = c0.clone().lerp(new THREE.Color('#FFFFFF'), 0.35), cN = C(PAL.neutral);
  const shown = Math.min(1, alpha * 1.25);
  for (const p of set) {
    if (p.r > shown) continue;
    const jl = 0.10 * Math.sin(T * p.w * 2.1 + p.ph), jt = 0.10 * Math.cos(T * p.w * 1.7 + p.ph * 1.3);
    const v = dir.clone().multiplyScalar(d).addScaledVector(_y, (p.gL + jl) * sL * SIG).addScaledVector(_x, (p.gA + jt) * sT * SIG).addScaledVector(_z, (p.gB - jt) * sT * SIG);
    if (cq > 0.001) {   // 하나의 구름: 산소 둘레(70%) 또는 두 수소 쪽(각 15%)
      const w = p.cz < 0.7 ? new THREE.Vector3(p.c1 * 34, 10 + p.c2 * 32, p.c3 * 31)
        : D[p.cz < 0.85 ? 0 : 1].clone().multiplyScalar(96 * 0.72).add(new THREE.Vector3(p.c1 * 19, p.c2 * 22, p.c3 * 19));
      v.lerp(w, cq);
    }
    const inner = Math.exp(-0.5 * (p.gL * p.gL + p.gA * p.gA + p.gB * p.gB) / 2);
    const col = c0.clone().lerp(cH, inner * 0.9 * (0.6 + 0.4 * p.hi)).lerp(cN, cq);
    const tw = 0.75 + 0.25 * Math.sin(T * p.w * 3.0 + p.ph * 2);
    PTS.push({v, col: '#' + col.getHexString(), a: alpha * tw * (0.55 + 0.45 * inner), s: sz * (0.8 + 0.5 * p.hi)});
  }
}
// 화면에 점 찍기(which = 'back' | 'front'). setMol·aim 뒤에, 3D 층(draw) 앞뒤로 한 번씩 부른다.
export function drawPts(stage, which, alpha = 1) {
  if (!PTS.length || alpha <= 0.01) return;
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const inv = c.matrixWorldInverse, zO = mol.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).z;
  const pxPm = mol.scale.x / U, w = new THREE.Vector3(), q = new THREE.Vector3(), ctx = stage.ctx;
  const list = [];
  for (const p of PTS) {
    w.copy(p.v); mol.localToWorld(w); q.copy(w).applyMatrix4(inv);
    const back = q.z < zO; if ((which === 'back') !== back) continue;
    const persp = DIST / Math.max(0.5, -q.z);   // 카메라 거리로 크기 보정
    w.project(c); list.push({x: (w.x * 0.5 + 0.5) * 1080, y: (1 - (w.y * 0.5 + 0.5)) * 1920, z: q.z, r: Math.max(1.2, Math.min(5.5, 0.85 * pxPm * persp * p.s)), col: p.col, a: p.a});
  }
  list.sort((a, b) => a.z - b.z);
  ctx.save();
  // 옅은 안개: 점마다 큰 원을 아주 옅게 겹쳐, 점이 빽빽한 곳(전자가 있을 확률이 큰 곳)이 은은하게 밝아진다
  for (const o of list) {
    if (o.y < RECT[1] - 60 || o.y > RECT[1] + RECT[3] + 60) continue;
    ctx.globalAlpha = Math.min(1, o.a * alpha * HAZE_A); ctx.fillStyle = o.col;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r * HAZE_R, 0, Math.PI * 2); ctx.fill();
  }
  for (const o of list) {
    if (o.y < RECT[1] - 40 || o.y > RECT[1] + RECT[3] + 40) continue;
    ctx.globalAlpha = Math.min(1, o.a * alpha); ctx.fillStyle = o.col;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- 분자 ----
export const mol = new THREE.Group(); scene.add(mol);
const nucM = (c) => mat(c, {roughness: 0.5});
const O = new THREE.Mesh(sph, nucM(PAL.nucO)); O.scale.setScalar(11); mol.add(O);
const H = [0, 1].map(() => { const m = new THREE.Mesh(sph, nucM(PAL.nucH)); m.scale.setScalar(7.5); mol.add(m); return m; });
const dotM = mat(PAL.cream, {roughness: 0.6}), dots = Array.from({length: 8}, () => { const m = new THREE.Mesh(sph, dotM); m.scale.setScalar(3.6); mol.add(m); return m; });

/** 분자 놓기. S = {cx, cy, pxPerPm, spin(도, y 축), beta, lam, bond, lone(모양), lobeA[4], col[4], hA, oA,
 *  ghost:{k(어느 쌍 자리), shape, color, alpha}, dots:[{p:Vector3(pm) | null}], cloud(0..1)} */
export function setMol(S) {
  mol.position.copy(V(S.cx, S.cy, 0)); mol.scale.setScalar((S.pxPerPm ?? 3) * U);
  mol.rotation.set((S.tilt ?? 0) * D2R, (S.spin ?? 0) * D2R, 0);
  const D = dirs(S.beta ?? ANG_REAL / 2, S.lam ?? LAM_WIDE);
  O.visible = (S.oA ?? 1) > 0.01; O.material.opacity = S.oA ?? 1; O.material.transparent = (S.oA ?? 1) < 1;
  H.forEach((m, k) => { m.position.copy(D[k]).multiplyScalar(R_OH); m.visible = (S.hA ?? 1) > 0.01; m.material.opacity = S.hA ?? 1; m.material.transparent = (S.hA ?? 1) < 1; });
  const shp = [S.bond ?? SHAPE.bond, S.bond2 ?? S.bond ?? SHAPE.bond, S.lone ?? SHAPE.lone, S.lone ?? SHAPE.lone];
  const col = S.col ?? [PAL.cool, PAL.cool, PAL.warm, PAL.warm], la = S.lobeA ?? [1, 1, 1, 1], cq = S.cloud ?? 0;
  PTS.length = 0;
  const sp = S.spread ?? 1;   // 구름 퍼짐 배수(hook 첫 순간: 산소 곁에 뭉쳐 있다가 퍼짐)
  SETS.forEach((set, k) => pushSet(set, {dir: D[k], d: shp[k].d * (0.6 + 0.4 * sp), sL: shp[k].sL * sp, sT: shp[k].sT * sp, color: col[k], alpha: la[k]}, D, cq, S.dotScale ?? 1));
  dots.forEach((m, i) => { const p = S.dots?.[i]; m.visible = !!p; if (p) m.position.copy(p); });
  mol.updateMatrixWorld(true);
  return D;
}
/** 구름 가장자리(2σ) 윤곽: 쌍 방향 D[k] 와 분자 x 축이 이루는 면 위의 타원 → 화면 점들(잔상 비교용 점선). */
export function lobeOutline(D, k, {d, sL, sT}, n = 56) {
  basis(D[k]); const out = [];
  for (let i = 0; i <= n; i++) { const th = i / n * Math.PI * 2;
    out.push(molPx(D[k].clone().multiplyScalar(d).addScaledVector(_y, Math.cos(th) * sL * SIG * 2).addScaledVector(_x, Math.sin(th) * sT * SIG * 2))); }
  return out;
}
/** 분자 좌표(pm) 한 점 → 화면 px. setMol 과 aim 뒤에 쓴다. */
export const molPx = v => project(mol.localToWorld(v.clone()));
export const THREE_V = THREE.Vector3;
export {C};
