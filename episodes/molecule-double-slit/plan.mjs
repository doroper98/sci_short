// 120 이중 슬릿 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts: 무니 · 천팔백년대 · 오십나노미터 · 구십분 · 이천사년 …).
import {L, N90, dotsAt, N} from './model.mjs';
let CACHE = null;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };

/** 분자 하나가 날아가는 시간표: s = -S0 에서 떠나 s = L + LAND 에서 유리판에 닿는다(빠르기 VP, 세계 단위/초). */
export const VP = 3.0, S0 = 2.7, LAND = 0.55, TFLY = (S0 + L + LAND) / VP;
export const packetS = (t, t0) => -S0 + VP * (t - t0);

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    // hook — 결과 먼저: 0~2.1초 점이 줄줄이 찍혀 줄무늬, 3.5~4.4초 지워지고 처음 상태(분자 하나가 다가간다)
    hFill: [0, 2.1], hWipe: [3.5, 4.4], hView: [3.4, 5.2], hOne: 4.4, morph: [S('s01').end - 0.3, S('s01').end + 0.6], hookEnd: sc('hook').end,
    // light
    l0: sc('light').start, l2: S('s02').start, lSlit: w('s02', '슬릿이라는'), lPass: w('s02', '지난'), lBand: w('s02', '줄무니를'),
    l3: S('s03').start, lWave: w('s03', '퍼진'), lMeet: w('s03', '만나'), lCrest: w('s03', '마루끼리'), lBright: w('s03', '밝아지고'), lTrough: w('s03', '마루와'), lDark: w('s03', '어두워집니다'), lightEnd: sc('light').end,
    // wave
    v0: sc('wave').start, v4: S('s04').start, vBall: w('s04', '알갱이도'), vWave: w('s04', '파동의'),
    v5: S('s05').start, vMass: w('s05', '무겁고'), vFast: w('s05', '빠를쑤록'), vShort: w('s05', '짧아져서'), vMol: w('s05', '큰'), vZoom: w('s05', '크기의'), vHund: w('s05', '수백분의'), waveEnd: sc('wave').end,
    // setup
    u0: sc('setup').start, u6: S('s06').start, u58: w('s06', '원자'), uVac: w('s06', '진공'), uFly: w('s06', '날려'),
    u7: S('s07').start, uThin: w('s07', '얄븐'), u50: w('s07', '너비'), uRow: w('s07', '나란히'),
    u8: S('s08').start, uMany: w('s08', '여럿이지만'), uTwo: w('s08', '둘일'), setupEnd: sc('setup').end,
    // dots
    d0: sc('dots').start, d9: S('s09').start, dStick: w('s09', '하나씩'), dLaser: w('s09', '레이저를'), dGlow: w('s09', '점'),
    d10: S('s10').start, dRand: w('s10', '아무렇게나'), d11: S('s11').start, d90: w('s11', '구십분'), dStripe: w('s11', '줄무니가'), dotsEnd: sc('dots').end,
    // essence
    e0: sc('essence').start, e12: S('s12').start, eNot: w('s12', '아니라'), eOne: w('s12', '하나하나의'), eBoth: w('s12', '두'), essenceEnd: sc('essence').end,
    // sum
    s0: sc('sum').start, s13: S('s13').start, sTwo: w('s13', '두'), sOver: w('s13', '겹쳐서'), sEasy: w('s13', '닿기'), sHard: w('s13', '거의'),
    s14: S('s14').start, sPoint: w('s14', '한'), sPile: w('s14', '점이'), sReveal: w('s14', '드러납니다'), sumEnd: sc('sum').end,
    // which
    w0: sc('which').start, w15: S('s15').start, wKnow: w('s15', '알'), wGone: w('s15', '사라집니다'),
    w16: S('s16').start, wC70: w('s16', '탄소'), wHeat: w('s16', '뜨겁게'), wEmit: w('s16', '스스로'),
    w17: S('s17').start, wPath: w('s17', '지나온'), wOut: w('s17', '실려'), wErase: w('s17', '지워졌습니다'), whichEnd: sc('which').end,
    // big
    b0: sc('big').start, b18: S('s18').start, bNa: w('s18', '나트륨'), b5k: w('s18', '오천개'), bWave: w('s18', '파동처럼'),
    b19: S('s19').start, bBall: w('s19', '야구공은'), bShort: w('s19', '너무나'), bAir: w('s19', '공기와'), bNo: w('s19', '볼'), bigEnd: sc('big').end,
    // close
    z0: sc('close').start, z20: S('s20').start, zOne: w('s20', '닿지만'), zBoth: w('s20', '두'), end: tl.duration,
  };
  // 분자를 한 번에 하나씩: 앞 분자가 닿은 뒤에야 다음 분자가 떠난다
  const series = (a, b, gap = 0.25) => { const o = []; for (let t = a; t + TFLY <= b; t += TFLY + gap) o.push(t); return o; };
  p.ePk = series(p.e0 - 0.35, p.essenceEnd + 1.6, 0.12);   // 마지막 하나는 날아가는 채로 장면이 넘어간다
  p.zPk = series(p.z0 - 0.3, p.end + 0.5, 0.1);
  p.d9Pk = [p.d0 + 0.1, p.dStick - 0.35, p.dStick + 0.5, p.dStick + 1.3];   // 유리창에 하나씩 붙는 분자 넷이 떠나는 시각(1.0초 뒤 닿음)
  p.uFlyPk = [p.uThin - 0.4, p.u50 + 1.2];
  CACHE = {tl, p};
  return p;
}

/** hook: 시각 t 까지 찍힌 점 수(0초에 이미 몇십 개) */
export const hookDots = t => Math.round(40 + 5400 * Math.pow(clamp(t / 2.1), 0.92));
/** dots: 실험 시계(분). s10 동안 0 → 2분 남짓, s11 '구십분' 언저리에서 90분까지 */
export function minutes(t, p) {
  if (t < p.d10 - 0.6) return 0;
  const a = p.d10 - 0.6, b = p.d11 - 0.2, c = p.dStripe + 0.5;
  if (t < b) return 2.6 * Math.pow((t - a) / (b - a), 1.0);
  const q = clamp((t - b) / (c - b)); return 2.6 + (90 - 2.6) * Math.pow(q, 1.5);
}
export const minuteAt = (m, p) => { let a = p.d10 - 0.6, b = p.dStripe + 0.6; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (minutes(c, p) < m) a = c; else b = c; } return a; };
/** which: 줄무늬의 또렷함 V(t) — s15 는 '알 수 있게'부터 빠르게, s17 은 '지나온'부터 '지워졌습니다'까지 서서히 */
export function visibility(t, p) {
  if (t < p.w16 - 0.4) return 1 - smooth((t - p.wKnow) / 0.7);
  return 1 - smooth((t - p.wPath) / (p.wErase + 0.2 - p.wPath));
}
/** which: 흐르는 점 창 — 시각 t 까지 도착한 점의 번호(소수), 처음에 이미 KEEP 개가 쌓여 있다 */
export const KEEP = 2600, RATE = 1500;
export const arrived = (t, t0) => KEEP + RATE * Math.max(0, t - t0);
/** which: 표시된 틈(0 왼쪽 · 1 오른쪽)은 WT 초마다 바뀐다(분자마다 다르다) — 고정 순서 */
export const WT = 0.85, SIDES = [0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0];

/** 소리 사건(설명용 합성음 — 녹음 아님, 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // hook
  add('h_fill', 0.0, 'noise', {dur: 2.1, low: 260, high: 680, attack: 0.02, release: 0.4, gain_db: -26}, '점 수천 개가 줄줄이 찍힌다(첫 소리)');
  for (let k = 0; k < 9; k++) add('h_tap' + k, k * 0.22, 'tick', {freq: [392, 440, 523, 587][k % 4], decay: 0.05, gain_db: -26}, '분자가 유리판에 닿는다');
  add('h_wipe', p.hWipe[0], 'whoosh', {dur: 0.9, f_start: 520, f_end: 170, q: 1.2, gain_db: -27}, '점이 지워지고 처음 상태로');
  // light
  add('l_pass', p.lPass, 'whoosh', {dur: 1.2, f_start: 180, f_end: 540, q: 1.2, gain_db: -26}, '빛이 두 틈을 지나 퍼진다');
  add('l_wave', p.lWave, 'tone', {freq: 196, dur: 1.6, gain_db: -30, attack: 0.3, release: 0.5}, '두 틈에서 물결이 퍼진다');
  add('l_bright', p.lBright, 'tone', {freq: 392, dur: 0.9, gain_db: -24, attack: 0.03, release: 0.4}, '마루 + 마루 — 커진 물결, 밝은 줄');
  add('l_dark', p.lDark, 'tone', {freq: 131, dur: 0.6, gain_db: -33, attack: 0.03, release: 0.4}, '마루 + 골 — 지워진 물결, 어두운 줄(거의 안 들리게)');
  // wave
  add('v_ball', p.vBall, 'tick', {freq: 262, decay: 0.12, gain_db: -26}, '날아가는 알갱이');
  add('v_wave', p.vWave - 0.2, 'tone', {freq: 220, dur: 1.6, gain_db: -29, attack: 0.3, release: 0.5}, '알갱이에 물결이 함께 간다');
  add('v_short', p.vMass, 'tone', {freq: 165, dur: p.vShort + 0.6 - p.vMass, glide_to: 587, gain_db: -27}, '무겁고 빨라질수록 파장이 짧아진다(오르는 음)');
  add('v_zoom', p.vZoom, 'whoosh', {dur: 2.0, f_start: 160, f_end: 600, q: 1.1, gain_db: -26}, '분자 가장자리로 확대');
  // setup
  add('u_mol', p.u58, 'tick', {freq: 330, decay: 0.12, gain_db: -27, repeat: 3, interval: 0.12}, '원자 58개짜리 색소 분자');
  add('u_vac', p.uFly, 'whoosh', {dur: 1.4, f_start: 420, f_end: 180, q: 1.2, gain_db: -28}, '진공 속을 날아간다');
  add('u_plate', p.u7, 'tick', {freq: 196, decay: 0.18, gain_db: -26}, '아주 얇은 판');
  add('u_50', p.u50, 'tick', {freq: 440, decay: 0.08, gain_db: -26, repeat: 2, interval: 0.16}, '틈 너비 표시');
  add('u_close', p.uTwo - 0.2, 'tick', {freq: 165, decay: 0.12, gain_db: -26, repeat: 3, interval: 0.1}, '나머지 틈이 닫히고 둘만 남는다');
  // dots
  p.d9Pk.forEach((t0, k) => add('d_stick' + k, t0 + 1.0, 'tick', {freq: 294, decay: 0.08, gain_db: -23}, '분자 하나가 유리창에 붙는다'));
  add('d_laser', p.dLaser, 'tone', {freq: 330, dur: 1.0, gain_db: -28, attack: 0.1, release: 0.4}, '레이저가 켜진다');
  add('d_glow', p.dGlow, 'tick', {freq: 587, decay: 0.2, gain_db: -24}, '붙은 분자가 점으로 빛난다');
  for (let k = 0; k < 9; k++) add('d_one' + k, p.d10 + k * 0.42, 'tick', {freq: 523, decay: 0.05, gain_db: -26}, '점이 하나씩 늘어난다');
  add('d_fill', p.d11, 'noise', {dur: Math.max(1, p.dStripe + 0.6 - p.d11), low: 280, high: 680, attack: 0.8, release: 0.6, gain_db: -31}, '90분 동안 점이 쌓인다');
  add('d_stripe', p.dStripe, 'tone', {freq: 262, dur: 1.2, glide_to: 392, gain_db: -26, attack: 0.1, release: 0.5}, '줄무늬가 드러난다');
  // essence
  p.ePk.forEach((t0, k) => { add('e_pass' + k, t0 + S0 / VP - 0.3, 'tone', {freq: 208, dur: 1.5, glide_to: 262, gain_db: -29, attack: 0.3, release: 0.5}, '분자 하나의 물결이 두 틈을 함께 지난다'); if (t0 + TFLY < p.essenceEnd - 0.05) add('e_land' + k, t0 + TFLY, 'tick', {freq: 587, decay: 0.12, gain_db: -23}, '한 점에서 발견된다'); });
  // sum
  add('s_one', p.s13, 'tone', {freq: 196, dur: 1.0, gain_db: -30, attack: 0.2, release: 0.3}, '한 틈의 물결');
  add('s_two', p.sOver, 'tone', {freq: 247, dur: 1.2, gain_db: -28, attack: 0.2, release: 0.4}, '두 물결이 겹친다');
  add('s_easy', p.sEasy, 'tone', {freq: 392, dur: 0.6, gain_db: -26, attack: 0.04, release: 0.3}, '곡선이 높은 곳');
  add('s_hard', p.sHard, 'tone', {freq: 147, dur: 0.6, gain_db: -29, attack: 0.04, release: 0.3}, '곡선이 낮은 곳');
  add('s_point', p.sPoint, 'tick', {freq: 587, decay: 0.12, gain_db: -23}, '한 점에서 발견');
  add('s_pile', p.sPile, 'noise', {dur: Math.max(1, p.sReveal + 0.4 - p.sPile), low: 280, high: 680, attack: 0.6, release: 0.5, gain_db: -31}, '점이 모인다');
  // which
  add('w_mark', p.wKnow, 'tick', {freq: 330, decay: 0.12, gain_db: -24, repeat: 2, interval: 0.2}, '지나간 틈에 표시가 켜진다');
  add('w_gone', p.wGone, 'tone', {freq: 330, dur: 1.2, glide_to: 165, gain_db: -26, attack: 0.05, release: 0.6}, '줄무늬가 사라진다(내려가는 음)');
  add('w_heat', p.wHeat, 'tone', {freq: 147, dur: 1.8, glide_to: 440, gain_db: -28, attack: 0.2, release: 0.4}, '분자가 달궈진다(오르는 음)');
  for (let k = 0; k < 4; k++) add('w_emit' + k, p.wEmit + k * 0.6, 'tick', {freq: 659, decay: 0.1, gain_db: -26}, '빛 알갱이 하나가 나간다');
  add('w_erase', p.wPath, 'tone', {freq: 392, dur: Math.max(1.2, p.wErase + 0.4 - p.wPath), glide_to: 165, gain_db: -28, attack: 0.2, release: 0.6}, '길의 정보가 나갈수록 무늬가 지워진다');
  // big
  add('b_na', p.b5k, 'tick', {freq: 147, decay: 0.3, gain_db: -23}, '나트륨 원자 5천 개 넘는 덩어리');
  add('b_wave', p.bWave, 'tone', {freq: 175, dur: 1.6, glide_to: 220, gain_db: -28, attack: 0.3, release: 0.5}, '덩어리도 물결처럼 간섭한다');
  add('b_short', p.bShort, 'tone', {freq: 220, dur: 1.2, glide_to: 680, gain_db: -29, attack: 0.1, release: 0.3}, '야구공의 파장 — 짧아져 보이지 않는다');
  for (let k = 0; k < 8; k++) add('b_hit' + k, p.bAir + k * 0.24, 'tick', {freq: [220, 247, 196, 262][k % 4], decay: 0.05, gain_db: -27}, '공기 분자가 부딪힌다');
  // close
  p.zPk.forEach((t0, k) => { if (t0 + TFLY < p.end - 0.1) add('z_land' + k, t0 + TFLY, 'tick', {freq: 523, decay: 0.12, gain_db: -26}, '한 점씩 닿는다'); });
  add('z_end', p.z20, 'tone', {freq: 196, dur: 3.0, gain_db: -32, attack: 0.6, release: 1.2}, '맺음');
  return ev;
}
