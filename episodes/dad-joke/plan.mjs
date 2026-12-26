// 아재개그 — 같은 시계. 장면(scenes.mjs)과 소리(뒤에 만들 make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id).start, e = id => S(id).end, b = id => S(id).start;
  // 3·2·1: 물음이 끝나고 답이 나올 때까지를 셋으로 똑같이 나눈다(읽지 않는다)
  const count = (q, a) => { const t0 = e(q) + 0.12, d = (b(a) - 0.08 - t0) / 3; return [t0, t0 + d, t0 + 2 * d, b(a) - 0.08]; };
  const p = {q1: e('s01'), c1: count('s01', 's02'), a1: b('s02') - 0.08, r0: sc('rain'), c2: count('s03', 's04'), a2: b('s04') - 0.08, w0: sc('sea'), a3: b('s06') - 0.1, kk: tl.wordStart('s06', '깡이'), bb: tl.wordStart('s06', '밥입니다'), seaEnd: tl.scenes.find(x => x.id === 'sea').end, k0: sc('ask'), k1: tl.wordStart('s07', '정말'),
    s0: sc('split'), s8: b('s08'), s9: b('s09'), s9b: tl.wordStart('s09', '띄어'), b0: sc('brain'), b10b: tl.wordStart('s10', '하나만'), b11: b('s11'), b11b: tl.wordStart('s11', '두'), b12: b('s12'), b12b: tl.wordStart('s12', '뜻을'), b13: b('s13'), b13b: tl.wordStart('s13', '기쁨과'),
    g0: sc('age'), g14b: b('s14b'), g15: b('s15'), g15b: tl.wordStart('s15', '사십대'), g15e: e('s15'), g16: b('s16'), g16e: e('s16'), h0: sc('korea'), h1: tl.wordStart('s17', '십대는'), h2: tl.wordStart('s17', '사십대'), d0: sc('dad'), d1: tl.wordStart('s18', '아이가'), y0: sc('young'), y19b: tl.wordStart('s19', '직접'), y2: tl.wordStart('s19', '오히려'), z0: sc('slice'), z1: tl.wordStart('s20', '나이가'), z2: tl.wordStart('s20', '세대가'), e0: sc('close'), e1: tl.wordStart('s21', '아재만')};
  CACHE = {tl, p}; return p;
}
