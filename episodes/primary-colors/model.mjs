// 63 삼원색 — 한 자(모형). 화면의 모든 색·섞인 결과·세 세포 막대·스펙트럼 곡선은 여기서 계산한다.
// 손으로 고른 색은 바탕·글자·계기 틀뿐이다(kit.mjs PAL). brief.md '한 자 — 모형'.
//
//  - 파장 380~720 nm, 1 nm 간격.
//  - 원뿔세포 감도: 봉우리 564 · 534 · 420 nm(Bowmaker & Dartnall 1980 의 반올림값)의 매끈한 비대칭 가우스 — **모양은 모형**,
//    봉우리 자리만 실측. 화면 각주 "세 세포의 감도 곡선은 모형 · 봉우리 자리만 실측".
//  - 빛의 삼원색: 화면 부화소처럼 봉우리가 있는 스펙트럼 셋(615 · 540 · 455 nm).
//  - 화면 색: 세 원색 빛의 세 세포 반응으로 3×3 행렬 M 을 만들고, 어떤 빛이든 세 반응(LMS)을 구해 M⁻¹ 로 화면의 빨강·초록·파랑
//    세기(선형)를 얻는다 → sRGB 로 인코딩. 그래서 원색 빛은 화면의 순수한 원색, 둘의 합은 그 합, 셋의 합은 흰색이 계산으로 나온다.
//  - 물감 장면: 흰 등(400~700 nm 에서 고른 빛, 가장자리는 매끈하게) 아래 반사. 흰 종이가 흰색으로 보이도록 등 빛의 반응으로
//    나눈다(눈의 순응을 흉내 낸 것 — 모형). 잉크 반사율은 매끈한 계단(이상적인 잉크 / 실제 잉크 두 벌). 겹침 = 반사율의 곱.
//  - 조건 등색(s08): 580 nm 좁은 빛의 L·M 반응을 빨강·초록 원색 빛의 세기 둘로 맞춘다(두 식 두 미지수). S 는 둘 다 거의 0.
export const L0 = 380, L1 = 720, N = L1 - L0 + 1;
export const WL = Float64Array.from({length: N}, (_, i) => L0 + i);
export const PEAKS = {L: 564, M: 534, S: 420};
const asym = (l, p, sl, sr) => { const s = l < p ? sl : sr, u = (l - p) / s; return Math.exp(-0.5 * u * u); };
// 폭(nm): 짧은 쪽 / 긴 쪽 — 실제 곡선의 반치폭(약 90~100 nm, S 는 약 60 nm)에 가깝게 고른 모형 값
export const CONE = {
  L: WL.map(l => asym(l, PEAKS.L, 50, 40)),
  M: WL.map(l => asym(l, PEAKS.M, 46, 38)),
  S: WL.map(l => asym(l, PEAKS.S, 22, 28)),
};
export const spec = f => WL.map(f);
export const zero = () => new Float64Array(N);
export const add = (...ss) => { const o = zero(); for (const s of ss) for (let i = 0; i < N; i++) o[i] += s[i]; return o; };
export const scale = (s, k) => s.map(v => v * k);
export const mul = (...ss) => { const o = new Float64Array(N).fill(1); for (const s of ss) for (let i = 0; i < N; i++) o[i] *= s[i]; return o; };
const gauss = (p, sg) => spec(l => Math.exp(-0.5 * ((l - p) / sg) ** 2));

/** 세 세포 반응(적분, Δλ = 1 nm). */
export function lms(s) {
  let L = 0, M = 0, S = 0;
  for (let i = 0; i < N; i++) { L += s[i] * CONE.L[i]; M += s[i] * CONE.M[i]; S += s[i] * CONE.S[i]; }
  return [L, M, S];
}

// ---- 빛의 삼원색 --------------------------------------------------------------------------------------
export const PRIM_PEAK = {R: 615, G: 540, B: 455};
function inv3(m) {
  const [[a, b, c], [d, e, f], [g, h, k]] = m, A = e * k - f * h, B = -(d * k - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A / det, -(b * k - c * h) / det, (b * f - c * e) / det], [B / det, (a * k - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]];
}
const mv = (m, v) => [0, 1, 2].map(r => m[r][0] * v[0] + m[r][1] * v[1] + m[r][2] * v[2]);
const colsOf = P => ['R', 'G', 'B'].map(k => lms(P[k]));
const matOf = c => [[c[0][0], c[1][0], c[2][0]], [c[0][1], c[1][1], c[2][1]], [c[0][2], c[1][2], c[2][2]]];
const sigm = x => 1 / (1 + Math.exp(-x));
const LAMP0 = spec(l => sigm((l - 400) / 6) * sigm((700 - l) / 6));
// 흰색 맞춤: 세 원색 빛을 같은 세기로 더한 것이 흰 등 빛(고른 빛)과 세 세포 반응이 같도록 원색마다 밝기를 정한다
// (화면의 흰색 맞춤과 같은 일). 그래서 빛 장면의 흰색과 물감 장면의 흰 종이가 같은 흰색이다.
const RAW = {R: gauss(615, 12), G: gauss(540, 14), B: gauss(455, 11)};
const wb = mv(inv3(matOf(colsOf(RAW))), lms(LAMP0));
export const PRIM = {R: scale(RAW.R, wb[0]), G: scale(RAW.G, wb[1]), B: scale(RAW.B, wb[2])};
export const Minv = inv3(matOf(colsOf(PRIM)));
/** LMS → 화면의 선형 빨강·초록·파랑 세기(원색 빛 단위). */
export const lmsToLin = v => mv(Minv, v);
/** 빛 스펙트럼 → 선형 RGB(원색 빛 하나 = 1). */
export const lightLin = s => lmsToLin(lms(s));
/** 원색 빛의 세기 (r, g, b) → 스펙트럼(합). */
export const lightSpec = (r, g, b) => add(scale(PRIM.R, r), scale(PRIM.G, g), scale(PRIM.B, b));

// ---- sRGB ---------------------------------------------------------------------------------------------
const enc1 = v => { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };
export const encode = lin => lin.map(v => Math.round(enc1(v) * 255));
export const css = (lin, a = 1) => { const [r, g, b] = encode(lin); return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`; };
/** 반응 막대용: 흰색(기준 빛)의 반응으로 나눈 상대 반응 [L, M, S]. */
export const rel = (v, white) => v.map((x, i) => x / white[i]);
export const WHITE_LIGHT = lms(lightSpec(1, 1, 1));

// ---- 무지개 띠(파장마다의 색) — 화면 밖 색은 음수를 잘라 덜 선명하다(근사) -------------------------
export function spectralLin(l, sg = 3) {
  const v = lightLin(gauss(l, sg)).map(x => Math.max(0, x)), m = Math.max(...v, 1e-9);
  return v.map(x => x / m);
}
export const RAINBOW = Array.from({length: N}, (_, i) => spectralLin(L0 + i));

// ---- 물감: 흰 등과 잉크 반사율 ------------------------------------------------------------------------
const sig = x => 1 / (1 + Math.exp(-x));
export const LAMP = LAMP0;
export const WHITE_LAMP = lms(LAMP);
const lampLin = lightLin(LAMP);                     // 흰 등 빛의 화면 세기 — 종이 색을 이것으로 나눈다(순응)
export const PAPER = 0.92;
/** 반사율 곡선 R(λ) → 흰 등 아래에서 보이는 색(선형 RGB, 흰 종이 PAPER = (0.92…)). */
export function reflLin(R) {
  const v = lightLin(mul(LAMP, R));
  return v.map((x, i) => Math.max(0, x / lampLin[i]));
}
/** 잉크 반사율. ideal: 삼키는 띠에서 거의 0, 경계 날카로움 / real: 남김이 있고 경계가 무름(모형 계산). */
export function inks(kind = 'ideal') {
  const I = kind === 'ideal';
  const hi = PAPER, w = I ? 7 : 10;
  const lo = I ? {C: 0.02, M: 0.02, Y: 0.02} : {C: 0.25, M: 0.03, Y: 0.05};
  // 실제 청록은 긴 파장을 다 삼키지 못한다(25% 남김) — 겹친 셋이 탁한 갈색으로 남는 까닭(모형)
  const C = spec(l => lo.C + (hi - lo.C) * sig(((I ? 572 : 576) - l) / w));
  const Mg = spec(l => hi - (hi - lo.M) * sig((l - (I ? 482 : 486)) / w) * sig(((I ? 600 : 606) - l) / w));
  const Y = spec(l => lo.Y + (hi - lo.Y) * sig((l - (I ? 512 : 500)) / w));
  if (!I) {   // 실제 잉크의 군더더기 흡수(청록·자홍이 짧은 파장도 조금 삼킨다) — 모형
    for (let i = 0; i < N; i++) { const l = L0 + i; C[i] *= 1 - 0.18 * sig((470 - l) / 14); Mg[i] *= 1 - 0.12 * sig((460 - l) / 14); }
  }
  return {C, M: Mg, Y};
}
export const INK = inks('ideal'), INK_REAL = inks('real');
export const PAPER_SPEC = spec(() => PAPER);
/** 겹친 잉크(이름 배열) → 반사율(종이 × 각 잉크/종이). */
export function stack(set, names) {
  const o = new Float64Array(N).fill(PAPER);
  for (const n of names) { const r = set[n]; for (let i = 0; i < N; i++) o[i] *= r[i] / PAPER; }
  return o;
}

// ---- 벤 그림의 여덟 칸(겹침 조합) --------------------------------------------------------------------
/** 빛: 켜진 원반 조합 → 선형 RGB. mask = [r, g, b] 0/1 와 세기. */
export function lightCombo(mask, k = [1, 1, 1]) { return lightLin(lightSpec(mask[0] * k[0], mask[1] * k[1], mask[2] * k[2])); }
/** 잉크: 겹친 잉크 조합 → 선형 RGB. order = ['C','M','Y'] 에 대응하는 mask. */
export function inkCombo(mask, set = INK, order = ['C', 'M', 'Y']) { return reflLin(stack(set, order.filter((_, i) => mask[i]))); }
/** 여덟 조합의 색표(인덱스 = b0 + 2 b1 + 4 b2). */
export const table = f => Array.from({length: 8}, (_, i) => f([i & 1, (i >> 1) & 1, (i >> 2) & 1]));

// ---- 조건 등색(s08) ----------------------------------------------------------------------------------
export const YELLOW_LINE = gauss(568, 4);
const yl = lms(YELLOW_LINE), cr = lms(PRIM.R), cg = lms(PRIM.G);
const det = cr[0] * cg[1] - cg[0] * cr[1];
export const METAMER = {r: (yl[0] * cg[1] - cg[0] * yl[1]) / det, g: (cr[0] * yl[1] - yl[0] * cr[1]) / det};
export const METAMER_SPEC = lightSpec(METAMER.r, METAMER.g, 0);
/** 노란 줄 빛의 세기 — 섞은 빛의 화면 세기 max 가 0.9 가 되게(두 빛에 같은 배율). */
export const METAMER_K = 0.9 / Math.max(...lightLin(METAMER_SPEC));

// ---- 맥스웰(s05): 리본 칸의 반사율 → 필터 셋을 지난 세기 → 같은 원색 빛으로 비춘 합 ----------------
// 리본 무늬의 실(반사율)은 모형 — "재현한 그림". 필터 = 원색 빛 하나의 스펙트럼 모양(통과율), 판의 밝기 = 그 필터를 지난 빛의 양
// (흰 종이 기준으로 나눔). 되살린 색 = 판 세 장의 밝기만큼 세 원색 빛을 더한 것.
export const THREADS = {
  red: spec(l => 0.08 + 0.78 * sig((l - 590) / 10)),
  green: spec(l => 0.06 + 0.55 * Math.exp(-0.5 * ((l - 530) / 30) ** 2)),
  navy: spec(l => 0.05 + 0.30 * Math.exp(-0.5 * ((l - 460) / 25) ** 2)),
  yellow: spec(l => 0.06 + 0.82 * sig((l - 515) / 10)),
  white: spec(() => 0.85),
};
const filt = k => { const f = PRIM[k], m = Math.max(...f); return f.map(v => v / m); };
const FILT = {R: filt('R'), G: filt('G'), B: filt('B')};
const passed = (R, k) => { let a = 0, w = 0; for (let i = 0; i < N; i++) { a += LAMP[i] * R[i] * FILT[k][i]; w += LAMP[i] * FILT[k][i]; } return a / w; };
/** 실 하나 → {plates:[r,g,b] 판 밝기(0..1), recon: 되살린 선형 RGB, orig: 흰 등 아래 원래 색}. */
export function maxwell(name) {
  const R = THREADS[name], plates = ['R', 'G', 'B'].map(k => passed(R, k));
  return {plates, recon: plates, orig: reflLin(R)};
}
