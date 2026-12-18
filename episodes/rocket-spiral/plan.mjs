// 113 로켓 나선 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 이단 · 발싸 · 물쭐기 · 물빵울 · 점무니 · 이백사십 …).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// '소리에 맞춰 치는' 움직임(뿜는 박자, 표시가 켜지는 순간, 2단이 위를 지나는 순간)은 모두 이 파일이 정한 같은 시각을 쓴다 —
// 화면은 그 시각에 가장 밝고(봉우리), 소리는 그 시각에 난다. 반 박자 어긋남이 생기지 않게 두 곳에서 따로 계산하지 않는다.
let CACHE = null;
// spin s09: 2단이 도는 빠르기(설명 모형, 실제 값은 확인 못 함) — 내보내는 쪽이 화면 위(12시)를 지날 때마다 눈금이 켜지고 톡.
export const SPIN = {rev_per_s: 0.25, phase0_deg: -30};
// s13 뿜었다 멈추기: 한 바퀴에 세 번(설명 모형). 첫 뿜음은 '점무니를' 낱말 + PUFF0 초, 그 뒤 일정한 간격(다음 장면 전까지, 많아야 count 번).
export const PUFF0 = 0.3;
export const PUFF = {rev_per_s: 0.35, per_rev: 3, count: 9, width_s: 0.035};
// s11 표시: '먼저' 낱말부터 번호 표시 여섯 개가 하나씩 켜진다(소리도 같은 덧붙인 초).
export const MARK0 = 0.0, MARK_DT = 0.42;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저(실제보다 빠르게): 0초 이미 자란 나선(썸네일) → 돌며 커지고 하늘을 가로지름. s01 이 끝나면 포스터 글이 머리글로.
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Dawn: w('o2Dawn', 's02', '새벽'), o2Oahu: w('o2Oahu', 's02', '오아후와'), o2Maui: w('o2Maui', 's02', '마우이의'), o2Rise: w('o2Rise', 's02', '떠올랐습니다'),
    o3: S('s03').start, o3Two: w('o3Two', 's03', '두 시간쯤'), o3Cal: w('o3Cal', 's03', '캘리포니아에서'), o3Launch: w('o3Launch', 's03', '발싸되었습니다'), o3End: S('s03').end,
    o4: S('s04').start, o4Keck: w('o4Keck', 's04', '켁'), o4Upper: w('o4Upper', 's04', '위쪽 단이'), o4Dump: w('o4Dump', 's04', '버린'), o4End: S('s04').end,
    // stage
    s5: S('s05').start, s5Two: w('s5Two', 's05', '두 단으로'), s5Upper: w('s5Upper', 's05', '위쪽의'), s5Sat: w('s5Sat', 's05', '위성을'), s5Push: w('s5Push', 's05', '밀어'),
    s6: S('s06').start, s6Done: w('s6Done', 's06', '일을'), s6Engine: w('s6Engine', 's06', '엔진을'), s6Slow: w('s6Slow', 's06', '속도를'), s6Sea: w('s6Sea', 's06', '사람이'), s6Down: w('s6Down', 's06', '내려옵니다'),
    s7: S('s07').start, s7Tank: w('s7Tank', 's07', '탱크에'), s7Vent: w('s7Vent', 's07', '내보내면'), s7Boil: w('s7Boil', 's07', '끓으며'), s7Cool: w('s7Cool', 's07', '식어'),
    s7Freeze: w('s7Freeze', 's07', '얼어붙은'), s7Ice: w('s7Ice', 's07', '얼음 알갱이가'), s7End: S('s07').end,
    // essence
    e8: S('s08').start, e8Spin: w('e8Spin', 's08', '돌고'), e8Straight: w('e8Straight', 's08', '곧게'), e8Spray: w('e8Spray', 's08', '뿌려'), e8Pattern: w('e8Pattern', 's08', '무니입니다'), e8End: S('s08').end,
    // spin
    k9: S('s09').start, k9Body: w('k9Body', 's09', '몸통이'), k9Out: w('k9Out', 's09', '내보내는'), k9Change: w('k9Change', 's09', '바뀝니다'),
    k10: S('s10').start, k10Push: w('k10Push', 's10', '더 밀어'), k10First: w('k10First', 's10', '처음'), k10Straight: w('k10Straight', 's10', '곧게'),
    k11: S('s11').start, k11First: w('k11First', 's11', '먼저'), k11Far: w('k11Far', 's11', '멀리'), k11Late: w('k11Late', 's11', '나중'), k11Near: w('k11Near', 's11', '가까이'),
    k11Each: w('k11Each', 's11', '저마다'), k11Join: w('k11Join', 's11', '이으면'), k11Spiral: w('k11Spiral', 's11', '나선이'), k11End: S('s11').end,
    // sprinkler
    p12: S('s12').start, p12Spr: w('p12Spr', 's12', '스프링클러를'), p12Stream: w('p12Stream', 's12', '물쭐기는'), p12Curve: w('p12Curve', 's12', '휘어'), p12Drop: w('p12Drop', 's12', '물빵울'), p12Straight: w('p12Straight', 's12', '곧게'), p12End: S('s12').end,
    p13: S('s13').start, p13Dots: w('p13Dots', 's13', '점무니를'), p13Puff: w('p13Puff', 's13', '뿜었다'), p13Stop: w('p13Stop', 's13', '멈추기를'), p13Repeat: w('p13Repeat', 's13', '되풀이한'), p13End: S('s13').end,
    // sky
    y14: S('s14').start, y14Still: w('y14Still', 's14', '멈춰'), y14Alt: w('y14Alt', 's14', '이백사십'), y14Speed: w('y14Speed', 's14', '초속'), y14Fly: w('y14Fly', 's14', '날아갑니다'),
    y15: S('s15').start, y15Same: w('y15Same', 's15', '빠르기를'), y15Ground: w('y15Ground', 's15', '땅에서'), y15Whole: w('y15Whole', 's15', '통째로'), y15Grow: w('y15Grow', 's15', '커집니다'),
    // shadow
    d16: S('s16').start, d16Sun: w('d16Sun', 's16', '해가'), d16Dark: w('d16Dark', 's16', '캄캄했는데'), d16Light: w('d16Light', 's16', '무슨 빛을'),
    d17: S('s17').start, d17Shadow: w('d17Shadow', 's17', '그림자'), d17High: w('d17High', 's17', '높이'), d17Horizon: w('d17Horizon', 's17', '지평선'), d17First: w('d17First', 's17', '먼저 닿습니다'),
    d18: S('s18').start, d18Alt: w('d18Alt', 's18', '이백사십'), d18Sun: w('d18Sun', 's18', '햇빛 속에'), d18Dark: w('d18Dark', 's18', '어두운'), d18Bright: w('d18Bright', 's18', '밝게'), d18End: S('s18').end,
    // cases
    c19: S('s19').start, c19Y22: w('c19Y22', 's19', '이천이십이년'), c19Y23: w('c19Y23', 's19', '이천이십삼년'), c19Same: w('c19Same', 's19', '같은'),
    c20: S('s20').start, c20Pac: w('c20Pac', 's20', '태평양'), c20Dump: w('c20Dump', 's20', '버리고'), c20Sea: w('c20Sea', 's20', '바다로'), c20Many: w('c20Many', 's20', '여러 번'),
    c21: S('s21').start, c21Space: w('c21Space', 's21', '우주의'), c21Not: w('c21Not', 's21', '아니며'), c21Air: w('c21Air', 's21', '공기'), c21Hot: w('c21Hot', 's21', '뜨거워지며'), c21Gone: w('c21Gone', 's21', '사라집니다'),
    // close
    z22: S('s22').start, z22Spin: w('z22Spin', 's22', '돌고'), end: tl.duration,
  };
  // spin s09~s11: 내보내는 쪽의 각도 θ(t) = θ0 + 2π·rev·(t − k9). 위(12시, 90°)를 지나는 순간 = 눈금이 켜지는 봉우리 = 소리.
  // s11 '먼저' 0.3초 전부터 장면 끝까지 '한 순간을 멈춰' 본다(쪽지로 알림) — 그 동안은 지나는 순간이 없다.
  p.freeze = p.k11First - 0.3;
  p.topPasses = [];
  { const w0 = SPIN.phase0_deg, rv = SPIN.rev_per_s;
    for (let k = 0; k < 40; k++) { const t = p.k9 + ((90 - w0) / 360 + k) / rv; if (t >= Math.min(p.freeze, p.k10 + 0.1)) break; if (t > p.k9 + 0.2) p.topPasses.push(t); } }   // 눈금 계기가 보이는 동안(s09)만
  // s11 번호 표시 여섯 개
  p.marks = []; for (let k = 0; k < 6; k++) p.marks.push(p.k11First + MARK0 + k * MARK_DT);
  // s13 뿜음: '뿜었다'부터 PUFF.count 번, 한 바퀴에 per_rev 번
  p.puffDt = 1 / (PUFF.rev_per_s * PUFF.per_rev);
  p.puffs = []; for (let k = 0; k < PUFF.count; k++) { const t = p.p13Dots + PUFF0 + k * p.puffDt; if (t > S('s14').start - 0.3) break; p.puffs.push(t); }   // 장면이 바뀌기 전까지만
  p.refs = R;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). at 은 낱말 참조(R) 또는 0초 근처 절대값. */
export function sounds(p) {
  const ev = [], R = p.refs;
  const ref = (key, off = 0) => ({...R[key], offset: +((R[key].offset || 0) + off).toFixed(3)});
  const add = (id, at, kind, params, means) => ev.push({id, at: typeof at === 'number' ? +at.toFixed(3) : at, kind, params, means});
  const tick = (id, at, freq, means, gain = -27, decay = 0.1) => add(id, at, 'tick', {freq, decay, gain_db: gain}, means);
  const hiss = (id, at, dur, means, gain = -30, low = 220, high = 640) => add(id, at, 'env_noise', {points: [[0, 0], [Math.min(0.3, dur / 3), 1], [Math.max(0.35, dur - 0.4), 0.8], [dur, 0]], low, high, gain_db: gain}, means);
  // hook — 0초에 첫 소리(0.3초 안): 알갱이가 퍼지는 낮은 쉿 소리(진공이라 실제로는 소리가 없다 — 설명용)
  hiss('h_spray', 0.0, 4.5, '나선이 돌며 퍼짐(설명용 — 우주에는 소리가 없다)', -26, 160, 520);
  add('h_glow', 0.0, 'tone', {freq: 196, dur: 2.2, glide_to: 247, gain_db: -30}, '하늘에 빛나는 나선(낮은 음)');
  // origin
  tick('o_dawn', ref('o2Dawn'), 262, '새벽 시각');
  tick('o_oahu', ref('o2Oahu'), 330, '오아후 표시', -28);
  tick('o_maui', ref('o2Maui'), 392, '마우이 표시', -28);
  add('o_rise', ref('o2Rise'), 'tone', {freq: 220, dur: 0.9, glide_to: 330, gain_db: -28}, '나선이 떠오름');
  add('o_rewind', ref('o3Two'), 'tone', {freq: 392, dur: 0.8, glide_to: 196, gain_db: -28}, '시계를 두 시간 앞으로 되돌림');
  add('o_launch', ref('o3Launch'), 'whoosh', {dur: 1.1, f_start: 90, f_end: 360, q: 1.1, gain_db: -24}, '캘리포니아에서 로켓 발사');
  tick('o_keck', ref('o4Keck'), 294, '켁 천문대 표시');
  // stage
  tick('s_two', ref('s5Two'), 262, '두 단 이름표', -28);
  add('s_sep', ref('s5Upper'), 'noise', {dur: 0.12, low: 150, high: 500, attack: 0.002, release: 0.08, gain_db: -24}, '1단이 떨어져 나감');
  add('s_burn', ref('s5Upper', 0.15), 'env_noise', {points: [[0, 0], [0.2, 1], [2.2, 0.8], [2.6, 0]], low: 70, high: 260, gain_db: -27}, '2단 엔진 점화(낮은 우르릉)');
  tick('s_fair', ref('s5Sat'), 330, '덮개가 열림', -27);
  add('s_rel', ref('s5Push', 0.3), 'tone', {freq: 262, dur: 0.6, glide_to: 392, gain_db: -28}, '위성이 떨어져 나가 궤도로');
  add('s_flip', ref('s6Engine', -0.9), 'whoosh', {dur: 0.9, f_start: 200, f_end: 120, q: 1.4, gain_db: -28}, '2단이 뒤로 돌아섬');
  add('s_deorbit', ref('s6Slow'), 'env_noise', {points: [[0, 0], [0.2, 1], [1.4, 0.8], [1.8, 0]], low: 70, high: 260, gain_db: -26}, '엔진을 다시 켜 속도를 줄임');
  add('s_down', ref('s6Sea'), 'tone', {freq: 330, dur: 1.4, glide_to: 165, gain_db: -28}, '바다로 떨어지는 길(내려가는 음)');
  hiss('s_vent', ref('s7Vent'), 3.2, '탱크의 연료를 내보냄', -27);
  add('s_boil', ref('s7Boil'), 'tick', {freq: 523, decay: 0.04, gain_db: -30, repeat: 6, interval: 0.07}, '진공에서 끓음(작은 거품 소리)');
  add('s_cool', ref('s7Cool'), 'tone', {freq: 440, dur: 0.9, glide_to: 262, gain_db: -29}, '식음(내려가는 음)');
  tick('s_ice', ref('s7Ice'), 587, '얼음 알갱이', -27, 0.16);
  // essence
  add('e_spin', ref('e8Spin'), 'whoosh', {dur: 1.0, f_start: 140, f_end: 280, q: 1.2, gain_db: -28}, '2단이 돎');
  tick('e_straight', ref('e8Straight'), 392, '곧게 날아가는 알갱이 표시');
  hiss('e_spray', ref('e8Spray'), 2.0, '알갱이를 뿌림', -29);
  add('e_pattern', ref('e8Pattern'), 'tone', {freq: 262, dur: 1.0, glide_to: 330, gain_db: -27}, '나선 무늬');
  // spin — 내보내는 쪽이 위(12시)를 지날 때마다(화면 눈금이 가장 밝은 순간)
  p.topPasses.forEach((t, k) => add('k_top' + k, ref('k9Body', t - p.k9Body), 'tick', {freq: 330, decay: 0.08, gain_db: -30}, `내보내는 쪽이 위를 지남 ${k + 1}`));
  tick('k_push', ref('k10Push'), 220, '더 밀어 주는 것이 없음', -28);
  add('k_straight', ref('k10Straight'), 'tone', {freq: 294, dur: 0.6, gain_db: -29}, '곧게 나아감(곧은 음)');
  add('k_freeze', ref('k11First', -0.3), 'noise', {dur: 0.1, low: 200, high: 600, attack: 0.002, release: 0.06, gain_db: -28}, '한 순간을 멈춤');
  p.marks.forEach((t, k) => add('k_mark' + k, ref('k11First', MARK0 + k * MARK_DT), 'tick', {freq: 262 + k * 40, decay: 0.08, gain_db: -28}, `번호 표시 ${k + 1}`));
  add('k_join', ref('k11Join'), 'tone', {freq: 220, dur: 1.2, glide_to: 392, gain_db: -27}, '자리들을 이어 나선');
  // sprinkler
  hiss('p_water', ref('p12Spr', -0.2), 5.5, '스프링클러 물 뿌리는 소리(낮게)', -31, 200, 650);
  tick('p_stream', ref('p12Stream'), 330, '물줄기 표시', -28);
  tick('p_drop', ref('p12Drop'), 440, '물방울 하나 표시', -28);
  p.puffs.forEach((t, k) => add('p_puff' + k, ref('p13Dots', PUFF0 + k * p.puffDt), 'noise', {dur: 0.09, low: 180, high: 560, attack: 0.004, release: 0.07, gain_db: -27}, `연료를 뿜음 ${k + 1}`));
  // sky
  tick('y_alt', ref('y14Alt'), 262, '고도 표시');
  add('y_speed', ref('y14Speed'), 'whoosh', {dur: 1.2, f_start: 120, f_end: 300, q: 1.2, gain_db: -27}, '초속 약 8 km 로 날아감');
  tick('y_same', ref('y15Same'), 330, '알갱이도 같은 빠르기', -28);
  add('y_cross', ref('y15Whole'), 'whoosh', {dur: 1.6, f_start: 110, f_end: 240, q: 1.2, gain_db: -28}, '나선이 하늘을 가로지름');
  // shadow
  add('d_sun', ref('d16Sun'), 'tone', {freq: 262, dur: 1.0, glide_to: 330, gain_db: -29}, '햇빛 줄이 뻗음');
  tick('d_dark', ref('d16Dark'), 196, '땅은 캄캄함(낮은 음)');
  tick('d_shadow', ref('d17Shadow'), 165, '지구 그림자', -27, 0.14);
  add('d_rise', ref('d17High'), 'tone', {freq: 196, dur: 1.4, glide_to: 392, gain_db: -28}, '높이 올라감(오르는 음)');
  tick('d_line', ref('d17First'), 494, '햇빛이 먼저 닿음', -27, 0.14);
  tick('d_alt', ref('d18Alt'), 330, '나선의 높이 표시', -28);
  add('d_bright', ref('d18Bright'), 'tone', {freq: 330, dur: 1.0, glide_to: 440, gain_db: -28}, '밝게 떠오름');
  // cases
  tick('c_y22', ref('c19Y22'), 330, '2022년 사례', -27);
  tick('c_y23', ref('c19Y23'), 392, '2023년 사례', -27);
  add('c_tracks', ref('c20Pac'), 'tone', {freq: 294, dur: 1.4, glide_to: 196, gain_db: -29}, '태평양 위 2단의 길');
  add('c_sea', ref('c20Sea'), 'noise', {dur: 0.14, low: 120, high: 400, attack: 0.003, release: 0.1, gain_db: -26}, '바다로 떨어짐');
  add('c_not', ref('c21Not'), 'noise', {dur: 0.1, low: 200, high: 600, attack: 0.002, release: 0.06, gain_db: -27}, '소용돌이가 아님(지움)');
  hiss('c_burn', ref('c21Hot', -0.2), 2.0, '알갱이가 공기 속에서 뜨거워져 사라짐', -28, 250, 680);
  // close
  hiss('z_spray', ref('z22Spin', -0.4), 3.0, '나선(맺음)', -30, 160, 520);
  return ev;
}
