// 109 유전자 가위 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(글짜 · 단백찔 · 붙찌 · 짤븐 · 팸이라 · 스무 · 열세 · 저켤구뼝 — 대본의 tts).
// 한 번의 '자르기'(cut)가 사슬의 고리다: 가위가 DNA 를 따라 미끄러지다 → PAM(세 글자 신호)에 멈추고 →
//   신호 옆에서 두 가닥이 벌어지고 → 안내 RNA 가 20글자를 신호 쪽부터 맞춰 보고 → 다 맞으면 두 날이 각각 한 가닥을 끊는다.
//   맞지 않으면(mis) 벌어진 자리가 닫히고 가위가 떨어져 나간다. 끊긴 뒤 세포가 급히 붙이거나(수선) 본보기를 보고 바꿔 넣는다.
// 시간 배율: 실제 탐색은 훨씬 길고 절단은 훨씬 짧다 — 화면은 말에 맞춰 느리게 보이고 hook·find 에 '실제보다 느리게'를 적는다.
let CACHE = null;
export const OPEN_SEC = 0.45, SNIP_SEC = 0.12, MATCH_N = 20, SEED_N = 13;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  // 자르기 한 번의 시각: 멈춤(stop) → 벌어짐(open) → 맞춰 봄(match 0 → 1) → 끊음(snip) → 떨어짐(part)
  const cut = (stop, open, m0, m1, snip, part) => ({stop, open, m0, m1, snip, part});
  const p = {
    // hook — 결과 먼저: 0초 = 두 날이 막 끊은 순간(끊긴 틈이 빛남, 가위가 물려 있음 = 썸네일).
    //   0.1초부터 끊긴 두 토막이 양쪽으로 벌어지고(hPart) 가위가 뒤로 물러나며, 카메라가 두 토막이 다 보이게 물러난다.
    //   물음이 끝날 무렵(hBack) 두 토막이 다시 다가와 이어져 성한 이중나선(처음 상태)으로 돌아가 설명을 시작한다.
    hCut: 0.0, hAway: [0.1, 1.3], hPart: [0.1, 1.9], hBack: [S('s01').end - 0.2, S('s01').end + 0.9],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin — 세균이 바이러스를 막던 장치
    o2: S('s02').start, o2Virus: w('s02', '바이러스'), o2Block: w('s02', '막던'),
    o3: S('s03').start, o3Crispr: w('s03', '크리스퍼라'), o3Piece: w('s03', '조각이'),
    // history — 2007 요구르트 세균 · 2012 하나로 이은 안내 RNA · 2020 노벨 화학상
    h4: S('s04').start, h4Year: w('s04', '이천칠련'), h4Immune: w('s04', '면역'),
    h5: S('s05').start, h5Two: w('s05', '있떤'), h5One: w('s05', '하나로'), h5Tool: w('s05', '도구로'),
    h6: S('s06').start, h6Nobel: w('s06', '노벨'),
    // essence — 안내 RNA 가 자리를 정하고 단백질이 끊는다
    e7: S('s07').start, e7Guide: w('s07', '안내'), e7Place: w('s07', '정하고'), e7Cut: w('s07', '끊는다는'),
    // find — 가위가 DNA 를 따라 미끄러지다 PAM 에 멈춘다
    f8: S('s08').start, f8Cas: w('s08', '카스나인'), f8Hold: w('s08', '품고'), f8Slide: w('s08', '미끄러집니다'),
    f9: S('s09').start, f9Pam: w('s09', '팸이라'), f9Three: w('s09', '글짜짜리'),
    f10: S('s10').start, f10None: w('s10', '없는'), f10Off: w('s10', '붙찌'), f10Stop: w('s10', '멈춰'),
    // pair — 두 가닥이 벌어지고 20글자를 맞춰 본다, 신호 쪽 13글자가 어긋나면 떨어져 나간다
    r11: S('s11').start, r11Open: w('s11', '벌어지고'), r11Twenty: w('s11', '스무'), r11Match: w('s11', '맞춰'),
    r12: S('s12').start, r12Seed: w('s12', '열세'), r12NoCut: w('s12', '자르지'), r12Fall: w('s12', '떨어져'),
    // cut — 다 맞으면 두 날이 각각 한 가닥을 끊는다
    c13: S('s13').start, c13All: w('s13', '모두'), c13Blades: w('s13', '날이'), c13Snip: w('s13', '끊습니다'),
    c14: S('s14').start, c14Three: w('s14', '떨어진'), c14Blunt: w('s14', '뭉툭하게'),
    c15: S('s15').start, c15Far: w('s15', '먼'), c15Check: w('s15', '확인합니다'),
    // repair — 급히 붙이면 글자가 빠지거나 더해져 유전자가 꺼진다 / 본보기를 넣으면 바꿔 넣는다
    p16: S('s16').start, p16Break: w('s16', '끊기면'), p16Glue: w('s16', '붙이는데'), p16Miss: w('s16', '빠지거나'),
    p17: S('s17').start, p17Blue: w('s17', '어긋나면서'), p17Off: w('s17', '꺼집니다'),
    p18: S('s18').start, p18Tmpl: w('s18', '본보기'), p18Swap: w('s18', '바꿔'),
    p19: S('s19').start, p19Cell: w('s19', '세포가'),
    // case — 2023년 12월 첫 허가, 겸상 적혈구병의 스위치 자리
    a20: S('s20').start, a20Year: w('s20', '이천이십삼년'), a20Ok: w('s20', '허가를'),
    a21: S('s21').start, a21Blood: w('s21', '피를'), a21Switch: w('s21', '스위치'), a21Snip: w('s21', '끊습니다'),
    a22: S('s22').start, a22Hb: w('s22', '헤모글로빈을'), a22Less: w('s22', '줄어듭니다'),
    // close
    z23: S('s23').start, z23Place: w('s23', '정하고'), z23Cut: w('s23', '끊는다는'), end: tl.duration,
  };
  // find: '미끄러집니다'까지 미끄러지다 '팸이라'에서 신호를 만나 멈춘다(자르기는 아직). 멈춤만 쓰는 자르기.
  p.slide = [p.f8Hold + 0.2, p.f9Pam];
  p.findStop = cut(p.f9Pam, 1e6, 1e6, 1e6, 1e6, 1e6);   // 멈추기만 한다 — 벌어짐·맞춤·끊음은 뒤 장면에서
  // find s10: 신호 없는 자리에서는 붙지 못하고 지나친다 — '없는'부터 '붙찌'까지 두 번 스쳐 지나감
  p.pass = [p.f10None, p.f10Off];
  // pair: '벌어지고'에 두 가닥이 열리고, '맞춰'부터 1.6초 동안 20글자를 신호 쪽부터 하나씩 맞춰 본다(맞음)
  p.pairOpen = p.r11Open;
  p.pairMatch = [p.r11Match, p.r11Match + 1.6];
  // pair s12: '열세'에서 신호 쪽 13글자 가운데 하나가 어긋남 → '자르지'에 날이 멈추고 '떨어져'에 가위가 떨어져 나간다
  p.mis = {at: p.r12Seed + 0.3, hold: p.r12NoCut, off: p.r12Fall, idx: 5};
  // cut: '모두'에 20글자가 모두 맞고, '날이'에 두 날이 보이고, '끊습니다'에 같은 프레임으로 두 가닥이 끊긴다
  p.cut = cut(p.c13, p.c13All - 0.6, p.c13All - 0.4, p.c13All + 0.4, p.c13Snip, p.c13Snip + 2.2);
  p.cutShow = p.c13Blades;
  p.blunt = [p.c14Three, p.c14Blunt + 0.8];     // 끊긴 자리를 크게 — 신호에서 세 글자, 뭉툭한 두 끝
  p.offTarget = [p.c15Far, p.c15Check + 0.6];   // 먼 쪽 몇 글자가 달라도 잘릴 수 있다(경고 쪽지)
  // repair: 끊긴 자리를 '붙이는데'에 세포가 붙이고, '빠지거나'에 글자가 빠지거나 더해진다 → '꺼집니다'에 설계도가 어긋나 꺼짐
  p.glue = p.p16Glue;
  p.indel = p.p16Miss;
  p.off = p.p17Off;
  p.tmpl = [p.p18Tmpl, p.p18Swap + 0.6];        // 본보기 DNA 가 들어와 원하는 글자로 바뀐다
  // case: '끊습니다'에 스위치 자리를 끊고, '헤모글로빈을'에 태아 헤모글로빈이 다시 차오른다
  p.caseCut = cut(p.a21Switch, p.a21Switch + 0.2, p.a21Switch + 0.35, p.a21Snip - 0.25, p.a21Snip, p.a21Snip + 1.2);
  p.hbFill = [p.a22Hb, p.a22Less + 0.5];
  CACHE = {tl, p};
  return p;
}

/** 자르기 한 번의 상태(같은 수식이 화면과 소리를 만든다). 0 ~ 1 로만 말한다 — 수치는 그림용. */
export function cutState(t, c) {
  const st = x => Math.min(1, Math.max(0, x));
  const open = st((t - c.open) / OPEN_SEC);                       // 두 가닥이 벌어진 정도
  const match = st((t - c.m0) / Math.max(1e-6, c.m1 - c.m0));      // 맞춰 본 글자 수의 비율(신호 쪽부터)
  const snip = st((t - c.snip) / SNIP_SEC);                        // 두 날이 끊는 순간
  const part = st((t - c.snip) / Math.max(1e-6, c.part - c.snip)); // 끊긴 두 끝이 벌어지는 정도
  return {open, match, snip, part, matched: Math.round(match * MATCH_N), docked: t >= c.stop ? 1 : 0};
}

/** n 번째 글자(1~20)가 맞아 켜지는 시각 — match = (t − m0)/(m1 − m0) 이고 켜진 글자 수 = round(match × 20) 이므로 match = (n − 0.5)/20. */
export const letterAt = (m0, m1, n) => m0 + (m1 - m0) * (n - 0.5) / MATCH_N;
/** 소리를 내는 글자(20번을 다 울리지 않는다 — 귀가 세지 않게). 소리마다 그 글자가 같은 프레임에 켜진다. */
export const PAIR_TICKS = [1, 5, 9, 12, 16, 20], CUT_TICKS = [1, 7, 14, 20];
/** 날이 닫히는 정도: '날이'에 다가와 0.7 에서 머물다, 끊는 순간(snip) 바로 앞 0.15초 동안 닫혀 끊는 소리 순간에 닿는다. */
export const bladeClose = (t, show, snip) => {
  const st = x => Math.min(1, Math.max(0, x)), sm = x => { const q = st(x); return q * q * (3 - 2 * q); };
  return 0.7 * sm((t - show) / 0.4) + 0.3 * sm((t - (snip - 0.15)) / 0.15);
};
/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // 딱 = 가위가 신호에 멈춤. 지익 = 두 가닥이 벌어짐(낮은 잡음). 톡 = 글자 하나가 맞음. 싹둑 두 번 = 두 날이 각각 한 가닥을 끊음.
  const stopSnd = (id, at, gain = -18) => add(id, at, 'tick', {freq: 520, decay: 0.04, click: 0.7, gain_db: gain}, '가위가 신호에 멈춘다');
  const openSnd = (id, at, dur, gain = -26) => add(id, at, 'env_noise', {points: [[0, 0], [0.12, 0.55], [dur, 0.2]], low: 160, high: 620, gain_db: gain}, '신호 옆에서 두 가닥이 벌어진다');
  const snipSnd = (id, at, gain = -15) => add(id, at, 'tick', {freq: 660, decay: 0.025, click: 0.85, gain_db: gain}, '날 하나가 한 가닥을 끊는다');
  const matchSnd = (id, at, k, n, gain = -30) => add(id, at, 'tick', {freq: 330 + Math.round(k / n * 200), decay: 0.03, click: 0.2, gain_db: gain}, `글자 ${k + 1}번이 맞는다`);
  // hook — 0초에 이미 끊긴 자리. 두 번의 싹둑은 거의 같은 프레임(두 날이 함께 끊는다)
  snipSnd('h_snip1', 0.004, -14); snipSnd('h_snip2', 0.03, -16);
  add('h_part', p.hPart[0], 'tone', {freq: 147, dur: p.hPart[1] - p.hPart[0], glide_to: 110, gain_db: -28}, '끊긴 두 토막이 벌어진다');
  add('h_back', p.hBack[0], 'tone', {freq: 110, dur: p.hBack[1] - p.hBack[0], glide_to: 165, gain_db: -30}, '두 토막이 다시 이어져 처음 상태로');
  // origin · history
  add('o_virus', p.o2Virus, 'whoosh', {dur: 0.5, f_start: 520, f_end: 140, q: 1.6, gain_db: -26}, '바이러스가 세균에 들어온다');
  add('o_block', p.o2Block, 'tick', {freq: 294, decay: 0.09, gain_db: -24}, '세균이 막아 낸다');
  add('o_keep', p.o3Piece, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '조각을 구간에 끼워 둔다');
  add('i_year', p.h4Year, 'tone', {freq: 165, dur: 0.5, glide_to: 220, gain_db: -28}, '2007년 요구르트 세균 실험');
  add('i_block', p.h4Immune, 'tick', {freq: 294, decay: 0.09, gain_db: -25}, '조각이 있는 세균은 바이러스를 막고, 없는 세균은 감염된다');
  add('i_two', p.h5Two, 'tick', {freq: 262, decay: 0.09, gain_db: -27}, '따로 있던 두 개의 RNA');
  add('i_one', p.h5One, 'tone', {freq: 262, dur: 0.55, glide_to: 392, gain_db: -26}, '하나로 이어 붙인다');
  add('i_nobel', p.h6Nobel, 'swell', {dur: 1.0, freqs: [196, 294], attack: 0.4, cutoff: 650, gain_db: -30}, '2020년 노벨 화학상');
  // essence
  add('e_guide', p.e7Guide, 'tone', {freq: 294, dur: 0.6, glide_to: 392, gain_db: -27}, '안내 RNA — 자리를 정한다');
  add('e_cut', p.e7Cut, 'tick', {freq: 587, decay: 0.04, click: 0.6, gain_db: -22}, '단백질 — 그 자리를 끊는다');
  // find
  add('f_slide', p.slide[0], 'env_noise', {points: [[0, 0], [0.2, 0.3], [p.slide[1] - p.slide[0], 0.12]], low: 140, high: 420, gain_db: -32}, '가위가 DNA 를 따라 미끄러진다');
  stopSnd('f_stop', p.findStop.stop, -16);
  add('f_pam', p.f9Three, 'tick', {freq: 440, decay: 0.05, gain_db: -26}, '세 글자짜리 신호');
  add('f_pass', p.pass[0], 'tone', {freq: 110, dur: Math.max(0.4, p.pass[1] - p.pass[0]), glide_to: 98, gain_db: -31}, '신호가 없는 자리 — 붙지 못하고 지나친다');
  // pair — 맞춰 보는 소리는 20번이 아니라 여섯 번만(귀가 세지 않게)
  openSnd('r_open', p.pairOpen, OPEN_SEC + 0.5);
  // 톡 하나 = 글자 하나가 맞아 빛나는 바로 그 프레임(n 번째 글자가 켜지는 시각 = m0 + 구간 × (n − 0.5)/20, dna() 의 반올림과 같은 식)
  PAIR_TICKS.forEach((n, k) => matchSnd('r_match' + k, letterAt(p.pairMatch[0], p.pairMatch[1], n), k, PAIR_TICKS.length));
  add('r_mis', p.mis.at, 'tick', {freq: 175, decay: 0.12, click: 0.5, gain_db: -24}, '신호 쪽 글자가 어긋난다');
  add('r_fall', p.mis.off, 'tone', {freq: 147, dur: 0.7, glide_to: 98, gain_db: -28}, '가위가 떨어져 나간다');
  // cut
  openSnd('c_open', p.cut.open, OPEN_SEC + 0.4, -28);
  CUT_TICKS.forEach((n, k) => matchSnd('c_match' + k, letterAt(p.cut.m0, p.cut.m1, n), k, CUT_TICKS.length, -31));
  snipSnd('c_snip1', p.cut.snip, -14); snipSnd('c_snip2', p.cut.snip + 0.025, -16);
  add('c_blunt', p.blunt[0], 'tone', {freq: 131, dur: 0.6, glide_to: 110, gain_db: -29}, '끊긴 두 끝은 뭉툭하다');
  add('c_warn', p.offTarget[0], 'tick', {freq: 220, decay: 0.14, gain_db: -27}, '먼 쪽 몇 글자가 달라도 잘릴 수 있다');
  // repair
  add('p_glue', p.glue, 'env_noise', {points: [[0, 0], [0.1, 0.5], [0.8, 0.15]], low: 150, high: 560, gain_db: -27}, '세포가 끊긴 자리를 급히 붙인다');
  add('p_indel', p.indel, 'tick', {freq: 247, decay: 0.08, gain_db: -26}, '글자가 빠지거나 더해진다');
  add('p_off', p.off, 'tone', {freq: 175, dur: 0.8, glide_to: 110, gain_db: -27}, '설계도가 어긋나 유전자가 꺼진다');
  add('p_tmpl', p.tmpl[0], 'tone', {freq: 220, dur: 0.6, glide_to: 330, gain_db: -27}, '본보기 DNA 가 들어온다');
  add('p_swap', p.p18Swap, 'tick', {freq: 523, decay: 0.05, gain_db: -24}, '원하는 글자로 바꿔 넣는다');
  // case
  add('a_ok', p.a20Ok, 'swell', {dur: 0.9, freqs: [262, 392], attack: 0.35, cutoff: 650, gain_db: -30}, '첫 치료제가 허가를 받는다');
  stopSnd('a_stop', p.caseCut.stop, -19);
  snipSnd('a_snip1', p.caseCut.snip, -16); snipSnd('a_snip2', p.caseCut.snip + 0.025, -18);
  add('a_hb', p.hbFill[0], 'tone', {freq: 196, dur: p.hbFill[1] - p.hbFill[0], glide_to: 294, gain_db: -28}, '태아 헤모글로빈이 다시 차오른다');
  // close
  add('z_close', p.z23 + 0.4, 'tone', {freq: 294, dur: 0.8, glide_to: 392, gain_db: -29}, '맺음 — 안내 RNA 가 자리를 정한다');
  snipSnd('z_snip1', p.z23Cut, -17); snipSnd('z_snip2', p.z23Cut + 0.025, -19);
  return ev;
}
