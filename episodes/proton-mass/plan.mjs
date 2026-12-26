// 118 양성자의 질량 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다. 낱말 시각은 tts 표기로 찾는다.
import {BEAM} from './model.mjs';
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    // hook — 결과 먼저: 0.04~1.5초 껍질이 걷히며 갇힌 에너지가 드러나 커짐, 4.2~5.8초 다시 닫힘(처음 상태)
    hOpen: [0.02, 1.35], hBack: [4.3, 5.9], morph: [S('s01').end - 0.3, S('s01').end + 0.6], hookEnd: sc('hook').end,
    o2: S('s02').start, o2Nuc: w('s02', '핵에'), o2First: w('s02', '첫째를'), o3: S('s03').start, o3All: w('s03', '거의'), o3P: w('s03', '양성자와'), o3N: w('s03', '중성자의'),
    i4: S('s04').start, i4Fire: w('s04', '빠른'), i4Hit: w('s04', '부딪힌'), i4Out: w('s04', '꺾여'), i5: S('s05').start, i5Up: w('s05', '업'), i5Down: w('s05', '다운'),
    c6: S('s06').start, c6Hund: w('s06', '백이라고'), c6Q: w('s06', '쿼크'), c6One: w('s06', '일쯤밖에'),
    e7: S('s07').start, e7En: w('s07', '갇힌'),
    b8: S('s08').start, b8In: w('s08', '거울'), b8Heavy: w('s08', '아주'), b9: S('s09').start, b9Mass: w('s09', '질량이'), b9E: w('s09', '이 는'),
    g10: S('s10').start, g10Glue: w('s10', '글루온이'), g11: S('s11').start, g11Pull: w('s11', '떼어'), g11Up: w('s11', '에너지가'), g12: S('s12').start, g12Back: w('s12', '빠져나오지'), g12Size: w('s12', '일쪼분의'),
    f13: S('s13').start, f13In: w('s13', '좁은'), f13Dense: w('s13', '촘촘해져'), f14: S('s14').start, f14Third: w('s14', '삼분의'),
    h15: S('s15').start, h15Third: w('s15', '삼분의'), h16: S('s16').start, h16Q: w('s16', '글루온'), h16Sea: w('s16', '잠깐'), h17: S('s17').start, h17Grid: w('s17', '격자로'), h17Get: w('s17', '몫들을'),
    d18: S('s18').start, d18Kg: w('s18', '육십킬로그램인'), d18Q: w('s18', '육백그램쯤입니다'), d19: S('s19').start, d19In: w('s19', '갇힌'),
    y20: S('s20').start, y20Q: w('s20', '쿼크와'), y20E: w('s20', '전자'), z21: S('s21').start, z21En: w('s21', '좁은'), end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}
/** 전자 k 번을 쏘는 시각. 크게 꺾이는 것이 '부딪힌' 무렵에 오게 */
export const beamT = (p, k) => p.i4Fire - 1.6 + k * 0.42;
/** 고무줄: 떼어 놓은 정도 0..1 */
export function stretch(t, p) { const s = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return s((t - p.g11Pull) / (p.g11Up + 0.9 - p.g11Pull)) * (1 - s((t - p.g12Back + 0.35) / 0.5)); }

export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  add('h_open', 0.0, 'whoosh', {dur: 1.5, f_start: 150, f_end: 540, q: 1.2, gain_db: -21}, '껍질이 걷히고 갇힌 에너지가 드러난다(첫 소리)');
  add('h_hum', 0.6, 'tone', {freq: 98, dur: 3.6, gain_db: -31, attack: 0.5, release: 0.8}, '갇힌 에너지의 낮은 울림');
  add('h_back', p.hBack[0], 'whoosh', {dur: p.hBack[1] - p.hBack[0], f_start: 480, f_end: 160, q: 1.2, gain_db: -27}, '다시 닫힌다(처음 상태)');
  add('o_nuc', p.o2Nuc, 'tone', {freq: 147, dur: 0.9, glide_to: 110, gain_db: -27}, '원자 한가운데의 핵으로 다가감');
  add('o_first', p.o2First, 'tick', {freq: 330, decay: 0.15, gain_db: -26}, '첫째 — 양성자');
  add('o_body', p.o3All, 'tone', {freq: 131, dur: 1.2, gain_db: -30, attack: 0.2, release: 0.5}, '몸무게 막대가 찬다');
  add('o_p', p.o3P, 'tick', {freq: 294, decay: 0.12, gain_db: -27}, '양성자'); add('o_n', p.o3N, 'tick', {freq: 220, decay: 0.12, gain_db: -27}, '중성자');
  BEAM.forEach(([, d], k) => { const at = beamT(p, k); add('i_fire' + k, at, 'tick', {freq: 440, decay: 0.03, gain_db: -31}, '전자를 쏜다'); if (d) add('i_hit' + k, at + 0.62, 'tick', {freq: 262, decay: 0.16, click: 0.8, gain_db: -21}, '안쪽 알갱이에 부딪혀 크게 꺾임'); });
  add('i_up1', p.i5Up, 'tick', {freq: 392, decay: 0.12, gain_db: -26, repeat: 2, interval: 0.3}, '업 쿼크 둘'); add('i_down', p.i5Down, 'tick', {freq: 294, decay: 0.14, gain_db: -26}, '다운 쿼크');
  add('c_fill', p.c6 - 0.1, 'noise', {dur: Math.max(0.6, p.c6Hund - p.c6 + 0.6), low: 180, high: 620, attack: 0.2, release: 0.3, gain_db: -31}, '블록 100개가 쌓인다');
  add('c_one', p.c6One, 'tick', {freq: 523, decay: 0.2, gain_db: -23}, '100개 가운데 하나만 쿼크의 질량');
  add('e_melt', p.e7En - 0.3, 'whoosh', {dur: 1.6, f_start: 180, f_end: 520, q: 1.2, gain_db: -25}, '나머지 99개가 갇힌 에너지로');
  add('b_in', p.b8In, 'tone', {freq: 294, dur: 1.4, glide_to: 440, gain_db: -29, attack: 0.1, release: 0.4}, '빛이 상자에 들어온다');
  add('b_lid', p.b8In + 0.9, 'tick', {freq: 196, decay: 0.12, click: 0.6, gain_db: -24}, '뚜껑이 닫힌다');
  add('b_heavy', p.b8Heavy, 'tone', {freq: 196, dur: 1.1, glide_to: 165, gain_db: -26}, '저울이 아주 조금 내려간다');
  add('b_more', p.b9Mass, 'tone', {freq: 175, dur: 1.4, glide_to: 131, gain_db: -26}, '빛을 더 가두면 더 무거워진다');
  add('b_eq', p.b9E, 'tick', {freq: 349, decay: 0.25, gain_db: -25}, 'E = mc²');
  add('g_hum', p.g10Glue, 'tone', {freq: 110, dur: 2.2, gain_db: -30, attack: 0.3, release: 0.6}, '글루온 끈');
  add('g_pull', p.g11Pull, 'tone', {freq: 147, dur: p.g11Up + 0.9 - p.g11Pull, glide_to: 440, gain_db: -25, attack: 0.1, release: 0.1}, '떼어 놓을수록 쌓이는 에너지(오르는 음)');
  add('g_snap', p.g12Back - 0.35, 'noise', {dur: 0.25, low: 120, high: 600, attack: 0.005, release: 0.2, gain_db: -22}, '끌려 돌아온다');
  add('f_sq', p.f13In - 0.2, 'tone', {freq: 165, dur: p.f13Dense + 1.4 - p.f13In, glide_to: 587, gain_db: -26, attack: 0.2, release: 0.3}, '좁힐수록 촘촘해지는 파동(오르는 음)');
  add('f_third', p.f14Third, 'tick', {freq: 294, decay: 0.2, gain_db: -24}, '운동 에너지 몫 32');
  add('s_third', p.h15Third, 'tick', {freq: 349, decay: 0.2, gain_db: -24}, '글루온 에너지 몫 36');
  for (let k = 0; k < 5; k++) add('s_sea' + k, p.h16Sea + k * 0.42, 'tick', {freq: [440, 392, 494, 415, 466][k], decay: 0.07, gain_db: -29}, '쿼크 짝이 생겼다 사라진다');
  add('s_grid', p.h17Grid - 0.2, 'tick', {freq: 262, decay: 0.05, gain_db: -29, repeat: 6, interval: 0.1}, '격자가 펼쳐진다');
  add('s_done', p.h17Get, 'tick', {freq: 392, decay: 0.25, gain_db: -25}, '몫을 다 구함');
  add('d_kg', p.d18Kg, 'tone', {freq: 131, dur: 0.9, glide_to: 110, gain_db: -26}, '사람이 저울에 선다');
  add('d_q', p.d18Q, 'tick', {freq: 494, decay: 0.2, gain_db: -23}, '쿼크 본래의 질량 600 g');
  add('d_fill', p.d19 + 0.1, 'whoosh', {dur: 2.4, f_start: 150, f_end: 480, q: 1.2, gain_db: -26}, '나머지는 갇힌 에너지로 차오른다');
  add('y_q', p.y20Q, 'tick', {freq: 392, decay: 0.12, gain_db: -26, repeat: 3, interval: 0.14}, '쿼크'); add('y_e', p.y20E, 'tick', {freq: 523, decay: 0.12, gain_db: -26}, '전자');
  add('z_end', p.z21, 'tone', {freq: 98, dur: 4.0, gain_db: -30, attack: 0.6, release: 1.4}, '맺음');
  return ev;
}
