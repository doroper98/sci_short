// 76 소금은 물에 어떻게 녹을까 — 장면 공통 부품(머리글·포스터·맺음·쪽지·이름표·계기). 98 우주 사진의 색 kit.mjs 의
// 머리글·포스터·맺음 자리(2026-12-08 위쪽 280 px 규칙)를 따랐다. 분자 그리기는 molecules.mjs(77 물과 얼음이 가져다 씀).
// 색의 역할: 난색 = 양전하(Na⁺, 물의 수소 쪽 δ+)·떨어짐·지금 보는 것, 한색 = 음전하(Cl⁻, 물의 산소 쪽 δ−)·다시 붙음·잔상.
// 계기 막대·눈금·글자는 무채색 무광. 빛나는 것(lit)은 에너지뿐(801 °C 의 녹은 소금, 열의 흐름, 데우는 판).
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ensureGain, ring, arrow, poly,
} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#0B0B0D',
  warm: '#FF7A22', warmHi: '#F5A066', cool: '#5BA8F0', coolHi: '#A9D2FA',
  line: '#E9DFCF', grey: '#6C6A66', bar: '#CFCAC2', heat: '#FF9A4A',
};
export const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
export const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
export const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
export const win = (t, t0, t1, d = 0.4) => fadeIn(t, t0, d) * fadeOut(t, t1, d);
export const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));

// ---------------------------------------------------------------------------------------------------
// 빛 지도 도구: 글자 밑의 빛 지도를 지운다(빛 위에 글자가 함께 밝아지지 않게)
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
/** 이름표(어두운 판). (x, y) = 가운데. */
export function tagBox(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, size = o.size || 26, w = stage.measure(s, {size, weight: 700}) + 28, h = size + 18;
  unlitRect(stage, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 1);
  withAlpha(c, a, () => {
    rect(c, x - w / 2, y - h / 2, w, h, 10, rgba('#141416', 0.86), rgba(o.color || PAL.border, 0.95), 2);
    stage.text(s, x, y + 1, {size, weight: 700, color: o.ink || PAL.ink, align: 'center'});
  });
}
/** 작은 회색 쪽지(모형·기준 표시). */
export function note(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => uText(stage, s, x, y, {size: o.size || 24, weight: 500, color: o.color || PAL.muted, align: o.align || 'center', maxWidth: o.maxWidth || 980, ...so}));
}
export const NOTE_Y = 452;
/** 머리글 아래의 쪽지 한두 줄(y 452 · 482). */
export function topNotes(stage, L, a = 1) {
  if (a <= 0.01) return;
  (Array.isArray(L) ? L : [L]).forEach((x, i) => note(stage, x, 540, NOTE_Y + i * 30, {alpha: a}));
}
export function bigNumber(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    uText(stage, s, x, y, {role: 'display', weight: 700, size: o.size || 76, color: o.color || PAL.warmHi, align: o.align || 'center', ...so});
    if (o.sub) uText(stage, o.sub, x, y + (o.size || 76) * 0.72, {size: o.subSize || 26, weight: 500, color: PAL.muted, align: o.align || 'center', ...so});
  });
}
/** 추적 고리(난색, 무광). */
export function tracer(c, x, y, r = 22, a = 1, col = PAL.warm) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = 'rgba(8,8,10,0.75)'; c.lineWidth = 8; c.stroke();
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  c.restore();
}
export function dashedRing(c, x, y, r, col, a = 1, w = 3) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a); c.setLineDash([10, 8]); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore();
}
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 295) + 제목(y 362)
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 295, rule: 321, title: 362, band: [258, 412]};
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) {
    unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1);
    withAlpha(c, Math.max(kicker ? aK : 0, title ? aT : 0), () => midBand(c, TOP.band[0] - 10, TOP.band[1] + 10, 0.55));
  }
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, TOP.kicker, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, TOP.rule], [575, TOP.rule]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, TOP.title, {role: 'display', weight: 700, size: 50, color: PAL.ink, align: 'center', maxWidth: 1000, ...so}));
}
/** L = [[시각, 키커, 제목], …] */
export function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}

// ---------------------------------------------------------------------------------------------------
// 포스터(0초 = 썸네일): 흰 물음 두 줄, 그 아래 주제어 '용해'가 가장 크게. 답은 쓰지 않는다.
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['소금은 어떻게 녹고, 물 100 g에', '왜 36 g까지만 녹을까?'], head: '소금은 어떻게 녹고, 왜 36 g까지만?', a: '용해', qy: 318, ay: 520, QS: 56, AS: 150};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 62, yBot = POSTER.ay + POSTER.AS * 0.55 + 36;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.7));
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = smooth((q - 0.4) / 0.3);
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne * (1 - smooth((q - 0.85) / 0.15)), () => stage.text(POSTER.head, 540, TOP.title, {role: 'display', weight: 700, size: 50, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 60, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title + 40, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['물 분자가 이온을 하나씩 떼어 감싼다', '떨어짐 = 다시 붙음이면 포화'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 262) {
  if (a <= 0.01) return;
  const c = stage.ctx, h = 250;
  unlitRect(stage, 0, y0, W, h, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + h, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 66 + i * 76, {role: 'display', weight: 700, size: 52, color: i >= 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 212, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
  });
}

// ---------------------------------------------------------------------------------------------------
// 계기
// ---------------------------------------------------------------------------------------------------
/** 판(계기 바탕) */
export function plate(stage, x, y, w, h, a = 1) {
  if (a <= 0.01) return;
  unlitRect(stage, x, y, w, h, a);
  withAlpha(stage.ctx, a, () => rect(stage.ctx, x, y, w, h, 10, rgba('#0D0D0F', 0.72), rgba(PAL.border, 0.9), 1.5));
}
/** 시간 그래프: series = [{v: Float32Array|Array, color, upto(0..1 그린 몫), dash, width}], x 축 0..n-1, y 축 [y0, y1] */
export function graph(stage, r, series, yr, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, [v0, v1] = yr, X = (i, n) => r.x + (i / Math.max(1, n - 1)) * r.w, Y = v => r.y + r.h - (clamp((v - v0) / (v1 - v0))) * r.h;
  withAlpha(c, a, () => {
    line(c, [[r.x, r.y + r.h], [r.x + r.w, r.y + r.h]], PAL.muted, 2);
    line(c, [[r.x, r.y], [r.x, r.y + r.h]], PAL.muted, 2);
    for (const h of o.hlines || []) {
      line(c, [[r.x, Y(h.v)], [r.x + r.w, Y(h.v)]], h.color || PAL.line, 2, {dash: [8, 6]});
      if (h.label) uText(stage, h.label, r.x + r.w + 8, Y(h.v), {size: 24, weight: 700, color: h.color || PAL.line, ...so});
    }
    for (const s of series) {
      const n = s.n ?? s.v.length, m = Math.max(2, Math.floor((n - 1) * clamp(s.upto ?? 1)) + 1), pts = [];
      const step = Math.max(1, Math.floor(m / 220));
      for (let i = 0; i < m; i += step) pts.push([X(i, n), Y(s.v[i])]);
      pts.push([X(m - 1, n), Y(s.v[m - 1])]);
      line(c, pts, s.color, s.width || 3, {dash: s.dash});
      if (s.dot) circle(c, pts[pts.length - 1][0], pts[pts.length - 1][1], 6, s.color);
      if (s.label) uText(stage, s.label, pts[pts.length - 1][0] + 10, pts[pts.length - 1][1] + (s.labelDy || 0), {size: 24, weight: 700, color: s.color, ...so});
    }
  });
}
/** 가로 막대 계기: 값 v(0..vmax), 이름, 표시 문자열 */
export function hbar(stage, x, y, w, v, vmax, col, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, h = o.h || 22;
  withAlpha(c, a, () => {
    rect(c, x, y - h / 2, w, h, 4, rgba('#0D0D0F', 0.5), rgba(PAL.border, 0.9), 1.5);
    const ww = w * clamp(v / vmax); if (ww > 0.5) rect(c, x, y - h / 2, ww, h, 4, col);
    if (o.label) uText(stage, o.label, x, y - h / 2 - 20, {size: 24, weight: 700, color: o.labelColor || PAL.ink, ...so});
    if (o.value) uText(stage, o.value, x + w + 12, y, {size: 26, weight: 700, color: o.valueColor || col, ...so});
  });
}
/** 열 화살표(에너지 — lit, 밝은 심 + 색). */
export function heatArrow(stage, pts, a = 1, w = 7, col = PAL.heat, gain = 0.45) {
  if (a <= 0.01) return;
  lit(stage, c => {
    c.save(); c.globalAlpha *= clamp(a);
    line(c, pts, col, w); line(c, pts, mix(col, '#FFFFFF', 0.5), w * 0.4);
    const [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 2], ang = Math.atan2(y1 - y0, x1 - x0), L = w * 2.6;
    poly(c, [[x1 + Math.cos(ang) * L * 0.6, y1 + Math.sin(ang) * L * 0.6], [x1 + Math.cos(ang + 2.4) * L, y1 + Math.sin(ang + 2.4) * L], [x1 + Math.cos(ang - 2.4) * L, y1 + Math.sin(ang - 2.4) * L]], col);
    c.restore();
  }, {gain});
}

export {rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ring, arrow, poly};
