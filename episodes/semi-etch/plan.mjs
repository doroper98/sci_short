// 104 반도체 공정 4 식각 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(천오백년대 · 불싼 · 남길 썬 · 남길 쑤 · 천구백칠씹년대 · 이방썽이라 · 삼차원 · 오십배 · 실쩨 — 대본의 tts).
// 같은 낱말이 한 문장에 두 번 나오면 첫 낱말로 찾힌다(tl.wordStart).
let CACHE = null;

// 단면 덩어리의 자(화면 px, z = 0 평면) — hook·wet·sheath·finish·close 가 같은 자를 쓴다.
// 감광액(호박색) 두께 RH, 산화막(청) 두께 OXH, 규소(회색). 틈(opening)은 감광액이 없는 곳 = 깎일 곳.
export const BLK = {xa: 100, xb: 980, top: 850, RH: 34, OXH: 84, SIH: 160, D: 300};
BLK.ox = BLK.top + BLK.RH; BLK.si = BLK.ox + BLK.OXH;
// 습식 장면의 덩어리(wet): 단면(앞면)이 잘 보이게 크게.
export const WG = {xa: 60, xb: 1020, top: 800, RH: 40, OXH: 120, SIH: 140, D: 240};
WG.ox = WG.top + WG.RH; WG.si = WG.ox + WG.OXH;
// 확대한 덩어리(sheath · finish): 같은 층 순서, 홈 둘(폭 120, 막 두께 160) — 이온 · 보호막 · 곧은 벽이 보이게 크게.
export const BIG = {xa: 90, xb: 990, top: 720, RH: 50, OXH: 160, SIH: 150, D: 260};
BIG.ox = BIG.top + BIG.RH; BIG.si = BIG.ox + BIG.OXH;
/** 줄무늬: 왼쪽 끝 xa 부터 선 폭 lw, 틈 폭 gw 를 번갈아 → {lines, openings}. 처음과 끝은 선. */
export function stripes(lw, gw, xa = BLK.xa, xb = BLK.xb) {
  const n = Math.max(1, Math.floor((xb - xa + gw) / (lw + gw))), used = n * lw + (n - 1) * gw, x0 = xa + (xb - xa - used) / 2;
  const lines = [], openings = [];
  for (let i = 0; i < n; i++) { const a = x0 + i * (lw + gw); lines.push([a, a + lw]); if (i < n - 1) openings.push([a + lw, a + lw + gw]); }
  // 덩어리 양 끝(선 바깥)은 감광액이 덮지 않는 테두리가 아니라 선의 연장으로 본다
  lines[0][0] = xa; lines[n - 1][1] = xb;
  return {lines, openings};
}
export const PAT = {
  dry: stripes(110, 70),      // hook·sheath·finish·close: 선 110, 틈 70
  // wet s07~s08(WG): 가운데 선 300, 틈 90 둘 — 깊이 d 만큼 양쪽에서 줄어도 남음(300 → 300 − 2 × 120 = 60)
  wide: {lines: [[60, 300], [390, 690], [780, 1020]], openings: [[300, 390], [690, 780]]},
  thin: null,                 // wet s09(WG): 선 폭 = 막 두께(120) — 습식으로는 선이 남지 않음(아래에서 채움)
  big: stripes(150, 120, BIG.xa, BIG.xb),   // sheath · finish: 선 150, 틈 120(홈 둘)
};
// 습식 s09: 선 가운데의 산화막이 사라지는 깊이 — 가장 가까운 틈 가장자리까지 반폭 a, 막 두께 h: √(d² − a²) ≥ h  ⇒  d ≥ √(h² + a²)
PAT.thin = stripes(WG.OXH, 90, WG.xa, WG.xb);
export const THIN_GONE_D = Math.hypot(WG.OXH, WG.OXH / 2);

// hook — 결과 먼저(플라스마 식각 + 감광액 제거를 빨리 감기): 0 → 0.3초 플라스마가 켜지고, 0.12 → 1.3초 이온이 틈으로 내려와
// 산화막이 곧은 벽으로 파여 규소에 닿고, 1.3 → 1.95초 산소 플라스마로 바뀌어 감광액이 타 없어져 산화막 줄무늬만 남는다.
// 2.4 → 2.9초 플라스마가 꺼지고 결과가 머문 뒤, s01 끝에 처음 상태로 되감는다.
export const HOOK = {glow: [0.0, 0.3], etch: [0.12, 1.3], strip: [1.3, 1.95], off: [2.4, 2.9]};

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook
    h1Side: w('s01', '옆은'), h1Down: w('s01', '아래로만'), morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    h2: S('s02').start, h2Resist: w('s02', '감광액의'), h2Gap: w('s02', '틈으로'), h2Ox: w('s02', '산화막이'), h2End: S('s02').end,
    // origin
    o3: S('s03').start, o3Eat: w('s03', '좀먹듯'), o3Carve: w('s03', '새긴다는'), o3Chem: w('s03', '약품으로'), o3Metal: w('s03', '금속이나'), o3End: S('s03').end,
    o4: S('s04').start, o4Plate: w('s04', '쇠판에'), o4Wax: w('s04', '밀랍을'), o4Needle: w('s04', '바늘로'), o4Draw: w('s04', '그림을'), o4End: S('s04').end,
    o5: S('s05').start, o5Acid: w('s05', '산성'), o5Dip: w('s05', '담그면'), o5Keep: w('s05', '남고'), o5Bare: w('s05', '드러난'), o5Melt: w('s05', '녹아'), o5Dug: w('s05', '파였습니다'), o5End: S('s05').end,
    o6: S('s06').start, o6Same: w('s06', '같아서'), o6Resist: w('s06', '감광액이'), o6Keep: w('s06', '남기고'), o6Film: w('s06', '막만'), o6Cut: w('s06', '깎아'), o6End: S('s06').end,
    // wet
    w7: S('s07').start, w7Hf: w('s07', '불싼'), w7Dip: w('s07', '담그는'), w7Every: w('s07', '사방으로'), w7Down: w('s07', '아래로'), w7Side: w('s07', '옆으로도'), w7End: S('s07').end,
    w8: S('s08').start, w8Round: w('s08', '둥근'), w8Under: w('s08', '밑으로'), w8Line: w('s08', '남길'), w8Both: w('s08', '양쪽에서'), w8Depth: w('s08', '깊이만큼씩'), w8End: S('s08').end,
    w9: S('s09').start, w9Small: w('s09', '작아져'), w9Thin: w('s09', '가늘어지자'), w9Side: w('s09', '옆으로도'), w9None: w('s09', '없게'), w9End: S('s09').end,
    w10: S('s10').start, w10Keep: w('s10', '지키려면'), w10Top: w('s10', '위에서'), w10One: w('s10', '한'), w10End: S('s10').end,
    // plasma
    p11: S('s11').start, p11Year: w('s11', '천구백'), p11Gas: w('s11', '기체를'), p11Dry: w('s11', '건식'), p11End: S('s11').end,
    p12: S('s12').start, p12Vac: w('s12', '진공'), p12F: w('s12', '플루오린이'), p12In: w('s12', '넣고'), p12Rf: w('s12', '고주파'), p12Split: w('s12', '쪼개져'), p12Glow: w('s12', '빛나는'), p12End: S('s12').end,
    p13: S('s13').start, p13E: w('s13', '전자와'), p13Ion: w('s13', '양전하를'), p13N: w('s13', '중성'), p13End: S('s13').end,
    // sheath
    s14: S('s14').start, s14Elec: w('s14', '전극은'), s14Fast: w('s14', '빠른'), s14Neg: w('s14', '음전하를'), s14Ion: w('s14', '이온은'), s14Vert: w('s14', '수직으로'), s14End: S('s14').end,
    s15: S('s15').start, s15Hit: w('s15', '때리는'), s15React: w('s15', '반응하지만'), s15Wall: w('s15', '옆벽은'), s15End: S('s15').end,
    s16: S('s16').start, s16Film: w('s16', '보호막이'), s16Guard: w('s16', '지키고'), s16Floor: w('s16', '바닥의'), s16Clear: w('s16', '걷어'), s16End: S('s16').end,
    s17: S('s17').start, s17Dir: w('s17', '방향에'), s17Name: w('s17', '이방썽이라'), s17Straight: w('s17', '곧게'), s17End: S('s17').end,
    // finish
    f18: S('s18').start, f18Ox: w('s18', '산화막은'), f18Res: w('s18', '감광액과'), f18Si: w('s18', '규소는'), f18Slow: w('s18', '느리게'), f18End: S('s18').end,
    f19: S('s19').start, f19Through: w('s19', '뚫리면'), f19Color: w('s19', '색이'), f19Weak: w('s19', '약해지고'), f19Stop: w('s19', '끝냅니다'), f19End: S('s19').end,
    f20: S('s20').start, f20O: w('s20', '산소'), f20Burn: w('s20', '태워'), f20Left: w('s20', '무늬만'), f20End: S('s20').end,
    // scale
    d21: S('s21').start, d21Mem: w('s21', '삼차원'), d21Width: w('s21', '폭보다'), d21Fifty: w('s21', '오십배'), d21Hole: w('s21', '구멍을'), d21Drill: w('s21', '뚫어'), d21End: S('s21').end,
    r22: S('s22').start, r22Dep: w('s22', '증착'), r22Photo: w('s22', '포토'), r22Etch: w('s22', '식각'), r22Imp: w('s22', '이온'), r22Again: w('s22', '되풀이하며'), r22Layer: w('s22', '층마다'), r22End: S('s22').end,
    // close
    z23: S('s23').start, z23Ion: w('s23', '이온을'), z23Down: w('s23', '아래로만'), z23Keep: w('s23', '남기고'), z23Move: w('s23', '옮깁니다'), end: tl.duration,
  };
  const sc = id => tl.scenes.find(x => x.id === id);
  for (const id of ['hook', 'origin', 'wet', 'plasma', 'sheath', 'finish', 'scale', 'close']) p['sc_' + id] = sc(id);

  // origin: 바늘이 밀랍을 긁는 줄 넷(바늘로 → 그림을 그렸습니다 끝), 줄마다 앞에서 뒤로 긁는 시간 [a, b]
  {
    const a = p.o4Needle - 0.1, b = p.o4End + 0.2, n = 4, gap = 0.12, dur = (b - a - gap * (n - 1)) / n;
    p.scratch = Array.from({length: n}, (_, i) => [a + i * (dur + gap), a + i * (dur + gap) + dur]);
  }
  // origin: 산이 차오름(담그면) → 긁힌 줄 아래 쇠가 사방으로 녹아 홈이 됨(드러난 → 파였습니다 끝)
  p.acidIn = [p.o5Dip - 0.2, p.o5Dip + 0.6];
  p.bite = [p.o5Bare, p.o5End + 0.3];
  p.acidOut = [p.o5End + 0.2, p.o6 + 0.5];
  p.morphOx = [p.o6Same - 0.2, p.o6Resist + 0.2];          // 쇠판·밀랍 → 산화막·감광액(같은 구조)
  // wet: 용액이 차오름(담그는) → 사방으로 깊이 d 가 자람(사방으로 → s08 '깊이만큼씩' 뒤) — d = 0 → OXH × 1.0 (막 두께에서 바닥에 닿고, 옆으로는 계속)
  p.wetIn = [p.w7Dip - 0.2, p.w7Dip + 0.5];
  p.wetEtch = [p.w7Every, p.w8Depth + 0.6];
  p.wetDmax = WG.OXH * 1.0;
  // wet s09: 선 폭 = 막 두께인 무늬로 바꿔(작아져) 같은 식각 — d 0 → 1.25 × OXH. 선 가운데 막이 사라지는 순간에 감광액이 떨어짐.
  p.thinSwap = [p.w9Small - 0.3, p.w9Small + 0.3];
  p.thinEtch = [p.w9Thin, p.w9None + 0.2];
  p.thinDmax = WG.OXH * 1.25;
  p.thinGone = p.thinEtch[0] + (p.thinEtch[1] - p.thinEtch[0]) * (THIN_GONE_D / p.thinDmax);   // d 는 시간에 정비례(아래 wetD)
  // plasma
  p.gasIn = [p.p12F - 0.2, p.p12Rf];
  p.rfOn = p.p12Rf + 0.25;
  p.glowOn = [p.p12Split, p.p12Glow + 0.4];
  // sheath: 전자가 먼저 쌓임(빠른 → 음전하를), 이온 가속(수직으로 →), 이방성 깊이 d: 0 → OXH × 0.82 (s14 '수직으로' → s17 '곧게')
  p.negBuild = [p.s14Fast, p.s14Neg + 0.5];
  p.ionOn = p.s14Ion - 0.1;
  p.dryEtch = [p.s14Vert, p.s17Straight + 0.3];
  p.dryDmax = 0.82;   // 막 두께에 대한 비
  p.passiv = [p.s16Film - 0.2, p.s16Guard + 0.4];
  // 따라가는 이온 하나(번호 TRACK, 가운데 틈): 떨어지는 시간 FALL, 바닥에 닿는 순간들 — 화면과 소리(s_hit)가 함께 쓴다.
  p.trackFall = 0.55;
  {
    const t0 = p.s15Hit - 0.15, t1 = p.s16End, per = 1.25, hits = [];
    for (let t = t0; t <= t1; t += per) hits.push(+t.toFixed(3));
    p.trackHits = hits;
  }
  // finish: 남은 깊이 0.82 → 1.0 × OXH(뚫리면), 끝점(빛 세기 떨어짐), 플라스마 꺼짐(끝냅니다), 산소 플라스마 → 감광액 사라짐
  p.finEtch = [p.f18, p.f19Through];
  p.endDrop = [p.f19Through, p.f19Weak + 0.3];
  p.plasmaOff = [p.f19Stop, p.f19Stop + 0.5];
  p.oxyOn = [p.f20O - 0.2, p.f20O + 0.3];
  p.ash = [p.f20Burn - 0.1, p.f20Left];
  p.oxyOff = [p.f20Left + 0.2, p.f20End + 0.4];
  // scale: 깊은 구멍 여섯 개가 '구멍을' 부터 '만듭니다' 끝까지 함께 내려감(깊이:폭 = 56:1, 50배 넘게)
  p.deep = [p.d21Hole - 0.3, p.d21End + 0.3];
  // scale s22: 네 단계(증착 → 포토 → 식각 → 이온 주입)를 낱말 시각에, 그 뒤 '되풀이하며' 부터 두 바퀴 빨리.
  {
    const st = [p.r22Dep, p.r22Photo, p.r22Etch, p.r22Imp], cyc = [];
    st.forEach((t, i) => cyc.push({t, k: i, c: 0}));
    const a = p.r22Again, b = Math.max(a + 2.0, p.r22End - 0.2), per = (b - a) / 8;
    for (let j = 0; j < 8; j++) cyc.push({t: a + j * per, k: j % 4, c: 1 + Math.floor(j / 4)});
    p.cycle = cyc;
  }
  CACHE = {tl, p};
  return p;
}
/** 습식 깊이(px): 구간 [a, b] 에서 시간에 정비례해 0 → dmax(사방으로 같은 빠르기 — 등방). */
export const wetD = (t, ab, dmax) => dmax * Math.max(0, Math.min(1, (t - ab[0]) / (ab[1] - ab[0])));

/** 소리 사건(설명용 합성음 — 녹음 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // hook — 결과 먼저
  add('h_glow', HOOK.glow[0], 'swell', {freqs: [131, 196], dur: HOOK.off[1], attack: 0.05, gain_db: -31}, '훅 — 플라스마가 켜짐(빨리 감기) → 꺼짐');
  add('h_ions', HOOK.etch[0], 'noise', {dur: HOOK.etch[1] - HOOK.etch[0], low: 220, high: 640, attack: 0.05, release: 0.15, gain_db: -32}, '훅 — 이온이 틈으로 내려와 산화막을 수직으로 깎음');
  add('h_floor', HOOK.etch[1] - 0.02, 'tick', {freq: 330, decay: 0.08, gain_db: -27}, '훅 — 홈이 규소에 닿음(식각 끝)');
  add('h_strip', HOOK.strip[0], 'whoosh', {dur: HOOK.strip[1] - HOOK.strip[0] + 0.1, f_start: 220, f_end: 480, q: 1.2, gain_db: -30}, '훅 — 감광액이 타 없어짐');
  add('h_rewind', p.morph[0], 'whoosh', {dur: 0.9, f_start: 500, f_end: 180, q: 1.3, gain_db: -31}, '되감기 — 감광액 무늬가 있는 처음 웨이퍼로');
  add('h_gap', p.h2Gap, 'tick', {freq: 262, decay: 0.1, gain_db: -28}, '감광액의 틈');
  add('h_ox', p.h2Ox, 'tick', {freq: 196, decay: 0.1, gain_db: -28}, '드러난 산화막');
  // origin
  add('o_eat', p.o3Eat, 'tick', {freq: 247, decay: 0.08, gain_db: -28}, '글자 — 蝕(좀먹을 식)');
  add('o_carve', p.o3Carve, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '글자 — 刻(새길 각)');
  add('o_year', p.o4, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '연표 1500년대 초');
  add('o_wax', p.o4Wax, 'tone', {freq: 131, dur: 0.8, glide_to: 165, gain_db: -32}, '쇠판에 밀랍을 바름');
  p.scratch.forEach(([a, b], i) => add(`o_scr${i + 1}`, a, 'noise', {dur: b - a, low: 300, high: 680, attack: 0.03, release: 0.08, gain_db: -33}, `바늘이 밀랍을 긁음 — 줄 ${i + 1}`));
  add('o_acid', p.acidIn[0], 'noise', {dur: p.acidIn[1] - p.acidIn[0] + 0.3, low: 150, high: 420, attack: 0.1, release: 0.3, gain_db: -31}, '산성 용액이 차오름');
  add('o_bite', p.bite[0], 'tone', {freq: 175, dur: p.bite[1] - p.bite[0], glide_to: 131, attack: 0.2, release: 0.4, gain_db: -33}, '드러난 쇠가 녹아 홈이 됨');
  add('o_morph', p.morphOx[0], 'whoosh', {dur: p.morphOx[1] - p.morphOx[0], f_start: 200, f_end: 420, q: 1.2, gain_db: -32}, '쇠판·밀랍 → 산화막·감광액');
  add('o_cut', p.o6Cut, 'tick', {freq: 262, decay: 0.1, gain_db: -28}, '틈으로 드러난 막만 깎음');
  // wet
  add('w_in', p.wetIn[0], 'noise', {dur: p.wetIn[1] - p.wetIn[0] + 0.3, low: 150, high: 420, attack: 0.1, release: 0.3, gain_db: -31}, '불산 용액이 덮음');
  add('w_etch', p.wetEtch[0], 'tone', {freq: 147, dur: p.wetEtch[1] - p.wetEtch[0], glide_to: 110, attack: 0.3, release: 0.4, gain_db: -34}, '홈이 사방으로 자람(등방)');
  add('w_down', p.w7Down, 'tick', {freq: 220, decay: 0.08, gain_db: -28}, '자 — 아래로 d');
  add('w_side', p.w7Side, 'tick', {freq: 220, decay: 0.08, gain_db: -28}, '자 — 옆으로도 d');
  add('w_both', p.w8Both, 'tick', {freq: 294, decay: 0.08, gain_db: -28, repeat: 2, interval: 0.18}, '선이 양쪽에서 깎임');
  add('w_swap', p.thinSwap[0], 'whoosh', {dur: 0.6, f_start: 420, f_end: 220, q: 1.2, gain_db: -32}, '선 폭이 막 두께만큼인 무늬로 바꿈');
  add('w_thin', p.thinEtch[0], 'tone', {freq: 147, dur: p.thinEtch[1] - p.thinEtch[0], glide_to: 110, attack: 0.2, release: 0.3, gain_db: -34}, '같은 습식 식각');
  add('w_gone', p.thinGone, 'tone', {freq: 196, dur: 0.6, glide_to: 98, gain_db: -29}, '선 아래 산화막이 다 녹아 감광액이 떨어짐');
  add('w_top', p.w10Top, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '위에서 아래로 한 방향 화살표');
  // plasma
  add('p_year', p.p11Year, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '연표 1970년대');
  add('p_pump', p.p12Vac, 'whoosh', {dur: 0.9, f_start: 420, f_end: 150, q: 1.1, gain_db: -32}, '진공 통');
  add('p_gas', p.gasIn[0], 'noise', {dur: Math.max(0.5, p.gasIn[1] - p.gasIn[0]), low: 300, high: 650, attack: 0.1, release: 0.2, gain_db: -34}, '플루오린 기체가 들어옴');
  add('p_rf', p.rfOn, 'tone', {freq: 110, dur: Math.max(1.0, p.p13End - p.rfOn), attack: 0.2, release: 0.5, gain_db: -35}, '고주파 전기가 걸림(켜져 있는 동안)');
  add('p_glow', p.glowOn[0], 'swell', {freqs: [131, 196], dur: 1.3, attack: 0.25, gain_db: -31}, '기체가 쪼개져 플라스마가 빛남');
  add('p_e', p.p13E, 'tick', {freq: 392, decay: 0.05, gain_db: -30}, '전자');
  add('p_ion', p.p13Ion, 'tick', {freq: 262, decay: 0.08, gain_db: -28}, '이온(+)');
  add('p_n', p.p13N, 'tick', {freq: 196, decay: 0.08, gain_db: -28}, '중성 입자');
  // sheath
  add('s_neg', p.negBuild[0], 'tick', {freq: 392, decay: 0.04, gain_db: -31, repeat: 5, interval: 0.16}, '빠른 전자가 전극에 먼저 쌓임(음전하)');
  add('s_ion', p.ionOn, 'tone', {freq: 147, dur: 0.8, glide_to: 220, gain_db: -31}, '이온이 시스에서 수직으로 끌려 내려옴');
  add('s_etch', p.dryEtch[0], 'noise', {dur: p.dryEtch[1] - p.dryEtch[0], low: 220, high: 560, attack: 0.3, release: 0.5, gain_db: -37}, '이온이 내리는 동안(바닥만 깎임)');
  p.trackHits.forEach((t, i) => add(`s_hit${i + 1}`, t, 'tick', {freq: 330, decay: 0.06, gain_db: -28}, `따라가는 이온이 홈 바닥에 닿음 ${i + 1}`));
  add('s_film', p.passiv[0], 'tone', {freq: 165, dur: p.passiv[1] - p.passiv[0], glide_to: 196, attack: 0.2, release: 0.3, gain_db: -33}, '옆벽에 보호막이 쌓임');
  add('s_clear', p.s16Clear, 'tick', {freq: 294, decay: 0.06, gain_db: -29, repeat: 3, interval: 0.15}, '바닥의 보호막을 이온이 걷어 냄');
  add('s_ghost', p.s17Dir, 'tone', {freq: 220, dur: 0.8, glide_to: 165, gain_db: -32}, '습식 단면 잔상과 겹쳐 봄');
  add('s_name', p.s17Name, 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '이름표 — 이방성');
  // finish
  add('f_ox', p.f18Ox, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '막대 — 산화막 빨리');
  add('f_res', p.f18Res, 'tick', {freq: 220, decay: 0.08, gain_db: -28}, '막대 — 감광액 느리게');
  add('f_si', p.f18Si, 'tick', {freq: 196, decay: 0.08, gain_db: -28}, '막대 — 규소 느리게');
  add('f_through', p.f19Through, 'tick', {freq: 392, decay: 0.1, gain_db: -26}, '산화막이 뚫려 홈이 규소에 닿음');
  add('f_drop', p.endDrop[0], 'tone', {freq: 262, dur: p.endDrop[1] - p.endDrop[0], glide_to: 165, gain_db: -32}, '플라스마 빛의 한 가지 색이 약해짐(끝점)');
  add('f_off', p.plasmaOff[0], 'whoosh', {dur: 0.7, f_start: 400, f_end: 140, q: 1.2, gain_db: -31}, '식각 끝 — 플라스마 꺼짐');
  add('f_oxy', p.oxyOn[0], 'swell', {freqs: [165, 247], dur: 1.2, attack: 0.2, gain_db: -32}, '산소 플라스마 켜짐');
  add('f_ash', p.ash[0], 'noise', {dur: p.ash[1] - p.ash[0], low: 200, high: 520, attack: 0.15, release: 0.3, gain_db: -33}, '감광액이 타 날아감');
  add('f_left', p.f20Left, 'tone', {freq: 220, dur: 0.8, glide_to: 294, gain_db: -31}, '산화막 무늬만 남음');
  // scale
  add('d_width', p.d21Width, 'tick', {freq: 262, decay: 0.08, gain_db: -28}, '자 — 폭');
  add('d_fifty', p.d21Fifty, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '자 — 깊이 50배 넘게');
  add('d_drill', p.deep[0], 'tone', {freq: 131, dur: p.deep[1] - p.deep[0], glide_to: 98, attack: 0.3, release: 0.4, gain_db: -34}, '깊은 구멍이 곧게 내려감');
  const names = ['증착', '포토', '식각', '이온 주입'];
  p.cycle.forEach((c, i) => add(`r_step${i + 1}`, c.t, 'tick', {freq: [196, 262, 330, 392][c.k], decay: 0.06, gain_db: c.c ? -31 : -28}, `되풀이 ${c.c + 1} 바퀴 — ${names[c.k]}`));
  // close
  add('z_end', p.z23 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}
