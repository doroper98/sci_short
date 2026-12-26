// 아재개그 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id).start, e = id => S(id).end, b = id => S(id).start;
  // 3·2·1: 물음이 끝나고 답이 나올 때까지를 셋으로 똑같이 나눈다(읽지 않는다)
  const count = (q, a) => { const t0 = e(q) + 0.12, d = (b(a) - 0.08 - t0) / 3; return [t0, t0 + d, t0 + 2 * d, b(a) - 0.08]; };
  const p = {q1: e('s01'), c1: count('s01', 's02'), a1: b('s02') - 0.08, r0: sc('rain'), c2: count('s03', 's04'), a2: b('s04') - 0.08, w0: sc('sea'), a3: b('s06') - 0.1, kk: tl.wordStart('s06', '깡이'), bb: tl.wordStart('s06', '밥입니다'), seaEnd: tl.scenes.find(x => x.id === 'sea').end, k0: sc('ask'), k1: tl.wordStart('s07', '정말'),
    s0: sc('split'), s8: b('s08'), s9: b('s09'), s9b: tl.wordStart('s09', '띄어'), b0: sc('brain'), b10b: tl.wordStart('s10', '하나만'), b11: b('s11'), b11b: tl.wordStart('s11', '두'), b12: b('s12'), b12b: tl.wordStart('s12', '뜻을'), b13: b('s13'), b13b: tl.wordStart('s13', '기쁨과'),
    g0: sc('age'), g14b: b('s14b'), g15: b('s15'), g15b: tl.wordStart('s15', '사십대'), g15e: e('s15'), g16: b('s16'), g16e: e('s16'), h0: sc('korea'), h1: tl.wordStart('s17', '십대는'), h2: tl.wordStart('s17', '사십대'), d0: sc('dad'), d1: tl.wordStart('s18', '아이가'), y0: sc('young'), y19b: tl.wordStart('s19', '직접'), y2: tl.wordStart('s19', '오히려'), z0: sc('slice'), z1: tl.wordStart('s20', '나이가'), z2: tl.wordStart('s20', '세대가'), e0: sc('close'), e1: tl.wordStart('s21', '아재만'), end: tl.duration};
  CACHE = {tl, p}; return p;
}

// ---- 소리: 화면에서 일어나는 일마다 하나. 모두 설명용 합성음 ----
export const SH = 0.72;   // 반성문 한 장을 넘기는 간격(초, scenes.mjs hook 과 같은 값)
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  const count = (id, c) => { for (let i = 0; i < 3; i++) add(id + i, c[i], 'tick', {freq: [392, 392, 440][i], decay: 0.13, gain_db: -21}, '초읽기 ' + (3 - i)); };
  // 답: 낮은 "두둥" 두 번(두 뜻이 갈라지는 두 낱말)
  const hit = (id, at, gap = 0.22) => { add(id + 'a', at, 'tick', {freq: 175, decay: 0.32, gain_db: -17}, '답이 나온다'); add(id + 'b', at + gap, 'tick', {freq: 262, decay: 0.36, gain_db: -18}, '두 낱말이 갈라진다'); };
  // hook
  add('h_pen', 0.0, 'noise', {dur: 0.66, low: 300, high: 690, attack: 0.02, release: 0.15, gain_db: -27}, '연필로 쓴다(첫 소리)');
  const n = Math.max(1, Math.floor((p.a1 - 0.35) / SH)); for (let i = 1; i <= n; i++) { add('h_flip' + i, i * SH, 'whoosh', {dur: 0.55, f_start: 480, f_end: 180, q: 1.1, gain_db: -24}, '반성문 한 장이 떨어진다'); add('h_land' + i, i * SH + 0.58, 'tick', {freq: 131, decay: 0.09, gain_db: -26}, '종이가 바닥에 닿는다'); }
  count('h_c', p.c1); hit('h_hit', p.a1 + 0.08);
  // rain
  add('r_rain', p.r0, 'noise', {dur: Math.max(1, p.a2 - p.r0), low: 260, high: 680, attack: 0.25, release: 0.3, gain_db: -31}, '비가 내린다');
  count('r_c', p.c2); hit('r_hit', p.a2 + 0.08); add('r_sit', p.a2 + 0.4, 'tone', {freq: 262, dur: 0.6, glide_to: 131, gain_db: -23, attack: 0.02, release: 0.3}, '구름이 체중계에 앉아 바늘이 올라간다');
  // sea
  for (let k = 0; k < 3; k++) add('s_push' + k, p.w0 + 0.45 + k * 0.62, 'tick', {freq: k % 2 ? 147 : 220, decay: 0.12, gain_db: -23}, '새우와 고래가 맞선다');
  add('s_win', p.a3 + 0.05, 'tone', {freq: 262, dur: 0.6, glide_to: 392, gain_db: -23, attack: 0.02, release: 0.3}, '새우 승');
  add('s_kk', p.kk, 'tick', {freq: 175, decay: 0.34, gain_db: -16}, '"깡" 과 새우깡'); add('s_bowl', p.bb - 0.4, 'whoosh', {dur: 0.5, f_start: 180, f_end: 440, q: 1.2, gain_db: -26}, '밥그릇이 올라온다'); add('s_bb', p.bb, 'tick', {freq: 262, decay: 0.38, gain_db: -16}, '"밥" 과 고래밥');
  // ask
  add('k_wave', p.k0 + 0.2, 'tone', {freq: 330, dur: 1.1, glide_to: 262, gain_db: -27, attack: 0.05, release: 0.5}, '개그가 다섯 나이대로 퍼진다'); add('k_two', p.k1, 'tick', {freq: 392, decay: 0.16, gain_db: -23, repeat: 2, interval: 0.16}, '40대와 50대에만 불이 켜져 있다');
  // split
  add('l_in', p.s0 + 0.2, 'tone', {freq: 262, dur: 1.4, gain_db: -27, attack: 0.1, release: 0.4}, '한 소리'); add('l_up', p.s9 - 0.05, 'tone', {freq: 262, dur: 0.9, glide_to: 392, gain_db: -25, attack: 0.04, release: 0.4}, '첫째 뜻: 세계적'); add('l_dn', p.s9b - 0.05, 'tone', {freq: 262, dur: 0.9, glide_to: 175, gain_db: -25, attack: 0.04, release: 0.4}, '둘째 뜻: 글로 받는 벌');
  // brain
  add('b_two', p.b0 + 0.3, 'tone', {freq: 262, dur: 1.2, gain_db: -29, attack: 0.1, release: 0.5}, '뜻이 뇌로 들어간다'); add('b_one', p.b10b, 'tone', {freq: 330, dur: 0.8, glide_to: 196, gain_db: -26, attack: 0.03, release: 0.4}, '한 뜻만 남는다');
  add('b_both', p.b11b - 0.2, 'swell', {freqs: [262, 392], dur: 1.4, gain_db: -25}, '두 뜻이 함께 켜진다'); add('b_hot', p.b12b - 0.2, 'swell', {freqs: [196, 294, 392], dur: 1.6, gain_db: -26}, '뜻을 고르는 곳이 활발해진다'); add('b_deep', p.b13b - 0.3, 'swell', {freqs: [147, 220, 330], dur: 1.7, gain_db: -25}, '보상에 반응하는 곳이 활발해진다');
  for (let i = 0; i < 11; i++) add('g_p' + i, p.g0 + 1.25 + i * 0.42, 'tick', {freq: 220 + i * 14, decay: 0.06, gain_db: -27}, '나이대별로 답할 사람들이 선다');
  // age: 점 열한 개가 차례로 찍힌다(높이 = 점수)
  const N = 11, dots = (id, t0, t1, f) => { for (let k = 0; k < N; k++) add(id + k, t0 + (t1 - t0) * invEase(k / (N - 1)), 'tick', {freq: f(k), decay: 0.07, gain_db: -25}, '점수 점'); };
  dots('g_r', p.g15 - 0.1, p.g15e - 0.6, k => 262 + k * 16 + (k > 7 ? 60 : 0)); dots('g_n', p.g16 - 0.1, p.g16e - 0.8, k => 330 - k * 13);
  // korea
  add('c_a', p.h1 - 0.1, 'tick', {freq: 330, decay: 0.2, gain_db: -21}, '10대: 비언어 유머'); add('c_b', p.h2 - 0.1, 'tick', {freq: 220, decay: 0.24, gain_db: -21}, '40대 이상: 말로 웃기는 유머');
  // dad
  add('d_up', p.d1 - 0.4, 'tone', {freq: 196, dur: 0.9, glide_to: 330, gain_db: -25, attack: 0.04, release: 0.4}, '아빠와 아이가 앞으로 나온다');
  // young
  add('y_up', p.y19b - 0.1, 'tone', {freq: 220, dur: Math.max(0.8, p.y2 + 0.5 - p.y19b), glide_to: 392, gain_db: -25, attack: 0.06, release: 0.4}, '청년의 받침대가 올라간다');
  // slice
  add('z_cut', p.z0 + 0.3, 'whoosh', {dur: 0.9, f_start: 460, f_end: 200, q: 1.2, gain_db: -26}, '한 시점의 단면이 놓인다'); add('z_q1', p.z1, 'tick', {freq: 294, decay: 0.16, gain_db: -23}, '나이가 들어서?'); add('z_q2', p.z2 - 0.1, 'tick', {freq: 330, decay: 0.16, gain_db: -23}, '그 세대라서?');
  // close
  add('e_wave', p.e0 + 0.2, 'tone', {freq: 330, dur: 1.1, glide_to: 262, gain_db: -28, attack: 0.05, release: 0.5}, '개그가 퍼진다'); for (let i = 0; i < 3; i++) add('e_on' + i, p.e1 + 0.12 * i + 0.1, 'tick', {freq: [262, 330, 392][i], decay: 0.24, gain_db: -23}, '나머지 나이대에도 불이 켜진다'); add('e_end', p.end - 2.2, 'tone', {freq: 196, dur: 2.0, gain_db: -32, attack: 0.5, release: 1.0}, '맺음');
  return ev;
}
const invEase = y => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, e = m < 0.5 ? 4 * m ** 3 : 1 - (-2 * m + 2) ** 3 / 2; e < y ? a = m : b = m; } return a; };
