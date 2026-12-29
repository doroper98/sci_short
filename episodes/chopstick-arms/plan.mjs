// 126 메카질라 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id).start, E = id => tl.sentence(id).end, sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    morph: [E('s02') - 0.4, E('s02') + 0.5], hookEnd: sc('hook').end, cut: S('s02') - 0.12,
    t0: sc('tower').start, t4: S('s04') - 0.35, tLeg: w('s04', '창뉵'), tN: S('s05n') - 0.35, tNick: w('s05n', '메카질라는'), tDoc: w('s05n', '미국'), tStack: w('s05n', '합치는'), tInt: w('s05n', '통합'), t5: S('s05') - 0.35, tName: w('s05', '젓가락'), towerEnd: sc('tower').end,
    f0: sc('force').start, fGrab: w('s06', '낚아챈다'), f7: S('s07') - 0.4, fFall: w('s07', '떨어지는'), fHit: w('s07', '멈춰'), fSix: w('s07', '여섯'), f8: S('s08') - 0.4, fStop: w('s08', '멈추고'), fTake: w('s08', '받아'), forceEnd: sc('force').end,
    e0: sc('entry').start, ePla: w('p01', '분홍빛'), e2: S('p02') - 0.3, eAir: w('p02', '눌린'), e3: S('p03') - 0.3, eTile: w('p03', '타일을'), entryEnd: sc('entry').end,
    b0: sc('fall').start, bAir: w('s09', '널븐'), b10: S('s10') - 0.4, bLit: w('s10', '엔진'), bUp: w('s10', '몸을'), fallEnd: sc('fall').end,
    n0: sc('burn').start, n11: S('s11'), nSlow: w('s11', '속도가'), n12: S('s12'), nTwo: w('s12', '두'), nIn: w('s12', '벌어진'), n13: S('s13'), nOne: w('s13', '하나만'), nEq: w('s13', '같게'), n14: S('s14'), nHover: w('s14', '제자리에'), burnEnd: sc('burn').end,
    g0: sc('grip').start, gClose: w('s15', '두'), g15e: E('s15'), g16: S('s16') - 0.4, gPin: w('s16', '작은'), g17: S('s17') - 0.2, gTouch: w('s17', '닿으면'), gCut: w('s17', '마지막') - 0.35, gOff: w('s17', '끕니다'), gripEnd: sc('grip').end,
    h0: sc('hand').start, hPin: w('s18', '돌기와'), hArm: w('s18', '팔을'), hTower: w('s18', '탑으로'), h19: S('s19') - 0.3, h18: w('s19', '약'), handEnd: sc('hand').end,
    a0: sc('sea').start, aBad: w('s20', '문제가'), aTurn: w('s20', '바다로'), seaEnd: sc('sea').end,
    z0: sc('close').start, z22: S('s22'), end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}
/** 설명용 소리(모두 합성, 녹음 아님). 엔진 소리는 낮은 잡음의 크기가 켜진 엔진 수를 따른다. 시각은 화면과 같은 시계 */
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  /** 엔진: [시각(절대), 크기 0~1] 표 → 낮은 잡음 */
  const engine = (id, pts, g, means) => { const t0 = pts[0][0]; add(id, t0, 'env_noise', {low: 70, high: 420, points: pts.map(([t, a]) => [+(t - t0).toFixed(3), a]), gain_db: g, fade: 0.08}, means); };
  const clank = (id, at, g, means) => add(id, at, 'custom', {layers: [{kind: 'tick', params: {freq: 147, decay: 0.16, click: 0.5}}, {kind: 'tick', params: {freq: 311, decay: 0.09, click: 0.2, gain_db: -8}, offset: 0.03}], gain_db: g}, means);
  // hook
  engine('h_eng', [[0, 0.8], [0.8, 1], [1.1, 0.7], [1.68, 0.6], [2.05, 0]], -17, '내려오는 로켓의 엔진');
  add('h_arm', 0.75, 'whoosh', {dur: 0.95, f_start: 170, f_end: 420, q: 1.2, gain_db: -25}, '두 팔이 닫힌다'); clank('h_catch', 1.62, -17, '돌기가 받침대에 닿는다');
  engine('h_eng2', [[p.cut, 0.35], [p.hookEnd - 0.5, 0.5], [p.hookEnd, 0]], -24, '아직 떨어지는 로켓의 엔진');
  // tower
  add('t_turn', p.t0 + 0.2, 'whoosh', {dur: 2.2, f_start: 160, f_end: 260, q: 1.1, gain_db: -31}, '탑 전체를 본다'); add('t_len', p.t0 + 2.4, 'tone', {freq: 196, dur: 0.9, glide_to: 330, gain_db: -28, attack: 0.05, release: 0.3}, '기체의 길이를 잰다');
  add('t_leg', p.tLeg, 'tick', {freq: 294, decay: 0.2, gain_db: -23}, '착륙 다리가 없는 바닥'); add('t_down', p.tDoc, 'tone', {freq: 294, dur: Math.max(1, p.tStack + 0.35 - p.tDoc), glide_to: 220, gain_db: -29, attack: 0.15, release: 0.3}, '위쪽 로켓을 내려놓는다'); clank('t_stack', p.tStack + 0.35, -20, '두 로켓이 하나로 쌓인다'); add('t_arm', p.t5 + 0.1, 'tone', {freq: 220, dur: 1.5, glide_to: 330, gain_db: -28, attack: 0.1, release: 0.4}, '두 팔이 벌어진다'); add('t_arm2', p.t5 + 1.75, 'tone', {freq: 330, dur: 1.5, glide_to: 220, gain_db: -28, attack: 0.1, release: 0.4}, '두 팔이 오므라든다');
  // force
  add('f_fall', p.f0 + 0.2, 'tone', {freq: 392, dur: Math.max(1, p.fGrab + 0.3 - p.f0), glide_to: 220, gain_db: -29, attack: 0.15, release: 0.3}, '로켓이 떨어진다'); clank('f_grab', p.fGrab + 0.5, -19, '팔이 낚아챈다(흔한 생각)');
  add('f_fall2', p.f7 + 0.6, 'tone', {freq: 392, dur: Math.max(1, p.fHit - p.f7 - 0.25), glide_to: 196, gain_db: -29, attack: 0.15, release: 0.2}, '초속 10 m로 떨어진다'); clank('f_hit', p.fHit + 0.35, -13, '팔이 무게의 약 6배를 받는다');
  engine('f_eng', [[p.f8, 0.8], [p.fStop + 0.3, 1], [p.fTake + 0.7, 0.7], [p.fTake + 1.15, 0]], -22, '로켓이 엔진으로 스스로 멈춘다'); clank('f_take', p.fTake + 0.7, -23, '거의 멈춘 로켓을 받는다');
  // entry
  engine('e_air', [[p.e0, 0], [p.ePla, 0.7], [p.eAir, 1], [p.e3, 0.9], [p.entryEnd - 0.4, 0.7], [p.entryEnd, 0]], -23, '앞의 공기를 세게 누른다');
  add('e_glow', p.ePla - 0.2, 'swell', {freqs: [147, 220, 294], dur: 2.6, attack: 0.4, cutoff: 700, gain_db: -26}, '플라스마가 빛나기 시작한다'); add('e_press', p.eAir, 'tone', {freq: 220, dur: 1.4, glide_to: 392, gain_db: -27, attack: 0.1, release: 0.4}, '눌린 공기가 뜨거워진다'); add('e_tile', p.eTile, 'tick', {freq: 262, decay: 0.22, gain_db: -22}, '방열 타일');
  // fall
  add('b_air', p.b0 + 0.1, 'whoosh', {dur: Math.max(2, p.b10 - p.b0 - 0.2), f_start: 180, f_end: 300, q: 1.0, gain_db: -25}, '넓은 배로 공기를 민다'); add('b_up', p.bUp - 0.3, 'whoosh', {dur: 1.8, f_start: 170, f_end: 420, q: 1.1, gain_db: -27}, '몸을 세운다');
  engine('b_eng', [[p.bLit - 0.05, 0], [p.bLit + 0.25, 1], [p.fallEnd, 0.85]], -18, '엔진 세 개를 켠다');
  // burn: 셋 → 둘 → 하나
  engine('n_eng', [[p.n0 - 0.08, 0], [p.n0, 0.85], [p.nTwo, 0.85], [p.nTwo + 0.35, 0.55], [p.nOne, 0.55], [p.nOne + 0.35, 0.3], [p.burnEnd, 0.3]], -20, '켜진 엔진 수를 따라 작아진다');
  add('n_two', p.nTwo, 'tick', {freq: 330, decay: 0.2, gain_db: -22}, '엔진 둘'); add('n_one', p.nOne, 'tick', {freq: 262, decay: 0.2, gain_db: -22}, '엔진 하나'); add('n_eqa', p.nEq + 0.3, 'tone', {freq: 262, dur: 1.4, gain_db: -26, attack: 0.05, release: 0.6}, '무게'); add('n_eqb', p.nEq + 0.3, 'tone', {freq: 349, dur: 1.4, glide_to: 262, gain_db: -27, attack: 0.05, release: 0.6}, '미는 힘이 무게와 같아진다');
  // grip
  engine('g_eng', [[p.g0 - 0.08, 0], [p.g0, 0.3], [p.gOff - 0.05, 0.3], [p.gOff + 0.35, 0]], -20, '마지막 엔진이 꺼진다');
  add('g_close', p.gClose - 0.1, 'whoosh', {dur: 1.4, f_start: 170, f_end: 440, q: 1.2, gain_db: -23}, '두 팔이 닫힌다'); add('g_pin', p.gPin, 'tick', {freq: 392, decay: 0.2, gain_db: -22, repeat: 2, interval: 0.18}, '돌기 두 개'); clank('g_touch', p.gTouch + 0.25, -14, '돌기가 받침대에 닿는다');
  // hand
  add('w_pin', p.hPin, 'tick', {freq: 330, decay: 0.2, gain_db: -23}, '무게가 돌기로'); add('w_arm', p.hArm - 0.1, 'tone', {freq: 294, dur: Math.max(0.8, p.hTower - p.hArm), glide_to: 220, gain_db: -26, attack: 0.05, release: 0.3}, '팔을 지난다'); add('w_tower', p.hTower, 'tone', {freq: 220, dur: 1.2, glide_to: 147, gain_db: -25, attack: 0.05, release: 0.4}, '탑으로 내려간다');
  add('w_run', p.h19 + 0.4, 'tone', {freq: 175, dur: Math.max(1.2, p.h18 + 0.8 - p.h19), glide_to: 330, gain_db: -29, attack: 0.2, release: 0.4}, '점화부터 포획까지의 막대가 찬다');
  // sea, close
  add('s_bad', p.aBad, 'tick', {freq: 262, decay: 0.24, gain_db: -21, repeat: 2, interval: 0.2}, '문제가 보인다'); add('s_turn', p.aTurn - 0.2, 'whoosh', {dur: 2.4, f_start: 360, f_end: 180, q: 1.1, gain_db: -25}, '바다로 방향을 돌린다');
  add('z_hold', p.z22, 'tone', {freq: 262, dur: 1.6, glide_to: 196, gain_db: -29, attack: 0.1, release: 0.7}, '두 팔이 받아 든다'); add('z_end', p.end - 2.0, 'tone', {freq: 196, dur: 1.8, gain_db: -32, attack: 0.5, release: 0.9}, '맺음');
  return ev;
}
