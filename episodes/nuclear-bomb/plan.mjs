// 83 핵폭탄 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
// 낱말 시각은 tts 표기로 찾는다(묶일쑤록 · 대기꿘 · 영 쩜 칠그램 등 — 대본의 tts).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저: 0.1~1.8초 0.7 g 이 줄며 격자 1만 5천 칸이 찬다 → 2.4~3.6초 되감기 → 처음 상태
    hFill0: 0.1, hFill1: 1.8, hBack0: 2.4, hBack1: 3.6,
    morph: [S('s01').end - 0.3, S('s01').end + 0.5],
    // origin
    o2: S('s02').start, o2Fire: w('s02', '중성자를'), o2Split: w('s02', '바륨이'),
    o3: S('s03').start, o3Two: w('s03', '쪼개졌다고'), o3Cell: w('s03', '세포'), o3Name: w('s03', '핵분열이라'),
    o4: S('s04').start, o4Light: w('s04', '가벼워진'), o4E: w('s04', '에너지가'),
    // essence
    e5: S('s05').start, e5Strong: w('s05', '강한'), e5Tight: w('s05', '단단히'), e5Mass: w('s05', '질량이'),
    e6: S('s06').start, e6Count: w('s06', '알갱이의'), e6Less: w('s06', '줄어든'), e6c2: w('s06', '빛의'), e6E: w('s06', '에너지가'),
    e7: S('s07').start, e7Heavy: w('s07', '무거운'), e7Light: w('s07', '가벼운'), e7Gone: w('s07', '사라진'),
    e8: S('s08').start, e8Tnt: w('s08', '화약은'), e8U: w('s08', '핵분열은'), e8Ratio: w('s08', '이천만'),
    // chain
    c9: S('s09').start, c9Hit: w('s09', '받으면'), c9Split: w('s09', '쪼개지고'), c9Out: w('s09', '두세'),
    c10: S('s10').start, c10Gen: [w('s10', '하나'), w('s10', '둘'), w('s10', '넷'), w('s10', '여덟으로')], c10Name: w('s10', '연쇄반응입니다'),
    c11: S('s11').start, c11Step: w('s11', '일억분의'), c11Fast: w('s11', '여든'), c11Micro: w('s11', '백만분의'), c11End: S('s11').end,
    // critical
    k12: S('s12').start, k12Small: w('s12', '작으면'), k12Out: w('s12', '빠져나가'), k12Fade: w('s12', '잦아듭니다'),
    k13: S('s13').start, k13Big: w('s13', '이어지기'), k13Name: w('s13', '임계질량이라고'),
    // hiroshima
    h14: S('s14').start, h14Tnt: w('s14', '화약'), h14Coin: w('s14', '일원짜리'), h14Mass: w('s14', '영'),
    h15: S('s15').start, h15End: S('s15').end,
    // fusion
    f16: S('s16').start, f16Light: w('s16', '가벼운'), f16Join: w('s16', '합쳐'), f16He: w('s16', '헬륨으로'),
    f17: S('s17').start, f17Four: w('s17', '네'), f17Push: w('s17', '서로'), f17Hot: w('s17', '일억'),
    f18: S('s18').start, f18First: w('s18', '먼저'), f18Heat: w('s18', '열과'), f18Fuse: w('s18', '핵융합을'),
    // yields
    y19: S('s19').start, y19x700: w('s19', '칠백'), y19Big: w('s19', '가장'), y19x3000: w('s19', '삼천'),
    y20: S('s20').start, y20Fall: w('s20', '낙진이'), y20Year: w('s20', '천구백육십삼년'), y20Stop: w('s20', '멈추기로'),
    // close
    z21: S('s21').start, z21Tight: w('s21', '단단히'), z21E: w('s21', '에너지로'), end: tl.duration,
  };
  // 연쇄반응: 단계 g 의 쪼개짐 수 2^g 를 말하는 낱말에 맞춘다 — 단계 0 = s09 '쪼개지고', 1 = '둘', 2 = '넷', 3 = '여덟으로'.
  //   그 사이 s10 앞부분('그 중성자가 이웃 원자핵을 다시 쪼개면') 동안 첫 중성자 둘이 이웃으로 날아간다. 단계 4..6 은 같은 간격으로 이어 간다.
  const g = p.c10Gen;
  p.genAt = [p.c9Split, g[1] - 0.12, g[2] - 0.12, g[3] - 0.12];
  const dt = Math.max(0.8, (p.c10Name + 1.4 - p.genAt[3]) / 3);
  for (let k = 4; k <= 6; k++) p.genAt.push(p.genAt[k - 1] + dt);
  p.genDt = dt;   // 키커의 배율(화면 초 / 단계) — 단계 4..6 의 간격
  // s11: 단계 6 → 80 을 '여든'에서 '백만분의' 끝까지 빠르게(같은 자, 키커의 배율을 바꿔 적는다)
  p.fast0 = p.c11Fast; p.fast1 = Math.min(p.c11End - 0.2, p.c11Micro + 1.6);
  // 임계: 두 공의 단계(작은 공은 s12, 큰 공은 s13)
  p.kGen = 0.95;
  // 핵융합: 화면과 소리가 같은 시각을 쓴다 — 합쳐지는 순간, 튕겨 나가는 순간(가장 가까워진 때 = 다가오는 구간의 0.6 지점, scenes.mjs fuseAt)
  p.f16JoinAt = p.f16Join + 0.5;
  p.fb0 = p.f17Push - 0.2; p.fb1 = p.f17Hot - 0.3; p.fBounceAt = p.fb0 + 0.6 * (p.fb1 - p.fb0);
  p.f17JoinAt = p.f17Hot + 0.8;
  p.f18JoinAt = p.f18Fuse + 0.3;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음, 기본음 700 Hz 아래, 폭발음 없음). 장면 코드의 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  add('h_fill', p.hFill0, 'tone', {freq: 110, dur: p.hFill1 - p.hFill0, glide_to: 330, gain_db: -22}, '0.7 g 이 줄며 격자 1만 5천 칸이 찬다(오르는 음 = 찬 칸 수)');
  add('h_full', p.hFill1, 'tick', {freq: 440, decay: 0.12, gain_db: -22}, '격자가 다 참(1만 5천 톤)');
  add('h_back', p.hBack0, 'tone', {freq: 330, dur: p.hBack1 - p.hBack0, glide_to: 110, gain_db: -26}, '되감기 — 처음 상태로');
  add('o_fire', p.o2Fire, 'tick', {freq: 520, decay: 0.05, gain_db: -24}, '중성자가 날아감');
  add('o_split', p.o2Split, 'tone', {freq: 196, dur: 0.5, glide_to: 147, gain_db: -21}, '우라늄 원자핵이 둘로 갈라짐');
  add('o_scale', p.o4Light, 'tone', {freq: 262, dur: 0.6, glide_to: 294, gain_db: -24}, '저울이 기움(조각이 가벼움)');
  add('o_energy', p.o4E, 'swell', {freqs: [220, 330], dur: 1.0, gain_db: -24}, '질량 차만큼 에너지');
  add('e_tight', p.e5Tight, 'tone', {freq: 147, dur: 0.6, glide_to: 131, gain_db: -24}, '더 단단히 묶임');
  add('e_c2', p.e6c2, 'swell', {freqs: [196, 294], dur: 1.0, gain_db: -24}, '줄어든 질량 × c² → 에너지 막대');
  add('e_heavy', p.e7Heavy + 0.3, 'tick', {freq: 392, decay: 0.08, gain_db: -23}, '무거운 핵 → 철 쪽(쪼개짐)');
  add('e_light', p.e7Light + 0.3, 'tick', {freq: 330, decay: 0.08, gain_db: -23}, '가벼운 핵 → 철 쪽(합쳐짐)');
  add('e_tnt', p.e8Tnt + 0.2, 'tick', {freq: 220, decay: 0.08, gain_db: -23}, '화약 막대');
  for (let k = 1; k <= 7; k++) add('e_dec' + k, p.e8U + 0.2 + k * 0.17, 'tick', {freq: 220 + k * 40, decay: 0.05, gain_db: -26}, `우라늄 막대가 한 자릿수(10배)씩 자람 — ${k}`);
  add('c_hit', p.c9Hit, 'tick', {freq: 520, decay: 0.05, gain_db: -24}, '중성자가 원자핵에 닿음');
  add('c_split', p.c9Split, 'tone', {freq: 196, dur: 0.4, glide_to: 165, gain_db: -22}, '쪼개짐');
  p.genAt.forEach((t, k) => { if (k > 0) add('c_gen' + k, t, 'tick', {freq: 196 * 2 ** (k / 6), decay: 0.06, gain_db: -23, ...(k >= 3 ? {repeat: Math.min(4, k - 1), interval: 0.05} : {})}, `연쇄반응 ${k}단계 — 쪼개짐 ${2 ** k}개(단계마다 한 음씩 높아짐)`); });
  add('c_fast', p.fast0, 'tone', {freq: 262, dur: p.fast1 - p.fast0, glide_to: 523, gain_db: -26}, '단계 6 → 80 을 빠르게(높이 = 단계)');
  add('k_small', p.k12Small + 0.4, 'tone', {freq: 220, dur: 2.0, glide_to: 131, gain_db: -26}, '작은 공 — 단계마다 쪼개짐이 줄어듦(내려가는 음)');
  add('k_big', p.k13Big, 'tone', {freq: 220, dur: 2.0, glide_to: 330, gain_db: -26}, '큰 공 — 단계마다 쪼개짐이 늘어남(오르는 음)');
  add('h14_fill', p.h14Tnt, 'tone', {freq: 110, dur: 1.6, glide_to: 330, gain_db: -26}, '격자가 다시 1만 5천 칸');
  add('f_bounce', p.fBounceAt, 'tick', {freq: 180, decay: 0.1, gain_db: -23}, '밀어내 튕겨 나감');
  add('f_join', p.f16JoinAt, 'swell', {freqs: [262, 392], dur: 1.0, gain_db: -23}, '원자핵이 합쳐져 헬륨 + 에너지');
  add('f_hot', p.f17JoinAt, 'swell', {freqs: [262, 392], dur: 0.9, gain_db: -24}, '1억 도 — 세게 부딪혀 합쳐짐');
  add('f_trigger', p.f18Heat, 'tone', {freq: 147, dur: 0.8, glide_to: 196, gain_db: -24}, '핵분열 → 열·압력');
  add('f_fuse', p.f18JoinAt, 'swell', {freqs: [196, 294], dur: 1.0, gain_db: -24}, '→ 핵융합');
  add('y_700', p.y19x700, 'tone', {freq: 110, dur: 1.0, glide_to: 247, gain_db: -26}, '칸이 700 개로');
  add('y_3333', p.y19x3000, 'tone', {freq: 110, dur: 1.2, glide_to: 330, gain_db: -26}, '칸이 3,333 개로');
  add('y_1963', p.y20Year + 0.3, 'tick', {freq: 294, decay: 0.14, gain_db: -24}, '1963 조약 — 연표가 멈춤');
  return ev;
}
