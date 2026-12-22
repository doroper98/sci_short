// 112 레인센서 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 암뉴리 · 천구백칠씹년 · 사십오도 · 사십이도 · 육십도 · 많을쑤록 · 물쏙).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// 그래서 sound.json 은 음성을 다시 합성해 문장 길이가 바뀌어도 맞는다(이 편은 음성 합성 전에 만들었다 — brief.md 검증 메모).
import * as O from './optics.mjs';
import * as W from './world3d.mjs';
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저: 0초 비에 젖은 앞유리(썸네일) → 0.1~1.0초 와이퍼가 쓸어 올라감(센서 불빛 깜빡) → 1.0~1.9초 내려옴
    //   → 2.2~4.4초 카메라가 룸미러 뒤 센서로 다가감 → 4.4초부터 다시 빗방울, 두 번째 쓸기
    hWipe1: [0.1, 1.0], hWipe2: [1.0, 1.9], hZoom: [2.2, 4.4], hWipe3: [4.4, 5.6], hLed: 2.4,
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Glass: w('o2Glass', 's02', '암뉴리'), o2Mirror: w('o2Mirror', 's02', '룸미러'), o2Box: w('o2Box', 's02', '상자입니다'),
    o3: S('s03').start, o3Year: w('o3Year', 's03', '천구백칠씹년'), o3Motor: w('o3Motor', 's03', '모터에'), o3Cur: w('o3Cur', 's03', '절류로'), o3Guess: w('o3Guess', 's03', '짐작했습니다'),
    o4: S('s04').start, o4Light: w('o4Light', 's04', '빛 방식은'), o4Year: w('o4Year', 's04', '천구백구십육년형'), o4Name: w('o4Name', 's04', '레인센스라는'), o4End: S('s04').end,
    // essence
    e5: S('s05').start, e5Glass: w('e5Glass', 's05', '유리 속에서'), e5Back: w('e5Back', 's05', '되튀어'), e5Drop: w('e5Drop', 's05', '빗방울'), e5Less: w('e5Less', 's05', '줄어드는'), e5End: S('s05').end,
    // inside
    i6: S('s06').start, i6Led: w('i6Led', 's06', '발광'), i6Pd: w('i6Pd', 's06', '광 다이오드가'),
    i7: S('s07').start, i7Ang: w('i7Ang', 's07', '사십오도로'), i7In: w('i7In', 's07', '유리 속에'), i7Out: w('i7Out', 's07', '바깥 면에'), i7End: S('s07').end,
    // dry
    d8: S('s08').start, d8Air: w('d8Air', 's08', '공기이고'), d8Back: w('d8Back', 's08', '되튀어'),
    d9: S('s09').start, d9Name: w('d9Name', 's09', '전반사라고'), d9Normal: w('d9Normal', 's09', '수직인'), d9Ang: w('d9Ang', 's09', '사십이도보다'), d9End: S('s09').end,
    d10: S('s10').start, d10Reach: w('d10Reach', 's10', '광 다이오드에'), d10None: w('d10None', 's10', '비가 없다고'), d10End: S('s10').end,
    // wet
    w11: S('s11').start, w11Drop: w('w11Drop', 's11', '빗방울이'), w11Water: w('w11Water', 's11', '물이'),
    w12: S('s12').start, w12Bend: w('w12Bend', 's12', '꺾는'), w12Ang: w('w12Ang', 's12', '육십도로'),
    w13: S('s13').start, w13Short: w('w13Short', 's13', '못 미쳐'), w13Cover: w('w13Cover', 's13', '덮은 자리에서'), w13Esc: w('w13Esc', 's13', '빠져나갑니다'), w13End: S('s13').end,
    // more
    m14: S('s14').start, m14Less: w('m14Less', 's14', '줄면'), m14Read: w('m14Read', 's14', '빗물의 양으로'),
    m15: S('s15').start, m15Many: w('m15Many', 's15', '많을쑤록'), m15Wiper: w('m15Wiper', 's15', '와이퍼가'), m15Fast: w('m15Fast', 's15', '더 빠르게'),
    m16: S('s16').start, m16Wipe: w('m16Wipe', 's16', '닦여'), m16Up: w('m16Up', 's16', '다시 늘고'), m16Rest: w('m16Rest', 's16', '쉬게'), m16End: S('s16').end,
    // mirror
    r17: S('s17').start, r17Far: w('r17Far', 's17', '멀리'), r17Up: w('r17Up', 's17', '올려다보면'), r17Mirror: w('r17Mirror', 's17', '거울처럼'), r17Same: w('r17Same', 's17', '같은 전반사'),
    r18: S('s18').start, r18Back: w('r18Back', 's18', '되튀어'), r18Scene: w('r18Scene', 's18', '물쏙 풍경이'),
    r19: S('s19').start, r19Mirror: w('r19Mirror', 's19', '거울이'), r19Blur: w('r19Blur', 's19', '흐려지는'), r19End: S('s19').end,
    // myth
    y20: S('s20').start, y20Cam: w('y20Cam', 's20', '카메라처럼'), y20Only: w('y20Only', 's20', '세기만'),
    y21: S('s21').start, y21Some: w('y21Some', 's21', '일부 차는'), y21Video: w('y21Video', 's21', '카메라 영상으로'), y21End: S('s21').end,
    // close
    z22: S('s22').start, z22Drop: w('z22Drop', 's22', '빗방울을'), z22Not: w('z22Not', 's22', '보지 않고'), z22Back: w('z22Back', 's22', '되돌아오는'), z22Less: w('z22Less', 's22', '줄어든 만큼으로'), end: tl.duration,
  };
  // more(s15~s16) — 앞유리의 비와 와이퍼를 한 모형으로 계산한다(그림·계기·소리가 모두 이 값을 쓴다).
  //  비가 내리는 세기 λ(t)(초당, 젖는 빠르기) → 누적 Λ(t). 한 자리가 마지막으로 닦인 뒤 젖은 비율 = 1 − exp(−(Λ(t) − Λ(닦인 때))).
  //  센서 자리의 젖은 비율 w → 광 다이오드 신호 r = optics.readingWet(w). 와이퍼 제어기는 신호만 본다:
  //   r ≥ 0.85 → 쉼(0.25초 뒤 다시 봄), 0.5 ≤ r < 0.85 → 느린 한 번(1.5초) 뒤 0.9초 지켜봄, r < 0.5 → 빠른 한 번(0.85초) 뒤 0.35초.
  //  팔이 센서 자리를 지나는 순간(올라갈 때·내려올 때) 그 자리는 닦여 w = 0 이 된다. 와이퍼 시각은 이 계산에서만 나온다(따로 정한 시계 없음).
  {
    const t0 = p.m15 - 0.1, tEnd = tl.scenes.find(x => x.id === 'more').end;
    const heavy0 = p.m15Many, heavy1 = p.m15Many + 1.0, stop = p.m16Up - 0.6;   // 비는 s16 "다시 늘고" 조금 전에 그친다
    const LIGHT = 0.4, HEAVY = 1.6, LAM0 = -Math.log(1 - 0.05);    // 처음 앞유리: 5% 젖음(막 내리기 시작한 비)
    const lam = t => t < t0 || t >= stop ? 0 : t < heavy0 ? LIGHT : t < heavy1 ? LIGHT + (HEAVY - LIGHT) * (t - heavy0) / (heavy1 - heavy0) : HEAVY;
    const DT = 1 / 240, n = Math.ceil((tEnd - t0) / DT) + 2, LT = new Float64Array(n);
    LT[0] = LAM0; for (let i = 1; i < n; i++) LT[i] = LT[i - 1] + lam(t0 + (i - 0.5) * DT) * DT;
    const Lam = t => { if (t <= t0) return t < -1e8 ? 0 : LAM0; const x = (t - t0) / DT, i = Math.min(n - 2, Math.floor(x)); return LT[i] + (LT[i + 1] - LT[i]) * (x - i); };
    const MAX = W.WIPER.max, angS = W.wiperAngle(540, 722);         // 센서 자리(룸미러 뒤)를 팔이 지나는 각
    const passTimes = (wp, ang) => { if (ang == null || ang > MAX) return []; const q = Math.asin(ang / MAX) / Math.PI; return [wp.t0 + q * wp.dur, wp.t0 + (1 - q) * wp.dur]; };
    const wipes = [], sensorPass = [];
    const wetAt = (t, passes) => { let lp = -1e9; for (const x of passes) if (x <= t && x > lp) lp = x; return 1 - Math.exp(-(Lam(t) - Lam(lp))); };
    let td = t0 + 0.25;
    while (td < tEnd - 0.2) {
      const r = O.readingWet(wetAt(td, sensorPass));
      if (r >= 0.85) { td += 0.25; continue; }
      const fast = r < 0.5, wp = {t0: td, dur: fast ? 0.85 : 1.5, mode: fast ? 'fast' : 'slow', r};
      if (wp.t0 + wp.dur > tEnd - 0.1) break;
      wipes.push(wp); sensorPass.push(...passTimes(wp, angS));
      td = wp.t0 + wp.dur + (fast ? 0.35 : 0.9);
    }
    p.rain = {t0, stop, lam, Lam, wipes, sensorPass, angS,
      /** t 의 와이퍼 각(도). */
      wiper(t) { for (const wp of wipes) if (t >= wp.t0 && t < wp.t0 + wp.dur) return MAX * Math.sin(Math.PI * (t - wp.t0) / wp.dur); return 0; },
      /** t 의 센서 자리 젖은 비율과 신호. */
      wet: t => wetAt(t, sensorPass), reading: t => O.readingWet(wetAt(t, sensorPass)),
      /** 앞유리 한 점(각 ang)이 t 에 젖어 있는 비율 — 마지막으로 팔이 지난 뒤 내린 비. */
      wetAtAngle(t, ang) { const ps = []; for (const wp of wipes) if (wp.t0 <= t) ps.push(...passTimes(wp, ang)); return wetAt(t, ps); },
      /** t 에 와이퍼 제어기가 고른 상태(가장 최근 결정). */
      mode(t) { let k = -1; wipes.forEach((wp, i) => { if (wp.t0 <= t) k = i; }); if (k < 0) return 'rest'; const m = wipes[k];
        return t < m.t0 + m.dur || k + 1 < wipes.length ? m.mode : 'rest'; },   // 마지막 닦기가 끝나면 쉼
    };
  }
  p.refs = R;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). at 은 낱말 참조(R) 또는 0초 근처 절대값. */
export function sounds(p) {
  const ev = [], R = p.refs;
  const ref = (key, off = 0) => ({...R[key], offset: +((R[key].offset || 0) + off).toFixed(3)});
  const add = (id, at, kind, params, means) => ev.push({id, at: typeof at === 'number' ? +at.toFixed(3) : at, kind, params, means});
  const wipe = (id, at, gain = -25) => add(id, at, 'whoosh', {dur: 0.8, f_start: 150, f_end: 360, q: 1.2, gain_db: gain}, '와이퍼가 유리를 쓸고 지나감');
  const rain = (id, at, dur, gain = -31) => add(id, at, 'env_noise', {points: [[0, 0], [0.4, 0.6], [dur - 0.4, 0.6], [dur, 0]], low: 250, high: 650, gain_db: gain}, '빗소리(설명용 잡음)');
  const tick = (id, at, freq = 392, gain = -27, means = '표시') => add(id, at, 'tick', {freq, decay: 0.12, gain_db: gain}, means);
  const beam = (id, at, gain = -27, means = '적외선이 나아감(오르는 음)') => add(id, at, 'tone', {freq: 262, dur: 0.8, glide_to: 523, gain_db: gain}, means);
  const drip = (id, at, gain = -25, means = '빗방울이 유리에 떨어짐') => add(id, at, 'tick', {freq: 587, decay: 0.05, gain_db: gain}, means);
  // hook — 0초에 첫 소리(0.3초 안)
  rain('h_rain', 0.0, 5.9, -27);
  wipe('h_wipe1', p.hWipe1[0], -22); wipe('h_wipe2', p.hWipe2[0], -24);
  tick('h_sensor', p.hLed, 523, -25, '센서 불빛');
  wipe('h_wipe3', p.hWipe3[0], -25);
  // origin
  tick('o_box', ref('o2Box'), 392, -27, '레인센서 상자 표시');
  tick('o_year', ref('o3Year'), 294, -27, '연도 표시');
  add('o_motor', ref('o3Motor'), 'tone', {freq: 110, dur: 1.4, gain_db: -28}, '와이퍼 모터가 돎(낮은 웅웅 소리)');
  tick('o_year2', ref('o4Year'), 294, -27, '연도 표시');
  beam('o_light', ref('o4Light'));
  // essence
  beam('e_beam', ref('e5Glass', -0.2));
  drip('e_drop', ref('e5Drop'));
  add('e_less', ref('e5Less'), 'tone', {freq: 392, dur: 0.8, glide_to: 196, gain_db: -27}, '되튀는 빛이 줄어듦(내려가는 음)');
  // inside
  tick('i_led', ref('i6Led'), 440, -27, '발광 다이오드');
  tick('i_pd', ref('i6Pd'), 330, -27, '광 다이오드');
  beam('i_in', ref('i7In', -0.3));
  // dry
  add('d_back', ref('d8Back'), 'tone', {freq: 523, dur: 0.7, glide_to: 262, gain_db: -27}, '빛이 되튀어 내려옴');
  tick('d_ang', ref('d9Ang'), 392, -27, '각도 표시');
  tick('d_none', ref('d10None'), 262, -27, '비 없음');
  // wet
  drip('w_drop', ref('w11Drop', 0.2), -23);
  tick('w_ang', ref('w12Ang'), 392, -27, '각도 표시');
  add('w_esc', ref('w13Esc', -0.3), 'whoosh', {dur: 0.7, f_start: 200, f_end: 480, q: 1.3, gain_db: -27}, '빛 일부가 빗방울 속으로 빠져나감');
  // more
  add('m_less', ref('m14Less'), 'tone', {freq: 392, dur: 0.9, glide_to: 220, gain_db: -27}, '광 다이오드에 닿는 빛이 줄어듦');
  rain('m_rain', ref('m15Many', 0), Math.max(1, p.rain.stop - p.m15Many), -29);
  // 와이퍼 소리: plan 의 제어기가 정한 와이퍼 시각 그대로(절대 초 — 같은 계산), 빠르기만큼 짧은 스침
  p.rain.wipes.forEach((wp, k) => add('m_wipe' + k, wp.t0, 'whoosh', {dur: wp.dur, f_start: 150, f_end: wp.mode === 'fast' ? 420 : 300, q: 1.2, gain_db: wp.mode === 'fast' ? -24 : -27}, wp.mode === 'fast' ? '와이퍼가 빠르게 한 번(신호가 낮음)' : '와이퍼가 느리게 한 번'));
  add('m_up', ref('m16Up'), 'tone', {freq: 220, dur: 0.8, glide_to: 392, gain_db: -27}, '되돌아오는 빛이 다시 늘어남');
  // mirror
  add('r_water', ref('r17Up', -0.4), 'env_noise', {points: [[0, 0], [0.5, 0.5], [2.6, 0.5], [3.2, 0]], low: 90, high: 300, gain_db: -31}, '물속(낮은 물소리)');
  tick('r_mirror', ref('r17Mirror'), 440, -27, '수면이 거울처럼');
  beam('r_back', ref('r18Back', -0.2), -27, '빛이 수면에서 되튐');
  add('r_blur', ref('r19Blur'), 'tone', {freq: 392, dur: 0.7, glide_to: 262, gain_db: -27}, '거울이 흐려짐');
  // myth
  tick('y_cam', ref('y20Cam'), 330, -27, '카메라');
  tick('y_only', ref('y20Only'), 440, -27, '빛의 세기만');
  tick('y_video', ref('y21Video'), 330, -27, '카메라 영상');
  // close
  drip('z_drop', ref('z22Drop'), -25);
  return ev;
}
