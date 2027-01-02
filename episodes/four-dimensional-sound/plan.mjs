// 131 4차원의 소리 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export const D = {near: 1.0, far: 1.0};
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    hQ: S('s02').start, h2: w('s02', '천둥처럼') - 0.3, morph: [S('s02').end - 0.45, S('s02').end + 0.45], hookEnd: sc('hook').end,
    a0: sc('clean').start, a3: S('s03').start, pop: w('s03', '터지면'), aShell: w('s03', '얄븐'), a4: S('s04').start, pass: w('s04', '지나는'), a4e: S('s04').end, aQuiet: w('s04', '조용해'), a5: S('s05').start, a5e: S('s05').end, cleanEnd: sc('clean').end,
    b0: sc('thunder').start, b6: S('s06').start, bLine: w('s06', '길이가'), b6e: S('s06').end, b7: S('s07').start, emit: w('s07', '한꺼번에'), bNear: w('s07', '먼저'), bFar: w('s07', '나중에'), b7e: S('s07').end, b8: S('s08').start, b8d: w('s08', '도착하는'), b8e: S('s08').end, b9: S('s09').start, bTail: w('s09', '늦게'), thunderEnd: sc('thunder').end,
    c0: sc('line').start, c10: S('s10').start, cStr: w('s10', '곧게'), cInf: w('s10', '위아래로'), c10e: S('s10').end, c11: S('s11').start, cCut: [w('s11', '어느'), w('s11', '높이에서'), w('s11', '가로로')], cSame: w('s11', '똑같'), c12: S('s12').start, cOne: w('s12', '한 장만'), cDot: w('s12', '점'), lineEnd: sc('line').end,
    d0: sc('flat').start, d13: S('s13').start, dDot: w('s13', '점'), dLine: w('s13', '끝없이'), d13e: S('s13').end, d14: S('s14').start, dFar: w('s14', '먼'), dNever: w('s14', '완전히'), d14e: S('s14').end, d15: S('s15').start, dUp: w('s15', '위에서'), dDown: w('s15', '내려오는'), dName: w('s15', '아다마르의'), flatEnd: sc('flat').end,
    e0: sc('four').start, e16: S('s16').start, ePt: w('s16', '점'), eLine: w('s16', '오차원에'), e16e: S('s16').end, e17: S('s17').start, eFar: w('s17', '늦게'), eTail: w('s17', '꼬리가'), fourEnd: sc('four').end,
    f0: sc('rule').start, f18: S('s18').start, fOdd: w('s18', '홀쑤'), fEven: w('s18', '짝수'), f18e: S('s18').end, f19: S('s19').start, fName: w('s19', '강한'), f19e: S('s19').end, f20: S('s20').start, fLate: w('s20', '늦게'), fZero: w('s20', '지워'), ruleEnd: sc('rule').end,
    g0: sc('limit').start, g21: S('s21').start, g22: S('s22').start, gWeak: w('s22', '약해'), gFast: w('s22', '아주'), limitEnd: sc('limit').end,
    z0: sc('close').start, z23: S('s23').start, zFar: w('s23', '먼'), z24: S('s24').start, z24e: S('s24').end, z25: S('s25').start, zPass: w('s25', '지나가고'), zQuiet: w('s25', '고요'), z26: S('s26').start, end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}

// ---- 소리 -------------------------------------------------------------------------------------------------------------------------------
// 이 편은 소리가 주제다: 홀수 차원의 짧은 소리는 '톡' 하나로 끝나고, 짝수 차원과 천둥은 같은 '톡' 뒤에 꼬리가 이어진다.
// 꼬리의 세기 표는 화면 그래프와 같은 식(waves.trace)에서 온다. 모두 합성한 설명용 소리(녹음 아님). 처음 1초는 음악만.
import {trace} from './waves.mjs';
const NEAR = 0.541;   // 번개에서 가장 가까운 곳 ÷ 가장 먼 곳의 거리(world3d 의 BOLT·MIC)
const AR4 = 1.64;    // 4차원 장면에서 점 → 듣는 자리까지 걸리는 시간(거리 ÷ 빠르기, scenes.mjs 의 PQ)
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  const click = (id, at, means, g = -18) => add(id, at, 'noise', {dur: 0.13, low: 140, high: 660, attack: 0.002, release: 0.11, gain_db: g}, means);
  const tail = (id, at, n, sec, means, g = -14) => { const v = trace(n, 0.55, 0.55 + 3.4, {M: 240, s: 0.085}).map(Math.abs), mx = Math.max(...v), i0 = v.indexOf(mx), pts = []; for (let k = 0; k <= 40; k++) { const i = Math.min(239, Math.round(i0 + (239 - i0) * k / 40)), u = k / 40; pts.push([+(sec * u).toFixed(3), +(Math.sqrt(v[i] / mx) * (1 - u ** 4)).toFixed(4)]); } add(id, at, 'env_noise', {points: pts, low: 110, high: 420, fade: 0.01, gain_db: g}, means); };
  const thunder = (id, at, sec, means, g = -15) => add(id, at, 'env_noise', {points: [[0, 0], [0.03, 1], [0.14, 0.72], [0.3, 0.9], [0.45, 0.55], [0.62, 0.7], [0.8, 0.34], [1, 0]].map(([u, a]) => [+(u * sec).toFixed(3), a]), low: 55, high: 300, fade: 0.02, gain_db: g}, means);
  // hook: 번쩍은 소리가 없고, 천둥은 늦게 와서 길게 끈다
  thunder('h_th', 1.0, 3.4, '천둥이 길게 이어진다', -17); thunder('h_th2', p.h2 + 0.55, 2.6, '4차원의 소리도 천둥처럼 길다', -19);
  // clean
  click('a_pop', p.pop, '풍선이 터진다', -15); click('a_mic', p.pass, '껍질이 마이크를 지난다', -16);
  // thunder
  const e2 = p.b8 + 0.1, last = Math.max(e2 + 2, p.b9 - 0.5), first = e2 + (last - e2) * NEAR;
  add('b_fl', p.b6 + 0.05, 'whoosh', {dur: 0.7, f_start: 420, f_end: 180, q: 1.1, gain_db: -25}, '번개가 줄 전체에서 번쩍인다');
  thunder('b_1', p.bNear, Math.max(1.2, p.b7e - p.bNear + 0.4), '가까운 곳의 소리부터 차례로 온다', -18); thunder('b_2', first, last - first + 0.9, '도착하는 때가 달라 길게 이어진다', -16);
  // line
  add('c_str', p.cStr, 'whoosh', {dur: 1.3, f_start: 180, f_end: 420, q: 1.1, gain_db: -26}, '줄을 곧게 편다'); add('c_inf', p.cInf, 'tone', {freq: 196, dur: 1.6, glide_to: 392, gain_db: -27, attack: 0.1, release: 0.5}, '위아래로 끝없이 늘인다');
  p.cCut.forEach((t, i) => add('c_cut' + i, t, 'tick', {freq: 330, decay: 0.16, gain_db: -23}, '가로로 자른다(어느 높이나 같은 음)')); add('c_one', p.cOne, 'whoosh', {dur: 0.9, f_start: 200, f_end: 400, q: 1.1, gain_db: -27}, '한 장만 떼어 낸다'); add('c_dot', p.cDot, 'tick', {freq: 262, decay: 0.2, gain_db: -22}, '점 하나');
  // flat: 톡 + 2차원 꼬리
  [[p.dDot - 0.1, '점 하나의 짧은 소리'], [p.d14 + 0.05, '줄의 먼 곳에서 소리가 뒤따라온다'], [p.dDown - 0.2, '같은 소리를 한 차원 위에서 내려다본다']].forEach(([t, m], i) => { click('d_c' + i, t + 1.33, m, -19); tail('d_t' + i, t + 1.35, 2, i === 1 ? 4.2 : 2.6, '2차원의 꼬리(계산한 세기)', -17); });
  // four
  [[p.e0 + 0.15, '4차원의 짧은 소리'], [p.e17 + 0.35, '줄의 먼 곳에서 온 소리가 꼬리가 된다']].forEach(([t, m], i) => { click('e_c' + i, t + (i ? AR4 : 0.9), m, -19); tail('e_t' + i, t + (i ? AR4 : 0.9) + 0.02, 4, i ? 3.2 : 2.0, '4차원의 꼬리(계산한 세기)', -16); });
  add('e_line', p.eLine, 'tone', {freq: 196, dur: 1.5, glide_to: 392, gain_db: -28, attack: 0.1, release: 0.5}, '5차원의 줄이 나타난다');
  // rule: 홀수는 톡, 짝수는 톡 + 꼬리
  click('f_odd', p.fOdd, '홀수 차원: 꼬리가 없다', -17); click('f_even', p.fEven, '짝수 차원', -18); tail('f_ev', p.fEven + 0.02, 2, 2.0, '짝수 차원: 꼬리가 남는다', -17);
  add('f_can', p.fLate, 'tone', {freq: 220, dur: Math.max(0.8, p.fZero + 0.5 - p.fLate), gain_db: -26, attack: 0.15, release: 0.45}, '늦게 온 소리들'); add('f_can2', p.fLate + 0.05, 'tone', {freq: 222.5, dur: Math.max(0.8, p.fZero + 0.45 - p.fLate), gain_db: -26, attack: 0.15, release: 0.45}, '서로 지워진다');
  // limit
  click('g_c', p.g0 + 1.2, '4차원의 짧은 소리', -19); tail('g_t', p.g0 + 1.22, 4, 2.6, '꼬리는 금세 약해진다', -17);
  add('g_fast', p.gFast + 0.8, 'chirp', {points: [[0, 588, 0], [0.12, 588, 1], [0.3, 588, 0.5], [0.5, 588, 0]], gain_db: -25}, '아주 빠르게 떨리는 파동: 꼬리가 거의 없다');
  // close
  tail('z_t', p.z23 + 1.0, 4, 3.0, '먼 곳의 소리가 뒤따라온다', -19); thunder('z_th', p.z24 + 0.5, 2.2, '늦게 도착한 먼 곳의 소리', -20); click('z_clap', p.zPass, '짧은 소리 하나가 지나가고, 고요', -17);
  return ev;
}
