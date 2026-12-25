// 114 버섯 포자 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 물빵울 · 밑똥 · 바깥빠람 · 품꼬 · 쑤 · 천구백구년 · 이천십삼년 · 영 쩜 일 · 십 센티미터).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// 그래서 sound.json 은 음성을 다시 합성해 문장 길이가 바뀌어도 맞는다(이 편은 음성 합성 전에 만들었다 — brief.md 검증 메모).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저: 0초 버섯(썸네일) → 0.1~2.2초 갓 밑의 찬 공기가 바닥을 따라 양옆으로 퍼지고, 벽(이웃 버섯·통나무)을 타고 올라 포자 구름이 솟음 → 흐려지며 처음 모습
    hRise: [0.1, 2.2], hFade: [3.4, 4.6],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Name: w('o2Name', 's02', '레지널드'), o2Year: w('o2Year', 's02', '천구백구년'), o2Book: w('o2Book', 's02', '책에'), o2Gill: w('o2Gill', 's02', '주름에서'), o2Shot: w('o2Shot', 's02', '튀어'), o2End: S('s02').end,
    o3: S('s03').start, o3Dist: w('o3Dist', 's03', '거리는'), o3Mm: w('o3Mm', 's03', '영 쩜 일'), o3Far: w('o3Far', 's03', '멀리'), o3End: S('s03').end,
    o4: S('s04').start, o4Year: w('o4Year', 's04', '이천십삼년'), o4Kind: w('o4Kind', 's04', '느타리와'), o4Still: w('o4Still', 's04', '바람 없는'), o4Self: w('o4Self', 's04', '스스로'), o4End: S('s04').end,
    // essence
    e5: S('s05').start, e5Evap: w('e5Evap', 's05', '증발시켜'), e5Cool: w('e5Cool', 's05', '식히고'), e5Flow: w('e5Flow', 's05', '공기 흐름에'), e5Carry: w('e5Carry', 's05', '실어'), e5End: S('s05').end,
    // gill — 갓 아래 → 주름 속 확대 → 튀어 나감 → 떨어짐
    g6: S('s06').start, g6Gill: w('g6Gill', 's06', '얇은'), g6Face: w('g6Face', 's06', '양쪽'), g6Make: w('g6Make', 's06', '만들어집니다'),
    g7: S('s07').start, g7Drop: w('g7Drop', 's07', '작은 물빵울'), g7Film: w('g7Film', 's07', '옆면의'), g7Merge: w('g7Merge', 's07', '합쳐지는'), g7Fly: w('g7Fly', 's07', '튕겨'),
    g8: S('s08').start, g8Short: w('g8Short', 's08', '아주'), g8Stop: w('g8Stop', 's08', '멈춥니다'),
    g9: S('s09').start, g9Fall: w('g9Fall', 's09', '아래로'), g9Out: w('g9Out', 's09', '빠져나옵니다'), g9End: S('s09').end,
    // gap
    p10: S('s10').start, p10Low: w('p10Low', 's10', '바짝'), p10Gap: w('p10Gap', 's10', '틈이'), p10Cm: w('p10Cm', 's10', '일 센티미터'),
    p11: S('s11').start, p11Still: w('p11Still', 's11', '바람이 없으면'), p11Settle: w('p11Settle', 's11', '내려앉기'), p11End: S('s11').end,
    // cool
    c12: S('s12').start, c12Water: w('c12Water', 's12', '품꼬'), c12Evap: w('c12Evap', 's12', '계속 증발하는데'), c12Heat: w('c12Heat', 's12', '열을'),
    c13: S('s13').start, c13Cold: w('c13Cold', 's13', '차가워지고'), c13Heavy: w('c13Heavy', 's13', '무거워진'), c13Floor: w('c13Floor', 's13', '바닥에'), c13Flow: w('c13Flow', 's13', '흐르기'), c13End: S('s13').end,
    // flow
    f14: S('s14').start, f14Out: w('f14Out', 's14', '바깥으로'), f14Carry: w('f14Carry', 's14', '틈 밖으로'),
    f15: S('s15').start, f15Slow: w('f15Slow', 's15', '초속'), f15Wall: w('f15Wall', 's15', '벽을'), f15Up: w('f15Up', 's15', '십 센티미터'), f15Lift: w('f15Lift', 's15', '띄울'),
    f16: S('s16').start, f16NoWind: w('f16NoWind', 's16', '한 점'), f16Small: w('f16Small', 's16', '작은 바람'), f16End: S('s16').end,
    // extra
    x17: S('s17').start, x17Water: w('x17Water', 's17', '많은 물을'), x17Wind: w('x17Wind', 's17', '이 바람을'),
    x18: S('s18').start, x18Many: w('x18Many', 's18', '여럿'), x18Block: w('x18Block', 's18', '막을'), x18Climb: w('x18Climb', 's18', '이웃을'), x18Help: w('x18Help', 's18', '도움이'), x18End: S('s18').end,
    // myth
    m19: S('s19').start, m19Drop: w('m19Drop', 's19', '그냥'), m19Self: w('m19Self', 's19', '스스로'),
    m20: S('s20').start, m20Up: w('m20Up', 's20', '떠오른'), m20Wind: w('m20Wind', 's20', '바깥빠람을'), m20Far: w('m20Far', 's20', '더 멀리'), m20End: S('s20').end,
    // close
    z21: S('s21').start, z21Evap: w('z21Evap', 's21', '증발시켜'), z21Carry: w('z21Carry', 's21', '실어'), end: tl.duration,
  };
  p.refs = R;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). at 은 낱말 참조(R) 또는 0초 근처 절대값. */
export function sounds(p) {
  const ev = [], R = p.refs;
  const ref = (key, off = 0) => ({...R[key], offset: +((R[key].offset || 0) + off).toFixed(3)});
  const add = (id, at, kind, params, means) => ev.push({id, at: typeof at === 'number' ? +at.toFixed(3) : at, kind, params, means});
  const breeze = (id, at, dur, gain = -31, means = '작은 공기 흐름(낮고 부드러운 바람 소리)') => add(id, at, 'env_noise', {points: [[0, 0], [dur * 0.3, 0.5], [dur * 0.7, 0.5], [dur, 0]], low: 110, high: 380, gain_db: gain}, means);
  const rise = (id, at, dur, gain = -27, means = '포자가 떠오름(오르는 음)') => add(id, at, 'tone', {freq: 247, dur, glide_to: 494, gain_db: gain}, means);
  const puff = (id, at, n = 6, gain = -28, means = '포자가 하나씩 떠남(가벼운 여러 음)') => add(id, at, 'tick', {freq: 523, decay: 0.05, gain_db: gain, repeat: n, interval: 0.08}, means);
  const tick = (id, at, freq = 392, gain = -27, means = '표시') => add(id, at, 'tick', {freq, decay: 0.12, gain_db: gain, }, means);
  // hook — 0초에 첫 소리(0.3초 안)
  breeze('h_air', 0.0, 2.4, -25, '갓 밑에서 찬 공기가 퍼짐');
  rise('h_rise', 0.15, 1.9, -24);
  puff('h_puff', 0.3, 8, -26);
  // origin
  tick('o_year', ref('o2Year'), 294, -27, '연도 표시');
  add('o_book', ref('o2Book'), 'noise', {dur: 0.12, low: 150, high: 500, attack: 0.004, release: 0.08, gain_db: -27}, '책장을 넘김');
  add('o_shot', ref('o2Shot'), 'tick', {freq: 587, decay: 0.04, gain_db: -27}, '포자가 튀어 나감');
  tick('o_mm', ref('o3Mm'), 330, -27, '0.1 mm 눈금');
  tick('o_year2', ref('o4Year'), 294, -27, '연도 표시');
  breeze('o_self', ref('o4Self', -0.2), 2.4, -30, '바람 없는 곳에서 버섯이 만든 작은 바람');
  // essence
  add('e_vapor', ref('e5Evap'), 'whoosh', {dur: 1.2, f_start: 160, f_end: 380, q: 1.1, gain_db: -28}, '갓에서 물이 증발함');
  add('e_cool', ref('e5Cool'), 'tone', {freq: 392, dur: 0.8, glide_to: 262, gain_db: -28}, '공기가 식음(내려가는 음)');
  rise('e_carry', ref('e5Carry', -0.3), 1.4, -27, '흐름이 포자를 실어 벽을 타고 올림');
  // gill
  add('g_gills', ref('g6Gill'), 'tick', {freq: 349, decay: 0.05, gain_db: -29, repeat: 6, interval: 0.08}, '주름이 차례로 보임');
  tick('g_drop', ref('g7Drop'), 440, -27, '밑동 물방울이 맺힘');
  add('g_merge', ref('g7Merge'), 'tone', {freq: 330, dur: 0.18, glide_to: 523, gain_db: -26}, '두 물이 합쳐짐(짧게 오르는 음)');
  add('g_fly', ref('g7Fly'), 'tick', {freq: 659, decay: 0.03, gain_db: -25}, '포자가 튕겨 나감');
  tick('g_stop', ref('g8Stop'), 262, -28, '포자가 멈춤');
  add('g_fall', ref('g9Fall'), 'tone', {freq: 392, dur: 1.2, glide_to: 196, gain_db: -29}, '포자가 아래로 떨어짐(내려가는 음)');
  // gap
  tick('p_cm', ref('p10Cm'), 330, -27, '1 cm 틈 눈금');
  add('p_settle', ref('p11Settle'), 'tone', {freq: 294, dur: 0.9, glide_to: 175, gain_db: -29}, '포자가 바닥에 내려앉음');
  // cool
  add('c_evap', ref('c12Evap'), 'whoosh', {dur: 1.3, f_start: 150, f_end: 360, q: 1.1, gain_db: -28}, '수증기가 갓에서 올라감');
  tick('c_heat', ref('c12Heat'), 392, -28, '열을 가져감');
  add('c_cold', ref('c13Cold'), 'tone', {freq: 440, dur: 0.9, glide_to: 262, gain_db: -28}, '온도계가 내려감');
  breeze('c_flow', ref('c13Floor', -0.1), 2.6, -30, '식어 무거워진 공기가 바닥에 깔려 옆으로 흐름');
  // flow
  breeze('f_out', ref('f14Out', -0.3), 3.2, -29, '갓 밑에서 바닥을 따라 옆으로 퍼지는 흐름');
  puff('f_carry', ref('f14Carry'), 7, -28, '포자가 틈 밖으로 실려 나감');
  tick('f_wall', ref('f15Wall'), 294, -28, '흐름이 벽(통나무)에 닿음');
  rise('f_up', ref('f15Wall', 0.25), 1.8, -27, '벽을 타고 올라 포자가 10 cm 넘게 떠오름');
  tick('f_ruler', ref('f15Up', 0.4), 330, -28, '10 cm 눈금');
  // extra
  add('x_drops', ref('x17Water'), 'tick', {freq: 440, decay: 0.06, gain_db: -29, repeat: 5, interval: 0.1}, '버섯 속 물방울');
  add('x_many', ref('x18Many'), 'tick', {freq: 330, decay: 0.08, gain_db: -28, repeat: 5, interval: 0.12}, '버섯이 하나씩 돋음');
  rise('x_climb', ref('x18Climb', -0.1), 1.6, -27, '흐름이 이웃 버섯을 타고 올라 포자를 띄움');
  // myth
  add('m_drop', ref('m19Drop'), 'tone', {freq: 330, dur: 0.8, glide_to: 196, gain_db: -29}, '포자가 그냥 떨어짐(내려가는 음)');
  rise('m_self', ref('m19Self', -0.2), 1.4, -27, '버섯이 스스로 띄움(옆 통나무를 타고)');
  add('m_wind', ref('m20Wind'), 'whoosh', {dur: 1.6, f_start: 380, f_end: 170, q: 1.0, gain_db: -28}, '높은 곳의 바깥바람');
  // close
  add('z_vapor', ref('z21Evap'), 'whoosh', {dur: 1.1, f_start: 160, f_end: 360, q: 1.1, gain_db: -29}, '갓에서 물이 증발함');
  rise('z_carry', ref('z21Carry', -0.3), 1.5, -27, '흐름이 포자를 실어 올림');
  return ev;
}
