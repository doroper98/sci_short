// 93 원자 모형 — 모형(수소 원자의 전자 구름 점, 고전 붕괴 나선, 에너지 곡선). 장면·소리·계기가 같은 값을 쓴다.
// 길이 단위는 보어 반지름 a0(0.0529 nm). 구름의 점은 수소 원자의 정확한 확률 밀도(1s: r² e^(−2r) · 방향 고름,
// 2p: r⁴ e^(−r) · cos²θ)에서 씨앗 고정 난수로 한 번 뽑고 영상 내내 움직이지 않는다(점 하나는 '한 번 잰 자리'이지 전자의 길이 아니다).
// 고전 붕괴: 라모어 식 + 뉴턴 원운동 → r³ 이 시간에 비례해 줄어든다. r(τ) = R0 (1 − τ)^(1/3), τ = t / T_COLLAPSE.
// T_COLLAPSE = 4π²ε0²m²c³a0³/e⁴ ≈ 1.56 × 10⁻¹¹ 초(brief.md 출처).
import {rng} from '../../pipeline/render/index.mjs';

export const A0_NM = 0.0529;
export const T_COLLAPSE = 1.56e-11;

/** 감마(k, s) 난수 — 정수 k. */
function gammaK(R, k, s) { let a = 0; for (let i = 0; i < k; i++) { let u = 0; while (u === 0) u = R(); a -= Math.log(u); } return a * s; }

// ---- 1s 구름: N1 점. P1[i*3..] = (x, y, z) a0, 화면 위 = +y, 화면 앞 = +z. R1[i] = 핵에서의 거리(a0).
export const N1 = 9000;
export const P1 = new Float32Array(N1 * 3), R1 = new Float32Array(N1), S1 = new Float32Array(N1);
{
  const R = rng(193_1926);
  for (let i = 0; i < N1; i++) {
    const r = gammaK(R, 3, 0.5), mu = 2 * R() - 1, ph = 2 * Math.PI * R(), s = Math.sqrt(1 - mu * mu);
    P1[i * 3] = r * s * Math.cos(ph); P1[i * 3 + 1] = r * mu; P1[i * 3 + 2] = r * s * Math.sin(ph); R1[i] = r; S1[i] = R();
  }
}
// ---- 2p 구름(축 z 방향 아령을 화면 위아래(y)로 세움): N2 점.
export const N2 = 7000;
export const P2 = new Float32Array(N2 * 3), S2 = new Float32Array(N2);
{
  const R = rng(1932_93);
  for (let i = 0; i < N2; i++) {
    const r = gammaK(R, 5, 1), mu = Math.cbrt(2 * R() - 1), ph = 2 * Math.PI * R(), s = Math.sqrt(1 - mu * mu);
    P2[i * 3] = r * s * Math.cos(ph); P2[i * 3 + 1] = r * mu; P2[i * 3 + 2] = r * s * Math.sin(ph); S2[i] = R();
  }
}

/** 거리별 점 수(앞 n 개의 1s 점): 칸 폭 dr(a0), 칸 수 nb. */
export function radialHist(n, dr = 0.2, nb = 25) {
  const h = new Float32Array(nb), m = Math.min(N1, Math.max(0, Math.floor(n)));
  for (let i = 0; i < m; i++) { const b = Math.floor(R1[i] / dr); if (b < nb) h[b]++; }
  return h;
}
/** 1s 의 거리 분포 P(r) = 4 r² e^(−2r) (a0 단위, 봉우리 r = 1 에서 4/e² ≈ 0.541). */
export const radialP = r => 4 * r * r * Math.exp(-2 * r);

// ---- 고전 붕괴(나선): τ 0..1. 각속도 ∝ r^(−3/2)(케플러) → 각 θ(τ) = ∫ ω dt. r = (1 − τ)^(1/3).
//      θ(τ) = W0 · ∫0^τ (1 − u)^(−1/2) du = 2 W0 (1 − √(1 − τ)). W0 = 처음 반지름에서의 한 바퀴 수(그림용).
export const spiralR = tau => Math.cbrt(Math.max(0, 1 - tau));
export const spiralAngle = (tau, turns0 = 6) => 2 * Math.PI * turns0 * 2 * (1 - Math.sqrt(Math.max(0, 1 - tau)));

// ---- 에너지 곡선(a0·하트리 단위): 운동 에너지 ≈ 1/(2 r²), 당김 −1/r, 합 E(r) = 1/(2r²) − 1/r, 가장 낮은 곳 r = 1 에서 −0.5.
export const eKin = r => 0.5 / (r * r);
export const ePot = r => -1 / r;
export const eTot = r => eKin(r) + ePot(r);
