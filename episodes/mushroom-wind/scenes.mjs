// 114 버섯 포자 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 주름 면의 포자 → 밑동 물방울과 옆면의 물이 합쳐져 튕김 → 마주 보는
// 주름 앞에서 멈춤 → 주름 사이로 떨어짐 → 좁은 틈(1 cm)에서는 바로 내려앉음 → 갓의 물이 증발해 열을 가져감 → 공기가 식어 흐름
// → 흐름이 포자를 틈 밖으로, 10 cm 넘게 → 바깥바람이 더 멀리.
// 무대는 모두 three.js(world3d.mjs). 2D 는 글·이름표·화살표·눈금자·숫자만.
// 색은 그림용이다: 찬 공기는 보이지 않는다(하늘색 알갱이 = 그림용), 버섯 색도 그림용. 공기 흐름의 길은 설명 모형이다(brief.md 단순화 메모).
// 시간 배율: 포자가 튀는 순간은 백만분의 몇 초라 '실제보다 느리게', 증발과 흐름은 '실제보다 빠르게'.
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

/** 3D 한 번 그리기: 보일 묶음, 카메라 [yaw, pitch, pivot, zoom], 투명도. 햇빛·빛망울 배경(env)은 늘 함께. */
function three(stage, t, names, cam, alpha = 1, env = {}) {
  if (alpha <= 0.01) return;
  W.setEnv(t, env); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha});
}
const at = (x, y, z = 0) => W.project(W.V(x, y, z));

// ---------------------------------------------------------------------------------------------------
// 버섯 한 그루와 흐름 — 여러 장면이 함께 쓴다.
// L = {cx, capY(갓 아랫면 px), R(갓 반지름 px), stem(R 배수)} → f = 흐름 틀(world3d.flowPt)
// ---------------------------------------------------------------------------------------------------
const TALL = {cx: 540, capY: 860, R: 230, stem: 1.05};
const LOW = {cx: 540, capY: 1080, R: 260, stem: 0.12};
const frameOf = (L, H = 420) => ({cx: L.cx, capY: L.capY, R: L.R, groundY: L.capY + (0.035 + L.stem) * L.R, H});
function setMush(mu, L, t, o = {}) {
  mu.set({pos: W.V(L.cx, L.capY, 0), size: L.R, stem: L.stem, spin: o.spin ?? t * 3, tiltX: o.tiltX ?? 0, alpha: o.alpha ?? 1, wet: o.wet ?? 0});
}
/** 흐름 위의 한 점(3D): u 0..1, 각 θ 로 버섯 둘레를 돈다(깊이는 납작하게). */
function flowV(u, th, f) {
  const [x, y] = W.flowPt(u, 1, f), r = x - f.cx;
  return W.V(f.cx + r * Math.cos(th), y, r * Math.sin(th) * 0.55);
}
/** 포자·공기 알갱이 목록. o: {n, q(보일 비율), speed, r, upto(u 상한), from(u 하한), seed} */
function flowDots(t, f, o) {
  const out = [], n = o.n, up = o.upto ?? 1, fr = o.from ?? 0;
  for (let i = 0; i < n; i++) {
    if (i >= n * (o.q ?? 1)) { out.push(null); continue; }
    const ph = ((t * (o.speed ?? 0.12) + W.rnd(i + (o.seed ?? 0))) % 1), u = fr + (up - fr) * ph;
    const th = (W.rnd(i * 3 + 7 + (o.seed ?? 0)) - 0.5) * 2.6 + (i % 2 ? 0 : Math.PI);
    const v = flowV(u, th, f), wob = Math.sin(t * 1.3 + i) * 6 * u;
    v.x += wob * 0.01; out.push({p: v, r: (o.r ?? 5) * (0.7 + 0.6 * W.rnd(i + 31)) * Math.min(1, ph * 8) * Math.min(1, (1 - ph) * 6)});
  }
  return out;
}
/** 주름에서 떨어지는 포자(갓 밑 → 바닥). land 0..1 이면 바닥에 내려앉아 머문다. */
function fallDots(t, f, o) {
  const out = [];
  for (let i = 0; i < o.n; i++) {
    if (i >= o.n * (o.q ?? 1)) { out.push(null); continue; }
    const a = W.rnd(i + 5) * Math.PI * 2, rr = (0.2 + 0.7 * Math.sqrt(W.rnd(i + 9))) * f.R, ph = (t * (o.speed ?? 0.35) + W.rnd(i + 13)) % 1;
    const y0 = f.capY + 0.12 * f.R, y1 = f.groundY - 6, land = o.land ?? 0;
    const y = land > 0 ? lerp(y0 + (y1 - y0) * ph, y1, land) : y0 + (y1 - y0) * ph;
    out.push({p: W.V(f.cx + Math.cos(a) * rr, y, Math.sin(a) * rr * 0.55), r: (o.r ?? 5) * (0.7 + 0.6 * W.rnd(i + 17))});
  }
  return out;
}
/** 갓 윗면에서 오르는 수증기. */
function vaporDots(t, f, q, n = 60) {
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i >= n * q) { out.push(null); continue; }
    const a = W.rnd(i + 41) * Math.PI * 2, rr = Math.sqrt(W.rnd(i + 43)) * 0.85 * f.R, ph = (t * 0.32 + W.rnd(i + 47)) % 1;
    const top = f.capY - (0.56 - 0.55 * (rr / f.R) ** 2) * f.R;
    out.push({p: W.V(f.cx + Math.cos(a) * rr + Math.sin(t + i) * 8, top - 10 - ph * 170, Math.sin(a) * rr * 0.55), r: 4.5 * Math.sin(Math.PI * ph)});
  }
  return out;
}
/** 갓 밑의 찬 공기(머묾 → 흐름). flowQ 0..1 = 흐르기 시작한 정도. */
function coolAir(t, f, q, flowQ, n = 110) {
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i >= n * q) { out.push(null); continue; }
    const th = W.rnd(i + 61) * Math.PI * 2, rest = W.rnd(i + 63);
    if (flowQ < 0.02 || W.rnd(i + 67) > flowQ) {
      const r = (0.1 + 1.0 * rest) * f.R, y = lerp(f.capY + 0.1 * f.R, Math.min(f.groundY - 8, f.capY + 0.5 * f.R), W.rnd(i + 65));
      out.push({p: W.V(f.cx + Math.cos(th) * r + Math.sin(t * 0.7 + i) * 5, y, Math.sin(th) * r * 0.55), r: 13 * (0.6 + 0.6 * W.rnd(i + 69))});
    } else {
      const ph = (t * 0.16 + W.rnd(i + 71)) % 1, v = flowV(ph, th, f);
      out.push({p: v, r: 13 * (0.6 + 0.6 * W.rnd(i + 69)) * Math.min(1, (1 - ph) * 4)});
    }
  }
  return out;
}
function heroDraw(stage, t, L, o = {}) {
  const f = frameOf(L, o.H ?? 420);
  setMush(W.hero.mu, L, t, o);
  W.ground.set({y: f.groundY, cx: L.cx, w: o.groundW ?? 760, alpha: 1});
  W.log.set({alpha: o.log ?? 0, pos: W.V(540, f.groundY - 150, -520), r: 150, len: 1700});
  W.hero.spores.set(o.spores || [], 1);
  W.hero.air.set(o.air || [], o.airA ?? 1);
  W.hero.vapor.set(o.vapor || [], o.vaporA ?? 1);
  W.hero.pin.set(o.pin || {alpha: 0});
  W.thermo.set(o.thermo || {alpha: 0});
  three(stage, t, ['hero', 'ground'], o.cam ?? [-6, 8, [L.cx, L.capY + 60], 1], o.alpha ?? 1, o.env);
  return f;
}
/** 2D 세로 눈금자(높이 표시): x, 아래 y0, 위 y1, 글. */
function ruler(c, stage, x, y0, y1, label, a, col = PAL.cream) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => {
    line(c, [[x, y0], [x, y1]], col, 3); line(c, [[x - 12, y0], [x + 12, y0]], col, 3); line(c, [[x - 12, y1], [x + 12, y1]], col, 3);
    for (let k = 1; k < 10; k++) { const y = lerp(y0, y1, k / 10); line(c, [[x - 6, y], [x + 6, y]], col, 2); }
  });
  K.tagBox(stage, label, x, (y0 + y1) / 2, {alpha: a});
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 버섯(썸네일) → 갓 밑에 찬 공기가 퍼지고 포자 기둥이 솟아오름 → 걷히고 처음 모습
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  const pl = P(ctx), f0 = frameOf(TALL, 460);
  const k = prog(t, pl.hRise[0], pl.hRise[1]) * (1 - prog(t, pl.hFade[0], pl.hFade[1]));
  const zoom = 1 + (0.32 * smooth((t - 0.1) / 0.9) + 0.2 * smooth((t - 1.0) / 1.2)) * (1 - smooth((t - 2.4) / 1.6));   // 1초까지 다가가고, 2초까지 한 번 더
  heroDraw(stage, t, TALL, {H: 460,
    spores: flowDots(t, f0, {n: 170, q: k, speed: 0.22, r: 6, upto: lerp(0.35, 1, k)}),
    air: coolAir(t, f0, k, k * 0.8), airA: 1,
    vapor: vaporDots(t, f0, k * 0.8), cam: [-8 + 14 * smooth(t / 2.2) - 6 * smooth((t - 2.4) / 1.6), 7, [540, 900], zoom]});
  bottomNote(stage, '실제보다 빠르게 · 색은 그림용', fadeA(t, 1.2) * (1 - smooth((t - (ctx.scene.end - 0.4)) / 0.4)));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 1909년부터 불러의 책 / 튀는 거리 0.1 mm 미만 / 2013 느타리와 표고, 바람 없는 곳의 작은 바람
// ---------------------------------------------------------------------------------------------------
function origin(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.o2, '1909년부터 · 캐나다', '레지널드 불러'], [pl.o3, '주름버섯의 포자', '튀는 거리 0.1 mm 미만'], [pl.o4, '2013년 · 미국 연구진', '느타리와 표고']]);
  const L = {cx: 620, capY: 900, R: 170, stem: 1.0}, f = frameOf(L, 360);
  const mu = W.originMu, a2 = 1 - smooth((t - (pl.o3 - 0.3)) / 0.3);
  if (t < pl.o3) {
    const bk = prog(t, pl.o2, pl.o2Book + 0.4), mq = prog(t, pl.o2Gill - 0.2, pl.o2Gill + 0.6);
    W.book.set({pos: W.V(lerp(540, 330, mq), lerp(920, 1040, mq), 0), size: lerp(150, 105, mq), spin: Math.sin(t * 0.4) * 8 - 10, tiltX: 12, n: Math.ceil(4 * bk), lx: lerp(-0.6, 0.9, prog(t, pl.o2Book, pl.o2End)), ly: 0.3});
    setMush(mu, {...L, cx: 700}, t, {alpha: mq, tiltX: 18});
    const pop = []; for (let i = 0; i < 40; i++) { const ph = ((t - pl.o2Shot) * 0.5 + W.rnd(i)) % 1, ang = W.rnd(i + 3) * Math.PI * 2, rr = (0.25 + 0.6 * W.rnd(i + 4)) * L.R;
      pop.push(t > pl.o2Shot - 0.1 ? {p: W.V(700 + Math.cos(ang) * rr, L.capY + 0.12 * L.R + ph * 140, Math.sin(ang) * rr * 0.55), r: 4.5} : null); }
    W.originSpores.set(pop, mq); W.originAir.set([], 0); W.originPin.set({alpha: 0});
    three(stage, t, ['origin'], [-6, 10, [560, 920], 1], a2);
    K.tagBox(stage, '여러 권의 책', 330, 1180, {alpha: win(t, pl.o2Book, pl.o3 - 0.3) * a2});
    K.tagBox(stage, '주름에서 튀어 나가는 포자', 700, 560, {alpha: win(t, pl.o2Shot, pl.o3 - 0.3) * a2, color: PAL.pink});
  } else if (t < pl.o4) {
    const a = fadeA(t, pl.o3, 0.35) * (1 - smooth((t - (pl.o4 - 0.3)) / 0.3));
    const L3 = {cx: 540, capY: 780, R: 300, stem: 1.1}, f3 = frameOf(L3);
    setMush(mu, L3, t, {tiltX: -16, spin: t * 2});
    W.book.set({alpha: 0, pos: W.V(0, 0), size: 1}); W.book.g.visible = false;
    const fall = []; for (let i = 0; i < 70; i++) { const ph = (t * 0.3 + W.rnd(i)) % 1, ang = W.rnd(i + 3) * Math.PI * 2, rr = (0.2 + 0.7 * Math.sqrt(W.rnd(i + 4))) * L3.R;
      fall.push({p: W.V(540 + Math.cos(ang) * rr, L3.capY + 0.12 * L3.R + ph * (f3.groundY - L3.capY - 40), Math.sin(ang) * rr * 0.55), r: 5}); }
    W.originSpores.set(fall, 1); W.originAir.set([], 0); W.originPin.set({alpha: 0});
    three(stage, t, ['origin'], [-4, -10, [540, 860], 1], a);
    K.tagBox(stage, '0.1 mm도 안 됨', 540, 1150, {alpha: win(t, pl.o3Mm, pl.o4 - 0.3) * a, color: PAL.pink});
    K.tagBox(stage, '이 힘만으로는 멀리 못 감', 540, 470, {alpha: win(t, pl.o3Far, pl.o4 - 0.3) * a});
    bottomNote(stage, '주름 사이로 그냥 떨어지는 포자', win(t, pl.o3Far + 0.3, pl.o4 - 0.3) * a);
  } else {
    const a = fadeA(t, pl.o4, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35)), sq = prog(t, pl.o4Self - 0.3, pl.o4End + 0.5);
    const L4 = {cx: 600, capY: 930, R: 210, stem: 1.0}, f4 = frameOf(L4, 380);
    setMush(mu, L4, t, {tiltX: 4});
    W.book.g.visible = false;
    W.originSpores.set(flowDots(t, f4, {n: 80, q: sq, speed: 0.2, r: 5.5}), 1);
    W.originAir.set(coolAir(t, f4, sq, sq * 0.8, 70), 1);
    W.originPin.set({pos: W.V(220, 700, 0), size: 70, spin: 22, yaw: 25, alpha: 1});
    three(stage, t, ['origin'], [-6, 8, [560, 920], 1], a);
    K.tagBox(stage, '바람 없음', 220, 560, {alpha: win(t, pl.o4Still, ctx.scene.end - 0.3) * a, color: PAL.sky});
    K.tagBox(stage, '스스로 만든 바람', 680, 1190, {alpha: win(t, pl.o4Self, ctx.scene.end - 0.3) * a, color: PAL.air});
    bottomNote(stage, '공기 색은 그림용', win(t, pl.o4Self + 0.3, ctx.scene.end - 0.3) * a);
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — 갓에서 물을 증발시켜 둘레 공기를 식히고, 그때 생기는 공기 흐름에 포자를 실어 보낸다
// ---------------------------------------------------------------------------------------------------
function essenceLike(stage, t, ctx, k) {   // k: {evap, cool, flow, carry} 시각
  const f = frameOf(TALL, 440);
  const vq = prog(t, k.evap - 0.2, k.evap + 0.8), cq = prog(t, k.cool - 0.2, k.cool + 0.8), fq = prog(t, k.flow - 0.3, k.flow + 1.0), sq = prog(t, k.carry - 0.4, k.carry + 1.2);
  heroDraw(stage, t, TALL, {H: 440, wet: vq, alpha: k.a,
    vapor: vaporDots(t, f, vq), air: coolAir(t, f, cq, fq), spores: flowDots(t, f, {n: 170, q: Math.max(0.1, sq), speed: 0.15, r: 6, upto: lerp(0.3, 1, sq)}),
    cam: k.cam ?? [-8, 8, [540, 900], 1]});
  return {f, vq, cq, fq, sq};
}
function essence(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '한 줄로', '버섯이 만드는 바람']]);
  essenceLike(stage, t, ctx, {evap: pl.e5Evap, cool: pl.e5Cool, flow: pl.e5Flow, carry: pl.e5Carry, a});
  K.tagBox(stage, '물이 증발', 820, 520, {alpha: win(t, pl.e5Evap, ctx.scene.end - 0.4) * a, color: PAL.vapor});
  K.tagBox(stage, '공기가 식음', 230, 1060, {alpha: win(t, pl.e5Cool, ctx.scene.end - 0.4) * a, color: PAL.air});
  K.tagBox(stage, '흐름에 실린 포자', 830, 1060, {alpha: win(t, pl.e5Carry, ctx.scene.end - 0.4) * a, color: PAL.pink});
  bottomNote(stage, '설명 모형 · 실제보다 빠르게 · 공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// gill — 갓 아래 주름 → 주름 속 확대: 밑동 물방울 + 옆면의 물 → 합쳐지며 튕김 → 마주 보는 주름 앞에서 멈춤 → 떨어짐
// ---------------------------------------------------------------------------------------------------
function gill(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, out = 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35);
  K.headList(stage, t, [[ctx.scene.start, '갓 아래', '주름'], [pl.g7, '주름 속, 아주 가까이', '포자가 튕겨 나가는 순간'], [pl.g8, '튀는 거리', '아주 짧다'], [pl.g9, '그다음', '주름 사이로 떨어진다']]);
  if (t < pl.g7) {
    const a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (pl.g7 - 0.3)) / 0.3)), lift = prog(t, ctx.scene.start, pl.g6Gill + 0.6);
    const L = {cx: 540, capY: 760, R: 330, stem: 1.2};
    setMush(W.hero.mu, L, t, {spin: t * 4});
    W.ground.set({y: 2000, alpha: 0}); W.log.set({alpha: 0, pos: W.V(0, 0)}); W.hero.air.set([], 0); W.hero.vapor.set([], 0); W.hero.pin.set({alpha: 0}); W.thermo.set({alpha: 0});
    const sp = []; const sq = prog(t, pl.g6Face, pl.g6Make + 0.4);
    for (let i = 0; i < 120; i++) { const g = i % 40, ang = g / 40 * Math.PI * 2 + 0.03, rr = (0.3 + 0.6 * W.rnd(i)) * L.R;
      sp.push(i < 120 * sq ? {p: W.V(540 + Math.cos(ang) * rr, L.capY + 0.1 * L.R, Math.sin(ang) * rr), r: 4} : null); }
    W.hero.spores.set(sp, 1);
    three(stage, t, ['hero'], [0, lerp(-8, -52, lift), [540, 860], 1.05], a);
    K.tagBox(stage, '얇은 주름', 540, 1180, {alpha: win(t, pl.g6Gill, pl.g7 - 0.3) * a, color: PAL.lilac});
    K.tagBox(stage, '주름 양쪽 면에 포자', 540, 470, {alpha: win(t, pl.g6Face, pl.g7 - 0.3) * a, color: PAL.pink});
    return;
  }
  const a = fadeA(t, pl.g7 - 0.2, 0.35) * out;
  const drop = prog(t, pl.g7Drop - 0.2, pl.g7Drop + 0.7), merge = prog(t, pl.g7Merge - 0.1, pl.g7Merge + 0.35), fly = prog(t, pl.g7Fly - 0.05, pl.g7Fly + 0.35);
  const fall = prog(t, pl.g9Fall - 0.2, pl.g9Out + 0.6);
  const camY = lerp(880, 1000, fall);
  W.gillZoom.set({pos: W.V(540, 900, 0), size: 118, spin: Math.sin(t * 0.3) * 6 - 6, tiltX: 6, drop, merge, fly, fall, rain: t > pl.g9 - 0.3, t});
  three(stage, t, ['gill'], [-14, 6, [540, camY], 1], a);
  const hs = W.projectObj(W.gillZoom.hsp);
  K.tagBox(stage, '밑동 물방울', 250, 560, {alpha: win(t, pl.g7Drop, pl.g7Merge) * a, color: PAL.drop});
  withAlpha(c, win(t, pl.g7Drop, pl.g7Merge) * a, () => line(c, [[300, 585], [hs[0] - 30, hs[1]]], PAL.cream, 3));
  K.tagBox(stage, '옆면의 물', 790, 560, {alpha: win(t, pl.g7Film, pl.g7Merge + 0.2) * a, color: PAL.drop});
  withAlpha(c, win(t, pl.g7Film, pl.g7Merge + 0.2) * a, () => line(c, [[730, 585], [hs[0] + 6, hs[1] - 14]], PAL.cream, 3));
  K.tagBox(stage, '합쳐지는 순간 튕김', 540, 1180, {alpha: win(t, pl.g7Merge, pl.g8 - 0.1) * a, color: PAL.pink});
  // s08 — 멈춘 자리 표시: 튄 거리(괄호) + 마주 보는 주름까지 남은 틈
  const L0 = at(540 + (W.gillZoom.HX0) * 118, 900 - (W.gillZoom.HY) * 118), stopA = win(t, pl.g8Short - 0.2, pl.g9Fall - 0.2) * a;
  if (stopA > 0.01) withAlpha(c, stopA, () => { const y = hs[1] - 46; line(c, [[L0[0], y], [hs[0], y]], PAL.pink, 4); line(c, [[L0[0], y - 10], [L0[0], y + 10]], PAL.pink, 4); line(c, [[hs[0], y - 10], [hs[0], y + 10]], PAL.pink, 4); });
  K.tagBox(stage, '마주 보는 주름 앞에서 멈춤', 540, 1180, {alpha: win(t, pl.g8Stop - 0.3, pl.g9 - 0.1) * a});
  K.tagBox(stage, '갓 밑으로', 540, 1180, {alpha: win(t, pl.g9Fall, ctx.scene.end - 0.3) * a, color: PAL.cream});
  bottomNote(stage, t < pl.g9 ? '실제보다 아주 느리게 · 실제 거리는 0.1 mm 안쪽' : '주름 사이의 좁은 틈', a);
}

// ---------------------------------------------------------------------------------------------------
// gap — 갓이 바닥에 바짝 붙은 버섯: 갓 아래 틈 1 cm, 바람이 없으면 포자는 그대로 내려앉기 쉽다
// ---------------------------------------------------------------------------------------------------
function gap(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '갓 아래 틈', '1 cm쯤'], [pl.p11, '바람이 없으면', '그대로 내려앉기 쉽다']]);
  const f = frameOf(LOW), land = prog(t, pl.p11Settle - 0.6, pl.p11End + 0.3), zq = prog(t, pl.p10Gap - 0.3, pl.p10Cm + 0.6);
  heroDraw(stage, t, LOW, {log: 1, spores: fallDots(t, f, {n: 140, q: 0.4 + 0.6 * prog(t, pl.p11, pl.p11Settle), speed: 0.6, r: 5, land}),
    cam: [-4, 10, [540, 1060], lerp(1, 1.35, zq)]});
  const g0 = at(540 + 1.2 * LOW.R, LOW.capY), g1 = at(540 + 1.2 * LOW.R, f.groundY);
  const ra = win(t, pl.p10Gap, ctx.scene.end - 0.3) * a;
  if (ra > 0.01) withAlpha(c, ra, () => { line(c, [[g0[0], g0[1]], [g1[0], g1[1]]], PAL.cream, 4); line(c, [[g0[0] - 12, g0[1]], [g0[0] + 12, g0[1]]], PAL.cream, 4); line(c, [[g1[0] - 12, g1[1]], [g1[0] + 12, g1[1]]], PAL.cream, 4); });
  K.tagBox(stage, '1 cm쯤', Math.min(g0[0] + 90, 990), (g0[1] + g1[1]) / 2, {alpha: win(t, pl.p10Cm, ctx.scene.end - 0.3) * a});
  K.tagBox(stage, '땅이나 나무에 바짝', 540, 560, {alpha: win(t, pl.p10Low, pl.p11 - 0.2) * a, color: PAL.mossHi});
  K.tagBox(stage, '바람 없음', 220, 560, {alpha: win(t, pl.p11Still, ctx.scene.end - 0.3) * a, color: PAL.sky});
  K.tagBox(stage, '그대로 내려앉는 포자', 540, 1220, {alpha: win(t, pl.p11Settle, ctx.scene.end - 0.3) * a, color: PAL.pink});
}

// ---------------------------------------------------------------------------------------------------
// cool — 갓에서 물이 계속 증발하며 열을 가져감 → 갓 둘레 공기가 차가워짐 → 가만히 있지 못하고 흐르기 시작
// ---------------------------------------------------------------------------------------------------
function cool(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '갓에서', '물이 계속 증발'], [pl.c13, '갓 둘레 공기', '주변보다 차갑다']]);
  const f = frameOf(LOW), vq = prog(t, pl.c12Evap - 0.4, pl.c12Evap + 0.8), cq = prog(t, pl.c13Cold - 0.4, pl.c13Cold + 0.8), fq = prog(t, pl.c13Flow - 0.2, pl.c13End + 0.6) * 0.35;
  heroDraw(stage, t, LOW, {log: 1, wet: vq, vapor: vaporDots(t, f, vq), air: coolAir(t, f, cq, fq), spores: fallDots(t, f, {n: 60, q: 0.5, speed: 0.6, r: 5, land: 0.85}),
    thermo: {pos: W.V(880, 900, 60), size: 70, level: lerp(0.7, 0.35, cq), cool: cq, alpha: 1}, cam: [-6, 10, [560, 1010], 1.1]});
  K.tagBox(stage, '품고 있던 물', 300, 820, {alpha: win(t, pl.c12Water, pl.c13 - 0.2) * a, color: PAL.drop});
  K.tagBox(stage, '수증기', 540, 560, {alpha: win(t, pl.c12Evap, ctx.scene.end - 0.3) * a, color: PAL.vapor});
  // 열을 가져감: 갓 둘레에서 위로 빠져나가는 작은 화살표
  const ha = win(t, pl.c12Heat, pl.c13 + 0.5) * a;
  if (ha > 0.01) withAlpha(c, ha, () => [380, 540, 700].forEach((x, i) => { const y = 860 - ((t * 60 + i * 30) % 60); arrow(c, [x, y], [x, y - 90], PAL.warm, 4); }));
  K.tagBox(stage, '열을 가져감', 540, 660, {alpha: ha, color: PAL.warm});
  K.tagBox(stage, '주변보다 차가움', 880, 1180, {alpha: win(t, pl.c13Cold, ctx.scene.end - 0.3) * a, color: PAL.air});
  K.tagBox(stage, '흐르기 시작', 280, 1180, {alpha: win(t, pl.c13Flow, ctx.scene.end - 0.3) * a, color: PAL.air});
  bottomNote(stage, '실제보다 빠르게 · 공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// flow — 흐름이 갓 밑에서 바깥으로 퍼지며 포자를 틈 밖으로 → 초속 몇 cm로 10 cm 넘게 → 바깥바람 없이도
// ---------------------------------------------------------------------------------------------------
function flow(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '흐름이', '틈 밖으로 실어 낸다'], [pl.f15, '초속 몇 cm', '10 cm 넘게'], [pl.f16, '바깥바람 없이도', '스스로 만든 작은 바람']]);
  const f = frameOf(LOW, 470), oq = prog(t, pl.f14Out - 0.4, pl.f14Carry + 0.6), uq = prog(t, pl.f15Up - 0.8, pl.f15Lift + 0.8);
  const back = prog(t, pl.f15 - 0.2, pl.f15Up + 0.4);
  heroDraw(stage, t, LOW, {H: 470, log: 1, wet: 1, vapor: vaporDots(t, f, 0.6), air: coolAir(t, f, 1, lerp(0.35, 0.9, oq)),
    spores: flowDots(t, f, {n: 170, q: 0.3 + 0.7 * oq, speed: 0.13, r: 6, upto: lerp(0.32, 0.5, oq) + 0.5 * uq}),
    pin: {pos: W.V(140, 760, 80), size: 60, spin: 8, yaw: 30, alpha: fadeA(t, pl.f16 - 0.4)}, cam: [-6, 10, [540, lerp(1020, 900, back)], lerp(1.15, 0.92, back)]});
  const r0 = at(940, f.groundY), r1 = at(940, f.groundY - 400);
  ruler(c, stage, r0[0], r0[1], r1[1], '10 cm', win(t, pl.f15Up, ctx.scene.end - 0.3) * a);
  K.tagBox(stage, '바깥으로 퍼지는 흐름', 540, 1220, {alpha: win(t, pl.f14Out, pl.f15 - 0.2) * a, color: PAL.air});
  K.tagBox(stage, '틈 밖으로 나온 포자', 540, 560, {alpha: win(t, pl.f14Carry, pl.f15 - 0.2) * a, color: PAL.pink});
  K.tagBox(stage, '초속 몇 cm', 300, 560, {alpha: win(t, pl.f15Slow, pl.f16 - 0.2) * a, color: PAL.air});
  K.tagBox(stage, '바깥바람 없음', 160, 1000, {alpha: win(t, pl.f16NoWind, ctx.scene.end - 0.3) * a, color: PAL.sky});
  bottomNote(stage, '설명 모형 · 공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// extra — 많은 물을 품는 까닭(연구진의 해석) / 여럿 모이면 서로 도울 수도(연구진의 해석)
// ---------------------------------------------------------------------------------------------------
const CLUSTER = [[540, 900, 190, 1.0], [300, 1000, 130, 0.55], [790, 990, 140, 0.6], [410, 1090, 95, 0.2], [690, 1095, 100, 0.22]];
function extra(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '버섯이', '물을 많이 품는 까닭?'], [pl.x18, '여럿이 모이면', '서로 도울 수도']]);
  const G = 1140, many = prog(t, pl.x18Many - 0.3, pl.x18Many + 1.0), help = prog(t, pl.x18Help - 0.5, pl.x18End + 0.4);
  W.extra.mus.forEach((mu, i) => { const [x, y, R] = CLUSTER[i], st = (G - y) / R - 0.035;
    const g = i === 0 ? 1 : smooth(many * 1.6 - (i - 1) * 0.18);
    mu.set({pos: W.V(x, G - (G - y) * g, i * 10 - 20), size: R * Math.max(0.02, g), stem: st, spin: t * 3 + i * 40, alpha: g > 0.02 ? 1 : 0, wet: 0.6}); });
  W.ground.set({y: G, cx: 540, w: 800, alpha: 1}); W.log.set({alpha: 0, pos: W.V(0, 0)});
  // 물방울: 땅에서 큰 버섯으로 모여 듦(s17)
  const wq = win(t, pl.x17Water - 0.3, pl.x18 + 0.2), dl = [];
  for (let i = 0; i < 24; i++) { const ph = (t * 0.3 + W.rnd(i + 2)) % 1, ang = W.rnd(i + 5) * Math.PI * 2, rr = (1 - ph) * (280 + 80 * W.rnd(i));
    dl.push({p: W.V(540 + Math.cos(ang) * rr, lerp(G - 6, 860, ph * ph), Math.sin(ang) * rr * 0.5), r: 9}); }
  W.extra.drops.set(dl, wq);
  const f = {cx: 540, capY: 900, R: 300, groundY: G, H: 480};
  W.extra.spores.set(flowDots(t, f, {n: 160, q: 0.25 + 0.75 * Math.max(help, 1 - wq), speed: 0.13, r: 5.5, upto: lerp(0.45, 1, help)}), 1);
  W.extra.air.set(coolAir(t, f, 0.8, 0.5 + 0.4 * help, 90), 1);
  three(stage, t, ['extra', 'ground'], [-6, 10, [540, 960], 1], a);
  K.tagBox(stage, '많은 물', 300, 820, {alpha: win(t, pl.x17Water, pl.x18 - 0.2) * a, color: PAL.drop});
  K.tagBox(stage, '물 → 증발 → 바람', 540, 560, {alpha: win(t, pl.x17Wind, pl.x18 - 0.2) * a, color: PAL.air});
  K.tagBox(stage, '서로 막을까?', 540, 560, {alpha: win(t, pl.x18Block, pl.x18Help) * a});
  K.tagBox(stage, '서로 도울 수도', 540, 560, {alpha: win(t, pl.x18Help, ctx.scene.end - 0.3) * a, color: PAL.pink});
  bottomNote(stage, '연구진의 해석', a);
}

// ---------------------------------------------------------------------------------------------------
// myth — 그냥 떨어져 바람에 날린다? → 첫 10 cm쯤은 버섯이 스스로 → 떠오른 포자가 바깥바람을 만나 더 멀리
// ---------------------------------------------------------------------------------------------------
function myth(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '흔한 생각', '포자는 그냥 떨어진다?'], [pl.m19Self, '실제로는', '첫 10 cm쯤은 스스로'], [pl.m20, '그다음', '바깥바람을 만나 더 멀리']]);
  const {a: A, b: B, sporesA, sporesB, air, streaks, sm} = W.myth, G = 1150;
  const LA = {cx: 270, capY: 1000, R: 140, stem: (G - 1000) / 140 - 0.035}, LB = {cx: 760, capY: 1000, R: 150, stem: (G - 1000) / 150 - 0.035};
  const self = prog(t, pl.m19Self - 0.3, pl.m19Self + 1.0), wind = prog(t, pl.m20Wind - 0.4, pl.m20Far + 0.8), leftA = 1 - smooth((t - (pl.m20 - 0.4)) / 0.5);
  setMush(A, LA, t, {alpha: leftA}); setMush(B, LB, t, {wet: 0.6});
  W.ground.set({y: G, cx: 540, w: 820, alpha: 1}); W.log.set({alpha: 0, pos: W.V(0, 0)});
  sporesA.set(fallDots(t, frameOf(LA), {n: 60, speed: 0.5, r: 5, land: 0.6}), leftA);
  const fB = frameOf(LB, 420), sB = flowDots(t, fB, {n: 120, q: self, speed: 0.15, r: 5.5});
  // s20: 꼭대기에 닿은 포자는 바깥바람에 실려 오른쪽 위로
  sB.forEach((d, i) => { if (!d || wind < 0.01) return; const top = fB.groundY - fB.H, h = clamp((top + 200 - (960 - d.p.y / 0.01)) / 200); d.p.x += wind * h * (1.5 + 2.5 * W.rnd(i)) ; d.p.y += wind * h * 0.6; });
  sporesB.set(sB, 1);
  air.set(coolAir(t, fB, self, self * 0.8, 60), 1);
  streaks.forEach((m, i) => { const x = ((t * 140 + i * 230) % 1500) - 200; m.position.copy(W.V(x, 470 + (i % 3) * 50, -60 - i * 20)); m.scale.set(0.05, 1.2 + 0.5 * W.rnd(i), 0.05); });
  sm.opacity = 0.35 * wind;
  three(stage, t, ['myth', 'ground'], [-6, 8, [540, 960], 1], a);
  K.tagBox(stage, '그냥 떨어짐?', 270, 1220, {alpha: win(t, pl.m19Drop, pl.m20 - 0.2) * a, color: PAL.muted});
  K.tagBox(stage, '스스로 띄움', 760, 1220, {alpha: win(t, pl.m19Self, ctx.scene.end - 0.3) * a, color: PAL.pink});
  K.tagBox(stage, '바깥바람', 300, 470, {alpha: win(t, pl.m20Wind, ctx.scene.end - 0.3) * a, color: PAL.sky});
  bottomNote(stage, '공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// close — 결론 두 줄 + 끝 줄, 버섯이 증발 → 흐름 → 포자를 실어 보냄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, _p, ctx) {
  const pl = P(ctx), a = fadeA(t, ctx.scene.start, 0.35);
  essenceLike(stage, t, ctx, {evap: pl.z21Evap - 0.4, cool: pl.z21Evap + 0.2, flow: pl.z21Evap + 0.6, carry: pl.z21Carry, a, cam: [-8, 8, [540, 960], 1]});
  K.closing(stage, K.fadeIn(t, pl.z21, 0.5), K.fadeIn(t, pl.z21 + 0.6, 0.5));
  bottomNote(stage, '설명 모형 · 공기 색은 그림용', a);
}

export const scenes = {hook, origin, essence, gill, gap, cool, flow, extra, myth, close};
