// 114 버섯 포자 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 주름 면의 포자 → 밑동 물방울과 옆면의 물이 합쳐져 튕김 → 마주 보는
// 주름 앞에서 멈춤 → 주름 사이로 떨어짐 → 좁은 틈(1 cm)에서는 바로 내려앉음 → 갓의 물이 증발해 열을 가져감 → 식어 무거워진 공기가
// 바닥에 깔려 옆으로 흐름 → 벽(이웃 버섯·통나무)을 만난 곳에서만 타고 올라 소용돌이 → 포자가 10 cm 넘게 → 바깥바람이 더 멀리.
// 흐름의 길(2026-12-24 Fable 재검수 — arXiv 1512.07611 / PNAS 2016 본문): 식은 공기는 주변보다 무거워 바닥을 따라 옆으로 퍼지는
// 중력류(초속 약 4 cm, 거의 수평)이고, 위로 오르는 것은 벽을 만난 곳뿐이다. 벽이 없는 쪽의 흐름은 바닥을 따라 퍼지기만 한다(flowLayout).
// 무대는 모두 three.js(world3d.mjs). 2D 는 글·이름표·화살표·눈금자·숫자만.
// 색은 그림용이다: 찬 공기는 보이지 않는다(파랑 알갱이 = 그림용).
// 시간 배율: 포자가 튀는 순간은 백만분의 몇 초라 '실제보다 느리게', 증발은 '실제보다 빠르게'. flow 장면의 흐름은 초속 4 cm(40 px = 1 cm).
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, arrow, lit} from '../../pipeline/render/index.mjs';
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
  W.setEnv(t, env); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha, ...(env.rect ? {rect: env.rect} : {})});
}
const at = (x, y, z = 0) => W.project(W.V(x, y, z));

// ---------------------------------------------------------------------------------------------------
// 버섯 한 그루와 흐름 — 여러 장면이 함께 쓴다.
// L = {cx, capY(갓 아랫면 px), R(갓 반지름 px), stem(R 배수)}. 땅 = capY + (0.035 + stem)·R. 1 cm = 40 px(gap·cool·flow 의 같은 자).
// ---------------------------------------------------------------------------------------------------
const groundOf = L => L.capY + (0.035 + L.stem) * L.R;
const TALL = {cx: 540, capY: 860, R: 210, stem: 1.05};                          // hook · essence · close
const TALL_G = groundOf(TALL);
const TALL_NB = {cx: 120, R: 112, stem: 0.06};                                   // 왼쪽 이웃 버섯(낮은 갓 — 바닥에 붙은 둥근 덩어리 = 벽)
const TALL_LOG = {x: 1000, r: 140};                                              // 오른쪽 통나무(앞뒤로 누움 — 둥근 끝면이 보임)
const LOWF = {cx: 390, capY: 1080, R: 230, stem: 40 / 230 - 0.035};             // gap · cool · flow: 갓 아래 틈 40 px = 1 cm
const LOWF_G = groundOf(LOWF);
const LOWF_LOG = {x: 905, r: 175};                                               // 통나무: 왼쪽 면 x 730, 위 끝 y 770(땅 위 8.75 cm)
const frameOf = L => ({cx: L.cx, capY: L.capY, R: L.R, groundY: groundOf(L)});
const capOn = (N, G) => ({...N, capY: G - (0.035 + N.stem) * N.R});
/** 벽 하나: 통나무(log) 또는 이웃 버섯(nb). x = 흐름이 닿는 면, top = 벽 꼭대기, rise = 흐름이 타고 올라 포자를 띄우는 높이(px). */
const logWall = (lg, G, rise, side = 1) => ({x: lg.x - side * lg.r, top: G - 2 * lg.r, rise, zs: 0.9});
const nbWall = (N, side, rise) => ({x: N.cx - side * N.R, top: N.capY - 0.56 * N.R, rise, zs: 0.45});

/** Catmull-Rom 으로 점들을 잇고 호 길이로 다시 잰 길(u 0..1 이 같은 빠르기). marks = 원래 점들의 u. */
function makePath(pts) {
  const out = [], K = 14;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < K; k++) { const q = k / K, q2 = q * q, q3 = q2 * q;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * q + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * q2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * q3))); }
  }
  out.push(pts[pts.length - 1]);
  const cum = [0]; for (let i = 1; i < out.length; i++) cum.push(cum[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  const len = cum[cum.length - 1];
  const at = u => { const d = clamp(u) * len; let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
    const q = (d - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]); return [lerp(out[lo][0], out[hi][0], q), lerp(out[lo][1], out[hi][1], q)]; };
  return {at, len, marks: pts.map((_, i) => cum[Math.min(i * K, cum.length - 1)] / len)};
}
/**
 * 흐름 틀: 갓 밑 → 식어 무거워진 공기가 바닥으로 내려앉음 → 바닥을 따라 옆으로(중력류) → 벽이 있으면 그 면을 타고 올라 소용돌이(되돌아 말림).
 * 벽이 없는 쪽(null)은 바닥을 따라 spread px 더 퍼지기만 한다(오르지 않음). f.paths[±1] = {path, rise(오르기 시작하는 u), wall}
 */
const FLOW_CACHE = new Map();
function flowLayout(L, walls = {}, key = '') {
  const k = key + JSON.stringify([L, walls]); if (FLOW_CACHE.has(k)) return FLOW_CACHE.get(k);
  const G = groundOf(L), h = G - L.capY, f = {cx: L.cx, capY: L.capY, R: L.R, groundY: G, paths: {}};
  for (const s of [-1, 1]) {
    const w = s < 0 ? walls.left : walls.right, gy = G - 10;
    const pts = [[L.cx + s * 0.42 * L.R, L.capY + 0.25 * h], [L.cx + s * 0.86 * L.R, L.capY + 0.62 * h], [L.cx + s * 1.1 * L.R, gy]];
    if (w && typeof w === 'object') {
      const gapW = Math.abs(w.x - L.cx) - 1.1 * L.R, He = w.rise;
      pts.push([w.x - s * 30, gy], [w.x - s * 14, G - 0.45 * He], [w.x - s * 30, G - He],
        [w.x - s * (30 + 0.45 * gapW), G - He - 14], [w.x - s * (30 + 0.75 * gapW), G - He + 46]);
      const path = makePath(pts); f.paths[s] = {path, rise: path.marks[3], wall: w};
    } else {
      const sp = (w ?? 300);
      pts.push([L.cx + s * (1.1 * L.R + sp * 0.5), gy + 1], [L.cx + s * (1.1 * L.R + sp), gy + 3]);
      const path = makePath(pts); f.paths[s] = {path, rise: 2, wall: null};
    }
  }
  FLOW_CACHE.set(k, f); return f;
}
/** 흐름 위의 점(px) → 3D. 벽을 타고 오른 뒤(소용돌이)는 알갱이가 조금씩 흩어진다. */
function flowAt(f, side, u, i, t, spread = 1) {
  const P = f.paths[side], [x, y] = P.path.at(u), j = smooth((u - P.rise) / 0.25) * spread;
  const zs = (P.wall ? P.wall.zs : 0.7) * f.R;
  return {x: x + (W.rnd(i + 101) - 0.5) * 70 * j + Math.sin(t * 0.9 + i) * 6 * j, y: y + (W.rnd(i + 103) - 0.5) * 60 * j, z: (W.rnd(i + 107) - 0.5) * 2 * zs};
}
/** 포자 알갱이(흐름에 실린 것). o: {n, q(보일 비율), speed(바퀴/초), r, upto/from(u 범위), seed, sides([-1,1] 가중)} — upto 가 rise 보다 작으면 바닥을 따라서만. */
function flowDots(t, f, o) {
  const out = [], n = o.n, fr = o.from ?? 0, upOf = sd => (typeof o.upto === 'object' ? o.upto[sd] : (o.upto ?? 1));   // upto: 수 또는 {[-1]: 왼쪽, [1]: 오른쪽}
  for (let i = 0; i < n; i++) {
    if (i >= n * (o.q ?? 1)) { out.push(null); continue; }
    const side = (o.only ?? (i % 2 ? 1 : -1)), P = f.paths[side], up = upOf(side);
    // 빠르기는 늘 같고(바퀴/초), 흐름의 앞머리 up 보다 앞선 알갱이는 아직 보이지 않는다 — 빠르기를 시간에 따라 바꾸면 알갱이가 튄다.
    const ph = (t * (o.speed ?? 0.12) + W.rnd(i + (o.seed ?? 0))) % 1, u = fr + (1 - fr) * ph, front = clamp((up - u) / 0.03);
    if (front <= 0) { out.push(null); continue; }
    const d = flowAt(f, side, u, i, t);
    if (o.shift) o.shift(d, u, i, P);
    out.push({p: W.V(d.x, d.y, d.z), r: (o.r ?? 5) * (0.7 + 0.6 * W.rnd(i + 31)) * Math.min(1, ph * 8) * Math.min(1, (1 - ph) * 6) * front, u, side});
  }
  return out;
}
/** 주름에서 떨어지는 포자(갓 밑 → 바닥). land 0..1 이면 바닥에 내려앉아 머문다. */
function fallDots(t, f, o) {
  const out = [];
  for (let i = 0; i < o.n; i++) {
    if (i >= o.n * (o.q ?? 1)) { out.push(null); continue; }
    const a = W.rnd(i + 5) * Math.PI * 2, rr = (0.2 + 0.7 * Math.sqrt(W.rnd(i + 9))) * f.R, ph = (t * (o.speed ?? 0.35) + W.rnd(i + 13)) % 1;
    const y0 = f.capY + 0.12 * f.R * Math.min(1, (f.groundY - f.capY) / (0.5 * f.R)), y1 = f.groundY - 6, land = o.land ?? 0;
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
/** 갓 밑의 찬 공기(머묾 → 흐름). flowQ 0..1 = 흐르기 시작한 몫, upto = 흐름이 간 데까지(u). */
function coolAir(t, f, q, flowQ, n = 110, upto = 1, speed = 0.16) {
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i >= n * q) { out.push(null); continue; }
    const th = W.rnd(i + 61) * Math.PI * 2, rest = W.rnd(i + 63), side = i % 2 ? 1 : -1, P = f.paths[side];
    if (flowQ < 0.02 || W.rnd(i + 67) > flowQ) {
      const h = f.groundY - f.capY, r = (0.1 + 1.0 * rest) * f.R, y = lerp(f.capY + Math.min(0.1 * f.R, 0.3 * h), f.groundY - 8, W.rnd(i + 65) * Math.min(1, 0.5 * f.R / h + 0.3));
      out.push({p: W.V(f.cx + Math.cos(th) * r + Math.sin(t * 0.7 + i) * 5, y, Math.sin(th) * r * 0.55), r: 13 * (0.6 + 0.6 * W.rnd(i + 69))});
    } else {
      const up = typeof upto === 'object' ? upto[side] : upto, ph = (t * speed + W.rnd(i + 71)) % 1, front = clamp((up - ph) / 0.04);
      if (front <= 0) { out.push(null); continue; }
      const d = flowAt(f, side, ph, i, t, 1.4);
      out.push({p: W.V(d.x, d.y, d.z), r: 13 * (0.6 + 0.6 * W.rnd(i + 69)) * Math.min(1, (1 - ph) * 4) * Math.min(1, ph * 10) * front});
    }
  }
  return out;
}
function setMush(mu, L, t, o = {}) {
  mu.set({pos: W.V(L.cx, L.capY, L.z ?? 0), size: L.R, stem: L.stem, spin: o.spin ?? t * 3, tiltX: o.tiltX ?? 0, alpha: o.alpha ?? 1, wet: o.wet ?? 0});
}
/** 주인공 버섯 + (선택) 이웃 버섯 o.nb · 통나무 o.logZ({x, r} 앞뒤로 누움) 또는 o.logBack(뒤에 가로로). */
function heroDraw(stage, t, L, o = {}) {
  const G = groundOf(L);
  setMush(W.hero.mu, L, t, o);
  if (o.nb) setMush(W.hero.nb, capOn(o.nb, G), t, {spin: t * 2 + 40, alpha: o.nbA ?? 1, wet: o.wet ?? 0}); else W.hero.nb.set({alpha: 0});
  W.ground.set({y: G, cx: o.groundCx ?? 540, w: o.groundW ?? 820, alpha: 1});
  if (o.logZ) W.log.set({alpha: 1, axis: 'z', pos: W.V(o.logZ.x, G - o.logZ.r, -60), r: o.logZ.r, len: 900});
  else W.log.set({alpha: o.logBack ?? 0, pos: W.V(540, G - 150, -520), r: 150, len: 1700});
  W.hero.spores.set(o.spores || [], 1);
  W.hero.air.set(o.air || [], o.airA ?? 1);
  W.hero.vapor.set(o.vapor || [], o.vaporA ?? 1);
  W.hero.pin.set(o.pin || {alpha: 0});
  W.thermo.set(o.thermo || {alpha: 0});
  three(stage, t, ['hero', 'ground'], o.cam ?? [-6, 8, [L.cx, L.capY + 60], 1], o.alpha ?? 1, o.env ?? {});
}
const TALL_FLOW = () => flowLayout(TALL, {left: nbWall(capOn(TALL_NB, TALL_G), -1, 210), right: logWall(TALL_LOG, TALL_G, 330)}, 'tall');
const LOWF_FLOW = () => flowLayout(LOWF, {left: 250, right: logWall(LOWF_LOG, LOWF_G, 430)}, 'lowf');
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
// hook — 결과 먼저: 0초 버섯(썸네일 — 왼쪽 이웃 버섯, 오른쪽 통나무) → 갓 밑의 찬 공기가 바닥에 깔려 양옆으로 퍼지고,
// 벽(이웃 버섯·통나무)을 만난 곳에서 타고 올라 포자 구름이 솟음 → 걷히고 처음 모습
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  const pl = P(ctx), f = TALL_FLOW();
  const k = lerp(0.15, 1, prog(t, pl.hRise[0], pl.hRise[1])) * (1 - prog(t, pl.hFade[0], pl.hFade[1]));
  const zoom = 1 + (0.28 * smooth((t - 0.1) / 0.9) + 0.2 * smooth((t - 1.0) / 1.1)) * (1 - smooth((t - 2.4) / 1.6));   // 1초까지 다가가고, 2초까지 한 번 더
  heroDraw(stage, t, TALL, {nb: TALL_NB, logZ: TALL_LOG,
    spores: flowDots(t, f, {n: 170, q: k, speed: 0.2, r: 6, upto: lerp(0.4, 1, k)}),
    air: coolAir(t, f, k, k * 0.85), airA: 1,
    vapor: vaporDots(t, f, k * 0.8), env: {rect: [0, 420, 1080, 1180]}, cam: [-10 + 20 * smooth(t / 2.2) - 10 * smooth((t - 2.4) / 1.6), 4 + 10 * smooth(t / 2.2) - 7 * smooth((t - 2.4) / 1.6), [540, 920], zoom]});
  bottomNote(stage, '실제보다 빠르게 · 공기 색은 그림용', fadeA(t, 1.2) * (1 - smooth((t - (ctx.scene.end - 0.4)) / 0.4)));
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
    K.tagBox(stage, '튀는 것만으로는 멀리 못 감', 540, 470, {alpha: win(t, pl.o3Far, pl.o4 - 0.3) * a});
    bottomNote(stage, '주름 사이로 그냥 떨어지는 포자', win(t, pl.o3Far + 0.3, pl.o4 - 0.3) * a);
  } else {
    const a = fadeA(t, pl.o4, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35)), sq = prog(t, pl.o4Self - 0.3, pl.o4End + 0.5);
    const L4 = {cx: 540, capY: 930, R: 190, stem: 1.0}, G4 = groundOf(L4), LG4 = {x: 1000, r: 130};
    const f4 = flowLayout(L4, {left: 260, right: logWall(LG4, G4, 300)}, 'o4');
    setMush(mu, L4, t, {tiltX: 4});
    W.book.g.visible = false;
    W.originSpores.set(flowDots(t, f4, {n: 80, q: sq, speed: 0.2, r: 5.5}), 1);
    W.originAir.set(coolAir(t, f4, sq, sq * 0.8, 70), 1);
    W.originPin.set({pos: W.V(200, G4 - 2.2 * 70 + 4, 0), size: 70, spin: 22, yaw: 25, alpha: 1});   // 바람개비는 멈춘 채(바깥바람 없음)
    W.ground.set({y: G4, cx: 540, w: 820, alpha: 1}); W.log.set({alpha: 1, axis: 'z', pos: W.V(LG4.x, G4 - LG4.r, -60), r: LG4.r, len: 900});
    three(stage, t, ['origin', 'ground'], [-6, 8, [540, 920], 1], a);
    K.tagBox(stage, '바람 없음', 200, 820, {alpha: win(t, pl.o4Still, ctx.scene.end - 0.3) * a, color: PAL.sky});
    K.tagBox(stage, '스스로 만든 바람', 640, 1190, {alpha: win(t, pl.o4Self, ctx.scene.end - 0.3) * a, color: PAL.air});
    bottomNote(stage, '공기 색은 그림용', win(t, pl.o4Self + 0.3, ctx.scene.end - 0.3) * a);
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — 갓에서 물을 증발시켜 둘레 공기를 식히고, 그때 생기는 공기 흐름에 포자를 실어 보낸다
// ---------------------------------------------------------------------------------------------------
function essenceLike(stage, t, ctx, k) {   // k: {evap, cool, flow, carry} 시각
  const f = TALL_FLOW();
  const vq = prog(t, k.evap - 0.2, k.evap + 0.8), cq = prog(t, k.cool - 0.2, k.cool + 0.8), fq = prog(t, k.flow - 0.3, k.flow + 1.0), sq = prog(t, k.carry - 0.4, k.carry + 1.2);
  heroDraw(stage, t, TALL, {nb: TALL_NB, logZ: TALL_LOG, wet: vq, alpha: k.a,
    vapor: vaporDots(t, f, vq), air: coolAir(t, f, cq, fq, 110, lerp(0.35, 1, fq)), spores: flowDots(t, f, {n: 170, q: Math.max(0.1, sq), speed: 0.15, r: 6, upto: lerp(0.3, 1, sq)}),
    cam: k.cam ?? [-8, 8, [540, 920], 1]});
  return {f, vq, cq, fq, sq};
}
function essence(stage, t, _p, ctx) {
  const pl = P(ctx), a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '한 줄로', '버섯이 만드는 바람']]);
  essenceLike(stage, t, ctx, {evap: pl.e5Evap, cool: pl.e5Cool, flow: pl.e5Flow, carry: pl.e5Carry, a});
  K.tagBox(stage, '우산 같은 갓', 540, 640, {alpha: win(t, pl.e5, pl.e5Evap) * a, color: PAL.lilac});
  K.tagBox(stage, '물이 증발', 820, 560, {alpha: win(t, pl.e5Evap, ctx.scene.end - 0.4) * a, color: PAL.vapor});
  K.tagBox(stage, '식은 공기는 바닥으로', 300, 1150, {alpha: win(t, pl.e5Cool, ctx.scene.end - 0.4) * a, color: PAL.air});
  K.tagBox(stage, '벽을 만나 오르는 포자', 800, 680, {alpha: win(t, pl.e5Carry, ctx.scene.end - 0.4) * a, color: PAL.pink});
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
    W.ground.set({y: 2000, alpha: 0}); W.log.set({alpha: 0, pos: W.V(0, 0)}); W.hero.nb.set({alpha: 0}); W.hero.air.set([], 0); W.hero.vapor.set([], 0); W.hero.pin.set({alpha: 0}); W.thermo.set({alpha: 0});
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
// gap — 갓이 바닥에 바짝 붙은 버섯: 갓 아래 틈 1 cm, 바람이 없으면 포자는 그대로 내려앉기 쉽다(옆에 통나무 — cool·flow 와 같은 무대)
// ---------------------------------------------------------------------------------------------------
function gap(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '갓 아래 틈', '1 cm쯤'], [pl.p11, '바람이 없으면', '그대로 내려앉기 쉽다']]);
  const f = frameOf(LOWF), land = prog(t, pl.p11Settle - 0.6, pl.p11End + 0.3), zq = prog(t, pl.p10Gap - 0.3, pl.p10Cm + 0.6);
  heroDraw(stage, t, LOWF, {logZ: LOWF_LOG, spores: fallDots(t, f, {n: 140, q: 0.4 + 0.6 * prog(t, pl.p11, pl.p11Settle), speed: 0.6, r: 5, land}),
    cam: [-4, 10, [540, 1060], lerp(1, 1.35, zq)]});
  const gx = LOWF.cx + 1.22 * LOWF.R, g0 = at(gx, LOWF.capY), g1 = at(gx, f.groundY);
  const ra = win(t, pl.p10Gap, ctx.scene.end - 0.3) * a;
  if (ra > 0.01) withAlpha(c, ra, () => { line(c, [[g0[0], g0[1]], [g1[0], g1[1]]], PAL.cream, 4); line(c, [[g0[0] - 12, g0[1]], [g0[0] + 12, g0[1]]], PAL.cream, 4); line(c, [[g1[0] - 12, g1[1]], [g1[0] + 12, g1[1]]], PAL.cream, 4); });
  K.tagBox(stage, '1 cm쯤', g0[0], g0[1] - 52, {alpha: win(t, pl.p10Cm, ctx.scene.end - 0.3) * a});
  K.tagBox(stage, '땅이나 나무에 바짝', 540, 600, {alpha: win(t, pl.p10Low, pl.p11 - 0.2) * a, color: PAL.mossHi});
  K.tagBox(stage, '바람 없음', 220, 600, {alpha: win(t, pl.p11Still, ctx.scene.end - 0.3) * a, color: PAL.sky});
  K.tagBox(stage, '그대로 내려앉는 포자', 400, 1220, {alpha: win(t, pl.p11Settle, ctx.scene.end - 0.3) * a, color: PAL.pink});
}

// ---------------------------------------------------------------------------------------------------
// cool — 갓의 물이 계속 증발하며 열을 가져감 → 갓 둘레 공기가 차가워짐 → 식어 무거워진 공기가 바닥에 깔려 옆으로 흐르기 시작(아직 오르지 않음)
// ---------------------------------------------------------------------------------------------------
function cool(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '갓에서', '물이 계속 증발'], [pl.c13, '식어 무거워진 공기', '바닥에 깔려 옆으로']]);
  const f = LOWF_FLOW(), vq = prog(t, pl.c12Evap - 0.4, pl.c12Evap + 0.8), cq = prog(t, pl.c13Cold - 0.4, pl.c13Cold + 0.8);
  const fq = prog(t, pl.c13Cold, pl.c13Floor + 0.6), reach = {[-1]: lerp(0.15, 1, fq), [1]: lerp(0.15, f.paths[1].rise, fq)};   // 흐름은 바닥을 따라 벽 앞까지만 — 오르는 것은 s15
  heroDraw(stage, t, LOWF, {logZ: LOWF_LOG, wet: vq, vapor: vaporDots(t, f, vq), air: coolAir(t, f, cq, 0.15 + 0.7 * fq, 110, reach, 0.2), spores: fallDots(t, f, {n: 60, q: 0.5, speed: 0.6, r: 5, land: 0.85}),
    thermo: {pos: W.V(110, 940, 60), size: 64, level: lerp(0.7, 0.35, cq), cool: cq, alpha: 1}, cam: [-6, 10, [540, 1010], 1.05]});
  K.tagBox(stage, '품고 있던 물', 660, 880, {alpha: win(t, pl.c12Water, pl.c13 - 0.2) * a, color: PAL.drop});
  K.tagBox(stage, '수증기', 660, 770, {alpha: win(t, pl.c12Evap, ctx.scene.end - 0.3) * a, color: PAL.vapor});
  // 열을 가져감: 갓 위에서 빠져나가는 작은 화살표(열 = 에너지 — 이 편에서 lit() 로 그리는 것은 이것뿐)
  const ha = win(t, pl.c12Heat, pl.c13 + 0.5) * a;
  if (ha > 0.01) lit(stage, cc => withAlpha(cc, ha, () => [300, 390, 480].forEach((x, i) => { const y = 950 - ((t * 60 + i * 30) % 60); arrow(cc, [x, y], [x, y - 90], PAL.warm, 4); })));
  K.tagBox(stage, '열을 가져감', 390, 790, {alpha: ha, color: PAL.warm});
  K.tagBox(stage, '주변보다 차가움', 160, 800, {alpha: win(t, pl.c13Cold, ctx.scene.end - 0.3) * a, color: PAL.air});
  K.tagBox(stage, '바닥에 깔려 옆으로', 640, 1010, {alpha: win(t, pl.c13Floor, ctx.scene.end - 0.3) * a, color: PAL.air});
  bottomNote(stage, '실제보다 빠르게 · 공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// flow — 흐름이 갓 밑에서 바닥을 따라 옆으로 → 포자를 틈 밖으로 → 벽(통나무)을 만난 쪽에서만 타고 올라 10 cm 넘게 → 바깥바람 없이도
// 빠르기는 정직하게: 초속 4 cm = 160 px/s(같은 자 40 px = 1 cm). 벽이 없는 왼쪽 흐름은 바닥을 따라 퍼지기만 한다.
// ---------------------------------------------------------------------------------------------------
function flow(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '바닥을 따라', '틈 밖으로 실어 낸다'], [pl.f15Wall, '벽을 만나면', '타고 올라 10 cm 넘게'], [pl.f16, '바깥바람 없이도', '스스로 만든 작은 바람']]);
  const f = LOWF_FLOW(), Rp = f.paths[1], sp = 160 / Rp.path.len;
  const oq = prog(t, pl.f14Out - 0.4, pl.f14Carry + 0.6), uq = prog(t, pl.f15Wall - 0.2, pl.f15Up + 0.6);
  const reach = lerp(0.25, Rp.rise, oq) + (1 - Rp.rise) * uq, back = prog(t, pl.f15Wall - 0.4, pl.f15Up + 0.2);
  heroDraw(stage, t, LOWF, {logZ: LOWF_LOG, wet: 1, vapor: vaporDots(t, f, 0.6), air: coolAir(t, f, 1, lerp(0.35, 0.9, oq), 110, reach, sp),
    spores: flowDots(t, f, {n: 170, q: 0.3 + 0.7 * oq, speed: sp, r: 6, upto: reach}),
    pin: {pos: W.V(250, f.groundY - 2.2 * 58 + 4, 80), size: 58, spin: 8, yaw: 30, alpha: fadeA(t, pl.f16 - 0.4)}, cam: [-6, 10, [540, lerp(1020, 900, back)], lerp(1.15, 0.92, back)]});
  const rx = 80, r0 = at(rx, f.groundY), r1 = at(rx, f.groundY - 400), ra = win(t, pl.f15Up - 0.1, ctx.scene.end - 0.3) * a;
  ruler(c, stage, r0[0], r0[1], r1[1], '10 cm', ra);
  const g1 = at(LOWF_LOG.x - LOWF_LOG.r - 20, f.groundY - 400);
  if (ra > 0.01) withAlpha(c, ra * 0.8, () => line(c, [[r1[0] + 16, r1[1]], [g1[0], g1[1]]], PAL.cream, 2, {dash: [10, 10]}));
  K.tagBox(stage, '바닥을 따라 옆으로', 190, 1000, {alpha: win(t, pl.f14Out, pl.f15Wall - 0.2) * a, color: PAL.air});
  K.tagBox(stage, '틈 밖으로 나온 포자', 610, 990, {alpha: win(t, pl.f14Carry, pl.f15Wall - 0.2) * a, color: PAL.pink});
  K.tagBox(stage, '초속 몇 cm', 190, 920, {alpha: win(t, pl.f15Slow, pl.f15Wall - 0.1) * a, color: PAL.air});
  K.tagBox(stage, '벽을 만나면 타고 오름', 860, 640, {alpha: win(t, pl.f15Wall, ctx.scene.end - 0.3) * a, color: PAL.pink});
  K.tagBox(stage, '바깥바람 없음', 250, 860, {alpha: win(t, pl.f16NoWind, ctx.scene.end - 0.3) * a, color: PAL.sky});
  bottomNote(stage, '설명 모형 · 흐름 빠르기는 초속 약 4 cm · 공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// extra — 많은 물을 품는 까닭(연구진의 해석) / 여럿 모이면 흐름이 이웃을 타고 올라 오히려 도움(연구진의 해석)
// ---------------------------------------------------------------------------------------------------
const XG = 1140;
const XC = capOn({cx: 540, R: 140, stem: 0.9}, XG);
const XN = [capOn({cx: 200, R: 115, stem: 0.06}, XG), capOn({cx: 880, R: 120, stem: 0.06}, XG), {...capOn({cx: 360, R: 85, stem: 0.5}, XG), z: -260}, {...capOn({cx: 720, R: 90, stem: 0.45}, XG), z: -280}];
const X_FLOW = () => flowLayout(XC, {left: nbWall(XN[0], -1, 270), right: nbWall(XN[1], 1, 270)}, 'extra');
function extra(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '버섯이', '물을 많이 품는 까닭?'], [pl.x18, '여럿이 모이면', '이웃을 타고 오르는 흐름']]);
  const f = X_FLOW(), many = prog(t, pl.x18Many - 0.3, pl.x18Many + 1.0), help = prog(t, pl.x18Climb - 0.3, pl.x18Help + 0.6);
  setMush(W.extra.mus[0], XC, t, {wet: 0.6});
  XN.forEach((N, i) => { const g = smooth(many * 1.6 - i * 0.18), y = XG - (XG - N.capY) * g;   // 땅에서 돋아남
    W.extra.mus[i + 1].set({pos: W.V(N.cx, y, N.z ?? 0), size: N.R * Math.max(0.02, g), stem: N.stem, spin: t * 3 + i * 40, alpha: g > 0.02 ? 1 : 0, wet: 0.6}); });
  W.ground.set({y: XG, cx: 540, w: 820, alpha: 1}); W.log.set({alpha: 0, pos: W.V(0, 0)});
  // 물방울: 땅에서 가운데 버섯으로 모여 듦(s17)
  const wq = win(t, pl.x17Water - 0.3, pl.x18 + 0.2), dl = [];
  for (let i = 0; i < 24; i++) { const ph = (t * 0.3 + W.rnd(i + 2)) % 1, ang = W.rnd(i + 5) * Math.PI * 2, rr = (1 - ph) * (280 + 80 * W.rnd(i));
    dl.push({p: W.V(540 + Math.cos(ang) * rr, lerp(XG - 6, XC.capY - 30, ph * ph), Math.sin(ang) * rr * 0.5), r: 9}); }
  W.extra.drops.set(dl, wq);
  // 이웃이 없을 때(s17)·막을까?(s18 앞) 흐름은 바닥을 따라서만, '이웃을 타고' 부터 이웃의 갓을 타고 오름
  const rise = Math.min(f.paths[-1].rise, f.paths[1].rise), reach = lerp(0.3, rise, smooth((t - pl.x17) / 2)) + (1 - rise) * help;
  W.extra.spores.set(flowDots(t, f, {n: 160, q: 0.5 + 0.5 * help, speed: 0.2, r: 5.5, upto: reach}), 1);
  W.extra.air.set(coolAir(t, f, 0.8, 0.5 + 0.4 * help, 90, reach, 0.2), 1);
  three(stage, t, ['extra', 'ground'], [-6, 10, [540, 960], 1], a);
  K.tagBox(stage, '많은 물', 300, 860, {alpha: win(t, pl.x17Water, pl.x18 - 0.2) * a, color: PAL.drop});
  K.tagBox(stage, '물 → 증발 → 바람', 540, 640, {alpha: win(t, pl.x17Wind, pl.x18 - 0.2) * a, color: PAL.air});
  K.tagBox(stage, '서로 막을까?', 540, 640, {alpha: win(t, pl.x18Block, pl.x18Climb) * a});
  K.tagBox(stage, '이웃을 타고 오름', 540, 640, {alpha: win(t, pl.x18Climb, pl.x18Help) * a, color: PAL.air});
  K.tagBox(stage, '오히려 도움', 540, 640, {alpha: win(t, pl.x18Help, ctx.scene.end - 0.3) * a, color: PAL.pink});
  bottomNote(stage, '연구진의 해석 · 공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// myth — 그냥 떨어져 바람에 날린다? → 첫 10 cm쯤은 버섯이 스스로(옆 통나무를 타고) → 떠오른 포자가 바깥바람을 만나 더 멀리
// ---------------------------------------------------------------------------------------------------
const MG = 1150, M_LOG = {x: 1000, r: 115};
const MA = {cx: 250, capY: 1000, R: 130, stem: (MG - 1000) / 130 - 0.035}, MB = {cx: 660, capY: 1000, R: 140, stem: (MG - 1000) / 140 - 0.035};
const M_FLOW = () => flowLayout(MB, {left: 90, right: logWall(M_LOG, MG, 380)}, 'myth');
function myth(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = sceneA(t, ctx);
  K.headList(stage, t, [[ctx.scene.start, '흔한 생각', '포자는 그냥 떨어진다?'], [pl.m19Self, '실제로는', '첫 10 cm쯤은 스스로'], [pl.m20, '그다음', '바깥바람을 만나 더 멀리']]);
  const {a: A, b: B, sporesA, sporesB, air, streaks, sm} = W.myth, fB = M_FLOW();
  const self = prog(t, pl.m19Self - 0.3, pl.m19Self + 1.0), wind = prog(t, pl.m20Wind - 0.4, pl.m20Far + 0.8), leftA = 1 - smooth((t - (pl.m20 - 0.4)) / 0.5);
  setMush(A, MA, t, {alpha: leftA}); setMush(B, MB, t, {wet: 0.6});
  W.ground.set({y: MG, cx: 540, w: 820, alpha: 1}); W.log.set({alpha: 1, axis: 'z', pos: W.V(M_LOG.x, MG - M_LOG.r, -60), r: M_LOG.r, len: 900});
  sporesA.set(fallDots(t, frameOf(MA), {n: 60, speed: 0.5, r: 5, land: 0.6}), leftA);
  // s20: 벽을 타고 올라 소용돌이 꼭대기에 닿은 포자만 바깥바람에 실려 오른쪽으로(통나무 너머)
  const shift = (d, u, i, P) => { if (wind < 0.01 || !P.wall) return; const h = smooth((u - (P.rise + 0.55 * (1 - P.rise))) / (0.3 * (1 - P.rise)));
    d.x += wind * h * (260 + 520 * W.rnd(i + 7)); d.y -= wind * h * (30 + 90 * W.rnd(i + 9)); };
  sporesB.set(flowDots(t, fB, {n: 120, q: 0.3 + 0.7 * self, speed: 0.2, r: 5.5, upto: lerp(0.3, 1, self), shift}), 1);
  air.set(coolAir(t, fB, 0.5 + 0.5 * self, 0.3 + 0.5 * self, 60, lerp(0.3, 1, self), 0.2), 1);
  streaks.forEach((m, i) => { const x = ((t * 140 + i * 230) % 1500) - 200; m.position.copy(W.V(x, 650 + (i % 3) * 45, -60 - i * 20)); m.scale.set(0.05, 1.2 + 0.5 * W.rnd(i), 0.05); });
  sm.opacity = 0.35 * wind;
  three(stage, t, ['myth', 'ground'], [-6, 8, [540, 960], 1], a);
  K.tagBox(stage, '그냥 떨어짐?', 250, 1170, {alpha: win(t, pl.m19Drop, pl.m20 - 0.2) * a, color: PAL.muted});
  K.tagBox(stage, '스스로 띄움', 660, 1170, {alpha: win(t, pl.m19Self, ctx.scene.end - 0.3) * a, color: PAL.pink});
  K.tagBox(stage, '바깥바람', 300, 580, {alpha: win(t, pl.m20Wind, ctx.scene.end - 0.3) * a, color: PAL.sky});
  bottomNote(stage, '공기 색은 그림용', a);
}

// ---------------------------------------------------------------------------------------------------
// close — 결론 두 줄 + 끝 줄, 버섯이 증발 → 바닥을 따라 흐름 → 벽을 타고 올라 포자를 실어 띄움
// ---------------------------------------------------------------------------------------------------
function close(stage, t, _p, ctx) {
  const pl = P(ctx), a = fadeA(t, ctx.scene.start, 0.35);
  essenceLike(stage, t, ctx, {evap: pl.z21Evap - 0.4, cool: pl.z21Evap + 0.2, flow: pl.z21Evap + 0.6, carry: pl.z21Carry, a, cam: [-8, 8, [540, 960], 1]});
  K.closing(stage, K.fadeIn(t, pl.z21, 0.5), K.fadeIn(t, pl.z21 + 0.6, 0.5));
  bottomNote(stage, '설명 모형 · 공기 색은 그림용', a);
}

export const scenes = {hook, origin, essence, gill, gap, cool, flow, extra, myth, close};
