// 115 금 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 금반지 · 중성자별 둘 · 킬로노바 빛 껍질 · 원자핵(양성자·중성자 공) · 중력파 검출기 · 망원경 · 빛띠 · 별 속 층(양파 단면) ·
// 주기율표 칸 · 가스 구름 · 태양 · 지구 단면(지각·맨틀·핵) · 운석 · 초신성 · 빠르게 도는 별의 물줄기(제트)는 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·화살표·숫자·자막만 2D(scenes.mjs).
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점을 그 화면 자리에 붙인 채
// 카메라를 돌린다(111 눈송이와 같은 방식). 3D 물체의 화면 자리는 project() 로 받는다.
// 빛나는 것(glowMat): 중성자별의 빛무리, 충돌 섬광, 킬로노바 빛, 별 속 핵융합 섬광, 태양, 운석 꼬리, 초신성 빛, 제트 — 모두 빛 에너지.
// 금반지·원자핵·지구·운석은 무광(금반지만 금속 재질, roughness 0.45).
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
// 배경(env): 먼 별(작은 점) + 옅은 성운 덩이. 우주 무대(땅 위 장면에서는 stars 0).
// =====================================================================================================
const ENV = group('env');
const STARS = [], NEB = [];
{ const ms = [flatMat('#FFFFFF', {opacity: 0.8}), flatMat(PAL.coolHi, {opacity: 0.7}), flatMat(PAL.goldHi, {opacity: 0.6})];
  for (let i = 0; i < 170; i++) { const m = new THREE.Mesh(SPH_LO, ms[i % 3]); ENV.add(m); STARS.push(m); }
  // 성운 덩이: 같은 자리에 크기가 다른 옅은 공 셋을 겹쳐 가장자리가 부드럽게 옅어지게 한다
  const nm = [flatMat('#5B3F8C', {opacity: 0.035}), flatMat('#2F5C8C', {opacity: 0.032}), flatMat('#8C4A3F', {opacity: 0.026})];
  for (let j = 0; j < 21; j++) { const m = new THREE.Mesh(SPH, nm[j % 7 % 3]); ENV.add(m); NEB.push(m); } }
export function setEnv(t, o = {}) {
  const k = o.stars ?? 1;
  STARS.forEach((m, i) => { m.visible = k > 0.01; m.position.copy(V(rnd(i + 3) * 1300 - 110 + Math.sin(t * 0.03 + i) * 6, 300 + rnd(i + 11) * 1300, -900 - rnd(i + 7) * 500));
    m.scale.setScalar((2.2 + 4.5 * rnd(i + 5) ** 3) * U * (0.75 + 0.25 * Math.sin(t * (1 + rnd(i)) + i)) * k); });
  NEB.forEach((m, j) => { const i = j % 7, layer = Math.floor(j / 7); m.visible = k > 0.01; m.position.copy(V(rnd(i + 40) * 1080, 450 + rnd(i + 50) * 800, -1300 + layer * 5));
    m.scale.setScalar((260 + 240 * rnd(i + 60)) * U * [1, 0.72, 0.45][layer]); });
}

// =====================================================================================================
// 부품
// =====================================================================================================
/** 금반지: 금속 금빛 고리 + 작은 보석 받침. */
export function makeRing(parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = mat(PAL.gold, {roughness: 0.45, metalness: 0.85});
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 20, 64), m); g.add(band);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.22, 16), m); seat.position.set(0, 1.18, 0); g.add(seat);
  return {g, m, set(st) { const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 200) * U);
    g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, (st.tiltZ ?? 0) * D2R); setA(m, a); }};
}
/** 중성자별: 하얀 공 + 푸른 빛무리(glow). */
export function makeNStar(parent) {
  const g = new THREE.Group(); parent.add(g);
  const m = mat(PAL.nstar, {roughness: 0.5, emissive: '#3A5A8A', emissiveIntensity: 0.6}); const s = new THREE.Mesh(SPH, m); g.add(s);
  const hm = glowMat(PAL.cool, 0.55, {opacity: 0.35}); const h = new THREE.Mesh(SPH, hm); h.scale.setScalar(1.7); g.add(h);
  return {g, set(st) { const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.r ?? 40) * U);
    setA(m, a); hm.opacity = 0.35 * a * (st.halo ?? 1); }};
}
/** 빛 껍질(섬광·킬로노바·초신성): 겉 껍질 + 밝은 심. col 은 [r,g,b] 0..1 또는 CSS 색. */
export function makeBlast(parent) {
  const g = new THREE.Group(); parent.add(g);
  const sm = glowMat('#FFFFFF', 1, {opacity: 0.5}); const shell = new THREE.Mesh(SPH, sm); g.add(shell);
  const cm = glowMat('#FFFFFF', 1.4, {opacity: 0.9}); const core = new THREE.Mesh(SPH, cm); g.add(core);
  const om = glowMat('#FFFFFF', 1, {opacity: 0.1}); const outer = [1.12, 1.26].map(k => { const o = new THREE.Mesh(SPH, om); o.userData.k = k; g.add(o); return o; });   // 가장자리가 부드럽게 옅어지는 겉 빛
  return {g, set(st) { const a = st.alpha ?? 1; g.visible = a > 0.01 && (st.r ?? 0) > 0.5; if (!g.visible) return; g.position.copy(st.pos);
    shell.scale.setScalar((st.r ?? 100) * U); outer.forEach(o => o.scale.setScalar((st.r ?? 100) * U * o.userData.k)); core.scale.setScalar((st.r ?? 100) * U * (st.core ?? 0.35));
    sm.color.set(st.color ?? '#FFFFFF').multiplyScalar(st.gain ?? 1); cm.color.set(st.coreColor ?? '#FFF6E0').multiplyScalar((st.gain ?? 1) * 1.3);
    sm.opacity = 0.26 * a * (st.shellA ?? 1); om.color.copy(sm.color); om.opacity = 0.09 * a * (st.shellA ?? 1); cm.opacity = 0.85 * a * (st.coreA ?? 1); }};
}
/** 원자핵: n 개의 공(양성자 = 붉은색, 중성자 = 푸른 회색)을 공 모양으로 쌓는다. 공 i 의 자리는 고정.
 * set({pos, size(px 반지름), count(보이는 공 수), protons(i → 양성자?), flash: {i, q}, spin, alpha}) */
const PM = mat(PAL.proton, {roughness: 0.55}), NM = mat(PAL.neutron, {roughness: 0.55}), FM = mat(PAL.goldHi, {roughness: 0.5, emissive: PAL.gold, emissiveIntensity: 0.5});
export function makeNucleus(parent, n = 197) {
  const g = new THREE.Group(); parent.add(g);
  const pos = [], balls = [], br = 1.05 / Math.cbrt(n);
  for (let i = 0; i < n; i++) { const d = fib(i * 7 % n, n), r = Math.cbrt((i + 0.5) / n) * (1 - br * 0.6); pos.push(d.multiplyScalar(r)); }
  pos.sort((a, b) => a.length() - b.length());
  for (let i = 0; i < n; i++) { const b = new THREE.Mesh(SPH, NM); b.position.copy(pos[i]); b.scale.setScalar(br); g.add(b); balls.push(b); }
  const isP = i => rnd(i * 3 + 1) < 79 / 197;
  return {g, n, br, isP, set(st) {
    const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 10) * D2R, (st.spin ?? 0) * D2R, 0);
    const cnt = st.count ?? n, pf = st.protons ?? isP;
    balls.forEach((b, i) => { const vis = i < cnt; b.visible = vis; if (!vis) return;
      const grow = clamp(cnt - i); b.scale.setScalar(br * (0.3 + 0.7 * smooth(grow)));
      b.material = st.flash && st.flash.i === i && st.flash.q > 0 ? FM : pf(i) ? PM : NM; });
    for (const m of [PM, NM, FM]) setA(m, a); }};
}
/** 떠다니는 알갱이 무리(중성자·금 알갱이 등). set({pts: [Vector3], r(px), alpha}) */
export function makeSwarm(parent, n, m) {
  const ps = []; for (let i = 0; i < n; i++) { const s = new THREE.Mesh(SPH_LO, m); parent.add(s); ps.push(s); }
  return {ps, m, set(st) { const a = st.alpha ?? 1; ps.forEach((p, i) => { const v = st.pts[i]; p.visible = a > 0.01 && !!v; if (!p.visible) return;
    p.position.copy(v); p.scale.setScalar((st.r ?? 8) * U * (st.rs ? st.rs(i) : 1)); }); if (st.alphaMat !== false) setA(m, a, st.base ?? 1); }};
}

// =====================================================================================================
// 장면별 묶음
// =====================================================================================================
// hook · close: 금반지 + 중성자별 둘 + 섬광 + 흩어지는 금 알갱이
const HERO = group('hero');
export const hero = {ring: makeRing(HERO), a: makeNStar(HERO), b: makeNStar(HERO), blast: makeBlast(HERO),
  bits: makeSwarm(HERO, 90, mat(PAL.gold, {roughness: 0.45, metalness: 0.8}))};

// origin: 중력파 검출기(ㄴ자 팔 둘 + 가운데 건물 + 끝 거울 건물) + 지나가는 떨림 고리
const DET = group('detector');
export const detector = (() => {
  const g = new THREE.Group(); DET.add(g);
  const conc = mat('#BFC3C8', {roughness: 0.8}), roof = mat('#8E949C', {roughness: 0.7}), ground = mat('#3B4636', {roughness: 0.95});
  const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  add(BOX, ground, 2.1, -0.25, 2.1, 6.2, 0.2, 6.2);
  const armX = add(BOX, conc, 2.2, 0.15, 0, 4.4, 0.28, 0.32), armZ = add(BOX, conc, 0, 0.15, 2.2, 0.32, 0.28, 4.4);
  add(BOX, roof, 0, 0.45, 0, 0.9, 0.9, 0.9); add(BOX, roof, 4.4, 0.35, 0, 0.6, 0.7, 0.6); add(BOX, roof, 0, 0.35, 4.4, 0.6, 0.7, 0.6);
  const rm = flatMat(PAL.coolHi, {opacity: 0.5}); const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 80), rm); r.rotation.x = Math.PI / 2; g.add(r); return r; });
  return {g, armX, armZ, rings, rm, set(st) { g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, 0);
    const w = st.wave ?? 0, sq = Math.sin(st.phase ?? 0) * 0.06 * w;   // 떨림: 한 팔은 늘고 다른 팔은 준다(크게 부풀려 그림)
    armX.scale.x = 4.4 * (1 + sq); armX.position.x = 2.2 * (1 + sq); armZ.scale.z = 4.4 * (1 - sq); armZ.position.z = 2.2 * (1 - sq);
    rings.forEach((r, i) => { const q = ((st.ringQ ?? 0) + i / 3) % 1; r.visible = w > 0.01; r.position.set(2, 0.1, 2); r.scale.setScalar(0.5 + 7 * q); });
    rm.opacity = 0.45 * w; }};
})();
// origin: 망원경(접시 + 받침) · 빛띠(파랑 → 빨강)
const SCOPE = group('scope');
export const scope = (() => {
  const g = new THREE.Group(); SCOPE.add(g);
  const body = mat('#D9DCE2', {roughness: 0.6}), dark = mat('#4A4F58', {roughness: 0.8});
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 2.6, 24, 1, false), body); tube.rotation.z = -0.9; tube.position.set(0, 1.1, 0); g.add(tube);
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 24), dark); mouth.position.set(1.05, 1.85, 0); mouth.rotation.z = -0.9; g.add(mouth);
  const fork = new THREE.Mesh(BOX, dark); fork.scale.set(0.25, 1.2, 0.9); fork.position.set(0, 0.2, 0); g.add(fork);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.4, 24), dark); base.position.y = -0.5; g.add(base);
  return {g, set(st) { g.visible = (st.alpha ?? 1) > 0.01; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set(0, (st.spin ?? 0) * D2R, 0); }};
})();
export const spectrum = (() => {
  const geo = colorize(new THREE.BoxGeometry(1, 1, 1, 40, 1, 1), (x) => grad([[0, '#6E7BFF'], [0.35, '#7FD8FF'], [0.55, '#FFE27A'], [0.8, '#FF8A4A'], [1, '#E0303A']], x + 0.5));
  const m = flatMat('#FFFFFF', {opacity: 0.95}); m.vertexColors = true; const strip = new THREE.Mesh(geo, m); SCOPE.add(strip);
  const km = mat('#FFFFFF', {roughness: 0.5}); const knob = new THREE.Mesh(BOX, km); SCOPE.add(knob);
  return {strip, knob, set(st) { const a = st.alpha ?? 1; strip.visible = knob.visible = a > 0.01; if (!strip.visible) return; strip.position.copy(st.pos);
    strip.scale.set((st.w ?? 600) * U, 34 * U, 12 * U); setA(m, a, 0.95);
    knob.position.copy(st.pos).add(new THREE.Vector3(((st.q ?? 0) - 0.5) * (st.w ?? 600) * U, 0, 0.1)); knob.scale.set(10 * U, 64 * U, 14 * U); }};
})();
export const scopeStars = {a: makeNStar(SCOPE), b: makeNStar(SCOPE), blast: makeBlast(SCOPE)};

// essence · neutron · merger: 원자핵 + 날아드는 중성자 + 중성자별
const NUC = group('nuc');
export const nuc = {core: makeNucleus(NUC, 197), small: makeNucleus(NUC, 56), a: makeNStar(NUC), b: makeNStar(NUC), blast: makeBlast(NUC),
  neutrons: makeSwarm(NUC, 70, mat(PAL.neutron, {roughness: 0.55})), protons: makeSwarm(NUC, 6, mat(PAL.proton, {roughness: 0.55})),
  tiles: (() => { const ms = [0, 1, 2, 3, 4].map(() => mat('#3A3530', {roughness: 0.7})); return ms.map(m => { const t = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.25), m); NUC.add(t); return {t, m}; }); })()};
export function setTiles(st) {   // 주기율표 칸 다섯: x0, y, w, on(0..4 의 실수 — 밝은 칸), alpha
  nuc.tiles.forEach(({t, m}, i) => { const a = st.alpha ?? 1; t.visible = a > 0.01; if (!t.visible) return;
    t.position.copy(V(st.x0 + i * st.w * 1.08, st.y, 0)); t.scale.set(st.w * U, st.w * 1.15 * U, st.w * U);
    const hi = Math.max(0, 1 - Math.abs(i - (st.on ?? 2))); m.color.set('#3A3530').lerp(C(PAL.gold), hi * 0.9); setA(m, a); });
}

// star: 큰 별 속 층(양파 단면) — 바깥 수소부터 가운데 철까지. 앞쪽 4분의 1 을 잘라 속을 보인다.
const STAR = group('star');
export const LAYERS = [['수소', '#FFD27A', 1.0], ['헬륨', '#FFB45A', 0.8], ['탄소', '#F08A4A', 0.62], ['산소', '#D9664A', 0.47], ['규소', '#A86A86', 0.33], ['철', '#8C8F98', 0.19]];
export const star = (() => {
  const g = new THREE.Group(); STAR.add(g);
  const shells = LAYERS.map(([, col, r], i) => { const m = mat(col, {roughness: 0.75, side: THREE.DoubleSide, emissive: col, emissiveIntensity: i === 5 ? 0.05 : 0.35});
    const geo = i === 5 ? new THREE.SphereGeometry(1, 32, 20) : new THREE.SphereGeometry(1, 40, 24, Math.PI * 0.25, Math.PI * 1.5);
    const s = new THREE.Mesh(geo, m); s.scale.setScalar(r); g.add(s); return {s, m, r}; });
  const glowM = glowMat('#FFC46A', 0.35, {opacity: 0.18}); const glow = new THREE.Mesh(SPH, glowM); glow.scale.setScalar(1.12); g.add(glow);
  const fuse = makeBlast(g); const bits = [0, 1].map(() => { const b = new THREE.Mesh(SPH, mat(PAL.proton, {roughness: 0.55})); g.add(b); return b; });
  return {g, shells, fuse, bits, set(st) { g.position.copy(st.pos); g.scale.setScalar((st.size ?? 300) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, 0);
    const shown = st.layers ?? 6; shells.forEach((L, i) => { const q = clamp(shown - i); /* 바깥 수소부터 차례로 안쪽 층이 생긴다(1 = 수소뿐, 6 = 철까지) */ L.s.visible = q > 0.01; L.s.scale.setScalar(L.r * (0.6 + 0.4 * smooth(q)) * (i === 5 ? (st.ironGrow ?? 1) : 1)); });
    glowM.opacity = 0.18 * (st.glow ?? 1); }};
})();

// earth: 가스 구름 → 태양과 지구, 지구 단면(지각·맨틀·핵) + 가라앉는 금 + 운석
const EARTH = group('earth');
export const gas = (() => {
  const ms = [flatMat('#6A4E8C', {opacity: 0.22}), flatMat('#4E6A8C', {opacity: 0.2}), flatMat('#8C6A4E', {opacity: 0.18})];
  const puffs = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(SPH, ms[i % 3]); EARTH.add(m); puffs.push(m); }
  const sunM = glowMat(PAL.sun, 1.0, {opacity: 0.95}); const sun = new THREE.Mesh(SPH, sunM); EARTH.add(sun);
  const sunH = glowMat('#FF9A3A', 0.5, {opacity: 0.25}); const halo = new THREE.Mesh(SPH, sunH); EARTH.add(halo);
  return {ms, puffs, sun, sunM, halo, sunH};
})();
export const goldDust = makeSwarm(EARTH, 60, mat(PAL.gold, {roughness: 0.45, metalness: 0.8}));
export const earth = (() => {
  const g = new THREE.Group(); EARTH.add(g);
  const cut = (r, col, o = {}) => { const m = mat(col, {roughness: o.rough ?? 0.8, side: THREE.DoubleSide, emissive: o.em, emissiveIntensity: o.ei ?? 0});
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28, Math.PI * 0.25, Math.PI * 1.5), m); s.scale.setScalar(r); g.add(s); return {s, m}; };
  const surf = (() => { const geo = colorize(new THREE.SphereGeometry(1, 48, 28, Math.PI * 0.25, Math.PI * 1.5), (x, y, z) => {
      const n = Math.sin(x * 5.1 + z * 3.3) + Math.sin(y * 4.3 - x * 2.1) + Math.sin(z * 6.2 + y * 1.7); return C(n > 0.9 ? '#5E8F4E' : '#2F6DB5'); });
    const m = mat('#FFFFFF', {roughness: 0.75, vertexColors: true, side: THREE.DoubleSide}); const s = new THREE.Mesh(geo, m); g.add(s); return {s, m}; })();
  const molten = cut(1, '#C4552E', {em: '#C4552E', ei: 0.5});
  const crust = cut(0.97, '#7A5E48'), mantle = cut(0.93, '#B4583A', {em: '#B4583A', ei: 0.25}), core = cut(0.55, '#B9A27A', {em: '#7A5A2A', ei: 0.3, rough: 0.6});
  const inner = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat('#D8BE86', {roughness: 0.6, emissive: '#8A6A2A', emissiveIntensity: 0.35})); inner.scale.setScalar(0.3); g.add(inner);
  return {g, surf, molten, crust, mantle, core, set(st) { const a = st.alpha ?? 1; g.visible = a > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 300) * U);
    g.rotation.set((st.tiltX ?? 12) * D2R, (st.spin ?? 0) * D2R, 0); const hot = st.hot ?? 0;
    molten.s.visible = hot > 0.5; surf.s.visible = !molten.s.visible; crust.s.visible = !molten.s.visible; }};
})();
export const meteors = (() => {
  const rm = mat('#8A7462', {roughness: 0.9}), tm = glowMat('#FF9A4A', 0.8, {opacity: 0.6});
  const L = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); EARTH.add(g);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), rm); g.add(rock);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.7, 5, 10, 1, true), tm); tail.position.y = 2.6; g.add(tail); L.push({g, rock, tail}); }
  return {L, tm, set(i, st) { const o = L[i]; o.g.visible = (st.alpha ?? 1) > 0.01; if (!o.g.visible) return; o.g.position.copy(st.pos); o.g.scale.setScalar((st.r ?? 14) * U);
    o.g.rotation.set(0, 0, (st.ang ?? 30) * D2R); o.tail.visible = (st.tail ?? 1) > 0.05; o.rock.rotation.set(st.t ?? 0, (st.t ?? 0) * 1.3, 0); }};
})();
export const earthRef = (() => {   // 크기 비교: 지구 하나 + 금 공 200 개
  const e = new THREE.Mesh(SPH, mat('#2F6DB5', {roughness: 0.75})); EARTH.add(e);
  const gm = mat(PAL.gold, {roughness: 0.45, metalness: 0.8}); const balls = []; for (let i = 0; i < 200; i++) { const b = new THREE.Mesh(SPH_LO, gm); EARTH.add(b); balls.push(b); }
  return {e, gm, balls};
})();

// myth: 보통 초신성(빛 껍질 + 몇 안 되는 중성자) · 빠르게 도는 별(자기장 고리 + 위아래 물줄기)
const MYTH = group('myth');
export const myth = (() => {
  const sm = mat('#FFD9A0', {roughness: 0.6, emissive: '#FF9A4A', emissiveIntensity: 0.5}); const starM = new THREE.Mesh(SPH, sm); MYTH.add(starM);
  const blast = makeBlast(MYTH), bh = new THREE.Mesh(SPH, mat('#050507', {roughness: 1})); MYTH.add(bh);
  const few = makeSwarm(MYTH, 8, mat(PAL.neutron, {roughness: 0.55}));
  const spin = new THREE.Group(); MYTH.add(spin);
  const core = new THREE.Mesh(SPH, mat(PAL.nstar, {roughness: 0.5, emissive: '#3A5A8A', emissiveIntensity: 0.6})); spin.add(core);
  const jm = glowMat('#8FD0FF', 0.7, {opacity: 0.45}); const jets = [1, -1].map(s => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 4, 16, 1, true), jm); c.position.y = s * 2.4; if (s < 0) c.rotation.z = 0; else c.rotation.z = Math.PI; spin.add(c); return c; });
  const fm = flatMat(PAL.cool, {opacity: 0.5}); const loops = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.6 + i * 0.5, 0.02, 6, 60), fm); r.rotation.y = i * Math.PI / 3; spin.add(r); return r; });
  return {starM, sm, blast, bh, few, spin, jm, jets, fm, loops};
})();
export const THREE_V = THREE.Vector3;
export {clamp, lerp, smooth};
