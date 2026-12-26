// 118 양성자의 질량 — 모형. 씨앗 고정 난수만 쓴다. 장면 · 계기 · 소리가 같은 값을 쓴다.
// 길이 단위: 양성자 반지름 = 1. 쿼크의 길과 에너지 점의 소용돌이는 설명용 모형이다(실제 쿼크는 정해진 길이 없다).
import {rng} from '../../pipeline/render/index.mjs';
import {bodyPoints} from './body.mjs';

// ---- 질량의 몫(퍼센트) — Yang 외 2018(격자 QCD): 쿼크 운동 에너지 32, 글루온 에너지 36, 양자 이상 23, 쿼크 응축 9(바다 쿼크 포함)
export const SHARE = {quark: 32, gluon: 36, rest: 32};
// ---- 쿼크 질량 합 / 양성자 질량: (2 × 2.16 + 4.70) / 938.27
export const VALENCE = (2 * 2.16 + 4.70) / 938.27 * 100;      // 약 0.96

// ---- 에너지 점: 단위 공 안에 고르게. FIELD[i*5..] = r, 방위, 위상, 세기, 기울기
export const NF = 9000;
export const FIELD = new Float32Array(NF * 5);
{ const R = rng(118_938); for (let i = 0; i < NF; i++) { FIELD[i * 5] = Math.cbrt(R()) * 0.985; FIELD[i * 5 + 1] = R() * 6.2832; FIELD[i * 5 + 2] = Math.asin(2 * R() - 1); FIELD[i * 5 + 3] = R(); FIELD[i * 5 + 4] = R(); } }
/** 점 i 의 자리(단위 공 안): 세 축 가운데 하나를 도는 소용돌이 + 안팎으로 숨쉬기 */
export function flow(i, t, o) {
  const r0 = FIELD[i * 5], lat = FIELD[i * 5 + 2], k = i % 3, w = (0.9 + 1.3 * (1 - r0)) * (i % 2 ? 1 : -0.7), ph = FIELD[i * 5 + 1] + w * t, r = Math.min(0.99, r0 * (1 + 0.07 * Math.sin(t * 2.6 + FIELD[i * 5 + 4] * 6.28)));
  const c = Math.cos(lat) * r, x = c * Math.cos(ph), y = Math.sin(lat) * r, z = c * Math.sin(ph);
  if (k === 0) { o[0] = x; o[1] = y; o[2] = z; } else if (k === 1) { o[0] = y; o[1] = x; o[2] = z; } else { o[0] = x * 0.6 + z * 0.8; o[1] = z * 0.6 - x * 0.8; o[2] = y; }
}
/** 쿼크 k(0, 1 = 업, 2 = 다운)의 자리 — 갇혀서 빠르게 움직이는 모습(설명용 길) */
export function quarkAt(k, t) {
  const p = k * 2.0944, a = t * 1.7 + p, r = 0.5 + 0.12 * Math.sin(t * 2.3 + k * 1.9);
  return [r * Math.cos(a) * (0.95 + 0.05 * Math.sin(t)), r * Math.sin(a * 1.0 + 0.35 * Math.sin(t * 1.3 + k)) * 0.92, 0.42 * Math.sin(t * 2.1 + k * 2.4)];
}
/** 상자 속 빛 알갱이 j 의 자리(−1..1): 벽에서 곧게 되튀는 길 */
const tri = x => { const m = ((x % 4) + 4) % 4; return m < 2 ? m - 1 : 3 - m; };
const DIRS = [[1.0, 0.62, 0.41], [-0.71, 1.0, 0.53], [0.47, -0.66, 1.0], [0.9, 0.88, -0.6], [-1.0, 0.37, 0.8], [0.58, -1.0, -0.72]];
export function light(j, t) { const d = DIRS[j % DIRS.length], s = 1.9; return [tri(d[0] * s * t + j * 0.73), tri(d[1] * s * t + j * 1.31 + 0.4), tri(d[2] * s * t + j * 0.57 + 0.9)]; }

// ---- 사람 몸속 점(발 = 0, 정수리 ≈ 1): 모양은 body.mjs
export const NB = 8200;
export const BODY = bodyPoints(NB, rng(60_600));
// ---- 전자 빔(s04): [높이 −1..1, 꺾임] — 꺾임 0 이면 거의 곧게 지나간다
export const BEAM = [[0.55, 0], [-0.35, 0], [0.12, -1], [0.8, 0], [-0.7, 0], [0.3, 0], [-0.12, 1], [-0.9, 0], [0.65, 0], [-0.5, 0], [0.22, -1], [0.42, 0], [-0.26, 1], [0.9, 0]];
