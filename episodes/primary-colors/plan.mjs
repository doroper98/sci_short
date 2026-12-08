// 63 삼원색 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
// 낱말 시각은 tts 표기로 찾는다(남꼬·검께·물깜·필터 — 2026-12-08 대본 검수).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저: 0초부터 모여 1.6초에 다 겹치고, '검은색이' 무렵 떨어져 처음 자리로. s02 에서 천천히 다시 겹침.
    hookMeet: 1.6,
    hookSep0: w('s01', '검은색이', -0.2), hookSep1: w('s01', '검은색이', 1.2),
    morph: [S('s01').end + 0.1, S('s01').end + 0.9],
    s02Light: w('s02', '겹치면'), s02Ink: w('s02', '물깜을'),
    // origin
    o3Mix: w('s03', '섞어서'), o3Many: w('s03', '여러'),
    o4: S('s04').start, o4Eye: w('s04', '눈'), o4Three: w('s04', '종류뿐일'),
    o5: S('s05').start, o5Filter: w('s05', '필터로'), o5Shot: w('s05', '세 번'), o5Over: w('s05', '세 장을'), o5Shine: w('s05', '비춰'), o5Color: w('s05', '컬러'),
    // eye
    e6Cone: w('s06', '원뿔세포가'),
    e7L: w('s07', '긴'), e7M: w('s07', '중간'), e7S: w('s07', '짧은'), e7Ratio: w('s07', '비율로'), e7end: S('s07').end,
    e8: S('s08').start, e8Yellow: w('s08', '노란'), e8Mix: w('s08', '섞은'), e8Same: w('s08', '똑같이'),
    // add
    a9Dark: w('s09', '어둠'), a9Add: w('s09', '더해서'),
    a10G: w('s10', '초록을'), a10Y: w('s10', '노랑'), a10B: w('s10', '초록과'), a10C: w('s10', '청록'), a10BR: w('s10', '파랑과'), a10M: w('s10', '자홍이'),
    a11All: w('s11', '셋을'), a11White: w('s11', '흰색으로'),
    a12: S('s12').start, a12Zoom: w('s12', '확대하면'), a12Dots: w('s12', '작은'), a12Bright: w('s12', '발끼만'), a12Many: w('s12', '수많은'),
    // sub
    b13White: w('s13', '흰'), b13Take: w('s13', '빼내서'),
    b14Eat: w('s14', '삼키고'), b14C: w('s14', '청록은'), b14M: w('s14', '자홍은'), b14Y: w('s14', '노랑은'),
    b15CY: w('s15', '청록과'), b15Green: w('s15', '남꼬'), b15All: w('s15', '셋을'), b15Black: w('s15', '검께'),
    // pair
    p16Add: w('s16', '더하면'), p16Pair: w('s16', '짝을'),
    p17: S('s17').start, p17Real: w('s17', '실쩨'), p17Brown: w('s17', '갈쌕이'), p17K: w('s17', '검정'),
    p18: S('s18').start, p18R: w('s18', '빨강과'), p18Make: w('s18', '만들'), p18Exact: w('s18', '정확히는'),
    // close
    c19: S('s19').start, c19Add: w('s19', '더해서'), c19Sub: w('s19', '빼서'), c19Eye: w('s19', '눈에'), end: tl.duration,
  };
  p.a10R = p.a9Add;            // 빨강 등은 '더해서'에 켜진다
  p.p16Links = [p.p16Add, p.p16Add + 0.7, p.p16Add + 1.4];
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음, 기본음 700 Hz 아래). 장면 코드의 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  add('h_meet', p.hookMeet, 'swell', {freqs: [262, 392], dur: 1.2, gain_db: -20}, '빛 원반·잉크 원반이 다 겹침(흰색·검정)');
  add('h_low', p.hookMeet, 'tone', {freq: 110, dur: 0.9, wave: 'sine', glide_to: 82, gain_db: -22}, '잉크가 겹쳐 어두워짐(내려가는 음)');
  add('s02_light', p.s02Light + 1.2, 'tone', {freq: 330, dur: 0.6, glide_to: 440, gain_db: -24}, '빛이 겹쳐 밝아짐');
  add('s02_ink', p.s02Ink + 1.5, 'tone', {freq: 196, dur: 0.6, glide_to: 131, gain_db: -24}, '물감이 겹쳐 어두워짐');
  add('o3_mix', p.o3Mix + 0.8, 'tick', {freq: 440, decay: 0.06, gain_db: -24}, '초록+파랑이 겹침');
  add('o5_shot', p.o5Shot, 'tick', {freq: 520, decay: 0.05, gain_db: -22, repeat: 3, interval: 0.35}, '판 세 장이 찍힘');
  add('o5_color', p.o5Shine + 0.9, 'swell', {freqs: [262, 330, 392], dur: 1.3, gain_db: -22}, '세 장을 겹쳐 비춰 색이 되살아남');
  add('e7_L', p.e7L, 'tone', {freq: 196, dur: 0.35, gain_db: -24}, '긴 파장 — L 막대');
  add('e7_M', p.e7M, 'tone', {freq: 247, dur: 0.35, gain_db: -24}, '중간 파장 — M 막대');
  add('e7_S', p.e7S, 'tone', {freq: 330, dur: 0.35, gain_db: -24}, '짧은 파장 — S 막대');
  add('e8_same', p.e8Same, 'tick', {freq: 600, decay: 0.05, gain_db: -22, repeat: 2, interval: 0.16}, '두 빛의 막대가 같음');
  add('a_R', p.a10R, 'tone', {freq: 220, dur: 0.45, gain_db: -23}, '빨강 등 켜짐');
  add('a_G', p.a10G, 'tone', {freq: 294, dur: 0.45, gain_db: -23}, '초록 등 켜짐');
  add('a_B', p.a10B, 'tone', {freq: 392, dur: 0.45, gain_db: -23}, '파랑 등 켜짐');
  add('a_white', p.a11White, 'swell', {freqs: [220, 294, 392], dur: 1.4, gain_db: -22}, '세 빛이 다 겹친 칸 = 흰색');
  add('a_zoom', p.a12Zoom, 'tick', {freq: 360, decay: 0.08, gain_db: -24}, '화면을 확대');
  add('b_lamp', p.b13White, 'tone', {freq: 262, dur: 0.6, gain_db: -24}, '흰 등이 켜짐');
  add('b_C', p.b13Take, 'tick', {freq: 300, decay: 0.07, gain_db: -22}, '청록 잉크를 얹음');
  add('b_M', p.b14M, 'tick', {freq: 250, decay: 0.07, gain_db: -22}, '자홍 잉크를 얹음');
  add('b_Y', p.b14Y, 'tick', {freq: 210, decay: 0.07, gain_db: -22}, '노랑 잉크를 얹음');
  add('b_black', p.b15Black, 'tone', {freq: 147, dur: 0.9, glide_to: 98, gain_db: -21}, '셋이 겹친 칸 = 검정(내려가는 음)');
  p.p16Links.forEach((t, i) => add('p_link' + (i + 1), t + 0.5, 'tick', {freq: 440 + 60 * i, decay: 0.05, gain_db: -24}, '빛의 원색 둘의 합 ↔ 물감의 원색 하나'));
  add('p_K', p.p17K + 0.6, 'tick', {freq: 180, decay: 0.09, gain_db: -21}, '검정 잉크를 얹음');
  add('c_add', p.c19Add + 0.8, 'swell', {freqs: [262, 392], dur: 1.2, gain_db: -23}, '빛이 겹쳐 흰색');
  add('c_sub', p.c19Sub + 0.8, 'tone', {freq: 131, dur: 0.8, glide_to: 98, gain_db: -23}, '잉크가 겹쳐 검정');
  return ev;
}
