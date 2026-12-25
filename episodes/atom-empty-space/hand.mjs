// 121 원자의 빈 공간 — 손 메시. 손바닥 뼈대·손가락 마디·손목을 캡슐로 놓고 부드러운 합(smooth min)으로 이은 뒤
// 표면 그물(surface nets)로 한 번 굳힌다. 단위 cm: u = 손목 → 손끝, v = 엄지 쪽, h = 책상에서의 높이(h = 0 이 책상 면).
// 메시 좌표는 (x, y, z) = (−u, h, v) · S — 손가락이 화면 왼쪽, 엄지가 보는 이 쪽인 오른손(손등이 위).
import {THREE} from '../../pipeline/render/three3d.mjs';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** 굵기가 바뀌는 캡슐까지의 거리. */
function cap(px, py, pz, A, B, ra, rb) {
  const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2], ax = px - A[0], ay = py - A[1], az = pz - A[2];
  let t = (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = ax - bx * t, dy = ay - by * t, dz = az - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}
// 점 = [u, v, h]. 손가락: 손허리 끝(MCP) → 첫 마디(PIP) → 끝 마디(DIP) → 손끝. 손끝은 h = 반지름 이라 책상에 닿아 있다.
export const FINGERS = [
  {name: 'index', p: [[9.5, 2.9, 2.35], [13.6, 3.9, 2.35], [15.9, 4.4, 1.5], [17.7, 4.75, 0.72]], r: [1.04, 0.9, 0.8, 0.7]},
  {name: 'middle', p: [[9.9, 0.85, 2.5], [14.6, 1.2, 2.5], [17.2, 1.35, 1.55], [19.1, 1.45, 0.74]], r: [1.08, 0.92, 0.82, 0.72]},
  {name: 'ring', p: [[9.4, -1.2, 2.35], [13.8, -1.7, 2.35], [16.2, -2.0, 1.5], [18.0, -2.2, 0.72]], r: [1.02, 0.88, 0.78, 0.69]},
  {name: 'pinky', p: [[8.5, -3.0, 2.0], [11.9, -4.3, 1.95], [13.7, -4.95, 1.25], [15.2, -5.45, 0.62]], r: [0.92, 0.76, 0.67, 0.6]},
];
export const THUMB = {name: 'thumb', p: [[2.6, 2.4, 1.9], [6.0, 5.1, 1.75], [9.0, 6.7, 1.2], [11.2, 7.3, 0.8]], r: [1.55, 1.12, 0.95, 0.78]};
const PALM = [
  [[0.4, 1.5, 2.1], [9.3, 2.7, 2.15], 1.45, 1.2], [[0.3, 0.4, 2.2], [9.6, 0.8, 2.3], 1.5, 1.22],
  [[0.3, -0.6, 2.15], [9.2, -1.1, 2.2], 1.5, 1.18], [[0.4, -1.5, 2.0], [8.2, -2.8, 1.9], 1.4, 1.1],
  [[1.6, 2.2, 1.75], [5.4, 3.9, 1.7], 1.5, 1.35],
];
const ARM = [[[0.6, 1.0, 2.25], [-6, 1.2, 2.7], 1.72, 1.95], [[0.6, -1.0, 2.25], [-6, -1.2, 2.7], 1.72, 1.95], [[-6, 1.2, 2.7], [-22, 1.1, 3.6], 1.95, 1.9], [[-6, -1.2, 2.7], [-22, -1.1, 3.6], 1.95, 1.9]];

function sdf(u, v, h) {
  let palm = 1e9;
  for (const [a, b, r0, r1] of PALM) palm = smin(palm, cap(u, v, h, a, b, r0, r1), 1.3);
  for (const [a, b, r0, r1] of ARM) palm = smin(palm, cap(u, v, h, a, b, r0, r1), 1.6);
  let d = palm;
  for (const f of [...FINGERS, THUMB]) {
    // 멀리 있는 손가락은 건너뛴다(속도)
    let g = 1e9;
    for (let i = 0; i < 3; i++) g = smin(g, cap(u, v, h, f.p[i], f.p[i + 1], f.r[i], f.r[i + 1]), 0.35);
    // 손가락 뿌리 마디(주먹 관절)의 도톰한 봉우리
    if (f.name !== 'thumb') { const m = f.p[0]; g = smin(g, Math.hypot((u - m[0]) * 0.8, v - m[1], h - m[2] - 0.45) - 0.8, 0.8); }
    d = smin(d, smin(palm, g, f.name === 'thumb' ? 1.5 : 0.95), 0.14);
  }
  return d;
}
const SKIN = '#C99A7C', NAIL = '#E9C9B6', FOLD = '#A9775C';
/** 색: 살 — 관절 위 주름은 조금 어둡게, 손톱은 밝게. */
function tint(u, v, h, c, cs) {
  let k = 0, nail = 0;
  for (const f of [...FINGERS, THUMB]) {
    for (const j of [1, 2]) { const m = f.p[j], n = f.p[j + 1], L = Math.hypot(n[0] - m[0], n[1] - m[1]), s = ((u - m[0]) * (n[0] - m[0]) + (v - m[1]) * (n[1] - m[1])) / L, w = Math.abs(-(u - m[0]) * (n[1] - m[1]) + (v - m[1]) * (n[0] - m[0])) / L;
      if (w < f.r[j] && h > m[2]) k = Math.max(k, Math.exp(-(((Math.abs(s) - 0.18) / 0.12) ** 2)) * 0.4); }
    const a = f.p[2], b = f.p[3], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), D = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L], q = [u - b[0], v - b[1], h - b[2]], s = q[0] * D[0] + q[1] * D[1] + q[2] * D[2];
    const lat = Math.abs(-q[0] * D[1] + q[1] * D[0]) / Math.hypot(D[0], D[1]), up = Math.hypot(q[0] - s * D[0], q[1] - s * D[1], q[2] - s * D[2]), r = f.r[3];
    if (up > r * 0.55 && q[2] - s * D[2] > 0) { const e = ((s - 0.02) / (r * 0.95)) ** 4 + (lat / (r * 0.74)) ** 4; nail = Math.max(nail, 1 - Math.min(1, Math.max(0, (e - 0.75) / 0.5))); }
  }
  c.copy(cs.skin).lerp(cs.fold, k).lerp(cs.nail, nail);
  if (u < -2.2) c.copy(cs.skin);
}

let GEO = null;
/** 손 메시(한 번 만들고 되쓴다). S = cm → 세계 단위. */
export function handGeometry(S = 0.4, cell = 0.15) {
  if (GEO) return GEO;
  const lo = [-22, -7.2, -0.4], hi = [20.6, 9.0, 6.2], n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  // 거친 격자로 먼저 재서 먼 칸은 건너뛴다
  const B = 6;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const m = B / 2 * cell, c = sdf(lo[0] + i0 * cell + m, lo[1] + j0 * cell + m, lo[2] + k0 * cell + m), far = Math.abs(c) > B * cell * 1.1;
    for (let k = k0; k < Math.min(nz, k0 + B); k++) for (let j = j0; j < Math.min(ny, j0 + B); j++) for (let i = i0; i < Math.min(nx, i0 + B); i++)
      F[at(i, j, k)] = far ? c : sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [];
  const cs = {skin: new THREE.Color(SKIN), nail: new THREE.Color(NAIL), fold: new THREE.Color(FOLD)}, c = new THREE.Color();
  const e = 0.03;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0, sx = 0, sy = 0, sz = 0, cnt = 0; const v = [];
    for (let q = 0; q < 8; q++) { const f = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(f); if (f < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    for (const [a, b] of EDGES) { const fa = v[a], fb = v[b]; if ((fa < 0) === (fb < 0)) continue; const t = fa / (fa - fb);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cnt++; }
    let u = lo[0] + (i + sx / cnt) * cell, w = lo[1] + (j + sy / cnt) * cell, h = lo[2] + (k + sz / cnt) * cell;
    let gu = sdf(u + e, w, h) - sdf(u - e, w, h), gv = sdf(u, w + e, h) - sdf(u, w - e, h), gh = sdf(u, w, h + e) - sdf(u, w, h - e); const L = Math.hypot(gu, gv, gh) || 1; gu /= L; gv /= L; gh /= L;
    const d = sdf(u, w, h); u -= gu * d; w -= gv * d; h -= gh * d;   // 표면으로 한 번 더 붙인다
    id[at(i, j, k)] = pos.length / 3; pos.push(-u * S, h * S, w * S); nor.push(-gu, gh, gv); tint(u, w, h, c, cs); col.push(c.r, c.g, c.b);
  }
  const quad = (a, b, cc, d, flip) => { if (a < 0 || b < 0 || cc < 0 || d < 0) return; flip ? idx.push(a, cc, b, a, d, cc) : idx.push(a, b, cc, a, cc, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = F[at(i, j, k)] < 0;
    if (f !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j, k)], id[at(i, j - 1, k)], id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], f);
    if (f !== F[at(i, j + 1, k)] < 0) quad(id[at(i, j, k)], id[at(i, j, k - 1)], id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], f);
    if (f !== F[at(i, j, k + 1)] < 0) quad(id[at(i, j, k)], id[at(i - 1, j, k)], id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], f);
  }
  // 감김 방향: 첫 삼각형들의 면 법선이 꼭짓점 법선과 어긋나면 모두 뒤집는다
  let vote = 0; const P = i => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  for (let t = 0; t < Math.min(idx.length, 3000); t += 3) { const A = P(idx[t]), n2 = P(idx[t + 1]).sub(A).cross(P(idx[t + 2]).sub(A)); vote += Math.sign(n2.x * nor[idx[t] * 3] + n2.y * nor[idx[t] * 3 + 1] + n2.z * nor[idx[t] * 3 + 2]); }
  if (vote < 0) for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setIndex(idx); g.computeBoundingSphere();
  return GEO = g;
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
