// 121 원자의 빈 공간 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 무대는 모두 three.js 3D(world3d.mjs, drawThree). 2D 는 바탕·글(머리글·이름표·쪽지·숫자)·자막·계기 눈금만.
// 사슬: 손이 누른다 → 두 원자의 거리 d 가 준다 → 구름이 겹친다 → 낮은 칸이 차 있어 전자가 높은 칸으로 → 에너지 E(d) 가 가파르게 → 힘 → 손이 멈춘다.
// 거리 d 하나(plan.mjs dHook·dCloud·dCharge·dPress)가 구름·칸·곡선 위의 공·화살표·소리를 모두 정한다.
// 빛나는 것(glowMat → HDR 빛 지도): 칸이 막는 순간의 테두리(신호), 높은 칸으로 올라간 에너지, 백색왜성의 빛, 중성미자(신호).
// 색: 난색 = 핵(양전하)·에너지·힘·주제어, 한색 = 전자·전자 구름.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, track} from './plan.mjs';
import {CLOUDS, A_NM, D_STOP, D_FAR, energy, force, hops, coulomb, starPull, starPush, RATIO} from './model.mjs';
import {THREE} from '../../pipeline/render/three3d.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, mix} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.V;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => fadeA(t, a, d) * (1 - fadeA(t, b, d));
const sway = (t, base, amp, per) => base + amp * Math.sin(2 * Math.PI * t / per);
const NOTE_Y = 442;
const HANDC = '#9CCBF7', DESKC = '#5E93D6', NUCC = {p: '#C8673A', n: '#8E8A84'}, FORCE = '#F08A3C', PUSH = '#CFCAC2', FULLC = '#5C7BA3';
/** 장면의 3D 층이 켜지고 꺼지는 투명도(처음 0.35초, 끝 0.3초). */
const sceneA = (t, ctx, i = 0.35, o = 0.3) => fadeA(t, ctx.scene.start, i) * (1 - smooth((t - (ctx.scene.end - o)) / o));

/** 3D 한 번 그리기. */
function three(stage, names, o = {}) { W.show(...names); return W.draw(stage, o); }

// ---------------------------------------------------------------------------------------------------
// 두 물질의 원자 줄 — 위 = 손, 아래 = 책상. 거리 d(nm) 가 두 줄의 핵 사이 거리.
// ---------------------------------------------------------------------------------------------------
/** opt: cx = 가운데 x, cy = 닿는 자리의 y(두 줄의 한가운데), A = px/a, d(nm), cols = 줄마다 옆으로 놓인 원자 번호들, n = 원자당 점, a = 진하기, second = 뒤쪽 둘째 줄까지. */
function matter({cx = 540, cy = 840, A = 50, d, cols = [0], n = 4000, a = 1, r = 2.8, gap = 5.2, second = 0, band = null, hold = 0.5, warm = 1, nuc = 1, grow = null, hz = 0.55, sideA = 1, rmax = 5.4}) {
  const D = d / A_NM, e = Math.min(1, energy(d)) * warm, L = [];
  // hold: 거리가 줄 때 손 쪽이 얼마나 내려오나(1 = 손만 움직이고 책상은 그대로)
  const yH = cy - D * A * 0.5 - (hold - 0.5) * (D - D_STOP / A_NM) * A, yD = yH + D * A;
  const put = (x, y, k, i, z = 0, al = 1) => L.push({x, y, k, i, z, al});
  for (const i of cols) { const al = i ? sideA : 1; if (al < 0.02) continue; put(cx + i * gap * A, yH, 0, i, 0, al); put(cx + i * gap * A, yD, 1, i, 0, al); }
  if (second) for (const i of [cols[0] - 1, ...cols]) { const x = cx + (i + 0.5) * gap * A; if (x < -3.5 * A || x > 1080 + 3.5 * A) continue; put(x, yH - gap * 0.88 * A, 0, i, 0, second); put(x, yD + gap * 0.88 * A, 1, i, 0, second); }
  for (const q of L) {
    const near = Math.abs(q.y - (q.k ? yD : yH)) < 1, C = CLOUDS[q.k], s = q.k ? 1 : -1, H = D / 2;
    // 겹친 자리(두 핵의 한가운데 면 둘레)의 점은 에너지 E(d) 만큼 난색으로
    const wf = near && e > 0.02 ? (x, y, z) => e * Math.exp(-(((y - s * H) / 1.25) ** 2)) * Math.exp(-((Math.hypot(x, z) / 3.4) ** 2)) * 1.25 : null;
    W.cloudDots(C, n, q.x, q.y, A, q.k ? DESKC : HANDC, 0.92 * a * q.al, r, {warm: wf, band, grow, zc: q.z, rmax});
    if (hz > 0.01) W.haze(V(q.x, q.y, q.z), 3.6 * A, hz * a * q.al, q.k ? DESKC : HANDC);
    if (nuc > 0.01) W.nucleus(V(q.x, q.y, q.z), Math.max(7, 0.3 * A), 12, a * q.al * nuc, NUCC);
  }
  return {yH, yD, yM: (yH + yD) / 2, D};
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 손이 내려와 멈춤 → 손끝으로 확대 → 두 구름이 마주 눌리다 멈춤 → 처음 상태로
// ---------------------------------------------------------------------------------------------------
const HOOK_RECT = [0, 560, 1080, 960];
/** 손과 책상. lift = 든 높이(cm), z = 확대(0 = 전체, 1 = 손끝), o.al = 손·책상의 투명도. */
function handView(t, lift, z, {al = 1, yaw = -10, pitch = 36, tilt = 0, py = 985, px = 540} = {}) {
  const tip = W.handPt(17.9, 4.75, 0.05), wide = V(560, 1010, -300), at = wide.clone().lerp(tip, smooth(clamp(z * 1.6)));
  W.aim(yaw, lerp(pitch, 14, smooth(z)), [lerp(px, 540, z), lerp(py, 960, z)], Math.pow(16, z), at, 2.6); W.reset();
  W.hand(lift, al, tilt); W.desk(al);
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), back = prog(t, pl.hBack[0], pl.hBack[1]);
  // 손의 높이: 0초 5 cm 위에서 내려와 0.42초에 닿음 → 멈춰 있음 → 되돌아온 뒤 다시 들렸다가 '통과하지'에 한 번 더 내려와 멈춤
  const lift = t < 2 ? 5 * (1 - Math.pow(clamp(t / pl.hLand), 1.7)) : track([[pl.hBack[0], 0], [pl.hBack[1], 5], [pl.hAgain - 0.2, 5], [pl.hAgain + 0.35, 0]], t);
  const z = prog(t, pl.hZoom[0], pl.hZoom[1]) * (1 - back), ca = fadeA(t, pl.hCloud[0], pl.hCloud[1] - pl.hCloud[0]) * (1 - fadeA(t, pl.hBack[0] + 0.15, 0.45));
  const ha = 1 - smooth((ca - 0.45) / 0.55);
  if (ha > 0.01) { handView(t, lift, z, {}); three(stage, ['hand', 'desk'], {rect: HOOK_RECT, feather: [90, 120], alpha: ha}); }
  if (ca > 0.01) {
    const g = lerp(0.55, 1, smooth(clamp((t - pl.hCloud[0]) / 0.7)));   // 확대가 이어지는 느낌: 원자가 커지며 나타난다
    W.aim(sway(t, 0, 4, 9), 6, [540, 1000]); W.reset();
    matter({cx: 540, cy: 1010, A: 66 * g, d: pl.dHook(t), cols: [-2, -1, 0, 1], n: 6200, r: 2.5, second: 1, band: [585, 1500, 90]});
    three(stage, ['dots', 'balls', 'haze'], {rect: HOOK_RECT, feather: [90, 120], alpha: ca});
  }
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (pl.hookEnd - 0.35)) / 0.35));
}


// ---------------------------------------------------------------------------------------------------
// size — 저울: 핵과 전자를 두 접시에 → 핵 쪽으로 기운다 / 원자를 야구장만 하게 → 한가운데로 10ⁿ 확대 → 콩 한 알 → 다시 전체로
// ---------------------------------------------------------------------------------------------------
const PC0 = [540, 900];
function size(stage, t, p, ctx) {
  const pl = P(ctx), a2 = fadeA(t, ctx.scene.start, 0.35) * (1 - fadeA(t, pl.z3 - 0.35, 0.35)), a3 = fadeA(t, pl.z3 - 0.05, 0.4) * (1 - smooth((t - (pl.sizeEnd - 0.3)) / 0.3));
  K.headList(stage, t, [[0, '원자의 질량', '거의 모두 핵에'], [pl.z3 - 0.2, '원자가 야구장이라면', '핵은 콩 한 알']], fadeA(t, ctx.scene.start, 0.35));
  if (a2 > 0.01) {
    const sp = prog(t, pl.z2Most - 0.1, pl.z2Most + 1.1), sa = fadeA(t, pl.z2Most - 0.4, 0.6), dt = t - pl.z2Nuc;
    const th = dt > 0 ? 15 * (1 - Math.exp(-dt * 2.6) * Math.cos(dt * 5.2)) : 0.6 * Math.sin(t * 3) * sp;   // 기울기(도)
    W.aim(sway(t, -8, 5, 11), 12, [540, 840]); W.reset();
    const r = th * Math.PI / 180, L = 285, top = [540, 610], eL = [top[0] - L * Math.cos(r), top[1] + L * Math.sin(r)], eR = [top[0] + L * Math.cos(r), top[1] - L * Math.sin(r)], hang = 270;
    if (sa > 0.01) {
      W.disc(V(540, 1180, 0), 150, 34, '#6E727B', sa); W.bar(V(540, 1165, 0), V(540, 600, 0), 22, '#8A8D95', sa);
      W.bar(V(...eL, 0), V(...eR, 0), 18, '#A9ABB0', sa); W.ball(V(540, 610, 0), 22, '#A9ABB0', sa);
      for (const e of [eL, eR]) { W.disc(V(e[0], e[1] + hang, 0), 150, 16, '#8A8D95', sa); for (const [dx, dz] of [[-128, 40], [128, 40], [0, -130]]) W.bar(V(e[0], e[1], 0), V(e[0] + dx, e[1] + hang, dz), 4, '#A9ABB0', sa); }
    }
    const nucP = [lerp(540, eL[0], sp), lerp(840, eL[1] + hang - 62, sp)], cloP = [lerp(540, eR[0], sp), lerp(840, eR[1] + hang - 88, sp)], A = lerp(80, 25, sp);
    W.nucleus(V(...nucP, 0), lerp(30, 60, sp), 14, a2, NUCC);
    W.cloudDots(CLOUDS[0], sp < 1 ? 9000 : 7000, ...cloP, A, HANDC, 0.92 * a2, lerp(2.4, 1.7, sp), {open: sp < 0.2 ? 0.55 : 0});
    W.haze(V(...cloP, 0), 3.4 * A, 0.6 * a2, HANDC);
    three(stage, ['dots', 'balls', 'haze', 'discs', 'bars'], {alpha: a2});
    const ta = a2 * fadeA(t, pl.z2Nuc + 0.1);
    K.tagBox(stage, '핵 99.95%', eL[0], eL[1] + hang + 62, {size: 32, alpha: ta, color: PAL.warm});
    K.tagBox(stage, '전자 0.05%', eR[0], eR[1] + hang + 62, {size: 32, alpha: ta, color: PAL.cool});
    K.note(stage, '핵과 구름의 크기는 그림용', 540, NOTE_Y, {alpha: a2 * sa});
  }
  if (a3 > 0.01) {
    // 확대 배율 Z: 1(야구장 전체) → 13,500(콩이 화면에 가득) → 1. 배율은 시간에 지수로(10배씩 같은 빠르기)
    const zi = prog(t, pl.z3Park + 0.35, pl.z3Pea + 0.35), zo = prog(t, pl.z3Vol + 0.1, pl.z3Out + 0.2), Z = Math.pow(13500, zi * (1 - zo)), lz = Math.log10(Z);
    W.aim(sway(t, 6, 6, 13), lerp(40, 24, smooth(lz / 4.13)), PC0, 1, null, 2.6); W.reset();
    const o = V(PC0[0], PC0[1] + lerp(0, 90, smooth(lz / 4.13)), 0), pr = W.park(o, Z), dome = 1 - smooth(lz / 0.5);
    const da = dome * Math.max(fadeA(t, pl.z3 + 0.1, 0.8) * (1 - zi), zo);
    if (da > 0.02) { W.cloudDots(CLOUDS[1], Math.round(52 * da) * 100, PC0[0], PC0[1], 88, HANDC, 0.95, 2.3, {half: true, open: 0, rmax: 4.9}); }
    three(stage, ['park', 'dots'], {alpha: a3});
    // 화면 폭 자(실제 비율): 1080 px 이 몇 m 인가
    const m = 10.8 / (W.PARK.m * Z), txt = m >= 10 ? `${Math.round(m / 10) * 10} m` : m >= 1 ? `${m.toFixed(0)} m` : m >= 0.1 ? `${Math.round(m * 100)} cm` : `${(m * 100).toFixed(1)} cm`;
    const ra = a3 * smooth((lz - 0.06) / 0.2);
    withAlpha(stage.ctx, ra, () => { K.unlitRect(stage, 90, 1160, 900, 80, 1); line(stage.ctx, [[100, 1205], [980, 1205]], PAL.ink, 4); line(stage.ctx, [[100, 1190], [100, 1220]], PAL.ink, 4); line(stage.ctx, [[980, 1190], [980, 1220]], PAL.ink, 4); });
    K.tagBox(stage, `화면 폭 ${txt}`, 540, 1205, {size: 32, alpha: ra});
    K.tagBox(stage, '원자 → 지름 200 m', 540, 1190, {size: 32, alpha: a3 * fadeA(t, pl.z3Park - 0.1) * (1 - smooth(lz / 0.12)) * (1 - zo), color: PAL.cool});
    K.tagBox(stage, '핵 → 지름 7 mm', 540, 560, {size: 34, alpha: a3 * fadeA(t, pl.z3Pea + 0.2) * (1 - fadeA(t, pl.z3Vol + 0.1, 0.3)), color: PAL.warm});
    K.bigNumber(stage, '지름 약 3만 배', 540, 474, {size: 60, alpha: a3 * fadeA(t, pl.z3Vol + 0.9), sub: '탄소 원자로 어림'});
  }
}

// ---------------------------------------------------------------------------------------------------
// cloud — 핵 둘레가 점 구름으로 차오른다 → 그 원자가 손의 원자 줄로, 아래에서 책상의 원자 줄 → 스며들 듯 다가간다
// ---------------------------------------------------------------------------------------------------
function cloud(stage, t, p, ctx) {
  const pl = P(ctx), al = sceneA(t, ctx, 0.35, 0.01), q = prog(t, pl.c5 - 0.3, pl.c5Hand + 0.3);
  K.headList(stage, t, [[0, '핵 둘레의 넓은 공간', '구름처럼 퍼진 전자'], [pl.c5 - 0.2, '손의 구름과 책상의 구름', '스며들어 겹칠 수 있을까']], fadeA(t, ctx.scene.start, 0.35));
  const g = 0.15 + 6.2 * prog(t, pl.c4Empty, pl.c4Cloud + 1.0), A = 46, d = pl.dCloud(t), D = d / A_NM * A, yH = 835 - D / 2;
  W.aim(sway(t, 0, 9, 13), 9, [540, 835]); W.reset();
  const Aq = lerp(88, A, q), c = [540, lerp(850, yH, q)];
  W.nucleus(V(...c, 0), lerp(26, 0.3 * A, q), 12, 1, NUCC);
  W.cloudDots(CLOUDS[0], 11000, ...c, Aq, HANDC, 0.92, lerp(2.7, 2.3, q), {grow: g});
  W.haze(V(...c, 0), 3.6 * Aq, 0.6 * smooth((g - 1) / 4), HANDC);
  const ring = fadeA(t, ctx.scene.start + 0.1, 0.9) * (1 - fadeA(t, pl.c4Empty + 0.6, 1.0));
  W.ring(V(...c, 0), 370 * smooth((t - ctx.scene.start) / 1.1) + 8, 3, '#8FA6BE', 0.6 * ring, [0, 0, 0]);
  if (q > 0.02) matter({cx: 540, cy: 835, A, d, cols: [-1, 0, 1], n: 6500, r: 2.3, a: q, second: 0.75, band: [425, 1250, 70], gap: 5.2, nuc: q > 0.6 ? 1 : 0});
  three(stage, ['dots', 'balls', 'haze', 'rings'], {alpha: al});
  K.tagBox(stage, '핵', 540, 960, {size: 30, alpha: fadeA(t, ctx.scene.start + 0.3) * (1 - fadeA(t, pl.c4Empty + 0.4)), color: PAL.warm});
  K.tagBox(stage, '전자 구름', 540, 1215, {size: 30, alpha: fadeA(t, pl.c4Cloud) * (1 - fadeA(t, pl.c5 - 0.3, 0.3)), color: PAL.cool});
  K.note(stage, '점이 촘촘한 곳 = 전자가 있을 확률이 큰 곳', 540, NOTE_Y, {alpha: fadeA(t, pl.c4Cloud) * (1 - fadeA(t, pl.c5 - 0.3, 0.3))});
  K.tagBox(stage, '손의 원자', 150, yH, {size: 30, alpha: fadeA(t, pl.c5Hand), color: PAL.cool});
  K.tagBox(stage, '책상의 원자', 160, yH + D, {size: 30, alpha: fadeA(t, pl.c5Desk), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// charge — 전자끼리 밀어냄(한색 화살표) ↔ 상대 핵이 전자를 당김(난색 화살표). 두 막대는 같은 거리의 함수(1/d).
// ---------------------------------------------------------------------------------------------------
// 손 전자는 바깥쪽(±205), 책상 전자는 안쪽(±125)에 두어 화살표가 서로 겹치지 않게
const EPOS = [[-1, 205, 105], [1, 205, 105], [-1, 125, 128], [1, 125, 128]];
function charge(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, d = pl.dCharge(t), A = lerp(46, 60, prog(t, ctx.scene.start - 0.1, ctx.scene.start + 0.9)), cy = lerp(835, 800, prog(t, ctx.scene.start - 0.1, ctx.scene.start + 0.9)), D = d / A_NM * A, side = 1 - fadeA(t, ctx.scene.start, 0.7);
  K.headList(stage, t, [[0, '흔한 설명', '전자끼리 밀어내서'], [pl.e6Not - 0.3, '그것만으로는', '모자라다'], [pl.e7 - 0.2, '원자 속 양전하도', '밀기와 당기기가 함께']], fadeA(t, ctx.scene.start, 0.3));
  W.aim(sway(t, 0, 7, 12), 7, [540, cy]); W.reset();
  const dim = 1 - 0.35 * fadeA(t, pl.e6Push - 0.6, 0.6);
  const m = matter({cx: 540, cy, A, d, cols: [-1, 0, 1], sideA: side, n: 8000, r: 2.4, a: dim, second: 0, band: [425, 1190, 60], warm: 0});
  const pushA = fadeA(t, pl.e6Push - 0.2), pullA = fadeA(t, pl.e7Pull - 0.25), kf = coulomb(d), beat = 1 + 0.08 * Math.sin(t * 5);
  const eA = fadeA(t, pl.e6 + 0.1, 0.5);
  const E = EPOS.map(([sg, x, y], i) => ({x: 540 + sg * x, y: (i < 2 ? m.yH + y : m.yD - y) + 5 * Math.sin(t * 2.1 + i), up: i < 2, sg})), z = 215;
  E.forEach((q, i) => {
    const n = q.up ? m.yD : m.yH, to = (tx, ty, sgn) => { const dx = (tx - q.x) * sgn, dy = (ty - q.y) * sgn, L = Math.hypot(dx, dy); return [dx / L, dy / L]; };
    W.electron(V(q.x, q.y, z), 27, 0, eA);
    const put = (v, L, col, a) => W.arrow3(V(q.x + v[0] * 29, q.y + v[1] * 29, z), V(q.x + v[0] * (29 + L), q.y + v[1] * (29 + L), z), 17, col, a);
    if (pushA > 0.01) { let fx = 0, fy = 0; for (const u of E) if (u.up !== q.up) { const dx = q.x - u.x, dy = q.y - u.y, L3 = Math.hypot(dx, dy) ** 3; fx += dx / L3; fy += dy / L3; } const L = Math.hypot(fx, fy); put([fx / L, fy / L], 125 * kf * pushA * beat, PAL.coolHi, pushA); }   // 상대 원자의 두 전자가 미는 힘의 합(쿨롱)
    if (pullA > 0.01) put(to(540, n, 1), 125 * kf * pullA * beat, PAL.warm, pullA);              // 상대 핵 쪽
  });
  const nuA = fadeA(t, pl.e7Plus - 0.2) ;
  if (nuA > 0.01) for (const y of [m.yH, m.yD]) W.nucleus(V(540, y, 60), 18 + 16 * nuA, 12, nuA, {p: '#D8662A', n: '#8E8A84'});
  three(stage, ['dots', 'balls', 'haze', 'arrows', 'shafts'], {});
  if (nuA > 0.01) for (const y of [m.yH, m.yD]) K.uText(stage, '+', W.projPx(540, y, 60)[0], W.projPx(540, y, 60)[1] + 2, {size: 44, weight: 700, color: '#FFFFFF', align: 'center', alpha: nuA, shadow: 'rgba(0,0,0,0.8)', shadowBlur: 8});
  K.tagBox(stage, '손의 원자', 170, 500, {size: 28, alpha: fadeA(t, ctx.scene.start + 0.2), color: PAL.border});
  K.tagBox(stage, '책상의 원자', 180, 1100, {size: 28, alpha: fadeA(t, ctx.scene.start + 0.2), color: PAL.border});
  // 계기: 가운데에서 왼쪽 = 밀어내는 힘, 오른쪽 = 끌어당기는 힘(같은 자, 같은 거리의 함수)
  const ga = fadeA(t, pl.e6Push - 0.2);
  withAlpha(c, ga, () => {
    const y = 1216, L = 330; K.unlitRect(stage, 60, y - 60, 960, 90, 1);
    rect(c, 540 - 390, y - 58, 780, 82, 12, rgba('#141418', 0.88), PAL.border, 2);
    rect(c, 540 - 4 - L * kf * pushA, y - 8, L * kf * pushA, 22, 4, PAL.cool);
    if (pullA > 0.01) rect(c, 540 + 4, y - 8, L * kf * pullA, 22, 4, PAL.warm);
    line(c, [[540, y - 14], [540, y + 20]], PAL.ink, 3);
    K.uText(stage, '밀어내는 힘', 345, y - 32, {size: 28, weight: 700, color: PAL.coolHi, align: 'center'});
    if (pullA > 0.01) K.uText(stage, '끌어당기는 힘', 735, y - 32, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', alpha: pullA});
  });
}

// ---------------------------------------------------------------------------------------------------
// essence — 똑같은 상태의 칸에 두 번째 전자가 들어가려다 막혀 밀려난다(칸 테두리 = 신호) → 1925: 칸마다 전자 하나씩
// ---------------------------------------------------------------------------------------------------
/** 칸(상태 하나): 투명한 상자 + 테두리. c = 중심 px, s = 한 변 px, g = 막는 빛(0..1). */
function cell(c, s, a, g = 0) {
  const h = s / 2, C = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) C.push([c[0] + x * h, c[1] + y * h, z * h]);
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { W.bar(V(...C[i]), V(...C[i | b]), 9 * s / 260 + 2, '#A9ABB0', a); if (g > 0.01) W.rod(V(...C[i]), V(...C[i | b]), 12 * s / 260 + 3, PAL.warm, g * a, true); }
  W.slab(V(c[0], c[1] + h - 3, 0), s, 8, s, '#6E727B', a, {rough: 0.9});
}
function essence(stage, t, p, ctx) {
  const pl = P(ctx), al = sceneA(t, ctx), q = prog(t, pl.k9Year - 0.35, pl.k9Year + 0.45), y0 = 850;
  K.headList(stage, t, [[0, '파울리 배타 원리', '같은 상태에 함께 못 있다'], [pl.k9 - 0.2, '배타', '남을 밀어낸다'], [pl.k9Year - 0.2, '1925 볼프강 파울리', '전자의 규칙']], fadeA(t, ctx.scene.start, 0.35));
  W.aim(sway(t, -14, 7, 13), 14, [540, y0]); W.reset();
  // 막힘: 두 번째 전자가 다가와(가속) 벽에서 막혀 물러난다. 가장 가까운 시도까지의 시간으로 자리를 정한다
  let gap = 9, hit = -1; pl.tries.forEach(T => { const dt = t - T; gap = Math.min(gap, dt < 0 ? -dt * 1.05 : dt * 1.5); if (dt >= 0) hit = Math.max(hit, 1 - dt / 0.7); });
  const s = lerp(350, 176, q), cx0 = lerp(390, 172, q), cy0 = lerp(y0, 940, q), n = 5, step = 184, glow = Math.max(0, hit);
  const rE = lerp(80, 42, q), enter = fadeA(t, ctx.scene.start + 0.1, 0.8);
  for (let i = 0; i < n; i++) { const a = i ? fadeA(t, pl.k9Year - 0.1 + i * 0.09, 0.4) : 1; if (a > 0.01) cell([cx0 + i * step, cy0], s, a, i === 0 ? glow : 0); }
  W.electron(V(cx0, cy0 + lerp(10, 5, q) - 260 * (1 - enter), 0), rE, 1, 1);
  const wall = cx0 + s / 2 + rE + 34, bx = wall + Math.min(250, 210 * Math.pow(gap, 0.9)) * (1 - q), shake = 0;
  // 1925: 두 번째 전자는 옆 칸으로, 나머지도 칸마다 하나씩(위에서 내려와 앉는다)
  const seat = k => prog(t, pl.k9Year - 0.1 + k * 0.42, pl.k9Year + 0.35 + k * 0.42);
  const appear = fadeA(t, pl.k8Two - 0.3, 0.4);
  { const g = seat(0); W.electron(V(lerp(bx, cx0 + step, g), lerp(cy0 + 10, cy0 + 5, g) - 150 * Math.sin(Math.PI * g), 0), rE, 1, appear, '#A9D2FA'); }
  for (let k = 1; k < 4; k++) { const g = seat(k); if (g > 0.01) W.electron(V(cx0 + (k + 1) * step, cy0 + 5 - 330 * (1 - g), 0), rE, 1, smooth(g * 3), '#7FB8F2'); }
  three(stage, ['balls', 'bars', 'slabs', 'rods', 'arrows', 'shafts'], {alpha: al});
  K.tagBox(stage, '상태 하나', cx0, cy0 + s / 2 + 70, {size: 32, alpha: al * fadeA(t, ctx.scene.start + 0.4) * (1 - q)});
  K.tagBox(stage, '똑같은 상태의 전자', 730, 590, {size: 32, alpha: al * fadeA(t, pl.k8Same - 0.2) * (1 - fadeA(t, pl.k9Year - 0.5, 0.3)), color: PAL.cool});
  K.note(stage, '설명용 그림 · 화살표 = 스핀', 540, NOTE_Y, {alpha: al * fadeA(t, pl.k8Two) * (1 - q)});
  K.bigNumber(stage, '1925', 540, 580, {size: 110, alpha: al * fadeA(t, pl.k9Year), sub: '볼프강 파울리', subSize: 36});
  K.tagBox(stage, '상태 하나에 전자 하나', 540, 1130, {size: 34, alpha: al * fadeA(t, pl.k9Rule - 0.3), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// stairs — 에너지 계단: 한 칸에 스핀이 반대인 둘까지 → 손 원자와 책상 원자의 낮은 칸이 차 있다
// ---------------------------------------------------------------------------------------------------
const ST = {x: 165, y: 1190, n: 5, w: 152, h: 104, dep: 190};
function stairs(stage, t, p, ctx) {
  const pl = P(ctx), al = sceneA(t, ctx), q = prog(t, pl.s11 - 0.45, pl.s11 + 0.45);
  K.headList(stage, t, [[0, '전자의 에너지 계단', '한 칸에 둘까지'], [pl.s11 - 0.2, '손과 책상의 원자', '낮은 칸은 이미 찼다']], fadeA(t, ctx.scene.start, 0.35));
  W.aim(lerp(sway(t, -17, 4, 12), -9, q), 15, [540, 860]); W.reset();
  const rise = i => smooth((t - (pl.s10Stair - 0.4 + i * 0.13)) / 0.45);
  const S1 = {x: lerp(ST.x, 78, q), y: 1190, n: 5, w: lerp(152, 86, q), h: lerp(104, 84, q), dep: lerp(190, 130, q)}, S2 = {...S1, x: 572, w: 86, h: 84, dep: 130};
  // 찬 칸(전자 둘)은 푸르스름하게, 빈 칸은 잿빛
  const st = (S, a, r, full) => { for (let i = 0; i < S.n; i++) { const H = S.h * (i + 1) * r(i), col = mix(i % 2 ? '#7C7F88' : '#8A8D95', FULLC, full(i)); if (H > 1) { W.slab(V(S.x + S.w * (i + 0.5), S.y - H / 2, 0), S.w - 3, H, S.dep, col, a, {rough: 0.85}); W.slab(V(S.x + S.w * (i + 0.5), S.y - H - 2, 0), S.w - 9, 5, S.dep - 8, mix(col, '#FFFFFF', 0.28), a, {rough: 0.8}); } } };
  const F = pl.s11Low - 0.5, f2 = pl.s10Opp + 0.55;
  st(S1, 1, rise, i => i === 0 ? fadeA(t, f2) : i === 1 ? fadeA(t, F + 0.16) : i === 2 ? fadeA(t, F + 0.8) : 0);
  if (q > 0.01) st(S2, 1, i => q, i => i < 3 ? fadeA(t, F + 0.16 + i * 0.32) : 0);
  const r = lerp(31, 18, q), drop = (S, i, j, t0, spin, a = 1, col) => { const g = prog(t, t0 - 0.55, t0), P0 = W.stepAt(S, i, j, r); P0.y += 2.6 * (1 - g); if (g > 0.005) W.electron(P0, r, spin, a * smooth(g * 3), col); };
  const f1 = pl.s10One + 0.35, f3 = pl.s10Two + 0.45;
  drop(S1, 0, -0.5, f1, 1);
  // 둘째 전자: 같은 스핀으로 다가와 칸 위에서 막혀 흔들리다가, 스핀이 뒤집히면 내려앉는다
  { const h = fadeA(t, pl.s10Spin - 0.5, 0.6), g = prog(t, f2 - 0.45, f2), sp = 1 - 2 * prog(t, pl.s10Opp - 0.1, pl.s10Opp + 0.3), P0 = W.stepAt(S1, 0, 0.5, r); P0.y += (0.95 + 0.12 * Math.sin((t - pl.s10Spin) * 9) * (1 - g)) * (1 - g) + 1.6 * (1 - h); if (h > 0.01) W.electron(P0, r, sp, h); }
  // 셋째: 맨 아래 칸이 찼으니 둘째 칸으로
  { const h = fadeA(t, pl.s10Two - 0.75, 0.5), g = prog(t, f3 - 0.6, f3), a = W.stepAt(S1, 0, 0, r), b = W.stepAt(S1, 1, -0.5, r); a.y += 1.15; const P0 = a.lerp(b, g); P0.y += 0.55 * Math.sin(Math.PI * g) + 1.4 * (1 - h); if (h > 0.01) W.electron(P0, r, 1, h); }
  // s11: 손 원자의 나머지와 책상 원자의 낮은 세 칸이 찬다
  [[1, 0.5, -1], [2, -0.5, 1], [2, 0.5, -1]].forEach(([i, j, sp], k) => drop(S1, i, j, F + 0.16 + k * 0.32, sp));
  [[0, -0.5, 1], [0, 0.5, -1], [1, -0.5, 1], [1, 0.5, -1], [2, -0.5, 1], [2, 0.5, -1]].forEach(([i, j, sp], k) => drop(S2, i, j, F + k * 0.16, sp, 1, DESKC));
  const ax = fadeA(t, pl.s10Stair - 0.2) * (1 - q);
  W.arrow3(V(100, 1190, 0), V(100, 1190 - 560 * ax, 0), 12, '#CFCAC2', ax);
  three(stage, ['balls', 'slabs', 'arrows', 'shafts'], {alpha: al});
  K.tagBox(stage, '에너지', 130, 575, {size: 30, alpha: al * ax});
  K.tagBox(stage, '스핀이 반대인 둘', 430, 700, {size: 32, alpha: al * fadeA(t, f2 - 0.1) * (1 - q), color: PAL.cool});
  K.note(stage, '설명용 모형 · 칸의 높이는 그림용', 540, NOTE_Y, {alpha: al * fadeA(t, pl.s10Stair)});
  const ta = al * fadeA(t, pl.s11 + 0.1);
  K.tagBox(stage, '손의 원자', 270, 640, {size: 32, alpha: ta, color: PAL.cool}); K.tagBox(stage, '책상의 원자', 770, 640, {size: 32, alpha: ta, color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// press — 가장 중요한 장면. 거리 d 하나로: 구름의 겹침(왼쪽) · 전자가 오른 칸(오른쪽 위) · 에너지 곡선의 공(오른쪽 아래) · 힘 화살표
// ---------------------------------------------------------------------------------------------------
const SP = {x: 520, y: 830, n: 6, w: 82, h: 52, dep: 110}, GR = {x0: 556, x1: 985, y0: 1188, y1: 905, d0: 0.5, d1: 0.362, e1: 1.12};
const gx = d => lerp(GR.x0, GR.x1, (GR.d0 - d) / (GR.d0 - GR.d1)), gy = e => lerp(GR.y0, GR.y1, e / GR.e1);
function press(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, al = sceneA(t, ctx), d = pl.dPress(t), e = energy(d), F = force(d), k = hops(d);
  K.headList(stage, t, [[0, '손을 누르면', '구름이 겹치기 시작한다'], [pl.p13 - 0.2, '낮은 칸은 찼으니', '전자가 높은 칸으로'], [pl.p14 - 0.2, '에너지가 치솟는다', '오르막이 곧 미는 힘'], [pl.p15 - 0.2, '조금만 더 눌러도', '힘은 몇 배로']], fadeA(t, ctx.scene.start, 0.35));
  const q = prog(t, pl.p13 - 0.55, pl.p13 + 0.5), A = lerp(56, 46, q), cx = lerp(540, 270, q), cy = lerp(880, 845, q);
  W.aim(sway(t, 0, 3, 11), 8, [540, 840]); W.reset();
  const m = matter({cx, cy, A, d, cols: [-1, 0, 1], sideA: 1 - q, n: 8500, r: 2.4, band: [425, 1245, 70], hold: 0.92, second: 0.7 * (1 - q), rmax: lerp(5.4, 4.5, q)});
  // 힘 화살표: 누르는 힘(잿빛, 일정) ↓ 와 밀어내는 힘(난색, F(d)) ↑ — 같은 자(멈춘 자리에서 길이가 같다)
  const fa = fadeA(t, pl.p14Slope - 0.3, 0.5), pushA = fadeA(t, pl.p12Press - 0.2, 0.5), L = 185, zf = 230;
  W.arrow3(V(cx - 78, m.yH - 175, zf), V(cx - 78, m.yH - 175 + L, zf), 24, PUSH, pushA);
  if (fa > 0.01) W.arrow3(V(cx + 78, m.yM + 15, zf), V(cx + 78, m.yM + 15 - Math.max(16, L * F * fa), zf), 24, FORCE, fa);
  // 계단: 낮은 세 칸은 찼고, 겹친 만큼(E(d)) 전자 둘이 위 칸으로 올라간다
  const sa = fadeA(t, pl.p13 - 0.1, 0.5), rS = 19;
  if (sa > 0.01) {
    W.stairs(SP, sa, i => i < 3 ? FULLC : null);
    for (let i = 0; i < 3; i++) for (const j of [-0.5, 0.5]) W.electron(W.stepAt(SP, i, j, rS), rS, j < 0 ? 1 : -1, sa, DESKC);
    const come = prog(t, pl.p13Full - 0.2, pl.p13Full + 0.8), hov = 1 - smooth(k / 0.5);
    for (const j of [-0.5, 0.5]) { const P0 = W.stepAt(SP, 2 + k, j, rS); P0.y += hov * (0.62 + 0.035 * Math.sin(t * 8 + j)); const from = V(500, 640, 40); const P1 = from.lerp(P0, come); if (come > 0.01) {
      W.electron(P1, rS, j < 0 ? 1 : -1, sa * smooth(come * 3), '#A9D2FA'); } }
    // 올라간 에너지(빛): 셋째 칸 높이에서 지금 높이까지
    if (k > 0.05) { const b = W.stepAt(SP, 2 + k, 0, rS), base = V(0, SP.y - SP.h * 3, 0).y, zz = SP.dep * 0.005 + 0.06; if (b.y - 0.4 > base) W.rod(new THREE.Vector3(b.x, base, zz), new THREE.Vector3(b.x, b.y - 0.4, zz), 14, '#FF8A3A', 0.8 * smooth(k * 2) * sa, true); }
  }
  // 에너지 곡선(판 위의 선과 공)
  const ga = fadeA(t, pl.p13Some - 0.2, 0.6);
  if (ga > 0.01) {
    W.slab(V((GR.x0 + GR.x1) / 2, (GR.y0 + GR.y1) / 2 + 4, -14), GR.x1 - GR.x0 + 50, GR.y0 - GR.y1 + 60, 10, '#1D1D22', ga, {flat: true});
    W.rod(V(GR.x0, GR.y0, 0), V(GR.x1, GR.y0, 0), 3, PAL.grey, ga); W.rod(V(GR.x0, GR.y0, 0), V(GR.x0, GR.y1 - 10, 0), 3, PAL.grey, ga);
    const pts = [], pts2 = []; for (let i = 0; i <= 70; i++) { const dd = lerp(GR.d0, D_STOP - 0.002, i / 70); (dd >= d ? pts : pts2).push(V(gx(dd), gy(energy(dd)), 2)); }
    W.polyline(pts2, 3, PAL.muted, 0.55 * ga); W.polyline(pts, 6, FORCE, ga);
    if (t > pl.nudge[0]) for (const [tt, dd] of pl.ghosts) if (t > tt + 0.15 && dd > d + 0.004) W.ball(V(gx(dd), gy(energy(dd)), 8), 9, '#B5763F', 0.55 * ga);
    if (d < GR.d0) W.ball(V(gx(d), gy(e) - 6, 14), 15, '#F0A060', ga, {rough: 0.45});
  }
  three(stage, ['dots', 'balls', 'haze', 'arrows', 'shafts', 'slabs', 'rods'], {alpha: al});
  // 글
  K.tagBox(stage, '손의 원자', lerp(160, 120, q), m.yH - 60 * (1 - q) - 120 * q, {size: 28, alpha: al * fadeA(t, pl.p12) * (1 - q), color: PAL.cool});
  K.tagBox(stage, '책상의 원자', 165, m.yD + 40, {size: 28, alpha: al * fadeA(t, pl.p12) * (1 - q), color: PAL.cool});
  K.tagBox(stage, '손', 100, m.yH, {size: 30, alpha: al * q, color: PAL.cool}); K.tagBox(stage, '책상', 100, m.yD, {size: 30, alpha: al * q, color: PAL.cool});
  K.tagBox(stage, '겹친 자리에 전자가 몰린다', 540, m.yM, {size: 30, alpha: al * fadeA(t, pl.p12More - 0.2) * (1 - fadeA(t, pl.p12End + 0.2, 0.3)), color: PAL.warm});
  K.tagBox(stage, '찬 칸', 643, 856, {size: 26, alpha: al * sa});
  withAlpha(c, al * ga, () => { K.uText(stage, '에너지', GR.x0 + 62, GR.y1 + 12, {size: 26, weight: 700, color: PAL.warmHi, align: 'center'}); K.uText(stage, '가까울수록 →', GR.x1 - 92, GR.y0 + 24, {size: 24, weight: 500, color: PAL.muted, align: 'center'}); });
  K.note(stage, '설명용 모형 · 구름과 칸은 크게 그림', 540, NOTE_Y, {alpha: al * smooth((q - 0.6) / 0.4)});
  const na = al * fadeA(t, pl.nudge[0] + 0.1), f0 = force(0.418);
  const ta = al * fa;
  if (na < 0.5) K.tagBox(stage, '밀어내는 힘', 270, 1212, {size: 32, alpha: ta * (1 - na * 2), color: PAL.warm});
  else K.tagBox(stage, `밀어내는 힘 ${(F / f0).toFixed(1)}배`, 270, 1212, {size: 36, alpha: ta * (na * 2 - 1), color: PAL.warm, ink: PAL.warmHi});
}

// ---------------------------------------------------------------------------------------------------
// norule — 가정: 규칙이 없다면 전자가 모두 맨 아래 칸으로, 물질 덩어리가 줄어든다 → 1967: 규칙 덕분에 부피가 지켜진다
// ---------------------------------------------------------------------------------------------------
const SN = {x: 150, y: 1195, n: 6, w: 130, h: 58, dep: 150};
function norule(stage, t, p, ctx) {
  const pl = P(ctx), al = sceneA(t, ctx), off = t >= pl.ruleOff && t < pl.ruleOn;
  K.headList(stage, t, [[0, '이 규칙이 없다면', '물질은 부피를 잃는다'], [pl.n17 - 0.2, '1967 다이슨 · 레너드', '규칙이 물질을 지탱한다']], fadeA(t, ctx.scene.start, 0.35));
  const fall = prog(t, pl.shrink[0], pl.shrink[1]) * (1 - prog(t, pl.grow[0], pl.grow[1])), s = lerp(1, 0.34, fall);
  W.aim(sway(t, -20, 6, 14), 14, [540, 830]); W.reset();
  // 물질 덩어리: 원자 5×4×3. 처음 부피의 테두리는 그대로 남긴다(잔상)
  const c0 = [540, 668], G = 82, R = 40;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) W.ball(V(c0[0] + (i - 2) * G * s, c0[1] + (j - 1.5) * G * s, (k - 1) * G * s), R * s, (i + j + k) % 2 ? '#7FA9D6' : '#8FB8E2', 1, {rough: 0.7});
  const h = [2.5 * G + 4, 2 * G + 4, 1.5 * G + 4], C = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) C.push(V(c0[0] + x * h[0], c0[1] + y * h[1], z * h[2]));
  const fr = 0.25 + 0.75 * smooth(fall * 3); for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) W.rod(C[i], C[i | b], 3, '#CFCAC2', 0.75 * fr);
  // 계단과 전자 여덟: 칸마다 둘 → (규칙 없음) 모두 맨 아래 칸 → 다시 칸마다 둘
  const fade8 = i => prog(t, pl.fall[0] + (i - 1) * 0.22, pl.fall[0] + 0.4 + (i - 1) * 0.22) * (1 - prog(t, pl.rise[0] + 0.5 + (i - 1) * 0.15, pl.rise[0] + 0.8 + (i - 1) * 0.15));
  W.stairs(SN, 1, i => i < 4 ? mix(i % 2 ? '#747781' : '#686B75', FULLC, i ? 1 - fade8(i) : 1) : null); const r = 24;
  for (let n = 0; n < 8; n++) {
    const i = n >> 1, j = n % 2 ? 0.5 : -0.5, t1 = pl.fall[0] + (n < 2 ? 0 : (i - 1) * 0.22 + (n % 2) * 0.1), g = n < 2 ? 0 : prog(t, t1, t1 + 0.55 + 0.1 * i) * (1 - prog(t, pl.rise[0] + (i - 1) * 0.15, pl.rise[0] + 0.7 + (i - 1) * 0.15));
    const a = W.stepAt(SN, i, j, r), pile = [[-0.5, 0, 0], [0.5, 0, 0], [-0.5, 0, 1], [0.5, 0, 1], [-0.5, 0, -1], [0.5, 0, -1], [-0.28, 1, 0.5], [0.28, 1, 0.5]][n], b = W.stepAt(SN, 0, pile[0], r);
    b.y += (pile[1] * 1.6 - 0.95) * r * 0.01; b.z += pile[2] * r * 2 * 0.01;
    const P0 = a.clone().lerp(b, g); P0.y += 0.5 * Math.sin(Math.PI * g) * (i ? 1 : 0); if (n < 2) P0.z += 0; W.electron(P0, r, n % 2 ? -1 : 1, 1, n % 2 ? '#8EC3F5' : '#7FB8F2');
  }
  three(stage, ['balls', 'slabs', 'rods', 'arrows', 'shafts'], {alpha: al});
  K.tagBox(stage, '배타 원리 없음 — 가정', 540, NOTE_Y + 4, {size: 30, alpha: al * win(t, pl.ruleOff - 0.1, pl.ruleOn - 0.25, 0.3), color: PAL.border});
  K.tagBox(stage, '배타 원리 있음', 540, NOTE_Y + 4, {size: 30, alpha: al * Math.max(1 - fadeA(t, pl.ruleOff - 0.35, 0.25), fadeA(t, pl.ruleOn)), color: PAL.warm});
  K.tagBox(stage, '처음 부피', 875, 590, {size: 28, alpha: al * smooth(fall * 2)});
  K.tagBox(stage, '맨 아래 칸에 모두', 300, 1030, {size: 28, alpha: al * win(t, pl.n16Pile + 0.5, pl.ruleOn - 0.2), color: PAL.cool});
  K.note(stage, '설명용 모형', 930, 1222, {alpha: al, size: 24});
}

// ---------------------------------------------------------------------------------------------------
// star — 지구 옆에서 별이 눌려 지구만 한 백색왜성이 된다. 중력(안쪽 화살표) ↔ 전자의 버팀(바깥쪽 화살표)
// ---------------------------------------------------------------------------------------------------
function star(stage, t, p, ctx) {
  const pl = P(ctx), al = sceneA(t, ctx), R = pl.starR(t), rs = 180 * R, S0 = [735, 830], E0 = [255, 830];
  K.headList(stage, t, [[0, '같은 규칙이 별도', '백색왜성']], fadeA(t, ctx.scene.start, 0.35));
  W.aim(sway(t, 0, 3, 12), 4, [540, 830]); W.reset();
  W.earthAt(V(...E0, 0), 180, -2.1 + (t - ctx.scene.start) * 0.13, 1);
  W.ball(V(...S0, 0), rs * 0.99, '#7F97B5', 1, {rough: 1});
  W.glowBall(V(...S0, 0), rs, '#DCEBFF', 0.54); for (let k = 1; k <= 14; k++) W.glowBall(V(...S0, 0), rs * (1 + 0.022 * k), '#BBD8FF', 0.030 * (1 - k / 16));
  const ga = fadeA(t, pl.t18Star + 0.1), ha = fadeA(t, pl.t18WD - 0.2), z = rs + 20, N = 8;
  for (let i = 0; i < N; i++) {
    const th = (i + 0.5) / N * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), Lg = 92 * starPull(R), Lp = 92 * starPush(R), o = rs + 22;
    W.arrow3(V(S0[0] + c * (o + Lg), S0[1] + s * (o + Lg), 0), V(S0[0] + c * o, S0[1] + s * o, 0), 17, PUSH, ga);
    if (ha > 0.01) { const r1 = rs * 0.93, r0 = r1 - Lp * ha; W.arrow3(V(S0[0] + c * r0, S0[1] + s * r0, z), V(S0[0] + c * r1, S0[1] + s * r1, z), 17, '#3E7FC4', ha); W.ball(V(S0[0] + c * r0, S0[1] + s * r0, z), 15, '#3E7FC4', ha); }
  }
  three(stage, ['balls', 'earth', 'gballs', 'arrows', 'shafts'], {alpha: al});
  K.tagBox(stage, '지구', E0[0], 1120, {size: 34, alpha: al}); K.tagBox(stage, '백색왜성', S0[0], 1160, {size: 34, alpha: al * fadeA(t, pl.t18WD - 0.1), color: PAL.cool});
  K.tagBox(stage, '중력', S0[0] - 0, 500, {size: 30, alpha: al * ga}); K.tagBox(stage, '전자가 버팀', S0[0], 830, {size: 28, alpha: al * fadeA(t, pl.t18Hold - 0.3), color: PAL.cool});
  K.note(stage, '질량은 태양의 절반쯤, 크기는 지구만 하다', 540, NOTE_Y, {alpha: al * fadeA(t, pl.t18Earth), size: 26});
}

// ---------------------------------------------------------------------------------------------------
// neutrino — 전하가 없고 전자와 종류도 다른 중성미자(빛나는 점 = 신호)는 손과 책상을 그대로 지나간다
// ---------------------------------------------------------------------------------------------------
const NUS = Array.from({length: 40}, (_, i) => { const f = x => { const a = Math.sin(x * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); }; return {x: 60 + 960 * f(i + 1), z: -420 + 560 * f(i + 91), ph: f(i + 47), v: 0.9 + 0.25 * f(i + 13)}; });
function neutrino(stage, t, p, ctx) {
  const pl = P(ctx), al = sceneA(t, ctx), t0 = pl.u19 + 0.1, gh = 1 - 0.52 * fadeA(t, pl.u19Nu - 0.4, 0.8);
  K.headList(stage, t, [[0, '전하 없음 · 전자와 다른 종류', '중성미자는 그대로 지나간다']], fadeA(t, ctx.scene.start, 0.35));
  handView(t, 0, 0, {al: gh, yaw: sway(t, -8, 3, 12), pitch: 24, py: 890});
  let passed = 0;
  for (const u of NUS) { const T = 1.9 / u.v, tt = t - t0 - u.ph * T; if (tt < 0) continue; const n = Math.floor(tt / T), f = tt / T - n; passed += n + (f > 0.8 ? 1 : 0);
    const y = lerp(590, 1330, f), x = u.x + (f - 0.5) * 90, a = Math.min(1, f * 8, (1 - f) * 7);
    W.glowBall(V(x, y, u.z), 8, '#CFE6FF', 1.5 * a); W.rod(V(x - 9, y - 110, u.z), V(x, y, u.z), 4, '#8FC4FF', 0.45 * a, true); }
  three(stage, ['hand', 'desk', 'gballs', 'rods'], {rect: [0, 412, 1080, 940], feather: [60, 120], alpha: al});
  K.tagBox(stage, `지나간 중성미자 ${passed}`, 540, 508, {size: 34, alpha: al * fadeA(t, pl.u19Nu - 0.2), color: PAL.cool});
  K.note(stage, '아주 드물게만 부딪힌다 · 점은 크게 그림', 540, NOTE_Y, {alpha: al * fadeA(t, pl.u19Kind)});
}

// ---------------------------------------------------------------------------------------------------
// close — 손이 책상 위에 놓인 모습 + 돋보기 속 두 구름이 마주 눌려 멈춘 모습 + 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), al = fadeA(t, ctx.scene.start, 0.4), t1 = pl.q20 + 0.9;
  handView(t, 4 * (1 - prog(t, t1 - 0.9, t1)), 0.04 * smooth((t - t1) / 6), {yaw: lerp(-14, -5, smooth((t - ctx.scene.start) / 9)), pitch: 34, px: 590});
  three(stage, ['hand', 'desk'], {rect: [0, 520, 1080, 1000], feather: [120, 140], alpha: al});
  // 돋보기: 집게손가락 끝과 책상이 닿은 자리 — 두 구름이 눌리다 멈춘 모습(누르기 장면과 같은 모형)
  const la = fadeA(t, pl.q20Full - 0.5, 0.5) * al;
  if (la > 0.01) {
    const L = [212, 712], rL = 150 * (0.6 + 0.4 * la), tip = W.project(W.handPt(17.9, 4.75, 0.1)), dx = tip[0] - L[0], dy = tip[1] - L[1], n = Math.hypot(dx, dy);
    line(stage.ctx, [[L[0] + dx / n * rL, L[1] + dy / n * rL], tip], rgba('#F1EDE6', 0.85 * la), 3);
    W.aim(0, 0, L); W.reset();
    const d = D_STOP + 0.16 * Math.pow(1 - clamp((t - pl.q20Full + 0.3) / 1.6), 2.2);
    matter({cx: L[0], cy: L[1], A: 24, d, cols: [-1, 0, 1], n: 4200, r: 1.7, second: 1, hz: 0.6});
    W.lens(stage, L[0], L[1], rL, la, rect3 => three(stage, ['dots', 'balls', 'haze'], {rect: rect3, feather: [0, 0]}));
    const c = stage.ctx; c.save(); c.globalAlpha *= la; c.beginPath(); c.arc(L[0], L[1], rL, 0, 2 * Math.PI); c.strokeStyle = PAL.ink; c.lineWidth = 5; c.stroke(); c.restore();
  }
  K.closing(stage, K.fadeIn(t, pl.q20, 0.5), K.fadeIn(t, pl.q20 + 0.6, 0.5));
}

export const scenes = {hook, size, cloud, charge, essence, stairs, press, norule, star, neutrino, close};
