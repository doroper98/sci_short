// 97 양자 도약 — 같은 시계(PLAN.md 3절). 장면의 사건 시각을 타임라인에서 한 번 계산한다. 화면(scenes_a·scenes_b)과 소리(make_sound.mjs)가 이것만 읽는다.
// plan(tl) 은 순수 함수다(같은 타임라인 → 같은 계획). 시각은 숫자로 박지 않고 문장·낱말 시각(tts 표기)에서 계산한다.
// 이 파일은 제작 세션이 썼다. 작업자는 고치지 않는다 — 시각을 바꿔야 하면 까닭과 함께 보고한다.
import * as M from './model.mjs';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, q) => a + (b - a) * q;
const CACHE = new WeakMap();

// 시간 배율·단순화 칩
export const CHIP = {
  slow: '아주 느리게 · 파장과 출렁임 횟수는 줄임',
  show: '머물 수 있는 모양을 차례로 보임',
};
// 에너지 값 ↔ 소리의 높이(같은 자): 첫째 220 Hz, 둘째 330 Hz, 셋째 440 Hz
export const PITCH = {1: 220, 2: 330, 3: 440};

// ---- hook 의 확대: 관의 배율 s(t) = exp(ZK·t) (0초에 1, 1초에 3.7, 2초에 13.5)
export const ZK = 1.3;
export const tubeScale = (t, tEnd = 2.3) => Math.exp(ZK * clamp(t, 0, tEnd));

export function plan(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const warned = new Set();
  const S = id => tl.sentence(id), sc = id => tl.scene(id);
  const w = (id, word, frac = 0.5) => {
    try { return tl.wordStart(id, word); } catch (e) {
      const s = S(id); if (!warned.has(id + word)) { warned.add(id + word); console.warn(`[plan] ${id} 에서 낱말 "${word}" 를 찾지 못해 문장의 ${Math.round(frac * 100)}% 자리로 대신합니다`); }
      return lerp(s.start, s.end, frac);
    }
  };
  const P = {duration: tl.duration};

  // ---- hook (s01): 켜진 방전관(결과) → 관 속으로 확대 → 원자 하나, 보어의 그림처럼 전자가 셋째에서 둘째 궤도로 건너뛰며 붉은 빛 → 궤도가 흐려지며 물음
  {
    const s = sc('hook'), tJ = w('s01', '건너뛴다던', 0.5) + 0.45, tQ = w('s01', '없는', 0.82);
    P.hook = {t0: s.start, t1: s.end,
      gas: [2.05, 2.8],                    // 관 속의 빛이 낱낱의 원자로 갈라지며 사라지는 구간(gasA 1 → 0)
      field: [1.5, 3.1],                   // 원자들이 날아가는 구간(z = t − 1.5)
      atomIn: [2.15, 2.85],                // 가운데 원자(궤도·전자·핵)가 커지며 나타남
      a3: 2.2,                             // 전자가 셋째 궤도에 있을 때의 각(rad, t = 0 기준 — M.bohrAngle(3, t, a3))
      jump: tJ, redOut: [tJ, tJ + 2.4],    // 3 → 2 로 건너뜀, 붉은 빛 묶음이 떠남
      ask: tQ, askDur: 0.6,                // 궤도가 점선으로 흐려지기 시작(없는 걸까요?)
    };
  }
  // ---- bohr (s02~s04): 궤도가 다시 또렷해짐 → 궤도 n ↔ 에너지 값 n → 2→1(빛 내놓음) → 빛 흡수 1→2 → 2→1 → 수소의 빛(관측) 위에 계산값
  {
    const s = sc('bohr'), tP = w('s02', '정해진', 0.45), tH1 = w('s02', '건너뛴다고', 0.75) + 0.1, tUp = w('s03', '뛰어오르고', 0.38), tDn = w('s03', '내놓는다는', 0.75);
    const tS = S('s04').start, tC = w('s04', '계산으로', 0.6);
    P.bohr = {t0: s.start, t1: s.end,
      solid: [s.start, s.start + 0.6],                 // 흐려졌던 궤도가 다시 실선으로
      ladderIn: [s.start + 0.2, s.start + 0.8],
      pulse: [tP, tP + 0.4, tP + 0.8], pulseDur: 0.45, // 궤도 1·2·3 과 사다리의 첫째·둘째·셋째가 함께 강조
      hop1: tH1, out1: [tH1, tH1 + 1.2],               // 2 → 1, 자외선 묶음이 떠남
      uvIn: [tUp - 1.3, tUp], up: tUp,                 // 자외선 묶음이 들어와 닿음 → 1 → 2
      down: tDn, out2: [tDn, tDn + 1.2],               // 2 → 1, 자외선 묶음이 떠남
      strip: tS, stripIn: [tS, tS + 0.4],              // 스펙트럼 띠(수소)와 눈금
      lines: M.BALMER.map((b, k) => tS + 0.35 + 0.22 * k),   // 관측한 선이 하나씩 켜짐(656 → 410)
      calc: M.BALMER.map((b, k) => tC + 0.2 * k), calcDur: 0.3,   // 계산값 세모가 선 위로 내려앉음 + 사다리의 n → 2 화살표
    };
  }
  // ---- cloud (s05~s06): 도는 알갱이 → 퍼진 구름, 궤도가 사라지고 에너지 값(사다리)은 남음
  {
    const s = sc('cloud'), tD = w('s05', '알갱이가', 0.65), tG = w('s06', '사라진', 0.02) + 0.1, tK = w('s06', '에너지', 0.65);
    P.cloud = {t0: s.start, t1: s.end,
      stripOut: [s.start, s.start + 0.4],
      dissolve: [tD, tD + 2.6],                        // 전자 알갱이 → 구름, 궤도 실선 → 점선(0.3) — s05 의 끝("구름입니다")까지
      gone: [tG, tG + 0.5, tG + 1.0], goneDur: 0.7,    // 궤도 1·2·3 이 차례로 사라짐
      keep: [tK, tK + 0.55, tK + 1.1], keepDur: 0.7,   // 사다리의 첫째·둘째·셋째가 차례로 강조(그대로 남았다) — s06 의 끝("남았습니다")까지 이어진다
    };
  }
  // ---- shapes (s07~s08): 머물 수 있는 모양을 차례로(겹침 항 없이 섞어 넘김) — 모양이 바뀔 때 사다리의 막대도 그 값으로
  {
    const s = sc('shapes'), s8 = S('s08').start, D = 0.85;
    const fades = [
      {t: S('s07').start + 0.25, from: 1, to: 2}, {t: w('s07', '정해진', 0.5) + 0.2, from: 2, to: 3}, {t: w('s07', '머물 쑤', 0.8) + 0.1, from: 3, to: 1},
      {t: s8 + 0.9, from: 1, to: 2}, {t: s8 + 2.1, from: 2, to: 3}, {t: s.end - 0.95, from: 3, to: 1},
    ].map(f => ({...f, dur: D}));
    P.shapes = {t0: s.start, t1: s.end, fades,
      pulse: [{t: s8 + 0.1, n: 1}, {t: s8 + 0.9 + D, n: 2}, {t: s8 + 2.1 + D, n: 3}], pulseDur: 0.5,   // 모양마다 에너지가 정해져 있다
      orbital: w('s08', '오비탈이라고', 0.72),
    };
  }
  // ---- absorb (s09~s12): 에너지 차이 10.2 eV → 꼭 맞는 빛(자외선)이 들어옴 → 구름이 출렁이며 1s → 2p → 건너뛴 것이 아님 → 들뜬 상태
  {
    const s = sc('absorb'), A0 = S('s10').start - 0.6, A1 = w('s10', '바뀝니다', 0.86) + 0.2, tGap = S('s09').start + 0.2;
    const tGh = w('s11', '건너뛴', 0.2) - 0.1, tGn = w('s11', '구름의', 0.5) + 0.8, tX = w('s12', '들뜬', 0.55);
    P.absorb = {t0: s.start, t1: s.end,
      gap: [tGap, tGap + 0.8], gapText: tGap + 0.5,    // 사다리에 첫째 → 둘째 화살표와 '10.2 eV'
      A: [A0, A1],                                     // 흡수 창: 이 동안 빛이 핵에 닿고, 구름이 섞여 출렁인다
      first: A0 - M.ATOM.x / M.C_PX,                   // 빛의 머리가 화면 왼쪽 끝에 들어오는 때
      chip: [A0 - M.ATOM.x / M.C_PX - 0.2, A1 + 0.5],
      ghost: [tGh, tGh + 0.5, tGh + 1.3, tGh + 1.9],   // 옛 그림(점선 궤도와 건너뛰는 알갱이)이 흐리게 나타남, 건너뜀, 사라지기 시작, 끝
      gain: tGn, gainPulse: tGn + 0.3,                 // 큰 숫자 '+10.2 eV', 사다리 둘째 강조
      excited: tX, redraw: [S('s12').start, S('s12').start + 0.8],
    };
  }
  // ---- emit (s13~s14): 들뜬 채 머문 시간(평균 1.6 ns) → 출렁이며 2p → 1s, 자외선이 떠남 → 차이의 크기 ↔ 빛의 색(파장)
  {
    const s = sc('emit'), E0 = w('s13', '머물지', 0.52) - 0.45, E1 = S('s13').end - 0.1, tCmp = w('s14', '차이의', 0.55);
    P.emit = {t0: s.start, t1: s.end,
      timer: [S('s13').start, E0],                     // 큰 숫자가 0.0 → 1.6 ns 로 오름
      E: [E0, E1],                                     // 방출 창
      numOut: E1 + 0.6,
      gapAt: S('s14').start,                           // 사다리에 2 → 1 화살표와 '10.2 eV' 가 굳음
      cmp: [tCmp, tCmp + 0.5],                         // 견줌 두 줄(큰 차이 = 자외선, 작은 차이 = 붉은 빛)이 차례로
    };
  }
  // ---- color (s15~s16): 셋째 → 둘째(3d → 2p), 656 nm 붉은 빛 → 네온·나트륨의 선
  {
    const s = sc('color'), R0 = w('s15', '둘째로', 0.24) - 0.1, R1 = w('s15', '붉은', 0.82) + 0.2, s16 = S('s16').start, tEach = w('s16', '원소마다', 0.6);
    P.color = {t0: s.start, t1: s.end,
      setup: [s.start, s.start + 0.8],                 // 1s → 3d(겹침 항 없이 넘김), 견줌 줄은 사라짐
      stripIn: [s.start + 0.1, s.start + 0.5],
      R: [R0, R1],                                     // 방출 창(3d → 2p)
      num: w('s15', '육백오십육나노미터의', 0.6), numOut: s16 - 0.2,
      hLamp: s16 - 0.25,                               // 수소 줄에 등과 나머지 선(486·434·410)
      neon: w('s16', '네온사인의', 0.02) + 0.1, sodium: w('s16', '나트륨', 0.27), rowDur: 0.9,
      each: [tEach - 0.3, tEach + 0.6, tEach + 1.5], eachDur: 0.9,   // 수소·네온·나트륨 줄의 선이 차례로 한 번 꺼졌다가 왼쪽부터 다시 켜짐(원소마다 다른 선)
      all: tEach + 2.4, allDur: 0.7,                                   // 세 줄의 선이 함께 한 번 굵어짐("만든 색입니다")
    };
  }
  // ---- ending (s17): 한 번 더 2p → 1s → 원자에서 물러나 켜진 방전관으로(hook 의 거꾸로)
  {
    const s = sc('ending'), s17 = S('s17'), Z0 = w('s17', '오가는', 0.55) - 0.4;
    P.ending = {t0: s.start, t1: s.end,
      stripOut: [s.start, s.start + 0.5],
      E: [s17.start + 0.2, s17.start + 2.2],           // 방출 창(2p → 1s)
      Z: [Z0, Z0 + 2.3],                               // 물러남: 관의 배율 exp(ZK·(Z1 − t)) → 1
      closing: s17.start - 0.1,
    };
  }
  CACHE.set(tl, P);
  return P;
}

/**
 * 보어의 그림 속 전자 알갱이: 시각 t 에 어느 궤도 n 의 어느 각(rad)에 있는가. hook 의 건너뜀부터 cloud 에서 구름으로 퍼질 때까지 한 줄로 이어진다.
 * 건너뛸 때 각은 그대로이고 궤도만 바뀐다. 도는 빠르기는 궤도마다 다르다(M.bohrAngle — 한 바퀴 0.9·n³ 초). 자리는 M.ringPos(n, ang).
 */
export function bohrElectron(P, t) {
  const H = [[P.hook.jump, 2], [P.bohr.hop1, 1], [P.bohr.up, 2], [P.bohr.down, 1]], w = n => 2 * Math.PI / (M.BOHR_T1 * n * n * n);
  let ang = P.hook.a3, n = 3, tp = 0;
  for (const [th, nn] of H) { if (t < th) break; ang += w(n) * (th - tp); tp = th; n = nn; }
  return {n, ang: ang + w(n) * (Math.max(0, t) - tp)};
}

// ---- 소리(설명용 합성음): 사건마다 하나. 기본음 700 Hz 아래, 내레이션보다 작게, 음악 없음. 에너지 값이 높을수록 높은 소리(PITCH).
export function sounds(P) {
  const ev = [], T = (id, at, kind, params, means) => ev.push({id, at: +at.toFixed(3), kind, params, means});
  const tick = (id, at, freq, means, g = -30) => T(id, at, 'tick', {freq, decay: 0.06, gain_db: g}, means);
  const tone = (id, at, freq, means, dur = 0.45, g = -28) => T(id, at, 'tone', {freq, dur, wave: 'sine', attack: 0.01, decay: dur * 0.85, harmonics: [1, 0.25], gain_db: g}, means);
  const glide = (id, at, f0, f1, dur, means, g = -31) => T(id, at, 'chirp', {points: [[0, f0, 0], [Math.min(0.15, dur * 0.2), f0, 0.5], [dur * 0.85, f1, 0.5], [dur, f1, 0]], harmonics: [1, 0.3], gain_db: g}, means);
  const h = P.hook, b = P.bohr, c = P.cloud, s = P.shapes, a = P.absorb, e = P.emit, k = P.color, z = P.ending;
  // hook
  T('h_hum', 0.05, 'swell', {freqs: [110, 220], dur: 2.2, attack: 0.05, gain_db: -25}, '켜진 방전관 속으로 들어감 — 첫 소리');
  tick('h_jump', h.jump, 620, '전자가 셋째 궤도에서 둘째로 건너뜀(보어의 그림)');
  glide('h_red', h.jump, PITCH[3], PITCH[2], 1.2, '붉은 빛 묶음이 떠남(셋째 → 둘째)');
  tone('h_ask', h.ask, 185, '궤도가 점선으로 흐려짐 — 물음', 0.6, -30);
  // bohr
  b.pulse.forEach((t, i) => tick(`b_ring${i + 1}`, t, PITCH[i + 1], `궤도 ${i + 1} 과 에너지 값 ${i + 1} 이 함께 강조`, -29));
  tick('b_hop1', b.hop1, 620, '2 → 1 로 건너뜀'); glide('b_out1', b.hop1, PITCH[2], PITCH[1], 0.9, '자외선 묶음이 떠남');
  glide('b_in', b.uvIn[0], PITCH[1], PITCH[2], 1.3, '자외선 묶음이 들어와 닿음'); tick('b_up', b.up, 620, '1 → 2 로 뛰어오름');
  tick('b_down', b.down, 620, '2 → 1 로 내려옴'); glide('b_out2', b.down, PITCH[2], PITCH[1], 0.9, '자외선 묶음이 떠남');
  b.lines.forEach((t, i) => tick(`b_line${i + 1}`, t, [392, 494, 587, 659][i], `수소의 선 ${M.BALMER[i].nm} nm 가 켜짐`, -31));
  b.calc.forEach((t, i) => tick(`b_calc${i + 1}`, t + b.calcDur, [392, 494, 587, 659][i], `계산값이 ${M.BALMER[i].nm} nm 선 위에 내려앉음`, -28));
  // cloud
  T('c_dissolve', c.dissolve[0], 'swell', {freqs: [165, 247], dur: c.dissolve[1] - c.dissolve[0], attack: 0.3, gain_db: -27}, '전자 알갱이가 구름으로 퍼짐');
  c.gone.forEach((t, i) => tick(`c_gone${i + 1}`, t, [330, 277, 233][i], `궤도 ${i + 1} 이 사라짐`, -31));
  c.keep.forEach((t, i) => tone(`c_keep${i + 1}`, t, PITCH[i + 1], `에너지 값 ${i + 1} 은 그대로`, 0.35));
  // shapes
  s.fades.forEach((f, i) => glide(`s_fade${i + 1}`, f.t, PITCH[f.from], PITCH[f.to], f.dur, `모양 ${f.from} → ${f.to}`, -30));
  tone('s_orbital', s.orbital, 294, '이름: 오비탈', 0.6);
  // absorb
  tick('a_gap', a.gap[0] + 0.8, 520, '첫째 → 둘째의 차이 10.2 eV');
  T('a_light', a.A[0], 'chirp', {points: [[0, PITCH[1], 0], [0.5, PITCH[1], 0.45], [a.A[1] - a.A[0] - 0.3, PITCH[2], 0.5], [a.A[1] - a.A[0], PITCH[2], 0]], harmonics: [1, 0.3], gain_db: -30}, '빛을 흡수하는 동안 — 첫째에서 둘째로 올라감');
  tone('a_done', a.A[1], PITCH[2], '구름이 2p 모양이 됨(둘째 에너지)');
  tick('a_ghost', a.ghost[1], 620, '옛 그림의 건너뜀(흐리게)', -34);
  tone('a_gain', a.gain, 392, '큰 숫자 +10.2 eV', 0.4);
  tone('a_excited', a.excited, PITCH[2], '들뜬 상태', 0.6);
  // emit
  glide('e_light', e.E[0], PITCH[2], PITCH[1], e.E[1] - e.E[0], '빛을 내놓으며 둘째에서 첫째로', -30);
  tone('e_done', e.E[1], PITCH[1], '원래 모양(1s)으로 돌아옴');
  tick('e_gap', e.gapAt + 0.1, 520, '둘째 → 첫째의 차이 10.2 eV');
  tone('e_cmp1', e.cmp[0], 587, '큰 차이 → 짧은 파장(자외선)', 0.3, -30); tone('e_cmp2', e.cmp[1], 262, '작은 차이 → 긴 파장(붉은 빛)', 0.45, -29);
  // color
  glide('k_setup', k.setup[0], PITCH[1], PITCH[3], 0.8, '셋째 에너지의 모양(3d)으로', -31);
  glide('k_red', k.R[0], PITCH[3], PITCH[2], k.R[1] - k.R[0], '붉은 빛을 내놓으며 셋째에서 둘째로', -30);
  tone('k_done', k.R[1], PITCH[2], '2p 모양이 됨, 656 nm 선이 다 켜짐');
  tone('k_neon', k.neon, 349, '네온의 선들', 0.5); tone('k_sodium', k.sodium, 415, '나트륨의 선', 0.5);
  k.each.forEach((t, i) => tick(`k_each${i + 1}`, t + 0.2 * k.eachDur, [392, 440, 494][i], '원소마다 다른 선 — 그 줄의 선이 다시 켜지기 시작', -31));
  tone('k_all', k.all, 330, '세 줄의 선이 함께 굵어짐', 0.5, -30);
  // ending
  glide('z_light', z.E[0], PITCH[2], PITCH[1], z.E[1] - z.E[0], '한 번 더 — 둘째에서 첫째로', -31);
  T('z_out', z.Z[0], 'swell', {freqs: [110, 220], dur: 2.3, attack: 0.6, gain_db: -26}, '원자에서 물러나 켜진 방전관으로');
  T('z_end', z.Z[1], 'swell', {freqs: [110, 220, 330], dur: 1.3, attack: 0.05, gain_db: -26}, '방전관의 빛 — 맺음');
  return ev;
}
