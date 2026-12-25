// 119 수소 분자 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 무대는 모두 three.js 3D(world3d.mjs, drawThree): 전자 구름의 점·등밀도 껍질·핵·불꽃·물방울·물결 띠·확률 능선·에너지 골짜기·
// 에너지 관·자리 판·전자 공·풍선. 2D 는 바탕·글(머리글·이름표·쪽지·숫자)·자막·계기 눈금만.
// 색: 난색 = 핵·양전하·에너지·주제어, 한색 = 전자·파동(전자 둘은 푸른색·청록색으로 조금 다르게).
// 빛나는 것(glowMat → HDR 빛 지도): 수소가 타는 불꽃(origin), 분자를 떼어 놓으려고 넣는 에너지(valley)뿐.
// 모형 메모: 구름의 점과 껍질은 1s 둘을 더한 결합 상태의 확률 밀도(model.mjs)에서 온다. 핵은 크게 그렸다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, valleyR, R_FAR} from './plan.mjs';
import {wOf, rho, morse, gas, A0_NM, R_EQ, S, DE} from './model.mjs';
import {THREE} from '../../pipeline/render/three3d.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => fadeA(t, a, d) * (1 - fadeA(t, b, d));
const sway = (t, base, amp, per) => base + amp * Math.sin(2 * Math.PI * t / per);
const NOTE_Y = 458, RECT = [0, 420, 1080, 830];
const WARM = '#E8763A', COOL = '#5FA6EA';
const CLOUD = ['balls', 'dots', 'shell'];
function three(stage, names, o = {}) { W.show(...names); return W.draw(stage, {rect: RECT, ...o}); }
/** 화면 위아래 끝에서 점을 옅게 */
const band = (y0, y1, d) => (x, y) => smooth((y - y0) / d) * (1 - smooth((y - y1 + d) / d));
/** 수소 분자(또는 두 원자) 한 벌: 점 + 껍질 + 핵 */
function mol(c, A, R, w, t, o = {}) {
  const a = o.a ?? 1;
  W.molShell(c, A, R, w, a * (o.shell ?? 1), o.sh ?? {});
  W.molDots(c, A, R, w, {t, a, ...o});
  if (o.nuc !== 0) W.nuclei(c, A, R, o.nr ?? 15, a);
}
/** 이름표에서 물체로 긋는 가는 선(2D) */
function leader(stage, a, b, al, col = PAL.muted) { if (al > 0.01) withAlpha(stage.ctx, al, () => { line(stage.ctx, [a, b], rgba('#0A0A0C', 0.7), 6); line(stage.ctx, [a, b], col, 2.5); }); }

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 양쪽의 두 원자(썸네일) → 끌려가 하나의 큰 구름 → 3.3~4.9초 다시 떨어짐(처음 상태)
// ---------------------------------------------------------------------------------------------------
const HC = [540, 908];
function hook(stage, t, p, ctx) {
  const pl = P(ctx), j = 1 - Math.pow(1 - clamp((t - pl.hJoin[0]) / (pl.hJoin[1] - pl.hJoin[0])), 2.2) , b = prog(t, pl.hBack[0], pl.hBack[1]);
  const m = Math.min(j, 1) * (1 - b), R = lerp(5.5, R_EQ, m), A = lerp(104, 162, m) + 10 * smooth((t - 1) / 1.6) * (1 - b);
  W.aim(sway(t, -4, 9, 9), sway(t + 1, 8, 4, 7), HC); W.reset();
  mol(HC, A, R, wOf(R), t, {n: 9000, r: lerp(2.9, 3.7, m), nr: lerp(17, 21, m), edge: band(520, 1310, 90)});
  three(stage, CLOUD, {rect: [0, 470, 1080, 920]});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (pl.hookEnd - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 수소가 타서 물(s02) → 둘씩 짝지은 수소(19세기, s03) → 공이 파동으로(1927, s04)
// ---------------------------------------------------------------------------------------------------
const FX = 540, DISH = {x: 540, y: 640, r: 250};
// 접시 밑면의 물방울: [x, z, 크기, 늦음]
const DROPS = Array.from({length: 26}, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 26); return [Math.cos(a) * q * 215, Math.sin(a) * q * 215, 9 + 13 * ((i * 37) % 11) / 11, ((i * 53) % 26) / 26]; });
const PAIRS = [[190, 600, -420, .9, .6], [900, 590, -520, 2.1, -.8], [250, 1090, -200, 3.3, .7], [860, 1100, -350, .2, -.6], [540, 560, -900, 1.4, .9], [110, 860, -600, 4.2, -.7], [985, 850, -650, 5.1, .8], [620, 1190, -500, 2.8, -.9]];
function origin(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start;
  K.headList(stage, t, [[0, '이름의 뜻', '물의 바탕, 수소'], [pl.o3 - 0.2, '19세기 화학자들', '둘씩 짝지은 수소'], [pl.o4 - 0.2, '1927 하이틀러 · 런던', '전자를 파동으로']]);
  const a2 = 1 - fadeA(t, pl.o3 - 0.35, 0.4), a3 = fadeA(t, pl.o3 - 0.35, 0.4) * (1 - fadeA(t, pl.o4 - 0.3, 0.4)), a4 = fadeA(t, pl.o4 - 0.3, 0.4);
  if (a2 > 0.01) {
    W.aim(sway(t, -10, 8, 12), 9, [540, 900]); W.reset();
    const fl = fadeA(t, pl.o2Burn - 0.35, 0.6), in0 = fadeA(t, st, 0.4) * a2;
    // 노즐(무광 놋쇠)과 그 위 차가운 유리 접시
    W.cyl(W.V(FX, 1240, 0), W.V(FX, 1115, 0), 30, '#8C7A55', in0, {rough: 0.5, metal: 0.4}); W.cyl(W.V(FX, 1125, 0), W.V(FX, 1095, 0), 40, '#A08C62', in0, {rough: 0.5, metal: 0.4});
    // 타기 전에는 새어 나오는 수소(작은 공 짝), 켜지면 불꽃
    for (let k = 0; k < 12; k++) { const q = ((t - st) * 0.55 + k / 12) % 1, y = 1090 - q * 380, x = FX + Math.sin(k * 2.3 + q * 3) * 34 * (0.3 + q), a = in0 * Math.min(1, q * 6) * (1 - smooth((q - (fl > 0.5 ? 0.18 : 0.75)) / 0.2)), th = k + t * 2; [-1, 1].forEach(s => W.ball(W.V(x + s * 8 * Math.cos(th), y + s * 8 * Math.sin(th), 0), 9, '#D9CDBB', a)); }
    W.flame(FX, 1100, 150, 330, t, fl * a2);
    W.cyl(W.V(DISH.x, DISH.y - 12, 0), W.V(DISH.x, DISH.y + 12, 0), DISH.r, '#A9C4D6', 0.5 * in0, {rough: 0.25, bias: 1});
    W.ring(W.V(DISH.x, DISH.y + 12, 0), DISH.r, 5, '#C9DCE8', 0.8 * in0, [90, 0, 0]);
    // 물방울: '물이'부터 맺혀 자라고, 큰 것부터 떨어진다
    const g0 = pl.o2Water - 0.5;
    DROPS.forEach(([dx, dz, r, d]) => { const g = smooth((t - g0 - d * 1.6) / 0.9); if (g > 0.02) W.ball(new THREE.Vector3((DISH.x + dx - 540) * 0.01, (960 - DISH.y - 12 - r * g * 0.5) * 0.01, dz * 0.01), r * g, '#7FBBE8', in0 * 0.95, {rough: 0.18}); });
    [[-150, 60, 0.9], [135, 90, 1.5], [-120, 150, 2.2], [115, -40, 2.8], [-200, -20, 3.4]].forEach(([dx, dz, d]) => { const u = t - g0 - d - 0.4; if (u < 0) return; const g = smooth(u / 0.5), f = Math.max(0, u - 0.5), y = DISH.y + 26 + 520 * f * f; if (y < 1260) W.ball(new THREE.Vector3((DISH.x + dx - 540) * 0.01, (960 - y) * 0.01, dz * 0.01), 24 * g, '#7FBBE8', in0 * (1 - smooth((y - 1160) / 80)), {rough: 0.15, sy: 1 + Math.min(0.5, f * 1.2)}); });
    three(stage, ['cyls', 'balls', 'rings', 'flame'], {gain: 1});
    K.tagBox(stage, '수소가 타는 불꽃', 845, 985, {size: 28, alpha: fl * a2, color: PAL.cool});
    K.tagBox(stage, '차가운 접시에 맺힌 물', 540, 520, {size: 28, alpha: fadeA(t, pl.o2Water + 0.2) * a2, color: PAL.cool});
    K.tagBox(stage, '수소(水素) = 물의 바탕', 255, 1180, {size: 30, alpha: fadeA(t, pl.o2Base) * a2, color: PAL.warm});
  }
  if (a3 > 0.01) {
    W.aim(sway(t, 6, 10, 11), 6, [540, 850]); W.reset();
    const inn = smooth((t - pl.o3 + 0.3) / 0.8), pair = prog(t, pl.o3Pair - 0.7, pl.o3Pair + 0.4);
    PAIRS.forEach(([x, y, z, ph, sp], i) => { const th = ph + t * sp * 1.3, dx = 46 * Math.sin(t * 0.5 + ph), dy = 34 * Math.cos(t * 0.43 + ph * 2), r = 62, sep = lerp(150, r * 0.86, pair); [-1, 1].forEach(s => W.ball(W.V(x + dx + s * sep * Math.cos(th), y + dy + s * sep * 0.6 * Math.sin(th), z + s * sep * 0.6 * Math.sin(th * 0.7)), r, i % 2 ? '#B9AE9E' : '#CFC4B2', a3 * inn, {rough: 0.7})); });
    const th = t * 0.8, r = 128, sep = lerp(300, r * 0.88, pair);
    [-1, 1].forEach(s => W.ball(W.V(540 + s * sep * Math.cos(th * 0.5), 850 + s * sep * 0.35 * Math.sin(th), s * sep * Math.sin(th * 0.5)), r, '#E0D5C3', a3, {rough: 0.65}));
    three(stage, ['balls']);
    K.tagBox(stage, '왜 둘씩인지는 몰랐다', 540, 1195, {size: 32, alpha: a3 * fadeA(t, pl.o3Why - 0.1), color: PAL.warm});
  }
  if (a4 > 0.01) {
    const c = [540, 850], A = 128; W.aim(sway(t, 0, 10, 11), 10, c); W.reset();
    // 단단한 공(반지름 1.9 a0) → 떨리는 파동(동심 물결이 진하고 옅게 오감) → 핵 하나가 드러난다
    const u = prog(t, pl.o4Wave - 1.1, pl.o4Wave + 0.7), rip = u, z = prog(t, pl.o4 - 0.1, pl.o4Name + 0.5);
    // 짝지은 두 공 가운데 하나에 다가간다(다른 하나는 화면 밖으로)
    W.ball(W.V(lerp(430, 540, z), c[1], 0), lerp(lerp(128, 205, z), 235, u), '#E0D5C3', a4 * (1 - smooth(u / 0.55)), {rough: 0.65});
    if (z < 0.99) W.ball(W.V(lerp(652, 1330, z), c[1] - 20 * z, 0), lerp(128, 205, z), '#E0D5C3', a4, {rough: 0.65});
    if (u > 0.02) {
      const br = 5.2;
      W.molShell([c[0], c[1]], A * lerp(0.95, 1 + 0.035 * Math.sin(t * br), u), 0.001, 0, a4 * u * 0.85);
      W.molDots(c, A, 0.45, 0, {t, a: a4 * smooth(u / 0.4), n: 9000, r: 3, move: (e, i, q) => {
        q[0] += e ? -0.225 : 0.225; const l = Math.hypot(...q) || 1, k = (l + 0.16 * Math.sin(4 * l - t * br) * rip) / l * lerp(1.9 / l, 1, smooth(u * 1.3)); q[0] *= k; q[1] *= k; q[2] *= k;
      }, dim: (e, i, q) => { const l = Math.hypot(...q); return lerp(1, 0.5 + 0.5 * Math.sin(4 * l - t * br), 0.88 * rip); }, edge: band(425, 1248, 60)});
      W.core(W.V(...c, 0), 15, a4 * smooth((u - 0.5) / 0.4));
    }
    three(stage, CLOUD);
    K.tagBox(stage, '원자 = 단단한 공', 540, 1190, {size: 30, alpha: a4 * (1 - fadeA(t, pl.o4Wave - 0.5)), color: PAL.border});
    K.tagBox(stage, '전자 = 떨리는 파동', 540, 1190, {size: 30, alpha: a4 * fadeA(t, pl.o4Wave + 0.1), color: PAL.cool});
    K.notePlate(stage, '설명용 모형', 540, NOTE_Y, {alpha: a4 * fadeA(t, pl.o4Wave + 0.3)});
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — 전자의 파동이 두 핵에 걸쳐 퍼지는 순간 에너지 관의 기둥이 내려간다
// ---------------------------------------------------------------------------------------------------
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = [610, 830], q = prog(t, pl.e5Spread - 0.3, pl.e5Low + 0.4), st = ctx.scene.start;
  K.head(stage, '핵심', '퍼지면 에너지가 낮아진다', fadeA(t, st), fadeA(t, pl.e5Spread - 0.3));
  const R = lerp(4.1, R_EQ, q), A = lerp(88, 116, q), f = lerp(0.86, 0.36, q);
  W.aim(sway(t, -6, 9, 11), 9, c); W.reset();
  mol(c, A, R, wOf(R), t, {n: 8000, r: 3, a: fadeA(t, st, 0.4), nr: 17});
  three(stage, CLOUD, {rect: RECT});
  W.aim(8, 12, [130, 870]); W.reset();
  W.tube(130, 590, 1120, f, 0.86, fadeA(t, st, 0.4), 34);
  three(stage, ['cyls', 'rings'], {rect: [40, 540, 200, 640]});
  K.uText(stage, '에너지', 130, 1180, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeA(t, st), ...K.so});
  const la = fadeA(t, pl.e5Low + 0.1), yT = lerp(1120, 590, 0.86), yB = lerp(1120, 590, f);
  withAlpha(stage.ctx, la, () => { line(stage.ctx, [[188, yT], [204, yT], [204, yB], [188, yB]], PAL.warmHi, 3); K.uText(stage, '낮아진 만큼', 218, (yT + yB) / 2 - 150, {size: 28, weight: 700, color: PAL.warmHi, align: 'left', ...K.so}); });
  K.tagBox(stage, '두 핵에 걸친 파동', 640, 1190, {size: 30, alpha: fadeA(t, pl.e5Low - 0.3), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// atom — 양성자 하나 + 구름처럼 퍼진 전자 하나(s06) → 멀리 떨어진 둘: 끌림과 밀어냄이 비긴다(s07)
// ---------------------------------------------------------------------------------------------------
function atom(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, z = prog(t, pl.a7 - 0.6, pl.a7 + 0.7);
  K.headList(stage, t, [[0, '수소 원자', '양성자 하나, 전자 하나'], [pl.a7 - 0.2, '떨어져 있을 때', '끌림과 밀어냄이 비긴다']]);
  const cl = prog(t, pl.a6P + 0.1, pl.a6Cloud + 0.9), R = 6.6, A = lerp(142, 88, z), y = lerp(850, 760, z);
  // 원자 A 하나가 가운데 있다가, 물러나며 둘째 원자가 오른쪽에서 들어온다
  const xa = lerp(540, 540 - R * 88 / 2, z), c = [xa + R * A / 2, y];
  W.aim(sway(t, lerp(5, 0, z), lerp(9, 4, z), 11), lerp(10, 6, z), [540, y]); W.reset();
  const inn = fadeA(t, st, 0.4), nr = lerp(lerp(lerp(26, 70, smooth((t - st) / 1.3)), 22, cl), 15, z);
  W.molShell(c, A, R, 0, cl * inn, {side: z > 0.02 ? 0 : -1});
  W.molDots(c, A, R, 0, {t, n: 8000, r: lerp(3.3, 2.6, z), a: smooth(cl / 0.4), who: [1, z > 0.02 ? 1 : 0], move: cl < 1 ? (e, i, q) => { const k = smooth(clamp(cl * 1.5 - 0.5 * ((i * 37) % 100) / 100)), x0 = e ? R / 2 : -R / 2; q[0] = x0 + (q[0] - x0) * k; q[1] *= k; q[2] *= k; } : null, edge: band(440, 1250, 40)});
  W.core(W.V(xa, y, 0), nr, inn); if (z > 0.02) W.core(W.V(xa + R * A, y, 0), nr, 1);
  // 힘 화살표: 원자마다 안쪽(끌림, 한색) · 바깥쪽(밀어냄, 난색) — 길이가 같다
  const g1 = prog(t, pl.a7Pull - 0.2, pl.a7Pull + 0.5), g2 = prog(t, pl.a7Push - 0.2, pl.a7Push + 0.5), br = 1 + 0.06 * Math.sin((t - pl.a7) * 2.4), yA = 1065;
  if (g1 > 0.01) [[250, 1], [830, -1]].forEach(([x, s]) => { W.ball(W.V(x, yA, 0), 13, '#8E929C', g1); W.arrow3(W.V(x, yA, 0), W.V(x + s * 132 * g1 * br, yA, 0), 17, COOL, 1); if (g2 > 0.01) W.arrow3(W.V(x, yA, 0), W.V(x - s * 132 * g2 * br, yA, 0), 17, WARM, 1); });
  three(stage, [...CLOUD, 'cyls', 'cyls2']);
  const l6 = 1 - fadeA(t, pl.a7 - 0.5, 0.3), lp = fadeA(t, pl.a6P + 0.2) * l6, le = fadeA(t, pl.a6E + 0.1) * l6;
  leader(stage, [270, 585], [518, 832], lp, PAL.warmHi); K.tagBox(stage, '양성자 (+)', 250, 560, {size: 30, alpha: lp, color: PAL.warm});
  K.tagBox(stage, '구름처럼 퍼진 전자 (−)', 700, 1195, {size: 30, alpha: le, color: PAL.cool});
  K.note(stage, '양성자는 크게 그림', 540, NOTE_Y, {alpha: lp});
  K.uText(stage, '끌림', 325, 1118, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: g1, ...K.so}); K.uText(stage, '끌림', 755, 1118, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: g1, ...K.so});
  K.uText(stage, '밀어냄', 175, 1118, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: g2, ...K.so}); K.uText(stage, '밀어냄', 900, 1118, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: g2, ...K.so});
  K.tagBox(stage, '두 힘이 거의 비김 — 서로를 느끼지 못한다', 540, 1200, {size: 30, alpha: fadeA(t, pl.a7Even), color: PAL.border});
}

// ---------------------------------------------------------------------------------------------------
// overlap — 다가가 겹치며 두 전자가 두 핵 모두에 걸친다(s08) → 좁은 파동과 넓은 파동, 움직이는 에너지(s09)
// ---------------------------------------------------------------------------------------------------
const NARROW = 200, WIDE = 540, WX = 610;
function overlap(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, a8 = 1 - fadeA(t, pl.v9 - 0.35, 0.4), a9 = fadeA(t, pl.v9 - 0.35, 0.4);
  K.headList(stage, t, [[0, '구름이 겹치면', '두 핵 모두에 걸쳐 퍼진다'], [pl.v9 - 0.2, '양자역학의 파동', '넓을수록 느슨하다']]);
  if (a8 > 0.01) {
    const q = prog(t, pl.v8Near - 0.9, pl.v8Lap + 0.6), w = prog(t, pl.v8Lap - 0.1, pl.v8Spread + 0.5), R = lerp(6.6, 1.55, q), A = lerp(88, 136, q), C = [540, lerp(760, 840, q)];
    W.aim(lerp(sway(t, 0, 4, 11), sway(t, 0, 12, 12), smooth(ctx.local / 1.5)), lerp(6, 10, smooth(ctx.local / 1.5)), C); W.reset();
    mol(C, A, R, w, t, {n: 8000, r: lerp(2.6, 3.2, q), a: a8, nr: lerp(15, 19, q), edge: band(440, 1250, 40)});
    three(stage, CLOUD);
    const e0 = a8 * (1 - fadeA(t, pl.v8Lap - 0.1)) * fadeA(t, ctx.scene.start + 0.2), xL = C[0] - R * A / 2, xR = C[0] + R * A / 2;
    K.tagBox(stage, '전자 1', Math.max(130, xL - 30), C[1] + 290, {size: 28, alpha: e0, color: PAL.cool}); K.tagBox(stage, '전자 2', Math.min(950, xR + 30), C[1] + 290, {size: 28, alpha: e0, color: '#4FB7C9'});
    K.tagBox(stage, '두 전자 모두, 두 핵에 걸쳐 있다', 540, 1195, {size: 30, alpha: a8 * fadeA(t, pl.v8Both + 0.2), color: PAL.cool});
  }
  if (a9 > 0.01) {
    // 위: 좁게 갇힌 파동(그대로), 아래: 벽이 벌어지며 넓어지는 파동. 떨림의 빠르기와 막대 길이 ∝ 1/폭²(상자 속 파동의 에너지)
    const wd = prog(t, pl.v9Wide - 0.3, pl.v9Loose + 0.8), L = lerp(NARROW, WIDE, wd), E = Math.pow(NARROW / L, 2), t0 = pl.v9 - 0.4;
    W.aim(sway(t, -16, 5, 12), 20, [540, 850]); W.reset();
    const om = 8.5, ph2 = PHASE(t, t0, pl, om), D = 140;
    [[618, NARROW, om * (t - t0)], [965, L, ph2]].forEach(([y, l, ph], k) => {
      W.ribbon(k, WX, y, l, D, 3, 62, Math.cos(ph), a9);
      [-1, 1].forEach(s => W.slab(W.V(WX + s * (l / 2 + 9), y, 0), 16, 178, D + 24, '#5B5E69', a9, {rough: 0.8}));
    });
    three(stage, ['ribbon', 'slabs']);
    const bar = (y, e, lab) => { K.unlitRect(stage, 60, y - 24, 960, 48, 1); rect(c, 330, y - 13, 560, 26, 9, rgba('#0E0E10', 0.9), PAL.border, 2); rect(c, 333, y - 10, Math.max(6, 554 * e), 20, 6, WARM); K.uText(stage, lab, 312, y + 1, {size: 28, weight: 700, color: PAL.warmHi, align: 'right', ...K.so}); };
    withAlpha(c, a9, () => { bar(757, 1, '움직이는 에너지'); bar(1112, E, '움직이는 에너지'); });
    K.tagBox(stage, '좁은 파동 — 촘촘', 205, 560, {size: 28, alpha: a9 * fadeA(t, pl.v9), color: PAL.cool});
    K.tagBox(stage, '넓은 파동 — 느슨', 205, 830, {size: 28, alpha: a9 * fadeA(t, pl.v9Wide), color: PAL.cool});
    K.note(stage, '설명용 모형: 벽 사이에 갇힌 파동', 540, 1180, {alpha: a9 * fadeA(t, pl.v9 + 0.3)});
  }
}
let PH = null;
/** 넓어지는 파동의 위상: 떨림의 빠르기 ∝ 1/L² 를 시간으로 쌓는다(결정적 — 미리 계산). */
function PHASE(t, t0, pl, om) {
  if (!PH || PH.pl !== pl) { const a = [0]; for (let i = 1; i < 60 * 30; i++) { const tt = t0 + i / 60, wd = prog(tt, pl.v9Wide - 0.3, pl.v9Loose + 0.8), L = lerp(NARROW, WIDE, wd); a.push(a[i - 1] + om * Math.max(0.16, Math.pow(NARROW / L, 2)) / 60); } PH = {pl, a}; }
  const f = Math.max(0, Math.min(PH.a.length - 2, (t - t0) * 60)), i = Math.floor(f); return lerp(PH.a[i], PH.a[i + 1], f - i);
}

// ---------------------------------------------------------------------------------------------------
// between — 두 파동이 더해져 가운데가 짙어진다(확률 능선, 같은 자, s10) → 가운데 전자가 양쪽 핵을 끌어당긴다(s11)
// ---------------------------------------------------------------------------------------------------
const BR = 2.0, BA = 95;   // 다가가는 도중의 거리(2.0 a0) — 두 원자를 따로 더한 것과의 차이가 잘 보이는 자리
// 축에 수직인 면을 모두 더한 확률(x 의 주변 분포) — 원자 하나, 겹친 항
const m1 = u => Math.exp(-2 * Math.abs(u)) * (Math.abs(u) + 0.5);
const CROSS = (() => { const n = 240, X = 5.5, a = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { const x = -X + 2 * X * i / n; let s = 0; for (let k = 0; k < 400; k++) { const r = (k + 0.5) * 0.02; s += Math.exp(-Math.hypot(x + BR / 2, r) - Math.hypot(x - BR / 2, r)) * 2 * r * 0.02; } a[i] = s; } return x => { const f = clamp((x + X) / (2 * X)) * n, i = Math.min(n - 1, Math.floor(f)); return lerp(a[i], a[i + 1], f - i); }; })();
const mSep = x => (m1(x + BR / 2) + m1(x - BR / 2)) / 2, mBond = x => (m1(x + BR / 2) + m1(x - BR / 2) + 2 * CROSS(x)) / (2 * (1 + S(BR)));
function between(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, a10 = 1 - fadeA(t, pl.b11 - 0.35, 0.4), a11 = fadeA(t, pl.b11 - 0.35, 0.4);
  K.headList(stage, t, [[0, '두 파동이 더해지면', '두 핵 사이가 짙어진다'], [pl.b11 - 0.2, '사이에 모인 전자', '양쪽 핵을 함께 당긴다']]);
  if (a10 > 0.01) {
    const q = prog(t, pl.b10Add - 0.5, pl.b10Prob + 0.5), hi = fadeA(t, pl.b10Mid - 0.1, 0.5), C = [540, 684], yB = 1200, H = 640;
    W.aim(sway(t, 0, 7, 11), 12, [540, 900]); W.reset();
    mol(C, BA, BR, q, t, {sh: {iso: W.ISO.slice(1)}, n: 7500, r: 2.7, a: a10, nr: 15, edge: band(425, 960, 60), dim: (e, i, z) => 1 - 0.55 * hi * (1 - Math.exp(-Math.pow(z[0] / 1.15, 4) - Math.pow(Math.hypot(z[1], z[2]) / 1.9, 4)))});
    // 능선: 아래 판 위, 같은 자(1 a0 = 100 px). 처음은 두 원자를 따로 놓은 확률, 파동이 더해지면 가운데가 차오른다
    W.slab(W.V(540, yB + 8, -30), 860, 14, 150, '#3A3D46', a10, {rough: 0.85});
    const X = u => 540 + (u - 0.5) * 8 * BA, x0 = u => (u - 0.5) * 8;
    W.ridge(0, X, u => H * lerp(mSep(x0(u)), mBond(x0(u)), q), yB, -70, 20, ['#24507E', '#79B8F2'], a10, u => 0.9 * hi * (1 - smooth((Math.abs(x0(u)) - 0.75) / 0.5)));
    // 늘어난 몫(처음 자국과 지금 사이)만 난색으로
    const XM = 1.25, xm = u => (u - 0.5) * 2 * XM; if (hi > 0.01 && q > 0.05) W.ridge(1, u => 540 + xm(u) * BA, u => H * lerp(mSep(xm(u)), mBond(xm(u)), q), yB, 20, 22.5, ['#E2703A', '#F59A5C'], a10 * hi, null, u => H * mSep(xm(u)));
    // 처음 모습의 자국(잔상) — 능선 앞면의 선
    const pts = []; for (let i = 0; i <= 80; i++) { const u = i / 80; pts.push(W.V(X(u), yB - H * mSep(x0(u)), 24)); } W.polyline(pts, 3.5, '#E9DFCF', 0.9 * a10 * fadeA(t, pl.b10Add - 0.4));
    three(stage, [...CLOUD, 'ridge', 'slabs', 'rods']);
    [-1, 1].forEach(s => { const a = W.project(W.V(540 + s * BA, C[1] + 26, 0)), b = W.project(W.V(540 + s * BA, yB - 190, 0)); withAlpha(c, 0.7 * a10, () => line(c, [a, b], PAL.warmHi, 2.5, {dash: [8, 9]})); });
    K.uText(stage, '그 자리에서 발견될 확률', 205, 1030, {size: 26, weight: 700, color: PAL.coolHi, align: 'center', alpha: a10, ...K.so});
    K.tagBox(stage, '가운데가 높아졌다', 540, 962, {size: 28, alpha: a10 * fadeA(t, pl.b10Up - 0.1), color: PAL.warm});
    K.note(stage, '흰 선: 두 원자가 따로일 때', 850, 1030, {alpha: a10 * fadeA(t, pl.b10Add), size: 26});
  }
  if (a11 > 0.01) {
    const u = t - pl.b11Bind, spring = u > -0.45 ? (u < 0 ? smooth((u + 0.45) / 0.45) : Math.exp(-u * 2.6) * Math.cos(u * 9)) * 0.42 : 0;
    const R = R_EQ + spring, A = 146, C = [540, 835], mid = fadeA(t, pl.b11Mid - 0.3, 0.6), g = prog(t, pl.b11Both - 0.2, pl.b11Pull + 0.3);
    W.aim(sway(t, 4, 10, 12), 11, C); W.reset();
    const inMid = z => Math.exp(-Math.pow(z[0] / 0.62, 4) - Math.pow(Math.hypot(z[1], z[2]) / 0.95, 2));
    mol(C, A, R, 1, t, {sh: {iso: W.ISO.slice(1)}, n: 9000, r: 3.3, a: a11, nr: 25, shell: lerp(1, 0.6, mid), dim: (e, i, z) => lerp(1, 0.4 + 0.75 * inMid(z), mid), boost: (e, i, z) => mid * (1.15 * inMid(z) - 0.25), edge: band(440, 1250, 40)});
    const nx = R * A / 2, z = 0;
    if (g > 0.01) [-1, 1].forEach(s => { const x = 540 + s * nx, pul = 1 + 0.08 * Math.sin(t * 5); W.arrow3(W.V(x - s * 6, C[1], z), W.V(x - s * (12 + 74 * g * pul), C[1], z), 20, '#2B7BDC', 1, true); });
    three(stage, [...CLOUD, 'cyls', 'cyls2']);
    leader(stage, [540, 548], [540, C[1] - 60], a11 * mid, PAL.coolHi); K.tagBox(stage, '사이에 모인 전자 (−)', 540, 530, {size: 30, alpha: a11 * mid, color: PAL.cool});
    K.tagBox(stage, '핵 (+)', 540 - nx - 135, C[1] + 100, {size: 28, alpha: a11 * g, color: PAL.warm}); K.tagBox(stage, '핵 (+)', 540 + nx + 135, C[1] + 100, {size: 28, alpha: a11 * g, color: PAL.warm});
    K.tagBox(stage, '두 원자를 묶어 둔다', 540, 1195, {size: 32, alpha: a11 * fadeA(t, pl.b11Bind), color: PAL.warm});
  }
}

// ---------------------------------------------------------------------------------------------------
// valley — 에너지 골짜기(모스 곡선) 위의 공과, 같은 거리의 분자. 거리 = valleyR(t) 하나로 움직인다.
// ---------------------------------------------------------------------------------------------------
const VX = r => 185 + (r - 0.0301) / (0.300 - 0.0301) * 775, VY = e => 925 - e * 50, RU = u => 0.0301 + (0.300 - 0.0301) * u;
const VPIV = [540, 980];
function valleyScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, r = valleyR(t, pl), E = morse(r), a = fadeA(t, ctx.scene.start, 0.4), q = pl.path;
  K.headList(stage, t, [[0, '다가갈수록', '에너지가 골짜기를 내려간다'], [pl.l13 - 0.2, '너무 가까우면', '두 핵이 서로 밀어낸다'], [pl.l14 - 0.2, '골짜기 바닥', '0.074 나노미터'], [pl.l15 - 0.2, '떼어 놓으려면', '골짜기 깊이만큼의 에너지']]);
  // 위: 그 거리의 분자
  const Rr = r / A0_NM, MC = [600, 585], MA = 50;
  W.aim(sway(t, 0, 9, 11), 8, MC); W.reset();
  mol(MC, MA, Rr, wOf(Rr), t, {n: 5200, r: 2.1, a, nr: 10, edge: band(425, 760, 30)});
  const psh = win(t, pl.l13Push - 0.3, q.back[0] + 0.1);
  if (psh > 0.01) [-1, 1].forEach(s => { const x = MC[0] + s * Rr * MA / 2; W.arrow3(W.V(x + s * 8, MC[1], 0), W.V(x + s * (16 + 95 * psh), MC[1], 0), 17, WARM, psh, true); });
  three(stage, [...CLOUD, 'cyls', 'cyls2'], {rect: [0, 420, 1080, 350]});
  // 아래: 골짜기
  W.aim(sway(t, 12, 6, 12), 17, VPIV); W.reset();
  W.valley(u => VX(RU(u)), u => VY(Math.min(4.1, morse(RU(u)))), u => (morse(RU(u)) + 4.75) / 8.6, 270, 1190, a);
  // 공은 면에 수직으로 반지름만큼 떠 있다(가파른 벽에서도 파묻히지 않게)
  const dy = (VY(morse(r + 5e-4)) - VY(morse(r - 5e-4))) / (VX(r + 5e-4) - VX(r - 5e-4)), nl = Math.hypot(dy, 1), bp = W.V(VX(r) + dy / nl * 27, VY(E) - 27 / nl, 0); W.ball(bp, 25, '#F2B184', a, {rough: 0.45});
  // 공이 지나온 길 — 골짜기 위의 선
  const path = []; for (let i = 0; i <= 90; i++) { const u = i / 90; path.push(W.V(VX(RU(u)), VY(Math.min(4.1, morse(RU(u)))) - 3, 0)); } W.polyline(path, 3, '#E9DFCF', 0.5 * a);
  // 넣는 에너지(빛): 오른쪽 아래에서 공으로 들어가는 알갱이
  const li = win(t, pl.l15Part - 0.3, q.lift[1] - 0.1, 0.3);
  if (li > 0.01) for (let k = 0; k < 40; k++) { const s = ((t * 0.9 + k / 40) % 1), x = bp.x + (1 - s) * (1 - s) * -1.2 - (1 - s) * 0.8, y = bp.y + (1 - s) * 1.7 + 0.25 * Math.sin(k * 2.4) * (1 - s), z = 1.2 * (1 - s) + 0.5 * Math.cos(k * 1.7) * (1 - s); W.glows.add(x, y, z, 4 + 6 * s, W.glowInk('#FFA050', 1.5 * li * Math.min(1, s * 5))); }
  if (li > 0.01) W.ring(bp, 36 + 4 * Math.sin(t * 14), 5, '#FFB070', 0.8 * li, [0, 0, 0], true);
  three(stage, ['valley', 'balls', 'rods', 'glow', 'grings'], {rect: [0, 640, 1080, 610]});
  // 글: 축·바닥 거리·깊이
  const s12 = 1 - fadeA(t, pl.l13 - 0.2);
  K.uText(stage, '두 핵 사이 거리 →', 800, 1180, {size: 26, weight: 700, color: PAL.muted, align: 'center', alpha: a, ...K.so});
  K.uText(stage, '에너지 ↑', 92, 860, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', alpha: a, ...K.so});
  K.uText(stage, `핵 사이 ${valleyR(t, pl, 0).toFixed(3)} nm`, 600, 738, {size: 30, weight: 700, color: PAL.ink, align: 'center', alpha: a, ...K.so});
  K.tagBox(stage, '핵끼리 밀어냄', 860, 480, {size: 28, alpha: psh, color: PAL.warm});
  const n = fadeA(t, pl.l14Num - 0.1) * (1 - fadeA(t, pl.l15 - 0.3)), bf = W.project(W.V(VX(0.074), VY(-4.75) - 24, 135));
  if (n > 0.01) { leader(stage, [bf[0] + 6, bf[1] + 2], [500, 1108], n, PAL.warmHi); K.bigNumber(stage, '0.074 nm', 660, 1108, {size: 60, alpha: n}); }
  const d = fadeA(t, pl.l15Depth - 0.2);
  if (d > 0.01) { const x = 0.137, top = W.project(W.V(VX(x), VY(0), 0)), bot = W.project(W.V(VX(x), VY(-4.75), 0)), l0 = W.project(W.V(VX(0.05), VY(0), 0)), l1 = W.project(W.V(VX(0.2), VY(0), 0)), b1 = W.project(W.V(VX(0.074), VY(-4.75), 0));
    withAlpha(c, d, () => { line(c, [l0, l1], PAL.warmHi, 3, {dash: [12, 9]}); line(c, [b1, bot], PAL.warmHi, 3, {dash: [12, 9]}); arrow2(c, bot, top, PAL.warmHi); });
    K.tagBox(stage, '골짜기 깊이', (top[0] + bot[0]) / 2 + 130, (top[1] + bot[1]) / 2 + 36, {size: 28, alpha: d, color: PAL.warm}); }
  K.tagBox(stage, '밖에서 넣는 에너지', 420, 838, {size: 28, alpha: win(t, pl.l15Energy - 0.2, pl.valleyEnd), color: PAL.warm});
}
function arrow2(c, a, b, col) { line(c, [a, b], col, 5); const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l]; c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] - u[0] * 20 - u[1] * 12, b[1] - u[1] * 20 + u[0] * 12); c.lineTo(b[0] - u[0] * 20 + u[1] * 12, b[1] - u[1] * 20 - u[0] * 12); c.fillStyle = col; c.fill(); }

// ---------------------------------------------------------------------------------------------------
// helium — 에너지 자리 하나에 스핀이 반대인 둘까지(s16) → 헬륨 둘의 전자 넷(s17) → 둘은 아래, 둘은 위, 이득 0(s18)
// ---------------------------------------------------------------------------------------------------
/** 전자 공 + 스핀 화살표(위/아래) */
function electron(p, r, up, a, col = COOL) { if (a <= 0.01) return; W.ball(p, r, col, a, {rough: 0.5}); const d = up ? 1 : -1, h = r * 0.0165, th = T0 * 2.6 + (up ? 0 : 2), tl = 0.2, ax = Math.sin(tl) * Math.cos(th) * h * d, az = Math.sin(tl) * Math.sin(th) * h * d, ay = Math.cos(tl) * h * d;   // 축이 살짝 비틀거리며 돈다(그림)
  W.arrow3(new THREE.Vector3(p.x - ax, p.y - ay, p.z - az), new THREE.Vector3(p.x + ax, p.y + ay, p.z + az), r * 0.3, '#EAF4FF', a); }
let T0 = 0;
const seat = (x, y, w, a, col) => W.slab(W.V(x, y, 0), w, 26, 190, col, a, {rough: 0.75});
const LOWY = 1130, HIGHY = 815, REFY = 985, SX = 370;
function heliumScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, st = ctx.scene.start; T0 = t;
  K.headList(stage, t, [[0, '전자의 자리', '한 자리에 둘까지'], [pl.h17 - 0.2, '헬륨 원자 둘', '전자는 모두 넷'], [pl.h18 - 0.2, '남은 둘은 높은 자리로', '이득이 지워진다']]);
  const sw = sway(t, -4, 5, 9), a16 = 1 - fadeA(t, pl.h17 - 0.35, 0.4), a17 = fadeA(t, pl.h17 - 0.35, 0.4), g18 = prog(t, pl.h18 - 0.7, pl.h18 + 0.4);
  if (a16 > 0.01) {
    const inn = fadeA(t, st, 0.4) * a16, y = 1010, r = 74; W.aim(sw, 13, [540, 880]); W.reset(); const up0 = 1 - Math.pow(1 - clamp((t - st) / 0.9), 3), hv = r * 1.72;
    seat(540, y + 240 * (1 - up0), 620, inn, '#7C6A5C');
    const drop = (x, t0, up) => { const u = clamp((t - t0) / 0.65), e = u * u, yy = lerp(440, y - 13 - hv, e), b = t > t0 + 0.65 ? 26 * Math.exp(-(t - t0 - 0.65) * 5) * Math.abs(Math.sin((t - t0 - 0.65) * 9)) : 0; if (t > t0 - 0.05) electron(W.V(x, yy - b, 0), r, up, inn * smooth((t - t0) / 0.25)); };
    drop(440, pl.h16Seat - 0.7, true); drop(640, pl.h16Opp - 0.55, false);
    // 셋째: 내려오다 막혀 오른쪽 위로 튕겨 나간다
    const t3 = pl.h16Two - 0.15, hit = 0.6;
    if (t > t3) { const u = t - t3; let x = 540, yy; if (u < hit) yy = lerp(440, y - 13 - r * 3.9, Math.pow(u / hit, 2)); else { const v = u - hit; x = 540 + 400 * v; yy = y - 13 - r * 3.9 - 330 * v + 300 * v * v; } electron(W.V(x, yy, 0), r, true, inn * smooth(u / 0.2) * (1 - smooth((u - hit - 0.75) / 0.35)), '#8FA3B8'); }
    three(stage, ['slabs', 'balls', 'cyls', 'cyls2']);
    K.tagBox(stage, '에너지 자리 하나', 540, 1110, {size: 32, alpha: inn * fadeA(t, pl.h16Seat - 0.2), color: PAL.warm});
    K.tagBox(stage, '스핀 위', 225, y - 85, {size: 28, alpha: inn * fadeA(t, pl.h16Spin), color: PAL.cool}); K.tagBox(stage, '스핀 아래', 855, y - 85, {size: 28, alpha: inn * fadeA(t, pl.h16Opp + 0.1), color: PAL.cool});
    K.tagBox(stage, '셋째는 못 들어간다', 540, 1185, {size: 30, alpha: inn * fadeA(t, t3 + hit), color: PAL.border});
  }
  if (a17 > 0.01) {
    // 헬륨 원자 둘: 핵(양성자 둘·중성자 둘) + 전자 둘씩. s18 에 위로 물러나고 전자 넷이 아래 자리로 내려간다
    const near = prog(t, pl.h17Meet - 0.7, pl.h17Meet + 0.5), y = lerp(790, 560, g18), k = lerp(1, 0.5, g18), dx = lerp(285, 175, near) * lerp(1, 0.62, g18), cx = lerp(540, SX, g18);
    W.aim(sw, 13, [540, 880]); W.reset();
    const low = [pl.h18Low - 0.35, pl.h18Low - 0.1], high = [pl.h18High - 0.35, pl.h18High - 0.1];
    const HA = 78 * k, HR = 2 * dx / HA; W.molShell([cx, y], HA, HR, 0, a17 * lerp(1, 0.7, g18)); W.molDots([cx, y], HA, HR, 0, {t, n: 4500, r: lerp(2.5, 1.8, g18), a: a17 * lerp(1, 0.6, g18)});
    [-1, 1].forEach(s => W.heCore(W.V(cx + s * dx, y, 0), 15 * lerp(1, 0.65, g18), a17));
    const sA = fadeA(t, pl.h18 - 0.3, 0.5);
    seat(SX, LOWY, 420, a17 * sA, '#7C6A5C'); seat(SX, HIGHY, 420, a17 * sA, '#7C6A5C');
    for (let i = 0; i < 4; i++) {
      const s = i < 2 ? -1 : 1, up = i % 2 === 0, home = [cx + s * dx + (up ? -1 : 1) * 78 * k, y + (up ? -38 : 38) * k], hiE = i === 1 || i === 2;   // 원자마다 스핀이 반대인 둘. 칸마다도 스핀이 반대인 둘
      const T = hiE ? high[i < 2 ? 0 : 1] : low[i < 2 ? 0 : 1], q = prog(t, T, T + 0.7), ry = hiE ? HIGHY : LOWY, rr = lerp(46 * lerp(1, 0.62, g18), 42, q), tx = SX + s * 85, ty = ry - 13 - rr * 1.72;
      const spin = up, x = lerp(home[0], tx, q), yy = lerp(home[1], ty, q) - 60 * Math.sin(Math.PI * q);
      electron(W.V(x, yy, lerp(60, 0, q)), rr, spin, a17);
    }
    // 이득 기둥: 기준선에서 아래로 = 얻은 이득. 위 칸에 전자가 앉을 때마다 되돌려져 0
    const got = prog(t, low[0] + 0.6, low[1] + 0.9), lose = prog(t, high[0] + 0.6, pl.h18Lose + 0.6), gain = got - lose;
    if (sA > 0.01) { W.cyl(W.V(800, REFY - 4, 0), W.V(800, REFY + 4, 0), 62, '#8D97A6', a17 * sA, {rough: 0.6}); if (gain > 0.01) W.cyl(W.V(800, REFY + 4, 0), W.V(800, REFY + 4 + 135 * gain, 0), 40, WARM, a17 * sA, {rough: 0.55}); }
    three(stage, ['slabs', 'balls', 'cyls', 'cyls2', 'dots', 'shell']);
    const l0 = W.project(W.V(SX - 240, REFY, 0)), l1 = W.project(W.V(740, REFY, 0));
    withAlpha(c, a17 * sA, () => { line(c, [l0, l1], PAL.muted, 2.5, {dash: [12, 10]}); K.uText(stage, '떨어져 있을 때', SX + 262, REFY - 26, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so}); });
    K.tagBox(stage, '전자 2 + 전자 2 = 전자 4', 540, 1130, {size: 34, alpha: a17 * fadeA(t, pl.h17Four - 0.3) * (1 - fadeA(t, pl.h18 - 0.5)), color: PAL.cool});
    K.tagBox(stage, '헬륨', 540 - dx, 1040, {size: 28, alpha: a17 * fadeA(t, pl.h17) * (1 - fadeA(t, pl.h18 - 0.6)), color: PAL.border}); K.tagBox(stage, '헬륨', 540 + dx, 1040, {size: 28, alpha: a17 * fadeA(t, pl.h17) * (1 - fadeA(t, pl.h18 - 0.6)), color: PAL.border});
    K.uText(stage, '낮은 자리', SX, LOWY + 52, {size: 28, weight: 700, color: PAL.coolHi, align: 'center', alpha: a17 * sA, ...K.so}); K.uText(stage, '높은 자리', SX, HIGHY + 56, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', alpha: a17 * sA, ...K.so});
    K.uText(stage, '얻은 이득', 800, REFY - 60, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: a17 * sA * (1 - fadeA(t, pl.h18Lose + 0.3)), ...K.so});
    K.bigNumber(stage, '이득 0', 800, REFY - 70, {size: 54, alpha: a17 * fadeA(t, pl.h18Lose + 0.4)});
  }
}

// ---------------------------------------------------------------------------------------------------
// gas — 수소는 둘씩, 풍선 속 헬륨은 하나씩
// ---------------------------------------------------------------------------------------------------
const GH = gas(1191, 6, 0.27, 0.62, 20), GE = gas(1192, 8, 0.14, 0.8, 20);
function gasScene(stage, t, p, ctx) {
  const pl = P(ctx), u = t - ctx.scene.start, a = fadeA(t, ctx.scene.start, 0.4), yb = i => 790 + 12 * Math.sin(t * 1.1 + i * 1.7);
  K.head(stage, '그래서', '수소는 둘씩, 헬륨은 하나씩', a, a);
  W.aim(sway(t, 0, 8, 12), 6, [540, 800]); W.reset();
  const LX = 285, RX = 795, RR = 228, y0 = yb(0), y1 = yb(1);
  W.balloon(LX, y0, RR, ['#5A2E1C', '#FFB48A'], t, a); W.balloon(RX, y1, RR, ['#22394C', '#BFDCF2'], t + 2, a);
  for (let i = 0; i < GH.n; i++) { const q = GH.at(u, i), [s0, sp, s1] = GH.spin[i], th = s0 + sp * t, d = new THREE.Vector3(Math.cos(th) * Math.sin(s1 + 0.6), Math.sin(th), Math.cos(th) * Math.cos(s1 + 0.6)).normalize().multiplyScalar(0.165), c = W.V(LX + q[0] * RR, y0 - q[1] * RR, q[2] * RR * 0.8); W.ball(c.clone().add(d), 27, '#8CC4F7', a, {rough: 0.55}); W.ball(c.clone().sub(d), 27, '#8CC4F7', a, {rough: 0.55}); }
  for (let i = 0; i < GE.n; i++) { const q = GE.at(u, i); W.ball(W.V(RX + q[0] * RR, y1 - q[1] * RR, q[2] * RR * 0.8), 25, '#CFC4B2', a, {rough: 0.6}); }
  three(stage, ['balls', 'balloon', 'cyls2', 'rods']);
  K.tagBox(stage, '수소 — 둘씩', LX, 1195, {size: 32, alpha: a * fadeA(t, pl.g19H - 0.2), color: PAL.warm}); K.tagBox(stage, '헬륨 — 하나씩', RX, 1195, {size: 32, alpha: a * fadeA(t, pl.g19He - 0.2), color: PAL.border});
}

// ---------------------------------------------------------------------------------------------------
// close — 두 원자가 붙는 그림으로 돌아와 맺음 + 에너지 관이 내려간다
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, q = prog(t, pl.z20Spread - 1.0, pl.z20Spread + 1.1), C = [600, 890], R = lerp(4.6, R_EQ, q), A = lerp(88, 122, q), a = fadeA(t, st, 0.4), f = lerp(0.86, 0.36, prog(t, pl.z20Spread - 0.4, pl.z20Low + 0.5));
  W.aim(lerp(-8, 14, smooth((t - st) / 9)), 9, C); W.reset();
  mol(C, A, R, wOf(R), t, {n: 8500, r: 3.1, a, nr: 18, edge: band(520, 1300, 70)});
  three(stage, CLOUD, {rect: [0, 505, 1080, 815]});
  W.aim(8, 12, [118, 900]); W.reset(); W.tube(118, 640, 1130, f, 0.86, a, 30);
  three(stage, ['cyls', 'rings'], {rect: [40, 590, 180, 600]});
  K.uText(stage, '에너지', 118, 1188, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', alpha: a, ...K.so});
  K.closing(stage, K.fadeIn(t, pl.z20, 0.5), K.fadeIn(t, pl.z20 + 0.6, 0.5));
}

export const scenes = {hook, origin, essence, atom, overlap, between, valley: valleyScene, helium: heliumScene, gas: gasScene, close};
