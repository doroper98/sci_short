// 103 반도체 공정 3 포토 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(백구십삼나노미터 · 천팔백이십이년 · 천구백오십년대 · 좁을쑤록 · 짧을쑤록 · 넓을쑤록 · 얄꼬 · 실쩨 · 사분의 · 훌른 ·
// 깎을 꼿 · 삼백육십오나노미터 · 이백사십팔나노미터 · 오분의 · 십삼 쩜 오나노미터 — 대본의 tts). 같은 낱말이 두 번 나오는 문장은 뒤쪽 낱말로 찾는다.
let CACHE = null;
// hook — 결과 먼저(포토 공정 한 바퀴를 빨리 감기): 0 → 0.5초 감광액이 가운데에서 퍼지고, 0.45 → 1.35초 노광 띠가 줄을 차례로 훑어 빛 받은 줄무늬가 바래고,
// 1.3 → 1.95초 현상액이 가운데에서 퍼지며 빛 받은 자리가 녹아 칸마다 산화막 줄무늬가 드러난다.
export const HOOK = {rows: 8, coat: [0.0, 0.5], scan: [0.45, 1.35], dev: [1.3, 1.95]};
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook
    h1Lam: w('s01', '백구십삼나노미터'), h1Line: w('s01', '사십나노미터'), morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    h2: S('s02').start, h2Ox: w('s02', '산화막을'), h2None: w('s02', '하나도'), h2End: S('s02').end,
    // origin
    o3: S('s03').start, o3Photo: w('s03', '빛으로'), o3Stone: w('s03', '돌에'), o3Write: w('s03', '쓴다는'), o3Print: w('s03', '돌판'), o3End: S('s03').end,
    o4: S('s04').start, o4Who: w('s04', '니에프스는'), o4Hard: w('s04', '굳는'), o4Coat: w('s04', '바르고'), o4Cover: w('s04', '덮어'), o4Sun: w('s04', '햇빛에'), o4End: S('s04').end,
    o5: S('s05').start, o5Oil: w('s05', '기름으로'), o5Dis: w('s05', '녹아'), o5Left: w('s05', '남았습니다'), o5End: S('s05').end,
    o6: S('s06').start, o6Wafer: w('s06', '규소'), o6Move: w('s06', '옮겨'), o6End: S('s06').end,
    // essence
    e7: S('s07').start, e7Wave: w('s07', '파동이라'), e7Slit: w('s07', '좁은'), e7Bend: w('s07', '꺾여'), e7Narrow: w('s07', '좁을쑤록'), e7More: w('s07', '크게'), e7End: S('s07').end,
    e8: S('s08').start, e8Lens: w('s08', '렌즈가'), e8Catch: w('s08', '받아'), e8Fine: w('s08', '가느다란'), e8Form: w('s08', '맺힙니다'), e8End: S('s08').end,
    e9: S('s09').start, e9Lam: w('s09', '파장이'), e9Ang: w('s09', '각도가'), e9Thin: w('s09', '가늘어집니다'), e9End: S('s09').end,
    // coat
    c10: S('s10').start, c10Spin: w('s10', '돌리며'), c10Resist: w('s10', '감광액을'), c10Spread: w('s10', '펼칩니다'), c10End: S('s10').end,
    // expose
    x11: S('s11').start, x11Mask: w('s11', '마스크는'), x11Quartz: w('s11', '석영'), x11Cr: w('s11', '크롬으로'), x11Four: w('s11', '네'), x11End: S('s11').end,
    x12: S('s12').start, x12Lens: w('s12', '렌즈를'), x12Quarter: w('s12', '사분의'), x12Form: w('s12', '맺힙니다'), x12End: S('s12').end,
    x13: S('s13').start, x13Band: w('s13', '빛의'), x13Scan: w('s13', '훌른'), x13Fast: w('s13', '빠르게'), x13Opp: w('s13', '반대'), x13End: S('s13').end,
    // develop
    d14: S('s14').start, d14Rev: w('s14', '거꾸로'), d14Mol: w('s14', '분자가'), d14Melt: w('s14', '녹습니다'), d14End: S('s14').end,
    d15: S('s15').start, d15Pour: w('s15', '부으면'), d15Out: w('s15', '녹아'), d15Carve: w('s15', '새겨집니다'), d15End: S('s15').end,
    d16: S('s16').start, d16Cut: w('s16', '깎을'), d16Keep: w('s16', '남길'), d16Shield: w('s16', '가림막이'), d16End: S('s16').end,
    // wave
    v17: S('s17').start, v17L365: w('s17', '삼백육십오나노미터'), v17L248: w('s17', '이백사십팔나노미터'), v17Short: w('s17', '짧아졌습니다'), v17End: S('s17').end,
    v18: S('s18').start, v18L193: w('s18', '백구십삼나노미터'), v18Water: w('s18', '물로'), v18Bounce: w('s18', '되튕기던'), v18Reach: w('s18', '닿게'), v18End: S('s18').end,
    v19: S('s19').start, v19Tilt: w('s19', '비스듬히'), v19Fix: w('s19', '고쳐'), v19Fifth: w('s19', '오분의'), v19Line: w('s19', '사십나노미터'), v19End: S('s19').end,
    // euv
    u20: S('s20').start, u20Lam: w('s20', '십삼'), u20Euv: w('s20', '극자외선을'), u20Air: w('s20', '공기도'), u20Glass: w('s20', '유리도'), u20Abs: w('s20', '흡수해'), u20End: S('s20').end,
    u21: S('s21').start, u21Vac: w('s21', '진공으로'), u21Mir: w('s21', '얇은'), u21Gather: w('s21', '모읍니다'), u21End: S('s21').end,
    // repeat
    r22: S('s22').start, r22Dep: w('s22', '증착'), r22Photo: w('s22', '포토'), r22Etch: w('s22', '식각'), r22Imp: w('s22', '이온'), r22Again: w('s22', '되풀이하며'), r22Layer: w('s22', '층마다'), r22End: S('s22').end,
    // close
    z23: S('s23').start, z23Lam: w('s23', '파장을'), z23Ang: w('s23', '각도를'), z23Way: w('s23', '비추는'), z23Thin: w('s23', '가는'), end: tl.duration,
  };
  const sc = id => tl.scenes.find(x => x.id === id);
  for (const id of ['hook', 'origin', 'essence', 'coat', 'expose', 'develop', 'wave', 'euv', 'repeat', 'close']) p['sc_' + id] = sc(id);
  // expose s13: 빛 띠가 칸 하나를 훑는 시간(스캔) — '빛의' 부터 s13 끝까지 칸 세 개를 훑는다(한 칸 끝마다 틱, 다음 칸으로 옮김).
  const sc0 = p.x13Band - 0.1, sc1 = p.x13End + 0.4, nF = 3, gapF = 0.35, dur = (sc1 - sc0 - gapF * (nF - 1)) / nF;
  p.scans = Array.from({length: nF}, (_, i) => [sc0 + i * (dur + gapF), sc0 + i * (dur + gapF) + dur]);
  // repeat s22: 네 단계(증착 → 포토 → 식각 → 이온 주입)를 낱말 시각에, 그 뒤 '되풀이하며'부터 두 바퀴를 빨리.
  const st = [p.r22Dep, p.r22Photo, p.r22Etch, p.r22Imp];
  const cyc = [];
  st.forEach((t, i) => cyc.push({t, k: i, c: 0}));
  const a = p.r22Again, b = Math.max(a + 2.0, p.r22End - 0.2), per = (b - a) / 8;
  for (let j = 0; j < 8; j++) cyc.push({t: a + j * per, k: j % 4, c: 1 + Math.floor(j / 4)});
  p.cycle = cyc;
  // euv s21: 빛이 광원 → 거울 1 → 반사형 마스크 → 거울 3 → 거울 4 → 웨이퍼 다섯 구간을 '얇은' 부터 '모읍니다'+0.3 까지 같은 빠르기로 간다.
  // 구간 경계 시각 하나(u21Seg)를 화면(euv 의 광로)과 소리(u_mir1..4 — 빛이 거울에 닿는 순간)가 함께 쓴다.
  p.u21Seg = Array.from({length: 6}, (_, i) => p.u21Mir + i / 5 * (p.u21Gather + 0.3 - p.u21Mir));
  p.u21MirHit = p.u21Seg.slice(1, 5);
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // hook — 결과 먼저: 띠가 줄을 훑을 때마다 틱(8줄), 현상액이 퍼지는 쉿, s01 끝의 되감기
  const rowT = (HOOK.scan[1] - HOOK.scan[0]) / HOOK.rows;
  for (let r = 0; r < HOOK.rows; r++) add(`h_row${r + 1}`, HOOK.scan[0] + (r + 1) * rowT - 0.02, 'tick', {freq: 330, decay: 0.04, gain_db: -31}, `훅 — 노광 띠가 웨이퍼의 줄 ${r + 1} 을 다 훑음(빨리 감기)`);
  add('h_coat', 0.0, 'whoosh', {dur: HOOK.coat[1] + 0.1, f_start: 180, f_end: 420, q: 1.2, gain_db: -29}, '훅 — 감광액이 가운데에서 웨이퍼 전체로 퍼짐(빨리 감기)');
  add('h_scan', HOOK.scan[0], 'tone', {freq: 147, dur: HOOK.scan[1] - HOOK.scan[0], glide_to: 196, attack: 0.03, release: 0.2, gain_db: -29}, '훅 — 노광 빛 띠가 지나가는 동안');
  add('h_dev', HOOK.dev[0], 'noise', {dur: HOOK.dev[1] - HOOK.dev[0] + 0.3, low: 200, high: 600, attack: 0.05, release: 0.3, gain_db: -30}, '현상액이 웨이퍼에 퍼짐 — 빛 받은 자리가 녹아 무늬가 드러남');
  add('h_lam', p.h1Lam, 'tick', {freq: 262, decay: 0.1, gain_db: -28}, '이름표 — 빛 193 nm');
  add('h_line', p.h1Line, 'tick', {freq: 392, decay: 0.1, gain_db: -27}, '이름표 — 선 40 nm');
  add('h_rewind', p.morph[0], 'whoosh', {dur: 0.9, f_start: 500, f_end: 180, q: 1.3, gain_db: -31}, '되감기 — 무늬 없는 산화막 웨이퍼로');
  // origin
  add('o_photo', p.o3Photo, 'tick', {freq: 330, decay: 0.08, gain_db: -28}, '낱말 — 포토(빛)');
  add('o_stone', p.o3Stone, 'tick', {freq: 262, decay: 0.08, gain_db: -28}, '낱말 — 리소(돌)');
  add('o_write', p.o3Write, 'tick', {freq: 220, decay: 0.08, gain_db: -28}, '낱말 — 그래피(쓰기)');
  add('o_1822', p.o4, 'tick', {freq: 294, decay: 0.1, gain_db: -27}, '연표 1822');
  add('o_coat', p.o4Coat, 'tone', {freq: 131, dur: 0.9, glide_to: 165, gain_db: -32}, '판에 아스팔트를 바름');
  add('o_cover', p.o4Cover, 'tick', {freq: 175, decay: 0.12, gain_db: -27}, '그림을 덮음');
  add('o_sun', p.o4Sun, 'swell', {freqs: [196, 294], dur: 1.6, attack: 0.3, gain_db: -32}, '햇빛 — 빛 받은 아스팔트가 굳음');
  add('o_oil', p.o5Oil, 'noise', {dur: 1.4, low: 200, high: 520, attack: 0.1, release: 0.5, gain_db: -31}, '기름으로 씻음');
  add('o_left', p.o5Left, 'tone', {freq: 220, dur: 0.8, glide_to: 294, gain_db: -31}, '무늬가 판 위에 남음');
  add('o_1950', p.o6, 'tick', {freq: 330, decay: 0.1, gain_db: -27}, '연표 1950년대');
  add('o_move', p.o6Move, 'whoosh', {dur: 0.9, f_start: 200, f_end: 420, q: 1.2, gain_db: -32}, '판이 규소 웨이퍼로 바뀜');
  // essence — 틈이 좁아질 때 퍼지는 빛(음이 오름), 렌즈가 받을 때 맺힘
  add('e_wave', p.e7Wave, 'tone', {freq: 165, dur: 1.2, gain_db: -32, attack: 0.2}, '빛(파동)이 틈으로 들어감');
  add('e_bend', p.e7Bend, 'tick', {freq: 262, decay: 0.08, gain_db: -28}, '빛이 틈에서 꺾여 퍼짐');
  add('e_narrow', p.e7Narrow, 'tone', {freq: 196, dur: 1.4, glide_to: 330, gain_db: -32}, '틈이 좁아지며 더 크게 퍼짐(렌즈 밖으로)');
  add('e_catch', p.e8Catch, 'tone', {freq: 330, dur: 0.9, glide_to: 220, gain_db: -31}, '렌즈가 퍼진 빛을 받음');
  add('e_form', p.e8Form, 'swell', {freqs: [196, 294], dur: 1.2, attack: 0.15, gain_db: -32}, '가느다란 무늬가 맺힘');
  add('e_lam', p.e9Lam, 'tick', {freq: 294, decay: 0.08, gain_db: -28}, '파장이 짧아짐 — 퍼짐이 줄어듦');
  add('e_ang', p.e9Ang, 'tick', {freq: 392, decay: 0.08, gain_db: -28}, '렌즈가 넓어짐');
  // coat
  add('c_spin', p.c10Spin - 0.2, 'tone', {freq: 110, dur: Math.max(1.5, p.c10End - p.c10Spin + 0.6), glide_to: 165, attack: 0.4, release: 0.6, gain_db: -31}, '웨이퍼가 빠르게 돎');
  add('c_drop', p.c10Resist, 'tick', {freq: 220, decay: 0.12, gain_db: -26}, '감광액이 가운데 떨어짐');
  add('c_fly', p.c10Spread, 'whoosh', {dur: 1.0, f_start: 250, f_end: 500, q: 1.2, gain_db: -33}, '남는 감광액이 가장자리로 날아감');
  // expose
  add('x_mask', p.x11Mask, 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '마스크가 자리에 들어옴');
  add('x_four', p.x11Four, 'tick', {freq: 330, decay: 0.08, gain_db: -28, repeat: 2, interval: 0.2}, '자 — 네 배');
  add('x_light', p.x12, 'tone', {freq: 147, dur: 1.2, glide_to: 196, gain_db: -32, attack: 0.2}, '빛이 마스크를 지남');
  add('x_shrink', p.x12Quarter, 'tone', {freq: 294, dur: 0.9, glide_to: 196, gain_db: -31}, '무늬가 1/4 로 줄어 맺힘');
  p.scans.forEach(([a, b], i) => {
    add(`x_scan${i + 1}`, a, 'tone', {freq: 131, dur: b - a, glide_to: 147, attack: 0.08, release: 0.1, gain_db: -32}, `빛 띠가 칸 ${i + 1} 을 훑음(마스크·웨이퍼가 반대로)`);
    add(`x_done${i + 1}`, b, 'tick', {freq: 330, decay: 0.06, gain_db: -29}, `칸 ${i + 1} 노광 끝 — 다음 칸으로`);
  });
  // develop
  add('d_mol', p.d14Mol, 'tick', {freq: 294, decay: 0.05, gain_db: -30, repeat: 4, interval: 0.14}, '빛 받은 곳의 분자가 바뀜');
  add('d_pour', p.d15Pour, 'noise', {dur: 1.6, low: 180, high: 480, attack: 0.1, release: 0.5, gain_db: -31}, '현상액이 덮음');
  add('d_out', p.d15Out, 'tone', {freq: 196, dur: 1.0, glide_to: 131, gain_db: -31}, '빛 받은 곳이 녹아 나감');
  add('d_cut', p.d16Cut, 'tick', {freq: 175, decay: 0.1, gain_db: -27}, '깎을 곳(열린 홈)');
  add('d_keep', p.d16Keep, 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '남길 곳(감광액 아래)');
  // wave — 같은 렌즈에서 파장만 바꿈, 그다음 물, 비스듬한 조명
  add('v_365', p.v17L365, 'tick', {freq: 175, decay: 0.1, gain_db: -27}, '파장 365 nm — 퍼짐이 렌즈 밖');
  add('v_248', p.v17L248, 'tick', {freq: 220, decay: 0.1, gain_db: -27}, '파장 248 nm — 덜 퍼짐');
  add('v_193', p.v18L193, 'tick', {freq: 262, decay: 0.1, gain_db: -27}, '파장 193 nm');
  add('v_water', p.v18Water, 'noise', {dur: 1.2, low: 150, high: 420, attack: 0.15, release: 0.4, gain_db: -31}, '렌즈와 웨이퍼 사이를 물로 채움');
  add('v_reach', p.v18Reach, 'tone', {freq: 220, dur: 0.8, glide_to: 294, gain_db: -31}, '되튕기던 빛이 웨이퍼에 닿음');
  add('v_tilt', p.v19Tilt, 'tone', {freq: 196, dur: 0.9, glide_to: 247, gain_db: -31}, '마스크를 비스듬히 비춤');
  add('v_fix', p.v19Fix, 'tick', {freq: 294, decay: 0.08, gain_db: -28}, '마스크 무늬를 미리 고침');
  add('v_40', p.v19Line, 'swell', {freqs: [220, 330], dur: 1.3, attack: 0.15, gain_db: -31}, '40 nm 선이 맺힘');
  // euv
  add('u_src', p.u20Euv, 'tone', {freq: 123, dur: 1.2, glide_to: 165, gain_db: -31, attack: 0.1}, '극자외선 광원');
  add('u_air', p.u20Air, 'tone', {freq: 196, dur: 0.7, glide_to: 110, gain_db: -31}, '공기에 흡수돼 사라짐');
  add('u_glass', p.u20Glass, 'tone', {freq: 165, dur: 0.7, glide_to: 98, gain_db: -31}, '유리에 흡수돼 사라짐');
  add('u_vac', p.u21Vac, 'whoosh', {dur: 1.2, f_start: 420, f_end: 150, q: 1.1, gain_db: -32}, '공기를 빼 진공으로');
  [0, 1, 2, 3].forEach(i => add(`u_mir${i + 1}`, p.u21MirHit[i], 'tick', {freq: 294 + i * 30, decay: 0.07, gain_db: -29}, `거울 ${i + 1} 에서 반사`));
  // repeat
  const names = ['증착', '포토', '식각', '이온 주입'];
  p.cycle.forEach((c, i) => add(`r_step${i + 1}`, c.t, 'tick', {freq: [196, 262, 330, 392][c.k], decay: 0.06, gain_db: c.c ? -31 : -28}, `되풀이 ${c.c + 1} 바퀴 — ${names[c.k]}`));
  // close
  add('z_end', p.z23 + 0.3, 'tone', {freq: 196, dur: 1.5, glide_to: 262, gain_db: -32, attack: 0.2, release: 0.6}, '마무리');
  return ev;
}
