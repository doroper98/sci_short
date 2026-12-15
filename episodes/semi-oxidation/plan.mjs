// 102 반도체 공정 2 산화 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(천도 · 천구백오십오년 · 불쑨물 · 백나노미터 · 사십사나노미터 · 일쩡한 · 천구백육십오년 · 갈쌕 · 천구백칠씹년대 · 이천칠년 — 대본의 tts).
let CACHE = null;
export const HOOK = {grow: 1.9, dMax: 300};      // 결과 먼저: 0 → 1.9초에 산화막 0 → 300 nm(빨리 감기), 간섭색이 차례로 바뀐다
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 0초 = 포스터 + 맨 웨이퍼. 0~1.9초 산화막이 자라 색이 바뀌고(결과 먼저), s01 끝에서 맨 웨이퍼로 되감기며 머리글로 접힌다.
    h1Hot: w('s01', '천도'), h1Ox: w('s01', '산화막을'), morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin — 상온의 공기: 원자 몇 층에서 멈춤
    o2: S('s02').start, o2Air: w('s02', '공기'), o2Ox: w('s02', '산화규소'), o2Stop: w('s02', '멈춥니다'), o2End: S('s02').end,
    // history — 1955 수증기 사고 → 가림막
    y3: S('s03').start, y3Bell: w('s03', '벨'), y3Fur: w('s03', '가열로에'), y3Steam: w('s03', '수증기가'), y3Cover: w('s03', '덮였습니다'),
    y4: S('s04').start, y4B: w('s04', '붕소'), y4Block: w('s04', '통과시키지'), y4Win: w('s04', '창을'), y4In: w('s04', '넣을'), y4End: S('s04').end,
    // essence — 아탈라(관측) → 설명 모형
    e5: S('s05').start, e5Who: w('s05', '아탈라는'), e5Ox: w('s05', '산화막이'), e5Trap: w('s05', '함정을'), e5Less: w('s05', '줄인다는'), e5End: S('s05').end,
    e6: S('s06').start, e6Coat: w('s06', '덧바른'), e6Conv: w('s06', '바꾼'), e6Join: w('s06', '잇습니다'), e6End: S('s06').end,
    // furnace
    f7: S('s07').start, f7Load: w('s07', '백'), f7Temp: w('s07', '팔백도에서'), f7Tube: w('s07', '석영관에'),
    f8: S('s08').start, f8O2: w('s08', '산소'), f8Dry: w('s08', '건식'), f8H2o: w('s08', '수증기를'), f8Wet: w('s08', '습식'), f8End: S('s08').end,
    // grow
    g9: S('s09').start, g9Hot: w('s09', '뜨거워야'), g9Thru: w('s09', '뚫고'), g9Edge: w('s09', '경계에서'), g9React: w('s09', '반응합니다'),
    g10: S('s10').start, g10Bot: w('s10', '아래에서'), g10Down: w('s10', '내려갑니다'),
    g11: S('s11').start, g11Vol: w('s11', '부피가'), g11Up: w('s11', '솟습니다'),
    g12: S('s12').start, g12Tot: w('s12', '백나노미터'), g12Si: w('s12', '사십사나노미터'), g12End: S('s12').end,
    // rate
    r13: S('s13').start, r13Lin: w('s13', '일쩡한'), r13Thick: w('s13', '두꺼워지면'), r13Slow: w('s13', '느려집니다'),
    r14: S('s14').start, r14Year: w('s14', '천구백육십오년'), r14One: w('s14', '하나의'), r14End: S('s14').end,
    // wetdry
    d15: S('s15').start, d15Dry: w('s15', '건식은'), d15Wet: w('s15', '습식은'), d15End: S('s15').end,
    d16: S('s16').start, d16Many: w('s16', '수백'),
    d17: S('s17').start, d17Less: w('s17', '덜'), d17Dry: w('s17', '건식으로'),
    d18: S('s18').start, d18Int: w('s18', '간섭해'), d18Brown: w('s18', '갈쌕'), d18Violet: w('s18', '보라'), d18Blue: w('s18', '파랑으로'), d18End: S('s18').end,
    // gate
    t19: S('s19').start, t19Gate: w('s19', '게이트'), t19Field: w('s19', '전기장은'), t19Block: w('s19', '막습니다'),
    t20: S('s20').start, t20Y70: w('s20', '천구백칠씹년대'), t20Y00: w('s20', '이천년대'), t20Five: w('s20', '다섯'),
    t21: S('s21').start, t21Leak: w('s21', '뚫고'), t21Y07: w('s21', '이천칠년'), t21Hf: w('s21', '하프늄'),
    t22: S('s22').start, t22Thin: w('s22', '얇은'), t22End: S('s22').end,
    // close
    z23: S('s23').start, z23Coat: w('s23', '덧바른'), end: tl.duration,
  };
  const sc = id => tl.scenes.find(x => x.id === id);
  for (const id of ['hook', 'origin', 'history', 'essence', 'furnace', 'grow', 'rate', 'wetdry', 'gate', 'close']) p['sc_' + id] = sc(id);
  // grow: 분자가 경계에 닿아 반응하는 시각(2D 섬광·소리·두께가 같은 목록) — 0.55초마다 하나, s09 '경계에서'부터 s11 끝까지
  p.react = [];
  for (let t = p.g9Edge - 0.2; t < S('s11').end - 0.2; t += 0.55) p.react.push(+t.toFixed(3));
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // hook — 결과 먼저: 막이 자라는 1.9초(빨리 감기) 동안 낮은 웅웅임이 오르고, s01 끝의 되감기
  add('h_grow', 0.0, 'tone', {freq: 110, dur: HOOK.grow, glide_to: 196, attack: 0.03, release: 0.3, gain_db: -26}, '훅 — 가열로 속 산화막이 자라는 1.9초(빨리 감기, 색이 바뀜)');
  add('h_hum', 0.0, 'env_noise', {points: [[0, 0.0], [0.06, 1.0], [1.8, 0.8], [2.2, 0.0]], low: 120, high: 400, gain_db: -30}, '가열 — 뜨거운 관의 낮은 소리');
  add('h_heat', p.h1Hot, 'tick', {freq: 262, decay: 0.1, gain_db: -28}, '이름표 — 약 1,000 °C');
  add('h_rewind', p.morph[0], 'whoosh', {dur: 0.9, f_start: 500, f_end: 180, q: 1.3, gain_db: -31}, '되감기 — 맨 웨이퍼로');
  // origin
  add('o_air', p.o2Air, 'whoosh', {dur: 1.2, f_start: 220, f_end: 420, q: 1.2, gain_db: -33}, '공기 속 산소 분자가 내려앉음');
  add('o_layer', p.o2Ox, 'tick', {freq: 330, decay: 0.08, gain_db: -27, repeat: 2, interval: 0.6}, '겉 원자 층이 산화규소로 바뀜(두 층)');
  add('o_stop', p.o2Stop, 'tone', {freq: 196, dur: 0.8, glide_to: 147, gain_db: -31}, '더 자라지 않고 멈춤 — 분자가 튕겨 나감');
  // history
  add('y_1955', p.y3, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '연표 1955');
  add('y_coil', p.y3Fur, 'tone', {freq: 131, dur: 1.4, glide_to: 175, gain_db: -32, attack: 0.3}, '가열로 코일이 달궈짐');
  add('y_steam', p.y3Steam, 'noise', {dur: 1.2, low: 250, high: 650, attack: 0.05, release: 0.5, gain_db: -31}, '수증기가 섞여 듦(쉿)');
  add('y_cover', p.y3Cover, 'swell', {freqs: [196, 294], dur: 1.4, attack: 0.2, gain_db: -32}, '웨이퍼 겉이 막으로 덮임 — 색이 바뀜');
  add('y_block', p.y4Block, 'tick', {freq: 175, decay: 0.06, gain_db: -28, repeat: 4, interval: 0.22}, '붕소가 막에 막혀 멈춤');
  add('y_win', p.y4Win, 'tone', {freq: 220, dur: 0.6, glide_to: 294, gain_db: -31}, '막에 창이 열림');
  add('y_in', p.y4In, 'tone', {freq: 147, dur: 1.2, glide_to: 110, gain_db: -31}, '창으로 들어간 붕소가 규소 속 영역을 만듦');
  // essence
  add('e_trap', p.e5Trap, 'tick', {freq: 98, decay: 0.15, click: 0.2, gain_db: -25, repeat: 3, interval: 0.35}, '겉면의 함정에 전자가 붙잡힘');
  add('e_free', p.e5Less, 'swell', {freqs: [220, 330], dur: 1.4, attack: 0.15, gain_db: -32}, '산화막이 생기자 전자가 막힘 없이 흐름');
  add('e_coat', p.e6Coat, 'tick', {freq: 175, decay: 0.12, gain_db: -27}, '덧바른 막 — 틈');
  add('e_join', p.e6Join, 'tone', {freq: 196, dur: 1.0, glide_to: 262, gain_db: -31}, '끊긴 결합이 이어짐');
  // furnace
  add('f_load', p.f7Load, 'tone', {freq: 110, dur: 1.6, glide_to: 147, gain_db: -31, attack: 0.2}, '웨이퍼 받침이 관 속으로 올라감');
  add('f_heat', p.f7Temp, 'tone', {freq: 131, dur: 1.4, glide_to: 196, gain_db: -32, attack: 0.3}, '온도계 800 → 1,200 °C');
  add('f_o2', p.f8O2, 'noise', {dur: 1.4, low: 300, high: 650, attack: 0.1, release: 0.4, gain_db: -33}, '산소 기체가 흘러 듦');
  add('f_h2o', p.f8H2o, 'noise', {dur: 1.4, low: 200, high: 500, attack: 0.1, release: 0.4, gain_db: -32}, '수증기가 흘러 듦');
  // grow
  p.react.forEach((t, i) => add(`g_react${i + 1}`, t, 'tick', {freq: 330, decay: 0.05, gain_db: -31}, `분자가 경계에서 규소와 반응 ${i + 1}`));
  add('g_down', p.g10Down - 0.3, 'tone', {freq: 165, dur: 1.2, glide_to: 123, gain_db: -31}, '경계가 규소 속으로 내려감');
  add('g_up', p.g11Up - 0.3, 'tone', {freq: 165, dur: 1.0, glide_to: 220, gain_db: -31}, '막 윗면이 솟음');
  add('g_100', p.g12Tot, 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '자 — 100 nm');
  add('g_44', p.g12Si, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '자 — 그중 44 nm 는 원래 규소 자리');
  // rate
  add('r_lin', p.r13Lin, 'tone', {freq: 196, dur: 1.0, gain_db: -32}, '곧은 구간 — 일정한 빠르기');
  add('r_slow', p.r13Slow, 'tone', {freq: 196, dur: 1.4, glide_to: 131, gain_db: -32}, '휘는 구간 — 느려짐');
  add('r_1965', p.r14Year, 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '연표 1965');
  add('r_eq', p.r14One, 'swell', {freqs: [196, 294], dur: 1.2, attack: 0.15, gain_db: -33}, '두 구간을 한 식으로');
  // wetdry
  add('d_clock', p.d15, 'tone', {freq: 147, dur: Math.max(1.0, p.d15End - p.d15 - 0.3), glide_to: 196, gain_db: -33, attack: 0.3, release: 0.4}, '같은 시계 0 → 60분, 두 막이 자람');
  add('d_dry', p.d15Dry, 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '건식 약 60 nm');
  add('d_wet', p.d15Wet, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '습식 약 400 nm');
  add('d_many', p.d16Many, 'tick', {freq: 330, decay: 0.05, gain_db: -30, repeat: 5, interval: 0.15}, '막 속에 녹아든 물 분자');
  add('d_less', p.d17Less, 'tick', {freq: 175, decay: 0.1, gain_db: -28}, '덜 촘촘한 습식 막');
  add('d_brown', p.d18Brown, 'tick', {freq: 220, decay: 0.08, gain_db: -29}, '간섭색 — 갈색');
  add('d_violet', p.d18Violet, 'tick', {freq: 262, decay: 0.08, gain_db: -29}, '간섭색 — 보라');
  add('d_blue', p.d18Blue, 'tick', {freq: 330, decay: 0.08, gain_db: -29}, '간섭색 — 파랑');
  // gate
  add('t_on', p.t19Gate, 'tone', {freq: 196, dur: 0.6, glide_to: 262, gain_db: -31}, '게이트 켬 — 전류가 흐름');
  add('t_block', p.t19Block, 'tick', {freq: 147, decay: 0.12, gain_db: -27, repeat: 2, interval: 0.4}, '전자가 산화막에 막힘');
  add('t_thin', p.t20Y70, 'tone', {freq: 220, dur: Math.max(1.0, p.t20Five - p.t20Y70), glide_to: 330, gain_db: -32, attack: 0.2}, '게이트 산화막이 얇아짐(100 nm → 원자 다섯 층)');
  add('t_leak', p.t21Leak, 'tick', {freq: 440, decay: 0.04, gain_db: -30, repeat: 5, interval: 0.25}, '전자가 얇은 막을 뚫고 샘');
  add('t_hf', p.t21Hf, 'swell', {freqs: [165, 247], dur: 1.4, attack: 0.2, gain_db: -32}, '하프늄 산화물 막으로 바뀜 — 새는 전자가 멈춤');
  add('t_thin2', p.t22Thin, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '맞닿는 자리의 얇은 산화규소 층');
  // close
  add('z_end', p.z23 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}
