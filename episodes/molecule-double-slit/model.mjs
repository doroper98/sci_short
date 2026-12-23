// 120 이중 슬릿 — 모형. 장면·소리·계기가 같은 값을 쓴다.
// 무대의 자(세계 단위 1 = 화면 약 100 px): 틈 사이 D, 틈 너비 A, 파장 LAM, 판에서 유리판까지 L. 물결 면·줄무늬·확률 곡선·점이 모두
// 아래의 한 계산(두 점원에서 퍼진 물결의 합)에서 나온다. 실제 실험의 비(파장 5 pm, 틈 간격 100 nm, 거리 0.5 m 남짓)와는 다른 설명용 비율이다.
//   진폭  a_j(x) = sinc(A sinθ_j / λ) / √r_j   (한 틈의 회절 × 거리)
//   확률  I_V(x) = a1² + a2² + 2 V a1 a2 cos(k (r1 − r2))   V = 1 두 길을 구별할 수 없음, V = 0 길의 정보가 바깥에 남음(간섭 항 없음)
// 도착 점은 I_V 의 누적 분포를 뒤집어 씨앗 고정 난수로 뽑는다. 같은 점 번호는 V 가 달라도 같은 난수를 쓴다(조건 하나만 바꾼 비교).
import {rng} from '../../pipeline/render/index.mjs';

export const D = 2.4, A = 0.6, LAM = 0.5, L = 5.4, KW = 2 * Math.PI / LAM;
export const HALF = 4.45;                                  // 유리판 반너비
export const VG = 2.6;                                     // 물결 꾸러미의 빠르기(세계 단위/초, 그림용)
export const OMEGA = KW * VG / 2;                          // 물질파: 마루의 빠르기 = 꾸러미 빠르기의 절반
const sinc = x => { const p = Math.PI * x; return Math.abs(p) < 1e-6 ? 1 : Math.sin(p) / p; };

/** 유리판 위 x 에서의 확률(상대값). V = 줄무늬의 또렷함 0..1 */
export function prob(x, V = 1) {
  const x1 = x + D / 2, x2 = x - D / 2, r1 = Math.hypot(x1, L), r2 = Math.hypot(x2, L);
  const a1 = sinc(A * x1 / r1 / LAM) / Math.sqrt(r1), a2 = sinc(A * x2 / r2 / LAM) / Math.sqrt(r2);
  return a1 * a1 + a2 * a2 + 2 * V * a1 * a2 * Math.cos(KW * (r1 - r2));
}
export const PMAX = prob(0, 1);
/** m 번째 밝은 줄(m 정수)·어두운 자리(m 반정수)의 x: 길이 차 = m λ */
export function fringeX(m) { let a = 0, b = 12; const f = x => Math.hypot(x + D / 2, L) - Math.hypot(x - D / 2, L) - Math.abs(m) * LAM; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (f(c) < 0) a = c; else b = c; } return Math.sign(m) * a; }

// ---- 물결 면의 높이 u(x, d, t). d = 틈 판에서 유리판 쪽으로 간 거리(음수 = 판 앞) ----------------------------------------------
const amp = (x, d) => { const r = Math.hypot(x, d); return sinc(0.8 * A * x / Math.max(r, 1e-6) / LAM) / Math.sqrt(r + 0.35); };
/** 이어지는 물결(정상 상태). w1·w2 = 두 틈의 몫(하나만 켤 수 있다). front = 물결이 나아간 거리(그보다 먼 곳은 0). */
export function waveSteady(x, d, t, front = 99, w1 = 1, w2 = 1) {
  if (d < 0) { const e = Math.exp(-Math.pow(x / 3.1, 6)); return 0.62 * e * Math.cos(KW * d - OMEGA * t) * step(front - d); }
  const x1 = x + D / 2, x2 = x - D / 2, r1 = Math.hypot(x1, d), r2 = Math.hypot(x2, d);
  return w1 * amp(x1, d) * Math.cos(KW * r1 - OMEGA * t) * step(front - r1) + w2 * amp(x2, d) * Math.cos(KW * r2 - OMEGA * t) * step(front - r2);
}
const step = q => { q = Math.max(0, Math.min(1, q / 0.6)); return q * q * (3 - 2 * q); };
/** 분자 하나의 물결 꾸러미. s = 꾸러미 가운데가 간 거리(0 = 틈 판), t = 시각(마루의 움직임), W = 꾸러미 반길이. */
export const PACK = 0.95;
export function wavePacket(x, d, s, t, V = PACK) {
  const g = q => Math.exp(-q * q / (V * V)), ph = KW * s / 2;       // 마루의 빠르기 = 꾸러미의 절반
  if (d < 0) return 0.75 * Math.exp(-Math.pow(x / 2.3, 4)) * g(d - s) * Math.cos(KW * d - ph);
  const x1 = x + D / 2, x2 = x - D / 2, r1 = Math.hypot(x1, d), r2 = Math.hypot(x2, d);
  const q = 1.3; return q * amp(x1, d) * g(r1 - s) * Math.cos(KW * r1 - ph) + q * amp(x2, d) * g(r2 - s) * Math.cos(KW * r2 - ph);
}

// ---- 도착 점 -----------------------------------------------------------------------------------------------------
export const N = 7000, VS = [1, 0.75, 0.5, 0.25, 0];
function icdf(V) {
  const n = 2400, c = new Float64Array(n + 1); let s = 0;
  for (let i = 0; i < n; i++) { s += Math.max(0, prob(-HALF + (i + 0.5) / n * 2 * HALF, V)); c[i + 1] = s; }
  return u => { const v = u * s; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= v) a = m; else b = m; } return -HALF + (a + (v - c[a]) / (c[b] - c[a] || 1)) / n * 2 * HALF; };
}
/** DX[k][i] = 점 i 의 x(또렷함 VS[k]), DY[i] = 세로 자리 0..1, DR[i] = 밝기·크기용 난수 */
export const DX = VS.map(() => new Float32Array(N)), DY = new Float32Array(N), DR = new Float32Array(N);
{
  const R = rng(120_2012), F = VS.map(icdf);
  for (let i = 0; i < N; i++) { const u = R(); F.forEach((f, k) => { DX[k][i] = f(u); }); let y = R(); if (R() < 0.35) y = 0.5 + (y - 0.5) * 0.8; DY[i] = y; DR[i] = R(); }
}

// ---- 드브로이 파장 λ = h / (m v) ---------------------------------------------------------------------------------
const PLANCK = 6.626e-34, AMU = 1.6605e-27;
export const PC = {mass: 514.5, v: 150, size: 1.5e-9};      // 프탈로시아닌(원자 58개), 빠르기·크기는 어림
export const PC_LAMBDA = PLANCK / (PC.mass * AMU * PC.v);   // ≈ 5.2e-12 m
export const BALL_LAMBDA = PLANCK / (0.145 * 40);           // 야구공 145 g, 40 m/s ≈ 1.1e-34 m
/** 분마다 붙은 점 수(그림용): 90분에 N90 개 */
export const N90 = 4200;
export const dotsAt = min => Math.min(N, Math.round(N90 * min / 90));

// ---- 분자 모양(옹스트롬) ------------------------------------------------------------------------------------------
/** 프탈로시아닌 C32H18N8 — 평면, 네 방향 대칭. [원소, x, y, z] 58개 */
export const PC_ATOMS = (() => {
  const u = [['N', 1.93, 0], ['C', 2.73, 1.12], ['C', 2.73, -1.12], ['C', 4.11, 0.70], ['C', 4.11, -0.70], ['C', 5.30, 1.42], ['C', 5.30, -1.42],
    ['C', 6.49, 0.70], ['C', 6.49, -0.70], ['H', 5.30, 2.50], ['H', 5.30, -2.50], ['H', 7.43, 1.24], ['H', 7.43, -1.24], ['N', 2.38, 2.38]];
  const o = [];
  for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; for (const [e, x, y] of u) o.push([e, x * c - y * s, x * s + y * c, 0]); if (q % 2 === 0) o.push(['H', 0.93 * c, 0.93 * s, 0]); }
  return o;
})();
/** C70 — 축구공 분자(C60)를 다섯모 축에 수직으로 갈라 가운데에 탄소 10개 띠를 넣은 모양. 긴 축 = y */
export const C70_ATOMS = (() => {
  const f = (1 + Math.sqrt(5)) / 2, P = [], add = (a, b, c) => { for (const sa of a ? [1, -1] : [1]) for (const sb of b ? [1, -1] : [1]) for (const sc of c ? [1, -1] : [1]) { const v = [a * sa, b * sb, c * sc]; P.push([v[0], v[1], v[2]], [v[1], v[2], v[0]], [v[2], v[0], v[1]]); } };
  add(0, 1, 3 * f); add(1, 2 + f, 2 * f); add(f, 2, 2 * f + 1);
  const k = 1.45 / 2, ax = [0, 1, f].map(q => q / Math.hypot(1, f));   // 다섯모 축
  const e1 = [1, 0, 0], e2 = [0, ax[2], -ax[1]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const top = P.map(p => [dot(p, e1) * k, dot(p, ax) * k, dot(p, e2) * k]).filter(p => p[1] > 0).map(([x, y, z]) => [x, y + 0.72, z]);
  const o = []; for (const [x, y, z] of top) o.push([x, y, z], [x, -y, z]);
  // 띠: 가장 낮은 층 열 개 아래, 층에서 먼 이웃끼리 짝지어 붙는다
  const ym = Math.min(...top.map(p => p[1])), low = top.filter(p => p[1] < ym + 0.1).map(p => Math.atan2(p[2], p[0])).sort((a, b) => a - b);
  for (let i = 0; i < low.length; i++) { const a = low[i], n = low[(i + 1) % 10] + (i === 9 ? 2 * Math.PI : 0), p = low[(i + 9) % 10] - (i === 0 ? 2 * Math.PI : 0); const dir = (n - a) > (a - p) ? 1 : -1, gap = Math.max(n - a, a - p), sh = (gap - 0.417) / 2; o.push([3.55 * Math.cos(a + dir * sh), 0, 3.55 * Math.sin(a + dir * sh)]); }
  return o.map(p => ['C', ...p]);
})();
export function bonds(atoms, max = 1.68) { const o = []; for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) { const a = atoms[i], b = atoms[j]; if (a[0] === 'H' && b[0] === 'H') continue; if (Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]) < (a[0] === 'H' || b[0] === 'H' ? 1.2 : max)) o.push([i, j]); } return o; }
