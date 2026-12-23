// 69 양자 터널링 — 계산 모형. 1차원 네모 벽에 부딪히는 전자(에너지 1 eV, 벽 높이 2 eV)의 슈뢰딩거 방정식 정확한 해.
// 길이 nm, 에너지 eV. 화면의 나선(실수부·허수부), 벽의 그림자(실수부), 확률 숫자가 모두 여기서 나온다.
export const C2 = Math.sqrt(2 * 510998.9) / 197.327;     // sqrt(2 m_e)/ħ [1/(nm·√eV)] = 5.123
export const E0 = 1, V0 = 2, D1 = 0.4, D2 = 0.8, K0 = C2 * Math.sqrt(E0), LAMBDA = 2 * Math.PI / K0;
const cx = (a, b = 0) => [a, b], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a, b) => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };
const ei = p => [Math.cos(p), Math.sin(p)];
/** 정상 상태의 계수: 왼쪽 e^{ikx} + r e^{-ikx}, 벽 안(0..d) A e^{κx} + B e^{-κx}, 오른쪽 T e^{ik(x-d)}. κ 는 E > V 이면 순허수(복소수로 다룸). */
export function coef(k, d, V = V0) {
  const E = (k / C2) ** 2, s = Math.sqrt(Math.abs(V - E)) * C2, q = E < V ? cx(s) : cx(0, s), ik = cx(0, k);
  // x = d 에서 T = 1 로 두고 거꾸로 푼다
  const r1 = div(ik, q), eP = E < V ? cx(Math.exp(s * d)) : ei(s * d), eM = E < V ? cx(Math.exp(-s * d)) : ei(-s * d);
  const A = mul(mul(cx(0.5), add(cx(1), r1)), eM), B = mul(mul(cx(0.5), add(cx(1), mul(cx(-1), r1))), eP);
  const f0 = add(A, B), g0 = mul(q, add(A, mul(cx(-1), B)));      // ψ(0), ψ'(0)
  const inc = mul(cx(0.5), add(f0, div(g0, ik))), ref = mul(cx(0.5), add(f0, mul(cx(-1), div(g0, ik))));
  return {k, d, E, q, A: div(A, inc), B: div(B, inc), r: div(ref, inc), T: div(cx(1), inc)};
}
export function psi(c, x) {
  if (x < 0) return add(ei(c.k * x), mul(c.r, ei(-c.k * x)));
  if (x > c.d) return mul(c.T, ei(c.k * (x - c.d)));
  const e = c.q[1] === 0 ? [cx(Math.exp(c.q[0] * x)), cx(Math.exp(-c.q[0] * x))] : [ei(c.q[1] * x), ei(-c.q[1] * x)];
  return add(mul(c.A, e[0]), mul(c.B, e[1]));
}
export const prob = z => z[0] * z[0] + z[1] * z[1];
/** 벽 너머로 지나갈 확률(정확한 식과 같음). */
export const transmit = d => prob(coef(K0, d).T);
export const T1 = transmit(D1), T2 = transmit(D2);
/** 파동 묶음: 여러 k 의 정상 상태를 겹친다. x0 [nm] 에서 출발, 폭 sig [nm]. t 는 fs. */
export class Packet {
  constructor({d = D1, x0 = -3.2, sig = 0.95, xs}) {
    this.xs = xs; this.d = d; const n = 121, w = 1 / (2 * sig), M = xs.length; this.n = n;
    this.E = new Float64Array(n); this.re = new Float64Array(n * M); this.im = new Float64Array(n * M);
    const ks = []; let nrm = 0;
    for (let i = 0; i < n; i++) { const k = K0 + (i / (n - 1) - 0.5) * 9 * w; ks.push(k); nrm += Math.exp(-(((k - K0) / (2 * w)) ** 2)); }
    let P = 0, PT = 0;
    ks.forEach((k, i) => {
      if (k < 0.3) return;
      const c = coef(k, d), g = Math.exp(-(((k - K0) / (2 * w)) ** 2)) / nrm, ph = ei(-(k - K0) * x0); this.E[i] = c.E - E0;
      P += g * g; PT += g * g * prob(c.T);
      for (let j = 0; j < M; j++) { const z = mul(mul(ph, psi(c, xs[j])), cx(g)); this.re[i * M + j] = z[0]; this.im[i * M + j] = z[1]; }
    });
    this.T = PT / P;
  }
  /** t [fs], 화면용 통째 회전 위상 rot(라디안) → out = Float64Array(2M). 빠른 공통 진동 e^{-iE0 t/ħ} 는 rot 로 바꿔 보인다(모양·확률은 그대로). */
  at(t, rot, out) {
    const {n, E, re, im} = this, M = this.xs.length; out.fill(0);
    for (let i = 0; i < n; i++) { const a = -E[i] * t / 0.6582 + rot, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < M; j++) { const R = re[i * M + j], I = im[i * M + j]; out[2 * j] += R * c - I * s; out[2 * j + 1] += R * s + I * c; } }
    return out;
  }
}
/** 묶음의 빠르기 [nm/fs]. */
export const VG = 2 * E0 / (K0 * 0.6582);
/** 이어지는 파동(정상 상태) 표본: out = 2M, 통째 회전 rot. 되돌아가는 파동은 벽 앞 약 1 nm 까지만 그린다(반사된 앞머리가 막 되돌아가기 시작한 때 —
 *  다 겹치면 거의 제자리 파동이라 들어오는 나선이 보이지 않는다). 벽 안과 벽 너머는 정확한 해 그대로다. */
export function steady(c, xs, rot, out) { const e = ei(rot); xs.forEach((x, j) => { let z; if (x < 0) { const u = Math.min(1, Math.max(0, (x + 1.1) / 1.0)), w = u * u * (3 - 2 * u); z = add(ei(c.k * x), mul(cx(w), mul(c.r, ei(-c.k * x)))); } else z = psi(c, x); z = mul(z, e); out[2 * j] = z[0]; out[2 * j + 1] = z[1]; }); return out; }
export const linspace = (a, b, n) => Array.from({length: n}, (_, i) => a + (b - a) * i / (n - 1));
