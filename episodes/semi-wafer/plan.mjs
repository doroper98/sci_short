// 101 반도체 공정 1 웨이퍼 — 같은 시계. 장면(scenes.mjs)이 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(삼십센티미터 · 천구백심늉년 · 결쩡 · 불쑨물 · 구십팔퍼센트 · 증뉴해 · 천백도가 · 십억 · 천사백도가 · 철싸로 — 대본의 tts).
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 0초 = 포스터 + 이미 닦인 웨이퍼(결과 먼저). s01 끝에서 머리글로 접힌다.
    h1Num: w('s01', '십억'), morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Chip: w('s02', '칩은'), o2Ruler: w('s02', '삼십센티미터'),
    o3: S('s03').start, o3Name: w('s03', '웨이퍼라'), o3Snack: w('s03', '과자를'),
    o4: S('s04').start, o4Crust: w('s04', '지각에서'), o4O: w('s04', '산소'),
    o5: S('s05').start, o5Si: w('s05', '실리콘은'), o5Flint: w('s05', '부시똘을'), o5Silex: w('s05', '실렉스'),
    // history
    y6: S('s06').start, y6Year: w('s06', '천구백심늉년'), y6Who: w('s06', '초크랄스키는'), y6Pull: w('s06', '끌어올리는'),
    y7: S('s07').start, y7Year: w('s07', '천구백오십년'), y7Bell: w('s07', '벨'), y7Grow: w('s07', '길렀습니다'),
    // essence
    e8: S('s08').start, e8Pure: w('s08', '순수한'), e8Seed: w('s08', '씨앗'), e8One: w('s08', '하나의'), e8End: S('s08').end,
    e9: S('s09').start, e9Dope: w('s09', '불쑨물도'), e9Many: w('s09', '수백만'), e9Less: w('s09', '훨씬'),
    e10: S('s10').start, e10Edge: w('s10', '어긋난'), e10El: w('s10', '전자'), e10Bad: w('s10', '고르게'), e10End: S('s10').end,
    // purify
    u11: S('s11').start, u11Sand: w('s11', '이산화규소를'), u11Arc: w('s11', '전기로에서'), u11Pct: w('s11', '구십팔퍼센트'),
    u12: S('s12').start, u12Hcl: w('s12', '염화수소와'), u12Liq: w('s12', '액체로'), u12Dist: w('s12', '증뉴해'), u12Off: w('s12', '떼어'),
    u13: S('s13').start, u13Gas: w('s13', '증기를'), u13Hot: w('s13', '천백도가'), u13Layer: w('s13', '겹겹이'),
    u14: S('s14').start, u14Num: w('s14', '십억'), u14Poly: w('s14', '다결쩡입니다'), u14End: S('s14').end,
    // pull
    c15: S('s15').start, c15Cru: w('s15', '석영'), c15Hot: w('s15', '천사백도가'), c15Melt: w('s15', '녹입니다'),
    c16: S('s16').start, c16Seed: w('s16', '씨앗'), c16Dip: w('s16', '담그고'), c16Spin: w('s16', '돌리면서'), c16Up: w('s16', '끌어올립니다'),
    c17: S('s17').start, c17Lat: w('s17', '배열을'), c17Grow: w('s17', '아래쪽'), c17End: S('s17').end,
    // neck
    n18: S('s18').start, n18Neck: w('s18', '목을'), n18Flaw: w('s18', '흠을'), n18Out: w('s18', '바깥으로'),
    n19: S('s19').start, n19Wide: w('s19', '삼십센티미터까지'), n19Long: w('s19', '미터에'), n19Body: w('s19', '원기둥'),
    n20: S('s20').start, n20Name: w('s20', '잉곳이라'), n20One: w('s20', '처음부터'), n20End: S('s20').end,
    // slice
    l21: S('s21').start, l21Wire: w('s21', '다이아몬드'), l21Thick: w('s21', '두께'), l21Cut: w('s21', '원판으로'),
    l22: S('s22').start, l22Lap: w('s22', '갈고'), l22Etch: w('s22', '약품으로'), l22Mirror: w('s22', '거울처럼'),
    l23: S('s23').start, l23Notch: w('s23', '홈은'), l23Dir: w('s23', '방향을'), l23End: S('s23').end,
    // scale
    a24: S('s24').start, a24Chip: w('s24', '칩이'), a24Small: w('s24', '이십센티미터에서'), a24Big: w('s24', '삼십센티미터로'),
    // close
    z25: S('s25').start, end: tl.duration,
  };
  CACHE = {tl, p};
  return p;
}
