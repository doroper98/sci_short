// 95 쌍둥이자리 유성우 — 장면 공통 부품(2D). episodes/electric-current/kit.mjs(88번)에서 가져와 팔레트(별똥별·지구·먼지·돌덩이 색),
// 포스터·맺음 글, 여러 장면이 함께 쓰는 작은 그림(별·별똥별 자취·태양·지구·파에톤·먼지 점)을 바꿔 넣었다. 머리글·띠·글자 도구의 API 는 88번 그대로.
// 글자 자리의 빛 지도는 unlitRect 로 끄고, 띠는 투명해지는 그라디언트로 그린다. 글자는 모두 y 280 아래(2026-12-08 사용자: "…너무 위로 올라가있어").
// 이 파일은 제작 세션이 썼다(PLAN.md 2절). 작업자는 고치지 않는다 — 모자란 것이 있으면 자기 파일에 두고 보고한다.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, ensureGain, progressBar,
} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF7A22', warmHi: '#F5A066',          // 난색 = 에너지·빛(별똥별, 달궈진 알갱이, 태양, 주제어)
  cool: '#5BA8F0', coolHi: '#A9D2FA',          // 한색 = 지구와 지구의 길, 그 계기
  coolLo: '#3B6FA6',                            // 지구의 그늘 쪽
  dust: '#B9B2A6', dustLo: '#7D776E',          // 먼지 알갱이(무광 밝은 회색 점)
  rock: '#8C8780', rockLo: '#57534E',          // 파에톤(무광 돌덩이)
  ice: '#C9D6DC', iceLo: '#8FA1AA',            // 혜성의 얼음 핵(무광)
  orbit: '#6C6A66',                             // 다른 행성의 길(무채색 가는 선)
  air: '#31475A',                               // 공기 층(무광 한색 띠 — entry)
  ground: '#0C0C0E',                            // 땅의 그림자(무광)
  line: '#E9DFCF',                              // 자·눈금·별자리 선의 무광 선
  grey: '#6C6A66',
  star: '#FFF6E8',                              // 별(빛나는 것 — lit 안에서만)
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
  const m = stage.ctx.getTransform();   // 장면이 변환(확대·이동) 아래에서 그려도 빛 지도의 같은 자리를 끈다(lit() 과 같은 방식)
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
  g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.2, 'rgba(8,8,10,0.46)'); g.addColorStop(0.45, 'rgba(8,8,10,0.42)'); g.addColorStop(0.7, 'rgba(8,8,10,0.2)'); g.addColorStop(1, 'rgba(8,8,10,0.2)');   // 위쪽은 137 px 에 걸쳐 천천히 짙어진다 — 지평선 가까운 밝은 하늘 위에서 띠의 경계가 드러나지 않게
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
// 프로필 격자에서는 y 240 위가 잘린다. 그래서 글자는 모두 y 280 아래에서 시작한다(그 전: 키커 146, 제목 228). 무대는 처음부터 머리글 아래(y ≈ 430) ~ 자막 위(y 1240)에 짠다.
// ---------------------------------------------------------------------------------------------------
export const TOP = {kicker: 295, rule: 321, title: 362, band: [258, 412]};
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
// 포스터(0초 = 썸네일): 흰 물음 두 줄 위, 주제어(쌍둥이자리 유성우)가 가장 크게(물음 58 px · 주제어 110 px). 답은 쓰지 않는다.
// q = 0 포스터 → 1 머리글 자리로 줄어들며 사라짐(첫 문장이 끝날 무렵).
// 물음의 첫 줄부터 y 280 아래(첫 줄 글자 위 끝 ≈ 262 − 그림자 제외 실제 글자 위 끝 ≈ 266 → qy 를 고치려면 validate 의 위쪽 글자 행을 본다).
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['별똥별은 왜 해마다', '같은 날 쏟아질까?'], head: '별똥별은 왜 해마다 같은 날 쏟아질까?', a: '쌍둥이자리 유성우', qy: 309, ay: 500, QS: 58, AS: 110};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 70, yBot = POSTER.ay + POSTER.AS * 0.45 + 24;
  if (q < 1) unlitRect(stage, 0, yTop, W, yBot - yTop, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.5));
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
export const CLOSING = ['해마다 같은 날의 별똥별은', '먼지의 길을 가로지를 때 켜지는 빛'];   // s24 와 같은 말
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
// 시간 칩
// ---------------------------------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------------------------------
// 여러 장면이 함께 쓰는 작은 그림 — 별·별똥별·태양·지구·파에톤·먼지의 생김새는 모든 장면에서 같아야 한다.
// 빛나는 것(별·별똥별·태양)은 lit(stage, c => …) 안에서 c 로 부른다. 나머지는 무광(lit 밖).
// ---------------------------------------------------------------------------------------------------
/** 별 하나(빛나는 것): mag 등급 → 반지름. lit 안에서 부른다. lm = 보이는 한계 등급(그보다 어두우면 그리지 않음). */
export function starDot(c, x, y, mag, a = 1, lm = 6.5) {
  if (mag > lm || a <= 0.01) return;
  const r = clamp(4.6 - 0.72 * mag, 0.9, 6.5), k = clamp(a) * clamp(0.35 + 0.65 * (lm - mag) / 2.5);
  c.save(); c.globalAlpha *= k;
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = PAL.star; c.fill();
  c.restore();
}
/**
 * 별똥별의 자취(빛나는 것): (x0, y0) → (x1, y1). 머리(x1 쪽)가 밝고 꼬리로 갈수록 가늘고 흐리다. lit 안에서 부른다.
 * w = 머리 쪽 색 띠의 굵기(px), a = 세기 0..1. 밝은 심(굵기의 0.4)은 머리 쪽 70%에만.
 */
export function meteorTrail(c, x0, y0, x1, y1, w = 6, a = 1, col = PAL.warm) {
  if (a <= 0.01) return;
  const n = 6, dx = x1 - x0, dy = y1 - y0;
  c.save(); c.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const q0 = k / n, q1 = (k + 1) / n, f = (k + 1) / n;
    c.globalAlpha = clamp(a) * (0.25 + 0.75 * f); c.strokeStyle = col; c.lineWidth = Math.max(1.2, w * (0.3 + 0.7 * f));
    c.beginPath(); c.moveTo(x0 + dx * q0, y0 + dy * q0); c.lineTo(x0 + dx * q1, y0 + dy * q1); c.stroke();
  }
  c.globalAlpha = clamp(a); c.strokeStyle = CORE(col); c.lineWidth = Math.max(1, w * 0.4);
  c.beginPath(); c.moveTo(x0 + dx * 0.3, y0 + dy * 0.3); c.lineTo(x1, y1); c.stroke();
  c.restore();
}
/** 태양(빛나는 것): 밝은 심 + 색. lit 안에서 부른다. */
export function sunDisc(c, x, y, r = 22, a = 1) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = PAL.warm; c.fill();
  c.beginPath(); c.arc(x, y, r * 0.62, 0, 6.2832); c.fillStyle = CORE(PAL.warm); c.fill();
  c.restore();
}
/** 무광 구(두 톤): 지구·파에톤·혜성 핵. 빛은 (lx, ly) 방향(단위 벡터, 화면 좌표)에서 온다. */
export function matteBall(c, x, y, r, hi, lo, a = 1, lx = -0.5, ly = -0.6) {
  if (a <= 0.01 || r <= 0) return;
  c.save(); c.globalAlpha *= clamp(a);
  c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = lo; c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.clip();
  c.beginPath(); c.arc(x + lx * r * 0.42, y + ly * r * 0.42, r * 0.92, 0, 6.2832); c.fillStyle = hi; c.fill();
  c.restore(); c.restore();
}
export const earthBall = (c, x, y, r = 12, a = 1, lx, ly) => matteBall(c, x, y, r, PAL.cool, PAL.coolLo, a, lx, ly);
/** 파에톤: 모난 무광 돌덩이(두 톤). r = 대략 반지름(px), rot = 회전(rad). */
export function rockBody(c, x, y, r = 10, a = 1, rot = 0.4) {
  if (a <= 0.01 || r <= 0) return;
  const K = [1.0, 0.82, 0.95, 0.74, 0.98, 0.8, 0.9, 0.7], pts = K.map((k, i) => { const t = rot + i * 6.2832 / K.length; return [x + Math.cos(t) * r * k, y + Math.sin(t) * r * k]; });
  const path = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  c.save(); c.globalAlpha *= clamp(a);
  path(); c.fillStyle = PAL.rockLo; c.fill();
  c.save(); path(); c.clip(); c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.85, 0, 6.2832); c.fillStyle = PAL.rock; c.fill(); c.restore();
  c.restore();
}
/** 먼지 알갱이 한 점(무광). */
export function dustDot(c, x, y, r = 1.8, a = 1) {
  if (a <= 0.01) return;
  c.save(); c.globalAlpha *= clamp(a); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = PAL.dust; c.fill(); c.restore();
}

export {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, progressBar};
