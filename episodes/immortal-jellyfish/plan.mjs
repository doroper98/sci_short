// 110 불멸의 해파리 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts — 천구백팔십년대 · 이천이십이년 · 이 년 · 열 번).
// 소리 사건의 at 은 숫자가 아니라 '문장 id + 낱말 + 덧붙인 초' 참조로 적는다(pipeline/render/timeline.mjs 의 시각 문법).
// 그래서 sound.json 은 음성을 다시 합성해 문장 길이가 바뀌어도 맞는다(이 편은 음성 합성 전에 만들었다 — brief.md 검증 메모).
let CACHE = null;
export const LOOP0 = 0.5, LOOP_DT = 0.42;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const R = {};
  const w = (key, s, word, off = 0) => { R[key] = {sentence: s, word, offset: off}; return tl.wordStart(s, word) + off; };
  const S = id => tl.sentence(id);
  const p = {
    // hook — 결과 먼저(실제보다 빠르게): 0초 큰 해파리(썸네일) → 0.15~1.0초 오므라들며 가라앉아 덩어리 → 0.9~1.6초 뿌리줄기
    //   → 1.0~2.0초 폴립 셋이 솟음 → 1.8~2.6초 싹 → 2.5초 어린 해파리가 떨어져 올라가며 자라 4.4초에 처음 크기·자리(처음 상태)
    hShrink: [0.12, 1.0], hSpread: [0.85, 1.6], hGrow: [1.0, 2.0], hBud: [1.7, 2.5], hRise: [2.45, 4.4],
    morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin
    o2: S('s02').start, o2Name: w('o2Name', 's02', '투리톱시스'), o2Clear: w('o2Clear', 's02', '투명하고'), o2Red: w('o2Red', 's02', '소화'),
    o3: S('s03').start, o3Med: w('o3Med', 's03', '지중해에서'), o3Ship: w('o3Ship', 's03', '배가'), o3World: w('o3World', 's03', '세계'), o3End: S('s03').end,
    // history
    h4: S('s04').start, h4Year: w('h4Year', 's04', '천구백팔십년대'), h4Italy: w('h4Italy', 's04', '이탈리아의'), h4Luck: w('h4Luck', 's04', '우연히'),
    h5: S('s05').start, h5Jar: w('h5Jar', 's05', '병에'), h5Forgot: w('h5Forgot', 's05', '잊었는데'), h5Later: w('h5Later', 's05', '나중에'), h5Polyp: w('h5Polyp', 's05', '폴립들만'),
    // essence
    e6: S('s06').start, e6Cell: w('e6Cell', 's06', '세포가'), e6Change: w('e6Change', 's06', '바뀌어'), e6Young: w('e6Young', 's06', '어린 몸을'), e6End: S('s06').end,
    // cycle
    c7: S('s07').start, c7Egg: w('c7Egg', 's07', '알과'), c7Plan: w('c7Plan', 's07', '플라눌라에서'),
    c8: S('s08').start, c8Floor: w('c8Floor', 's08', '바닥에'), c8Polyp: w('c8Polyp', 's08', '폴립이'), c8Branch: w('c8Branch', 's08', '가지를'), c8Colony: w('c8Colony', 's08', '무리를'),
    c9: S('s09').start, c9Bud: w('c9Bud', 's09', '싹처럼'), c9Off: w('c9Off', 's09', '떨어져'), c9Swim: w('c9Swim', 's09', '헤엄치며'),
    c10: S('s10').start, c10Release: w('c10Release', 's10', '내보내고'), c10Die: w('c10Die', 's10', '생을'), c10End: S('s10').end,
    // reverse
    r11: S('s11').start, r11Hurt: w('r11Hurt', 's11', '다치거나'), r11Hunger: w('r11Hunger', 's11', '굶주리면'), r11Other: w('r11Other', 's11', '다른 길로'),
    r12: S('s12').start, r12Shrink: w('r12Shrink', 's12', '줄고'), r12Tent: w('r12Tent', 's12', '촉수가'), r12Sink: w('r12Sink', 's12', '가라앉아'), r12Ball: w('r12Ball', 's12', '덩어리가'),
    r13: S('s13').start, r13Root: w('r13Root', 's13', '뿌리'), r13Day: w('r13Day', 's13', '하루에서'), r13Polyp: w('r13Polyp', 's13', '새 폴립이'), r13End: S('s13').end,
    r14: S('s14').start, r14Back: w('r14Back', 's14', '거꾸로'),
    // cell
    k15: S('s15').start, k15Name: w('k15Name', 's15', '분화'),
    k16: S('s16').start, k16Fixed: w('k16Fixed', 's16', '정해진'), k16This: w('k16This', 's16', '이 해파리의'), k16Change: w('k16Change', 's16', '바뀝니다'),
    k17: S('s17').start, k17Year: w('k17Year', 's17', '이천이십이년'), k17Dna: w('k17Dna', 's17', '디엔에이를'), k17More: w('k17More', 's17', '많아'), k17Clue: w('k17Clue', 's17', '단서로'),
    // limit
    l18: S('s18').start, l18Off: w('l18Off', 's18', '떨어져'), l18Same: w('l18Same', 's18', '똑같은'),
    l19: S('s19').start, l19Japan: w('l19Japan', 's19', '일본의'), l19Years: w('l19Years', 's19', '이 년'), l19Ten: w('l19Ten', 's19', '열 번'), l19End: S('s19').end,
    l20: S('s20').start, l20Fish: w('l20Fish', 's20', '물꼬기나'), l20Eat: w('l20Eat', 's20', '먹히면'), l20Die: w('l20Die', 's20', '죽습니다'),
    l21: S('s21').start, l21Good: w('l21Good', 's21', '조껀이'), l21Old: w('l21Old', 's21', '늙어'),
    // close
    z22: S('s22').start, end: tl.duration,
  };
  // 되돌아가기(reverse): s12 '줄고'부터 '덩어리가' 끝까지 갓이 줄며 가라앉고, s13 '뿌리'부터 뿌리줄기, '새 폴립이'부터 폴립이 솟는다
  p.rShrink = [p.r12Shrink - 0.2, p.r12Ball + 0.9];
  p.rSpread = [p.r13Root, p.r13Root + 1.6];
  p.rGrow = [p.r13Polyp - 0.6, p.r13Polyp + 1.6];
  // 생활사 고리: 다 자란 해파리가 알·정자를 내보내는 시각 = s10 '내보내고'
  p.release = [p.c10Release, p.c10Release + 1.6];
  // 열 번 되돌아감(s19): '일본의' 0.5초 뒤부터 0.42초 간격으로 열 번(소리도 같은 덧붙인 초를 쓴다 — LOOP0, LOOP_DT)
  p.loops = []; for (let k = 0; k < 10; k++) p.loops.push(p.l19Japan + LOOP0 + k * LOOP_DT);
  p.refs = R;
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님, 기본음·잡음 대역 모두 700 Hz 아래). at 은 낱말 참조(R) 또는 0초 근처 절대값. */
export function sounds(p) {
  const ev = [], R = p.refs;
  const ref = (key, off = 0) => ({...R[key], offset: +((R[key].offset || 0) + off).toFixed(3)});
  const add = (id, at, kind, params, means) => ev.push({id, at: typeof at === 'number' ? +at.toFixed(3) : at, kind, params, means});
  const pulse = (id, at, gain = -26) => add(id, at, 'whoosh', {dur: 0.45, f_start: 140, f_end: 320, q: 1.2, gain_db: gain}, '해파리가 갓을 오므려 헤엄침(물 밀어내는 소리)');
  const sinkTone = (id, at, dur, gain = -26) => add(id, at, 'tone', {freq: 392, dur, glide_to: 131, gain_db: gain}, '갓이 줄며 가라앉아 덩어리가 됨(내려가는 음)');
  const growTone = (id, at, dur, gain = -27) => add(id, at, 'tone', {freq: 147, dur, glide_to: 330, gain_db: gain}, '뿌리줄기가 뻗고 폴립이 솟음(오르는 음)');
  const pop = (id, at, gain = -24, means = '싹이 떨어져 나감') => add(id, at, 'tick', {freq: 523, decay: 0.08, gain_db: gain}, means);
  // hook — 0초에 첫 소리(0.3초 안)
  pulse('h_swim', 0.0, -22);
  sinkTone('h_sink', p.hShrink[0], p.hShrink[1] - p.hShrink[0], -22);
  growTone('h_grow', p.hSpread[0], p.hGrow[1] - p.hSpread[0], -24);
  pop('h_bud', p.hRise[0], -22);
  pulse('h_swim2', p.hRise[0] + 0.8, -26);
  // origin
  add('o_name', ref('o2Name'), 'tick', {freq: 330, decay: 0.12, gain_db: -27}, '이름표');
  add('o_red', ref('o2Red'), 'tick', {freq: 262, decay: 0.12, gain_db: -26}, '붉은 소화 기관 표시');
  add('o_ship', ref('o3Ship'), 'env_noise', {points: [[0, 0], [0.4, 0.5], [2.4, 0.5], [3.0, 0]], low: 90, high: 300, gain_db: -30}, '배가 물을 가르며 감(낮은 물소리)');
  add('o_drop', ref('o3World', 0.3), 'whoosh', {dur: 0.7, f_start: 300, f_end: 120, q: 1.4, gain_db: -27}, '배가 바닷물을 쏟아 해파리가 다른 바다에 나옴');
  // history
  add('i_year', ref('h4Year'), 'tick', {freq: 294, decay: 0.12, gain_db: -27}, '연도 표시');
  add('i_jar', ref('h5Jar'), 'tick', {freq: 440, decay: 0.15, gain_db: -26}, '유리병에 넣음(병 소리)');
  growTone('i_polyp', ref('h5Later'), 1.2, -26);
  pop('i_found', ref('h5Polyp'), -24, '병 안에 폴립만 남음');
  // essence
  sinkTone('e_shrink', ref('e6Cell', -0.3), 1.2, -27);
  add('e_change', ref('e6Change'), 'tick', {freq: 392, decay: 0.05, gain_db: -27, repeat: 5, interval: 0.08}, '세포의 색이 바뀜(빠른 여러 음)');
  growTone('e_grow', ref('e6Young'), 1.3, -27);
  // cycle
  add('c_egg', ref('c7Egg'), 'tick', {freq: 523, decay: 0.08, gain_db: -27}, '알과 정자가 만남');
  add('c_plan', ref('c7Plan'), 'tone', {freq: 220, dur: 0.6, glide_to: 262, gain_db: -28}, '플라눌라');
  add('c_settle', ref('c8Floor'), 'tick', {freq: 196, decay: 0.12, gain_db: -26}, '바닥에 붙음');
  growTone('c_polyp', ref('c8Polyp'), 1.0);
  growTone('c_branch', ref('c8Branch'), 1.0, -28);
  pop('c_bud', ref('c9Off'), -24, '어린 해파리가 폴립에서 떨어져 나감');
  pulse('c_swim', ref('c9Swim'));
  add('c_release', ref('c10Release'), 'tick', {freq: 330, decay: 0.05, gain_db: -28, repeat: 6, interval: 0.07}, '알과 정자를 내보냄');
  add('c_die', ref('c10Die'), 'tone', {freq: 196, dur: 1.2, glide_to: 98, gain_db: -28}, '보통 해파리는 생을 마침(흐려짐)');
  // reverse
  add('r_hurt', ref('r11Hurt'), 'noise', {dur: 0.12, low: 200, high: 600, attack: 0.002, release: 0.08, gain_db: -26}, '몸을 다침');
  sinkTone('r_shrink', ref('r12Shrink', -0.2), 2.6, -24);
  add('r_land', ref('r12Ball'), 'tick', {freq: 165, decay: 0.15, gain_db: -24}, '덩어리가 바닥에 닿음');
  growTone('r_root', ref('r13Root'), 1.6, -26);
  growTone('r_polyp', ref('r13Polyp', -0.6), 2.0, -25);
  add('r_back', ref('r14Back'), 'tone', {freq: 330, dur: 0.9, glide_to: 196, gain_db: -26}, '고리를 거꾸로 — 어른에서 폴립으로');
  // cell
  add('k_name', ref('k15Name'), 'tick', {freq: 392, decay: 0.12, gain_db: -27}, '분화 전환');
  add('k_fixed', ref('k16Fixed'), 'tick', {freq: 220, decay: 0.12, gain_db: -28}, '역할이 정해진 세포');
  add('k_change', ref('k16Change', -0.4), 'tick', {freq: 440, decay: 0.05, gain_db: -27, repeat: 8, interval: 0.09}, '세포가 하나씩 다른 종류로 바뀜');
  add('k_genes', ref('k17Dna'), 'tick', {freq: 262, decay: 0.05, gain_db: -28, repeat: 6, interval: 0.07}, '유전자 토막이 나타남');
  add('k_more', ref('k17More'), 'tone', {freq: 262, dur: 0.5, glide_to: 392, gain_db: -27}, '고치고 지키는 유전자가 더 많음');
  // limit
  pop('l_clone', ref('l18Off'), -25, '같은 무리에서 해파리가 떨어져 나감');
  add('l_same', ref('l18Same'), 'tick', {freq: 330, decay: 0.05, gain_db: -28, repeat: 4, interval: 0.12}, '똑같은 복제본(같은 음 반복)');
  p.loops.forEach((at, k) => add('l_loop' + k, ref('l19Japan', LOOP0 + k * LOOP_DT), 'tick', {freq: 294 + k * 22, decay: 0.06, gain_db: -29}, `다시 젊어짐 ${k + 1}번째`));
  add('l_fish', ref('l20Fish'), 'whoosh', {dur: 0.8, f_start: 120, f_end: 420, q: 1.3, gain_db: -25}, '물고기가 다가옴');
  add('l_eat', ref('l20Eat', 0.3), 'noise', {dur: 0.1, low: 150, high: 450, attack: 0.002, release: 0.06, gain_db: -23}, '해파리가 먹힘');
  add('l_good', ref('l21Good'), 'tone', {freq: 262, dur: 0.8, glide_to: 330, gain_db: -28}, '조건이 좋으면');
  // close
  pulse('z_swim', {sentence: 's22', word: '불멸의', offset: 0.6}, -26);
  return ev;
}
