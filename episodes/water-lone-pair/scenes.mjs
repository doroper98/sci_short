// 답글 릴스 · 비공유 전자쌍 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 사슬: 공유 쌍은 두 핵이 양쪽에서 당겨 결합 축을 따라 가늘게 → 비공유 쌍은 산소 핵 하나만 당겨 산소 가까이에서 옆으로 넓게
// → 이웃 쌍에 더 가까이 → 가까울수록 세게 밀어냄(반발 순서는 결과) → 109.5° 가 104.5° 로 → 쌍으로 나누기는 모형, 104.5° 는 실측.
// 무대는 모두 three.js(world3d.mjs). 2D 는 글·이름표·화살표·각도 호·숫자만. 전자쌍은 점 구름(전자 밀도), 모양은 그림용(차이를 과장, brief.md).
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const sceneA = (t, ctx) => fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
const NOTE_Y = 1214;
const bottomNote = (stage, s, a = 1) => K.note(stage, s, 540, NOTE_Y, {alpha: a});
const V3 = (x, y, z) => new W.THREE_V(x, y, z);

const ROUND = {d: 52, sL: 22, sT: 18};   // 짝만 지은 모습(아직 모양 차이 없음)
const TET = W.ANG_TET / 2, REAL = W.ANG_REAL / 2;
const mixCol = (a, b, q) => '#' + W.C(a).lerp(W.C(b), clamp(q)).getHexString();

/** 분자를 그린다. S = setMol 값, cam = [yaw, pitch, pivot, zoom]. 돌려주는 값: 네 방향(분자 좌표). */
function mol(stage, S, cam, alpha = 1) {
  const D = W.setMol(S); W.aim(...cam);
  if (alpha > 0.01) { W.drawPts(stage, 'back', alpha); W.draw(stage, {alpha}); W.drawPts(stage, 'front', alpha); }
  return D;
}
const px = v => W.molPx(v);
const along = (d, r) => d.clone().multiplyScalar(r);
/** 테두리 있는 화살표(어두운 테 + 색) */
function arw(c, a, b, col, w = 5, al = 1) {
  if (al <= 0.01) return;
  withAlpha(c, al, () => { arrow(c, a, b, 'rgba(8,8,10,0.8)', w + 5, {head: 10 + w * 4}); arrow(c, a, b, col, w, {head: 6 + w * 4}); });
}
/** a → b 사이를 줄인 화살표(두 점에서 gap 만큼 떨어뜨림) */
function shrink(a, b, g0, g1 = g0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  return [[a[0] + dx / d * g0, a[1] + dy / d * g0], [b[0] - dx / d * g1, b[1] - dy / d * g1]];
}
/** 양쪽 화살표(밀어냄) */
function biArrow(c, a, b, col, w, al) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  arw(c, m, a, col, w, al); arw(c, m, b, col, w, al);
}
/** 분자 평면(x·y)에서 두 방향 사이의 각도 호(반지름 r pm) — 3D 로 투영한 점들. */
function arcPts(d0, d1, r, n = 28) {
  const out = [];
  for (let i = 0; i <= n; i++) { const v = d0.clone().lerp(d1, i / n).normalize().multiplyScalar(r); out.push(px(v)); }
  return out;
}
function dashedRing(c, x, y, r, col, a) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.setLineDash([10, 9]); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); c.setLineDash([]); });
}
const fmtDeg = v => `${v.toFixed(1)}°`;

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 회색 네 쌍(정사면체 109.5°, 썸네일 뒤) → 비공유 쌍이 주황으로 넓게 퍼지고 → 두 결합이 좁아짐(104.5°)
// s02: 반발력은 원인이 아니라 결과 — '넓게 퍼짐 → 반발 커짐'
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), c = stage.ctx;
  const k1 = prog(t, pl.hWide[0], pl.hWide[1]), k2 = prog(t, pl.hClose[0], pl.hClose[1]);
  const back = prog(t, pl.morph[0], pl.morph[1] + 0.6);
  const zoom = lerp(1 + 0.6 * k1 + 0.65 * k2, 1, back), spin = lerp(18 + 120 * smooth(t / 2.2), 40, back);
  const col = [mixCol(PAL.neutral, PAL.cool, k1), mixCol(PAL.neutral, PAL.cool, k1), mixCol(PAL.neutral, PAL.warm, k1), mixCol(PAL.neutral, PAL.warm, k1)];
  const D = mol(stage, {cx: 540, cy: lerp(860, 800, prog(t, pl.h2 - 0.6, pl.h2Cause)), pxPerPm: 3.2, spin, tilt: 8, beta: lerp(TET, REAL, k2), lam: lerp(W.LAM_TET, W.LAM_WIDE, k1),
    bond: W.mixShape(ROUND, W.SHAPE.bond, k1), lone: W.mixShape(ROUND, W.SHAPE.lone, k1), col, spread: lerp(0.3, 1, prog(t, 0.05, 1.3)), dotScale: lerp(1.45, 1, back)}, [-6, 6, [540, 860], zoom]);
  // 결과를 먼저: 각도 호와 숫자(1~2초)
  const aArc = win(t, 1.0, pl.morph[0], 0.3);
  if (aArc > 0.01) {
    const pts = arcPts(D[0], D[1], 34);
    withAlpha(c, aArc, () => { line(c, pts, 'rgba(8,8,10,0.8)', 9); line(c, pts, PAL.line, 4); });
    K.bigNumber(stage, fmtDeg(lerp(W.ANG_TET, W.ANG_REAL, k2)), 540, 1170, {size: 64, color: PAL.ink, alpha: aArc});
  }
  // s02 — 원인? 결과!
  const a2 = fadeA(t, pl.h2Cause - 0.2, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  if (a2 > 0.01) {
    const q = prog(t, pl.h2Result - 0.2, pl.h2Result + 0.4);
    K.tagBox(stage, '반발력 차이 = 원인?', 540, 1150, {alpha: a2 * (1 - q), color: PAL.grey, size: 32});
    const y = 1150;
    K.tagBox(stage, '넓게 퍼짐', 330, y, {alpha: a2 * q, color: PAL.warm, size: 32});
    arw(c, [440, y], [600, y], PAL.line, 5, a2 * q);
    K.tagBox(stage, '반발이 커짐', 760, y, {alpha: a2 * q, color: PAL.warm, size: 32});
    K.note(stage, '원인                         결과', 545, y + 56, {alpha: a2 * q, size: 24});
  }
  bottomNote(stage, '모양은 그림용', fadeA(t, 1.2) * (1 - fadeA(t, pl.h2Cause - 0.6, 0.3)));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1);
}

// ---------------------------------------------------------------------------------------------------
// pairs — 산소 둘레 전자 8개가 네 쌍으로 짝짓고, 두 쌍은 공유(수소와 나눔), 두 쌍은 비공유(산소에만)
// ---------------------------------------------------------------------------------------------------
const SCAT = Array.from({length: 8}, (_, i) => { const a = W.rnd(i + 3) * Math.PI * 2, b = Math.acos(2 * W.rnd(i + 11) - 1), r = 78 + 18 * W.rnd(i + 17);
  return V3(r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)); });
function pairs(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '물 분자 · 산소 둘레의 전자 8개', '네 쌍으로 짝짓기'], [pl.p4, '네 쌍 가운데', '두 쌍은 공유, 두 쌍은 비공유']]);
  const gq = prog(t, pl.p3Four - 0.5, pl.p3Four + 0.6), bloom = prog(t, pl.p3Four + 0.2, pl.p3Four + 1.0);
  const qb = prog(t, pl.p4Bond - 0.3, pl.p4Bond + 0.4), ql = prog(t, pl.p4Lone - 0.2, pl.p4Lone + 0.5), qh = prog(t, pl.p4 - 0.2, pl.p4Bond);
  const D0 = W.dirs(REAL, W.LAM_WIDE);
  const dots = SCAT.map((s, i) => { if (bloom > 0.95) return null; const k = i >> 1, off = (i % 2 ? 1 : -1) * 6;
    const tgt = along(D0[k], ROUND.d).add(V3(off, 0, -off * 0.5)); const v = s.clone().lerp(tgt, gq); v.y += Math.sin(t * 2 + i) * 3 * (1 - gq); return v; });
  const D = mol(stage, {cx: 540, cy: 850, pxPerPm: 3.3, spin: 40 + 10 * Math.sin(t * 0.25), tilt: 8, bond: ROUND, lone: ROUND,
    col: [mixCol(PAL.neutral, PAL.cool, qb), mixCol(PAL.neutral, PAL.cool, qb), mixCol(PAL.neutral, PAL.warm, ql), mixCol(PAL.neutral, PAL.warm, ql)],
    lobeA: [bloom, bloom, bloom, bloom], hA: qh, dots}, [-6, 6, [540, 860], 1], a);
  const hp = px(along(D[1], W.R_OH)), op = px(V3(0, 0, 0)), lp = px(along(D[2], ROUND.d + 40));
  K.tagBox(stage, '산소 핵', op[0] - 170, op[1] - 10, {alpha: win(t, pl.p3O, pl.p3Four + 0.6) * a, color: PAL.nucO});
  K.tagBox(stage, '수소 핵', hp[0] + 40, hp[1] + 70, {alpha: win(t, pl.p4Bond - 0.3, ctx.scene.end - 0.3) * a, color: PAL.nucH});
  K.tagBox(stage, '공유 전자쌍 ×2', 540, 1150, {alpha: win(t, pl.p4Bond, ctx.scene.end - 0.3) * a, color: PAL.cool, size: 32});
  K.tagBox(stage, '비공유 전자쌍 ×2', 540, 480, {alpha: win(t, pl.p4Lone, ctx.scene.end - 0.3) * a, color: PAL.warm, size: 32});
}

// ---------------------------------------------------------------------------------------------------
// bond — 공유 쌍: 산소 핵과 수소 핵이 양쪽에서 당김 → 두 핵 사이로, 결합 방향을 따라 가늘고 길게
// ---------------------------------------------------------------------------------------------------
function bond(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '공유 전자쌍', '두 핵이 양쪽에서 당김'], [pl.b6, '공유 전자쌍', '결합 방향으로 가늘고 길게']]);
  const sq = prog(t, pl.b6Between - 0.2, pl.b6Thin + 0.7);
  const shp = W.mixShape(ROUND, W.SHAPE.bond, sq);
  const D = mol(stage, {cx: 540, cy: 860, pxPerPm: 3.0, spin: 0, tilt: 0, bond: ROUND, bond2: shp, lone: ROUND,
    lobeA: [0.22, 1, 0.22, 0.22], col: [PAL.cool, PAL.cool, PAL.warm, PAL.warm]}, [-10, 4, [690, 940], 1.7], a);
  const o = px(V3(0, 0, 0)), h = px(along(D[1], W.R_OH)), m = px(along(D[1], shp.d));
  const aO = win(t, pl.b5O - 0.1, ctx.scene.end - 0.4) * a, aH = win(t, pl.b5H - 0.1, ctx.scene.end - 0.4) * a;
  const [m1, o1] = shrink(m, o, 34, 50), [m2, h1] = shrink(m, h, 34, 46);
  arw(c, m1, o1, PAL.line, 6, aO); arw(c, m2, h1, PAL.line, 6, aH);
  K.tagBox(stage, '산소 핵', o[0] - 40, o[1] - 120, {alpha: aO, color: PAL.nucO});
  K.tagBox(stage, '수소 핵', h[0] + 10, h[1] + 120, {alpha: aH, color: PAL.nucH});
  K.tagBox(stage, '양쪽에서 당김', 540, 1150, {alpha: win(t, pl.b5Both, pl.b6Between) * a, color: PAL.cool, size: 32});
  K.tagBox(stage, '가늘고 길게', 540, 1150, {alpha: win(t, pl.b6Thin, ctx.scene.end - 0.3) * a, color: PAL.cool, size: 32});
  bottomNote(stage, '구름 모양은 그림용 · 차이를 과장', win(t, pl.b6Between, ctx.scene.end - 0.3) * a);
}

// ---------------------------------------------------------------------------------------------------
// lone — 비공유 쌍: 붙잡는 핵은 산소 하나 → 반대쪽에 당겨 줄 핵이 없음 → 산소 가까이, 옆으로 뭉툭하게(공유 쌍 모양 잔상과 비교)
// ---------------------------------------------------------------------------------------------------
function lone(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '비공유 전자쌍', '당기는 핵은 산소 하나'], [pl.l8, '비공유 전자쌍', '산소 가까이, 옆으로 넓게']]);
  const sq = prog(t, pl.l8Near - 0.3, pl.l8Wide + 0.6), gA = fadeA(t, pl.l8Near - 0.2, 0.4) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  const shp = W.mixShape(W.SHAPE.bond, W.SHAPE.lone, sq);
  // 비공유 쌍 하나를 화면 위로 세운다(분자를 x 축으로 −58.5° 기울임). 처음 모습은 공유 쌍과 같은 모양 → 산소 가까이, 옆으로 넓게.
  // 공유 쌍 모양(하늘색 점선 윤곽)을 같은 자리에 겹쳐 비교한다.
  const D = mol(stage, {cx: 540, cy: 960, pxPerPm: 4.2, spin: 0, tilt: -W.LAM_WIDE, beta: REAL, lam: W.LAM_WIDE, bond: W.SHAPE.bond, lone: shp,
    lobeA: [0.15, 0.15, 1, 0.12], col: [PAL.cool, PAL.cool, PAL.warm, PAL.warm],
  }, [0, 2, [540, 860], 1], a);
  // 공유 쌍 모양 잔상 = 같은 자리의 점선 윤곽(하늘색)
  if (gA * a > 0.01) { const gp = W.lobeOutline(D, 2, W.SHAPE.bond);
    withAlpha(c, gA * a, () => { c.setLineDash([12, 9]); line(c, gp, 'rgba(8,8,10,0.8)', 8); line(c, gp, PAL.coolHi, 4); c.setLineDash([]); }); }
  const o = px(V3(0, 0, 0)), m = px(along(D[2], shp.d)), far = px(along(D[2], W.R_OH));
  const aPull = win(t, pl.l7One - 0.2, ctx.scene.end - 0.4) * a;
  const [m1, o1] = shrink(m, o, 20, 56); arw(c, m1, o1, PAL.line, 6, aPull);
  K.tagBox(stage, '산소 핵', o[0] + 170, o[1] + 10, {alpha: win(t, pl.l7Hold, ctx.scene.end - 0.4) * a, color: PAL.nucO});
  const aNone = win(t, pl.l8None - 0.1, ctx.scene.end - 0.4) * a;
  dashedRing(c, far[0], far[1], 30, PAL.muted, aNone);
  K.tagBox(stage, '당겨 줄 핵 없음', far[0] + 210, far[1], {alpha: aNone, color: PAL.grey});
  // 폭 비교: 같은 높이에서 잰 옆 폭(가로 막대)
  const wA = win(t, pl.l8Wide - 0.2, ctx.scene.end - 0.4) * a;
  if (wA > 0.01) {
    const bar = (shape, col, dy) => { const ctr = along(D[2], shape.d), e = new W.THREE_V(1, 0, 0).multiplyScalar(shape.sT * W.SIG * 2);
      const p0 = px(ctr.clone().sub(e)), p1 = px(ctr.clone().add(e)); p0[1] += dy; p1[1] += dy;
      withAlpha(c, wA, () => { line(c, [p0, p1], 'rgba(8,8,10,0.8)', 9); line(c, [p0, p1], col, 4);
        for (const q of [p0, p1]) { line(c, [[q[0], q[1] - 14], [q[0], q[1] + 14]], 'rgba(8,8,10,0.8)', 8); line(c, [[q[0], q[1] - 14], [q[0], q[1] + 14]], col, 4); } });
      return [p0, p1]; };
    const g = bar(W.SHAPE.bond, PAL.coolHi, 0), l = bar(shp, PAL.warmHi, 0);
    K.tagBox(stage, '공유 쌍 폭', g[0][0] - 110, g[0][1], {alpha: wA, color: PAL.cool, size: 26});
    K.tagBox(stage, '비공유 쌍 폭', l[0][0] - 120, l[0][1], {alpha: wA, color: PAL.warm, size: 26});
  }
  K.tagBox(stage, '산소 가까이 · 옆으로 넓게', 540, 1150, {alpha: win(t, pl.l8Wide, ctx.scene.end - 0.3) * a, color: PAL.warm, size: 32});
  bottomNote(stage, '하늘색 점선 = 공유 쌍 모양(비교용) · 모양은 그림용', win(t, pl.l8Near, ctx.scene.end - 0.3) * a);
}

// ---------------------------------------------------------------------------------------------------
// push — 넓게 퍼진 구름이 이웃 쌍에 더 가까이 → 가까울수록 세게 밀어냄 → 비공유 쌍이 낀 쪽 반발이 더 큼
// ---------------------------------------------------------------------------------------------------
function push(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '넓게 퍼진 구름', '이웃 쌍에 더 가까이'], [pl.q10, '가까울수록', '더 세게 밀어냄']]);
  const D = mol(stage, {cx: 540, cy: 790, pxPerPm: 3.3, spin: 35 + 5 * Math.sin(t * 0.3), tilt: 16}, [-4, 6, [540, 790], 1], a);
  const C = k => px(along(D[k], k < 2 ? W.SHAPE.bond.d : W.SHAPE.lone.d));
  const aN = win(t, pl.q9Near - 0.2, ctx.scene.end - 0.4) * a, aS = win(t, pl.q10Strong - 0.1, ctx.scene.end - 0.4) * a;
  // 화면에서 가까운 짝: 공유 쌍마다 가장 가까운 비공유 쌍
  const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  const LB = [0, 1].map(b => [d2(C(2), C(b)) < d2(C(3), C(b)) ? 2 : 3, b]);
  for (const [i, j] of LB) { const [p, q] = shrink(C(i), C(j), 40, 40); withAlpha(c, aN * (1 - aS), () => line(c, [p, q], PAL.warmHi, 4, {dash: [10, 8]})); }
  // 밀어냄: 굵기 = 세기
  { const [p, q] = shrink(C(2), C(3), 30, 30); biArrow(c, p, q, PAL.warm, 8, aS); }
  for (const [i, j] of LB) { const [p, q] = shrink(C(i), C(j), 44, 44); biArrow(c, p, q, PAL.warmHi, 6, aS); }
  { const [p, q] = shrink(C(0), C(1), 60, 60); biArrow(c, p, q, PAL.coolHi, 3, aS); }
  K.tagBox(stage, '바짝 다가감', 540, 1150, {alpha: win(t, pl.q9Near, pl.q10Lone) * a, color: PAL.warm, size: 32});
  K.tagBox(stage, '비공유–비공유  >  비공유–공유  >  공유–공유', 540, 1150, {alpha: win(t, pl.q10Lone, ctx.scene.end - 0.3) * a, color: PAL.warm, size: 28});
  bottomNote(stage, '화살표 굵기 = 밀어내는 세기 · 그림용', win(t, pl.q10Strong, ctx.scene.end - 0.3) * a);
}

// ---------------------------------------------------------------------------------------------------
// angle — 네 쌍이 똑같다면 109.5° → 비공유 쌍이 두 결합을 안쪽으로 밀어 104.5°
// ---------------------------------------------------------------------------------------------------
function angle(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '네 쌍이 똑같다면', '정사면체 109.5°'], [pl.a11In - 0.2, '비공유 쌍이 밀면', '물의 결합각 104.5°']]);
  const q = prog(t, pl.a11In - 0.2, pl.a11Real + 0.3);
  const col = [mixCol(PAL.neutral, PAL.cool, q), mixCol(PAL.neutral, PAL.cool, q), mixCol(PAL.neutral, PAL.warm, q), mixCol(PAL.neutral, PAL.warm, q)];
  const same = {d: 54, sL: 23, sT: 17};
  const D = mol(stage, {cx: 540, cy: 760, pxPerPm: 3.2, spin: 22, tilt: 14, beta: lerp(TET, REAL, q), lam: lerp(W.LAM_TET, W.LAM_WIDE, q),
    bond: W.mixShape(same, W.SHAPE.bond, q), lone: W.mixShape(same, W.SHAPE.lone, q), col}, [0, 0, [540, 760], 1], a);
  const aArc = fadeA(t, pl.a11Tet - 0.4, 0.35) * a;
  if (aArc > 0.01) { const pts = arcPts(D[0], D[1], 36); withAlpha(c, aArc, () => { line(c, pts, 'rgba(8,8,10,0.8)', 9); line(c, pts, PAL.line, 4); }); }
  K.bigNumber(stage, fmtDeg(lerp(W.ANG_TET, W.ANG_REAL, q)), 540, 1130, {size: 84, color: q > 0.98 ? PAL.warmHi : PAL.ink, alpha: aArc});
  // 안쪽으로 미는 화살표(수소 바깥에서 안쪽으로)
  const aIn = win(t, pl.a11In - 0.1, ctx.scene.end - 0.4) * a;
  for (const k of [0, 1]) { const h = px(along(D[k], W.R_OH)), s = k ? 1 : -1; arw(c, [h[0] + s * 120, h[1] - 70], [h[0] + s * 40, h[1] - 10], PAL.warmHi, 6, aIn); }
}

// ---------------------------------------------------------------------------------------------------
// model — 전자 구름을 네 쌍으로 나눠 보는 것은 모형(실제는 이어진 하나의 구름) · 104.5° 는 실제로 잰 값
// ---------------------------------------------------------------------------------------------------
function model(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '모형과 실측', '쌍으로 나누기는 생각을 돕는 그림']]);
  const mq = prog(t, pl.m12Lump - 0.2, pl.m12Model + 0.6);
  const D = mol(stage, {cx: 540, cy: 820, pxPerPm: 3.2, spin: 30 + t * 4, tilt: 8, cloud: mq}, [-4, 6, [540, 830], 1], a);
  K.tagBox(stage, '모형: 네 쌍으로 나눠 본 그림', 540, 1090, {alpha: win(t, pl.m12Model - 0.2, ctx.scene.end - 0.3) * a, color: PAL.grey, size: 28});
  K.tagBox(stage, '104.5° = 실제로 잰 값', 540, 1150, {alpha: win(t, pl.m12Real - 0.1, ctx.scene.end - 0.3) * a, color: PAL.warm, size: 32});
  bottomNote(stage, '실제 전자는 이어진 하나의 구름 · 104.5°는 기체 물 분자 측정값', win(t, pl.m12Lump, ctx.scene.end - 0.3) * a);
}

// ---------------------------------------------------------------------------------------------------
// ending — 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function ending(stage, t, _p, ctx) {
  W.setT(t);
  const pl = P(ctx);
  mol(stage, {cx: 540, cy: 900, pxPerPm: 3.2, spin: 40 + (t - pl.z13) * 6, tilt: 8}, [-4, 6, [540, 900], 1], fadeA(t, ctx.scene.start, 0.35));
  K.closing(stage, fadeA(t, pl.z13 + 0.2, 0.5), fadeA(t, pl.z13Push, 0.5));
}

export const scenes = {hook, pairs, bond, lone, push, angle, model, ending};
