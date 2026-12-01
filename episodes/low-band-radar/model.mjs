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
export const ECHO_S = echoAvg(LAM_S), ECHO_L = echoAvg(LAM_L), ECHO_20 = echoAvg(20);
/** 곡선 위의 값(로그 보간). 다이얼이 멈추는 세 파장(3 cm · 2 m · 20 m)은 그 파장에서 직접 푼 값 — 계기의 수가 장면마다 같다 */
const KNOTS = [...CURVE.map(c => [c.lam, c.s]), [LAM_S, ECHO_S], [LAM_L, ECHO_L], [20, ECHO_20]].sort((p, q) => p[0] - q[0]);
export function echoAtLam(lam) {
  let lo = 0, hi = KNOTS.length - 1;
  if (lam <= KNOTS[0][0]) return KNOTS[0][1]; if (lam >= KNOTS[hi][0]) return KNOTS[hi][1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (KNOTS[m][0] <= lam) lo = m; else hi = m; }
  const q = Math.log(lam / KNOTS[lo][0]) / Math.log(KNOTS[hi][0] / KNOTS[lo][0]);
  return Math.exp(Math.log(KNOTS[lo][1]) * (1 - q) + Math.log(KNOTS[hi][1]) * q);
}
export const CURVE_PTS = KNOTS;
export const RATIO_LS = ECHO_L / ECHO_S;                                // 2 m 가 3 cm 의 몇 배
export const PEAK = CURVE.reduce((b, c) => (c.s > b.s ? c : b), CURVE[0]);

// ---------- 산란 무늬(30° 한 각): 막대를 포함한 평면에서 방향마다 σ. 방향 φ 는 화면 각(0 = 오른쪽, 레이더는 왼쪽 = π)
//  막대 축 방향(화면): 세로에서 오른쪽으로 30° 기운 선 — 위쪽 끝이 비행기 뒤(오른쪽)로.
export const rodDir = deg => [Math.sin(deg * D2R), -Math.cos(deg * D2R)];   // 화면 좌표(y 아래): 세로에서 오른쪽으로 deg 기운 막대
export const ROD_DIR = rodDir(ROD.tilt);
const INC = [1, 0];                                                    // 전파가 가는 방향(왼쪽 → 오른쪽)
const angAxis = (v, a = ROD_DIR) => Math.acos(Math.max(-1, Math.min(1, v[0] * a[0] + v[1] * a[1])));
/** 산란 무늬: 방향 φ(화면 각, 0 = 오른쪽, π = 레이더 쪽)마다 σ(m²). 막대를 포함한 평면. 전류 분포 |I| 도 함께. */
export function pattern(lam, n = 180, tiltDeg = ROD.tilt) {
  const a = rodDir(tiltDeg), thInc = angAxis([-INC[0], -INC[1]], a);   // 공식의 θ 는 '전파가 오는 쪽'과 막대 축의 각
  const s = P.solveRod(ROD.L, lam, ROD.a, [thInc]);
  const pts = [];
  for (let i = 0; i < n; i++) { const ph = i / n * TAU, v = [Math.cos(ph), Math.sin(ph)]; pts.push({ph, s: P.sigmaAt(s, 0, Math.max(1e-6, Math.min(Math.PI - 1e-6, angAxis(v, a))))}); }
  const [ir, ii] = s.I[0], mag = Array.from(ir, (r, k) => Math.hypot(r, ii[k])), mx = Math.max(...mag);
  return {lam, tiltDeg, pts, back: pts[Math.round(n / 2) % n].s, cur: mag.map(m => m / mx), curMax: mx};
}
export const PAT_S = pattern(LAM_S, 720), PAT_L = pattern(LAM_L), PAT_20 = pattern(20);
// 3 cm 무늬에서 레이더 쪽 반구(왼쪽, cos φ < 0)의 가장 큰 꽃잎 = 거울 반사 방향. 앞쪽(φ ≈ 0)의 꽃잎은 그림자를 만드는 앞방향 산란.
export const MIRROR = (() => { let b = null; for (const p of PAT_S.pts) if (Math.cos(p.ph) < -0.05 && (!b || p.s > b.s)) b = p; return b.ph; })();
/** 거울 반사(기하): 막대 축에 대해 입사 방향을 뒤집은 방향 */
export const mirrorGeo = (deg = ROD.tilt) => { const d = INC, a = rodDir(deg), k = 2 * (d[0] * a[0] + d[1] * a[1]); return Math.atan2(k * a[1] - d[1], k * a[0] - d[0]); };
export const MIRROR_GEO = mirrorGeo();
/** 3 cm 에서 기울기 0~30° 의 무늬(면을 기울이는 장면) */
export const PAT_TILT = Array.from({length: 31}, (_, d) => pattern(LAM_S, 720, d));
/** 무늬를 다이얼 값마다(곡선의 짝수 점) 미리 계산 — 다이얼을 돌리는 동안 가장 가까운 것을 쓴다 */
export const PATS = CURVE.filter((_, i) => i % 2 === 0).map(c => pattern(c.lam, 180));
export function patternAt(lam) { const u = lamToU(lam) * 80, i = Math.max(0, Math.min(80, Math.round(u))); return PATS[i]; }
/** 3 cm 에서 기울기 0° → 30°(면을 기울이기): 기울기마다 레이더 쪽 메아리 — 곡선과 같은 정의(그 기울기 ±5° 의 여섯 각 평균) */
export const TILT_SWEEP = (() => {
  const all = Array.from({length: 41}, (_, i) => i - 5), s = P.solveRod(ROD.L, LAM_S, ROD.a, all.map(thOf));
  const v = all.map((deg, j) => P.sigmaAt(s, j, thOf(deg)));
  return Array.from({length: 31}, (_, deg) => ({deg, s: [0, 2, 4, 6, 8, 10].reduce((m, k) => m + v[deg + k], 0) / 6}));
})();
export function echoTiltS(deg) { const i = Math.max(0, Math.min(29, Math.floor(deg))), q = deg - i; return Math.exp(Math.log(TILT_SWEEP[i].s) * (1 - q) + Math.log(TILT_SWEEP[i + 1].s) * q); }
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

// =====================================================================================================
// 화면의 자(같은 자)와 같은 시계
// =====================================================================================================
//  무대(world): 1 m = WS px, 코끝 X0, 땅 기준 Y0(y 위). 파면의 화면 속도 V px/s → 실제 빛보다 SLOW 배 느리게.
export const WS = 58, X0 = 230, Y0 = 860, V = 900;
export const wx = xm => X0 + xm * WS, wy = ym => Y0 - ym * WS;
export const SLOW = P.C / (V / WS);
export const RADAR_X = 96, EDGE_X = 150;                                // 레이더 그림(왼쪽 끝) · 메아리가 '레이더 쪽'에 닿았다고 보는 선
export const FB = [wx(FIN_B[0]), wy(FIN_B[1])], FT = [wx(FIN_T[0]), wy(FIN_T[1])];
export const FINC = [(FB[0] + FT[0]) / 2, (FB[1] + FT[1]) / 2];
export const LPX = lam => lam * WS;                                     // 무대에서의 파장(px)
/** 파면이 시각 tx 에 화면 왼쪽(x = 0)을 떠나면: 막대 가운데에 닿는 시각, 첫 메아리가 레이더 쪽 선에 닿는 시각 */
export const hitAt = tx => tx + FINC[0] / V;
export const backAt = tx => hitAt(tx) + (FINC[0] - EDGE_X) / V;
export const finTouch = tx => tx + Math.min(FB[0], FT[0]) / V;
//  확대 창(막대): 1 m = RZ px. 칠 확대 창: 1 cm = CZ px, 파면 속도 VC px/s.
export const RZ = 220, ZC = [540, 640];
export const CZ = 60, VC = 360, SLOW_COAT = P.C / (VC / (CZ * 100));
//  빔 무대(거리 축척 — 모형기는 점): 레이더 BR, 겨누는 방향 BA(위로 잰 각), 모형기 점까지 BDIST px
export const BR = [150, 1120], BA = 47 * D2R, BDIST = 700;
export const BDOT = [BR[0] + BDIST * Math.cos(BA), BR[1] - BDIST * Math.sin(BA)];
export const ANT_PXM = 2.4;                                              // 안테나 비교 자: 1 m = 2.4 px
export const antAt = q => ANT_D * Math.pow(ANT_X, q);                    // 안테나 폭(로그로 늘림)

const wordT = (tl, sid, w) => tl.wordStart(sid, w);
/** 장면마다의 사건 시각 — 그림·계기·소리가 모두 이것을 쓴다 */
export function plan(tl) {
  const S = id => tl.sentence(id), R = {};
  // hook: 2 m 파면이 0초에 떠남 → 부품 공진 → 메아리 → 되감기 → 3 cm 상태
  R.hook = {tx: 0, rw0: 2.7, rw1: 3.7};
  R.hook.touch = finTouch(0); R.hook.hit = hitAt(0); R.hook.back = backAt(0);
  R.morph = [S('s01').end + 0.1, S('s01').end + 0.9];
  // origin
  R.o10 = S('s02').start + 0.2;                       // 10 m 파면이 탑을 떠남
  R.o10hit = R.o10 + FINC[0] / V;
  R.year = S('s03').start + 0.1;
  R.wedge0 = S('s03').start + 1.2;                    // 모서리 확대: 파면이 왼쪽 끝을 떠남
  R.facet0 = S('s04').start + 0.4; R.facet1 = S('s04').end - 0.4;
  // essence: 다이얼 3 cm → 20 m(s05), 3 cm 머묾(s06), 3 cm → 2 m(s07)
  R.sweep0 = S('s05').start + 0.6; R.sweep1 = S('s05').end - 0.2;
  R.back0 = S('s06').start - 0.6; R.back1 = S('s06').start + 0.3;
  R.mirror = wordT(tl, 's06', '거울');
  R.toL0 = wordT(tl, 's07', '파장이') - 0.1; R.toL1 = R.toL0 + 1.4;
  // short
  R.rays0 = S('s08').start;                            // 3 cm 빛줄기
  R.tilt0 = wordT(tl, 's09', '기울여') - 0.3; R.tilt1 = R.tilt0 + 2.0;
  R.coat0 = S('s10').start + 0.2;                      // 칠 확대 창, 3 cm 파면이 위를 떠남
  R.quarter = wordT(tl, 's10', '사분의');
  R.mm = wordT(tl, 's11', '몇');
  // long
  R.dialL0 = wordT(tl, 's12', '이미터') - 0.2; R.dialL1 = R.dialL0 + 1.0;
  R.ltx = R.dialL1;                                    // 2 m 파면이 떠남
  R.lhit = hitAt(R.ltx); R.ltouch = finTouch(R.ltx);
  R.res = S('s13').start + 0.3;                        // 막대 확대: 전류 출렁임 시작
  R.l2tx = S('s14').start - 0.4; R.l2back = backAt(R.l2tx); R.l2hit = hitAt(R.l2tx);
  R.coatL = S('s15').start + 0.2;
  R.to20a = wordT(tl, 's16', '훨씬') - 0.2; R.to20b = R.to20a + 1.6;
  R.vhf = S('s17').start + 0.5; R.back2a = wordT(tl, 's17', '맞먹는') - 0.2; R.back2b = R.back2a + 1.2;
  // beam
  R.beam0 = S('s18').start + 0.3;                      // 3 cm 빔
  R.beamL = wordT(tl, 's18', '넓게') - 0.5;            // 2 m 빔(같은 안테나)
  R.grow0 = wordT(tl, 's19', '파장이') - 0.2; R.grow1 = wordT(tl, 's19', '육십칠배') + 0.8;
  R.shrink0 = S('s20').start - 0.5; R.shrink1 = S('s20').start + 0.4;
  R.where = wordT(tl, 's20', '방향은') - 0.2;
  // track: 찾는 레이더의 넓은 빔이 돎 → 모형기를 지나면 '이 안 어딘가' → 정밀 레이더의 좁은 빔이 그 안을 짚음
  R.scan0 = S('s21').start + 0.2; R.scanW = 25 * D2R;                 // 1초에 25° 도는 설명용 빠르기
  R.scanFrom = 95 * D2R;                                                // 위쪽 왼편에서 시작해 시계 방향으로
  R.found = R.scan0 + (R.scanFrom - BA) / R.scanW;                     // 빔 가운데가 모형기 방향을 지나는 시각
  R.fine0 = Math.max(R.found + 1.0, S('s22').start + 0.2); R.fine1 = R.fine0 + 2.4;
  // close
  R.ctx = S('s24').start + 0.2; R.cback = backAt(R.ctx); R.chit = hitAt(R.ctx);
  R.end = S('s25').start;
  return R;
}
