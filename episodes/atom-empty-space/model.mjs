// 121 원자의 빈 공간 — 모형(원자의 전자 구름 점, 두 구름의 겹침, 밀어내는 에너지와 힘, 에너지 계단, 별의 버팀).
// 장면·계기·소리가 같은 값을 쓴다. 길이 단위는 a = 0.06 nm(그림 속 바깥 껍질이 옅어지는 길이), 거리 d 는 nm.
//   구름:   바깥 껍질 P(r) ∝ r⁴ e^(−r/0.6a)(슬레이터 2s·2p 꼴), 안쪽 껍질 P(r) ∝ r² e^(−2r/0.32a)(1s 꼴) — 점 하나 = 확률 밀도에서 뽑은 자리 하나
//   겹침:   S(d) = e^(−R)(1 + R + R²/3), R = d/a (1s 꼴 두 구름의 겹침 적분)
//   에너지: E(d) = exp(−(d − D_STOP)/ρ), ρ = 0.03 nm = a/2 (보른–마이어 꼴. ρ 의 실제 범위는 0.02~0.035 nm 안팎)
//   힘:     F(d) = −dE/dd = E/ρ → 멈춘 자리의 힘을 1 로 한 F(d) = E(d). 0.03 nm 다가갈 때마다 e ≈ 2.7 배.
// 씨앗 고정 난수만 쓴다(Math.random 없음). 물질의 정밀 계산이 아니라 설명용 모형이다(brief.md 단순화 메모).
import {rng} from '../../pipeline/render/index.mjs';

export const A_NM = 0.06, RHO = 0.03, D_STOP = 0.37, D_FAR = 0.62;

function gammaK(R, k, s) { let a = 0; for (let i = 0; i < k; i++) { let u = 0; while (u === 0) u = R(); a -= Math.log(u); } return a * s; }
/** 원자 하나의 구름 점 n 개(단위 a): 여섯에 하나 꼴은 안쪽 껍질, 나머지는 바깥 껍질. RR[i] = 핵에서의 거리. */
function makeCloud(n, seed) {
  const R = rng(seed), P = new Float32Array(n * 3), RR = new Float32Array(n), Q = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const inner = i % 6 === 0, r = inner ? gammaK(R, 3, 0.16) : gammaK(R, 5, 0.6), mu = 2 * R() - 1, ph = 2 * Math.PI * R(), s = Math.sqrt(1 - mu * mu);
    P[i * 3] = r * s * Math.cos(ph); P[i * 3 + 1] = r * mu; P[i * 3 + 2] = r * s * Math.sin(ph); RR[i] = r; Q[i] = R();
  }
  // 뒤(z 작음) → 앞 차례로 놓는다: 앞의 점이 나중에 그려져 앞뒤가 맞다. 어느 앞부분만 써도 치우치지 않게 take(m) 이 앞의 m 개를 고른 다음 차례를 매긴다
  const cache = new Map(), take = m => { if (!cache.has(m)) { const id = Array.from({length: m}, (_, i) => i).sort((a, b) => P[a * 3 + 2] - P[b * 3 + 2]), p = new Float32Array(m * 3), r = new Float32Array(m), q = new Float32Array(m); id.forEach((k, i) => { p.set([P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], i * 3); r[i] = RR[k]; q[i] = Q[k]; }); cache.set(m, {P: p, R: r, Q: q}); } return cache.get(m); };
  return {n, take};
}
export const CLOUDS = [makeCloud(11000, 121_1925), makeCloud(11000, 121_1967)];   // [손의 원자, 책상의 원자]

export const overlap = d => { const R = d / A_NM; return Math.exp(-R) * (1 + R + R * R / 3); };
export const energy = d => Math.exp(-(d - D_STOP) / RHO);          // 멈춘 자리에서 1
export const force = d => energy(d);                                // F = E/ρ, 멈춘 자리의 힘(= 손이 누르는 힘)을 1 로 잰 값
const sm = x => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };
/** 낮은 칸이 차 있어 위로 올라간 칸 수(0~3) — 에너지 E(d) 만의 함수(같은 거리면 같은 칸). */
export const HOPS = [[0.10, 0.09], [0.34, 0.14], [0.74, 0.2]];
export const hops = d => { const e = energy(d); return HOPS.reduce((s, [e0, w]) => s + sm((e - e0) / w), 0); };

/** 전기 힘의 크기 막대: 중성 원자 둘 사이의 밀어냄(전자–전자, 핵–핵)과 당김(핵–전자)은 멀리서 크기가 같다 — 둘 다 1/d 로 잰 그림용 값. */
export const coulomb = d => 0.42 / d;

/** 별: 반지름 R(멈춘 크기 = 1). 안으로 당기는 중력 ∝ 1/R², 전자가 버티는 힘 ∝ 1/R³ — R = 1 에서 같다. */
export const starPull = R => 1 / (R * R), starPush = R => 1 / (R * R * R);

/** 야구장 자: 원자 지름 200 m 로 키우면 핵 지름 약 7 mm(탄소 어림: 1.5×10⁻¹⁰ m / 5×10⁻¹⁵ m = 3만 배). */
export const BALLPARK_M = 200, RATIO = 30000, PEA_M = BALLPARK_M / RATIO;
