// 101 반도체 공정 1 웨이퍼 — 같은 시계. 장면(scenes.mjs)이 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(삼십센티미터 · 천구백심늉년 · 결쩡 · 불쑨물 · 구십팔퍼센트 · 증뉴해 · 천백도가 · 십억 · 천사백도가 · 철싸로 — 대본의 tts).
let CACHE = null;
export const FLINT = {n: 3, period: 0.5};    // origin: 부싯돌을 세 번 친다(0.5초마다) — 불똥과 딸깍이 같은 시각
export const ELECTRON = {period: 2.2};       // essence ③: 전자가 2.2초에 한 번 건너가고, 절반(경계)에서 흩어진다
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 0초 = 포스터 + 이미 닦인 웨이퍼(결과 먼저). s01 끝에서 머리글로 접힌다.
    h1Num: w('s01', '십억'), morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Chip: w('s02', '칩은'), o2Ruler: w('s02', '삼십센티미터'),
    o3: S('s03').start, o3Name: w('s03', '웨이퍼라'), o3Snack: w('s03', '과자를'),
    o4: S('s04').start, o4Crust: w('s04', '지각에서'), o4O: w('s04', '산소'),
    o5: S('s05').start, o5Si: w('s05', '실리콘은'), o5Flint: w('s05', '부시똘을'), o5Silex: w('s05', '실렉스'),
    // history
    y6: S('s06').start, y6Year: w('s06', '천구백심늉년'), y6Who: w('s06', '초크랄스키는'), y6Pull: w('s06', '끌어올리는'),
    y7: S('s07').start, y7Year: w('s07', '천구백오십년'), y7Bell: w('s07', '벨'), y7Grow: w('s07', '길렀습니다'),
    // essence
    e8: S('s08').start, e8Pure: w('s08', '순수한'), e8Seed: w('s08', '씨앗'), e8One: w('s08', '하나의'), e8End: S('s08').end,
    e9: S('s09').start, e9Dope: w('s09', '불쑨물도'), e9Many: w('s09', '수백만'), e9Less: w('s09', '훨씬'),
    e10: S('s10').start, e10Edge: w('s10', '어긋난'), e10El: w('s10', '전자'), e10Bad: w('s10', '고르게'), e10End: S('s10').end,
    // purify
    u11: S('s11').start, u11Sand: w('s11', '이산화규소를'), u11Arc: w('s11', '전기로에서'), u11Pct: w('s11', '구십팔퍼센트'),
    u12: S('s12').start, u12Hcl: w('s12', '염화수소와'), u12Liq: w('s12', '액체로'), u12Dist: w('s12', '증뉴해'), u12Off: w('s12', '떼어'),
    u13: S('s13').start, u13Gas: w('s13', '증기를'), u13Hot: w('s13', '천백도가'), u13Layer: w('s13', '겹겹이'),
    u14: S('s14').start, u14Num: w('s14', '십억'), u14Poly: w('s14', '다결쩡입니다'), u14End: S('s14').end,
    // pull
    c15: S('s15').start, c15Cru: w('s15', '석영'), c15Hot: w('s15', '천사백도가'), c15Melt: w('s15', '녹입니다'),
    c16: S('s16').start, c16Seed: w('s16', '씨앗'), c16Dip: w('s16', '담그고'), c16Spin: w('s16', '돌리면서'), c16Up: w('s16', '끌어올립니다'),
    c17: S('s17').start, c17Lat: w('s17', '배열을'), c17Grow: w('s17', '아래쪽'), c17End: S('s17').end,
    // neck
    n18: S('s18').start, n18Neck: w('s18', '목을'), n18Flaw: w('s18', '흠을'), n18Out: w('s18', '바깥으로'),
    n19: S('s19').start, n19Wide: w('s19', '삼십센티미터까지'), n19Long: w('s19', '미터에'), n19Body: w('s19', '원기둥'),
    n20: S('s20').start, n20Name: w('s20', '잉곳이라'), n20One: w('s20', '처음부터'), n20End: S('s20').end,
    // slice
    l21: S('s21').start, l21Wire: w('s21', '다이아몬드'), l21Thick: w('s21', '두께'), l21Cut: w('s21', '원판으로'),
    l22: S('s22').start, l22Lap: w('s22', '갈고'), l22Etch: w('s22', '약품으로'), l22Mirror: w('s22', '거울처럼'),
    l23: S('s23').start, l23Notch: w('s23', '홈은'), l23Dir: w('s23', '방향을'), l23End: S('s23').end,
    // scale
    a24: S('s24').start, a24Chip: w('s24', '칩이'), a24Small: w('s24', '이십센티미터에서'), a24Big: w('s24', '삼십센티미터로'),
    // close
    z25: S('s25').start, end: tl.duration,
  };
  const sc = id => tl.scenes.find(x => x.id === id);
  p.flintHits = Array.from({length: FLINT.n}, (_, k) => p.o5Flint + k * FLINT.period).filter(t => t < sc('origin').end - 0.2);
  p.scatter = [];
  for (let k = 0; ; k++) { const t = p.e10El + ELECTRON.period * (k + 0.5); if (t > sc('essence').end - 0.3) break; p.scatter.push(t); }
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // hook — 닦는 앞면이 지나가는 1.8초(빨리 감기)
  add('h_polish', 0.0, 'env_noise', {points: [[0, 0.0], [0.08, 1.0], [1.7, 1.0], [1.85, 0.0]], low: 180, high: 560, gain_db: -24}, '훅 — 닦는 앞면이 거친 면을 거울면으로 바꾸는 1.8초(빨리 감기)');
  add('h_mirror', 1.8, 'swell', {freqs: [196, 294], dur: 1.6, attack: 0.1, gain_db: -32}, '거울면이 다 됨');
  add('h_num', p.h1Num, 'tick', {freq: 262, decay: 0.1, gain_db: -28}, '이름표 — 10억 개에 1개 이하');
  // origin
  add('o_chip', p.o2Chip, 'tick', {freq: 392, decay: 0.08, gain_db: -27}, '칩 한 칸 표시');
  add('o_ruler', p.o2Ruler, 'tone', {freq: 196, dur: 0.5, glide_to: 262, gain_db: -31}, '30 cm 자');
  add('o_tilt', p.o3Name - 0.1, 'whoosh', {dur: 1.0, f_start: 220, f_end: 520, q: 1.4, gain_db: -32}, '웨이퍼를 옆으로 눕혀 얇음을 보임(1초)');
  add('o_bar', p.o4Crust, 'tone', {freq: 147, dur: 1.2, glide_to: 220, gain_db: -31}, '지각 원소 막대가 자람(1.2초)');
  p.flintHits.forEach((t, i) => add(`o_flint${i + 1}`, t, 'tick', {freq: 523, decay: 0.04, click: 0.5, gain_db: -26}, `부싯돌 딸깍 ${i + 1} — 불똥`));
  // history
  add('y_1916', p.y6Year, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '연표 1916');
  add('y_pull', p.y6Pull, 'tone', {freq: 131, dur: 2.2, glide_to: 196, gain_db: -32, attack: 0.2}, '결정을 끌어올림(2.2초)');
  add('y_1950', p.y7Year, 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '연표 1950년 무렵');
  add('y_grow', p.y7Grow - 0.6, 'tone', {freq: 165, dur: 1.2, glide_to: 220, gain_db: -32}, '결정이 굵어짐(1.2초)');
  // essence
  add('e_front', p.e8Seed, 'tone', {freq: 110, dur: Math.max(1.0, p.e8End + 0.8 - p.e8Seed), glide_to: 147, gain_db: -32, attack: 0.3, release: 0.4}, '굳는 면이 내려가며 원자가 줄을 섬');
  add('e_dope', p.e9Dope, 'tick', {freq: 440, decay: 0.08, gain_db: -26}, '넣는 불순물 한 개(주황 점)');
  p.scatter.forEach((t, i) => add(`e_scatter${i + 1}`, t, 'tick', {freq: 98, decay: 0.15, click: 0.2, gain_db: -25}, `전자가 경계에서 흩어짐 ${i + 1}`));
  // purify
  add('u_arc', p.u11Arc, 'noise', {dur: Math.max(1.0, p.u12 - 0.3 - p.u11Arc), low: 150, high: 650, attack: 0.03, release: 0.3, gain_db: -31}, '전기로 아크(지직)');
  add('u_pct', p.u11Pct, 'tick', {freq: 330, decay: 0.1, gain_db: -26}, '98% 규소 덩어리');
  add('u_dist', p.u12Dist, 'whoosh', {dur: 1.2, f_start: 500, f_end: 200, q: 1.3, gain_db: -32}, '증류 — 맑은 액체가 내려감');
  add('u_off', p.u12Off, 'tick', {freq: 440, decay: 0.06, gain_db: -28, repeat: 3, interval: 0.25}, '불순물이 빠져나감');
  add('u_hot', p.u13Hot, 'tone', {freq: 147, dur: 1.0, glide_to: 196, gain_db: -31}, '막대가 1,100 °C 넘게 달궈짐');
  add('u_layer', p.u13Layer, 'swell', {freqs: [165, 247], dur: 1.6, attack: 0.3, gain_db: -33}, '규소가 막대에 겹겹이 쌓임');
  add('u_poly', p.u14Poly - 0.2, 'tick', {freq: 220, decay: 0.05, gain_db: -28, repeat: 4, interval: 0.25}, '다결정 — 알갱이 경계가 드러남');
  // pull
  add('c_melt', p.c15Melt - 0.4, 'swell', {freqs: [110, 165], dur: 1.6, attack: 0.4, gain_db: -31}, '덩어리가 녹음');
  add('c_dip', p.c16Dip, 'noise', {dur: 0.35, low: 300, high: 650, attack: 0.01, release: 0.25, gain_db: -28}, '씨앗이 녹은 규소에 닿음(쉿)');
  add('c_up', p.c16Up, 'tone', {freq: 131, dur: 1.5, glide_to: 175, gain_db: -32}, '끌어올리기 시작');
  add('c_lat', p.c17Lat, 'tone', {freq: 196, dur: 0.6, gain_db: -31}, '확대 — 원자가 씨앗 배열대로 줄을 섬');
  // neck
  add('n_flaw', p.n18Flaw, 'tick', {freq: 175, decay: 0.12, gain_db: -27}, '담글 때 생긴 흠');
  add('n_out', p.n18Out + 0.6, 'tick', {freq: 262, decay: 0.12, gain_db: -26}, '흠이 목 옆면으로 빠져나감');
  add('n_wide', p.n19 - 0.1, 'tone', {freq: 131, dur: Math.max(0.8, p.n19Wide + 0.5 - p.n19 + 0.1), glide_to: 196, gain_db: -31}, '어깨를 넓혀 지름 30 cm');
  add('n_scale', p.n19Long - 0.2, 'whoosh', {dur: 1.0, f_start: 200, f_end: 450, q: 1.3, gain_db: -32}, '사람 옆의 2 m 잉곳으로');
  add('n_one', p.n20One, 'tone', {freq: 220, dur: Math.max(0.8, p.n20End - p.n20One), glide_to: 165, gain_db: -32, attack: 0.2}, '추적 고리가 잉곳 끝까지 — 하나의 결정');
  // slice
  add('l_saw', p.l21Wire, 'env_noise', {points: [[0, 0.0], [0.15, 0.8], [Math.max(0.4, p.l21Cut + 0.15 - p.l21Wire), 0.8], [Math.max(0.6, p.l21Cut + 0.35 - p.l21Wire), 0.0]], low: 250, high: 650, gain_db: -27}, '철사 톱이 잉곳을 지나감');
  add('l_apart', p.l21Cut + 0.2, 'tick', {freq: 330, decay: 0.05, gain_db: -29, repeat: 5, interval: 0.2}, '잘린 원판이 벌어짐');
  add('l_lap', p.l22Lap, 'tick', {freq: 247, decay: 0.08, gain_db: -28}, '갈기');
  add('l_etch', p.l22Etch, 'tick', {freq: 294, decay: 0.08, gain_db: -28}, '약품');
  add('l_mirror', p.l22Mirror, 'swell', {freqs: [196, 294], dur: 1.4, attack: 0.2, gain_db: -32}, '닦기 — 거울면');
  add('l_notch', p.l23Notch, 'tick', {freq: 330, decay: 0.1, gain_db: -26}, '홈 확대');
  add('l_dir', p.l23Dir, 'tone', {freq: 220, dur: 0.6, glide_to: 294, gain_db: -31}, '방향 화살표');
  // scale
  add('a_small', p.a24Small, 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '20 cm 웨이퍼의 칩 수');
  add('a_big', p.a24Big, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '30 cm 웨이퍼의 칩 수');
  // close
  add('z_end', p.z25 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}
