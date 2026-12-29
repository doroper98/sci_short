// 126 메카질라 — 3D 무대: model3d.mjs 의 모형을 놓고 자세와 카메라를 정한다. 길이는 모두 미터이고 그릴 때만 U 배로 줄인다(렌더러의 AO·그림자 크기에 맞춤).
import {THREE, drawThree, mat, flatMat, glowMat} from '../../pipeline/render/three3d.mjs';
import * as B from './model3d.mjs';
import * as PL from './plasma3d.mjs';
export const {P, V, D2R, hullR, BOOST} = B, U = 0.25;
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.05, 400), root = new THREE.Group(); root.scale.setScalar(U); scene.add(root);
const add = m => (root.add(m), m), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const M = {tower: add(B.buildTower()), site: add(B.buildSite()), carriage: add(B.buildCarriage()), ropes: add(B.buildRopes()), booster: add(B.buildBooster()), link: add(B.buildLinkArm()), arms: [1, -1].map(s => { const a = add(B.buildArm(s)); a.userData.s = s; return a; })};
const ship = B.buildShip(); export const S = add(ship.group); export const hull = ship;
export const flames = B.ENG.map(e => { const f = B.buildFlame(); f.position.set(e[0], -0.2, e[1]); S.add(f); return f; });
export const plasma = PL.buildPlasma(); S.add(plasma);
M.booster.position.y = B.BOOST.base; M.booster.visible = false;
M.link.position.set(P.towerX + 2, 66, -(P.half + 1.2)); M.link.rotation.y = 62 * D2R;
/** 자세: h = 돌기가 레일 위로 뜬 높이[m], phi = 팔 벌림[rad], dip = 레일이 눌린 양, x·z·tilt = 기체의 어긋남, eng = 엔진 셋의 세기 0~1, t = 불꽃이 떨리는 시계 */
export function pose({h = 0, phi = 0, dip = 0, x = 0, z = 0, tx = 0, tz = 0, eng = [0, 0, 0], t = 0, rail = P.yRail, ship: on = true, phis = null, fold = 1} = {}) {
  const y = rail - dip; M.carriage.position.y = y; M.ropes.position.y = y + 1.2; M.ropes.scale.y = P.towerH - 1.8 - y; for (const a of M.arms) { const s = a.userData.s; a.position.set(P.pivotX, y, s * P.pivotZ); a.rotation.y = -s * (phis ? phis[s > 0 ? 0 : 1] : phi); }
  ship.flaps.forEach(f => f.set(fold)); S.visible = on; const py = y + h; S.rotation.set(tx, 0, tz); const off = V(0, P.pinY, 0).applyEuler(S.rotation); S.position.set(x - off.x, py - off.y, z - off.z);
  flames.forEach((f, i) => { const e = clamp(eng[i]); f.visible = e > 0.01; const w = 1 + 0.05 * Math.sin(t * 47 + i * 2) + 0.035 * Math.sin(t * 83 + i); f.scale.set(0.6 + 0.4 * e, (0.35 + 0.65 * e) * w, 0.6 + 0.4 * e); f.userData.parts.forEach((m, k) => { m.material.opacity = m.userData.o * Math.min(1, e * 1.6); }); f.userData.dm.forEach((m, k) => { m.position.y = -[1.6, 3.3, 5.0, 6.6][k] * (1 + 0.03 * Math.sin(t * 61 + k)); }); });
}
let PXK = 1, DIST = 100;
const RIGHT = V(1, 0, 0), UP = V(0, 1, 0);
/** 카메라: target 을 화면 자리 at 에 둔 채 yaw(0 = +z 쪽에서, 90 = +x 쪽에서)·pitch 로 본다. 길이는 미터 */
// 멀리서 볼 때는 가까운 면을 당겨 깊이 값의 정밀도를 지킨다(타일과 강판이 0.02 m 차이라 멀면 점점이 섞였다)
export function view({yaw = 0, pitch = 0, target = V(0, 0, 0), at = [540, 800], dist = 100, fov = 30, roll = 0} = {}) {
  cam.fov = fov; cam.near = dist > 280 ? dist * U * 0.4 : 0.05; if (cam.view) cam.clearViewOffset(); cam.aspect = 1080 / 1920; cam.updateProjectionMatrix(); PXK = 2 * Math.tan(fov / 2 * D2R) / 1920; DIST = dist;
  const dir = V(Math.sin(yaw * D2R) * Math.cos(pitch * D2R), Math.sin(pitch * D2R), Math.cos(yaw * D2R) * Math.cos(pitch * D2R)), T = target.clone().multiplyScalar(U), d = dist * U;
  cam.position.copy(T).addScaledVector(dir, d); cam.up.set(0, 1, 0); if (pitch > 88) cam.up.set(-1, 0, 0); cam.lookAt(T); cam.updateMatrixWorld(true);
  RIGHT.setFromMatrixColumn(cam.matrixWorld, 0); UP.setFromMatrixColumn(cam.matrixWorld, 1); cam.position.addScaledVector(RIGHT, -(at[0] - 540) * PXK * d).addScaledVector(UP, (at[1] - 960) * PXK * d); cam.updateMatrixWorld(true);
}
/** 원본 모형과 같은 자리의 카메라(비교 그림용) */
export function lookFrom(pos, target, fov = 30) { cam.fov = fov; if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.position.set(...pos).multiplyScalar(U); cam.up.set(0, 1, 0); cam.lookAt(V(...target).multiplyScalar(U)); cam.updateMatrixWorld(true); DIST = V(...pos).distanceTo(V(...target)); }
const PC = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.05, 400);
export function project(v) { PC.fov = cam.fov; PC.updateProjectionMatrix(); PC.position.copy(cam.position); PC.quaternion.copy(cam.quaternion); PC.updateMatrixWorld(true); const p = v.clone().multiplyScalar(U).project(PC); return [(p.x * 0.5 + 0.5) * 1080, (1 - (p.y * 0.5 + 0.5)) * 1920]; }
export const draw = (stage, o = {}) => drawThree(stage, scene, cam, {dof: 0, focus: DIST * U, ...o});

// ---- 공기의 흐름: 원기둥을 비켜 가는 흐름의 짧은 자취(카메라를 보는 띠, 물체에 가려진다). 뒤쪽에서는 흐름이 떨어져 나가므로 스러지게 한다 ----
const FL = {n: 84, m: 24}, flowMesh = (() => { const g = new THREE.BufferGeometry(), nv = FL.n * (FL.m + 1) * 2, ix = []; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.attributes.color.array.fill(1);
  for (let i = 0; i < FL.n; i++) for (let j = 0; j < FL.m; j++) { const a = (i * (FL.m + 1) + j) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1); const mt = flatMat('#A9C6DC'); mt.vertexColors = true; const m = new THREE.Mesh(g, mt); m.userData.lines = true; m.visible = false; root.add(m); return m; })();
const frac = x => x - Math.floor(x), h1 = (i, k) => frac(Math.sin(i * 91.7 + k * 47.3) * 43758.5453);
/** c = 기체 가운데(세계), 흐름은 아래에서 위로. t = 시계, a = 진하기. off 면 감춘다 */
export function flow(on, c = V(0, 0, 0), t = 0, a = 1) {
  flowMesh.visible = on && a > 0.01; if (!flowMesh.visible) return; flowMesh.geometry.attributes.color.array.fill(1); flowMesh.geometry.attributes.color.needsUpdate = true; const pos = flowMesh.geometry.attributes.position.array, nor = flowMesh.geometry.attributes.normal.array, R = P.R + 0.35, vw = V(0, 0, 0), T = V(0, 0, 0), W = V(0, 0, 0), eye = cam.position.clone().multiplyScalar(1 / U);
  for (let i = 0; i < FL.n; i++) { const x = (h1(i, 1) - 0.5) * 50, sd = h1(i, 2) > 0.72 ? 1 : -1, q = Math.pow(h1(i, 3), 1.3) * 8.5 + 0.12, y0 = -20 + 40 * frac(h1(i, 4) + t * (0.55 + 0.25 * h1(i, 5))), L = 11 + 5 * h1(i, 7);
    const at = y => { // 흐름함수 ψ = z (1 − R²/r²) = q 를 z 에 대해 푼다
      let z = Math.max(q, 0.2) + R; for (let k = 0; k < 14; k++) { const r2 = z * z + y * y, f = z * (1 - R * R / r2) - q, d = 1 - R * R / r2 + 2 * R * R * z * z / (r2 * r2); z = Math.max(0.05, z - f / Math.max(0.15, d)); } return z; };
    for (let j = 0; j <= FL.m; j++) { const y = y0 + (j / FL.m - 0.5) * L, z = at(y), z2 = at(y + 0.2); T.set(0, 0.2, sd * (z2 - z)).normalize(); W.set(c.x + x, c.y + y, c.z + sd * z); vw.subVectors(eye, W); const s = V(0, 0, 0).crossVectors(T, vw).normalize().multiplyScalar(0.06);
      const al = a * (sd > 0 && y > -4 ? 0.22 : 1) * Math.sin(Math.PI * j / FL.m) * smoothstep(-22, -14, y) * (1 - smoothstep(1, 8, y)) * (0.35 + 0.5 * h1(i, 6)), k = (i * (FL.m + 1) + j) * 2; for (const [o, g] of [[0, 1], [1, -1]]) { const u = (k + o) * 3; pos[u] = W.x + s.x * g; pos[u + 1] = W.y + s.y * g; pos[u + 2] = W.z + s.z * g; nor[u] = al; nor[u + 1] = 0; nor[u + 2] = 0; } } }
  flowMesh.geometry.attributes.position.needsUpdate = true; }
const smoothstep = (a, b, x) => { const q = clamp((x - a) / (b - a)); return q * q * (3 - 2 * q); };
// ---- 바다(바다로 방향을 돌리는 장면) ----
M.sea = add((() => { // 받침 원판과 같은 모양의 바다 원판: 물결은 정점 높이로
  const g = new THREE.Group(), R = 74, N = 96, K = 34, pos = [], ix = [], wave = (x, z) => 0.8 * Math.sin(x * 0.21 + z * 0.12) + 0.6 * Math.sin(z * 0.3 - x * 0.1) + 0.4 * Math.sin((x + z) * 0.55);
  for (let k = 0; k <= K; k++) for (let i = 0; i < N; i++) { const r = R * k / K, a = i / N * 2 * Math.PI, x = r * Math.cos(a), z = r * Math.sin(a); pos.push(x, wave(x, z), z); if (k < K) { const A = k * N + i, B = k * N + (i + 1) % N; ix.push(A, B, A + N, B, B + N, A + N); } }
  const base = pos.length / 3; for (let i = 0; i < N; i++) { const o = (K * N + i) * 3; pos.push(pos[o], pos[o + 1], pos[o + 2], pos[o], -9, pos[o + 2]); const A = base + i * 2, B = base + ((i + 1) % N) * 2; ix.push(A, B, A + 1, B, B + 1, A + 1); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ix); b.computeVertexNormals(); g.add(new THREE.Mesh(b, mat('#0A2230', {roughness: 0.6, side: THREE.DoubleSide}))); return g; })()); M.sea.position.set(156, -2.5, 0); M.sea.visible = false;
/** 보일 것 고르기 */
export function show({tower = true, site = true, link = true, arms = true, sea = false, booster = false} = {}) { M.tower.visible = M.carriage.visible = M.ropes.visible = tower; M.booster.visible = booster; M.arms.forEach(a => { a.visible = arms; }); M.site.visible = site; M.link.visible = link; M.sea.visible = sea; flowMesh.visible = false; M.earth.visible = false; plasma.visible = false; airMesh.visible = false; }

// ---- 대기권 진입: 다가오는 공기(짧은 획)와 지구의 가장자리 ----
/** 기체 좌표의 점을 세계로(미터) */
export const body = v => v.clone().applyEuler(S.rotation).add(S.position);
const airMesh = (() => { const N = PL.AIR.length, g = new THREE.BufferGeometry(), ix = []; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 24), 3)); for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 8 + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1); const mt = flatMat('#A9C6DC'); mt.vertexColors = true; const m = new THREE.Mesh(g, mt); m.userData.lines = true; m.visible = false; root.add(m); return m; })();
export function air(on, t = 0, a = 1) {
  airMesh.visible = on && a > 0.01; if (!airMesh.visible) return; const g = airMesh.geometry.attributes, pos = g.position.array, nor = g.normal.array, col = g.color.array, eye = cam.position.clone().multiplyScalar(1 / U), vb = PL.VB.clone().applyEuler(S.rotation);
  PL.AIR.forEach((q, i) => { const p = frac(q.ph + t * 0.42 * q.sp), x = PL.airAt(p), len = Math.max(1.1, 3.4 * clamp((x - 0.4) / 7)), O = body(q.o), A = O.clone().addScaledVector(vb, x), E = O.clone().addScaledVector(vb, x + len), s = V(0, 0, 0).crossVectors(vb, V(0, 0, 0).subVectors(eye, A)).normalize().multiplyScalar(0.1), h = 1 - clamp((x - 0.8) / 5), al = a * q.al * smoothstep(0, 0.14, p) * smoothstep(0.5, 1.5, x);
    for (let j = 0; j < 4; j++) for (const [o, sg] of [[0, 1], [1, -1]]) { const u = (i * 8 + j * 2 + o) * 3, f = j / 3; pos[u] = lerp3(A.x, E.x, f) + s.x * sg; pos[u + 1] = lerp3(A.y, E.y, f) + s.y * sg; pos[u + 2] = lerp3(A.z, E.z, f) + s.z * sg; nor[u] = al * (j === 0 || j === 3 ? 0.3 : 1); col[u] = lerp3(1, 1.5, h); col[u + 1] = lerp3(1, 0.72, h); col[u + 2] = lerp3(1, 0.7, h); } });
  for (const k of ['position', 'normal', 'color']) g[k].needsUpdate = true; }
const lerp3 = (a, b, u) => a + (b - a) * u;
/** 지구의 가장자리: 화면 뒤쪽의 큰 원호. 어두운 땅과 얇은 공기층 */
M.earth = (() => { const G = new THREE.Group(), R = 1500, N = 90, band = (r0, r1, c0, c1, mt) => { const p = [], n = [], c = [], ix = [], a = new THREE.Color(c0), b = new THREE.Color(c1); for (let i = 0; i <= N; i++) { const th = (i / N - 0.5) * 0.62; for (const [r, k] of [[r0, a], [r1, b]]) { p.push(r * Math.sin(th), r * Math.cos(th) - R, 0); n.push(0, 0, 1); c.push(k.r, k.g, k.b); } if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); mt.vertexColors = true; return new THREE.Mesh(g, mt); };
  const fl = () => flatMat('#ffffff', {opacity: 0.995}); G.add(band(R - 420, R - 60, '#050607', '#080B0E', fl()), band(R - 60, R - 6, '#080B0E', '#0D151B', fl()), band(R - 6, R, '#0D151B', '#2C4656', fl()));
  for (const [h, o] of [[6, 0.22], [14, 0.09], [30, 0.045]]) { const m = band(R, R + h, '#4A7088', '#000000', glowMat('#ffffff', 1)); m.material.opacity = o; G.add(m); } G.visible = false; root.add(G); return G; })();
/** 플라스마: 카메라 방향을 기체 좌표로 넘겨 옆으로 스치는 층이 더 밝게(얇은 빛나는 층을 비껴 보면 두껍다) */
export function glowPlasma(a, t) { const e = V(0, 0, 0).subVectors(cam.position.clone().multiplyScalar(1 / U), body(V(0, 26, 0))).normalize().applyQuaternion(S.quaternion.clone().invert()); const l = Math.hypot(e.x, e.z) || 1; plasma.userData.set(a, t, V(e.x / l, 0, e.z / l)); }
