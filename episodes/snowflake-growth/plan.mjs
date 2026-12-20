// 111 눈송이 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 눈쏭이 · 결쩡 · 천팔백팔씹오년 · 영하 이도 · 많을쑤록).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// 그래서 sound.json 은 음성을 다시 합성해 문장 길이가 바뀌어도 맞는다(이 편은 음성 합성 전에 만들었다 — brief.md 검증 메모).
// journey: 공기층 넷의 가운데 y 와 떨어지는 결정의 처음·끝 y(화면 px). 결정은 jFall 동안 일정한 빠르기로 떨어지고,
// 층 i 의 가운데를 지나는 때(jLayer[i])에 그 층의 모양이 가장 빨리 자란다 — 소리 j_layer{i} 가 그때 난다.
export const LAYER_Y = [560, 720, 880, 1040], J_Y0 = 470, J_Y1 = 1120;
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저(실제보다 빠르게): 0초 다 자란 별 모양 눈송이(썸네일) → 0.1~0.95초 줄어 작은 얼음 알갱이로(카메라 다가감)
    //   → 1.0~4.6초 다시 판 → 가지 → 곁가지로 자라 처음 모습으로
    hShrink: [0.1, 0.95], hGrow: [1.0, 4.6],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Year: w('o2Year', 's02', '천팔백팔씹오년'), o2Name: w('o2Name', 's02', '윌슨'), o2Scope: w('o2Scope', 's02', '현미경에'),
    o2Cam: w('o2Cam', 's02', '사진기를'), o2Shot: w('o2Shot', 's02', '찍었습니다'), o2End: S('s02').end,
    o3: S('s03').start, o3Year: w('o3Year', 's03', '천구백삼십육년'), o3Name: w('o3Name', 's03', '나카야'), o3Hair: w('o3Hair', 's03', '토끼털'),
    o3Grow: w('o3Grow', 's03', '키워'), o3End: S('s03').end,
    o4: S('s04').start, o4Shape: w('o4Shape', 's04', '모양으로'), o4Read: w('o4Read', 's04', '읽을'), o4Letter: w('o4Letter', 's04', '편지라'), o4End: S('s04').end,
    // essence
    e5: S('s05').start, e5Hex: w('e5Hex', 's05', '육각형'), e5Vapor: w('e5Vapor', 's05', '수증기를'), e5Six: w('e5Six', 's05', '여섯'), e5End: S('s05').end,
    // seed
    s6: S('s06').start, s6Drop: w('s6Drop', 's06', '물빵울은'), s6Below: w('s6Below', 's06', '영하에서도'), s6Liquid: w('s6Liquid', 's06', '액체로'),
    s7: S('s07').start, s7Dust: w('s7Dust', 's07', '먼지'), s7Freeze: w('s7Freeze', 's07', '얼면서'), s7Grain: w('s7Grain', 's07', '첫'),
    s8: S('s08').start, s8Mol: w('s8Mol', 's08', '분자는'), s8Ring: w('s8Ring', 's08', '고리로'), s8Grow: w('s8Grow', 's08', '자라면서'), s8Hex: w('s8Hex', 's08', '작은 육각형'), s8End: S('s08').end,
    // grow
    g9: S('s09').start, g9Evap: w('g9Evap', 's09', '증발한'), g9Surface: w('g9Surface', 's09', '표면에'), g9Direct: w('g9Direct', 's09', '곧바로'),
    g10: S('s10').start, g10Big: w('g10Big', 's10', '커지고'), g10Shrink: w('g10Shrink', 's10', '줄어듭니다'), g10End: S('s10').end,
    // branch
    b11: S('s11').start, b11Vert: w('b11Vert', 's11', '꼭짓점은'), b11Out: w('b11Out', 's11', '튀어나와'), b11More: w('b11More', 's11', '더 많이'),
    b12: S('s12').start, b12Fast: w('b12Fast', 's12', '빨리'), b12Arm: w('b12Arm', 's12', '가지가'), b12Repeat: w('b12Repeat', 's12', '되풀이되어'), b12Side: w('b12Side', 's12', '곁가지가'),
    b13: S('s13').start, b13Six: w('b13Six', 's13', '여섯 개는'), b13Air: w('b13Air', 's13', '같은 공기를'), b13Alike: w('b13Alike', 's13', '닮은'), b13End: S('s13').end,
    // nakaya
    n14: S('s14').start, n14Temp: w('n14Temp', 's14', '온도에'), n14Diff: w('n14Diff', 's14', '달라집니다'), n14Go: w('n14Go', 's14', '이렇게', 0.4), nSweep: [tl.wordStart('s14', '이렇게') + 0.4, S('s14').end + 0.4],
    n15: S('s15').start, n15Two: w('n15Two', 's15', '영하 이도'), n15Plate: w('n15Plate', 's15', '얇은'), n15Six: w('n15Six', 's15', '영하 육도'), n15Col: w('n15Col', 's15', '기둥이'),
    n16: S('s16').start, n16Fif: w('n16Fif', 's16', '십오도'), n16Enough: w('n16Enough', 's16', '넉넉하면'), n16Star: w('n16Star', 's16', '별'),
    n17: S('s17').start, n17Few: w('n17Few', 's17', '적으면'), n17Many: w('n17Many', 's17', '많을쑤록'), n17End: S('s17').end,
    // journey
    j18: S('s18').start, j18Fall: w('j18Fall', 's18', '떨어지는'), j18Layer: w('j18Layer', 's18', '공기층을'), j18Each: w('j18Each', 's18', '그때마다'), jFall: [tl.wordStart('s18', '떨어지는') - 0.3, S('s19').start + 0.4],
    j19: S('s19').start, j19Path: w('j19Path', 's19', '길은'), j19Same: w('j19Same', 's19', '똑같은'), j19End: S('s19').end,
    // myth
    m20: S('s20').start, m20Rain: w('m20Rain', 's20', '얼어붙은'), m20But: w('m20But', 's20', '떨어지던'), m20Whole: w('m20Whole', 's20', '통째로'), m20Plain: w('m20Plain', 's20', '무니'),
    m21: S('s21').start, m21Many: w('m21Many', 's21', '여러 개가'), m21Stick: w('m21Stick', 's21', '엉겨'), m21Big: w('m21Big', 's21', '큼직한'), m21End: S('s21').end,
    // close
    z22: S('s22').start, z22Vert: w('z22Vert', 's22', '꼭짓점마다'), end: tl.duration,
  };
  p.jLayer = LAYER_Y.map(y => p.jFall[0] + (p.jFall[1] - p.jFall[0]) * (y - J_Y0) / (J_Y1 - J_Y0));
  p.refs = R;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). at 은 낱말 참조(R) 또는 0초 근처 절대값. */
export function sounds(p) {
  const ev = [], R = p.refs;
  const ref = (key, off = 0) => ({...R[key], offset: +((R[key].offset || 0) + off).toFixed(3)});
  const add = (id, at, kind, params, means) => ev.push({id, at: typeof at === 'number' ? +at.toFixed(3) : at, kind, params, means});
  const breeze = (id, at, dur, gain = -30) => add(id, at, 'env_noise', {points: [[0, 0], [dur * 0.3, 0.5], [dur * 0.7, 0.5], [dur, 0]], low: 120, high: 420, gain_db: gain}, '구름 속 바람(낮은 바람 소리)');
  const growTone = (id, at, dur, gain = -27, means = '결정이 자람(오르는 음)') => add(id, at, 'tone', {freq: 262, dur, glide_to: 523, gain_db: gain}, means);
  const shrinkTone = (id, at, dur, gain = -26) => add(id, at, 'tone', {freq: 523, dur, glide_to: 262, gain_db: gain}, '결정이 줄어 작은 알갱이로(내려가는 음)');
  const sparkle = (id, at, n = 6, gain = -28, means = '가지가 하나씩 돋음(맑은 여러 음)') => add(id, at, 'tick', {freq: 587, decay: 0.06, gain_db: gain, repeat: n, interval: 0.09}, means);
  const tick = (id, at, freq = 392, gain = -27, means = '표시') => add(id, at, 'tick', {freq, decay: 0.12, gain_db: gain}, means);
  // hook — 0초에 첫 소리(0.3초 안)
  shrinkTone('h_shrink', 0.0, 0.95, -22);
  tick('h_seed', 0.95, 330, -24, '작은 얼음 알갱이');
  growTone('h_grow', 1.0, 1.6, -24);
  sparkle('h_arms', 2.2, 6, -26);
  breeze('h_air', 0.2, 5.2, -32);
  // origin
  tick('o_year', ref('o2Year'), 294, -27, '연도 표시');
  tick('o_scope', ref('o2Scope'), 392, -27, '현미경');
  add('o_shot', ref('o2Shot'), 'noise', {dur: 0.09, low: 200, high: 650, attack: 0.002, release: 0.06, gain_db: -25}, '사진기 셔터');
  tick('o_year2', ref('o3Year'), 294, -27, '연도 표시');
  growTone('o_lab', ref('o3Grow', -0.2), 1.4, -27, '토끼털 끝에서 결정이 자람');
  add('o_letter', ref('o4Letter'), 'whoosh', {dur: 0.7, f_start: 380, f_end: 160, q: 1.2, gain_db: -27}, '하늘에서 편지가 내려옴');
  // essence
  tick('e_hex', ref('e5Hex'), 392, -27, '육각형 결정');
  growTone('e_grow', ref('e5Six', -0.2), 1.3, -26);
  // seed
  breeze('s_cloud', ref('s6Drop', -0.3), 3.5, -31);
  tick('s_below', ref('s6Below'), 262, -27, '영하 온도 표시');
  add('s_freeze', ref('s7Freeze'), 'tick', {freq: 523, decay: 0.05, gain_db: -26, repeat: 3, interval: 0.07}, '물방울이 얼어붙음');
  add('s_ring', ref('s8Ring'), 'tick', {freq: 440, decay: 0.05, gain_db: -28, repeat: 6, interval: 0.1}, '둘레의 물 분자 고리 여섯이 하나씩 쌓임');
  growTone('s_hex', ref('s8Grow'), 1.2, -27, '알갱이가 육각형 결정으로 자람');
  // grow
  add('g_vapor', ref('g9Evap'), 'whoosh', {dur: 1.4, f_start: 160, f_end: 380, q: 1.1, gain_db: -28}, '수증기가 결정으로 흘러감');
  tick('g_stick', ref('g9Direct'), 523, -27, '수증기가 곧바로 얼어붙음');
  growTone('g_big', ref('g10Big'), 1.0, -27);
  add('g_shrink', ref('g10Shrink', -0.3), 'tone', {freq: 330, dur: 0.9, glide_to: 196, gain_db: -28}, '물방울이 줄어듦');
  // branch
  tick('b_vert', ref('b11Vert'), 440, -27, '꼭짓점 표시');
  growTone('b_arm', ref('b12Arm', -0.3), 1.2, -26, '꼭짓점이 가지로 자람');
  sparkle('b_side', ref('b12Side', -0.2), 8, -27, '곁가지가 돋음');
  add('b_six', ref('b13Six'), 'tick', {freq: 392, decay: 0.06, gain_db: -28, repeat: 6, interval: 0.11}, '가지 여섯 개를 하나씩 짚음');
  // nakaya
  tick('n_temp', ref('n14Go'), 294, -27, '온도 손잡이가 움직이기 시작');
  add('n_sweep', ref('n14Go'), 'tone', {freq: 330, dur: +(p.nSweep[1] - p.nSweep[0]).toFixed(2), glide_to: 220, gain_db: -31}, '온도 손잡이가 0도에서 영하 20도로 내려감(내려가는 음)');
  tick('n_plate', ref('n15Plate'), 440, -27, '얇은 판');
  tick('n_col', ref('n15Col'), 330, -27, '가느다란 기둥');
  sparkle('n_star', ref('n16Star', -0.2), 6, -27, '별 모양 결정');
  add('n_many', ref('n17Many'), 'tone', {freq: 294, dur: 0.8, glide_to: 523, gain_db: -27}, '수증기가 많을수록 복잡해짐');
  // journey
  add('j_fall', ref('j18Fall'), 'whoosh', {dur: 1.6, f_start: 380, f_end: 150, q: 1.0, gain_db: -28}, '결정이 떨어짐');
  ['판이 넓어짐', '가지가 뻗음', '곁가지가 돋음', '가지 끝이 판으로'].forEach((m, i) =>
    tick('j_layer' + i, ref('j18Fall', p.jLayer[i] - p.j18Fall), [440, 392, 349, 330][i], -28, `공기층 ${i + 1}을 지남 — ${m}`));
  tick('j_same', ref('j19Same'), 330, -28, '두 눈송이를 견줌');
  // myth
  add('m_drop', ref('m20But'), 'whoosh', {dur: 0.6, f_start: 420, f_end: 180, q: 1.4, gain_db: -27}, '빗방울이 떨어짐');
  add('m_freeze', ref('m20Whole'), 'tick', {freq: 220, decay: 0.15, gain_db: -26}, '빗방울이 통째로 얼어 알갱이가 됨');
  add('m_stick', ref('m21Stick'), 'tick', {freq: 466, decay: 0.05, gain_db: -28, repeat: 5, interval: 0.1}, '결정들이 엉겨 붙음');
  // close
  growTone('z_grow', ref('z22Vert'), 1.4, -27, '꼭짓점마다 가지가 자람');
  return ev;
}
