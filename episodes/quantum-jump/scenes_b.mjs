// 97 양자 도약 — 작업자 B 의 장면: absorb(s09~s12) · emit(s13~s14) · color(s15~s16) · ending(s17). PLAN.md 5절 B-1~B-4, 머리글은 4절.
// 시각은 모두 plan(ctx.tl) 에서 읽는다(같은 시계 — 소리도 같은 표를 읽는다). 모든 그림은 t 의 순수 함수(Math.random 없음).
// 빛나는 것(빛의 파동·스펙트럼 선·등·관의 빛·원자의 불빛)만 lit 안에서 그린다(스펙트럼 선·등·관·원자는 kit 이 안에서 처리).
// 전자 구름의 점은 움직이지 않는다 — K.drawCloud 의 짙기만 바뀐다. 원자 장면의 확대·이동은 ending 의 물러남뿐.
// 포스터·머리글·맺음 글·자막·진행 막대는 scenes.mjs 의 overlays 가 그린다.
import * as K from './kit.mjs';
import {plan, CHIP, ZK} from './plan.mjs';
import {easeIn, bump} from '../../pipeline/render/index.mjs';

const {fadeIn, fadeOut, win, clamp, smooth, mix, lit, line, ATOM, LAD} = K;
const M = K.M;
const TAU = Math.PI * 2;

// ---- 공통 조각 -------------------------------------------------------------------------------------
/** 흡수(lo → up) 또는 방출(up → lo) 창 안의 상태. 돌려주는 값 {w: 구름의 짙기, Pup: 위 상태의 확률, q}. */
function absorbState(t, A0, A1) {
  if (t < A0) return {w: M.weights([1, 0, 0]), Pup: 0, q: 0};
  if (t > A1) return {w: M.weights([0, 1, 0]), Pup: 1, q: 1};
  const q = (t - A0) / (A1 - A0), [lo, up, Pup] = M.mixAmp(q);
  return {w: M.weights([lo, up, 0], TAU * M.FREQ.uv * (t - A0) + Math.PI / 2), Pup, q};
}
function emitState(t, E0, E1) {   // 2p → 1s
  if (t < E0) return {w: M.weights([0, 1, 0]), Pup: 1, q: 0};
  if (t > E1) return {w: M.weights([1, 0, 0]), Pup: 0, q: 1};
  const q = (t - E0) / (E1 - E0), [lo, up, Pup] = M.mixAmp(1 - q);
  return {w: M.weights([lo, up, 0], TAU * M.FREQ.uv * (t - E0)), Pup, q};
}
/** 나가는 자외선 묶음(emit·ending). a = 투명도. */
function uvOut(stage, t, E0, E1, a = 1) {
  if (t < E0 || t > E1 + 4.7 || a <= 0.01) return;
  lit(stage, c => K.lightWave(c, {kind: 'uv', t, t0: E0, env: K.envOut(t, E0, E1), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 30, a}));
}
/** 견줌 두 줄(emit 에서 나타나 color 의 준비 동안 사라짐). aA·aB = 두 줄의 투명도. */
const edge = (x0, x1, m = 30) => x => clamp((x - x0) / m) * clamp((x1 - x) / m);
function compareRows(stage, t, aA, aB) {
  const rows = [[aA, '큰 차이 10.2 eV → 자외선(눈에 안 보임)', 1062, 'uv', 1098], [aB, '작은 차이 1.89 eV → 붉은 빛', 1150, 'red', 1188]];
  for (const [a, s, ty, kind, wy] of rows) {
    if (a <= 0.01) continue;
    lit(stage, c => K.lightWave(c, {kind, t, t0: 0, env: edge(70, 690), x0: 70, x1: 690, y: wy, amp: 15, w: 4, a}));
  }
  for (const [a, s, ty] of rows) if (a > 0.01) K.uText(stage, s, 70, ty, {size: 26, weight: 700, color: K.PAL.ink, alpha: a, ...K.so});
}

// ---- B-1. absorb -----------------------------------------------------------------------------------
function absorb(stage, t, p, ctx) {
  const P = plan(ctx.tl).absorb, c = stage.ctx, [A0, A1] = P.A;
  const st = absorbState(t, A0, A1);
  // 구름
  K.drawCloud(stage, st.w);
  // 옛 그림(흐리게): 점선 궤도 1·2 와 건너뛰는 알갱이
  const [g0, g1, g2, g3] = P.ghost, gA = 0.42 * fadeIn(t, g0, 0.3) * fadeOut(t, g2, g3 - g2);
  if (gA > 0.01) {
    K.bohrRing(c, 1, gA, true); K.bohrRing(c, 2, gA, true);
    const ea = Math.min(1, gA * 1.4), ang = 0.9;
    if (t >= g1 && t < g1 + 0.25) {
      const [xa, ya] = M.ringPos(1, ang), [xb, yb] = M.ringPos(2, ang);
      // PLAN 은 한색 점선 — 한색 구름 위에서 보이지 않아 무광 선색으로 긋는다(보고함)
      K.withAlpha(c, ea * (1 - (t - g1) / 0.25), () => line(c, [[xa, ya], [xb, yb]], K.PAL.line, 3, {dash: [6, 8]}));
    }
    const [ex, ey] = M.ringPos(t < g1 ? 1 : 2, ang);
    // 한색 알갱이가 한색 구름 위에서 묻히지 않게 어두운 받침과 무광 테두리를 더한다(보고함)
    K.withAlpha(c, ea, () => { K.circle(c, ex, ey, 12, 'rgba(10,10,12,0.85)'); c.beginPath(); c.arc(ex, ey, 10.5, 0, TAU); c.strokeStyle = K.PAL.line; c.lineWidth = 2; c.stroke(); });
    K.electronBall(c, ex, ey, ea);
  }
  // 들어오는 자외선 — 핵에 닿으며 사라진다
  if (t >= P.first && t <= A1) lit(stage, cc => K.lightWave(cc, {kind: 'uv', t, t0: A0, env: K.envIn(t, A0, A1), x0: 0, x1: ATOM.x, amp: 30}));
  K.nucleus(c);
  // 사다리
  const inRedraw = t >= P.redraw[0] && t <= P.redraw[1];
  const aq = inRedraw ? clamp((t - P.redraw[0]) / (P.redraw[1] - P.redraw[0])) : clamp((t - P.gap[0]) / (P.gap[1] - P.gap[0]));
  K.ladder(stage, {
    pop: [1 - st.Pup, st.Pup, 0],
    pulse: [0, Math.max(bump((t - P.gainPulse) / 0.5), bump((t - P.excited) / 0.5)), 0],
    arrows: [{from: 1, to: 2, q: aq}],
    gapText: {from: 1, to: 2, text: '10.2 eV', a: fadeIn(t, P.gapText, 0.3)},
  });
  // 큰 숫자·칩
  K.bigNumber(stage, '+10.2 eV', 390, 1140, {sub: '흡수한 빛의 에너지만큼', alpha: fadeIn(t, P.gain, 0.35) * fadeOut(t, P.t1 - 0.5, 0.4)});
  K.chip(stage, CHIP.slow, 300, 462, {alpha: win(t, P.chip[0], P.chip[1], 0.3)});
}

// ---- B-2. emit -------------------------------------------------------------------------------------
function emit(stage, t, p, ctx) {
  const P = plan(ctx.tl).emit, c = stage.ctx, [E0, E1] = P.E;
  const st = emitState(t, E0, E1);
  K.drawCloud(stage, st.w);
  uvOut(stage, t, E0, E1);
  K.nucleus(c);
  const arrows = [{from: 1, to: 2, q: 1, a: fadeOut(t, P.t0, 0.4)}];
  if (t >= E0) arrows.push({from: 2, to: 1, q: clamp(st.q)});
  arrows.push({from: 3, to: 2, q: clamp((t - P.cmp[1]) / 0.5), x: LAD.ax + 34});
  K.ladder(stage, {pop: [1 - st.Pup, st.Pup, 0], arrows, gapText: {from: 1, to: 2, text: '10.2 eV'}});
  // 머문 시간의 시계
  const ns = (M.LIFE_2P_NS * clamp((t - P.timer[0]) / (P.timer[1] - P.timer[0]))).toFixed(1) + ' ns';
  K.bigNumber(stage, ns, 390, 1140, {sub: '들뜬 채로 머문 시간 · 평균 1.6 ns', alpha: fadeIn(t, P.timer[0], 0.3) * fadeOut(t, P.numOut, 0.4)});
  K.chip(stage, CHIP.slow, 300, 462, {alpha: win(t, P.t0 + 0.3, E1 + 0.5, 0.3)});
  compareRows(stage, t, fadeIn(t, P.cmp[0], 0.4), fadeIn(t, P.cmp[1], 0.4));
}

// ---- B-3. color ------------------------------------------------------------------------------------
/** 띠 세 줄(color·ending). so = 전체 투명도. */
function colorStrips(stage, t, P, Pup656, so = 1) {
  const aS = fadeIn(t, P.stripIn[0], 0.4) * so;
  // 줄 k 의 선이 한 번 꺼졌다가(0.3) 왼쪽부터 차례로 다시 켜진다(P.each[k] 부터 P.eachDur 동안, f = 그 줄 안에서의 자리 0..1) → [밝기 곱, 굵기].
  // 끝에 세 줄이 함께 한 번 굵어진다(P.all). 선만 굵어지는 것으로는 2초 넘게 멈춘 듯 보였다(제작 세션이 고침).
  const all = bump((t - P.all) / P.allDur);
  const re = (k, f) => {
    const u = (t - P.each[k]) / P.eachDur; if (u <= 0 || u >= 1) return [1, 4 + 3 * all];
    const v = u - 0.2 - 0.55 * clamp(f);
    return [1 - 0.7 * smooth(u / 0.15) * (1 - smooth(v / 0.2)), 4 + 3 * Math.max(all, bump(v / 0.3))];
  };
  const ln = (k, nm, a, f) => { const [m, w] = re(k, f); return [nm, a * m, w]; };
  const h = [ln(0, M.NM32, Pup656, 1), ...M.BALMER.slice(1).map((b, k) => ln(0, b.nm, fadeIn(t, P.hLamp + 0.12 * k, 0.3), (b.nm - 410) / 246))];
  K.stripRow(stage, 0, '수소', h, {a: aS, lamp: K.LAMP.h, lampA: fadeIn(t, P.hLamp, 0.4)});
  const ne = M.NEON.map(([nm, I]) => ln(1, nm, (0.5 + 0.5 * Math.min(1, I / 300)) * fadeIn(t, P.neon + 0.15 + P.rowDur * (nm - 585) / 121, 0.2), (nm - 585) / 121));
  K.stripRow(stage, 1, '네온', ne, {a: fadeIn(t, P.neon, 0.35) * so, lamp: K.LAMP.ne});
  const na = M.SODIUM.map(([nm], i) => ln(2, nm, fadeIn(t, P.sodium + 0.2, 0.25), i));
  K.stripRow(stage, 2, '나트륨', na, {a: fadeIn(t, P.sodium, 0.35) * so, lamp: K.LAMP.na});
  K.stripAxis(stage, aS);
}
function colorState(t, P) {   // 구름의 짙기와 사다리의 pop, 656 nm 선의 밝기
  const [R0, R1] = P.R;
  if (t < R0) {
    const qs = smooth((t - P.setup[0]) / 0.8);
    return {w: M.weights([Math.sqrt(1 - qs), 0, Math.sqrt(qs)]), pop: [1 - qs, 0, qs], qs, q: 0, line656: 0};
  }
  if (t > R1) return {w: M.weights([0, 1, 0]), pop: [0, 1, 0], qs: 1, q: 1, line656: 1};
  const q = (t - R0) / (R1 - R0), [lo, up, Pup] = M.mixAmp(1 - q);
  return {w: M.weights([0, lo, up], Math.PI / 2, TAU * M.FREQ.red * (t - R0)), pop: [0, 1 - Pup, Pup], qs: 1, q, line656: 1 - Pup};
}
function color(stage, t, p, ctx) {
  const P = plan(ctx.tl).color, c = stage.ctx, [R0, R1] = P.R;
  const st = colorState(t, P), fade = 1 - st.qs;
  K.drawCloud(stage, st.w, 1, {yMax: 1138});
  if (t >= R0 && t <= R1 + 4.7) lit(stage, cc => K.lightWave(cc, {kind: 'red', t, t0: R0, env: K.envOut(t, R0, R1), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 34}));
  K.nucleus(c);
  const arrows = [], o = {pop: st.pop, arrows};
  if (fade > 0.01) {   // 앞 장면의 화살표 둘과 '10.2 eV' 가 사라짐
    arrows.push({from: 2, to: 1, q: 1, a: fade}, {from: 3, to: 2, q: 1, x: LAD.ax + 34, a: fade});
    o.gapText = {from: 1, to: 2, text: '10.2 eV', a: fade};
  }
  if (t >= R0) { arrows.push({from: 3, to: 2, q: clamp(st.q)}); o.gapText = {from: 3, to: 2, text: '1.89 eV', a: fadeIn(t, R0, 0.4)}; }
  K.ladder(stage, o);
  colorStrips(stage, t, P, st.line656);
  K.bigNumber(stage, '656 nm', 190, 590, {sub: '붉은 빛의 파장', color: mix(K.RED, '#FFFFFF', 0.25), alpha: fadeIn(t, P.num, 0.35) * fadeOut(t, P.numOut - 0.4, 0.4)});
  K.chip(stage, CHIP.slow, 300, 462, {alpha: win(t, R0 - 0.6, R1 + 0.5, 0.3)});
  if (fade > 0.01) compareRows(stage, t, fade, fade);
}

// ---- B-4. ending -----------------------------------------------------------------------------------
function ending(stage, t, p, ctx) {
  const PP = plan(ctx.tl), P = PP.ending, PC = PP.color, c = stage.ctx, [E0, E1] = P.E, [Z0, Z1] = P.Z, u = t - Z0;
  const so = fadeOut(t, P.stripOut[0], 0.5), st = emitState(t, E0, E1);
  // 방전관과 원자들(물러남) — 구름보다 뒤
  if (u >= 0.5) K.tube(stage, Math.exp(ZK * Math.max(0, Z1 - t)), 1, 1, smooth((u - 0.5) / 0.75));
  if (u >= 0 && u <= 1.5) K.atomField(stage, 1.6 * (1 - u / 1.5), fadeIn(t, Z0 + 0.1, 0.4) * fadeOut(t, Z0 + 1.1, 0.4), t);
  // 구름과 핵: 물러나며 줄어듦(이 편에서 원자 그림을 줄이는 유일한 곳)
  if (u < 0.7) {
    const k = u < 0 ? 1 : 1 - easeIn(u / 0.7);
    if (k > 0.002) {
      c.save(); c.translate(ATOM.x, ATOM.y); c.scale(k, k); c.translate(-ATOM.x, -ATOM.y);
      K.drawCloud(stage, st.w, 1, {yMax: 1138});
      K.nucleus(c);
      c.restore();
    }
  }
  uvOut(stage, t, E0, E1, fadeOut(t, Z0 - 0.2, 0.4));
  // 사다리
  const arrows = [{from: 3, to: 2, q: 1, a: so}];
  if (t >= E0) arrows.push({from: 2, to: 1, q: clamp(st.q)});
  // 사다리 판의 위 끝(y 444~540)은 맺음 글 자리(y 232~522)와 겹친다 — 맺음 글이 나타나는 만큼(overlays 와 같은 식) 그 부분만 흐리게 한다(보고함).
  const lo = {a: fadeOut(t, Z0 - 0.3, 0.4), pop: [1 - st.Pup, st.Pup, 0], arrows, gapText: {from: 3, to: 2, text: '1.89 eV', a: so}}, ac = fadeIn(t, P.closing, 0.5), CUT = 540;
  c.save(); c.beginPath(); c.rect(0, CUT, K.W, K.H - CUT); c.clip(); K.ladder(stage, lo); c.restore();
  if (ac < 0.99) { c.save(); c.beginPath(); c.rect(0, 0, K.W, CUT); c.clip(); K.ladder(stage, {...lo, a: lo.a * (1 - ac)}); c.restore(); }
  if (so > 0.01) colorStrips(stage, t, PC, 1, so);
}

export const scenesB = {absorb, emit, color, ending};

export function titlesB(tl) {
  const P = plan(tl), a = P.absorb, e = P.emit, k = P.color;
  return {
    absorb: [
      [-Infinity, '첫째와 둘째의 에너지 차이', '꼭 맞는 빛이 들어오면'],
      [a.A[0] + 0.3, '설명 모형 · 흡수하는 동안', '빛의 진동에 맞춰 출렁인다'],
      [a.ghost[0] - 0.2, '궤도를 건너뛴 것이 아니다', '구름의 모양과 에너지가 바뀌었다'],
      [a.excited - 0.2, '에너지가 높아진 상태', '들뜬 상태'],
    ],
    emit: [
      [-Infinity, '들뜬 상태는 오래 머물지 못한다', '빛을 내놓고 돌아온다'],
      [e.gapAt - 0.2, '에너지 차이가 빛의 색을 정한다', '차이가 클수록 파장이 짧다'],
    ],
    color: [
      [-Infinity, '수소 · 셋째에서 둘째로', '언제나 656 nm 붉은 빛'],
      [k.hLamp, '원소마다 에너지 차이가 다르다', '그래서 빛의 색도 다르다'],
    ],
    ending: [[-Infinity, '원소마다 에너지 차이가 다르다', '그래서 빛의 색도 다르다']],
  };
}
