// 112 레인센서 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 발광 다이오드의 적외선이 45도로 유리 바깥 면에 닿음 → 바깥이 공기면
// 전부 되튐(전반사) → 광 다이오드에 그대로 → 빗방울이 앉으면 바깥이 물이라 일부가 빠져나감 → 광 다이오드의 빛이 줄어듦 →
// 와이퍼가 움직임 → 닦이면 빛이 다시 늘고 와이퍼가 쉼.
// 무대는 모두 three.js(world3d.mjs): 차·앞유리·와이퍼·센서 상자·유리 단면·빛줄기·빗방울·수영장·카메라 모듈. 2D 는 글·이름표·
// 각도 호·신호 막대만. 적외선은 눈에 보이지 않는다 — 분홍 빛줄기는 그림용(쪽지로 적는다). 색(2026-12-16 사용자 "몽글몽글하게
// 예쁜 영상"): 복숭아색 차, 민트빛 유리, 라벤더 센서, 하늘색 물.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, arrow, ring} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => smooth((t - a) / d) * (1 - smooth((t - b) / d));
const NOTE_Y = 1214;
const bottomNote = (stage, s, a = 1) => K.note(stage, s, 540, NOTE_Y, {alpha: a});
const sceneA = (t, ctx) => fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));

/** 3D 한 번 그리기: 보일 묶음, 카메라 [yaw, pitch, pivot, zoom], 투명도. 배경(env)은 늘 함께. */
function three(stage, t, names, cam, alpha = 1, env = {}) {
  if (alpha <= 0.01) return;
  W.setEnv(t, env); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha});
}
const at = (x, y, z = 0) => W.project(W.V(x, y, z));
const CAM = {car: [-10, 6, [540, 880], 1], sec: [-12, 10, [540, 820], 1], pool: [-6, 4, [540, 900], 1], myth: [-8, 8, [540, 860], 1]};

/** 각도 호(2D): 중심 c, 법선(아래쪽, 캔버스 90°)에서 deg 만큼. */
function angleArc(c, cen, deg, col, a, label, stage, r = 110, side = -1, dash = null) {
  if (a <= 0.01) return;
  const a0 = Math.PI / 2, a1 = a0 - side * deg * Math.PI / 180;
  withAlpha(c, a, () => { c.beginPath(); c.arc(cen[0], cen[1], r, Math.min(a0, a1), Math.max(a0, a1)); c.strokeStyle = col; c.lineWidth = 5; if (dash) c.setLineDash(dash); c.stroke(); c.setLineDash([]); });
  if (label) { const m = (a0 + a1) / 2; K.tagBox(stage, label, cen[0] + Math.cos(m) * (r + 62), cen[1] + Math.sin(m) * (r + 40), {alpha: a, size: 24, color: col}); }
}
/** 법선(유리 면에 수직인 선) — 점선. */
function normalLine(c, cen, a) { if (a <= 0.01) return; withAlpha(c, a, () => line(c, [[cen[0], cen[1] - 150], [cen[0], cen[1] + 170]], PAL.ink, 3, {dash: [10, 10]})); }
/** 광 다이오드 신호 막대(2D). v 0..1. */
function meter(stage, v, a, y = 1120, label = '광 다이오드에 닿는 빛') {
  if (a <= 0.01) return;
  const c = stage.ctx, x0 = 240, w = 600, h = 30;
  K.unlitRect(stage, x0 - 20, y - 64, w + 40, h + 84, 1);
  withAlpha(c, a, () => {
    stage.text(label, 540, y - 24, {size: 26, weight: 600, color: PAL.muted, align: 'center', ...K.so});
    rect(c, x0, y, w, h, 15, rgba('#141416', 0.85), rgba(PAL.border, 1), 2);
    rect(c, x0 + 3, y + 3, Math.max(0, (w - 6) * clamp(v)), h - 6, 12, lerp(0, 1, v) > 0.6 ? PAL.mint : PAL.irHi);
  });
}

// ---------------------------------------------------------------------------------------------------
// 차 한 컷: 와이퍼 각 · 빗방울
// ---------------------------------------------------------------------------------------------------
function carDraw(stage, t, st, cam, a = 1, env = {}) { W.car.set(st); three(stage, t, ['car'], cam, a, env); }
const sweep = (t, a, b, up = true) => { const q = prog(t, a, b); return up ? 105 * q : 105 * (1 - q); };

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 젖은 앞유리 → 와이퍼가 쓸고 → 룸미러 뒤 센서로 다가감 → 다시 빗방울, 와이퍼
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  const pl = P(ctx);
  let wipe = 0, swept = null, regrow = null;
  if (t < pl.hWipe1[1]) { wipe = sweep(t, ...pl.hWipe1); swept = wipe; }
  else if (t < pl.hWipe3[0]) { wipe = sweep(t, ...pl.hWipe2, false); swept = 105; regrow = 0.75 * smooth((t - 2.0) / 2.4); }
  else { wipe = t < 5.0 ? sweep(t, pl.hWipe3[0], 5.0) : sweep(t, 5.0, pl.hWipe3[1], false); swept = t < 5.0 ? wipe : 105; }
  const z = prog(t, 0, 2.0), zz = prog(t, ...pl.hZoom), out = prog(t, pl.hWipe3[0], pl.hWipe3[1]);
  const zoom = lerp(1, 1.34, z) + 0.6 * zz * (1 - out) , piv = [540, lerp(880, 760, zz * (1 - out))];
  carDraw(stage, t, {wipe, drops: 1, swept, regrow, led: t > 2.2 ? 0.5 + 0.5 * Math.sin(t * 9) ** 2 : 0}, [-10 + 4 * z, 6, piv, zoom], 1, {rain: 1});
  bottomNote(stage, '적외선은 실제로 보이지 않음 · 색은 그림용', win(t, pl.hZoom[0] + 0.4, ctx.scene.end - 0.4));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 룸미러 뒤의 작은 상자, 1970 시트로엥(와이퍼 모터 전류), 1996 캐딜락 레인센스(빛 방식)
// ---------------------------------------------------------------------------------------------------
function origin(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.o2, '어디에 있나', '룸미러 뒤 작은 상자'], [pl.o3, '1970년 · 시트로엥', '모터 전류로 짐작'], [pl.o4, '1996년형 · 캐딜락', '빛 방식, 레인센스']]);
  if (t < pl.o3) {
    const a = fadeA(t, pl.o2, 0.35) * (1 - smooth((t - (pl.o3 - 0.35)) / 0.35)), z = prog(t, pl.o2Mirror - 0.4, pl.o2Box + 0.4);
    carDraw(stage, t, {wipe: 0, drops: 0.3, led: z}, [-10, 6, [540, lerp(880, 760, z)], lerp(1, 1.9, z)], a, {rain: 0.4});
    K.tagBox(stage, '앞유리', 540, 470, {alpha: win(t, pl.o2Glass, pl.o2Mirror) * a, color: PAL.glassEdge});
    const s = at(540, 722, W.GLASS.z(722)), m = at(540, 770, W.GLASS.z(770));
    K.tagBox(stage, '룸미러', m[0] + 220, m[1] + 120, {alpha: win(t, pl.o2Mirror, pl.o3 - 0.3) * a});
    withAlpha(c, win(t, pl.o2Mirror, pl.o3 - 0.3) * a, () => line(c, [[m[0] + 150, m[1] + 100], [m[0] + 80, m[1] + 20]], PAL.cream, 3));
    K.tagBox(stage, '레인센서', s[0] - 200, s[1] - 120, {alpha: win(t, pl.o2Box - 0.3, pl.o3 - 0.3) * a, color: PAL.sensor});
    withAlpha(c, win(t, pl.o2Box - 0.3, pl.o3 - 0.3) * a, () => line(c, [[s[0] - 140, s[1] - 100], [s[0] - 50, s[1] - 25]], PAL.cream, 3));
  } else if (t < pl.o4) {
    const a = fadeA(t, pl.o3, 0.35) * (1 - smooth((t - (pl.o4 - 0.35)) / 0.35)), sw = (t - pl.o3Motor) / 1.2, wipe = sw > 0 ? 52 + 52 * Math.sin(sw * Math.PI * 2 - Math.PI / 2) : 0;
    carDraw(stage, t, {wipe, drops: 0.5, motor: true}, [-14, 10, [540, 930], 1.15], a, {rain: 0.7});
    const mp = at(540, 1010, 300);
    K.tagBox(stage, '와이퍼 모터', mp[0], mp[1] + 120, {alpha: win(t, pl.o3Motor, pl.o4 - 0.3) * a});
    K.tagBox(stage, '흐르는 전류', mp[0], mp[1] - 150, {alpha: win(t, pl.o3Cur, pl.o4 - 0.3) * a, color: PAL.gold});
    withAlpha(c, win(t, pl.o3Cur, pl.o4 - 0.3) * a, () => { const pts = []; for (let i = 0; i <= 30; i++) pts.push([mp[0] - 160 + i * 10.7, mp[1] - 90 + Math.sin(i * 0.9 - t * 8) * 10]); line(c, pts, PAL.gold, 4); });
    K.note(stage, '유리가 젖었는지를 짐작', 540, NOTE_Y, {alpha: win(t, pl.o3Guess - 0.2, pl.o4 - 0.3) * a});
  } else {
    const a = fadeA(t, pl.o4, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35)), bq = prog(t, pl.o4Light - 0.2, pl.o4Light + 1.4) * 2;
    W.section.set({beam: bq, refl: 1, drop: 0, led: 1});
    three(stage, t, ['section'], CAM.sec, a, {rain: 0.3});
    K.tagBox(stage, '적외선 빛', 540, 520, {alpha: win(t, pl.o4Light, ctx.scene.end - 0.4) * a, color: PAL.ir});
    bottomNote(stage, '적외선은 실제로 보이지 않음 · 색은 그림용', win(t, pl.o4Light + 0.3, ctx.scene.end - 0.4) * a);
  }
}

// ---------------------------------------------------------------------------------------------------
// 유리 단면 한 컷(section) + 라벨 도우미
// ---------------------------------------------------------------------------------------------------
function secDraw(stage, t, st, a, env = {rain: 0.3}) { W.section.set(st); three(stage, t, ['section'], CAM.sec, a, env); return at(...W.SEC.hit, 0); }

function essence(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '한 줄로', '레인센서']]);
  const dq = prog(t, pl.e5Drop - 0.2, pl.e5Drop + 0.5), lq = prog(t, pl.e5Less - 0.3, pl.e5Less + 0.6);
  secDraw(stage, t, {beam: 2, refl: 1 - 0.55 * lq, esc: lq, drop: dq, led: 1, pdLit: 1 - 0.55 * lq}, a);
  K.tagBox(stage, '유리 속에서 되튀는 빛', 540, 470, {alpha: win(t, pl.e5Glass, ctx.scene.end - 0.4) * a, color: PAL.ir});
  K.tagBox(stage, '빗방울', 760, 600, {alpha: win(t, pl.e5Drop, ctx.scene.end - 0.4) * a, color: PAL.water});
  meter(stage, 1 - 0.55 * lq, win(t, pl.e5Back, ctx.scene.end - 0.4) * a);
}

function inside(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '상자 안', '빛을 내고, 빛을 잰다'], [pl.i7, '적외선', '45도로 유리 속에']]);
  const bq = prog(t, pl.i7In - 0.4, pl.i7Out + 0.3);
  const H = secDraw(stage, t, {beam: bq, refl: 1, led: fadeA(t, pl.i6Led - 0.2, 0.3), pdLit: 0}, a);
  const L = at(...W.SEC.led, 0), D = at(...W.SEC.pd, 0);
  K.tagBox(stage, '발광 다이오드', L[0], L[1] + 140, {alpha: win(t, pl.i6Led, ctx.scene.end - 0.4) * a, color: PAL.ir});
  K.tagBox(stage, '광 다이오드', D[0], D[1] + 140, {alpha: win(t, pl.i6Pd, ctx.scene.end - 0.4) * a, color: PAL.mint});
  K.note(stage, '적외선을 냄', L[0], L[1] + 190, {alpha: win(t, pl.i6Led + 0.3, pl.i7) * a});
  K.note(stage, '빛의 세기를 잼', D[0], D[1] + 190, {alpha: win(t, pl.i6Pd + 0.3, pl.i7) * a});
  normalLine(c, H, win(t, pl.i7Ang, ctx.scene.end - 0.4) * a);
  angleArc(c, H, 45, PAL.ir, win(t, pl.i7Ang + 0.2, ctx.scene.end - 0.4) * a, '45°', stage, 110, -1);
  K.tagBox(stage, '유리', 170, 760, {alpha: a, color: PAL.glassEdge});
  bottomNote(stage, '적외선은 실제로 보이지 않음 · 색은 그림용', win(t, pl.i7In, ctx.scene.end - 0.4) * a);
}

function dry(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '마른 유리', '빛이 모두 되튄다'], [pl.d9, '이름', '전반사'], [pl.d10, '마른 유리', '비 없음']]);
  const bq = 1 + prog(t, pl.d8Back - 0.3, pl.d8Back + 0.8);
  const H = secDraw(stage, t, {beam: bq, refl: 1, led: 1, pdLit: prog(t, pl.d10Reach - 0.3, pl.d10Reach + 0.3)}, a);
  K.tagBox(stage, '바깥: 공기', 540, 520, {alpha: win(t, pl.d8Air, ctx.scene.end - 0.4) * a, color: PAL.sky});
  normalLine(c, H, win(t, pl.d9Normal, pl.d10 + 0.2) * a);
  K.tagBox(stage, '면에 수직인 선', H[0] + 190, H[1] - 120, {alpha: win(t, pl.d9Normal, pl.d10) * a, size: 24});
  angleArc(c, H, 45, PAL.ir, win(t, pl.d9Normal + 0.2, pl.d10 + 0.2) * a, '45°', stage, 110, -1);
  angleArc(c, H, 42, PAL.gold, win(t, pl.d9Ang, pl.d10 + 0.2) * a, '약 42°', stage, 170, 1, [12, 9]);
  K.note(stage, '45°가 약 42°보다 크다 → 전반사', 540, NOTE_Y, {alpha: win(t, pl.d9Ang + 0.4, pl.d10 + 0.2) * a});
  meter(stage, 1, win(t, pl.d10Reach, ctx.scene.end - 0.4) * a);
  K.tagBox(stage, '비 없음', 540, 1010 + 0, {alpha: win(t, pl.d10None, ctx.scene.end - 0.4) * a, color: PAL.mint});
}

function wet(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '빗방울이 앉으면', '바깥이 물이 된다'], [pl.w12, '물', '전반사 문턱이 커진다'], [pl.w13, '45° < 약 60°', '일부가 빠져나간다']]);
  const dq = prog(t, pl.w11Drop - 0.1, pl.w11Drop + 0.6), eq = prog(t, pl.w13Esc - 0.6, pl.w13Esc + 0.4);
  const H = secDraw(stage, t, {beam: 2, refl: 1 - 0.55 * eq, esc: eq, drop: dq, led: 1, pdLit: 1 - 0.55 * eq}, a);
  K.tagBox(stage, '바깥: 물', 760, 520, {alpha: win(t, pl.w11Water, ctx.scene.end - 0.4) * a, color: PAL.water});
  normalLine(c, H, win(t, pl.w12, ctx.scene.end - 0.4) * a);
  angleArc(c, H, 45, PAL.ir, win(t, pl.w12, ctx.scene.end - 0.4) * a, '45°', stage, 110, -1);
  angleArc(c, H, 60, PAL.gold, win(t, pl.w12Ang, ctx.scene.end - 0.4) * a, '약 60°', stage, 175, 1, [12, 9]);
  K.tagBox(stage, '빗방울 속으로', 880, 500, {alpha: win(t, pl.w13Esc - 0.2, ctx.scene.end - 0.4) * a, color: PAL.irHi});
  meter(stage, 1 - 0.55 * eq, win(t, pl.w13Short, ctx.scene.end - 0.4) * a);
}

function more(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '줄어든 만큼', '빗물의 양'], [pl.m15, '빗방울이 많을수록', '와이퍼가 더 빠르게'], [pl.m16, '닦이면', '빛이 다시 늘고 쉰다']]);
  if (t < pl.m15 - 0.1) {
    const aa = a * (1 - smooth((t - (pl.m15 - 0.45)) / 0.35)), ex = prog(t, pl.m14Read - 0.3, pl.m14Read + 0.9) * 2;
    secDraw(stage, t, {beam: 2, refl: 0.45 - 0.13 * ex, esc: 1, drop: 1, extra: ex, led: 1, pdLit: 0.4}, aa);
    meter(stage, 0.45 - 0.13 * ex, win(t, pl.m14Less, pl.m15) * aa);
    K.tagBox(stage, '줄어든 만큼 = 빗물의 양', 540, 470, {alpha: win(t, pl.m14Read, pl.m15) * aa});
    return;
  }
  const aa = a * fadeA(t, pl.m15 - 0.1, 0.35);
  let wipe = 0, swept = null, regrow = null, drops = 1, v = 0.2;
  if (t < pl.m16Wipe - 0.2) {   // 빠르게 여러 번
    const k = pl.fastWipes.findLastIndex(x => t >= x);
    if (k >= 0) { const q = clamp((t - pl.fastWipes[k]) / 0.9); wipe = 105 * Math.sin(Math.PI * q); swept = q < 0.5 ? wipe : 105; regrow = q < 0.5 ? null : 0.9 * q; }
    v = 0.25 + 0.1 * Math.sin(t * 7);
  } else {                        // 닦여 나가고 쉼
    const q = prog(t, pl.m16Wipe - 0.2, pl.m16Wipe + 0.8); wipe = 105 * Math.sin(Math.PI * q); swept = q < 0.5 ? wipe : 105; regrow = 0.04;
    v = lerp(0.3, 1, prog(t, pl.m16Up - 0.3, pl.m16Up + 0.6));
  }
  carDraw(stage, t, {wipe, drops, swept, regrow, led: 1}, CAM.car, aa, {rain: t < pl.m16Wipe ? 1 : 1 - prog(t, pl.m16Wipe, pl.m16Up)});
  meter(stage, v, aa);
  K.tagBox(stage, '와이퍼 쉼', 540, 1010, {alpha: win(t, pl.m16Rest, ctx.scene.end - 0.4) * a, color: PAL.mint});
}

function mirrorScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '물속에서 올려다보면', '수면이 거울처럼'], [pl.r18, '같은 전반사', '물속 풍경이 비친다'], [pl.r19, '레인센서', '흐려지는 거울을 잡는다']]);
  if (t < pl.r19 - 0.1) {
    const aa = a * (1 - smooth((t - (pl.r19 - 0.45)) / 0.35));
    W.pool.set({beam: prog(t, pl.r17Up - 0.2, pl.r18Back + 0.4) * 2, ghost: prog(t, pl.r18Scene - 0.3, pl.r18Scene + 0.5)});
    three(stage, t, ['pool'], CAM.pool, aa, {rain: 0});
    const E = at(...W.POOL.eye, 0), S = at(W.POOL.hit[0], W.POOL.surf, 0);
    K.tagBox(stage, '눈', E[0], E[1] + 110, {alpha: win(t, pl.r17Up, pl.r19) * aa});
    K.tagBox(stage, '수면', 260, S[1] - 50, {alpha: win(t, pl.r17Mirror, pl.r19) * aa, color: PAL.sky});
    K.tagBox(stage, '비쳐 보이는 공', 900, 470, {alpha: win(t, pl.r18Scene, pl.r19) * aa, color: PAL.pink});
    K.note(stage, '수면에 수직인 선에서 잰 각이 약 49°보다 크면 전반사', 540, NOTE_Y, {alpha: win(t, pl.r17Same, pl.r19) * aa});
    return;
  }
  const aa = a * fadeA(t, pl.r19 - 0.1, 0.35), bl = prog(t, pl.r19Blur - 0.4, pl.r19Blur + 0.6);
  secDraw(stage, t, {beam: 2, refl: 1 - 0.55 * bl, esc: bl, drop: bl, led: 1, pdLit: 1 - 0.55 * bl}, aa);
  K.tagBox(stage, '유리 바깥 면 = 거울', 540, 520, {alpha: win(t, pl.r19Mirror - 0.2, ctx.scene.end - 0.4) * aa, color: PAL.glassEdge});
  meter(stage, 1 - 0.55 * bl, win(t, pl.r19Blur - 0.3, ctx.scene.end - 0.4) * aa);
}

function myth(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '흔한 오해', '카메라처럼 본다?'], [pl.y20Only - 0.2, '레인센서', '빛의 세기만 잰다'], [pl.y21, '다만 일부 차는', '카메라 영상으로']]);
  W.myth.set({});
  three(stage, t, ['myth'], CAM.myth, a, {rain: 0.6});
  const sP = at(300, 860), cP = at(780, 860);
  K.tagBox(stage, '레인센서', sP[0], sP[1] + 150, {alpha: a, color: PAL.sensor});
  K.tagBox(stage, '카메라', cP[0], cP[1] + 150, {alpha: a, color: PAL.metal});
  const xa = win(t, pl.y20Cam, pl.y21 - 0.2) * a;
  withAlpha(c, xa, () => { line(c, [[cP[0] - 90, cP[1] - 90], [cP[0] + 90, cP[1] + 90]], PAL.ir, 8); line(c, [[cP[0] + 90, cP[1] - 90], [cP[0] - 90, cP[1] + 90]], PAL.ir, 8); });
  K.tagBox(stage, '빛의 세기 숫자 하나', sP[0], sP[1] - 150, {alpha: win(t, pl.y20Only, ctx.scene.end - 0.4) * a, color: PAL.mint});
  withAlpha(c, win(t, pl.y21Video, ctx.scene.end - 0.4) * a, () => ring(c, cP[0], cP[1], 150, PAL.mint, 6));
  K.tagBox(stage, '영상으로 비를 알아냄', cP[0], cP[1] - 150, {alpha: win(t, pl.y21Video, ctx.scene.end - 0.4) * a, color: PAL.sky});
}

function close(stage, t, _p, ctx) {
  const pl = P(ctx), a = fadeA(t, ctx.scene.start, 0.35), dq = prog(t, pl.z22Drop - 0.2, pl.z22Drop + 0.6);
  W.section.set({beam: 2, refl: 1 - 0.55 * dq, esc: dq, drop: dq, led: 1, pdLit: 1 - 0.55 * dq});
  three(stage, t, ['section'], [-12, 10, [540, 900], 1], a, {rain: 0.4});
  meter(stage, 1 - 0.55 * dq, a);
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
}

export const scenes = {hook, origin, essence, inside, dry, wet, more, mirror: mirrorScene, myth, close};
