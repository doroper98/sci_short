// 88 전류 — 장면 공통 부품(2D). episodes/axial-precession/kit.mjs 에서 가져와 팔레트(전선·원자·금속 색), 포스터·맺음 글,
// 두 작업자가 함께 쓰는 작은 그림(전자 점·원자 구·추적 고리·시간 칩)을 더했다. 머리글·띠·글자 도구의 API 는 81번 그대로.
// 글자 자리의 빛 지도는 unlitRect 로 끄고, 띠는 투명해지는 그라디언트로 그린다.
// circuit.mjs·micro.mjs·scenes_a.mjs·scenes_b.mjs 가 함께 쓴다 — 색·머리글·포스터·끝 한 줄·전자의 생김새가 한곳에서 나오게.
// 이 파일은 제작 세션이 썼다(PLAN.md 2절). 작업자는 고치지 않는다 — 모자란 것이 있으면 자기 파일에 두고 보고한다.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, ensureGain, progressBar,
} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF7A22', warmHi: '#F5A066',          // 난색 = 힘·에너지·빛(전자를 미는 힘, 달궈진 필라멘트, 자기장, 주제어)
  cool: '#5BA8F0', coolHi: '#A9D2FA',          // 한색 = 전자(운반체)와 그 계기 · 잔상
  coolLo: '#3B6FA6',                            // 전자 점의 그늘 쪽
  wire: '#5E5148', wireHi: '#7A6A5E', wireLo: '#3B322C',   // 구리 전선(채도 낮춘 무광 띠: 위쪽 밝고 아래쪽 어둡다)
  atom: '#94796A', atomLo: '#5F4D42',          // 구리 원자(무광 구)
  metal: '#74767C', metalHi: '#9A9CA2', metalLo: '#46484D',   // 전지·스위치·철심·자전거(무채색 금속)
  glass: '#C9D3DA',                             // 전구 유리의 윤곽
  line: '#E9DFCF',                              // 자·눈금의 무광 선
  grey: '#6C6A66',                              // 통념(틀린 그림) · 도식의 무채색
};
export const CORE = c => mix(c, '#FFFFFF', 0.5);                 // 빛나는 것의 밝은 심
export const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};  // 그림 위 글자의 그림자
export const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
export const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
export const win = (t, t0, t1, d = 0.4) => fadeIn(t, t0, d) * fadeOut(t, t1, d);   // t0 에 나타나 t1 에 사라짐

/** 글자·계기 자리의 빛 지도를 끈다(흰 글자가 HDR 판에서 번쩍이지 않게). lit() 뒤에 부른다. */
export function unlitRect(stage, x, y, w, h, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty) return;
  const m = stage.ctx.getTransform();   // 장면은 FIT 변환 아래에서 그린다 — 빛 지도도 같은 자리를 꺼야 한다(lit() 과 같은 방식)
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
}
/** stage.text + 그 자리의 빛 지도 끄기. */
export function uText(stage, s, x, y, o = {}) {
  const size = o.size || 28, w = stage.measure(s, o) + 20, al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x - 10;
  if ((o.alpha ?? 1) > 0) unlitRect(stage, x0, y - size * 0.8, w, size * 1.4, 1);
  return stage.text(s, x, y, o);
}
export const label = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so, ...o});
export const note = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so, ...o});

/** 이름표 + 지시선: 대상 (ax, ay) 에서 글자 자리 (lx, ly) 로. 점은 대상 쪽. a = 투명도. */
export function tag(stage, s, ax, ay, lx, ly, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, col = o.color || PAL.ink, al = o.align || (lx >= ax ? 'left' : 'right'), size = o.size || 30;
  const tx = al === 'left' ? lx + 10 : al === 'right' ? lx - 10 : lx;
  withAlpha(c, a, () => {
    line(c, [[ax, ay], [lx, ly]], rgba(col, 0.75), 2);
    circle(c, ax, ay, 4.5, col);
    uText(stage, s, tx, ly, {size, weight: 700, color: col, align: al, ...so});
    if (o.sub) uText(stage, o.sub, tx, ly + size * 1.15, {size: Math.max(24, size - 5), weight: 500, color: PAL.muted, align: al, ...so});
  });
}

/** 세계의 자: 폭 w px 의 가로 자와 그 아래 글. (x, y) = 왼쪽 끝. */
export function scaleBar(stage, x, y, w, text, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, col = o.color || PAL.ink;
  withAlpha(c, a, () => {
    line(c, [[x, y - 8], [x, y], [x + w, y], [x + w, y - 8]], col, 3);
    uText(stage, text, x + w / 2, y + 26, {size: o.size || 28, weight: 700, color: col, align: 'center', ...so});
  });
}

/** 큰 숫자 하나(장면의 '큰 숫자'). */
export function bigNumber(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    uText(stage, s, x, y, {role: 'display', weight: 700, size: o.size || 76, color: o.color || PAL.warmHi, align: o.align || 'center', ...so});
    if (o.sub) uText(stage, o.sub, x, y + (o.size || 76) * 0.78, {size: 30, weight: 500, color: PAL.muted, align: o.align || 'center', ...so});
  });
}

// ---------------------------------------------------------------------------------------------------
// 띠(투명해지는 그라디언트 — 바탕에 밝기 기울기가 있어 단색 사각형은 경계가 드러난다)
// ---------------------------------------------------------------------------------------------------
export function captionBand(c) {
  const g = c.createLinearGradient(0, 1236, 0, 1920);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.5)'); g.addColorStop(0.4, 'rgba(8,8,10,0.42)'); g.addColorStop(0.65, 'rgba(8,8,10,0.2)'); g.addColorStop(1, 'rgba(8,8,10,0.2)');
  c.fillStyle = g; c.fillRect(0, 1236, W, 684);
}
export function topBand(c) {   // 머리글(y 282~390) 뒤의 옅은 띠 — 위쪽 280 px 은 비워 둔다(2026-12-08)
  const y0 = TOP.band[0], y1 = TOP.band[1], g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.22, 'rgba(8,8,10,0.42)'); g.addColorStop(0.8, 'rgba(8,8,10,0.42)'); g.addColorStop(1, 'rgba(8,8,10,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}
/** 가운데가 진한 가로 띠(포스터·결론 글 뒤). */
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 295) + 제목(y 362). L = [[시각, 키커, 제목], …] 을 시각에 따라 바꿔 보인다.
// 2026-12-08 사용자(인스타에 올라간 80 별자리를 보고): "…너무 위로 올라가있어" — 인스타 릴스의 위 버튼 줄(y ≈ 250 까지)·피드의 계정 줄과 겹치고
// 프로필 격자에서는 y 240 위가 잘린다. 그래서 글자는 모두 y 280 아래에서 시작한다(그 전: 키커 146, 제목 228). 무대는 FIT 로 줄여 머리글 아래에 둔다.
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 295, rule: 321, title: 362, band: [258, 412]};
/** 장면 좌표 → 화면: x' = dx + s·x, y' = dy + s·y. 옛 무대(칩 윗변 294 … 아래 화살표 1226)를 머리글 아래 ~ 자막 위(411 … 1240)에 맞춘다. */
export const FIT = {s: 0.89, dx: 59.4, dy: 149};
export const fitY = y => FIT.dy + FIT.s * y, fitX = x => FIT.dx + FIT.s * x;
export function fitScene(fn) {
  return (stage, t, p, ctx) => {
    const c = stage.ctx; c.save(); c.translate(FIT.dx, FIT.dy); c.scale(FIT.s, FIT.s);
    try { return fn(stage, t, p, ctx); } finally { c.restore(); }
  };
}
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, TOP.band[0], W, TOP.band[1] - TOP.band[0], 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, TOP.kicker, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, TOP.rule], [575, TOP.rule]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, TOP.title, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
export function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}

// ---------------------------------------------------------------------------------------------------
// 포스터(0초 = 썸네일): 흰 물음 두 줄 위, 주제어(전류)가 가장 크게. 답은 쓰지 않는다.
// q = 0 포스터 → 1 머리글 자리로 줄어들며 사라짐(첫 문장이 끝날 무렵).
// 2026-12-08: 물음의 첫 줄부터 y 280 아래(그 전 qy 172 · ay 400 · 64/190 px). 고리 윗변(FIT 뒤 y ≈ 623)까지가 자리라 글자를 조금 줄였다.
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['전자는 한 시간에 8 cm,', '불은 왜 바로 켜질까?'], head: '전자는 느린데 불은 왜 바로 켜질까?', a: '전류', qy: 309, ay: 514, QS: 58, AS: 160};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 70, yBot = POSTER.ay + POSTER.AS * 0.45 + 24;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.6));
  // 두 줄은 줄 간격을 그대로 둔 채 사라지고(q 0.05~0.45), 한 줄로 이은 물음이 머리글 자리(TOP.title, 52 px)에 나타난다(q 0.40~0.70).
  // 두 줄을 한 줄로 '접으면' 접히는 동안 글자가 겹쳐 보인다(62번에서 그랬다) — 겹치지 않게 서로 넘긴다. 뒤는 장면 모음의 머리글이 같은 글·같은 자리로 이어받는다.
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = smooth((q - 0.4) / 0.3);
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne, () => stage.text(POSTER.head || POSTER.q.join(' '), 540, TOP.title, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 60, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, TOP.title + 40, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}
/** 포스터가 머리글로 줄어드는 구간 [시작, 끝] — 첫 문장이 끝난 직후. */
export const MORPH = tl => [tl.sentence('s01').end + 0.1, tl.sentence('s01').end + 0.9];

// ---------------------------------------------------------------------------------------------------
// 맺음: 결론 두 줄(둘째 줄 강조색) + 끝 한 줄. a = 나타나는 정도, aLine = 끝 한 줄의 정도.
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['전자는 천천히 흐르고', '미는 힘은 빛에 가깝게 퍼진다'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 232) {
  if (a <= 0.01) return;
  const c = stage.ctx, h = 290;
  unlitRect(stage, 0, y0, W, h, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + h, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 76 + i * 76, {role: 'display', weight: 700, size: 58, color: i >= 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 232, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
  });
}

// ---------------------------------------------------------------------------------------------------
// 계기 틀: 둥근 판 + 이름. 안쪽 그림은 부르는 쪽이 그린다. 돌려주는 값 = 안쪽 그릴 자리.
// ---------------------------------------------------------------------------------------------------
export function panel(stage, x, y, w, h, title = '', a = 1) {
  const c = stage.ctx;
  unlitRect(stage, x, y, w, h, a);
  withAlpha(c, a, () => {
    rect(c, x, y, w, h, 16, rgba('#141416', 0.82), rgba(PAL.border, 0.9), 2);
    if (title) stage.text(title, x + 24, y + 34, {size: 26, weight: 700, color: PAL.muted});
  });
  return {x0: x + 24, y0: y + (title ? 58 : 20), x1: x + w - 24, y1: y + h - 20};
}

// ---------------------------------------------------------------------------------------------------
// 두 작업자가 함께 쓰는 작은 그림 — 전자·원자의 생김새와 추적 고리·시간 칩은 모든 장면에서 같아야 한다.
// 모두 무광이다(lit() 밖에서 부른다). 달궈진 원자의 빛은 부르는 쪽이 lit() 안에서 atomGlow 로 따로 그린다.
// ---------------------------------------------------------------------------------------------------
/** 전자 한 알: 한색 무광 점(그늘 쪽 + 밝은 쪽 두 톤). r = 반지름(px). 빛나지 않는다. */
export function electronDot(c, x, y, r = 5.5, a = 1, col = PAL.cool) {
  if (a <= 0.01 || r <= 0) return;
  const lo = col === PAL.cool ? PAL.coolLo : mix(col, '#000000', 0.35);
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = lo; c.fill();
  c.beginPath(); c.arc(x - r * 0.18, y - r * 0.2, r * 0.74, 0, 6.2832); c.fillStyle = col; c.fill();
  c.restore();
}
/** 추적 전자의 표식: 가는 밝은 고리(무광). 모든 장면에서 같은 전자 하나에만 쓴다. */
export function tracerRing(c, x, y, r = 13, a = 1) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = 'rgba(8,8,10,0.7)'; c.lineWidth = 6; c.stroke();
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.strokeStyle = PAL.coolHi; c.lineWidth = 3; c.stroke();
  c.restore();
}
/** 구리 원자: 무광 구(두 톤). heat 0..1 이면 몸통 색이 난색 쪽으로 간다(빛은 atomGlow 로 따로). */
export function atomBall(c, x, y, r, heat = 0, a = 1) {
  if (a <= 0.01 || r <= 0) return;
  const h = clamp(heat), hi = mix(PAL.atom, PAL.warm, 0.7 * h), lo = mix(PAL.atomLo, '#8A3A12', 0.7 * h);
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = lo; c.fill();
  c.beginPath(); c.arc(x - r * 0.16, y - r * 0.18, r * 0.8, 0, 6.2832); c.fillStyle = hi; c.fill();
  c.restore();
}
/** 달궈진 원자의 빛(밝은 심 + 색). lit(stage, c => atomGlow(c, …)) 안에서만 부른다. heat 0..1. */
export function atomGlow(c, x, y, r, heat) {
  const h = clamp(heat); if (h <= 0.02) return;
  c.save(); c.globalAlpha *= h;
  c.beginPath(); c.arc(x, y, r * 0.86, 0, 6.2832); c.fillStyle = PAL.warm; c.fill();
  c.beginPath(); c.arc(x, y, r * 0.46, 0, 6.2832); c.fillStyle = CORE(PAL.warm); c.fill();
  c.restore();
}
/** 시간 칩: 지금 화면의 시간 배율을 말하는 작은 알약 모양 판(무광). (x, y) = 가운데. 글자 26 px. */
export function chip(stage, text, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01 || !text) return;
  const c = stage.ctx, size = o.size || 26, w = stage.measure(text, {size, weight: 700}) + 44, h = size + 22;
  unlitRect(stage, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4, a);
  withAlpha(c, a, () => {
    rect(c, x - w / 2, y - h / 2, w, h, h / 2, rgba('#141416', 0.86), rgba(o.color || PAL.border, 0.95), 2);
    stage.text(text, x, y + 1, {size, weight: 700, color: o.ink || PAL.ink, align: 'center'});
  });
}

export {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, progressBar};
