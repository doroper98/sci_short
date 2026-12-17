// 114 버섯 포자 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 버섯(둥근 갓 · 주름 · 대) · 숲 바닥 · 통나무 · 포자 · 찬 공기 알갱이 · 수증기 알갱이 · 온도계 · 주름 속 확대(마주 보는 주름 두 장,
// 작은 자루 위 포자, 밑동 물방울과 옆면의 물) · 불러의 책과 돋보기 · 바람개비 · 바깥바람 줄기는 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·화살표·자막만 2D(scenes.mjs). 111 눈송이 world3d.mjs 의 틀을 옮겨 왔다.
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점을 그 화면
// 자리에 붙인 채 카메라를 조금 돌린다. 3D 물체의 화면 자리는 project() 로 받는다.
// 색(사용자 취향 '부드럽고 예쁜 색' — 코디네이터 전달): 산호·복숭아 갓, 크림 대, 연보라 주름, 크림·분홍 포자, 하늘색 찬 공기(그림용), 이끼 초록 바닥.
// 빛나는 것: 위에서 비치는 부드러운 햇빛 줄기(glowMat) — 빛 에너지만. 버섯·포자·공기는 스스로 빛나지 않는다.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';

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
const unitCap = new THREE.CapsuleGeometry(0.5, 1, 3, 10);   // 높이 2(−1..1), y 축
const dotGeo = new THREE.SphereGeometry(1, 8, 6);            // 알갱이(포자·공기·수증기) — 면을 줄여 빠르게

// =====================================================================================================
// 버섯: 둥근 갓(산호 → 복숭아, 아래는 연보라 주름) + 크림색 대. 로컬 단위 1 = 갓 반지름.
// 갓 아랫면 y = −0.03, 주름은 y −0.03 ~ −0.15, 대는 아래로 stem 만큼.
// set({pos, size(px, 갓 반지름), stem(갓 반지름 배수), tiltX, tiltZ, spin(도), alpha, wet(0..1 갓 표면 물기 — 살짝 밝게)})
// =====================================================================================================
const CAP_PROFILE = [[0.001, 0.56], [0.3, 0.53], [0.58, 0.44], [0.8, 0.3], [0.94, 0.15], [1.0, 0.04], [0.98, -0.02], [0.9, -0.035], [0.16, -0.035], [0.001, -0.035]].reverse()   // 아래 → 위 순서라야 바깥면이 앞면(뒤집히면 안쪽 면이 보여 어두워짐)
  .map(([x, y]) => new THREE.Vector2(x, y));
// 갓 윗면 높이(반지름 r) — 윤곽선을 그대로 보간한다(점박이를 겉면 위에 얹으려고)
const CAP_TOP = [[0, 0.56], [0.3, 0.53], [0.58, 0.44], [0.8, 0.3], [0.94, 0.15], [1.0, 0.04]];
function capTopY(r) { for (let k = 0; k + 1 < CAP_TOP.length; k++) { const [x0, y0] = CAP_TOP[k], [x1, y1] = CAP_TOP[k + 1]; if (r <= x1) return y0 + (y1 - y0) * (r - x0) / (x1 - x0); } return 0.04; }
const CAPG = colorize(new THREE.LatheGeometry(CAP_PROFILE, 40), (x, y) => y < -0.01 ? C(PAL.lilac) : grad([[0, PAL.peach], [0.45, PAL.capRim], [1, PAL.cap]], (y + 0.02) / 0.58));
const STEMG = colorize(new THREE.CylinderGeometry(0.15, 0.2, 1, 22, 4, false), (x, y) => grad([[0, PAL.stemLo], [1, PAL.cream]], y + 0.5));
const GILLG = colorize(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), (x, y) => grad([[0, PAL.gillLo], [1, PAL.lilac]], y + 0.5));
const SPOTG = new THREE.SphereGeometry(1, 12, 8);
const N_GILL = 40;
export function makeMushroom(parent) {
  const g = new THREE.Group(); parent.add(g);
  const capM = mat('#FFFFFF', {roughness: 0.62, vertexColors: true}), stemM = mat('#FFFFFF', {roughness: 0.75, vertexColors: true}), gillM = mat('#FFFFFF', {roughness: 0.7, vertexColors: true});
  const spotM = mat(PAL.cream, {roughness: 0.8});
  const cap = new THREE.Mesh(CAPG, capM); g.add(cap);
  const stem = new THREE.Mesh(STEMG, stemM); g.add(stem);
  const gills = [];
  for (let i = 0; i < N_GILL; i++) { const a = i / N_GILL * Math.PI * 2, long = i % 2 === 0, r0 = long ? 0.18 : 0.5, r1 = 0.92;
    const m = new THREE.Mesh(GILLG, gillM); m.position.set(Math.cos(a) * (r0 + r1) / 2, -0.095, Math.sin(a) * (r0 + r1) / 2);
    m.rotation.y = -a; m.scale.set(r1 - r0, 0.12, 0.014); g.add(m); gills.push(m); }
  const spots = [];
  [[0.0, 0.0, 0.07], [0.38, 1.2, 0.05], [0.42, 3.4, 0.055], [0.6, 2.2, 0.045], [0.62, 4.7, 0.05], [0.3, 5.6, 0.04], [0.7, 0.4, 0.04]].forEach(([r, a, s]) => {
    const y = capTopY(r); const m = new THREE.Mesh(SPOTG, spotM); m.position.set(Math.cos(a) * r, y + 0.01, Math.sin(a) * r); m.scale.set(s, s * 0.35, s); g.add(m); spots.push(m); });
  return {g, cap, stem, gills, set(st) {
    const al = st.alpha ?? 1; g.visible = al > 0.01; if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar((st.size ?? 200) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, (st.tiltZ ?? 0) * D2R);
    const h = st.stem ?? 1.2; stem.position.y = -0.035 - h / 2; stem.scale.set(st.stemW ?? 1, h, st.stemW ?? 1); stem.visible = h > 0.02;
    for (const m of [capM, stemM, gillM, spotM]) { m.opacity = al; m.transparent = al < 1; }
    capM.emissive.setScalar((st.wet ?? 0) * 0.06);
    spots.forEach(s => { s.visible = st.spots !== false; });
  }};
}
/** 버섯 둘레의 점: (u 각도, r 반지름 배수, y) 로컬 → 화면 px. */
export const mushPt = (mu, x, y, z = 0) => projectObj(mu.g, new THREE.Vector3(x, y, z));

/** 알갱이 무리(포자 · 찬 공기 · 수증기): n 개 공, set(list) — list[i] = {p:V, r(px), a} 또는 null. */
export function makeDots(parent, n, color, o = {}) {
  const m = o.flat ? flatMat(color, {opacity: o.opacity ?? 0.6}) : mat(color, {roughness: o.roughness ?? 0.6, opacity: o.opacity ?? 1});
  const ps = []; for (let i = 0; i < n; i++) { const s = new THREE.Mesh(dotGeo, m); s.visible = false; parent.add(s); ps.push(s); }
  return {ps, m, set(list, alpha = 1) {
    ps.forEach((p, i) => { const d = list[i]; p.visible = !!d && alpha > 0.01 && (d.r ?? 1) > 0.3; if (!p.visible) return;
      p.position.copy(d.p); const r = (d.r ?? 6) * U; p.scale.set(r * (d.sx ?? 1), r * (d.sy ?? 1), r); });
    m.opacity = (o.opacity ?? 1) * alpha; m.transparent = m.opacity < 1;
  }};
}

// ---- 공기 흐름 모형(설명 모형 — 실제 흐름의 길은 연구에서 따로 확인하지 않았다) -------------------------------
// 갓 밑에서 바깥으로 퍼져 나간 흐름이 둘레에서 위로 돌아 오른다. u 0..1, side ±1, f = {cx, capY(갓 아랫면 px), R(갓 반지름 px), groundY, H(오르는 높이 px)}
export function flowPt(u, side, f, z = 0) {
  const {cx, capY, R, groundY, H} = f, mid = (capY + groundY) / 2;
  let x, y;
  if (u < 0.3) { const q = u / 0.3; x = cx + side * lerp(0.15, 1.05, q) * R; y = lerp(capY + (groundY - capY) * 0.35, mid + (groundY - capY) * 0.2, q); }
  else if (u < 0.5) { const q = (u - 0.3) / 0.2; x = cx + side * lerp(1.05, 1.55, q) * R; y = lerp(mid + (groundY - capY) * 0.2, groundY - 18, Math.sin(q * Math.PI / 2)); }
  else { const q = (u - 0.5) / 0.5, e = 1 - (1 - q) * (1 - q); x = cx + side * (1.55 * R + 0.35 * R * Math.sin(q * Math.PI)); y = groundY - 18 - H * e; }
  return [x, y, z];
}

/** 바람개비: 막대 + 날개 넷(파스텔). set({pos, size, spin(도), alpha}) */
export function makePinwheel(parent) {
  const g = new THREE.Group(); parent.add(g);
  const stick = new THREE.Mesh(unitCyl, mat(PAL.cream, {roughness: 0.8})); stick.scale.set(0.06, 2.2, 0.06); stick.position.y = -1.1; g.add(stick);
  const head = new THREE.Group(); g.add(head);
  const triG = new THREE.BufferGeometry(); triG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.9, 0.15, 0, 0.55, 0.75, 0.08]), 3)); triG.computeVertexNormals();
  [PAL.cap, PAL.mint, PAL.sky, PAL.gold].forEach((c, i) => { const m = new THREE.Mesh(triG, mat(c, {roughness: 0.7, side: THREE.DoubleSide})); m.rotation.z = i * Math.PI / 2; head.add(m); });
  const pin = new THREE.Mesh(unitSph, mat(PAL.peach, {roughness: 0.6})); pin.scale.setScalar(0.14); head.add(pin);
  return {g, set(st) { const al = st.alpha ?? 1; g.visible = al > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 60) * U);
    g.rotation.set(0, (st.yaw ?? 20) * D2R, 0); head.rotation.z = (st.spin ?? 0) * D2R; }};
}

// =====================================================================================================
// 배경(env): 위에서 비치는 부드러운 햇빛 줄기(glowMat, 약하게) + 흐린 빛망울 + 천천히 떠다니는 작은 먼지
// =====================================================================================================
const ENV = group('env');
const RAYS = [];
{ const geo = new THREE.CylinderGeometry(0.4, 1.5, 1, 14, 1, true);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, glowMat(i % 2 ? PAL.mint : PAL.sun, 0.16 + 0.05 * rnd(i), {opacity: 0.08})); ENV.add(m); RAYS.push(m); } }
const BOKEH = [];
{ const ms = [flatMat(PAL.mint, {opacity: 0.09}), flatMat(PAL.pink, {opacity: 0.08}), flatMat(PAL.gold, {opacity: 0.08})];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(unitSph, ms[i % 3]); ENV.add(m); BOKEH.push(m); } }
const MOTES = [];
{ const ms = [flatMat(PAL.cream, {opacity: 0.45}), flatMat(PAL.mint, {opacity: 0.35})];
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(dotGeo, ms[i % 2]); ENV.add(m); MOTES.push(m); } }
export function setEnv(t, o = {}) {
  RAYS.forEach((m, i) => { const x = 220 + i * 320 + Math.sin(t * 0.25 + i) * 30;
    m.position.copy(V(x, 700, -500 - i * 80)); m.scale.set((40 + 30 * rnd(i + 1)) * U, 2600 * U, (40 + 30 * rnd(i + 1)) * U); m.rotation.set(0, 0, (14 - 3 * Math.sin(t * 0.2 + i)) * D2R);
    m.material.opacity = (o.rays ?? 1) * (0.03 + 0.015 * Math.sin(t * 0.6 + i * 2)); });
  BOKEH.forEach((m, i) => { m.position.copy(V(rnd(i + 70) * 1080 + Math.sin(t * 0.15 + i) * 40, 450 + rnd(i + 80) * 850 + Math.cos(t * 0.12 + i) * 30, -700 - rnd(i + 90) * 300));
    m.scale.setScalar((60 + 90 * rnd(i + 60)) * U); });
  MOTES.forEach((m, i) => { const y = 1300 - ((rnd(i) * 900 + t * (6 + rnd(i + 2) * 8)) % 900);
    m.position.copy(V(rnd(i + 20) * 1180 - 50 + Math.sin(t * 0.4 + i) * 25, y, -450 + rnd(i + 30) * 600)); m.scale.setScalar((3 + rnd(i + 40) * 4) * U * (o.motes ?? 1)); });
}

// =====================================================================================================
// 장면별 묶음
// =====================================================================================================
// 숲 바닥(이끼 낀 둥근 땅) — 여러 장면이 함께 쓴다
const GROUND = group('ground');
export const ground = (() => {
  const geo = colorize(new THREE.CylinderGeometry(1, 1, 1, 48, 1, false), (x, y, z) => grad([[0, PAL.moss], [0.6, PAL.mossHi], [1, PAL.mint]], 1 - Math.hypot(x, z)));
  const m = new THREE.Mesh(geo, mat('#FFFFFF', {roughness: 0.95, vertexColors: true})); GROUND.add(m);
  const tufts = []; const tg = new THREE.ConeGeometry(1, 3, 6);
  for (let i = 0; i < 16; i++) { const tm = new THREE.Mesh(tg, mat(i % 2 ? PAL.mossHi : PAL.mint, {roughness: 0.9})); GROUND.add(tm); tufts.push(tm); }
  const leaves = []; const lg = new THREE.SphereGeometry(1, 10, 6);
  for (let i = 0; i < 6; i++) { const lm = new THREE.Mesh(lg, mat([PAL.leaf, PAL.peach, PAL.gold][i % 3], {roughness: 0.85})); GROUND.add(lm); leaves.push(lm); }
  return {m, set(st) {   // st: {y(px 땅 높이), cx, w(px 반지름), alpha, z}
    const y = st.y ?? 1180, cx = st.cx ?? 540, w = st.w ?? 700, z = st.z ?? -40;
    m.position.copy(V(cx, y + 18, z)); m.scale.set(w * U, 36 * U, w * 0.55 * U);
    tufts.forEach((tm, i) => { const a = rnd(i + 3) * Math.PI * 2, r = (0.45 + 0.5 * rnd(i + 5)) * w; tm.position.copy(V(cx + Math.cos(a) * r, y - 12, z + Math.sin(a) * r * 0.5)); tm.scale.setScalar((5 + 5 * rnd(i + 7)) * U); tm.rotation.z = (rnd(i) - 0.5) * 0.5; });
    leaves.forEach((lm, i) => { const a = rnd(i + 11) * Math.PI * 2, r = (0.35 + 0.55 * rnd(i + 13)) * w; lm.position.copy(V(cx + Math.cos(a) * r, y - 1, z + Math.sin(a) * r * 0.5)); lm.scale.set(26 * U, 4 * U, 14 * U); lm.rotation.y = a; });
    m.material.opacity = st.alpha ?? 1; m.material.transparent = (st.alpha ?? 1) < 1; }};
})();
// 쓰러진 나무(gap): 둥근 통나무
export const log = (() => {
  const geo = colorize(new THREE.CylinderGeometry(1, 1, 1, 28, 1, false), (x, y, z) => grad([[0, PAL.bark], [1, PAL.barkHi]], (z + 1) / 2));
  const m = new THREE.Mesh(geo, mat('#FFFFFF', {roughness: 0.9, vertexColors: true})); m.rotation.z = Math.PI / 2; GROUND.add(m);
  const endG = colorize(new THREE.CircleGeometry(1, 28), (x, y) => grad([[0, PAL.gold], [0.7, PAL.peach], [1, PAL.bark]], Math.hypot(x, y)));
  const end = new THREE.Mesh(endG, mat('#FFFFFF', {roughness: 0.85, vertexColors: true, side: THREE.DoubleSide})); GROUND.add(end);
  return {m, end, set(st) { const vis = (st.alpha ?? 1) > 0.01; m.visible = end.visible = vis; if (!vis) return;
    m.position.copy(st.pos); m.scale.set((st.r ?? 120) * U, (st.len ?? 900) * U, (st.r ?? 120) * U);
    end.position.copy(st.pos).add(new THREE.Vector3((st.len ?? 900) * U / 2 + 0.001, 0, 0)); end.rotation.set(0, Math.PI / 2, 0); end.scale.setScalar((st.r ?? 120) * U); }};
})();

// 주인공 버섯 + 포자 · 찬 공기 · 수증기(hook · essence · gap · cool · flow · close)
const HERO = group('hero');
export const hero = {mu: makeMushroom(HERO), spores: makeDots(HERO, 170, PAL.spore, {roughness: 0.6}), air: makeDots(HERO, 110, PAL.air, {flat: true, opacity: 0.42}),
  vapor: makeDots(HERO, 60, PAL.vapor, {flat: true, opacity: 0.7}), pin: makePinwheel(HERO)};
// 온도계(cool): 유리관 + 구 + 하늘색 기둥
export const thermo = (() => {
  const g = new THREE.Group(); HERO.add(g);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3, 18, 1, true), mat('#FFFFFF', {roughness: 0.5, opacity: 0.35, side: THREE.DoubleSide})); g.add(glass);
  const bulb = new THREE.Mesh(unitSph, mat(PAL.sky, {roughness: 0.5})); bulb.position.y = -1.6; bulb.scale.setScalar(0.62); g.add(bulb);
  const fill = new THREE.Mesh(unitCyl, mat(PAL.sky, {roughness: 0.55})); g.add(fill);
  const cap = new THREE.Mesh(unitSph, mat(PAL.cream, {roughness: 0.7})); cap.position.y = 1.55; cap.scale.set(0.24, 0.12, 0.24); g.add(cap);
  return {g, set(st) { const al = st.alpha ?? 1; g.visible = al > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 60) * U);
    const lv = st.level ?? 0.6, top = -1.5 + 2.8 * lv; fill.position.y = (-1.5 + top) / 2; fill.scale.set(0.18, Math.max(0.01, top + 1.5), 0.18);
    fill.material.color.copy(C(PAL.peach).lerp(C(PAL.sky), st.cool ?? 1)); bulb.material.color.copy(fill.material.color); }};
})();

// 주름 속 확대(gill): 마주 보는 주름 두 장 + 주름 면의 포자들(작은 자루 위) + 주인공 포자와 두 물방울
const GILL = group('gill');
export const gillZoom = (() => {
  const g = new THREE.Group(); GILL.add(g);
  const plateG = colorize(new THREE.BoxGeometry(1, 1, 1, 1, 6, 1), (x, y) => grad([[0, PAL.gillLo], [1, PAL.lilac]], y + 0.5));
  const plateM = mat('#FFFFFF', {roughness: 0.75, vertexColors: true});
  const L = new THREE.Mesh(plateG, plateM), R = new THREE.Mesh(plateG, plateM); g.add(L); g.add(R);
  L.position.set(-1.6, 0, 0); R.position.set(1.6, 0, 0); L.scale.set(0.5, 6.4, 2.6); R.scale.set(0.5, 6.4, 2.6);
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(PAL.cap, {roughness: 0.7})); capTop.position.set(0, 3.45, 0); capTop.scale.set(4.4, 0.5, 2.8); g.add(capTop);
  const sporeG = new THREE.SphereGeometry(1, 14, 10), stalkG = new THREE.ConeGeometry(1, 1, 8);
  const sporeM = mat(PAL.spore, {roughness: 0.55}), stalkM = mat(PAL.lilac, {roughness: 0.7});
  const crowd = [];
  for (let side of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
    const y = 2.5 - i * 0.62 + (j ? 0.3 : 0), z = j ? 0.55 : -0.55; if (side === -1 && i === 3 && j === 0) continue;   // 주인공 자리
    const st = new THREE.Mesh(stalkG, stalkM), sp = new THREE.Mesh(sporeG, sporeM);
    st.rotation.z = side * Math.PI / 2; st.scale.set(0.06, 0.22, 0.06); st.position.set(side * (1.6 - 0.25 - 0.11), y, z);
    sp.scale.set(0.2, 0.13, 0.13); sp.position.set(side * (1.6 - 0.25 - 0.22 - 0.18), y + 0.05, z);
    g.add(st); g.add(sp); crowd.push({sp, st, side, y, z});
  }
  // 주인공 포자: 왼쪽 주름 y = 2.5 - 3·0.62
  const HY = 2.5 - 3 * 0.62, HX0 = -1.6 + 0.25 + 0.22 + 0.18;
  const hst = new THREE.Mesh(stalkG, stalkM); hst.rotation.z = -Math.PI / 2; hst.scale.set(0.06, 0.22, 0.06); hst.position.set(-1.6 + 0.25 + 0.11, HY, -0.55); g.add(hst);
  const hsp = new THREE.Mesh(sporeG, mat(PAL.sporeHi, {roughness: 0.5})); hsp.scale.set(0.24, 0.15, 0.15); g.add(hsp);
  const waterM = mat(PAL.drop, {roughness: 0.5, opacity: 0.85});
  const buller = new THREE.Mesh(sporeG, waterM); g.add(buller);   // 밑동 물방울(불러 물방울)
  const film = new THREE.Mesh(sporeG, waterM); g.add(film);       // 포자 옆면에 퍼진 물
  const merged = new THREE.Mesh(sporeG, waterM); g.add(merged);
  return {g, crowd, hsp, buller, film, merged, HY, HX0, set(st) {
    g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, 0);
    // st.drop 0..1 밑동 물방울 커짐, st.merge 0..1 합쳐짐, st.fly 0..1 튀어 나감(0.1 mm), st.fall 0..1 아래로 떨어짐
    const drop = st.drop ?? 0, mg = st.merge ?? 0, fly = st.fly ?? 0, fall = st.fall ?? 0;
    const x = HX0 + 0.75 * fly, y = HY - fall * 4.8 + 0.25 * fly * (1 - fall), z = -0.55;
    hsp.position.set(x, y, z);
    buller.visible = drop > 0.02 && mg < 0.98; buller.position.set(x - 0.21, y - 0.02, z); buller.scale.setScalar(0.085 * drop * (1 - mg));
    film.visible = drop > 0.02 && mg < 0.98; film.position.set(x - 0.05, y + 0.12, z + 0.02); film.scale.set(0.15 * Math.min(1, drop * 1.5), 0.035, 0.11);
    merged.visible = mg > 0.02 && fly < 0.6; merged.position.set(x - 0.02, y + 0.06, z); merged.scale.set(0.1 * Math.sin(Math.PI * mg) + 0.08 * mg, 0.07, 0.1);
    // 둘레 포자: 이미 떨어진 것(cr.fallen) 이 아래로 지나간다
    crowd.forEach((c, i) => { const ph = st.rain ? (((st.t ?? 0) * 0.25 + rnd(i)) % 1) : -1; c.sp.position.y = c.y + 0.05 - (ph > 0 && rnd(i + 3) < 0.25 ? ph * 6 : 0); c.sp.position.x = c.side * (ph > 0 && rnd(i + 3) < 0.25 ? 0.4 : (1.6 - 0.25 - 0.22 - 0.18)); });
  }};
})();

// 처음(origin): 불러의 책(1909) + 돋보기 / 2013 실험: 버섯 + 바람개비(멈춤)
const ORIGIN = group('origin');
export const book = (() => {
  const g = new THREE.Group(); ORIGIN.add(g);
  const vols = [];
  for (let i = 0; i < 4; i++) {
    const v = new THREE.Group(); g.add(v);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, 0.32), mat([PAL.lilac, PAL.cap, PAL.mint, PAL.sky][i], {roughness: 0.7})); v.add(cover);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.32, 0.3), mat(PAL.cream, {roughness: 0.85})); pages.position.x = 0.04; v.add(pages);
    v.position.set(-1.2 + i * 0.8, 0, 0); v.rotation.y = -0.15; vols.push(v);
  }
  const lens = new THREE.Group(); g.add(lens);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 10, 36), mat(PAL.gold, {roughness: 0.5})); lens.add(ringM);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), mat('#FFFFFF', {roughness: 0.5, opacity: 0.25, side: THREE.DoubleSide})); lens.add(glass);
  const handle = new THREE.Mesh(unitCyl, mat(PAL.bark, {roughness: 0.7})); handle.scale.set(0.12, 0.9, 0.12); handle.position.set(0.62, -0.95, 0); handle.rotation.z = 0.6; lens.add(handle);
  return {g, vols, lens, set(st) { const al = st.alpha ?? 1; g.visible = al > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 120) * U);
    g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, 0); vols.forEach((v, i) => { v.visible = i < (st.n ?? 4); });
    lens.position.set(st.lx ?? 0.3, st.ly ?? 0.2, 0.6); lens.visible = (st.lens ?? 1) > 0.02; }};
})();
export const originMu = makeMushroom(ORIGIN);
export const originPin = makePinwheel(ORIGIN);
export const originAir = makeDots(ORIGIN, 70, PAL.air, {flat: true, opacity: 0.42});
export const originSpores = makeDots(ORIGIN, 80, PAL.spore, {roughness: 0.6});

// 여럿(extra): 버섯 다섯 + 물방울(물을 품은 버섯) + 포자 기둥
const EXTRA = group('extra');
export const extra = {mus: [0, 1, 2, 3, 4].map(() => makeMushroom(EXTRA)), spores: makeDots(EXTRA, 160, PAL.spore, {roughness: 0.6}), air: makeDots(EXTRA, 90, PAL.air, {flat: true, opacity: 0.4}),
  drops: makeDots(EXTRA, 24, PAL.drop, {roughness: 0.5, opacity: 0.85})};

// 오해(myth): 왼쪽 버섯(포자가 그냥 떨어짐) · 오른쪽 버섯(스스로 띄움) + 높은 곳의 바깥바람 줄기
const MYTH = group('myth');
export const myth = (() => {
  const a = makeMushroom(MYTH), b = makeMushroom(MYTH);
  const sporesA = makeDots(MYTH, 60, PAL.spore, {roughness: 0.6}), sporesB = makeDots(MYTH, 120, PAL.spore, {roughness: 0.6}), air = makeDots(MYTH, 60, PAL.air, {flat: true, opacity: 0.4});
  const streaks = []; const sm = flatMat('#FFFFFF', {opacity: 0.35});
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(unitCap, sm); m.rotation.z = Math.PI / 2; MYTH.add(m); streaks.push(m); }
  return {a, b, sporesA, sporesB, air, streaks, sm};
})();
export {clamp, lerp, smooth};
