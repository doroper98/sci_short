// 111 눈송이 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다').
// 눈 결정(육각 판 · 가지 · 곁가지 · 기둥) · 구름 · 물방울(먼지 알갱이 품음) · 수증기 알갱이 · 물 분자 육각 고리 · 온도 막대 ·
// 공기층 · 빗방울과 얼음 알갱이 · 현미경과 주름상자 사진기 · 유리 상자와 토끼털 · 편지 봉투는 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·화살표·자막만 2D(scenes.mjs).
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점을 그 화면
// 자리에 붙인 채 카메라를 조금 돌린다(110 해파리와 같은 방식). 3D 물체의 화면 자리는 project() 로 받는다.
// 색(2026-12-16 사용자 "몽글몽글하게 예쁜 영상"): 결정은 연보라→하늘→흰색, 물방울은 연하늘, 구름은 분홍빛 흰색, 둥근 모서리.
// 실제 눈 결정은 투명한 얼음이라 색이 없다 — 색은 그림용이다(scenes 의 origin 에 '색은 그림용' 쪽지).
// 빛나는 것: 위에서 비치는 부드러운 햇빛 줄기와 사진기 플래시(glowMat) — 빛 에너지만. 결정·물방울은 스스로 빛나지 않는다.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {ensureGain} from '../../pipeline/render/hdr.mjs';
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
export const RECT = [0, 380, 1080, 1000];
const FEATHER = [120, 100];   // 띠의 위·아래 끝에서 3D 층을 바탕으로 서서히 녹인다(px) — 띠 밖으로 나간 구름·햇빛 줄기가 곧은 선으로 잘려 보이지 않게
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. 위·아래 끝 FEATHER px 은 그리기 전 화면과 섞어 경계를 지운다(빛 지도도 같이). */
export function draw(stage, o = {}) {
  const rect = o.rect ?? RECT, [rx, ry, rw, rh] = rect, ctx = stage.ctx, [ft, fb] = FEATHER;
  const g = ensureGain(stage), gs = g.scale;
  const strips = [[ry, ft, 1], [ry + rh - fb, fb, -1]].map(([y, h, dir]) => ({y, h, dir, img: ctx.getImageData(rx, y, rw, h),
    gy: Math.floor(y * gs), gh: Math.ceil(h * gs), gimg: g.ctx.getImageData(Math.floor(rx * gs), Math.floor(y * gs), Math.ceil(rw * gs), Math.ceil(h * gs))}));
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
/** 몽글몽글한 구름 한 덩이: 공 여러 개(고정 무늬). */
export function makeCloud(parent, seed = 0, n = 9, colors = ['#FFFFFF', '#F4ECFF', '#FFE6F1']) {
  const g = new THREE.Group(); parent.add(g);
  const geo = colorize(new THREE.IcosahedronGeometry(1, 3), (x, y) => grad([[0, colors[2]], [0.5, colors[1]], [1, colors[0]]], (y + 1) / 2));
  const m = mat('#FFFFFF', {roughness: 0.95, vertexColors: true});
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(geo, m), a = (i / n) * Math.PI * 2, r = 0.9 + 0.5 * rnd(seed * 13 + i);
    s.position.set(Math.cos(a) * r * 1.6, Math.abs(Math.sin(a)) * r * 0.55 + rnd(seed + i * 3) * 0.3, (rnd(seed * 7 + i) - 0.5) * 0.8);
    s.scale.setScalar(0.65 + 0.55 * rnd(seed * 5 + i * 2)); g.add(s); }
  const core = new THREE.Mesh(geo, m); core.scale.set(1.6, 1.0, 1.0); g.add(core);
  return {g, m, set(st) { g.visible = (st.alpha ?? 1) > 0.01; if (!g.visible) return; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U);
    m.opacity = st.alpha ?? 1; m.transparent = (st.alpha ?? 1) < 1; }};
}
const unitCap = new THREE.CapsuleGeometry(0.5, 1, 3, 10);   // 높이 2(−1..1), y 축
const RINGZ = new THREE.TorusGeometry(1, 0.06, 8, 40);

// =====================================================================================================
// 눈 결정: 육각 판(가운데) + 꼭짓점마다 가지 + 가지마다 곁가지 쌍 + 가지 끝의 작은 육각 판.
// 로컬 단위: 1 = 다 자란 가지 끝까지의 반지름. 육각 판 꼭짓점 방향 = 90° + 60°·k(위·아래 꼭짓점).
// set({pos, size(px, 반지름), core(0..1 판 반지름), arm(0..1 가지 길이), br(0..1 곁가지), tip(0..1 끝 판),
//      thick(판 두께 배수), spin(도), tiltX, tiltY(도), alpha, hi(꼭짓점 밝힘 0..1)})
// =====================================================================================================
const HEX = new THREE.CylinderGeometry(1, 1, 1, 6, 1, false); HEX.rotateX(Math.PI / 2);
const HEXC = colorize(HEX.clone(), (x, y, z) => grad([[0, PAL.lilac], [0.6, PAL.sky], [1, '#FFFFFF']], Math.hypot(x, y)));
const ARMC = colorize(unitCap.clone(), (x, y) => grad([[0, PAL.lilac], [0.45, PAL.sky], [1, '#FFFFFF']], (y + 1) / 2));
const BRC = colorize(unitCap.clone(), (x, y) => grad([[0, PAL.sky], [1, PAL.pink]], (y + 1) / 2));
const TIPC = colorize(HEX.clone(), (x, y) => grad([[0, '#FFFFFF'], [1, PAL.pink]], Math.hypot(x, y)));
const BR_AT = [0.34, 0.54, 0.74], BR_LEN = [0.30, 0.24, 0.15];
export const crystalAt = (g, o = {}) => {     // g 0..1: 판 → 가지 → 곁가지 → 끝 판 (한 줄 성장 지표)
  const s = x => smooth(x);
  return {core: lerp(0.06, o.coreMax ?? 0.22, s(g / 0.22)), arm: s((g - 0.18) / 0.6), br: s((g - 0.42) / 0.5) * (o.br ?? 1), tip: s((g - 0.72) / 0.28) * (o.tip ?? 1)};
};
export function makeCrystal(parent) {
  const g = new THREE.Group(); parent.add(g);
  const M = mat('#FFFFFF', {roughness: 0.5, vertexColors: true, opacity: 0.94});
  const MH = mat('#FFFFFF', {roughness: 0.5, vertexColors: true, opacity: 0.94});
  const core = new THREE.Mesh(HEXC, M); g.add(core);
  const arms = [], brs = [], tips = [];
  for (let k = 0; k < 6; k++) {
    const a = new THREE.Mesh(ARMC, MH); g.add(a); arms.push(a);
    const t = new THREE.Mesh(TIPC, M); g.add(t); tips.push(t);
    for (let j = 0; j < BR_AT.length * 2; j++) { const b = new THREE.Mesh(BRC, M); g.add(b); brs.push(b); }
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const rod = (m, ax, ay, bx, by, w, flat) => { _a.set(ax, ay, 0); _b.set(bx, by, 0); _d.subVectors(_b, _a); const len = _d.length();
    m.visible = len > 0.01; if (!m.visible) return; m.position.copy(_a).addScaledVector(_d, 0.5); m.quaternion.setFromUnitVectors(Y, _d.normalize()); m.scale.set(w, len / 2, w * flat); };
  return {g, M, set(st) {
    const al = st.alpha ?? 1; g.visible = al > 0.01; if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar((st.size ?? 200) * U);
    g.rotation.set((st.tiltX ?? 0) * D2R, (st.tiltY ?? 0) * D2R, (st.spin ?? 0) * D2R);
    for (const m of [M, MH]) { m.opacity = 0.94 * al; m.transparent = true; }
    MH.emissive?.setScalar?.(0);
    const cr = st.core ?? 0.22, arm = st.arm ?? 0, br = st.br ?? 0, tip = st.tip ?? 0, th = (st.thick ?? 1) * 0.07;
    core.scale.set(cr, cr, th);
    const L = arm * (0.96 - cr), w = 0.075 + 0.02 * (1 - arm);
    for (let k = 0; k < 6; k++) {
      const ang = (90 + 60 * k) * D2R, ux = Math.cos(ang), uy = Math.sin(ang), r0 = cr * 0.92, r1 = r0 + L;
      rod(arms[k], ux * r0, uy * r0, ux * r1, uy * r1, w * (st.armW ?? 1), 0.45);
      const tp = tips[k], ts = tip * 0.075; tp.visible = ts > 0.004; tp.position.set(ux * r1, uy * r1, 0); tp.scale.set(ts, ts, th * 0.8); tp.rotation.z = ang;
      BR_AT.forEach((f, j) => {
        const along = (f * (0.96 - cr)), grown = clamp((L - along) / (BR_LEN[j] * 1.2)), bl = br * grown * BR_LEN[j];
        const px = ux * (r0 + along), py = uy * (r0 + along);
        for (const sgn of [-1, 1]) { const ba = ang + sgn * 60 * D2R, m = brs[k * 6 + j * 2 + (sgn > 0 ? 1 : 0)];
          rod(m, px, py, px + Math.cos(ba) * bl, py + Math.sin(ba) * bl, w * 0.7, 0.45); }
      });
    }
  }, vertex(k, st) { const ang = (90 + 60 * k) * D2R, r = (st.core ?? 0.22) * 0.92 + (st.arm ?? 0) * (0.96 - (st.core ?? 0.22)); return projectObj(g, new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, 0)); }};
}
/** 기둥 결정(영하 6도 근처): 길쭉한 육각 기둥. */
const COLC = colorize(new THREE.CylinderGeometry(1, 1, 1, 6, 4, false), (x, y) => grad([[0, PAL.lilac], [0.5, PAL.sky], [1, '#FFFFFF']], (y + 0.5)));
export function makeColumn(parent) {
  const m = new THREE.Mesh(COLC, mat('#FFFFFF', {roughness: 0.5, vertexColors: true, opacity: 0.94})); parent.add(m);
  return {m, set(st) { const al = st.alpha ?? 1; m.visible = al > 0.01; if (!m.visible) return; m.position.copy(st.pos);
    const s = (st.size ?? 100) * U, L = st.len ?? 1; m.scale.set(s * 0.32, s * 2 * L, s * 0.32); m.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, (st.tilt ?? 0) * D2R);
    m.material.opacity = 0.94 * al; m.material.transparent = true; }};
}
/** 물방울: 연하늘 반투명 공 + (있으면) 가운데 먼지 알갱이. frozen 0..1 → 흰보라 얼음으로. */
const DROPG = new THREE.SphereGeometry(1, 22, 14);
export function makeDroplet(parent, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const m = mat(PAL.drop, {roughness: 0.5, opacity: 0.6}); const s = new THREE.Mesh(DROPG, m); g.add(s);
  const dm = mat(PAL.dust, {roughness: 0.9}); const dust = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), dm); g.add(dust);
  const cA = C(PAL.drop), cB = C(PAL.ice);
  return {g, set(st) { const al = st.alpha ?? 1; g.visible = al > 0.01 && (st.r ?? 30) > 0.5; if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar((st.r ?? 30) * U); const f = clamp(st.frozen ?? 0);
    m.color.copy(cA).lerp(cB, f); m.opacity = lerp(0.72, 0.95, f) * al; m.transparent = true;
    dust.visible = !!st.dust; dust.scale.setScalar(0.22); dust.rotation.set(st.t ?? 0, (st.t ?? 0) * 0.7, 0); }};
}
/** 수증기 알갱이 무리: n 개의 작은 공이 from 들 → to 들 로 흐른다. */
export function makeVapor(parent, n = 60) {
  const m = flatMat(PAL.vapor, {opacity: 0.8}); const ps = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(unitSph, m); parent.add(s); ps.push(s); }
  return {ps, m, set(st) {   // st: {from:[V], to:[V], q(시간), alpha, r}
    const al = st.alpha ?? 1; ps.forEach((p, i) => { p.visible = al > 0.01; if (!p.visible) return;
      const a = st.from[i % st.from.length], b = st.to[(i * 7 + 3) % st.to.length], ph = ((st.q ?? 0) * (st.speed ?? 0.6) + rnd(i)) % 1;
      const e = smooth(ph); p.position.lerpVectors(a, b, e); p.position.z += Math.sin(i * 2.3 + ph * 6) * 0.15 * (1 - e);
      p.position.x += Math.sin(i * 1.7 + ph * 5) * 0.12 * (1 - e) * (1 - e);
      p.scale.setScalar((st.r ?? 7) * U * (0.6 + 0.6 * rnd(i + 9)) * Math.sin(Math.PI * clamp(ph * 1.1))); });
    m.opacity = 0.8 * al; }};
}

// =====================================================================================================
// 배경(env): 천천히 내리는 둥근 눈 알갱이 + 위에서 비치는 부드러운 햇빛 줄기(glowMat, 약하게)
// =====================================================================================================
const ENV = group('env');
const RAYS = [];
{ const geo = new THREE.CylinderGeometry(0.4, 1.5, 1, 14, 1, true);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, glowMat(i % 2 ? PAL.lilac : PAL.sun, 0.16 + 0.05 * rnd(i), {opacity: 0.08})); ENV.add(m); RAYS.push(m); } }
const BOKEH = [];
{ const ms = [flatMat(PAL.lilac, {opacity: 0.10}), flatMat(PAL.pink, {opacity: 0.08}), flatMat(PAL.sky, {opacity: 0.09})];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(unitSph, ms[i % 3]); ENV.add(m); BOKEH.push(m); } }
const FLAKES = [];
{ const ms = [flatMat('#FFFFFF', {opacity: 0.55}), flatMat(PAL.lilac, {opacity: 0.45}), flatMat(PAL.pink, {opacity: 0.4})];
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(unitSph, ms[i % 3]); ENV.add(m); FLAKES.push(m); } }
export function setEnv(t, o = {}) {
  RAYS.forEach((m, i) => { const x = 200 + i * 330 + Math.sin(t * 0.25 + i) * 30;
    m.position.copy(V(x, 700, -500 - i * 80)); m.scale.set((40 + 30 * rnd(i + 1)) * U, 2600 * U, (40 + 30 * rnd(i + 1)) * U); m.rotation.set(0, 0, (-12 + 3 * Math.sin(t * 0.2 + i)) * D2R);
    m.material.opacity = (o.rays ?? 1) * (0.03 + 0.015 * Math.sin(t * 0.6 + i * 2)); });
  BOKEH.forEach((m, i) => { m.position.copy(V(rnd(i + 70) * 1080 + Math.sin(t * 0.15 + i) * 40, 450 + rnd(i + 80) * 850 + Math.cos(t * 0.12 + i) * 30, -700 - rnd(i + 90) * 300));
    m.scale.setScalar((60 + 90 * rnd(i + 60)) * U); });
  FLAKES.forEach((m, i) => { const y = 380 + ((rnd(i) * 1000 + t * (14 + rnd(i + 2) * 16)) % 1000);
    m.position.copy(V(rnd(i + 20) * 1180 - 50 + Math.sin(t * 0.5 + i) * 20, y, -500 + rnd(i + 30) * 700)); m.scale.setScalar((4 + rnd(i + 40) * 7) * U * (o.snow ?? 1)); });
}

// =====================================================================================================
// 장면별 묶음
// =====================================================================================================
// 주인공 결정(hook · essence · branch · close)
const HERO = group('hero');
export const hero = {c: makeCrystal(HERO)};

// 구름 속(seed · grow): 구름 덩이 + 물방울 여럿 + 가운데 결정 + 수증기
const CLOUDS = group('clouds');
export const clouds = (() => {
  const puffs = [0, 1, 2, 3].map(i => makeCloud(CLOUDS, i * 5 + 1, 9, ['#FFFFFF', PAL.cloud, PAL.pink]));
  const drops = []; for (let i = 0; i < 14; i++) drops.push(makeDroplet(CLOUDS));
  const c = makeCrystal(CLOUDS), vapor = makeVapor(CLOUDS, 70);
  return {puffs, drops, c, vapor};
})();
export const DROP_POS = (() => { const o = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.3, r = 230 + 120 * rnd(i + 3);
  o.push([540 + Math.cos(a) * r * 1.05, 860 + Math.sin(a) * r * 0.95, (rnd(i + 8) - 0.5) * 260]); } return o; })();

// 물 분자 육각 고리(seed s08): 산소(분홍 산호) · 수소(흰) · 결합 막대. 고리 7 개(가운데 + 둘레 6), 의자 모양으로 위아래 번갈아.
const LATTICE = group('lattice');
export const lattice = (() => {
  const g = new THREE.Group(); LATTICE.add(g);
  const om = mat(PAL.rose, {roughness: 0.55}), hm = mat('#FFFFFF', {roughness: 0.55}), bm = mat(PAL.cream, {roughness: 0.6});
  const pts = new Map(), key = (x, y) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const centers = [[0, 0]]; for (let k = 0; k < 6; k++) { const a = (30 + 60 * k) * D2R; centers.push([Math.cos(a) * Math.sqrt(3), Math.sin(a) * Math.sqrt(3)]); }
  const rings = centers.map(([cx, cy], ri) => { const vs = []; for (let k = 0; k < 6; k++) { const a = (60 * k) * D2R, x = cx + Math.cos(a), y = cy + Math.sin(a), kk = key(x, y);
    if (!pts.has(kk)) pts.set(kk, {x, y, z: ((Math.round((Math.atan2(y, x) / D2R + 360) / 60) + Math.round(Math.hypot(x, y) * 3)) % 2 ? 0.18 : -0.18), ring: ri});
    vs.push(kk); } return vs; });
  const atoms = []; for (const [k, p] of pts) { const o = new THREE.Mesh(unitSph, om); o.position.set(p.x, p.y, p.z); o.scale.setScalar(0.42); g.add(o); atoms.push({o, p, k}); }
  const edges = new Set(), bonds = [];
  rings.forEach((vs, ri) => vs.forEach((a, i) => { const b = vs[(i + 1) % 6], e = a < b ? a + '|' + b : b + '|' + a; if (edges.has(e)) return; edges.add(e);
    const A = pts.get(a), B = pts.get(b); const pa = new THREE.Vector3(A.x, A.y, A.z), pb = new THREE.Vector3(B.x, B.y, B.z);
    const rodm = new THREE.Mesh(unitCyl, bm); placeRod(rodm, pa, pb, 0.09); g.add(rodm);
    const h = new THREE.Mesh(unitSph, hm); h.position.lerpVectors(pa, pb, 0.3); h.scale.setScalar(0.2); g.add(h);
    bonds.push({rodm, h, ring: Math.max(A.ring, B.ring), mid: pa.clone().lerp(pb, 0.5)}); }));
  return {g, atoms, bonds, set(st) { const q = st.q ?? 1;   // q: 고리가 하나씩 쌓이는 정도(0..1, 7 고리)
    g.position.copy(st.pos); g.scale.setScalar((st.size ?? 60) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.tiltY ?? 0) * D2R, (st.spin ?? 0) * D2R);
    const shown = r => smooth((q * 7.4 - r) / 0.8);
    atoms.forEach(a => { const s = shown(a.p.ring); a.o.visible = s > 0.02; a.o.scale.setScalar(0.42 * s); });
    bonds.forEach(b => { const s = shown(b.ring); b.rodm.visible = b.h.visible = s > 0.05; b.h.scale.setScalar(0.2 * s); });
    for (const m of [om, hm, bm]) { m.opacity = st.alpha ?? 1; m.transparent = (st.alpha ?? 1) < 1; } }};
})();
export const latticeSeed = makeCrystal(LATTICE);

// 나카야 온도 막대(nakaya): 굵은 둥근 막대(따뜻한 복숭아 → 차가운 연보라) + 눈금 공 + 판 · 기둥 · 별 결정
const NAKAYA = group('nakaya');
export const nakaya = (() => {
  const barG = colorize(new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 8, false), (x, y) => grad([[0, PAL.lilac], [0.5, PAL.sky], [1, PAL.peach]], y + 0.5));
  const bar = new THREE.Mesh(barG, mat('#FFFFFF', {roughness: 0.6, vertexColors: true})); NAKAYA.add(bar);
  const knobs = [0, 1, 2].map(() => { const m = new THREE.Mesh(unitSph, mat(PAL.cream, {roughness: 0.6})); NAKAYA.add(m); return m; });
  const plate = makeCrystal(NAKAYA), col = makeColumn(NAKAYA), star = makeCrystal(NAKAYA), simple = makeCrystal(NAKAYA);
  const probe = {knob: new THREE.Mesh(unitSph, mat(PAL.peach, {roughness: 0.6}))}; NAKAYA.add(probe.knob);   // s14 온도 손잡이(0 → 영하 20도로 미끄러짐)
  return {bar, knobs, plate, col, star, simple, probe};
})();
// 공기층 여행(journey): 투명한 판 넷(따뜻한 층 · 차가운 층 번갈아) + 결정 둘
const JOURNEY = group('journey');
export const journey = (() => {
  const cols = [PAL.warmLayer, PAL.coldLayer, PAL.mint, PAL.coldLayer];
  const slabs = cols.map(c => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), mat(c, {roughness: 0.9, opacity: 0.14})); JOURNEY.add(m); return m; });
  return {slabs, a: makeCrystal(JOURNEY), b: makeCrystal(JOURNEY)};
})();
// 오해(myth): 빗방울 → 무늬 없는 얼음 알갱이, 결정 여러 개가 엉긴 큰 눈송이
const MYTH = group('myth');
export const myth = (() => {
  const drop = makeDroplet(MYTH);
  const pm = mat(PAL.ice, {roughness: 0.55}); const pellet = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), pm); MYTH.add(pellet);
  const flock = []; for (let i = 0; i < 6; i++) flock.push(makeCrystal(MYTH));
  return {drop, pellet, pm, flock};
})();
// 처음(origin): 벤틀리의 현미경 + 주름상자 사진기 + 사진판 / 나카야의 유리 상자 + 토끼털 / 하늘에서 온 편지 봉투
const BENTLEY = group('bentley');
export const bentley = (() => {
  const g = new THREE.Group(); BENTLEY.add(g);
  const wood = mat(PAL.peach, {roughness: 0.75}), brass = mat(PAL.gold, {roughness: 0.55}), dark = mat('#5A4E68', {roughness: 0.8}), glassM = mat(PAL.sky, {roughness: 0.5, opacity: 0.5});
  const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const box = new THREE.BoxGeometry(1, 1, 1);
  add(box, wood, 0, -2.3, 0, 2.6, 0.35, 1.8);            // 받침
  add(unitCyl, brass, -0.8, -1.0, 0, 0.3, 2.4, 0.3);      // 기둥
  add(box, brass, 0, -0.9, 0, 1.6, 0.12, 1.2);            // 재물대
  const slide = add(box, glassM, 0, -0.78, 0, 0.9, 0.06, 0.7);
  add(unitCyl, brass, 0, 0.3, 0, 0.42, 1.8, 0.42);        // 경통
  const bel = []; for (let i = 0; i < 6; i++) bel.push(add(box, dark, 0, 1.35 + i * 0.28, 0, 1.0 + i * 0.12, 0.22, 1.0 + i * 0.12)); // 주름상자
  const cam = add(box, wood, 0, 3.15, 0, 2.2, 0.55, 2.0);   // 사진기 몸
  const flash = new THREE.Mesh(unitSph, glowMat(PAL.sun, 1.2, {opacity: 0.9})); flash.position.set(1.3, 3.6, 0.4); g.add(flash);
  const sample = makeCrystal(g);
  return {g, slide, flash, sample, set(st) { g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, 0);
    flash.visible = (st.flash ?? 0) > 0.02; flash.scale.setScalar(0.25 + 0.7 * (st.flash ?? 0)); flash.material.opacity = 0.9 * (st.flash ?? 0); }};
})();
export const photo = (() => {   // 사진판(종이) 위 결정
  const g = new THREE.Group(); BENTLEY.add(g);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.04), mat('#2E2A3A', {roughness: 0.9})); g.add(paper);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 0.03), mat(PAL.cream, {roughness: 0.8})); frame.position.z = -0.02; g.add(frame);
  const c = makeCrystal(g);
  return {g, c, set(st) { g.visible = (st.alpha ?? 1) > 0.01; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 200) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.tiltY ?? 0) * D2R, (st.spin ?? 0) * D2R);
    c.set({pos: new THREE.Vector3(0, 0, 0.05), size: 42, ...crystalAt(1), spin: 0, alpha: 1}); c.g.scale.setScalar(0.42); }};
})();
const NAKAYA_LAB = group('lab');
export const lab = (() => {
  const g = new THREE.Group(); NAKAYA_LAB.add(g);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 28, 1, true), mat(PAL.sky, {roughness: 0.5, opacity: 0.22, side: THREE.DoubleSide})); g.add(glass);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.18, 28), mat(PAL.lilac, {roughness: 0.6})); lid.position.y = 1.35; g.add(lid);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.3, 28), mat(PAL.peach, {roughness: 0.7})); base.position.y = -1.4; g.add(base);
  const hair = new THREE.Mesh(unitCyl, mat(PAL.cream, {roughness: 0.8})); placeRod(hair, new THREE.Vector3(0, 1.3, 0), new THREE.Vector3(0.05, -0.1, 0), 0.035); g.add(hair);
  const c = makeCrystal(g);
  return {g, c, set(st) { g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.spin ?? 0) * D2R, 0); }};
})();
const LETTER = group('letter');
export const letter = (() => {
  const g = new THREE.Group(); LETTER.add(g);
  const env = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.08), mat(PAL.cream, {roughness: 0.8})); g.add(env);
  const flapG = new THREE.BufferGeometry(); flapG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1.1, 0.7, 0.05, 1.1, 0.7, 0.05, 0, -0.05, 0.05]), 3)); flapG.computeVertexNormals();
  const flap = new THREE.Mesh(flapG, mat(PAL.peach, {roughness: 0.8, side: THREE.DoubleSide})); g.add(flap);
  const seal = new THREE.Mesh(unitSph, mat(PAL.rose, {roughness: 0.6})); seal.scale.set(0.3, 0.3, 0.12); seal.position.set(0, 0, 0.1); g.add(seal);
  const c = makeCrystal(g);
  const cloud = makeCloud(LETTER, 3, 9, ['#FFFFFF', PAL.cloud, PAL.pink]);
  return {g, c, cloud, set(st) { g.visible = (st.alpha ?? 1) > 0.01; g.position.copy(st.pos); g.scale.setScalar((st.size ?? 100) * U); g.rotation.set((st.tiltX ?? 0) * D2R, (st.tiltY ?? 0) * D2R, (st.spin ?? 0) * D2R); }};
})();
export {clamp, lerp, smooth};
