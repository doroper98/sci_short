// 95 쌍둥이자리 유성우 — 장면 모음(PLAN.md 1·6절). 88번 episodes/electric-current/scenes.mjs 를 본떴다(FIT 변환은 없다 — 화면 좌표 그대로).
// 작업자 A 의 장면(scenes_a.mjs: hook·name·radiant·year), B 의 장면(scenes_b.mjs: history·essence·path·cross·close),
// C 의 장면(scenes_c.mjs: entry·parent·sparse)을 모으고, 포스터·머리글·자막 띠·진행 막대·맺음은 overlays 가 한 번만 그린다.
// Look grammar (2026-11-10): 움직이는 것은 모두 인과 사슬의 한 고리, 같은 시계(plan.mjs·model.mjs), 빛나는 것은 별똥별·별·태양·지구 위의 불빛뿐,
//   난색 = 빛을 내는 것(별똥별, 달궈진 알갱이, 태양, 주제어), 한색 = 지구와 지구의 길, 공기. 먼지·지구·파에톤·궤도 선·계기·글자는 무광.
// Film look (2026-11-22): 숯색 바탕 + 고정 종이 질감 + lit() 둘레의 은은한 번짐 — render.mjs 가 filmBackground·filmLook 을 부른다.
// 글자는 모두 y 280~1240 안(2026-12-08), 자막은 pipeline 이 baseline 1380 에 그린다.
import {W, captionBand, topBand, unlitRect, headList, posterTitle, MORPH, closing, progressBar, fadeIn, fadeOut, smooth, easeInOut} from './kit.mjs';
import {scenesA, titlesA} from './scenes_a.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45}};   // 밝은 곳 = 복사점(화면 (540, 860)) 둘레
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
const IDS = ['hook', 'name', 'history', 'essence', 'path', 'cross', 'entry', 'radiant', 'year', 'parent', 'sparse', 'close'];
const ALL = {...B.S, ...Cc.S, ...scenesA};
export const scenes = Object.fromEntries(IDS.map(id => [id, ALL[id] || blank]));

let TT = null, TT_TL = null;
function titleList(id, tl) {
  if (TT_TL !== tl) {
    const get = (f, n) => { try { return f ? f(tl) || {} : {}; } catch (e) { console.warn(`[scenes] ${n} 오류:`, e.message); return {}; } };
    TT = {...get(B.T, 'titlesB'), ...get(Cc.T, 'titlesC'), ...titlesA(tl)}; TT_TL = tl;
  }
  return TT[id] || [];
}

export const CLOSING_Y = 232;   // 맺음 글: 결론 두 줄 y 308·384, 끝 한 줄 y 464(close 장면의 그림은 y 540 아래)
export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, tl = ctx.tl, MO = MORPH(tl), last = tl.sentences[tl.sentences.length - 1];
  // 포스터(0초 = 썸네일): 물음 두 줄 + 주제어. 첫 문장이 끝나면 머리글 자리로 줄어든다. 0~2초에 화면을 가리는 것을 더하지 않는다(첫 순간 점검).
  if (id === 'hook' && t < MO[1]) {
    captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1);
    posterTitle(stage, easeInOut((t - MO[0]) / (MO[1] - MO[0])));
    return;
  }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'close') {
    const a = fadeIn(t, last.start - 0.1, 0.5);
    if (a < 1) { const L = titleList('close', tl); if (L.length) headList(stage, t, L, 1 - a); }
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
