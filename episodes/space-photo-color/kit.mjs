// 98 우주 사진의 색 — 장면 공통 부품. 63 삼원색·83 핵폭탄의 kit.mjs(머리글·포스터·맺음·띠·글자 도구, 2026-12-08 위쪽 280 px 규칙)를
// 바탕으로 이 편의 무대(사진 판·흑백 판 묶음, 파장 자 계기, 픽셀 격자)를 더했다.
// 색의 역할: 난색 = 주제어·추적 고리·지금 보는 것, 한색 = 잔상·견주는 쪽. 사진 판 안의 색(합성 색, 배정된 파랑·초록·빨강)은
// 무대 위의 설명 대상이고 모두 model.mjs 의 계산값이다. 계기 막대·눈금·글자는 무채색 무광.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ensureGain, ring, arrow, poly,
} from '../../pipeline/render/index.mjs';
import * as Mdl from './model.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#0B0B0D',
  warm: '#FF7A22', warmHi: '#F5A066',
  cool: '#5BA8F0', coolHi: '#A9D2FA',
  line: '#E9DFCF', grey: '#6C6A66', bar: '#CFCAC2',
  chB: '#4F7BFF', chG: '#4FD07A', chR: '#FF5A4A',      // 배정 표시용(사진 판 안의 원색 채널과 같은 뜻)
};
export const CH = {B: PAL.chB, G: PAL.chG, R: PAL.chR};
export const CH_NAME = {B: '파랑', G: '초록', R: '빨강'};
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
// 포스터(0초 = 썸네일): 흰 물음 두 줄, 그 아래 주제어(우주 사진의 색)가 가장 크게. 답은 쓰지 않는다.
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['별 3억 개가 찍힌 우주 사진,', '눈으로 봐도 같은 색일까?'], head: '눈으로 봐도 같은 색일까?', a: '우주 사진의 색', qy: 312, ay: 500, QS: 56, AS: 122};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 60, yBot = POSTER.ay + POSTER.AS * 0.55 + 40;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.74));
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = smooth((q - 0.4) / 0.3);
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne, () => stage.text(POSTER.head, 540, TOP.title, {role: 'display', weight: 700, size: 50, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 60, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title + 40, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄 + 끝 한 줄(머리글 자리, y 280 아래)
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['색은 찍히지 않는다', '필터마다 규칙을 정해 입힌다'];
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

// ---------------------------------------------------------------------------------------------------
// 사진 판: model 이 계산한 캔버스(PW × PH)를 화면 사각형 r = {x, y, w, h} 에 그린다.
// 별빛 마스크는 빛 지도에만(lit 의 뜻: 별빛 · 밝은 가운데). 판 틀은 무광.
// ---------------------------------------------------------------------------------------------------
export const PL = {x: 160, y: 530, w: 760, h: 500};          // 기본 판 자리(무대) — 아래 계기와 겹치지 않는다
export const PLH = {x: 90, y: 598, w: 900, h: 592};         // 훅의 큰 판(포스터 글 아래)
export const MODEL_NOTE = '계산으로 다시 그린 그림(모형) · 별 수는 줄임';
export function frameRect(stage, r, a = 1, col = PAL.border) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => rect(stage.ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 4, null, rgba(col, 0.95), 2));
}
/** 그림 한 장. o: {alpha, src: [sx, sy, sw, sh](판 좌표의 잘라 낼 곳), gain: 별빛 마스크 세기(0 = 빛 아님), op} */
export function plateImage(stage, img, r, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, [sx, sy, sw, sh] = o.src || [0, 0, img.width, img.height];
  c.save(); c.globalAlpha *= clamp(a); if (o.op) c.globalCompositeOperation = o.op;
  c.drawImage(img, sx, sy, sw, sh, r.x, r.y, r.w, r.h);
  c.restore();
  if (o.gain) gainImage(stage, Mdl.STARMASK, r.x, r.y, r.w, r.h, a * o.gain, sx, sy, sw, sh);
}
/** 판 위의 점(u, v) → 화면 좌표. */
export const onPlate = (r, u, v, src = [0, 0, Mdl.PW, Mdl.PH]) => [r.x + (u * Mdl.PW - src[0]) / src[2] * r.w, r.y + (v * Mdl.PH - src[1]) / src[3] * r.h];
/** 흑백 판 묶음의 한 장: 회색(gray) → 배정 색(tint, k) 으로. 판 이름과 배정 색 띠. */
export function filterPlate(stage, n, r, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const k = clamp(o.tint ?? 0), c = stage.ctx;
  withAlpha(c, a, () => rect(c, r.x, r.y, r.w, r.h, 0, PAL.plate));
  if (k < 1) plateImage(stage, Mdl.GRAY[n], r, {alpha: a * (1 - k)});
  if (k > 0) plateImage(stage, Mdl.TINT[n], r, {alpha: a * k, op: 'lighter'});
  const col = k > 0.01 ? mix(PAL.border, CH[Mdl.ASSIGN[n]], k) : PAL.border;
  frameRect(stage, r, a, col);
  if (o.label !== false) {
    const ly = r.y + r.h + 22;
    withAlpha(c, a, () => uText(stage, n, r.x + r.w / 2, ly, {size: o.labelSize || 24, weight: 700, color: k > 0.5 ? mix(PAL.ink, CH[Mdl.ASSIGN[n]], 0.6) : PAL.ink, align: 'center', ...so}));
  }
}
/** 다섯 판을 한 판으로 더한다(가법, 파랑·빨강 두 장은 절반씩) — 끝에 계산한 합성 판으로 바꿔 그린다(q = 합성 판 비율). */
export function mergedPlates(stage, r, aMerge, aComposite, o = {}) {
  const c = stage.ctx;
  if (aMerge > 0.01) {
    withAlpha(c, aMerge, () => rect(c, r.x, r.y, r.w, r.h, 0, PAL.plate));
    for (const n of Mdl.USED) plateImage(stage, Mdl.TINT[n], r, {alpha: aMerge * (Mdl.ASSIGN[n] === 'G' ? 1 : 0.5), op: 'lighter'});
  }
  if (aComposite > 0.01) plateImage(stage, Mdl.COMPOSITE, r, {alpha: aComposite, gain: o.gain ?? 0.45});
  frameRect(stage, r, Math.max(aMerge, aComposite));
}
/** 판 묶음의 자리(격자): 위 셋, 아래 둘. 가운데 cy, 판 크기 s(가로). */
export function gridSlots(cx, cy, s, gap = 30) {
  const w = s, h = s * Mdl.PH / Mdl.PW, dx = w + gap, dy = h + gap + 34;
  return [
    {x: cx - dx - w / 2, y: cy - dy / 2 - h / 2, w, h}, {x: cx - w / 2, y: cy - dy / 2 - h / 2, w, h}, {x: cx + dx - w / 2, y: cy - dy / 2 - h / 2, w, h},
    {x: cx - dx / 2 - w / 2, y: cy + dy / 2 - h / 2, w, h}, {x: cx + dx / 2 - w / 2, y: cy + dy / 2 - h / 2, w, h},
  ];
}
export const lerpRect = (a, b, q) => ({x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), w: lerp(a.w, b.w, q), h: lerp(a.h, b.h, q)});

// ---------------------------------------------------------------------------------------------------
// 계기: 파장 자(0.4 ~ 2.4 μm, 모든 장면에서 같은 자 — phone 장면에서만 보이는 빛 쪽으로 늘린다)
// ---------------------------------------------------------------------------------------------------
export const G = {x0: 120, x1: 930, names: 1062, top: 1080, base: 1178, strip0: 1181, strip1: 1197, axis: 1200, ticks: 1224};
export const gx = (l, v = Mdl.RULER) => G.x0 + (l - v.l0) / (v.l1 - v.l0) * (G.x1 - G.x0);
const RAINBOW = Array.from({length: 61}, (_, i) => { const l = 0.40 + 0.30 * i / 60; return [l, Mdl.css(Mdl.spectralLin(l))]; });
/** 자와 눈금, 보이는 빛 띠. v = {l0, l1}. */
export function ruler(stage, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, v = o.view || Mdl.RULER;
  unlitRect(stage, G.x0 - 60, G.names - 22, G.x1 - G.x0 + 120, G.ticks + 18 - G.names + 22, a);
  withAlpha(c, a, () => {
    rect(c, G.x0 - 50, G.names - 24, G.x1 - G.x0 + 100, G.ticks + 18 - G.names + 24, 10, rgba('#0D0D0F', 0.6));
    // 보이는 빛(계산한 무지개 띠)
    c.save(); c.beginPath(); c.rect(G.x0, G.strip0 - 4, G.x1 - G.x0, G.strip1 - G.strip0 + 8); c.clip();
    for (let i = 0; i < RAINBOW.length - 1; i++) { const xa = gx(RAINBOW[i][0], v), xb = gx(RAINBOW[i + 1][0], v); c.fillStyle = RAINBOW[i][1]; c.fillRect(xa, G.strip0, xb - xa + 1, G.strip1 - G.strip0); }
    c.restore();
    line(c, [[G.x0, G.axis], [G.x1, G.axis]], PAL.ink, 2);
    const ticks = o.ticks || (v.l1 - v.l0 > 1 ? [0.5, 1, 1.5, 2] : [0.4, 0.5, 0.6, 0.7]);
    for (const l of ticks) {
      const x = gx(l, v); if (x < G.x0 - 1 || x > G.x1 + 1) continue;
      line(c, [[x, G.axis], [x, G.axis + 8]], PAL.ink, 2);
      stage.text(String(l), x, G.ticks, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    }
    stage.text('μm', G.x1 + 30, G.ticks, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    if (o.eyeLabel !== false) stage.text('눈에 보이는 빛', Math.min(gx(0.55, v), G.x1 - 100), G.strip0 - 16, {size: 24, weight: 700, color: PAL.ink, align: 'center', alpha: o.eyeLabelAlpha ?? 1, ...so});
  });
}
/** 필터 띠(자 위의 사각형). f = 필터 이름, o: {color, alpha, row(0 = 띠 자리), label} */
export function bandRect(stage, n, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, f = Mdl.FBY[n], v = o.view || Mdl.RULER, xa = gx(f.lo, v), xb = gx(f.hi, v);
  const y0 = o.y0 ?? (G.base - 16), h = o.h ?? 14;
  withAlpha(c, a, () => {
    rect(c, xa, y0, xb - xa, h, 3, rgba(o.color || PAL.bar, o.fill ?? 0.55), rgba(o.color || PAL.bar, 0.95), 1.5);
    if (o.label) stage.text(n, (xa + xb) / 2, o.labelY ?? G.names, {size: 24, weight: 700, color: o.labelColor || PAL.ink, align: 'center', ...so});
  });
}
/** 스펙트럼 곡선(상대): pts = [[λ, v]], v 를 peak 로 나눠 top..base 에 그린다. 무광(측정의 그림). */
export function spectrumCurve(stage, pts, peak, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, v = o.view || Mdl.RULER, top = o.top ?? G.top, base = o.base ?? G.base;
  const P = pts.filter(p => p[0] >= v.l0 && p[0] <= v.l1).map(([l, y]) => [gx(l, v), base - (base - top) * Math.min(1.05, y / peak)]);
  withAlpha(c, a, () => {
    if (o.fill) { c.save(); c.beginPath(); c.moveTo(P[0][0], base); P.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(P[P.length - 1][0], base); c.closePath(); c.fillStyle = o.fill; c.fill(); c.restore(); }
    line(c, P, o.color || PAL.line, o.width || 2.5, {dash: o.dash});
  });
  return P;
}
/** 별빛이 필터 띠 안에서 닿는 몫을 칠한다(그 판의 픽셀 값이 되는 넓이). */
export function bandArea(stage, pts, peak, n, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const f = Mdl.FBY[n], c = stage.ctx, v = o.view || Mdl.RULER, top = G.top, base = G.base;
  const P = pts.filter(p => p[0] >= f.lo && p[0] <= f.hi).map(([l, y]) => [gx(l, v), base - (base - top) * Math.min(1.05, y / peak)]);
  if (P.length < 2) return;
  withAlpha(c, a, () => { c.beginPath(); c.moveTo(P[0][0], base); P.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(P[P.length - 1][0], base); c.closePath(); c.fillStyle = rgba(o.color || PAL.warm, 0.35); c.fill(); });
}
/** 판 값 막대(무채색): 필터 띠 가운데 위에 선다. q = 0..1(늘인 값), h 최대 높이. */
export function valueBar(stage, n, q, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, f = Mdl.FBY[n], x = gx(f.c, o.view), w = o.w || 30, hh = (o.h || 84) * clamp(q), base = o.base ?? G.base - 20;
  withAlpha(c, a, () => {
    rect(c, x - w / 2, base - (o.h || 84), w, o.h || 84, 3, rgba('#0D0D0F', 0.5), rgba(PAL.border, 0.8), 1);
    if (hh > 0.5) rect(c, x - w / 2, base - hh, w, hh, 3, o.color || PAL.bar);
    if (o.ghost != null) line(c, [[x - w / 2 - 4, base - (o.h || 84) * clamp(o.ghost)], [x + w / 2 + 4, base - (o.h || 84) * clamp(o.ghost)]], PAL.cool, 3, {dash: [5, 4]});
  });
}

// ---------------------------------------------------------------------------------------------------
// 빛 알갱이(신호): 밝은 심 + 색. lit.
// ---------------------------------------------------------------------------------------------------
export function photon(stage, x, y, a = 1, r = 6, col = '#FFE3B8') {
  if (a <= 0.01) return;
  lit(stage, c => { c.save(); c.globalAlpha *= clamp(a); circle(c, x, y, r, col); circle(c, x, y, r * 0.5, mix(col, '#FFFFFF', 0.6)); c.restore(); }, {gain: 0.3});
}
/** 빛줄기(필터를 지나는 빛) — 가는 선, 밝은 심. lit. */
export function beam(stage, a, b, col, w = 6, al = 1) {
  if (al <= 0.01) return;
  lit(stage, c => { c.save(); c.globalAlpha *= clamp(al); line(c, [a, b], col, w); line(c, [a, b], mix(col, '#FFFFFF', 0.5), w * 0.4); c.restore(); }, {gain: 0.3});
}

export {rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, ring, arrow, poly};
