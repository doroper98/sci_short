// 88 전류 — 장면 모음(PLAN.md 1·5절). 81번 episodes/axial-precession/scenes.mjs 를 본떴다.
// 작업자 A 의 장면(scenes_a.mjs: hook·origin·push·race·close), B 의 장면(scenes_b.mjs: sea·loop), C 의 장면(scenes_c.mjs: ac·transformer)을 모으고,
// 머리글·포스터·자막 띠·진행 막대·맺음은 overlays 가 한 번만 그린다.
// Look grammar (2026-11-10): 움직이는 것은 모두 인과 사슬의 한 고리, 같은 시계(plan.mjs), 빛나는 것은 힘·필라멘트·달궈진 원자·자기장·에너지 흐름뿐,
//   난색 = 힘·에너지·빛, 한색 = 전자와 그 계기, 무채색 = 통념(틀린 그림).
// Film look (2026-11-22): 숯색 바탕 + 고정 종이 질감 + lit() 둘레의 은은한 번짐 — render.mjs 가 filmBackground·filmLook 을 부른다. 밝은 곳은 회로 고리 자리.
// 단순화(화면 밖, brief.md): 모형 = 지름 2 mm 구리선·직류 1 A, 신호 2.0e8 m/s, 시간 배율은 화면의 칩이 늘 말한다(PLAN 3절).
import {PAL, W, captionBand, topBand, unlitRect, headList, posterTitle, MORPH, closing, progressBar, so, fadeIn, fadeOut, smooth, easeInOut, withAlpha} from './kit.mjs';
import {scenesA, titlesA} from './scenes_a.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.44, cy: 0.45}};
export const events = [];
export const captionLayout = {};

// 작업자 B·C 의 장면 — 아직 없거나 읽지 못하면 film 바탕만 두고 넘어간다.
async function load(file, key, tkey) {
  try { const m = await import(file); return {S: m[key] || {}, T: m[tkey] || null}; } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn(`[scenes] ${file} 를 읽지 못했습니다 — 그 장면은 바탕만 그립니다:`, e.message);
    return {S: {}, T: null};
  }
}
const B = await load('./scenes_b.mjs', 'scenesB', 'titlesB'), Cc = await load('./scenes_c.mjs', 'scenesC', 'titlesC');
const blank = () => {};
export const scenes = {...scenesA, sea: B.S.sea || blank, loop: B.S.loop || blank, ac: Cc.S.ac || blank, transformer: Cc.S.transformer || blank};

let TT = null, TT_TL = null;
function titleList(id, tl) {
  if (TT_TL !== tl) {
    const get = (f, n) => { try { return f ? f(tl) || {} : {}; } catch (e) { console.warn(`[scenes] ${n} 오류:`, e.message); return {}; } };
    TT = {...get(B.T, 'titlesB'), ...get(Cc.T, 'titlesC'), ...titlesA(tl)}; TT_TL = tl;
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

export const CLOSING_Y = 150;   // 맺음 글은 y 150~440 — 고리(y 533~)와 겹치지 않는다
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
    if (a < 1) { const L = titleList('transformer', tl); if (L.length) headList(stage, t, L, 1 - a); }
    closing(stage, a, fadeIn(t, last.start + 0.7, 0.5), CLOSING_Y);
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
