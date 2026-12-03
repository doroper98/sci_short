// 79 뇌의 용량과 시냅스 — 장면 공통 부품(2D). PLAN.md 10절.
// 관용구는 episodes/heartbeat-ecg/scenes.mjs 와 같다: 글자 자리의 빛 지도는 unlitRect 로 끄고, 띠는 투명해지는 그라디언트로 그린다.
// scenes3d.mjs(3D 장면)와 scenes2d.mjs(2D 장면)가 함께 쓴다 — 색·머리글·포스터·끝 한 줄이 한곳에서 나오게.
import {
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, ensureGain, progressBar,
} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF7A22', warmHi: '#F5A066',          // 주제어·신호·보내는 쪽
  cool: '#5BA8F0', coolHi: '#A9D2FA',          // 받는 쪽·전기를 띤 입자
  pre: '#A8664C', preHi: '#D29A7C', preLo: '#6E4334',     // 2D 그림에서 보내는 세포의 무광 몸(3D 와 같은 색)
  post: '#56779A', postHi: '#8FAAC6', postLo: '#35506C',  // 받는 세포
  nt: '#FFB347', ion: '#8FD6FF', glow: '#FFC670',
  grey: '#6C6A66',                              // 옛 믿음(그물)·치운 것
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
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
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

/** 세계의 자: 길이 nm 를 px/nm 로 그린다. (x, y) = 왼쪽 끝. */
export function scaleBar(stage, x, y, nm, pxPerNm, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, w = nm * pxPerNm, col = o.color || PAL.ink;
  withAlpha(c, a, () => {
    line(c, [[x, y - 8], [x, y], [x + w, y], [x + w, y - 8]], col, 3);
    uText(stage, o.text || `${nm} nm`, x + w / 2, y + 26, {size: o.size || 28, weight: 700, color: col, align: 'center', ...so});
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
export function topBand(c) {
  const g = c.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, 'rgba(8,8,10,0.8)'); g.addColorStop(0.7, 'rgba(8,8,10,0.45)'); g.addColorStop(1, 'rgba(8,8,10,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 300);
}
/** 가운데가 진한 가로 띠(포스터·결론 글 뒤). */
export function midBand(c, y0, y1, k = 0.6) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.18, `rgba(9,9,11,${k})`); g.addColorStop(0.85, `rgba(9,9,11,${k})`); g.addColorStop(1, 'rgba(9,9,11,0)');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
}

// ---------------------------------------------------------------------------------------------------
// 머리글: 키커(y 146) + 제목(y 228). L = [[시각, 키커, 제목], …] 을 시각에 따라 바꿔 보인다.
// ---------------------------------------------------------------------------------------------------
export function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, 112, W, 160, 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, 146, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, 174], [575, 174]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, 228, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
export function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}

// ---------------------------------------------------------------------------------------------------
// 포스터(0초 = 썸네일): 흰 물음 두 줄 위, 주제어(시냅스)가 가장 크게. 답은 쓰지 않는다.
// q = 0 포스터 → 1 머리글 자리로 줄어들며 사라짐(첫 문장이 끝날 무렵).
// ---------------------------------------------------------------------------------------------------
export const POSTER = {q: ['뇌의 기억 용량은', '얼마나 될까?'], a: '시냅스', qy: 172, ay: 402, QS: 64, AS: 168};
export function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 90, yBot = POSTER.ay + POSTER.AS * 0.45 + 30;
  if (q < 1) unlitRect(stage, 0, 80, W, yBot - 80, 1);
  if (q < 1) withAlpha(c, 1 - q, () => midBand(c, yTop, yBot, 0.6));
  // 두 줄은 줄 간격을 그대로 둔 채 사라지고(q 0.05~0.45), 한 줄로 이은 물음이 머리글 자리(y 228, 52 px)에 나타난다(q 0.40~0.70).
  // 두 줄을 한 줄로 '접으면' 접히는 동안 글자가 겹쳐 보인다(62번에서 그랬다) — 겹치지 않게 서로 넘긴다. 뒤는 장면 모음의 머리글이 같은 글·같은 자리로 이어받는다.
  const sh = 'rgba(0,0,0,0.92)', aTwo = 1 - smooth((q - 0.05) / 0.4), aOne = smooth((q - 0.4) / 0.3);
  if (aTwo > 0.01) withAlpha(c, aTwo, () => POSTER.q.forEach((s, i) => stage.text(s, 540, POSTER.qy + i * POSTER.QS * 1.3 - 24 * q, {role: 'display', weight: 700, size: POSTER.QS, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22})));
  if (aOne > 0.01 && q < 1) withAlpha(c, aOne, () => stage.text(POSTER.q.join(' '), 540, 228, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
  const sa = lerp(POSTER.AS, 40, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, 300, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.02 * sa}));
}
/** 포스터가 머리글로 줄어드는 구간 [시작, 끝] — 첫 문장이 끝난 직후. */
export const MORPH = tl => [tl.sentence('s01').end + 0.1, tl.sentence('s01').end + 0.9];

// ---------------------------------------------------------------------------------------------------
// 맺음: 핵심 명제(두 줄) + 끝 한 줄. a = 나타나는 정도, aLine = 끝 한 줄의 정도.
// ---------------------------------------------------------------------------------------------------
export const CLOSING = ['뇌의 용량은 세포의 수가 아니라,', '시냅스의 수와 세기에 달려 있습니다'];
export const END_LINE = '다음 원리도 이어서 — 과학쑛츠';
export function closing(stage, a, aLine = a, y0 = 250) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  unlitRect(stage, 0, y0, W, 260, 1);
  withAlpha(c, a, () => {
    midBand(c, y0, y0 + 260, 0.8);
    CLOSING.forEach((s, i) => stage.text(s, 540, y0 + 66 + i * 62, {role: 'display', weight: 700, size: 44, color: i === 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
    stage.text(END_LINE, 540, y0 + 202, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: aLine});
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

export {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, progressBar};
