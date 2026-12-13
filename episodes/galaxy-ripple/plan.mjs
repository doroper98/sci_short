// 100 우리은하 원반의 출렁임 — 같은 시계. 장면(scenes.mjs)이 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(이만 · 육백만 · 칠씹 · 속또를 · 실쩨로 · 삼억에서 · 확쩡 · 이천이십이년의 · 암흑물찔 · 십억 — 대본의 tts).
// 모형 시각(tau, 백만 년)과 화면 시각(초)의 배율은 장면마다 다르다 — 각 장면 화면에 '시간은 빠르게' 쪽지를 단다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook — 0초 = 포스터 + 이미 감긴 나선(결과 먼저). s01 끝에서 머리글로 접힌다.
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // where
    w2: S('s02').start, w2Center: w('s02', '은하'), w2Dist: w('s02', '이만'), w2Sun: w('s02', '태양'),
    // gaia
    g3: S('s03').start, g3Sat: w('s03', '가이아'), g3Stars: w('s03', '별'),
    g4: S('s04').start, g4Who: w('s04', '안토하'), g4Count: w('s04', '육백만'), g4End: S('s04').end,
    // bob
    b5: S('s05').start, b5Up: w('s05', '위아래로도'),
    b6: S('s06').start, b6Pull: w('s06', '끌어당기기'),
    b7: S('s07').start, b7Sun: w('s07', '태양도'), b7Num: w('s07', '칠씹'),
    // essence
    e8: S('s08').start, e8Kick: w('s08', '떠밀린'), e8Speed: w('s08', '다른'), e8Spiral: w('s08', '나선으로'),
    // phase
    p9: S('s09').start, p9X: w('s09', '높이를'), p9Y: w('s09', '속또를'), p9Ring: w('s09', '고리를'),
    p10: S('s10').start, p10In: w('s10', '가운데'), p10Out: w('s10', '멀리까지'), p10Slow: w('s10', '더'),
    p11: S('s11').start, p11Force: w('s11', '끌어당기는'), p11Dist: w('s11', '거리만큼'), p11End: S('s11').end,
    // smooth
    m12: S('s12').start,
    // kick
    k13: S('s13').start, k13Push: w('s13', '떠밀면'), k13Clump: w('s13', '치우친'),
    k14: S('s14').start, k14Pass: w('s14', '안쪽'), k14Long: w('s14', '늘어나'), k14Wind: w('s14', '나선으로'), k14End: S('s14').end,
    // snail
    n15: S('s15').start, n15Snail: w('s15', '달팽이'),
    n16: S('s16').start, n16Back: w('s16', '거꾸로'), n16Age: w('s16', '삼억에서'), n16End: S('s16').end,
    // suspect
    q17: S('s17').start, q17Sgr: w('s17', '궁수자리'), q17Cross: w('s17', '뚫고'),
    // doubt
    d18: S('s18').start, d18Who: w('s18', '범인이'),
    d19: S('s19').start, d19Dr3: w('s19', '이천이십이년의'), d19Place: w('s19', '자리마다'),
    d20: S('s20').start, d20Big: w('s20', '큰'), d20Dark: w('s20', '암흑물찔'), d20Many: w('s20', '여러'),
    // fade
    f21: S('s21').start, f21Gas: w('s21', '가스'), f21Gyr: w('s21', '십억'), f21End: S('s21').end,
    f22: S('s22').start, f22Left: w('s22', '남아'),
    // close
    z23: S('s23').start, end: tl.duration,
  };
  CACHE = {tl, p};
  return p;
}
