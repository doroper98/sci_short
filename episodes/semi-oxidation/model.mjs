// 102 산화 — 계산 모형 한 곳. 화면의 두께·그래프·색이 모두 여기서 나온다(같은 자).
//  1) 딜–그로브 모형: x² + A·x = B·(t + τ)  — 스탠퍼드 EE212 강의 자료(Plummer·Deal·Griffin)의 상수, (100) 규소는 B/A ÷ 1.68.
//     건식은 처음 빠른 성장을 맞추려 처음 두께 25 nm 로 τ 를 잡는다(위키백과 Deal–Grove model). 1,000 °C 한 시간: 건식 58 nm, 습식 388 nm.
//  2) 얇은 막의 간섭색: 공기 / SiO₂(n 1.46) / Si(복소 굴절률) 수직 반사율을 380~720 nm 에서 계산하고 CIE 1931 등색 함수(Wyman 2013 근사)와
//     6,500 K 흰빛으로 색을 낸다. 화면 색은 맨 규소가 은회색으로 보이게 노출만 맞췄다(채도는 그대로). 색 표(Rogue Valley Microdevices)와
//     견주면 50 nm 황갈 · 75 nm 갈색 · 100 nm 보라 · 125 nm 파랑 · 150 nm 옅은 파랑 · 200 nm 연한 금색이 나온다(model 시험: node model.mjs).
// 0.44: 산화막 두께 1 에 규소 0.44 가 쓰인다(U. Alberta nanoFAB 계산기 — 밀도·몰질량).
export const SI_FRACTION = 0.44;

const kB = 8.617e-5;
const DG = {dry: {C1: 772, E1: 1.23, C2: 6.23e6, E2: 2.0, xi: 0.025}, wet: {C1: 386, E1: 0.78, C2: 1.63e8, E2: 2.05, xi: 0}};
/** 딜–그로브 두께(nm). amb 'dry' | 'wet', T °C, t 시간(h). */
export function oxide(amb, T, t) {
  const c = DG[amb], TK = T + 273.15;
  const B = c.C1 * Math.exp(-c.E1 / (kB * TK)), BA = c.C2 * Math.exp(-c.E2 / (kB * TK)) / 1.68, A = B / BA;
  const tau = (c.xi * c.xi + A * c.xi) / B;
  return 1000 * (A / 2) * (Math.sqrt(1 + (Math.max(0, t) + tau) / (A * A / (4 * B))) - 1);
}
/** 처음 두께를 빼고 0 에서 시작하는 두께(화면 막대용, nm). */
export const grown = (amb, T, t) => oxide(amb, T, t) - oxide(amb, T, 0);

// ---- 간섭색 ------------------------------------------------------------------------------------------
// 규소 굴절률 n + ik(파장 nm) — Green 2008 표에서 읽은 대략값.
const SI = [[380, 5.97, 0.88], [400, 5.57, 0.39], [450, 4.67, 0.13], [500, 4.30, 0.07], [550, 4.08, 0.04], [600, 3.94, 0.02], [650, 3.85, 0.016], [700, 3.78, 0.01], [720, 3.76, 0.009]];
function siN(l) { let i = 0; while (i < SI.length - 2 && SI[i + 1][0] < l) i++; const [a, n0, k0] = SI[i], [b, n1, k1] = SI[i + 1], q = (l - a) / (b - a); return [n0 + (n1 - n0) * q, k0 + (k1 - k0) * q]; }
const N_OX = 1.46;
// 복소수
const cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const ca = (a, b) => [a[0] + b[0], a[1] + b[1]], cs = (a, b) => [a[0] - b[0], a[1] - b[1]];
/** 수직 입사 반사율 R(파장 nm, 막 두께 nm). */
export function reflect(l, d) {
  const [n2, k2] = siN(l), N1 = [N_OX, 0], N2 = [n2, k2], one = [1, 0];
  const r01 = cd(cs(one, N1), ca(one, N1)), r12 = cd(cs(N1, N2), ca(N1, N2));
  const ph = 4 * Math.PI * N_OX * d / l, e = [Math.cos(ph), -Math.sin(ph)];
  const num = ca(r01, cm(r12, e)), den = ca(one, cm(cm(r01, r12), e)), r = cd(num, den);
  return r[0] * r[0] + r[1] * r[1];
}
// CIE 1931 등색 함수(Wyman, Sloan, Shirley 2013 다중 가우스 근사)
const g = (x, m, s1, s2) => { const t = (x - m) / (x < m ? s1 : s2); return Math.exp(-0.5 * t * t); };
const xb = l => 1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2);
const yb = l => 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1);
const zb = l => 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8);
const planck = l => { const m = l * 1e-9; return 1 / (Math.pow(m, 5) * (Math.exp(1.4388e-2 / (m * 6500)) - 1)); };
const LS = []; for (let l = 380; l <= 720; l += 5) LS.push([l, planck(l), xb(l), yb(l), zb(l)]);
const YW = LS.reduce((s, [, P, , y]) => s + P * y, 0);
const enc = v => { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
// 흰빛의 XYZ 로 나눈 뒤 sRGB(D65) — 흰 기준 맞춤(von Kries 대신 단순 나눗셈)
const WH = (() => { let X = 0, Y = 0, Z = 0; for (const [, P, x, y, z] of LS) { X += P * x; Y += P * y; Z += P * z; } return [X / YW, Y / YW, Z / YW]; })();
const D65 = [0.9505, 1, 1.089];
const EXPOSE = 1.45; let SAT = 1.9;   // 맨 규소(반사율 약 35%)가 은회색(약 #B4B4B4)으로 보이게
/** 막 두께(nm) → 화면 색 [r, g, b] 0..255 (sRGB). */
let BAL = null;
function filmLin(d) {
  let X = 0, Y = 0, Z = 0;
  for (const [l, P, x, y, z] of LS) { const R = reflect(l, d); X += P * R * x; Y += P * R * y; Z += P * R * z; }
  X = X / YW / WH[0] * D65[0]; Y = Y / YW / WH[1]; Z = Z / YW / WH[2] * D65[2];
  X *= EXPOSE; Y *= EXPOSE; Z *= EXPOSE;
  const lin = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z].map((v, i) => v * (BAL ? BAL[i] : 1));
  // 채도 강조(SAT 배) — 사진·눈으로 보는 간섭색은 이 계산보다 진하게 보인다(색 표와 맞춤, 설명용). 밝기(Y)는 그대로.
  const L = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return lin.map(v => L + (v - L) * SAT);
}
export const filmRGB = d => filmLin(d).map(v => Math.round(enc(v) * 255));
// 흰 맞춤: 맨 규소가 중성 은회색으로 보이게(사진기의 흰 맞춤과 같은 뜻 — 색의 차이만 남긴다)
{ BAL = [1, 1, 1]; const SATk = SAT; SAT = 1; const c0 = filmLin(0); SAT = SATk; const L0 = 0.2126 * c0[0] + 0.7152 * c0[1] + 0.0722 * c0[2]; BAL = c0.map(v => L0 / v); }
const CACHE = new Map();
/** 막 두께(nm) → CSS 색 '#rrggbb'(1 nm 단위로 기억). */
export function filmColor(d) {
  const k = Math.round(Math.max(0, d));
  if (!CACHE.has(k)) CACHE.set(k, '#' + filmRGB(k).map(v => v.toString(16).padStart(2, '0')).join(''));
  return CACHE.get(k);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const d of [0, 25, 50, 75, 100, 125, 150, 175, 200, 250, 300, 400]) console.log(d, 'nm', filmColor(d), filmRGB(d));
  for (const T of [1000]) console.log('1000C 1h dry', oxide('dry', T, 1).toFixed(1), 'wet', oxide('wet', T, 1).toFixed(1));
}
