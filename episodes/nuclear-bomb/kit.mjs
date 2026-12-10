// 83 핵폭탄 — 장면 공통 부품. 63 삼원색의 kit.mjs(머리글·포스터·맺음·띠·글자 도구, 2026-12-08 위쪽 280 px 규칙)를 바탕으로
// 이 편의 무대(원자핵·중성자·섬광, 에너지 격자, 질량 막대, 저울, 로그 자)를 더했다.
// 색의 역할: 난색 = 에너지(격자·섬광·에너지 막대), 한색 = 질량과 중성자, 견주는 쪽(잔상). 원자핵의 알갱이는 무채색 무광 덩어리.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ensureGain, ring, sphere, arrow, poly,
} from '../../pipeline/render/index.mjs';
import * as Mdl from './model.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF7A22', warmHi: '#F5A066',          // 난색 = 에너지 · 주제어 · 추적 고리
  cool: '#5BA8F0', coolHi: '#A9D2FA',          // 한색 = 질량 · 중성자 · 잔상
  proton: '#B9B4AC', neutron: '#6E6C69',        // 알갱이(무채색 무광)
  line: '#E9DFCF', grey: '#6C6A66',
};
export const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
export const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
export const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
export const win = (t, t0, t1, d = 0.4) => fadeIn(t, t0, d) * fadeOut(t, t1, d);
export const fmt = n => Math.round(n).toLocaleString('en-US');

// ---------------------------------------------------------------------------------------------------
// 빛 지도 도구
// ---------------------------------------------------------------------------------------------------
export function unlitRect(stage, x, y, w, h, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty) return;
  const m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
}
export function uText(stage, s, x, y, o = {}) {
  const size = o.size || 28, w = stage.measure(s, o) + 20, al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x - 10;
  if ((o.alpha ?? 1) > 0) unlitRect(stage, x0, y - size * 0.8, w, size * 1.4, 1);
  return stage.text(s, x, y, o);
}
/** 이름표(무채색, 어두운 판). (x, y) = 가운데. */
export function tagBox(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, size = o.size || 26, w = stage.measure(s, {size, weight: 700}) + 28, h = size + 18;
  unlitRect(stage, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 1);
  withAlpha(c, a, () => {
    rect(c, x - w / 2, y - h / 2, w, h, 10, rgba('#141416', 0.84), rgba(o.color || PAL.border, 0.95), 2);
    stage.text(s, x, y + 1, {size, weight: 700, color: o.ink || PAL.ink, align: 'center'});
  });
}
/** 작은 회색 쪽지(도식 · 계산값 같은 표시). */
export function note(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => uText(stage, s, x, y, {size: o.size || 24, weight: 500, color: o.color || PAL.muted, align: o.align || 'center', ...so}));
}
/** 큰 숫자. */
export function bigNumber(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    uText(stage, s, x, y, {role: 'display', weight: 700, size: o.size || 76, color: o.color || PAL.warmHi, align: o.align || 'center', ...so});
    if (o.sub) uText(stage, o.sub, x, y + (o.size || 76) * 0.95, {size: o.subSize || 28, weight: 500, color: PAL.muted, align: o.align || 'center', ...so});
  });
}

// ---------------------------------------------------------------------------------------------------
// 띠
// ---------------------------------------------------------------------------------------------------
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
export function topBand(c) {
  const y0 = 250, y1 = 420, g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.2, 'rgba(8,8,10,0.72)'); g.addColorStop(0.8, 'rgba(8,8,10,0.72)'); g.addColorStop(1, 'rgba(8,8,10,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
export function captionBand(c) {
  const g = c.createLinearGradient(0, 1240, 0, 1920);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.5)'); g.addColorStop(0.4, 'rgba(8,8,10,0.42)'); g.addColorStop(0.65, 'rgba(8,8,10,0.2)'); g.addColorStop(1, 'rgba(8,8,10,0.2)');
  c.fillStyle = g; c.fillRect(0, 1240, W, 680);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 295) + 제목(y 362) — 2026-12-08 위쪽 280 px 규칙
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 297, rule: 323, title: 364, band: [258, 412]};
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, TOP.kicker, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 1000, ...so}); line(c, [[505, TOP.rule], [575, TOP.rule]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, TOP.title, {role: 'display', weight: 700, size: 50, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
/** L = [[시각, 키커, 제목], …] — 시각에 따라 바꿔 보인다. */
export function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}

// ---------------------------------------------------------------------------------------------------
// 포스터(0초 = 썸네일): 흰 물음 두 줄, 그 아래 주제어(핵폭탄)가 가장 크게. 답은 쓰지 않는다.
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['0.7그램이 어떻게', '화약 1만 5천 톤이 될까?'], head: '0.7그램이 어떻게 화약 1만 5천 톤이 될까?', a: '핵폭탄', qy: 318, ay: 505, QS: 58, AS: 150};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 60, yBot = POSTER.ay + POSTER.AS * 0.55 + 20;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.6));
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = smooth((q - 0.4) / 0.3);
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne, () => stage.text(POSTER.head, 540, TOP.title, {role: 'display', weight: 700, size: 46, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 60, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title + 40, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄 + 끝 한 줄(머리글 자리, y 280 아래)
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['더 단단히 묶일 때 사라진 질량,', '한순간에 풀려난 에너지'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 268) {
  if (a <= 0.01) return;
  const c = stage.ctx, h = 250;
  unlitRect(stage, 0, y0, W, h, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + h, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 62 + i * 76, {role: 'display', weight: 700, size: 54, color: i >= 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 206, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
  });
}

// ---------------------------------------------------------------------------------------------------
// 원자핵(무광 덩어리): 양성자 nP · 중성자 nN 알갱이를 해바라기 배치로 채운 원. 알갱이 반지름 r.
// 자리는 원자핵마다 같은 씨앗으로 정해져 프레임마다 같다(깜박이지 않는다).
// ---------------------------------------------------------------------------------------------------
const NUC_CACHE = new Map();
export function nucleusLayout(n, nP, seed = 1) {
  const key = n + ':' + nP + ':' + seed; if (NUC_CACHE.has(key)) return NUC_CACHE.get(key);
  const r = Mdl.rng(seed), g = Math.PI * (3 - Math.sqrt(5)), pts = [];
  for (let i = 0; i < n; i++) { const rr = Math.sqrt((i + 0.5) / n), a = i * g; pts.push({x: rr * Math.cos(a), y: rr * Math.sin(a), p: false, z: r()}); }
  // 양성자 nP 개를 고르게 섞는다(결정적)
  const idx = pts.map((_, i) => i).sort((a, b) => pts[a].z - pts[b].z);
  for (let k = 0; k < nP; k++) pts[idx[k]].p = true;
  const out = pts.sort((a, b) => a.y - b.y);   // 위에서 아래로 그려 겹침이 자연스럽게
  NUC_CACHE.set(key, out); return out;
}
/** 반지름 R(px)의 원자핵. o: {stretch(가로 늘임 0..), alpha, seed} */
export function nucleus(stage, x, y, R, nP, nN, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01 || R <= 0) return;
  const c = stage.ctx, n = nP + nN, L = nucleusLayout(n, nP, o.seed ?? n), br = R / Math.sqrt(n) * 1.08;
  const sx = 1 + (o.stretch || 0), sy = 1 / Math.sqrt(sx);
  withAlpha(c, a, () => {
    circle(c, x + 6, y + 10, R * 1.02, 'rgba(0,0,0,0.35)');
    for (const q of L) {
      const px = x + q.x * R * sx * 0.94, py = y + q.y * R * sy * 0.94;
      sphere(c, px, py, br, q.p ? PAL.proton : PAL.neutron, {shade: '#1a1a1c', light: q.p ? '#EEEAE3' : '#9C9A96'});
    }
  });
}
/** 원자핵의 화면 반지름: 알갱이 수의 세제곱근에 비례(같은 자). */
export const nucR = (n, k = 15) => k * Math.cbrt(n);

/** 중성자(날아가는 것 — 연쇄반응의 신호): 한색, 밝은 심. lit. */
export function neutron(stage, x, y, a = 1, r = 8) {
  if (a <= 0.01) return;
  lit(stage, c => { c.save(); c.globalAlpha *= clamp(a); circle(c, x, y, r, PAL.cool); circle(c, x, y, r * 0.5, mix(PAL.cool, '#FFFFFF', 0.6)); c.restore(); }, {gain: 0.6});
}
/** 섬광(풀려난 에너지): 난색, 밝은 심 + 짧은 살. lit. q = 0..1 (0 에서 가장 밝다). */
export function flash(stage, x, y, r, q, a = 1) {
  if (q < 0 || q > 1 || a <= 0.01) return;
  const k = (1 - q) * a, rr = r * (0.5 + 0.5 * easeOut(q));
  lit(stage, c => {
    c.save(); c.globalAlpha *= clamp(k);
    circle(c, x, y, rr * 0.55, PAL.warm); circle(c, x, y, rr * 0.28, mix(PAL.warm, '#FFFFFF', 0.6));
    for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + 0.3; line(c, [[x + Math.cos(an) * rr * 0.5, y + Math.sin(an) * rr * 0.5], [x + Math.cos(an) * rr, y + Math.sin(an) * rr]], PAL.warm, 3); }
    c.restore();
  }, {gain: 0.8});
}
/** 에너지 화살표(난색, lit, 밝은 심). */
export function energyArrow(stage, a, b, w = 8, al = 1) {
  if (al <= 0.01) return;
  lit(stage, c => { c.save(); c.globalAlpha *= clamp(al); arrow(c, a, b, PAL.warm, w); line(c, [a, [lerp(a[0], b[0], 0.8), lerp(a[1], b[1], 0.8)]], mix(PAL.warm, '#FFFFFF', 0.5), w * 0.4); c.restore(); }, {gain: 0.7});
}

// ---------------------------------------------------------------------------------------------------
// 에너지 격자 — 한 자: 칸 하나 = TNT 1톤(GRID 150 × 100 = 히로시마 1만 5천 톤). 아래 줄부터 왼쪽 → 오른쪽으로 찬다.
// 칸 사이 선은 10 칸마다만 그어 면이 읽히게 한다. 격자는 계기(자)이므로 무광이다(lit 밖).
// ---------------------------------------------------------------------------------------------------
export const GR = {x: 120, y: 690, cell: 5.4};   // 810 × 540 → x 120~930, y 690~1230
GR.w = Mdl.GRID.cols * GR.cell; GR.h = Mdl.GRID.rows * GR.cell;
export function energyGrid(stage, filled, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, {cols, rows} = o.dims || Mdl.GRID, cell = o.cell || GR.cell, x0 = o.x ?? GR.x, y0 = o.y ?? GR.y, w = cols * cell, h = rows * cell;
  const n = clamp(filled, 0, cols * rows), full = Math.floor(n / cols), part = n - full * cols;
  const col = o.color || PAL.warm, dim = o.dim ?? 0;
  withAlpha(c, a, () => {
    rect(c, x0 - 3, y0 - 3, w + 6, h + 6, 4, rgba('#0C0C0E', 0.55), rgba(PAL.border, 0.9), 2);
    const fillCol = mix(col, '#2A2420', dim);
    if (full > 0) rect(c, x0, y0 + h - full * cell, w, full * cell, 0, fillCol);
    if (part > 0) rect(c, x0, y0 + h - (full + 1) * cell, part * cell, cell, 0, fillCol);
    const every = o.every ?? 10;
    c.strokeStyle = 'rgba(12,12,14,0.55)'; c.lineWidth = 1; c.beginPath();
    for (let i = every; i < cols; i += every) { c.moveTo(x0 + i * cell, y0); c.lineTo(x0 + i * cell, y0 + h); }
    for (let j = every; j < rows; j += every) { c.moveTo(x0, y0 + h - j * cell); c.lineTo(x0 + w, y0 + h - j * cell); }
    c.stroke();
  });
}

/** 질량 막대(한색, 가로): 왼쪽에서 오른쪽, 길이 = value/max. */
export function massBar(stage, x, y, w, h, q, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    rect(c, x, y, w, h, 6, rgba('#0C0C0E', 0.6), rgba(PAL.border, 0.95), 2);
    if (q > 0.002) rect(c, x + 3, y + 3, (w - 6) * clamp(q), h - 6, 4, PAL.cool);
  });
}
/** 1원 동전(무광 알루미늄 원반). */
export function coin(stage, x, y, r, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    circle(c, x + 3, y + 5, r, 'rgba(0,0,0,0.45)');
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#CFCDC8'); g.addColorStop(1, '#7E7C78');
    circle(c, x, y, r, g); ring(c, x, y, r * 0.82, 'rgba(60,60,60,0.45)', 2);
    stage.text('1', x, y + 1, {role: 'display', weight: 700, size: r * 0.9, color: '#5A5854', align: 'center'});
  });
}

// ---------------------------------------------------------------------------------------------------
// 로그 자(가로): 10^e0 … 10^e1. 값 → x.
// ---------------------------------------------------------------------------------------------------
export function logX(v, e0, e1, x0, x1) { return x0 + (Math.log10(Math.max(v, 10 ** e0)) - e0) / (e1 - e0) * (x1 - x0); }
export function logAxis(stage, y, e0, e1, x0, x1, o = {}) {
  const c = stage.ctx, step = o.step || 1, a = o.alpha ?? 1;
  withAlpha(c, a, () => {
    line(c, [[x0, y], [x1, y]], rgba(PAL.muted, 0.9), 2);
    for (let e = e0; e <= e1; e += step) {
      const x = x0 + (e - e0) / (e1 - e0) * (x1 - x0);
      line(c, [[x, y - 6], [x, y + 6]], PAL.muted, 2);
      if (!o.labelEvery || (e - e0) % o.labelEvery === 0) stage.text(o.label ? o.label(e) : '10' + sup(e), x, y + 30, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    }
  });
}
const SUP = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'};
export const sup = e => String(e).split('').map(ch => SUP[ch] ?? ch).join('');

export {rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ring, sphere, arrow, poly};
