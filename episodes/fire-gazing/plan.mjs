// 불멍 — 하나의 시계. 말의 시각(타임라인) → 장면 사건 · 불 영상의 프레임 · 소리.
// 불 영상은 모두 같은 유체 계산(초 단위 '불 시각')에서 온다. 화면의 불과 소리의 타닥은 같은 사건표(firesim/scene/evx.json)를 쓴다.
let cache = null;
export function plan(tl) {
  if (cache?.tl === tl) return cache.v;
  const s = id => tl.sentence(id), sc = id => tl.scene(id), w = (id, x, o = 0) => { try { return tl.wordStart(id, x) + o; } catch { return s(id).start + o; } };
  const hook = {cutIn: 1.0, cutOut: s('s01').end + 0.12, morph: [s('s02').end - 0.35, s('s02').end + 0.75]};
  // 불 창(window): 영상 시각 a~b 에 clip 의 불을 보인다. sim = 영상 시각 a 의 불 시각
  const win = [];
  const add = (id, clip, a, b, sim, o = {}) => { win.push({id, clip, a, b, sim, near: 0, level: 1, ...o}); };
  add('hookA', 'hero', 0, hook.cutIn, 0);
  add('hookB', 'close', hook.cutIn, hook.cutOut, hook.cutIn, {near: 1});
  add('hookC', 'hero', hook.cutOut, sc('hook').end, hook.cutOut);
  const br = sc('brain'); add('brain', 'brain', br.start, br.end, 9.0, {level: 0.8});
  const so = sc('soft'); add('soft', 'close', so.start, so.end, 26.9, {near: 1, level: 0.85});
  const po = sc('pop'), burst = w('s10', '터뜨리는', 0.05), crack = s('s10').end + 0.30;
  add('popIn', 'close', po.start, po.start + 2.1, 27.6, {near: 1, level: 0.7});
  add('popOut', 'close', crack, po.end, 35.72, {near: 1, level: 1.15});
  const te = sc('test'); add('test', 'hero', te.start, te.end, 38.4, {level: 0.9, mute: [[s('s12').start - 0.25, s('s13').start - 0.15]]});
  const ag = sc('again'); add('again', 'hero', ag.start, ag.end, 40.5, {level: 0.28});
  const ni = sc('night'); add('night', 'night2', ni.start, ni.end, 9.0, {level: 0.7});
  const ch = sc('child'); add('child', 'hero', ch.start, ch.end, 47.0, {level: 0.28});
  const cl = sc('close'); add('close', 'close2', cl.start, cl.end, 47.2, {near: 1});
  // 맺음말과 그 뒤: 불꽃만 보인다(2026-12-31 사용자 "마지막에 불꽃만 보이는 그런 씬으로 해서 조금 길게 빼다")
  const en = sc('ending'); add('ending', 'hero', en.start, tl.duration, 10.9, {level: 1.15, swell: {a: s('s24').end + 0.1, b: s('s24').end + 1.5, bed: 8, pop: -2}});   // 말이 끝나면 바탕의 불 소리가 앞으로 나오고, 큰 터짐은 놀라지 않게 조금 줄인다
  const fl = sc('flame'), beds = [{a: fl.start, b: fl.end, sim: 14, level: 1.5}];   // 버너 불에는 '타닥'이 없다. 바탕의 '화르르'만
  const v = {
    hook, win, beds, crack, burst, extra: [{t: burst, sim: 36.62, level: 0.6}],   // 물관이 터지는 순간의 '타닥' 하나
    brain: {tone: [s('s03').start + 0.9, ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => s('s03').start + 0.9 + i * 1.02)], shrink: [w('s04', '작아졌', -0.3), w('s04', '작아졌', 1.3)], alpha: [s('s05').start + 0.2, s('s05').end + 0.2]},
    soft: {name: w('s06', '부드러운'), end: w('s06', '불꽃도')},
    flame: {hot: w('s07', '뜨거운'), up: w('s07', '위로'), cold: w('s08', '찬 공기'), ring: w('s08', '고리'), pinch: w('s08', '허리'), fast: s('s09').start - 0.35, count: w('s09', '일초')},
    pop: {zoom: [po.start + 0.5, po.start + 2.0], heat: w('s10', '갇힌'), steam: w('s10', '수증기'), swell: w('s10', '부풀다가'), burst},
    test: {screen: te.start + 0.5, cuff: w('s11', '앞뒤로'), mute: s('s12').start - 0.25, sound: s('s13').start - 0.15, n: w('s13', '육십명'), drop: w('s13', '수축기'), six: w('s13', '평균')},
    again: {base: w('s14', '시작할'), doubt: w('s14', '소리 덕분'), b98: s('s15').start, only: w('s15', '소리만'), both: w('s15', '불만 본'), draft: w('s15', '아직')},
    night: {who: s('s17').start, day: w('s17', '낮에는'), night: s('s18').start, story: w('s18', '여덟'), guess: s('s19').start},
    child: {hyp: w('s20', '어릴'), data: w('s20', '그런데'), rise: w('s20', '오히려', -0.4)},
    close: {text: s('s21').start + 0.2, last: s('s22').start},
    ending: {last: s('s24').end},
  };
  cache = {tl, v}; return v;
}
/** 영상 시각 t → 그 창의 불 시각 */
export const simAt = (q, t) => q.sim + (t - q.a);
/** 설명용 합성음(삐 소리만). 불 소리는 tools/fire_sound.py 가 win 과 같은 창으로 넣는다 */
export const sounds = v => v.brain.tone.map((t, i) => ({id: `beep${i}`, at: +t.toFixed(3), kind: 'tone', params: {freq: 620, dur: 0.16, wave: 'sine', attack: 0.008, release: 0.05, gain_db: -23}}));
