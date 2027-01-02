// 131 4차원의 소리 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export const D = {near: 1.0, far: 1.0};
/** 첫 장면 두 번개의 물결 반지름 = a + c × 초(들판 좌표). 천둥 소리도 같은 수로 도착 시각을 잰다. 첫째는 첫 말(1.2초)보다 먼저, 둘째는 질문이 끝난 쉼(8.6~9.8초)에 마이크에 닿는다 */
export const WAVE1 = [0.75, 2.9], WAVE2 = [0.1, 1.0];
const BD = [2.087, 3.959];   // 마이크에서 번개의 가장 가까운 곳과 가장 먼 곳(world3d 의 BOLT·MIC)
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    hQ: S('s02').start, h2: w('s02', '천둥처럼') - 0.3, morph: [S('s02').end - 0.45, S('s02').end + 0.45], hookEnd: sc('hook').end,
    a0: sc('clean').start, a3: S('s03').start, pop: w('s03', '터지면'), aShell: w('s03', '얄븐'), a4: S('s04').start, pass: w('s04', '지나는'), a4e: S('s04').end, aQuiet: w('s04', '조용해'), a5: S('s05').start, a5e: S('s05').end, cleanEnd: sc('clean').end,
    b0: sc('thunder').start, b6: S('s06').start, bLine: w('s06', '길이가'), b6e: S('s06').end, b7: S('s07').start, emit: w('s07', '한꺼번에'), bNear: w('s07', '먼저'), bFar: w('s07', '나중에'), b7e: S('s07').end, b8: S('s08').start, b8d: w('s08', '도착하는'), b8e: S('s08').end, b9: S('s09').start, bTail: w('s09', '늦게'), thunderEnd: sc('thunder').end,
    c0: sc('line').start, c10: S('s10').start, cStr: w('s10', '곧게'), cInf: w('s10', '위아래로'), c10e: S('s10').end, c11: S('s11').start, cCut: [w('s11', '어느'), w('s11', '높이에서'), w('s11', '가로로')], cSame: w('s11', '똑같'), c12: S('s12').start, cOne: w('s12', '한 장만'), cDot: w('s12', '점'), lineEnd: sc('line').end,
    d0: sc('flat').start, d13: S('s13').start, dDot: w('s13', '점'), dLine: w('s13', '끝없이'), d13e: S('s13').end, d14: S('s14').start, dFar: w('s14', '먼'), dNever: w('s14', '완전히'), d14e: S('s14').end, d15: S('s15').start, dUp: w('s15', '위에서'), dDown: w('s15', '내려오는'), dName: w('s15', '아다마르의'), flatEnd: sc('flat').end,
    e0: sc('four').start, e16: S('s16').start, ePt: w('s16', '점'), eLine: w('s16', '오차원에'), e16e: S('s16').end, e17: S('s17').start, eFar: w('s17', '늦게'), eTail: w('s17', '꼬리가'), e17e: S('s17').end, fourEnd: sc('four').end,
    f0: sc('rule').start, f18: S('s18').start, fOdd: w('s18', '홀쑤'), fEven: w('s18', '짝수'), f18e: S('s18').end, f19: S('s19').start, fName: w('s19', '강한'), f19e: S('s19').end, f20: S('s20').start, fLate: w('s20', '늦게'), fZero: w('s20', '지워'), ruleEnd: sc('rule').end,
    g0: sc('limit').start, g21: S('s21').start, g22: S('s22').start, gWeak: w('s22', '약해'), gFast: w('s22', '아주'), limitEnd: sc('limit').end,
    z0: sc('close').start, z23: S('s23').start, zFar: w('s23', '먼'), z24: S('s24').start, z24e: S('s24').end, z25: S('s25').start, zPass: w('s25', '지나가고'), zQuiet: w('s25', '고요'), z26: S('s26').start, end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}

// ---- 소리 -------------------------------------------------------------------------------------------------------------------------------
// 이 편은 소리가 주제다: 3차원의 풍선은 '펑' 하나로 끝나고, 2·4차원과 천둥은 같은 소리 뒤에 꼬리가 이어진다.
// 2027-01-02 사용자 "천둥 소라 효과는 없네?": 첫 판의 천둥은 55~300 Hz 잡음이라 전화기에서 거의 들리지 않았다. 천둥·풍선·꼬리는 이제
// tools/real_sound.py 가 화면의 번개 줄과 마이크 사이 거리에서 계산해 만든다(real_sound.json). 꼬리의 세기 표는 화면 그래프와 같은 식(waves.trace)이고, 작은 소리도 귀에 들리게 0.3제곱으로 편다(2·4차원 모두 같은 방법). 모두 만든 소리(녹음 아님).
import {trace} from './waves.mjs';
const AR4 = 1.64;    // 4차원 장면에서 점 → 듣는 자리까지 걸리는 시간(거리 ÷ 빠르기, scenes.mjs 의 PQ)
/** 가까운 벼락·먼 벼락의 대역별 세기(dB, 25·60·120·250·500·1k·2k·4k·8k·14k Hz 사이). 실제 천둥 녹음을 재서 정한 높낮이 */
const NEARBY = [-15, -5, -1, 0, -3, -7, -14, -23, -34], FARAWAY = [-13, -4, 0, 0, -4, -9, -18, -30, -44];
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // rel = 말소리 크기와 견준 가장 큰 0.4초의 크기(dB). duck = 말하는 동안 더 낮추는 양(run.sh mix 의 6 dB 에 더한다)
  const click = (id, at, means, rel = -7, far = 0) => add(id, at, 'real-pop', {rel, far}, means);
  const tail = (id, at, n, sec, means, rel = -5, o = {}) => { const v = trace(n, 0.55, 0.55 + 3.4, {M: 240, s: 0.085}).map(Math.abs), mx = Math.max(...v), i0 = v.indexOf(mx), pts = []; for (let k = 0; k <= 40; k++) { const i = Math.min(239, Math.round(i0 + (239 - i0) * k / 40)), u = k / 40; pts.push([+(sec * u).toFixed(3), +((v[i] / mx) ** 0.3 * (1 - u ** 4)).toFixed(4)]); } add(id, at, 'real-tail', {points: pts, rel, duck: 3, ...o}, means); };
  const thunder = (id, start, [r0, c], means, o) => add(id, start, 'real-thunder', {r0, c, spec: FARAWAY, echo: 5, wet: 1.3, close: 0, rel: 0, duck: 3, ...o}, means);
  // hook: 번쩍은 소리가 없고, 천둥은 늦게 와서 길게 끈다
  thunder('h_th', 0, WAVE1, '번개가 치고, 천둥이 길게 이어진다', {spec: NEARBY, close: 1, rel: 3, echo: 7, until: p.hQ + 2.0, fade: 2.0, duck: 6, swell: [[1.6, 0], [3.2, 6], [4.4, 8]]}); thunder('h_th2', p.h2, WAVE2, '질문 뒤의 쉼에 천둥이 굴러온다', {spec: NEARBY, close: 0.6, rel: 2, echo: 6, until: p.a3 + 1.5, fade: 1.5, swell: [[p.hookEnd - p.h2 - 0.3, 0], [p.a3 - p.h2, 6]]});
  // clean
  click('a_pop', p.pop, '풍선이 터진다', -5); click('a_mic', p.pass, '껍질이 마이크를 지난다: 한 번 크게 울리고 고요', -5, 0.15);
  // thunder
  const e2 = p.b8 + 0.1, c1 = BD[0] / Math.max(0.8, p.bNear - p.emit), c2 = BD[1] / Math.max(2, p.b9 - 0.5 - e2), cz = BD[1] / 2.6;   // scenes.mjs 의 thunder·close 와 같은 빠르기
  add('b_fl', p.b6 + 0.05, 'whoosh', {dur: 0.7, f_start: 420, f_end: 180, q: 1.1, gain_db: -25}, '번개가 줄 전체에서 번쩍인다');
  thunder('b_1', p.emit, [0, c1], '가까운 곳의 소리부터 차례로 온다', {close: 0.3, rel: 1, until: e2 + 0.2, fade: 0.9});
  thunder('b_2', e2, [0, c2], '도착하는 때가 달라 길게 이어지고, 말이 멈춘 사이 먼 곳의 꼬리가 굴러온다', {claps: 1, close: 0.3, rel: 1, echo: 9, wet: 1.6, duck: 8, until: p.c10 + 0.4, fade: 1.2, swell: [[p.b8e - e2, 0], [p.b8e - e2 + 0.5, 1], [p.b9 - e2 + 1, 2], [p.b9 - e2 + 2.5, 10]]});
  // line
  add('c_str', p.cStr, 'whoosh', {dur: 1.3, f_start: 180, f_end: 420, q: 1.1, gain_db: -26}, '줄을 곧게 편다'); add('c_inf', p.cInf, 'tone', {freq: 196, dur: 1.6, glide_to: 392, gain_db: -27, attack: 0.1, release: 0.5}, '위아래로 끝없이 늘인다');
  p.cCut.forEach((t, i) => add('c_cut' + i, t, 'tick', {freq: 330, decay: 0.16, gain_db: -23}, '가로로 자른다(어느 높이나 같은 음)')); add('c_one', p.cOne, 'whoosh', {dur: 0.9, f_start: 200, f_end: 400, q: 1.1, gain_db: -27}, '한 장만 떼어 낸다'); add('c_dot', p.cDot, 'tick', {freq: 262, decay: 0.2, gain_db: -22}, '점 하나');
  // flat: 톡 + 2차원 꼬리
  [[p.dDot - 0.1, '점 하나의 짧은 소리'], [p.d14 + 0.05, '줄의 먼 곳에서 소리가 뒤따라온다'], [p.dDown - 0.2, '같은 소리를 한 차원 위에서 내려다본다']].forEach(([t, m], i) => { click('d_c' + i, t + 1.33, m, -7, 0.15); tail('d_t' + i, t + 1.335, 2, i === 1 ? 5.9 : 2.8, '2차원의 꼬리: 먼 곳의 소리가 끝없이 뒤따라온다', -5, i === 1 ? {swell: [[p.d14e - t - 1.6, 0], [p.d14e - t - 1.0, 6]]} : {}); });
  // four
  [[p.e0 + 0.15, '4차원의 짧은 소리'], [p.e17 + 0.35, '줄의 먼 곳에서 온 소리가 꼬리가 된다']].forEach(([t, m], i) => { click('e_c' + i, t + (i ? AR4 : 0.9), m, -6, 0.15); tail('e_t' + i, t + (i ? AR4 : 0.9) + 0.005, 4, i ? 4.7 : 2.6, '4차원의 소리: 같은 펑 뒤에 꼬리가 남는다', -4, i ? {swell: [[p.e17e - t - AR4 - 0.3, 0], [p.e17e - t - AR4 + 0.3, 11]]} : {}); });
  add('e_line', p.eLine, 'tone', {freq: 196, dur: 1.5, glide_to: 392, gain_db: -28, attack: 0.1, release: 0.5}, '5차원의 줄이 나타난다');
  // rule: 홀수는 톡, 짝수는 톡 + 꼬리
  click('f_odd', p.fOdd, '홀수 차원: 꼬리가 없다', -5); click('f_even', p.fEven, '짝수 차원', -6); tail('f_ev', p.fEven + 0.005, 2, 2.8, '짝수 차원: 꼬리가 남는다', -4);
  add('f_can', p.fLate, 'tone', {freq: 220, dur: Math.max(0.8, p.fZero + 0.5 - p.fLate), gain_db: -26, attack: 0.15, release: 0.45}, '늦게 온 소리들'); add('f_can2', p.fLate + 0.05, 'tone', {freq: 222.5, dur: Math.max(0.8, p.fZero + 0.45 - p.fLate), gain_db: -26, attack: 0.15, release: 0.45}, '서로 지워진다');
  // limit
  click('g_c', p.g0 + 1.2, '4차원의 짧은 소리', -7, 0.15); tail('g_t', p.g0 + 1.205, 4, 2.6, '꼬리는 금세 약해진다', -6);
  add('g_fast', p.gFast + 0.8, 'chirp', {points: [[0, 588, 0], [0.12, 588, 1], [0.3, 588, 0.5], [0.5, 588, 0]], gain_db: -25}, '아주 빠르게 떨리는 파동: 꼬리가 거의 없다');
  // close
  tail('z_t', p.z23 + 1.0, 4, 4.4, '먼 곳의 소리가 뒤따라온다', -5);
  thunder('z_th', p.z24, [0, cz], '늦게 도착한 먼 곳의 소리: 말이 멈춘 사이 천둥이 굴러간다', {rel: 1, close: 0.2, until: p.z25 - 0.05, fade: 0.9, swell: [[p.z24e - p.z24, 0], [p.z24e - p.z24 + 0.6, 5]]}); click('z_clap', p.zPass, '짧은 소리 하나가 지나가고, 고요', -4);
  return ev;
}
