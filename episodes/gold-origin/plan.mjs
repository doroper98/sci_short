// 115 금 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 이천십칠년 · 칠씹구 · 백씹팔 · 이백배쯤 · 이억 · 쑤).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// 그래서 sound.json 은 음성을 다시 합성해 문장 길이가 바뀌어도 맞는다(이 편은 음성 합성 전에 만들었다 — brief.md 검증 메모).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저(실제보다 빠르게): 0초 금반지(썸네일) → 0.05~0.6초 반지가 금 알갱이로 흩어짐
    //   → 0.12~0.9초 중성자별 둘이 돌며 다가와 0.9초 부딪힘(섬광) → 1~4.4초 빛 껍질이 파랑 → 빨강, 금 알갱이가 다시 모여 반지
    hBreak: [0.05, 0.6], hSpiral: [0.12, 0.9], hBang: 0.9, hGather: [2.5, 4.4],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Year: w('o2Year', 's02', '이천십칠년'), o2Det: w('o2Det', 's02', '검출기가'), o2Far: w('o2Far', 's02', '일억'),
    o2Shake: w('o2Shake', 's02', '떨림을'), o2End: S('s02').end,
    o3: S('s03').start, o3Two: w('o3Two', 's03', '두 중성자별이'), o3Hit: w('o3Hit', 's03', '부딪힌'), o3Scope: w('o3Scope', 's03', '망원경들이'),
    o3Light: w('o3Light', 's03', '빛을'), o3End: S('s03').end,
    o4: S('s04').start, o4Color: w('o4Color', 's04', '색과'), o4Change: w('o4Change', 's04', '변하는'), o4Heavy: w('o4Heavy', 's04', '무거운'),
    o4Trace: w('o4Trace', 's04', '흔적이'), o4End: S('s04').end,
    // essence
    e5: S('s05').start, e5Stars: w('e5Stars', 's05', '중성자별이'), e5Pour: w('e5Pour', 's05', '쏟아진'), e5Swallow: w('e5Swallow', 's05', '삼켜'),
    e5Elem: w('e5Elem', 's05', '원소입니다'), e5End: S('s05').end,
    // star
    s6: S('s06').start, s6Light: w('s6Light', 's06', '가벼운'), s6Join: w('s6Join', 's06', '합쳐'), s6Energy: w('s6Energy', 's06', '에너지로'),
    s7: S('s07').start, s7Iron: w('s7Iron', 's07', '철까지'), s7NoE: w('s7NoE', 's07', '나오지'), s7Stop: w('s7Stop', 's07', '멈춥니다'),
    s8: S('s08').start, s8Gold: w('s8Gold', 's08', '금은'), s8Not: w('s8Not', 's08', '만들어지지'), s8End: S('s08').end,
    // neutron
    n9: S('s09').start, n9P: w('n9P', 's09', '양성자'), n9N: w('n9N', 's09', '중성자'), n9Lump: w('n9Lump', 's09', '뭉쳐'),
    n10: S('s10').start, n10Charge: w('n10Charge', 's10', '전기를'), n10Push: w('n10Push', 's10', '밀려나지'), n10Stick: w('n10Stick', 's10', '달라붙습니다'),
    n11: S('s11').start, n11Flip: w('n11Flip', 's11', '양성자로'), n11Table: w('n11Table', 's11', '주기율표의'), n11Next: w('n11Next', 's11', '다음'),
    n12: S('s12').start, n12Blink: w('n12Blink', 's12', '깜짝할'), n12Many: w('n12Many', 's12', '수없이'), n12Need: w('n12Need', 's12', '엄청나게'), n12End: S('s12').end,
    // merger
    m13: S('s13').start, m13Core: w('m13Core', 's13', '중심'), m13Only: w('m13Only', 's13', '중성자로만'),
    m14: S('s14').start, m14Orbit: w('m14Orbit', 's14', '돌다'), m14Hit: w('m14Hit', 's14', '부딪히면'), m14Spray: w('m14Spray', 's14', '뿜어져'),
    m15: S('s15').start, m15Swallow: w('m15Swallow', 's15', '삼키며'), m15Sec: w('m15Sec', 's15', '몇 초'), m15Heavy: w('m15Heavy', 's15', '무거워집니다'),
    m16: S('s16').start, m16Gold: w('m16Gold', 's16', '금은'), m16Earth: w('m16Earth', 's16', '지구'), m16Times: w('m16Times', 's16', '이백배쯤'), m16End: S('s16').end,
    // earth
    t17: S('s17').start, t17Gas: w('t17Gas', 's17', '가스'), t17Sun: w('t17Sun', 's17', '태양과'),
    t18: S('s18').start, t18Hot: w('t18Hot', 's18', '뜨거운'), t18Iron: w('t18Iron', 's18', '철과'), t18Sink: w('t18Sink', 's18', '가라앉았습니다'), t18End: S('s18').end,
    // meteor
    r19: S('s19').start, r19Mine: w('r19Mine', 's19', '캐는'), r19Years: w('r19Years', 's19', '이억'), r19Rain: w('r19Rain', 's19', '쏟아진'), r19Carry: w('r19Carry', 's19', '실어'), r19End: S('s19').end,
    // myth
    y20: S('s20').start, y20Sn: w('y20Sn', 's20', '초신성 폭발에서'), y20Lack: w('y20Lack', 's20', '모자라'), y20Few: w('y20Few', 's20', '많이 못'),
    y21: S('s21').start, y21Spin: w('y21Spin', 's21', '빠르게'), y21Rare: w('y21Rare', 's21', '드문'), y21Debate: w('y21Debate', 's21', '따지고'), y21End: S('s21').end,
    // close
    z22: S('s22').start, z22Swallow: w('z22Swallow', 's22', '삼켜'), end: tl.duration,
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
  const rise = (id, at, dur, gain = -27, means = '쌓임·자람(오르는 음)') => add(id, at, 'tone', {freq: 220, dur, glide_to: 440, gain_db: gain}, means);
  const fall = (id, at, dur, gain = -27, means = '가라앉음(내려가는 음)') => add(id, at, 'tone', {freq: 440, dur, glide_to: 196, gain_db: gain}, means);
  const tick = (id, at, freq = 392, gain = -27, means = '표시') => add(id, at, 'tick', {freq, decay: 0.12, gain_db: gain}, means);
  const clicks = (id, at, n, freq = 523, gain = -28, means = '하나씩 붙음') => add(id, at, 'tick', {freq, decay: 0.05, gain_db: gain, repeat: n, interval: 0.08}, means);
  const boom = (id, at, gain = -22, means = '부딪힘·터짐(낮은 쿵)') => add(id, at, 'noise', {dur: 0.9, low: 40, high: 220, attack: 0.005, release: 0.8, gain_db: gain}, means);
  const swish = (id, at, dur = 0.8, gain = -28, means = '흩어짐·날아감(스침)') => add(id, at, 'whoosh', {dur, f_start: 160, f_end: 420, q: 1.1, gain_db: gain}, means);
  // hook — 0초에 첫 소리(0.3초 안)
  swish('h_break', 0.0, 0.7, -24, '반지가 금 알갱이로 흩어짐');
  rise('h_spiral', 0.12, 0.78, -26, '두 중성자별이 돌며 다가감(오르는 음)');
  boom('h_bang', 0.9, -20, '두 중성자별이 부딪힘');
  clicks('h_gather', 2.5, 10, 523, -28, '금 알갱이가 다시 모여 반지가 됨');
  // origin
  tick('o_year', ref('o2Year'), 294, -27, '연도 표시');
  add('o_wave', ref('o2Shake'), 'tone', {freq: 70, dur: 1.2, glide_to: 260, gain_db: -24}, '중력파 떨림(높아지는 신호음)');
  boom('o_hit', ref('o3Hit'), -24, '두 중성자별이 부딪힘');
  tick('o_scope', ref('o3Scope'), 392, -27, '망원경');
  add('o_shift', ref('o4Change'), 'tone', {freq: 523, dur: 1.4, glide_to: 262, gain_db: -27}, '빛의 색이 파랑에서 빨강으로(내려가는 음)');
  // essence
  boom('e_hit', ref('e5Stars'), -25, '두 중성자별이 부딪힘');
  clicks('e_swallow', ref('e5Swallow'), 8, 523, -28, '원자핵이 중성자를 삼킴');
  // star
  tick('s_join', ref('s6Join'), 440, -26, '가벼운 원자핵 둘이 합쳐짐');
  rise('s_layers', ref('s6Energy'), 1.2, -28, '별 속 층이 차례로 쌓임');
  tick('s_iron', ref('s7Iron'), 220, -25, '철 — 핵융합이 멈춤(낮은 톡)');
  fall('s_stop', ref('s7Stop', -0.2), 0.9, -27, '핵융합이 멈춤');
  // neutron
  tick('n_p', ref('n9P'), 440, -27, '양성자');
  tick('n_n', ref('n9N'), 330, -27, '중성자');
  add('n_push', ref('n10Push'), 'tick', {freq: 262, decay: 0.08, gain_db: -27, repeat: 2, interval: 0.14}, '양성자가 밀려남');
  tick('n_stick', ref('n10Stick'), 523, -27, '중성자가 달라붙음');
  rise('n_flip', ref('n11Flip'), 0.7, -27, '중성자가 양성자로 바뀜');
  tick('n_next', ref('n11Next'), 587, -27, '주기율표 다음 칸');
  clicks('n_many', ref('n12Many'), 12, 523, -29, '중성자가 수없이 붙음');
  // merger
  rise('m_orbit', ref('m14Orbit'), 1.3, -27, '두 별이 돌며 다가감');
  boom('m_hit', ref('m14Hit'), -22, '두 중성자별이 부딪힘');
  swish('m_spray', ref('m14Spray'), 1.0, -27, '물질이 뿜어져 나옴');
  clicks('m_grow', ref('m15Swallow'), 10, 494, -29, '원자핵이 중성자를 삼키며 무거워짐');
  tick('m_times', ref('m16Times'), 392, -26, '지구 질량의 200배쯤');
  // earth
  add('t_gas', ref('t17Gas'), 'env_noise', {points: [[0, 0], [0.8, 0.5], [2.2, 0.5], [3, 0]], low: 100, high: 380, gain_db: -31}, '가스 구름이 뭉침(낮은 바람 소리)');
  rise('t_sun', ref('t17Sun'), 0.9, -27, '태양과 지구가 생김');
  fall('t_sink', ref('t18Sink', -0.4), 1.3, -27, '금이 중심으로 가라앉음');
  // meteor
  tick('r_years', ref('r19Years'), 294, -27, '2억 년');
  add('r_fall', ref('r19Rain'), 'whoosh', {dur: 1.2, f_start: 420, f_end: 150, q: 1.0, gain_db: -27}, '운석이 떨어짐');
  boom('r_hit', ref('r19Carry'), -26, '운석이 땅에 부딪힘');
  // myth
  boom('y_sn', ref('y20Sn'), -24, '초신성 폭발');
  fall('y_lack', ref('y20Lack'), 0.8, -28, '중성자가 모자람');
  add('y_spin', ref('y21Spin'), 'tone', {freq: 196, dur: 1.4, glide_to: 392, gain_db: -28}, '빠르게 도는 별(오르는 음)');
  tick('y_debate', ref('y21Debate'), 330, -28, '아직 연구 중');
  // close
  clicks('z_swallow', ref('z22Swallow'), 8, 523, -28, '원자핵이 중성자를 삼켜 금이 됨');
  return ev;
}
