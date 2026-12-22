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
import {ensureGain} from '../../pipeline/render/index.mjs';
import {PAL} from './kit.mjs';
import * as O from './optics.mjs';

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
export const RECT = [0, 412, 1080, 1068];   // 머리글 띠(258~412) 아래부터 — 머리글을 3D 가 덮지 않게
const FEATHER = [110, 150];   // 띠의 위·아래 끝에서 3D 층을 바탕으로 서서히 녹인다(px) — 111 눈송이와 같은 방식(곧은 선으로 잘려 보이지 않게)
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. 위·아래 끝 FEATHER px 은 그리기 전 화면과 섞어 경계를 지운다(빛 지도도 같이). */
export function draw(stage, o = {}) {
  const rect = o.rect ?? RECT, [rx, ry, rw, rh] = rect, ctx = stage.ctx, [ft, fb] = FEATHER;
  const g = ensureGain(stage), gs = g.scale;
  const strips = [[ry, ft, 1], [ry + rh - fb, fb, -1]].map(([y, h, dir]) => ({y, h, dir, img: ctx.getImageData(rx, y, rw, h),
    gy: Math.floor(y * gs), gimg: g.ctx.getImageData(Math.floor(rx * gs), Math.floor(y * gs), Math.ceil(rw * gs), Math.ceil(h * gs))}));
  const r = drawThree(stage, scene, cam, {...o, rect});
  for (const S of strips) {
    const now = ctx.getImageData(rx, S.y, rw, S.h), a = S.img.data, b = now.data;
    for (let y = 0; y < S.h; y++) { const q = S.dir > 0 ? y / S.h : 1 - y / S.h, w = q * q * (3 - 2 * q);   // 0 = 그리기 전 화면, 1 = 3D
      for (let i = y * rw * 4, e = i + rw * 4; i < e; i++) b[i] = a[i] + (b[i] - a[i]) * w; }
    ctx.putImageData(now, rx, S.y);
    const gw = S.gimg.width, gnow = g.ctx.getImageData(Math.floor(rx * gs), S.gy, gw, S.gimg.height), ga = S.gimg.data, gb = gnow.data;
    for (let y = 0; y < S.gimg.height; y++) { const q = S.dir > 0 ? y / S.gimg.height : 1 - y / S.gimg.height, w = q * q * (3 - 2 * q);
      for (let i = y * gw * 4, e = i + gw * 4; i < e; i++) gb[i] = ga[i] + (gb[i] - ga[i]) * w; }
    g.ctx.putImageData(gnow, Math.floor(rx * gs), S.gy);
  }
  return r;
}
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
/** 와이퍼: 축 두 개(x 380 · 660, y 945), 팔 길이 L. 각 0 = 누운 자리, 105 = 끝까지 올라감. */
export const WIPER = {hubs: [380, 660], y: 945, L: 282, max: 105};
/** 앞유리 위 한 점이 어느 축의 팔에 쓸리는지와 그 각(도). reach 밖이면 null. */
export function wiperAngle(x, y) {
  const hx = x < 520 ? WIPER.hubs[0] : WIPER.hubs[1], th = Math.atan2(WIPER.y - y, hx - x) / D2R;
  return Math.hypot(x - hx, y - WIPER.y) < WIPER.L + 15 ? th : null;   // th = 팔이 그 점을 지날 때의 각
}
export const MOTOR = [560, 1000, 300];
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
  put(motor, unitCyl, mat(PAL.metal, {roughness: 0.6}), MOTOR[0], MOTOR[1], MOTOR[2], 100, 60, 60).rotation.z = Math.PI / 2;   // 와이퍼 모터(덮개 아래 — 그림에서는 보이게 앞으로)
  put(motor, softBox, mat(PAL.lilac, {roughness: 0.6}), MOTOR[0] - 62, MOTOR[1], MOTOR[2], 50, 70, 70);
  // 앞유리 빗방울
  const dm = mat(PAL.water, {roughness: 0.5, opacity: 0.8});
  const drops = []; for (let i = 0; i < 72; i++) { const x = GLASS.x0 + 30 + rnd(i * 3 + 1) * (GLASS.x1 - GLASS.x0 - 60), y = GLASS.y0 + 30 + rnd(i * 3 + 2) * (GLASS.y1 - GLASS.y0 - 60);
    const m = new THREE.Mesh(unitSph, dm); m.position.copy(V(x, y, GLASS.z(y) + 6)); CAR.add(m); drops.push({m, x, y, r: 12 + rnd(i + 7) * 11}); }
  return {arms, drops, sensor, sensorM, led, motor, mirror, set(st) {
    // st: {wipe(도, 0 = 누운 자리), drops(0..1 보일 비율), clearBy(와이퍼가 쓸고 간 각 — 그 아래 빗방울은 사라짐), led(0..1), motor(0/1)}
    const ang = st.wipe ?? 0;
    arms.forEach(({a, x}) => { const th = (180 - ang) * D2R, L = WIPER.L, px = x + Math.cos(th) * L, py = 945 - Math.sin(th) * L;
      placeRod(a, V(x, 945, GLASS.z(945) + 12), V(px, py, GLASS.z(py) + 12), 22 * U); a.scale.y = L / 2 * U; });
    const n = st.drops ?? 0;
    drops.forEach((d, i) => { const k = rnd(i + 99); let on = k < n;
      if (st.dropFn) on = st.dropFn(d, k);
      if (on && st.swept != null) { const th = wiperAngle(d.x, d.y); if (th != null && th < st.swept) on = st.regrow != null && k < st.regrow; }   // 팔이 이미 지나간 자리(각 < swept)는 닦임
      d.m.visible = on; d.m.scale.set(d.r * U, d.r * 0.85 * U, d.r * 0.45 * U); });
    led.visible = (st.led ?? 0) > 0.02; led.material.opacity = 0.9 * (st.led ?? 0);
    motor.visible = !!st.motor; }};
})();

// =====================================================================================================
// 유리 단면(section): 민트빛 유리판(바깥 면 y 690, 안쪽 면 y 830)에 센서 상자를 붙임(빛이 공기층 없이 유리로 들어가게 — 실제 센서도
// 광학 결합체로 붙인다). 상자 속: 발광 다이오드 → 렌즈 → 나란한 가닥 7 개가 45도로 바깥 면에 닿음 → 렌즈 → 광 다이오드.
// 빛의 길·되튀는 몫·빠져나가는 길이는 optics.mjs 하나에서 계산한다(계기 막대도 같은 함수).
// =====================================================================================================
export const SEC = {...O.SEC, hit: [540, O.SEC.top]};
const SECTION = group('section');
export const section = (() => {
  const glassM = mat(PAL.glass, {roughness: 0.5, opacity: 0.34});
  const glass = put(SECTION, softBox, glassM, 540, (SEC.top + SEC.bot) / 2, 0, 960, SEC.bot - SEC.top, 220);
  const boxM = mat(PAL.sensor, {roughness: 0.6, opacity: 0.5});
  const box = put(SECTION, softBox, boxM, 540, SEC.bot + 70, 0, 600, 140, 180);
  const lensM = mat(PAL.cream, {roughness: 0.5, opacity: 0.55});
  put(SECTION, unitSph, lensM, 372, SEC.lens + 6, 0, 170, 22, 90);                 // 내보내는 렌즈
  put(SECTION, unitSph, lensM, 708, SEC.lens + 6, 0, 170, 22, 90);                 // 모으는 렌즈
  const ledBody = put(SECTION, unitSph, mat(PAL.cream, {roughness: 0.5}), SEC.led[0], SEC.led[1] + 14, 0, 50, 34, 50);
  const ledGlow = new THREE.Mesh(unitSph, glowMat(PAL.ir, 1.3, {opacity: 0.95})); ledGlow.position.copy(V(SEC.led[0], SEC.led[1], 0)); ledGlow.scale.setScalar(26 * U); SECTION.add(ledGlow);
  const pdM = mat(PAL.mint, {roughness: 0.55}); const pd = put(SECTION, softBox, pdM, SEC.pd[0], SEC.pd[1] + 6, 0, 70, 36, 70);
  const dropM = mat(PAL.water, {roughness: 0.5, opacity: 0.78});
  const domeG = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const domes = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(domeG, dropM); SECTION.add(m); return m; });
  // 가닥: LED → 렌즈 부채(짧게), 렌즈 → 바깥 면(들어감), 바깥 면 → 렌즈(되튐), 바깥 면 → 빗방울 속(빠져나감), 렌즈 → PD
  const fanIn = [], fanOut = [], inB = [], outB = [], escB = [], escO = [];
  for (let k = 0; k < O.RAYS; k++) { fanIn.push(beamRod(SECTION, PAL.ir, 5)); inB.push(beamRod(SECTION, PAL.ir, 8)); outB.push(beamRod(SECTION, PAL.ir, 8));
    escB.push(beamRod(SECTION, PAL.irHi, 8)); escO.push(beamRod(SECTION, PAL.irHi, 6)); fanOut.push(beamRod(SECTION, PAL.ir, 5)); }
  const ESCD = new THREE.Vector3(Math.sin(O.ESC * D2R), Math.cos(O.ESC * D2R), 0);
  return {glass, box, pd, pdM, domes, ledGlow, set(st) {
    // st: {beam(0..2: 0~1 들어감, 1~2 되튐), drops([{x, r}] 바깥 면의 빗방울, px), led(0..1)}
    // 광 다이오드의 밝기는 넘기지 않는다 — 가닥들이 실제로 되튀어 온 몫(O.reading)으로 정한다(같은 식 = 계기 막대).
    const b = st.beam ?? 2, la = st.led ?? 1, drops = (st.drops || []).filter(d => d.r > 0.5);
    ledGlow.visible = la > 0.02; ledGlow.material.opacity = 0.95 * la;
    const led = V(...SEC.led, 0), pdv = V(...SEC.pd, 0);
    for (let k = 0; k < O.RAYS; k++) {
      const P = O.rayPts(k), A = V(...P.a, 0), Hh = V(...P.h, 0), B = V(...P.b, 0), c = O.cover(k, drops), r = O.reflOf(c);
      fanIn[k].set(led, A, clamp(b * 4), la * 0.7);
      inB[k].set(A, Hh, clamp(b), la);
      outB[k].set(Hh, B, clamp(b - 1), la * r);
      fanOut[k].set(B, pdv, clamp((b - 1.85) / 0.15), la * r * 0.7);
      let dl = 0, dd = null; for (const d of drops) { const L = O.escLen(k, d); if (L > dl) { dl = L; dd = d; } }
      const eq = clamp((b - 1) * 1.6), E1 = Hh.clone().addScaledVector(ESCD, Math.max(0.001, dl) * U);
      escB[k].set(Hh, E1, eq, la * c);                                                                      // 빗방울 속(밝게)
      escO[k].set(E1, E1.clone().addScaledVector(ESCD, O.ESC_OUT * U), clamp(eq * 2 - 1), la * c * 0.45 * (dl > 0 ? 1 : 0));   // 빗방울을 나와 공기로(옅게)
    }
    domes.forEach((m, i) => { const d = drops[i]; m.visible = !!d; if (!d) return; m.position.copy(V(d.x, SEC.top, 0)); m.scale.set(d.r * U, d.r * O.DROP_H * U, d.r * U); });
    const rd = O.reading(drops) * clamp(b - 1.85, 0, 0.15) / 0.15;
    pdM.color.set(PAL.mint).lerp(new THREE.Color(PAL.irHi), 0.75 * rd * la); }};
})();

// =====================================================================================================
// 물속(pool): 물 덩어리 + 수면(y 640) + 바닥 타일 + 분홍 공 + 눈 + 물 밖의 구름.
// 눈에서 수면을 올려다볼 때, 수직선과 이루는 각이 약 49°(물 → 공기 임계각 asin(1/1.33) = 48.8°)보다 작은 곳은 바깥이 보이는
// 창(스넬의 창), 더 비스듬한 곳은 수면이 거울(전반사). 공 → 수면 → 눈 길은 약 62°(> 49°, 눈 깊이 260 px · 수평 489 px)라 공이 수면에 비쳐 보인다.
// =====================================================================================================
export const POOL = {surf: 640, floor: 1150, eye: [200, 900], hit: [689, 640], ball: [877, 740], cloud: [200, 500],
  crit: Math.asin(1 / 1.33) / D2R};
POOL.win = (POOL.eye[1] - POOL.surf) * Math.tan(POOL.crit * D2R);   // 창의 반지름(px) — 약 413
const POOLG = group('pool');
export const pool = (() => {
  put(POOLG, BOX, mat(PAL.sky, {roughness: 0.9, opacity: 0.16}), 540, (POOL.surf + POOL.floor) / 2, -100, 1100, POOL.floor - POOL.surf, 500);
  const wx0 = POOL.eye[0] - POOL.win, wx1 = POOL.eye[0] + POOL.win, X0 = -20, X1 = 1100;
  const winM = mat(PAL.sky, {roughness: 0.6, opacity: 0.30});
  const winS = put(POOLG, BOX, winM, (Math.max(X0, wx0) + wx1) / 2, POOL.surf, -100, wx1 - Math.max(X0, wx0), 6, 500);   // 바깥이 보이는 창
  const mirM = mat('#F4F1FA', {roughness: 0.5, opacity: 0.9});
  const mirS = put(POOLG, BOX, mirM, (wx1 + X1) / 2, POOL.surf, -100, X1 - wx1, 8, 500);                                // 거울이 된 수면
  const tileA = mat(PAL.mint, {roughness: 0.8}), tileB = mat(PAL.sky, {roughness: 0.8});
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) put(POOLG, BOX, (i + j) % 2 ? tileA : tileB, 70 + i * 135, POOL.floor, -260 + j * 160, 132, 14, 156);
  put(POOLG, unitSph, mat(PAL.pink, {roughness: 0.55}), POOL.ball[0], POOL.ball[1], 0, 90, 90, 90);
  const ghostM = mat('#FF9CC8', {roughness: 0.6, opacity: 0.95}); const ghost = put(POOLG, unitSph, ghostM, POOL.hit[0], POOL.surf + 8, 0, 120, 16, 110);   // 수면에 비친 공
  put(POOLG, unitSph, mat('#FFFFFF', {roughness: 0.5}), POOL.eye[0], POOL.eye[1], 0, 90, 90, 90);
  put(POOLG, unitSph, mat('#5A4E8A', {roughness: 0.5}), POOL.eye[0] + 22, POOL.eye[1] - 24, 30, 40, 40, 30);
  const cloudM = mat(PAL.cream, {roughness: 0.7});
  [[-70, 10, 70], [0, -18, 90], [75, 8, 66], [30, 22, 60]].forEach(([dx, dy, r]) => put(POOLG, unitSph, cloudM, POOL.cloud[0] + dx, POOL.cloud[1] + dy, -40, r * 2, r * 1.5, r * 1.4));
  const bA = beamRod(POOLG, PAL.cream, 10), bB = beamRod(POOLG, PAL.cream, 10), bS = beamRod(POOLG, PAL.cream, 10);
  return {ghost, ghostM, winM, mirM, set(st) {
    // st: {sky(0..1 구름 → 눈, 곧게 위), beam(0..2 공 → 수면 → 눈), ghost(0..1), mirror(0..1 거울 수면을 밝힘)}
    const q = st.beam ?? 2;
    bS.set(V(POOL.cloud[0], POOL.cloud[1] + 40, 0), V(POOL.eye[0], POOL.eye[1] - 50, 0), clamp(st.sky ?? 0), 1);
    bA.set(V(...POOL.ball, 0), V(...POOL.hit, 0), clamp(q), 1); bB.set(V(...POOL.hit, 0), V(...POOL.eye, 0), clamp(q - 1), 1);
    ghost.visible = (st.ghost ?? 0) > 0.01; ghostM.opacity = 0.95 * (st.ghost ?? 0);
    mirM.color.set('#8E97AA').lerp(new THREE.Color('#FAF8FF'), st.mirror ?? 1); }};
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
