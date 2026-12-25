// 121 원자의 빈 공간 — 같은 시계. 장면(scenes.mjs)과 소리(make_sound.mjs)가 이 시각표 하나를 쓴다("one clock, one ruler").
// 낱말 시각은 tts 표기로 찾는다(대본의 tts: 널븐 · 열쐬 · 천구백이시보년 · 천구백육십칠련 …).
// 두 원자의 거리 d(nm)도 여기서 정한다 — 구름의 겹침, 계단의 칸, 에너지 곡선의 공, 힘 화살표, 소리의 높이가 모두 같은 d 에서 나온다.
import {D_STOP, D_FAR, energy, hops, HOPS, starPull} from './model.mjs';
let CACHE = null;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = x => { const q = clamp(x); return q * q * (3 - 2 * q); };
/** 사이를 부드럽게 잇는 값의 표 [[시각, 값], …]. */
export function track(T, t) { if (t <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (t < T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * sm((t - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; }

export function plan(tl) {
  if (CACHE && CACHE.tl === tl) return CACHE.p;
  const S = id => tl.sentence(id), sc = id => tl.scenes.find(x => x.id === id);
  // 낱말의 시각. 발음 표기(tts)가 뒤에 바뀌어 그 낱말을 못 찾으면, 표시 글자에서의 자리 비율로 어림하고 알린다(장면이 멈추지 않게)
  const w = (s, word, off = 0) => {
    try { return tl.wordStart(s, word) + off; } catch (e) {
      const q = S(s), i = Math.max(0, (q.text || q.tts).indexOf(word)); console.warn(`[plan] ${s} "${word}" 을 못 찾아 자리 비율로 어림`); return q.start + (q.end - q.start) * i / (q.text || q.tts).length + off;
    }
  };
  const p = {
    // hook — 결과 먼저: 0~0.42초 손이 내려와 책상에 닿고 멈춤 → 0.4~1.3초 손끝으로 확대 → 구름이 마주 눌리다 2.2초에 멈춤 → 3.5초부터 처음으로
    hLand: 0.42, hZoom: [0.36, 1.25], hCloud: [0.8, 1.15], hPress: [1.0, 2.2], hBack: [3.4, 4.5],
    hAgain: w('s01', '통과하지'), morph: [S('s01').end - 0.35, S('s01').end + 0.6], hookEnd: sc('hook').end,
    // size
    z2: S('s02').start, z2Most: w('s02', '거의'), z2Nuc: w('s02', '핵에'), z2End: S('s02').end,
    z3: S('s03').start, z3Park: w('s03', '야구장'), z3Pea: w('s03', '콩'), z3Vol: w('s03', '부피로는'), z3Out: w('s03', '바깥입니다'), sizeEnd: sc('size').end,
    // cloud
    c4: S('s04').start, c4Empty: w('s04', '텅'), c4Cloud: w('s04', '구름처럼'),
    c5: S('s05').start, c5Hand: w('s05', '손의'), c5Desk: w('s05', '책상의'), c5Seep: w('s05', '스며들어'), c5Over: w('s05', '겹칠'), cloudEnd: sc('cloud').end,
    // charge
    e6: S('s06').start, e6Push: w('s06', '밀어내기'), e6Not: w('s06', '설명되지'),
    e7: S('s07').start, e7Plus: w('s07', '양전하도'), e7Push: w('s07', '밀어내는'), e7Pull: w('s07', '끌어당기는'), e7Both: w('s07', '함께'), chargeEnd: sc('charge').end,
    // essence
    k8: S('s08').start, k8Pauli: w('s08', '파울리'), k8Two: w('s08', '두'), k8Same: w('s08', '똑같은'), k8No: w('s08', '없다는'),
    k9: S('s09').start, k9Push: w('s09', '밀어낸다는'), k9Year: w('s09', '천구백'), k9Name: w('s09', '볼프강'), k9Rule: w('s09', '규칙을'), essenceEnd: sc('essence').end,
    // stairs
    s10: S('s10').start, s10Stair: w('s10', '계단으로'), s10One: w('s10', '한'), s10Spin: w('s10', '스핀이라는'), s10Opp: w('s10', '반대인'), s10Two: w('s10', '둘까지만'),
    s11: S('s11').start, s11Desk: w('s11', '책상을'), s11Low: w('s11', '낮은'), s11Full: w('s11', '차'), stairsEnd: sc('stairs').end,
    // press
    p12: S('s12').start, p12Press: w('s12', '눌러'), p12Over: w('s12', '겹치기'), p12More: w('s12', '더'), p12End: S('s12').end,
    p13: S('s13').start, p13Full: w('s13', '빈자리가'), p13Some: w('s13', '일부'), p13Up: w('s13', '올라가야'), p13End: S('s13').end,
    p14: S('s14').start, p14Steep: w('s14', '가파르게'), p14Soar: w('s14', '치솟고'), p14Slope: w('s14', '오르막이'), p14Force: w('s14', '밀어내는'), p14End: S('s14').end,
    p15: S('s15').start, p15Bit: w('s15', '조금만'), p15Times: w('s15', '몇'), p15Big: w('s15', '커져서'), p15Stop: w('s15', '멈춥니다'), pressEnd: sc('press').end,
    // norule
    n16: S('s16').start, n16If: w('s16', '없다면'), n16Fall: w('s16', '낮은'), n16Pile: w('s16', '몰리고'), n16Vol: w('s16', '부피를'), n16End: S('s16').end,
    n17: S('s17').start, n17Thanks: w('s17', '덕분에'), n17Not: w('s17', '무너지지'), n17Proof: w('s17', '증명했습니다'), noruleEnd: sc('norule').end,
    // star
    t18: S('s18').start, t18Star: w('s18', '별도'), t18Earth: w('s18', '지구만'), t18Pressed: w('s18', '눌린'), t18WD: w('s18', '백색왜성은'), t18Hold: w('s18', '버텨'), starEnd: sc('star').end,
    // neutrino
    u19: S('s19').start, u19Charge: w('s19', '전하가'), u19Kind: w('s19', '종류도'), u19Nu: w('s19', '중성미자는'), u19Pass: w('s19', '그대로'), nuEnd: sc('neutrino').end,
    // close
    q20: S('s20').start, q20Full: w('s20', '이미'), q20No: w('s20', '없기'), end: tl.duration,
  };
  // 훅의 거리: 넓게 떨어진 구름이 다가와 빠르게 겹치다 멈춘다(끝이 갈수록 느려짐 — 힘이 가파르게 커지므로), 돌아갈 때 다시 벌어진다
  p.dHook = t => t < p.hBack[0] ? D_STOP + (0.66 - D_STOP) * Math.pow(1 - clamp((t - p.hPress[0]) / (p.hPress[1] - p.hPress[0])), 2.4) : D_STOP + 0.2 * sm((t - p.hBack[0]) / 0.7);
  // 구름 장면: 손 구름이 다가가 스며들 듯 겹친다(생각해 보는 그림)
  const cd = [[p.c5Hand - 0.4, 0.72], [p.c5Seep - 0.2, 0.52], [p.c5Over + 0.7, 0.42], [p.cloudEnd - 0.2, 0.44]];
  p.dCloud = t => track(cd, t);
  // 전하 장면: 가만히 마주 본 두 원자 — 거리가 천천히 오간다(막대 두 개가 같이 늘고 줄어든다)
  const e0 = p.e6 - 0.6;
  p.dCharge = t => 0.44 + 0.08 * sm((t - e0) / 1.2) - 0.05 * (0.5 - 0.5 * Math.cos(Math.max(0, t - e0 - 1.2) * 1.25));
  // 누르기 장면(가장 중요): 거리 하나가 모든 것을 정한다
  const T = [[p.p12Press - 0.3, D_FAR], [p.p12Over + 0.1, 0.49], [p.p12More, 0.455], [p.p12End + 0.2, 0.447], [p.p13Some - 0.1, 0.44], [p.p13Up + 0.3, 0.418], [p.p13End + 0.4, 0.414],
    [p.p14Steep - 0.1, 0.405], [p.p14Soar + 0.6, 0.381], [p.p14Force + 0.6, 0.378], [p.p14End + 0.1, 0.379], [p.p15 + 0.1, 0.418]];
  // 마지막: 0.418 → 0.402 → 0.386 → 0.370 세 번에 나눠 조금씩 더(힘 1 : 1.7 : 2.9 : 5)
  p.nudge = [p.p15Bit + 0.1, p.p15Times - 0.1]; p.nudge.push(Math.max(p.p15Big + 0.1, p.nudge[1] + 1.0));
  T.push([p.nudge[0], 0.418], [p.nudge[0] + 0.55, 0.402], [p.nudge[1], 0.402], [p.nudge[1] + 0.55, 0.386], [p.nudge[2], 0.386], [p.nudge[2] + 0.8, D_STOP]);
  p.dPress = t => track(T, t);
  p.ghosts = [[p.nudge[0], 0.418], [p.nudge[0] + 0.55, 0.402], [p.nudge[1] + 0.55, 0.386], [p.nudge[2] + 0.8, D_STOP]];
  p.pressT = T;
  // 칸에서 막히는 순간(첫 번째 · 두 번째 시도) — 배타 장면
  p.tries = [p.k8Same + 0.5, p.k8No + 0.1, p.k9Push + 0.15];
  // 규칙을 껐다 켜기
  p.ruleOff = p.n16If; p.fall = [p.n16Fall - 0.2, p.n16Pile + 0.5]; p.shrink = [p.n16Pile, p.n16Vol + 0.9]; p.ruleOn = p.n17Thanks - 0.1; p.rise = [p.n17Thanks, p.n17Not + 0.2]; p.grow = [p.n17Thanks + 0.4, p.n17Not + 0.8];
  // 별의 반지름(지구 = 1): 큰 별이 눌려 지구만 한 크기에서 멈춘다
  const rt = [[p.t18Star, 1.5], [p.t18Pressed + 0.3, 1.1], [p.t18WD + 0.5, 1.0]];
  p.starR = t => track(rt, t);
  CACHE = {tl, p};
  return p;
}

/** 거리 표에서 d 가 처음으로 값 v 아래로 내려가는 시각(소리용). */
function when(f, v, a, b) { for (let t = a; t < b; t += 0.01) if (f(t) <= v) return t; return b; }

/** 소리 사건(설명용 합성음 — 녹음 아님, 700 Hz 아래). 장면과 같은 시각에서 만든다. */
export function sounds(p) {
  const ev = [];
  const add = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  const pitch = d => Math.round(150 + 330 * Math.min(1, energy(d)));     // 에너지 → 음높이(누르기 장면 내내 같은 대응)
  // hook
  add('h_down', 0.0, 'whoosh', {dur: 0.42, f_start: 420, f_end: 160, q: 1.2, gain_db: -21}, '손이 내려온다(첫 소리)');
  add('h_land', p.hLand, 'noise', {dur: 0.16, low: 70, high: 320, attack: 0.002, release: 0.13, gain_db: -20}, '손이 책상에 닿아 멈춘다');
  add('h_zoom', p.hZoom[0] + 0.1, 'whoosh', {dur: 0.9, f_start: 160, f_end: 520, q: 1.1, gain_db: -24}, '손끝의 원자로 확대');
  add('h_press', p.hPress[0] + 0.2, 'tone', {freq: 150, dur: p.hPress[1] - p.hPress[0] + 0.3, glide_to: 480, gain_db: -25, attack: 0.1, release: 0.3}, '두 구름이 눌릴수록 에너지가 오른다(오르는 음)');
  add('h_back', p.hBack[0], 'whoosh', {dur: p.hBack[1] - p.hBack[0], f_start: 480, f_end: 170, q: 1.2, gain_db: -28}, '처음 상태로 돌아간다');
  add('h_land2', p.hAgain + 0.35, 'noise', {dur: 0.14, low: 70, high: 300, attack: 0.002, release: 0.11, gain_db: -23}, '손이 다시 책상에 닿아 멈춘다');
  // size
  add('z_pan', p.z2Most, 'tick', {freq: 330, decay: 0.08, gain_db: -26, repeat: 2, interval: 0.16}, '핵과 전자를 저울 두 접시에 올린다');
  add('z_tip', p.z2Nuc, 'tone', {freq: 262, dur: 0.8, glide_to: 131, gain_db: -23}, '저울이 핵 쪽으로 기운다');
  add('z_zoom', p.z3Park + 0.5, 'whoosh', {dur: Math.max(0.8, p.z3Pea + 0.3 - p.z3Park - 0.5), f_start: 160, f_end: 560, q: 1.2, gain_db: -26}, '야구장 한가운데로 다가간다');
  add('z_pea', p.z3Pea + 0.3, 'tick', {freq: 392, decay: 0.1, gain_db: -22}, '콩 한 알');
  add('z_out', p.z3Vol, 'whoosh', {dur: 1.4, f_start: 520, f_end: 170, q: 1.2, gain_db: -27}, '다시 야구장 전체로 물러난다');
  // cloud
  add('c_fill', p.c4Empty, 'noise', {dur: p.c4Cloud + 0.9 - p.c4Empty, low: 220, high: 640, attack: 0.6, release: 0.6, gain_db: -32}, '핵 둘레가 점 구름으로 차오른다');
  add('c_near', p.c5Hand, 'tone', {freq: 165, dur: p.c5Over + 0.6 - p.c5Hand, glide_to: 247, gain_db: -29, attack: 0.3, release: 0.4}, '두 구름이 다가가 스며들 듯 겹친다');
  // charge
  add('e_push', p.e6Push, 'tick', {freq: 294, decay: 0.12, gain_db: -23, repeat: 3, interval: 0.28}, '전자끼리 밀어내는 화살표');
  add('e_plus', p.e7Plus, 'tone', {freq: 196, dur: 0.6, gain_db: -26}, '핵의 양전하');
  add('e_pull', p.e7Pull, 'tone', {freq: 247, dur: 0.8, glide_to: 175, gain_db: -24}, '상대 핵이 전자를 끌어당기는 화살표');
  // essence
  p.tries.forEach((t, k) => add('k_block' + k, t, 'custom', {gain_db: -21, layers: [{kind: 'noise', params: {dur: 0.1, low: 90, high: 420, attack: 0.002, release: 0.08}}, {kind: 'tone', params: {freq: 220, dur: 0.3, glide_to: 165, gain_db: -6}}]}, '같은 상태의 칸에 들어가려던 두 번째 전자가 막힌다'));
  for (let k = 0; k < 4; k++) add('k_seat' + k, p.k9Year + 0.35 + k * 0.42, 'tick', {freq: [220, 262, 294, 330][k], decay: 0.12, gain_db: -25}, '칸마다 전자 하나씩');
  // stairs
  for (let k = 0; k < 5; k++) add('s_step' + k, p.s10Stair - 0.25 + k * 0.13, 'tick', {freq: 165 + k * 40, decay: 0.08, gain_db: -27}, `에너지 계단 ${k + 1}번째 칸`);
  add('s_e1', p.s10One + 0.35, 'tick', {freq: 262, decay: 0.12, gain_db: -23}, '첫 전자가 맨 아래 칸에');
  add('s_flip', p.s10Opp - 0.1, 'tone', {freq: 330, dur: 0.4, glide_to: 220, gain_db: -26}, '둘째 전자의 스핀이 뒤집힌다');
  add('s_e2', p.s10Opp + 0.55, 'tick', {freq: 262, decay: 0.12, gain_db: -23}, '스핀이 반대인 전자가 같은 칸에');
  add('s_e3', p.s10Two + 0.45, 'tick', {freq: 330, decay: 0.12, gain_db: -23}, '셋째 전자는 둘째 칸으로');
  for (let k = 0; k < 6; k++) add('s_fill' + k, p.s11Low - 0.5 + k * 0.16, 'tick', {freq: [165, 165, 205, 205, 245, 245][k], decay: 0.1, gain_db: -26}, '낮은 칸이 전자로 찬다');
  // press — 같은 거리 d 에서: 겹치기 시작, 칸을 올라감, 에너지가 오름, 세 번 더 누름
  add('p_near', p.p12Press, 'tone', {freq: 150, dur: Math.max(0.8, p.p12Over + 0.4 - p.p12Press), glide_to: pitch(0.47), gain_db: -28, attack: 0.3, release: 0.3}, '손 구름이 내려온다');
  HOPS.slice(0, 2).forEach(([e0, wd], k) => { const t = when(tt => -energy(p.dPress(tt)), -(e0 + wd / 2), p.p12, p.p15); add('p_hop' + k, t, 'tick', {freq: [330, 415][k], decay: 0.16, click: 0.6, gain_db: -19}, '전자가 한 칸 위로 올라간다'); });
  add('p_soar', p.p14Steep - 0.1, 'tone', {freq: pitch(0.405), dur: p.p14Soar + 0.7 - p.p14Steep, glide_to: pitch(0.381), gain_db: -23, attack: 0.08, release: 0.3}, '에너지가 가파르게 치솟는다(오르는 음)');
  add('p_push', p.p14Force, 'tone', {freq: pitch(0.379), dur: 0.9, gain_db: -26, attack: 0.05, release: 0.4}, '밀어내는 힘');
  p.nudge.forEach((t, k) => add('p_nudge' + k, t + 0.1, 'tone', {freq: pitch([0.418, 0.402, 0.386][k]), dur: [0.55, 0.55, 0.9][k], glide_to: pitch([0.402, 0.386, 0.37][k]), gain_db: [-28, -26, -24][k], attack: 0.03, release: 0.2}, `조금 더 누를 때마다 힘이 몇 배로(${k + 1})`));
  add('p_stop', p.nudge[2] + 0.95, 'noise', {dur: 0.16, low: 70, high: 300, attack: 0.002, release: 0.13, gain_db: -21}, '손이 멈춘다');
  // norule
  add('n_off', p.ruleOff, 'tick', {freq: 165, decay: 0.15, gain_db: -22}, '배타 원리를 껐다고 가정');
  for (let k = 0; k < 4; k++) add('n_fall' + k, p.fall[0] + 0.35 + k * 0.22, 'tick', {freq: 300 - k * 45, decay: 0.09, gain_db: -23}, '전자가 맨 아래 칸으로 떨어진다');
  add('n_shrink', p.shrink[0], 'tone', {freq: 294, dur: p.shrink[1] - p.shrink[0], glide_to: 98, gain_db: -25}, '물질 덩어리가 줄어든다(내려가는 음)');
  add('n_on', p.ruleOn, 'tick', {freq: 330, decay: 0.15, gain_db: -21}, '배타 원리를 다시 켠다');
  add('n_grow', p.grow[0], 'tone', {freq: 98, dur: p.grow[1] - p.grow[0], glide_to: 262, gain_db: -26}, '부피가 돌아온다');
  // star
  add('t_press', p.t18Star, 'tone', {freq: 220, dur: p.t18WD + 0.5 - p.t18Star, glide_to: 110, gain_db: -27, attack: 0.3, release: 0.4}, '별이 눌려 지구만 해진다');
  add('t_hold', p.t18Hold, 'tone', {freq: 165, dur: 1.2, gain_db: -25, attack: 0.05, release: 0.5}, '전자들이 버틴다');
  // neutrino
  for (let k = 0; k < 6; k++) add('u_nu' + k, p.u19 + 0.5 + k * 0.9, 'whoosh', {dur: 0.5, f_start: 560, f_end: 260, q: 2.2, gain_db: -30}, '중성미자가 그대로 지나간다');
  // close
  add('q_land', p.q20 + 0.9, 'noise', {dur: 0.15, low: 70, high: 300, attack: 0.002, release: 0.12, gain_db: -22}, '손이 책상 위에 놓인다');
  add('q_end', p.q20Full, 'tone', {freq: 165, dur: 3.0, gain_db: -30, attack: 0.6, release: 1.2}, '맺음');
  return ev;
}
