// 소리의 모형 — 화면(3D 물결판, 신호 줄, 빔)과 소리(make_sound)가 같은 식을 쓴다. 단위 m, s.
export const C = 1500;                                   // 물속 소리의 빠르기(어림)
export const D2R = Math.PI / 180;
// --- 늘어선 귀: 마이크 N 개, 간격 d. 소리는 줄과 직각인 쪽에서 th 만큼 기울어 온다(+ 는 오른쪽에서)
export const ARR = {N: 8, d: 12, th: 52 * D2R, other: -24 * D2R, lam: 26, cv: 24};   // cv = 화면 속 소리의 빠르기(실제의 약 1/60)
/** 화면 시간으로 본 도착 차이: i 번째 마이크가 기준(줄 가운데)보다 늦는 시간(초). 오른쪽(+x)에서 오면 오른쪽 끝이 먼저 */
export const lag = (i, th, A = ARR) => -((i - (A.N - 1) / 2) * A.d * Math.sin(th)) / A.cv;
/** 물결 묶음: 물결 서너 개가 한 묶음, 묶음은 T 초마다 */
export const TP = 2.7;
export const packet = (u, A = ARR) => { const T = TP, q = u - Math.round(u / T) * T, w = 2 * Math.PI * A.cv / A.lam; return Math.exp(-((q / 0.62) ** 2)) * Math.cos(w * q); };
/** i 번째 마이크가 시각 t 에 듣는 신호 */
export const mic = (i, t, th, A = ARR) => packet(t - lag(i, th, A), A);
/** 겨눈 쪽 th0 으로 a(0~1)만큼 시간을 맞춘 i 번째 줄, 나이 age 초 */
export const aligned = (i, t, age, th, th0, a, A = ARR) => { const mx = Math.max(...Array.from({length: A.N}, (_, k) => lag(k, th0, A))); return mic(i, t - age - a * (mx - lag(i, th0, A)), th, A); };
export const summed = (t, age, th, th0, A = ARR) => { let s = 0; for (let i = 0; i < A.N; i++) s += aligned(i, t, age, th, th0, 1, A); return s / A.N; };
/** 줄의 방향 감도(지향성): 길이 L, 물결 길이 lam, 마이크 n 개, 겨눈 각 ph0, 보는 각 ph(줄의 축에서 잰 각). 0~1 */
export function beam(ph, ph0, L, lam, n = 32) { const k = 2 * Math.PI / lam, q = k * (L / (n - 1)) * (Math.cos(ph) - Math.cos(ph0)) / 2, s = Math.sin(q); return Math.abs(s) < 1e-6 ? 1 : Math.abs(Math.sin(n * q) / (n * s)); }
/** 같은 감도를 가운데를 조금 더 무겁게(해밍 창) 더한 것: 곁봉오리가 작아 주된 방향만 보인다 */
export function beamT(ph, ph0, L, lam, n = 32) { const k = 2 * Math.PI / lam, d = L / (n - 1), q = k * (Math.cos(ph) - Math.cos(ph0)); let c = 0, s = 0, W = 0; for (let i = 0; i < n; i++) { const w = n < 3 ? 1 : 0.54 - 0.46 * Math.cos(2 * Math.PI * (i + 0.5) / n), x = q * (i - (n - 1) / 2) * d; c += w * Math.cos(x); s += w * Math.sin(x); W += w; } return Math.hypot(c, s) / W; }
/** 배의 소음: r m 떨어진 마이크에서의 크기(가까이 r0 에서 1). 퍼지며 1/r 로 준다 */
export const ownNoise = (r, r0 = 14) => r0 / Math.max(r, r0);
