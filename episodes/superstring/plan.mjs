// 127 초끈이론 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, x, off = 0) => tl.wordStart(s, x) + off, S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  const p = {
    hMe: w('s01', '당신의'), hStar: w('s01', '별삗도'), hStr: w('s01', '떨리는'), hQ: S('s02').start,
    morph: [S('s02').end - 0.5, S('s02').end + 0.45], hookEnd: sc('hook').end,
    a0: sc('point').start, a3: S('s03').start, aE: w('s03', '전자나'), aQ: w('s03', '쿼크'), aDot: w('s03', '크기가'), a3e: S('s03').end, a4: S('s04').start, a5: S('s05').start, aZoom: w('s05', '아주'), aStr: w('s05', '떨리는'), a5e: S('s05').end, pointEnd: sc('point').end,
    b0: sc('notes').start, b6: S('s06').start, bPluck: w('s06', '떨리는'), bDiff: w('s06', '다른'), b6e: S('s06').end, b7: S('s07').start, bEl: w('s07', '전자가'), bPh: w('s07', '빛'), notesEnd: sc('notes').end,
    c0: sc('graviton').start, c8: S('s08').start, cBind: w('s08', '원자핵을'), c8e: S('s08').end, c9: S('s09').start, cR: [S('s09').start + 0.1, w('s09', '때마다'), w('s09', '입자')], cNot: w('s09', '찾지도'), cAgain: w('s09', '자꾸'), c10: S('s10').start, cGrav: w('s10', '중력을'), cSame: w('s10', '같다는'), gravEnd: sc('graviton').end,
    d0: sc('smooth').start, d11: S('s11').start, dCalc: w('s11', '계산할'), dInf: w('s11', '무한대로'), d11e: S('s11').end, d12: S('s12').start, dMeet: w('s12', '만나는'), dSpread: w('s12', '퍼집니다'), d13: S('s13').start, smoothEnd: sc('smooth').end,
    e0: sc('dims').start, e14: S('s14').start, eTm: w('s14', '시간과'), e10: w('s14', '십차원'), e15: S('s15').start, eSp: w('s15', '공간'), eTi: w('s15', '시간'), eSix: w('s15', '여섯'), eCurl: w('s15', '말려'), e15e: S('s15').end, e16: S('s16').start, eNear: w('s16', '가까이'), eRound: w('s16', '둘레를'), dimsEnd: sc('dims').end,
    f0: sc('many').start, f17: S('s17').start, fWay: w('s17', '방법마다'), f18: S('s18').start, fN: w('s18', '십의'), f19: S('s19').start, fWhich: w('s19', '어느'), manyEnd: sc('many').end,
    g0: sc('scale').start, g20: S('s20').start, gHow: w('s20', '끈은'), g21: S('s21').start, gHair: w('s21', '머리카락'), gAtom: w('s21', '원자'), gGal: w('s21', '우리은하'), scaleEnd: sc('scale').end,
    h0: sc('collider').start, h22: S('s22').start, hNow: w('s22', '지금'), hX: w('s22', '천조'), collEnd: sc('collider').end,
    i0: sc('partner').start, i23: S('s23').start, iPair: w('s23', '짝'), i24: S('s24').start, iNone: w('s24', '하나도'), i25: S('s25').start, iHeavy: w('s25', '무거워서'), partnerEnd: sc('partner').end,
    j0: sc('test').start, j26: S('s26').start, j27: S('s27').start, jFound: w('s27', '발견되면'), jShake: w('s27', '크게'), testEnd: sc('test').end,
    z0: sc('close').start, z28: S('s28').start, zSmall: w('s28', '작고'), zMany: w('s28', '많아서'), z29: S('s29').start, zGrav: w('s29', '중력이'), z30: S('s30').start, zHyp: w('s30', '가설입니다'), end: tl.duration,
  };
  CACHE = {tl, p}; return p;
}

/** 설명용 소리(같은 시계). 음의 뜻은 끝까지 같다: 떨리는 모양 = 음높이(전자 262, 빛 330), 찾지 않은 중력 모양 = 196 Hz. 첫머리 약 1초는 음악만 들리게 비워 둔다. */
export function sounds(p) {
  const ev = [], add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  const grav = (id, at, g = -25, dur = 1.6) => { add(id, at, 'tone', {freq: 196, dur, gain_db: g, attack: 0.04, release: 0.8}, '중력을 전한다고 예상되는 떨림'); add(id + 'v', at + 0.03, 'tone', {freq: 294, dur: dur * 0.8, gain_db: g - 5, attack: 0.05, release: 0.7}, '같은 떨림의 배음'); };
  // hook: 동공으로 들어간다 → 별빛이 떨리는 고리로
  add('h_in', p.hStar, 'whoosh', {dur: 1.3, f_start: 170, f_end: 460, q: 1.1, gain_db: -26}, '눈동자 속으로 들어간다'); add('h_str', p.hStr, 'tone', {freq: 262, dur: 1.5, gain_db: -26, attack: 0.05, release: 0.8}, '별빛이 떨리는 고리로'); add('h_str2', p.hStr + 0.35, 'tone', {freq: 330, dur: 1.4, gain_db: -28, attack: 0.05, release: 0.8}, '다른 떨림');
  add('h_fly', p.hQ, 'whoosh', {dur: 1.8, f_start: 180, f_end: 360, q: 1.1, gain_db: -31}, '고리 속을 지난다');
  // point
  add('a_z1', p.aE, 'whoosh', {dur: 1.4, f_start: 180, f_end: 430, q: 1.1, gain_db: -28}, '원자 속으로'); add('a_e', p.aE, 'tick', {freq: 392, decay: 0.16, gain_db: -23}, '전자'); add('a_q', p.aQ, 'tick', {freq: 330, decay: 0.16, gain_db: -23}, '쿼크'); add('a_dot', p.aDot, 'tick', {freq: 262, decay: 0.2, gain_db: -23}, '점');
  add('a_z2', p.aZoom, 'whoosh', {dur: 1.6, f_start: 170, f_end: 520, q: 1.1, gain_db: -26}, '점을 크게 확대한다'); add('a_str', p.aStr, 'tone', {freq: 262, dur: 1.8, gain_db: -24, attack: 0.05, release: 0.9}, '떨리는 끈이 나타난다');
  // notes: 기타 줄의 배진동 1·2·3 = 음높이 1·2·3배
  add('b_1', p.bPluck - 0.3, 'tone', {freq: 196, dur: 1.4, gain_db: -23, attack: 0.008, release: 1.1}, '줄 전체가 떨린다(낮은 음)'); add('b_2', p.bDiff - 0.2, 'tone', {freq: 392, dur: 1.3, gain_db: -25, attack: 0.008, release: 1.0}, '둘로 나뉘어 떨린다(두 배 음)'); add('b_3', p.b6e, 'tone', {freq: 588, dur: 0.9, gain_db: -28, attack: 0.008, release: 0.7}, '셋으로 나뉘어 떨린다(세 배 음)');
  add('b_el', p.bEl, 'tone', {freq: 262, dur: 1.3, gain_db: -25, attack: 0.03, release: 0.8}, '전자가 되는 떨림'); add('b_ph', p.bPh, 'tone', {freq: 330, dur: 1.3, gain_db: -25, attack: 0.03, release: 0.8}, '빛 알갱이가 되는 떨림');
  // graviton
  add('c_bind', p.cBind, 'tick', {freq: 220, decay: 0.3, gain_db: -23}, '원자핵을 묶는 힘'); p.cR.forEach((t, i) => add('c_r' + i, t - 0.1, 'tick', {freq: 330 - 34 * i, decay: 0.14, gain_db: -25}, '계산 한 번')); grav('c_no', p.cNot, -27, 1.0); grav('c_again', p.cAgain, -26, 1.2);
  add('c_wave', p.cGrav - 0.6, 'whoosh', {dur: 2.6, f_start: 140, f_end: 300, q: 1.0, gain_db: -26}, '물결이 퍼진다'); grav('c_grav', p.cGrav, -23, 2.4);
  // smooth
  add('d_inf', p.dInf - 0.9, 'tone', {freq: 175, dur: 1.5, glide_to: 523, gain_db: -26, attack: 0.1, release: 0.3}, '값이 한없이 커진다'); add('d_meet', p.dMeet, 'tone', {freq: 330, dur: 1.6, glide_to: 220, gain_db: -26, attack: 0.1, release: 0.7}, '만나는 자리가 퍼져 값이 가라앉는다'); add('d_ok', p.d13 + 0.4, 'tick', {freq: 392, decay: 0.24, gain_db: -23}, '무한대를 피한다');
  // dims
  for (let k = 0; k < 9; k++) add('e_n' + k, k < 3 ? p.e14 + 0.25 + 0.7 * k : k === 3 ? p.eTm : p.eTm + 0.5 + (p.e10 - 0.55 - p.eTm) * (k - 4) / 5, 'tick', {freq: 220 + 22 * k, decay: 0.12, gain_db: -26}, '차원이 하나 는다');
  add('e_10', p.e10, 'tick', {freq: 294, decay: 0.3, gain_db: -21}, '10차원'); add('e_4', p.eSp, 'tick', {freq: 392, decay: 0.16, gain_db: -24}, '넷'); add('e_6', p.eSix, 'tick', {freq: 330, decay: 0.16, gain_db: -23}, '여섯'); add('e_curl', p.eCurl, 'tone', {freq: 392, dur: 1.3, glide_to: 220, gain_db: -27, attack: 0.08, release: 0.5}, '작게 말린다'); add('e_near', p.eNear - 0.2, 'whoosh', {dur: 1.4, f_start: 180, f_end: 420, q: 1.1, gain_db: -28}, '빨대에 다가간다');
  // many
  add('f_way', p.fWay, 'tick', {freq: 330, decay: 0.12, gain_db: -24, repeat: 4, interval: 0.32}, '모양이 하나씩 바뀐다'); add('f_n', p.fN, 'whoosh', {dur: 2.2, f_start: 150, f_end: 420, q: 1.0, gain_db: -25}, '모양이 끝없이 이어진다'); add('f_which', p.fWhich, 'tick', {freq: 262, decay: 0.12, gain_db: -25, repeat: 3, interval: 0.5}, '이것일까, 저것일까');
  // scale / collider
  add('g_hair', p.gHair, 'whoosh', {dur: 1.4, f_start: 180, f_end: 380, q: 1.1, gain_db: -27}, '끈을 머리카락 굵기로 키운다'); add('g_atom', p.gAtom, 'tick', {freq: 330, decay: 0.2, gain_db: -23}, '원자'); add('g_gal', p.gGal, 'tone', {freq: 147, dur: 1.8, gain_db: -24, attack: 0.15, release: 0.9}, '우리은하');
  add('i_now', p.hNow, 'whoosh', {dur: 2.4, f_start: 200, f_end: 480, q: 1.1, gain_db: -27}, '가속기 속을 달린다'); add('i_x', p.hX - 0.2, 'tone', {freq: 165, dur: 1.6, glide_to: 440, gain_db: -25, attack: 0.08, release: 0.6}, '필요한 에너지가 치솟는다');
  // partner
  add('j_pair', p.iPair, 'tick', {freq: 294, decay: 0.16, gain_db: -23, repeat: 3, interval: 0.22}, '짝 입자의 빈자리'); add('j_none', p.iNone, 'tone', {freq: 220, dur: 1.0, glide_to: 165, gain_db: -26, attack: 0.05, release: 0.5}, '발견 0'); add('j_heavy', p.iHeavy, 'tone', {freq: 147, dur: 1.4, gain_db: -25, attack: 0.1, release: 0.7}, '무거워서 닿지 않는다');
  // test
  add('k_hit', p.jFound - 0.2, 'tick', {freq: 262, decay: 0.3, gain_db: -20}, '충돌'); add('k_lost', p.jFound + 0.2, 'tone', {freq: 440, dur: 0.9, glide_to: 262, gain_db: -26, attack: 0.03, release: 0.5}, '자취가 중간에 사라진다'); add('k_shake', p.jShake, 'tone', {freq: 175, dur: 1.2, glide_to: 131, gain_db: -25, attack: 0.05, release: 0.6}, '이론이 흔들린다');
  // close
  add('z_small', p.zSmall - 0.4, 'tone', {freq: 392, dur: 1.1, glide_to: 262, gain_db: -27, attack: 0.05, release: 0.5}, '끈이 점으로 작아진다'); add('z_many', p.zMany - 0.6, 'whoosh', {dur: 1.6, f_start: 160, f_end: 380, q: 1.0, gain_db: -27}, '후보가 가득 찬다'); add('z_wave', p.zGrav - 0.6, 'whoosh', {dur: 2.4, f_start: 140, f_end: 300, q: 1.0, gain_db: -27}, '물결이 퍼진다'); grav('z_grav', p.zGrav, -24, 2.4); add('z_hyp', p.zHyp, 'tone', {freq: 196, dur: 1.8, glide_to: 175, gain_db: -29, attack: 0.1, release: 1.0}, '아직은 가설');
  return ev;
}
