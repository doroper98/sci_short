// 76 소금은 물에 어떻게 녹을까 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다.
// 낱말 시각은 tts 표기로 찾는다(물쏙·결쩡·정늉면체·천만배·넘께·많아질쑤록·삼심뉵그램 — 2026-12-11 대본 검수).
// 소리 사건의 시각은 여기의 화면 사건 시각 그대로다(손으로 따로 적지 않는다).
import * as Mdl from './model.mjs';

export const HOOK_FF = 2.4;                   // 첫 2초: 빨리 감기로 HOOK 시뮬레이션 0 → HOOK_F 틀
export const HOOK_F = 100;
export const SLOW_SPS = 10;                   // 느린 장면: 화면 1초에 10 걸음(한 걸음 0.2 ps) → 실제보다 약 5000억 배 느리게
export const ESS_SPS = 90;                    // essence: 화면 1초에 90 걸음(빨리 감기)

let CACHE = null;
export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const w = (s, word, off = 0) => tl.wordStart(s, word) + off, S = id => tl.sentence(id), SC = id => tl.scene(id);
  const p = {};
  // ---- hook ---------------------------------------------------------------------------------------
  p.ff = [0, HOOK_FF]; p.rw = [2.55, 3.35];
  p.morph = [S('s01').end - 0.15, S('s01').end + 0.65];
  // ---- glass --------------------------------------------------------------------------------------
  p.gl0 = SC('glass').start;
  p.yung = w('s02', '융해'); p.yong = w('s02', '용해라고');
  p.melt = [p.gl0 + 0.4, S('s02').end + 0.3];                 // 얼음이 녹고 소금이 녹아 드는(빨리 감기)
  p.cru = w('s03', '소금을', -0.1);                           // 왼쪽이 도가니로
  p.heat = [w('s03', '융해시키려면'), w('s03', '팔백일도까지', 0.7)];
  p.melt801 = p.heat[1];
  p.room = w('s03', '물쏙의'); p.notHot = w('s03', '뜨거워서');
  // ---- zoom ---------------------------------------------------------------------------------------
  p.zo0 = SC('zoom').start;
  p.mag1 = [p.zo0 + 0.3, w('s04', '정늉면체입니다')];           // 0.43 → 20 배(돋보기)
  p.cube = w('s04', '정늉면체입니다');
  p.mag2 = [w('s05', '천만배', -0.9), w('s05', '확대하면', 0.5)]; // 20 → 1,400만 배
  p.ionsLab = w('s05', '이온');
  // ---- lattice ------------------------------------------------------------------------------------
  p.la0 = SC('lattice').start;
  p.na = w('s06', '나트륨'); p.cl = w('s06', '염화'); p.dirs3 = w('s06', '세');
  p.pull = w('s07', '반대'); p.six = w('s07', '여섯');
  p.sixLinks = Array.from({length: 6}, (_, i) => p.six + 0.12 * i);
  // ---- water --------------------------------------------------------------------------------------
  p.wa0 = SC('water').start; p.waIn = [p.wa0, p.wa0 + 1.1];
  p.neg = w('s08', '산소'); p.negQ = w('s08', '마이너스'); p.pos = w('s08', '플러스를');
  p.waOut = [S('s08').end + 0.1, S('s09').start + 0.5];
  p.dockNa = [w('s09', '나트륨'), w('s09', '산소', 0.4)]; p.dockCl = [w('s09', '염화'), w('s09', '수소', 0.4)];
  // ---- essence ------------------------------------------------------------------------------------
  p.es0 = SC('essence').start;
  // ---- corner -------------------------------------------------------------------------------------
  p.co0 = SC('corner').start;
  p.badges = w('s11', '붙들어'); p.corner = w('s11', '꼭짓점의');
  p.tug = [w('s12', '여럿이', -0.3), w('s12', '당기면', 0.2)];
  p.cuts = [w('s12', '당기면', 0.35), w('s12', '이웃에게서', 0.1), w('s12', '하나씩', 0.2)];
  p.away = [p.cuts[2] + 0.15, SC('corner').end];
  // ---- shell --------------------------------------------------------------------------------------
  p.sh0 = SC('shell').start;
  p.wrap = [p.sh0 + 0.2, w('s13', '둘러싸이는데', 0.3)];
  p.ring = w('s13', '수화');
  p.naWrap = [w('s13', '껍질을'), w('s13', '껍질이라고', 0.3)];
  p.weak = w('s14', '끌림이'); p.drift = [w('s14', '곧바로'), SC('shell').end];
  // ---- energy -------------------------------------------------------------------------------------
  p.en0 = SC('energy').start;
  p.barOut = w('s15', '떼어'); p.barIn = w('s15', '감싸며'); p.diff = w('s15', '조금'); p.cool = w('s15', '차가워집니다');
  p.heatFlow = [w('s15', '소금을'), S('s15').end + 0.6];
  p.ways0 = w('s16', '뭉쳐'); p.ways1 = w('s16', '흩어져'); p.many = w('s16', '훨씬');
  // ---- balance ------------------------------------------------------------------------------------
  p.ba0 = SC('balance').start; p.ba1 = SC('balance').end;
  p.again = w('s17', '다시'); p.rates = w('s18', '많아질쑤록'); p.same = w('s18', '떨어지는');
  p.eq = w('s19', '같아지면'); p.v36 = w('s19', '삼심뉵그램입니다'); p.satLab = w('s20', '포화라고'); p.keep = w('s20', '쉬지');
  // ---- conditions ---------------------------------------------------------------------------------
  p.cd0 = SC('conditions').start;
  p.stir = w('s21', '저으면'); p.swept = w('s21', '몰린'); p.fewer = w('s21', '줄어'); p.faster = w('s21', '빨리');
  p.heatUp = w('s22', '데우면'); p.fastH = w('s22', '빨리'); p.boil = w('s22', '끓는'); p.v39 = w('s22', '삼십구그램쯤만');
  // ---- close --------------------------------------------------------------------------------------
  p.cl0 = SC('close').start; p.endText = S('s24').start - 0.2; p.end = tl.duration;

  // ---- 균형 장면의 재생 지도: 장면 시작 → 0 걸음, '같아지면' → 포화에 닿은 걸음, 장면 끝·맺음은 그 뒤를 천천히 -------------
  const B = Mdl.sims().BAL, G = Mdl.gauges(B), n = G.g.length;
  let tail = 0, m = 0; for (let f = Math.floor(n * 0.55); f < n; f++) { tail += G.g[f]; m++; } tail /= m;
  const smoothG = Float32Array.from(G.g, (_, f) => { let s2 = 0, k = 0; for (let j = Math.max(0, f - 60); j <= Math.min(n - 1, f + 60); j++) { s2 += G.g[j]; k++; } return s2 / k; });
  const fSat = smoothG.findIndex(v => v >= 0.95 * tail);
  p.balTail = tail; p.balSmooth = smoothG; p.balG = G;
  let f36 = fSat; for (let f = fSat; f <= Math.min(n - 1, fSat + 220); f++) if (Math.abs(smoothG[f] - 36) < Math.abs(smoothG[f36] - 36)) f36 = f;   // '약 36그램'을 말하는 때 — 모형의 흔들림 가운데 36 에 가장 가까운 틀
  p.balMap = [[p.ba0, 0], [p.eq, fSat], [p.v36 + 0.6, f36], [p.ba1, Math.max(f36 + 40, Math.min(n - 1, fSat + Math.round((900 - fSat) * 0.45)))], [p.end, Math.min(n - 1, 900)]];
  // 다시 붙는 이온 하나(s17 '다시' 무렵에 붙는 것) — 추적
  const onEv = B.events.filter(e => e.type === 'on');
  let best = null; for (const e of onEv) { const f = e.step / B.stride; const tt = timeOfFrame(p.balMap, f); if (tt < p.again - 0.2 || tt > p.again + 2.5) continue; if (!best || Math.abs(tt - (p.again + 1.0)) < Math.abs(best.t - (p.again + 1.0))) best = {...e, t: tt}; }
  p.reattach = best;
  // 소리용 표본: 균형 장면의 떨어짐·붙음(0.14초 넘게 떨어진 것만, 화면 시각)
  p.balEvents = sampleEvents(B, p.balMap, p.ba0 + 0.2, p.ba1, 0.3);
  p.closeEvents = sampleEvents(B, p.balMap, p.cl0, p.endText - 0.2, 0.6);
  p.esEvents = Mdl.sims().BAL.events.filter(e => e.type === 'off').map(e => ({...e, t: p.es0 + e.step / ESS_SPS})).filter(e => e.t < SC('essence').end - 0.1);
  { const H = Mdl.sims().HOOK, out = []; let last = -1;
    for (const e of H.events) { if (e.type !== 'off') continue; const t = e.step / H.stride / HOOK_F * HOOK_FF; if (t > HOOK_FF) break; if (t - last >= 0.12) { out.push({...e, t}); last = t; } }
    p.hookEvents = out; }
  CACHE = {tl, p};
  return p;
}
function timeOfFrame(map, f) {
  for (let i = 0; i + 1 < map.length; i++) { const [t0, f0] = map[i], [t1, f1] = map[i + 1]; if (f <= f1) return t0 + (t1 - t0) * (f - f0) / Math.max(1e-9, f1 - f0); }
  return map[map.length - 1][0];
}
/** 균형 시뮬레이션의 틀 번호(실수) */
export function balFrame(p, t) {
  const M = p.balMap; if (t <= M[0][0]) return 0;
  for (let i = 0; i + 1 < M.length; i++) { const [t0, f0] = M[i], [t1, f1] = M[i + 1]; if (t <= t1) return f0 + (f1 - f0) * (t - t0) / (t1 - t0); }
  return M[M.length - 1][1];
}
function sampleEvents(sim, map, t0, t1, gap) {
  const out = [], last = {off: -9, on: -9};
  for (const e of sim.events) {
    const t = timeOfFrame(map, e.step / sim.stride); if (t < t0 || t > t1) continue;
    if (t - last[e.type] < gap) continue; last[e.type] = t; out.push({...e, t});
  }
  return out;
}

/** 소리 사건(설명용 합성음, 기본음 700 Hz 아래). 장면 코드의 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  // hook — 떨어짐(표본) · 되감기
  p.hookEvents.forEach((e, i) => add('hook_off_' + (i + 1), e.t, 'tick', {freq: e.cl ? 300 : 360, decay: 0.05, gain_db: -24}, '첫 2초: 이온이 결정에서 떨어짐(빨리 감기, 표본)'));
  add('rewind', p.rw[0], 'whoosh', {dur: p.rw[1] - p.rw[0], gain_db: -25, f_start: 480, f_end: 160}, '되감기 — 처음 결정으로');
  // glass
  add('yung', p.yung, 'tick', {freq: 392, decay: 0.07, gain_db: -23}, '왼쪽 이름 융해');
  add('yong', p.yong, 'tick', {freq: 330, decay: 0.07, gain_db: -23}, '오른쪽 이름 용해');
  add('heat_up', p.heat[0], 'tone', {freq: 147, dur: p.heat[1] - p.heat[0], glide_to: 220, gain_db: -27}, '도가니 온도가 801 °C 로 오름');
  add('melt801', p.melt801, 'swell', {freqs: [110, 165], dur: 1.0, gain_db: -23}, '801 °C — 소금이 녹아 액체가 됨');
  add('room', p.room, 'tick', {freq: 262, decay: 0.08, gain_db: -24}, '물속의 소금은 실온');
  // zoom
  add('zoom_in', p.mag2[0], 'whoosh', {dur: p.mag2[1] - p.mag2[0], gain_db: -24, f_start: 520, f_end: 140}, '알갱이 모서리로 끊기지 않는 확대');
  add('ions_seen', p.mag2[1], 'tick', {freq: 440, decay: 0.07, gain_db: -23}, '이온이 보이는 배율');
  // lattice
  add('na_on', p.na, 'tone', {freq: 392, dur: 0.35, gain_db: -24}, 'Na⁺ (플러스 전하)');
  add('cl_on', p.cl, 'tone', {freq: 262, dur: 0.35, gain_db: -24}, 'Cl⁻ (마이너스 전하)');
  p.sixLinks.forEach((t, i) => add('link_' + (i + 1), t, 'tick', {freq: 330 + 20 * i, decay: 0.04, gain_db: -26}, `안쪽 이온의 이웃 끈 ${i + 1}`));
  // water
  add('delta_neg', p.negQ, 'tick', {freq: 262, decay: 0.07, gain_db: -23}, '산소 쪽 δ−');
  add('delta_pos', p.pos, 'tick', {freq: 392, decay: 0.07, gain_db: -23}, '수소 쪽 δ+');
  add('dock_na', p.dockNa[1], 'tick', {freq: 330, decay: 0.06, gain_db: -24}, '산소 쪽이 Na⁺ 에 닿음');
  add('dock_cl', p.dockCl[1], 'tick', {freq: 294, decay: 0.06, gain_db: -24}, '수소 쪽이 Cl⁻ 에 닿음');
  // essence
  p.esEvents.slice(0, 8).forEach((e, i) => add('es_off_' + (i + 1), e.t, 'tick', {freq: e.cl ? 300 : 360, decay: 0.05, gain_db: -25}, '이온이 떨어져 나감(빨리 감기)'));
  // corner
  add('badges', p.badges, 'tick', {freq: 349, decay: 0.05, gain_db: -25, repeat: 3, interval: 0.12}, '이웃 수 딱지');
  add('corner', p.corner, 'tone', {freq: 294, dur: 0.4, gain_db: -23}, '꼭짓점 이온(이웃 3)');
  p.cuts.forEach((t, i) => add('cut_' + (i + 1), t, 'tick', {freq: [392, 349, 294][i], decay: 0.08, gain_db: -22}, `이웃 끈이 끊김 — 남은 이웃 ${2 - i}`));
  add('leave', p.away[0], 'tone', {freq: 220, dur: 0.6, glide_to: 165, gain_db: -23}, '이온이 떨어져 나옴');
  // shell
  for (let k = 0; k < 3; k++) add('shell_cl_' + (k + 4), p.wrap[0] + (p.wrap[1] - p.wrap[0]) * (0.35 + 0.22 * k), 'tick', {freq: 330, decay: 0.04, gain_db: -26}, '물 분자가 껍질에 더해짐(Cl⁻)');
  add('ring', p.ring, 'tick', {freq: 262, decay: 0.08, gain_db: -24}, '수화 껍질');
  add('shell_na', p.naWrap[1], 'tick', {freq: 392, decay: 0.06, gain_db: -25, repeat: 2, interval: 0.15}, 'Na⁺ 도 껍질에 싸임');
  add('drift', p.drift[0], 'whoosh', {dur: 1.2, gain_db: -28, f_start: 300, f_end: 200}, '껍질에 싸인 이온이 퍼져 나감');
  // energy
  add('bar_out', p.barOut, 'tone', {freq: 262, dur: 0.5, gain_db: -24}, '떼어 낼 때 드는 에너지 막대');
  add('bar_in', p.barIn, 'tone', {freq: 262, dur: 0.5, gain_db: -24}, '감쌀 때 나오는 에너지 막대(거의 같음)');
  add('diff', p.diff, 'tick', {freq: 330, decay: 0.07, gain_db: -23}, '차이 약 4 kJ/mol');
  add('cool', p.cool, 'tone', {freq: 220, dur: 0.7, glide_to: 196, gain_db: -24}, '물이 조금 차가워짐');
  add('ways', p.ways1, 'tick', {freq: 440, decay: 0.03, gain_db: -27, repeat: 8, interval: 0.09}, '흩어진 배치를 세어 감');
  // balance
  p.balEvents.forEach((e, i) => add(`bal_${e.type}_${i + 1}`, e.t, 'tick', {freq: e.type === 'off' ? 330 : 220, decay: 0.04, gain_db: -28}, e.type === 'off' ? '이온이 떨어짐(빨리 감기, 표본)' : '이온이 다시 붙음(빨리 감기, 표본)'));
  if (p.reattach) add('reattach', p.reattach.t, 'tone', {freq: 196, dur: 0.4, gain_db: -23}, '추적한 이온이 다시 붙음');
  add('sat', p.eq, 'swell', {freqs: [147, 220], dur: 1.2, gain_db: -24}, '두 빠르기가 같아짐 — 포화');
  // conditions
  add('stir', p.stir, 'whoosh', {dur: 1.4, gain_db: -26, f_start: 220, f_end: 420}, '물을 저음 — 확산층이 얇아짐');
  add('heat_plate', p.heatUp, 'swell', {freqs: [110, 147], dur: 1.2, gain_db: -25}, '데우는 판이 달궈짐');
  add('sol39', p.v39, 'tick', {freq: 392, decay: 0.08, gain_db: -23}, '100 °C 에 39.0 g');
  // close
  p.closeEvents.forEach((e, i) => add(`cl_${e.type}_${i + 1}`, e.t, 'tick', {freq: e.type === 'off' ? 330 : 220, decay: 0.04, gain_db: -29}, '포화에서도 떨어짐·붙음이 이어짐(표본)'));
  return ev;
}
