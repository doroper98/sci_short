// 123 시공간 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
import * as M from './model.mjs';
let CACHE = null;
const H = 0.8, HR = Math.hypot(3 * H, 3 * H, H), HIT_R = 1 + 0.36 * 0.86;   // 사과가 놓인 격자점과 지구에 닿는 거리(scenes.mjs HA·HR1)
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    morph: [S('s01').end - 0.4, S('s01').end + 0.5], hookEnd: sc('hook').end,
    a0: sc('axes').start, aW: w('s02', '가로'), aD: w('s02', '세로'), aH: w('s02', '높이로'), aT: w('s02', '시각까지'), a3: S('s03').start, aRow: w('s03', '시간'), a4: S('s04').start, aOne: w('s04', '하나라고'), axesEnd: sc('axes').end,
    c0: sc('clocks').start, c5: S('s05').start, cStraight: w('s05', '반듯하고'), c6: S('s06').start, c7: S('s07').start, cEarth: w('s07', '지구를'), cWarp: w('s07', '휘어서'), cSlow: w('s07', '느리게'), c8: S('s08').start, cYear: w('s08', '일년에'), clocksEnd: sc('clocks').end,
    p0: sc('path').start, p9: S('s09').start, p10: S('s10').start, pCart: w('s10', '수레에'), pSlow: w('s10', '느리게'), pBend: w('s10', '느린'), p11: S('s11').start, pStill: w('s11', '가만히'), pTime: w('s11', '시간'), pLean: w('s11', '기웁니다'), p12: S('s12').start, pStraight: w('s12', '가장'), pathEnd: sc('path').end,
    h0: sc('sheet').start, hSpace: w('s13', '공간만'), hNo: w('s13', '시간이'), sheetEnd: sc('sheet').end,
    f0: sc('flow').start, f14: S('s14').start, fFall: w('s14', '떨어지는'), f15: S('s15').start, fZero: w('s15', '영입니다'), flowEnd: sc('flow').end,
    g0: sc('ground').start, g16: S('s16').start, gHold: w('s16', '떠받쳐서'), g17: S('s17').start, gPush: w('s17', '밀어'), groundEnd: sc('ground').end,
    o0: sc('orbit').start, oSide: w('s18', '옆으로'), orbitEnd: sc('orbit').end,
    q0: sc('proof').start, qMm: w('s19', '일밀리미터만'), qDiff: w('s19', '다르게'), proofEnd: sc('proof').end,
    z0: sc('close').start, z20: S('s20').start, zPath: w('s20', '가장'), end: tl.duration,
  };
  { const GM = 1.6, T = Math.min(M.fallTime(HR, HIT_R, GM) + 0.5, p.flowEnd - p.f0), n = Math.max(1, Math.floor((p.flowEnd - p.f0) / T)); p.fl = {GM, n, L: (p.flowEnd - p.f0) / n, back: 0.75}; }   // flow: 떨어지는 횟수와 한 번의 길이
  CACHE = {tl, p}; return p;
}

// ---- 소리: 화면에서 일어나는 일마다 하나. 모두 설명용 합성음 ----
const HIT = 2.43;   // hook: 사과가 지구에 닿는 시각(scenes.mjs hook 의 낙하와 같은 값)
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // hook
  add('h_fall', 0.0, 'whoosh', {dur: 2.3, f_start: 420, f_end: 170, q: 1.1, gain_db: -23}, '격자와 사과가 함께 떨어진다(첫 소리)');
  add('h_tone', 0.02, 'tone', {freq: 440, dur: 2.2, glide_to: 196, gain_db: -26, attack: 0.02, release: 0.3}, '떨어지는 사과(내려가는 음)');
  add('h_hit', HIT, 'tick', {freq: 147, decay: 0.25, gain_db: -20}, '사과가 지구에 닿는다');
  add('h_again', 2.9, 'whoosh', {dur: 0.8, f_start: 180, f_end: 420, q: 1.2, gain_db: -29}, '되감아 처음 자리로');
  // axes
  add('a_w', p.aW, 'tick', {freq: 262, decay: 0.14, gain_db: -23}, '가로 자');
  add('a_d', p.aD, 'tick', {freq: 330, decay: 0.14, gain_db: -23}, '세로 자');
  add('a_h', p.aH, 'tick', {freq: 392, decay: 0.14, gain_db: -23}, '높이 자');
  add('a_t', p.aT, 'tick', {freq: 523, decay: 0.2, gain_db: -23, repeat: 2, interval: 0.35}, '시계가 놓인다');
  add('a_row', p.aRow - 0.5, 'whoosh', {dur: 1.6, f_start: 200, f_end: 520, q: 1.2, gain_db: -27}, '상자가 시간을 따라 늘어선다');
  add('a_one', p.aOne, 'tone', {freq: 262, dur: 1.1, gain_db: -28, attack: 0.1, release: 0.5}, '공간과 시간은 하나');
  // clocks
  for (let k = 0; k < 6; k++) add('c_even' + k, p.cStraight + 0.3 + k * 0.45, 'tick', {freq: 440, decay: 0.05, gain_db: -26}, '모든 시계가 똑같이 간다');
  add('c_mass', p.c6 + 0.4, 'tone', {freq: 147, dur: 1.6, gain_db: -30, attack: 0.4, release: 0.6}, '무거운 물체 이야기');
  add('c_earth', p.cEarth, 'tick', {freq: 131, decay: 0.35, gain_db: -20}, '지구가 놓인다');
  add('c_warp', p.cEarth + 0.35, 'tone', {freq: 330, dur: 1.6, glide_to: 175, gain_db: -26, attack: 0.1, release: 0.5}, '격자가 지구 쪽으로 휜다');
  for (let k = 0; k < 4; k++) add('c_far' + k, p.c8 + 0.2 + k * 0.5, 'tick', {freq: 523, decay: 0.05, gain_db: -27}, '먼 시계');
  for (let k = 0; k < 2; k++) add('c_near' + k, p.c8 + 0.45 + k * 1.1, 'tick', {freq: 247, decay: 0.1, gain_db: -25}, '지구 가까운 시계는 느리다');
  add('c_year', p.cYear, 'tone', {freq: 392, dur: 0.8, gain_db: -27, attack: 0.04, release: 0.4}, '1년에 0.02초');
  // path
  add('p_board', p.p0 + 0.2, 'whoosh', {dur: 1.0, f_start: 180, f_end: 460, q: 1.2, gain_db: -28}, '시간과 높이의 판이 펼쳐진다');
  add('p_cart', p.pCart, 'noise', {dur: Math.max(1, p.p11 - p.pCart - 0.4), low: 180, high: 460, attack: 0.2, release: 0.5, gain_db: -32}, '수레가 구른다');
  add('p_bend', p.pBend, 'tone', {freq: 330, dur: 1.2, glide_to: 220, gain_db: -26, attack: 0.05, release: 0.4}, '수레가 느린 쪽으로 휜다');
  add('p_go', p.pTime, 'tone', {freq: 392, dur: Math.max(1.4, p.p12 - p.pTime), glide_to: 220, gain_db: -28, attack: 0.2, release: 0.5}, '사과의 길이 지구 쪽으로 기운다');
  add('p_true', p.pStraight, 'tone', {freq: 262, dur: 1.4, glide_to: 392, gain_db: -25, attack: 0.05, release: 0.6}, '가장 곧은 길');
  // sheet
  add('s_dip', p.h0 + 0.1, 'whoosh', {dur: 1.1, f_start: 420, f_end: 160, q: 1.2, gain_db: -27}, '고무판이 파인다');
  add('s_no', p.hNo, 'tone', {freq: 220, dur: 0.7, glide_to: 165, gain_db: -27, attack: 0.03, release: 0.3}, '시간이 빠져 있다');
  // flow
  add('f_let', p.fFall, 'whoosh', {dur: 2.4, f_start: 480, f_end: 160, q: 1.1, gain_db: -26}, '격자점들이 함께 떨어진다');
  for (let k = 1; k < p.fl.n; k++) add('f_back' + k, p.f0 + k * p.fl.L - p.fl.back, 'whoosh', {dur: 0.75, f_start: 180, f_end: 420, q: 1.2, gain_db: -30}, '되감아 처음 자리로');
  add('f_with', p.f15 + 0.2, 'whoosh', {dur: 2.4, f_start: 460, f_end: 160, q: 1.1, gain_db: -28}, '사과가 격자와 함께 떨어진다');
  add('f_zero', p.fZero, 'tone', {freq: 440, dur: 0.9, gain_db: -26, attack: 0.05, release: 0.5}, '가속도계가 0');
  // ground
  add('g_hit', p.g16 + 0.25, 'tick', {freq: 131, decay: 0.3, gain_db: -18}, '사과가 땅에 닿는다');
  add('g_grid', p.g16 + 0.8, 'whoosh', {dur: 2.2, f_start: 380, f_end: 150, q: 1.1, gain_db: -29}, '격자는 계속 떨어진다');
  add('g_hold', p.gHold, 'tone', {freq: 165, dur: 1.4, glide_to: 262, gain_db: -26, attack: 0.1, release: 0.5}, '땅이 떠받친다');
  add('g_push', p.gPush, 'tone', {freq: 196, dur: 1.2, glide_to: 330, gain_db: -26, attack: 0.05, release: 0.5}, '땅이 밀어 올린다');
  // orbit
  add('o_fly', p.o0 + 0.3, 'whoosh', {dur: 2.4, f_start: 200, f_end: 420, q: 1.1, gain_db: -29}, '우주정거장이 난다');
  add('o_side', p.oSide, 'tone', {freq: 262, dur: 1.0, glide_to: 440, gain_db: -26, attack: 0.04, release: 0.4}, '옆으로 나아가는 화살표');
  // proof
  for (let k = 0; k < 6; k++) add('q_up' + k, p.q0 + 0.5 + k * 0.62, 'tick', {freq: 587, decay: 0.05, gain_db: -26}, '위쪽 원자');
  for (let k = 0; k < 4; k++) add('q_dn' + k, p.q0 + 0.6 + k * 0.95, 'tick', {freq: 392, decay: 0.06, gain_db: -26}, '아래쪽 원자는 조금 느리다');
  add('q_mm', p.qMm, 'tick', {freq: 330, decay: 0.2, gain_db: -23, repeat: 2, interval: 0.16}, '1 mm 표시');
  // close
  add('z_fall', p.z20 + 0.3, 'whoosh', {dur: 2.6, f_start: 420, f_end: 170, q: 1.1, gain_db: -28}, '사과와 격자가 함께 떨어진다');
  add('z_path', p.zPath, 'tone', {freq: 262, dur: 1.6, glide_to: 392, gain_db: -27, attack: 0.1, release: 0.7}, '가장 곧은 길');
  add('z_end', p.end - 2.2, 'tone', {freq: 196, dur: 2.0, gain_db: -32, attack: 0.5, release: 1.0}, '맺음');
  return ev;
}
