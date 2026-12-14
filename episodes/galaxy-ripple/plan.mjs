// 100 우리은하 원반의 출렁임 — 같은 시계. 장면(scenes.mjs)이 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(이만 · 육백만 · 칠씹 · 속또를 · 실쩨로 · 삼억에서 · 확쩡 · 이천이십이년의 · 암흑물찔 · 십억 — 대본의 tts).
// 모형 시각(tau, 백만 년)과 화면 시각(초)의 배율은 장면마다 다르다 — 각 장면 화면에 '시간은 빠르게' 쪽지를 단다.
import {laps} from './model.mjs';
let CACHE = null;
export const PHASE_RATE = 40;                 // phase 장면: 화면 1초 = 모형 40 Myr(백만 년)
export const IN_A = 0.2, OUT_A = 1.1;         // phase 장면의 두 별(안쪽·바깥)의 진폭
export const SGR = {ph0: 0.9, w: 0.9};        // suspect 장면: 궁수자리 왜소은하의 궤도 위상 = ph0 + w·(t − s17 시작)
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 0초 = 포스터 + 이미 감긴 나선(결과 먼저). s01 끝에서 머리글로 접힌다.
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // where
    w2: S('s02').start, w2Center: w('s02', '은하'), w2Dist: w('s02', '이만'), w2Sun: w('s02', '태양'),
    // gaia
    g3: S('s03').start, g3Up: w('s03', '쏘아'), g3Sat: w('s03', '가이아'), g3Stars: w('s03', '별'),
    g4: S('s04').start, g4Who: w('s04', '안토하'), g4Count: w('s04', '육백만'), g4End: S('s04').end,
    // bob
    b5: S('s05').start, b5Up: w('s05', '위아래로도'),
    b6: S('s06').start, b6Pull: w('s06', '끌어당기기'),
    b7: S('s07').start, b7Sun: w('s07', '태양도'), b7Num: w('s07', '칠씹'),
    // essence
    e8: S('s08').start, e8Kick: w('s08', '떠밀린'), e8Speed: w('s08', '다른'), e8Spiral: w('s08', '나선으로'),
    // phase
    p9: S('s09').start, p9X: w('s09', '높이를'), p9Y: w('s09', '속또를'), p9Ring: w('s09', '고리를'),
    p10: S('s10').start, p10In: w('s10', '가운데'), p10Out: w('s10', '멀리까지'), p10Slow: w('s10', '더'),
    p11: S('s11').start, p11Force: w('s11', '끌어당기는'), p11Dist: w('s11', '거리만큼'), p11End: S('s11').end,
    // smooth
    m12: S('s12').start,
    // kick
    k13: S('s13').start, k13Push: w('s13', '떠밀면'), k13Clump: w('s13', '치우친'),
    k14: S('s14').start, k14Pass: w('s14', '안쪽'), k14Long: w('s14', '늘어나'), k14Wind: w('s14', '나선으로'), k14End: S('s14').end,
    // snail
    n15: S('s15').start, n15Snail: w('s15', '달팽이'),
    n16: S('s16').start, n16Back: w('s16', '거꾸로'), n16Age: w('s16', '삼억에서'), n16End: S('s16').end,
    // suspect
    q17: S('s17').start, q17Sgr: w('s17', '궁수자리'), q17Cross: w('s17', '뚫고'),
    // doubt
    d18: S('s18').start, d18Who: w('s18', '범인이'),
    d19: S('s19').start, d19Dr3: w('s19', '이천이십이년의'), d19Place: w('s19', '자리마다'),
    d20: S('s20').start, d20Big: w('s20', '큰'), d20Dark: w('s20', '암흑물찔'), d20Many: w('s20', '여러'),
    // fade
    f21: S('s21').start, f21Gas: w('s21', '가스'), f21Gyr: w('s21', '십억'), f21End: S('s21').end,
    f22: S('s22').start, f22Left: w('s22', '남아'),
    // close
    z23: S('s23').start, end: tl.duration,
  };
  // phase: 별이 고리의 출발점(오른쪽 끝 = 가장 높은 곳)을 지날 때마다 바퀴 수가 하나 는다(s10 '가운데'부터 셈). 계기와 째깍이 같은 시각.
  const T0P = p.p9 - 0.3, tauP = t => Math.max(0, t - T0P) * PHASE_RATE;   // 장면 시작부터 별이 오르내린다
  p.tauP = tauP;
  p.lapsFrom = (A, t) => Math.floor(laps(A, tauP(t))) - Math.floor(laps(A, tauP(p.p10In)));
  p.lapTicks = [];
  for (const [who, A] of [['in', IN_A], ['out', OUT_A]]) {
    for (let k = Math.floor(laps(A, tauP(p.p10In))) + 1; ; k++) {
      const t = T0P + k / laps(A, 1) / PHASE_RATE;   // laps(A, τ) 는 τ 에 비례
      if (t > p.p11Force) break;
      if (t >= p.p10In) p.lapTicks.push({who, t, n: p.lapsFrom(A, t + 1e-6)});
    }
  }
  // suspect: 왜소은하가 원반 면(화면의 가운데 줄)을 지나는 시각 — 위상 π/2 + kπ. suspect 장면 안에서만(고리 표시와 쿵).
  p.sgrCross = [];
  const sc = tl.scenes.find(x => x.id === 'suspect');
  for (let k = 0; k < 20; k++) { const t = p.q17 + (Math.PI / 2 + k * Math.PI - SGR.ph0) / SGR.w; if (t >= sc.start && t < sc.end) p.sgrCross.push(t); }
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 우주에서 나는 소리가 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  add('h_wind', 0.0, 'swell', {dur: 2.4, freqs: [110, 165], attack: 0.08, gain_db: -30}, '훅 — 나선이 빠르게 감기는 첫 2초(낮은 울림)');
  add('w_center', p.w2Center, 'tick', {freq: 220, decay: 0.12, gain_db: -27}, '은하 중심 표시');
  add('w_ruler', p.w2Dist, 'tone', {freq: 196, dur: 0.8, glide_to: 294, gain_db: -30}, '중심에서 태양까지 자가 늘어남(0.8초)');
  add('w_sun', p.w2Sun, 'tick', {freq: 330, decay: 0.1, gain_db: -26}, '태양 둘레 고리');
  add('g_sat', p.g3Sat, 'tone', {freq: 262, dur: 0.6, gain_db: -31}, '가이아 위성');
  const nScan = Math.max(1, Math.floor((p.g4Count - p.g3Stars) / 0.4));
  add('g_scan', p.g3Stars, 'tick', {freq: 392, decay: 0.03, gain_db: -32, repeat: nScan, interval: +((p.g4Count - p.g3Stars) / nScan).toFixed(3)}, '별이 하나씩 재어짐(표시가 늘어나는 동안)');
  add('g_count', p.g4Count - 0.3, 'tone', {freq: 196, dur: 1.2, glide_to: 392, gain_db: -29}, '약 6백만 개로 세어 올라감(1.2초)');
  add('b_pull', p.b6Pull - 0.4, 'tone', {freq: 147, dur: 1.0, glide_to: 110, gain_db: -30}, '가운데 면으로 당기는 화살표');
  add('b_sun', p.b7Sun, 'tick', {freq: 330, decay: 0.1, gain_db: -26}, '태양 — 가운데 면 위 약 70광년');
  add('e_kick', p.e8Kick, 'tick', {freq: 82, decay: 0.25, click: 0.2, gain_db: -22}, '떠밂(맛보기) — 무더기가 위로 밀림');
  add('e_wind', p.e8Speed, 'whoosh', {dur: 1.6, f_start: 180, f_end: 520, q: 1.4, gain_db: -30}, '안쪽이 앞질러 감기기 시작');
  add('p_ring', p.p9Ring, 'tone', {freq: 220, dur: 0.6, gain_db: -31}, '별이 그림에서 고리를 돌기 시작');
  p.lapTicks.forEach(k => add(`p_lap_${k.who}${k.n}`, k.t, 'tick', k.who === 'in' ? {freq: 392, decay: 0.06, gain_db: -26} : {freq: 196, decay: 0.08, gain_db: -26},
    `${k.who === 'in' ? '안쪽 별(높은 음)' : '바깥 별(낮은 음)'} ${k.n}바퀴 — 출발점을 지남, 계기의 바퀴 수가 오름`));
  add('p_force', p.p11Dist - 0.2, 'tone', {freq: 175, dur: 0.8, glide_to: 147, gain_db: -31}, '힘 그래프 — 거리만큼 세지지 않음');
  add('k_push', p.k13Push, 'tick', {freq: 73, decay: 0.3, click: 0.25, gain_db: -20}, '떠밂 — 별 무리가 한꺼번에 위로 밀림');
  add('k_wind', p.k14Pass, 'whoosh', {dur: Math.max(1.0, p.k14End + 0.4 - p.k14Pass), f_start: 160, f_end: 560, q: 1.3, gain_db: -31}, '안쪽 별이 앞지르며 나선으로 감김(시간 계기가 오르는 동안)');
  add('n_back', p.n16Back, 'whoosh', {dur: 1.4, f_start: 520, f_end: 150, q: 1.3, gain_db: -30}, '거꾸로 감아 되돌림(1.4초)');
  add('n_fwd', p.n16Back + 1.6, 'whoosh', {dur: Math.max(0.6, p.n16Age + 0.4 - p.n16Back - 1.6), f_start: 150, f_end: 480, q: 1.3, gain_db: -31}, '다시 감음');
  add('n_age', p.n16Age - 0.1, 'tick', {freq: 262, decay: 0.12, gain_db: -26}, '시간 막대 약 3억~9억 년 전');
  p.sgrCross.forEach((t, i) => add(`q_cross${i + 1}`, t, 'tick', {freq: 65, decay: 0.35, click: 0.15, gain_db: -22}, `왜소은하가 원반 면을 지남 ${i + 1}번째(고리 표시)`));
  add('d_who', p.d18Who, 'tone', {freq: 233, dur: 0.7, glide_to: 208, gain_db: -31}, '물음표 — 범인 미확정');
  [0, 1, 2].forEach(i => add(`d_place${i + 1}`, p.d19Place + i * 0.3, 'tick', {freq: 294 + i * 37, decay: 0.07, gain_db: -27}, `자리 ${i + 1}의 시기 막대`));
  add('d_big', p.d20 - 0.1, 'tick', {freq: 73, decay: 0.3, click: 0.2, gain_db: -24}, '큰 흔들림 한 번(굵은 화살표)');
  add('d_many', p.d20Many, 'tick', {freq: 147, decay: 0.05, gain_db: -30, repeat: 6, interval: 0.18}, '작은 당김 여러 번');
  add('f_gas', p.f21Gas, 'noise', {dur: Math.max(1.0, p.f21Gyr + 0.6 - p.f21Gas), low: 120, high: 480, attack: 0.3, release: 0.5, gain_db: -33}, '가스 구름이 지나며 나선이 흐려짐(10억 년까지)');
  add('f_back', p.f22 - 0.1, 'whoosh', {dur: Math.max(0.6, p.f22Left - p.f22 + 0.1), f_start: 480, f_end: 180, q: 1.3, gain_db: -31}, '지금의 나선으로 돌아옴');
  add('z_end', p.z23 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}
