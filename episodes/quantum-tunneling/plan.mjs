// 69 양자 터널링 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다. 낱말은 tts 표기로 찾는다.
let CACHE = null;
export const SHOTS_R = [14, 31, 47, 60, 78, 93];            // 100번 가운데 벽 너머에서 발견되는 차례(여섯 번 — 확률 6.4% 를 보이는 예)
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, o = 0) => tl.wordStart(s, x) + o, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    hookEnd: sc('hook').end, morph: [S('s01').end - 0.3, S('s01').end + 0.6], hBack: [3.4, 4.6], hHit: 0.75,
    u2: S('s02').start, uProton: w('s02', '양성자들이'), uFuse: w('s02', '합쳐지며'), u3: S('s03').start, uPush: w('s03', '세게'), uWall: w('s03', '높은 에너지'),
    u4: S('s04').start, uAvg: w('s04', '평균'), uFrac: w('s04', '수백분의'), u5: S('s05').start, uFar: w('s05', '수백 배'), uTurn: w('s05', '되밀려'), uEnd: sc('sun').end,
    v6: S('s06').start, vWave: w('s06', '파동으로'), v7: S('s07').start, vHelix: w('s07', '도는 나선이'), vShadow: w('s07', '이 나선의 그림자'), v8: S('s08').start, vThick: w('s08', '굵은'), vProb: w('s08', '확률이'),
    b9: S('s09').start, bHit: w('s09', '벽에 닿으면'), bBack: w('s09', '되돌아가지만'), bCut: w('s09', '뚝'), b10: S('s10').start, bTwist: w('s10', '거의 풀리고'), bThin: w('s10', '빠르게'), b11: S('s11').start, bOut: w('s11', '벽 너머에서'), bEnd: sc('barrier').end,
    e12: S('s12').start, eDim: w('s12', '줄어들'), eOver: w('s12', '벽 너머에'),
    c13: S('s13').start, cGo: w('s13', '전자를 백번'), cSix: w('s13', '여섯번꼴로'), c13End: S('s13').end, c14: S('s14').start, cWhole: w('s14', '온전한'), c15: S('s15').start, cThick: w('s15', '두껍게'), cMany: w('s15', '벽 너머에서'), cOne: w('s15', '천번에'), cEnd: sc('count').end,
    y16: S('s16').start, yGap: w('s16', '나타내는데'), ySame: w('s16', '그대로입니다'), y17: S('s17').start, yBorrow: w('s17', '빌리지도'),
    f18: S('s18').start, fRare: w('s18', '드물게'), fPass: w('s18', '지나 합쳐'), f19: S('s19').start, fNeut: w('s19', '드문 일이'), fYears: w('s19', '평균'), f20: S('s20').start, fTon: w('s20', '육억 톤'), fHe: w('s20', '헬륨으로'),
    n21: S('s21').start, nAlpha: w('s21', '알파 입자라는'), nShort: w('s21', '모자란'), nOut: w('s21', '빠져나오는'),
    m22: S('s22').start, mN: w('s22', '질쏘'), mH: w('s22', '수소 원자'), mGo: w('s22', '면을'), m23: S('s23').start, mFast: w('s23', '일초에'), mNum: w('s23', '이백사십억'),
    g24: S('s24').start, gFast: w('s24', '더 빨리'), gMan: w('s24', '사람이'), gNone: w('s24', '사실쌍'),
    z25: S('s25').start, end: tl.duration,
  };
  // 100번 보내기: 앞 여섯 번은 천천히, 그 뒤 빠르게 — 마지막이 '여섯번꼴로'에 끝난다.
  { const a = p.cGo - 0.6, b = p.cSix + 0.5; p.shot = k => { const u = k / 99; return a + (b - a) * (0.45 * u + 0.55 * Math.sqrt(u)); }; }
  // 1,000번: cMany 부터 cOne + 0.3 까지 고르게, 500번째 하나만 벽 너머
  p.shot2 = k => p.cMany - 0.4 + (p.cOne + 0.5 - p.cMany + 0.4) * k / 999;
  // 태양 속 되밀림: 양성자가 언덕으로 다가갔다 되돌아가는 때
  p.turn = p.uTurn;
  // 암모니아 뒤집힘 시각들
  p.flips = [p.mGo]; for (let t = p.m23 + 0.2, d = 0.9; t < sc('molecule').end - 0.3; t += d) { p.flips.push(t); d = Math.max(0.42, d * 0.86); }
  CACHE = {tl, p}; return p;
}
/** 소리 사건(설명용 합성음 — 녹음 아님, 700 Hz 아래). */
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  const tick = (id, at, f, g, m, o = {}) => add(id, at, 'tick', {freq: f, decay: 0.1, gain_db: g, ...o}, m);
  add('h_move', 0, 'tone', {freq: 262, dur: 0.8, gain_db: -25, attack: 0.02, release: 0.2}, '파동 묶음이 벽으로 다가간다(첫 소리)');
  add('h_hit', p.hHit, 'noise', {dur: 0.25, low: 100, high: 480, attack: 0.005, release: 0.2, gain_db: -20}, '벽에 부딪힘');
  add('h_thru', p.hHit + 0.2, 'tone', {freq: 523, dur: 1.2, gain_db: -31, attack: 0.05, release: 0.6}, '가는 파동이 벽 너머로');
  add('h_back', p.hBack[0], 'whoosh', {dur: 1.2, f_start: 480, f_end: 180, q: 1.2, gain_db: -28}, '처음으로 되감음');
  tick('u_proton', p.uProton, 330, -27, '양성자들'); add('u_fuse', p.uFuse + 0.25, 'tone', {freq: 392, dur: 0.7, glide_to: 523, gain_db: -26}, '둘이 합쳐지며 빛');
  add('u_push', p.uPush, 'tone', {freq: 196, dur: 0.6, glide_to: 147, gain_db: -26}, '서로 밀어냄'); add('u_wall', p.uWall, 'tone', {freq: 131, dur: 1.2, glide_to: 392, gain_db: -26}, '에너지의 벽이 솟음');
  tick('u_frac', p.uFrac, 262, -26, '벽의 수백분의 1'); add('u_turn', p.turn, 'tone', {freq: 330, dur: 0.7, glide_to: 196, gain_db: -25}, '먼 곳에서 되밀려남');
  add('v_wave', p.vWave, 'tone', {freq: 262, dur: 1.4, gain_db: -30, attack: 0.2, release: 0.5}, '물결'); add('v_helix', p.v7 + 0.2, 'whoosh', {dur: 1.8, f_start: 170, f_end: 520, q: 1.2, gain_db: -27}, '카메라가 돌아 나선이 드러남');
  tick('v_shadow', p.vShadow, 392, -27, '나선의 그림자'); tick('v_thick', p.vThick, 294, -27, '굵은 곳');
  add('b_hit', p.bHit, 'noise', {dur: 0.3, low: 100, high: 480, attack: 0.005, release: 0.25, gain_db: -20}, '벽에 닿음'); add('b_back', p.bBack, 'tone', {freq: 392, dur: 0.8, glide_to: 262, gain_db: -27}, '대부분 되돌아감');
  add('b_thin', p.bThin - 0.6, 'tone', {freq: 523, dur: 1.4, glide_to: 165, gain_db: -26}, '벽 안에서 굵기가 줄어듦(내려가는 음)'); add('b_out', p.bOut, 'tone', {freq: 523, dur: 1.2, gain_db: -32, attack: 0.1, release: 0.6}, '벽 너머의 가는 나선');
  add('e_all', p.eDim, 'tone', {freq: 392, dur: 1.4, glide_to: 262, gain_db: -29}, '줄어들 뿐');
  for (let k = 0; k < 100; k += (k < 12 ? 1 : 4)) if (!SHOTS_R.includes(k)) tick('c_l' + k, p.shot(k) + 0.25, 220, -33, '되돌아온 전자 하나', {decay: 0.03});
  SHOTS_R.forEach((k, i) => tick('c_r' + i, p.shot(k) + 0.45, 587, -23, '벽 너머에서 발견된 전자 하나', {decay: 0.18}));
  tick('c_whole', p.cWhole, 440, -26, '온전한 하나'); add('c_thick', p.cThick, 'tone', {freq: 165, dur: 0.8, glide_to: 110, gain_db: -25}, '벽이 두 배로 두꺼워짐');
  add('c_many', p.shot2(0), 'noise', {dur: Math.max(0.5, p.shot2(999) - p.shot2(0)), low: 150, high: 420, attack: 0.2, release: 0.2, gain_db: -36}, '1,000번을 빠르게'); tick('c_one', p.shot2(620) + 0.2, 587, -22, '단 한 번', {decay: 0.25});
  tick('y_gap', p.yGap, 330, -27, '꼬임 간격'); tick('y_same', p.ySame, 330, -26, '벽 너머도 같은 간격', {repeat: 2, interval: 0.22});
  add('f_rep', p.f18 + 0.6, 'tone', {freq: 294, dur: 0.6, glide_to: 196, gain_db: -29}, '여럿이 되밀려남'); add('f_fuse', p.fPass + 0.35, 'tone', {freq: 392, dur: 1.0, glide_to: 587, gain_db: -23}, '하나가 벽을 지나 합쳐지며 빛');
  tick('f_neut', p.fNeut + 0.4, 262, -26, '양성자 하나가 중성자로'); tick('f_years', p.fYears, 196, -27, '수십억 년'); tick('f_ton', p.fTon, 262, -26, '매초 6억 톤'); tick('f_he', p.fHe, 392, -27, '헬륨');
  add('n_in', p.nAlpha, 'tick', {freq: 262, decay: 0.08, gain_db: -27, repeat: 4, interval: 0.45}, '알파 입자가 벽 안쪽에 부딪힘'); add('n_out', p.nOut, 'tone', {freq: 330, dur: 1.2, glide_to: 523, gain_db: -25}, '알파 입자가 빠져나옴');
  tick('m_n', p.mN, 294, -27, '질소'); tick('m_h', p.mH, 392, -27, '수소 셋', {repeat: 3, interval: 0.12}); p.flips.forEach((t, i) => tick('m_f' + i, t + 0.15, i % 2 ? 330 : 440, -26, '면을 지나 반대편으로'));
  add('g_fast', p.gFast, 'tone', {freq: 392, dur: 0.6, glide_to: 131, gain_db: -26}, '무거울수록 빨리 줄어듦'); add('g_man', p.gNone, 'noise', {dur: 0.15, low: 80, high: 300, attack: 0.003, release: 0.12, gain_db: -24}, '사람은 벽에서 멈춤');
  add('z_end', p.z25, 'tone', {freq: 196, dur: 3, gain_db: -32, attack: 0.6, release: 1.2}, '맺음');
  return ev;
}
