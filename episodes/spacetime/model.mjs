// 123 시공간 — 격자의 모형. 장면은 여기 값만 쓴다.
// 1) 정지한 휜 격자(설명용, 크게 과장): 점을 지구 쪽으로 조금 끌어당긴 그림. r' = r (1 − s·A/(r² + B²)). 겉보기 모양일 뿐 계산한 계량이 아니다.
// 2) 떨어지는 격자: 격자점마다 멈춘 채 놓인 뒤 지구 중심 쪽으로 함께 자유 낙하(뉴턴). r(t) = r0·F(t·√(GM/r0³)), F 는 아래 표.
//    격자점은 '함께 떨어지는 물체들'이고, 같은 점에 놓은 사과는 끝까지 그 점과 함께 간다.
// 3) 시계의 빠르기(크게 과장): 지구 가까이일수록 느림. 실제는 √(1 − 2GM/rc²), 땅에서 1 − 6.95e−10.
export const A = 2.6, B = 1.7, RE = 1;                      // RE = 지구 반지름(세계 단위)
export function warp(x, y, z, s = 1) { const r2 = x * x + y * y + z * z, k = 1 - s * A / (r2 + B * B); return [x * k, y * k, z * k]; }
/** 멈춘 채 놓은 물체의 낙하: 매개변수 해 r = r0 cos²η, τ = (η + sin 2η / 2)/√2 (τ = t√(GM/r0³)) → 표 */
const N = 2000, TM = Math.PI / (2 * Math.SQRT2), TAB = new Float64Array(N + 1);
{ let e = 0; const tau = x => (x + Math.sin(2 * x) / 2) / Math.SQRT2; for (let i = 0; i <= N; i++) { const T = TM * i / N; while (e < Math.PI / 2 && tau(e) < T) e += 2e-5; TAB[i] = Math.cos(Math.min(e, Math.PI / 2)) ** 2; } }
export const fallF = u => { if (u >= TM) return 0; const q = u / TM * N, i = Math.floor(q); return TAB[i] + (TAB[Math.min(N, i + 1)] - TAB[i]) * (q - i); };
export function fall(x, y, z, t, GM = 1) { const r = Math.hypot(x, y, z); if (r < 1e-6) return [0, 0, 0]; const k = fallF(Math.max(0, t) * Math.sqrt(GM / (r * r * r))); return [x * k, y * k, z * k]; }
/** r0 에서 놓아 r1 에 닿는 시각 */
export function fallTime(r0, r1, GM = 1) { const e = Math.acos(Math.sqrt(r1 / r0)); return (e + Math.sin(2 * e) / 2) / Math.SQRT2 / Math.sqrt(GM / (r0 ** 3)); }
export const rate = r => 1 - 2.2 / Math.max(1.66, r) ** 2;    // 과장한 시계 빠르기(지구 곁 0.2, 먼 곳 1)
// 4) 시간 × 높이 판: 높이 y(0 = 땅)에서 시계 빠르기 1 + a·y(과장). 가장 곧은 길 = 처음에 멈춘 물체의 길 y = y0 − k x²/2.
export const PA = 0.16;
export const pathY = (x, y0, k = 0.13) => y0 - k * x * x / 2;
// 실제 값(확인용): 1년에 늦어지는 시간
export const GM_E = 3.986004e14, C = 299792458, R_E = 6.371e6, lagPerYear = GM_E / (R_E * C * C) * 3.15576e7;
if (process.argv[1]?.endsWith('model.mjs')) console.log({lagPerYear, tm: TM, t: fallTime(2.4, 1.2)});
