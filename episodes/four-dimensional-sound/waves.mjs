// 131 4차원의 소리 — 파동 계산과 빛으로 보이기. 화면의 물결과 계기의 값이 같은 식에서 나온다.
// 길이·시간은 장면 단위(빠르기 1). 짧은 소리의 모양은 가우스 g(x) = exp(-(x/σ)²).
//   3차원 한 점: g(t − r)/r.   2차원 한 점 = 3차원의 끝없는 줄을 모두 더한 것.   4차원 한 점 = 5차원의 끝없는 줄을 모두 더한 것.
// 색의 뜻(끝까지 같음): 한색 = 먼저 온 소리, 난색 = 줄의 먼 곳에서 늦게 온 소리. r 에 t 에 닿는 소리는 줄을 따라 √(t²−r²) 떨어진 곳에서 왔다.
import {createRequire} from 'node:module'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {lit} from '../../pipeline/render/index.mjs';
import {cam} from './world3d.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas} = createRequire(path.resolve(here, '../../pipeline/render/index.mjs'))('@napi-rs/canvas');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };

// ---- 색 ----
const s2l = v => Math.pow(v, 2.2), H = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(s2l); };
const STOPS = [[0, H('#6FB6FF')], [0.28, H('#9CC7EE')], [0.5, H('#E8C9A6')], [0.72, H('#FFB067')], [1, H('#FF8E34')]];
/** 늦음 q(0 = 먼저 온 소리, 1 = 먼 곳의 소리) → 선형 RGB */
export function hue(q) { q = clamp(q); let i = 0; while (i < STOPS.length - 2 && q > STOPS[i + 1][0]) i++; const [a, A] = STOPS[i], [b, B] = STOPS[i + 1], k = (q - a) / (b - a); return A.map((v, j) => v + (B[j] - v) * k); }
export const css = (q, a = 1) => { const c = hue(q).map(v => Math.round(255 * Math.pow(clamp(v), 1 / 2.2))); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

// ---- 답 ----
export const SIG = 0.13;
const G = (x, s) => x > 4 * s || x < -4 * s ? 0 : Math.exp(-(x * x) / (s * s));
/** 3차원 한 점 */
export const p3 = (r, t, s = SIG) => G(t - r, s) / Math.max(0.35, r);
/** 2차원 한 점: 3차원의 줄을 따라 더한다(닫힌 꼴 대신 도착 시각을 바꿔 적분 — 꼭대기가 매끈하다) */
export function p2(r, t, s = SIG) { // ∫ g(t−t')/√(t'²−r²) dt' , t' = r cosh u
  r = Math.max(r, 0.05); const a = t - 4 * s, b = t + 4 * s; if (b <= r) return 0; const u0 = a > r ? Math.acosh(a / r) : 0, u1 = Math.acosh(b / r), n = 48; let S = 0; for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + 0.5) / n; S += G(t - r * Math.cosh(u), s); } return S * (u1 - u0) / n; }
const P2F = new Map(); function p2f(r, t, s, f) { // 떨리는 소리의 2차원 답(4차원을 얻는 데 쓴다)
  r = Math.max(r, 0.05); const a = t - 4 * s, b = t + 4 * s; if (b <= r) return 0; const u0 = a > r ? Math.acosh(a / r) : 0, u1 = Math.acosh(b / r), n = f ? 220 : 64; let S = 0; for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + 0.5) / n, x = t - r * Math.cosh(u); S += G(x, s) * (f ? Math.cos(6.28318 * f * x) : 1); } return S * (u1 - u0) / n; }
/** 반지름 격자 위의 답 n차원(2~7). p_{n+2} = −(1/r) ∂p_n/∂r 를 되풀이한다. 돌려주는 값은 부호가 있다. */
export function radial(n, t, {R = 3, N = 300, s = SIG, f = 0} = {}) {
  const dr = R / N, m = Math.floor((n - 2) / 2), pad = 2 * m + 2, tot = N + pad, src = (x) => G(x, s) * (f ? Math.cos(6.28318 * f * x) : 1);
  let P = new Float64Array(tot); for (let i = 0; i < tot; i++) { const r = (i + 0.5) * dr; P[i] = n % 2 ? src(t - r) / r : p2f(r, t, s, f); }
  for (let k = 0; k < m; k++) { const Q = new Float64Array(tot); for (let i = 0; i < tot; i++) { const a = i ? P[i - 1] : P[0], b = i < tot - 1 ? P[i + 1] : P[i]; Q[i] = -(b - a) / ((i ? 2 : 1) * dr) / Math.max((i + 0.5) * dr, 0.12); } P = Q; }
  return P.subarray(0, N);
}
/** n차원 한 점의 소리를 r 에서 들을 때의 시간 기록 [값 …] (0..T, M칸). 크기(부호 없음), 최댓값 1 */
const TR = new Map();
export function trace(n, r, T, {M = 360, s = SIG, f = 0} = {}) { const key = [n, r, T, M, s, f].join(); let v = TR.get(key); if (v) return v; const h = f ? 0.004 : 0.01; v = new Float64Array(M);
  const val = (rr, t) => n === 3 ? G(t - rr, s) * (f ? Math.cos(6.28318 * f * (t - rr)) : 1) / rr : p2f(rr, t, s, f);
  for (let i = 0; i < M; i++) { const t = T * (i + 0.5) / M; v[i] = n === 4 ? -(val(r + h, t) - val(r - h, t)) / (2 * h) / r : val(r, t); }
  let mx = 0; for (const q of v) mx = Math.max(mx, Math.abs(q)); for (let i = 0; i < M; i++) v[i] = Math.abs(v[i]) / mx; TR.set(key, v); return v; }
/** 약한 소리도 보이게: 모든 차원에 같은 식으로 건다(0 은 0 으로 남는다) */
export const show = v => Math.pow(Math.min(1, Math.abs(v)), 0.5);

// ---- 부피로 보이기: 화면 화소마다 시선 방향으로 물결을 더한다(1/3 해상도) ----
const SC = 3, VW = 360, VH = 640, BUF = new Float32Array(VW * VH * 3), IMG = createCanvas(VW, VH), IC = IMG.getContext('2d'), ID = IC.createImageData(VW, VH);
let DIRTY = null, BOX = [VW, VH, 0, 0];
const HASH = new Float32Array(VW * VH); { let x = 1234567; for (let i = 0; i < HASH.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; HASH[i] = x / 0x7fffffff - 0.5; } }
export function volBegin() { BUF.fill(0); BOX = [VW, VH, 0, 0]; }
/** 반지름 함수의 시선 적분표. fn(r) → [밝기, 늦음 q]; 표는 b(시선이 중심을 비껴가는 거리)마다 RGB */
export function table(fn, R, N = 220, {zmax = 1e9, limb = 1} = {}) { const dr = R / N, T = new Float32Array((N + 1) * 3), v = [], c = []; for (let k = 0; k < N; k++) { const [a, q] = fn((k + 0.5) * dr); v.push(a); c.push(a > 1e-4 ? hue(q) : null); }
  for (let j = 0; j <= N; j++) { const b = (j + 0.25) * dr, b2 = b * b; let r = 0, g = 0, bl = 0; for (let k = Math.floor(b / dr); k < N; k++) { if (v[k] <= 1e-4) continue; const z0 = Math.min(zmax, Math.sqrt(Math.max(0, (k * dr) ** 2 - b2))), z1 = Math.min(zmax, Math.sqrt(Math.max(0, ((k + 1) * dr) ** 2 - b2))), w = 2 * (z1 - z0) * v[k]; r += w * c[k][0]; g += w * c[k][1]; bl += w * c[k][2]; } T[j * 3] = r; T[j * 3 + 1] = g; T[j * 3 + 2] = bl; }
  if (limb !== 1) { let m = 1e-9; for (let j = 0; j <= N; j++) m = Math.max(m, T[j * 3 + 2]); for (let j = 0; j <= N; j++) { const k = Math.pow(T[j * 3 + 2] / m, limb - 1); for (let c = 0; c < 3; c++) T[j * 3 + c] *= k; } } return {T, R, N}; }
const RO = [0, 0, 0];
/** 공 모양 물결 하나를 더한다. p = 중심(THREE.Vector3), tab = table(), k = 세기, tint = [r,g,b] 배수, clip = (선택) 화면 사각형 */
export function volAdd(p, tab, k = 1, tint = null, clip = null) { if (globalThis.LAYOUT_ONLY) return;
  const e = cam.matrixWorld.elements, th = Math.tan(cam.fov * Math.PI / 360), asp = 1080 / 1920, ox = e[12], oy = e[13], oz = e[14], cx = p.x - ox, cy = p.y - oy, cz = p.z - oz;
  const zc = -(cx * e[8] + cy * e[9] + cz * e[10]); if (zc < 0.5) return; const xc = (cx * e[0] + cy * e[1] + cz * e[2]) / zc, yc = (cx * e[4] + cy * e[5] + cz * e[6]) / zc, rr = tab.R / zc * 1.08;
  let x0 = Math.floor(((xc - rr) / (th * asp) * 0.5 + 0.5) * VW), x1 = Math.ceil(((xc + rr) / (th * asp) * 0.5 + 0.5) * VW), y0 = Math.floor((0.5 - (yc + rr) / th * 0.5) * VH), y1 = Math.ceil((0.5 - (yc - rr) / th * 0.5) * VH);
  if (clip) { x0 = Math.max(x0, clip[0] / SC); x1 = Math.min(x1, clip[2] / SC); y0 = Math.max(y0, clip[1] / SC); y1 = Math.min(y1, clip[3] / SC); } x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(VW - 1, Math.floor(x1)); y1 = Math.min(VH - 1, Math.floor(y1)); if (x0 > x1 || y0 > y1) return;
  BOX = [Math.min(BOX[0], x0), Math.min(BOX[1], y0), Math.max(BOX[2], x1), Math.max(BOX[3], y1)];
  const c2 = cx * cx + cy * cy + cz * cz, inv = tab.N / tab.R, tr = k * (tint ? tint[0] : 1), tg = k * (tint ? tint[1] : 1), tb = k * (tint ? tint[2] : 1), T = tab.T;
  for (let y = y0; y <= y1; y++) { const v = (1 - 2 * (y + 0.5) / VH) * th; for (let x = x0; x <= x1; x++) { const u = (2 * (x + 0.5) / VW - 1) * th * asp, dx = e[0] * u + e[4] * v - e[8], dy = e[1] * u + e[5] * v - e[9], dz = e[2] * u + e[6] * v - e[10], d2 = dx * dx + dy * dy + dz * dz, s = (cx * dx + cy * dy + cz * dz), b2 = c2 - s * s / d2, q = Math.sqrt(b2 > 0 ? b2 : 0) * inv; if (q >= tab.N - 0.01) continue; const j = q | 0, f = q - j, a = j * 3, o = (y * VW + x) * 3; BUF[o] += tr * (T[a] * (1 - f) + T[a + 3] * f); BUF[o + 1] += tg * (T[a + 1] * (1 - f) + T[a + 4] * f); BUF[o + 2] += tb * (T[a + 2] * (1 - f) + T[a + 5] * f); } } }
/** 모은 빛을 화면에 더한다. a = 세기, gain = 빛 지도 세기 */
export function volEnd(stage, a = 1, gain = 0.5) { const [x0, y0, x1, y1] = BOX; if (x0 > x1 || a <= 0.004) return; const d = ID.data; d.fill(0); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * VW + x, o = i * 3, h = HASH[i]; for (let c = 0; c < 3; c++) { const v = 1 - Math.exp(-BUF[o + c] * a); d[i * 4 + c] = 255 * Math.pow(v, 1 / 1.55) * 0.96 + h + 0.5; } d[i * 4 + 3] = 255; }
  IC.putImageData(ID, 0, 0); lit(stage, c => { c.save(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(IMG, 0, 0, VW, VH, 0, 0, 1080, 1920); c.restore(); }, {gain}); }
/** 3차원 한 점의 껍질. limb > 1 이면 비스듬히 보이는 가장자리를 더 또렷하게(속이 빈 것이 보이게) */
export const shell = (R, q = 0, s = SIG, k = 1, limb = 2.1) => table(r => [k * G(R - r, s), q], R + 3.2 * s, Math.max(60, Math.min(260, Math.round((R + 3.2 * s) / s * 7))), {limb});
