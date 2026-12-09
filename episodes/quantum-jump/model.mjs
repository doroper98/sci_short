// 97 양자 도약 — 모형(수소 원자의 에너지 값·전자 구름·빛의 파동·스펙트럼). kit.mjs·plan.mjs·장면·make_sound.mjs 가 같은 값을 쓴다.
// 길이 단위는 보어 반지름 a0(0.0529 nm), 에너지는 eV. 화면의 자는 하나다: 1 a0 = A0 px(원자 장면 전체에서 고정).
// 전자 구름은 수소 원자의 정확한 파동 함수(1s, 2p_z, 3d_z²)의 확률 밀도에서 뽑은 점이다(설명 모형 — 점 하나하나가 전자가 아니라, 점이 짙은 곳이 전자가 발견될 확률이 높은 곳).
// 점의 자리는 모듈을 읽을 때 씨앗 고정 난수로 한 번 만들고 영상 내내 움직이지 않는다 — 전자가 '도는 길'이 없다는 것이 이 편의 답이므로 점을 움직이지 않는다.
// 상태가 바뀌면 점마다의 짙기(가중치)만 바뀐다. 두 상태가 섞인 동안에는 겹침 항이 빛의 진동수로 흔들려 구름이 위아래로 출렁인다(전기 쌍극자 진동, 반고전 모형).
import {rng} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const A0 = 22;                                   // 1 a0 = 22 px
export const ATOM = {x: 390, y: 790};                   // 핵의 자리(화면)
export const RY = 13.6;                                 // 수소의 이온화 에너지 13.598 eV 를 반올림(NIST)
export const E = n => -RY / (n * n);                    // 에너지 값(eV): -13.6, -3.40, -1.51 …
export const GAP21 = E(2) - E(1), GAP32 = E(3) - E(2);  // 10.2 eV, 1.889 eV
export const NM21 = 121.57, NM32 = 656.28;              // 관측 파장(nm, NIST): 라이먼 알파(자외선), 발머 알파(붉은 빛)
export const LIFE_2P_NS = 1.6;                          // 수소 2p 의 평균 수명(ns)

// ---- 스펙트럼(관측 파장, 공기 중, nm — NIST Handbook of Basic Atomic Spectroscopic Data)
export const BALMER = [{n: 3, nm: 656.28}, {n: 4, nm: 486.13}, {n: 5, nm: 434.05}, {n: 6, nm: 410.17}];
/** 보어의 식(뤼드베리 식)으로 계산한 n → 2 의 파장(nm, 진공). 관측값과 0.03% 안에서 같다(공기 중 값과의 차이). */
export const bohrNm = n => 1e7 / (109677.58 * (1 / 4 - 1 / (n * n)));
// 네온(Ne I)의 580~706 nm 센 선(세기 100 이상)과 나트륨(Na I)의 D 선: [파장 nm, 표의 세기]
export const NEON = [[585.249, 200], [588.190, 100], [603.000, 100], [607.434, 100], [614.306, 100], [616.359, 100], [621.728, 100], [626.650, 100],
  [633.443, 100], [638.299, 100], [640.225, 200], [650.653, 150], [659.895, 100], [692.947, 1000], [702.405, 300], [703.241, 800], [705.911, 100]];
export const SODIUM = [[588.995, 1000], [589.592, 500]];
/** 파장(nm) → 화면 색(#RRGGBB). Bruton 의 근사(감마 0.8). 380~780 nm 밖은 검정. */
export function nmToRgb(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = (440 - nm) / 60; b = 1; }
  else if (nm >= 440 && nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm >= 490 && nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm >= 510 && nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm >= 580 && nm < 645) { r = 1; g = (645 - nm) / 65; }
  else if (nm >= 645 && nm <= 780) { r = 1; }
  const f = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1;
  const ch = v => Math.round(255 * Math.pow(Math.max(0, v * f), 0.8)).toString(16).padStart(2, '0');
  return '#' + ch(r) + ch(g) + ch(b);
}
// 눈에 보이는 등의 색(여러 선이 섞인 색 — 어림) / 빛 한 가닥의 색
export const LAMP = {h: '#FF5E86', ne: '#FF5A1F', na: '#FFC21F'};   // 수소 방전관(분홍), 네온사인(주황), 나트륨등(노랑)
export const UV = '#CDBBFF';                                          // 121.6 nm 자외선(눈에 보이지 않음 — 옅은 보라로 그림)
export const RED = nmToRgb(NM32);                                     // 656 nm

// ---- 스펙트럼 띠의 자리(화면): 400~720 nm 가 x 200~700. 줄 k(0 = 맨 아래 수소) 는 위로 56 px 씩.
export const STRIP = {x0: 200, x1: 700, y0: 1146, h: 44, pitch: 56, nm0: 400, nm1: 720, labelX: 184, tickY: 1220};
export const nmX = nm => STRIP.x0 + (nm - STRIP.nm0) / (STRIP.nm1 - STRIP.nm0) * (STRIP.x1 - STRIP.x0);
export const stripY = k => STRIP.y0 - k * STRIP.pitch;

// ---- 에너지 사다리의 자리(화면): 세로 1 eV = 44 px, 위가 높은 에너지. 0 eV(전자가 떨어져 나가는 값) y 520, 첫째 y 1118.4, 둘째 669.6, 셋째 586.5
export const LAD = {x0: 736, x1: 948, y0: 444, y1: 1172, lx0: 812, lx1: 932, yZero: 520, pxEv: 44, labelX: 800, ax: 872};
export const levelY = n => LAD.yZero + (RY / (n * n)) * LAD.pxEv;

// ---- 보어의 그림: n 번째 궤도의 반지름 n² a0(px), 한 바퀴 도는 시간은 n³ 에 비례(첫째 궤도를 화면에서 T1 초로 느리게 그림)
export const ringR = n => n * n * A0;
export const BOHR_T1 = 0.9;
export const bohrAngle = (n, t, a0 = 0) => a0 + 2 * Math.PI * t / (BOHR_T1 * n * n * n);
export const ringPos = (n, ang) => [ATOM.x + ringR(n) * Math.cos(ang), ATOM.y - ringR(n) * Math.sin(ang)];

// ---- 빛의 파동(화면): 모든 빛은 같은 빠르기 C_PX 로 간다. 파장은 실제 비율 그대로(자외선 121.6 nm : 붉은 빛 656.3 nm = 60 px : 324 px).
// 실제 파장은 이 자로 5만 px(자외선)이어서 약 840배 줄여 그렸고, 구름이 섞여 출렁이는 횟수(실제 수백만 번)도 몇 번으로 줄였다 — 화면의 칩과 README 에 적는다.
export const C_PX = 150;                                // px/s
export const LAM = {uv: 60, red: 60 * NM32 / NM21};     // 60 px, 323.9 px
export const FREQ = {uv: C_PX / 60, red: C_PX / (60 * NM32 / NM21)};   // 2.5 Hz, 0.463 Hz — 구름이 출렁이는 진동수와 같다(같은 시계)
/** 빛의 위상(rad): 자리 x(px, 핵을 지나는 가로선 위), 시각 t, 진행 방향 dir(+1 오른쪽). 핵의 자리에서 t = t0 일 때 0. */
export const wavePhase = (kind, x, t, t0 = 0, dir = 1) => 2 * Math.PI * (FREQ[kind] * (t - t0) - dir * (x - ATOM.x) / LAM[kind]);

// ---------------------------------------------------------------------------------------------------
// 전자 구름의 점
// ---------------------------------------------------------------------------------------------------
const C1 = 1 / Math.sqrt(Math.PI), C2 = 1 / (4 * Math.sqrt(2 * Math.PI)), C3 = 1 / (81 * Math.sqrt(6 * Math.PI));
/** 파동 함수 값(실수): 자리 (x, y, z) a0. z = 화면의 위쪽, y = 화면 속으로. [ψ1s, ψ2pz, ψ3dz²] */
export function psi(x, y, z) {
  const r = Math.hypot(x, y, z);
  return [C1 * Math.exp(-r), C2 * z * Math.exp(-r / 2), C3 * (3 * z * z - r * r) * Math.exp(-r / 3)];
}
export const NSAMP = [1400, 3200, 5400];                 // 1s, 2p, 3d 의 밀도에서 뽑은 점 수(큰 구름일수록 많이)
export const NDOT = NSAMP[0] + NSAMP[1] + NSAMP[2];
export const DX = new Float32Array(NDOT), DZ = new Float32Array(NDOT);          // 점의 자리(a0): 화면 x = ATOM.x + A0·DX, y = ATOM.y − A0·DZ
export const F1 = new Float32Array(NDOT), F2 = new Float32Array(NDOT), F3 = new Float32Array(NDOT);   // ψk / √g (g = 점을 뽑은 섞인 밀도)
export const DR = new Float32Array(NDOT);                                       // 점의 반지름(px)
{
  const R = rng(970926), u = () => { let v = 0; while (v === 0) v = R(); return v; };
  const gam = (k, s) => { let a = 0; for (let i = 0; i < k; i++) a -= Math.log(u()); return a * s; };   // 감마(k, s) 분포
  let i = 0;
  const put = (r, mu) => {
    const ph = 2 * Math.PI * R(), rho = r * Math.sqrt(Math.max(0, 1 - mu * mu)), x = rho * Math.cos(ph), y = rho * Math.sin(ph), z = r * mu;
    const [p1, p2, p3] = psi(x, y, z), g = (NSAMP[0] * p1 * p1 + NSAMP[1] * p2 * p2 + NSAMP[2] * p3 * p3) / NDOT, s = 1 / Math.sqrt(g);
    DX[i] = x; DZ[i] = z; F1[i] = p1 * s; F2[i] = p2 * s; F3[i] = p3 * s; DR[i] = 1.8 + 0.9 * R(); i++;
  };
  for (let k = 0; k < NSAMP[0]; k++) put(gam(3, 0.5), 2 * R() - 1);                         // 1s: r² e^(−2r), 방향 고름
  for (let k = 0; k < NSAMP[1]; k++) put(gam(5, 1), Math.cbrt(2 * R() - 1));                // 2p_z: r⁴ e^(−r), cos²θ
  for (let k = 0; k < NSAMP[2]; k++) { let mu; do { mu = 2 * R() - 1; } while (4 * R() > (3 * mu * mu - 1) ** 2); put(gam(7, 1.5), mu); }   // 3d_z²: r⁶ e^(−2r/3), (3cos²θ−1)²
}
const WBUF = new Float32Array(NDOT);
/**
 * 점마다의 짙기(평균 1). c = [c1, c2, c3] 세 상태의 진폭(실수, 제곱의 합 1), ph12·ph23 = 이웃한 두 상태 사이의 위상(rad).
 * 한 번에 섞는 것은 이웃한 둘뿐이다(1s+2p 또는 2p+3d). 겹침 항 없이 섞으려면(모양을 차례로 보여 줄 때) 위상에 Math.PI/2 를 준다.
 * cos(ph12) > 0 이면 1s+2p 구름이 위쪽(+z)으로, < 0 이면 아래쪽으로 쏠린다.
 */
export function weights(c, ph12 = Math.PI / 2, ph23 = Math.PI / 2, out = WBUF) {
  const a = c[0], b = c[1], d = c[2], k12 = 2 * a * b * Math.cos(ph12), k23 = 2 * b * d * Math.cos(ph23), aa = a * a, bb = b * b, dd = d * d;
  for (let i = 0; i < NDOT; i++) { const f1 = F1[i], f2 = F2[i], f3 = F3[i]; out[i] = aa * f1 * f1 + bb * f2 * f2 + dd * f3 * f3 + k12 * f1 * f2 + k23 * f2 * f3; }
  return out;
}
/** 구름의 무게 중심의 높이 ⟨z⟩(a0) — 점으로 어림(계기·검증용). */
export function meanZ(w) { let s = 0, n = 0; for (let i = 0; i < NDOT; i++) { s += w[i] * DZ[i]; n += w[i]; } return s / n; }

// ---- 전이의 진행: q 0..1 을 섞임 각 θ = π·ease(q) 로. 아래 상태의 진폭 cos(θ/2), 위 상태 sin(θ/2)(흡수). 방출은 q 를 거꾸로.
export const smooth = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
/** 흡수: q 0 → 1 에 아래 상태에서 위 상태로. 돌려주는 값 [아래 진폭, 위 진폭, 위 상태의 확률]. */
export function mixAmp(q) { const th = Math.PI * smooth(q), lo = Math.cos(th / 2), up = Math.sin(th / 2); return [lo, up, up * up]; }

// ---- 방전관(hook·ending): 가로로 누운 유리관. 확대의 중심은 핵의 자리(ATOM) — 관 속의 그 점에 있는 원자 하나로 들어간다.
export const TUBE = {x0: 110, x1: 970, cy: 800, r: 62, cap: 54};
