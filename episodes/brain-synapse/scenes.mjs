// 79 뇌의 용량과 시냅스 — 장면 모음. 3D 장면(scenes3d.mjs: hook·release·receive·strength·close)과 2D 장면(scenes2d.mjs: origin·count·capacity)을 모으고,
// 머리글·포스터·자막 띠·진행 막대·맺음은 overlays 가 한 번만 그린다(관용구는 episodes/heartbeat-ecg/scenes.mjs → kit.mjs).
// Look grammar (2026-11-10): 움직이는 것은 모두 전달 사슬의 한 고리, 같은 시계(plan.mjs), 빛나는 것은 신호뿐, 난색 = 보내는 쪽·신호, 한색 = 받는 쪽·전기를 띤 입자.
// Film look (2026-11-22): 숯색 바탕 + 고정 종이 질감 + lit() 둘레의 은은한 번짐 — render.mjs 가 filmBackground·filmLook 을 부른다. 밝은 곳은 무대(시냅스) 자리.
import {
  PAL, W, captionBand, topBand, unlitRect, headList, posterTitle, MORPH, closing, progressBar, so,
  fadeIn, fadeOut, smooth, easeInOut, withAlpha,
} from './kit.mjs';
import {scenes3d, titles3d} from './scenes3d.mjs';
import {close3d} from './syn.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45}};
export const events = [];
export const captionLayout = {};
export const close = close3d;

// 2D 장면(다른 작업자) — 아직 없거나 읽지 못하면 film 바탕만 두고 넘어간다.
let S2 = {}, T2 = null;
try {
  const m = await import('./scenes2d.mjs');
  S2 = m.scenes2d || m.scenes || {origin: m.origin, count: m.count, capacity: m.capacity};
  T2 = m.titles2d || null;
} catch (e) {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn('[scenes] scenes2d.mjs 를 읽지 못했습니다 — 2D 장면은 바탕만 그립니다:', e.message);
}
const blank = () => {};
export const scenes = {
  ...scenes3d,
  origin: S2.origin || blank,
  count: S2.count || blank,
  capacity: S2.capacity || blank,
};

let TT = null, TT_TL = null;
function titleList(id, tl) {
  if (TT_TL !== tl) {
    let t2 = {};
    try { t2 = T2 ? T2(tl) || {} : {}; } catch (e) { console.warn('[scenes] titles2d 오류:', e.message); }
    TT = {...(Array.isArray(t2) ? {origin: t2, count: t2, capacity: t2} : t2), ...titles3d(tl)}; TT_TL = tl;
  }
  return TT[id] || [];
}

function hookKicker(stage, t, ctx, MO) {   // 포스터가 떠 있는 동안 키커는 맨 위 작은 줄(0초 프레임에는 없음 — 썸네일)
  const L = titleList('hook', ctx.tl), s = L[0]?.[1];
  if (!s) return;
  const a = fadeIn(t, 0.35, 0.4) * (1 - smooth((t - MO[0]) / 0.3));
  if (a <= 0.01) return;
  unlitRect(stage, 0, 66, W, 44, 1);
  withAlpha(stage.ctx, a, () => stage.text(s, 540, 96, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', ...so}));
}

export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, tl = ctx.tl, MO = MORPH(tl), last = tl.sentences[tl.sentences.length - 1];
  if (id === 'hook' && t < MO[1]) {
    captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1);
    posterTitle(stage, easeInOut((t - MO[0]) / (MO[1] - MO[0])));
    hookKicker(stage, t, ctx, MO);
    return;
  }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'close') {
    const a = fadeIn(t, last.start - 0.1, 0.5);
    if (a < 1) { const L = titleList('close', tl); if (L.length) headList(stage, t, L, 1 - a); }
    closing(stage, a, fadeIn(t, last.start + 0.7, 0.5));
    progressBar(stage, t, tl.duration);
    return;
  }
  const L = titleList(id, tl);
  if (L.length) {
    const a = (id === 'hook' ? 1 : smooth(ctx.scene.p / 0.04)) * fadeOut(t, ctx.scene.end - 0.3, 0.28);
    headList(stage, t, L, id === 'hook' ? fadeIn(t, MO[1] - 0.3, 0.3) * a : a);
  }
  progressBar(stage, t, tl.duration);
}
