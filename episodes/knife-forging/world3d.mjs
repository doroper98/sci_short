// 116 칼 만들기 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 칼(쇳덩이 → 막대 → 칼날, 열에 따라 빛남) · 접기 층(탄소 많은 층·적은 층) · 슬래그 알갱이 · 망치와 모루 · 숯불 가마와 사철 ·
// 쇳덩이(타마하가네) · 원자 격자(철 원자·탄소 원자) · 쇠 속 알갱이(결)와 빈틈 · 물통·기름통 · 김·거품 · 진흙 옷 · 깨지는 조각은
// 모두 three.js 메시이고 pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·화살표·숫자·자막만 2D(scenes.mjs).
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점을 그 화면 자리에 붙인 채
// 카메라를 돌린다(111 눈송이 · 115 금과 같은 방식). 3D 물체의 화면 자리는 project() 로 받는다.
// 빛나는 것(glowMat): 달군 쇠의 빛(열복사), 숯불, 불꽃, 튀는 불티 — 모두 열에서 나오는 빛. 쇠는 반쯤 금속 재질(roughness 0.45).
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from "./kit.mjs";

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
export const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, q) => a + (b - a) * q;
const smooth = x => { const q = clamp(x); return q * q * (3 - 2 * q); };

export const scene = new THREE.Scene();
const FOV = 24, DIST = 9.6 / Math.tan(FOV / 2 * D2R);
export const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 1, 200);

/** 카메라: pivot(화면 px)을 화면의 그 자리에 둔 채 yaw(좌우)·pitch(위에서 내려다봄) 만큼 돌린다. zoom > 1 이면 다가간다. */
export function aim(yaw = 0, pitch = 0, pivot = [540, 960], zoom = 1) {
  const pv = V(pivot[0], pivot[1], 0);
  const dir = new THREE.Vector3(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R));
  cam.position.copy(pv).addScaledVector(dir, DIST / zoom); cam.up.set(0, 1, 0); cam.lookAt(pv); cam.updateMatrixWorld(true);
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const dx = (pivot[0] - 540) * U / zoom, dy = (960 - pivot[1]) * U / zoom;
  cam.position.addScaledVector(right, -dx).addScaledVector(up, -dy); cam.updateMatrixWorld(true);
}

const groups = {};
export function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
export const RECT = [0, 420, 1080, 900];
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { return drawThree(stage, scene, cam, {rect: o.rect ?? RECT, ...o}); }
/** 3D 점 → 화면 px. aim() 뒤에 쓴다(같은 카메라). */
export function project(v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const projectObj = (obj, local = new THREE.Vector3()) => { obj.updateMatrixWorld(true); return project(obj.localToWorld(local.clone())); };

// ---- 기하 도우미 ------------------------------------------------------------------------------------
export const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1, false);
export const unitSph = new THREE.SphereGeometry(0.5, 18, 12);
const Y = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();
/** 막대(원기둥·캡슐 등 y 축 단위 길이 메시)를 a → b 로 놓는다. w = 굵기, flat = z 두께 배수(평면 안의 막대일 때). */
export function placeRod(mesh, a, b, w, flat = 1, lenScale = 1) {
  _d.subVectors(b, a); const len = _d.length();
  mesh.position.copy(a).addScaledVector(_d, 0.5); if (len > 1e-6) mesh.quaternion.setFromUnitVectors(Y, _d.normalize());
  mesh.scale.set(w, Math.max(1e-4, len * lenScale), w * flat);
}
export function colorize(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i), col); if (r && r.isColor) col.copy(r); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
export const C = s => new THREE.Color(s);
export const grad = (stops, q) => {   // stops: [[q, '#hex'], …]
  q = clamp(q); let k = 0; while (k + 1 < stops.length - 1 && q > stops[k + 1][0]) k++;
  const [q0, a] = stops[k], [q1, b] = stops[k + 1]; return C(a).lerp(C(b), clamp((q - q0) / Math.max(1e-6, q1 - q0)));
};

// ---- 공통 기하 -------------------------------------------------------------------------------------
const SPH = new THREE.SphereGeometry(1, 22, 14), SPH_LO = new THREE.SphereGeometry(1, 10, 7), BOX = new THREE.BoxGeometry(1, 1, 1);
const fib = (i, n) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); };
export const setA = (m, a, base = 1) => { m.opacity = base * a; m.transparent = base * a < 1; };

// =====================================================================================================
// 배경(env): 대장간의 어둠 속 떠도는 불티 몇 개 + 바닥의 옅은 빛(장면이 고르게 어둡지 않게)
// =====================================================================================================
const ENV = group('env');
const EMB = [];
{ const em = glowMat(PAL.ember, 0.7, {opacity: 0.7}); for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(SPH_LO, em); ENV.add(m); EMB.push(m); } }
const FLOOR = [1, 0.7, 0.42].map(() => { const f = new THREE.Mesh(SPH, flatMat('#3A2A20', {opacity: 0.08})); ENV.add(f); return f; });   // 겹친 원판 셋 = 가장자리가 흐린 바닥 빛
export function setEnv(t, o = {}) {
  const k = o.embers ?? 1;
  EMB.forEach((m, i) => { m.visible = k > 0.01; const ph = (t * (0.05 + 0.05 * rnd(i + 2)) + rnd(i)) % 1;
    m.position.copy(V(rnd(i + 3) * 1080 + Math.sin(t * 0.7 + i) * 20, 1350 - ph * 1000, -500 - rnd(i + 7) * 500)); m.scale.setScalar((2 + 3 * rnd(i + 5)) * U * k * Math.sin(ph * Math.PI)); });
  FLOOR.forEach((f, i) => { f.visible = (o.floor ?? 1) > 0.01; f.position.copy(V(540, 1150, -900)); f.scale.set(13 * (1 - 0.2 * i), [1.7, 1.2, 0.7][i], 1); });
}

// =====================================================================================================
// 쇠 막대(칼날): 상자를 잘게 나눠 매 프레임 꼭짓점을 다시 놓는다 — 길이·높이·두께·휨·날 쪽 얇아짐·끝 뾰족함·찌그러짐.
// 색은 꼭짓점 색: 층(탄소 많은 층 어둡게, 적은 층 밝게) 또는 얼룩(쇳덩이), 위에 열빛(glow, 더해지는 빛)을 겹친다.
// set({pos, L, H, T, curve, wedge(0..1 날 쪽 얇아짐), tip(0..1), squash(0..1 두들겨 납작), layers(층 수, 0 = 고른 쇠), mottle(0..1 얼룩),
//      heat(0..1 또는 y(-0.5 등 … 0.5 날)→0..1 함수), shine, spin, tiltX, tiltZ, alpha})
// 날은 아래(y 가 작은 쪽)다. 휨 curve > 0 이면 양 끝이 들려 날 쪽이 볼록 — 일본도의 휨(등 쪽으로 휜다).
// =====================================================================================================
const HOTC = [[0, '#000000'], [0.25, '#5A0A00'], [0.5, '#C42A06'], [0.75, '#FF7A1A'], [1, '#FFD27A']];
export const heatCol = q => grad(HOTC, q);
export function makeBar(parent, sx = 60, sy = 48) {
  const g = new THREE.Group(); parent.add(g);
  const geo = new THREE.BoxGeometry(1, 1, 1, sx, sy, 1), n = geo.attributes.position.count, base = geo.attributes.position.array.slice();
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.computeVertexNormals();
  const geo2 = new THREE.BufferGeometry(); geo2.setIndex(geo.index); geo2.setAttribute('position', geo.attributes.position); geo2.setAttribute('normal', geo.attributes.normal);
  geo2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = mat('#FFFFFF', {roughness: 0.42, metalness: 0.5, vertexColors: true}), gm = glowMat('#FFFFFF', 1, {opacity: 1}); gm.vertexColors = true;
  const mesh = new THREE.Mesh(geo, m), glow = new THREE.Mesh(geo2, gm); glow.scale.set(1.003, 1.006, 1.12); g.add(mesh); g.add(glow);   // 같은 면이 겹쳐 생기는 줄무늬(z 다툼)를 막는다
  const A = '#8C939C', B = '#C9CED6', STEEL = C('#AEB5BE'), tmp = new THREE.Color();
  const bar = {g, geo, m, gm, mesh, glow, last: null,
    /** 막대 위 한 점(로컬 x -0.5..0.5, y -0.5..0.5)의 세계 좌표(휨 반영). */
    local(st, x, y, z = 0.5) { return shape(st, x, y, z); },
    set(st) {
      const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return;
      g.position.copy(st.pos); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, (st.tiltZ ?? 0) * D2R);
      const P = geo.attributes.position.array, Cc = geo.attributes.color.array, Cg = geo2.attributes.color.array;
      const heat = typeof st.heat === 'function' ? st.heat : () => (st.heat ?? 0), N = st.layers ?? 0, mo = st.mottle ?? 0;
      for (let i = 0; i < n; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], p = shape(st, x, y, z);
        P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z;
        if (N > 0) { const k = Math.min(N - 1, Math.floor((y + 0.5) * N)); tmp.set(k % 2 ? A : B); }
        else if (st.tint) tmp.set(st.tint); else tmp.copy(STEEL);
        if (mo > 0) { const s = Math.sin(x * 23 + y * 7) + Math.sin(x * 9 - y * 13 + 1.3) + Math.sin(x * 31 + y * 19 + 2.1); tmp.lerp(C(s > 0.6 ? '#5E5A58' : s < -0.8 ? '#D2D6DC' : '#9AA0A8'), mo); }
        const h = clamp(heat(y)), hc = heatCol(h);
        tmp.lerp(C('#3A1A10'), 0.7 * smooth(h * 2));   // 달군 쇠는 표면이 어둡게 타고 빛이 겉을 덮는다
        Cc[i * 3] = tmp.r; Cc[i * 3 + 1] = tmp.g; Cc[i * 3 + 2] = tmp.b;
        Cg[i * 3] = hc.r * 1.3; Cg[i * 3 + 1] = hc.g * 1.3; Cg[i * 3 + 2] = hc.b * 1.3;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo2.attributes.color.needsUpdate = true; geo.computeVertexNormals();
      setA(m, a); gm.opacity = a; m.metalness = 0.5 * (1 - 0.8 * (st.dull ?? 0)); m.roughness = 0.42 + 0.4 * (st.dull ?? 0);
      glow.visible = true; bar.last = st;
    }};
  return bar;
}
function shape(st, x, y, z) {
  const L = st.L ?? 600, H = st.H ?? 80, T = st.T ?? 30, sq = st.squash ?? 0, wedge = st.wedge ?? 0, tip = st.tip ?? 0, cv = st.curve ?? 0;
  let X = x * L * (1 + 0.35 * sq), Y = y * H * (1 - 0.35 * sq);
  let Tz = T * (1 - 0.3 * sq) * (1 - wedge * 0.85 * clamp(0.5 - y));   // 날 쪽(아래)으로 갈수록 얇다
  if (tip > 0) { const u = clamp((x - (0.5 - 0.12)) / 0.12); Y = Y * (1 - tip * u * 0.9) + tip * u * H * 0.42; Tz *= 1 - tip * u * 0.6; }   // 끝을 등 쪽으로 깎아 뾰족하게
  Y += cv * H * 4 * x * x;   // 휨: 양 끝이 들린다
  return new THREE.Vector3(X * U, Y * U, z * Tz * U);
}

// =====================================================================================================
// 소품
// =====================================================================================================
/** 망치: 머리(원기둥) + 자루. 회전축 = 자루 끝(손). set({pos(손), size, ang(도, 0 = 수평 → 아래로 내려침이 +), alpha}) */
export function makeHammer(parent) {
  const g = new THREE.Group(); parent.add(g);
  const wood = mat(PAL.wood, {roughness: 0.8}), iron = mat('#5A5F66', {roughness: 0.45, metalness: 0.6});
  const handle = new THREE.Mesh(BOX, wood); handle.scale.set(2.6, 0.18, 0.18); handle.position.set(-1.3, 0, 0); g.add(handle);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 20), iron); head.position.set(-2.55, 0, 0); g.add(head);
  return {g, set(st) { const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U);
    g.rotation.set(0, (st.spin ?? 0) * D2R, -(st.ang ?? 0) * D2R); setA(wood, a); setA(iron, a); }};
}
/** 모루. */
export function makeAnvil(parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = mat('#3E434A', {roughness: 0.5, metalness: 0.5});
  const top = new THREE.Mesh(BOX, m); top.scale.set(4.2, 0.7, 1.4); top.position.y = -0.35; g.add(top);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 16), m); horn.rotation.z = Math.PI / 2; horn.position.set(-2.9, -0.35, 0); g.add(horn);
  const waist = new THREE.Mesh(BOX, m); waist.scale.set(1.8, 1.2, 1.0); waist.position.y = -1.3; g.add(waist);
  const foot = new THREE.Mesh(BOX, m); foot.scale.set(3.2, 0.6, 1.6); foot.position.y = -2.2; g.add(foot);
  return {g, set(st) { g.visible = (st.alpha ?? 1) > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 6) * D2R, (st.spin ?? 0) * D2R, 0); }};
}
/** 떠다니는 알갱이 무리(불티·김·거품·슬래그). set({pts: [Vector3], r(px), rs(i), alpha}) */
export function makeSwarm(parent, n, m) {
  const ps = []; for (let i = 0; i < n; i++) { const s = new THREE.Mesh(SPH_LO, m); parent.add(s); ps.push(s); }
  return {ps, m, base: 1, set(st) { const a = st.alpha ?? 1; ps.forEach((p, i) => { const v = st.pts[i]; p.visible = a > 0.01 && !!v; if (!p.visible) return;
    p.position.copy(v); p.scale.setScalar((st.r ?? 8) * U * (st.rs ? st.rs(i) : 1)); }); setA(m, a, st.base ?? this.base); }};
}
/** 통(물 또는 기름): 나무 테두리 + 반투명 액체. set({pos, w, h, d, liquid('#..'), alpha}) */
export function makeTank(parent) {
  const g = new THREE.Group(); parent.add(g);
  const wood = mat(PAL.wood, {roughness: 0.85}), lq = mat(PAL.water, {roughness: 0.15, metalness: 0.1, opacity: 0.55});
  const walls = [[0, -0.5, 0, 1.04, 0.04, 1.04], [-0.5, 0, 0, 0.04, 1, 1.04], [0.5, 0, 0, 0.04, 1, 1.04], [0, 0, -0.5, 1.04, 1, 0.04]].map(([x, y, z, sx, sy, sz]) => {
    const w = new THREE.Mesh(BOX, wood); w.position.set(x, y, z); w.scale.set(sx, sy, sz); g.add(w); return w; });
  const front = new THREE.Mesh(BOX, mat(PAL.wood, {roughness: 0.85, opacity: 0.35})); front.position.set(0, 0, 0.5); front.scale.set(1.04, 1, 0.04); g.add(front);
  const liquid = new THREE.Mesh(BOX, lq); liquid.position.set(0, -0.08, 0); liquid.scale.set(0.96, 0.8, 0.96); g.add(liquid);
  return {g, lq, set(st) { const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.set((st.w ?? 400) * U, (st.h ?? 200) * U, (st.d ?? 200) * U);
    g.rotation.set((st.tiltX ?? 12) * D2R, (st.spin ?? 0) * D2R, 0); lq.color.set(st.liquid ?? PAL.water); setA(lq, a, 0.55); setA(wood, a); front.material.opacity = 0.35 * a; }};
}

// =====================================================================================================
// 장면별 묶음
// =====================================================================================================
// hero(hook · essence · origin 4 · clay · temper · close): 칼 + 망치 + 모루 + 불 + 물통 + 김 + 불티
const HERO = group('hero');
export const hero = {bar: makeBar(HERO), hammer: makeHammer(HERO), anvil: makeAnvil(HERO), tank: makeTank(HERO),
  fire: (() => { const L = [1, 0.88, 0.76, 0.65, 0.54, 0.44, 0.34, 0.25].map((k, i) => { const m = glowMat(i < 5 ? PAL.fire : PAL.hotHi, 0.9, {opacity: 0.1}); const o = new THREE.Mesh(SPH, m); HERO.add(o); return {o, m, k}; });
    return {L, set(st) { const a = st.alpha ?? 1, r = (st.r ?? 300) * U, t = st.t ?? 0;
      L.forEach(({o, m, k}, i) => { o.visible = a > 0.01; if (!o.visible) return; const fl = 1 + 0.05 * Math.sin(t * 9 + i * 1.7);
        o.position.copy(st.pos).add(new THREE.Vector3(0, (1 - k) * r * 0.25, 0)); o.scale.set(r * k * fl, r * k * 0.6 * fl, r * k * 0.4); m.opacity = (i < 5 ? 0.08 : 0.1) * a; }); }}; })(),
  sparks: makeSwarm(HERO, 40, glowMat(PAL.hotHi, 1.2, {opacity: 1})),
  steam: makeSwarm(HERO, 60, flatMat('#E8EEF4', {opacity: 0.5})),
  clayBack: makeBar(HERO, 40, 8), clayEdge: makeBar(HERO, 40, 8),
  shards: (() => { const m = mat('#B8BEC8', {roughness: 0.35, metalness: 0.6}); const L = []; for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.TetrahedronGeometry(1, 0), m); HERO.add(s); L.push(s); }
    return {L, m}; })()};
for (const c of [hero.clayBack, hero.clayEdge]) { c.m.metalness = 0; c.m.roughness = 0.95; }
hero.steam.base = 0.2;

// forge(origin 2·3): 숯불 가마(타타라) + 사철 + 숯 + 불꽃 + 쇳덩이(타마하가네)
const FORGE = group('forge');
export const forge = (() => {
  const g = new THREE.Group(); FORGE.add(g);
  const clay = mat('#8A6A50', {roughness: 0.95}), inside = mat('#2A1A14', {roughness: 1}), coal = mat('#1E1C1C', {roughness: 0.9}), sand = mat(PAL.sand, {roughness: 0.9});
  const wall = (x, z, sx, sz) => { const w = new THREE.Mesh(BOX, clay); w.position.set(x, 0.55, z); w.scale.set(sx, 1.1, sz); g.add(w); };
  wall(0, -0.75, 3.2, 0.3); wall(-1.45, 0, 0.3, 1.8); wall(1.45, 0, 0.3, 1.8); { const f = new THREE.Mesh(BOX, clay); f.position.set(0, 0.25, 0.75); f.scale.set(3.2, 0.5, 0.3); g.add(f); }
  const floor = new THREE.Mesh(BOX, inside); floor.position.set(0, 0.02, 0); floor.scale.set(2.7, 0.05, 1.3); g.add(floor);
  const coals = []; for (let i = 0; i < 46; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), coal); c.position.set((rnd(i) - 0.5) * 2.4, 0.2 + rnd(i + 1) * 0.35, (rnd(i + 2) - 0.5) * 1.1);
    c.scale.setScalar(0.1 + 0.08 * rnd(i + 3)); c.rotation.set(rnd(i) * 3, rnd(i + 4) * 3, 0); g.add(c); coals.push(c); }
  const em = glowMat(PAL.ember, 1.0, {opacity: 0.9}); const embers = []; for (let i = 0; i < 30; i++) { const e = new THREE.Mesh(SPH_LO, em); e.position.set((rnd(i + 9) - 0.5) * 2.3, 0.35 + rnd(i + 10) * 0.3, (rnd(i + 11) - 0.5) * 1.0);
    e.scale.setScalar(0.05 + 0.05 * rnd(i + 12)); g.add(e); embers.push(e); }
  const flm = glowMat(PAL.fire, 0.8, {opacity: 0.3}); const flames = []; for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), flm); g.add(f); flames.push(f); }
  const sandM = sand; const grains = []; for (let i = 0; i < 70; i++) { const s = new THREE.Mesh(SPH_LO, sandM); g.add(s); grains.push(s); }
  const lump = (() => { const geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.22 * Math.sin(v.x * 5 + v.y * 3) + 0.12 * Math.sin(v.z * 7 - v.x * 4);
      p.setXYZ(i, v.x * k * 1.35, v.y * k * 0.75, v.z * k); const s = Math.sin(v.x * 9 + v.y * 5) + Math.sin(v.z * 8 - v.y * 6 + 1.2);
      const c = C(s > 0.7 ? '#4E4B4A' : s < -0.7 ? '#C8CCD2' : '#8E949C'); cols.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = mat('#FFFFFF', {roughness: 0.6, metalness: 0.35, vertexColors: true}); const o = new THREE.Mesh(geo, m); FORGE.add(o); return {o, m}; })();
  const slag = makeSwarm(FORGE, 16, mat(PAL.slag, {roughness: 0.9}));
  return {g, coals, embers, flames, grains, lump, slag, set(st, t) {
    const a = st.alpha ?? 1; g.visible = a > 0.01; if (g.visible) { g.position.copy(st.pos); g.scale.setScalar((st.size ?? 200) * U); g.rotation.set((st.tiltX ?? 25) * D2R, (st.spin ?? 0) * D2R, 0); }
    const f = st.fire ?? 1; em.opacity = 0.9 * f; flm.opacity = 0.3 * f;
    flames.forEach((o, i) => { o.visible = f > 0.02; o.position.set(-1.0 + i * 0.33, 0.75 + 0.12 * Math.sin(t * 7 + i), (rnd(i + 20) - 0.5) * 0.5); o.scale.set(1.1, (1.6 + 1.2 * rnd(i + 21) + 0.5 * Math.sin(t * 9 + i * 2)) * f, 1.1); });   /* 길쭉한 빛 방울 = 불꽃 */
    const pour = st.pour ?? 0;   // 사철을 위에서 붓는다: 0..1 진행
    grains.forEach((s, i) => { const ph = (pour * 3 + rnd(i + 30)) % 1; s.visible = pour > 0.01 && pour < 0.999; s.position.set(-0.3 + (rnd(i + 31) - 0.5) * 0.5, 2.4 - ph * 2.1, (rnd(i + 32) - 0.5) * 0.4); s.scale.setScalar(0.045); });
  }};
})();

// lattice(heat · quench): 철 원자(큰 공) 격자 + 탄소 원자(작은 검은 공). 7 × 6 자리.
const LAT = group('lattice');
export const lattice = (() => {
  const g = new THREE.Group(); LAT.add(g);
  const fe = mat(PAL.iron, {roughness: 0.4, metalness: 0.3}), ca = flatMat('#141418'), hotGlow = glowMat(PAL.hot, 0.6, {opacity: 0});
  const NX = 7, NY = 6, atoms = [], carbons = [], glows = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const s = new THREE.Mesh(SPH, fe); g.add(s); atoms.push({s, i, j}); const h = new THREE.Mesh(SPH_LO, hotGlow); g.add(h); glows.push(h); }
  for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(SPH, ca); g.add(c); carbons.push(c); }
  const crackM = flatMat('#050505'); const crack = new THREE.Mesh(BOX, crackM); g.add(crack);
  return {g, atoms, carbons, fe, set(st, t) {
    const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar(1); g.rotation.set((st.tiltX ?? 8) * D2R, (st.spin ?? 0) * D2R, 0);
    const d = (st.d ?? 90) * U, slip = st.slip ?? 0, jig = st.jiggle ?? 0, stretch = st.stretch ?? 0, heat = st.heat ?? 0;
    atoms.forEach(({s, i, j}, k) => { const sl = j >= NY / 2 ? slip : 0, jx = jig * 0.12 * Math.sin(t * 23 + k * 1.7), jy = jig * 0.12 * Math.sin(t * 19 + k * 2.3);
      const x = (i - (NX - 1) / 2 + sl + jx) * d * (1 - 0.12 * stretch), y = (j - (NY - 1) / 2 + jy) * d * (1 + 0.22 * stretch); s.position.set(x, y, 0); s.scale.setScalar(d * 0.42);
      glows[k].position.set(x, y, 0.05); glows[k].scale.setScalar(d * 0.5); });
    hotGlow.color.copy(heatCol(heat)).multiplyScalar(0.9); hotGlow.opacity = heat > 0.02 ? 0.4 : 0;
    const cs = st.carbon ?? 0, out = st.carbonOut ?? 0;   // carbon: 보이는 탄소 수(0..9), carbonOut: 0..1 격자 밖으로 빠져나감
    carbons.forEach((c, k) => { const i = k % 3, j = Math.floor(k / 3), x0 = (i * 2 - 2 + 0.5) * d * (1 - 0.12 * stretch), y0 = (j * 2 - 2 + 0.5) * d * (1 + 0.22 * stretch);
      c.visible = k < cs; const ex = (rnd(k + 5) - 0.5) * 2, ey = (rnd(k + 6) - 0.5) * 2;
      c.position.set(x0 + ex * out * 6 * d, y0 + ey * out * 5 * d, d * 0.6); c.scale.setScalar(d * 0.24); });   // 빛 공 앞에 둔다(가려지지 않게)
    const cr = st.crack ?? 0; crack.visible = cr > 0.01; crack.position.set(0.3 * d, 0.1 * d, 0.6 * d); crack.rotation.z = 0.6; crack.scale.set(d * 6 * cr, d * 0.12, d * 0.1);
    for (const m of [fe, ca]) setA(m, a);
  }};
})();

// grains(hammer): 쇠 속 알갱이(결) — 작은 칸들을 가까운 씨앗 색으로 칠한다. 씨앗이 많을수록 알갱이가 잘다. 빈틈 칸은 검게 비운다.
const GR = group('grains');
export const grains = (() => {
  const g = new THREE.Group(); GR.add(g);
  const NX = 34, NY = 16, cells = [], cols = ['#8C939C', '#A3AAB3', '#B8BEC8', '#7A818A', '#C7CCD3', '#969DA6'].map(C);
  const ms = cols.map(c => mat(c, {roughness: 0.5, metalness: 0.35}));
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const m = new THREE.Mesh(BOX, ms[0]); g.add(m); cells.push({m, i, j}); }
  const seeds = n => Array.from({length: n}, (_, k) => [rnd(k + 101) * NX, rnd(k + 103) * NY]);
  const hammer = makeHammer(GR);
  const S1 = seeds(7), S2 = seeds(44), VOID = new Set([[5, 4], [6, 4], [12, 10], [13, 10], [13, 11], [22, 6], [23, 6], [28, 11], [9, 12], [18, 3]].map(([i, j]) => j * NX + i));
  const nearest = (S, i, j) => { let b = 0, bd = 1e9; S.forEach(([x, y], k) => { const dd = (x - i) ** 2 + (y - j) ** 2 * 1.6; if (dd < bd) { bd = dd; b = k; } }); return b; };
  const id1 = cells.map(({i, j}) => nearest(S1, i, j)), id2 = cells.map(({i, j}) => nearest(S2, i, j));
  return {g, cells, ms, hammer, set(st) {
    const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return;
    g.position.copy(st.pos); g.rotation.set((st.tiltX ?? 10) * D2R, (st.spin ?? 0) * D2R, 0);
    const w = (st.w ?? 900) * U, h = (st.h ?? 360) * U, sq = st.squash ?? 0, fine = st.fine ?? 0, fill = st.fill ?? 0, cw = w / NX, ch = h / NY;
    cells.forEach(({m, i, j}, k) => { const isVoid = VOID.has(k) && fill < 1 - (k % 5) * 0.05;
      m.visible = !isVoid; m.position.set((i - (NX - 1) / 2) * cw * (1 + 0.2 * sq), (j - (NY - 1) / 2) * ch * (1 - 0.2 * sq), 0);
      m.scale.set(cw * 0.98 * (1 + 0.2 * sq), ch * 0.98 * (1 - 0.2 * sq), 0.4);
      m.material = ms[(fine > rnd(k + 7) ? id2[k] : id1[k]) % ms.length]; });
    ms.forEach(m => setA(m, a));
  }};
})();

// fold: 접는 막대 두 쪽(왼쪽 고정, 오른쪽이 경첩을 돌아 위로 포개짐) + 슬래그 알갱이
const FOLD = group('fold');
export const fold = {left: makeBar(FOLD, 30, 128), right: makeBar(FOLD, 30, 128), hinge: new THREE.Group(), slag: makeSwarm(FOLD, 24, mat(PAL.slag, {roughness: 0.9})),
  hammer: makeHammer(FOLD), anvil: makeAnvil(FOLD), sparks: makeSwarm(FOLD, 30, glowMat(PAL.hotHi, 1.2, {opacity: 1}))};
FOLD.add(fold.hinge); fold.hinge.add(fold.right.g);

// quench: 물통 · 기름통 두 개 + 칼 둘 + 김 + 거품
const QU = group('quench');
export const quench = {water: makeTank(QU), oil: makeTank(QU), barW: makeBar(QU), barO: makeBar(QU),
  steamW: makeSwarm(QU, 50, flatMat('#E8EEF4', {opacity: 0.5})), steamO: makeSwarm(QU, 30, flatMat('#D8D0C0', {opacity: 0.4})),
  bubbles: makeSwarm(QU, 40, mat('#DDF2FF', {roughness: 0.2, opacity: 0.6}))};
quench.steamW.base = 0.2; quench.steamO.base = 0.16; quench.bubbles.base = 0.6;
export {clamp, lerp, smooth};
export const THREE_V = THREE.Vector3;
