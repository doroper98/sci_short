// 125 태양 자기장 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    morph: [S('s02').end - 0.4, S('s02').end + 0.5], hookEnd: sc('hook').end,
    a0: sc('spin').start, a3: S('s03').start, a4: S('s04').start, aEq: w('s04', '적도는'), aPole: w('s04', '극'), a4e: S('s04').end, a5: S('s05').start, a5e: S('s05').end, spinEnd: sc('spin').end,
    b0: sc('freeze').start, b6: S('s06').start, bMove: w('s06', '함께'), b7: S('s07').start, bGo: w('s07', '앞서'), bLine: w('s07', '자기력선도'), freezeEnd: sc('freeze').end,
    c0: sc('wind').start, c8: S('s08').start, cGo: w('s08', '앞서가는'), c9: S('s09').start, c9e: S('s09').end, windEnd: sc('wind').end,
    d0: sc('rise').start, d10: S('s10').start, dUp: w('s10', '가벼워져'), dOut: w('s10', '표면을'), d10e: S('s10').end, d11: S('s11').start, dBlock: w('s11', '막아'), dCool: w('s11', '온도가'), d12: S('s12').start, dN: w('s12', '엔극'), dS: w('s12', '에스극'), d13: S('s13').start, riseEnd: sc('rise').end,
    e0: sc('belt').start, e14: S('s14').start, e14e: S('s14').end, e15: S('s15').start, eLead: w('s15', '앞서'), eTrail: w('s15', '뒤따르는'), beltEnd: sc('belt').end,
    f0: sc('flip').start, f16: S('s16').start, fGo: w('s16', '표면의'), f17: S('s17').start, fErase: w('s17', '조금씩'), fFlip: w('s17', '마침내'), f17e: S('s17').end, flipEnd: sc('flip').end,
    g0: sc('cycle').start, g18: S('s18').start, g18e: S('s18').end, g19: S('s19').start, gMax: w('s19', '흑점이'), g20: S('s20').start, g24: w('s20', '이천이십사년'), g21: S('s21').start, g22: w('s21', '이십이년'), cycleEnd: sc('cycle').end,
    h0: sc('depth').start, h22: S('s22').start, hDeep: w('s22', '어느'), depthEnd: sc('depth').end,
    z0: sc('close').start, z23: S('s23').start, zUp: w('s23', '흑점으로'), zFlip: w('s23', '반대'), end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}

// ---- 소리: 화면에서 일어나는 일마다 하나. 모두 설명용 합성음 ----
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  const flip = (id, at, g = -25) => { add(id + 'a', at, 'tone', {freq: 392, dur: 0.9, glide_to: 262, gain_db: g, attack: 0.05, release: 0.35}, '한 극이 뒤바뀐다'); add(id + 'b', at + 0.12, 'tone', {freq: 262, dur: 0.9, glide_to: 392, gain_db: g - 2, attack: 0.05, release: 0.35}, '반대쪽 극도 뒤바뀐다'); };
  add('h_wind', 0.0, 'whoosh', {dur: 1.7, f_start: 190, f_end: 520, q: 1.1, gain_db: -23}, '자기력선이 빠르게 감긴다(첫 소리)');
  add('h_tone', 0.02, 'tone', {freq: 175, dur: 1.6, glide_to: 392, gain_db: -26, attack: 0.02, release: 0.3}, '감길수록 높아지는 음');
  flip('h_flip', 1.5, -24); add('h_again', 2.9, 'whoosh', {dur: 0.8, f_start: 460, f_end: 180, q: 1.2, gain_db: -29}, '되감아 처음 모습으로');
  // spin
  add('a_turn', p.a0 + 0.2, 'whoosh', {dur: 2.0, f_start: 170, f_end: 260, q: 1.1, gain_db: -30}, '태양이 돈다');
  add('a_eq', p.aEq, 'tick', {freq: 392, decay: 0.16, gain_db: -22}, '적도의 표시'); add('a_pole', p.aPole, 'tick', {freq: 262, decay: 0.16, gain_db: -22}, '극 가까이의 표시');
  add('a_lap', p.a5e - 0.1, 'tick', {freq: 523, decay: 0.24, gain_db: -21, repeat: 2, interval: 0.16}, '적도가 꼭 한 바퀴를 더 돌아 다시 나란해진다');
  // freeze
  add('b_both', p.bMove - 0.2, 'whoosh', {dur: 1.4, f_start: 200, f_end: 330, q: 1.2, gain_db: -28}, '플라스마와 자기력선이 함께 움직인다');
  add('b_pull', p.bGo, 'tone', {freq: 220, dur: 2.4, glide_to: 349, gain_db: -26, attack: 0.2, release: 0.6}, '자기력선이 끌려가 늘어난다');
  // wind
  add('c_wind', p.cGo, 'tone', {freq: 165, dur: Math.max(3, p.c9e - p.cGo), glide_to: 392, gain_db: -27, attack: 0.4, release: 0.8}, '감길수록 높아지는 음');
  add('c_air', p.cGo, 'whoosh', {dur: Math.max(3, p.c9 - p.cGo), f_start: 180, f_end: 460, q: 1.1, gain_db: -29}, '자기력선이 태양 속을 감는다');
  // rise
  add('d_up', p.dUp, 'whoosh', {dur: 1.8, f_start: 160, f_end: 420, q: 1.1, gain_db: -26}, '다발이 떠오른다'); add('d_out', p.dOut + 0.2, 'tick', {freq: 330, decay: 0.3, gain_db: -20}, '표면을 뚫고 나온다');
  add('d_block', p.dBlock, 'tone', {freq: 262, dur: 1.0, glide_to: 165, gain_db: -26, attack: 0.05, release: 0.4}, '올라오던 열이 막힌다');
  add('d_n', p.dN, 'tick', {freq: 392, decay: 0.18, gain_db: -22}, 'N극'); add('d_s', p.dS, 'tick', {freq: 294, decay: 0.18, gain_db: -22}, 'S극'); add('d_hale', p.d13 + 0.1, 'tone', {freq: 262, dur: 1.2, gain_db: -30, attack: 0.1, release: 0.6}, '1908년');
  // belt
  for (let k = 0; k < 6; k++) add('e_sp' + k, p.e14 + 0.4 + k * (p.e14e - p.e14 - 0.6) / 6, 'tick', {freq: 440 - k * 30, decay: 0.09, gain_db: -24}, '흑점 짝이 생긴다(적도에 가까울수록 낮은 음)');
  add('e_lead', p.eLead, 'tick', {freq: 392, decay: 0.16, gain_db: -23}, '앞서 도는 흑점'); add('e_trail', p.eTrail, 'tick', {freq: 294, decay: 0.16, gain_db: -23}, '뒤따르는 흑점');
  // flip
  add('f_go', p.fGo, 'whoosh', {dur: 3.0, f_start: 190, f_end: 360, q: 1.1, gain_db: -27}, '자기장이 극으로 옮겨 간다'); add('f_erase', p.fErase, 'tone', {freq: 330, dur: 1.3, glide_to: 196, gain_db: -28, attack: 0.1, release: 0.5}, '극의 자기장이 약해진다'); flip('f_flip', p.fFlip + 0.1);
  // cycle
  add('g_wind', p.g18 + 0.5, 'tone', {freq: 175, dur: 3.2, glide_to: 330, gain_db: -28, attack: 0.3, release: 0.7}, '다시 감긴다');
  add('g_bars', p.g19 - 0.2, 'whoosh', {dur: 1.4, f_start: 180, f_end: 420, q: 1.2, gain_db: -28}, '흑점 수의 막대가 선다'); add('g_max', p.gMax, 'tick', {freq: 440, decay: 0.24, gain_db: -21}, '흑점이 가장 많은 때'); flip('g_flip', p.g24, -27); add('g_two', p.g21 + 0.2, 'whoosh', {dur: 1.2, f_start: 200, f_end: 420, q: 1.2, gain_db: -29}, '다음 11년이 이어진다'); add('g_22', p.g22, 'tone', {freq: 262, dur: 1.0, glide_to: 392, gain_db: -26, attack: 0.05, release: 0.5}, '온전한 한 주기');
  // depth
  add('h_deep', p.hDeep - 1.6, 'tone', {freq: 147, dur: 1.2, gain_db: -26, attack: 0.1, release: 0.5}, '대류층 바닥 쪽'); add('h_top', p.hDeep + 0.3, 'tone', {freq: 294, dur: 1.2, gain_db: -27, attack: 0.1, release: 0.5}, '겉면 가까이');
  // close
  add('z_wind', p.z23, 'tone', {freq: 175, dur: 3.4, glide_to: 392, gain_db: -28, attack: 0.3, release: 0.6}, '감긴다'); add('z_up', p.zUp, 'tick', {freq: 330, decay: 0.24, gain_db: -22}, '흑점이 솟는다'); flip('z_flip', p.zFlip + 1.3, -26); add('z_end', p.end - 2.0, 'tone', {freq: 196, dur: 1.8, gain_db: -32, attack: 0.5, release: 0.9}, '맺음');
  return ev;
}
