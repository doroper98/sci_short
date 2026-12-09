// 97 양자 도약 — 작업자 A 의 장면: hook(s01) · bohr(s02~s04) · cloud(s05~s06) · shapes(s07~s08) (PLAN.md 5절 A-1~A-4).
// 같은 시계: plan.mjs 의 plan(tl) → 사건 시각. 그리기는 kit.mjs 의 부품만 쓴다(PLAN.md 가 적은 인자 그대로).
// 빛나는 것(lit)은 빛의 파동·방전관의 빛·스펙트럼 선·원자의 불빛뿐(뒤의 셋은 kit 이 안에서 처리). 전자·구름·핵·궤도 선·사다리·글자는 무광.
// 장면 함수는 t 만의 함수다(누적 상태·Math.random 없음). 전자 구름의 점은 움직이지 않는다(K.drawCloud 만).
import * as K from './kit.mjs';
import {plan, bohrElectron, CHIP, tubeScale} from './plan.mjs';
import {easeOut} from '../../pipeline/render/index.mjs';

const {ATOM, LAD, PAL, fadeIn, fadeOut, win, clamp, lerp, smooth} = K;
const bump = u => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u));
const LIGHT_TAIL = 4.7;   // 나가는 빛 묶음이 창 끝 뒤 화면을 다 빠져나가는 데 걸리는 시간(핵 → x 1080, 690 px / 150 px/s ≈ 4.6초)

/** 전자가 건너뛰는 순간: 같은 각의 출발 궤도 자리 → 도착 궤도 자리를 잇는 한색 점선(0.25초 동안 투명도 1 → 0). */
function hopLink(c, P, tj, from, to, t, a = 1) {
  const u = (t - tj) / 0.25; if (u < 0 || u > 1) return;
  const ang = bohrElectron(P, tj).ang, [x0, y0] = K.M.ringPos(from, ang), [x1, y1] = K.M.ringPos(to, ang);
  K.withAlpha(c, a * (1 - u), () => K.line(c, [[x0, y0], [x1, y1]], PAL.cool, 3, {dash: [6, 8]}));
}
/** 보어의 그림에서 건너뛰는 순간 목록 [시각, 출발, 도착] — bohrElectron 의 순서와 같다. */
const hops = P => [[P.hook.jump, 3, 2], [P.bohr.hop1, 2, 1], [P.bohr.up, 1, 2], [P.bohr.down, 2, 1]];
const popOf = n => [n === 1 ? 1 : 0, n === 2 ? 1 : 0, n === 3 ? 1 : 0];

/** hook 의 붉은 빛 묶음(3 → 2). hook 이 끝날 때 아직 화면 가운데를 지나고 있어 bohr 에서도 다 빠져나갈 때까지 이어 그린다. */
function hookRed(stage, H, t) {
  if (t < H.jump || t > H.redOut[1] + LIGHT_TAIL) return;
  K.lit(stage, c => K.lightWave(c, {kind: 'red', t, t0: H.jump, env: K.envOut(t, H.redOut[0], H.redOut[1]), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 34}));
}

// ===================================================================================== A-1 hook (s01)
function hook(stage, t, p, ctx) {
  const PA = plan(ctx.tl), P = PA.hook, c = stage.ctx;
  // 1. 켜진 방전관 — 0초부터 확대(배율 exp(1.3·t)), 관 속의 빛이 낱낱의 원자로 갈라지며 사라진다
  if (t < P.gas[1]) K.tube(stage, tubeScale(t), 1, 1, 1 - smooth((t - P.gas[0]) / (P.gas[1] - P.gas[0])));
  // 2. 원자들(관의 빛 = 원자 낱낱의 불빛)
  if (t >= P.field[0] && t <= P.field[1]) K.atomField(stage, t - P.field[0], fadeIn(t, P.field[0] + 0.1, 0.5) * fadeOut(t, P.field[1] - 0.4, 0.4), t);
  // 3. 가운데 원자 하나(보어의 그림) — 커지며 나타남
  if (t >= P.atomIn[0]) {
    const k = easeOut((t - P.atomIn[0]) / (P.atomIn[1] - P.atomIn[0]));
    const qa = smooth((t - P.ask) / P.askDur), ringA = 1 - 0.7 * qa, dashed = qa > 0.5;
    c.save(); c.translate(ATOM.x, ATOM.y); c.scale(k, k); c.translate(-ATOM.x, -ATOM.y);
    for (const n of [1, 2, 3]) K.bohrRing(c, n, ringA, dashed);
    const e = bohrElectron(PA, t), [ex, ey] = K.M.ringPos(e.n, e.ang);
    K.electronBall(c, ex, ey, 1 - 0.5 * qa);
    hopLink(c, PA, P.jump, 3, 2, t);
    K.nucleus(c);
    c.restore();
  }
  // 4. 붉은 빛 묶음(셋째 → 둘째)
  hookRed(stage, P, t);
}

// ===================================================================================== A-2 bohr (s02~s04)
function bohr(stage, t, p, ctx) {
  const PA = plan(ctx.tl), P = PA.bohr, c = stage.ctx;
  const qs = smooth((t - P.solid[0]) / 0.6), pl = [0, 1, 2].map(i => bump((t - P.pulse[i]) / P.pulseDur));
  // 궤도·전자
  for (const n of [1, 2, 3]) K.bohrRing(c, n, lerp(0.3, 1, qs), qs < 0.5, 2.5 + 3.5 * pl[n - 1]);
  const e = bohrElectron(PA, t), [ex, ey] = K.M.ringPos(e.n, e.ang);
  K.electronBall(c, ex, ey, lerp(0.5, 1, qs));
  for (const [tj, from, to] of hops(PA).slice(1)) hopLink(c, PA, tj, from, to, t);
  // 빛의 파동(모두 lit)
  hookRed(stage, PA.hook, t);
  K.lit(stage, cc => {
    for (const W of [P.out1, P.out2]) if (t >= W[0] && t <= W[1] + LIGHT_TAIL)
      K.lightWave(cc, {kind: 'uv', t, t0: W[0], env: K.envOut(t, W[0], W[1]), x0: ATOM.x, x1: 1080, phase0: Math.PI, amp: 30});
    if (t >= P.uvIn[0] - 2.6 && t <= P.uvIn[1])
      K.lightWave(cc, {kind: 'uv', t, t0: P.uvIn[0], env: K.envIn(t, P.uvIn[0], P.uvIn[1]), x0: 0, x1: ATOM.x, amp: 30});
  });
  K.nucleus(c);
  // 사다리
  const arrows = [];
  for (const [tj, from, to] of hops(PA).slice(1)) if (t >= tj && t <= tj + 0.9) arrows.push({from, to, q: clamp((t - tj) / 0.25), a: fadeOut(t, tj + 0.6, 0.3)});
  K.M.BALMER.forEach((b, i) => { if (t >= P.calc[i]) arrows.push({from: b.n, to: 2, q: clamp((t - P.calc[i]) / P.calcDur), x: LAD.lx0 + 24 + 24 * i}); });
  K.ladder(stage, {a: fadeIn(t, P.ladderIn[0], 0.6), pop: popOf(e.n), pulse: pl, levels: t >= P.strip ? 6 : 3, arrows});
  // 스펙트럼 띠 · 계산값 세모 · 곁글
  if (t >= P.strip) drawStrip(stage, P, t, fadeIn(t, P.stripIn[0], 0.4), 1);
}
/** bohr 의 띠(수소의 발머 선 넷) + 눈금 + 계산값 세모 + 곁글. a = 띠·눈금의 투명도, ao = 세모·곁글에 곱할 투명도(cloud 에서 함께 사라짐). */
function drawStrip(stage, P, t, a, ao) {
  const c = stage.ctx;
  K.stripRow(stage, 0, '수소', K.M.BALMER.map((b, i) => [b.nm, fadeIn(t, P.lines[i], 0.25)]), {a});
  K.stripAxis(stage, a);
  const yTop = K.M.stripY(0) - 2;
  K.M.BALMER.forEach((b, i) => {
    const x = K.M.nmX(K.M.bohrNm(b.n)), q = easeOut((t - P.calc[i]) / P.calcDur);
    K.calcMark(c, x, lerp(yTop - 70, yTop, q), fadeIn(t, P.calc[i], 0.15) * ao);
  });
  K.note(stage, '세모 = 계산한 자리 · 선 = 관측한 빛', 450, 1056, {alpha: fadeIn(t, P.calc[0] - 0.2, 0.3) * ao});
}

// ===================================================================================== A-3 cloud (s05~s06)
function cloud(stage, t, p, ctx) {
  const PA = plan(ctx.tl), P = PA.cloud, B = PA.bohr, c = stage.ctx;
  const so = fadeOut(t, P.stripOut[0], 0.4), q = smooth((t - P.dissolve[0]) / (P.dissolve[1] - P.dissolve[0]));
  // 구름(점은 움직이지 않는다 — 짙기만 바뀜)
  K.drawCloud(stage, K.M.weights([1, 0, 0]), smooth((q - 0.15) / 0.85));
  // 궤도: 흐려져 점선 → 차례로 한 번 또렷해졌다가 사라짐
  for (const n of [1, 2, 3]) {
    const g = P.gone[n - 1];
    let a = 1 - 0.7 * q;
    if (t >= g + P.goneDur) continue;
    if (t >= g) a = t < g + 0.15 ? lerp(0.3, 0.75, smooth((t - g) / 0.15)) : lerp(0.75, 0, smooth((t - g - 0.15) / (P.goneDur - 0.15)));
    K.bohrRing(c, n, a, q > 0.5);
  }
  // 전자 알갱이(첫째 궤도를 계속 돎) — 구름으로 퍼지며 사라짐
  const e = bohrElectron(PA, t), [ex, ey] = K.M.ringPos(e.n, e.ang);
  K.electronBall(c, ex, ey, 1 - smooth(q / 0.7));
  K.nucleus(c);
  // 사다리: 에너지 값은 그대로 — 첫째·둘째·셋째가 차례로 강조
  const arrows = so > 0.01 ? K.M.BALMER.map((b, i) => ({from: b.n, to: 2, q: 1, a: so, x: LAD.lx0 + 24 + 24 * i})) : [];
  K.ladder(stage, {pop: [1, 0, 0], pulse: [0, 1, 2].map(i => bump((t - P.keep[i]) / P.keepDur)), levels: so > 0.01 ? 6 : 3, arrows});
  // 앞 장면의 띠·눈금·세모·곁글이 함께 사라짐
  if (so > 0.01) drawStrip(stage, B, t, so, so);
}

// ===================================================================================== A-4 shapes (s07~s08)
function shapes(stage, t, p, ctx) {
  const P = plan(ctx.tl).shapes, c = stage.ctx;
  const pop = [1, 0, 0];
  for (const f of P.fades) { if (t < f.t) break; const q = smooth((t - f.t) / f.dur); pop[f.from - 1] = 1 - q; pop[f.to - 1] = q; }
  // 구름: 겹침 항 없이 섞어 넘김(모양을 차례로 보이는 것 — 실제 전이가 아님, 칩이 말한다)
  K.drawCloud(stage, K.M.weights(pop.map(Math.sqrt)));
  K.nucleus(c);
  const pulse = [0, 0, 0];
  for (const e of P.pulse) pulse[e.n - 1] = Math.max(pulse[e.n - 1], bump((t - e.t) / P.pulseDur));
  K.ladder(stage, {pop, pulse});
  K.chip(stage, CHIP.show, 390, 1200, {alpha: win(t, P.fades[0].t - 0.3, P.t1 - 0.3, 0.3)});
}

export const scenesA = {hook, bohr, cloud, shapes};

export function titlesA(tl) {
  const P = plan(tl);
  return {
    hook: [[-Infinity, '수소 방전관 속, 원자 하나', K.POSTER.head]],
    bohr: [[-Infinity, '1913년 · 보어의 그림', '정해진 궤도, 그 사이의 도약'],
      [P.bohr.strip - 0.2, '1913년 · 보어의 그림', '수소의 빛을 계산으로 맞히다']],
    cloud: [[-Infinity, '1926년 · 슈뢰딩거의 방정식', '도는 길 대신, 퍼진 구름'],
      [P.cloud.gone[0] - 0.3, '설명 모형 · 전자 하나의 구름', '길은 사라지고, 에너지 값은 남았다']],
    shapes: [[-Infinity, '설명 모형 · 전자 하나의 구름', '머물 수 있는 모양은 정해져 있다'],
      [P.shapes.orbital - 0.25, '궤도(orbit)에서 온 이름 · 1932년', '오비탈']],
  };
}
