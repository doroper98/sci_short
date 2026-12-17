// 112 레인센서 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 차 앞모습(몸통 · 앞유리 · 와이퍼 둘 · 룸미러 · 레인센서 상자 · 와이퍼 모터) · 유리 단면(두꺼운 민트빛 유리판 · 센서 상자 ·
// 발광 다이오드 · 광 다이오드 · 적외선 빛줄기 · 빗방울) · 수영장 물속(수면 · 바닥 · 공 · 눈) · 카메라 모듈은 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·각도 호·신호 막대·자막만 2D(scenes.mjs).
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점을 그 화면
// 자리에 붙인 채 카메라를 조금 돌린다(110 해파리와 같은 방식). 3D 물체의 화면 자리는 project() 로 받는다.
// 색(2026-12-16 사용자 "몽글몽글하게 예쁜 영상"): 복숭아색 둥근 차, 민트빛 유리, 라벤더 센서, 하늘색 물방울.
// 빛나는 것: 적외선 빛줄기와 발광 다이오드(glowMat) — 빛 에너지. 적외선은 눈에 보이지 않는다 — 분홍 색은 그림용이다
// (scenes 에 '적외선은 실제로 보이지 않음' 쪽지).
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
const BOX = new THREE.BoxGeometry(1, 1, 1);
const unitCap = new THREE.CapsuleGeometry(0.5, 1, 4, 12);
const softBox = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), p = g.attributes.position, v = new THREE.Vector3();   // 모서리가 둥근 상자(몽글몽글)
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = v.clone().multiplyScalar(2), s = 0.32;
    const c = new THREE.Vector3(clamp(q.x, -1 + s, 1 - s), clamp(q.y, -1 + s, 1 - s), clamp(q.z, -1 + s, 1 - s)); const d = q.clone().sub(c); if (d.length() > 0) d.setLength(s);
    v.copy(c.add(d)).multiplyScalar(0.5); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
const put = (parent, geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.copy(V(x, y, z)); o.scale.set(sx * U, sy * U, sz * U); parent.add(o); return o; };

/** 빛줄기 한 토막(glowMat 막대). set(a, b, q 0..1 그려진 만큼, alpha) */
function beamRod(parent, color = PAL.ir, w = 14) {
  const m = new THREE.Mesh(unitCyl, glowMat(color, 1.4, {opacity: 0.95})); parent.add(m);
  const halo = new THREE.Mesh(unitCyl, glowMat(color, 0.5, {opacity: 0.25})); parent.add(halo);
  return {m, set(a, b, q = 1, al = 1) { const on = q > 0.005 && al > 0.01; m.visible = halo.visible = on; if (!on) return;
    const e = a.clone().lerp(b, q); placeRod(m, a, e, w * U); placeRod(halo, a, e, w * 2.6 * U);
    m.material.opacity = 0.95 * al; halo.material.opacity = 0.25 * al; }};
}

// =====================================================================================================
// 배경(env): 비 줄기 + 흐린 파스텔 동그라미 + 아주 옅은 빛줄기
// =====================================================================================================
const ENV = group('env');
const RAIN = [], BOKEH = [];
{ const rm = flatMat(PAL.sky, {opacity: 0.35}); for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(unitCap, rm); ENV.add(m); RAIN.push(m); }
  const ms = [flatMat(PAL.lilac, {opacity: 0.10}), flatMat(PAL.pink, {opacity: 0.08}), flatMat(PAL.mint, {opacity: 0.08})];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(unitSph, ms[i % 3]); ENV.add(m); BOKEH.push(m); } }
export function setEnv(t, o = {}) {
  const r = o.rain ?? 1;
  RAIN.forEach((m, i) => { const y = 380 + ((rnd(i) * 1000 + t * (520 + rnd(i + 2) * 200)) % 1000); m.visible = r > 0.01 && i < 46 * r;
    m.position.copy(V(rnd(i + 20) * 1180 - 50, y, -300 + rnd(i + 30) * 500)); m.scale.set(4 * U, 18 * U, 4 * U); m.rotation.z = 8 * D2R; });
  BOKEH.forEach((m, i) => { m.position.copy(V(rnd(i + 70) * 1080 + Math.sin(t * 0.15 + i) * 40, 450 + rnd(i + 80) * 850 + Math.cos(t * 0.12 + i) * 30, -700 - rnd(i + 90) * 300));
    m.scale.setScalar((60 + 90 * rnd(i + 60)) * U); });
}

// =====================================================================================================
// 차 앞모습(car): 둥근 복숭아색 차 + 앞유리 + 와이퍼 둘 + 룸미러 + 레인센서 상자 + 와이퍼 모터 + 앞유리의 빗방울
// 앞유리 평면: 아래 가장자리 y 950(z 60) → 위 가장자리 y 690(z −40), 뒤로 눕는다.
// =====================================================================================================
export const GLASS = {y0: 690, y1: 950, x0: 250, x1: 830, z: y => 60 - (950 - y) * (100 / 260)};
const CAR = group('car');
export const car = (() => {
  const body = mat(PAL.car, {roughness: 0.6}), bodyD = mat(PAL.carDark, {roughness: 0.65}), rub = mat(PAL.rubber, {roughness: 0.85}), cream = mat(PAL.cream, {roughness: 0.55});
  put(CAR, softBox, body, 540, 1060, 0, 920, 230, 520);          // 몸통 아래
  put(CAR, softBox, body, 540, 960, -60, 820, 60, 420);           // 앞유리 아래 덮개
  put(CAR, softBox, body, 540, 650, -120, 640, 70, 380);          // 지붕
  [250, 830].forEach(x => { const p = new THREE.Mesh(unitCyl, body); placeRod(p, V(x + (x < 540 ? -20 : 20), 960, 40), V(x + (x < 540 ? 40 : -40), 660, -90), 44 * U); CAR.add(p); });   // 앞기둥
  [280, 800].forEach(x => put(CAR, unitSph, cream, x, 1060, 270, 150, 90, 40));   // 전조등
  put(CAR, softBox, bodyD, 540, 1130, 260, 360, 70, 30);                            // 그릴
  [220, 860].forEach(x => { const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.42, 12, 24), rub); w.position.copy(V(x, 1190, 150)); w.rotation.y = Math.PI / 2; w.scale.setScalar(78 * U); CAR.add(w); });
  // 앞유리(민트빛 투명)
  const gl = new THREE.Mesh(BOX, mat(PAL.glass, {roughness: 0.5, opacity: 0.32})); CAR.add(gl);
  { const a = V(540, GLASS.y1, GLASS.z(GLASS.y1)), b = V(540, GLASS.y0, GLASS.z(GLASS.y0)); gl.position.lerpVectors(a, b, 0.5); gl.scale.set(600 * U, a.distanceTo(b), 6 * U); gl.lookAt(gl.position.clone().add(new THREE.Vector3(0, (100 / 260), 1).normalize())); gl.rotateX(0); }
  // 룸미러 · 레인센서 상자(유리 바로 뒤)
  const mirror = put(CAR, softBox, rub, 540, 770, GLASS.z(770) - 40, 150, 46, 30);
  const sensorM = mat(PAL.sensor, {roughness: 0.55}); const sensor = put(CAR, softBox, sensorM, 540, 722, GLASS.z(722) - 18, 110, 56, 30);
  const led = new THREE.Mesh(unitSph, glowMat(PAL.ir, 1.2, {opacity: 0.9})); led.position.copy(V(540, 722, GLASS.z(722) - 1)); led.scale.setScalar(18 * U); CAR.add(led);
  // 와이퍼(축 + 팔), 모터
  const arms = [380, 660].map(x => { const a = new THREE.Mesh(unitCap, rub); CAR.add(a); const hub = put(CAR, unitSph, rub, x, 945, GLASS.z(945) + 12, 30, 30, 30); return {a, x, hub}; });
  const motor = new THREE.Group(); CAR.add(motor);
  put(motor, unitCyl, mat(PAL.metal, {roughness: 0.6}), 540, 1010, 300, 120, 70, 70).rotation.z = Math.PI / 2;
  put(motor, softBox, mat(PAL.lilac, {roughness: 0.6}), 470, 1010, 300, 60, 80, 80);
  // 앞유리 빗방울
  const dm = mat(PAL.water, {roughness: 0.5, opacity: 0.8});
  const drops = []; for (let i = 0; i < 48; i++) { const x = GLASS.x0 + 30 + rnd(i * 3 + 1) * (GLASS.x1 - GLASS.x0 - 60), y = GLASS.y0 + 30 + rnd(i * 3 + 2) * (GLASS.y1 - GLASS.y0 - 60);
    const m = new THREE.Mesh(unitSph, dm); m.position.copy(V(x, y, GLASS.z(y) + 6)); CAR.add(m); drops.push({m, x, y, r: 9 + rnd(i + 7) * 9}); }
  return {arms, drops, sensor, sensorM, led, motor, mirror, set(st) {
    // st: {wipe(도, 0 = 누운 자리), drops(0..1 보일 비율), clearBy(와이퍼가 쓸고 간 각 — 그 아래 빗방울은 사라짐), led(0..1), motor(0/1)}
    const ang = st.wipe ?? 0;
    arms.forEach(({a, x}) => { const th = (180 - ang) * D2R, L = 250, px = x + Math.cos(th) * L, py = 945 - Math.sin(th) * L;
      placeRod(a, V(x, 945, GLASS.z(945) + 12), V(px, py, GLASS.z(py) + 12), 22 * U); a.scale.y = L / 2 * U; });
    const n = st.drops ?? 0;
    drops.forEach((d, i) => { const k = rnd(i + 99); let on = k < n;
      if (on && st.swept != null) { const ax = d.x < 520 ? 380 : 660, th = Math.atan2(945 - d.y, ax - d.x) / D2R; if (180 - th < st.swept && Math.hypot(d.x - ax, d.y - 945) < 265) on = st.regrow != null && k < st.regrow; }
      d.m.visible = on; d.m.scale.set(d.r * U, d.r * 0.85 * U, d.r * 0.45 * U); });
    led.visible = (st.led ?? 0) > 0.02; led.material.opacity = 0.9 * (st.led ?? 0);
    motor.visible = !!st.motor; }};
})();

// =====================================================================================================
// 유리 단면(section): 민트빛 유리판(위 y 690, 아래 y 830) + 아래 센서 상자 + 발광 다이오드(330, 900) + 광 다이오드(750, 900)
// 빛줄기: LED → 유리 바깥 면 H(540, 690) 를 45도로 → 광 다이오드. 빗방울이 H 에 앉으면 일부가 빗방울 속으로(굴절각 약 53도).
// =====================================================================================================
export const SEC = {top: 690, bot: 830, led: [330, 900], pd: [750, 900], hit: [540, 690]};
const SECTION = group('section');
export const section = (() => {
  const glassM = mat(PAL.glass, {roughness: 0.5, opacity: 0.34});
  const glass = put(SECTION, softBox, glassM, 540, (SEC.top + SEC.bot) / 2, 0, 900, SEC.bot - SEC.top, 360);
  const boxM = mat(PAL.sensor, {roughness: 0.6, opacity: 0.55});
  const box = put(SECTION, softBox, boxM, 540, 920, 0, 580, 130, 260);
  const ledBody = put(SECTION, unitSph, mat(PAL.cream, {roughness: 0.5}), SEC.led[0], SEC.led[1] + 16, 0, 56, 40, 56);
  const ledGlow = new THREE.Mesh(unitSph, glowMat(PAL.ir, 1.3, {opacity: 0.95})); ledGlow.position.copy(V(SEC.led[0], SEC.led[1], 0)); ledGlow.scale.setScalar(30 * U); SECTION.add(ledGlow);
  const pdM = mat(PAL.mint, {roughness: 0.55}); const pd = put(SECTION, softBox, pdM, SEC.pd[0], SEC.pd[1] + 6, 0, 70, 40, 70);
  const dropM = mat(PAL.water, {roughness: 0.5, opacity: 0.7});
  const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), dropM); SECTION.add(drop);
  const extra = [0, 1, 2].map(() => { const m = new THREE.Mesh(drop.geometry, dropM); SECTION.add(m); return m; });
  const inB = beamRod(SECTION), outB = beamRod(SECTION), escB = beamRod(SECTION, PAL.irHi, 12);
  const H = V(...SEC.hit, 0), L = V(...SEC.led, 0), Pd = V(...SEC.pd, 0);
  const escDir = new THREE.Vector3(Math.sin(53 * D2R), Math.cos(53 * D2R), 0);
  return {glass, box, pd, pdM, drop, extra, ledGlow, set(st) {
    // st: {beam(0..2: 0~1 들어감, 1~2 되튐), refl(되튀는 빛의 세기 0..1), esc(빠져나가는 빛 0..1), drop(0..1 빗방울 크기), extra(0..3), led(0..1), pdLit(0..1)}
    const b = st.beam ?? 2, la = st.led ?? 1;
    ledGlow.visible = la > 0.02; ledGlow.material.opacity = 0.95 * la;
    inB.set(L, H, clamp(b), la);
    outB.set(H, Pd, clamp(b - 1), la * (st.refl ?? 1));
    escB.set(H, H.clone().addScaledVector(escDir, 1.6), clamp((b - 1) * 1.4) * (st.esc ?? 0), la * (st.esc ?? 0));
    const dq = st.drop ?? 0; drop.visible = dq > 0.01; drop.position.copy(H); drop.scale.set(130 * dq * U, 95 * dq * U, 130 * dq * U);
    extra.forEach((m, i) => { const q = clamp((st.extra ?? 0) - i); m.visible = q > 0.01; m.position.copy(V([250, 790, 380][i], SEC.top, [-40, 30, 120][i])); m.scale.set(90 * q * U, 66 * q * U, 90 * q * U); });
    pdM.emissive?.setScalar?.(0); pdM.color.set(PAL.mint).lerp(new THREE.Color(PAL.irHi), 0.6 * (st.pdLit ?? 0)); }};
})();

// =====================================================================================================
// 물속(pool): 물 덩어리 + 수면(위 y 640) + 바닥 타일 + 분홍 공 + 수면에 비친 공 + 눈(eye) + 빛줄기 둘(보이는 빛)
// =====================================================================================================
export const POOL = {surf: 640, floor: 1250, eye: [240, 1002], hit: [720, 640], ball: [920, 790]};   // 입사각·반사각 약 53도(물→공기 임계각 약 49도보다 큼)
const POOLG = group('pool');
export const pool = (() => {
  put(POOLG, BOX, mat(PAL.sky, {roughness: 0.9, opacity: 0.16}), 540, (POOL.surf + POOL.floor) / 2, -100, 1100, POOL.floor - POOL.surf, 500);
  const surf = put(POOLG, BOX, mat('#FFFFFF', {roughness: 0.5, opacity: 0.4}), 540, POOL.surf, -100, 1100, 6, 500);
  const tileA = mat(PAL.mint, {roughness: 0.8}), tileB = mat(PAL.sky, {roughness: 0.8});
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) put(POOLG, BOX, (i + j) % 2 ? tileA : tileB, 70 + i * 135, POOL.floor, -260 + j * 160, 132, 14, 156);
  const ball = put(POOLG, unitSph, mat(PAL.pink, {roughness: 0.55}), POOL.ball[0], POOL.ball[1], 0, 100, 100, 100);
  const ghostM = mat(PAL.pink, {roughness: 0.6, opacity: 0.5}); const ghost = put(POOLG, unitSph, ghostM, POOL.ball[0], POOL.surf * 2 - POOL.ball[1] - 20, 0, 100, 100, 100);
  const eye = put(POOLG, unitSph, mat('#FFFFFF', {roughness: 0.5}), POOL.eye[0], POOL.eye[1], 0, 90, 90, 90);
  const iris = put(POOLG, unitSph, mat('#5A4E8A', {roughness: 0.5}), POOL.eye[0] + 24, POOL.eye[1] - 20, 30, 40, 40, 30);
  const bA = beamRod(POOLG, PAL.cream, 10), bB = beamRod(POOLG, PAL.cream, 10);
  return {ghost, ghostM, set(st) { const q = st.beam ?? 2;
    bA.set(V(...POOL.ball, 0), V(...POOL.hit, 0), clamp(q), 1); bB.set(V(...POOL.hit, 0), V(...POOL.eye, 0), clamp(q - 1), 1);
    ghost.visible = (st.ghost ?? 0) > 0.01; ghostM.opacity = 0.5 * (st.ghost ?? 0); }};
})();

// =====================================================================================================
// 오해(myth): 왼쪽 레인센서 상자(광 다이오드 하나) · 오른쪽 카메라 모듈(렌즈)
// =====================================================================================================
const MYTHG = group('myth');
export const myth = (() => {
  put(MYTHG, softBox, mat(PAL.sensor, {roughness: 0.55}), 300, 860, 0, 260, 150, 160);
  put(MYTHG, unitSph, mat(PAL.mint, {roughness: 0.5}), 340, 860, 80, 60, 60, 40);
  const ledGlow = new THREE.Mesh(unitSph, glowMat(PAL.ir, 1.2, {opacity: 0.9})); ledGlow.position.copy(V(250, 860, 80)); ledGlow.scale.setScalar(28 * U); MYTHG.add(ledGlow);
  const cam = new THREE.Group(); MYTHG.add(cam);
  put(cam, softBox, mat(PAL.metal, {roughness: 0.55}), 780, 860, 0, 240, 170, 160);
  const lens = put(cam, unitCyl, mat(PAL.rubber, {roughness: 0.5}), 780, 860, 90, 110, 60, 110); lens.rotation.x = Math.PI / 2;
  const glassL = put(cam, unitSph, mat(PAL.sky, {roughness: 0.5, opacity: 0.8}), 780, 860, 120, 80, 80, 30);
  return {cam, set(st) { cam.visible = (st.cam ?? 1) > 0.01; cam.scale.setScalar(1); }};
})();
export {clamp, lerp, smooth};
