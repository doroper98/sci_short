// 98 우주 사진의 색 — 한 자(모형). 화면의 모든 스펙트럼·필터 띠·투과 몫·픽셀 값·흑백 판·합성 색·눈 그림·별 수는 여기서 계산한다.
// 손으로 고른 것은 바탕·글자·계기 틀의 색뿐이다(kit.mjs PAL). brief.md '한 자 — 모형'.
//
//  - 필터 띠: NASA WFI 기술 페이지(v1.4, 2026-03)의 여덟 필터 최소·최대 파장(μm). 무른 사각 띠(투과 1). 은하 중심 사진은 다섯 장
//    (F062·F106·F158·F184·F213), 색 배정은 NASA 이미지 설명 그대로: 파랑 = F062 + F106, 초록 = F158, 빨강 = F184 + F213.
//  - 눈에 보이는 빛: 0.40~0.70 μm(계기의 띠).
//  - 먼지(소광): A(λ) = a2 · (λ / 2.0 μm)^(−ALPHA). a2 = 2 μm 에서의 소광(등급). ALPHA 는 은하 한가운데에서 A(0.55) = 30 등급,
//    A(2.0) = 2.5 등급이 되도록 정한다(문헌 값 — 가시광 약 30, K 띠 약 2.2~3). 투과 = 10^(−0.4 A). 거듭제곱 하나는 근사다(모형).
//  - 별: 씨앗 고정 의사난수 목록. 스펙트럼 = 흑체(플랑크) × 먼지 투과. 판의 픽셀 값 = 띠 안 적분, 판마다 같은 asinh 늘이기.
//    흰색 맞춤: 먼지 없는 4,200 K 별(흔한 별)이 다섯 판에서 같은 값이 되게 판마다 나눈다(사진 처리의 흰색 맞춤과 같은 일 — 모형).
//  - 화면의 별 수(수천 개)는 3억 개가 아니다 — 화면 "계산으로 다시 그린 그림(모형) · 별 수는 줄임". 3억은 NASA 발표 값이다.
//  - 눈 그림·휴대전화 필터: 원뿔세포 감도(봉우리 564 · 534 · 420 nm 만 실측, 모양은 모형 — 63 삼원색의 model.mjs 와 같은 곡선) →
//    LMS → 화면 선형 RGB(세 원색 빛 행렬의 역) → sRGB.
import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {createRequire} from 'node:module';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const {createCanvas} = createRequire(path.join(HERE, '../../pipeline/render/package.json'))('@napi-rs/canvas');   // 툴킷과 같은 모듈

// ---- 난수 -------------------------------------------------------------------------------------------
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- 필터 -------------------------------------------------------------------------------------------
export const FILTERS = [
  {name: 'F062', lo: 0.48, hi: 0.76, c: 0.620},
  {name: 'F087', lo: 0.76, hi: 0.977, c: 0.869},
  {name: 'F106', lo: 0.927, hi: 1.192, c: 1.060},
  {name: 'F129', lo: 1.131, hi: 1.454, c: 1.293},
  {name: 'F158', lo: 1.380, hi: 1.774, c: 1.577},
  {name: 'F184', lo: 1.683, hi: 2.000, c: 1.842},
  {name: 'F213', lo: 1.95, hi: 2.30, c: 2.125},
  {name: 'F146', lo: 0.927, hi: 2.000, c: 1.464},
];
export const FBY = Object.fromEntries(FILTERS.map(f => [f.name, f]));
export const USED = ['F062', 'F106', 'F158', 'F184', 'F213'];              // 은하 중심 사진의 다섯 장(파장 순)
export const ASSIGN = {F062: 'B', F106: 'B', F158: 'G', F184: 'R', F213: 'R'};  // NASA 이미지 설명
export const EYE = [0.40, 0.70];                                             // 눈에 보이는 빛(μm)
/** 눈에 보이는 빛에 걸치는 필터(F062 만) / 적외선만 받는 필터(나머지 일곱). EYE 상한 0.75 로 잰다(보이는 빛의 넓은 끝). */
export const VISIBLE_FILTERS = FILTERS.filter(f => f.lo < 0.75).map(f => f.name);
export const IR_FILTERS = FILTERS.filter(f => f.lo >= 0.75).map(f => f.name);
export const RULER = {l0: 0.4, l1: 2.4};

// ---- 물리 -------------------------------------------------------------------------------------------
export const A_REF_WL = 2.0, A_CENTER = 2.5, AV_CENTER = 30, V_WL = 0.55;
export const ALPHA = Math.log(AV_CENTER / A_CENTER) / Math.log(A_REF_WL / V_WL);
export const extinction = (l, a2) => a2 * Math.pow(l / A_REF_WL, -ALPHA);
export const trans = (l, a2) => Math.pow(10, -0.4 * extinction(l, a2));
/** 흑체(λ μm, T K) — 상대값. */
export const planck = (l, T) => 1 / (l ** 5 * (Math.exp(14387.77 / (l * T)) - 1));
const soft = (l, lo, hi, w = 0.006) => 1 / (1 + Math.exp(-(l - lo) / w)) / (1 + Math.exp(-(hi - l) / w));
/** 필터 f 의 투과 곡선(무른 사각). */
export const bandT = (f, l) => soft(l, f.lo, f.hi);
const DL = 0.004;
/** 별(T, 소광 a2)의 빛이 필터 f 를 지나 검출기에 닿는 양(적분, 상대값). */
export function bandFlux(f, T, a2 = 0) {
  let s = 0;
  for (let l = f.lo - 0.03; l <= f.hi + 0.03; l += DL) s += planck(l, T) * trans(l, a2) * bandT(f, l);
  return s * DL;
}
/** 흰색 맞춤(사람이 고른 기준): 먼지 a2 = A2_WHITE 뒤의 4,200 K 별(흔한 별)의 판 값 = 1. 그보다 먼지가 적으면 푸르게, 많으면 붉게. */
export const T_WHITE = 4200, A2_WHITE = 0.35;
export const NORM = Object.fromEntries(FILTERS.map(f => [f.name, 1 / bandFlux(f, T_WHITE, A2_WHITE)]));
/** 판 값(흰색 맞춤 뒤) — 다섯 판 또는 여덟 판. */
export const pixelValues = (T, a2, names = USED) => names.map(n => bandFlux(FBY[n], T, a2) * NORM[n]);
/** 필터 띠 안의 평균 투과(먼지 a2, 흰 별 기준) — 계기 '닿는 몫'. */
export function bandTransmission(n, a2) { return bandFlux(FBY[n], T_WHITE, a2) / bandFlux(FBY[n], T_WHITE, 0); }
/** 화면의 스펙트럼 곡선(상대): 흰색 맞춤 단위의 B_λ × 투과. 계기의 세로 자는 kit 이 정한다. */
export function spectrum(T, a2, n = 200) {
  const out = [];
  for (let i = 0; i <= n; i++) { const l = RULER.l0 + (RULER.l1 - RULER.l0) * i / n; out.push([l, planck(l, T) * trans(l, a2)]); }
  return out;
}

// ---- 원뿔세포와 화면 색(63 삼원색의 곡선, nm) --------------------------------------------------------
const NL0 = 380, NL1 = 720, NN = NL1 - NL0 + 1;
export const PEAKS = {L: 564, M: 534, S: 420};
const asym = (l, p, sl, sr) => { const s = l < p ? sl : sr, u = (l - p) / s; return Math.exp(-0.5 * u * u); };
export const CONE = {
  L: Float64Array.from({length: NN}, (_, i) => asym(NL0 + i, PEAKS.L, 50, 40)),
  M: Float64Array.from({length: NN}, (_, i) => asym(NL0 + i, PEAKS.M, 46, 38)),
  S: Float64Array.from({length: NN}, (_, i) => asym(NL0 + i, PEAKS.S, 22, 28)),
};
const coneAt = (k, nm) => { const i = Math.round(nm) - NL0; return i < 0 || i >= NN ? 0 : CONE[k][i]; };
export const cone = (k, lum) => coneAt(k, lum * 1000);
const lmsOf = fn => { let L = 0, M = 0, S = 0; for (let i = 0; i < NN; i++) { const v = fn(NL0 + i); L += v * CONE.L[i]; M += v * CONE.M[i]; S += v * CONE.S[i]; } return [L, M, S]; };
const gaussNm = (p, sg) => nm => Math.exp(-0.5 * ((nm - p) / sg) ** 2);
function inv3(m) {
  const [[a, b, c], [d, e, f], [g, h, k]] = m, A = e * k - f * h, B = -(d * k - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A / det, -(b * k - c * h) / det, (b * f - c * e) / det], [B / det, (a * k - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}
const mv = (m, v) => [0, 1, 2].map(r => m[r][0] * v[0] + m[r][1] * v[1] + m[r][2] * v[2]);
const PR = ['R', 'G', 'B'].map(k => lmsOf(gaussNm({R: 615, G: 540, B: 455}[k], {R: 12, G: 14, B: 11}[k])));
const MINV = inv3([[PR[0][0], PR[1][0], PR[2][0]], [PR[0][1], PR[1][1], PR[2][1]], [PR[0][2], PR[1][2], PR[2][2]]]);
/** 스펙트럼 함수(nm → 세기) → 화면 선형 RGB(모형). */
export const eyeLin = fn => mv(MINV, lmsOf(fn));
// 흰색 맞춤(눈): 먼지 없는 4,200 K 별 = 흰색
const EYE_W = eyeLin(nm => planck(nm / 1000, T_WHITE));
/** 별(T, a2)을 눈으로 본 색과 밝기(선형 RGB, 흰 별 = 1,1,1). */
export const eyeColor = (T, a2) => eyeLin(nm => planck(nm / 1000, T) * trans(nm / 1000, a2)).map((v, i) => Math.max(0, v / EYE_W[i]));
const enc1 = v => { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };
export const enc = v => Math.round(enc1(v) * 255);
export const css = (lin, a = 1) => `rgba(${enc(lin[0])},${enc(lin[1])},${enc(lin[2])},${a})`;
/** 파장(μm) → 무지개 띠 색(보이는 빛 안에서만, 선형 RGB 최댓값 1). */
export function spectralLin(lum) {
  const v = eyeLin(gaussNm(lum * 1000, 4)).map(x => Math.max(0, x)), m = Math.max(...v, 1e-9);
  return v.map(x => x / m);
}
// 휴대전화 필터(베이어 배열) — 세 띠의 모양은 모형(파랑 약 0.46, 초록 약 0.54, 빨강 약 0.60 μm 봉우리)
export const PHONE = {
  B: l => Math.exp(-0.5 * ((l - 0.462) / 0.030) ** 2),
  G: l => Math.exp(-0.5 * ((l - 0.535) / 0.034) ** 2),
  R: l => 1 / (1 + Math.exp(-(l - 0.585) / 0.010)) * 1 / (1 + Math.exp(-(0.680 - l) / 0.012)),
};

// ---- 판(하늘) 모형 ------------------------------------------------------------------------------------
export const PW = 820, PH = 540;     // 판의 해상도(화면에 그대로 또는 줄여 그린다)
// 매끈한 잡음(값 잡음 + 몇 옥타브)
const NOISE_N = 64, NOISE = (() => { const r = rng(9811); return Float64Array.from({length: NOISE_N * NOISE_N}, () => r()); })();
const nAt = (i, j) => NOISE[((j % NOISE_N + NOISE_N) % NOISE_N) * NOISE_N + ((i % NOISE_N + NOISE_N) % NOISE_N)];
const sm = t => t * t * (3 - 2 * t);
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
  const a = nAt(i, j), b = nAt(i + 1, j), c = nAt(i, j + 1), d = nAt(i + 1, j + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => 0.5 * vnoise(x, y) + 0.25 * vnoise(2.03 * x + 5.1, 2.03 * y + 1.7) + 0.125 * vnoise(4.1 * x + 9.3, 4.1 * y + 3.9) + 0.0625 * vnoise(8.3 * x + 2.2, 8.3 * y + 7.7);
/** 판 위 (u, v ∈ 0..1)의 2 μm 소광 a2(등급) — 은하면(가운데 가로 띠)이 두껍고, 그 안에 더 두꺼운 가지(모형). 한가운데 ≈ 2.5. */
export function a2Map(u, v) {
  const plane = Math.exp(-(((v - 0.52) / 0.17) ** 2));
  const base = 0.22 + 2.1 * plane;
  const n = fbm(u * 4.2 + 3.0, v * 4.2 + 1.0), ridge = 1 - Math.abs(2 * n - 0.95);   // 능선 잡음 → 가는 가지
  const lanes = Math.max(0, ridge - 0.90) * 45 * (0.25 + plane) + Math.max(0, n - 0.62) * 8 * plane;   // 가장 두꺼운 곳 a2 ≈ 6~8
  const c = Math.exp(-(((u - 0.5) / 0.09) ** 2 + ((v - 0.52) / 0.07) ** 2));
  return base + lanes * (1 - 0.6 * c) + 0.3 * c;
}
/** 별빛 밀도(분해되지 않은 별의 바탕) — 가운데가 짙은 팽대부(모형). */
export const density = (u, v) => 0.25 + 0.9 * Math.exp(-(((u - 0.5) / 0.30) ** 2 + ((v - 0.52) / 0.22) ** 2)) + 5.0 * Math.exp(-(((u - 0.5) / 0.10) ** 2 + ((v - 0.52) / 0.07) ** 2));

// 별 목록(배경 = 은하 중심 쪽, 앞쪽 = 먼지 앞의 가까운 별)
export const N_BG = 7000, N_FG = 160;
export const STARS = (() => {
  const r = rng(20261207), out = [];
  const pickT = () => { const x = r(); return x < 0.70 ? 3300 + 1700 * r() : x < 0.92 ? 5000 + 2500 * r() : 8000 + 8000 * r(); };
  while (out.length < N_BG) {
    const u = r(), v = r();
    if (r() * 3.4 > density(u, v)) continue;
    const lum = Math.exp(-2.6 + 1.05 * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r()));
    out.push({u, v, T: pickT(), lum, a2: a2Map(u, v), fg: false});
  }
  for (let i = 0; i < N_FG; i++) out.push({u: r(), v: r(), T: pickT(), lum: 0.4 * Math.exp(1.0 * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())), a2: 0.02 + 0.08 * r(), fg: true});
  for (const s of out) s.val = pixelValues(s.T, s.a2);
  return out;
})();
// 추적하는 별: 먼지 가장자리(a2 1.0~1.6)의 밝은 배경 별 하나 — 결정적으로 고른다
export const TRACK = (() => {
  let best = null;
  for (const s of STARS) if (!s.fg && s.a2 > 1.0 && s.a2 < 1.6 && s.u > 0.25 && s.u < 0.75 && s.v > 0.3 && s.v < 0.75 && s.T < 5200)
    if (!best || s.lum > best.lum) best = s;
  return best;
})();

// 바탕 별빛(분해되지 않은 별): 평균 별 T = 4,300 K 의 판 값을 a2 마다 표로
const T_GLOW = 4300, A_TAB = Array.from({length: 161}, (_, i) => i * 0.06);
const GLOW_TAB = Object.fromEntries(FILTERS.map(f => [f.name, A_TAB.map(a => bandFlux(f, T_GLOW, a) * NORM[f.name])]));
const glowVal = (n, a2) => { const x = Math.min(a2 / 0.06, 159.999), i = Math.floor(x), t = x - i, tb = GLOW_TAB[n]; return tb[i] * (1 - t) + tb[i + 1] * t; };
const EYE_TAB = A_TAB.map(a => eyeColor(T_GLOW, a));
const glowEye = a2 => { const x = Math.min(a2 / 0.06, 159.999), i = Math.floor(x), t = x - i; return [0, 1, 2].map(k => EYE_TAB[i][k] * (1 - t) + EYE_TAB[i + 1][k] * t); };

// ---- 판 계산 ----------------------------------------------------------------------------------------
export const GLOW_K = 0.16, STAR_K = 1.0, STRETCH = 0.035, REF = 1.0;
/** asinh 늘이기(모든 판에 같은 식). */
export const stretch = v => Math.max(0, Math.asinh(Math.max(0, v) / STRETCH) / Math.asinh(REF / STRETCH));
function splat(buf, x, y, amp, sg) {
  const R = Math.ceil(sg * 3), x0 = Math.max(0, Math.floor(x - R)), x1 = Math.min(PW - 1, Math.ceil(x + R)), y0 = Math.max(0, Math.floor(y - R)), y1 = Math.min(PH - 1, Math.ceil(y + R));
  const k = 1 / (2 * sg * sg);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = (i - x) ** 2 + (j - y) ** 2; buf[j * PW + i] += amp * Math.exp(-d * k); }
}
const starSigma = s => 0.7 + 0.3 * Math.min(2.5, Math.sqrt(s.lum));
/** 원본 값(선형) — 다섯 판 + 눈 그림 세 채널 + 별만의 밝기. 한 번만 계산한다. */
export const RAW = (() => {
  const P = Object.fromEntries(USED.map(n => [n, new Float32Array(PW * PH)]));
  const E = [0, 1, 2].map(() => new Float32Array(PW * PH)), S = new Float32Array(PW * PH);
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const u = i / PW, v = j / PH, a = a2Map(u, v), d = density(u, v) * GLOW_K * (0.65 + 0.7 * fbm(u * 7 + 11, v * 7 + 4)), k = j * PW + i;
    for (const n of USED) P[n][k] = d * glowVal(n, a);
    const e = glowEye(a); for (let c = 0; c < 3; c++) E[c][k] = d * e[c];
  }
  for (const s of STARS) {
    const x = s.u * PW, y = s.v * PH, sg = starSigma(s), amp = s.lum * STAR_K;
    USED.forEach((n, i) => splat(P[n], x, y, amp * s.val[i], sg));
    splat(S, x, y, amp * Math.max(...s.val), sg);
    const e = eyeColor(s.T, s.a2); for (let c = 0; c < 3; c++) splat(E[c], x, y, amp * e[c], sg);
  }
  return {P, E, S};
})();

function toCanvas(fill) {
  const cv = createCanvas(PW, PH), cx = cv.getContext('2d'), img = cx.createImageData(PW, PH), d = img.data;
  for (let k = 0; k < PW * PH; k++) { const [r, g, b, a = 255] = fill(k); d[4 * k] = r; d[4 * k + 1] = g; d[4 * k + 2] = b; d[4 * k + 3] = a; }
  cx.putImageData(img, 0, 0); return cv;
}
const g8 = v => Math.round(255 * Math.min(1, v));
/** 흑백 판(필터마다) — 늘인 값 그대로의 회색. */
export const GRAY = Object.fromEntries(USED.map(n => [n, toCanvas(k => { const g = g8(stretch(RAW.P[n][k])); return [g, g, g]; })]));
/** 색을 입힌 판(필터마다): 늘인 값을 배정된 원색 채널 하나에. 겹칠 때 파랑·빨강은 두 장이 한 채널을 나누므로 절반씩 더한다. */
export const TINT = Object.fromEntries(USED.map(n => [n, toCanvas(k => {
  const ch = {R: 0, G: 1, B: 2}[ASSIGN[n]], o = [0, 0, 0];
  o[ch] = g8(stretch(RAW.P[n][k])); return o;
})]));
/** 합성 색 판 = 색을 입힌 판 다섯의 합: R = (F184 + F213) / 2, G = F158, B = (F062 + F106) / 2 (판마다 같은 asinh 로 늘인 뒤). */
const chan = (k, ch) => { const ns = USED.filter(n => ASSIGN[n] === ch); return ns.reduce((a, n) => a + stretch(RAW.P[n][k]), 0) / ns.length; };
export const COMPOSITE = toCanvas(k => [g8(chan(k, 'R')), g8(chan(k, 'G')), g8(chan(k, 'B'))]);
/** 별빛 마스크(빛 지도용, 흰색 = 별의 심). 바탕 별빛은 넣지 않는다. */
export const STARMASK = toCanvas(k => { const g = g8(Math.max(0, stretch(RAW.S[k]) - 0.25) * 1.6); return [g, g, g]; });
/** 맨눈 그림(어두운 밤하늘 기준, 원뿔세포 모형): 같은 별 · 같은 먼지를 보이는 빛으로. 어둠에 익은 눈을 흉내 내 EYE_GAIN 배 밝게(모형). */
export const EYE_GAIN = 8;
export const EYEVIEW = toCanvas(k => [0, 1, 2].map(c => g8(stretch(RAW.E[c][k] * EYE_GAIN))));
/** 합성 판의 한 점(u, v) 색(0..255) — 이름표·견본용. */
export function compositeAt(u, v) {
  const i = Math.min(PW - 1, Math.max(0, Math.round(u * PW))), j = Math.min(PH - 1, Math.max(0, Math.round(v * PH))), k = j * PW + i;
  return ['R', 'G', 'B'].map(ch => g8(chan(k, ch)));
}
/** 별 하나(T, a2)의 합성 색(0..255) — 다섯 값을 배정대로 모아 같은 늘이기. 밝기 lum 배. */
export function starColor(T, a2, lum = 1) {
  const v = pixelValues(T, a2).map(x => stretch(x * lum));
  return [(v[3] + v[4]) / 2, v[2], (v[0] + v[1]) / 2].map(g8);
}
/** 별 하나의 다섯 판 값의 늘인 값(계기 막대 0..1). */
export const starBars = (T, a2, lum = 1) => pixelValues(T, a2).map(x => stretch(x * lum));
