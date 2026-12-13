// 99 압전 점화기 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(압쩐 · 결쩡 · 걸쐬 · 규칙쩌그로 · 천팔백팔십년 · 일 밀리미터 · 삼천 — 대본의 tts).
// 딸깍 한 번(click)의 모양: hit 에서 망치가 결정을 친다 → 같은 프레임에 전압이 치솟고(계기), 틈에 전기 불꽃(SPARK_SEC 동안),
// 가스가 있으면 IGNITE_SEC 뒤 가스에 불이 붙는다. 누름은 hit 앞 press 초 동안(망치가 떠나기 전에 끝까지), 버튼은 hit 뒤 RET0..RET0+RET 에 돌아온다.
// 망치 이동: hit - travel 에 걸쇠가 풀리고, 늘어나는 용수철이 망치를 밀어 hit 에 결정에 닿는다(1 - cos — 용수철이 밀어 빨라지며 칠 때 가장 빠름).
// 실제 이동은 눈에 안 보일 만큼 짧다. 바깥만 보이는 장면은 TRAVEL_SEC(3프레임), 속을 연 hammer 장면은 말에 맞춰 느리게(화면 쪽지 '느리게').
let CACHE = null;
export const SPARK_SEC = 0.4, IGNITE_SEC = 0.06, RET0 = 0.5, RET = 0.4, TRAVEL_SEC = 0.1, LATCH_SEC = 0.12;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const click = (hit, press = 0.5, travel = TRAVEL_SEC) => ({hit, p0: hit - press, travel});
  const p = {
    // hook — 결과 먼저: 0초에 망치가 이미 결정을 친 순간(틈에 전기 불꽃 = 썸네일), 0.06초 가스에 불, 불꽃이 버너를 따라 번져
    //   1.1초에 버너 전체, 2.4초까지 크게 타다가 3.2초에 고른 불꽃, 3.6초 가스를 잠가 4.2초에 꺼짐 → 처음 상태(누르기 전)
    hook: click(0.0, 0.35), hSpread: [0.06, 1.1], hHold: 2.4, hSettle: 3.2, hOff: 3.6, hOut: 4.2,
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Press: w('s02', '누르면'), o2Click: w('s02', '딸깍'), o2Spark: w('s02', '불꽃이'),
    o3: S('s03').start, o3Inside: w('s03', '속에는'), o3Battery: w('s03', '건전지'), o3Crystal: w('s03', '작은'),
    // history
    h4: S('s04').start, h4Year: w('s04', '천팔백팔십년'), h4Curie: w('s04', '퀴리'), h4Quartz: w('s04', '수정'),
    h5: S('s05').start, h5Greek: w('s05', '그리스어'), h5Piezein: w('s05', '피에제인'), h5Ap: w('s05', '누를'), h5Name: w('s05', '압쩐이라고'),
    // essence
    e6: S('s06').start, e6Press: w('s06', '누르는'), e6Shift: w('s06', '어긋나게'), e6Volt: w('s06', '전압을'),
    // crystal
    c7: S('s07').start, c7Ions: w('s07', '양이온과'), c7Rule: w('s07', '규칙쩌그로'),
    c8: S('s08').start, c8Centers: w('s08', '양전하의'), c8Same: w('s08', '한'),
    c9: S('s09').start, c9Press: w('s09', '누르면'), c9Squash: w('s09', '찌그러지면서'), c9Shift: w('s09', '어긋나'), c9Faces: w('s09', '한쪽'),
    c10: S('s10').start, c10Volt: w('s10', '전압이'),
    // symmetry
    y11: S('s11').start, y11Salt: w('s11', '소금처럼'), y11Press: w('s11', '눌러도'), y11Zero: w('s11', '전압이'),
    y12: S('s12').start, y12Pzt: w('s12', '피지티라는'), y12Same: w('s12', '같은'), y12More: w('s12', '훨씬'),
    // hammer
    m13: S('s13').start, m13Slow: w('s13', '천천히'), m13Spring: w('s13', '용수철에'), m13Once: w('s13', '한꺼번에'),
    m14: S('s14').start, m14Press: w('s14', '누르는'), m14Latch: w('s14', '걸쐬가'), m14Free: w('s14', '풀려'), m14Click: w('s14', '딸깍'),
    m15: S('s15').start, m15Short: w('s15', '짧은'), m15Volt: w('s15', '만'),
    // spark
    k16: S('s16').start, k16Wire: w('s16', '전선을'), k16Gap: w('s16', '좁은'),
    k17: S('s17').start, k17Mm: w('s17', '일'), k17Kv: w('s17', '삼천'), k17Break: w('s17', '버티지'),
    k18: S('s18').start, k18Electron: w('s18', '전자가'), k18Fast: w('s18', '빨라지며'), k18Hit: w('s18', '때려'), k18Path: w('s18', '순식간에'),
    k19: S('s19').start, k19Current: w('s19', '전류가'), k19Light: w('s19', '빛나는'), k19Gas: w('s19', '가스에'),
    // case
    a20: S('s20').start, a20Each: w('s20', '누를'),
    a21: S('s21').start, a21Volt: w('s21', '전압을'), a21Shake: w('s21', '떨리는데'), a21Clock: w('s21', '수정'), a21Sono: w('s21', '초음파'),
    // close
    z22: S('s22').start, end: tl.duration,
  };
  // origin: '누르면'부터 누르기 시작해 '딸깍'에서 망치가 친다
  p.origin = click(p.o2Click, Math.max(0.3, p.o2Click - p.o2Press));
  // hammer: s14 '누르는'부터 '풀려' 앞까지 버튼을 끝까지 누르고(용수철이 줄어듦), '풀려'에서 걸쇠가 풀려 망치가 날아가 '딸깍'에 결정을 친다
  //   (이동 약 1.3초 — 실제로는 눈에 안 보일 만큼 짧다, 화면 쪽지 '느리게')
  p.hammer = click(p.m14Click, Math.max(0.6, p.m14Click - p.m14Press), Math.max(0.4, p.m14Click - p.m14Free));
  // s15: '아주 짧은 순간'부터 다시 눌러 '만'(만 볼트)에서 두 번째 딸깍 — 계기가 '만 V'를 넘는 순간을 말과 맞춘다
  p.hammer2 = click(p.m15Volt, Math.max(0.8, p.m15Volt - p.m15 - 0.3), 0.8);   // 두 번째도 같은 느린 배율로 보이게 이동 0.8초
  // spark: 전자 사태가 '빨라지며'부터 '순식간에' 끝(+0.8)까지 여섯 세대, 통로가 열리는 순간 = s19 '전류가'
  p.avalanche = [p.k18Fast, p.k18Path + 0.8];
  p.channel = p.k19Current;
  p.gasLight = p.k19Gas + 0.25;
  // case: s20 동안 누를 때마다 불꽃 — '누를'부터 1.2초 간격으로 세 번(마지막은 s20 끝 전)
  p.repeat = [];
  for (let k = 0; k < 3; k++) { const h = p.a20Each + 0.35 + k * 1.2; if (h < S('s20').end + 0.6) p.repeat.push(click(h, 0.35)); }
  p.vib = [p.a21Shake - 0.2, S('s21').end + 0.6];
  // close: s22 시작 0.9초 뒤 딸깍 → 불꽃 → 가스 불
  p.close = click(p.z22 + 0.9, 0.45);
  CACHE = {tl, p};
  return p;
}

/** 딸깍 한 번의 상태(같은 수식이 화면과 소리를 만든다). v = 결정 두 면의 전압(kV, 그림용 어림 — 출처 4 의 13~16 kV 대). */
export function clickState(t, c) {
  const travel = c.travel ?? TRAVEL_SEC, free = c.hit - travel;          // free = 걸쇠가 풀려 망치가 떠나는 시각
  const press = Math.min(1, Math.max(0, (t - c.p0) / Math.max(1e-6, free - c.p0)));
  const after = t - c.hit, back = Math.min(1, Math.max(0, (after - RET0) / RET));
  const u = Math.min(1, Math.max(0, (t - free) / travel));
  const hammer = 1 - Math.cos(u * Math.PI / 2);                            // 용수철이 밀어 빨라짐 — hit 에 1(결정에 닿음)
  const latch = Math.min(1, Math.max(0, (t - free) / LATCH_SEC));
  return {
    press: press * (1 - back), latch: latch * (1 - back), hammer: hammer * (1 - back), after, free,
    v: after < 0 ? 0 : 13 * Math.exp(-after * 3.2),
    spark: after >= 0 && after < SPARK_SEC ? 1 - after / SPARK_SEC : 0,
  };
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // 딸깍 = 망치가 결정을 치는 프레임. 탁 = 틈의 전기 불꽃(짧은 잡음). 화르륵 = 가스에 불이 붙음.
  const clickSnd = (id, at, gain = -16) => add(id, at, 'tick', {freq: 620, decay: 0.03, click: 0.8, gain_db: gain}, '딸깍 — 망치가 결정을 친다(같은 프레임에 전압이 치솟음)');
  const crack = (id, at, gain = -20) => add(id, at, 'noise', {dur: 0.09, low: 250, high: 700, attack: 0.001, release: 0.06, gain_db: gain}, '틈의 전기 불꽃 — 공기가 순간 데워짐');
  const whoomp = (id, at, dur, gain = -22) => add(id, at, 'whoosh', {dur, f_start: 120, f_end: 520, q: 1.5, gain_db: gain}, '가스에 불이 붙음');
  clickSnd('h_click', p.hook.hit); crack('h_spark', p.hook.hit + 0.004);
  whoomp('h_gas', p.hook.hit + IGNITE_SEC, p.hSpread[1] - p.hook.hit + 0.3);
  add('h_off', p.hOff, 'tone', {freq: 220, dur: p.hOut - p.hOff, glide_to: 110, gain_db: -30}, '가스를 잠가 불이 꺼짐 — 처음 상태로');
  clickSnd('o_click', p.origin.hit); crack('o_spark', p.origin.hit + 0.004);
  whoomp('o_gas', p.origin.hit + IGNITE_SEC, 0.6, -25);
  add('o_open', p.o3Inside, 'tone', {freq: 147, dur: 0.5, glide_to: 196, gain_db: -28}, '몸통 속을 연다');
  add('o_crystal', p.o3Crystal, 'tick', {freq: 392, decay: 0.12, gain_db: -26}, '결정에 표시');
  add('i_press', p.h4Quartz + 0.3, 'tone', {freq: 131, dur: 0.5, glide_to: 110, gain_db: -28}, '수정을 누름 → 면에 전하');
  add('e_press', p.e6Press, 'tone', {freq: 131, dur: 0.8, glide_to: 98, gain_db: -26}, '누르는 힘');
  add('e_volt', p.e6Volt, 'tone', {freq: 196, dur: 0.5, glide_to: 294, gain_db: -26}, '전압이 생김(계기 막대)');
  add('c_press', p.c9Squash, 'tone', {freq: 131, dur: 1.2, glide_to: 98, gain_db: -26}, '격자가 눌려 찌그러짐');
  add('c_shift', p.c9Shift, 'tick', {freq: 330, decay: 0.1, gain_db: -25}, '두 중심이 어긋남');
  add('c_volt', p.c10Volt, 'tone', {freq: 196, dur: 0.5, glide_to: 294, gain_db: -26}, '두 면 사이 전압(계기)');
  add('y_salt', p.y11Press, 'tone', {freq: 131, dur: 0.8, glide_to: 98, gain_db: -27}, '소금 격자를 누름 — 계기는 0');
  add('y_zero', p.y11Zero, 'tick', {freq: 165, decay: 0.08, gain_db: -27}, '전압 없음(낮은 한 음)');
  add('y_quartz', p.y12Same + 0.2, 'tick', {freq: 294, decay: 0.08, gain_db: -26}, '수정 — 전하 조금');
  add('y_pzt', p.y12More, 'tick', {freq: 294, decay: 0.05, gain_db: -26, repeat: 6, interval: 0.06}, '피지티 — 같은 힘에 전하 훨씬 많이(빠른 여러 음)');
  add('m_slow', p.m13Slow, 'tone', {freq: 110, dur: 1.0, glide_to: 123, gain_db: -28}, '천천히 누름 — 낮고 긴 힘');
  add('m_spring', p.hammer.p0, 'tone', {freq: 98, dur: Math.max(0.3, p.hammer.hit - p.hammer.p0), glide_to: 196, gain_db: -28}, '용수철이 눌림(에너지가 모임)');
  clickSnd('m_click', p.hammer.hit, -14);
  add('m_spring2', p.hammer2.p0, 'tone', {freq: 98, dur: Math.max(0.3, p.hammer2.hit - p.hammer2.p0), glide_to: 196, gain_db: -30}, '다시 누름 — 용수철이 눌림');
  clickSnd('m_click2', p.hammer2.hit, -15);
  add('m_volt', p.hammer2.hit + 0.02, 'tone', {freq: 262, dur: 0.6, glide_to: 392, gain_db: -26}, '아주 짧은 순간 전압이 만 볼트를 넘음(계기)');
  add('k_avalanche', p.avalanche[0], 'tone', {freq: 147, dur: p.avalanche[1] - p.avalanche[0], glide_to: 587, gain_db: -28}, '전자 사태 — 전자 수가 세대마다 두 배(오르는 음)');
  crack('k_channel', p.channel, -16);
  add('k_hum', p.channel + 0.08, 'env_noise', {points: [[0, 0.0], [0.05, 0.6], [0.9, 0.35], [1.4, 0]], low: 150, high: 650, gain_db: -24}, '통로로 전류가 흐르며 공기가 빛남');
  whoomp('k_gas', p.gasLight, 0.7, -24);
  p.repeat.forEach((c, k) => { clickSnd('a_click' + k, c.hit, -18); crack('a_spark' + k, c.hit + 0.004, -23); });
  add('a_vib', p.vib[0], 'tone', {freq: 196, dur: p.vib[1] - p.vib[0], gain_db: -32, attack: 0.2, decay: 0.3, sustain: 0.6, release: 0.3}, '전압을 걸면 결정이 떨림(설명용 음 — 실제 진동은 들리지 않는 빠르기)');
  clickSnd('z_click', p.close.hit, -18); crack('z_spark', p.close.hit + 0.004, -22);
  whoomp('z_gas', p.close.hit + IGNITE_SEC, 0.7, -25);
  return ev;
}
