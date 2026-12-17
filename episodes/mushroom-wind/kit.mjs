// 114 버섯 포자 — 장면 공통 부품. 111 눈송이 kit.mjs(머리글·포스터·맺음·글자 도구, 2026-12-08 위쪽 280 px 규칙)를 옮겨 왔다.
// 색: 사용자 취향 '부드럽고 예쁜 색'(코디네이터 전달) — 연한 파스텔. 글자의 강조색은 복숭아색(warm) 하나, 한색(cool)은 하늘색.
// 색의 뜻: 갓 = 산호→복숭아, 주름 = 연보라, 대 = 크림, 포자 = 크림·분홍 알갱이, 찬 공기 = 하늘색 반투명 알갱이(그림용 — 공기는 보이지 않는다),
// 수증기 = 흰 하늘색 작은 알갱이, 물방울 = 연하늘(투명), 바닥 = 이끼 초록, 통나무 = 밤색.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ensureGain, ring, arrow, poly,
} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A9A7A2', border: '#3A3B40', plate: '#0B0B0D',
  warm: '#FFB08A', warmHi: '#FFD2BA',
  cool: '#9FD8FF', coolHi: '#D2EEFF',
  line: '#E9DFCF', grey: '#6C6A66',
  ice: '#ECE8FF', lilac: '#CDBEFF', sky: '#B9E4FF', pink: '#FFC8E1', mint: '#BFF3DE', cream: '#FFF1D2', peach: '#FFCBA8',
  dust: '#B48C74', drop: '#A9DDF5', vapor: '#E4F6FF', cloud: '#F4F0FF', sun: '#FFE3AE', rose: '#F7A8C8', gold: '#FFD98A',
  warmLayer: '#FFD9C2', coldLayer: '#BFD9FF',
  cap: '#FF9E8E', capRim: '#FFB79C', stemLo: '#EAD7BE', gillLo: '#B9A8E8', spore: '#FFE7D6', sporeHi: '#FFD2E4', air: '#9ED4FF',
  moss: '#6FAF86', mossHi: '#9ED8A8', leaf: '#F2B27A', bark: '#9C7461', barkHi: '#C79A80',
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
/** 빛 지도에만 그림 한 장을 찍는다(화면에는 그리지 않음) — 계산한 별빛 마스크용(별의 심만 밝게). */
export function gainImage(stage, img, x, y, w, h, a = 1, sx = 0, sy = 0, sw = img.width, sh = img.height) {
  if (a <= 0.01) return;
  const g = ensureGain(stage), gc = g.ctx, m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  gc.globalAlpha = clamp(a) * stage.ctx.globalAlpha; gc.globalCompositeOperation = 'lighter';
  gc.drawImage(img, sx, sy, sw, sh, x, y, w, h); gc.restore();
  g.dirty = true;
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
/** 작은 회색 쪽지(모형 · 출처 표시). */
export function note(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => uText(stage, s, x, y, {size: o.size || 24, weight: 500, color: o.color || PAL.muted, align: o.align || 'center', maxWidth: o.maxWidth || 960, ...so}));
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
export const TOP = {kicker: 295, rule: 321, title: 362, band: [258, 412]};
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
// 포스터(0초 = 썸네일): 흰 물음 두 줄, 그 아래 주제어가 가장 크게. 답은 쓰지 않는다.
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['바람 한 점 없는 숲에서', '버섯은 어떻게 포자를 날릴까?'], head: '버섯 포자', a: '버섯 포자', qy: 312, ay: 500, QS: 56, AS: 120};
// 2026-12-14 사용자 승인("응 고쳐"): 줄어든 머리글은 물음을 다시 쓰지 않고 주제어만 쓴다. 큰 주제어가 그대로 머리글 자리로
// 줄어 올라가 흰 머리글로 바뀌고(같은 낱말이 한 번만 보인다), 훅 장면이 끝날 때까지 머문다. hold = 머리글의 남은 밝기.
export function posterTitle(stage, q, hold = 1) {
  const c = stage.ctx, yTop = POSTER.qy - 60, yBot = POSTER.ay + POSTER.AS * 0.55 + 40;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.74));
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), e = smooth(q), aHead = smooth((q - 0.7) / 0.3) * hold;
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aHead > 0.01) { unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1); withAlpha(c, aHead, () => stage.text(POSTER.head, 540, TOP.title, {role: 'display', weight: 700, size: 50, color: PAL.ink, align: 'center', maxWidth: 980, ...so})); }
  const sa = lerp(POSTER.AS, 50, e), aA = 1 - smooth((q - 0.7) / 0.3);
  if (aA > 0.01) withAlpha(c, aA, () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title, e), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28 * (1 - e) + 6, tracking: -0.02 * sa}));
}

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄 + 끝 한 줄(머리글 자리, y 280 아래)
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['갓의 물이 증발하며 공기를 식히고', '그 흐름에 포자를 실어 보낸다'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 262) {
  if (a <= 0.01) return;
  const c = stage.ctx, h = 250;
  unlitRect(stage, 0, y0, W, h, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + h, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 66 + i * 76, {role: 'display', weight: 700, size: 56, color: i >= 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 212, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
  });
}
