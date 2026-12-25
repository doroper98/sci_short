// 119 수소 분자 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(천구백이십칠련 · 널께 · 다가갈쑤록 …).
import {R_EQ} from './model.mjs';
let CACHE = null;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = q => { q = cl(q); return q * q * (3 - 2 * q); }, mixv = (a, b, q) => a + (b - a) * q;

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    // hook — 결과 먼저: 0~1.25초 두 원자가 끌려가 하나의 큰 구름으로, 3.3~4.9초 다시 떨어져 처음 상태
    hJoin: [0.0, 1.2], hBack: [3.3, 4.9], morph: [S('s01').end - 0.3, S('s01').end + 0.6], hookEnd: sc('hook').end,
    // origin
    o2: S('s02').start, o2Burn: w('s02', '태우면'), o2Water: w('s02', '물이'), o2Base: w('s02', '물의'),
    o3: S('s03').start, o3Gas: w('s03', '수소'), o3Pair: w('s03', '둘씩'), o3Why: w('s03', '까닭은'),
    o4: S('s04').start, o4Name: w('s04', '하이틀러와'), o4Wave: w('s04', '파동으로'), o4Calc: w('s04', '까닭을'), originEnd: sc('origin').end,
    // essence
    e5: S('s05').start, e5Spread: w('s05', '두 핵에'), e5Low: w('s05', '낮아진다는'), essEnd: sc('essence').end,
    // atom
    a6: S('s06').start, a6P: w('s06', '양성자'), a6Cloud: w('s06', '구름처럼'), a6E: w('s06', '전자'),
    a7: S('s07').start, a7Pull: w('s07', '끌림과'), a7Push: w('s07', '밀어냄이'), a7Even: w('s07', '비겨서'), a7None: w('s07', '느끼지'),
    // overlap
    v8: S('s08').start, v8Near: w('s08', '다가가'), v8Lap: w('s08', '겹치면'), v8Both: w('s08', '두 핵'), v8Spread: w('s08', '걸쳐'),
    v9: S('s09').start, v9Wide: w('s09', '널께'), v9Loose: w('s09', '느슨해져서'), v9Low: w('s09', '낮아집니다'),
    // between
    b10: S('s10').start, b10Add: w('s10', '더해져'), b10Mid: w('s10', '사이에서'), b10Prob: w('s10', '확률이'), b10Up: w('s10', '높아집니다'),
    b11: S('s11').start, b11Mid: w('s11', '모인'), b11Both: w('s11', '양쪽'), b11Pull: w('s11', '끌어당겨'), b11Bind: w('s11', '묶어'), betweenEnd: sc('between').end,
    // valley
    l12: S('s12').start, l12Near: w('s12', '다가갈쑤록'), l12Valley: w('s12', '골짜기를'), l12Low: w('s12', '낮아집니다'),
    l13: S('s13').start, l13Near: w('s13', '가까워지면'), l13Push: w('s13', '밀어내'), l13Up: w('s13', '치솟습니다'), l13End: S('s13').end,
    l14: S('s14').start, l14Num: w('s14', '영 쩜'), l14Stay: w('s14', '머뭅니다'),
    l15: S('s15').start, l15Part: w('s15', '떼어'), l15Depth: w('s15', '골짜기'), l15Energy: w('s15', '에너지를'), l15End: S('s15').end, valleyEnd: sc('valley').end,
    // helium
    h16: S('s16').start, h16Seat: w('s16', '자리'), h16Spin: w('s16', '스핀'), h16Opp: w('s16', '반대인'), h16Two: w('s16', '둘까지만'), h16End: S('s16').end,
    h17: S('s17').start, h17Two: w('s17', '둘이라'), h17Meet: w('s17', '만나면'), h17Four: w('s17', '넷이'),
    h18: S('s18').start, h18Low: w('s18', '낮은'), h18Rest: w('s18', '남은'), h18High: w('s18', '높은'), h18Lose: w('s18', '지워'), heliumEnd: sc('helium').end,
    // gas · close
    g19: S('s19').start, g19H: w('s19', '수소는'), g19He: w('s19', '헬륨은'), gasStart: sc('gas').start,
    z20: S('s20').start, z20Spread: w('s20', '퍼질'), z20Low: w('s20', '낮아지기'), end: tl.duration,
  };
  // 골짜기 위 공의 길: [시각, 핵 사이 거리 nm] — 위의 분자·공·계기·소리가 모두 이 값을 쓴다
  p.path = {
    slide: [p.l12Near - 0.5, p.l12Low + 0.9], push: [p.l13Near - 0.2, p.l13Up + 0.3], back: [p.l13End + 0.25, p.l13End + 1.15],
    lift: [p.l15Part, p.l15End + 0.5],
  };
  CACHE = {tl, p};
  return p;
}
export const R_FAR = 0.285, R_MIN = 0.0315, R_OUT = 0.255;
/** 골짜기 장면에서 시각 t 의 핵 사이 거리(nm). */
export function valleyR(t, p, shake = 1) {
  const q = p.path, re = R_EQ * 0.0529;
  const e1 = Math.pow(cl((t - q.slide[0]) / (q.slide[1] - q.slide[0])), 1.7);         // 갈수록 빨라져 바닥에 이른다
  let r = mixv(R_FAR, re, e1 < 1 ? e1 * (1.06 - 0.06 * e1) : 1);
  if (t > q.push[0]) r = mixv(re, R_MIN, sm((t - q.push[0]) / (q.push[1] - q.push[0])));
  if (t > q.back[0]) r = mixv(R_MIN, re, sm((t - q.back[0]) / (q.back[1] - q.back[0])));
  // 바닥에서는 늘 조금 떨린다(영점 떨림 — 폭은 그림용)
  const jit = (t > q.slide[1] && t < q.push[0]) ? sm((t - q.slide[1]) / 0.3) * sm((q.push[0] - t) / 0.3) : t > q.back[1] - 0.2 ? sm((t - q.back[1] + 0.2) / 0.5) * (1 - sm((t - q.lift[0]) / 0.4)) : 0;
  r += shake * jit * 0.0055 * Math.sin((t - q.slide[1]) * 9.5);
  if (t > q.lift[0]) r += (R_OUT - re) * Math.pow(cl((t - q.lift[0]) / (q.lift[1] - q.lift[0])), 2.0);
  return r;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // hook
  add('h_join', 0.0, 'whoosh', {dur: 1.3, f_start: 180, f_end: 560, q: 1.2, gain_db: -21}, '두 원자가 서로 끌려가 하나의 구름으로 합쳐진다(첫 소리)');
  add('h_bind', 1.05, 'tone', {freq: 262, dur: 1.0, glide_to: 196, gain_db: -26}, '하나로 붙어 낮은 에너지에 앉는다');
  add('h_back', p.hBack[0], 'whoosh', {dur: p.hBack[1] - p.hBack[0], f_start: 480, f_end: 170, q: 1.2, gain_db: -28}, '다시 떨어진 두 원자(처음 상태)');
  // origin
  add('o_flame', p.o2Burn - 0.3, 'noise', {dur: 3.4, low: 90, high: 420, attack: 0.5, release: 0.9, gain_db: -31}, '수소가 타는 작은 불꽃');
  [0, 0.45, 0.8].forEach((d, k) => add('o_drop' + k, p.o2Water + 0.5 + d, 'tick', {freq: 523 - 60 * k, decay: 0.09, gain_db: -26}, '차가운 접시에 물방울이 맺힌다'));
  add('o_pair', p.o3Pair, 'tick', {freq: 294, decay: 0.1, gain_db: -26, repeat: 2, interval: 0.16}, '둘씩 짝지은 수소');
  add('o_wave', p.o4Wave - 0.3, 'whoosh', {dur: 1.4, f_start: 170, f_end: 520, q: 1.2, gain_db: -26}, '공이 파동으로 풀린다');
  add('o_wave2', p.o4Wave, 'tone', {freq: 196, dur: 2.2, gain_db: -31, attack: 0.4, release: 0.7}, '떨리는 파동');
  // essence
  add('e_spread', p.e5Spread - 0.2, 'tone', {freq: 392, dur: p.e5Low + 0.5 - p.e5Spread, glide_to: 196, gain_db: -25}, '파동이 두 핵에 걸쳐 퍼지며 에너지 막대가 내려간다(내려가는 음)');
  add('e_low', p.e5Low + 0.4, 'tick', {freq: 165, decay: 0.22, gain_db: -24}, '더 낮은 에너지에 멈춘다');
  // atom
  add('a_nuc', p.a6P, 'tick', {freq: 220, decay: 0.12, gain_db: -25}, '양성자 하나');
  add('a_cloud', p.a6Cloud - 0.3, 'whoosh', {dur: 1.2, f_start: 180, f_end: 480, q: 1.2, gain_db: -28}, '전자가 구름처럼 퍼진다');
  add('a_pull', p.a7Pull, 'tone', {freq: 262, dur: 0.6, gain_db: -28}, '끌림');
  add('a_push', p.a7Push, 'tone', {freq: 262, dur: 0.6, gain_db: -28}, '밀어냄 — 같은 크기, 같은 음');
  add('a_even', p.a7Even, 'tick', {freq: 175, decay: 0.2, gain_db: -26}, '거의 비긴다');
  // overlap
  add('v_near', p.v8Near - 0.4, 'whoosh', {dur: 2.0, f_start: 160, f_end: 460, q: 1.2, gain_db: -27}, '두 구름이 다가가 겹친다');
  add('v_both', p.v8Both, 'tone', {freq: 220, dur: 1.2, gain_db: -30, attack: 0.2, release: 0.4}, '두 전자가 두 핵 모두에 걸친다');
  add('v_tight', p.v9 + 0.1, 'tone', {freq: 523, dur: Math.max(0.6, p.v9Wide - p.v9 - 0.1), gain_db: -30, attack: 0.1, release: 0.2}, '좁은 파동 — 촘촘한 떨림(높은 음)');
  add('v_wide', p.v9Wide, 'tone', {freq: 523, dur: p.v9Low + 0.3 - p.v9Wide, glide_to: 147, gain_db: -26}, '넓게 퍼질수록 느슨해져 움직이는 에너지가 낮아진다(내려가는 음)');
  // between
  add('b_add', p.b10Add, 'tone', {freq: 196, dur: 1.4, glide_to: 294, gain_db: -27}, '두 파동이 더해져 가운데가 차오른다');
  add('b_up', p.b10Up, 'tick', {freq: 392, decay: 0.16, gain_db: -26}, '가운데 확률이 높아졌다');
  add('b_pull', p.b11Pull, 'tone', {freq: 220, dur: 0.9, glide_to: 175, gain_db: -26}, '가운데 전자가 양쪽 핵을 끌어당긴다');
  add('b_bind', p.b11Bind + 0.25, 'tick', {freq: 147, decay: 0.2, gain_db: -23}, '벌어지려다 되돌아와 묶인다');
  // valley
  add('l_slide', p.path.slide[0], 'tone', {freq: 440, dur: p.path.slide[1] - p.path.slide[0], glide_to: 131, gain_db: -26, attack: 0.3, release: 0.2}, '공이 골짜기를 굴러 내려간다(내려가는 음)');
  add('l_floor', p.path.slide[1], 'tick', {freq: 131, decay: 0.2, gain_db: -24}, '바닥');
  add('l_push', p.path.push[0], 'tone', {freq: 147, dur: p.path.push[1] - p.path.push[0], glide_to: 659, gain_db: -25}, '너무 가까워져 에너지가 치솟는다(오르는 음)');
  add('l_back', p.path.back[0], 'tone', {freq: 587, dur: p.path.back[1] - p.path.back[0], glide_to: 131, gain_db: -28}, '다시 바닥으로');
  add('l_num', p.l14Num, 'tick', {freq: 330, decay: 0.16, gain_db: -26}, '바닥의 거리 0.074 nm');
  add('l_lift', p.path.lift[0], 'tone', {freq: 131, dur: p.path.lift[1] - p.path.lift[0], glide_to: 440, gain_db: -25, attack: 0.2, release: 0.3}, '에너지를 넣어 골짜기 밖으로 밀어 올린다(오르는 음)');
  // helium
  add('s_one', p.h16Spin - 0.15, 'tick', {freq: 262, decay: 0.14, gain_db: -24}, '전자 하나가 자리에 앉는다');
  add('s_two', p.h16Opp + 0.1, 'tick', {freq: 330, decay: 0.14, gain_db: -24}, '스핀이 반대인 둘째 전자');
  add('s_full', p.h16Two + 0.45, 'noise', {dur: 0.12, low: 130, high: 480, attack: 0.002, release: 0.09, gain_db: -23}, '셋째는 들어가지 못하고 밀려난다');
  add('s_meet', p.h17Meet - 0.3, 'whoosh', {dur: 1.1, f_start: 160, f_end: 400, q: 1.2, gain_db: -28}, '헬륨 원자 둘이 다가간다');
  add('s_low', p.h18Low + 0.35, 'tick', {freq: 165, decay: 0.16, gain_db: -24, repeat: 2, interval: 0.22}, '둘은 낮은 자리 — 이득');
  add('s_high', p.h18High + 0.35, 'tick', {freq: 440, decay: 0.16, gain_db: -24, repeat: 2, interval: 0.22}, '남은 둘은 높은 자리');
  add('s_lose', p.h18Lose - 0.2, 'tone', {freq: 330, dur: 1.0, glide_to: 196, gain_db: -26}, '이득이 지워져 0 이 된다');
  // gas · close
  add('g_h', p.g19H, 'tick', {freq: 294, decay: 0.1, gain_db: -27, repeat: 2, interval: 0.14}, '수소는 둘씩');
  add('g_he', p.g19He, 'tick', {freq: 294, decay: 0.12, gain_db: -27}, '헬륨은 하나씩');
  add('z_join', p.z20Spread - 0.6, 'tone', {freq: 330, dur: 2.4, glide_to: 165, gain_db: -27, attack: 0.3, release: 0.8}, '파동이 두 핵에 걸쳐 퍼지며 낮은 에너지에 앉는다');
  return ev;
}
