// 61 저주파 레이더 — 한 모형(같은 자 · 같은 시계). 화면의 모든 수·자리·세기는 여기서 계산한다(손으로 놓은 값 없음).
//  - 세계: 미터. 모형기(가상의 비행기, 옆모습, 길이 12 m)와 그 꼬리날개 앞전 = 부품 모형(가는 금속 막대 1 m, 반지름 2 mm, 세로에서 30° 기울어짐).
//  - 두 레이더: 10 GHz(λ ≈ 3 cm) · 150 MHz(λ ≈ 2 m). 파장 다이얼은 2 cm ~ 30 m(로그).
//  - 메아리: physics.mjs 의 막대 모멘트법. 곡선은 기울기 25~35° 평균(한 각의 날카로운 골을 고르게), 무늬는 30° 한 각.
//  - 칠: 솔즈베리 막(3 cm 의 4분의 1 = 7.5 mm 간격). 빔: 폭 5 m 균일 개구.
import * as P from './physics.mjs';
export {C} from './physics.mjs';
const TAU = Math.PI * 2, D2R = Math.PI / 180;

export const F_SHORT = 10e9, F_LONG = 150e6;
export const LAM_S = P.C / F_SHORT, LAM_L = P.C / F_LONG;            // 0.02998 m, 1.9986 m
export const ROD = {L: 1.0, a: 0.002, tilt: 30};                       // 부품 모형
export const TILTS = [25, 27, 29, 31, 33, 35];                         // 곡선의 평균 기울기(°)
export const LAM_MIN = 0.02, LAM_MAX = 30;
export const lamToU = lam => Math.log(lam / LAM_MIN) / Math.log(LAM_MAX / LAM_MIN);   // 다이얼 0..1
export const uToLam = u => LAM_MIN * Math.pow(LAM_MAX / LAM_MIN, u);

// ---------- 메아리 곡선(파장 → 레이더 쪽 반사 단면적 m², 기울기 평균)
const thOf = deg => Math.PI / 2 - deg * D2R;                            // 입사 방향과 막대 축 사이의 각
export function echoAvg(lam) {
  const ths = TILTS.map(thOf), s = P.solveRod(ROD.L, lam, ROD.a, ths);
  return ths.reduce((m, th, j) => m + P.sigmaAt(s, j, th), 0) / ths.length;
}
export const CURVE = Array.from({length: 161}, (_, i) => { const lam = uToLam(i / 160); return {lam, u: i / 160, s: echoAvg(lam)}; });
export function echoAtLam(lam) {                                       // 곡선 위의 값(로그 보간)
  const u = Math.min(1, Math.max(0, lamToU(lam))) * 160, i = Math.min(159, Math.floor(u)), q = u - i;
  return Math.exp(Math.log(CURVE[i].s) * (1 - q) + Math.log(CURVE[i + 1].s) * q);
}
export const ECHO_S = echoAvg(LAM_S), ECHO_L = echoAvg(LAM_L), ECHO_20 = echoAvg(20);
export const RATIO_LS = ECHO_L / ECHO_S;                                // 2 m 가 3 cm 의 몇 배
export const PEAK = CURVE.reduce((b, c) => (c.s > b.s ? c : b), CURVE[0]);

// ---------- 산란 무늬(30° 한 각): 막대를 포함한 평면에서 방향마다 σ. 방향 φ 는 화면 각(0 = 오른쪽, 레이더는 왼쪽 = π)
//  막대 축 방향(화면): 세로에서 오른쪽으로 30° 기운 선 — 위쪽 끝이 비행기 뒤(오른쪽)로.
export const ROD_DIR = [Math.sin(ROD.tilt * D2R), -Math.cos(ROD.tilt * D2R)];   // 화면 좌표(y 아래)
const INC = [1, 0];                                                    // 전파가 오는 방향(왼쪽 → 오른쪽)
const angAxis = v => Math.acos(Math.max(-1, Math.min(1, v[0] * ROD_DIR[0] + v[1] * ROD_DIR[1])));
export function pattern(lam, n = 180) {
  // 입사: 전파는 +x 로 간다 → 막대 축과 '오는 방향(−x 쪽)'의 각을 쓴다(쌍정적 공식의 θ 는 관측·입사 모두 막대 축에서 잰 각)
  const thInc = angAxis([-INC[0], -INC[1]]);
  const s = P.solveRod(ROD.L, lam, ROD.a, [thInc]);
  const pts = [];
  for (let i = 0; i < n; i++) { const ph = i / n * TAU, v = [Math.cos(ph), Math.sin(ph)]; pts.push({ph, s: P.sigmaAt(s, 0, Math.max(1e-6, Math.min(Math.PI - 1e-6, angAxis(v))))}); }
  // 전류 분포 |I(z)| (막대 아래 끝 → 위 끝), 최대 1 로
  const [ir, ii] = s.I[0], mag = Array.from(ir, (r, k) => Math.hypot(r, ii[k])), mx = Math.max(...mag);
  return {lam, pts, back: pts[Math.round(n / 2) % n].s, cur: mag.map(m => m / mx), curMax: mx, zc: s.zc};
}
export const PAT_S = pattern(LAM_S, 720), PAT_L = pattern(LAM_L), PAT_20 = pattern(20);
export const MIRROR = (() => { let b = PAT_S.pts[0]; for (const p of PAT_S.pts) if (p.s > b.s) b = p; return b.ph; })();   // 3 cm 무늬의 가장 큰 꽃잎 방향
/** 무늬 반지름 눈금(로그): σ = 1e-6 m² → 0, 1e2 m² → 1 */
export const SMIN = 1e-6, SMAX = 1e2;
export const logScale = s => Math.max(0, Math.min(1, Math.log(s / SMIN) / Math.log(SMAX / SMIN)));

// ---------- 칠(솔즈베리 막)
export const COAT_D = LAM_S / 4;                                       // 7.5 mm
export const COAT = {s: P.salisbury(LAM_S, COAT_D), l: P.salisbury(LAM_L, COAT_D)};   // 반사 세기 0..1

// ---------- 빔(같은 5 m 안테나)
export const ANT_D = 5;
export const BW_S = P.hpbw(ANT_D, LAM_S), BW_L = P.hpbw(ANT_D, LAM_L); // rad(전체)
export const ANT_X = LAM_L / LAM_S;                                    // 같은 폭에 필요한 안테나 배수(66.7)
export const ANT_NEED = ANT_D * ANT_X;

// ---------- 모형기(옆모습, 미터, x 오른쪽 = 뒤, y 위). 코끝 (0, 0.95). 꼬리날개 앞전 = 부품 막대(아래 끝 B, 위 끝 B + 1 m·축)
export const FIN_B = [9.3, 1.80];
export const FIN_T = [FIN_B[0] + ROD.L * Math.sin(ROD.tilt * D2R), FIN_B[1] + ROD.L * Math.cos(ROD.tilt * D2R)];
export const PLANE = {
  len: 12,
  body: [[0, 0.95], [1.4, 1.22], [3.0, 1.52], [3.7, 1.92], [4.7, 2.22], [5.9, 2.04], [7.5, 1.86], [9.3, 1.80], [10.6, 1.76], [12.0, 1.64], [12.0, 1.06], [10.6, 0.86], [8.0, 0.64], [4.2, 0.56], [2.0, 0.70]],
  canopy: [[3.75, 1.94], [4.7, 2.20], [5.8, 2.04], [4.9, 1.95]],
  intake: [[4.3, 1.02], [5.15, 1.36], [5.15, 0.80], [4.55, 0.74]],
  wing: [[5.6, 1.12], [10.2, 1.22], [10.6, 1.12], [6.6, 1.02]],
  fin: [FIN_B, FIN_T, [FIN_T[0] + 0.6, FIN_T[1]], [11.3, 1.74]],
  finMid: [(FIN_B[0] + FIN_T[0]) / 2, (FIN_B[1] + FIN_T[1]) / 2],
};
