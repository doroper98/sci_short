// 110 불멸의 해파리 — 3D 무대(AGENTS.md '무대는 반드시 three.js 3D 로 짓는다', 2026-12-14 사용자 "에피소드는 threejs로").
// 해파리(메두사)·폴립 무리·플라눌라·덩어리(시스트)·바닥·물고기·병·배·세포·유전자 덩어리는 모두 three.js 메시이고
// pipeline/render/three3d.mjs 의 drawThree 로 그린다. 글·이름표·화살표·자막만 2D(scenes.mjs).
// 좌표: 화면 px 와 같은 자 — V(x, y, z) 는 z = 0 평면에서 화면 (x, y) 에 오는 점(1 px = 0.01). aim() 은 한 점을 그 화면
// 자리에 붙인 채 카메라를 조금 돌린다(99 압전 점화기와 같은 방식). 3D 물체의 화면 자리는 project() 로 받는다.
// 색(2026-12-15 사용자 "알록달록 예쁘게"): 갓은 분홍→보라→하늘색, 촉수는 여러 색, 폴립은 산호·주황, 플라눌라는 연두,
// 덩어리는 보라. 실제 투리톱시스는 거의 투명하고 소화 기관만 붉다 — 붉은 소화 기관은 실제 색 그대로다.
// 빛나는 것: 물 위에서 내려오는 햇빛 줄기(glowMat, 약하게)만 — 빛 에너지. 해파리는 스스로 빛나지 않으므로 glow 를 쓰지 않는다.
import {THREE, drawThree, mat, glowMat, flatMat} from '../../pipeline/render/three3d.mjs';
import {PAL} from './kit.mjs';

const U = 0.01, D2R = Math.PI / 180;
export const V = (x, y, z = 0) => new THREE.Vector3((x - 540) * U, (960 - y) * U, z * U);
const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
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
function group(name) { const g = new THREE.Group(); g.visible = false; scene.add(g); groups[name] = g; return g; }
/** 이번 프레임에 보일 묶음만 켠다. */
export function show(...names) { for (const [k, g] of Object.entries(groups)) g.visible = names.includes(k); }
/** 3D 층을 그린다(바탕 위, 글자 아래). rect 는 화면 띠 [x, y, w, h]. */
export function draw(stage, o = {}) { return drawThree(stage, scene, cam, {rect: o.rect ?? RECT, ...o}); }
export const RECT = [0, 420, 1080, 900];
/** 3D 점 → 화면 px. aim() 뒤에 쓴다(같은 카메라). */
export function project(v) {
  const c = cam.clone(); c.clearViewOffset(); c.aspect = 1080 / 1920; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  const p = v.clone().project(c); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920];
}
export const projectObj = (obj, local = new THREE.Vector3()) => { obj.updateMatrixWorld(true); return project(obj.localToWorld(local.clone())); };

// ---- 기하 도우미 ------------------------------------------------------------------------------------
const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, true);
const unitCylTaper = new THREE.CylinderGeometry(0.3, 0.5, 1, 8, 1, false);
const unitSph = new THREE.SphereGeometry(0.5, 16, 10);
const Y = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();
function placeRod(mesh, a, b, w) {
  _d.subVectors(b, a); const len = _d.length();
  mesh.position.copy(a).addScaledVector(_d, 0.5); if (len > 1e-6) mesh.quaternion.setFromUnitVectors(Y, _d.normalize());
  mesh.scale.set(w, Math.max(1e-4, len), w);
}
function colorize(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i), col); if (r && r.isColor) col.copy(r); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
const C = s => new THREE.Color(s);
const grad = (stops, q) => {   // stops: [[q, '#hex'], …]
  q = clamp(q); let k = 0; while (k + 1 < stops.length - 1 && q > stops[k + 1][0]) k++;
  const [q0, a] = stops[k], [q1, b] = stops[k + 1]; return C(a).lerp(C(b), clamp((q - q0) / Math.max(1e-6, q1 - q0)));
};

// =====================================================================================================
// 해파리(메두사) 한 마리. 반지름 1 의 단위 모형을 g.scale 로 키운다(px → R*U).
// 갓(바깥, 반투명 무지개 띠) + 속갓 + 붉은 소화 기관 + 방사관 4 줄 + 갓 테두리 + 촉수 n 가닥(마디 사슬).
// =====================================================================================================
const BELL = (() => {
  const pts = [];
  for (let i = 0; i <= 18; i++) { const s = i / 18, a = s * Math.PI / 2 * 1.04; pts.push(new THREE.Vector2(Math.sin(a) * (1 + 0.05 * s * s) + 1e-3, Math.cos(a) * 0.95 - 0.05 * s * s)); }
  return colorize(new THREE.LatheGeometry(pts, 40), (x, y) => grad([[0, PAL.sky], [0.35, PAL.lilac], [0.75, PAL.pink], [1, '#FFC2E6']], (y + 0.1) / 1.0));
})();
const INNER = (() => {
  const pts = []; for (let i = 0; i <= 12; i++) { const s = i / 12, a = s * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.9 + 1e-3, Math.cos(a) * 0.72 - 0.02)); }
  return new THREE.LatheGeometry(pts, 32);
})();
const TORUS = new THREE.TorusGeometry(1, 0.035, 6, 48); TORUS.rotateX(Math.PI / 2);
const CYST = (() => {   // 둥근 덩어리 — 표면이 조금 울퉁불퉁(고정 무늬)
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); const k = 1 + 0.06 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return colorize(g, (x, y) => grad([[0, '#6B3FD6'], [0.5, PAL.violet], [1, '#D7A6FF']], (y + 1) / 2));
})();

export function makeMedusa(parent, o = {}) {
  const n = o.tentacles ?? 24, segs = o.segs ?? 7, g = new THREE.Group(); parent.add(g);
  const M = {
    bell: mat('#FFFFFF', {roughness: 0.35, opacity: o.opacity ?? 0.62, vertexColors: true, side: THREE.DoubleSide}),
    inner: mat('#FFE3F4', {roughness: 0.4, opacity: 0.28, side: THREE.DoubleSide}),
    stomach: mat(PAL.red, {roughness: 0.5}), canal: mat(PAL.gold, {roughness: 0.55}), rim: mat('#FFF1C9', {roughness: 0.5}),
    cyst: mat('#FFFFFF', {roughness: 0.6, vertexColors: true}),
    tent: PAL.rainbow.map(c => mat(c, {roughness: 0.55})),
  };
  const bell = new THREE.Mesh(BELL, M.bell), inner = new THREE.Mesh(INNER, M.inner), rim = new THREE.Mesh(TORUS, M.rim);
  bell.userData.sortBias = 0.02;
  const stomach = new THREE.Mesh(unitSph, M.stomach), cyst = new THREE.Mesh(CYST, M.cyst);
  g.add(bell, inner, rim, stomach, cyst);
  const canals = []; for (let k = 0; k < 4; k++) { const arr = []; for (let s = 0; s < 5; s++) { const m = new THREE.Mesh(unitCyl, M.canal); g.add(m); arr.push(m); } canals.push(arr); }
  const tents = []; for (let i = 0; i < n; i++) { const arr = []; for (let s = 0; s < segs; s++) { const m = new THREE.Mesh(unitCylTaper, M.tent[i % M.tent.length]); g.add(m); arr.push(m); } tents.push(arr); }
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  /**
   * pos: V(...), R: 갓 반지름(px), pulse: 0..1(헤엄치며 오므림), t: 시각(촉수 흔들림), tent: 촉수 길이 배수(0..1),
   * shrink: 0..1(되돌아가기 — 갓이 줄고 촉수가 흡수되며 둥근 덩어리로), tilt: 기울기(도), spin: 돌림(도), alpha: 투명도 배수
   */
  function set(st) {
    const R = st.R ?? 100, s = clamp(st.shrink ?? 0), pu = st.pulse ?? 0, t = st.t ?? 0, tl = (st.tent ?? 1) * (1 - smooth(s / 0.8)), al = st.alpha ?? 1;
    g.visible = (st.visible ?? true) && al > 0.01;
    if (!g.visible) return;
    g.position.copy(st.pos); g.scale.setScalar(R * U); g.rotation.set(0, (st.spin ?? 0) * D2R, (st.tilt ?? 0) * D2R);
    const bx = (1 - 0.14 * pu) * (1 - 0.72 * smooth(s)), by = (1 + 0.1 * pu) * (1 - 0.5 * smooth(s));
    const showBell = s < 0.97;
    for (const m of [bell, inner, rim]) { m.visible = showBell; m.scale.set(bx, by, bx); }
    rim.position.y = -0.05 * by; rim.scale.set(bx * 1.02, 1, bx * 1.02);
    M.bell.opacity = (o.opacity ?? 0.62) * al * (1 - smooth((s - 0.45) / 0.3)) * (1 - (st.clear ?? 0));   // 덩어리(s 0.45~)가 자라는 동안 갓이 사라진다(s 0.75 에 0). clear: 갓을 더 투명하게(origin '거의 투명' — 붉은 소화 기관이 드러남)
    M.inner.opacity = 0.28 * al * (1 - smooth(s / 0.6)) * (1 - (st.clear ?? 0));   // 안쪽 갓도 줄어들 때 사라지고 clear 를 따른다
    M.rim.opacity = al; M.rim.transparent = al < 1;
    stomach.visible = s < 0.9; stomach.scale.set(0.34 * bx + 0.2 * s, 0.5 * by, 0.34 * bx + 0.2 * s); stomach.position.set(0, 0.25 * by, 0);
    M.stomach.opacity = al; M.stomach.transparent = al < 1;
    // 덩어리: s 0.45 부터 안에서 부풀어 갓을 대신한다
    const cq = smooth((s - 0.45) / 0.5); cyst.visible = cq > 0.01; cyst.scale.setScalar(0.42 * cq + 0.0001); cyst.position.set(0, 0.28 * (1 - cq), 0);
    M.cyst.opacity = al; M.cyst.transparent = al < 1;
    canals.forEach((arr, k) => { const ph = k * Math.PI / 2 + Math.PI / 4;
      for (let j = 0; j < arr.length; j++) { arr[j].visible = showBell && s < 0.6;
        const a0 = j / arr.length * Math.PI / 2, a1 = (j + 1) / arr.length * Math.PI / 2, r0 = Math.sin(a0) * 1.005, r1 = Math.sin(a1) * 1.005;
        A.set(Math.cos(ph) * r0 * bx, Math.cos(a0) * 0.95 * by, Math.sin(ph) * r0 * bx); B.set(Math.cos(ph) * r1 * bx, Math.cos(a1) * 0.95 * by, Math.sin(ph) * r1 * bx);
        placeRod(arr[j], A, B, 0.035); } });
    for (const m of M.tent) { m.opacity = al; m.transparent = al < 1; }
    tents.forEach((arr, i) => {
      const ph = i / tents.length * Math.PI * 2 + 0.13, L = (o.len ?? 1.7) * tl * (0.85 + 0.3 * rnd(i + 3)) / segs;
      const on = tl > 0.02 && showBell;
      let x = Math.cos(ph) * bx * 0.98, z = Math.sin(ph) * bx * 0.98, y = -0.05 * by;
      for (let j = 0; j < arr.length; j++) {
        arr[j].visible = on; if (!on) continue;
        const q = (j + 1) / segs, sway = Math.sin(t * 2.1 - j * 0.7 + i * 1.3) * 0.22 * q + pu * 0.12 * q;
        A.set(x, y, z);
        x += Math.cos(ph) * (0.05 + sway * 0.6) * L * 4; z += Math.sin(ph) * (0.05 + sway * 0.6) * L * 4; y -= L;
        x += Math.sin(t * 1.3 + i) * 0.02; B.set(x, y, z);
        placeRod(arr[j], A, B, 0.07 * (1 - q * 0.6));
      }
    });
  }
  return {g, set, M};
}

// =====================================================================================================
// 폴립 하나: 줄기(마디 4) + 몸통(꽃병 모양) + 입 둘레 촉수 10 가닥 + 옆구리의 메두사 싹(bud).
// base: 바닥의 뿌리 자리(V), h: 키(px), grow: 0..1, bud: 0..1(싹 크기), lean: 기울기(도)
// =====================================================================================================
const VASE = (() => {
  const pts = []; for (let i = 0; i <= 10; i++) { const s = i / 10; pts.push(new THREE.Vector2(0.12 + 0.32 * Math.sin(s * Math.PI * 0.85) + 0.02, s)); }
  return colorize(new THREE.LatheGeometry(pts, 20), (x, y) => grad([[0, PAL.rose], [0.6, PAL.coral], [1, '#FFC58F']], y));
})();
const HYPO = new THREE.ConeGeometry(0.22, 0.25, 14);
export function makePolyp(parent, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const M = {stalk: mat(o.stalk ?? '#C9577E', {roughness: 0.65}), body: mat('#FFFFFF', {roughness: 0.55, vertexColors: true}),
    tent: mat(o.tent ?? PAL.cream, {roughness: 0.55}), hypo: mat('#FF6F91', {roughness: 0.5}),
    bud: mat('#FFFFFF', {roughness: 0.4, vertexColors: true, opacity: 0.8, side: THREE.DoubleSide})};
  const stalk = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(unitCyl, M.stalk); g.add(m); stalk.push(m); }
  const body = new THREE.Mesh(VASE, M.body), hypo = new THREE.Mesh(HYPO, M.hypo); g.add(body, hypo);
  const tents = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(unitCylTaper, M.tent); g.add(m); tents.push(m); }
  const bud = new THREE.Mesh(BELL, M.bud); g.add(bud);
  const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Quaternion();
  function set(st) {
    const gr = clamp(st.grow ?? 1), al = st.alpha ?? 1; g.visible = gr > 0.01 && al > 0.01 && (st.visible ?? true); if (!g.visible) return;
    for (const m of Object.values(M)) { m.opacity = (m === M.bud ? 0.8 : 1) * al; m.transparent = m === M.bud || al < 1; }
    const h = (st.h ?? 160) * U * smooth(gr / 0.75 + 0.05), t = st.t ?? 0, lean = (st.lean ?? 0) * D2R, ph = st.phase ?? 0;
    const w = (st.w ?? 1) * U;
    P[0].copy(st.base);
    for (let k = 1; k <= 4; k++) { const s = k / 4, sw = Math.sin(t * 1.1 + ph + s * 2) * 0.06 * s;
      P[k].copy(st.base).add(new THREE.Vector3(Math.sin(lean + sw) * h * s, Math.cos(lean) * h * s, Math.sin(ph * 2) * 0.1 * h * s)); }
    for (let k = 0; k < 4; k++) placeRod(stalk[k], P[k], P[k + 1], 11 * w * (1 - k * 0.12));
    up.subVectors(P[4], P[3]).normalize(); q.setFromUnitVectors(Y, up);
    const bs = h * 0.42 * smooth((gr - 0.35) / 0.5);           // 몸통 크기(키의 0.42)
    body.visible = hypo.visible = bs > 1e-4;
    body.position.copy(P[4]); body.quaternion.copy(q); body.scale.set(bs, bs, bs);
    hypo.position.copy(P[4]).addScaledVector(up, bs * 1.08); hypo.quaternion.copy(q); hypo.scale.setScalar(bs);
    side.set(1, 0, 0).applyQuaternion(q);
    const tq = smooth((gr - 0.6) / 0.4), open = 0.55 + 0.15 * Math.sin(t * 1.7 + ph);
    tents.forEach((m, k) => { m.visible = tq > 0.01; if (!m.visible) return;
      const a = k / tents.length * Math.PI * 2 + ph; A.copy(P[4]).addScaledVector(up, bs * 0.95);
      const dir = new THREE.Vector3(Math.cos(a) * Math.sin(open * 1.6), Math.cos(open * 1.6), Math.sin(a) * Math.sin(open * 1.6)).applyQuaternion(q);
      B.copy(A).addScaledVector(dir, bs * 1.25 * tq); placeRod(m, A, B, 5 * w * (st.tw ?? 1)); });
    const bq = clamp(st.bud ?? 0); bud.visible = bq > 0.01;
    if (bud.visible) { bud.position.copy(P[2]).lerp(P[3], 0.6).addScaledVector(side, (st.budSide ?? 1) * (bq * 26 + 8) * U); bud.scale.setScalar(bq * 24 * U); bud.rotation.set(0, 0, (st.budSide ?? 1) * -0.9); }
  }
  return {g, set, top: () => P[4].clone()};
}

// 폴립 무리: 바닥을 기는 뿌리줄기(스톨론) 마디 사슬 + 폴립 여럿
export function makeColony(parent, n = 5, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const M = {st: mat(o.stolon ?? '#D9607F', {roughness: 0.7})};
  const segs = []; for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(unitCyl, M.st); g.add(m); segs.push(m); }
  const pol = []; for (let k = 0; k < n; k++) pol.push(makePolyp(g, o));
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  /** c: 가운데(V, 바닥), span: 너비(px), spread: 0..1(뿌리줄기가 가운데서 양옆으로 뻗음), grows[k]: 폴립 k 의 자람, buds[k], t */
  function set(st) {
    const al = st.alpha ?? 1; g.visible = al > 0.01 && (st.visible ?? true); if (!g.visible) return;
    M.st.opacity = al; M.st.transparent = al < 1;
    const sp = clamp(st.spread ?? 1), half = (st.span ?? 600) / 2, c = st.c, w = (st.w ?? 1);
    const pt = (u, out) => out.copy(c).add(new THREE.Vector3(u * half * U, 4 * U * w, Math.sin(u * 3.1 + 0.6) * 60 * U * w));
    segs.forEach((m, k) => { const u0 = (k / segs.length) * 2 - 1, u1 = ((k + 1) / segs.length) * 2 - 1;
      const vis = Math.abs((u0 + u1) / 2) < sp; m.visible = vis; if (!vis) return;
      pt(clamp(u0, -sp, sp), A); pt(clamp(u1, -sp, sp), B); placeRod(m, A, B, 9 * U * w); });
    pol.forEach((p, k) => { const u = n === 1 ? 0 : (k / (n - 1)) * 1.7 - 0.85, base = pt(u, new THREE.Vector3());
      const reach = Math.abs(u) <= sp + 0.02;
      p.set({base, h: (st.h ?? 170) * (0.75 + 0.4 * rnd(k + 11)) * w, grow: reach ? (st.grows?.[k] ?? 1) : 0, t: st.t, phase: k * 1.7, lean: (u * 14) + (rnd(k) - 0.5) * 10,
        bud: st.buds?.[k] ?? 0, budSide: k % 2 ? 1 : -1, alpha: al, w}); });
  }
  return {g, set, polyps: pol};
}

// 플라눌라: 길쭉한 알약 모양 애벌레(연두 → 노랑)
const PLAN = colorize(new THREE.CapsuleGeometry(0.35, 0.9, 6, 14), (x, y) => grad([[0, PAL.lime], [1, PAL.gold]], (y + 0.8) / 1.6));
export function makePlanula(parent) {
  const m = new THREE.Mesh(PLAN, mat('#FFFFFF', {roughness: 0.55, vertexColors: true})); parent.add(m);
  return {m, set(st) { m.visible = (st.alpha ?? 1) > 0.01; if (!m.visible) return; m.position.copy(st.pos); m.scale.setScalar((st.size ?? 40) * U);
    m.rotation.set(st.rx ?? 0, st.ry ?? 0, st.rz ?? 0); m.material.opacity = st.alpha ?? 1; m.material.transparent = (st.alpha ?? 1) < 1; }};
}

// 알·정자(작은 알갱이)
export function makeGametes(parent, n = 40) {
  const mE = mat(PAL.gold, {roughness: 0.5}), mS = mat('#F4F4F4', {roughness: 0.5});
  const ms = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(unitSph, i % 2 ? mS : mE); parent.add(m); ms.push(m); }
  /** src: 출발점(V), q: 0..1 퍼짐, r: 퍼지는 거리(px) */
  return {set(st) { const q = clamp(st.q ?? 0); ms.forEach((m, i) => { m.visible = q > 0.01 && q < 0.999 && (st.alpha ?? 1) > 0.01; if (!m.visible) return;
    const a = rnd(i) * Math.PI * 2, b = (rnd(i + 50) - 0.5) * 2.2, d = (st.r ?? 200) * U * q * (0.5 + 0.6 * rnd(i + 9));
    m.position.copy(st.src).add(new THREE.Vector3(Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d * 0.7 - q * q * 0.4, Math.sin(a) * Math.cos(b) * d));
    m.scale.setScalar((i % 2 ? 7 : 11) * U); }); }};
}

// =====================================================================================================
// 바다 무대: 바닥(무광) + 위에서 비스듬히 내려오는 햇빛 줄기(glowMat — 빛 에너지, HDR 에 찍힘) + 떠다니는 작은 알갱이
// =====================================================================================================
const ENV = group('env');
const floorMat = mat('#FFFFFF', {roughness: 0.92, vertexColors: true});
{
  const fg = colorize(new THREE.PlaneGeometry(40, 30, 40, 30), (x, y) => { const k = 0.5 + 0.5 * Math.sin(x * 1.7) * Math.cos(y * 1.3); return C(PAL.floor).lerp(C('#1D4A52'), k * 0.6); });
  fg.rotateX(-Math.PI / 2);
  const f = new THREE.Mesh(fg, floorMat); f.position.copy(V(540, 1190, -600)); ENV.add(f);
  // 바닥의 작은 돌
  for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat(i % 3 ? '#2A5A60' : '#3E6B62', {roughness: 0.9}));
    s.position.copy(V(-300 + rnd(i) * 1700, 1192, -900 + rnd(i + 40) * 1000)); s.scale.set((12 + rnd(i + 3) * 26) * U, (6 + rnd(i + 5) * 10) * U, (12 + rnd(i + 7) * 20) * U); ENV.add(s); }
}
const RAYS = [];
{
  const geo = new THREE.CylinderGeometry(0.5, 1.6, 1, 14, 1, true);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(geo, glowMat(PAL.ray, 0.22 + 0.08 * rnd(i), {opacity: 0.22})); ENV.add(m); RAYS.push(m); }
}
const SNOW = [];
{ const sm = flatMat('#DDF6FF', {opacity: 0.45}); for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(unitSph, sm); ENV.add(m); SNOW.push(m); } }
/** 바다 무대의 시간 변화(햇빛 줄기 흔들림, 알갱이 흐름). floor = 바닥 화면 y(px). */
export function setEnv(t, o = {}) {
  RAYS.forEach((m, i) => { const x = 120 + i * 170 + Math.sin(t * 0.3 + i) * 30;
    m.position.copy(V(x, 560, -300 - i * 60)); m.scale.set((40 + 30 * rnd(i + 1)) * U, 1500 * U, (40 + 30 * rnd(i + 1)) * U); m.rotation.set(0, 0, (14 + 4 * Math.sin(t * 0.2 + i)) * D2R);
    m.material.opacity = (o.rays ?? 1) * (0.14 + 0.06 * Math.sin(t * 0.7 + i * 2)); });
  SNOW.forEach((m, i) => { const y = 400 + ((rnd(i) * 900 + t * (8 + rnd(i + 2) * 10)) % 800);
    m.position.copy(V(rnd(i + 20) * 1080, y, -200 + rnd(i + 30) * 500)); m.scale.setScalar((3 + rnd(i + 40) * 4) * U); });
}

// =====================================================================================================
// 장면별 묶음
// =====================================================================================================
// 주무대(hook · essence · reverse · close): 큰 해파리 한 마리 + 바닥의 폴립 무리 + 싹에서 떨어져 나온 어린 해파리
const HERO = group('hero');
export const hero = {medusa: makeMedusa(HERO), colony: makeColony(HERO, 5), young: makeMedusa(HERO, {tentacles: 16, segs: 5, len: 1.4})};

// 생활사 고리(cycle): 플라눌라 → 폴립 무리 → 싹 → 다 자란 해파리, 알·정자
const RING = group('ring');
export const ring = {planula: makePlanula(RING), colony: makeColony(RING, 3), young: makeMedusa(RING, {tentacles: 14, segs: 5, len: 1.4}),
  adult: makeMedusa(RING), gametes: makeGametes(RING, 36), cyst: makeMedusa(RING, {tentacles: 0})};

// 확대(origin): 큰 해파리 한 마리
const SOLO = group('solo');
export const solo = {medusa: makeMedusa(SOLO, {tentacles: 32, segs: 8})};

// 병(history): 유리병 + 물 + 작은 해파리 셋 → 바닥에 폴립
const JAR = group('jar');
export const jar = (() => {
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3.2, 40, 1, true), mat('#CFEFFF', {roughness: 0.15, opacity: 0.16, side: THREE.DoubleSide}));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.5, 40), mat('#3FA9C9', {roughness: 0.3, opacity: 0.2}));
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 40), mat('#9FC9D6', {roughness: 0.3, opacity: 0.5}));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 0.28, 40), mat('#8C6A4A', {roughness: 0.7}));
  glass.userData.sortBias = -0.5; water.userData.sortBias = 0.5;
  JAR.add(glass, water, bottom, lid);
  const meds = [0, 1, 2].map(() => makeMedusa(JAR, {tentacles: 12, segs: 4, len: 1.3}));
  const col = makeColony(JAR, 3, {});
  return {glass, water, bottom, lid, meds, col,
    set(st) { const c = st.c, s = st.size * U; // size: 병 반지름(px)
      glass.position.copy(c); glass.scale.setScalar(st.size / 150); water.position.copy(c).add(new THREE.Vector3(0, -0.3 * st.size / 150, 0)); water.scale.setScalar(st.size / 150);
      bottom.position.copy(c).add(new THREE.Vector3(0, -1.6 * st.size / 150, 0)); bottom.scale.setScalar(st.size / 150);
      lid.position.copy(c).add(new THREE.Vector3(0, 1.72 * st.size / 150, 0)); lid.scale.setScalar(st.size / 150); void s; }};
})();

// 배(origin s03): 배가 바닷물(평형수)을 싣고 옮긴다 — 선체 + 갑판 집 + 속이 보이는 물탱크 + 바다 면
const SHIP = group('ship');
export const ship = (() => {
  const g = new THREE.Group(); SHIP.add(g);
  const shape = new THREE.Shape(); shape.moveTo(-2.6, 0); shape.lineTo(2.2, 0); shape.lineTo(2.9, 0.9); shape.lineTo(-2.8, 0.9); shape.lineTo(-2.6, 0);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 1.1, bevelEnabled: false}), mat('#E8554E', {roughness: 0.6}));
  hull.position.set(0, -0.9, -0.55);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 1.1), mat('#F2E6D0', {roughness: 0.7})); deck.position.set(0, 0.06, 0);
  const house = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.8), mat('#F7F4EE', {roughness: 0.6})); house.position.set(-1.7, 0.5, 0);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 16), mat(PAL.gold, {roughness: 0.6})); funnel.position.set(-1.7, 1.15, 0);
  const boxes = [0, 1, 2].map(i => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.8), mat(PAL.rainbow[(i * 2 + 1) % 6], {roughness: 0.7})); b.position.set(-0.4 + i * 0.85, 0.3, 0); return b; });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.16), mat('#58C7E6', {roughness: 0.3, opacity: 0.35})); tank.position.set(1.0, -0.5, 0.64); tank.userData.sortBias = 0.3;
  g.add(hull, deck, house, funnel, ...boxes, tank);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), mat('#1F6F8B', {roughness: 0.35, opacity: 0.55, side: THREE.DoubleSide})); sea.rotation.x = -Math.PI / 2; SHIP.add(sea);
  const tiny = [0, 1, 2].map(() => makeMedusa(g, {tentacles: 8, segs: 3, len: 1.2}));
  const drops = makeMedusa(SHIP, {tentacles: 8, segs: 3, len: 1.2}), drops2 = makeMedusa(SHIP, {tentacles: 8, segs: 3, len: 1.2});
  const flow = new THREE.Mesh(unitCyl, mat('#58C7E6', {roughness: 0.3, opacity: 0.5})); SHIP.add(flow);
  return {g, sea, tank, tiny, drops, drops2, flow, placeRod};
})();

// 세포(cell): 메두사의 세포(역할이 정해진 모양·색) → 폴립의 세포(다른 모양·색). 한 판의 세포 7 × 5.
const CELLS = group('cells');
export const cells = (() => {
  const list = [], typesA = [PAL.sky, PAL.pink, PAL.gold, PAL.lilac], typesB = [PAL.coral, PAL.mint, PAL.rose, PAL.lime];
  const geo = new THREE.SphereGeometry(0.5, 20, 12), nuc = new THREE.SphereGeometry(0.5, 12, 8);
  for (let i = 0; i < 35; i++) { const m = mat(typesA[i % 4], {roughness: 0.5}), mesh = new THREE.Mesh(geo, m), n = new THREE.Mesh(nuc, mat('#3B2A5A', {roughness: 0.6}));
    CELLS.add(mesh, n); list.push({mesh, n, m, a: C(typesA[i % 4]), b: C(typesB[(i * 3 + 1) % 4]), shapeA: i % 4, shapeB: (i * 3 + 1) % 4}); }
  const shape = (k, q) => [[1.6, 0.6, 0.7], [1.0, 1.0, 1.0], [0.75, 1.5, 0.75], [1.3, 0.55, 1.3]][k].map(v => v * q);
  /** c: 판 가운데(V), gap: 세포 간격(px), q(i): 세포 i 가 바뀐 정도 0..1, hi: 강조할 세포 번호 */
  function set(st) {
    list.forEach((e, i) => { const col = i % 7, row = Math.floor(i / 7), q = clamp(st.q(i)), pop = Math.sin(Math.PI * q) * 0.25;
      e.mesh.position.copy(st.c).add(new THREE.Vector3((col - 3) * st.gap * U, (row - 2) * st.gap * U * 0.9, (rnd(i) - 0.5) * 40 * U));
      const sa = shape(e.shapeA, 1), sb = shape(e.shapeB, 1), s = st.gap * 0.78 * U * (1 + pop);
      e.mesh.scale.set(lerp(sa[0], sb[0], q) * s * 0.62, lerp(sa[1], sb[1], q) * s * 0.62, lerp(sa[2], sb[2], q) * s * 0.62);
      e.mesh.rotation.set(0, 0, (rnd(i + 4) - 0.5) * 0.6);
      e.m.color.copy(e.a).lerp(e.b, q); e.n.position.copy(e.mesh.position).add(new THREE.Vector3(0, 0, s * 0.2)); e.n.scale.setScalar(s * 0.22); });
  }
  return {set, list};
})();

// 유전자(cell s17): 두 줄의 유전자 토막 — 불멸의 해파리 줄에는 DNA 를 고치고 지키는 토막(금색)이 더 많다(설명용 그림)
const GENES = group('genes');
export const genes = (() => {
  const rows = [[], []], gold = mat(PAL.gold, {roughness: 0.5}), plain = [PAL.sky, PAL.lilac, PAL.mint, PAL.pink].map(c => mat(c, {roughness: 0.6}));
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const patt = [[0, 1, 'g', 2, 'g', 'g', 3, 1, 'g', 0, 'g', 2], [0, 1, 'g', 2, 3, 1, 0, 'g', 2, 3]];
  patt.forEach((p, r) => p.forEach((k, i) => { const m = new THREE.Mesh(geo, k === 'g' ? gold : plain[k]); GENES.add(m); rows[r].push({m, g: k === 'g', i}); }));
  /** y0/y1: 두 줄의 화면 y, q: 0..1 나타남 */
  function set(st) { rows.forEach((row, r) => row.forEach((e, i) => { const x = 170 + i * 62, qq = smooth((st.q - i * 0.03) / 0.3);
    e.m.visible = qq > 0.01; e.m.position.copy(V(x, r ? st.y1 : st.y0, 0)); e.m.scale.set(54 * U, (e.g ? 64 : 48) * U * qq, 54 * U); e.m.rotation.set(0.25, 0.3, 0); })); }
  return {set, rows};
})();

// 복제(limit s18): 한 폴립 무리에서 나온 같은 무늬의 해파리 여럿
const CLONE = group('clones');
export const clones = {colony: makeColony(CLONE, 3), meds: [0, 1, 2, 3, 4].map(() => makeMedusa(CLONE, {tentacles: 14, segs: 5, len: 1.4}))};

// 물고기(limit s20): 몸통(늘인 공) + 꼬리 + 지느러미 + 눈
const FISH = group('fish');
export const fish = (() => {
  const g = new THREE.Group(); FISH.add(g);
  const bodyG = colorize(new THREE.SphereGeometry(1, 28, 16), (x, y) => grad([[0, '#F5F0E0'], [0.5, '#FFB347'], [1, '#FF7A3D']], (y + 1) / 2));
  const body = new THREE.Mesh(bodyG, mat('#FFFFFF', {roughness: 0.55, vertexColors: true})); body.scale.set(1.6, 0.85, 0.6);
  const tailS = new THREE.Shape(); tailS.moveTo(0, 0); tailS.lineTo(-1.1, 0.7); tailS.lineTo(-0.9, 0); tailS.lineTo(-1.1, -0.7); tailS.lineTo(0, 0);
  const tail = new THREE.Mesh(new THREE.ExtrudeGeometry(tailS, {depth: 0.12, bevelEnabled: false}), mat('#FF6B3D', {roughness: 0.6})); tail.position.set(-1.45, 0, -0.06);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 3), mat('#FF6B3D', {roughness: 0.6})); fin.position.set(0, 0.85, 0); fin.rotation.z = -0.5;
  const eyeW = new THREE.Mesh(unitSph, mat('#FFFFFF', {roughness: 0.4})), eye = new THREE.Mesh(unitSph, mat('#151518', {roughness: 0.3}));
  eyeW.position.set(1.05, 0.22, 0.42); eyeW.scale.setScalar(0.3); eye.position.set(1.12, 0.22, 0.52); eye.scale.setScalar(0.16);
  g.add(body, tail, fin, eyeW, eye);
  return {g, tail, prey: makeMedusa(FISH, {tentacles: 14, segs: 5, len: 1.4})};
})();

export {placeRod};
