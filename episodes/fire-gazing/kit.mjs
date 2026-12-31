// 불멍 — 장면 공통 부품. 105 증착 kit.mjs 의 머리글·포스터·글자 도구를 옮겨 왔다.
// 색: 난색 = 불·열·불을 본 쪽, 한색 = 찬 공기·물·견줌. 빛나는 것은 불 영상(빛 지도 포함)과 불씨·불똥뿐, 계기는 무광.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, ensureGain, arrow, poly,
} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const PAL = {ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#0B0B0D', warm: '#FF7A22', warmHi: '#F5A066', cool: '#5BA8F0', coolHi: '#A9D2FA', grey: '#6C6A66', bar: '#CFCAC2'};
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
/** 이름표(어두운 판). (x, y) = 가운데. */
export function tagBox(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, size = o.size || 26, w = stage.measure(s, {size, weight: 700, ...(o.role ? {role: o.role} : {})}) + 28, h = size + 18;
  unlitRect(stage, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, 1);
  withAlpha(c, a, () => {
    rect(c, x - w / 2, y - h / 2, w, h, 10, rgba('#141416', 0.86), rgba(o.color || PAL.border, 0.95), 2);
    stage.text(s, x, y + 1, {size, weight: 700, color: o.ink || PAL.ink, align: 'center', ...(o.role ? {role: o.role} : {})});
  });
}
/** 작은 회색 쪽지(모형 · 출처 표시). */
export function note(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => uText(stage, s, x, y, {size: o.size || 24, weight: 500, ...(o.role ? {role: o.role} : {}), color: o.color || PAL.muted, align: o.align || 'center', maxWidth: o.maxWidth || 960, ...so}));
}
/** 큰 숫자. */
export function bigNumber(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    uText(stage, s, x, y, {role: 'display', weight: 700, size: o.size || 76, color: o.color || PAL.warmHi, align: o.align || 'center', ...so});
    if (o.sub) uText(stage, o.sub, x, y + (o.size || 76) * 0.78, {size: o.subSize || 28, weight: 500, color: PAL.muted, align: o.align || 'center', ...so});
  });
}
/** 추적 고리(난색, 무광). */
export function tracer(c, x, y, r = 22, a = 1) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = 'rgba(8,8,10,0.75)'; c.lineWidth = 8; c.stroke();
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = PAL.warm; c.lineWidth = 4; c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------------------------------
// 띠
// ---------------------------------------------------------------------------------------------------
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 295) + 제목(y 362) — 2026-12-08 위쪽 280 px 규칙
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 290, rule: 322, title: 364, band: [258, 412]};
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, TOP.kicker, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, TOP.rule], [575, TOP.rule]], PAL.warm, 3, {cap: 'butt'}); });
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
// 포스터(0초 = 썸네일): 흰 물음 두 줄, 그 아래 주제어(불멍)가 가장 크게.
// 답은 쓰지 않는다. 포스터가 접히면 주제어만 머리글 자리로 줄어 올라간다(2026-12-14 규칙).
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['모닥불에 우리는', '왜 끌릴까?'], a: '불멍', qy: 322, ay: 560, QS: 66, AS: 176};
export function posterTitle(stage, q, hold = 1) {
  const c = stage.ctx, yTop = 0, yBot = 760, sh = 'rgba(0,0,0,0.92)';
  if (q < 1) unlitRect(stage, 0, 250, W, 420, 1 - q);
  if (q < 1) withAlpha(c, 1 - q, () => { const g = c.createLinearGradient(0, yTop, 0, yBot); g.addColorStop(0, 'rgba(8,8,10,0.9)'); g.addColorStop(0.62, 'rgba(8,8,10,0.78)'); g.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = g; c.fillRect(0, yTop, W, yBot - yTop); });
  const aTwo = 1 - smooth((q - 0.05) / 0.4), e = smooth(q), aHead = smooth((q - 0.7) / 0.3) * hold;
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.28, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aHead > 0.01) head(stage, '', POSTER.a, aHead, aHead);
  const sa = lerp(POSTER.AS, 50, e), aA = 1 - smooth((q - 0.7) / 0.3);
  if (aA > 0.01) withAlpha(c, aA, () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title, e), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28 * (1 - e) + 6, tracking: -0.02 * sa}));
}
export const CLOSING = ['왜 끌리는지는 아직 다 모른다', '그래도 불과 소리는 주의를 붙든다'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, b, aLine) {
  const c = stage.ctx, y0 = 262;
  if (Math.max(a, b) <= 0.01) return;
  unlitRect(stage, 0, y0, W, 250, 1);
  withAlpha(c, Math.max(a, b), () => midBand(c, y0 - 262, y0 + 330, 0.72));
  withAlpha(c, a, () => stage.text(CLOSING[0], 540, y0 + 66, {role: 'display', weight: 700, size: 58, color: PAL.ink, align: 'center', maxWidth: 1000, ...so}));
  withAlpha(c, b, () => stage.text(CLOSING[1], 540, y0 + 142, {role: 'display', weight: 700, size: 52, color: PAL.warmHi, align: 'center', maxWidth: 1000, ...so}));
  if (aLine > 0.01) stage.text(END_LINE, 540, y0 + 212, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
}
/** 계기 판(어두운 반투명) */
export function plate(stage, x, y, w, h, a = 1, k = 0.72) {
  if (a <= 0.01) return; unlitRect(stage, x, y, w, h, a);
  withAlpha(stage.ctx, a, () => rect(stage.ctx, x, y, w, h, 18, `rgba(11,11,13,${k})`, 'rgba(255,255,255,0.10)', 1.5));
}
