// 116 칼 만들기 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 두들길쑤록 · 열따섯 · 삼만 · 쑤 · 진흘글 · 이백도쯤).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// 그래서 sound.json 은 음성을 다시 합성해 문장 길이가 바뀌어도 맞는다(이 편은 음성 합성 전에 만들었다 — brief.md 검증 메모).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저(실제보다 빠르게): 0초 다 만든 일본도(썸네일) → 0.05~0.6초 쇠가 벌겋게 달궈짐 → 0.75·1.05초 망치질(불티)
    //   → 1.3~1.95초 반으로 접힘 → 2.2초 물에 담금(김) → 3.6~4.6초 다시 반짝이는 칼
    hHeat: [0.05, 0.6], hHits: [0.75, 1.05], hFold: [1.3, 1.95], hDip: 2.2, hDone: [3.6, 4.6],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Japan: w('o2Japan', 's02', '일본에서는'), o2Sand: w('o2Sand', 's02', '사철을'), o2Coal: w('o2Coal', 's02', '숯불'), o2Lump: w('o2Lump', 's02', '쇳덩이를'),
    o3: S('s03').start, o3Carbon: w('o3Carbon', 's03', '탄소가'), o3Mixed: w('o3Mixed', 's03', '뒤섞였고'), o3Slag: w('o3Slag', 's03', '슬래그도'), o3End: S('s03').end,
    o4: S('s04').start, o4Heat: w('o4Heat', 's04', '달구고'), o4Hit: w('o4Hit', 's04', '두들기고'), o4Fold: w('o4Fold', 's04', '접고'), o4Dip: w('o4Dip', 's04', '담그는'), o4End: S('s04').end,
    // essence
    e5: S('s05').start, e5Heat: w('e5Heat', 's05', '달궈'), e5Hit: w('e5Hit', 's05', '두들겨'), e5Cool: w('e5Cool', 's05', '식혀'), e5Trap: w('e5Trap', 's05', '가둬'),
    e5Hard: w('e5Hard', 's05', '굳히는'), e5End: S('s05').end,
    // heat
    h6: S('s06').start, h6Deg: w('h6Deg', 's06', '천 도'), h6Atoms: w('h6Atoms', 's06', '원자들이'), h6Slip: w('h6Slip', 's06', '미끄러져'), h6Shape: w('h6Shape', 's06', '모양이'),
    h7: S('s07').start, h7Cold: w('h7Cold', 's07', '차가운'), h7Hard: w('h7Hard', 's07', '딱딱해지다'), h7Crack: w('h7Crack', 's07', '갈라지지만'), h7Hot: w('h7Hot', 's07', '뜨거운'),
    h7Free: w('h7Free', 's07', '풀립니다'), h7End: S('s07').end,
    // hammer
    m8: S('s08').start, m8Hammer: w('m8Hammer', 's08', '망치질은'), m8Void: w('m8Void', 's08', '빈틈을'), m8Fill: w('m8Fill', 's08', '메웁니다'),
    m9: S('s09').start, m9Long: w('m9Long', 's09', '늘인'), m9Grain: w('m9Grain', 's09', '알갱이로'), m9Dense: w('m9Dense', 's09', '촘촘하고'), m9End: S('s09').end,
    // fold
    f10: S('s10').start, f10Half: w('f10Half', 's10', '반으로'), f10Fold: w('f10Fold', 's10', '접어'), f10Join: w('f10Join', 's10', '붙이면'), f10Mix: w('f10Mix', 's10', '섞입니다'),
    f11: S('s11').start, f11Slag: w('f11Slag', 's11', '슬래그는'), f11Out: w('f11Out', 's11', '밀려나고'), f11Double: w('f11Double', 's11', '두 배씩'),
    f12: S('s12').start, f12Fifteen: w('f12Fifteen', 's12', '열따섯'), f12Many: w('f12Many', 's12', '삼만'), f12Twenty: w('f12Twenty', 's12', '스무'), f12End: S('s12').end,
    // quench
    q13: S('s13').start, q13Red: w('q13Red', 's13', '벌겋게'), q13Carbon: w('q13Carbon', 's13', '탄소가'), q13Melt: w('q13Melt', 's13', '녹아'),
    q14: S('s14').start, q14Water: w('q14Water', 's14', '물에'), q14Cool: w('q14Cool', 's14', '식히면'), q14Trap: w('q14Trap', 's14', '갇힙니다'),
    q15: S('s15').start, q15Twist: w('q15Twist', 's15', '비틀어'), q15Mart: w('q15Mart', 's15', '마르텐사이트가'),
    q16: S('s16').start, q16Water: w('q16Water', 's16', '물은'), q16Bend: w('q16Bend', 's16', '휘거나'), q16Crack: w('q16Crack', 's16', '잔금이'),
    q17: S('s17').start, q17Oil: w('q17Oil', 's17', '기름은'), q17Slow: w('q17Slow', 's17', '천천히'), q17Safe: w('q17Safe', 's17', '위험이'), q17End: S('s17').end,
    // clay
    c18: S('s18').start, c18Sword: w('c18Sword', 's18', '일본도는'), c18Edge: w('c18Edge', 's18', '날에는'), c18Back: w('c18Back', 's18', '등에는'), c18Fast: w('c18Fast', 's18', '빨리'),
    c19: S('s19').start, c19Edge: w('c19Edge', 's19', '날은'), c19Back: w('c19Back', 's19', '등은'), c19Swell: w('c19Swell', 's19', '부푼'), c19Curve: w('c19Curve', 's19', '곡선이'), c19End: S('s19').end,
    // temper
    t20: S('s20').start, t20Hard: w('t20Hard', 's20', '딱딱해서'), t20Hit: w('t20Hit', 's20', '부딪히면'), t20Break: w('t20Break', 's20', '깨지기'),
    t21: S('s21').start, t21Deg: w('t21Deg', 's21', '이백도쯤으로'), t21Warm: w('t21Warm', 's21', '데워'), t21Tough: w('t21Tough', 's21', '질긴'), t21End: S('s21').end,
    // close
    z22: S('s22').start, z22Heat: w('z22Heat', 's22', '달궈'), z22Cool: w('z22Cool', 's22', '식혀'), end: tl.duration,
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
  const clank = (id, at, gain = -22, means = '망치가 쇠를 침(낮은 땅)') => add(id, at, 'tick', {freq: 330, decay: 0.18, gain_db: gain}, means);
  const hiss = (id, at, dur = 1.4, gain = -26, means = '뜨거운 쇠가 물에 닿아 김이 남(쉿)') => add(id, at, 'noise', {dur, low: 250, high: 680, attack: 0.01, release: dur * 0.8, gain_db: gain}, means);
  const roar = (id, at, dur = 1.6, gain = -30, means = '불이 타오름(낮은 바람 소리)') => add(id, at, 'env_noise', {points: [[0, 0], [0.3, 0.6], [dur - 0.4, 0.6], [dur, 0]], low: 60, high: 300, gain_db: gain}, means);
  const rise = (id, at, dur, gain = -27, means = '달궈짐(오르는 음)') => add(id, at, 'tone', {freq: 196, dur, glide_to: 392, gain_db: gain}, means);
  const fall = (id, at, dur, gain = -27, means = '식음(내려가는 음)') => add(id, at, 'tone', {freq: 440, dur, glide_to: 196, gain_db: gain}, means);
  const tick = (id, at, freq = 392, gain = -27, means = '표시') => add(id, at, 'tick', {freq, decay: 0.12, gain_db: gain}, means);
  const swish = (id, at, dur = 0.6, gain = -28, means = '접힘(스침)') => add(id, at, 'whoosh', {dur, f_start: 150, f_end: 420, q: 1.1, gain_db: gain}, means);
  const crack = (id, at, gain = -24, means = '갈라짐·깨짐') => add(id, at, 'noise', {dur: 0.25, low: 300, high: 690, attack: 0.002, release: 0.2, gain_db: gain}, means);
  // hook — 0초에 첫 소리(0.3초 안)
  roar('h_fire', 0.0, 0.9, -24, '쇠가 불에 달궈짐');
  clank('h_hit1', 0.75, -20); clank('h_hit2', 1.05, -21);
  swish('h_fold', 1.3, 0.6, -26, '쇠를 반으로 접음');
  hiss('h_dip', 2.2, 1.3, -22, '달군 칼을 물에 담금');
  tick('h_done', 3.6, 523, -27, '칼이 완성됨');
  // origin
  roar('o_coal', ref('o2Coal'), 1.6, -29, '숯불 가마');
  tick('o_lump', ref('o2Lump'), 262, -26, '쇳덩이');
  tick('o_slag', ref('o3Slag'), 220, -27, '슬래그');
  rise('o_heat', ref('o4Heat'), 0.5, -28, '달굼'); clank('o_hit', ref('o4Hit'), -24); swish('o_fold', ref('o4Fold'), 0.5, -28); hiss('o_dip', ref('o4Dip'), 0.9, -27);
  // essence
  rise('e_heat', ref('e5Heat'), 0.6, -28, '달굼'); clank('e_hit', ref('e5Hit'), -24); hiss('e_cool', ref('e5Cool'), 1.0, -26, '빨리 식힘'); tick('e_trap', ref('e5Trap'), 294, -27, '탄소가 갇힘');
  // heat
  rise('h_deg', ref('h6Deg'), 1.0, -27, '천 도로 달궈짐');
  add('h_slip', ref('h6Slip'), 'tone', {freq: 262, dur: 0.6, glide_to: 330, gain_db: -28}, '원자 층이 미끄러짐');
  clank('h_cold', ref('h7Hard'), -24, '차가운 쇠를 침');
  crack('h_crack', ref('h7Crack'));
  clank('h_hot', ref('h7Hot', 0.3), -25, '뜨거운 쇠를 침(갈라지지 않음)');
  // hammer
  clank('m_hit1', ref('m8Hammer'), -22); clank('m_hit2', ref('m8Void'), -23); clank('m_hit3', ref('m8Fill'), -23);
  add('m_grain', ref('m9Grain'), 'tick', {freq: 523, decay: 0.05, gain_db: -29, repeat: 8, interval: 0.07}, '알갱이가 잘게 다시 짜임');
  // fold
  swish('f_fold', ref('f10Fold'), 0.7, -26, '반으로 접음'); clank('f_join', ref('f10Join'), -23, '두들겨 붙임');
  add('f_slag', ref('f11Out'), 'tick', {freq: 220, decay: 0.08, gain_db: -27, repeat: 4, interval: 0.12}, '슬래그가 밀려남');
  add('f_double', ref('f11Double'), 'tone', {freq: 196, dur: 1.0, glide_to: 392, gain_db: -28}, '층이 두 배씩 늘어남');
  tick('f_many', ref('f12Many'), 440, -26, '3만 층');
  fall('f_twenty', ref('f12Twenty'), 0.8, -28, '더 접어도 나아지지 않음');
  // quench
  rise('q_red', ref('q13Red'), 0.7, -28, '벌겋게 달군 쇠');
  hiss('q_water', ref('q14Water'), 1.5, -23, '물에 담금');
  tick('q_trap', ref('q14Trap'), 294, -26, '탄소가 갇힘');
  add('q_twist', ref('q15Twist'), 'tone', {freq: 330, dur: 0.8, glide_to: 247, gain_db: -27}, '짜임이 비틀림');
  hiss('q_fast', ref('q16Water'), 0.8, -25, '물: 빨리 식음'); crack('q_crack', ref('q16Crack'), -26, '잔금');
  add('q_oil', ref('q17Oil'), 'noise', {dur: 1.6, low: 120, high: 400, attack: 0.05, release: 1.2, gain_db: -28}, '기름: 천천히 식음(낮은 지글거림)');
  // clay
  tick('c_edge', ref('c18Edge'), 440, -27, '날: 얇은 진흙'); tick('c_back', ref('c18Back'), 294, -27, '등: 두꺼운 진흙');
  hiss('c_dip', ref('c18Fast'), 1.0, -25, '날만 빨리 식음');
  add('c_curve', ref('c19Swell'), 'tone', {freq: 220, dur: 1.2, glide_to: 330, gain_db: -27}, '칼이 휨');
  // temper
  crack('t_break', ref('t20Break', -0.1), -22, '유리처럼 깨짐');
  rise('t_warm', ref('t21Warm'), 1.0, -28, '200도쯤으로 다시 데움');
  tick('t_tough', ref('t21Tough'), 392, -27, '질겨짐');
  // close
  rise('z_heat', ref('z22Heat'), 0.6, -29, '달굼'); hiss('z_cool', ref('z22Cool'), 0.9, -28, '빨리 식힘');
  return ev;
}
