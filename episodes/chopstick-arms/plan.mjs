// 126 젓가락 팔 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id).start, E = id => tl.sentence(id).end, sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    morph: [E('s02') - 0.4, E('s02') + 0.5], hookEnd: sc('hook').end, cut: S('s02') - 0.12,
    t0: sc('tower').start, t4: S('s04') - 0.35, tLeg: w('s04', '착륙'), t5: S('s05') - 0.35, tName: w('s05', '젓가락'), towerEnd: sc('tower').end,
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
