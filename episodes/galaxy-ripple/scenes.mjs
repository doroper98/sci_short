// 100 우리은하 원반의 출렁임 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 2026-12-14 3D 판(사용자: "헉시 우리은하편 같은 애들도 threejs로 만들었어? threejs여야해"): 은하·별 무리·위상 그림의 면·위성·
// 왜소은하·가스 구름·암흑물질 덩어리는 world3d.mjs(three.js)로 짓는다. 2D 는 바탕·글·자막·계기(자, 화살표, 시간 막대, 힘 그래프)·이름표만.
// 대본·낱말 시각·소리는 2D 판과 같다(plan.mjs·sound.json 그대로).
// 영상미 문법: 움직이는 것은 별. 원반 옆모습에서 별이 위아래로 오르내리고, 같은 별이 '높이-위아래 속도' 그림에서 고리를 돈다.
// 떠밀린 무더기가 안쪽 별의 앞지름으로 나선으로 감기는 것을 한 모형(model.mjs)으로 보여 준다 — 별의 점은 모두 같은 식에서 온다.
// 빛나는 것(glowMat → HDR 빛 지도)은 은하 중심의 빛과 나선의 밝은 심(별빛)뿐. 위성·가스 구름·암흑물질 덩어리는 무광.
// 색: 난색 = 떠밀린 별·태양·주제어·떠밂, 한색 = 떠밀리지 않은 별·가운데 면·가이아. 궁수자리 왜소은하는 따로 주황빛 갈색.
// 모형 메모: 은하 그림·궤도·별 수(2,600개)는 그림용. 실제 위아래 주기는 수천만 년, 장면마다 시간은 실제보다 아주 빠르게 돌린다(화면 쪽지).
// 위치·높이는 과장한다(태양 70광년은 원반 지름 약 10만 광년에 비해 아주 작다 — 화면 쪽지 '높이 과장').
// 카메라: 장면마다 조금 돌린 시점에서 아주 느리게 흔들린다(sway). 2D 글의 자리가 3D 물체에 붙어야 하면 W.project 로 받는다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, IN_A, OUT_A, SGR} from './plan.mjs';
import {makeStars, calm, kicked, heightOf, force, omega, DV} from './model.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, ring, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const captionLayout = {hook: {plate: 'round'}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const STARS = makeStars(2600);
const fmtMyr = m => m < 95 ? `${Math.max(1, Math.round(m / 10))}천만 년` : `${(Math.round(m / 50) * 50 / 100).toFixed(1).replace(/\.0$/, '')}억 년`;
const NOTE_Y = 1226;
// 높이-위아래 속도 그림의 무대 하나(essence·smooth·kick·snail·fade·close 가 같은 자리·같은 자). 나선의 바깥(A ≈ 1.4)이 y 564~1236 안에 든다.
const PS = {cx: 540, cy: 900, S: 240};
/** 아주 느린 카메라 흔들림: base ± amp, 주기 per 초. */
const sway = (t, base, amp = 3, per = 16, ph = 0) => base + amp * Math.sin(t / per * 6.2832 + ph);
const PLANE_RECT = [0, 500, 1080, 800];

// ---------------------------------------------------------------------------------------------------
// 높이-위아래 속도 그림(위상 그림). 가로 = 높이(오른쪽이 위), 세로 = 위아래 속도(위쪽이 위로 가는 속도)
// 면·축·별 점은 3D(world3d). 축 이름만 2D(별 점 위에, 3D 축 끝 자리에).
// ---------------------------------------------------------------------------------------------------
function axisLabels(stage, ax, a = 1) {
  if (a <= 0.01 || !ax) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    // 별 점이 빽빽한 곳에 걸려도 읽히도록 어두운 받침을 깐다(무광).
    const lab = (s, x, y, align) => {
      const w = stage.measure(s, {size: 28, weight: 700}), x0 = align === 'right' ? x - w : x;
      rect(c, x0 - 8, y - 26, w + 16, 38, 8, rgba('#0E0E10', 0.72));
      K.uText(stage, s, x, y, {size: 28, weight: 700, color: PAL.muted, align, ...K.so});
    };
    lab('높이', ax.right[0] - 4, ax.right[1] + 42, 'right');
    lab('위아래 속도', ax.top[0] + 18, ax.top[1] + 14, 'left');
  });
}
/** 위상 그림 한 장(3D): 카메라 → 면·축 → 별 점 → 그리기. 돌려주는 값: 축 끝 px(이름표 자리). */
function phase3d(stage, o, s) {
  W.aim(s.yaw ?? -10, s.pitch ?? 8, [o.cx, o.cy]); W.reset();
  const ax = W.setPlane(o, {axesA: s.axesA ?? 0.6, panel: s.panel ?? true});
  if (s.pts) W.plotStars(o, s.pts, s.col, s.a ?? 0.85, s.r ?? 2.6, s.glow ?? 0, s.keep);
  s.extra?.();
  W.show('plane', 'stars', 'glow', ...(s.groups || []));
  W.draw(stage, {alpha: s.alpha ?? 1, rect: s.rect ?? PLANE_RECT, gain: 0.5});
  return ax;
}
const kickedPts = (tau, blur = 0) => STARS.map(s => kicked(s, tau, blur));
const calmPts = tau => STARS.map(s => calm(s, tau));
/** 떠밀린 순간(tauK)의 고른 분포에서 출발한 별의 자리(kick 장면 전용). */
function fromCalm(s, tauK, dv, tau) {
  const [z, v] = calm(s, tauK), v1 = v + dv, A = Math.hypot(z, v1), th = Math.atan2(-v1, z) + omega(A) * tau;
  return [A * Math.cos(th), -A * Math.sin(th)];
}
function timeMeter(stage, m, x, y, a = 1, label = '흔들린 뒤') {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    K.uText(stage, label, x, y, {size: 28, weight: 500, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, fmtMyr(m), x, y + 52, {role: 'display', size: 50, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// 은하(3D) — 위에서 비스듬히 본 모습(나선팔 + 막대 + 밝은 중심), 옆모습(얇은 원반 + 불룩한 중심 + 가운데 면)
// ---------------------------------------------------------------------------------------------------
/** 위에서 본 은하: 카메라는 38° 내려다봄(2D 판의 납작함 0.62 와 같은 겉모습). */
function faceCam(t, cx, cy) { W.aim(sway(t, -6, 5, 22), sway(t, 38, 2, 17, 1), [cx, cy]); }
function galaxyFace3d(stage, cx, cy, R, rot, alpha, extra) {
  W.reset();
  const G = W.galaxy({cx, cy, R, rot, a: 1});
  W.setCore(W.V(cx, cy, 0), R * 0.2, R * 0.14, 0.9);
  extra?.(G);
  W.show('stars', 'core', 'balls', 'rings');
  W.draw(stage, {alpha, rect: [0, Math.round(cy - R * 0.85), 1080, Math.round(R * 1.7)], gain: 0.7});
  return G;
}
/** 옆모습 은하: 거의 옆에서(pitch 5°) 본다. ripple(x) = 원반의 물결(R 단위). */
function edgeCam(t, cx, cy, yaw = -8) { W.aim(sway(t, yaw, 3, 20), sway(t, 5, 1.2, 15, 2), [cx, cy]); }
function galaxyEdge3d({cx, cy, R, a, rot, ripple, mid = 0}) {
  const G = W.galaxy({cx, cy, R, rot, a, ripple, r: 1.9});
  W.setCore(W.V(cx, cy, 0), R * 0.26, R * 0.14, 0.95 * Math.min(1, a / 0.55));
  if (mid > 0) W.setMid(W.V(cx, cy, 0), R * 1.02, mid);
  return G;
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초에 이미 감긴 나선(달팽이 껍질)이 3D 면 위에서 돌고, 카메라가 돌아 들어간다. 포스터 글이 위, s01 끝에 머리글로 접힌다.
// ---------------------------------------------------------------------------------------------------
// 훅 전용 별 무리(같은 모형, 별을 더 많이·무리를 더 넓게): 첫 2초 동안 화면이 크게 바뀌어야 한다(첫 순간 점검).
const HP = {cx: 540, cy: 930, S: 360};   // 12-15: 400·yaw -22 이면 첫 프레임 나선 바깥이 왼쪽 끝에서 잘렸다
const HOOK_STARS = makeStars(8000, {seed: 2, sigma: 0.38, dv: 0.8});
export const hookTau = t => 150 + 135 * Math.min(t, 2) + 12 * Math.max(0, t - 2);   // 첫 2초는 빨리 감고(결과 먼저), 그 뒤는 천천히
function hook(stage, t, p, ctx) {
  const pl = P(ctx), tau = hookTau(t), pts = HOOK_STARS.map(s => kicked(s, tau));
  const lo = 1236, q = smooth(t / 5.4);
  phase3d(stage, HP, {yaw: lerp(-14, -9, q), pitch: lerp(15, 8, q), axesA: 0, panel: true, pts, col: PAL.warm, a: 0.85, r: 6.4, glow: 1,
    keep: (x, y) => (y <= lo ? 1 : 0), rect: [0, 180, 1080, 1560]});      // 자막 자리 아래는 옅게
  K.notePlate(stage, '모형 · 별의 움직임은 실제보다 아주 빠르게', 540, 1212, {alpha: fadeA(t, 0.6)});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// where — 위에서 본 우리은하(3D): 중심 → 태양까지 자 '약 2만 7천 광년' → 태양 둘레에 고리
function where(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.w2 - 0.2, '출렁임이 확인된 곳', '은하 중심이 아니라 태양 근처']]);
  const ac = fadeA(t, pl.w2Center), ad = prog(t, pl.w2Dist, pl.w2Dist + 0.8), as = fadeA(t, pl.w2Sun);
  faceCam(t, 540, 870);
  const G = galaxyFace3d(stage, 540, 870, 470, 0.1 - (t - pl.w2) * 0.008, fadeA(t, pl.w2 - 0.2, 0.5), G => { if (as > 0.01) W.ball(G.sun, 9, PAL.warm, as, {emissive: PAL.warm, ei: 0.5}); });
  const c0 = W.project(W.V(540, 870, 0)), sun = W.project(G.sun);
  K.tagBox(stage, '은하 중심', c0[0] + 110, c0[1] + 96, {size: 28, alpha: ac});
  if (ad > 0.01) {
    const [sx, sy] = sun, ex = lerp(c0[0], sx, ad), ey = lerp(c0[1], sy, ad);
    line(stage.ctx, [c0, [ex, ey]], PAL.warmHi, 4, {dash: [14, 10]});
    K.uText(stage, '약 2만 7천 광년', (c0[0] + sx) / 2, Math.min(c0[1], sy) - 70, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: smooth((ad - 0.5) / 0.5), ...K.so});
  }
  if (as > 0.01) { K.tracer(stage.ctx, sun[0], sun[1], 44, as); K.tagBox(stage, '태양 · 출렁임이 보인 곳', sun[0] + 60, sun[1] + 96, {size: 28, alpha: as, color: PAL.warm}); }
  K.note(stage, '은하 모양은 그림 — 원반 지름은 약 10만 광년', 540, NOTE_Y, {alpha: ac});
}

// gaia — 위성(3D)이 별을 재고(점 하나하나에 표시), s04 에 '약 6백만 개'
const FIELD = Array.from({length: 150}, (_, i) => [140 + rnd(i * 3 + 1) * 820, 540 + rnd(i * 5 + 2) * 400, rnd(i * 7 + 3)]);
const FIELD_Z = -120;
function gaia(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.g3 - 0.2, '가이아 위성 · 2013년 발사', '별 하나하나의 자리와 움직임을 재다'], [pl.g4 - 0.2, '안토하 연구진 · 2018년', '태양 근처 별 약 6백만 개를 살피다']]);
  // 위성: s03 '쏘아 올린'에 아래에서 올라와 자리에 선다(발사). 이름표는 '가이아'에.
  const up = smooth((t - pl.g3Up + 0.2) / 1.1), as = fadeA(t, pl.g3Up - 0.3, 0.3), af = fadeA(t, pl.g3 - 0.2);
  const sx = 540, sy = lerp(1480, 1070, up) - 8 * Math.sin((t - pl.g3) * 1.2) * up;
  const scan = clamp((t - pl.g3Stars) / (pl.g4Count - pl.g3Stars));
  W.aim(sway(t, -7, 4, 20), sway(t, 13, 2, 16, 1), [540, 800]); W.reset();
  // 재는 별: 위성 뒤 깊이의 별 점(3D). 잰 별은 한색으로 바뀐다.
  FIELD.forEach(([x, y, b], i) => { const m = scan > i / FIELD.length; W.stars.addPx(x, y, FIELD_Z, 2.5 + b * 2, W.ink(m ? PAL.coolHi : PAL.starDim, af * (0.5 + 0.5 * b))); });
  const lens = W.setGaia(sx, sy + 41, 0.9, (t - pl.g3) * 0.35);
  W.show('stars'); W.draw(stage, {rect: [0, 440, 1080, 620], gain: 0});
  if (as > 0.01) { W.show('gaia'); W.draw(stage, {alpha: as, rect: [0, 820, 1080, 860], gain: 0}); }
  const FP = FIELD.map(([x, y]) => W.projPx(x, y, FIELD_Z));
  FIELD.forEach((_, i) => {
    if (!(scan > i / FIELD.length)) return;
    const [x, y] = FP[i];
    withAlpha(c, af * 0.9, () => { ring(c, x, y, 9, PAL.cool, 2); arrow(c, [x, y], [x + (rnd(i) - 0.5) * 36, y + (rnd(i + 9) - 0.5) * 36], rgba(PAL.cool, 0.8), 2, {head: 8}); });
  });
  if (scan > 0 && scan < 1) withAlpha(c, as * 0.35, () => { const i = Math.floor(scan * FIELD.length) % FIELD.length, [fx, fy] = FP[i]; poly(c, [[lens[0], lens[1]], [fx - 12, fy], [fx + 12, fy]], rgba(PAL.cool, 0.4)); });
  K.tagBox(stage, '가이아', sx + 200, sy - 20, {size: 30, alpha: fadeA(t, pl.g3Sat) * up, color: PAL.cool});
  const n = 6e6 * smooth((t - pl.g4Count + 0.3) / 1.2);
  if (t > pl.g4Count - 0.3) K.bigNumber(stage, `약 ${n >= 5.995e6 ? '6백만' : Math.round(n / 1e4) + '만'} 개`, 540, 1210, {size: 64, alpha: fadeA(t, pl.g4Count - 0.3)});
  K.note(stage, '2025년 관측을 마치고 지금은 자료를 정리 중', 540, 500, {alpha: fadeA(t, pl.g3Stars) * (1 - fadeA(t, pl.g4 - 0.3))});
}

// bob — 원반 옆모습(3D). 별들이 원반을 따라 돌며 위아래로 오르내린다 → 당기는 화살표 → 태양 +70광년
const BOB = {y: 860, H: 230, Z: 40};
const BOBS = Array.from({length: 16}, (_, i) => ({A: 0.25 + 0.75 * rnd(i * 3 + 7), th: rnd(i * 5 + 11) * 6.2832, x: 0.06 + i / 16 * 0.9 + rnd(i) * 0.03}));
function bob(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, tau = (t - pl.b5) * 22;
  K.headList(stage, t, [[pl.b5 - 0.2, '원반 옆모습', '별은 원반 위아래로도 오르내린다'], [pl.b6 - 0.2, '까닭', '원반의 중력이 가운데 면으로 당긴다'], [pl.b7 - 0.2, '태양도', '가운데 면보다 약 70광년 위']]);
  const au = fadeA(t, pl.b5Up), ap = fadeA(t, pl.b6Pull - 0.4), sunA = fadeA(t, pl.b7Sun);
  edgeCam(t, 540, BOB.y, -9); W.reset();
  galaxyEdge3d({cx: 540, cy: BOB.y, R: 520, a: 0.55, rot: 0.4 - (t - pl.b5) * 0.01, mid: 1});
  const al = 1 - sunA * 0.55, pos = [];
  BOBS.forEach(s => {
    const x = 40 + (((s.x + (t - pl.b5) * 0.012) % 1)) * 1000, z = heightOf(s.A, s.th, tau) * BOB.H * lerp(0.15, 1, au), y = BOB.y - z;
    W.ball(W.V(x, y, BOB.Z), 9, PAL.coolHi, al, {emissive: PAL.cool, ei: 0.35}); pos.push([x, y, z]);
  });
  const SUN = [700, BOB.y - 150];
  if (sunA > 0.01) W.ball(W.V(SUN[0], SUN[1], BOB.Z), 15, PAL.warm, sunA, {emissive: PAL.warm, ei: 0.55});
  W.show('stars', 'core', 'mid', 'balls'); W.draw(stage, {rect: [0, 560, 1080, 620], gain: 0.7});
  pos.forEach(([x, y, z], i) => {
    const [px, py] = W.projPx(x, y, BOB.Z);
    withAlpha(c, al, () => ring(c, px, py, 14, rgba(PAL.cool, 0.5), 2));
    if (ap > 0.01 && Math.abs(z) > 30 && i % 2 === 0) withAlpha(c, ap * al, () => arrow(c, [px, py + Math.sign(z) * 16], [px, py + Math.sign(z) * 16 + Math.sign(z) * 60 * Math.abs(force(z / BOB.H)) / 0.45], PAL.coolHi, 4, {head: 16}));
  });
  const midL = W.projPx(125, BOB.y, 0);
  K.tagBox(stage, '가운데 면', 125, midL[1] + 44, {size: 26, color: PAL.cool, ink: PAL.coolHi});
  if (sunA > 0.01) withAlpha(c, sunA, () => {
    const [x, y] = W.projPx(SUN[0], SUN[1], BOB.Z), [, y0] = W.projPx(SUN[0] + 50, BOB.y, BOB.Z);
    ring(c, x, y, 24, PAL.warmHi, 3);
    line(c, [[x + 50, y0], [x + 50, y]], PAL.warmHi, 3); line(c, [[x + 40, y0], [x + 60, y0]], PAL.warmHi, 3); line(c, [[x + 40, y], [x + 60, y]], PAL.warmHi, 3);
    K.uText(stage, '태양', x - 36, y - 8, {size: 32, weight: 700, color: PAL.warmHi, align: 'right', ...K.so});
    K.uText(stage, '약 70광년', x + 74, (y0 + y) / 2 + 10, {size: 32, weight: 700, color: PAL.warmHi, ...K.so});
  });
  K.note(stage, sunA > 0.5 ? '높이는 크게 과장 — 원반 지름은 약 10만 광년' : '높이는 과장 · 시간은 실제보다 아주 빠르게', 540, NOTE_Y, {alpha: au});
}

// essence — 본질 한 줄: 위상 그림(3D 면)에서 떠밂 → 나선 감김(뒤에서 자세히)
const EP = PS;
function essence(stage, t, p, ctx) {
  const pl = P(ctx);
  K.head(stage, '출렁임이 남는 까닭', '떠밀린 별들이 흔들림을 나선으로 감아 둔다', fadeA(t, pl.e8 - 0.2), fadeA(t, pl.e8 - 0.2));
  const k = prog(t, pl.e8Kick, pl.e8Kick + 0.5), tau = k < 1 ? 0 : lerp(0, 480, prog(t, pl.e8Speed, pl.e8Spiral + 1.2));
  const pts = k < 1 ? STARS.map(s => { const a = calm(s, 0), b = kicked(s, 0); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }) : kickedPts(tau);
  const ax = phase3d(stage, EP, {yaw: sway(t, -11, 4, 18), pitch: sway(t, 8, 2, 13), pts, col: W.mixHex(PAL.cool, PAL.warm, k), glow: smooth((tau - 200) / 200)});
  axisLabels(stage, ax, 0.6);   // 이름은 별 점 위에
  K.tagBox(stage, '안쪽 별은 빠르게', 190, 1110, {size: 28, alpha: fadeA(t, pl.e8Speed), color: PAL.cool});
  K.tagBox(stage, '바깥 별은 느리게', 890, 1110, {size: 28, alpha: fadeA(t, pl.e8Speed + 0.4), color: PAL.warm});
  K.notePlate(stage, '모형 그림 · 다음 장면부터 차례로', 540, NOTE_Y, {alpha: fadeA(t, pl.e8)});
}

// phase — 위 띠: 원반 단면(3D 얇은 판)에 별 두 개(안쪽·바깥). 아래: 같은 두 별이 위상 그림(3D 면)에서 고리를 돈다 + 바퀴 수.
// s11: 힘 그래프(2D 계기)
const STRIP = {y: 600, H: 60};
const PP = {cx: 540, cy: 960, S: 200};
const IN = {A: IN_A, th: 0}, OUT = {A: OUT_A, th: 0};
function phase(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, tau = pl.tauP(t);
  K.headList(stage, t, [[pl.p9 - 0.2, '별 하나를 그림에 옮기면', '높이와 위아래 속도'], [pl.p10 - 0.2, '한 바퀴 시간', '멀리 나가는 별일수록 오래 걸린다'], [pl.p11 - 0.2, '왜 오래 걸릴까', '멀어져도 당기는 힘이 덜 늘어난다']]);
  const sa = fadeA(t, pl.p9 - 0.2), twoA = fadeA(t, pl.p10In);
  const stars = [[IN, PAL.coolHi, 380, twoA], [OUT, PAL.warmHi, 700, 1]];
  const f = prog(t, pl.p11Force - 0.2, pl.p11Force + 0.5);
  const pa = fadeA(t, pl.p9X) * (1 - f);
  W.aim(sway(t, -9, 4, 18), sway(t, 9, 2, 14), [540, 820]); W.reset();
  // 위 띠: 원반 단면(얇은 반투명 판) + 두 별
  W.slab(W.V(540, STRIP.y, 0), 840, 3, 150, PAL.cool, 0.32 * sa, true);
  for (const [s, col, x, a] of stars) W.ball(W.V(x, STRIP.y - heightOf(s.A, s.th, tau) * STRIP.H, 0), 11, col, sa * a, {emissive: col, ei: 0.4});
  // 위상 그림: 면 + 축 + 고리 + 출발점 + 별
  let ax = null;
  if (pa > 0.01) {
    ax = W.setPlane(PP, {axesA: pa, panel: pa > 0.05});
    for (const [s, col, , a] of stars) {
      const ra = fadeA(t, pl.p9Ring) * a * pa;
      W.ringAt(W.V(PP.cx, PP.cy, 0), s.A * PP.S, 3, col, 0.55 * ra);
      W.slab(W.V(PP.cx + s.A * PP.S, PP.cy, 1), 4, 28, 4, col, ra, true);   // 출발점(바퀴를 세는 자리)
      const th = s.th + omega(s.A) * tau;
      W.ball(W.V(PP.cx + s.A * Math.cos(th) * PP.S, PP.cy + s.A * Math.sin(th) * PP.S, 0), 12, col, a * fadeA(t, pl.p9Y) * pa, {emissive: col, ei: 0.4});
    }
  }
  W.show('balls', 'rings', 'slabs', ...(pa > 0.01 ? ['plane'] : [])); W.draw(stage, {rect: [0, 480, 1080, 780], gain: 0});
  withAlpha(c, sa, () => K.uText(stage, '원반 옆모습', 120, STRIP.y - STRIP.H - 26, {size: 26, weight: 700, color: PAL.muted, ...K.so}));
  if (pa > 0.01) {
    axisLabels(stage, ax, pa);
    const lA = fadeA(t, pl.p10In) * pa;
    const lapI = pl.lapsFrom(IN.A, t), lapO = pl.lapsFrom(OUT.A, t);   // 출발점(오른쪽 끝)을 지난 횟수 — 째깍 소리와 같은 시각
    K.uText(stage, `안쪽 별 ${lapI}바퀴`, 200, 1200, {size: 34, weight: 700, color: PAL.coolHi, align: 'center', alpha: lA, ...K.so});
    K.uText(stage, `바깥 별 ${lapO}바퀴`, 880, 1200, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: lA, ...K.so});
  }
  if (f > 0.01) withAlpha(c, f, () => {
    const x0 = 170, x1 = 930, y0 = 1180, y1 = 800;
    arrow(c, [x0, y0], [x1 + 20, y0], PAL.grey, 3); arrow(c, [x0, y0], [x0, y1 - 40], PAL.grey, 3);
    K.uText(stage, '원반 가운데 면에서 떨어진 거리', x1, y0 + 40, {size: 26, weight: 700, color: PAL.muted, align: 'right', ...K.so});
    K.uText(stage, '끌어당기는 힘', x0 + 16, y1 - 30, {size: 26, weight: 700, color: PAL.muted, ...K.so});
    const g = prog(t, pl.p11Dist - 0.2, pl.p11Dist + 0.6);
    const lin = [], real = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40; lin.push([lerp(x0, x1, u), y0 - u * (y0 - y1) * 1.05]); real.push([lerp(x0, x1, u), y0 - force(u * 1.5) / 0.45 * (y0 - y1) * 0.62]); }
    withAlpha(c, g, () => { line(c, lin, PAL.grey, 3, {dash: [12, 10]}); K.uText(stage, '거리만큼 세진다면', x1 - 210, y1 + 10, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...K.so}); });
    line(c, real, PAL.coolHi, 5);
    K.uText(stage, '원반의 당김', x1 - 80, y0 - (y0 - y1) * 0.62 + 40, {size: 28, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
  });
  K.note(stage, f > 0.5 ? '설명용 그림 — 힘의 모양만 나타냄' : '설명용 그림 — 높이·속도는 정규화 · 시간은 아주 빠르게', 540, 470, {alpha: fadeA(t, pl.p9X)});
}

// smooth — 흔들린 적 없는 원반: 고르게 퍼진 별(한색), 천천히 돈다
const SP = PS;
function smoothScene(stage, t, p, ctx) {
  const pl = P(ctx), a = fadeA(t, pl.m12 - 0.3);
  K.head(stage, '흔들린 적이 없다면', '무늬 없이 매끈하게 퍼진다', fadeA(t, pl.m12 - 0.2), fadeA(t, pl.m12 - 0.2));
  const ax = phase3d(stage, SP, {yaw: sway(t, -11, 4, 18), pitch: sway(t, 8, 2, 13), pts: calmPts((t - pl.m12) * 20), col: PAL.cool, alpha: a});
  axisLabels(stage, ax, 0.6 * a);   // 이름은 별 점 위에
  K.notePlate(stage, '별 2,600개 모형 · 점 하나가 별 하나', 540, NOTE_Y, {alpha: fadeA(t, pl.m12)});
}

// kick — 떠밂(난색 화살표) → 한쪽으로 치우친 무더기 → 안쪽이 앞질러 나선으로. 시간 계기
function kick(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.k13 - 0.2, '한꺼번에 떠밀리면', '한쪽으로 치우친 무더기가 된다'], [pl.k14 - 0.2, '안쪽 별이 바깥 별을 앞지른다', '무더기가 나선으로 감긴다']]);
  const tauK = (pl.k13Push - pl.m12) * 20, k = prog(t, pl.k13Push, pl.k13Push + 0.6);
  const tau = lerp(0, 460, prog(t, pl.k14Pass, pl.k14End + 0.4));
  let pts;
  if (k < 1) pts = STARS.map(s => { const a = calm(s, Math.min((t - pl.m12) * 20, tauK)); return [a[0], a[1] + DV * k]; });
  else pts = STARS.map(s => fromCalm(s, tauK, DV, tau));
  const ax = phase3d(stage, SP, {yaw: sway(t, -11, 4, 18), pitch: sway(t, 8, 2, 13), axesA: 1, pts, col: W.mixHex(PAL.cool, PAL.warm, k), a: 0.88, glow: smooth((tau - 250) / 200)});
  axisLabels(stage, ax, 1);   // 이름은 별 점 위에
  const ka = fadeA(t, pl.k13Push - 0.3) * (1 - fadeA(t, pl.k13Clump + 0.6));
  withAlpha(c, ka, () => { arrow(c, [140, 1060], [140, 760], PAL.warm, 12, {head: 40}); K.uText(stage, '떠밂', 140, 1110, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', ...K.so}); });
  K.tagBox(stage, '한쪽으로 치우친 무더기', 250, 540, {size: 28, alpha: fadeA(t, pl.k13Clump) * (1 - fadeA(t, pl.k14Pass)), color: PAL.warm});
  if (t > pl.k14Pass - 0.3) {
    timeMeter(stage, tau, 880, 470, fadeA(t, pl.k14Pass - 0.3));
    const tr = fadeA(t, pl.k14Pass) * (1 - fadeA(t, pl.k14Wind + 0.6));
    const si = STARS.find(s => s.A1 < 0.4), so = STARS.find(s => s.A1 > 0.85);
    for (const s of [si, so]) { const [x, y] = fromCalm(s, tauK, DV, tau), [px, py] = W.projPx(SP.cx + x * SP.S, SP.cy - y * SP.S, 0); K.tracer(c, px, py, 20, tr); }
  }
  K.notePlate(stage, '모형 · 시간은 실제보다 아주 빠르게', 540, NOTE_Y, {alpha: fadeA(t, pl.k13)});
}

// snail — 모형의 달팽이 껍질 → 거꾸로 감아 되돌림 → 시간 막대 '약 3억 ~ 9억 년 전'
const BAR = {x0: 200, x1: 880, y: 508};
const bx = m => lerp(BAR.x0, BAR.x1, m / 1000);
function snail(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.n15 - 0.2, '가이아 자료에서 실제로', '달팽이 껍질처럼 감긴 나선'], [pl.n16 - 0.2, '거꾸로 계산하면', '감긴 정도 = 흔들린 뒤 지난 시간'], [pl.n16Age - 0.2, '거꾸로 계산하면', '약 3억~9억 년 전에 흔들렸다']]);
  const back = prog(t, pl.n16Back, pl.n16Back + 1.4), fwd = prog(t, pl.n16Back + 1.6, pl.n16Age + 0.4);
  const tau = (460 + (t - pl.n15) * 6) * (1 - back) + 460 * fwd * back;
  // 카메라: 나선을 보여 줄 때 조금 더 비스듬히(달팽이 껍질이 면 위에 놓인 것이 보이게)
  const ax = phase3d(stage, PS, {yaw: sway(t, -14, 5, 20), pitch: sway(t, 10, 3, 15), pts: kickedPts(tau), col: PAL.warm, a: 0.88, glow: smooth((tau - 250) / 200)});
  axisLabels(stage, ax, 0.6);   // 이름은 별 점 위에
  K.tagBox(stage, '달팽이 껍질 모양', 540, 508, {size: 30, alpha: fadeA(t, pl.n15Snail) * (1 - fadeA(t, pl.n16Back)), color: PAL.warm});
  if (back > 0.01 && fwd < 1) K.uText(stage, '거꾸로 감아 되돌리면', 540, 508, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeA(t, pl.n16Back) * (1 - fadeA(t, pl.n16Age - 0.5)), ...K.so});
  const ba = fadeA(t, pl.n16Age - 0.1);
  if (ba > 0.01) withAlpha(c, ba, () => {
    line(c, [[BAR.x0, BAR.y], [BAR.x1, BAR.y]], PAL.grey, 4);
    rect(c, bx(300), BAR.y - 14, bx(900) - bx(300), 28, 8, rgba(PAL.warm, 0.85));
    K.uText(stage, '지금', BAR.x0, BAR.y + 40, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, '10억 년 전', BAR.x1, BAR.y + 40, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, '약 3억 ~ 9억 년 전', (bx(300) + bx(900)) / 2, BAR.y - 38, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
  K.notePlate(stage, '가이아 자료의 나선을 본뜬 모형 그림 · 실제 나선은 훨씬 옅다', 540, NOTE_Y, {alpha: fadeA(t, pl.n15)});
}

// suspect — 옆모습 원반(3D) + 원반을 비스듬히 뚫고 도는 궁수자리 왜소은하(별 무리 + 꼬리처럼 늘어난 별 줄기).
// 원반 면을 지날 때 그 자리 원반 위에 물결 고리가 퍼진다.
const SG = {cx: 540, cy: 900, rx: 170, ry: 330, rz: 240};
const sgrPx = ph => [SG.cx + SG.rx * Math.sin(ph), SG.cy - SG.ry * Math.cos(ph), -SG.rz * Math.sin(ph)];
const SGR_BODY = Array.from({length: 90}, (_, i) => [(rnd(i * 3 + 41) + rnd(i * 7 + 43) - 1) * 46, (rnd(i * 5 + 47) + rnd(i * 11 + 53) - 1) * 30, (rnd(i * 13 + 59) - 0.5) * 40, rnd(i * 17 + 61)]);
function sgr3d(t, t0, a) {
  const ph = SGR.ph0 + (t - t0) * SGR.w, [x, y, z] = sgrPx(ph);
  W.ball(W.V(x, y, z), 20, PAL.sgr, a, {sy: 0.7, rough: 0.9, emissive: PAL.sgr, ei: 0.25});
  for (const [dx, dy, dz, b] of SGR_BODY) W.stars.addPx(x + dx, y + dy, z + dz, 1.8 + b, W.ink(PAL.sgr, a * (0.5 + 0.4 * b)));
  for (let i = 1; i < 26; i++) { const [sx, sy, sz] = sgrPx(ph - i * 0.06); W.stars.addPx(sx + (rnd(i) - 0.5) * 10, sy + (rnd(i + 5) - 0.5) * 10, sz, 5 - i * 0.15, W.ink(PAL.sgr, a * (0.75 - i * 0.025))); }
  return [x, y, z];
}
/** 궤도(점선) — 3D 궤도를 화면에 옮긴 계기선. */
function sgrOrbit(stage, a) {
  if (a <= 0.01) return;
  const pts = []; for (let k = 0; k <= 96; k++) { const [x, y, z] = sgrPx(k / 96 * 6.2832); pts.push(W.projPx(x, y, z)); }
  withAlpha(stage.ctx, a, () => line(stage.ctx, pts, rgba(PAL.sgr, 0.35), 2, {dash: [8, 10]}));
}
// 왜소은하가 처음 원반 면을 지난 뒤부터 원반이 물결친다(지남 → 흔들림). doubt 의 첫 그림도 같은 물결을 잇는다.
const edgeRipple = (t, pl) => x => 0.02 * Math.sin(x * 9 - (t - pl.q17) * 2) * fadeA(t, pl.sgrCross[0] ?? pl.q17Cross, 0.8);
function suspectStage(stage, t, pl, {a = 1, dim = 1, alpha = 1, crossRings = true} = {}) {
  edgeCam(t, 540, SG.cy, -10); W.reset();
  galaxyEdge3d({cx: 540, cy: SG.cy, R: 490, a: 0.9 * dim, rot: 1.2 - (t - pl.q17) * 0.01, ripple: edgeRipple(t, pl)});
  const pos = sgr3d(t, pl.q17, a * dim);
  // 원반 면을 지난 순간(plan 의 sgrCross — 쿵 소리와 같은 시각)부터 0.9초 동안 그 자리 원반 위에 퍼지는 고리
  const last = crossRings ? pl.sgrCross.filter(tc => tc <= t).pop() : undefined;
  if (last !== undefined && t - last < 0.9) {
    const dt = t - last, [xc, , zc] = sgrPx(SGR.ph0 + (last - pl.q17) * SGR.w), pc = W.V(xc, SG.cy, zc);
    W.ringAt(pc, 30 + 70 * dt, 5, PAL.warm, 1 - dt / 0.9, true); W.ringAt(pc, 50 + 110 * dt, 3, PAL.warm, 0.4 * (1 - dt / 0.9), true);
  }
  W.show('stars', 'core', 'balls', 'rings'); W.draw(stage, {alpha, rect: [0, 500, 1080, 820], gain: 0.7});
  return W.projPx(...pos);
}
function suspect(stage, t, p, ctx) {
  const pl = P(ctx);
  K.head(stage, '처음 지목된 용의자', '궁수자리 왜소은하', fadeA(t, pl.q17 - 0.2), fadeA(t, pl.q17Sgr - 0.2));
  const sa = fadeA(t, ctx.scene.start, 0.5);
  const [x, y] = suspectStage(stage, t, pl, {a: sa});
  sgrOrbit(stage, sa);
  K.tagBox(stage, '궁수자리 왜소은하', Math.min(860, x + 190), y - 50, {size: 28, alpha: fadeA(t, pl.q17Sgr), color: PAL.sgr});
  K.note(stage, '궤도는 그림 — 실제로는 원반보다 훨씬 크게 돈다', 540, NOTE_Y, {alpha: fadeA(t, ctx.scene.start + 0.3)});
}

// doubt — '?'(범인 미확정) → 자리마다 다른 시기(작은 시간 막대) → 큰 한 번 vs 작은 당김 여러 번
const SPOTS = [[0.62, 2.4, 0.30], [0.55, 3.9, 0.72], [0.60, 0.2, 0.50]];
function doubt(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.d18 - 0.2, '아직 미해결', '범인은 확정되지 않았다'], [pl.d19 - 0.2, '2022년 가이아 3차 자료', '자리마다 흔들린 시기가 다르다'], [pl.d20 - 0.2, '다른 설명', '작은 당김이 여러 번 쌓였을 수도']]);
  const a1 = 1 - fadeA(t, pl.d19 - 0.1), a2 = fadeA(t, pl.d19) * (1 - fadeA(t, pl.d20 - 0.1)), a3 = fadeA(t, pl.d20);
  if (a1 > 0.01) {
    suspectStage(stage, t, pl, {dim: 0.55, alpha: a1, crossRings: false});
    sgrOrbit(stage, a1 * 0.5);
    K.uText(stage, '?', 540, 690, {role: 'display', size: 200, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeA(t, pl.d18Who) * a1, ...K.so});
  }
  if (a2 > 0.01) {
    const rot = 0.1 - (t - pl.d19) * 0.01;   // 원반은 천천히 돈다(where 장면과 같은 방향) — 표시한 자리도 함께
    faceCam(t, 540, 860);
    const G = galaxyFace3d(stage, 540, 860, 470, rot, a2);
    withAlpha(c, a2, () => {
      SPOTS.forEach(([r, th, m], i) => {
        const [x, y] = W.project(G.at(r * Math.cos(th), r * Math.sin(th), 0)), t0 = pl.d19Place + i * 0.3, at = fadeA(t, t0);
        withAlpha(c, at, () => { ring(c, x, y, 34, PAL.warmHi, 4); rect(c, x + 46, y - 8, 130, 16, 6, rgba('#141416', 0.9), PAL.border, 2); rect(c, x + 46, y - 8, Math.max(6, 130 * m * smooth((t - t0) / 0.9)), 16, 6, PAL.warm); });
      });
      K.note(stage, '막대 = 흔들린 뒤 지난 시간(설명용 그림, 값은 예시 아님)', 540, NOTE_Y, {alpha: fadeA(t, pl.d19Place)});
    });
  }
  if (a3 > 0.01) {
    const y = 960, d = fadeA(t, pl.d20Dark);
    W.aim(sway(t, -10, 4, 18), sway(t, 12, 2, 14), [540, 960]); W.reset();
    for (const x0 of [70, 590]) W.slab(W.V(x0 + 210, y, 0), 420, 6, 110, PAL.star, 1);
    const clumps = [];
    for (let i = 0; i < 7; i++) {
      const x = 620 + i * 60, yy = y + (i % 2 ? -1 : 1) * (90 + rnd(i) * 80), z = (rnd(i + 3) - 0.5) * 80;
      W.ball(W.V(x, yy, z), 20, PAL.dark, d, {rough: 1}); W.ball(W.V(x, yy, z), 34, '#5A5A66', 0.22 * d, {rough: 1});
      clumps.push([x, yy, z]);
    }
    W.show('slabs', 'balls'); W.draw(stage, {alpha: a3, rect: [0, 720, 1080, 480], gain: 0});
    withAlpha(c, a3, () => {
      K.uText(stage, '큰 흔들림 한 번', 280, 640, {size: 32, weight: 700, color: PAL.ink, align: 'center', ...K.so});
      K.uText(stage, '작은 당김 여러 번', 800, 640, {size: 32, weight: 700, color: PAL.ink, align: 'center', ...K.so});
      const [, top] = W.projPx(280, y, 0);
      arrow(c, [280, 720], [280, top - 18], PAL.warm, 14, {head: 44});
      clumps.forEach(([x, yy, z], i) => {
        const pulse = 0.5 + 0.5 * Math.sin((t - pl.d20Many) * 5 + i * 1.3), [px, py] = W.projPx(x, yy, z), [, dy] = W.projPx(x, y, z);
        if (t > pl.d20Many) withAlpha(c, d, () => arrow(c, [px, dy + Math.sign(py - dy) * 10], [px, dy + Math.sign(py - dy) * (16 + 22 * pulse)], PAL.cool, 4, {head: 12}));
      });
      K.uText(stage, '암흑물질 덩어리', 800, 1160, {size: 28, weight: 700, color: PAL.muted, align: 'center', alpha: d, ...K.so});
      K.note(stage, '어느 쪽인지는 연구 중 — 은하 막대 같은 다른 후보도 있다', 540, NOTE_Y, {alpha: d});
    });
  }
}

// fade — 나선이 가스 구름(3D 반투명 덩어리)에 흩어져 지워진다(시간 계기 → 10억 년), s22 에 '지금'의 나선으로 돌아온다
const CLOUDS = Array.from({length: 5}, (_, i) => ({x: rnd(i * 3) * 2 - 1, y: rnd(i * 7) * 1.6 - 0.8, v: 0.06 + rnd(i * 11) * 0.06, z: 40 + rnd(i * 13) * 80}));
function fade(stage, t, p, ctx) {
  const pl = P(ctx), FP = PS;
  K.headList(stage, t, [[pl.f21 - 0.2, '나선의 수명', '길어야 10억 년쯤이면 지워진다'], [pl.f22 - 0.2, '그래서 지금도', '아직 지워지지 않은 흔들림']]);
  const run = prog(t, pl.f21Gas, pl.f21Gyr + 0.6), back = prog(t, pl.f22 - 0.1, pl.f22Left);
  const tau = lerp(lerp(460, 1000, run), 460, back), blur = lerp(lerp(0.15, 1.7, run), 0.15, back);
  const ga = fadeA(t, pl.f21Gas) * (1 - back);
  const ax = phase3d(stage, FP, {yaw: sway(t, -12, 4, 18), pitch: sway(t, 9, 2, 13), pts: kickedPts(tau, blur), col: PAL.warm, glow: smooth((tau - 250) / 200) * (1 - run * (1 - back) * 0.8),
    groups: ['gas'], extra: () => CLOUDS.forEach((g, i) => W.setGas(i, FP.cx + ((g.x + (t - pl.f21) * g.v + 1) % 2 - 1) * FP.S * 1.1, FP.cy - g.y * FP.S, g.z, 70, ga))});
  axisLabels(stage, ax, 0.6);   // 이름은 별 점 위에
  K.tagBox(stage, '거대한 가스 구름', 840, 500, {size: 28, alpha: ga, color: PAL.border});
  timeMeter(stage, tau, 220, 470, fadeA(t, pl.f21Gas) * (1 - back));
  K.tagBox(stage, '지금 남아 있는 나선', 540, 500, {size: 30, alpha: fadeA(t, pl.f22Left), color: PAL.warm});
  K.notePlate(stage, '모형 · 흩어짐은 별마다 작은 무작위 걸음으로 그림', 540, NOTE_Y, {alpha: fadeA(t, pl.f21)});
}

// close — 결론 두 줄 + 끝 한 줄, 아래에 '지금'의 나선이 천천히 감기며 카메라가 조금 돌아 들어간다
function close(stage, t, p, ctx) {
  const pl = P(ctx), q = smooth((t - pl.z23) / 8);
  phase3d(stage, PS, {yaw: lerp(-6, -18, q), pitch: lerp(8, 14, q), axesA: 0, pts: kickedPts(460 + (t - pl.z23) * 10), col: PAL.warm, glow: 1});
  K.closing(stage, K.fadeIn(t, pl.z23, 0.5), K.fadeIn(t, pl.z23 + 0.6, 0.5));
}

export const scenes = {hook, where, gaia, bob, essence, phase, smooth: smoothScene, kick, snail, suspect, doubt, fade, close};
