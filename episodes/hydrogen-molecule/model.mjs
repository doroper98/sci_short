// 119 수소 분자 — 모형(전자 구름의 점, 에너지 곡선, 기체 입자). 장면·소리·계기가 같은 값을 쓴다.
// 길이 단위는 보어 반지름 a0(0.0529 nm). 핵은 x 축 위 ∓R/2 에 있다(A 왼쪽, B 오른쪽).
// 전자 1 의 확률 밀도(LCAO, 1s 두 개의 합):  ρ₁ = (1 − w)·|A|² + w·(A + B)² / (2(1 + S)),  전자 2 는 좌우를 뒤집은 것.
//   w = 0  전자 1 이 원자 A 에만 (떨어진 원자),  w = 1  두 핵에 걸쳐 퍼진 결합 상태.  S(R) = e^(−R)(1 + R + R²/3).
// 점은 씨앗 고정 난수 셋(u1, u2, φ)을 ρ₁ 의 누적 분포에 차례로 되대응해 뽑는다(x 의 주변 분포 → 그 x 에서 축까지의 거리).
// 그래서 R·w 가 조금 바뀌면 점도 조금만 움직인다(튀지 않는다). (R, w) 격자에서 미리 계산하고 사이는 선형 보간한다.
import {rng} from '../../pipeline/render/index.mjs';

export const A0_NM = 0.0529;
export const R_EQ = 0.074 / A0_NM;          // ≈ 1.40 a0
export const S = R => Math.exp(-R) * (1 + R + R * R / 3);

const RN = [0.45, 0.7, 1.0, 1.4, 1.8, 2.2, 2.7, 3.3, 4, 5, 6.5, 8.5, 12], WN = [0, 0.25, 0.5, 0.75, 1];
export const N = 9000;
/** 씨앗: 점마다 φ(축 둘레 각)와 반짝임 위상 */
export const PHI = new Float32Array(N), TW = new Float32Array(N);
const TAB = [];   // TAB[iw][ir] = Float32Array(N·2) (x, s)
{
  const Rr = rng(119_1927), u1 = new Float64Array(N), u2 = new Float64Array(N);
  for (let i = 0; i < N; i++) { u1[i] = (i + Rr()) / N; u2[i] = Rr(); PHI[i] = 2 * Math.PI * Rr(); TW[i] = Rr(); }
  // u1 을 줄 세워 뽑았으므로(층화) 순서를 섞는다 — 앞에서 n 개만 써도 고르게
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(Rr() * (i + 1)); const a = u1[i]; u1[i] = u1[j]; u1[j] = a; }
  const NX = 240, NS = 90, XM = 6.5, SM = 6.5;
  const sg = Float64Array.from({length: NS + 1}, (_, k) => SM * Math.pow(k / NS, 1.6));
  WN.forEach((w, iw) => { TAB[iw] = RN.map(R => {
    const x0 = -R / 2 - XM, dx = (R + 2 * XM) / NX, cumS = new Float64Array((NX + 1) * (NS + 1)), mx = new Float64Array(NX + 1), n2 = 2 * (1 + S(R));
    for (let ix = 0; ix <= NX; ix++) {
      const x = x0 + ix * dx; let c = 0, prev = 0;
      for (let k = 0; k <= NS; k++) {
        const s = sg[k], a = Math.exp(-Math.hypot(x + R / 2, s)), b = Math.exp(-Math.hypot(x - R / 2, s));
        const f = ((1 - w) * a * a + w * (a + b) * (a + b) / n2) * s;
        if (k) c += (f + prev) / 2 * (s - sg[k - 1]); prev = f; cumS[ix * (NS + 1) + k] = c;
      }
      mx[ix] = c;
    }
    const cx = new Float64Array(NX + 1); for (let ix = 1; ix <= NX; ix++) cx[ix] = cx[ix - 1] + (mx[ix] + mx[ix - 1]) / 2;
    const tot = cx[NX], out = new Float32Array(N * 2);
    const invS = (ix, u) => { const o = ix * (NS + 1), T = cumS[o + NS] * u; let lo = 0, hi = NS; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cumS[o + m] <= T) lo = m; else hi = m; } const a = cumS[o + lo], b = cumS[o + hi]; return sg[lo] + (sg[hi] - sg[lo]) * (b > a ? (T - a) / (b - a) : 0); };
    for (let i = 0; i < N; i++) {
      const T = u1[i] * tot; let lo = 0, hi = NX; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cx[m] <= T) lo = m; else hi = m; }
      const q = cx[hi] > cx[lo] ? (T - cx[lo]) / (cx[hi] - cx[lo]) : 0;
      out[i * 2] = x0 + (lo + q) * dx; out[i * 2 + 1] = invS(lo, u2[i]) * (1 - q) + invS(hi, u2[i]) * q;
    }
    return out;
  }); });
}
const cell = (G, v) => { let i = 0; while (i < G.length - 2 && v > G[i + 1]) i++; return [i, Math.max(0, Math.min(1, (v - G[i]) / (G[i + 1] - G[i])))]; };
/** 전자 1 의 점 자리 표집기: 상태 (R, w) → get(i, out) 이 out = [x, s] 를 채운다. 전자 2 는 x 를 뒤집어 쓴다. */
export function sampler(R, w) {
  const [ir, fr] = cell(RN, R), [iw, fw] = cell(WN, w), a = TAB[iw][ir], b = TAB[iw][ir + 1], c = TAB[iw + 1][ir], d = TAB[iw + 1][ir + 1];
  const k0 = (1 - fr) * (1 - fw), k1 = fr * (1 - fw), k2 = (1 - fr) * fw, k3 = fr * fw;
  return (i, out) => { const j = i * 2; out[0] = a[j] * k0 + b[j] * k1 + c[j] * k2 + d[j] * k3; out[1] = a[j + 1] * k0 + b[j + 1] * k1 + c[j + 1] * k2 + d[j + 1] * k3; };
}
/** 거리만 주면 쓰는 '퍼짐' w: 3.6 a0 부터 섞이기 시작해 1.7 a0 에서 다 섞인다(그림의 약속). */
export const wOf = R => { const q = Math.max(0, Math.min(1, (3.8 - R) / 2.1)); return q * q * (3 - 2 * q); };

/** 전자 하나 몫의 평균 밀도(원자 하나의 핵 자리 = 1/2 이 되는 단위): 등밀도 껍질·단면 곡선에 쓴다. */
export function rho(x, s, R, w) {
  const a = Math.exp(-Math.hypot(x + R / 2, s)), b = Math.exp(-Math.hypot(x - R / 2, s));
  return (1 - w) * (a * a + b * b) / 2 + w * (a + b) * (a + b) / (2 * (1 + S(R)));
}
/** 축 위의 파동(1s 하나): e^(−|x − c|) */
export const psi1 = (x, c) => Math.exp(-Math.abs(x - c));

// ---- 에너지 곡선(전자볼트, 떨어진 두 원자 = 0) ------------------------------------------------------------------
export const DE = 4.75, RE = 0.074, AM = 19.4;      // 모스 곡선: 깊이(De), 가장 낮은 곳(nm), 굽은 정도(1/nm)
export const morse = r => { const q = 1 - Math.exp(-AM * (r - RE)); return DE * (q * q - 1); };
/** 헬륨 둘: 거의 밀어내기만(아주 얕은 끌림 약 0.001 eV 은 무시) */
export const helium = r => 5.2 * Math.exp(-(r - 0.105) / 0.026);

// ---- 기체(s19): 공 모양 그릇 안에서 벽에 튕기는 알갱이 n 개. 반지름 1 의 그릇, 1/60 초 간격으로 미리 계산(서로 부딪힘도 넣음). ------------
export function gas(seed, n, r, speed, sec = 16) {
  const R = rng(seed), p = [], v = [], spin = [];
  while (p.length < n) {
    const c = [2 * R() - 1, 2 * R() - 1, 2 * R() - 1].map(q => q * (1 - r)); if (Math.hypot(...c) > 1 - r - 0.02) continue;
    if (p.some(q => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 2 * r)) continue;
    const d = [2 * R() - 1, 2 * R() - 1, 2 * R() - 1], l = Math.hypot(...d) || 1, sp = speed * (0.7 + 0.6 * R());
    p.push(c); v.push(d.map(q => q / l * sp)); spin.push([R() * 6.28, (R() < 0.5 ? -1 : 1) * (0.8 + 1.2 * R()), R() * 3.14]);
  }
  const M = Math.ceil(sec * 60) + 2, out = new Float32Array(M * n * 3), dt = 1 / 60;
  for (let f = 0; f < M; f++) {
    for (let i = 0; i < n; i++) {
      out.set(p[i], (f * n + i) * 3);
      for (let k = 0; k < 3; k++) p[i][k] += v[i][k] * dt;
      const l = Math.hypot(...p[i]); if (l > 1 - r) { const u = p[i].map(q => q / l), vn = v[i][0] * u[0] + v[i][1] * u[1] + v[i][2] * u[2]; if (vn > 0) for (let k = 0; k < 3; k++) v[i][k] -= 2 * vn * u[k]; for (let k = 0; k < 3; k++) p[i][k] = u[k] * (1 - r); }
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = [0, 1, 2].map(k => p[j][k] - p[i][k]), l = Math.hypot(...d); if (l >= 2 * r || l < 1e-6) continue;
      const u = d.map(q => q / l), rv = [0, 1, 2].reduce((s, k) => s + (v[j][k] - v[i][k]) * u[k], 0); if (rv < 0) for (let k = 0; k < 3; k++) { v[i][k] += rv * u[k]; v[j][k] -= rv * u[k]; }
    }
  }
  return {n, spin, at(t, i) { const f = Math.max(0, Math.min(M - 2, t * 60)), a = Math.floor(f), q = f - a, o = (a * n + i) * 3, o2 = o + n * 3; return [0, 1, 2].map(k => out[o + k] * (1 - q) + out[o2 + k] * q); }};
}
