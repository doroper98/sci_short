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
import * as O from './optics.mjs';
const D2R = Math.PI / 180;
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
const CAM = {car: [-10, 6, [540, 880], 1], carM: [-10, 6, [540, 740], 0.8], sec: [-10, 7, [540, 790], 1.45], pool: [-6, -8, [540, 860], 1], myth: [-8, 8, [540, 860], 1]};

/** 유리 단면 모형 평면(z = 0)의 점들을 화면으로. */
const atP = pts => pts.map(([x, y]) => at(x, y, 0));
/** 각도 호: 모형 평면에서 H 를 중심으로, 아래쪽 수직선(유리 안쪽으로)에서 빛이 들어오는 쪽(왼쪽)으로 deg 만큼 — 3D 와 같은 카메라로 투영.
 *  ray = true 면 그 각의 반직선(문턱 각 표시)도 긋는다. 화면의 호와 빛줄기가 같은 투영이라 각이 어긋나지 않는다. */
function angleArc(stage, H, deg, col, a, label, R = 110, o = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, N = 24, pts = [];
  for (let i = 0; i <= N; i++) { const th = deg * D2R * i / N; pts.push([H[0] - R * Math.sin(th), H[1] + R * Math.cos(th)]); }
  const sp = atP(pts);
  withAlpha(c, a, () => {
    line(c, sp, col, 5, {dash: o.dash || null});
    if (o.ray) { const e = [H[0] - (R + 70) * Math.sin(deg * D2R), H[1] + (R + 70) * Math.cos(deg * D2R)]; line(c, atP([H, e]), col, 4, {dash: [12, 9]}); }
  });
  if (label) { const m = deg * D2R * (o.lab ?? 0.5), q = at(H[0] - (R + (o.labR ?? 64)) * Math.sin(m), H[1] + (R + (o.labR ?? 64)) * Math.cos(m), 0);
    K.tagBox(stage, label, q[0], q[1], {alpha: a, size: 24, color: col}); }
}
/** 유리 면에 수직인 선 — 점선(모형 평면, 투영). */
function normalLine(stage, H, a) { if (a <= 0.01) return; withAlpha(stage.ctx, a, () => line(stage.ctx, atP([[H[0], H[1] - 115], [H[0], H[1] + 200]]), PAL.ink, 3, {dash: [10, 10]})); }
/** 광 다이오드 신호 막대(2D). v 0..1 — 늘 optics.reading 이나 plan.rain.reading 의 값(그림의 가닥과 같은 계산). */
function meter(stage, v, a, y = 1150, label = '광 다이오드에 닿는 빛') {
  if (a <= 0.01) return;
  const c = stage.ctx, x0 = 240, w = 600, h = 30;
  K.unlitRect(stage, x0 - 20, y - 64, w + 40, h + 84, 1);
  withAlpha(c, a, () => {
    stage.text(label, 540, y - 24, {size: 26, weight: 600, color: PAL.muted, align: 'center', ...K.so});
    rect(c, x0, y, w, h, 15, rgba('#141416', 0.85), rgba(PAL.border, 1), 2);
    rect(c, x0 + 3, y + 3, Math.max(0, (w - 6) * clamp(v)), h - 6, 12, v > 0.8 ? PAL.mint : PAL.irHi);
  });
}
const HIT = [540, O.SEC.top];   // 가운데 가닥이 바깥 면에 닿는 자리(각도 표시의 중심)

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
  carDraw(stage, t, {wipe, drops: 1, swept, regrow, led: fadeA(t, pl.hLed, 0.3)}, [-10 + 4 * z, 6, piv, zoom], 1, {rain: 1});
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
    const a = fadeA(t, ctx.scene.start, 0.3) * (1 - smooth((t - (pl.o3 - 0.35)) / 0.35)), z = prog(t, pl.o2Mirror - 0.4, pl.o2Box + 0.4);
    carDraw(stage, t, {wipe: 0, drops: 0.3, led: z}, [-10, 6, [540, lerp(880, 760, z)], lerp(1, 1.9, z)], a, {rain: 0.4});
    K.tagBox(stage, '앞유리', 540, 470, {alpha: win(t, pl.o2Glass, pl.o2Mirror) * a, color: PAL.glassEdge});
    const s = at(540, 722, W.GLASS.z(722)), m = at(540, 770, W.GLASS.z(770));
    K.tagBox(stage, '룸미러', m[0] + 220, m[1] + 120, {alpha: win(t, pl.o2Mirror, pl.o3 - 0.3) * a});
    withAlpha(c, win(t, pl.o2Mirror, pl.o3 - 0.3) * a, () => line(c, [[m[0] + 150, m[1] + 100], [m[0] + 80, m[1] + 20]], PAL.cream, 3));
    K.tagBox(stage, '레인센서', s[0] - 200, s[1] - 120, {alpha: win(t, pl.o2Box - 0.3, pl.o3 - 0.3) * a, color: PAL.sensor});
    withAlpha(c, win(t, pl.o2Box - 0.3, pl.o3 - 0.3) * a, () => line(c, [[s[0] - 140, s[1] - 100], [s[0] - 50, s[1] - 25]], PAL.cream, 3));
  } else if (t < pl.o4) {
    const a = fadeA(t, pl.o3, 0.35) * (1 - smooth((t - (pl.o4 - 0.35)) / 0.35)), sw = (t - pl.o3Motor) / 1.2, wipe = sw > 0 ? 52 + 52 * Math.sin(sw * Math.PI * 2 - Math.PI / 2) : 0;
    carDraw(stage, t, {wipe, drops: 0.5, motor: true}, [-12, 9, [540, 800], 0.95], a, {rain: 0.7});
    const mp = at(...W.MOTOR), hub = at(W.WIPER.hubs[1], W.WIPER.y, W.GLASS.z(W.WIPER.y) + 12);
    K.tagBox(stage, '와이퍼 모터', mp[0] + 210, mp[1] + 20, {alpha: win(t, pl.o3Motor, pl.o4 - 0.3) * a});
    K.tagBox(stage, '흐르는 전류', mp[0] - 230, mp[1] - 10, {alpha: win(t, pl.o3Cur, pl.o4 - 0.3) * a, color: PAL.gold});
    withAlpha(c, win(t, pl.o3Cur, pl.o4 - 0.3) * a, () => { const pts = []; const dx = hub[0] - mp[0], dy = hub[1] - mp[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; for (let i = 0; i <= 30; i++) { const q = i / 30, w = Math.sin(q * 18 - t * 8) * 7; pts.push([mp[0] + dx * q + nx * w, mp[1] + dy * q + ny * w]); } line(c, pts, PAL.gold, 4); });   // 모터 → 와이퍼 축으로 흐르는 전류(그림 표시)
    K.note(stage, '유리가 젖었는지를 짐작', 540, NOTE_Y, {alpha: win(t, pl.o3Guess - 0.2, pl.o4 - 0.3) * a});
  } else {
    const a = fadeA(t, pl.o4, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35)), bq = prog(t, pl.o4Light - 0.2, pl.o4Light + 1.4) * 2;
    W.section.set({beam: bq, drops: [], led: 1});
    three(stage, t, ['section'], CAM.sec, a, {rain: 0.3});
    K.tagBox(stage, '적외선 빛', 540, 520, {alpha: win(t, pl.o4Light, ctx.scene.end - 0.4) * a, color: PAL.ir});
    bottomNote(stage, '적외선은 실제로 보이지 않음 · 색은 그림용', win(t, pl.o4Light + 0.3, ctx.scene.end - 0.4) * a);
  }
}

// ---------------------------------------------------------------------------------------------------
// 유리 단면 한 컷(section). 빗방울은 [{x, r}] — 그림(가닥이 되튀는 몫·빠져나가는 길)과 계기 막대가 같은 optics 계산을 쓴다.
// ---------------------------------------------------------------------------------------------------
function secDraw(stage, t, st, a, env = {rain: 0.3}) { W.section.set(st); three(stage, t, ['section'], CAM.sec, a, env); }
/** 빗방울이 내려앉는다: t0 에서 0.5초 동안 반지름 0 → r. */
const landing = (t, t0, x, r) => ({x, r: r * clamp((t - t0) / 0.5) ** 0.6});
/** 광 다이오드 신호 = 가닥이 PD 에 닿은 만큼(빛줄기가 다 그려진 뒤) × 되튀어 온 몫. world3d 의 PD 색과 같은 식. */
const pdv = (drops, beam = 2) => O.reading(drops) * clamp((beam - 1.85) / 0.15);
const DROP1 = 40;   // 가운데 빗방울(가닥 7개 중 3개를 덮음 → 신호 약 58%)

function essence(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '한 줄로', '레인센서']]);
  const drops = [landing(t, pl.e5Drop - 0.15, 540, DROP1)];
  const beam = 2 * prog(t, pl.e5Glass - 0.3, pl.e5Back + 0.3);
  secDraw(stage, t, {beam, drops, led: 1}, a);
  K.tagBox(stage, '유리 속에서 되튀는 빛', 540, 520, {alpha: win(t, pl.e5Glass, ctx.scene.end - 0.4) * a, color: PAL.ir});
  const dP = at(540, O.SEC.top - 60, 0);
  K.tagBox(stage, '빗방울', dP[0] + 170, dP[1] - 40, {alpha: win(t, pl.e5Drop, ctx.scene.end - 0.4) * a, color: PAL.water});
  meter(stage, pdv(drops, beam), win(t, pl.e5Back + 0.3, ctx.scene.end - 0.4) * a);
}

function inside(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '상자 안', '빛을 내고, 빛을 잰다'], [pl.i7, '적외선', '45도로 유리 속에']]);
  const bq = prog(t, pl.i7In - 0.4, pl.i7Out + 0.3);
  secDraw(stage, t, {beam: bq, drops: [], led: fadeA(t, pl.i6Led - 0.2, 0.3)}, a);
  const L = at(...O.SEC.led, 0), D = at(...O.SEC.pd, 0);
  K.tagBox(stage, '발광 다이오드', L[0], L[1] + 120, {alpha: win(t, pl.i6Led, ctx.scene.end - 0.4) * a, color: PAL.ir});
  K.tagBox(stage, '광 다이오드', D[0], D[1] + 120, {alpha: win(t, pl.i6Pd, ctx.scene.end - 0.4) * a, color: PAL.mint});
  K.note(stage, '적외선을 냄', L[0], L[1] + 172, {alpha: win(t, pl.i6Led + 0.3, pl.i7) * a});
  K.note(stage, '빛의 세기를 잼', D[0], D[1] + 172, {alpha: win(t, pl.i6Pd + 0.3, pl.i7) * a});
  normalLine(stage, HIT, win(t, pl.i7Ang, ctx.scene.end - 0.4) * a * bq);
  angleArc(stage, HIT, 45, PAL.ir, win(t, pl.i7Ang + 0.2, ctx.scene.end - 0.4) * a * smooth(bq * 1.5 - 0.3), '45°', 110, {labR: -34});
  const g = at(120, (O.SEC.top + O.SEC.bot) / 2, 0);
  K.tagBox(stage, '유리', g[0] + 40, g[1], {alpha: a, color: PAL.glassEdge});
  bottomNote(stage, '적외선은 실제로 보이지 않음 · 색은 그림용', win(t, pl.i6, ctx.scene.end - 0.4) * a);
}

function dry(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '마른 유리', '빛이 모두 되튄다'], [pl.d9, '이름', '전반사'], [pl.d10, '마른 유리', '비 없음']]);
  const bq = 1 + prog(t, pl.d8Back - 0.3, pl.d8Back + 0.8);
  secDraw(stage, t, {beam: bq, drops: [], led: 1}, a);
  K.tagBox(stage, '바깥: 공기', 880, 600, {alpha: win(t, pl.d8Air, ctx.scene.end - 0.4) * a, color: PAL.sky});
  normalLine(stage, HIT, win(t, pl.d9Normal, pl.d10 + 0.2) * a);
  const nq = at(HIT[0], HIT[1] - 100, 0);
  K.tagBox(stage, '면에 수직인 선', nq[0] + 140, nq[1], {alpha: win(t, pl.d9Normal, pl.d10) * a, size: 24});
  angleArc(stage, HIT, 45, PAL.ir, win(t, pl.d9Normal + 0.2, pl.d10 + 0.2) * a, '45°', 110, {labR: -34});
  angleArc(stage, HIT, 42, PAL.gold, win(t, pl.d9Ang, pl.d10 + 0.2) * a, '약 42°', 200, {dash: [12, 9], ray: true, lab: 0.5, labR: 34});
  K.note(stage, '45°가 약 42°보다 크다 → 전반사', 540, NOTE_Y, {alpha: win(t, pl.d9Ang + 0.4, pl.d10 + 0.2) * a});
  meter(stage, pdv([], bq), win(t, pl.d10Reach - 0.2, ctx.scene.end - 0.4) * a);
  K.tagBox(stage, '비 없음', 540, 1040, {alpha: win(t, pl.d10None, ctx.scene.end - 0.4) * a, color: PAL.mint});
}

function wet(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '빗방울이 앉으면', '바깥이 물이 된다'], [pl.w12, '물', '전반사의 문턱이 커진다'], [pl.w13, '45° < 약 60°', '덮은 자리에서 빠져나간다']]);
  const drops = [landing(t, pl.w11Drop, 540, DROP1)];
  secDraw(stage, t, {beam: 2, drops, led: 1}, a);
  K.tagBox(stage, '바깥: 물', 880, 600, {alpha: win(t, pl.w11Water, ctx.scene.end - 0.4) * a, color: PAL.water});
  normalLine(stage, HIT, win(t, pl.w12, ctx.scene.end - 0.4) * a);
  angleArc(stage, HIT, 45, PAL.ir, win(t, pl.w12, ctx.scene.end - 0.4) * a, '45°', 110, {labR: -34});
  angleArc(stage, HIT, 60, PAL.gold, win(t, pl.w12Ang, ctx.scene.end - 0.4) * a, '약 60°', 200, {dash: [12, 9], ray: true, lab: 0.5, labR: 34});
  // 빗방울이 덮은 자리(가닥 3개) — 바깥 면 위의 괄호
  const ca = win(t, pl.w13Cover, ctx.scene.end - 0.4) * a;
  if (ca > 0.01) { const c = stage.ctx, x0 = 540 - DROP1, x1 = 540 + DROP1, y = O.SEC.top - 6;
    withAlpha(c, ca, () => line(c, atP([[x0, y - 14], [x0, y], [x1, y], [x1, y - 14]]), PAL.water, 5));
    const q = at(540 - DROP1 - 150, O.SEC.top - 70, 0); K.tagBox(stage, '빗방울이 덮은 자리', q[0], q[1], {alpha: ca, color: PAL.water}); }
  const eP = at(540 + 70, O.SEC.top - 110, 0);
  K.tagBox(stage, '빗방울 속으로', eP[0] + 170, eP[1] - 40, {alpha: win(t, pl.w13Esc - 0.2, ctx.scene.end - 0.4) * a, color: PAL.irHi});
  meter(stage, O.reading(drops), a);
}

function more(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx), R = pl.rain;
  K.headList(stage, t, [[ctx.scene.start, '줄어든 만큼', '빗물의 양'], [pl.m15, '빗방울이 많을수록', '와이퍼가 더 자주, 더 빠르게'], [pl.m16, '닦이면', '빛이 다시 늘고 와이퍼가 쉰다']]);
  if (t < R.t0) {
    const aa = a * (1 - smooth((t - (R.t0 - 0.35)) / 0.35));
    const drops = [{x: 540, r: DROP1}, landing(t, pl.m14Read - 0.1, 476, 26), landing(t, pl.m14Read + 0.45, 606, 14)];   // 덮인 가닥 3 → 5 → 6
    secDraw(stage, t, {beam: 2, drops, led: 1}, aa);
    meter(stage, O.reading(drops), aa);
    K.tagBox(stage, '줄어든 만큼 = 빗물의 양', 540, 1040, {alpha: win(t, pl.m14Read, R.t0) * aa});
    return;
  }
  const aa = a * fadeA(t, R.t0, 0.35), ang = R.wiper(t);
  // 앞유리 빗방울: 팔이 마지막으로 지나간 뒤 내린 비만큼(같은 비 모형) — 센서 자리도 같은 식
  const dropFn = (d, k) => { const th = W.wiperAngle(d.x, d.y); return k < (th == null ? 1 - Math.exp(-R.Lam(t)) : R.wetAtAngle(t, th)); };
  carDraw(stage, t, {wipe: ang, dropFn, led: 1}, CAM.carM, aa, {rain: clamp(R.lam(t) / 1.6)});
  const r = R.reading(t);
  meter(stage, r, aa, 1196);
  const mode = R.mode(t), mt = mode === 'fast' ? '와이퍼: 빠르게' : mode === 'slow' ? '와이퍼: 느리게' : '와이퍼: 쉼';
  K.tagBox(stage, mt, 540, 462, {alpha: aa, color: mode === 'fast' ? PAL.irHi : mode === 'slow' ? PAL.gold : PAL.mint});
  const s = at(540, 722, W.GLASS.z(722));
  K.tracer(stage.ctx, s[0], s[1], 34, aa);
}

function mirrorScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '물속에서 올려다보면', '바로 위는 바깥, 멀리는 거울'], [pl.r18, '같은 전반사', '물속 풍경이 비친다'], [pl.r19, '레인센서', '흐려지는 거울을 잡는다']]);
  if (t < pl.r19 - 0.1) {
    const aa = a * (1 - smooth((t - (pl.r19 - 0.45)) / 0.35)), PO = W.POOL;
    const sky = prog(t, ctx.scene.start + 0.2, ctx.scene.start + 1.2), mir = prog(t, pl.r17Mirror - 0.3, pl.r17Mirror + 0.5);
    W.pool.set({sky, beam: 2 * prog(t, pl.r17Mirror - 0.2, pl.r18Back + 0.4), ghost: prog(t, pl.r18Scene - 0.3, pl.r18Scene + 0.5), mirror: 0.35 + 0.65 * mir});
    three(stage, t, ['pool'], CAM.pool, aa, {rain: 0});
    const E = at(...PO.eye, 0);
    K.tagBox(stage, '눈', E[0] - 100, E[1] + 40, {alpha: aa});
    // 49° 경계(창의 가장자리) — 눈에서 수면까지, 모형 평면에서 투영
    const ba = win(t, pl.r17Far, pl.r19) * aa, wx = PO.eye[0] + PO.win;
    withAlpha(c, ba, () => { line(c, atP([PO.eye, [wx, PO.surf]]), PAL.gold, 4, {dash: [12, 9]}); line(c, atP([[PO.eye[0], PO.eye[1] - 60], [PO.eye[0], PO.surf]]), PAL.ink, 3, {dash: [10, 10]}); });
    const lb = at(PO.eye[0] + 120, PO.eye[1] - 230, 0);
    K.tagBox(stage, '약 49°', lb[0], lb[1], {alpha: ba, size: 24, color: PAL.gold});
    const wl = at(PO.eye[0] + 60, PO.surf - 40, 0), ml = at(900, PO.surf - 40, 0);
    K.tagBox(stage, '바로 위: 바깥이 보임', wl[0], wl[1] - 30, {alpha: win(t, ctx.scene.start + 0.8, pl.r19) * aa, color: PAL.sky});
    K.tagBox(stage, '멀리 비스듬히: 거울', ml[0] - 10, ml[1] - 92, {alpha: win(t, pl.r17Mirror, pl.r19) * aa, color: PAL.ink});
    const bP = at(...PO.ball, 0);
    const rP = at(PO.hit[0], PO.surf, 0);
    K.tagBox(stage, '수면에 비친 공', rP[0] - 60, rP[1] - 62, {alpha: win(t, pl.r18Scene, pl.r19) * aa, color: PAL.pink});
    K.note(stage, '수면에 수직인 선과 이루는 각이 약 49°보다 크면 전반사', 540, NOTE_Y, {alpha: win(t, pl.r17Same, pl.r19) * aa});
    return;
  }
  const aa = a * fadeA(t, pl.r19 - 0.1, 0.35);
  const drops = [landing(t, pl.r19Blur - 0.2, 540, DROP1)];
  secDraw(stage, t, {beam: 2, drops, led: 1}, aa);
  K.tagBox(stage, '유리 바깥 면 = 거울', 540, 520, {alpha: win(t, pl.r19Mirror - 0.2, ctx.scene.end - 0.4) * aa, color: PAL.glassEdge});
  meter(stage, O.reading(drops), aa);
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
  const pl = P(ctx), a = fadeA(t, ctx.scene.start, 0.35);
  const drops = [landing(t, pl.z22Drop - 0.15, 540, DROP1)];
  W.section.set({beam: 2, drops, led: 1});
  three(stage, t, ['section'], CAM.sec, a, {rain: 0.4});
  meter(stage, O.reading(drops), a);
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
}

export const scenes = {hook, origin, essence, inside, dry, wet, more, mirror: mirrorScene, myth, close};
