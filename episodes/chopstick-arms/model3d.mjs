// 126 메카질라 — 모형의 기하. YK님의 "Catch arm comparison"(2026-11-17, build.js·sim.js)에서 출발해 이어 고쳤다.
// 이어받은 것: 미터 단위, 좌표(원점 = 받는 자리 중심선, +x = 탑에서 멀어지는 쪽), 탑·팔·기체의 배치 값(P), 육각 타일, 암 로컬 좌표(+X = 팔 길이, y = 0 이 레일 윗면).
// 고친 것(까닭은 brief.md '모델에서 고친 것'): 깊은 상자 트러스 팔, 열린 캐리지, 각재 K 브레이스 탑과 외장판, 연결 팔, 낮은 발사대, 둥근 코끝, 입체 타일과 톱니 경계,
//   용접 띠가 있는 강판, 뿌리 덮개가 있는 날개, 엔진 3 + 3, 포획 돌기. 회사 로고·글자는 넣지 않는다.
import {THREE, mat, glowMat} from '../../pipeline/render/three3d.mjs';
export const D2R = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, q) => a + (b - a) * q, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };
export const P = {
  R: 4.5, H: 52,                       // 기체 반지름, 높이 [m] (SpaceX 기체 페이지: 지름 9 m, 높이 52 m)
  yRail: 92, pivotX: -20.5, pivotZ: 6.8, Xc: 20.5,   // 원본 sim.js 의 배치 값
  pinY: 36.6,                          // 기체 바닥에서 포획 돌기 밑면까지(앞날개 바로 아래)
  phiOpen: 26 * D2R, towerX: -28.5, half: 6, towerH: 146,
};
P.faceZ = P.R - P.pivotZ;              // 팔의 안쪽 면(로컬 z, s = +1)
const rnd = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 13.7) * 43758.5453; return x - Math.floor(x); };

// ---- 합친 기하: 물체마다 메시 하나(정점 색) ---------------------------------------------------------------------------
const _c = new THREE.Color(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = V(0, 0, 0), YA = V(0, 1, 0);
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  rgb(h, k = 1) { _c.set(h); return [_c.r * k, _c.g * k, _c.b * k]; }
  add(g, m, color, k = 1) { const base = this.p.length / 3, pos = g.attributes.position, nor = g.attributes.normal, C = Array.isArray(color) ? color : this.rgb(color, k); _n.getNormalMatrix(m);
    for (let i = 0; i < pos.count; i++) { _v.fromBufferAttribute(pos, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(nor, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(...C); }
    if (g.index) for (const i of g.index.array) this.i.push(base + i); else for (let i = 0; i < pos.count; i++) this.i.push(base + i); return this; }
  quad(a, b, c, d, color) { const e = _v.subVectors(b, a).clone(), n = e.cross(V(0, 0, 0).subVectors(d, a)).normalize(), base = this.p.length / 3, C = Array.isArray(color) ? color : this.rgb(color); for (const q of [a, b, c, d]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(...C); } this.i.push(base, base + 1, base + 2, base, base + 2, base + 3); return this; }
  /** 두 점을 잇는 각재(w × h). up = 단면의 h 방향 */
  beam(a, b, w, h, color, up = YA, k = 1) { a = V(...a); b = V(...b); const y = V(0, 0, 0).subVectors(b, a), L = y.length(); y.normalize(); let z = up.clone().addScaledVector(y, -up.dot(y)); if (z.lengthSq() < 1e-6) z = V(1, 0, 0).addScaledVector(y, -y.x); z.normalize(); const x = V(0, 0, 0).crossVectors(y, z);
    _m.makeBasis(x.multiplyScalar(w), y.multiplyScalar(L), z.multiplyScalar(h)).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return this.add(UB, _m, color, k); }
  tube(a, b, r, color, k = 1, g = UC) { a = V(...a); b = V(...b); const d = V(0, 0, 0).subVectors(b, a), L = d.length(); _q.setFromUnitVectors(YA, d.normalize()); _m.compose(V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), _q, V(r, L, r)); return this.add(g, _m, color, k); }
  box(w, h, d, x, y, z, color, ry = 0, k = 1) { _q.setFromAxisAngle(YA, ry); _m.compose(V(x, y, z), _q, V(w, h, d)); return this.add(UB, _m, color, k); }
  ball(r, x, y, z, color, k = 1) { _m.makeScale(r, r, r).setPosition(x, y, z); return this.add(US, _m, color, k); }
  at(g, x, y, z, color, k = 1) { _m.makeTranslation(x, y, z); return this.add(g, _m, color, k); }
  mesh(material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); g.computeBoundingSphere(); return new THREE.Mesh(g, material); }
}
const UB = new THREE.BoxGeometry(1, 1, 1), UC = new THREE.CylinderGeometry(1, 1, 1, 12, 1), US = new THREE.SphereGeometry(1, 16, 10), UC24 = new THREE.CylinderGeometry(1, 1, 1, 28, 1);

// ---- 색(무광 회색 계열 — 원본의 회색 톤을 잇는다) ----
export const COL = {tower: '#B3AFA6', tower2: '#8F8B83', panel: '#6F6E6A', cap: '#C4C0B7', car: '#5A5853', arm: '#4E4C49', armHi: '#6E6B66', rail: '#C9C4BA', pad: '#1F1E1D', steel: '#D9D5CC', weld: '#A8A39A', tile: '#35332F', seam: '#131211', flap: '#2C2A28', pin: '#F0701E', dark: '#191817', bell: '#8E7E72', base: '#3F3D3A', base2: '#57544F', conc: '#8B8780'};
export const MAT = {
  matte: mat('#ffffff', {roughness: 0.78, vertexColors: true}), steelwork: mat('#ffffff', {roughness: 0.6, metalness: 0.25, vertexColors: true}),
  hull: mat('#ffffff', {roughness: 0.5, metalness: 0.55, vertexColors: true}), tile: mat('#ffffff', {roughness: 0.62, vertexColors: true}), bell: mat('#ffffff', {roughness: 0.5, metalness: 0.5, vertexColors: true, side: THREE.DoubleSide}),
};

// ---- 탑 ------------------------------------------------------------------------------------------------------------------------
export function buildTower() {
  const g = new Geo(), X = P.towerX, h = P.half, H = P.towerH, x0 = X - h, x1 = X + h, N = 22, bh = H / N, c = [[x0, -h], [x1, -h], [x1, h], [x0, h]];
  for (const [x, z] of c) { g.box(1.7, H, 1.7, x, H / 2, z, COL.tower); for (let k = 0; k <= N; k += 2) g.box(1.95, 0.5, 1.95, x, Math.max(0.3, k * bh), z, COL.tower2); }   // 이음 고리
  for (let k = 0; k < N; k++) { const y = k * bh, yt = y + bh;
    for (let f = 0; f < 4; f++) { const [ax, az] = c[f], [bx, bz] = c[(f + 1) % 4], mx = (ax + bx) / 2, mz = (az + bz) / 2, up = f % 2 ? V(1, 0, 0) : V(0, 0, 1);
      g.beam([ax, yt, az], [bx, yt, bz], 0.72, 0.62, COL.tower, up); g.beam([ax, y + 0.4, az], [mx, yt - 0.35, mz], 0.62, 0.5, COL.tower, up); g.beam([bx, y + 0.4, bz], [mx, yt - 0.35, mz], 0.62, 0.5, COL.tower, up);
      const n = f % 2 ? [0.12, 0, 0] : [0, 0, 0.12]; g.box(f % 2 ? 0.75 : 2.6, 1.25, f % 2 ? 2.6 : 0.75, mx, yt - 0.3, mz, COL.tower2); }   // 모이는 자리의 덧판
    // 안쪽: 승강로와 층마다 발판
    if (k % 2 === 1) { g.box(9.6, 0.16, 3.2, X, yt - 0.1, 3.0, COL.tower2, 0, 0.7); g.box(3.2, 0.16, 9.6, X + 2.6, yt - 0.1, 0, COL.tower2, 0, 0.7); }
  }
  for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]) g.box(0.35, H - 4, 0.35, X - 2.2 + dx, H / 2, dz - 1.4, COL.tower2, 0, 0.8);
  for (let k = 0; k < 44; k++) { const y = 2 + k * 3.25; for (const s of [-1.5, 1.5]) g.beam([X - 3.7, y, s - 1.4], [X - 0.7, y + (k % 2 ? 3.2 : 0), s - 1.4], 0.16, 0.16, COL.tower2, V(0, 0, 1), 0.75); }
  // 아래쪽 외장판(양 옆면과 뒷면)
  for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) for (const s of [1, -1]) { if (rnd(k * 4 + j, s) < 0.06 + (k > 5 ? 0.3 : 0)) continue; const w = (2 * h - 1.9) / 4; g.box(w - 0.1, bh - 0.95, 0.14, x0 + 0.95 + w * (j + 0.5), (k + 0.5) * bh, s * (h + 0.42), COL.panel, 0, 0.92 + 0.14 * rnd(k, j)); }
  // 꼭대기: 상자 방과 난간, 도르래
  g.box(14.4, 0.7, 14.4, X, H + 0.35, 0, COL.cap); g.box(13.4, 4.4, 13.4, X, H + 2.9, 0, COL.panel); g.box(14.6, 0.5, 14.6, X, H + 5.3, 0, COL.cap);
  for (let i = 0; i < 9; i++) { const u = -7 + i * 1.75; for (const s of [-7.1, 7.1]) { g.box(0.12, 1.3, 0.12, X + u, H + 6.2, s, COL.cap); g.box(0.12, 1.3, 0.12, X + s, H + 6.2, u, COL.cap); } }
  for (const s of [-7.1, 7.1]) for (const y of [6.2, 6.85]) { g.box(14.2, 0.1, 0.1, X, H + y, s, COL.cap); g.box(0.1, 0.1, 14.2, X + s, H + y, 0, COL.cap); }
  for (const s of [-1, 1]) { g.box(3.2, 1.1, 1.0, x1 + 1.6, H - 0.6, s * 2.6, COL.car); g.beam([x1, H - 5, s * 2.6], [x1 + 3, H - 1, s * 2.6], 0.4, 0.4, COL.car, V(0, 0, 1)); }
  // 캐리지가 타고 오르내리는 레일
  for (const s of [-1, 1]) { g.box(0.5, H - 6, 1.1, x1 + 1.05, H / 2, s * h, COL.tower2); g.box(1.1, H - 6, 0.5, x0 + 0.2, H / 2, s * (h + 1.05), COL.tower2); }
  return g.mesh(MAT.matte);
}
/** 기체에 연료를 넣는 연결 팔: 받을 때는 옆으로 비켜나 있다 */
export function buildLinkArm() {
  const g = new Geo(), n = 6, L = 21, top = 0, w = 1.9;
  for (const s of [-1, 1]) { g.beam([0, top, s * w], [L, top, s * w], 0.4, 0.4, COL.armHi); g.beam([0, -6.4, s * w * 0.8], [L * 0.55, -3.0, s * w], 0.4, 0.4, COL.armHi); g.beam([L * 0.55, -3.0, s * w], [L, -2.4, s * w], 0.36, 0.36, COL.armHi); g.beam([0, 0, s * w], [0, -6.4, s * w * 0.8], 0.45, 0.45, COL.armHi);
    const lo = x => x < L * 0.55 ? lerp(-6.4, -3.0, x / (L * 0.55)) : lerp(-3.0, -2.4, (x - L * 0.55) / (L * 0.45));
    for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n; g.beam([b, top, s * w], [b, lo(b), s * w], 0.26, 0.26, COL.armHi); g.beam(i % 2 ? [a, top, s * w] : [a, lo(a), s * w], i % 2 ? [b, lo(b), s * w] : [b, top, s * w], 0.24, 0.24, COL.armHi); }
    g.box(L, 0.08, 0.08, L / 2, 1.35, s * w, COL.cap); for (let i = 0; i <= 12; i++) g.box(0.08, 1.3, 0.08, L * i / 12, 0.75, s * w, COL.cap); }
  g.box(L, 0.18, 2 * w, L / 2, 0.15, 0, COL.car); g.box(3.4, 2.6, 3.2, L + 1.2, -0.6, 0, COL.armHi); g.box(1.6, 1.6, 2.2, L + 3.4, 0.4, 0, COL.car);
  return g.mesh(MAT.steelwork);
}
/** 캐리지: 탑을 감싸는 열린 틀 두 층 + 팔의 회전축. y = 0 이 레일 윗면 */
export function buildCarriage() {
  const g = new Geo(), X = P.towerX, o = P.half + 2.1, L = [1.2, -8.8], px = P.pivotX, pz = P.pivotZ, c = COL.car;
  for (const y of L) { for (const s of [-1, 1]) { g.beam([X - o + 2, y, s * o], [px, y, s * o], 0.95, 1.1, c); g.beam([X - o + 2, y, s * o], [X - o + 2, y, s * (P.half - 1.6)], 0.9, 1.0, c);
      g.beam([X + o, y, 0], [px, y, s * pz], 0.75, 0.85, c); g.beam([X + 2, y, s * o], [X + o, y, s * 3.2], 0.55, 0.6, c);
      for (const [x, z] of [[X + P.half + 1.4, s * P.half], [X - P.half, s * (P.half + 1.5)]]) { g.box(1.5, 2.1, 1.5, x, y, z, COL.armHi); for (const d of [-0.62, 0.62]) { _q.setFromUnitVectors(YA, V(0, 0, 1)); _m.compose(V(x - 0.2, y + d, z), _q, V(0.42, 1.8, 0.42)); g.add(UC, _m, COL.pad); } } }
    g.beam([X + o, y, -o], [X + o, y, o], 0.95, 1.1, c); }
  for (const s of [-1, 1]) { for (const [x, z] of [[X - o + 2.4, s * o], [X + o, s * o]]) g.beam([x, L[1], z], [x, L[0], z], 0.7, 0.7, c, V(1, 0, 0)); g.beam([X - o + 2.4, L[1], s * o], [X + o, L[0], s * o], 0.5, 0.5, c, V(0, 0, 1)); g.beam([X + o, L[1], s * o], [X + o, L[0], 0], 0.5, 0.5, c, V(1, 0, 0));
    _m.compose(V(px, -3.8, s * pz), new THREE.Quaternion(), V(0.62, 12.4, 0.62)); g.add(UC24, _m, COL.armHi); for (const y of L) { _m.compose(V(px, y, s * pz), new THREE.Quaternion(), V(1.25, 1.7, 1.25)); g.add(UC24, _m, c); }
    // 팔을 여닫는 전기 구동기
    g.tube([X + o + 0.4, -3.4, s * 2.4], [px + 2.2, -3.4, s * (pz - 1.4)], 0.42, COL.armHi); g.tube([X + o + 0.4, -3.4, s * 2.4], [lerp(X + o + 0.4, px + 2.2, 0.55), -3.4, s * lerp(2.4, pz - 1.4, 0.55)], 0.66, COL.car); }
  return g.mesh(MAT.steelwork);
}
/** 캐리지를 매다는 줄: 길이 1 로 만들어 두고 자세에 맞춰 늘인다(캐리지에서 탑 꼭대기까지) */
export function buildRopes() { const g = new Geo(); for (const z of [-3, -2.2, 2.2, 3]) g.tube([P.towerX + P.half + 2.4, 0, z], [P.towerX + P.half + 2.4, 1, z], 0.1, COL.pad); return g.mesh(MAT.steelwork); }

// ---- 아래쪽 로켓(슈퍼 헤비): 높이 72 m, 지름 9 m(회사 기체 페이지). 탑이 두 로켓을 쌓는 장면에만 나온다. 바닥 = y 0 ----
export const BOOST = {H: 72, base: 13.0};
export function buildBooster() {
  const G = new THREE.Group(), g = new Geo(), d = new Geo(), H = BOOST.H, R = P.R, yT = H - 3.6, RH = 1.83, nps = 72;
  for (let k = 0; k * RH < yT; k++) { const y0 = k * RH, y1 = Math.min(yT, y0 + RH), rows = [y0, y0 + 0.07, (y0 + y1) / 2, y1]; for (let j = 0; j < 4; j++) for (let i = 0; i <= nps; i++) { const ps = i / nps * 2 * Math.PI, pn = Math.floor(ps / (Math.PI / 6)), n = V(Math.cos(ps) + 0.012 * (rnd(k * 29 + pn, 3) - 0.5), 0.05 * (rnd(k, 4) - 0.5), Math.sin(ps)).normalize(); g.p.push(R * Math.cos(ps), rows[j], R * Math.sin(ps)); g.n.push(n.x, n.y, n.z); g.c.push(...g.rgb(j < 1 ? COL.weld : COL.steel, 0.9 + 0.1 * rnd(k, 6))); }
    const b = g.p.length / 3 - 4 * (nps + 1); for (let j = 0; j < 3; j++) for (let i = 0; i < nps; i++) { const a = b + j * (nps + 1) + i, c = a + nps + 1; g.i.push(a, c, a + 1, a + 1, c, c + 1); } }
  // 꼭대기: 위 기체의 불길이 빠져나가는 열린 격자 고리
  const ring = (y, h, r1 = R, r0 = R - 0.5) => g.at(new THREE.LatheGeometry([[r0, 0], [r1, 0], [r1, h], [r0, h], [r0, 0]].map(q => new THREE.Vector2(...q)), 64), 0, y, 0, COL.weld);
  ring(yT, 0.45); ring(H - 0.5, 0.5); const nT = 20, at = (i, y) => [(R - 0.25) * Math.cos(i / nT * 2 * Math.PI), y, (R - 0.25) * Math.sin(i / nT * 2 * Math.PI)]; for (let i = 0; i < nT; i++) { g.beam(at(i, yT + 0.4), at(i + 0.5, H - 0.45), 0.24, 0.24, COL.weld); g.beam(at(i + 1, yT + 0.4), at(i + 0.5, H - 0.45), 0.24, 0.24, COL.weld); }
  d.at(new THREE.SphereGeometry(R - 0.3, 40, 12, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 0.5, 1), 0, yT - 0.1, 0, COL.dark);
  // 격자 날개 셋(내려올 때 방향을 잡는 날개)
  for (const a of [0, 90, 270]) { const f = new Geo(), W = 5.4, L = 4.6, n = 7, h = 1.0, y = H - 10.5, c = COL.flap; for (let i = 0; i <= n; i++) { f.box(0.13, h, W, R + 0.9 + L * i / n, y, 0, c); f.box(L, h, 0.13, R + 0.9 + L / 2, y, -W / 2 + W * i / n, c); } for (const s of [-1, 1]) f.box(L + 0.2, h + 0.2, 0.22, R + 0.9 + L / 2, y, s * W / 2, COL.tile); f.box(0.24, h + 0.2, W, R + 0.9 + L, y, 0, COL.tile); f.box(1.6, 1.5, 1.7, R + 0.4, y, 0, COL.weld); const m = f.mesh(MAT.tile); m.rotation.y = a * D2R; G.add(m); }
  // 아래쪽 옆 덮개 넷과 세로 배관 덮개
  for (const a of [50, 130, 230, 310]) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); g.tube([(R + 0.2) * c, 1.5, (R + 0.2) * s], [(R + 0.2) * c, 19, (R + 0.2) * s], 0.75, COL.steel, 0.92); g.ball(0.75, (R + 0.2) * c, 19, (R + 0.2) * s, COL.steel, 0.92); }
  g.tube([(R + 0.12) * Math.cos(2.9), 20, (R + 0.12) * Math.sin(2.9)], [(R + 0.12) * Math.cos(2.9), yT - 2, (R + 0.12) * Math.sin(2.9)], 0.24, COL.steel);
  d.at(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.3, 48), 0, 0.2, 0, COL.dark);
  G.add(g.mesh(MAT.hull), d.mesh(MAT.matte)); return G;
}

// ---- 팔(암 로컬: +X = 길이, y = 0 이 레일 윗면, s = 어느 쪽 팔) -------------------------------------------------------------------
export const ARM = {top: 2.6, bot: -3.6, deep: -9.2, tip: 27.2, root: 3.4, z0: P.faceZ + 1.45, z1: P.faceZ + 4.3, rail0: 8.6, rail1: 30.2};
export function buildArm(s) {
  const g = new Geo(), A = ARM, zi = A.z0, zo = A.z1, Z = z => z * s, c = COL.arm;
  const nx = [A.root, 7.6, 11.6, 15.5, 19.4, 23.3, A.tip], lo = x => x < 12.2 ? lerp(A.deep, A.bot, (x - 0.4) / 11.8) : A.bot, hi = x => x < A.root + 4.2 ? lerp(1.0, A.top, clamp((x - 0.4) / (A.root + 3.8))) : A.top;
  const zz = (z, x) => z === zo ? lerp(1.4, zo, smooth(x / 9)) : lerp(-0.6, zi, smooth(x / 9));   // 뿌리에서는 회전축으로 모인다
  for (const z of [zi, zo]) { const pt = (x, y) => [x, y, Z(zz(z, x))];
    const xs = [0.4, ...nx]; for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; g.tube(pt(a, hi(a)), pt(b, hi(b)), 0.38, c); g.tube(pt(a, lo(a)), pt(b, lo(b)), 0.42, c); g.ball(0.44, ...pt(b, hi(b)), c); g.ball(0.48, ...pt(b, lo(b)), c); }
    g.tube(pt(0.4, hi(0.4)), pt(0.4, lo(0.4)), 0.46, c);
    for (let i = 0; i < nx.length; i++) { const x = nx[i]; g.tube(pt(x, hi(x)), pt(x, lo(x)), i === nx.length - 1 ? 0.34 : 0.27, c); if (i < nx.length - 1) { const n = nx[i + 1]; g.tube(pt(x, hi(x)), pt(n, lo(n)), 0.25, c); } }
    g.tube(pt(0.4, lo(0.4)), pt(A.root, hi(A.root)), 0.27, c); }
  for (let i = 0; i < nx.length; i++) { const x = nx[i], n = nx[i + 1]; for (const f of [hi, lo]) { g.tube([x, f(x), Z(zz(zi, x))], [x, f(x), Z(zz(zo, x))], 0.24, c); if (n) g.tube([x, f(x), Z(zz(i % 2 ? zi : zo, x))], [n, f(n), Z(zz(i % 2 ? zo : zi, n))], 0.19, c); } g.tube([x, hi(x), Z(zz(zi, x))], [x, lo(x), Z(zz(zo, x))], 0.17, c); }
  // 받침 레일: 상자 보 + 윗면 판 + 동체를 맞는 완충판, 트러스에 매단 받침대
  const zr = P.faceZ + 0.72, L = A.rail1 - A.rail0, xm = (A.rail1 + A.rail0) / 2;
  g.box(L, 1.15, 0.86, xm, -0.76, Z(zr), COL.armHi); g.box(L, 0.18, 1.12, xm, -0.09, Z(zr), COL.rail); g.box(L, 0.1, 0.9, xm, -1.36, Z(zr), COL.car); g.box(0.24, 1.5, 1.2, A.rail1, -0.7, Z(zr), COL.rail);
  for (let x = A.rail0 + 0.9; x < A.rail1 - 0.4; x += 1.62) { g.box(1.34, 0.86, 0.2, x, -0.78, Z(P.faceZ + 0.12), COL.pad); g.box(0.12, 0.95, 0.94, x + 0.81, -0.78, Z(zr), COL.car); }
  for (const x of nx.slice(2)) for (const d of [-0.55, 0.55]) { g.box(0.42, 0.42, 1.3, x + d, -0.7, Z(zr + 0.72), COL.car); }
  for (const x of nx.slice(2)) g.box(1.7, 1.1, 0.3, x, -0.7, Z(zi - 0.28), COL.car);
  // 윗면 점검 통로와 난간
  g.box(A.tip - 8, 0.1, 1.2, (A.tip + 8) / 2, A.top + 0.42, Z(zo - 0.75), COL.armHi); for (const y of [0.95, 1.5]) g.box(A.tip - 8, 0.06, 0.06, (A.tip + 8) / 2, A.top + y, Z(zo - 0.1), COL.rail); for (let x = 8; x <= A.tip + 0.01; x += (A.tip - 8) / 12) g.box(0.07, 1.1, 0.07, x, A.top + 0.95, Z(zo - 0.1), COL.rail);
  return g.mesh(MAT.steelwork);
}

// ---- 발사대와 바닥판(건축 모형처럼 둥근 받침 위) -----------------------------------------------------------------------------------
export function buildSite() {
  const g = new Geo(), Rb = 58, cx = -12;
  const pts = [[0, 0], [Rb - 0.8, 0], [Rb, -0.8], [Rb, -3.2], [Rb - 0.6, -3.8], [0, -3.8]].map(([r, y]) => new THREE.Vector2(r, y)); g.at(new THREE.LatheGeometry(pts.reverse(), 96), cx, 0, 0, COL.base);
  for (let i = -5; i <= 5; i++) { const z = i * 10, w = Math.sqrt(Math.max(0, (Rb - 1.5) ** 2 - z * z)); g.box(2 * w, 0.05, 0.12, cx, 0.02, z, COL.base2); const x = i * 10; g.box(0.12, 0.05, 2 * w, cx + x, 0.02, 0, COL.base2); }
  g.box(20, 1.6, 20, P.towerX, 0.8, 0, COL.conc);
  // 발사대: 낮은 콘크리트 덩어리, 가운데 구멍과 양쪽으로 트인 불길 도랑
  for (const s of [-1, 1]) { g.box(30, 11, 7.6, 0, 5.5, s * 10.6, COL.conc); g.box(30.6, 0.7, 8.2, 0, 11.3, s * 10.6, COL.cap); for (let i = -3; i <= 3; i++) g.box(0.5, 10.4, 0.4, i * 4.4, 5.4, s * 14.5, COL.base2); }
  g.box(6.2, 3.4, 14, 11.9, 9.3, 0, COL.conc); g.box(6.2, 3.4, 14, -11.9, 9.3, 0, COL.conc); g.box(6.6, 0.7, 14, 11.9, 11.3, 0, COL.cap); g.box(6.6, 0.7, 14, -11.9, 11.3, 0, COL.cap);
  const ring = [[5.2, 10.4], [8.7, 10.4], [8.7, 12.9], [7.9, 13.5], [5.6, 13.5], [5.2, 12.9], [5.2, 10.4]].map(([r, y]) => new THREE.Vector2(r, y)); g.at(new THREE.LatheGeometry(ring, 64), 0, 0, 0, COL.tower2);
  for (let i = 0; i < 20; i++) { const a = i * 18 * D2R; g.box(0.9, 1.0, 0.7, 6.0 * Math.cos(a), 13.8, 6.0 * Math.sin(a), COL.car, -a); }
  for (const s of [-1, 1]) g.quad(V(-4, 6.6, s * 6.4), V(4, 6.6, s * 6.4), V(4, 0.4, 0), V(-4, 0.4, 0), COL.pad);
  return g.mesh(MAT.matte);
}

// ---- 기체 ---------------------------------------------------------------------------------------------------------------------------
// 코: 접선 오자이브 + 둥근 끝(반지름 rn). 전체 높이가 52 m 가 되게 오자이브 반지름을 푼다.
const NY = 35.6, RN = 1.35; let RHO = 40; { let lo = 10, hi = 400; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, yc = NY + Math.sqrt((m - RN) ** 2 - (m - P.R) ** 2); if (yc + RN < P.H) lo = m; else hi = m; } RHO = (lo + hi) / 2; }
const YC = NY + Math.sqrt((RHO - RN) ** 2 - (RHO - P.R) ** 2), KT = (YC - NY) / (RHO - RN), YT = YC + RN * KT;   // 끝 공이 이어지는 높이
export const hullR = y => y <= NY ? P.R : y <= YT ? Math.sqrt(RHO * RHO - (y - NY) ** 2) - (RHO - P.R) : Math.sqrt(Math.max(0, RN * RN - (y - YC) ** 2));
const slope = y => (hullR(Math.min(P.H - 0.02, y + 0.02)) - hullR(y - 0.02)) / (Math.min(P.H - 0.02, y + 0.02) - y + 0.02);
const surf = (y, ps, off = 0) => { const r = hullR(y), k = y > NY ? slope(y) : 0, l = Math.hypot(1, k), n = V(Math.cos(ps) / l, -k / l, Math.sin(ps) / l); return {p: V(r * Math.cos(ps), y, r * Math.sin(ps)).addScaledVector(n, off), n}; };
/** 타일이 덮는 반각[도]: 옆 띠는 비워 두고(팔이 닿는 자리), 코와 뒷날개 뿌리에서는 넓어진다 */
const cover = y => 79 + 34 * smooth((y - 43.6) / 5) + 13 * smooth((15.5 - y) / 2.6) + 68 * smooth((y - 48.6) / 1.9);
export function buildShip() {
  const G3 = new THREE.Group(), hull = new Geo(), tiles = new Geo(), dark = new Geo();
  // 강판: 용접 띠가 있는 고리(1.83 m). 판마다 법선을 아주 조금 달리해 얇은 강판의 울렁임을 낸다
  const RH = 1.83, nps = 72; for (let k = 0; k * RH < P.H; k++) { const y0 = k * RH, y1 = Math.min(P.H, y0 + RH), sub = y0 > NY - 1 ? 5 : 2, rows = [y0, y0 + 0.07, ...Array.from({length: sub}, (_, i) => lerp(y0 + 0.07, y1, (i + 1) / sub))];
    for (let j = 0; j < rows.length; j++) for (let i = 0; i <= nps; i++) { const ps = i / nps * 2 * Math.PI, y = Math.min(P.H - 1e-3, rows[j]), q = surf(y, ps), pn = Math.floor(ps / (Math.PI / 6)), w = 0.012; q.n.x += w * (rnd(k * 31 + pn, 1) - 0.5) + 0.01 * Math.sin(ps * 9 + k); q.n.y += 0.05 * (rnd(k, 2) - 0.5) + 0.02 * Math.sin((y - y0) / RH * Math.PI * 2 + pn); q.n.normalize();
      hull.p.push(q.p.x, q.p.y, q.p.z); hull.n.push(q.n.x, q.n.y, q.n.z); hull.c.push(...hull.rgb(j < 1 ? COL.weld : COL.steel, 0.93 + 0.1 * rnd(k, 5))); }
    const b = hull.p.length / 3 - rows.length * (nps + 1); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nps; i++) { const a = b + j * (nps + 1) + i, c = a + nps + 1; hull.i.push(a, c, a + 1, a + 1, c, c + 1); } }
  // 방열 타일: 육각 판 하나하나가 기하다. 바탕(짙은 이음새) 위에 0.05 m 떠 있고, 색과 기울기가 조금씩 다르다
  const a = 0.215, dy = 1.5 * a, wT = Math.sqrt(3) * a; let ti = 0;
  { const nu = 64; let y = 0.1, prev = null; const ys = []; for (; y < P.H - 0.25; y += y > NY ? 0.3 : 0.8) ys.push(y); ys.push(P.H - 0.3, P.H - 0.15, P.H - 0.06, P.H - 0.002); const b0 = tiles.p.length / 3; for (const yy of ys) { const cv = Math.min(180, cover(yy)) * D2R; for (let i = 0; i <= nu; i++) { const q = surf(yy, lerp(-cv, cv, i / nu), 0.02); tiles.p.push(q.p.x, q.p.y, q.p.z); tiles.n.push(q.n.x, q.n.y, q.n.z); tiles.c.push(...tiles.rgb(COL.seam)); } }
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nu; i++) { const q = b0 + j * (nu + 1) + i, c = q + nu + 1; tiles.i.push(q, c, q + 1, q + 1, c, c + 1); } }
  { let y = 0.25, row = 0, n = Math.round(2 * Math.PI * P.R / wT); while (y < P.H - 0.12) { const r = hullR(y), k = y > NY ? slope(y) : 0; if (2 * Math.PI * r / n < 0.78 * wT) n = Math.max(6, Math.round(2 * Math.PI * r / wT * 0.92)); const dps = 2 * Math.PI / n, cv = (cover(y) > 179 ? 181 : cover(y) + 1.2 * Math.sin(y * 2.1)) * D2R, sx = dps * Math.max(r, 0.05) / wT;
      for (let i = 0; i < n; i++) { let ps = (i + (row % 2 ? 0.5 : 0)) * dps; if (ps > Math.PI) ps -= 2 * Math.PI; if (Math.abs(ps) > cv) continue; const q = surf(y, ps, 0.065), tx = V(-Math.sin(ps), 0, Math.cos(ps)), ty = V(0, 0, 0).crossVectors(q.n, tx).negate(); if (ty.y < 0) ty.negate();
        const sh = 0.86 + 0.26 * rnd(ti, 1) + (rnd(ti, 7) > 0.985 ? 0.25 : 0), C = tiles.rgb(COL.tile, sh), nn = q.n.clone().addScaledVector(tx, 0.035 * (rnd(ti, 2) - 0.5)).addScaledVector(ty, 0.035 * (rnd(ti, 3) - 0.5)).normalize(), b = tiles.p.length / 3; ti++;
        for (let e = 0; e < 6; e++) { const th = (e * 60 + 30) * D2R, u = Math.cos(th) * (a - 0.016) * sx, v = Math.sin(th) * (a - 0.016), pp = surf(clamp(y + v, 0, P.H - 0.01), ps + u / Math.max(0.3, r), 0.065), nr = surf(clamp(y + v, 0, P.H - 0.01), ps + u / Math.max(0.3, r)).n; tiles.p.push(pp.p.x, pp.p.y, pp.p.z); tiles.n.push(nr.x * 0.5 + nn.x * 0.5, nr.y * 0.5 + nn.y * 0.5, nr.z * 0.5 + nn.z * 0.5); tiles.c.push(...C); }
        for (let e = 1; e < 5; e++) tiles.i.push(b, b + e + 1, b + e); }
      y += dy / Math.hypot(1, k); row++; } }
  // 날개: 앞면(타일) 짙고 뒷면은 강판. 뿌리에는 길쭉한 덮개
  const flap = (pts, th) => { const sh = new THREE.Shape(); pts.forEach(([u, v], i) => sh[i ? 'lineTo' : 'moveTo'](u, v)); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: th, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3}); g.translate(0, 0, -th / 2); return g; };
  const flaps = [];
  // 뿌리 덮개(고정): 동체 곡면에서 솟아 접철 축까지 매끈하게 이어지고, 코 쪽으로 길게 스러진다(공개 사진의 앞날개 앞쪽 덮개처럼). 축은 곧고 동체는 볼록하므로 축을 동체 밖 off 만큼에 둔다.
  const root = (s, ps, yA, yB, yBot, yTip, off, wB, wL) => { const rA = hullR(yA) + off, rB = hullR(yB) + off, rh = y => rA + (rB - rA) * (y - yA) / (yB - yA), NYr = 90, NQ = 34, p = [], ix = [];
    const crest = y => y < yA ? Math.max(0, rh(yA) - hullR(yA)) * smooth((y - yBot) / (yA - yBot)) : y <= yB ? rh(y) - hullR(y) : (rh(yB) - hullR(yB)) * Math.pow(1 - (y - yB) / (yTip - yB), 2) * (1 + 2 * (y - yB) / (yTip - yB));
    for (let j = 0; j <= NYr; j++) { const y = lerp(yBot, yTip, j / NYr), h = crest(y), k = lerp(0.3, 1, Math.pow(clamp(h / off), 0.6)), r = hullR(y); for (let i = 0; i <= NQ; i++) { const q = i / NQ * 2 - 1, b = Math.pow(1 - q * q, 1.7), th = ps + s * (q < 0 ? q * wB : q * wL) * k / r, R = r + h * b - 0.09 * (1 - b); p.push(R * Math.cos(th), y, R * Math.sin(th)); } }
    for (let j = 0; j < NYr; j++) for (let i = 0; i < NQ; i++) { const a = j * (NQ + 1) + i, c = a + NQ + 1; if (s > 0) ix.push(a, c, a + 1, a + 1, c, c + 1); else ix.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const A = V(rA * Math.cos(ps), yA, rA * Math.sin(ps)), B = V(rB * Math.cos(ps), yB, rB * Math.sin(ps)); return {g, A, dir: B.clone().sub(A).normalize(), L: A.distanceTo(B)}; };
  const wing = (s, kind, ps, hinge, pts, th) => { const lee = new Geo(), wind = new Geo(), geo = flap(pts, th), pos = geo.attributes.position, nor = geo.attributes.normal, H0 = root(s, ps, ...hinge);
    for (let t = 0; t < pos.count; t += 3) { const L = [0, 1, 2].every(i => nor.getZ(t + i) * s < -0.9), T = L ? lee : wind, b = T.p.length / 3; for (let i = 0; i < 3; i++) { T.p.push(pos.getX(t + i), pos.getY(t + i), pos.getZ(t + i)); T.n.push(nor.getX(t + i), nor.getY(t + i), nor.getZ(t + i)); T.c.push(...T.rgb(L ? COL.steel : COL.flap, L ? 0.86 : 1)); } T.i.push(b, b + 1, b + 2); }
    const [u1] = pts.reduce((m, q) => q[0] > m[0] ? q : m), yb = pts[0][1], yt = pts[pts.length - 1][1]; for (let i = 1; i < 4; i++) lee.box(u1 * 0.86, 0.1, 0.06, u1 * 0.53, lerp(yb + 0.8, yt * 0.62, i / 4), -s * (th / 2 + 0.13), COL.weld);   // 강판 쪽 보강 띠
    const G = new THREE.Group(), H = new THREE.Group(), rb = th / 2 + 0.13; G.position.copy(H0.A); G.quaternion.setFromUnitVectors(V(0, 1, 0), H0.dir); H.add(lee.mesh(MAT.hull), wind.mesh(MAT.tile)); G.add(H); G3.add(G);
    { const fg = new Geo(); fg.at(new THREE.CylinderGeometry(rb, rb, H0.L, 28), 0, H0.L / 2, 0, COL.flap); for (const y of [0, H0.L]) fg.at(new THREE.SphereGeometry(rb, 24, 14), 0, y, 0, COL.flap); G.add(fg.mesh(MAT.tile)); }   // 접철 통: 어느 각도로 접혀도 날개 뿌리가 이 안에 있다
    { const cg = new Geo(); cg.at(H0.g, 0, 0, 0, COL.flap); G3.add(cg.mesh(MAT.tile)); }
    flaps.push({s, kind, set(q) { H.rotation.y = -s * lerp(kind === 'aft' ? 96 : 104, 134, q) * D2R; }}); };
  for (const s of [1, -1]) {
    wing(s, 'aft', s * 104 * D2R, [0.95, 13.4, 0.02, 18.5, 0.55, 1.9, 1.2], [[0, 0], [4.0, 0.55], [4.5, 1.35], [4.5, 7.7], [0, 12.45]], 0.5);
    wing(s, 'fwd', s * 116 * D2R, [38.75, 45.0, 37.7, 49.6, 0.62, 2.3, 1.1], [[0, 0], [3.4, 0.25], [3.9, 0.9], [3.9, 3.1], [0, 6.35]], 0.42);
    // 포획 돌기: 앞날개 바로 아래 양옆. 화면에서 찾기 쉽게 주황색(실제 색이 아님)
    const zc = s * (P.R + 0.45); dark.box(1.5, 0.3, 0.12, 0, P.pinY + 0.55, s * (P.R + 0.04), COL.car); }
  const pins = new Geo(); for (const s of [1, -1]) { pins.box(0.92, 0.42, 1.18, 0, P.pinY + 0.21, s * (P.R + 0.5), COL.pin); pins.box(0.7, 0.5, 0.7, 0, P.pinY + 0.62, s * (P.R + 0.25), COL.pin, 0, 0.8); }
  // 등 쪽 배관 덮개
  for (const d of [163, 197]) { const c = Math.cos(d * D2R) * (P.R + 0.12), z = Math.sin(d * D2R) * (P.R + 0.12); hull.tube([c, 2.4, z], [c, 34.6, z], 0.2, COL.steel); } for (let i = 0; i < 4; i++) hull.box(0.24, 0.5, 0.7, -P.R - 0.05, 20 + i * 2.6, (i % 2 ? 1 : -1) * 1.7, COL.weld);
  // 엔진부: 안쪽 어두운 벽과 노즐 여섯(가운데 셋, 둘레 셋)
  dark.at(new THREE.CylinderGeometry(P.R - 0.08, P.R - 0.08, 0.1, 48), 0, 2.6, 0, COL.dark); { const w = new THREE.CylinderGeometry(P.R - 0.07, P.R - 0.07, 2.6, 48, 1, true); dark.at(w, 0, 1.3, 0, COL.dark); }
  const bell = (r0, r1, h) => new THREE.LatheGeometry(Array.from({length: 13}, (_, i) => { const u = i / 12; return new THREE.Vector2(lerp(r0, r1, Math.pow(u, 0.62)), -h * u); }), 32), bells = new Geo(), sl = bell(0.24, 0.65, 1.55), vac = bell(0.3, 1.18, 2.4);
  for (let i = 0; i < 3; i++) { const e = ENG[i]; bells.at(sl, e[0], 1.35, e[1], COL.bell); bells.box(0.7, 0.9, 0.7, e[0], 1.75, e[1], COL.car); const b = (30 + i * 120 + 90) * D2R + Math.PI / 6 * 0; bells.at(vac, 2.95 * Math.cos(b), 2.35, 2.95 * Math.sin(b), COL.bell, 0.85); }
  { const cap = new THREE.SphereGeometry(0.42, 24, 6, 0, Math.PI * 2, 0, 0.5); tiles.at(cap, 0, P.H - 0.42 + 0.07, 0, COL.tile); }
  const mh = hull.mesh(MAT.hull), mt = tiles.mesh(MAT.tile), md = dark.mesh(MAT.bell), mp = pins.mesh(MAT.matte), mb = bells.mesh(MAT.bell); G3.add(mh, mt, md, mp, mb);
  flaps.forEach(f => f.set(1)); return {group: G3, hull: mh, tiles: mt, pins: mp, flaps, nTiles: ti};
}
export const ENG = [90, 210, 330].map(d => [0.98 * Math.cos(d * D2R), 0.98 * Math.sin(d * D2R)]);

// ---- 불꽃: 빛나는 것은 이것뿐(에너지). 심(희고 푸름) + 겉(주황), 충격파 마디. 정점 색이 검정으로 가면 스러진다 --------------------------------
export function buildFlame() {
  const mk = (R, L, col, pw, n = 30, m = 20) => { const p = [], no = [], c = [], ix = [], C = new THREE.Color(col); for (let j = 0; j <= n; j++) { const u = j / n, r = R * (0.92 + 0.55 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2)) * (1 - 0.72 * u ** 1.6), k = (1 - u) ** pw * smooth(u / 0.03 + 0.4); for (let i = 0; i <= m; i++) { const th = i / m * 2 * Math.PI; p.push(r * Math.cos(th), -L * u, r * Math.sin(th)); no.push(Math.cos(th), 0, Math.sin(th)); c.push(C.r * k, C.g * k, C.b * k); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const mt = glowMat('#ffffff', 1); mt.vertexColors = true; return new THREE.Mesh(g, mt); };
  const N = 9, G = new THREE.Group(), parts = Array.from({length: N}, (_, i) => { const u = i / (N - 1), c = new THREE.Color('#EEF0FF').lerp(new THREE.Color('#FFB46A'), smooth(u / 0.45)).lerp(new THREE.Color('#F2560E'), smooth((u - 0.35) / 0.65)); const m = mk(lerp(0.2, 1.12, u), lerp(8.5, 21, smooth(u)), c, lerp(1.0, 2.1, u)); m.userData.o = lerp(0.34, 0.055, Math.pow(u, 0.7)); m.material.opacity = m.userData.o; G.add(m); return m; });
  const dm = [1.6, 3.3, 5.0, 6.6].map((y, i) => { const g = new THREE.Group(); for (const [k, o] of [[1, 0.13], [0.72, 0.16], [0.42, 0.22]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), glowMat('#FFE9D2', 1)); m.scale.set((0.34 - i * 0.05) * k, (0.66 - i * 0.06) * k, (0.34 - i * 0.05) * k); m.material.opacity = o * (1 - i * 0.2); g.add(m); } g.position.y = -y; G.add(g); return g; });
  G.userData = {parts, dm}; return G;
}
