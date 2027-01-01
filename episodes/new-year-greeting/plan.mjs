// 새해 인사 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export const AI_STEP = 0.55;    // hook: AI 쪽 말풍선이 쌓이는 간격(초)
export const TYPE = 2.6;        // hook: 한 줄을 썼다 지우는 한 바퀴(초)
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const sc = id => tl.scenes.find(x => x.id === id).start, e = id => tl.sentence(id).end, b = id => tl.sentence(id).start, w = (i, x) => tl.wordStart(i, x);
  const p = {q1: e('s02'), a0: sc('string'), a1: w('s03', '안부를'), a2: b('s04'), a3: w('s04', '패틱'), a4: w('s04', '말을'), i0: sc('instant'), i1: w('s05', '답이'), i2: w('s05', '다음'), i3: b('s06'), i4: w('s06', '곧바로'), i5: w('s06', '고민을'), i6: w('s06', '사람보다'), i6e: e('s06'),
    u0: sc('study'), u1: w('s07', '자기'), u2: w('s07', '한쪽은'), u3: w('s07', '다른'), u4: b('s08'), u5: w('s08', '더'), u6: e('s08') - 0.4,
    w0: sc('weeks'), w1: w('s09', '실쩨'), w2: w('s09', '조금'), b0: sc('bar'), b1: w('s10', '애쓰지'), b2: w('s10', '사람에게'), b2e: e('s10'), b3: b('s11'), b4: w('s11', '전보다'), b4e: e('s11'),
    d0: sc('mail'), d1: w('s12', '말쏨씨가'), m0: b('s13') - 0.45, m4: w('s13', '먼저'), m5: w('s13', '망설이던'), m5e: e('s13'),
    c0: sc('close'), c1: w('s14', '내'), c3: w('s14', '하지만'), c4: w('s14', '전부'), e0: sc('ending'), e1: b('s16'), e2: w('s16', '먼저'), end: tl.duration};
  CACHE = {tl, p}; return p;
}
/** AI 쪽 말풍선이 나오는 시각(hook) */
export const aiTimes = p => { const L = []; for (let t = 0.12; t < p.q1 - 0.2; t += AI_STEP) L.push(t); return L; };

/** 높이뛰기: 같은 힘으로 뛰는 시각(t = 꼭대기). hit 이면 올라간 가로대에 걸린다 */
export const hops = p => [{t: p.b0 + 0.9}, {t: p.b1 + 0.15}, {t: p.b3 + 0.5, hit: 1}, {t: p.b4 - 0.3, hit: 1}, {t: p.b4 + 1.1, hit: 1}];

// ---- 소리: 화면에서 일어나는 일마다 하나. 모두 설명용 합성음 ----
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  const tick = (id, at, f, g, means, d = 0.09) => add(id, at, 'tick', {freq: f, decay: d, gain_db: g}, means);
  add('h_in', 0.0, 'whoosh', {dur: 0.5, f_start: 200, f_end: 420, q: 1.1, gain_db: -25}, '말풍선이 밀려 올라온다(첫 소리)');
  aiTimes(p).forEach((t, i) => tick('h_a' + i, t, i % 2 ? 392 : 330, -24, i % 2 ? 'AI 의 답이 곧바로 온다' : '말을 건다'));
  for (let t = 0.3, i = 0; t < p.q1 - 0.3; t += TYPE, i++) { for (let k = 0; k < 5; k++) tick(`h_t${i}_${k}`, t + k * 0.2, 175, -28, '글자를 누른다', 0.04); add('h_d' + i, t + 1.5, 'whoosh', {dur: 0.5, f_start: 420, f_end: 180, q: 1.2, gain_db: -28}, '쓴 글을 지운다'); }
  add('s_up', p.a1 - 0.3, 'tone', {freq: 175, dur: 1.5, glide_to: 262, gain_db: -25, attack: 0.1, release: 0.5}, '실이 팽팽해진다'); for (let i = 0; i < 3; i++) tick('s_p' + i, p.a1 + 0.2 + i * 1.5, 294, -24, '안부가 실을 타고 건너간다', 0.3); tick('s_n', p.a3, 392, -22, '이름이 붙는다', 0.3); add('s_bond', p.a4, 'tone', {freq: 262, dur: 1.4, glide_to: 330, gain_db: -26, attack: 0.15, release: 0.6}, '주고받은 말로 실이 물들며 두 사람이 이어진다');
  tick('i_s', p.i0 + 0.5, 262, -22, '인사를 보낸다', 0.16); for (let k = 0, t = p.i1 - 0.4; t < p.i3 - 0.5; t += 1.0, k++) tick('i_w' + k, t, 147, -25, '기다리는 시간이 간다', 0.07);
  for (let k = 0; k < 3; k++) tick('i_r' + k, [p.i4, p.i5 + 0.5, p.i6][k], [330, 392, 440][k], -23, 'AI 가 곧바로 답한다', 0.12);
  add('u_in', p.u0 + 0.2, 'tone', {freq: 196, dur: 1.2, glide_to: 262, gain_db: -27, attack: 0.08, release: 0.4}, '참가자들이 선다'); tick('u_a', p.u2, 392, -22, '내 편만 드는 AI', 0.2); tick('u_b', p.u3, 262, -22, '담담한 AI', 0.2);
  add('u_c', p.u4 - 0.1, 'tone', {freq: 220, dur: 1.4, gain_db: -27, attack: 0.1, release: 0.4}, '담담한 쪽의 분포'); add('u_d', p.u5 - 0.2, 'tone', {freq: 220, dur: 1.2, glide_to: 247, gain_db: -24, attack: 0.05, release: 0.4}, '분포가 조금 옮겨 간다');
  for (let k = 0; k < 12; k++) tick('w_d' + k, p.w0 + 0.35 + k * 0.2, 262 + 8 * k, -27, '대화한 날', 0.06); add('w_h', p.w1 - 0.2, 'tone', {freq: 262, dur: 1.2, gain_db: -26, attack: 0.08, release: 0.4}, '두 기둥이 올라온다'); tick('w_l', p.w2, 233, -23, '조금 낮다', 0.3);
  hops(p).forEach((h, i) => tick('b_h' + i, h.t, h.hit ? 131 : 294, h.hit ? -21 : -24, h.hit ? '같은 높이로 뛰었지만 가로대에 걸린다' : '가로대를 넘는다', h.hit ? 0.2 : 0.12)); for (let k = 0; k < 3; k++) tick('b_s' + k, p.b1 + 0.5 + k * 0.9, [330, 370, 415][k], -23, '애쓰지 않아도 이해받은 경험이 쌓인다', 0.12);
  tick('d_a', p.d1, 196, -24, '말솜씨의 문제는 아님', 0.24);
  add('m_in', p.m0 + 0.1, 'whoosh', {dur: 1.0, f_start: 220, f_end: 480, q: 1.1, gain_db: -25}, '봉투 100개가 놓인다'); add('m_31', p.m0 + 1.2, 'swell', {freqs: [196, 294], dur: 1.4, gain_db: -25}, '31개가 보내진다'); for (let k = 0; k < 6; k++) tick('m_w' + k, p.m4 + 0.5 + k * 0.45, 330 + 16 * k, -25, '친한 친구에게 먼저 보낸다', 0.1); add('m_53', p.m5 - 0.2, 'swell', {freqs: [220, 330, 440], dur: 1.8, gain_db: -23}, '53개로 늘어난다');
  for (let k = 0; k < 3; k++) tick('c_b' + k, p.c1 + 0.8 + k * 0.8, [294, 330, 330][k], -24, '가볍게 몇 마디가 오간다', 0.14); tick('c_s', p.c4 + 0.5, 440, -22, '인사를 보낸다', 0.3);
  add('e_in', p.e0 + 0.3, 'tone', {freq: 131, dur: 3.0, gain_db: -31, attack: 0.6, release: 1.2}, '많은 휴대폰이 깜박인다'); add('e_go', p.e2 - 0.1, 'tone', {freq: 262, dur: 1.6, glide_to: 392, gain_db: -26, attack: 0.1, release: 0.8}, '한 줄이 건너간다'); tick('e_hit', p.e2 + 1.5, 392, -25, '받은 휴대폰이 켜진다', 0.5);
  return ev;
}
