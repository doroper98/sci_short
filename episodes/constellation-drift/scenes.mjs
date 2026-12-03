// 80 별자리는 수만 년 뒤 어떻게 변할까 — 장면 모음(PLAN.md 1·5절).
// 작업자 A 의 장면(scenes_a.mjs: hook·origin·axis·future·close)과 작업자 B 의 장면(scenes_b.mjs: depth·motion)을 모으고,
// 머리글·포스터·자막 띠·진행 막대·맺음은 overlays 가 한 번만 그린다(본보기 episodes/brain-synapse/scenes.mjs).
// Look grammar (2026-11-10): 움직이는 것은 모두 인과 사슬의 한 고리, 같은 시계(plan.mjs), 빛나는 것은 별과 자취의 머리뿐,
//   난색 = 주인공·함께 가는 무리·과거 쪽, 한색 = 견주는 것·잔상·미래 쪽.
// Film look (2026-11-22): 숯색 바탕 + 고정 종이 질감 + lit() 둘레의 은은한 번짐 — render.mjs 가 filmBackground·filmLook 을 부른다. 밝은 곳은 하늘 창 자리.
// 단순화(화면 밖, brief.md): 별은 직선 운동(±10만 년), 별 크기 = 밝기, 창의 바탕 밝기 = '지금에서 얼마나 먼 때인가'의 계기(실제 하늘 밝기 아님).
import {PAL, W, captionBand, topBand, unlitRect, headList, posterTitle, MORPH, closing, progressBar, so, fadeIn, fadeOut, smooth, easeInOut, withAlpha} from './kit.mjs';
import {scenesA, titlesA} from './scenes_a.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.36}};
export const events = [];
export const captionLayout = {};

// 작업자 B 의 장면 — 아직 없거나 읽지 못하면 film 바탕만 두고 넘어간다.
let SB = {}, TB = null;
try {
  const m = await import('./scenes_b.mjs');
  SB = m.scenesB || {};
  TB = m.titlesB || null;
} catch (e) {
  if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn('[scenes] scenes_b.mjs 를 읽지 못했습니다 — depth·motion 은 바탕만 그립니다:', e.message);
}
const blank = () => {};
export const scenes = {...scenesA, depth: SB.depth || blank, motion: SB.motion || blank};

let TT = null, TT_TL = null;
function titleList(id, tl) {
  if (TT_TL !== tl) {
    let tb = {};
    try { tb = TB ? TB(tl) || {} : {}; } catch (e) { console.warn('[scenes] titlesB 오류:', e.message); }
    TT = {...tb, ...titlesA(tl)}; TT_TL = tl;
  }
  return TT[id] || [];
}

function hookKicker(stage, t, ctx, MO) {   // 포스터가 떠 있는 동안 키커는 맨 위 작은 줄(0초 프레임에는 없음 — 썸네일)
  const s = titleList('hook', ctx.tl)[0]?.[1];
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
    if (a < 1) { const L = titleList('future', tl); if (L.length) headList(stage, t, L, 1 - a); }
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
