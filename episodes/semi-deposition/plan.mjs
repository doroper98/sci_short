// 105 반도체 공정 5 증착 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(얄븐 · 언씁니다 · 얄께 · 육백도쯤에서 · 남씁니다 · 얄바지기 · 이나노미터로 · 얄바도 · 천구백칠씹사년 ·
// 필란드에서 · 영 쩜 일나노미터 · 얄씁니다 · 바퀴 쑤로 · 얄꼬 · 실쩨 — 대본의 tts). 같은 낱말이 한 문장에 두 번 나오면 첫 낱말로 찾힌다.
let CACHE = null;

// ---- 자(화면 px, z = 0 평면) -------------------------------------------------------------------------------------------
// 홈 덩어리(TR): 식각으로 무늬를 새긴 웨이퍼(104 의 결과물) — 규소 위에 산화막 줄, 줄 사이 홈 셋(폭 110, 깊이 250, 바닥 = 규소).
export const TR = {xa: 110, xb: 970, top: 790, dep: 250, SIH: 110, D: 220, ops: [[265, 375], [485, 595], [705, 815]]};
// 확대한 홈 하나(ZT): 좁고 깊은 홈(폭 150, 깊이 420 — 깊이 : 폭 ≈ 3 : 1). 막 두께는 크게 과장(화면 쪽지로 밝힘).
export const ZT = {xa: 250, xb: 830, top: 640, dep: 420, SIH: 70, D: 260, ops: [[465, 615]]};
// 세 방법 견주기(fab): 작은 홈 덩어리 셋
export const SM = [0, 1, 2].map(i => ({xa: 80 + i * 330, xb: 340 + i * 330, top: 760, dep: 270, SIH: 70, D: 140, ops: [[150 + i * 330, 270 + i * 330]]}));
// 핀(gate s15): 굴곡진 면 — 규소 핀 셋(산화막 줄 대신 규소), 막은 핀을 감싼다.
export const FIN = {xa: 130, xb: 950, top: 820, dep: 200, SIH: 110, D: 300, ops: [[275, 395], [480, 600], [685, 805]]};

/** 막의 모양(px): 윗면 top, 옆벽 wall(f)(f = 0 입구 … 1 바닥), 바닥 bot, 입구 처마 ov(옆으로 더 튀어나온 폭)·ovh(처마 높이). */
export const PROF = {
  // 스퍼터링: 곧게 날아와 윗면·입구 모서리에 두껍고, 옆벽은 아래로 갈수록 얇고, 바닥도 얇다(그늘 효과, brief 출처 7).
  pvd: k => ({top: 54 * k, wall: f => 13 * k * (1 - 0.8 * f), bot: 16 * k, ov: 22 * k, ovh: 46 * k}),
  // 화학 기상 증착: 기체라 홈 안까지 들어가 더 고르지만, 입구에 먼저 쌓여 아래로 갈수록 얇다.
  cvd: k => ({top: 40 * k, wall: f => 34 * k * (1 - 0.5 * f), bot: 17 * k, ov: 0, ovh: 0}),
  // 원자층 증착: 어디나 같은 두께.
  ald: T => ({top: T, wall: () => T, bot: T, ov: 0, ovh: 0}),
};

// hook — 결과 먼저(2026-11-16 규칙): 0.06 → 1.6초 원자층 증착의 기체 두 가지가 번갈아 들어와(빨리 감기) 웨이퍼 전체가 한 바퀴마다
// 고르게 한 겹씩 덮이며 색이 바뀐다(16 바퀴). 1.6 → 2.2초 머리카락과 막의 두께 자가 켜진다. s01 끝에 처음 웨이퍼로 되감는다.
export const HOOK = {coat: [0.06, 1.6], cycles: 16, ruler: 1.6};

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook
    h1: S('s01').start, h1Hair: w('s01', '머리카락보다'), h1Many: w('s01', '수만'), h1Film: w('s01', '막이'), h1End: S('s01').end,
    h2: S('s02').start, h2Even: w('s02', '고르게'), h2End: S('s02').end,
    // name
    n3: S('s03').start, n3Etch: w('s03', '식각으로'), n3Wafer: w('s03', '웨이퍼'), n3Next: w('s03', '다음'), n3Put: w('s03', '얹어야'), n3End: S('s03').end,
    n4: S('s04').start, n4Steam: w('s04', '증기의'), n4Stick: w('s04', '착은'), n4Gas: w('s04', '기체로'), n4Land: w('s04', '붙어'), n4End: S('s04').end,
    n5: S('s05').start, n5Ox: w('s05', '산화는'), n5Change: w('s05', '바꾸지만'), n5Dep: w('s05', '증착은'), n5Metal: w('s05', '금속이든'), n5Ins: w('s05', '절연막이든'), n5Put: w('s05', '언씁니다'), n5End: S('s05').end,
    // sputter
    p6: S('s06').start, p6Hit: w('s06', '때려'), p6Pop: w('s06', '튕겨'), p6Name: w('s06', '스퍼터링입니다'), p6End: S('s06').end,
    p7: S('s07').start, p7Vac: w('s07', '진공'), p7Ar: w('s07', '아르곤'), p7V: w('s07', '전압을'), p7Ion: w('s07', '이온이'), p7Target: w('s07', '타깃을'), p7Hit: w('s07', '때립니다'), p7End: S('s07').end,
    p8: S('s08').start, p8Pop: w('s08', '튕겨'), p8Straight: w('s08', '곧게'), p8Stack: w('s08', '쌓입니다'), p8End: S('s08').end,
    p9: S('s09').start, p9Chem: w('s09', '화학'), p9Name: w('s09', '물리'), p9End: S('s09').end,
    p10: S('s10').start, p10Narrow: w('s10', '좁고'), p10Mouth: w('s10', '입구에'), p10Wall: w('s10', '옆벽과'), p10Bot: w('s10', '바닥은'), p10End: S('s10').end,
    // cvd
    c11: S('s11').start, c11Gas: w('s11', '기체를'), c11Hot: w('s11', '뜨거운'), c11React: w('s11', '반응시켜'), c11Left: w('s11', '남깁니다'), c11End: S('s11').end,
    c12: S('s12').start, c12Si: w('s12', '규소와'), c12Silane: w('s12', '실레인'), c12Temp: w('s12', '육백도쯤에서'), c12Split: w('s12', '쪼개져'), c12Only: w('s12', '규소만'), c12End: S('s12').end,
    c13: S('s13').start, c13In: w('s13', '안까지'), c13Even: w('s13', '고르게'), c13Mouth: w('s13', '입구에'), c13Bot: w('s13', '바닥이'), c13End: S('s13').end,
    // gate
    g14: S('s14').start, g14Gate: w('s14', '게이트'), g14Hf: w('s14', '하프늄이'), g14Nm: w('s14', '이나노미터로'), g14Ins: w('s14', '절연막이'), g14End: S('s14').end,
    g15: S('s15').start, g15One: w('s15', '한'), g15E: w('s15', '전자가'), g15Curve: w('s15', '굴곡진'), g15Same: w('s15', '같아야'), g15End: S('s15').end,
    g16: S('s16').start, g16Ald: w('s16', '원자층'), g16Year: w('s16', '천구백칠씹사년'), g16Screen: w('s16', '화면을'), g16End: S('s16').end,
    // ald
    a17: S('s17').start, a17Hf: w('s17', '하프늄이'), a17Mol: w('s17', '분자가'), a17Site: w('s17', '빈자리에만'), a17Full: w('s17', '자리가'), a17No: w('s17', '더는'), a17End: S('s17').end,
    a18: S('s18').start, a18Purge: w('s18', '빼고'), a18Water: w('s18', '수증기를'), a18Ox: w('s18', '산화막으로'), a18New: w('s18', '새'), a18End: S('s18').end,
    a19: S('s19').start, a19Self: w('s19', '스스로'), a19Mouth: w('s19', '입구에도'), a19Bot: w('s19', '바닥까지'), a19Same: w('s19', '같은'), a19End: S('s19').end,
    // count
    k20: S('s20').start, k20Cycle: w('s20', '바퀴에'), k20Num: w('s20', '영'), k20Name: w('s20', '이름과'), k20Atom: w('s20', '원자'), k20End: S('s20').end,
    k21: S('s21').start, k21Tens: w('s21', '수십'), k21Nm: w('s21', '이나노미터를'), k21By: w('s21', '두께는'), k21End: S('s21').end,
    // fab
    f22: S('s22').start, f22Slow: w('s22', '느려서'), f22Thick: w('s22', '두꺼운'), f22End: S('s22').end,
    r23: S('s23').start, r23Dep: w('s23', '증착'), r23Photo: w('s23', '포토'), r23Etch: w('s23', '식각'), r23Imp: w('s23', '이온'), r23Again: w('s23', '되풀이하며'), r23Layer: w('s23', '층마다'), r23End: S('s23').end,
    // close
    z24: S('s24').start, z24Self: w('s24', '스스로'), z24Same: w('s24', '같은'), z24Put: w('s24', '쌓습니다'), end: tl.duration,
  };
  const sc = id => tl.scenes.find(x => x.id === id);
  for (const id of ['hook', 'name', 'sputter', 'cvd', 'gate', 'ald', 'count', 'fab', 'close']) p['sc_' + id] = sc(id);

  // hook: 되감기(s01 끝 → s02 첫머리), 포스터 접힘(s02 끝)
  p.rewind = [p.h1End - 0.1, p.h1End + 0.7];
  p.morph = [p.h2End - 0.3, p.h2End + 0.6];
  // name: 다음 층(점선) → 얹힘, 증기 → 붙음(s04), 산화 ↔ 증착(s05)
  p.putFilm = [p.n3Put - 0.1, p.n3End + 0.2];
  p.vapor = [p.n4Gas - 0.2, p.n4End + 0.3];
  p.oxGrow = [p.n5Ox, p.n5Change + 0.6];
  p.metal = [p.n5Metal - 0.1, p.n5Metal + 0.6];
  p.ins = [p.n5Ins - 0.1, p.n5Ins + 0.6];
  // sputter: 아르곤이 들어옴 → 전압 → 플라스마 · 이온이 타깃을 때림 → 원자가 곧게 날아 웨이퍼에 쌓임
  p.arIn = [p.p7Ar - 0.2, p.p7Ar + 0.8];
  p.plasmaOn = [p.p7V + 0.2, p.p7V + 0.7];
  p.sputOn = p.p7Ion - 0.1;                   // 이온 · 원자 흐름 시작
  p.sputFilm = [p.p8Stack - 1.2, p.p10Narrow - 0.4];   // 웨이퍼 윗면의 막 0 → 1
  p.zoomPvd = [p.p10Narrow - 0.4, p.p10Narrow + 0.3];
  p.pvdGrow = [p.p10Narrow, p.p10End + 0.4];
  // cvd
  p.heatOn = [p.c11Hot - 0.2, p.c11Hot + 0.5];
  p.cvdFilm = [p.c11React, p.c13 - 0.4];
  p.splitHi = [p.c12Split - 0.3, p.c12Only + 0.8];   // 큰 분자 하나가 쪼개지는 것을 크게
  p.zoomCvd = [p.c13 - 0.4, p.c13 + 0.3];
  p.cvdGrow = [p.c13In - 0.2, p.c13End + 0.4];
  // gate
  p.leak = [p.g15E - 0.2, p.g15Same];          // 얇은 곳으로 전자가 샘
  p.finSwap = [p.g15 - 0.3, p.g15 + 0.3];
  p.fix = [p.g15Same - 0.2, p.g15Same + 0.5];
  p.screen = [p.g16 - 0.3, p.g16 + 0.3];
  // ald: 원료(하프늄) → 빼기 → 수증기 → 빼기. 자리마다 붙는 시각과 바뀌는 시각은 scenes 와 소리가 같은 식(siteTimes)을 쓴다.
  p.preIn = [p.a17Hf - 0.2, p.a17Full + 0.5];
  p.purge1 = [p.a18 - 0.2, p.a18Water - 0.05];   // '빼고' 와 '수증기를' 이 붙어 있어 빼기는 문장 첫머리부터
  p.waterIn = [p.a18Water - 0.2, p.a18Ox + 0.9];
  p.purge2 = [p.a18End - 0.3, p.a18End + 0.6];
  p.cyc2 = [p.a19Self - 0.1, p.a19End + 0.2];   // s19: 같은 바퀴를 빨리 몇 번 더(두께가 어디나 같이 자람)
  // count: 바퀴 수 계기 — s20 은 한 바퀴를 네 단계로 짚고, s21 '수십' 부터 20 바퀴까지 빨리
  p.oneCycle = [p.k20Cycle - 0.2, p.k20Num - 0.2];
  p.many = [p.k21Tens - 0.1, p.k21By - 0.2];
  // fab: 되풀이(증착 → 포토 → 식각 → 이온 주입) — 104 의 틀
  {
    const st = [p.r23Dep, p.r23Photo, p.r23Etch, p.r23Imp], cyc = [];
    st.forEach((t, i) => cyc.push({t, k: i, c: 0}));
    const a = p.r23Again, b = Math.max(a + 2.0, p.r23End - 0.2), per = (b - a) / 8;
    for (let j = 0; j < 8; j++) cyc.push({t: a + j * per, k: j % 4, c: 1 + Math.floor(j / 4)});
    p.cycle = cyc;
  }
  // close: 원자층 증착 바퀴가 몇 번 돌며 홈이 고르게 덮임
  p.closeCoat = [p.z24 - 0.2, p.z24Put + 0.6];
  CACHE = {tl, p};
  return p;
}

// ---- 막의 자리(장면과 소리가 함께) --------------------------------------------------------------------------------------
/** 겉면의 자리: 홈 덩어리 G 의 앞면 단면을 따라 간격 sp 로 [x, y, 바깥 방향 nx, ny, 깊이 f(0 윗면 … 1 바닥)]. 홈이 여럿이면 차례로. */
export function sitesOf(G, sp = 34) {
  const out = [], {xa, xb, top, dep} = G, bot = top + dep;
  const seg = (x0, y0, x1, y1, nx, ny, fa, fb) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / sp));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, nx, ny, fa + (fb - fa) * u]); }
  };
  let x = xa + 10;
  for (const [o0, o1] of G.ops) {
    seg(x, top, o0, top, 0, -1, 0, 0);
    seg(o0, top, o0, bot, 1, 0, 0, 1);
    seg(o0, bot, o1, bot, 0, -1, 1, 1);
    seg(o1, bot, o1, top, -1, 0, 1, 0);
    x = o1;
  }
  seg(x, top, xb - 10, top, 0, -1, 0, 0);
  return out;
}
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
/** 자리 i 에 원료가 붙는 시각(구간 ab 안). 바닥 쪽은 기체가 조금 늦게 닿는다(깊이 f 만큼 늦음) — 그래도 '자리가 다 차면' 앞에 다 찬다. */
export function siteTimes(sites, ab, i) {
  const [a, b] = ab, span = (b - a) * 0.72, f = sites[i][4];
  return a + 0.25 + span * (0.55 * f + 0.45 * rnd(i + 7));
}

/** 소리 사건(설명용 합성음 — 녹음 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // hook — 결과 먼저: 바퀴마다 원료 · 수증기의 짧은 흐름, 덮일 때 작은 틱
  const per = (HOOK.coat[1] - HOOK.coat[0]) / HOOK.cycles;
  add('h_gas', HOOK.coat[0], 'noise', {dur: HOOK.coat[1] - HOOK.coat[0], low: 260, high: 620, attack: 0.05, release: 0.2, gain_db: -34}, '훅 — 원료와 수증기가 번갈아 들어옴(빨리 감기)');
  for (let i = 0; i < HOOK.cycles; i += 2) add(`h_layer${i / 2 + 1}`, HOOK.coat[0] + (i + 1) * per, 'tick', {freq: 262 + (i % 4) * 16, decay: 0.05, gain_db: -31}, `훅 — 웨이퍼 전체가 한 겹 더 덮임(${i + 1}·${i + 2} 바퀴)`);
  add('h_ruler', HOOK.ruler, 'tone', {freq: 196, dur: 0.6, glide_to: 262, gain_db: -31}, '훅 — 머리카락 ↔ 막 두께 자');
  add('h_many', p.h1Many, 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '수만 배');
  add('h_rewind', p.rewind[0], 'whoosh', {dur: 0.8, f_start: 500, f_end: 180, q: 1.3, gain_db: -31}, '되감기 — 막이 없는 처음 웨이퍼로');
  add('h_even', p.h2Even, 'tick', {freq: 262, decay: 0.1, gain_db: -28}, '고르게');
  // name
  add('n_zoom', p.n3 - 0.2, 'whoosh', {dur: 0.6, f_start: 220, f_end: 420, q: 1.2, gain_db: -32}, '웨이퍼 확대 — 식각으로 무늬를 새긴 홈');
  add('n_next', p.n3Next, 'tick', {freq: 294, decay: 0.08, gain_db: -28}, '다음 층(점선)');
  add('n_put', p.putFilm[0], 'tone', {freq: 165, dur: 0.7, glide_to: 220, gain_db: -32}, '막이 얹힘');
  add('n_steam', p.n4Steam, 'tick', {freq: 247, decay: 0.08, gain_db: -28}, '글자 — 蒸(증기)');
  add('n_stick', p.n4Stick, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '글자 — 着(붙음)');
  add('n_vapor', p.vapor[0], 'noise', {dur: p.vapor[1] - p.vapor[0], low: 250, high: 600, attack: 0.15, release: 0.3, gain_db: -35}, '기체로 날아온 원자가 붙음');
  add('n_ox', p.oxGrow[0], 'tone', {freq: 147, dur: p.oxGrow[1] - p.oxGrow[0], glide_to: 123, attack: 0.2, release: 0.3, gain_db: -33}, '산화 — 규소가 산화막으로 바뀜(경계가 내려감)');
  add('n_metal', p.metal[0], 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '증착 — 금속 막이 얹힘');
  add('n_ins', p.ins[0], 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '증착 — 절연막이 얹힘');
  // sputter
  add('p_vac', p.p7Vac, 'whoosh', {dur: 0.9, f_start: 420, f_end: 150, q: 1.1, gain_db: -32}, '진공 통');
  add('p_ar', p.arIn[0], 'noise', {dur: p.arIn[1] - p.arIn[0], low: 300, high: 650, attack: 0.1, release: 0.2, gain_db: -34}, '아르곤 기체가 들어옴');
  add('p_v', p.p7V, 'tone', {freq: 110, dur: Math.max(1.0, p.zoomPvd[0] - p.p7V), attack: 0.2, release: 0.5, gain_db: -36}, '전압이 걸림(켜져 있는 동안)');
  add('p_glow', p.plasmaOn[0], 'swell', {freqs: [131, 196], dur: 1.2, attack: 0.25, gain_db: -32}, '아르곤 플라스마가 켜짐');
  // 이온이 타깃에 닿는 순간들 — 장면의 sputterTrack 과 같은 식(SPUT)
  for (const [i, t] of sputHits(p).entries()) add(`p_hit${i + 1}`, t, 'tick', {freq: 349, decay: 0.04, gain_db: -32}, `이온이 타깃을 때림 ${i + 1}`);
  add('p_name', p.p9Name, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '이름표 — 물리 기상 증착');
  add('p_zoom', p.zoomPvd[0], 'whoosh', {dur: 0.6, f_start: 220, f_end: 420, q: 1.2, gain_db: -32}, '좁고 깊은 홈 확대');
  add('p_grow', p.pvdGrow[0], 'tone', {freq: 165, dur: p.pvdGrow[1] - p.pvdGrow[0], glide_to: 147, attack: 0.3, release: 0.4, gain_db: -35}, '스퍼터링 막이 홈에 쌓임');
  add('p_mouth', p.p10Mouth, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '입구 — 두껍게');
  add('p_wall', p.p10Wall, 'tick', {freq: 220, decay: 0.08, gain_db: -28}, '옆벽 — 얇게');
  add('p_bot', p.p10Bot, 'tick', {freq: 196, decay: 0.08, gain_db: -28}, '바닥 — 얇게');
  // cvd
  add('c_gas', p.c11Gas, 'noise', {dur: Math.max(0.8, p.c11Hot - p.c11Gas + 0.6), low: 280, high: 640, attack: 0.15, release: 0.3, gain_db: -35}, '원료 기체가 흘러 들어옴');
  add('c_heat', p.heatOn[0], 'swell', {freqs: [110, 165], dur: 1.2, attack: 0.3, gain_db: -33}, '가열판이 달궈짐');
  add('c_temp', p.c12Temp, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '약 600 °C');
  add('c_split', p.c12Split, 'tone', {freq: 262, dur: 0.5, glide_to: 392, gain_db: -30}, '실레인이 쪼개져 수소가 떠남');
  add('c_si', p.c12Only, 'tick', {freq: 196, decay: 0.1, gain_db: -27}, '규소만 막으로 남음');
  add('c_zoom', p.zoomCvd[0], 'whoosh', {dur: 0.6, f_start: 220, f_end: 420, q: 1.2, gain_db: -32}, '좁고 깊은 홈 확대');
  add('c_grow', p.cvdGrow[0], 'tone', {freq: 165, dur: p.cvdGrow[1] - p.cvdGrow[0], glide_to: 147, attack: 0.3, release: 0.4, gain_db: -35}, '화학 기상 증착 막이 홈에 쌓임');
  add('c_mouth', p.c13Mouth, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '입구에 먼저');
  add('c_bot', p.c13Bot, 'tick', {freq: 196, decay: 0.08, gain_db: -28}, '바닥이 얇음');
  // gate
  add('g_gate', p.g14Gate, 'tick', {freq: 262, decay: 0.08, gain_db: -28}, '게이트');
  add('g_hf', p.g14Hf, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '하프늄이 든 산화막');
  add('g_nm', p.g14Nm, 'tick', {freq: 392, decay: 0.08, gain_db: -28}, '자 — 약 2 nm');
  add('g_swap', p.finSwap[0], 'whoosh', {dur: 0.6, f_start: 420, f_end: 220, q: 1.2, gain_db: -32}, '굴곡진 면(핀)');
  add('g_leak', p.leak[0], 'noise', {dur: p.leak[1] - p.leak[0], low: 400, high: 690, attack: 0.1, release: 0.15, gain_db: -36}, '얇은 곳으로 전자가 샘');
  add('g_fix', p.fix[0], 'tone', {freq: 220, dur: 0.7, glide_to: 294, gain_db: -31}, '두께가 같아져 새지 않음');
  add('g_year', p.g16Year, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '연표 1974 · 핀란드');
  add('g_screen', p.g16Screen, 'swell', {freqs: [165, 247], dur: 1.0, attack: 0.2, gain_db: -33}, '얇은 발광 화면이 켜짐');
  // ald
  add('a_pre', p.preIn[0], 'noise', {dur: p.preIn[1] - p.preIn[0], low: 260, high: 560, attack: 0.15, release: 0.3, gain_db: -36}, '하프늄 원료 기체가 들어옴');
  add('a_full', p.a17Full + 0.4, 'tone', {freq: 262, dur: 0.6, glide_to: 262, gain_db: -31}, '자리가 다 참 — 더 붙지 않음');
  add('a_purge1', p.purge1[0], 'whoosh', {dur: p.purge1[1] - p.purge1[0], f_start: 380, f_end: 160, q: 1.1, gain_db: -32}, '남은 원료를 빼냄');
  add('a_water', p.waterIn[0], 'noise', {dur: p.waterIn[1] - p.waterIn[0], low: 200, high: 480, attack: 0.15, release: 0.3, gain_db: -36}, '수증기가 들어옴');
  add('a_new', p.a18New, 'tick', {freq: 349, decay: 0.08, gain_db: -28}, '새 빈자리');
  add('a_purge2', p.purge2[0], 'whoosh', {dur: p.purge2[1] - p.purge2[0], f_start: 380, f_end: 160, q: 1.1, gain_db: -32}, '남은 수증기를 빼냄');
  add('a_mouth', p.a19Mouth, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '입구에도 더 쌓이지 않음');
  add('a_same', p.a19Same, 'tone', {freq: 220, dur: 0.8, glide_to: 294, gain_db: -31}, '윗면 · 옆벽 · 바닥이 같은 두께');
  // count
  ['원료', '빼기', '수증기', '빼기'].forEach((s, i) => add(`k_step${i + 1}`, p.oneCycle[0] + (p.oneCycle[1] - p.oneCycle[0]) * i / 4, 'tick', {freq: [196, 247, 262, 247][i], decay: 0.06, gain_db: -29}, `한 바퀴 — ${s}`));
  add('k_atom', p.k20Atom, 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '원자 한 층과 견줌');
  add('k_many', p.many[0], 'noise', {dur: p.many[1] - p.many[0], low: 260, high: 560, attack: 0.1, release: 0.2, gain_db: -37}, '바퀴가 빨리 돎(수십 바퀴)');
  add('k_nm', p.k21Nm, 'tick', {freq: 392, decay: 0.1, gain_db: -27}, '약 2 nm');
  // fab
  add('f_slow', p.f22Slow, 'tick', {freq: 262, decay: 0.08, gain_db: -28}, '원자층 증착 — 느림, 얇고 고르게');
  add('f_thick', p.f22Thick, 'tick', {freq: 196, decay: 0.08, gain_db: -28}, '두꺼운 막 — 앞의 두 방법');
  const names = ['증착', '포토', '식각', '이온 주입'];
  p.cycle.forEach((c, i) => add(`r_step${i + 1}`, c.t, 'tick', {freq: [196, 262, 330, 392][c.k], decay: 0.06, gain_db: c.c ? -31 : -28}, `되풀이 ${c.c + 1} 바퀴 — ${names[c.k]}`));
  // close
  add('z_end', p.z24 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}

// ---- 스퍼터링의 이온 · 원자(장면과 소리가 같은 식) ------------------------------------------------------------------------
// 이온 i 는 주기 PER 마다(번호마다 다른 늦음) 플라스마에서 타깃까지 올라가 RISE 초 뒤 닿고, 그 순간 같은 번호의 원자가 타깃에서
// 튕겨 나와 FLY 초 동안 곧게 날아 웨이퍼에 닿는다. 흐름은 sputOn 부터 zoomPvd 끝까지.
export const SPUT = {n: 14, per: 1.1, rise: 0.32, fly: 0.62};
export function sputHits(p) {
  const out = [], t0 = p.sputOn, t1 = p.zoomPvd[0];
  for (let i = 0; i < SPUT.n; i++) {
    const off = rnd(i + 301) * SPUT.per;
    for (let s = t0 + off; s + SPUT.rise < t1; s += SPUT.per) out.push(+(s + SPUT.rise).toFixed(3));
  }
  out.sort((a, b) => a - b);
  // 소리는 너무 빽빽하지 않게: 0.28초보다 가까운 닿음은 하나로
  const thin = []; for (const t of out) if (!thin.length || t - thin[thin.length - 1] >= 0.28) thin.push(t);
  return thin;
}
