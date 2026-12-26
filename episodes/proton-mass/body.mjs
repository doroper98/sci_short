// 118 사람 — 이어진 한 겹의 몸. 관절마다 끊기던 캡슐 마네킹을 대신한다(2026-12-26 사용자: "인간 모형이 너무 허접하고").
// 부위를 부호 거리 함수로 적고 부드럽게 이어 붙인 뒤(smin), 격자에서 겉면을 한 번에 뽑는다(surface nets). 외부 모델은 쓰지 않는다.
// 단위: 발바닥 y = 0, 정수리 y ≈ 1, 앞 = +z, 화면 오른쪽 = +x. 비율은 성인 평균(머리 약 1/7.6, 샅 0.47, 손끝 0.39).
const {abs, sqrt, min, max, pow, sin, cos, floor, exp} = Math;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
/** 굵기가 변하는 막대 a → b. kx · kz: 가로 · 앞뒤 굵기 비 */
function rod(x, y, z, ax, ay, az, bx, by, bz, ra, rb, kx = 1, kz = 1) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, t = cl(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1);
  const dx = (x - ax - ux * t) / kx, dy = y - ay - uy * t, dz = (z - az - uz * t) / kz;
  return (sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t)) * min(kx, kz, 1);
}
/** 타원체 */
function ell(x, y, z, cx, cy, cz, rx, ry, rz) { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, n = sqrt(a * a + b * b + c * c), a2 = a / rx, b2 = b / ry, c2 = c / rz, g = sqrt(a2 * a2 + b2 * b2 + c2 * c2); return g < 1e-6 ? -min(rx, ry, rz) : n * (n - 1) / g; }
/** 높이마다 [y, 반너비, 반두께, 앞뒤 자리] 를 매끈하게 잇는 몸통 */
function loft(S, x, y, z, e) {
  let i = 0; while (i < S.length - 2 && y > S[i + 1][0]) i++;
  const p0 = S[max(0, i - 1)], p1 = S[i], p2 = S[i + 1], p3 = S[min(S.length - 1, i + 2)], t = cl((y - p1[0]) / (p2[0] - p1[0]), 0, 1);
  const c = j => { const m1 = (p2[j] - p0[j]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[j] - p1[j]) / (p3[0] - p1[0]) * (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[j] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2[j] + (t3 - t2) * m2; };
  const a = c(1), b = c(2), n = pow(pow(abs(x) / a, e) + pow(abs(z - c(3)) / b, e), 1 / e);
  return (n - 1) * (n > 1e-4 ? min(a, b) * 0.5 + 0.5 * min(max(a, b), sqrt(x * x + (z - c(3)) ** 2) / n) : min(a, b));
}
const SHIRT = [[0.455, 0.1045, 0.0765, 0.000], [0.50, 0.1020, 0.0755, 0.000], [0.555, 0.0930, 0.0675, 0.003], [0.615, 0.085, 0.0605, 0.005], [0.67, 0.091, 0.063, 0.004], [0.725, 0.099, 0.0655, 0.002], [0.765, 0.101, 0.062, -0.002], [0.795, 0.090, 0.053, -0.007], [0.818, 0.066, 0.043, -0.011], [0.85, 0.040, 0.036, -0.012]];

function skin(x, y, z) {
  const X = abs(x), s = x < 0 ? -1 : 1; let d = 9;
  if (y > 0.76) {   // 머리 · 목
    d = ell(x, y, z, 0, 0.9505, -0.008, 0.0425, 0.0475, 0.052);
    d = smin(d, ell(x, y, z, 0, 0.913, 0.014, 0.0345, 0.041, 0.0355), 0.022);
    d = smin(d, rod(X, y, z, 0.0262, 0.8965, 0.004, 0.0, 0.8795, 0.0335, 0.0092, 0.0102), 0.018);
    d = smin(d, ell(X, y, z, 0.0205, 0.911, 0.028, 0.014, 0.013, 0.014), 0.012);
    d = smin(d, rod(X, y, z, 0.004, 0.9405, 0.0435, 0.027, 0.9385, 0.0315, 0.0062, 0.0055), 0.009);
    d = smax(d, -ell(X, y, z, 0.0165, 0.9285, 0.0535, 0.0105, 0.0068, 0.0095), 0.008);
    d = smin(d, ell(X, y, z, 0.0165, 0.9285, 0.0375, 0.0085, 0.0062, 0.0078), 0.0025);
    d = smin(d, rod(x, y, z, 0, 0.934, 0.0455, 0, 0.9125, 0.0575, 0.0042, 0.0062), 0.006);
    d = smin(d, ell(X, y, z, 0.0062, 0.9105, 0.0515, 0.0045, 0.0042, 0.0055), 0.004);
    d = smin(d, rod(X, y, z, 0, 0.8978, 0.0462, 0.0118, 0.8958, 0.0405, 0.0028, 0.0016), 0.0045);
    d = smin(d, rod(X, y, z, 0, 0.8928, 0.0452, 0.0098, 0.8942, 0.0405, 0.0031, 0.0016), 0.0045);
    d = smin(d, ell(X, y, z, 0.0435, 0.9245, -0.005, 0.0048, 0.0145, 0.0088), 0.004);
    d = smax(d, -ell(X, y, z, 0.0485, 0.9255, -0.003, 0.0026, 0.0085, 0.0045), 0.003);
    d = smin(d, rod(x, y, z, 0, 0.79, -0.014, 0, 0.892, -0.010, 0.0345, 0.0245), 0.016);
    d = smin(d, rod(X, y, z, 0.012, 0.832, 0.012, 0.027, 0.888, -0.008, 0.0065, 0.0075), 0.014);
  }
  if (y > 0.34 && y < 0.80 && X > 0.085) {   // 팔 · 손(팔꿈치를 조금 굽히고 엄지가 앞)
    const A = X + 0.005, f = s > 0 ? 0 : 0.006;   // 두 팔을 조금 다르게
    d = min(d, rod(A, y, z, 0.106, 0.785, -0.006, 0.139, 0.632, -0.012, 0.030, 0.0225));
    d = smin(d, rod(A, y, z, 0.139, 0.632, -0.012, 0.1525, 0.496, 0.022 + f, 0.0225, 0.0142, 1, 1.12), 0.012);
    d = smin(d, rod(A, y, z, 0.1405, 0.612, -0.006, 0.1475, 0.555, 0.007, 0.0245, 0.0195), 0.014);
    const px = 0.1535, pz = 0.026 + f;
    let h = rod(A, y, z, px, 0.482, pz, px + 0.001, 0.444, pz + 0.006, 0.0155, 0.0185, 0.60, 1.02);
    h = smin(h, rod(A, y, z, px - 0.004, 0.476, pz + 0.012, px - 0.009, 0.452, pz + 0.026, 0.0095, 0.0078), 0.010);
    h = smin(h, rod(A, y, z, px - 0.009, 0.452, pz + 0.026, px - 0.0125, 0.430, pz + 0.0305, 0.0074, 0.0058), 0.004);
    for (let i = 0; i < 4; i++) {   // 손가락 넷: 마디에서 안쪽으로 살짝 굽는다
      const z0 = pz + 0.0205 - i * 0.0098, L = [0.92, 1.0, 0.95, 0.78][i], c = 0.8 + 0.22 * i, a1 = 0.438 - 0.0015 * i * i * 0.6, y1 = a1 - 0.024 * L, y2 = y1 - 0.0215 * L, x1 = px - 0.0025 * c, x2 = x1 - 0.0085 * c, r = i === 3 ? 0.0050 : 0.0057;
      const g = min(rod(A, y, z, px + 0.0015, a1 + 0.006, z0, x1, y1, z0 + 0.0015, r + 0.0006, r), rod(A, y, z, x1, y1, z0 + 0.0015, x2, y2, z0 + 0.001, r, r - 0.0011));
      h = smin(h, g, 0.0035);
    }
    d = smin(d, h, 0.010);
  }
  return d;
}
function hair(x, y, z) {
  if (y < 0.86) return 9;
  const X = abs(x), w = 0.0012 * sin(x * 230 + 5 * sin(z * 60)) + 0.0009 * sin(z * 190 + x * 70);
  let d = ell(x, y, z, 0.001, 0.9565, -0.0125, 0.0468, 0.0485, 0.0555) + w;
  d = smin(d, rod(x, y, z, -0.020, 0.985, 0.028, 0.022, 0.991, 0.022, 0.0125, 0.0115), 0.014);
  const front = 0.9655 + 0.05 * max(0, X - 0.022), side = 0.9335, back = 0.893, q = cl((z + 0.012) / 0.036, 0, 1), r = cl((-z - 0.004) / 0.020, 0, 1);
  const line = (side + (front - side) * q * q * (3 - 2 * q)) * (1 - r) + back * r;
  return smax(d, line - y, 0.004);
}
function shirt(x, y, z) {
  if (y < 0.44 || y > 0.86) return 9;
  const X = abs(x);
  let d = loft(SHIRT, x, y, z, 2.25);
  d = smin(d, rod(X, y, z, 0.018, 0.828, -0.014, 0.092, 0.797, -0.008, 0.0225, 0.030), 0.026);
  // 소매: 어깨에서 위팔 가운데까지, 끝은 팔에 직각으로 잘린다
  const ax = 0.101, ay = 0.784, az = -0.006, bx = 0.1355, by = 0.655, bz = -0.011, ux = bx - ax, uy = by - ay, uz = bz - az, L = sqrt(ux * ux + uy * uy + uz * uz), A = X + 0.005, al = ((A - ax) * ux + (y - ay) * uy + (z - az) * uz) / L;
  let s = rod(A, y, z, ax, ay, az, bx, by - 0.02, bz, 0.0365, 0.0355, 1, 1.05) + 0.0011 * sin(al * 150 + z * 60) * cl(al * 12, 0, 1);
  s = smax(s, al - L + 0.004, 0.003);
  d = smin(d, s, 0.024);
  // 옷 주름: 허리와 겨드랑이에서 비스듬히
  const fold = exp(-((y - 0.585) ** 2) / 0.0035) * sin(y * 95 + x * 70 + 1.3 * sin(x * 40) + 9 * z) + 0.8 * exp(-((X - 0.075) ** 2 + (y - 0.72) ** 2) / 0.0028) * sin(y * 120 - X * 120);
  d += 0.0010 * fold;
  d = smax(d, 0.468 + 0.004 * sin(x * 24) - y, 0.004);                                     // 밑단
  // 목둘레: 앞이 낮은 둥근 깃. 속을 비우지 않아(목이 그 위로 올라온다) 옅어질 때 안쪽 면이 비치지 않는다
  d = smax(d, y - 0.8335 + 0.42 * (z + 0.0085), 0.004);
  return smin(d, max(sqrt(x * x + (z + 0.0085) ** 2 * 0.98) - 0.0375, abs(y - 0.8315 + 0.42 * (z + 0.0085)) - 0.0042), 0.004);
}
function pants(x, y, z) {
  if (y > 0.56 || y < 0.015) return 9;
  const X = abs(x), r = x < 0;   // 화면 왼쪽 다리는 무릎을 조금 내민다
  const kz = r ? 0.018 : 0.006, kx = r ? 0.063 : 0.0575, fx = r ? 0.071 : 0.0615, fz = r ? 0.004 : -0.008;
  let leg = smin(rod(X, y, z, 0.047, 0.475, -0.002, kx, 0.272, kz, 0.0535, 0.0380, 0.95, 1.05), rod(X, y, z, kx, 0.272, kz, fx, 0.03, fz, 0.0380, 0.0345, 0.95, 1.10), 0.014);
  const fold = exp(-((y - 0.055) ** 2) / 0.0009) * sin(y * 260 + x * 90 + z * 70) + 0.55 * exp(-((y - 0.272) ** 2) / 0.0016) * sin(y * 150 + x * 120 - z * 60) + 0.5 * exp(-((y - 0.43) ** 2) / 0.0012) * sin(y * 90 + X * 95);
  leg += 0.0011 * fold;
  leg = smax(leg, 0.030 + 0.10 * (z > 0 ? min(z, 0.05) * 0.25 : 0) - y, 0.003);
  leg = smax(leg, 0.0012 - X, 0.004);
  const hip = smax(ell(x, y, z, 0, 0.495, -0.003, 0.0885, 0.062, 0.066), y - 0.545, 0.004);
  return smin(leg, hip, 0.022);
}
function shoes(x, y, z) {
  if (y > 0.09) return 9;
  const X = abs(x), r = x < 0, fx = r ? 0.071 : 0.0615, fz = r ? 0.004 : -0.008, c = cos(0.16), s = sin(0.16), u = (X - fx) * c - (z - fz) * s, w = (X - fx) * s + (z - fz) * c;
  let d = rod(u, y, w, 0, 0.020, -0.026, 0.001, 0.0165, 0.080, 0.0255, 0.0250, 1, 1.05);
  d = smin(d, rod(u, y, w, 0, 0.046, -0.012, 0, 0.024, 0.045, 0.0245, 0.0205), 0.016);
  d = smin(d, rod(u, y, w, -0.003, 0.016, 0.070, -0.002, 0.015, 0.090, 0.0215, 0.0165, 1.12, 1), 0.012);
  d = smax(d, y - 0.075, 0.004);
  const sole = max(rod(u, 0, w, 0, 0, -0.026, 0.001, 0, 0.082, 0.0285, 0.0275), abs(y - 0.0055) - 0.0055);
  return smin(smax(d, 0.004 - y, 0.002), sole, 0.0015);
}
export const PARTS = [skin, hair, shirt, pants, shoes];
/** 몸 전체의 부호 거리와 가장 가까운 부위 */
export function bodyDist(x, y, z) { let d = 9, k = 0; for (let i = 0; i < 5; i++) { const v = PARTS[i](x, y, z); if (v < d) { d = v; k = i; } } PART = k; return d; }
let PART = 0;
const hexL = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4); }); };
export const COLORS = {skin: '#C99E82', hair: '#2F2925', shirt: '#B7B9BC', pants: '#3E4756', shoes: '#5B4B40', sole: '#C9C3B8', lip: '#B27E6B', brow: '#5A463A', eye: '#E9E4DC', iris: '#33261E'};

/** 겉면 한 겹: {pos, nor, col, idx}. h = 격자 간격(키의 비) */
export function buildBody(h = 0.002) {
  const x0 = -0.198, y0 = -0.006, z0 = -0.085, nx = Math.ceil(0.396 / h) + 1, ny = Math.ceil(1.018 / h) + 1, nz = Math.ceil(0.206 / h) + 1;
  const D = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), C = 6;
  // 성긴 칸에서 먼저 재어, 겉면이 지날 수 있는 칸만 촘촘히 잰다
  for (let K = 0; K < nz; K += C) for (let J = 0; J < ny; J += C) for (let I = 0; I < nx; I += C) {
    const c = C / 2 * h, d = bodyDist(x0 + I * h + c, y0 + J * h + c, z0 + K * h + c); const far = abs(d) > C * h * 1.9;
    for (let k = K; k < min(nz, K + C); k++) for (let j = J; j < min(ny, J + C); j++) for (let i = I; i < min(nx, I + C); i++) D[at(i, j, k)] = far ? (d > 0 ? 1 : -1) : bodyDist(x0 + i * h, y0 + j * h, z0 + k * h);
  }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { v[c] = D[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++; }
    V[at(i, j, k)] = P.length / 3; P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = D[at(i, j, k)] < 0;
    if (a !== (D[at(i + 1, j, k)] < 0)) quad(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], a);
    if (a !== (D[at(i, j + 1, k)] < 0)) quad(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], a);
    if (a !== (D[at(i, j, k + 1)] < 0)) quad(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], a);
  }
  const N = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), e = h * 0.6, CL = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, hexL(c)]));
  for (let q = 0; q < N; q++) {
    let x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
    const gx = bodyDist(x + e, y, z) - bodyDist(x - e, y, z), gy = bodyDist(x, y + e, z) - bodyDist(x, y - e, z), gz = bodyDist(x, y, z + e) - bodyDist(x, y, z - e), L = sqrt(gx * gx + gy * gy + gz * gz) || 1;
    nor[q * 3] = gx / L; nor[q * 3 + 1] = gy / L; nor[q * 3 + 2] = gz / L;
    bodyDist(x, y, z); const X = abs(x);
    let c = [CL.skin, CL.hair, CL.shirt, CL.pants, CL.shoes][PART];
    if (PART === 4 && y < 0.0115) c = CL.sole;
    if (PART === 0 && y > 0.86) {
      const mix = (a, b, t) => a.map((u, i) => u + (b[i] - u) * cl(t, 0, 1));
      if (z > 0.036) { c = mix(c, CL.lip, 0.55 * exp(-((x / 0.0108) ** 4) - ((y - 0.8953) / 0.0042) ** 2)); c = mix(c, CL.brow, 0.5 * exp(-((x / 0.0115) ** 6) - ((y - 0.8953) / 0.0010) ** 2)); }                               // 입술
      if (z > 0.02) c = mix(c, CL.brow, 1.3 * exp(-(((X - 0.0165) / 0.0088) ** 4) - ((y - 0.9405 + 0.10 * abs(X - 0.018)) / 0.0021) ** 2)); // 눈썹
      if (z > 0.02) {   // 뜬 눈: 흰자 · 눈동자 · 윗눈꺼풀 선
        const u = X - 0.0165, w = y - 0.9283, e2 = (u / 0.0074) ** 2 + (w / 0.0033) ** 2; if (e2 < 1.25) c = mix(c, CL.eye, (1.25 - e2) * 4);
        c = mix(c, CL.iris, (1.25 - ((u * (x < 0 ? 1 : 1)) ** 2 + w * w) / 0.0030 ** 2) * 3 * (e2 < 1.3 ? 1 : 0));
        c = mix(c, CL.hair, 1.2 * exp(-((u / 0.0082) ** 6) - ((w - 0.0034 + 14 * u * u) / 0.00115) ** 2));
      }
    }
    col.set(c, q * 3);
  }
  // 삼각형을 뒤(−z)에서 앞으로 세운다 — 옅어질 때 앞쪽 면이 나중에 덮이게
  const T = idx.length / 3, zk = new Float32Array(T), ord = new Uint32Array(T), out = new Uint32Array(idx.length); for (let q = 0; q < T; q++) { zk[q] = (pos[idx[q * 3] * 3 + 2] + pos[idx[q * 3 + 1] * 3 + 2] + pos[idx[q * 3 + 2] * 3 + 2]); ord[q] = q; }
  ord.sort((a, b) => zk[a] - zk[b]); ord.forEach((q, i) => { out[i * 3] = idx[q * 3]; out[i * 3 + 1] = idx[q * 3 + 1]; out[i * 3 + 2] = idx[q * 3 + 2]; });
  return {pos, nor, col, idx: out};
}
/** 몸속 점 n 개: 겉 가까이에 더 많이 두어 윤곽이 읽히게 */
export function bodyPoints(n, rnd) {
  const out = new Float32Array(n * 3); let i = 0;
  while (i < n) { const x = (rnd() - 0.5) * 0.396, y = rnd() * 1.01, z = -0.085 + rnd() * 0.206, d = bodyDist(x, y, z); if (d > -0.0015 || (d < -0.012 && rnd() > 0.42)) continue; out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; i++; }
  return out;
}
