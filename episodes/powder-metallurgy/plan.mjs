// 60 분말야금 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(분말랴금 · 사백도쯤 · 삼천사백이십이도인 · 천구백구년 · 건널비를 · 공뻡입니다 · 물쭐기를 · 윤활쩨를 ·
// 육톤쯤의 · 육십퍼센트쯤이던 · 십퍼센트쯤으로 · 천백이십도에서 · 삼십분쯤 · 질쏘와 · 굵어질쑤록 · 오분의 — 대본의 tts).
let CACHE = null;
// 결과 먼저(0~1.9초, 빨리 감기): 누름 → 달궈짐 → 톱니바퀴로 굳음.
export const HOOK = {press: [0.0, 0.85], heat: [0.55, 1.35], fuse: [1.1, 1.8]};
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id);
  const p = {
    // hook
    h1Low: w('s01', '사백도쯤'), h1Powder: w('s01', '쇳가루를'), morph: [S('s01').end - 0.3, S('s01').end + 0.6],
    // origin — 주조 → 철과 텅스텐 → 쿨리지 → 필라멘트
    o2: S('s02').start, o2Ore: w('s02', '광석에서'), o2Melt: w('s02', '쇳물을'), o2Pour: w('s02', '부어'), o2End: S('s02').end,
    o3: S('s03').start, o3Temp: w('s03', '삼천사백이십이도인'), o3W: w('s03', '텅스텐은'), o3Hard: w('s03', '붓기가'), o3End: S('s03').end,
    o4: S('s04').start, o4Year: w('s04', '천구백구년'), o4Powder: w('s04', '가루를'), o4Press: w('s04', '눌러'), o4Bar: w('s04', '막대로'), o4Amp: w('s04', '전류를'), o4Hot: w('s04', '달궈'), o4End: S('s04').end,
    o5: S('s05').start, o5Hit: w('s05', '두드리고'), o5Draw: w('s05', '늘인'), o5Fil: w('s05', '필라멘트가'), o5Pm: w('s05', '분말랴금은'), o5End: S('s05').end,
    // essence — 원자가 빈자리로 뛴다 → 맞닿은 자리로 → 목
    e6: S('s06').start, e6Hot: w('s06', '뜨거우면'), e6Hop: w('s06', '빈자리로'), e6End: S('s06').end,
    e7: S('s07').start, e7Surf: w('s07', '겉에'), e7Few: w('s07', '이웃이'), e7Neck: w('s07', '맞닿은'), e7Area: w('s07', '건널비를'), e7End: S('s07').end,
    e8: S('s08').start, e8No: w('s08', '녹이지'), e8Move: w('s08', '옮겨'), e8One: w('s08', '덩어리로'), e8End: S('s08').end,
    // powder — 물 분무 → 섞기
    p9: S('s09').start, p9Melt: w('s09', '쇳물'), p9Jet: w('s09', '물쭐기를'), p9Spray: w('s09', '흩어진'), p9Solid: w('s09', '굳어'), p9Hair: w('s09', '머리카락'), p9End: S('s09').end,
    p10: S('s10').start, p10C: w('s10', '흑연'), p10Lube: w('s10', '윤활쩨를'), p10Mix: w('s10', '섞습니다'), p10End: S('s10').end,
    // press — 금형에서 누름 → 빈틈 62 → 10 % → 빼냄 → 아직 약함
    k11: S('s11').start, k11Die: w('s11', '금형에'), k11Press: w('s11', '누르는데'), k11Nail: w('s11', '손톱만'), k11Ton: w('s11', '육톤쯤의'), k11End: S('s11').end,
    k12: S('s12').start, k12V60: w('s12', '육십퍼센트쯤이던'), k12Press: w('s12', '누르고'), k12V10: w('s12', '십퍼센트쯤으로'), k12Shape: w('s12', '부품'), k12End: S('s12').end,
    k13: S('s13').start, k13Lock: w('s13', '맞물려'), k13Break: w('s13', '부서질'), k13End: S('s13').end,
    // furnace — 1,120 °C 30분, 녹는점보다 418 °C 아래, 질소·수소
    f14: S('s14').start, f14Kiln: w('s14', '소결로라는'), f14Temp: w('s14', '천백이십도에서'), f14Time: w('s14', '삼십분쯤'), f14Fe: w('s14', '철의'), f14Gap: w('s14', '사백도쯤'), f14End: S('s14').end,
    f15: S('s15').start, f15N2: w('s15', '질쏘와'), f15H2: w('s15', '수소로'), f15O2: w('s15', '산소와'), f15Rust: w('s15', '녹슬지'), f15End: S('s15').end,
    // neck — 목이 자람 → 덩어리 → 틈이 둥글게 줄어듦 → 경계
    n16: S('s16').start, n16Touch: w('s16', '맞닿은'), n16Gather: w('s16', '모여들어'), n16Neck: w('s16', '목이'), n16End: S('s16').end,
    n17: S('s17').start, n17Thick: w('s17', '굵어질쑤록'), n17Hard: w('s17', '단단해지고'), n17Hot: w('s17', '뜨겁게'), n17Round: w('s17', '둥글어지며'), n17Shrink: w('s17', '줄어듭니다'), n17End: S('s17').end,
    n18: S('s18').start, n18Melt: w('s18', '녹았다'), n18Rows: w('s18', '원자'), n18Gb: w('s18', '경계만'), n18End: S('s18').end,
    // uses — 깎기와 견줌 → 톱니바퀴 → 기름 베어링
    u19: S('s19').start, u19Cut: w('s19', '깎아'), u19Near: w('s19', '완성된'), u19Most: w('s19', '대부분이'), u19End: S('s19').end,
    u20: S('s20').start, u20Car: w('s20', '자동차의'), u20Gear: w('s20', '톱니바퀴와'), u20End: S('s20').end,
    u21: S('s21').start, u21Gap: w('s21', '틈을'), u21Fifth: w('s21', '오분의'), u21Bear: w('s21', '베어링은'), u21Shaft: w('s21', '축이'), u21Self: w('s21', '스스로'), u21End: S('s21').end,
    // myth — 다시 누르고 다시 구움
    m22: S('s22').start, m22Weak: w('s22', '약하다고'), m22Again: w('s22', '다시'), m22Bake: w('s22', '구워'), m22Solid: w('s22', '통짜'), m22End: S('s22').end,
    // close
    z23: S('s23').start, z23Move: w('s23', '옮겨'), end: tl.duration,
  };
  const sc = id => tl.scenes.find(x => x.id === id);
  for (const id of ['hook', 'origin', 'essence', 'powder', 'press', 'furnace', 'neck', 'uses', 'myth', 'close']) p['sc_' + id] = sc(id);
  // essence: 빈자리 뛰기(s06) — '빈자리로'부터 0.5초마다 하나, s07 '겉에' 전까지
  p.hops = []; for (let t = p.e6Hop - 0.3; t < p.e7Surf - 0.4; t += 0.5) p.hops.push(+t.toFixed(3));
  // essence: 겉 원자가 맞닿은 자리(목)로 옮겨 감(s07~s08) — '맞닿은'부터 끝까지 고르게
  const nN = 22; p.necks = Array.from({length: nN}, (_, i) => +(p.e7Neck - 0.2 + i * (p.e8End - 0.6 - p.e7Neck) / nN).toFixed(3));
  // powder: 방울이 굳는 시각(소리 틱) — '흩어진'부터 0.6초마다, s09 끝까지
  p.drops = []; for (let t = p.p9Spray; t < p.p9End - 0.2; t += 0.6) p.drops.push(+t.toFixed(3));
  // neck: 원자가 목으로 모이는 시각 — '모여들어'부터 s17 '단단해지고'까지 0.45초마다
  p.gather = []; for (let t = p.n16Gather - 0.1; t < p.n17Hard; t += 0.45) p.gather.push(+t.toFixed(3));
  CACHE = {tl, p};
  return p;
}

/** 소리 사건(설명용 합성음 — 녹음 아님. 기본음·잡음 대역 모두 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +Math.max(0, at).toFixed(3), kind, params, means});
  // hook — 결과 먼저(빨리 감기): 누름 → 달궈짐 → 굳음, s01 끝 되감기
  add('h_press', HOOK.press[0], 'tone', {freq: 82, dur: 0.85, glide_to: 65, attack: 0.02, release: 0.25, gain_db: -24}, '훅 — 위 펀치가 가루를 누름(빨리 감기)');
  add('h_thud', HOOK.press[1], 'tick', {freq: 98, decay: 0.18, click: 0.3, gain_db: -24}, '누름이 멈춤 — 빈틈이 줄어든 덩어리');
  add('h_heat', HOOK.heat[0], 'env_noise', {points: [[0, 0.0], [0.3, 1.0], [1.3, 0.8], [1.8, 0.0]], low: 110, high: 380, gain_db: -29}, '달궈짐 — 낮은 열 울림');
  add('h_fuse', HOOK.fuse[1], 'swell', {freqs: [165, 247], dur: 1.2, attack: 0.1, gain_db: -31}, '알갱이가 한 덩어리(톱니바퀴)로 굳음');
  add('h_rewind', p.morph[0], 'whoosh', {dur: 0.9, f_start: 480, f_end: 170, q: 1.3, gain_db: -31}, '되감기 — 처음의 가루 더미로');
  // origin
  add('o_pour', p.o2Melt, 'env_noise', {points: [[0, 0], [0.2, 1], [2.0, 0.9], [2.6, 0]], low: 140, high: 520, gain_db: -31}, '도가니의 쇳물이 틀로 흘러듦');
  add('o_heat', p.o3, 'tone', {freq: 98, dur: 2.6, glide_to: 196, attack: 0.3, gain_db: -32}, '두 덩어리를 함께 달굼(온도계가 오름)');
  add('o_femelt', p.o3 + 0.95, 'tone', {freq: 147, dur: 0.9, glide_to: 110, gain_db: -30}, '철 덩어리가 1,538 °C 에서 녹아 내려앉음');
  add('o_w', p.o3Temp, 'tick', {freq: 294, decay: 0.12, gain_db: -27}, '텅스텐의 녹는점 3,422 °C 표시');
  add('o_press', p.o4Press, 'tick', {freq: 110, decay: 0.16, click: 0.3, gain_db: -26}, '텅스텐 가루를 눌러 막대로');
  add('o_amp', p.o4Amp, 'tone', {freq: 120, dur: 1.6, glide_to: 120, attack: 0.1, release: 0.4, gain_db: -32}, '막대에 전류 — 낮은 웅 소리');
  add('o_hit', p.o5Hit, 'tick', {freq: 175, decay: 0.07, click: 0.4, gain_db: -28, repeat: 5, interval: 0.24}, '막대를 두드림(다섯 번)');
  add('o_fil', p.o5Fil, 'swell', {freqs: [220, 330], dur: 1.3, attack: 0.15, gain_db: -32}, '필라멘트가 빛남');
  // essence
  p.hops.forEach((t, i) => add(`e_hop${i + 1}`, t, 'tick', {freq: 392, decay: 0.05, gain_db: -31}, `원자가 이웃한 빈자리로 뜀 ${i + 1}`));
  p.necks.forEach((t, i) => add(`e_neck${i + 1}`, t + 0.45, 'tick', {freq: 330, decay: 0.05, gain_db: -32}, `겉 원자가 맞닿은 자리(목)에 닿음 ${i + 1}`));
  // powder
  add('p_stream', p.p9Melt, 'env_noise', {points: [[0, 0], [0.2, 0.8], [3.0, 0.8], [3.5, 0]], low: 120, high: 400, gain_db: -32}, '쇳물 줄기');
  add('p_jet', p.p9Jet, 'noise', {dur: 2.8, low: 300, high: 680, attack: 0.08, release: 0.6, gain_db: -32}, '센 물줄기(쉿)');
  p.drops.forEach((t, i) => add(`p_drop${i + 1}`, t + 0.5, 'tick', {freq: 262, decay: 0.05, gain_db: -32}, `굳은 알갱이가 더미에 떨어짐 ${i + 1}`));
  add('p_hair', p.p9Hair, 'tick', {freq: 294, decay: 0.1, gain_db: -28}, '크기 자 — 머리카락 굵기');
  add('p_mix', p.p10Mix, 'env_noise', {points: [[0, 0], [0.2, 0.7], [1.2, 0.7], [1.6, 0]], low: 150, high: 450, gain_db: -33}, '가루를 섞음');
  // press
  add('k_fill', p.k11Die, 'noise', {dur: 1.0, low: 200, high: 600, attack: 0.05, release: 0.4, gain_db: -33}, '가루를 금형에 부음');
  add('k_press', p.k11Press, 'tone', {freq: 73, dur: 2.0, glide_to: 98, attack: 0.2, release: 0.4, gain_db: -27}, '펀치가 누름 — 압력이 600 MPa 로 오름');
  add('k_ton', p.k11Ton, 'tick', {freq: 98, decay: 0.2, click: 0.3, gain_db: -26}, '손톱만 한 넓이에 6톤');
  add('k_v10', p.k12V10, 'tick', {freq: 220, decay: 0.1, gain_db: -28}, '빈틈 10 %');
  add('k_eject', p.k12Shape, 'tone', {freq: 110, dur: 1.0, glide_to: 147, gain_db: -31}, '아래 펀치가 덩어리를 밀어 올림');
  add('k_break', p.k13Break, 'tick', {freq: 330, decay: 0.05, gain_db: -29, repeat: 4, interval: 0.13}, '모서리 알갱이가 떨어져 나감');
  // furnace
  add('f_belt', p.f14, 'env_noise', {points: [[0, 0], [0.5, 0.6], [9, 0.6], [10, 0]], low: 90, high: 300, gain_db: -33}, '소결로 — 띠가 돌고 히터가 웅웅');
  add('f_temp', p.f14Temp, 'tone', {freq: 131, dur: 1.2, glide_to: 196, attack: 0.2, gain_db: -31}, '온도 1,120 °C');
  add('f_gap', p.f14Gap, 'tick', {freq: 262, decay: 0.12, gain_db: -27, repeat: 2, interval: 0.25}, '녹는점까지 418 °C 남음');
  add('f_gas', p.f15N2, 'noise', {dur: 2.0, low: 250, high: 600, attack: 0.1, release: 0.5, gain_db: -33}, '질소·수소가 흘러 듦');
  // neck
  p.gather.forEach((t, i) => add(`n_atom${i + 1}`, t + 0.4, 'tick', {freq: 349, decay: 0.05, gain_db: -32}, `원자가 목에 모임 ${i + 1}`));
  add('n_round', p.n17Round, 'tone', {freq: 196, dur: 1.4, glide_to: 147, gain_db: -31}, '틈이 둥글어지며 줄어듦');
  add('n_gb', p.n18Gb, 'tick', {freq: 262, decay: 0.12, gain_db: -27}, '목 자리의 경계선');
  // uses
  add('u_cut', p.u19Cut, 'noise', {dur: 1.4, low: 300, high: 680, attack: 0.02, release: 0.2, gain_db: -32}, '깎아 내는 쪽 — 부스러기');
  add('u_gear', p.u20Gear, 'tick', {freq: 196, decay: 0.08, gain_db: -30, repeat: 6, interval: 0.3}, '맞물린 톱니바퀴가 돎');
  add('u_shaft', p.u21Shaft, 'tone', {freq: 110, dur: 2.2, glide_to: 110, attack: 0.3, release: 0.5, gain_db: -32}, '축이 돎 — 틈 속 기름이 배어 나옴');
  // myth
  add('m_press', p.m22Again, 'tick', {freq: 98, decay: 0.18, click: 0.3, gain_db: -25}, '다시 누름');
  add('m_bake', p.m22Bake, 'tone', {freq: 131, dur: 1.2, glide_to: 175, attack: 0.2, gain_db: -31}, '다시 구움');
  // close
  add('z_end', p.z23, 'swell', {freqs: [147, 220], dur: 2.4, attack: 0.4, gain_db: -32}, '맺음');
  return ev;
}
