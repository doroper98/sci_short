// 시각표 하나 — 3D 장면(shots.mjs), 덧그림(scenes.mjs), 소리(make_sound.mjs)가 함께 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const sc = id => tl.scenes.find(x => x.id === id), b = id => tl.sentence(id).start, e = id => tl.sentence(id).end, w = (i, x) => tl.wordStart(i, x);
  const p = {end: tl.duration, S: Object.fromEntries(tl.scenes.map(s => [s.id, [s.start, s.end]])),
    h1: b('s02'), h2: e('s02'),
    l1: w('s03', '소나는'), l2: b('s04') - 0.35, l3: w('s04', '물쏙'), l4: w('s04', '소리를'), l5: w('s04', '주로'), l6: e('s04'),
    a1: w('s05', '빛도'), a2: w('s05', '전파도'), a3: b('s06') - 0.2, a4: w('s06', '낮은'), a5: e('s06'),
    n1: w('s07', '엔진과'), n2: w('s07', '멀리서'), n3: b('s08'), n4: w('s08', '배'), n5: e('s08'),
    e1: w('s09', '눈을'), e2: w('s09', '두'), e3: w('s09', '닿는'), e4: e('s09'),
    r1: b('s10'), r2: w('s10', '비스듬히'), r3: w('s10', '가까운'), r4: e('s10'),
    m1: b('s11'), m2: w('s11', '그'), m3: w('s11', '물껼이'), m4: b('s12'), m5: w('s12', '그'), m6: e('s12'), m7: b('s13') - 0.15, m8: w('s13', '물껼이'), m9: w('s13', '더할쑤록'), m10: e('s13'),
    g1: b('s14'), g2: w('s14', '물껼'), g3: b('s15'), g4: w('s15', '마이크마다'), g5: b('s16'), g6: w('s16', '길어야'), g7: e('s16'),
    i1: b('s17'), i2: w('s17', '왼쪽에서'), i3: w('s17', '거울처럼'), i4: w('s17', '닿는'), i5: b('s18') - 0.3, i6: w('s18', '배도'), i7: e('s18'), i8: w('s19', '진짜'), i9: w('s19', '거울에'), i10: w('s19', '엉뚱한'), i11: e('s19'),
    k1: b('s20'), k2: w('s20', '마이크를'), k3: w('s20', '떨어뜨리고'), k4: w('s20', '그'), k5: e('s20'),
    c1: b('s21'), c2: w('s21', '시끄러운'), c3: w('s21', '늘어선'), c4: w('s21', '방향을'), c5: e('s21'),
    z1: b('s22'), z2: w('s22', '배는'), z3: b('s23'), z4: w('s23', '누군가의'), z5: e('s23')};
  CACHE = {tl, p}; return p;
}
