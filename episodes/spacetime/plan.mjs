// 123 시공간 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    morph: [S('s01').end - 0.4, S('s01').end + 0.5], hookEnd: sc('hook').end,
    a0: sc('axes').start, aW: w('s02', '가로'), aD: w('s02', '세로'), aH: w('s02', '높이로'), aT: w('s02', '시각까지'), a3: S('s03').start, aRow: w('s03', '시간'), a4: S('s04').start, aOne: w('s04', '하나라고'), axesEnd: sc('axes').end,
    c0: sc('clocks').start, c5: S('s05').start, cStraight: w('s05', '반듯하고'), c6: S('s06').start, c7: S('s07').start, cEarth: w('s07', '지구를'), cWarp: w('s07', '휘어서'), cSlow: w('s07', '느리게'), c8: S('s08').start, cYear: w('s08', '일년에'), clocksEnd: sc('clocks').end,
    p0: sc('path').start, p9: S('s09').start, p10: S('s10').start, pCart: w('s10', '수레에'), pSlow: w('s10', '느리게'), pBend: w('s10', '느린'), p11: S('s11').start, pStill: w('s11', '가만히'), pTime: w('s11', '시간'), pLean: w('s11', '기웁니다'), p12: S('s12').start, pStraight: w('s12', '가장'), pathEnd: sc('path').end,
    h0: sc('sheet').start, hSpace: w('s13', '공간만'), hNo: w('s13', '시간이'), sheetEnd: sc('sheet').end,
    f0: sc('flow').start, f14: S('s14').start, fFall: w('s14', '떨어지는'), f15: S('s15').start, fZero: w('s15', '영입니다'), flowEnd: sc('flow').end,
    g0: sc('ground').start, g16: S('s16').start, gHold: w('s16', '떠받쳐서'), g17: S('s17').start, gPush: w('s17', '밀어'), groundEnd: sc('ground').end,
    o0: sc('orbit').start, oSide: w('s18', '옆으로'), orbitEnd: sc('orbit').end,
    q0: sc('proof').start, qMm: w('s19', '일밀리미터만'), qDiff: w('s19', '다르게'), proofEnd: sc('proof').end,
    z0: sc('close').start, z20: S('s20').start, zPath: w('s20', '가장'), end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}
