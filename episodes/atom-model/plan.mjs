// 93 원자 모형 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts: 일초도 · 천팔백팔년 · 천구백이심늉년 · 백억분의 일초도 · 영 쩜 영오삼 …).
import {N1} from './model.mjs';
let CACHE = null;

/** 측정 장면: 시각 t 까지 쌓인 점 수(s14 첫 '발견되지만'부터 하나씩, 뒤로 갈수록 빨라져 s15 '구름이'에 거의 다). */
export function measured(t, p) {
  if (t < p.m0) return 0;
  const slow = p.mSlow, k = (t - p.m0);
  if (t < slow) return Math.floor(k / p.mGap) + 1;                  // 처음 몇 개는 하나씩(소리와 함께)
  const n0 = Math.floor((slow - p.m0) / p.mGap) + 1, u = Math.min(1, (t - slow) / (p.mFull - slow));
  return Math.min(N1, Math.floor(n0 + (N1 - n0) * Math.pow(u, 2.2)));
}

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    // hook — 결과 먼저: 0.15~1.5초 궤도 고리가 점으로 풀려 구름으로 퍼짐, 3.6~5.0초 다시 고리로(처음 상태)
    hUnravel: [0.04, 1.0], hBack: [3.6, 5.0], morph: [S('s01').end - 0.3, S('s01').end + 0.6], hookEnd: sc('hook').end,
    // history
    h2: S('s02').start, h2Atom: w('s02', '아톰은'), h2Cut: w('s02', '쪼갤'), h2Dalton: w('s02', '돌턴은'), h2Ball: w('s02', '단단한'),
    h3: S('s03').start, h3Thomson: w('s03', '톰슨이'), h3Electron: w('s03', '전자를'), h3Pudding: w('s03', '양전하'),
    h4: S('s04').start, h4Fire: w('s04', '쏘자'), h4Pass: w('s04', '대부분'), h4Back: w('s04', '뒤로'),
    h5: S('s05').start, h5Ruth: w('s05', '러더퍼드는'), h5Small: w('s05', '수만'), h5Nuc: w('s05', '핵에'),
    historyEnd: sc('history').end,
    // planet
    p6: S('s06').start, p6Planet: w('s06', '행성처럼'),
    // collapse
    c7: S('s07').start, c7Light: w('s07', '빛을'), c7Lose: w('s07', '에너지를'),
    c8: S('s08').start, c8Spiral: w('s08', '나선을'), c8Fall: w('s08', '떨어져'), c8Time: w('s08', '백억분의'),
    c9: S('s09').start, c9Real: w('s09', '실제'), c9Years: w('s09', '수십억'),
    // bohr
    b10: S('s10').start, b10Orbits: w('s10', '띄엄띄엄'), b10NoLight: w('s10', '빛을'),
    b11: S('s11').start, b11Color: w('s11', '색을'), b11Why: w('s11', '왜'),
    // wave
    v12: S('s12').start, v12Wave: w('s12', '파동으로'),
    v13: S('s13').start, v13Spread: w('s13', '퍼져'), v13Prob: w('s13', '확률로'),
    // cloud
    m14: S('s14').start, m0: w('s14', '발견되지만'), m14Diff: w('s14', '다릅니다'),
    m15: S('s15').start, m15Stack: w('s15', '쌓으면'), m15Cloud: w('s15', '구름이'),
    m16: S('s16').start, m16Count: w('s16', '세면'), m16Peak: w('s16', '영'), m16Bohr: w('s16', '보어의'),
    // stable
    t17: S('s17').start, t17Same: w('s17', '변하지'), t17NoLight: w('s17', '빛을'),
    t18: S('s18').start, t18Squeeze: w('s18', '좁게'), t18Up: w('s18', '커집니다'),
    t19: S('s19').start, t19Pull: w('s19', '핵이'), t19Low: w('s19', '가장'), t19Floor: w('s19', '내려갈'),
    // shapes
    f20: S('s20').start, f20S: w('s20', '공'), f20P: w('s20', '아령'),
    f21: S('s21').start, f21Name: w('s21', '궤도라는'), f21NoPath: w('s21', '없습니다'),
    f22: S('s22').start, f22Bond: w('s22', '겹쳐'), f22Mol: w('s22', '분자의'),
    // myth / close
    y23: S('s23').start, y23Step: w('s23', '한'),
    z24: S('s24').start, z24Low: w('s24', '더'), end: tl.duration,
  };
  // 측정: '발견되지만'부터 0.55초 간격으로 하나씩 '다릅니다' 끝까지, 그 뒤 빨라져 s15 '구름이' + 0.4 에 다 쌓임
  p.mGap = 0.55; p.mSlow = S('s14').end + 0.3; p.mFull = p.m15Cloud + 0.4;
  // 나선: s07 '빛을'에 시작(처음은 아주 느리게) → s08 '나선을'에서 빨라져 '백억분의'에 핵에 닿음. tau(t) 는 scenes 가 같은 식으로 쓴다.
  p.spiral = [p.c7Light, p.c8Time];
  CACHE = {tl, p};
  return p;
}

/** 나선의 진행 τ(0..1): 처음 구간은 τ 가 0.15 까지만 느리게, s08 '나선을'부터 끝까지 빨리. 실제 시간 = τ · 1.56 × 10⁻¹¹ 초. */
export function spiralTau(t, p) {
  const [a, b] = p.spiral, m = p.c8Spiral;
  if (t <= a) return 0;
  if (t < m) return 0.15 * (t - a) / (m - a);
  return Math.min(1, 0.15 + 0.85 * Math.pow(Math.min(1, (t - m) / (b - m)), 1.4));
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // hook
  add('h_unravel', 0.0, 'whoosh', {dur: 1.5, f_start: 160, f_end: 560, q: 1.2, gain_db: -22}, '궤도 고리가 점으로 풀려 구름으로 퍼진다(첫 소리)');
  add('h_back', p.hBack[0], 'whoosh', {dur: p.hBack[1] - p.hBack[0], f_start: 520, f_end: 180, q: 1.2, gain_db: -27}, '구름이 다시 고리 그림으로 모인다(처음 상태)');
  // history
  add('i_atom', p.h2Atom, 'tick', {freq: 262, decay: 0.12, gain_db: -26}, '쪼갤 수 없는 공(아톰)');
  add('i_dalton', p.h2Ball, 'tick', {freq: 196, decay: 0.1, gain_db: -26, repeat: 2, interval: 0.25}, '돌턴의 공 두 종류가 정해진 비율로 붙는다');
  add('i_electron', p.h3Electron, 'tick', {freq: 523, decay: 0.05, gain_db: -27, repeat: 5, interval: 0.09}, '덩어리에 전자가 박힌다');
  for (let k = 0; k < 7; k++) add('i_fire' + k, p.h4Fire + k * 0.32, 'tick', {freq: 440, decay: 0.03, gain_db: -30}, '알파 입자 하나를 쏜다');
  add('i_bounce', p.h4Back, 'tick', {freq: 330, decay: 0.15, click: 0.8, gain_db: -20}, '알파 입자가 금박에서 뒤로 튕겨 나온다(드묾)');
  add('i_nucleus', p.h5Nuc, 'tone', {freq: 147, dur: 0.9, glide_to: 110, gain_db: -26}, '원자가 줄어들어 작은 핵만 남는다');
  // planet
  add('p_orbit', p.p6Planet, 'tone', {freq: 196, dur: 1.2, gain_db: -30, attack: 0.2, release: 0.4}, '전자가 핵 둘레를 돈다');
  // collapse
  add('c_light', p.c7Light, 'tone', {freq: 220, dur: p.c8Spiral - p.c7Light, gain_db: -32, attack: 0.3, release: 0.2}, '도는 전하가 빛을 내보낸다(퍼지는 고리)');
  add('c_spiral', p.c8Spiral, 'tone', {freq: 196, dur: p.c8Time - p.c8Spiral, glide_to: 587, gain_db: -26}, '나선을 그리며 떨어진다 — 돌수록 빨라짐(오르는 음)');
  add('c_hit', p.c8Time, 'noise', {dur: 0.12, low: 120, high: 500, attack: 0.002, release: 0.09, gain_db: -20}, '전자가 핵에 닿음 — 원자가 무너짐(계산상)');
  add('c_real', p.c9Real, 'tone', {freq: 196, dur: 1.0, gain_db: -29, attack: 0.3, release: 0.4}, '실제 원자 — 크기 그대로');
  // bohr
  [1, 2, 3].forEach((n, k) => add('b_orbit' + n, p.b10Orbits + k * 0.3, 'tick', {freq: [196, 247, 294][k], decay: 0.12, gain_db: -27}, `허락된 궤도 ${n}`));
  add('b_jump', p.b11Color, 'tone', {freq: 330, dur: 0.6, glide_to: 262, gain_db: -26}, '전자가 안쪽 궤도로 건너가며 정해진 색의 빛');
  // wave
  add('v_wave', p.v12Wave, 'tone', {freq: 196, dur: 2.0, gain_db: -30, attack: 0.3, release: 0.5}, '궤도 위 알갱이가 떨리는 파동으로');
  add('v_spread', p.v13Spread - 0.4, 'whoosh', {dur: 1.4, f_start: 180, f_end: 520, q: 1.2, gain_db: -26}, '파동이 핵 둘레 구름으로 퍼진다');
  // cloud — 하나씩 잰 자리(처음 몇 개)
  for (let k = 0; ; k++) { const at = p.m0 + k * p.mGap; if (at >= p.mSlow) break; add('m_dot' + k, at, 'tick', {freq: 587, decay: 0.04, gain_db: -26}, '잰 순간 한 점에서 발견'); }
  add('m_fill', p.mSlow, 'noise', {dur: p.mFull - p.mSlow, low: 300, high: 690, attack: 0.5, release: 0.6, gain_db: -34}, '잰 점이 빠르게 쌓인다');
  add('m_peak', p.m16Peak, 'tick', {freq: 392, decay: 0.2, gain_db: -24}, '가장 많은 거리 — 0.053 nm 봉우리');
  add('m_bohr', p.m16Bohr, 'tick', {freq: 294, decay: 0.2, gain_db: -26}, '보어의 첫 궤도 반지름과 겹침');
  // stable
  add('t_still', p.t17NoLight, 'tone', {freq: 147, dur: 0.6, gain_db: -30}, '구름 — 빛 계기 0');
  add('t_squeeze', p.t18Squeeze, 'tone', {freq: 147, dur: p.t18Up + 0.6 - p.t18Squeeze, glide_to: 523, gain_db: -27}, '구름을 좁힐수록 운동 에너지가 커진다(오르는 음)');
  add('t_settle', p.t19Low, 'tone', {freq: 262, dur: 1.2, glide_to: 196, gain_db: -27}, '가장 낮은 상태에 멈춤');
  add('t_floor', p.t19Floor, 'tick', {freq: 131, decay: 0.2, gain_db: -26}, '그 아래로 내려갈 수 없음');
  // shapes
  add('f_s', p.f20S, 'tick', {freq: 262, decay: 0.15, gain_db: -26}, '공 모양 s');
  add('f_p', p.f20P, 'tick', {freq: 330, decay: 0.15, gain_db: -26, repeat: 2, interval: 0.18}, '아령 모양 p');
  add('f_bond', p.f22Bond, 'tone', {freq: 196, dur: 1.4, glide_to: 247, gain_db: -28}, '두 원자의 구름이 겹친다');
  // myth / close
  add('y_ghost', p.y23, 'tone', {freq: 220, dur: 1.4, glide_to: 165, gain_db: -30}, '행성 그림이 겹쳤다 사라짐');
  add('z_end', p.z24, 'tone', {freq: 196, dur: 3.0, gain_db: -32, attack: 0.6, release: 1.2}, '맺음');
  return ev;
}
