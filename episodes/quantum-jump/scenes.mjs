// 97 양자 도약 — 장면 모음(PLAN.md 1·5절). 95번 episodes/geminids/scenes.mjs 를 본떴다.
// 작업자 A 의 장면(scenes_a.mjs: hook·bohr·cloud·shapes), B 의 장면(scenes_b.mjs: absorb·emit·color·ending)을 모으고,
// 포스터·머리글·자막 띠·진행 막대·맺음은 overlays 가 한 번만 그린다.
// Look grammar (2026-11-10): 움직이는 것은 모두 인과 사슬의 한 고리, 같은 시계(plan.mjs·model.mjs), 빛나는 것은 빛의 파동·방전관의 빛·스펙트럼 선·원자의 불빛뿐,
//   난색 = 빛·에너지(주제어, 에너지 차이의 화살표, 큰 숫자), 한색 = 전자(알갱이·구름·사다리의 막대). 핵·궤도 선·사다리 판·유리관·전극·글자는 무광.
// Film look (2026-11-22): 숯색 바탕 + 고정 종이 질감 + lit() 둘레의 은은한 번짐 — render.mjs 가 filmBackground·filmLook 을 부른다.
// 글자는 모두 y 280~1240 안(2026-12-08), 자막은 pipeline 이 baseline 1380 에 그린다.
import {W, captionBand, topBand, unlitRect, headList, posterTitle, MORPH, closing, progressBar, fadeIn, fadeOut, smooth, easeInOut, withAlpha} from './kit.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.36, cy: 0.41}};   // 밝은 곳 = 원자(핵의 자리 (390, 790)) 둘레
export const events = [];
export const captionLayout = {};

// 작업자의 장면 — 아직 없거나 읽지 못하면 film 바탕만 두고 넘어간다.
async function load(file, key, tkey) {
  try { const m = await import(file); return {S: m[key] || {}, T: m[tkey] || null}; } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn(`[scenes] ${file} 를 읽지 못했습니다 — 그 장면은 바탕만 그립니다:`, e.message);
    return {S: {}, T: null};
  }
}
const A = await load('./scenes_a.mjs', 'scenesA', 'titlesA'), B = await load('./scenes_b.mjs', 'scenesB', 'titlesB');
const blank = () => {};
const IDS = ['hook', 'bohr', 'cloud', 'shapes', 'absorb', 'emit', 'color', 'ending'];
const ALL = {...A.S, ...B.S};
export const scenes = Object.fromEntries(IDS.map(id => [id, ALL[id] || blank]));

let TT = null, TT_TL = null;
function titleList(id, tl) {
  if (TT_TL !== tl) {
    const get = (f, n) => { try { return f ? f(tl) || {} : {}; } catch (e) { console.warn(`[scenes] ${n} 오류:`, e.message); return {}; } };
    TT = {...get(A.T, 'titlesA'), ...get(B.T, 'titlesB')}; TT_TL = tl;
  }
  return TT[id] || [];
}

export const CLOSING_Y = 232;   // 맺음 글: 결론 두 줄 y 308·384, 끝 한 줄 y 464(ending 장면의 그림은 y 540 아래)
export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, tl = ctx.tl, MO = MORPH(tl), last = tl.sentences[tl.sentences.length - 1];
  // 포스터(0초 = 썸네일): 물음 두 줄 + 주제어. 첫 문장이 끝나면 머리글 자리로 줄어든다. 관 속의 빛이 글 뒤를 지나는 동안(0.3~2.8초)만 글 뒤의 띠를 짙게 한다.
  if (id === 'hook' && t < MO[1]) {
    const q = easeInOut((t - MO[0]) / (MO[1] - MO[0]));
    captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1);
    if (q > 0.01) withAlpha(stage.ctx, q, () => topBand(stage.ctx));   // 머리글 띠가 포스터 끝에서 툭 나타나지 않게 함께 들어온다
    posterTitle(stage, q, 0.5 + 0.34 * smooth(t / 0.7) * (1 - smooth((t - 2.3) / 0.6)));
    return;
  }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'ending') {
    const a = fadeIn(t, last.start - 0.1, 0.5);
    closing(stage, a, fadeIn(t, last.start + 0.7, 0.5), CLOSING_Y);   // 머리글 없이 맺음 글로 — color 의 머리글은 그 장면 끝에 사라졌다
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
