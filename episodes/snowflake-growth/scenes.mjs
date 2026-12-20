// 111 눈송이 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 물방울 → 먼지를 품고 얼어 알갱이 → 물 분자가 육각 고리로 쌓여
// 작은 육각 판 → 둘레 물방울의 수증기가 흘러와 판이 커짐 → 튀어나온 꼭짓점이 빨리 자라 가지 → 곁가지 → 여섯 갈래.
// 무대는 모두 three.js(world3d.mjs): 결정·구름·물방울·수증기·물 분자·온도 막대·공기층·빗방울·얼음 알갱이·현미경·사진기·
// 유리 상자·토끼털·편지. 2D 는 글·이름표·화살표·숫자만.
// 색(2026-12-16 사용자 "몽글몽글하게 예쁜 영상"): 연보라·하늘·분홍 파스텔, 둥근 가지. 실제 결정은 투명한 얼음이라
// 색이 없다(origin 과 hook 에 '색은 그림용' 쪽지). 빛나는 것은 햇빛 줄기와 사진기 플래시(glowMat)뿐이다.
// 시간 배율: 눈 결정은 구름 속에서 수십 분에 걸쳐 자란다 — hook·essence·grow·branch·close 에 '실제보다 빠르게'를 적는다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, LAYER_Y, J_Y0, J_Y1} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, arrow, ring} from '../../pipeline/render/index.mjs';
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
const ID = {pos: null};

/** 3D 한 번 그리기: 보일 묶음, 카메라 [yaw, pitch, pivot, zoom], 투명도. 눈 내리는 배경(env)은 늘 함께. */
function three(stage, t, names, cam, alpha = 1, env = {}) {
  if (alpha <= 0.01) return;
  W.setEnv(t, env); W.show('env', ...names); W.aim(...cam); W.draw(stage, {alpha});
}
/** 화면 px 의 3D 점(aim 뒤에 project). */
const at = (x, y, z = 0) => W.project(W.V(x, y, z));
/** 꼭짓점 쪽으로 모이는 작은 2D 화살표. */
function inArrow(c, p, center, col, a = 1, len = 70) {
  if (a <= 0.01) return;
  const dx = p[0] - center[0], dy = p[1] - center[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  withAlpha(c, a, () => arrow(c, [p[0] + ux * (len + 26), p[1] + uy * (len + 26)], [p[0] + ux * 22, p[1] + uy * 22], col, 4));
}
function glowDots(c, pts, col, a, r = 22) { if (a <= 0.01) return; withAlpha(c, a, () => pts.forEach(p => ring(c, p[0], p[1], r, col, 4))); }

// ---------------------------------------------------------------------------------------------------
// 주인공 결정(hero): g 0..1 = 판 → 가지 → 곁가지 → 끝 판
// ---------------------------------------------------------------------------------------------------
function heroDraw(stage, t, o) {
  const st = {pos: W.V(o.x ?? 540, o.y ?? 900, 0), size: o.size ?? 300, ...W.crystalAt(o.g, o.style || {}), spin: o.spin ?? Math.sin(t * 0.3) * 6,
    tiltX: o.tiltX ?? 14, tiltY: o.tiltY ?? Math.sin(t * 0.4) * 10, alpha: 1};
  W.hero.c.set(st);
  three(stage, t, ['hero'], o.cam ?? [-8, 6, [540, 900], 1], o.alpha ?? 1, o.env);
  return st;
}
const vertsOf = st => [0, 1, 2, 3, 4, 5].map(k => W.hero.c.vertex(k, st));

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 다 자란 눈송이 → 줄어 얼음 알갱이 → 다시 자라 처음 모습(실제보다 빠르게)
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, _p, ctx) {
  const pl = P(ctx);
  const s = prog(t, pl.hShrink[0], pl.hShrink[1]), gr = clamp((t - pl.hGrow[0]) / (pl.hGrow[1] - pl.hGrow[0]));
  const g = t < pl.hGrow[0] ? lerp(1, 0.0, s) : smooth(gr) * 0.7 + gr * 0.3;
  const zoom = lerp(1, 1.5, s) - 0.38 * smooth(gr);
  // 구름 속으로: 결정이 줄며 둘레에 구름과 물방울이 피어나고, 다시 자라는 동안 물방울의 수증기가 결정으로 흘러든 뒤 걷힌다
  const k = smooth((t - 0.1) / 0.75) * (1 - smooth((t - 3.9) / 0.8));
  cloudsSet(t, {puffs: k, drops: k, r: lerp(40, 24, smooth(gr)), vapor: k * smooth((t - 1.1) / 0.4), cAlpha: 0, puffScale: 1.25, puffY: [585, 620, 1140, 1130], to: [W.V(540, 900, 0)]});
  W.hero.c.set({pos: W.V(540, 900, 0), size: 300, ...W.crystalAt(g), spin: t * 6, tiltX: 14, tiltY: Math.sin(t * 0.4) * 10, alpha: 1});
  three(stage, t, ['hero', 'clouds'], [-6 + t * 2, 6, [540, 900], zoom]);
  bottomNote(stage, '실제보다 빠르게 · 색은 그림용', fadeA(t, 1.2) * (1 - smooth((t - (ctx.scene.end - 0.4)) / 0.4)));
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 1885 벤틀리의 현미경 사진기, 1936 나카야의 토끼털 결정, 하늘에서 보낸 편지
// ---------------------------------------------------------------------------------------------------
function origin(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.o2, '1885년 · 미국', '윌슨 벤틀리'], [pl.o3, '1936년 · 일본', '나카야 우키치로'], [pl.o4, '1936년 · 일본', '하늘에서 보낸 편지']]);
  if (t < pl.o3) {
    const a = 1 - smooth((t - (pl.o3 - 0.35)) / 0.35), sh = prog(t, pl.o2Shot - 0.1, pl.o2Shot + 0.9);
    W.bentley.set({pos: W.V(lerp(540, 380, sh), 900, 0), size: 92, spin: -24 + Math.sin(t * 0.4) * 6, flash: win(t, pl.o2Shot - 0.05, pl.o2Shot + 0.25, 0.12)});
    W.bentley.sample.set({pos: W.V(540, 960, 0).set(0, -0.7, 0), size: 26, ...W.crystalAt(1), tiltX: -80, alpha: 1}); W.bentley.sample.g.scale.setScalar(0.26);
    W.photo.set({pos: W.V(780, 760, 60), size: 230 * sh, tiltY: -14, spin: 4, alpha: sh});
    three(stage, t, ['bentley'], [-10, 10, [540, 900], 1], a, {snow: 0.6});
    K.tagBox(stage, '현미경', 250, 1120, {alpha: win(t, pl.o2Scope, pl.o3 - 0.3) * a});
    K.tagBox(stage, '사진기', 250, 560, {alpha: win(t, pl.o2Cam, pl.o3 - 0.3) * a});
    K.tagBox(stage, '눈 결정 사진', 780, 1000, {alpha: win(t, pl.o2Shot + 0.6, pl.o3 - 0.3) * a});
  } else if (t < pl.o4) {
    const a = fadeA(t, pl.o3, 0.35) * (1 - smooth((t - (pl.o4 - 0.35)) / 0.35)), gq = prog(t, pl.o3Grow - 0.2, pl.o3Grow + 1.2);   // 소리 o_lab(키워 −0.2, 1.4초 오르는 음)과 같은 때에 자란다
    W.lab.set({pos: W.V(540, 900, 0), size: 150, spin: Math.sin(t * 0.4) * 12, tiltX: 8});
    W.lab.c.set({pos: W.V(540, 960).set(0.05, -0.12, 0.1), size: 34, ...W.crystalAt(gq), spin: t * 8, tiltX: 10, alpha: 1}); W.lab.c.g.scale.setScalar(0.5 * (0.2 + 0.8 * gq));
    three(stage, t, ['lab'], [-8, 10, [540, 900], 1], a, {snow: 0.5});
    const hairTip = at(545, 912);
    K.tagBox(stage, '토끼털', 770, 680, {alpha: win(t, pl.o3Hair, pl.o4 - 0.3) * a});
    withAlpha(c, win(t, pl.o3Hair, pl.o4 - 0.3) * a, () => line(c, [[700, 700], [565, 780]], PAL.cream, 3));
    K.tagBox(stage, '인공 눈 결정', 760, 1110, {alpha: win(t, pl.o3Grow, pl.o4 - 0.3) * a});
    withAlpha(c, win(t, pl.o3Grow, pl.o4 - 0.3) * a, () => line(c, [[690, 1085], [hairTip[0] + 30, hairTip[1] + 20]], PAL.cream, 3));
    K.note(stage, '실험실에서 처음 키운 눈 결정', 540, NOTE_Y, {alpha: win(t, pl.o3Grow + 0.4, pl.o4 - 0.3) * a});
  } else {
    const a = fadeA(t, pl.o4, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35)), d = 0.25 * prog(t, pl.o4, pl.o4Letter - 0.3) + 0.75 * prog(t, pl.o4Letter - 0.25, pl.o4Letter + 0.55);   // 소리 o_letter(편지라, 0.7초 내려가는 스침) 동안 내려온다
    W.letter.set({pos: W.V(540, lerp(560, 960, d), 0), size: 150, spin: Math.sin(t * 0.8) * 6 * (1 - d), tiltX: -10, alpha: 1});
    W.letter.c.set({pos: W.V(540, 960).set(0, 0.05, 0.2), size: 60, ...W.crystalAt(1), spin: t * 6, alpha: 1}); W.letter.c.g.scale.setScalar(0.52);
    W.letter.cloud.set({pos: W.V(540, 520, -120), size: 120, alpha: 1});
    three(stage, t, ['letter'], [-6, 8, [540, 860], 1], a);
    K.tagBox(stage, '온도', 300, 1120, {alpha: win(t, pl.o4Read - 0.4, ctx.scene.end - 0.4) * a, color: PAL.peach});
    K.tagBox(stage, '습도', 780, 1120, {alpha: win(t, pl.o4Read - 0.1, ctx.scene.end - 0.4) * a, color: PAL.sky});
    K.note(stage, '결정 모양 → 하늘의 온도와 습도', 540, NOTE_Y, {alpha: win(t, pl.o4Read + 0.3, ctx.scene.end - 0.4) * a});
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — 육각형 얼음 결정이 수증기를 받아 여섯 갈래로 함께 자란다
// ---------------------------------------------------------------------------------------------------
function essence(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  K.headList(stage, t, [[ctx.scene.start, '한 줄로', '눈송이']]);
  const g = lerp(0.1, 0.2, prog(t, ctx.scene.start, pl.e5Hex + 0.5)) + 0.8 * prog(t, pl.e5Six - 0.4, pl.e5End + 0.3);
  const st = heroDraw(stage, t, {g, y: 860, size: 300, spin: t * 4, alpha: a});
  const ce = at(540, 860), vs = vertsOf(st);
  K.tagBox(stage, '육각형 얼음 결정', 540, 470, {alpha: win(t, pl.e5Hex, ctx.scene.end - 0.4) * a});
  vs.forEach((v, k) => inArrow(c, v, ce, PAL.vapor, win(t, pl.e5Vapor + k * 0.08, pl.e5Six + 0.6) * a));
  K.tagBox(stage, '수증기', 860, 1120, {alpha: win(t, pl.e5Vapor, pl.e5Six + 0.6) * a, color: PAL.sky});
  K.tagBox(stage, '여섯 갈래로 함께', 540, 1150, {alpha: win(t, pl.e5Six + 0.6, ctx.scene.end - 0.4) * a});
  bottomNote(stage, '실제보다 빠르게', a);
}

// ---------------------------------------------------------------------------------------------------
// seed — 영하에도 액체인 물방울 → 먼지를 품은 물방울이 얼어 첫 알갱이 → 물 분자가 육각 고리로 쌓여 육각 판
// ---------------------------------------------------------------------------------------------------
function cloudsSet(t, o) {
  const {puffs, drops, c, vapor} = W.clouds;
  puffs.forEach((p, i) => p.set({pos: W.V([150, 930, 170, 910][i] + Math.sin(t * 0.2 + i) * 20, (o.puffY ?? [545, 580, 1175, 1165])[i], -420 - i * 40), size: [80, 74, 70, 78][i] * (o.puffScale ?? 1), alpha: (o.puffs ?? 1) * 0.9}));
  drops.forEach((d, i) => { const [x, y, z] = W.DROP_POS[i]; const hero = i === 0 && o.heroDrop;
    d.set({pos: hero ? W.V(540, 860, 0) : W.V(x + Math.sin(t * 0.6 + i) * 8, y + Math.cos(t * 0.5 + i * 2) * 8, z), r: hero ? o.heroR : (o.r ?? 32) * (0.8 + 0.4 * W.rnd(i + 4)),
      alpha: hero ? 1 : o.drops ?? 1, frozen: hero ? o.frozen : 0, dust: hero && o.dust, t}); });
  c.set({pos: W.V(540, 860, 0), size: o.cSize ?? 160, ...W.crystalAt(o.g ?? 0), spin: t * 5, tiltX: 16, tiltY: Math.sin(t * 0.4) * 10, alpha: o.cAlpha ?? 0});
  const from = W.DROP_POS.map(([x, y, z]) => W.V(x, y, z)), to = o.to || [W.V(540, 860, 0)];
  vapor.set({from, to, q: t, alpha: o.vapor ?? 0, r: 12, speed: 0.5});
}
function seed(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, out = 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35);
  K.headList(stage, t, [[ctx.scene.start, '구름 속', '물방울'], [pl.s7, '구름 속', '첫 얼음 알갱이'], [pl.s8, '물 분자', '육각형 고리']]);
  if (t < pl.s8 + 0.2) {
    const a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (pl.s8 - 0.15)) / 0.35));
    const zoomQ = prog(t, pl.s7 - 0.2, pl.s7Dust + 0.4), fz = prog(t, pl.s7Freeze - 0.15, pl.s7Freeze + 0.45);   // 소리 s_freeze(얼면서) 순간에 언다
    cloudsSet(t, {heroDrop: t > pl.s7 - 0.3, heroR: lerp(34, 46, zoomQ) * (1 - 0.15 * fz), frozen: fz, dust: true, drops: 1 - 0.6 * zoomQ});
    three(stage, t, ['clouds'], [-6, 6, [540, 880], lerp(1, 1.6, zoomQ)], a);
    K.tagBox(stage, '영하에도 액체', 540, 470, {alpha: win(t, pl.s6Below, pl.s7 - 0.2) * a, color: PAL.sky});
    K.tagBox(stage, '작은 물방울', 260, 1150, {alpha: win(t, pl.s6Drop, pl.s7 - 0.2) * a});
    const dp = at(540, 860);
    K.tagBox(stage, '먼지 알갱이', 790, 1080, {alpha: win(t, pl.s7Dust, pl.s8 - 0.3) * a, color: PAL.dust});
    withAlpha(c, win(t, pl.s7Dust, pl.s8 - 0.3) * a, () => line(c, [[700, 1060], [dp[0] + 14, dp[1] + 10]], PAL.cream, 3));
    K.tagBox(stage, '얼면 첫 얼음 알갱이', 540, 470, {alpha: win(t, pl.s7Grain - 0.2, pl.s8 - 0.3) * a, color: PAL.lilac});
  } else {
    const a = fadeA(t, pl.s8 - 0.15, 0.35) * out, q = Math.max(0.14 * prog(t, pl.s8 + 0.05, pl.s8Mol + 0.4), clamp((t - (pl.s8Ring - 0.14)) / 0.74))   /* 둘레 고리 r(1..6)이 소리 s_ring 의 틱(고리로 + 0.1·(r−1))마다 하나씩 */, hx = prog(t, pl.s8Grow, pl.s8Hex + 0.6);
    W.lattice.set({pos: W.V(540, 860, 0), size: 70, q, spin: t * 4, tiltX: 30 - 10 * hx, tiltY: Math.sin(t * 0.4) * 14, alpha: 1 - 0.75 * hx});
    W.latticeSeed.set({pos: W.V(540, 860, 40), size: 300, ...W.crystalAt(0.16, {coreMax: 0.6}), core: lerp(0.05, 0.62, hx), thick: 0.6, spin: t * 4, tiltX: 20, alpha: hx * 0.85});
    three(stage, t, ['lattice'], [-6, 8, [540, 880], 1], a);
    K.tagBox(stage, '물 분자', 260, 470, {alpha: win(t, pl.s8Mol, ctx.scene.end - 0.4) * a, color: PAL.rose});
    K.note(stage, '분홍 = 산소 · 흰색 = 수소', 540, NOTE_Y, {alpha: win(t, pl.s8Mol + 0.3, pl.s8Hex) * a});
    K.tagBox(stage, '육각형 고리', 820, 470, {alpha: win(t, pl.s8Ring, ctx.scene.end - 0.4) * a});
    K.tagBox(stage, '작은 육각형 결정', 540, 1150, {alpha: win(t, pl.s8Hex, ctx.scene.end - 0.4) * a, color: PAL.lilac});
  }
}

// ---------------------------------------------------------------------------------------------------
// grow — 둘레 물방울에서 증발한 수증기가 결정 표면에 곧바로 얼어붙어 결정이 커지고 물방울은 줄어든다
// ---------------------------------------------------------------------------------------------------
function grow(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  K.headList(stage, t, [[ctx.scene.start, '물방울 → 수증기 → 얼음', '결정이 자란다']]);
  const big = 0.45 * prog(t, pl.g9Direct - 0.2, pl.g10 - 0.2) + 0.55 * prog(t, pl.g10Big - 0.25, pl.g10Big + 0.9), sh = 0.3 * prog(t, pl.g9Direct, pl.g10) + 0.7 * prog(t, pl.g10Shrink - 0.3, pl.g10Shrink + 0.7);
  cloudsSet(t, {r: lerp(36, 17, sh), g: lerp(0.12, 0.2, big), cSize: lerp(250, 400, big), cAlpha: 1, vapor: win(t, pl.g9Evap - 0.2, ctx.scene.end - 0.2)});
  three(stage, t, ['clouds'], [-6, 6, [540, 880], 1], a);
  K.tagBox(stage, '물방울에서 증발', 270, 470, {alpha: win(t, pl.g9Evap, ctx.scene.end - 0.4) * a, color: PAL.sky});
  K.tagBox(stage, '곧바로 얼어붙음', 780, 470, {alpha: win(t, pl.g9Direct, ctx.scene.end - 0.4) * a, color: PAL.lilac});
  K.tagBox(stage, '물방울은 줄어듦', 540, 1160, {alpha: win(t, pl.g10Shrink - 0.3, ctx.scene.end - 0.4) * a});
  bottomNote(stage, '액체를 거치지 않음 · 실제보다 빠르게', win(t, pl.g9Direct + 0.3, ctx.scene.end - 0.4) * a);
}

// ---------------------------------------------------------------------------------------------------
// branch — 튀어나온 꼭짓점이 수증기를 더 받아 가지 → 곁가지, 여섯 가지가 같은 공기를 지나 닮게
// ---------------------------------------------------------------------------------------------------
function branch(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  K.headList(stage, t, [[ctx.scene.start, '꼭짓점', '수증기를 더 받는 자리'], [pl.b12, '꼭짓점 → 가지', '곁가지까지'], [pl.b13, '여섯 가지', '같은 공기, 같은 때']]);
  const gArm = prog(t, pl.b12Fast - 0.3, pl.b12Repeat), gBr = prog(t, pl.b12Side - 0.3, pl.b12Side + 0.7), gEnd = prog(t, pl.b13Alike - 0.4, pl.b13End + 0.6);
  const g = 0.2 + 0.32 * gArm + 0.3 * gBr + 0.18 * gEnd;
  const st = heroDraw(stage, t, {g, y: 860, size: 330, spin: 0, tiltX: 8, tiltY: Math.sin(t * 0.3) * 8, alpha: a});
  const ce = at(540, 860), vs = vertsOf(st);
  glowDots(c, vs, PAL.pink, win(t, pl.b11Vert, pl.b12Arm) * a);
  vs.forEach((v, k) => inArrow(c, v, ce, PAL.vapor, win(t, pl.b11More - 0.2 + k * 0.05, pl.b12Arm + 0.4) * a, 90));
  K.tagBox(stage, '수증기 더 많이', 540, 1170, {alpha: win(t, pl.b11More, pl.b12Arm + 0.4) * a, color: PAL.sky});
  K.tagBox(stage, '가지', vs[5][0] + 90, vs[5][1] - 40, {alpha: win(t, pl.b12Arm + 0.3, pl.b13 - 0.2) * a});
  K.tagBox(stage, '곁가지', vs[3][0] + 150, vs[3][1] + 10, {alpha: win(t, pl.b12Side + 0.3, pl.b13 - 0.2) * a, color: PAL.pink});
  // s13 — 여섯 가지를 차례로 짚음
  if (t > pl.b13Six - 0.2) vs.forEach((v, k) => glowDots(c, [v], PAL.lilac, win(t, pl.b13Six + k * 0.12, pl.b13End + 0.3) * a, 26));
  bottomNote(stage, '실제보다 빠르게', a);
}

// ---------------------------------------------------------------------------------------------------
// nakaya — 온도에 따라 모양: 영하 2도 판, 영하 6도 기둥, 영하 15도 별(수증기 넉넉), 수증기 적으면 단순
// ---------------------------------------------------------------------------------------------------
const NX = T => 170 + (-T / 20) * 740;   // 온도(°C) → 화면 x
function nakayaScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  K.headList(stage, t, [[ctx.scene.start, '구름 속 온도', '모양이 달라진다'], [pl.n17, '수증기의 양', '적으면 단순, 많으면 복잡']]);
  const {bar, knobs, plate, col, star, simple} = W.nakaya, BY = 1080, s17 = prog(t, pl.n17 - 0.2, pl.n17Few + 0.3);
  // s14 — 온도 손잡이가 0도 → 영하 20도로 미끄러지며, 손잡이 위의 결정이 그 온도의 모양으로 바뀐다(판 → 기둥 → 판 → 별 → 판, 출처 7·8의
  // 나카야 도표를 셋 + 둘로 줄임). s15 부터는 같은 세 모양이 제자리(영하 2 · 6 · 15도)에서 하나씩 다시 자란다.
  const sw = clamp((t - pl.nSweep[0]) / (pl.nSweep[1] - pl.nSweep[0])), u = 20 * smooth(sw), pA = smooth((t - (pl.nSweep[0] - 0.3)) / 0.3) * (1 - smooth((t - (pl.n15 - 0.25)) / 0.3));
  const reg = (u0, u1) => smooth((u - u0 + 0.6) / 1.2) * (1 - smooth((u - u1 + 0.6) / 1.2));
  placeBar(bar, W.V(NX(0), BY, 0), W.V(NX(-20), BY, 0), 46); bar.visible = s17 < 0.98; bar.scale.x *= 1 - s17; bar.scale.z *= 1 - s17;
  [-2, -6, -15].forEach((T, i) => { knobs[i].position.copy(W.V(NX(T), BY, 30)); knobs[i].scale.setScalar(30 * W.smooth((t - [pl.n15Two, pl.n15Six, pl.n16Fif][i] + 0.2) / 0.4) * (1 - s17) * 0.01 + 1e-4); });
  const pa = win(t, pl.n15Plate - 0.2, pl.n17 + 0.2) , ca = win(t, pl.n15Col - 0.2, pl.n17 + 0.2);
  if (pA <= 0.01) plate.set({pos: W.V(NX(-2) + 20, 820, 0), size: 95, core: 0.85 * smooth(pa * 1.2), arm: 0, br: 0, tip: 0, thick: 0.35, spin: t * 10, tiltX: 55, tiltY: 10, alpha: pa});
  if (pA <= 0.01) col.set({pos: W.V(NX(-6), 820, 0), size: 58, len: 0.2 + 0.8 * smooth(prog(t, pl.n15Col - 0.2, pl.n15Col + 0.8)), tilt: 18, spin: t * 20, tiltX: 12, alpha: ca});
  const sg = prog(t, pl.n16Enough - 0.4, pl.n16Star + 0.8);
  if (pA <= 0.01) star.set({pos: W.V(lerp(NX(-15), 770, s17), lerp(800, 820, s17), 0), size: lerp(120, 190, s17), ...W.crystalAt(lerp(0.2, 1, sg) * (1 - 0.0 * s17) + 0.0), spin: t * 6, tiltX: 18, tiltY: Math.sin(t * 0.4) * 10,
    alpha: fadeA(t, pl.n16 - 0.1)});
  simple.set({pos: W.V(300, 820, 0), size: 150, ...W.crystalAt(0.16, {coreMax: 0.55}), core: 0.55, thick: 0.5, spin: t * 6, tiltX: 30, alpha: s17});
  const {probe} = W.nakaya;
  if (pA > 0.01) {
    const wP = Math.min(1, reg(-9, 4) + reg(8, 12) + reg(18, 29)), wC = reg(4, 8), wS = reg(12, 18), x = NX(-u);
    probe.knob.visible = true; probe.knob.position.copy(W.V(x, BY, 30)); probe.knob.scale.setScalar(0.36 * pA);
    plate.set({pos: W.V(x, 820, 0), size: 95, core: 0.85, arm: 0, br: 0, tip: 0, thick: 0.35, spin: t * 10, tiltX: 55, tiltY: 10, alpha: wP * pA});
    col.set({pos: W.V(x, 820, 0), size: 58, len: 1, tilt: 18, spin: t * 20, tiltX: 12, alpha: wC * pA});
    star.set({pos: W.V(x, 800, 0), size: 120, ...W.crystalAt(1), spin: t * 6, tiltX: 18, tiltY: 0, alpha: wS * pA});
  } else probe.knob.visible = false;
  three(stage, t, ['nakaya'], [-6, 8, [540, 900], 1], a);
  if (pA > 0.01) K.tagBox(stage, u < 0.5 ? '0도' : `영하 ${Math.round(u)}도`, NX(-u), 1170, {alpha: pA * a, color: PAL.peach});
  const lab = (T, s, t0, x = NX(T)) => K.tagBox(stage, s, x, 1170, {alpha: win(t, t0, pl.n17, 0.3) * a, color: PAL.lilac});
  lab(-2, '영하 2도', pl.n15Two); lab(-6, '영하 6도', pl.n15Six); lab(-15, '영하 15도', pl.n16Fif);
  K.tagBox(stage, '얇은 판', NX(-2) + 20, 640, {alpha: win(t, pl.n15Plate, pl.n17) * a});
  K.tagBox(stage, '기둥', NX(-6) + 10, 640, {alpha: win(t, pl.n15Col, pl.n17) * a});
  K.tagBox(stage, '별 모양', NX(-15), 600, {alpha: win(t, pl.n16Star, pl.n17) * a, color: PAL.pink});
  K.note(stage, '0℃ ← 온도 → 영하 20℃', 540, NOTE_Y, {alpha: win(t, pl.nSweep[0], pl.n17) * a});
  K.tagBox(stage, '수증기 적음', 300, 1100, {alpha: win(t, pl.n17Few, ctx.scene.end - 0.3) * a, color: PAL.sky});
  K.tagBox(stage, '수증기 많음', 770, 1100, {alpha: win(t, pl.n17Many, ctx.scene.end - 0.3) * a, color: PAL.pink});
  K.note(stage, '모양은 영하 15도 근처 기준', 540, NOTE_Y, {alpha: win(t, pl.n17Few + 0.3, ctx.scene.end - 0.3) * a});
}
function placeBar(m, a, b, w) { const d = b.clone().sub(a), len = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new a.constructor(0, -1, 0), d.normalize()); m.scale.set(w * 0.01, len, w * 0.01); }

// ---------------------------------------------------------------------------------------------------
// journey — 떨어지며 공기층마다 다른 모양으로 자람, 길이 조금씩 다르니 똑같은 눈송이는 거의 없다
// ---------------------------------------------------------------------------------------------------
// 공기층 자리와 떨어지는 길은 plan.mjs(같은 시계) — 층 가운데를 지나는 때가 소리 j_layer0~3 의 시각이다.
function journeyScene(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  K.headList(stage, t, [[ctx.scene.start, '떨어지는 길', '공기층마다 다르게'], [pl.j19, '저마다 다른 길', '똑같은 눈송이는 거의 없다']]);
  const {slabs, a: A, b: B} = W.journey;
  slabs.forEach((m, i) => { m.position.copy(W.V(540, LAYER_Y[i], -60)); m.scale.set(9.6, 1.3, 3.0); });
  const f1 = clamp((t - pl.jFall[0]) / (pl.jFall[1] - pl.jFall[0])), f2 = prog(t, pl.j19 - 0.2, ctx.scene.end - 0.6);
  const yA = lerp(J_Y0, J_Y1, f1);   // 일정한 빠르기로 떨어진다(층을 지나는 때 = plan.mjs jLayer = 소리 j_layer0~3)
  // A: 층마다 다른 것이 자란다 — 영하 2도쯤 층: 판이 넓어짐 → 영하 15도쯤: 가지가 뻗음 → 수증기 많은 층: 곁가지 → 수증기 적은 층: 가지 끝이 판으로
  const inL = i => smooth((yA - (LAYER_Y[i] - 70)) / 140);
  const stA = {core: 0.07 + 0.15 * inL(0), arm: inL(1), br: 0.9 * inL(2), tip: 1.6 * inL(3)};
  const show2 = f2 > 0.01;
  A.set({pos: W.V(lerp(540, 330, smooth(f2)), lerp(yA, 860, smooth(f2)), 40), size: show2 ? lerp(150, 190, smooth(f2)) : 150, ...stA, spin: t * 12, tiltX: 18, alpha: 1});
  const stB = {...W.crystalAt(1, {tip: 0.3, br: 1.3}), core: 0.26};
  B.set({pos: W.V(lerp(900, 760, smooth(f2)), lerp(700, 860, smooth(f2)), 40), size: lerp(60, 190, smooth(f2)), ...stB, spin: -t * 10, tiltX: 18, alpha: smooth(f2 * 2)});
  three(stage, t, ['journey'], [-10, 10, [540, 860], 1], a);
  ['영하 2도쯤', '영하 15도쯤', '수증기 많음', '수증기 적음'].forEach((s, i) => K.note(stage, s, 130, LAYER_Y[i] + 8, {alpha: win(t, pl.jLayer[i] - 0.5, pl.j19 + 0.2) * a, align: 'center', size: 26, color: PAL.ink}));
  K.tagBox(stage, '그때마다 다른 모양', 760, 1180, {alpha: win(t, pl.j18Each, pl.j19 + 0.2) * a, color: PAL.lilac});
  K.tagBox(stage, '눈송이 1', 330, 1120, {alpha: win(t, pl.j19Path + 0.3, ctx.scene.end - 0.3) * a});
  K.tagBox(stage, '눈송이 2', 760, 1120, {alpha: win(t, pl.j19Path + 0.3, ctx.scene.end - 0.3) * a});
  K.tagBox(stage, '서로 다름', 540, 600, {alpha: win(t, pl.j19Same, ctx.scene.end - 0.3) * a, color: PAL.pink});
}

// ---------------------------------------------------------------------------------------------------
// myth — 얼어붙은 빗방울은 무늬 없는 얼음 알갱이, 결정 여러 개가 엉기면 큰 눈송이
// ---------------------------------------------------------------------------------------------------
function myth(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35) * (1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
  K.headList(stage, t, [[ctx.scene.start, '흔한 오해', '얼어붙은 빗방울?'], [pl.m21, '큰 눈송이', '결정 여러 개가 엉긴 것']]);
  const {drop, pellet, pm, flock} = W.myth;
  const fall = prog(t, pl.m20But - 0.2, pl.m20Whole + 0.2), fz = prog(t, pl.m20Whole - 0.1, pl.m20Whole + 0.4), s21 = smooth((t - (pl.m21 - 0.3)) / 0.5);
  const dy = lerp(560, 900, fall);
  drop.set({pos: W.V(330, dy, 0), r: 70, frozen: 0, alpha: (1 - fz) * (1 - s21), t});
  pellet.visible = fz > 0.01 && s21 < 0.99; pellet.position.copy(W.V(330, dy, 0)); pellet.scale.setScalar(0.66 * (0.9 + 0.1 * fz)); pm.opacity = fz * (1 - s21); pm.transparent = true;
  // 오른쪽: 비교용 눈 결정 하나 → s21 에서 결정 여섯이 모여 큰 눈송이
  const gather = prog(t, pl.m21Stick - 0.6, pl.m21Stick + 0.45);   // 소리 m_stick(엉겨, 0.1초 간격 5번) 동안 닿아 엉긴다
  flock.forEach((f, i) => {
    const ang = i / 6 * Math.PI * 2, sx = 540 + Math.cos(ang) * 300, sy = 860 + Math.sin(ang) * 260, ox = 540 + Math.cos(ang * 1.7 + 0.5) * 60 * (i % 3), oy = 860 + Math.sin(ang * 1.3) * 55 * ((i + 1) % 3);
    const lone = i === 0 && s21 < 0.5;
    f.set({pos: lone ? W.V(760, 820, 0) : W.V(lerp(sx, ox, gather), lerp(sy, oy, gather), (i - 2.5) * 12), size: lone ? 180 : 110, ...W.crystalAt(1, {br: 0.9 + 0.2 * (i % 2)}),
      spin: t * (6 + i) + i * 20, tiltX: 20 + i * 17 * gather, tiltY: i * 23 * gather, alpha: lone ? 1 - smooth((t - (pl.m21 - 0.6)) / 0.4) : s21});
  });
  three(stage, t, ['myth'], [-6, 8, [540, 880], 1], a);
  K.tagBox(stage, '빗방울', 330, 1100, {alpha: win(t, pl.m20But, pl.m20Whole) * a, color: PAL.sky});
  K.tagBox(stage, '무늬 없는 얼음 알갱이', 330, 1100, {alpha: win(t, pl.m20Plain - 0.1, pl.m21 - 0.2) * a, color: PAL.ice});
  K.tagBox(stage, '눈 결정', 760, 1100, {alpha: win(t, pl.m20, pl.m21 - 0.3) * a, color: PAL.lilac});
  K.tagBox(stage, '결정 여러 개', 540, 470, {alpha: win(t, pl.m21Many, ctx.scene.end - 0.3) * a});
  K.tagBox(stage, '엉겨 붙은 큰 눈송이', 540, 1180, {alpha: win(t, pl.m21Big, ctx.scene.end - 0.3) * a, color: PAL.pink});
}

// ---------------------------------------------------------------------------------------------------
// close — 결론 두 줄 + 끝 줄, 다 자란 눈송이가 천천히 돈다
// ---------------------------------------------------------------------------------------------------
function close(stage, t, _p, ctx) {
  const pl = P(ctx), c = stage.ctx, a = fadeA(t, ctx.scene.start, 0.35);
  const g = 0.55 + 0.45 * prog(t, pl.z22Vert - 0.3, pl.z22Vert + 1.6);
  const st = heroDraw(stage, t, {g, y: 880, size: 245, spin: t * 4, alpha: a, cam: [-8, 6, [540, 880], 1]});
  const ce = at(540, 880);
  vertsOf(st).forEach((v, k) => inArrow(c, v, ce, PAL.vapor, win(t, pl.z22Vert + k * 0.06, pl.z22Vert + 1.8) * a, 60));
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
  bottomNote(stage, '실제보다 빠르게 · 색은 그림용', a);
}

export const scenes = {hook, origin, essence, seed, grow, branch, nakaya: nakayaScene, journey: journeyScene, myth, close};
