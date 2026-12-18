// 답글 릴스 · 비공유 전자쌍 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
// 낱말 시각은 tts 표기로 찾는다(널께 · 가까울쑤록 · 결합깍 · 백구 쩜 오 · 백사 쩜 오).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 0초 회색 네 쌍(정사면체) → 0.1~1.0초 비공유 쌍이 주황으로 넓게, 다가감 → 2초까지 결합이 좁아짐
    hWide: [0.1, 1.0], hClose: [0.9, 2.0],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    h1Rep: w('h1Rep', 's01', '반발력'), h1Wide: w('h1Wide', 's01', '널께'),
    h2: S('s02').start, h2Not: w('h2Not', 's02', '틀린'), h2Cause: w('h2Cause', 's02', '원인이라기보다'), h2Result: w('h2Result', 's02', '결과에'), h2End: S('s02').end,
    // pairs
    p3: S('s03').start, p3O: w('p3O', 's03', '산소'), p3Four: w('p3Four', 's03', '네 쌍으로'),
    p4: S('s04').start, p4Bond: w('p4Bond', 's04', '공유 전자쌍이고'), p4Only: w('p4Only', 's04', '산소에만'), p4Lone: w('p4Lone', 's04', '비공유'), p4End: S('s04').end,
    // bond
    b5: S('s05').start, b5O: w('b5O', 's05', '산소 핵과'), b5H: w('b5H', 's05', '수소 핵'), b5Both: w('b5Both', 's05', '양쪽에서'),
    b6: S('s06').start, b6Between: w('b6Between', 's06', '사이로'), b6Thin: w('b6Thin', 's06', '가늘고'), b6End: S('s06').end,
    // lone
    l7: S('s07').start, l7Hold: w('l7Hold', 's07', '붙잡는'), l7One: w('l7One', 's07', '하나뿐입니다'),
    l8: S('s08').start, l8None: w('l8None', 's08', '반대쪽에서'), l8Near: w('l8Near', 's08', '가까이에'), l8Wide: w('l8Wide', 's08', '뭉툭하게'), l8End: S('s08').end,
    // push
    q9: S('s09').start, q9Near: w('q9Near', 's09', '바짝'),
    q10: S('s10').start, q10Strong: w('q10Strong', 's10', '세게'), q10Lone: w('q10Lone', 's10', '비공유 쌍이'), q10End: S('s10').end,
    // angle
    a11: S('s11').start, a11Same: w('a11Same', 's11', '똑같다면'), a11Tet: w('a11Tet', 's11', '백구 쩜 오'), a11In: w('a11In', 's11', '안쪽으로'), a11Real: w('a11Real', 's11', '백사 쩜 오'), a11End: S('s11').end,
    // model
    m12: S('s12').start, m12Lump: w('m12Lump', 's12', '덩어리로'), m12Model: w('m12Model', 's12', '모형이고'), m12Real: w('m12Real', 's12', '실제로'), m12End: S('s12').end,
    // ending
    z13: S('s13').start, z13One: w('z13One', 's13', '하나에만'), z13Wide: w('z13Wide', 's13', '널께'), z13Push: w('z13Push', 's13', '세게'), end: tl.duration,
  };
  p.refs = R;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 700 Hz 아래). at 은 낱말 참조 또는 0초 근처 절대값. */
export function sounds(p) {
  const ev = [], R = p.refs;
  const ref = (key, off = 0) => ({...R[key], offset: +((R[key].offset || 0) + off).toFixed(3)});
  const add = (id, at, kind, params, means) => ev.push({id, at: typeof at === 'number' ? +at.toFixed(3) : at, kind, params, means});
  const tick = (id, at, freq = 392, gain = -27, means = '표시') => add(id, at, 'tick', {freq, decay: 0.12, gain_db: gain}, means);
  const swell = (id, at, dur = 0.9, gain = -28, means = '전자쌍 구름이 넓게 퍼짐') => add(id, at, 'tone', {freq: 196, dur, glide_to: 294, gain_db: gain}, means);
  const pull = (id, at, gain = -28, means = '핵이 전자쌍을 끌어당김') => add(id, at, 'tone', {freq: 330, dur: 0.5, glide_to: 247, gain_db: gain}, means);
  const push = (id, at, gain = -27, means = '전자쌍끼리 밀어냄') => add(id, at, 'whoosh', {dur: 0.7, f_start: 380, f_end: 170, q: 1.1, gain_db: gain}, means);
  // hook — 0초 근처 첫 소리(0.3초 안)
  swell('h_wide', 0.1, 1.0, -24, '비공유 전자쌍이 넓게 퍼짐');
  push('h_push', 1.0, -25, '두 결합이 안쪽으로 밀림');
  tick('h_cause', ref('h2Cause'), 294, -27, '원인 자리');
  tick('h_result', ref('h2Result'), 392, -26, '결과 표시');
  // pairs
  add('p_pair', ref('p3Four'), 'tick', {freq: 349, decay: 0.06, gain_db: -28, repeat: 4, interval: 0.12}, '전자가 네 쌍으로 짝지음');
  tick('p_bond', ref('p4Bond'), 440, -28, '공유 전자쌍 표시');
  tick('p_lone', ref('p4Lone'), 330, -28, '비공유 전자쌍 표시');
  // bond
  pull('b_o', ref('b5O'));
  pull('b_h', ref('b5H'));
  add('b_thin', ref('b6Thin'), 'tone', {freq: 262, dur: 0.7, glide_to: 392, gain_db: -28}, '구름이 결합 방향으로 가늘게 늘어남');
  // lone
  pull('l_one', ref('l7One'), -27, '산소 핵 하나만 당김');
  tick('l_none', ref('l8None'), 247, -29, '반대쪽에 핵이 없음');
  swell('l_wide', ref('l8Wide', -0.2), 1.0, -27);
  // push
  tick('q_near', ref('q9Near'), 392, -28, '이웃 쌍과의 거리');
  push('q_push', ref('q10Strong'));
  // angle
  tick('a_tet', ref('a11Tet'), 330, -28, '109.5도 표시');
  push('a_in', ref('a11In'), -27, '두 결합이 안쪽으로 밀림');
  tick('a_real', ref('a11Real'), 440, -26, '104.5도 표시');
  // model
  add('m_merge', ref('m12Lump'), 'whoosh', {dur: 1.0, f_start: 170, f_end: 330, q: 1.0, gain_db: -29}, '덩어리가 하나의 구름으로 이어짐');
  tick('m_real', ref('m12Real'), 440, -27, '실측값 표시');
  // ending
  swell('z_wide', ref('z13Wide', -0.2), 0.9, -28);
  push('z_push', ref('z13Push'), -28);
  return ev;
}
