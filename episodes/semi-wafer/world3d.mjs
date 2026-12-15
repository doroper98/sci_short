// 101 반도체 공정 1 웨이퍼 — 3D 무대(2026-12-14 사용자: "헉시 우리은하편 같은 애들도 threejs로 만들었어? threejs여야해").
// 물체(웨이퍼·모래·원자·전기로·증류탑·지멘스 막대·초크랄스키 장치·결정·잉곳·철사 톱)는 three.js 메시로 짓고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·계기·이름표·화살표는 scenes.mjs 가 2D 로 그 위에 얹는다.
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). 카메라는 aim() 으로
// 한 점(pivot)을 그 화면 자리에 붙인 채 조금 돌린다(piezo-igniter/world3d.mjs 와 같은 틀).
// 빛나는 것(녹은 규소, 가열기, 뜨거운 지멘스 막대, 굳는 면)만 glowMat — HDR 빛 지도에 찍힌다. 나머지는 무광(mat).
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';

const U = 0.01, D2R = Math.PI / 180, TAU = Math.PI * 2;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, q) => a + (b - a) * q;

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);
cam.aspect = 1080 / 1920; cam.updateProjectionMatrix();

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
function group(name) { if (groups[name]) return groups[name]; const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { scene.updateMatrixWorld(true); return drawThree(stage, scene, cam, {rect: o.rect ?? [0, 500, 1080, 860], ...o}); }
/** 3D 점(Vector3) → 화면 px [x, y]. aim() 뒤에 쓴다. */
export function project(v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const px = (x, y, z = 0) => project(V(x, y, z));

// ---- 재질 -------------------------------------------------------------------------------------------
const M = {
  edge: mat(PAL.siDim, {roughness: 0.55, metalness: 0.4}), scribe: mat('#59606A', {roughness: 0.3, metalness: 0.65}),
  die: mat('#FFFFFF', {roughness: 0.3, metalness: 0.55, vertexColors: true}), sand: mat('#FFFFFF', {roughness: 0.92, vertexColors: true}),
  rock: mat('#FFFFFF', {roughness: 0.6, metalness: 0.25, vertexColors: true}), flint: mat('#5A5860', {roughness: 0.4, metalness: 0.15}),
  si: mat(PAL.si, {roughness: 0.32, metalness: 0.62}), siSeed: mat(PAL.siHi, {roughness: 0.3, metalness: 0.55}),
  graphite: mat('#2A2A2F', {roughness: 0.82}), graphiteFront: mat('#2A2A2F', {roughness: 0.82, opacity: 0.16, side: THREE.DoubleSide}),
  quartz: mat(PAL.quartz, {roughness: 0.25, opacity: 0.9, side: THREE.DoubleSide}), quartzFront: mat(PAL.quartz, {roughness: 0.2, opacity: 0.18, side: THREE.DoubleSide}),
  glass: mat(PAL.quartz, {roughness: 0.15, opacity: 0.16, side: THREE.DoubleSide}), glassBack: mat(PAL.quartz, {roughness: 0.2, opacity: 0.32, side: THREE.DoubleSide}),
  rope: mat('#8A8A90', {roughness: 0.5, metalness: 0.5}), steel: mat('#5A5A62', {roughness: 0.45, metalness: 0.6}),
  furnace: mat('#2A2420', {roughness: 0.85, side: THREE.DoubleSide}), electrode: mat('#38383E', {roughness: 0.7}),
  wire: mat('#E6E8EC', {roughness: 0.3, metalness: 0.8}), floor: mat('#1B1B1F', {roughness: 0.9}),
  human: mat('#4A4A52', {roughness: 0.8}), rod: mat('#B9A58E', {roughness: 0.55, metalness: 0.3}), insetBg: flatMat('#0D0D10'),
  tray: mat(PAL.quartz, {roughness: 0.4, opacity: 0.55}), flaw: flatMat(PAL.flaw), plate: mat('#3A3B40', {roughness: 0.6, metalness: 0.3}),
};
const glowMelt = glowMat(PAL.meltHi, 0.75, {opacity: 1}), glowMeltBody = glowMat(PAL.melt, 0.45, {opacity: 0.7});
const glowHeat = glowMat(PAL.melt, 0.8, {opacity: 1}), glowFront = glowMat(PAL.meltHi, 1.1, {opacity: 1}), glowRod = glowMat('#FFB070', 0.8, {opacity: 1});
const matCache = new Map();
/** 색 하나짜리 무광 재질(원자 공·결합선 등 — 같은 색이면 함께 쓴다). */
function cmat(css, rough = 0.45, metal = 0.15) {
  const k = `${css}|${rough}|${metal}`;
  if (!matCache.has(k)) matCache.set(k, mat(css, {roughness: rough, metalness: metal}));
  return matCache.get(k);
}
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
/** 두 색 사이(10 단계로 끊어 재질을 아낀다). */
export function mixc(a, b, q) {
  const s = Math.round(clamp(q) * 10) / 10, A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], s)).toString(16).padStart(2, '0')).join('');
}

// ---- 기하 도우미 -------------------------------------------------------------------------------------
const box = (w, h, d) => new THREE.BoxGeometry(w * U, h * U, d * U);
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false);
const unitSph = new THREE.SphereGeometry(0.5, 14, 10);
const Y = new THREE.Vector3(0, 1, 0);
function placeRod(mesh, a, b, w) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(Y, len > 1e-9 ? d.normalize() : Y); mesh.scale.set(w * U, Math.max(1e-4, len), w * U);
}
/** 여러 기하를 한 덩어리로(정점 색 포함). list: [geometry, matrix4, css색]. */
function merge(list) {
  let n = 0;
  const parts = list.map(([g, m, c]) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); n += q.attributes.position.count; return [q, c]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [q, c] of parts) {
    const k = q.attributes.position.count, cc = new THREE.Color(c || '#FFFFFF');
    pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3);
    for (let i = 0; i < k; i++) { col[(o + i) * 3] = cc.r; col[(o + i) * 3 + 1] = cc.g; col[(o + i) * 3 + 2] = cc.b; }
    o += k; q.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, sy, sz));
/** 모난 돌(정점을 흔든 20면체, 각진 면). */
function rockGeo(seed, detail = 0) {
  // 같은 자리의 꼭짓점은 같은 배수로 흔든다(면이 갈라지지 않게) — 자리로 씨앗을 만든다.
  const g = new THREE.IcosahedronGeometry(0.5, detail), q = g.index ? g.toNonIndexed() : g, p = q.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = Math.round(p.getX(i) * 97) * 7 + Math.round(p.getY(i) * 89) * 3 + Math.round(p.getZ(i) * 83); const k = 0.72 + 0.5 * rnd(seed * 13 + h); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  q.computeVertexNormals(); return q;
}
/** 볼록 다각형 자르기(Sutherland–Hodgman): poly 를 볼록 다각형 clipPoly 안쪽만 남긴다(둘 다 반시계). */
function clipPoly(poly, clipP) {
  let out = poly;
  for (let i = 0; i < clipP.length && out.length; i++) {
    const [ax, ay] = clipP[i], [bx, by] = clipP[(i + 1) % clipP.length], inp = out; out = [];
    const side = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    for (let j = 0; j < inp.length; j++) {
      const P = inp[j], Q = inp[(j + 1) % inp.length], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P);
      if ((sp >= 0) !== (sq >= 0)) { const s = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * s, P[1] + (Q[1] - P[1]) * s]); }
    }
  }
  return out;
}
const circlePoly = (r, n = 96) => Array.from({length: n}, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r]);
const shapeOf = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x * U, y * U) : s.moveTo(x * U, y * U))); s.closePath(); return s; };

// =====================================================================================================
// 웨이퍼: 금속빛 원판(두께 있음, 아래쪽 홈). 윗면은 거친 면 → 거울(재질을 섞음). 칩 칸은 살짝 솟은 네모(한 덩어리).
// 웨이퍼는 화면을 바라보고(z+), tilt 로 눕힌다(옆모습). 묶음 이름마다 하나씩 짓고 다시 쓴다.
// =====================================================================================================
/** 2D 판과 같은 칩 칸(가장자리 3 % 여유). */
export function dieCells(r, die, margin = 0.97) {
  const out = [], n = Math.ceil(r / die) + 1, R = r * margin;
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x0 = i * die, y0 = j * die, x1 = x0 + die, y1 = y0 + die;
    if ([[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([x, y]) => x * x + y * y <= R * R)) out.push([x0, y0, i, j]);
  }
  return out;
}
function waferOutline(r, notch = true) {
  const nw = Math.max(6, r * 0.035), pts = [];
  if (!notch) return circlePoly(r, 128);
  const d = Math.asin(nw / r), a0 = -Math.PI / 2 + d, a1 = 1.5 * Math.PI - d;   // 아래(-y)에 홈
  for (let i = 0; i <= 128; i++) { const a = lerp(a0, a1, i / 128); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  pts.push([0, -r + nw * 1.3]);
  return pts;
}
const wafers = {};
function makeWafer(name, r, o = {}) {
  const key = `${r}|${o.die || 0}|${o.strips || 0}|${o.notch !== false}`;
  if (wafers[name] && wafers[name].key === key) return wafers[name];
  const G = group(name); while (G.children.length) G.remove(G.children[0]);
  const th = o.th ?? Math.max(5, r * 0.025), outline = waferOutline(r, o.notch !== false);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(outline), {depth: th * U, bevelEnabled: false}), M.edge); body.position.z = -th * U; G.add(body);
  const topMat = mat(PAL.si, {roughness: 0.2, metalness: 0.8}), roughMat = mat('#3A3E45', {roughness: 0.95, metalness: 0.1});
  const W0 = {name, key, r, G, topMat, roughMat, strips: [], die: o.die || 0};
  if (o.strips) {   // 닦는 앞면이 지나가는 띠(대각선 방향 n = (1, -1)/√2 — 화면에서 왼쪽 위 → 오른쪽 아래)
    const n = o.strips, nx = Math.SQRT1_2, ny = -Math.SQRT1_2;
    for (let k = 0; k < n; k++) {
      const d0 = lerp(-r, r, k / n) - 0.5, d1 = lerp(-r, r, (k + 1) / n) + 0.5, L = 3 * r;
      // 띠: d0 ≤ n·p ≤ d1 (볼록 사각형) ∩ 원판
      const band = [[nx * d0 - ny * L, ny * d0 + nx * L], [nx * d0 + ny * L, ny * d0 - nx * L], [nx * d1 + ny * L, ny * d1 - nx * L], [nx * d1 - ny * L, ny * d1 + nx * L]];
      const ccw = band.reduce((s, p, i) => s + (p[0] * band[(i + 1) % 4][1] - band[(i + 1) % 4][0] * p[1]), 0) > 0 ? band : band.slice().reverse();
      const poly = clipPoly(circlePoly(r * 0.999, 160), ccw);
      if (poly.length < 3) continue;
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(poly)), roughMat); m.position.z = 0.25 * U; G.add(m); W0.strips.push({m, d: (d0 + d1) / 2});
    }
    W0.front = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(PAL.siHi, {roughness: 0.5, metalness: 0.3})); G.add(W0.front);
  } else {
    W0.top = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(outline)), topMat); W0.top.position.z = 0.25 * U; G.add(W0.top);
  }
  if (o.die) {
    const cells = dieCells(r, o.die), gap = Math.max(1.2, o.die * 0.07), dz = Math.max(1, o.die * 0.05);
    const g = new THREE.BoxGeometry(1, 1, 1);
    W0.dies = new THREE.Mesh(merge(cells.map(([x, y], i) => [g, mtx((x + o.die / 2) * U, -(y + o.die / 2) * U, dz / 2 * U, 0, 0, 0, (o.die - gap) * U, (o.die - gap) * U, dz * U), mixc('#8A93A8', '#A6AEC2', rnd(i * 3 + 1))])), M.die);
    G.add(W0.dies); W0.cells = cells;
  }
  wafers[name] = W0; return W0;
}
/**
 * 웨이퍼 하나: name = 묶음 이름. o: {cx, cy, z, r, die, notch, tilt(0 = 화면을 봄, 1 = 완전히 눕힘), squash(2D 판 값 — tilt 대신),
 * spin(도, 원판 둘레), mirror(0 거친 면 → 1 거울), polish(닦는 앞면 0..1 — strips 웨이퍼만), strips}
 * 돌려주는 값: {dieQuad(i, j) → 화면 네 꼭짓점, at(x, y) → 원판 위 점의 화면 px, notchPx}
 */
export function setWafer(name, o) {
  const W0 = makeWafer(name, o.r, o), G = W0.G, r = o.r;
  const tilt = o.squash != null ? Math.acos(clamp(o.squash, 0, 1)) : (o.tilt ?? 0) * Math.PI / 2;
  G.position.copy(V(o.cx, o.cy, o.z ?? 0)); G.rotation.set(-tilt, 0, (o.spin ?? 0) * D2R, 'XYZ');
  const mir = clamp(o.mirror ?? 1);
  if (W0.top) {
    W0.top.material = W0.die ? M.scribe : W0.topMat;
    W0.topMat.color.set(mixc('#3A3E45', PAL.si, mir)); W0.topMat.roughness = lerp(0.95, 0.16, mir); W0.topMat.metalness = lerp(0.1, 0.82, mir);
  }
  if (W0.strips.length) {
    W0.topMat.color.set(PAL.si); W0.topMat.roughness = 0.16; W0.topMat.metalness = 0.82;
    const pol = clamp(o.polish ?? 0), d = lerp(-r * 1.05, r * 1.05, pol);   // 앞면: 왼쪽 위(−n 쪽)에서 오른쪽 아래(+n)로
    for (const s of W0.strips) s.m.material = s.d < d ? W0.topMat : W0.roughMat;
    const on = pol > 0 && pol < 1 && Math.abs(d) < r;
    W0.front.visible = on;
    if (on) { const len = 2 * Math.sqrt(r * r - d * d); W0.front.position.set(Math.SQRT1_2 * d * U, -Math.SQRT1_2 * d * U, 3 * U); W0.front.rotation.set(0, 0, -Math.PI / 4 + Math.PI / 2); W0.front.scale.set(len * U, 7 * U, 6 * U); }
  }
  G.updateMatrixWorld(true);
  const at = (x, y, z = 0) => project(G.localToWorld(new THREE.Vector3(x * U, -y * U, z * U)));
  return {
    at, notchPx: () => at(0, r - 4),
    dieQuad: (i, j) => { const d = W0.die; return [[i * d, j * d], [i * d + d, j * d], [i * d + d, j * d + d], [i * d, j * d + d]].map(([x, y]) => at(x, y, 2)); },
  };
}

// =====================================================================================================
// 모래 더미(알갱이) · 탄소 알갱이 · 돌덩이
// =====================================================================================================
const piles = {};
/** 모래 더미: (x, y) = 바닥 가운데, w × h(px), n 알갱이. cols = [주색, 어두운 색]. 묶음 이름마다 한 번 짓는다. */
export function setPile(name, x, y, w, h, n = 220, o = {}) {
  const G = group(name);
  if (!piles[name]) {
    const geos = [0, 1, 2, 3].map(k => rockGeo(k + (o.seed ?? 0) * 5)), cols = o.cols || [PAL.sand, PAL.sandDim], list = [];
    for (let i = 0; i < n; i++) {
      const u = rnd(i * 3 + 0.5) * 2 - 1, depth = (rnd(i * 11 + 2) * 2 - 1) * (1 - u * u) * w * 0.28, top = h * (1 - u * u) * (1 - Math.abs(depth) / (w * 0.4)), yy = rnd(i * 5 + 1) * Math.max(4, top);
      const s = (o.size ?? 9) * (0.7 + 0.6 * rnd(i + 4));
      list.push([geos[i % 4], mtx(u * w / 2 * U, yy * U, depth * U, rnd(i) * 3, rnd(i + 1) * 3, rnd(i + 2) * 3, s * U, s * 0.75 * U, s * U), rnd(i * 7) < 0.3 ? cols[1] : cols[0]]);
    }
    G.add(new THREE.Mesh(merge(list), M.sand)); piles[name] = true;
  }
  G.position.copy(V(x, y, o.z ?? 0)); G.scale.setScalar(o.scale ?? 1);
}
const rockSets = {};
/** 돌덩이 여럿: items = [[x, y, z, s, seed, css]] (px). 한 번 짓는다. */
export function setRocks(name, items, o = {}) {
  const G = group(name);
  if (!rockSets[name]) { G.add(new THREE.Mesh(merge(items.map(([x, y, z, s, seed, css]) => [rockGeo(seed), mtx((x - 540) * U, (960 - y) * U, z * U, rnd(seed) * 3, rnd(seed + 1) * 3, 0, s * U), css])), o.mat || M.rock)); rockSets[name] = true; }
  G.position.set(0, 0, 0);
  if (o.offset) G.position.copy(V(540 + o.offset[0], 960 + o.offset[1], 0));
}
// 부싯돌(모난 검은 돌)
const FLINT = group('flint');
{ const m = new THREE.Mesh(rockGeo(42, 1), M.flint); m.scale.set(360 * U, 210 * U, 220 * U); FLINT.add(m); }
export function setFlint(x, y, spin = 0) { FLINT.position.copy(V(x, y, 0)); FLINT.rotation.set(0.3, spin * D2R, 0.15); }

// =====================================================================================================
// 원자 · 결합선 · 작은 공(방울·전자 등) — 공용 묶음 'atoms'. 매 프레임 begin → atom/bond → end.
// =====================================================================================================
const ATOMS = group('atoms');
const pool = {a: [], b: [], ia: 0, ib: 0};
export function atomsBegin() { pool.ia = 0; pool.ib = 0; }
/** 원자 공: 화면 px (x, y, z), 반지름 r(px), 색. */
export function atom(x, y, z, r, css, rough = 0.4) {
  let m = pool.a[pool.ia++];
  if (!m) { m = new THREE.Mesh(unitSph, M.si); ATOMS.add(m); pool.a.push(m); }
  m.visible = true; m.material = cmat(css, rough, 0.15); m.position.copy(V(x, y, z)); m.scale.setScalar(2 * r * U);
  return m;
}
/** 결합선: 두 px 점 사이 막대(굵기 w px). */
export function bond(a, b, w, css, opacity = 1) {
  let m = pool.b[pool.ib++];
  if (!m) { m = new THREE.Mesh(unitCyl, M.si); ATOMS.add(m); pool.b.push(m); }
  m.visible = true; m.material = opacity < 1 ? cmatA(css, opacity) : cmat(css, 0.6, 0.1); placeRod(m, V(...a), V(...b), w);
  return m;
}
const matA = new Map();
function cmatA(css, op) { const k = `${css}|${Math.round(op * 10)}`; if (!matA.has(k)) matA.set(k, mat(css, {roughness: 0.6, opacity: Math.max(0.05, Math.round(op * 10) / 10)})); return matA.get(k); }
export function atomsEnd() { for (let i = pool.ia; i < pool.a.length; i++) pool.a[i].visible = false; for (let i = pool.ib; i < pool.b.length; i++) pool.b[i].visible = false; }

// 확대 원(창): 어두운 원판 — 원자보다 뒤, 장치보다 앞(z).
const INSET = group('inset');
const insetDisk = new THREE.Mesh(new THREE.CircleGeometry(1, 64), M.insetBg); INSET.add(insetDisk);
const insetBlock = new THREE.Mesh(new THREE.BufferGeometry(), mat(PAL.si, {roughness: 0.4, metalness: 0.5})); INSET.add(insetBlock);
let insetKey = '';
/** 확대 원: 가운데 (x, y, z), 반지름 R. o.block = {y, notch} 이면 아래쪽에 홈 난 규소 덩어리(slice 의 홈 확대). */
export function setInset(x, y, z, R, o = {}) {
  insetDisk.position.copy(V(x, y, z - 30)); insetDisk.scale.setScalar(R * U);
  insetBlock.visible = !!o.block;
  if (o.block) {
    const key = `${x}|${y}|${R}|${o.block.y}`;
    if (key !== insetKey) {
      // 원(R) ∩ y ≤ block.y 인 규소(웨이퍼 쪽), 가장자리 가운데 V 홈(폭 80, 깊이 50) — 화면 y 아래로
      const by = o.block.y - y, pts = [[40, by], [0, by - 50], [-40, by]];
      const a0 = Math.asin(clamp(by / R, -1, 1));
      for (let i = 0; i <= 48; i++) { const a = lerp(Math.PI - a0, TAU + a0, i / 48); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      const loc = pts.map(([px0, py0]) => [px0, -py0]).reverse();
      insetBlock.geometry.dispose(); insetBlock.geometry = new THREE.ExtrudeGeometry(shapeOf(loc), {depth: 24 * U, bevelEnabled: false}); insetKey = key;
    }
    insetBlock.position.copy(V(x, y, z - 20));
  }
  return {c: project(V(x, y, z - 30)), r: project(V(x + R, y, z - 30))[0] - project(V(x, y, z - 30))[0]};
}

// =====================================================================================================
// 점이 빽빽한 판(순도 장면): cols × rows 작은 네모(정적 한 덩어리)
// =====================================================================================================
const DOTS = group('dots');
export function buildDots(cols, rows, st, x0, y0, skip) {
  if (DOTS.children.length) return;
  const g = new THREE.BoxGeometry(1, 1, 1), list = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (!(i === skip[0] && j === skip[1])) list.push([g, mtx((x0 + i * st - 540) * U, (960 - (y0 + j * st)) * U, 0, 0, 0, 0, 5.5 * U, 5.5 * U, 5.5 * U), PAL.cool]);
  DOTS.add(new THREE.Mesh(merge(list), mat('#FFFFFF', {roughness: 0.5, vertexColors: true})));
}

// =====================================================================================================
// 도가니 장치(초크랄스키): 흑연 받침 + 석영 도가니(앞쪽 반은 비침) + 둘레 가열기(빛) + 녹은 규소(빛) + 결정 + 줄
// cfg = {cx, surf, x0, x1, bot, top, holder, heaters}: 2D 판 px 와 같은 자리. 결정 축은 x = cx.
// =====================================================================================================
const PUL = group('puller');
const pu = {key: ''};
function lathe(pts, a0, al, segs = 48) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r) * U, y * U)), segs, a0, al); }
function buildPuller(cfg) {
  const key = JSON.stringify(cfg);
  if (pu.key === key) return;
  while (PUL.children.length) { const c = PUL.children.pop(); c.geometry?.dispose(); }
  pu.key = key;
  const {surf, x0, x1, bot} = cfg, R = (x1 - x0) / 2, H = bot - (surf - (cfg.rim ?? 60));
  // 도가니 단면 윤곽(r, y 위로): 바깥 벽 → 바닥 → 안쪽 벽(두께 8). 앞(카메라 쪽) 반은 비치는 재질.
  const wall = 9, cup = [[R - wall, H - 2], [R, H], [R, 14], [R - 14, 0], [0.01, 0]];
  const inner = [[R - wall, wall + 12], [R - wall - 12, wall], [0.01, wall]];
  const prof = [...cup.slice().reverse(), ...inner];   // 안쪽→바깥쪽 순서 상관없이 양면 재질
  const back = Math.PI / 2, half = Math.PI;   // Lathe 각: 0 = +z(카메라 쪽). 뒤쪽 반 = π/2 ~ 3π/2
  const pc = (geo, m, y) => { const mesh = new THREE.Mesh(geo, m); mesh.position.copy(V(cfg.cx, bot, 0)); mesh.position.y += 0; PUL.add(mesh); return mesh; };
  pc(lathe(prof, back, half), M.quartz); pc(lathe(prof, -back, half), M.quartzFront);
  if (cfg.holder) {
    const hR = R + 34, hH = H + 44, hp = [[hR - 18, hH], [hR, hH], [hR, 12], [hR - 12, -34], [0.01, -34]];
    const hb = new THREE.Mesh(lathe(hp, back, half), M.graphite); hb.position.copy(V(cfg.cx, bot, 0)); PUL.add(hb);
    const hf = new THREE.Mesh(lathe(hp, -back, half), M.graphiteFront); hf.position.copy(V(cfg.cx, bot, 0)); PUL.add(hf);
    // 축(아래)
    const sh = new THREE.Mesh(unitCyl, M.steel); placeRod(sh, V(cfg.cx, bot + 34, 0), V(cfg.cx, bot + 120, 0), 60); PUL.add(sh);
  }
  pu.heat = [];
  if (cfg.heaters) for (let i = 0; i < 14; i++) {   // 가열기: 둘레의 세로 막대(빛)
    const a = (i + 0.5) / 14 * TAU, r = R + 84, m = new THREE.Mesh(unitCyl, glowHeat);
    placeRod(m, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, (bot - surf + 120) * U, 0), 20);
    m.position.copy(V(cfg.cx + Math.sin(a) * r, bot + 30, Math.cos(a) * r)); m.position.y += (bot - surf + 120) * U / 2; PUL.add(m); pu.heat.push(m);
  }
  // 녹은 규소: 윗면 원판 + 몸통(빛)
  const mR = R - wall - 2;
  pu.meltTop = new THREE.Mesh(new THREE.CircleGeometry(mR * U, 64), glowMelt); pu.meltTop.rotation.x = -Math.PI / 2; pu.meltTop.position.copy(V(cfg.cx, surf, 0)); PUL.add(pu.meltTop);
  pu.meltBody = new THREE.Mesh(new THREE.CylinderGeometry(mR * U, (mR - 12) * U, (bot - surf - wall) * U, 48, 1, true), glowMeltBody); pu.meltBody.position.copy(V(cfg.cx, (surf + bot - wall) / 2, 0)); PUL.add(pu.meltBody);
  // 다결정 덩어리(녹기 전)
  const items = [];
  for (let i = 0; i < 30; i++) { const a = rnd(i * 3) * TAU, rr = Math.sqrt(rnd(i * 5 + 1)) * (mR - 30), s = 34 + rnd(i * 7) * 26; items.push([rockGeo(i + 3), mtx(Math.cos(a) * rr * U, (s / 2 + rnd(i + 9) * 60 * (1 - rr / mR)) * U, Math.sin(a) * rr * U, rnd(i) * 3, rnd(i + 1) * 3, 0, s * U), mixc(PAL.siDim, PAL.si, rnd(i))]); }
  pu.chunks = new THREE.Mesh(merge(items), M.rock); pu.chunks.position.copy(V(cfg.cx, bot - wall, 0)); PUL.add(pu.chunks);
  // 줄 · 씨앗 · 결정 · 굳는 면 고리 · 결(돌림이 보이는 능선 4 줄)
  pu.rope = new THREE.Mesh(unitCyl, M.rope); PUL.add(pu.rope);
  pu.seed = new THREE.Mesh(box(22, 1, 22), M.siSeed); PUL.add(pu.seed);
  pu.cry = new THREE.Mesh(new THREE.BufferGeometry(), M.si); PUL.add(pu.cry);
  pu.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 48), glowFront); pu.ring.rotation.x = Math.PI / 2; PUL.add(pu.ring);
  pu.ridge = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M.si); PUL.add(m); return m; });
  pu.cryKey = '';
}
/**
 * 장치 상태: o = {melt(0 덩어리 → 1 녹음), hot(가열 세기), cry: {tip, seed, neck, neckW, shoulder, R, body, spin, touch} | null}
 * 결정 치수는 2D 판과 같다(px). 돌려주는 값: 결정의 화면 자리 도우미.
 */
export function setPuller(cfg, o) {
  buildPuller(cfg);
  const melt = clamp(o.melt ?? 1), hot = clamp(o.hot ?? 0), {cx} = cfg;
  for (const m of pu.heat) m.visible = true;
  glowHeat.opacity = 0.15 + 0.85 * hot;
  pu.meltTop.visible = pu.meltBody.visible = melt > 0.01;
  glowMelt.opacity = melt * (0.45 + 0.55 * hot); glowMeltBody.opacity = 0.6 * melt * (0.45 + 0.55 * hot);
  if (!cfg.heaters) { glowMelt.opacity = melt; glowMeltBody.opacity = 0.6 * melt; }
  pu.chunks.visible = melt < 0.99; pu.chunks.scale.set(1, Math.max(0.05, 1 - melt), 1);
  const k = o.cry;
  for (const m of [pu.rope, pu.seed, pu.cry, pu.ring, ...pu.ridge]) m.visible = !!k;
  if (k) {
    const tip = k.tip, nW = k.neckW ?? 10, R = k.R ?? nW / 2, body = k.body ?? 0, sh = k.shoulder ?? 0, nk = k.neck ?? 0, sd = k.seed ?? 70;
    const yBody = tip - body, ySh = yBody - sh, yNeck = ySh - nk, ySeed = yNeck - sd;
    placeRod(pu.rope, V(cx, cfg.top, 0), V(cx, ySeed, 0), 5);
    pu.seed.position.copy(V(cx, (ySeed + yNeck) / 2, 0)); pu.seed.scale.set(1, Math.max(0.01, (yNeck - ySeed) * U) / U / 1, 1); pu.seed.scale.y = Math.max(0.01, yNeck - ySeed);
    // 결정 회전체(px, y 아래로 → 위로 바꿔 r, h): 끝(tip)에서 위로
    const rB = Math.max(R, nW / 2), prof = [[0.01, 0], [rB * 0.97, 0], [rB, 4]];
    if (body > 0) prof.push([rB, body]);
    if (sh > 0) prof.push([nW / 2, body + sh]); else if (R > nW / 2 + 0.5) prof.push([nW / 2, body + Math.max(2, (R - nW / 2) * 0.8)]);
    prof.push([nW / 2, tip - yNeck], [0.01, tip - yNeck]);
    const key = prof.map(p => p.map(v => v.toFixed(1)).join(',')).join(';');
    if (key !== pu.cryKey) { pu.cry.geometry.dispose(); pu.cry.geometry = lathe(prof, 0, TAU, 40); pu.cryKey = key; }
    pu.cry.position.copy(V(cx, tip, 0)); pu.cry.rotation.y = k.spin ?? 0;
    pu.ring.visible = !!k.touch; pu.ring.position.copy(V(cx, tip - 1, 0)); pu.ring.scale.setScalar((rB + 5) * U);
    pu.ridge.forEach((m, i) => {
      m.visible = body > 6 && R > 18;
      const a = (k.spin ?? 0) + i * Math.PI / 2;
      m.position.copy(V(cx + Math.sin(a) * rB, tip - body / 2, Math.cos(a) * rB)); m.rotation.y = a; m.scale.set(6 * U, body * U, 6 * U);
    });
  }
  PUL.updateMatrixWorld(true);
  return {meltTopPx: () => project(V(cx, cfg.surf, 0))};
}

// =====================================================================================================
// 목 확대(씨앗 덩어리 + 가는 목 + 원자 + 흠 선)
// =====================================================================================================
const NECK = group('neck');
const nkMat = mat(PAL.siHi, {roughness: 0.4, metalness: 0.2, opacity: 0.4, side: THREE.DoubleSide});
const nk = {block: new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), nkMat), neck: new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), nkMat),
  flaws: [0, 1, 2, 3].map(() => new THREE.Mesh(unitCyl, M.flaw))};
NECK.add(nk.block, nk.neck, ...nk.flaws);
/** 씨앗 [sx0..sx1]×[sy0..sy1], 목 [nx0..nx1] × 길이 nl. flaws = [[x0, y0, x1, y1] | null]. */
export function setNeck(o) {
  const {sx0, sx1, sy0, sy1, nx0, nx1, nl} = o, D = 110;
  nk.block.position.copy(V((sx0 + sx1) / 2, (sy0 + sy1) / 2, -D / 2)); nk.block.scale.set((sx1 - sx0) * U, (sy1 - sy0) * U, D * U);
  nk.neck.position.copy(V((nx0 + nx1) / 2, sy1 + nl / 2, -D / 2)); nk.neck.scale.set((nx1 - nx0) * U, nl * U, (nx1 - nx0) * U);
  nk.flaws.forEach((m, i) => { const f = o.flaws?.[i]; m.visible = !!f; if (f) placeRod(m, V(f[0], f[1], 4), V(f[2], f[3], 4), 6); });
}

// =====================================================================================================
// 잉곳(세운 것) + 사람 + 바닥
// =====================================================================================================
const ING = group('ingot');
const ig = {};
{
  ig.body = new THREE.Mesh(new THREE.BufferGeometry(), M.si); ING.add(ig.body);
  const hm = M.human, H = ING;
  ig.head = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hm); ig.torso = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 6, 16), hm);
  ig.legs = [0, 1].map(() => new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 6, 12), hm)); ig.arms = [0, 1].map(() => new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 6, 12), hm));
  H.add(ig.head, ig.torso, ...ig.legs, ...ig.arms);
  ig.floor = new THREE.Mesh(box(900, 6, 420), M.floor); H.add(ig.floor);
}
let igKey = '';
/** 잉곳: 축 x = ix, 바닥 ground, 반지름 iw/2, 키 ih, 위 원뿔 60. 사람: x = hx, 키 hh. */
export function setIngot(o) {
  const {ix, ground, iw, ih, hx, hh, spin} = o, r = iw / 2, key = `${ix}|${ground}|${iw}|${ih}`;
  if (key !== igKey) {
    const prof = [[0.01, 0], [r * 0.7, 2], [r, 16], [r, ih], [4, ih + 60], [0.01, ih + 60]];
    ig.body.geometry.dispose(); ig.body.geometry = lathe(prof, 0, TAU, 40); igKey = key;
  }
  ig.body.position.copy(V(ix, ground, 0)); ig.body.rotation.y = spin ?? 0;
  const hy = ground - hh;
  ig.head.position.copy(V(hx, hy + 34, 0)); ig.head.scale.setScalar(30 * U);
  ig.torso.position.copy(V(hx, hy + 76 + hh * 0.2, 0)); ig.torso.scale.set(42 * U, hh * 0.135 * U, 26 * U);
  ig.legs.forEach((m, i) => { m.position.copy(V(hx + (i ? 20 : -20), hy + 76 + hh * 0.38 + hh * 0.245, 0)); m.scale.set(16 * U, hh * 0.163 * U, 16 * U); });
  ig.arms.forEach((m, i) => { m.position.copy(V(hx + (i ? 56 : -56), hy + 76 + hh * 0.21, 0)); m.rotation.z = (i ? -1 : 1) * 0.08; m.scale.set(12 * U, hh * 0.115 * U, 12 * U); });
  ig.floor.position.copy(V(540, ground + 3, 0));
  ING.updateMatrixWorld(true);
}

// =====================================================================================================
// 철사 톱: 눕힌 잉곳(x 축) 조각 n 개 + 아직 안 잘린 아래쪽(다리) + 철사(z 방향, 반짝이는 금속)
// =====================================================================================================
const SAW = group('saw');
const sw = {slices: [], bridges: [], wires: [], key: ''};
/** o = {x0, x1, y, h, n, cutY(철사 높이 px), spread(0..1)} */
export function setSaw(o) {
  const {x0, x1, y, h, n} = o, R = h / 2, step = (x1 - x0) / n, gap = 3;
  if (sw.key !== `${x0}|${x1}|${y}|${h}|${n}`) {
    while (SAW.children.length) SAW.remove(SAW.children[0]);
    const g = new THREE.CylinderGeometry(R * U, R * U, (step - gap) * U, 64, 1, false); g.rotateZ(-Math.PI / 2);
    sw.slices = Array.from({length: n}, () => { const m = new THREE.Mesh(g, M.si); SAW.add(m); return m; });
    sw.bridges = Array.from({length: n - 1}, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), M.si); SAW.add(m); return m; });
    sw.wires = Array.from({length: n - 1}, () => { const m = new THREE.Mesh(unitCyl, M.wire); SAW.add(m); return m; });
    sw.key = `${x0}|${x1}|${y}|${h}|${n}`; sw.bkey = '';
  }
  const spread = clamp(o.spread ?? 0);
  sw.slices.forEach((m, i) => {
    const xs = x0 + i * step + spread * (i - n / 2) * 10 + (step - gap) / 2;
    m.position.copy(V(xs, y, 0)); m.rotation.set(0, spread * 0.35 * (i - n / 2) / n, 0);
  });
  // 다리: 철사 아래쪽은 아직 붙어 있다 — 원의 아래 활꼴(높이 y > cutY)을 틈 두께만큼 메운다.
  const cut = o.cutY, solid = spread <= 0 && cut < y + R - 1;
  const bkey = solid ? cut.toFixed(1) : 'none';
  if (bkey !== sw.bkey) {
    sw.bkey = bkey;
    for (const m of sw.bridges) { m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); }
    if (solid) {
      const c0 = clamp((cut - y) / R, -1, 1), a0 = Math.asin(c0), pts = [];   // 화면 y 아래로: 활꼴 = y ≥ cut
      for (let i = 0; i <= 40; i++) { const a = lerp(a0, Math.PI - a0, i / 40); pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      const shp = shapeOf(pts.map(([u, v]) => [u, -v]).reverse());
      const geo = new THREE.ExtrudeGeometry(shp, {depth: (gap + 1) * U, bevelEnabled: false}); geo.rotateY(Math.PI / 2);
      for (const m of sw.bridges) { m.geometry.dispose(); m.geometry = geo; }
    }
  }
  sw.bridges.forEach((m, i) => { m.visible = solid; const bx = x0 + (i + 1) * step - gap - 0.5; m.position.copy(V(bx, y, 0)); m.position.z = 0; m.rotation.set(0, 0, 0); m.position.x = (bx - 540) * U; });
  sw.wires.forEach((m, i) => { m.visible = !!o.wire; if (o.wire) placeRod(m, V(x0 + (i + 1) * step - gap / 2, o.cutY, -260), V(x0 + (i + 1) * step - gap / 2, o.cutY, 260), 4); });
  SAW.updateMatrixWorld(true);
}

// =====================================================================================================
// 1단계 장치: 전기로(벽 셋 + 바닥 + 전극 3), 증류탑(유리 기둥 + 쟁반), 지멘스 반응로(유리 돔 + U 자 막대), 막대 단면(다결정)
// =====================================================================================================
const ARC = group('arc');
{
  const cx = 510, cy = 920, w = 420, hh = 400, d = 300;
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.copy(V(x, y, z)); ARC.add(o); return o; };
  add(box(w, hh, 20), M.furnace, cx, cy, -d / 2);           // 뒷벽
  add(box(20, hh, d), M.furnace, cx - w / 2, cy, 0); add(box(20, hh, d), M.furnace, cx + w / 2, cy, 0);
  add(box(w + 20, 24, d), M.furnace, cx, cy + hh / 2, 0);   // 바닥
  for (const ex of [420, 510, 600]) { const m = new THREE.Mesh(unitCyl, M.electrode); placeRod(m, V(ex, 560, 0), V(ex, 920, 0), 44); ARC.add(m); }
}
const COL = group('column');
{
  const cx = 540, y0 = 580, y1 = 1140, r = 70;
  const glassB = new THREE.Mesh(new THREE.CylinderGeometry(r * U, r * U, (y1 - y0) * U, 48, 1, true, Math.PI / 2, Math.PI), M.glassBack); glassB.position.copy(V(cx, (y0 + y1) / 2, 0)); COL.add(glassB);
  const glassF = new THREE.Mesh(new THREE.CylinderGeometry(r * U, r * U, (y1 - y0) * U, 48, 1, true, -Math.PI / 2, Math.PI), M.glass); glassF.position.copy(V(cx, (y0 + y1) / 2, 0)); COL.add(glassF);
  for (const yy of [y0, y1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry((r + 6) * U, (r + 6) * U, 12 * U, 48), M.steel); cap.position.copy(V(cx, yy, 0)); COL.add(cap); }
  for (let j = 0; j < 7; j++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry((r - 6) * U, (r - 6) * U, 4 * U, 40), M.tray); tr.position.copy(V(cx, 640 + j * 72, 0)); COL.add(tr); }
  const pipe = new THREE.Mesh(unitCyl, M.steel); placeRod(pipe, V(250, 900, 0), V(470, 900, 0), 18); COL.add(pipe);
}
const SIE = group('siemens');
const sie = {};
{
  const cx = 540, base = 1150, cyD = 880, R = 300;
  const prof = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI / 2; prof.push([R * Math.cos(a), (base - cyD) + R * Math.sin(a)]); }
  prof.unshift([R, 0]);
  const dB = new THREE.Mesh(lathe(prof, Math.PI / 2, Math.PI, 48), M.glassBack); dB.position.copy(V(cx, base, 0)); SIE.add(dB);
  const dF = new THREE.Mesh(lathe(prof, -Math.PI / 2, Math.PI, 48), M.glass); dF.position.copy(V(cx, base, 0)); SIE.add(dF);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry((R + 40) * U, (R + 40) * U, 24 * U, 64), M.plate); pl.position.copy(V(cx, base + 12, 0)); SIE.add(pl);
  sie.rods = [0, 1, 2].map(() => { const m = new THREE.Mesh(unitCyl, M.rod); SIE.add(m); return m; });
  sie.glow = [0, 1, 2].map(() => { const m = new THREE.Mesh(unitCyl, glowRod); SIE.add(m); return m; });
}
/** 지멘스 막대 굵기 th(px), 달군 세기 hot. */
export function setSiemens(th, hot) {
  const segs = [[V(450, 1150), V(450, 700 - th / 2)], [V(630, 1150), V(630, 700 - th / 2)], [V(450 - th / 2, 700), V(630 + th / 2, 700)]];
  segs.forEach(([a, b], i) => { placeRod(sie.rods[i], a, b, th); placeRod(sie.glow[i], a, b, th + 2); sie.glow[i].visible = hot > 0.02; });
  glowRod.opacity = 0.5 * hot;
}
// 막대 단면(다결정): 결정 알갱이 7 × 7(흔든 격자) — 각 알갱이는 높이·색이 조금 다른 판. 뒤로 막대 몸통.
const POLY = group('poly');
export const POLYC = {cx: 540, cy: 905, R: 240, n: 7};
export const polyGrid = (() => {
  const {cx, cy, R, n} = POLYC, st = 2 * R / n, Vg = [];
  for (let i = 0; i <= n; i++) { Vg.push([]); for (let j = 0; j <= n; j++) { const edge = i === 0 || j === 0 || i === n || j === n; Vg[i].push([cx - R + i * st + (edge ? 0 : (rnd(i * 17 + j) - 0.5) * st * 0.7), cy - R + j * st + (edge ? 0 : (rnd(i * 23 + j * 3) - 0.5) * st * 0.7)]); } }
  return Vg;
})();
{
  const {cx, cy, R, n} = POLYC, circ = circlePoly(R, 96).map(([x, y]) => [cx + x, cy + y]);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(R * U, R * U, 160 * U, 72, 1, false), mat(PAL.siDim, {roughness: 0.6, metalness: 0.35})); rod.rotation.x = Math.PI / 2; rod.position.copy(V(cx, cy, -82)); POLY.add(rod);
  const list = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    let q = [polyGrid[i][j], polyGrid[i][j + 1], polyGrid[i + 1][j + 1], polyGrid[i + 1][j]];   // 화면 y 아래 → 반시계(수학 좌표) 맞추려고 뒤집음
    const area = q.reduce((s, p, k) => s + (p[0] * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * p[1]), 0);
    if (area < 0) q = q.reverse();
    const c = clipPoly(q, circ);
    if (c.length < 3) continue;
    const loc = c.map(([x, y]) => [x - cx, -(y - cy)]);
    const la = loc.reduce((s, p, k) => s + (p[0] * loc[(k + 1) % loc.length][1] - loc[(k + 1) % loc.length][0] * p[1]), 0);
    const g = new THREE.ExtrudeGeometry(shapeOf(la < 0 ? loc.reverse() : loc), {depth: (4 + rnd(i * 7 + j) * 5) * U, bevelEnabled: false});
    list.push([g, mtx(0, 0, 0, (rnd(i * 5 + j) - 0.5) * 0.05, (rnd(i * 3 + j * 7) - 0.5) * 0.05, 0), mixc(PAL.siDim, PAL.siHi, 0.25 + 0.6 * rnd(i * 7 + j))]);
  }
  const face = new THREE.Mesh(merge(list), mat('#FFFFFF', {roughness: 0.3, metalness: 0.6, vertexColors: true})); face.position.copy(V(cx, cy, 0)); POLY.add(face);
}
