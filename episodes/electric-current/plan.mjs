// 88 전류 — 같은 시계(PLAN.md 3·4·6절). 작업자 A 의 장면(hook·origin·push·race·close)의 사건 시각을 타임라인에서 한 번 계산한다.
// plan(tl) 은 순수 함수다(같은 타임라인 → 같은 계획). scenes_a.mjs 와 make_sound.mjs 가 이것만 읽는다 — 화면과 소리가 같은 값.
// 시각은 숫자로 박지 않고 문장·낱말 시각(tts 표기)에서 계산한다. 낱말을 못 찾으면 문장 안의 비율로 대신하고 경고를 한 번 남긴다.
import {G} from './circuit.mjs';
import {WAVE} from './wave.mjs';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, q) => a + (b - a) * q;

// ---- 시간 배율(PLAN 3절 표 — 모든 작업자가 같은 값)
export const V_SIGNAL = 503;          // px/s — 신호 2.0e8 m/s 를 약 1억 배 느리게(2 m/s × 251.7 px/m)
export const V_HALFHOUR = 10.6;       // px/s — 빨리 감기 1초에 30분(무리 8.42 cm/h × 0.5 h × 251.7 px/m)
export const V_6H = 127;              // px/s — 빨리 감기 1초에 6시간(지금은 쓰지 않음)
export const V_12H = 253;             // px/s — 빨리 감기 1초에 12시간(race s15)
export const T_CW = 755 / V_SIGNAL;   // 1.50 s — 스위치 → 전구(시계 쪽)
export const T_CCW = (2380 - 813) / V_SIGNAL;   // 3.12 s — 반시계 쪽 앞머리가 전구 아래에
export const RACE_SHIFT = 697;        // race 끝 = loop 시작의 무리 변위(PLAN 4절 경계 표)
export const HOURS_PER_PX = 35.6 / 755;   // 무리가 3 m(755 px)를 가는 데 35.6시간
export const CHIP = {
  real: '실제 빠르기', slow: '약 1억 배 느리게', ff30: '빨리 감기 · 1초에 30분', ff6: '빨리 감기 · 1초에 6시간', ff12: '빨리 감기 · 1초에 12시간', slowX: '약 1억 배 느리게 · 밀림은 과장',
};

// ---- 밀림(PLAN 8-A): 앞머리가 닿는 순간 그 자리의 전자가 앞으로 밀리고 한 번 출렁인 뒤 자리 잡는다(과장 — 칩이 말한다)
export const SURGE = 16;                                        // px — 앞머리가 닿을 때 전자가 밀리는 거리(과장)
// 출렁임의 주기는 너울의 길이와 같은 시계다(wave.mjs): 실이 가장 부푼 자리 = 전자가 가장 멀리 밀린 자리.
export const SURGE_PER = WAVE.swell.lambda / V_SIGNAL;         // 151 px ÷ 503 px/s = 0.30 s
export const SURGE_TAU = 0.20, HOT_TAU = 0.25;                 // 출렁임의 감쇠 시간, 밝은 띠의 감쇠 시간(초)
// 스위치를 닫은 뒤 앞머리가 처음 자리 s0 에 닿는 시각(초). 시계 쪽은 s 0→755, 반시계 쪽은 2380→755.
const arriveAt = s0 => { const s = ((s0 % G.L) + G.L) % G.L; return s <= 755 ? s / V_SIGNAL : s <= 2380 ? (2380 - s) / V_SIGNAL : 0; };
/** 스위치를 닫고 dt 초 뒤, 처음 자리 s0 의 전자가 밀린 거리(px, 시계 방향). 닿기 전 0 → 약 1.45배까지 갔다가 SURGE 에 자리 잡는다. */
export function surge(s0, dt) { const tau = dt - arriveAt(s0); return tau > 0 ? SURGE * (1 - Math.exp(-tau / SURGE_TAU) * Math.cos(2 * Math.PI * tau / SURGE_PER)) : 0; }
/** 방금 밀린 정도 0..1(앞머리가 닿은 순간 1, HOT_TAU 로 잦아듦). */
export function surgeHot(s0, dt) { const tau = dt - arriveAt(s0); return tau > 0 ? Math.exp(-tau / HOT_TAU) : 0; }

export function plan(tl) {
  const warned = new Set();
  const S = id => tl.sentence(id), sc = id => tl.scene(id);
  const w = (id, word, frac = 0.5) => {
    try { return tl.wordStart(id, word); } catch (e) {
      const s = S(id); if (!warned.has(id + word)) { warned.add(id + word); console.warn(`[plan] ${id} 에서 낱말 "${word}" 를 찾지 못해 문장의 ${Math.round(frac * 100)}% 자리로 대신합니다`); }
      return lerp(s.start, s.end, frac);
    }
  };
  const P = {scenes: {}, duration: tl.duration};

  // ---- hook (s01~s02): 결과 먼저(실제 빠르기) → 통념의 고속도로
  {
    const s = sc('hook'), s1 = S('s01'), s2 = S('s02');
    const hour = w('s01', '한 시간에', 0.15), off = w('s01', '전류가', 0.55) - 0.3, on2 = w('s01', '전구는', 0.7);
    const toRoad = s2.start, hwy = w('s02', '고속도로', 0.3), go = w('s02', '스위치에서', 0.6);
    const RUN = 420, DOT0 = 2350, DOTGAP = 42;   // 통념의 점 6개: 스위치 왼쪽(건전지 쪽 길)에 줄지어 서서 420 px/s 로 달린다
    const arrive = go + (697 + G.L - DOT0) / RUN;   // 맨 앞 점이 전구 위 끝(s 697)에 닿는 시각
    P.scenes.hook = {id: 'hook', t0: s.start, t1: s.end,
      ev: {close1: 0.03, close1End: 0.10, on1: 0.10, onEnd1: 0.30, magOpen: 0.45, magFull: 0.90, hour, off, magClose: off, on2Close: on2, on2: on2 + 2 / 30,
        toRoad, roadEnd: toRoad + 0.6, hwy, go, arrive, s1end: s1.end},
      RUN, DOT0, DOTGAP};
  }
  // ---- origin (s03~s04): 관 속의 흐르는 것 → 한자 電流 → 연표 1897 에 닿으면 알갱이(전자)로
  {
    const s = sc('origin'), s3 = S('s03'), s4 = S('s04');
    const hanja = w('s03', '전류라는', 0.5), hun2 = w('s03', '흐름이라는', 0.75), back = s4.start;
    const tl0 = s4.start + 0.3, t1897 = w('s04', '천팔백구십칠', 0.65);
    P.scenes.origin = {id: 'origin', t0: s.start, t1: s.end,
      ev: {pipe: s3.start, pipeEnd: s3.start + 0.7, hanja, hun2, back, tl0, t1897, swOpen: Math.min(s4.end + 0.35, s.end - 0.4), tlOut: s4.end + 0.1, s4end: s4.end}};
  }
  // ---- push (s09~s13)
  {
    const s = sc('push'), s9 = S('s09'), s10 = S('s10'), s11 = S('s11'), s12 = S('s12'), s13 = S('s13');
    const open = w('s09', '어떻게', 0.6), close = w('s10', '닫으면', 0.2);
    const open2 = s10.end + 0.45, close2 = s11.start + 0.1;   // 보완 1: 한 번 열었다 다시 닫아 '닿는 곳마다 전자가 밀려서'에 물결을 한 번 더
    const push = Math.max(close2 + T_CCW + 0.15, w('s11', '거의', 0.66));
    P.scenes.push = {id: 'push', t0: s.start, t1: s.end,
      ev: {open, s10: s10.start, close, bulbOn: close + T_CW, ccwArrive: close + T_CCW, force: w('s10', '미는', 0.25),
        s11: s11.start, push, stop: s12.start, open2, close2, bulbOn2: close2 + T_CW, ccwArrive2: close2 + T_CCW,
        s12: s12.start, magOpen: s12.start + 0.1, heat: w('s12', '열을', 0.6), light: w('s12', '빛을', 0.9),
        s13: s13.start, fromSwitch: w('s13', '스위치에서', 0.2), fromStart: w('s13', '처음부터', 0.6), magClose: s.end - 0.5}};
  }
  // ---- race (s14~s15)
  {
    const s = sc('race'), s14 = S('s14'), s15 = S('s15');
    const close = w('s14', '미는', 0.4);
    let go = w('s15', '전자', 0.13);   // 낱말 '전자'(무리가) 시작
    const need = RACE_SHIFT / V_12H;   // 2.75 s — '하루' 직전에 도착
    if (go + need > s.end - 0.5) go = Math.max(s15.start + 0.2, s.end - 0.5 - need);
    P.scenes.race = {id: 'race', t0: s.start, t1: s.end,
      ev: {close, bulbOn: close + T_CW, ccwArrive: close + T_CCW, s15: s15.start, go, arrive: go + need}};
  }
  // ---- close (s23)
  {
    const s = sc('close'), s23 = S('s23');
    const close = s23.start + 0.4;
    const push = Math.max(close + T_CCW + 0.2, w('s23', '미는', 0.6));
    P.scenes.close = {id: 'close', t0: s.start, t1: s.end, ev: {close, bulbOn: close + T_CW, ccwArrive: close + T_CCW, push}};
  }
  return P;
}

/** 스위치를 닫은 뒤 앞머리가 간 거리(시계 쪽 최대 755, 반시계 쪽 최대 1567). */
export function fronts(t, tClose) {
  const d = V_SIGNAL * Math.max(0, t - tClose);
  return {cw: Math.min(d, 755), ccw: Math.min(d, 2380 - 813), d};
}
/** 앞머리가 덮은 전자의 비율(빈 구간을 뺀 길이로, 0..1). */
export function coverage(cw, ccw) {
  const vis = G.L - 80 - 210 - 116;   // 2054
  const a = Math.min(cw, 697), b = Math.max(0, Math.min(ccw, 2380 - 2090)) + Math.max(0, Math.min(ccw - (2380 - 1880), 1880 - 813));
  return clamp((a + b) / vis);
}

// ---------------------------------------------------------------- 소리(PLAN 6절) — 기본음 700 Hz 아래, 음악 없음
const r3 = x => Math.round(x * 1000) / 1000;
export function sounds(P) {
  const ev = [], add = (id, at, kind, params, means) => { if (at != null && at >= 0 && at < P.duration) ev.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, means, freq = 520, gain = -26) => add(id, at, 'tick', {freq, decay: 0.05, gain_db: gain}, means);
  const swell = (id, at, means, gain = -24) => add(id, at, 'swell', {freqs: [220, 330], dur: 0.5, attack: 0.08, gain_db: gain}, means);
  const tone = (id, at, means, freq = 247, gain = -26) => add(id, at, 'tone', {freq, dur: 0.35, wave: 'sine', attack: 0.01, decay: 0.3, harmonics: [1, 0.25], gain_db: gain}, means);
  const chirp = (id, at, dur, f0, f1, means, gain = -27) => add(id, at, 'chirp', {points: [[0, f0, 0.0], [0.08, f0, 0.5], [r3(dur), f1, 0.5], [r3(dur + 0.05), f1, 0]], harmonics: [1, 0.3], gain_db: gain}, means);
  const hum = (id, at, dur, means, freq = 70, gain = -34) => add(id, at, 'chirp', {points: [[0, freq, 0], [0.3, freq, 0.6], [r3(Math.max(0.4, dur - 0.3)), freq, 0.6], [r3(dur), freq, 0]], harmonics: [1, 0.5, 0.2], gain_db: gain}, means);

  const h = P.scenes.hook.ev;
  tick('a_h_close1', 0.05, '스위치가 닫힘(실제 빠르기)');
  swell('a_h_on1', h.on1, '전구가 바로 켜짐 — 첫 소리(0.3초 안)');
  tick('a_h_open', h.off, '스위치가 열림 — 전구 꺼짐', 360);
  tick('a_h_close2', h.on2Close, '스위치가 다시 닫힘');
  swell('a_h_on2', h.on2, '전구가 바로 다시 켜짐', -26);
  tick('a_h_open2', h.toRoad, '스위치 열림 — 통념의 그림으로', 360, -28);
  tick('a_h_go', h.go, '통념: 스위치가 닫힘', 520, -27);
  for (let k = 1; k <= 6; k++) { const at = h.go + k * 0.28; if (at < h.arrive - 0.15) tick(`a_h_run${k}`, at, '통념의 점이 달림(무채색 마른 소리)', 300, -34); }
  tick('a_h_arrive', h.arrive, '통념: 맨 앞 점이 전구에 닿아 켜짐', 330, -29);

  const o = P.scenes.origin.ev;
  tick('a_o_1897', o.t1897, '연표 표식이 1897에 닿음', 400, -27);
  tone('a_o_grain', o.t1897 + 0.02, '관 속의 흐르는 것이 알갱이(전자)로 바뀜', 247, -28);
  tick('a_o_open', o.swOpen, '스위치 열림 — 전구 꺼짐', 360, -29);

  const p = P.scenes.push.ev;
  tick('a_p_open', p.open, '스위치 열림 — 전구 꺼짐', 360);
  tick('a_p_close', p.close, '스위치 닫힘(1억 배 느리게)');
  chirp('a_p_front', p.close + 0.02, T_CW, 200, 520, '전자를 미는 힘의 앞머리가 퍼짐 — 전구에 닿기까지');
  swell('a_p_on', p.bulbOn, '앞머리가 전구에 닿아 켜짐');
  tick('a_p_open2', p.open2, '스위치 열림 — 전구 꺼짐(다시 닫아 본다)', 360, -28);
  tick('a_p_close2', p.close2, '스위치 다시 닫힘(1억 배 느리게)');
  chirp('a_p_front2', p.close2 + 0.02, T_CW, 200, 520, '힘의 앞머리가 다시 퍼짐 — 닿는 곳마다 전자가 밀림', -28);
  swell('a_p_on2', p.bulbOn2, '앞머리가 전구에 닿아 다시 켜짐', -26);
  hum('a_p_crawl', p.push, Math.max(0.5, p.stop - p.push), '회로 전체의 전자가 함께 기어감(빨리 감기 1초에 30분)');
  tick('a_p_heat', p.heat, '부딪혀 열을 냄', 300, -31);
  swell('a_p_light', p.light, '달궈진 필라멘트가 빛을 냄', -28);

  const r = P.scenes.race.ev;
  tick('a_r_close', r.close, '스위치 닫힘(1억 배 느리게)');
  chirp('a_r_front', r.close + 0.02, T_CW, 200, 520, '미는 힘이 3 m 를 감');
  swell('a_r_on', r.bulbOn, '미는 힘 도착 — 전구 켜짐(약 1억분의 1.5초)');
  hum('a_r_crawl', r.go, r.arrive - r.go, '전자 무리가 3 m 를 기어감(빨리 감기 1초에 12시간)', 66, -33);
  for (const hh of [12, 24]) tick(`a_r_h${hh}`, r.go + hh / 12, `시계가 ${hh}시간을 지남`, 280, -31);
  tone('a_r_arrive', r.arrive, '전자 무리가 전구에 닿음(하루 반)', 196, -27);

  const c = P.scenes.close.ev;
  tick('a_c_close', c.close, '스위치 닫힘');
  chirp('a_c_front', c.close + 0.02, T_CW, 200, 520, '미는 힘이 퍼짐');
  swell('a_c_on', c.bulbOn, '전구 켜짐');
  hum('a_c_crawl', c.push, Math.max(0.6, P.scenes.close.t1 - c.push - 0.3), '전자가 함께 기어감(빨리 감기)');

  // 핵심 비교(s10 의 앞머리 ~ 점등, s14·s15 의 도착) 둘레에서는 다른 tick 을 비운다
  const quiet = [[p.close + 0.1, p.bulbOn + 0.4], [p.close2 + 0.1, p.bulbOn2 + 0.4], [r.close + 0.1, r.bulbOn + 0.5], [r.arrive - 0.4, r.arrive + 0.5]];
  return ev.filter(e => !(e.kind === 'tick' && quiet.some(([a, b]) => e.at > a && e.at < b))).sort((a, b) => a.at - b.at);
}
