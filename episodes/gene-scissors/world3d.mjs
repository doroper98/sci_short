// 109 유전자 가위 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 이중나선 · 안내 RNA · 카스나인 단백질 · 두 날 · 본보기 가닥 · 세균과 바이러스 · 크리스퍼 구간 · 햇수 막대 ·
// 글자 칸 · 적혈구는 모두 three.js 메시이고 pipeline/render/three3d.mjs 의 drawThree 로 그린다.
// 글·이름표·계기 숫자·자막만 2D(scenes.mjs). 111 눈송이 · 114 버섯 포자의 world3d.mjs 틀을 옮겨 왔다.
//
// 자: 1 단위 = 100 px. V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점이다.
// 카메라는 pivot(화면 px)을 그 자리에 붙인 채 zoom 만큼 다가간다 — zoom 1 이면 화면 너비가 10.8 단위.
// DNA 는 rig 묶음 안에 있어, focus(mx, my) 로 모형의 한 점을 화면 가운데 띠로 끌어온다.
import {THREE, drawThree, mat, glowMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';
import {MATCH_N, SEED_N} from './plan.mjs';

const U = 0.01, D2R = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, q) => a + (b - a) * q;
const smooth = x => { const q = clamp(x); return q * q * (3 - 2 * q); };

export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
export const BAND = [0, 420, 1080, 840];          // 3D 를 그리는 화면 띠 [x, y, w, h]
const BAND_MID = [540, BAND[1] + BAND[3] / 2];    // 띠의 한가운데(화면 px)

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.5, 200);

/** 카메라: pivot(화면 px)을 그 자리에 둔 채 yaw(좌우)·pitch(내려다봄) 만큼 돌리고 zoom 만큼 다가간다. */
export function aim({yaw = 0, pitch = 7, pivot = BAND_MID, zoom = 1} = {}) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST / zoom); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  cam.position.addScaledVector(right, -(pivot[0] - 540) * U / zoom).addScaledVector(up, -(960 - pivot[1]) * U / zoom);
  cam.updateMatrixWorld(true);
}
/** 3D 층을 그린다(바탕 위, 글자 아래). */
export function draw(stage, o = {}) { return drawThree(stage, scene, cam, {rect: BAND, ...o}); }
/** 3D 점 → 화면 px [x, y]. aim() 뒤에 쓴다. */
export function project(v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c);
  return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}

// ---- 공통 기하·재질 ---------------------------------------------------------------------------------
const G = {
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1),
  ball: new THREE.SphereGeometry(1, 14, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
};
const M = {
  bbA: mat(PAL.strandA, {roughness: 0.75}), bbB: mat(PAL.strandB, {roughness: 0.75}),
  base: mat(PAL.base, {roughness: 0.85}), baseDim: mat(PAL.baseDim, {roughness: 0.9}),
  guide: mat(PAL.warm, {roughness: 0.6}), tmpl: mat(PAL.tmpl, {roughness: 0.75}),
  prot: mat(PAL.prot, {roughness: 0.85}), protHi: mat(PAL.protHi, {roughness: 0.8}),
  blade: mat(PAL.blade, {roughness: 0.35, metalness: 0.4}),
  cell: mat('#2C4A5E', {roughness: 0.8}), shell: mat('#3C5162', {roughness: 0.8}),
  grey: mat(PAL.grey, {roughness: 0.9}), bar: mat('#4A4844', {roughness: 0.9}),
  cool: mat(PAL.cool, {roughness: 0.7}), warm: mat(PAL.warm, {roughness: 0.7}),
  red: mat('#B4524A', {roughness: 0.8}), redHi: mat('#D4796A', {roughness: 0.75}),
  pam: glowMat(PAL.pam, 1.7), match: glowMat(PAL.match, 1.3), gap: glowMat(PAL.gap, 1.9),
  spark: glowMat(PAL.warmHi, 1.5),
};

const UP = new THREE.Vector3(0, 1, 0), TMP = new THREE.Vector3();
/** 막대 하나를 두 점 사이에 놓는다(굵기 r). */
function bar(m, a, b, r) {
  const d = TMP.subVectors(b, a), len = d.length();
  if (!(len > 1e-5)) { m.visible = false; return; }
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(r, len, r);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.visible = true;
}
const ball = (m, p, r) => { m.position.copy(p); m.scale.setScalar(Math.max(1e-4, r)); m.visible = r > 1e-3; };

const groups = {};
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
const add = (geom, material, parent) => { const m = new THREE.Mesh(geom, material); m.visible = false; parent.add(m); return m; };
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }

// ---- 1. DNA 묶음 -----------------------------------------------------------------------------------
// 염기쌍 26개. 0~19 = 안내 RNA 가 맞춰 보는 20글자, 20~22 = 세 글자 신호(PAM), 23~25 = 그 너머.
// 끊는 자리는 신호에서 세 글자 떨어진 곳 = 16번과 17번 사이.
export const BP = 26, RISE = 0.40, TURN = Math.PI * 2 / 10.5, RAD = 0.62;
export const SPACER = [0, 19], PAM = [20, 22], CUT_I = 16, SEED0 = SPACER[1] - SEED_N + 1;
export const xOf = i => (i - (BP - 1) / 2) * RISE;
const ang = i => i * TURN;
const isSpacer = i => i >= SPACER[0] && i <= SPACER[1];
const isPam = i => i >= PAM[0] && i <= PAM[1];
/** 신호 쪽부터 센 맞은 글자: m 개를 맞췄으면 19번부터 거꾸로 m 개가 맞은 것이다. */
const isMatched = (i, m) => isSpacer(i) && i > SPACER[1] - m;

const dnaG = group('dna');
const rig = new THREE.Group(); dnaG.add(rig);
const D = {nodeA: [], nodeB: [], linkA: [], linkB: [], base: [], pamGlow: [], matchGlow: [], guide: [], guideLink: [], tmpl: [], tmplLink: []};
for (let i = 0; i < BP; i++) {
  D.nodeA.push(add(G.ball, M.bbA, rig)); D.nodeB.push(add(G.ball, M.bbB, rig));
  D.base.push(add(G.cyl, M.base, rig));
  D.pamGlow.push(add(G.ball, M.pam, rig)); D.matchGlow.push(add(G.ball, M.match, rig));
  D.guide.push(add(G.ball, M.guide, rig)); D.tmpl.push(add(G.ball, M.tmpl, rig));
  if (i < BP - 1) { D.linkA.push(add(G.cyl, M.bbA, rig)); D.linkB.push(add(G.cyl, M.bbB, rig)); D.guideLink.push(add(G.cyl, M.guide, rig)); D.tmplLink.push(add(G.cyl, M.tmpl, rig)); }
}
const protein = new THREE.Group(); rig.add(protein);
// 가닥을 감싸 쥔 모양: 덩어리들이 뒤쪽(z 음수)에서 위아래로 두르고, 보는 쪽은 열어 둬 나선이 가려지지 않는다.
[[0, 0.12, -0.92, 0.68, 1], [0, 0.95, -0.42, 0.6, 0], [-0.64, 0.56, -0.66, 0.48, 0], [0.66, 0.6, -0.6, 0.46, 0],
 [0, -0.88, -0.44, 0.54, 0], [-0.52, -0.5, -0.66, 0.42, 0], [0.56, -0.46, -0.62, 0.4, 0]]
  .forEach(([x, y, z, r, hi]) => { const m = add(G.ball, hi ? M.protHi : M.prot, protein); m.position.set(x, y, z); m.scale.setScalar(r); m.visible = true; });
const bladeA = add(G.box, M.blade, rig), bladeB = add(G.box, M.blade, rig);
const gapGlow = [add(G.ball, M.gap, rig), add(G.ball, M.gap, rig)];
const letters = []; for (let i = 0; i < 11; i++) letters.push(add(G.box, M.bar, rig));

// 긴 실(hook 에서만): 26쌍 모형의 양 끝에서 이어지는 DNA 의 나머지 — 멀리서 보면 접힌 실 한 가닥이다.
// 가운데 줄(y 0)의 |x| < 5.1 자리가 이중나선 모형이고, 실은 그 양 끝에서 나와 위아래로 세 줄씩 지그재그로 접힌다(그림용 — 실제 접힘 아님).
const THREAD_R = 0.65, ROW = 2.8, XE = 13;   // 굵기는 이중나선 모형의 지름(약 1.3)과 같게
function threadPath(side) {     // side +1: 위쪽 반(오른쪽 끝에서 나감), −1: 아래쪽 반(왼쪽 끝에서 나감)
  const pts = [], wig = (x, k) => 0.3 * Math.sin(x * 1.1 + k * 1.7);
  const run = (x0, x1, y, k) => { const n = 40; for (let j = 0; j <= n; j++) { const x = x0 + (x1 - x0) * j / n; pts.push(new THREE.Vector3(x, y + wig(x, k), -0.2)); } };
  const turn = (x, y0, y1) => { const r = (y1 - y0) / 2, cy = (y0 + y1) / 2, sx = Math.sign(x); for (let j = 1; j < 8; j++) { const a = -Math.PI / 2 + Math.PI * j / 8; pts.push(new THREE.Vector3(x + sx * Math.cos(a) * Math.abs(r), cy + Math.sin(a) * r, -0.2)); } };
  let x = side * 5.1, dir = side;
  run(x, side * XE, 0, 0); x = side * XE;
  for (let k = 1; k <= 3; k++) { const y0 = side * (k - 1) * ROW, y1 = side * k * ROW; turn(x, y0, y1); run(x, -x, y1, k); x = -x; }
  pts[0].z = 0;
  return new THREE.CatmullRomCurve3(pts);
}
const threadMesh = [1, -1].map(sd => add(new THREE.TubeGeometry(threadPath(sd), 360, THREAD_R, 10, false), M.bbA, rig));
/** 긴 실을 보인다(hook). k = 0 이면 숨김. */
export function thread(k = 1) { threadMesh.forEach(m => { m.visible = k > 0.01; }); }

function hideDna() {
  const off = m => { m.visible = false; };
  Object.values(D).forEach(a => a.forEach(off));
  gapGlow.forEach(off); letters.forEach(off); threadMesh.forEach(off);
  bladeA.visible = false; bladeB.visible = false; protein.visible = false;
}

/**
 * DNA 한 토막을 세운다.
 *   open  0~1 신호 옆 20글자에서 두 가닥이 벌어진 정도    match 0~1 신호 쪽부터 맞춘 글자의 비율
 *   part  0~1 끊긴 두 끝이 벌어진 정도(>0 이면 16/17 사이가 이미 끊긴 것)   mis 어긋난 글자 번호(없으면 -1)
 *   guide 0~1 안내 RNA   pam 0~1 신호가 빛나는 정도   tmpl 0~1 본보기 DNA   spin 나선을 돌린 각
 * 돌려주는 값: 끊는 자리와 신호의 모형 x(카메라·이름표가 쓴다).
 */
export function dna(s = {}) {
  hideDna();
  const open = clamp(s.open ?? 0), m = Math.round(clamp(s.match ?? 0) * MATCH_N), part = clamp(s.part ?? 0);
  const spin = s.spin ?? 0, mis = s.mis ?? -1, cut = part > 0.001, gShow = clamp(s.guide ?? 0), tShow = clamp(s.tmpl ?? 0);
  const sep = cut ? (s.sep ?? 0) : 0, fresh = clamp(s.fresh ?? 0);   // sep: 끊긴 두 토막을 더 벌림(단위) · fresh: 본보기를 보고 새로 넣은 두 글자
  const shift = i => (cut ? (i > CUT_I ? 1 : -1) * (part * 0.42 + sep) : 0);
  const openAt = i => open * (isSpacer(i) ? clamp(smooth((SPACER[1] + 1 - i) / 2.2) + 0.25) : 0);
  const pos = (i, strand) => {
    const a = ang(i) + spin + (strand === 'B' ? Math.PI : 0), o = openAt(i);
    const r = RAD + (strand === 'B' ? o * 0.95 : o * 0.12);
    return new THREE.Vector3(xOf(i) + shift(i), Math.cos(a) * r + (strand === 'B' ? o * 0.5 : -o * 0.1), Math.sin(a) * r);
  };
  const gPos = i => {
    const a = ang(i) + spin + Math.PI * 0.42, o = openAt(i);
    return new THREE.Vector3(xOf(i) + shift(i), Math.cos(a) * (RAD + o * 0.3) - 0.06, Math.sin(a) * (RAD + o * 0.3));
  };
  const A = [], B = [], Gp = [];
  for (let i = 0; i < BP; i++) { A.push(pos(i, 'A')); B.push(pos(i, 'B')); Gp.push(gPos(i)); }
  for (let i = 0; i < BP; i++) {
    ball(D.nodeA[i], A[i], 0.115); ball(D.nodeB[i], B[i], 0.115);
    if (i < BP - 1) {
      const across = cut && i === CUT_I;                    // 끊긴 자리에서는 등뼈도 끊어진다
      if (!across) { bar(D.linkA[i], A[i], A[i + 1], 0.075); bar(D.linkB[i], B[i], B[i + 1], 0.075); }
    }
    const broken = cut && (i === CUT_I || i === CUT_I + 1);
    const isFresh = fresh > 0.5 && (i === CUT_I || i === CUT_I + 1);
    if (openAt(i) < 0.35 && !broken) { D.base[i].material = isFresh ? M.tmpl : isPam(i) ? M.base : M.baseDim; bar(D.base[i], A[i], B[i], isFresh ? 0.085 : 0.062); }
    if (isPam(i)) ball(D.pamGlow[i], A[i], 0.19 * clamp(s.pam ?? 1));
    if (gShow > 0.01 && isSpacer(i)) {
      D.guide[i].material = i === mis ? M.cool : M.guide;          // 어긋난 글자는 한색으로 — 빛나지 않는다
      ball(D.guide[i], Gp[i], (i === mis ? 0.15 : 0.1) * gShow);
      if (i < SPACER[1] && !(cut && i === CUT_I)) bar(D.guideLink[i], Gp[i], gPos(i + 1), 0.055 * gShow);
      if (isMatched(i, m) && i !== mis) ball(D.matchGlow[i], Gp[i].clone().lerp(A[i], 0.5), 0.085 * gShow);
    }
    if (tShow > 0.01 && i >= CUT_I - 5 && i <= CUT_I + 6) {
      const q = new THREE.Vector3(xOf(i), -1.35 + tShow * 0.18, 0.12);
      ball(D.tmpl[i], q, 0.1 * tShow);
      if (i < CUT_I + 6) bar(D.tmplLink[i], q, new THREE.Vector3(xOf(i + 1), -1.35 + tShow * 0.18, 0.12), 0.05 * tShow);
    }
  }
  if (cut) {
    const k = 0.15 * Math.min(1, part * 2.2) * clamp(s.snip ?? 1);   // 끊긴 두 끝의 빛 — 눈이 먼저 가는 곳
    ball(gapGlow[0], A[CUT_I].clone().lerp(A[CUT_I + 1], 0.5), k);
    ball(gapGlow[1], B[CUT_I].clone().lerp(B[CUT_I + 1], 0.5), k);
  }
  // 끊는 자리(두 가닥 각각의 16·17번 사이) — 날 두 개가 이 두 점으로 들어온다
  const cutPts = {a: A[CUT_I].clone().lerp(A[CUT_I + 1], 0.5), b: B[CUT_I].clone().lerp(B[CUT_I + 1], 0.5)};
  return {xCut: xOf(CUT_I) + RISE / 2, xPam: xOf(PAM[0] + 1), cut: cutPts};
}

/** 가위(카스나인): 단백질 덩어리를 DNA 의 x 자리에 놓는다. away 가 0 이면 붙어 있고, 클수록 떨어져 있다. */
export function scissors(x, o = {}) {
  protein.visible = true;
  protein.position.set(x, (o.lift ?? 0) + 0.1, -(o.away ?? 0) - 0.3);
  protein.rotation.set(0, 0, o.tilt ?? 0);
  protein.scale.setScalar(o.scale ?? 1);
}
/** 두 날(HNH · RuvC): 날 하나가 한 가닥의 끊는 자리(dna() 가 돌려준 cut.a · cut.b)로 바깥에서 들어온다.
 *  k = 0(멀리) ~ 1(날 끝이 가닥에 닿음). 위쪽 가닥에는 위에서, 아래쪽 가닥에는 아래에서. */
export function blades(cut, k) {
  const kk = clamp(k), mid = cut.a.clone().lerp(cut.b, 0.5);
  const place = (m, p) => {
    const sgn = p.y >= mid.y ? 1 : -1, off = lerp(1.35, 0.36, kk);
    m.position.set(p.x, p.y + sgn * off, p.z + lerp(0.6, 0.05, kk));
    m.scale.set(0.3, 0.5, 0.1); m.rotation.set(0, 0, 0);          // 날의 넓은 면이 카메라를 본다
    m.visible = kk > 0.02;
  };
  place(bladeA, cut.b); place(bladeB, cut.a);
}
/** 글자 칸 한 줄(수선 장면) — 끊긴 자리 아래에서 글자가 빠지고 더해진 것을 보인다. mark 는 난색으로 칠할 칸. */
export function letterRow(n, o = {}) {
  const mark = o.mark || [], y = o.y ?? -1.5, x0 = o.x ?? 0, w = 0.3, gap = 0.1;
  for (let i = 0; i < n; i++) {
    const m = letters[i]; if (!m) break;
    m.material = mark.includes(i) ? M.warm : M.bar;
    if ((o.skip || []).includes(i)) { m.visible = false; continue; }   // 빠진 글자 — 빈 칸
    m.position.set(x0 + (i - (n - 1) / 2) * (w + gap), y, 0.15);
    m.scale.set(w, 0.38, 0.16);
    m.visible = true;
  }
}
/** DNA 묶음의 한 점(모형 좌표)을 화면 띠 가운데로 끌어오고, zoom 으로 다가간다. */
export function focus(mx, my = 0, zoom = 1, o = {}) {
  const c = V(BAND_MID[0], BAND_MID[1] + (o.dy ?? 0));
  rig.position.set(c.x - mx, c.y - my, 0);
  rig.rotation.set(0, o.yaw ?? 0, 0);
  aim({zoom, pitch: o.pitch ?? 7, yaw: o.camYaw ?? 0});
  return rig;
}
/** 모형 좌표 → 화면 px (rig 를 거친다). */
export function atModel(mx, my, mz = 0) {
  rig.updateMatrixWorld(true);
  return project(rig.localToWorld(new THREE.Vector3(mx, my, mz)));
}

// ---- 2. 세균과 바이러스, 크리스퍼 구간 ----------------------------------------------------------------
const originG = group('origin');
const bactBody = add(G.cyl, M.cell, originG), bactCapL = add(G.ball, M.cell, originG), bactCapR = add(G.ball, M.cell, originG);
const bactTop = add(G.cyl, M.shell, originG);
const virusCore = add(G.ball, M.warm, originG);
const virusSpike = []; for (let i = 0; i < 7; i++) virusSpike.push(add(G.cyl, M.warm, originG));
const shieldA = add(G.cyl, M.cool, originG), shieldB = add(G.cyl, M.cool, originG);
const arrayRail = add(G.cyl, M.grey, originG);
const repeatBlk = [], spacerBlk = [];
for (let i = 0; i < 5; i++) repeatBlk.push(add(G.box, M.cool, originG));
for (let i = 0; i < 4; i++) spacerBlk.push(add(G.box, M.warm, originG));

/** s = {cell, virus, block, array, piece[4]} — 모두 0~1 */
export function originStage(s = {}) {
  const cell = clamp(s.cell ?? 0), vir = clamp(s.virus ?? 0), blk = clamp(s.block ?? 0), arr = clamp(s.array ?? 0);
  const a = 1 - arr * 0.86;                                     // 크리스퍼 구간이 나오면 세균은 작아져 위로 물러난다
  const cy = lerp(V(540, 860).y, V(540, 560).y, arr);
  let half = 2.0 * a + 0.4;
  const r = 1.0 * cell * a;
  half *= Math.max(cell, 1e-3);                                  // 몸 전체가 함께 커진다(길이만 남은 선이 되지 않게)
  bactBody.visible = cell > 0.02 && r > 0.02;
  if (bactBody.visible) {
    bactBody.position.set(0, cy, 0); bactBody.scale.set(r, half * 2, r);
    bactBody.rotation.set(0, 0, Math.PI / 2);
    ball(bactCapL, new THREE.Vector3(-half, cy, 0), r);
    ball(bactCapR, new THREE.Vector3(half, cy, 0), r);
    bactTop.visible = true; bactTop.position.set(0, cy + r * 0.62, 0.1);
    bactTop.scale.set(r * 0.42, half * 1.5, r * 0.42); bactTop.rotation.set(0, 0, Math.PI / 2);
  } else { bactCapL.visible = false; bactCapR.visible = false; bactTop.visible = false; }
  // 바이러스: 왼쪽 위에서 다가온다
  const vp = new THREE.Vector3(lerp(-4.2, -2.5, smooth(vir)), cy + 1.9, 0.6);
  virusCore.visible = vir > 0.02 && arr < 0.6;
  if (virusCore.visible) {
    ball(virusCore, vp, 0.36 * vir);
    virusSpike.forEach((m, k) => {
      const th = k / virusSpike.length * Math.PI * 2;
      bar(m, vp, vp.clone().add(new THREE.Vector3(Math.cos(th) * 0.62, Math.sin(th) * 0.62, 0)), 0.055 * vir);
    });
  } else virusSpike.forEach(m => { m.visible = false; });
  // 막아 내는 자리: 두 막대가 엇갈린 표
  const bp = new THREE.Vector3(-1.75, cy + 1.25, 0.7);
  if (blk > 0.02 && arr < 0.6) {
    [shieldA, shieldB].forEach((m, k) => {
      const d = new THREE.Vector3(Math.cos(Math.PI / 4 + k * Math.PI / 2) * 0.6, Math.sin(Math.PI / 4 + k * Math.PI / 2) * 0.6, 0);
      bar(m, bp.clone().sub(d), bp.clone().add(d), 0.07 * blk);
    });
  } else { shieldA.visible = false; shieldB.visible = false; }
  // 크리스퍼 구간: 세균의 DNA 한 줄 위에 되풀이되는 칸이 늘어서고, 그 사이에 바이러스 조각이 끼어 있다
  const ay = V(540, 880).y, STEP = 1.32;
  arrayRail.visible = arr > 0.02;
  if (arrayRail.visible) bar(arrayRail, new THREE.Vector3(-3.9, ay, 0), new THREE.Vector3(3.9, ay, 0), 0.075 * arr);
  repeatBlk.forEach((m, i) => {
    m.visible = arr > 0.02;
    if (!m.visible) return;
    m.position.set((i - 2) * STEP, ay + 0.1, 0.28); m.scale.setScalar(0.62 * arr);
    m.rotation.set(0, 0, Math.PI / 4);
  });
  spacerBlk.forEach((m, i) => {
    const pc = clamp((s.piece || [])[i] ?? arr);
    m.visible = arr > 0.02 && pc > 0.02;
    if (!m.visible) return;
    m.position.set((i - 1.5) * STEP, ay + 0.1, 0.28); m.scale.set(0.62 * pc, 0.78 * pc, 0.52 * pc);
  });
  aim({zoom: 1.25, pitch: 7});
}

// ---- 3. 밝혀진 길(햇수 막대와 두 RNA) -----------------------------------------------------------------
const histG = group('history');
const rail = add(G.box, M.bar, histG);
const stopPost = [], stopBall = [], stopGlow = [];
for (let i = 0; i < 3; i++) { stopPost.push(add(G.cyl, M.grey, histG)); stopBall.push(add(G.ball, M.cool, histG)); stopGlow.push(add(G.ball, M.spark, histG)); }
const rnaA = add(G.cyl, M.guide, histG), rnaB = add(G.cyl, M.guide, histG), rnaJoin = add(G.ball, M.spark, histG);

// 2007년 실험(s04): 같은 바이러스 조각을 크리스퍼 구간에 지닌 세균(왼쪽)과 지니지 않은 세균(오른쪽)에 바이러스가 내려앉는다.
//   닿는 순간(hit = 1, '면역' 소리) 왼쪽은 막아 내 바이러스가 튕겨 나가고, 오른쪽은 바이러스가 세균 안으로 들어간다.
const expCell = [], expCapL = [], expCapR = [], expVirus = [], expSpike = [];
for (let k = 0; k < 2; k++) {
  expCell.push(add(G.cyl, M.cell, histG)); expCapL.push(add(G.ball, M.cell, histG)); expCapR.push(add(G.ball, M.cell, histG));
  expVirus.push(add(G.ball, M.warm, histG)); const sp = []; for (let i = 0; i < 5; i++) sp.push(add(G.cyl, M.warm, histG)); expSpike.push(sp);
}
const expSpacer = add(G.box, M.warm, histG), expShield = [add(G.cyl, M.cool, histG), add(G.cyl, M.cool, histG)];
/** e = {show 0~1, hit 0~1(내려앉음), after 0~1(닿은 뒤)} — 모두 0~1. 화면 x: 왼쪽 세균 −2.2, 오른쪽 +2.2. */
function experiment(e = {}) {
  const a = clamp(e.show ?? 0), hit = smooth(e.hit ?? 0), af = smooth(e.after ?? 0), y = V(540, 1010).y;
  const vis = a > 0.02;
  for (let k = 0; k < 2; k++) {
    const x = (k ? 1 : -1) * 2.2, r = 0.42 * a, half = 1.0 * a;
    expCell[k].visible = vis;
    if (vis) { expCell[k].position.set(x, y, 0); expCell[k].scale.set(r, half * 2, r); expCell[k].rotation.set(0, 0, Math.PI / 2); }
    ball(expCapL[k], new THREE.Vector3(x - half, y, 0), vis ? r : 0); ball(expCapR[k], new THREE.Vector3(x + half, y, 0), vis ? r : 0);
    // 바이러스: 위에서 내려와 hit = 1 에 세균 겉에 닿는다. 왼쪽은 그 뒤 튕겨 올라가고, 오른쪽은 세균 안으로 들어간다.
    const vy = y + lerp(2.3, 0.72, hit) + (k ? -0.55 * af : 0.9 * af), vr = 0.26 * a * (k ? 1 - 0.5 * af : 1);
    const vp = new THREE.Vector3(x + (k ? 0 : -0.5 * af), vy, 0.3);
    ball(expVirus[k], vp, vis && hit > 0.001 ? vr : 0);
    expSpike[k].forEach((m, i) => {
      const th = i / 5 * Math.PI * 2 + 0.3;
      if (vis && hit > 0.001) bar(m, vp, vp.clone().add(new THREE.Vector3(Math.cos(th) * vr * 1.7, Math.sin(th) * vr * 1.7, 0)), 0.04 * a); else m.visible = false;
    });
  }
  // 왼쪽 세균만 지닌 바이러스 조각(난색 칸)
  expSpacer.visible = vis; if (vis) { expSpacer.position.set(-2.2, y, 0.42 * a); expSpacer.scale.set(0.5 * a, 0.26 * a, 0.12 * a); }
  // 막아 낸 표: 닿는 순간부터 왼쪽 세균 위에 엇갈린 두 막대
  const bp = new THREE.Vector3(-2.2, y + 0.72, 0.5);
  expShield.forEach((m, k) => {
    if (!(vis && af > 0.02)) { m.visible = false; return; }
    const d = new THREE.Vector3(Math.cos(Math.PI / 4 + k * Math.PI / 2) * 0.42, Math.sin(Math.PI / 4 + k * Math.PI / 2) * 0.42, 0);
    bar(m, bp.clone().sub(d), bp.clone().add(d), 0.06 * Math.min(1, af * 3));
  });
}

/** s = {on[3] 0~1, two 0~1, one 0~1, exp {show, hit, after}} */
export function historyStage(s = {}) {
  experiment(s.exp || {});
  const on = s.on || [0, 0, 0], y = V(540, 700).y;
  rail.visible = true; rail.position.set(0, y, 0); rail.scale.set(8.2, 0.07, 0.3);
  for (let i = 0; i < 3; i++) {
    const a = clamp(on[i]), x = (i - 1) * 3.4;
    stopPost[i].visible = true; stopPost[i].position.set(x, y + 0.3, 0); stopPost[i].scale.set(0.09, 0.6, 0.09);
    ball(stopBall[i], new THREE.Vector3(x, y + 0.66, 0), 0.26);
    stopBall[i].material = a > 0.5 ? M.warm : M.grey;
    ball(stopGlow[i], new THREE.Vector3(x, y + 0.66, 0), 0.3 * Math.max(0, a - 0.5) * 2 * 0.55);
  }
  const two = clamp(s.two ?? 0), one = smooth(s.one ?? 0), yy = V(540, 1010).y;
  if (two > 0.02) {
    const ax = lerp(-2.6, -1.1, one), bx = lerp(1.1, -0.1, one), by = yy + lerp(-0.9, 0, one);
    bar(rnaA, new THREE.Vector3(ax, yy, 0), new THREE.Vector3(ax + 2.1, yy, 0), 0.15 * two);
    bar(rnaB, new THREE.Vector3(bx, by, 0), new THREE.Vector3(bx + 2.1, by, 0), 0.15 * two);
    ball(rnaJoin, new THREE.Vector3(1.05, yy, 0), 0.19 * one);
  } else { rnaA.visible = false; rnaB.visible = false; rnaJoin.visible = false; }
  aim({zoom: 1, pitch: 5});
}

// ---- 4. 적혈구(쓰이는 곳) ----------------------------------------------------------------------------
const cellG = group('cell');
const rbc = [], rbcDent = [];
for (let i = 0; i < 5; i++) { rbc.push(add(G.ball, M.red, cellG)); rbcDent.push(add(G.ball, M.redHi, cellG)); }

/** s = {show 0~1, round 0~1} — round 0 이면 낫 모양, 1 이면 동그란 적혈구 */
export function cellStage(s = {}) {
  const a = clamp(s.show ?? 0), rd = smooth(s.round ?? 0), y = V(540, 880).y;
  const spots = [[-2.7, 0.55], [-1.3, -0.35], [0.1, 0.5], [1.5, -0.3], [2.9, 0.45]];
  rbc.forEach((m, i) => {
    m.visible = a > 0.02;
    if (!m.visible) { rbcDent[i].visible = false; return; }
    const [dx, dy] = spots[i], wob = Math.sin(i * 1.7) * 0.25;
    m.position.set(dx, y + dy, i % 2 ? 0.2 : -0.2);
    m.scale.set(lerp(1.15, 0.78, rd) * a, lerp(0.3, 0.74, rd) * a, lerp(0.42, 0.74, rd) * a);
    m.rotation.set(0, 0, lerp(0.7 + wob, 0, rd));
    rbcDent[i].visible = rd > 0.25;
    rbcDent[i].position.copy(m.position).add(new THREE.Vector3(0, 0, 0.42 * a));
    rbcDent[i].scale.setScalar(0.3 * rd * a);
  });
  aim({zoom: 1, pitch: 8});
}
