// 장면마다의 3D: 카메라, 배와 줄, 소리의 물결. 시각 t(초)만으로 모든 것이 정해진다(frame(t) 은 순서와 상관없이 같은 그림).
// frame(t) 은 덧그림(scenes.mjs)이 쓸 화면 자리 {이름: [x, y]} 를 돌려준다.
import {THREE, M, U, W, H} from './engine.js';
import {V, lerp, sm, cl, makeShip, makeSub, makePlane, makeBuoy, makeHead, SHIP} from './models.js';
import {Tow, Sheet, Fan, Bubbles, makeHose, makeShafts, HEX} from './parts.js';
import {seaH} from './sea.mjs';
import * as A from '../acoustics.mjs';
const up = (t, a, d = 0.5) => sm((t - a) / d), win = (t, a, b, d = 0.4) => up(t, a, d) * (1 - up(t, b, d)), ez = (t, a, b) => sm((t - a) / Math.max(1e-6, b - a)), D = Math.PI / 180;
const ez5 = (t, a, b) => { const x = cl((t - a) / Math.max(1e-6, b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
/** 열쇠 자세 사이를 부드럽게 잇는다: [[t, 값…], …] (단조 3차 에르미트) */
function keys(t, K) { const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, o = [];
  for (let k = 1; k < a.length; k++) { const s = (b[k] - a[k]) / h, s0 = i > 0 ? (a[k] - K[i - 1][k]) / (a[0] - K[i - 1][0]) : 0, s1 = i < n - 2 ? (K[i + 2][k] - b[k]) / (K[i + 2][0] - b[0]) : 0, m0 = i === 0 ? 0 : s0 * s <= 0 ? 0 : 2 * s0 * s / (s0 + s), m1 = i === n - 2 ? 0 : s1 * s <= 0 ? 0 : 2 * s1 * s / (s1 + s), u2 = u * u, u3 = u2 * u; o.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * m1); } return o; }
const B0 = [0.011, 0.0046, 0.0034], AMB = '#ff9a3c', WHITE = '#dfe9ee', COOL = '#58b4ff', GHOST = '#8fb6d6', KN = 6.2;

export class World {
  constructor(st) { this.st = st; const S = st.scene, add = o => { S.add(o); return o; };
    this.ship = add(makeShip()); this.sub = add(makeSub()); this.plane = add(makePlane()); this.buoy = add(makeBuoy()); this.head = add(makeHead()); this.hose = add(makeHose());
    this.tow = new Tow(); add(this.tow.g); this.sh = new Sheet(900, 900, 300, 300); add(this.sh.o); this.sv = new Sheet(900, 700, 300, 240); add(this.sv.o); this.f1 = new Fan(); this.f2 = new Fan(); add(this.f1.o); add(this.f2.o); this.bub = new Bubbles(); add(this.bub.o);
    this.shaft = add(makeShafts(900, 500)); this.lamp = new THREE.PointLight('#ff9a3c', 0, 60, 1.6); add(this.lamp); this.fill = new THREE.DirectionalLight('#9fc4d8', 0); add(this.fill, this.fill.target); this.all = [this.ship, this.sub, this.plane, this.buoy, this.head, this.hose, this.tow.g, this.sh.o, this.sv.o, this.f1.o, this.f2.o, this.bub.o, this.shaft]; }
  set(p) { this.p = p; return true; }
  // ---- 공통 ----
  base(t, {mode = 2, beta = 1, kd = 1, sky = 1, amp = 1, caus = 1, sun = [0.35, 0.82, 0.3], ocean = true, wake = 1, surf = 1, rip = 1, dim = 1} = {}) { for (const o of this.all) o.visible = false; U.uT.value = t; U.uMode.value = mode; U.uAmp.value = amp; U.uSky.value = sky; U.uCaus.value = caus; U.uSurfA.value = surf; U.uRip.value = rip; U.uBeta.value.set(...B0.map(x => x * beta)); U.uKd.value.set(0.03 * kd, 0.0125 * kd, 0.0085 * kd); U.uSun.value.set(...sun).normalize(); const oc = this.st.ocean; oc.visible = ocean && mode !== 3; oc.material.uniforms.uWake.value = wake; oc.material.transparent = surf < 1; oc.material.depthWrite = surf >= 1; oc.renderOrder = surf < 1 ? -5 : 0; this.lamp.intensity = 0; this.fill.intensity = 0; this.st.scene.environmentIntensity = 0.55; this.st.sun.intensity = 2.7; this.st.hemi.intensity = 1.25; this.hose.scale.setScalar(1); this.sh.o.material.depthTest = true; for (const k of [this.sh, this.sv]) { k.u.uHole.value.set(0, 0, 0, 0); k.u.uMask.value.w = 0; k.u.uFar.value = 0; k.u.uHalf.value.z = 0.25; } U.uObj.value = 0; U.uEnt.value.z = 0; U.uWet.value = 1; U.uShallow.value.setRGB(0.055, 0.33, 0.42).multiplyScalar(dim); this.Q = {}; }
  camera(px, py, pz, tx, ty, tz, fov = 40, {roll = 0, upv = null, cut = 0.8, near = 0.3, dy = 0} = {}) { const c = this.st.cam; c.fov = fov; c.near = near; c.far = 9000; c.up.copy(upv || V(0, 1, 0)); c.position.set(px, py, pz); c.lookAt(tx, ty, tz); if (roll) c.rotateZ(roll); if (dy) c.setViewOffset(W, H, 0, -dy, W, H); else c.clearViewOffset(); c.updateMatrixWorld(true); c.updateProjectionMatrix(); const f = c.getWorldDirection(new THREE.Vector3()); if (U.uMode.value === 1 && cut !== null) { U.uCutN.value.copy(f); U.uCutP.value.copy(c.position).addScaledVector(f, cut); } return f; }
  cutZ(z) { U.uCutN.value.set(0, 0, -1); U.uCutP.value.set(0, 0, z); }
  /** 배를 놓는다: (x, z) 자리, 뱃머리 방향 yaw(+x 에서 +z 쪽). 물결에 따라 조금 오르내린다 */
  putShip(t, x, z = 0, yaw = 0, amp = 1) { const s = this.ship, c = Math.cos(yaw), q = Math.sin(yaw), h = (a, b) => seaH(x + a * c - b * q, z + a * q + b * c, t, amp); let m = 0, pt = 0, rl = 0; for (const a of [-45, -25, 0, 25, 45]) { m += h(a, 0) / 5; pt += h(a, 0) * a / 4550; } rl = (h(0, 7) - h(0, -7)) / 14; s.visible = true; s.rotation.order = 'YXZ'; s.rotation.set(-rl * 0.5, -yaw, pt * 0.55); s.position.set(x, m * 0.45, z); s.updateMatrixWorld(true); for (const k of s.userData.props) k.rotation.x = t * 9 * (k.position.z > 0 ? 1 : -1); s.userData.radar.rotation.y = t * 1.6; this.st.ocean.material.uniforms.uShip.value.set(x, z, c, q); return s; }
  ap(v) { return this.ship.localToWorld(V(...v)); }
  /** 곧게 항해할 때 줄의 점들: 구멍 → 물속으로 비스듬히 → 수평 */
  line({lead = 170, arr = 250, depth = 60, sink = 0, wob = 0, t = 0} = {}) { const h = this.ap(SHIP.tow), P = [h.clone()], L = lead + arr, n = 84; let x = h.x, y = h.y; const dy = depth + h.y, dir = this.ship.localToWorld(V(-1, 0, 0)).sub(this.ship.localToWorld(V(0, 0, 0))).setY(0).normalize(); let s = 0, acc = 0; for (let i = 1; i <= n; i++) { const ds = i <= 24 ? 1 : (L - 24) / (n - 24), q = cl(acc / lead), g = dy / lead * 1.9 * (1 - q) ** 0.9 * (q < 1 ? 1 : 0) * (0.34 + 0.66 * sm(acc / 16)), a = Math.atan(g); s += Math.cos(a) * ds; y -= Math.sin(a) * ds; acc += ds; P.push(V(h.x + dir.x * s, Math.max(y, -depth * 1.02) + wob * Math.sin(s * 0.03 - t * 0.9) * sm(s / 60), h.z + dir.z * s + wob * 0.8 * Math.sin(s * 0.021 - t * 0.7 + 1) * sm(s / 60))); } return this.sinkLine(P, sink, 3.2, 2); }
  /** 줄이 물로 들어가는 자리에 물거품을 둔다 */
  enter(P, a = 1) { for (let i = 1; i < P.length; i++) if (P[i].y < 0) { const q = P[i - 1].y / (P[i - 1].y - P[i].y); U.uEnt.value.set(lerp(P[i - 1].x, P[i].x, q), lerp(P[i - 1].z, P[i].z, q), a, 0); return; } }
  /** 물속에서 볼 때: 물 밖으로 나간 줄의 끝은 수면에 가려 배와 떨어져 보인다. 고물 바로 아래까지 수면 밑에 붙여 그린다 */
  sinkLine(P, k, dep = 1.3, sf = 1.2) { if (k > 0) { const a = this.ap([-61.25, -Math.min(dep, 0.95), 0]), yA = -dep; P[0].lerp(a, k); for (let i = 1; i < P.length; i++) { const y = P[i].y, d = (y - yA) / sf, v = d > 30 ? yA : d < -30 ? y : y - sf * Math.log(1 + Math.exp(d)); P[i].y = lerp(y, v, k); } } return P; }
  at(name, v) { const q = v.clone().project(this.st.cam), c = v.clone().applyMatrix4(this.st.cam.matrixWorldInverse); this.Q[name] = [Math.round((q.x * 0.5 + 0.5) * W * 10) / 10, Math.round((0.5 - q.y * 0.5) * H * 10) / 10, c.z < 0 ? 1 : 0]; }
  frame(t) { const S = this.p.S; let id = Object.keys(S)[0]; for (const k in S) if (t >= S[k][0]) id = k; const o = this[id](t, this.p, S[id][0], S[id][1]) || {}; this.st.render(o); return this.Q; }

  // ---- hook: 배 뒤에서 물속으로 들어가, 밑에서 올려다보면 줄이 배보다 몇 배나 길다 ----
  hook(t, p, a) {
    const see = t > 1.35, hi = up(t, 1.0, 1.6); this.base(t, {mode: 0, sun: [-0.34, 0.66, 0.42], amp: lerp(0.8, 0.9, hi), sky: lerp(0.86, 0.6, hi), rip: lerp(1, 1.3, hi)}); const X = KN * t; this.putShip(t, X, 0, 0, 0.8); this.st.ocean.material.uniforms.uWake.value = lerp(1, 0.34, up(t, 1.6, 1.6)); if (see) this.st.ocean.material.depthWrite = false, this.st.ocean.renderOrder = -5;
    const k = keys(t, [[0, -88, 1.75, 15, -62.5, 4.9, -0.9, 45, 0], [0.8, -96, 11, 20, -65, 2.2, -0.6, 46, 0.02], [1.7, -126, 92, 40, -84, 0, 2, 47, 0.25], [3.0, -172, 540, 30, -160, 0, 2, 47, 0.85], [4.3, -178, 985, 4, -178, 0, 0, 47, 1], [9.4, -176, 930, -6, -176, 0, 0, 47, 1]]);
    const u = k[7], an = lerp(-49, -45, ez(t, 2, 9.4)) * D; this.camera(X + k[0], k[1], k[2], X + k[3], k[4], k[5], k[6], {upv: V(Math.cos(an) * u, 1 - u, Math.sin(an) * u).normalize(), dy: lerp(0, -128, sm((t - 1.2) / 2.4)), near: t < 2 ? 0.3 : 5});
    const L = this.towLine({lead: 120, arr: 250, depth: 60, wob: 0.5, t}), w = up(t, 2.6, 1.4); this.enter(L, 1); this.tow.g.visible = true;
    this.tow.set(this.st.cam, L, {split: 0.33, px: 3.6, pxA: 7.5, r: 0.055, dots: 26, col: see ? '#8d9aa2' : '#1b2328', colA: '#3d4a52', drawn: see ? lerp(0.05, 1, ez(t, 1.35, 4.2)) : 1, lit: i => w * (0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.6 - i * 0.42), 3)), hotK: 2.6});
    this.at('bow', this.ap([61, 0, 0])); this.at('stern', this.ap([-61, 0, 0])); this.at('tail', this.tow.P[this.tow.n]); this.at('hole', this.ap(SHIP.tow)); for (let k = 0; k < 4; k++) this.at('u' + k, this.tow.curve.getPointAt(Math.min(1, k * SHIP.L / 370)));
    return {sunAt: this.ship.position, shadowR: lerp(40, 90, hi), bloom: 0.32, exp: lerp(1.15, 1.2, hi)};
  }
}
// 장면 이름이 메서드 이름과 겹치는 것(line)은 아래에서 따로 붙인다
const SC = {};
SC.line = function (t, p, a) {
  if (t < p.l2) { // 옆에서 자른 면: 위는 공기, 아래는 물
    this.base(t, {mode: 1, beta: 0.8, sun: [0.3, 0.8, 0.5], amp: 0.34, sky: 0.85}); const X = KN * t, q = ez(t, a, p.l2); this.putShip(t, X, 0, 0, 0.34);
    this.camera(X + lerp(-75, -70, q), lerp(0.12, 0.05, q), 50, X + lerp(-58.5, -59, q), lerp(-0.6, -1.2, q), 0, lerp(38, 35, q)); this.cutZ(10.5); this.st.ocean.visible = false;
    this.tow.g.visible = true; this.tow.set(this.st.cam, this.towLine({lead: 130, arr: 250, depth: 60, t, wob: 0.15}), {split: 0.35, px: 6, pxA: 8, col: '#20292e'}); this.bub.set(this.ship.matrixWorld, 0.8, 50);
    const P = this.tow.P; this.at('hole', this.ap(SHIP.tow)); this.at('cable', P[3]); this.at('cable2', P[9]); this.at('prop', this.ap(SHIP.prop[1]));
    return {sunAt: this.ship.position, shadowR: 75, ray: 0.7, line: 0.045, snowBox: 50};
  }
  this.base(t, {mode: 2, beta: 0.55, kd: 0.25, caus: 0.7, ocean: false, sun: [0.25, 0.85, 0.42]}); const q = (t - p.l2) / (p.l6 + 0.8 - p.l2), h = this.hose, y = -7; h.visible = true; h.position.set(0, y, 0); h.rotation.set(0.25, 0, 0.0); h.updateMatrixWorld(true);
  const x = lerp(13.5, -6.5, q * 0.85 + 0.15 * ez(t, p.l2, p.l6)), dz = lerp(5.0, 6.6, ez(t, p.l2, p.l5)); this.camera(x + 3.9, y + 1.5, dz, x - 0.9, y + 0.15, 0, 42, {near: 0.1});
  const M_ = h.userData.mics, c = 9.5; M_.forEach((m, i) => { let l = 0; if (t < p.l5 - 0.3) l = Math.exp(-((((t - p.l3) * 7.5 - (13 - m.x)) / 2.2) ** 2)) * 0.9; const s = (t - p.l5) * c - (m.x + 16) * 0.9; if (t > p.l5 - 0.3) l = Math.max(l, Math.pow(0.5 + 0.5 * Math.cos(s / 7.6 * 6.2832), 4) * up(t, p.l5 - 0.3 + (m.x + 16) * 0.02, 0.5)); m.m.emissiveIntensity = l * 2.4; m.l = l; });
  const front = (t - p.l5 + 0.4) * c * 1.05; this.sh.o.position.set(0, y - 1.3, -10); this.sh.o.rotation.set(0, 0, 0); this.sh.o.scale.setScalar(0.1);
  this.sh.set([{x: 0, z: 0, amp: 0.20 * up(t, p.l5 - 0.3, 0.6), lam: 76, phase: (t - p.l5) * c / 7.6, kind: 'plane', dir: [0.9, 0.436], front: front * 10 - 160, tail: 1e6, color: AMB}], {rise: 4, sharp: 3.5});
  this.fill.intensity = 1.1; this.fill.position.set(x + 8, y + 6, 20); this.fill.target.position.set(x, y, 0); this.fill.target.updateMatrixWorld();
  const near = M_.reduce((b, m) => Math.abs(m.x - (x - 0.2)) < Math.abs(b.x - (x - 0.2)) ? m : b); this.at('mic', h.localToWorld(V(near.x, 0.5, 0))); this.at('micb', h.localToWorld(V(near.x, -0.5, 0)));
  return {sunAt: V(x, y, 0), shadowR: 14, ray: 0.8, bloom: 0.36, snowBox: 30, exp: 1.15};
};
// ---- sea: 빛과 전파는 금방 사라지고, 낮은 소리는 멀리 간다 ----
SC.sea = function (t, p, a, b) {
  const q = ez5(t, p.a3 - 0.5, p.a3 + 1.5), X = 40, y = -8; this.base(t, {mode: 1, beta: lerp(0.30, 0.22, q), kd: lerp(1.5, 0.8, q), sun: [-0.22, 0.9, 0.3], amp: 1.2, sky: 0.85, ocean: false}); const tt = (t - a) * 3; this.putShip(t, X + tt, 0, 0, 1.2);
  const cy = lerp(-34, -50, q), cx = lerp(34, -22, q), cz = lerp(440, 500, q); this.camera(cx + tt, cy, cz, cx + tt, cy, 0, 40, {dy: lerp(-20, -150, q)}); this.cutZ(9);
  this.tow.g.visible = true; const L = this.towLine({lead: 84, arr: 230, depth: 40, wob: 0.5, t}), sx = -6 + tt, sy = -106, lam = 21, c = 62, s0 = p.a3 + 0.1;
  this.tow.set(this.st.cam, L, {split: 0.27, px: 3.6, pxA: 7, dots: 24, lit: (i, v) => { const r = Math.hypot(v.x - sx, v.y - sy), f = (t - s0) * c; return f > r ? sm((f - r) / 20) * Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (r - f) / lam), 2) * Math.exp(-r / 420) : 0; }});
  this.sub.visible = q > 0.03; this.sub.position.set(sx + 34, sy, 0); this.sub.rotation.set(0, 0, 0); for (const k of this.sub.userData.props) k.rotation.x = -t * 5;
  // 세로 물결판: 지역 z → 세계 y
  const o = this.sv.o; o.rotation.set(-Math.PI / 2, 0, 0); o.position.set(tt, 0, -9); const mast = this.ap([13.7, 29, 0]); const r1 = win(t, p.a2 - 0.25, p.a3 + 0.2, 0.3);
  const fL = (t - s0) * c, fH = fL; this.sv.set([
    {x: sx - tt - 1, z: sy, amp: 0.8 * up(t, s0, 0.3), lam, phase: (t - s0) * c / lam, front: fL, decay: 420, color: '#ff8c2e'},
    {x: sx - tt - 1, z: sy, amp: 1.25 * up(t, s0, 0.3), lam: 5.2, phase: (t - s0) * c / 5.2, front: fH, decay: 17, color: '#ffe0a8'},
    {x: mast.x - tt, z: mast.y, amp: 1.1 * r1, lam: 12, phase: t * 3.2, front: (t - p.a2 + 0.3) * 120, decay: 130, color: COOL}], {sharp: 5.5, gain: 1});
  U.uObj.value = 0.36 * q; const sf = this.shaft; sf.visible = true; sf.position.set(tt, -250, -14); sf.userData.u.uA.value = 0.9 * up(t, p.a1 - 0.5, 0.6) * (1 - 0.75 * q); sf.userData.u.uDep.value = 34; this.sv.u.uHole.value.set(5, 0, 3, 0); this.fill.intensity = 2.6; this.fill.position.set(0, 120, 260); this.fill.target.position.set(0, -100, 0); this.fill.target.updateMatrixWorld();
  this.at('mast', mast); this.at('sub', V(sx, sy, 0)); this.at('arr', this.tow.P[this.tow.n * 0.33 | 0]); this.at('surf', V(cx + tt, 0, 30)); this.at('lo', V(sx + 60, sy + 100, 0)); this.at('hi', V(sx - 20, sy + 20, 0));
  return {sunAt: this.ship.position, shadowR: 90, ray: lerp(2.3, 0.7, q), line: 0.5, snowBox: 300, snow: 0.6, bloom: 0.36};
};
// ---- noise: 배 곁의 마이크는 배의 소음에 묻힌다 → 줄을 풀어 멀리 ----
export function noiseGeom(t, p) { const q = ez5(t, p.n4 - 0.25, p.n5 + 0.5); return {q, r: lerp(15, 300, q)}; }
SC.noise = function (t, p, a, b) {
  const {q, r} = noiseGeom(t, p), X = KN * (t - a); this.base(t, {mode: 2, beta: lerp(0.42, 0.55, q), kd: lerp(0.5, 0.45, q), amp: 0.8, sun: [0.3, 0.85, 0.35]}); this.putShip(t, X, 0, 0, 0.8);
  const y0 = -7.4, yd = -46, h = this.ap(SHIP.tow), my = lerp(y0, yd, sm(q * 1.4)), E = V(h.x - r, my, 0), ld = r * 0.55, P = [h]; for (let i = 1; i <= 50; i++) { const s = i / 50; P.push(V(h.x - r * s, h.y + (my - h.y) * (1 - (1 - s) ** lerp(2.0, 3.0, q)), 0)); } this.sinkLine(P, 1);
  const NS = [-98.6, -17.5, 30, -65.2, -4.6, -1, 46]; let k = NS; const end = [-61.6 - r - 24, yd + 17, 28, -61.6 - r + 5, yd - 2.5, 0, 44]; if (q > 0) { const s = NS; k = s.map((v, i) => lerp(v, end[i], sm(q * 1.0))); } const dr = (t - a) * 0.25 * (1 - q) + 1.2 * Math.sin((t - p.n5) * 0.25) * q;
  this.camera(X + k[0] + dr, k[1], k[2], X + k[3] + dr * 0.6, k[4], k[5], k[6], {near: 0.2, dy: lerp(-300, -240, q)}); this.fill.intensity = 5 * (1 - q); this.fill.position.set(X - 100, -40, 50); this.fill.target.position.set(X - 50, 0, 0); this.fill.target.updateMatrixWorld(); U.uObj.value = 1.1 * (1 - q);
  this.tow.g.visible = true; const g = A.ownNoise(r), s = up(t, p.n2 - 0.4, 0.8), hum = tt => Math.pow(0.5 + 0.5 * Math.cos(tt), 2), jit = 0.5 + 0.5 * Math.sin(t * 31) * Math.sin(t * 17 + 1), lam = 15, c = 13, ph = (t - p.n2) * c / lam;
  const split = lerp(0.5, 0.86, q), us = Array.from({length: 18}, (_, i) => { const u = 0.985 - i * lerp(1.45, 2.6, q) / (r * 1.02); return u > split + 0.01 ? u : 2; }); this.tow.set(this.st.cam, P, {split, px: 5, pxA: 11, dots: 18, us, r: 0.05, rA: 0.13, lit: (i, v) => s * (1 - g) * hum(6.2832 * (ph + (v.x - E.x) * 0.5 / lam)), hotK: 3, dim: q < 0.3 ? '#7d8a90' : '#8a5a2c'});
  this.bub.set(this.ship.matrixWorld, 0.66 * (1 - 0.5 * q), 75);
  const src = this.ap([-53, -4.7, 0]), sh = this.sh.o; sh.rotation.set(0, 0, 0); sh.scale.setScalar(1); const sy = lerp(-3.9, yd + 0.2, sm(q)); sh.position.set(X - 61 - 120, sy, 0);
  const on = up(t, p.n1 - 0.35, 0.5); this.sh.u.uMask.value.set(61 + 120 - 61.5, 11, 5, 1); this.sh.u.uFar.value = 0.028 * (1 - q); this.sh.set([{x: src.x - sh.position.x, z: 0, amp: 0.42 * on * lerp(1, 0.6, q) * (1 - sm(q / 0.03) * (1 - sm((q - 0.3) / 0.3))), lam: 6.2, phase: t * 3.1, front: (t - p.n1 + 0.4) * 60, decay: lerp(30, 90, q), color: WHITE, noise: 0.55}, {x: 0, z: 0, amp: (0.10 + 0.24 * sm(q * 1.2)) * s * (1 - sm(q / 0.02) * (1 - sm((q - 0.22) / 0.3))), lam, phase: ph, kind: 'plane', dir: [0.5, 0.866], front: (t - p.n2 + 0.8) * 90 - 160, color: '#ff8c2e'}], {rise: lerp(0.25, 0.5, q), sharp: 2.8});
  this.at('mic', this.tow.hyd[0]); this.at('prop', this.ap(SHIP.prop[1])); this.at('hole', h); return {sunAt: q < 0.5 ? this.ship.position : E, shadowR: 80, ray: 0.8, snowBox: 60, bloom: 0.34};
};
// ---- ears: 두 귀에 닿는 때가 조금 다르다 ----
SC.ears = function (t, p, a, b) {
  this.base(t, {mode: 3, ocean: false, sun: [-0.3, 0.75, -0.45]}); const s = 40, H_ = this.head; H_.visible = true; H_.scale.setScalar(s); H_.position.set(0, 0, 0); H_.rotation.set(0, 0, 0); const q = (t - a) / (b - a), yw = lerp(-18, 16, ez(t, a, b)) * D, R = lerp(30, 28, q);
  this.camera(-R * Math.cos(yw), 17, -R * Math.sin(yw), 1.2, 0.6, 0, 40, {near: 0.5, dy: 70});
  const th = 48 * D, dir = [-Math.cos(th), -Math.sin(th)], c = 9.5, T = 2.35, lam = 3.6, t0 = p.e1 - 0.3, eR = [-0.4, 3.2], eL = [-0.4, -3.2], hit = (e, tt) => { const u = (e[0] * dir[0] + e[1] * dir[1]); return tt - u / c; };   // 오른쪽 앞에서 온다
  const pk = u => { const g = u - Math.round(u / T) * T; return Math.exp(-((g / 0.26) ** 2)); }, on = up(t, t0, 0.5), slow = 1, tt = t - p.e3 + 0.35;
  const L = pk(hit(eL, tt)) * on, Rr = pk(hit(eR, tt)) * on; H_.userData.ears[0].emissiveIntensity = H_.userData.ears[1].emissiveIntensity = 0; this.Q.v = [L, Rr];
  const sh = this.sh.o; sh.rotation.set(0, 0, 0); sh.scale.setScalar(0.1); sh.position.set(6, -0.6, 4); const ox = -60, oz = -40;   // 판의 가운데에서 본 머리
  this.sh.set([{x: ox, z: oz, amp: 0.62 * on, lam: lam * 10 / 1.0, phase: (tt * c) / lam, kind: 'plane', dir, group: T * c / lam, env: (T / 0.26) ** 2, color: AMB, front: 1e6}], {rise: 2.5, sharp: 3});
  this.fill.intensity = 1.5; this.fill.position.set(-20, 18, 24); this.fill.target.position.set(0, 0, 0); this.fill.target.updateMatrixWorld(); this.st.sun.intensity = 1.6; this.st.hemi.intensity = 0.55; this.lamp.position.set(8, 3, 9); this.lamp.intensity = 90 * on * (0.5 + Rr);
  this.at('L', H_.localToWorld(V(-0.01, 0.0, -0.085))); this.at('R', H_.localToWorld(V(-0.01, 0.0, 0.085))); this.at('src', V(13, 0, 14)); this.at('head', V(0, 5.6, 0));
  return {sunAt: V(0, 0, 0), shadowR: 16, bloom: 0.34, exp: 1.2};
};
// ---- arrive / sum: 늘어선 마이크에 비스듬히 온 물결이 차례로 닿는다 ----
function arr(t, p, a, b, sum) {
  this.base(t, {mode: 2, beta: 0.5, kd: 0.30, ocean: false, caus: 0.25, sun: [0.3, 0.85, -0.2]}); const Y = -40, {N, d, th, other, lam, cv} = A.ARR, TT = p.S.sum[1] - p.S.arrive[0], q = (t - p.S.arrive[0]) / TT;
  this.camera(lerp(-7, 6, q), Y + 152, 137, lerp(-2.5, 2.5, q), Y, -8.5, 47, {near: 1, dy: -400});   // 줄은 화면 가로로, 소리는 위쪽(먼 쪽)에서
  const P = []; for (let i = 0; i <= 20; i++) { const x = lerp(80, -80, i / 20); P.push(V(x, Y + 0.25 * Math.sin(x * 0.06 + t * 0.8), 0.5 * Math.sin(x * 0.05 - t * 0.6))); } const mic = i => (i - (N - 1) / 2) * d;
  const s2 = sum ? win(t, p.m7, p.S.sum[1] + 9, 0.6) : 0, s1 = up(t, p.r2 - 0.4, 0.5) * (1 - s2);
  this.tow.g.visible = true; this.tow.set(this.st.cam, P, {split: -1, pxA: 13, dots: N, us: Array.from({length: N}, (_, i) => (80 - mic(i)) / 160), dotPx: 1.45, colA: '#34424b', dim: '#6d7a80', hot: s2 > 0.5 ? '#9fd0ff' : '#ffa040', hotK: 3.4, lit: i => cl(1.1 * Math.max(0, A.mic(i, t, th)) * s1 + 0.9 * Math.max(0, A.mic(i, t, other)) * s2)});
  const sh = this.sh.o; sh.rotation.set(0, 0, 0); sh.scale.setScalar(1); sh.position.set(0, Y - 2.4, 0); const W_ = (g, col, am) => ({x: 0, z: 0, amp: am, lam, phase: t * cv / lam, kind: 'plane', dir: [-Math.sin(g), Math.cos(g)], group: A.TP * cv / lam, env: (A.TP / 0.62) ** 2, color: col});
  this.sh.set([W_(th, '#ff8c2e', 0.85 * s1), W_(other, '#7fbdf0', 0.62 * s2)], {rise: 1.6, sharp: 4.5}); this.fill.intensity = 1.0; this.fill.position.set(20, Y + 60, 60); this.fill.target.position.set(0, Y, 0); this.fill.target.updateMatrixWorld();
  for (let i = 0; i < N; i++) this.at('m' + i, V(mic(i), Y, 0)); return {sunAt: V(0, Y, 0), shadowR: 60, ray: 0.35, snowBox: 80, bloom: 0.34};
}
SC.arrive = function (t, p, a, b) { return arr.call(this, t, p, a, b, false); };
SC.sum = function (t, p, a, b) { return arr.call(this, t, p, a, b, true); };
// ---- length: 물결보다 짧은 줄은 방향이 뭉개지고, 길수록 또렷하다 ----
export const LEN = {lam: 30, cv: 24, dir: 62 * D, L0: 14, L1: 150, d: 7};
export const lenAt = (t, p) => lerp(LEN.L0, LEN.L1, ez5(t, p.g5 - 0.1, p.g6 + 1.5));
SC.length = function (t, p, a, b) {
  this.base(t, {mode: 2, beta: 0.42, kd: 0.28, ocean: false, caus: 0.25, sun: [0.3, 0.85, -0.2]}); const Y = -40, L = lenAt(t, p), q = (t - a) / (b - a), g = ez5(t, p.g5 - 0.1, p.g6 + 1.5); this.camera(lerp(-10, 8, q), Y + lerp(160, 182, g), lerp(110, 128, g), lerp(6, 14, q), Y, -20, 47, {near: 1, dy: -330});
  const n = Math.max(3, Math.round(L / LEN.d) + 1), P = []; for (let i = 0; i <= 20; i++) P.push(V(lerp(L / 2, -L / 2, i / 20), Y, 34)); const ph = t * LEN.cv / LEN.lam, k = [Math.cos(LEN.dir), Math.sin(LEN.dir)], up_ = up(t, p.g1 + 0.1, 0.8);
  this.tow.g.visible = true; this.tow.set(this.st.cam, P, {split: -1, pxA: 9, dots: n, dotPx: 1.3, lit: (i, v) => Math.pow(0.5 + 0.5 * Math.cos(6.2832 * ((-v.x * k[0]) / LEN.lam - ph)), 2), hotK: 3});
  const sh = this.sh.o; sh.rotation.set(0, 0, 0); sh.scale.setScalar(1); sh.position.set(0, Y - 2, 34); this.sh.set([{x: 0, z: 0, amp: 0.5 * up_ * lerp(1, 0.55, up(t, p.g3, 1)), lam: LEN.lam, phase: ph, kind: 'plane', dir: [-k[0], k[1]], color: '#ff8c2e'}], {rise: 1.6, sharp: 2.4});
  const bm = up(t, p.g4 - 0.5, 0.8); this.f1.o.position.set(0, Y + 1.2, 34); this.f1.o.rotation.set(0, 0, 0); this.f1.o.scale.set(1, 1, -1); this.f1.set(x => A.beamT(x, LEN.dir, L, LEN.lam, Math.max(n, 8)), 102, {k: 0.95 * bm, color: '#ffb45e', fill: 0.3, edge: 0.8});
  const o = V(0, Y, 34); this.at('c', o); this.at('e0', P[20]); this.at('e1', P[0]); this.at('src', V(88 * k[0], Y, 34 - 88 * k[1]));
  // 물결 마루 두 줄의 자리(잣대): 진행 방향 직선 위에서 줄의 위쪽
  for (const j of [0, 1]) { const u = ((ph % 1) - 3 + j) * LEN.lam; const s = -18; this.at('w' + j, V(-k[0] * u + k[1] * s, Y - 1, 34 + k[1] * u + k[0] * s)); } return {sunAt: o, shadowR: 90, ray: 0.35, snowBox: 120, snow: 0.6, bloom: 0.34};
};
// ---- mirror: 왼쪽과 오른쪽을 가리지 못한다 → 방향을 틀면 가짜가 옮겨 간다 ----
export const MIR = {turn: -21 * D, lead: 34, arr: 110, br: 50 * D, rg: 136};
SC.mirror = function (t, p, a, b) {
  if (t >= p.i5 && t < p.i6 - 0.15) { // 고개를 돌려 다시 듣는 사람
    this.base(t, {mode: 3, ocean: false, sun: [-0.3, 0.75, -0.45]}); const s = 40, H_ = this.head; H_.visible = true; H_.scale.setScalar(s); H_.position.set(0, 0, 0); const yw = 46 * ez(t, p.i5 + 0.35, p.i5 + 1.45) * D; H_.rotation.set(0, -yw, 0); this.camera(-25, 13, 10.5, 0.6, -0.4, 0, 38, {near: 0.5, dy: 40});
    const c = 9.5, lam = 3.6, T = 2.0, sh = this.sh.o; sh.rotation.set(0, 0, 0); sh.scale.setScalar(0.1); sh.position.set(6, -0.6, 4); const th = 55 * D; this.sh.set([{x: -60, z: -40, amp: 0.55, lam: 36, phase: t * c / lam, kind: 'plane', dir: [-Math.cos(th), -Math.sin(th)], color: AMB, group: T * c / lam, env: 60}], {rise: 2.5, sharp: 3}); H_.userData.ears[0].emissiveIntensity = H_.userData.ears[1].emissiveIntensity = 0;
    this.fill.intensity = 1.5; this.fill.position.set(-20, 18, 24); this.fill.target.position.set(0, 0, 0); this.fill.target.updateMatrixWorld(); this.st.sun.intensity = 1.6; this.st.hemi.intensity = 0.55; this.lamp.position.set(8, 3, 9); this.lamp.intensity = 70; return {sunAt: V(0, 0, 0), shadowR: 16, bloom: 0.34, exp: 1.2}; }
  this.base(t, {mode: 0, sky: 0.55, amp: 0.8, surf: 1, sun: [0.45, 0.62, -0.55], rip: 1.3}); this.st.ocean.material.transparent = false; this.st.ocean.material.depthWrite = false; this.fill.intensity = 2.2; this.fill.position.set(0, 200, 60); this.fill.target.position.set(0, 0, 0); this.fill.target.updateMatrixWorld(); this.st.ocean.renderOrder = -5;
  // 배의 길: 곧게 가다가 왼쪽(-z)으로 조금 튼다. 줄의 점은 배가 지나간 길을 그대로 따른다
  const R = 105, tn = Math.abs(MIR.turn), sg = Math.sign(MIR.turn), sp = s => { if (s <= 0) return {x: s, z: 0, h: 0}; if (s < tn * R) return {x: R * Math.sin(s / R), z: sg * R * (1 - Math.cos(s / R)), h: sg * s / R}; const q = s - tn * R; return {x: R * Math.sin(tn) + q * Math.cos(tn), z: sg * (R * (1 - Math.cos(tn)) + q * Math.sin(tn)), h: sg * tn}; };
  const v = 6, Lt = MIR.lead + MIR.arr, t1 = p.i6 + 0.25, t2 = p.i8 + 0.45, far = tn * R + 61.6 + Lt + 12, S_ = t < t1 ? v * (t - t1) : far * ez5(t, t1 - 0.4, t2) + v * (t - t1), st = sp(S_ - 61.6), hd = sp(S_).h, sh = {x: st.x + 61.6 * Math.cos(hd), z: st.z + 61.6 * Math.sin(hd), h: hd}; this.putShip(t, sh.x, sh.z, sh.h, 0.7);
  const P = [this.ap(SHIP.tow)]; for (let i = 1; i <= 60; i++) { const s = Lt * i / 60, q = sp(S_ - 61.6 - s); P.push(V(q.x, -40 * sm(s / MIR.lead) + 2 * (1 - sm(s / 30)), q.z)); }
  const cI = i => P[Math.round(60 * (MIR.lead + i * MIR.arr) / Lt)], m0 = cI(0.5), e0 = cI(0.04), e1 = cI(1), ax = Math.atan2(e0.z - e1.z, e0.x - e1.x), br = MIR.br, rg = MIR.rg, ph0 = br - ax, gh = ax - ph0;
  // 먼 곳의 소리: 줄에서 본 방향(br)은 배가 틀어도 그대로다. 그래서 줄의 가운데를 따라 놓는다
  const sub = V(m0.x + rg * Math.cos(br), -60, m0.z + rg * Math.sin(br)), bent = Math.abs(sp(S_ - 61.6 - MIR.lead).h - sp(S_ - 61.6 - Lt).h), straight = 1 - sm(bent / 0.10), turned = t > t1 + 0.3; this.st.ocean.material.uniforms.uWake.value = lerp(0.04, 1, Math.min(straight, 1 - sm(Math.abs(hd - sp(S_ - 61.6 - Lt).h) / 0.09)));
  const dr = lerp(-10, 10, (t - a) / (b - a)); this.camera(m0.x + 30, 610, m0.z + dr - 4, m0.x + 90, 0, m0.z - 4, 47, {upv: V(1, 0, 0), near: 5, dy: -108});
  const lam = 24, c = 30, phs = t * c / lam; this.tow.g.visible = true; this.tow.set(this.st.cam, P, {split: MIR.lead / Lt, px: 5, pxA: 9, dots: 14, lit: (i, q) => Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (Math.hypot(q.x - sub.x, q.z - sub.z) / lam - phs)), 2) * up(t, p.i2 - 0.2, 0.5)});
  const on = up(t, p.i2 - 0.2, 0.6), on2 = up(t, p.i3 - 0.1, 0.5), gold = '#ffab50'; for (const [F, sd, k, col] of [[this.f1, 1, turned ? straight : on, gold], [this.f2, -1, turned ? straight * 0.75 : on2, turned ? '#8fb6d6' : gold]]) { F.o.position.set(m0.x, -30, m0.z); F.o.rotation.set(0, -ax, 0); F.o.scale.set(1, 1, sd); F.set(x => A.beamT(x, ph0, MIR.arr, 15, 24), rg * 1.16, {k, color: col, fill: 0.34, edge: 0.6}); }
  this.sub.visible = true; this.sub.position.set(sub.x, -12, sub.z); this.sub.rotation.set(0, 0.6, 0); const shh = this.sh.o; shh.rotation.set(0, 0, 0); shh.scale.setScalar(1); shh.position.set(sub.x, -34, sub.z); this.sh.set([{x: 0, z: 0, amp: 0.42 * on, lam, phase: phs, decay: 150, front: (t - p.i2 + 0.6) * 110 + (t > p.i5 ? 999 : 0), color: '#ff8c2e'}], {sharp: 3.5});
  const G = g => V(m0.x + rg * Math.cos(g), 0, m0.z + rg * Math.sin(g)); this.at('sub', sub); this.at('ghost', G(gh)); this.at('ghost0', G(-br)); this.at('mid', m0); this.at('e0', e0); this.at('e1', e1); this.at('bow', this.ap([61, 0, 0])); this.at('ship', this.ap([0, 0, 0])); this.Q.v = [straight, turned ? 1 : 0, ph0 / D];
  return {sunAt: V(sh.x, 0, sh.z), shadowR: 90, bloom: 0.34, exp: 1.12};
};
// ---- air: 초계기가 소노부이를 떨어뜨린다 ----
SC.air = function (t, p, a, b) {
  this.base(t, {mode: 1, beta: 1.0, kd: 1.0, amp: 0.55, sun: [-0.35, 0.75, 0.45], wake: 0, sky: 0.85}); const B = this.buoy, u = B.userData, drop = p.k1 + 0.95, hit = drop + 2.6, q = ez5(t, hit - 0.9, hit + 1.6), sea = (x, z) => seaH(x, z, t, 0.55);
  const px = lerp(-36, 200, (t - a) / 5.6), pz = -125; this.plane.visible = t < a + 6; this.plane.position.set(px, 44 + 0.8 * Math.sin(t), pz); this.plane.rotation.set(-0.05, 0.05, 0.02); B.visible = true; B.scale.setScalar(2.6);
  const bx = 0, bz = 0, fall = cl((t - drop) / (hit - drop)), y1 = lerp(41, 0, fall ** 1.1), inW = t > hit, yS = sea(bx, bz); u.can.visible = t > drop && t < hit + 0.05; u.can.position.set(lerp(-5, 0, sm(fall)) / 2.6, y1 / 2.6, lerp(-125, 0, sm(fall * 1.15)) / 2.6); u.can.rotation.set(0.12 * Math.sin(t * 2.4), 0, 0.14 * Math.sin(t * 2.1 + 1)); u.chute.scale.setScalar(0.3 + 0.7 * sm((t - drop) / 0.5));
  u.float.visible = inW; const bob = up(t, hit, 0.15), dip = -1.4 * Math.exp(-(t - hit) * 2.4) * Math.cos((t - hit) * 6) * bob; u.float.position.set(0, (yS + dip) / 2.6, 0); u.float.rotation.set(0.03 * Math.sin(t * 1.3), 0, 0.035 * Math.sin(t * 1.1 + 2)); const hd = 4.0 * ez5(t, hit + 0.15, hit + 1.5); u.hyd.visible = u.line.visible = inW; const fx = u.foot * -Math.sin(u.float.rotation.z), fz = u.foot * Math.sin(u.float.rotation.x), fy = (yS + dip) / 2.6 + u.foot + 0.05, hy = fy - hd / 2.6; u.hyd.position.set(fx * 0.3, hy, fz * 0.3); { const a0 = V(fx, fy, fz), b0 = V(fx * 0.3, hy + 0.3, fz * 0.3), dv = a0.clone().sub(b0); u.line.position.copy(a0).add(b0).multiplyScalar(0.5); u.line.scale.set(1.5, Math.max(0.01, dv.length()), 1.5); u.line.quaternion.setFromUnitVectors(V(0, 1, 0), dv.normalize()); u.line.visible = inW && hd > 0.3; }
  const cz = lerp(38, 40, q); this.camera(lerp(-7, -2.5, q), lerp(5.5, -0.4, q), cz, 0, lerp(8.5, -0.9, q), 0, 44, {near: 0.3, dy: lerp(0, -190, q)}); this.cutZ(1.1); if (this.st.cam.position.y < 0.45) this.st.ocean.visible = false;
  const lam = 6.5, c = 9, son = up(t, p.k4 - 1.0, 0.6), rad = up(t, p.k5 - 1.35, 0.3), HY = V(0, hy * 2.6, 0), l = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (HY.x * 0.9 / lam + t * c / lam)), 2) * son; u.hyd.userData.core.material.color.set('#ffb061').multiplyScalar(0.15 + 3 * l);
  const o = this.sv.o; o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(0.25); o.position.set(0, 0, 0.5); this.sv.set([{x: 0, z: 0, amp: 0.55 * son, lam: lam * 4, phase: t * c / lam, kind: 'plane', dir: [-0.94, 0.34], front: (t - p.k4 + 1.0) * 130 - 120, color: '#ff8c2e'}, null, {x: 0, z: (yS + 3.6) * 4, amp: 1.0 * rad, lam: 18, phase: t * 2.6, front: (t - p.k5 + 1.35) * 130, decay: 90, color: COOL}], {sharp: 3}); this.sv.u.uHole.value.set(1.2, yS * 4 + 1, 3, 0);
  this.at('buoy', V(0, yS + 2, 0)); this.at('hyd', HY); this.at('can', B.localToWorld(u.can.position.clone())); this.at('ant', V(0, yS + 4, 0)); this.at('plane', this.plane.position);
  return {sunAt: V(0, 0, 0), shadowR: 40, ray: 0.8, line: 0.05, snowBox: 40};
};
// ---- close: 긴 까닭 둘 ----
SC.close = function (t, p, a, b) {
  this.base(t, {mode: 0, sun: [-0.34, 0.66, 0.42], amp: 0.9, sky: 0.6, rip: 1.3}); this.st.ocean.material.depthWrite = false; this.st.ocean.renderOrder = -5; const X = KN * (t - a); this.putShip(t, X, 0, 0, 0.8); this.st.ocean.material.uniforms.uWake.value = 0.34; const q = ez(t, a, b);
  const an = -47 * D; this.camera(X + lerp(-166, -176, q), lerp(900, 960, q), 0, X + lerp(-166, -176, q), 0, 0, 47, {upv: V(Math.cos(an), 0, Math.sin(an)), dy: -72, near: 5}); const L = this.towLine({lead: 120, arr: 250, depth: 60, wob: 0.5, t}), lam = 44, c = 46, f = (t - p.c3 + 0.5) * 210 - 260, w = up(t, p.c3 - 0.4, 0.6); this.enter(L, 1);
  this.tow.g.visible = true; this.tow.set(this.st.cam, L, {split: 0.33, px: 3.6, pxA: 7.5, col: '#8d9aa2', colA: '#3d4a52', dots: 26, lit: (i, v) => w * Math.pow(0.5 + 0.5 * Math.cos(6.2832 * ((-(v.x - X) * 0.62 - v.z * 0.78) / lam - t * c / lam)), 3)});
  const s = this.sh.o; s.rotation.set(0, 0, 0); s.scale.setScalar(1); s.position.set(X - 190, -61, 0); const n = win(t, p.c2 - 0.3, p.c3 - 0.2, 0.4); this.sh.set([{x: 137, z: 0, amp: 1.0 * Math.max(n, 0.28 * up(t, p.c2, 0.5)), lam: 13, phase: t * 3, decay: 42, color: WHITE, noise: 0.5}, {x: 190, z: 0, amp: 0.42 * w, lam, phase: t * c / lam, kind: 'plane', dir: [-0.62, -0.78], front: f, color: '#ff8c2e'}], {sharp: 5, rise: 1});
  this.at('stern', this.ap([-58, 0, 0])); const P = this.tow.P, n_ = this.tow.n; this.at('a0', P[n_ * 0.36 | 0]); this.at('a1', P[n_]); this.at('am', P[n_ * 0.68 | 0]); this.at('bow', this.ap([61, 0, 0])); this.at('hole', this.ap(SHIP.tow));
  return {sunAt: this.ship.position, shadowR: 90, bloom: 0.32, exp: 1.2};
};
// ---- ending: 고요한 물속, 멀어지는 배, 천천히 빛나는 마이크 ----
SC.ending = function (t, p, a, b) {
  this.base(t, {mode: 2, beta: 0.62, kd: 0.62, sun: [0.42, 0.72, 0.05], amp: 0.7, sky: 0.7, dim: 0.72}); const q = (t - a) / (b - a), e = ez(t, a, b), X = KN * (t - a); this.putShip(t, X + 20, 0, 0, 0.7);
  const L = this.towLine({lead: 130, arr: 250, depth: 30, wob: 0.9, t, sink: 1}), tx = L[L.length - 1].x; this.camera(tx + lerp(-16, -25, e), -30 + lerp(-5.5, -8.5, e), lerp(17, 25, e), tx + lerp(44, 62, e), -30 + lerp(5, 9, e), lerp(-3, 1, e), 46, {near: 0.2});
  const lam = 60, c = 13, on = up(t, p.z1 + 0.2, 2.5), am = on * (1 - 0.0 * q); this.tow.g.visible = true; this.tow.set(this.st.cam, L, {split: 0.35, px: 3, pxA: 6.5, rA: 0.34, r: 0.05, dots: 52, dotPx: 1.15, lit: (i, v) => am * Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (((v.x - tx) * 0.9 + v.z * 0.4) / lam - (t - a) * c / lam * -1)), 4), hotK: 2.6});
  this.at('tail', L[L.length - 1]); return {sunAt: V(tx + 40, -30, 0), shadowR: 60, ray: 1.0, bloom: 0.38, snowBox: 70, snow: 1.2};
};
World.prototype.towLine = World.prototype.line; for (const k in SC) World.prototype[k] = SC[k];
