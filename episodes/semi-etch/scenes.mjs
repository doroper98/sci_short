// 104 반도체 공정 4 식각 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 같은 단면 덩어리(규소 · 산화막 · 감광액 줄무늬, plan.mjs BLK — 같은 자)가 hook · wet · sheath · finish · close 를 잇는다.
// 조건 하나만 바꾼다: 습식(등방 — 틈 가장자리 밑으로 깊이만큼 둥글게) ↔ 건식 플라스마(이방 — 이온이 수직으로 내려와 곧은 벽).
// 순서: 결과(플라스마 식각 + 감광액 제거, 빨리 감기) → 감광액 틈 아래 드러난 산화막 → 蝕刻 · 1500년대 갑옷 장인의 쇠판(밀랍·바늘·산)
//       → 같은 구조의 웨이퍼 → 습식(불산, 사방으로) → 선 폭 = 막 두께면 선이 사라짐 → 위에서 아래로 한 방향 → 1970년대 건식
//       → 진공 통 · 고주파 · 플라스마(전자 · 이온 · 중성 입자) → 시스: 전자가 먼저 쌓여 음전하, 이온이 수직으로 → 바닥만 빨리 · 옆벽 보호막
//       → 이방성(습식 잔상과 겹침) → 선택비 · 끝점(빛 세기) · 산소 플라스마로 감광액 제거 → 50배 넘게 깊은 구멍 → 수십 번 되풀이 → 맺음.
// 빛나는 것(glowMat · gball · rod glow): 플라스마 빛, 이온, 전자, 산소 플라스마. 나머지(덩어리·쇠판·밀랍·약품·중성 입자·보호막)는 무광.
// 2026-12-14 규칙(three.js 정식 도구): 물체는 모두 world3d.mjs(three.js, drawThree)로 그리고, 2D 는 글·계기(자·화살표·그래프)·이름표뿐.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, HOOK, BLK, BIG, WG, PAT, wetD} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, rgba, arrow, mix, lit} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const lin = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const fa = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 1222, R3 = [0, 420, 1080, 830];
const sway = (t, a = 3, w = 0.35) => Math.sin(t * w) * a;
const CAM = (t, yaw = -16, pitch = 20) => [yaw + sway(t, 2), pitch, [540, 930]];

/** 3D 한 번 그리기: 앞에서 채운 풀을 카메라 [yaw, pitch, pivot] 로 그린다. */
function three(stage, cam, alpha = 1, rect = R3) {
  if (alpha <= 0.01) return;
  W.aim(...cam); W.draw(stage, {alpha, rect});
}
/** 2D 화살표(계기). */
function arrow2(stage, x0, y0, x1, y1, col, a = 1, w = 5, head = 16) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => arrow(stage.ctx, [x0, y0], [x1, y1], col, w, {head}));
}

// ---------------------------------------------------------------------------------------------------
// 단면 덩어리: 규소(회색) + 산화막(청, 깎인 윤곽) + 감광액 줄(호박색). G = 덩어리 자(plan.mjs BLK · BIG · HG).
// o = {G, pat, d, mode, rs(감광액 두께 배율 0..1), fall(선별 떨어짐 → [dy, a]), passiv(옆벽 보호막 px), floorFilm(바닥 막 진하기), electrode}
// ---------------------------------------------------------------------------------------------------
export const HG = {...BIG, top: 810, RH: 90, SIH: 60, D: 440};   // hook · close: 확대 덩어리를 포스터 아래로(윗면이 넓게 보이게 깊이 420)
HG.ox = HG.top + HG.RH; HG.si = HG.ox + HG.OXH;
const fp = (x, y, G = BLK) => W.px(x, y, G.D / 2);
function block(o) {
  const G = o.G || BLK, {xa, xb, ox, si, RH, OXH, SIH, D} = G, pat = o.pat, d = o.d ?? 0, mode = o.mode || 'aniso', a = o.a ?? 1;
  W.box(xa, si, xb - xa, SIH, D, PAL.siC, a, {rough: 0.7, metal: 0.1});
  if (o.electrode) W.box(xa - 40, si + SIH, xb - xa + 80, 34, D + 60, '#4A4D55', o.electrode * a, {rough: 0.5, metal: 0.5});
  W.slab({y0: ox, h: OXH, xa, xb, openings: pat.openings, d, mode, D, color: PAL.oxide, a, rough: 0.6});
  const rs = o.rs ?? 1;
  if (rs > 0.01) pat.lines.forEach((ln, i) => {
    const f = o.fall ? o.fall(i, ln) : [0, 1];
    if (f[1] <= 0.02) return;
    W.box(ln[0], ox - RH * rs + f[0], ln[1] - ln[0], RH * rs, D, PAL.resist, f[1] * a, {rough: 0.8});
  });
  // 옆벽 보호막(건식): 홈 벽 안쪽에 얇은 막(무광 회보라), 높이 = 지금 깊이
  if (o.passiv > 0.2 && d > 1) for (const [o0, o1] of pat.openings) {
    const h = Math.min(OXH, d);
    W.box(o0, ox, o.passiv, h, D - 2, PAL.passiv, a); W.box(o1 - o.passiv, ox, o.passiv, h, D - 2, PAL.passiv, a);
  }
  if (o.floorFilm > 0.02 && d > 1) for (const [o0, o1] of pat.openings) W.box(o0 + o.passiv, ox + Math.min(OXH, d) - 5, o1 - o0 - 2 * o.passiv, 5, D - 4, PAL.passiv, o.floorFilm * a);
}
/** 습식 잔상: 틈 하나 둘레의 등방 윤곽(깊이 dw)을 앞면에 점선으로. */
function ghostIso(G, op, dw, col, a) {
  if (a <= 0.02) return;
  const pts = [];
  for (let x = op[0] - dw; x <= op[1] + dw; x += 5) pts.push(W.V(x, G.ox + Math.min(G.OXH, W.depthAt(x, [op], dw, 'iso')), G.D / 2 + 2));
  for (let i = 1; i < pts.length; i += 2) W.rod(pts[i - 1], pts[i], 4, col, a, {flat: true});
}
/** 플라스마 빛(에너지, 2D lit — 3D 앞에 그려 덩어리 뒤에 놓인다): 화면 타원 (cx, cy, rx, ry), 세기 k. */
function glow2D(stage, cx, cy, rx, ry, col, hi, k, gain = 0.7) {
  if (k <= 0.02) return;
  lit(stage, c => {
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(hi, 0.5 * k)); g.addColorStop(0.45, rgba(col, 0.36 * k)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
  }, {gain});
}
/** 덩어리 위 플라스마 띠: 세계 y0 → y1 를 카메라로 비춰 타원 빛으로. */
function plasmaBand(stage, cam, G, y0, y1, col, hi, k, gain, pad = [60, 30]) {
  if (k <= 0.02) return;
  W.aim(...cam);
  const p0 = W.px(G.xa - 40, y0, 0), p1 = W.px(G.xb + 40, y1, 0), q = W.px((G.xa + G.xb) / 2, y0, -G.D / 2), r = W.px((G.xa + G.xb) / 2, y1, G.D / 2);
  const top = Math.min(p0[1], q[1]), bot = Math.max(p1[1], r[1]);
  glow2D(stage, (p0[0] + p1[0]) / 2, (top + bot) / 2, (p1[0] - p0[0]) / 2 + pad[0], (bot - top) / 2 + pad[1], col, hi, k, gain);
}
/** 바닥 높이(px): x 가 틈이면 홈 바닥, 아니면 감광액 윗면(감광액이 없으면 산화막 윗면). */
function surfaceY(x, G, pat, d, rs = 1) {
  for (const [o0, o1] of pat.openings) if (x >= o0 && x <= o1) return G.ox + Math.min(G.OXH, d);
  return G.ox - G.RH * rs;
}
/** 시스를 지나 수직으로 내려오는 이온(빛나는 짧은 줄). y0 = 시스 위 끝. 틈으로 들어간 이온은 홈 바닥에서, 나머지는 감광액 위에서 멈춘다.
 *  자리는 번호마다 한 번 정해진다(rnd) — 프레임마다 다시 고르지 않는다. */
function ionRain(t, G, pat, d, y0, k, n = 46, rs = 1, v = 620) {
  if (k <= 0.02) return;
  for (let i = 0; i < n; i++) {
    let x;
    if (i % 2 === 0 && pat.openings.length) { const o = pat.openings[(i / 2 | 0) % pat.openings.length]; x = lerp(o[0] + 8, o[1] - 8, rnd(i + 11)); }
    else x = lerp(G.xa + 10, G.xb - 10, rnd(i + 3));
    const z = (rnd(i + 41) - 0.5) * G.D * 0.8, ys = surfaceY(x, G, pat, d, rs), span = ys - y0 + 180;
    const y = y0 + ((t * v + rnd(i + 97) * span) % span);
    if (y > ys) continue;
    W.rod(W.V(x, Math.max(y0, y - 30), z), W.V(x, y, z), 4.5, PAL.ionHi, k * 0.9, {glow: true});
  }
}
/** 중성 입자(무광 작은 공): 플라스마 안과 홈 안을 떠다님. */
function neutrals(t, G, pat, d, y0, y1, k, n = 26) {
  if (k <= 0.02) return;
  for (let i = 0; i < n; i++) {
    const inTrench = i % 3 === 0 && d > 10 && pat.openings.length;
    let x, y;
    if (inTrench) {
      const o = pat.openings[(i / 3 | 0) % pat.openings.length];
      x = lerp(o[0] + 12, o[1] - 12, 0.5 + 0.45 * Math.sin(t * 1.7 + i * 2.1));
      y = G.ox + Math.min(G.OXH, d) * (0.35 + 0.3 * Math.sin(t * 1.3 + i));
    } else {
      x = lerp(G.xa, G.xb, rnd(i + 5)) + 30 * Math.sin(t * 0.9 + i * 1.3);
      y = lerp(y0, y1, rnd(i + 8)) + 14 * Math.sin(t * 1.1 + i * 0.7);
    }
    W.ball(W.V(x, y, (rnd(i + 21) - 0.5) * G.D * 0.7), 7, PAL.neutral, k, {rough: 0.8});
  }
}
/** 전자(빛나는 작은 점, 빠르게 떨림). */
function electrons(t, G, y0, y1, k, n = 30) {
  if (k <= 0.02) return;
  for (let i = 0; i < n; i++) {
    const x = lerp(G.xa, G.xb, rnd(i + 131)) + 26 * Math.sin(t * 5.3 + i * 1.9), y = lerp(y0, y1, rnd(i + 151)) + 12 * Math.sin(t * 6.1 + i * 2.3);
    W.gball(W.V(x, y, (rnd(i + 171) - 0.5) * G.D * 0.7), 3.4, PAL.elec, k);
  }
}
/** 이름표 + 끌어내는 선(선 끝 = 화면 점 p). */
function callout(stage, s, x, y, p, col, a, size = 26, o = {}) {
  if (a <= 0.01) return;
  if (p) withAlpha(stage.ctx, a, () => line(stage.ctx, [[x, y + (p[1] > y ? size * 0.7 : -size * 0.7)], [p[0], p[1]]], col, 3));
  K.tagBox(stage, s, x, y, {size, alpha: a, color: col, ...o});
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(2026-11-16 규칙): 0~0.3초 플라스마가 켜지고, 0.12~1.3초 이온이 틈으로 내려와 산화막이 곧은 벽으로 파여 규소에 닿고,
// 1.3~1.95초 산소 플라스마로 바뀌어 감광액이 타 없어진다(식각 한 번의 빨리 감기). 2.4~2.9초 플라스마가 꺼지고 결과가 머문다.
// s01 끝에서 처음 상태(감광액 줄무늬 + 온전한 산화막)로 되감고 포스터가 머리글로 접히며, s02 가 감광액 틈 아래 드러난 산화막을 짚는다.
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, p, ctx) {
  const pl = P(ctx), G = HG, pat = PAT.big, q = prog(t, pl.morph[0], pl.morph[1]), back = prog(t, pl.morph[0] - 0.2, pl.morph[0] + 0.9);
  const e = lin(t, HOOK.etch[0], HOOK.etch[1]) * (1 - back), ash = prog(t, HOOK.strip[0], HOOK.strip[1]) * (1 - back);
  const on = fa(t, HOOK.glow[0], HOOK.glow[1] - HOOK.glow[0]) * (1 - prog(t, HOOK.off[0], HOOK.off[1]));
  const ox = prog(t, HOOK.strip[0] - 0.1, HOOK.strip[0] + 0.25);   // 식각 기체 플라스마(보라) → 산소 플라스마(청)
  const cam = CAM(t, -14, 36);
  // 0초 그림 위(포스터 띠 아래)까지 덮는 플라스마 빛 — 결과 먼저의 가장 큰 변화(빛 = 에너지, 2.9초에 꺼짐)
  // 두 전극 사이를 채운 플라스마(웨이퍼 위 전체 폭): 세로 결의 빛 + 웨이퍼 바로 위가 가장 밝다
  if (on > 0.02) {
    const pc = mix(PAL.plasma, PAL.oxy, ox), ph = mix(PAL.plasmaHi, '#E4F0FF', ox);
    lit(stage, c => {
      const g = c.createLinearGradient(0, 430, 0, 860);
      g.addColorStop(0, rgba(pc, 0)); g.addColorStop(0.35, rgba(pc, 0.32 * on)); g.addColorStop(0.8, rgba(ph, 0.42 * on)); g.addColorStop(1, rgba(pc, 0));
      c.fillStyle = g; c.fillRect(0, 430, 1080, 430);
    }, {gain: 0.6});
  }
  plasmaBand(stage, cam, G, G.top - 300, G.top + 40, mix(PAL.plasma, PAL.oxy, ox), mix(PAL.plasmaHi, '#E4F0FF', ox), on * 1.3, 0.8, [170, 110]);
  W.reset();
  block({G, pat, d: G.OXH * e, mode: 'aniso', rs: 1 - ash, passiv: 4 * e * (1 - ash)});
  ionRain(t, G, pat, G.OXH * e, G.top - 120, on * (1 - ox), 40, 1 - ash, 700);
  three(stage, cam);
  K.uText(stage, back > 0.05 ? '되감기' : '빨리 감기', 1020, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'right', alpha: fa(t, 0.3, 0.3) * (1 - fa(t, pl.h2, 0.4)), ...K.so});
  // s02: 감광액 → 틈 → 드러난 산화막
  W.aim(...cam);
  const L = pat.lines[1], pRes = fp((L[0] + L[1]) / 2, G.ox - G.RH, G), op = pat.openings[1], pGap = fp((op[0] + op[1]) / 2, G.ox + 6, G);
  callout(stage, '감광액', pRes[0], 690, pRes, PAL.resist, fa(t, pl.h2Resist, 0.4), 28);
  const aGap = fa(t, pl.h2Gap, 0.4);
  if (aGap > 0.01) pat.openings.forEach(([o0, o1]) => { const a = fp((o0 + o1) / 2, G.ox - G.RH - 70, G); arrow2(stage, a[0], a[1] - 40, a[0], a[1] + 40, PAL.coolHi, aGap, 6, 18); });
  callout(stage, '드러난 산화막', pGap[0] + 150, 1196, pGap, PAL.oxideHi, fa(t, pl.h2Ox, 0.4), 28);
  callout(stage, '규소', 170, 1196, null, PAL.siTop, fa(t, pl.h2Ox + 0.3, 0.4), 26);
  K.posterTitle(stage, q, 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — ① 蝕刻(좀먹을 식 · 새길 각): 산으로 판 홈이 있는 쇠판 ② 1500년대 초 갑옷 장인: 쇠판 + 밀랍 → 바늘로 긁음
//          ③ 산성 용액: 밀랍이 덮인 곳은 남고 긁혀 드러난 쇠만 녹아 홈 ④ 같은 구조 — 밀랍 → 감광액, 쇠판 → 산화막
// ---------------------------------------------------------------------------------------------------
const PLT = {xa: 150, xb: 930, top: 840, H: 100, WX: 16, D: 300};
const SCR = [270, 430, 610, 770].map(x => [x, x + 26]);   // 바늘이 긁은 줄(밀랍의 틈)
function ironPlate(t, pl, o) {
  const {xa, xb, top, H, WX, D} = PLT;
  const bite = o.bite ?? 0;
  W.slab({y0: top, h: H, xa, xb, openings: o.openings, d: bite, mode: 'iso', D, color: PAL.iron, a: o.a, rough: 0.55, metal: 0.35});
  // 밀랍: 긁힌 줄 사이 조각, 긁는 중인 줄은 아직 긁지 않은 뒤쪽만 남음
  if (o.wax > 0.01) {
    const th = WX * o.wax, cuts = SCR.map((c, i) => ({c, s: o.scr ? o.scr[i] : 1}));
    let x = xa;
    for (const {c, s} of cuts) {
      W.box(x, top - th, c[0] - x, th, D, PAL.wax, o.a, {rough: 0.9});
      if (s < 0.999) { const L = D * (1 - s); W.box(c[0], top - th, c[1] - c[0], th, L, PAL.wax, o.a, {rough: 0.9, z: -D / 2 + L / 2}); }
      x = c[1];
    }
    W.box(x, top - th, xb - x, th, D, PAL.wax, o.a, {rough: 0.9});
  }
}
function origin(stage, t, p, ctx) {
  const pl = P(ctx), s2 = pl.o4 - 0.3, s4 = pl.morphOx[0];
  K.headList(stage, t, [[pl.o3 - 0.2, '이름의 뜻', '식각(蝕刻)'], [pl.o4 - 0.2, '1500년대 초 · 독일', '갑옷 장인의 쇠판'], [pl.o6 - 0.2, '같은 구조', '웨이퍼의 식각']]);
  const cam = [-18 + sway(t, 2), 22, [540, 900]];
  const aA = 1 - fa(t, s2, 0.4), aB = fa(t, s2 + 0.05, 0.4) * (1 - fa(t, s4, 0.5)), aC = fa(t, s4 + 0.1, 0.5);
  if (aA > 0.01) {
    // 산으로 판 홈이 이미 있는 쇠판(결과)
    W.reset(); ironPlate(t, pl, {openings: SCR, bite: 34, wax: 0, a: 1});
    three(stage, cam, aA);
    [['蝕', '좀먹을 식', pl.o3Eat, PAL.ironHi], ['刻', '새길 각', pl.o3Carve, PAL.warmHi]].forEach(([g, k, t0, col], i) => {
      const x = 360 + i * 360, al = aA * fa(t, t0 - 0.1, 0.3);
      if (al < 0.01) return;
      withAlpha(stage.ctx, al, () => {
        K.uText(stage, g, x, 560, {role: 'display', weight: 700, size: 104, color: col, align: 'center', ...K.so});
        K.uText(stage, k, x, 650, {size: 34, weight: 700, color: PAL.ink, align: 'center', ...K.so});
      });
    });
    K.tagBox(stage, '약품으로 새긴 홈', 540, 1150, {size: 28, alpha: aA * fa(t, pl.o3Chem), color: PAL.ironHi});
  }
  if (aB > 0.01) {
    const wax = prog(t, pl.o4Wax - 0.3, pl.o4Wax + 0.5);
    const scr = pl.scratch.map(([a, b]) => lin(t, a, b));
    const acid = prog(t, pl.acidIn[0], pl.acidIn[1]) * (1 - prog(t, pl.acidOut[0], pl.acidOut[1]));
    const bite = 40 * lin(t, pl.bite[0], pl.bite[1]);
    W.reset();
    ironPlate(t, pl, {openings: SCR, bite, wax, scr, a: 1});
    // 바늘: 지금 긁는 줄 위에서 앞 → 뒤로
    const k = pl.scratch.findIndex(([a, b]) => t >= a - 0.1 && t <= b + 0.05);
    if (k >= 0) {
      const s = lin(t, ...pl.scratch[k]), x = (SCR[k][0] + SCR[k][1]) / 2, z = lerp(PLT.D / 2 - 10, -PLT.D / 2 + 10, s);
      W.rod(W.V(x, PLT.top - 2, z), W.V(x + 60, PLT.top - 190, z + 40), 5, '#C8CCD2', 1, {rough: 0.35, metal: 0.6});
    }
    // 산성 용액: 판을 덮는 반투명 층(무광)
    if (acid > 0.01) W.box(PLT.xa - 40, PLT.top - 70, PLT.xb - PLT.xa + 80, 70 + PLT.H * 0.2, PLT.D + 40, PAL.acid, 0.32 * acid, {bias: 3});
    three(stage, cam, aB);
    W.aim(...cam);
    const pw = fp(220, PLT.top - 10), pi = fp(200, PLT.top + 60);
    K.tagBox(stage, '밀랍', pw[0], 720, {size: 26, alpha: aB * fa(t, pl.o4Wax), color: PAL.waxHi});
    K.tagBox(stage, '쇠판', pi[0], 1150, {size: 26, alpha: aB * fa(t, pl.o4Plate), color: PAL.ironHi});
    K.tagBox(stage, '산성 용액', 860, 720, {size: 26, alpha: aB * acid, color: PAL.acid});
    const pK = fp(SCR[1][1] + 70, PLT.top - 8), pB = fp((SCR[2][0] + SCR[2][1]) / 2, PLT.top + 30);
    K.tagBox(stage, '덮인 곳: 남음', pK[0], 640, {size: 26, alpha: aB * fa(t, pl.o5Keep) * (1 - fa(t, s4 - 0.4)), color: PAL.waxHi});
    K.tagBox(stage, '드러난 쇠: 녹음', pB[0], 1150, {size: 26, alpha: aB * fa(t, pl.o5Melt) * (1 - fa(t, s4 - 0.4)), color: PAL.ironHi});
  }
  if (aC > 0.01) {
    // 같은 구조: 밀랍 → 감광액, 쇠판 → 산화막(+ 아래 규소). 깎을 곳 = 틈으로 드러난 막(화살표). 어떻게 깎이는지는 다음 장면부터.
    W.reset();
    block({pat: PAT.dry, d: 0, a: 1});
    const cam2 = CAM(t, -16, 20);
    three(stage, cam2, aC);
    W.aim(...cam2);
    const pr = fp((PAT.dry.lines[1][0] + PAT.dry.lines[1][1]) / 2, BLK.ox - BLK.RH), po = fp(BLK.xa + 30, BLK.ox + 40);
    K.tagBox(stage, '밀랍 → 감광액', pr[0] + 40, 640, {size: 28, alpha: aC * fa(t, pl.o6Resist), color: PAL.resist});
    if (aC * fa(t, pl.o6Resist) > 0.01) withAlpha(stage.ctx, aC * fa(t, pl.o6Resist), () => line(stage.ctx, [[pr[0] + 40, 662], [pr[0], pr[1] - 6]], PAL.resist, 3));
    K.tagBox(stage, '쇠판 → 산화막', po[0] + 80, 1150, {size: 28, alpha: aC * fa(t, pl.o6Same), color: PAL.oxideHi});
    const aF = aC * fa(t, pl.o6Film, 0.3);
    if (aF > 0.01) PAT.dry.openings.forEach(([o0, o1]) => { const a = fp((o0 + o1) / 2, BLK.ox - BLK.RH - 50); arrow2(stage, a[0], a[1] - 40, a[0], a[1] + 30, PAL.coolHi, aF, 5, 16); });
  }
}

// ---------------------------------------------------------------------------------------------------
// wet — 불산 용액(무광 반투명)이 덮고, 틈마다 홈이 사방으로 같은 빠르기로 자란다(등방): 아래로 d 면 옆(감광액 가장자리 밑)으로도 d.
// s09: 선 폭 = 막 두께(84 px)인 무늬로 바꿔 같은 식각 → 선 가운데 막까지 녹아(d = √(h² + (폭/2)²)) 감광액이 떨어진다.
// s10: 처음 무늬로 돌아와, 위에서 아래로 한 방향의 화살표.
// ---------------------------------------------------------------------------------------------------
function wet(stage, t, p, ctx) {
  const pl = P(ctx), G = WG;
  K.headList(stage, t, [[pl.w7 - 0.2, '습식 식각', '불산 용액에 담금'], [pl.w9 - 0.2, '선이 가늘어지면', '습식 식각의 한계'], [pl.w10 - 0.2, '필요한 것', '위에서 아래로 한 방향']]);
  const cam = CAM(t, -10, 13);
  const swap = prog(t, pl.thinSwap[0], pl.thinSwap[1]), back = prog(t, pl.w10 - 0.3, pl.w10 + 0.4);
  const bath = prog(t, pl.wetIn[0], pl.wetIn[1]) * (1 - back);
  const aWide = 1 - swap, aThin = swap * (1 - back), aDry = back;
  const dW = wetD(t, pl.wetEtch, pl.wetDmax), dT = wetD(t, pl.thinEtch, pl.thinDmax);
  W.reset();
  if (aWide > 0.01) block({G, pat: PAT.wide, d: dW, mode: 'iso', a: aWide});
  if (aThin > 0.01) {
    const tg = pl.thinGone;
    block({G, pat: PAT.thin, d: dT, mode: 'iso', a: aThin, fall: () => { const s = clamp((t - tg) / 0.9); return [G.OXH * 1.1 * s * s, 1 - smooth(clamp((t - tg - 0.5) / 0.6))]; }});
  }
  if (aDry > 0.01) block({G, pat: PAT.wide, d: 0, a: aDry});
  // 용액: 감광액과 틈을 덮는 얇은 반투명 층(무광) — 앞면의 단면은 가리지 않는다
  if (bath > 0.01) W.box(G.xa - 30, G.ox - G.RH - 50, G.xb - G.xa + 60, G.RH + 50, G.D + 40, PAL.acid, (0.07 + 0.1 * (1 - fa(t, pl.w7Every + 0.5, 0.6))) * bath, {bias: 3});
  three(stage, cam);
  W.aim(...cam);
  // 자(계기): 가운데 선의 오른쪽 틈 가장자리에서 — 아래로 d, 옆으로 d(같은 길이)
  const o = PAT.wide.openings[1], aR = aWide * fa(t, pl.w7Down, 0.3), aS = aWide * fa(t, pl.w7Side, 0.3);
  const dd = Math.min(G.OXH, dW);
  if (aR > 0.01 && dW > 2) {
    const a0 = fp(o[0] + 22, G.ox, G), a1 = fp(o[0] + 22, G.ox + dd, G);
    arrow2(stage, a0[0], a0[1], a1[0], a1[1], PAL.coolHi, aR, 5, 14);
    callout(stage, '아래로 d', a1[0] + 110, 1196, [a1[0] + 4, a1[1] - 6], PAL.coolHi, aR, 28);
  }
  if (aS > 0.01 && dW > 2) {
    const b0 = fp(o[0], G.ox + 8, G), b1 = fp(o[0] - dW, G.ox + 8, G);
    arrow2(stage, b0[0], b0[1], b1[0], b1[1], PAL.warmHi, aS, 5, 14);
    callout(stage, '옆으로도 d', b1[0] - 60, 680, [(b0[0] + b1[0]) / 2, b0[1] - 8], PAL.warmHi, aS, 28);
  }
  // 계기: 남은 선 폭(가운데 선의 산화막 윗면) — 처음 300 → 300 − 2d
  const aM = aWide * fa(t, pl.w8Line, 0.4);
  if (aM > 0.01) {
    const lw = 300, left = Math.max(0, lw - 2 * dW), x0 = 330, x1 = 750, y = 470;
    K.unlitRect(stage, x0 - 200, y - 24, x1 - x0 + 330, 48, 1);
    withAlpha(stage.ctx, aM, () => {
      stage.ctx.fillStyle = rgba('#141416', 0.85); stage.ctx.fillRect(x0 - 10, y - 18, x1 - x0 + 20, 36);
      stage.ctx.fillStyle = PAL.oxideHi; stage.ctx.fillRect(x0, y - 9, (x1 - x0) * left / lw, 18);
    });
    K.uText(stage, '남은 선 폭', x0 - 20, y, {size: 28, weight: 700, color: PAL.ink, align: 'right', alpha: aM, ...K.so});
    K.uText(stage, `${Math.round(100 * left / lw)}%`, x1 + 20, y, {size: 30, weight: 700, color: PAL.oxideHi, align: 'left', alpha: aM, ...K.so});
  }
  K.tagBox(stage, '불산 용액', 880, 600, {size: 26, alpha: bath * fa(t, pl.w7Hf) * (1 - fa(t, pl.w8 - 0.3)), color: PAL.acid});
  callout(stage, '둥근 홈', 300, 1196, fp(PAT.wide.openings[0][0] - 30, G.ox + 50, G), PAL.oxideHi, aWide * fa(t, pl.w8Round) * (1 - fa(t, pl.w8Line - 0.2)), 28);
  K.note(stage, '빨리 감기', 1020, 1230, {alpha: (aWide + aThin) * fa(t, pl.wetEtch[0]) * (1 - back), align: 'right', size: 24});
  // s09: 선 폭 = 막 두께
  const aTh = aThin * fa(t, pl.w9Thin, 0.4);
  if (aTh > 0.01) {
    const L = PAT.thin.lines[2], a0 = fp(L[0], G.ox - G.RH - 14, G), a1 = fp(L[1], G.ox - G.RH - 14, G);
    withAlpha(stage.ctx, aTh * (1 - fa(t, pl.thinGone, 0.3)), () => {
      line(stage.ctx, [[a0[0], a0[1] - 10], [a0[0], a0[1]], [a1[0], a1[1]], [a1[0], a1[1] - 10]], PAL.warmHi, 4, {cap: 'butt'});
    });
    K.tagBox(stage, '선 폭 = 막 두께', 540, 600, {size: 30, alpha: aTh, color: PAL.warm});
  }
  K.tagBox(stage, '선이 남지 않음', 540, 1196, {size: 30, alpha: aThin * fa(t, pl.thinGone + 0.3), color: PAL.warmHi});
  // s10: 위에서 아래로 한 방향 — 틈마다 곧은 화살표
  const aD = aDry * fa(t, pl.w10Top, 0.4);
  if (aD > 0.01) PAT.wide.openings.forEach(([o0, o1]) => {
    const a = fp((o0 + o1) / 2, G.ox - 330, G), b = fp((o0 + o1) / 2, G.ox + G.OXH * 0.7, G);
    arrow2(stage, a[0], a[1], b[0], b[1], PAL.coolHi, aD, 7, 20);
  });
}

// ---------------------------------------------------------------------------------------------------
// plasma — 진공 통(반투명 관) · 위아래 전극 · 아래 전극 위 웨이퍼 · 기체 들어오는 관 · 고주파 전원.
// 기체 분자(두 공)가 들어와 떠다니다, 고주파가 걸리면 쪼개지고 플라스마가 빛난다. s13: 전자 · 이온 · 중성 입자.
// ---------------------------------------------------------------------------------------------------
const CH = {cx: 540, y0: 560, y1: 1110, R: 330, eTop: 640, eBot: 1010};
// 이름표가 짚는 입자 — 번호를 한 번만 고른다(프레임마다 가장 가까운 것을 다시 고르지 않는다).
const pick = (n, key, ok) => { let b = -1, bv = -1; for (let i = 0; i < n; i++) if (ok(i) && key(i) > bv) { bv = key(i); b = i; } return b; };
const TAG_E = pick(40, i => 1 - rnd(i + 71), i => rnd(i + 72) > 0.2 && rnd(i + 72) < 0.6);   // 왼쪽 위의 전자
const TAG_I = pick(26, i => rnd(i + 51), i => rnd(i + 52) < 0.45);                           // 오른쪽 위의 이온
const TAG_N = pick(18, i => rnd(i + 1), i => rnd(i + 2) > 0.55);                              // 오른쪽 아래의 중성 입자
function chamber(t, pl) {
  const {cx, y0, y1, R, eTop, eBot} = CH, mid = (y0 + y1) / 2;
  W.tube(W.V(cx, mid, 0), R, y1 - y0, '#9AA4B0', 0.12);
  W.disc(W.V(cx, y0, 0), R, 8, '#5A5E66', 0.9, [0, 0, 0], {rough: 0.5, metal: 0.4});
  W.disc(W.V(cx, y1, 0), R, 8, '#5A5E66', 0.9, [0, 0, 0], {rough: 0.5, metal: 0.4});
  W.disc(W.V(cx, eTop, 0), R * 0.8, 18, '#6C7078', 1, [0, 0, 0], {rough: 0.45, metal: 0.5});
  W.disc(W.V(cx, eBot, 0), R * 0.8, 24, '#6C7078', 1, [0, 0, 0], {rough: 0.45, metal: 0.5});
  W.disc(W.V(cx, eBot - 15, 0), R * 0.62, 6, PAL.siC, 1, [0, 0, 0], {rough: 0.4, metal: 0.3});
  W.disc(W.V(cx, eBot - 19, 0), R * 0.62, 2, PAL.oxide, 1, [0, 0, 0], {rough: 0.5, metal: 0.1});
  // 기체 관(오른쪽 위)과 고주파 선(아래 전극 → 전원 상자)
  W.rod(W.V(cx + R + 150, eTop + 70, 0), W.V(cx + R - 4, eTop + 70, 0), 22, '#7D838C', 1, {rough: 0.5, metal: 0.4});
  W.rod(W.V(cx, eBot + 12, 0), W.V(cx, y1 + 70, 0), 8, '#B08A50', 1, {rough: 0.5, metal: 0.5});
  W.box(cx - 70, y1 + 70, 140, 50, 90, '#3E4148', 1, {rough: 0.6});
}
function chamberParticles(t, pl, gasK, split, glow) {
  const {cx, R, eTop, eBot} = CH, out = {};
  for (let i = 0; i < 18; i++) {
    // 기체 분자: 관에서 들어와(gasK) 통 안 자리로, 고주파 뒤 둘로 쪼개짐(split)
    const enter = clamp((gasK * 18 - i) / 3);
    if (enter <= 0.01) continue;
    const hx = cx + (rnd(i + 1) - 0.5) * R * 1.3, hy = lerp(eTop + 60, eBot - 70, rnd(i + 2)), hz = (rnd(i + 3) - 0.5) * R * 1.1;
    const sx = lerp(cx + R + 120, hx, smooth(enter)) + 14 * Math.sin(t * 1.3 + i), sy = lerp(eTop + 70, hy, smooth(enter)) + 10 * Math.sin(t * 1.1 + i * 2);
    const sep = 7 + 30 * split, ang = i * 1.7 + t * 0.6;
    const pa = W.V(sx + Math.cos(ang) * sep, sy + Math.sin(ang) * sep * 0.5, hz), pb = W.V(sx - Math.cos(ang) * sep, sy - Math.sin(ang) * sep * 0.5, hz);
    W.ball(pa, 10, PAL.neutral, 1, {rough: 0.8}); W.ball(pb, 8, PAL.neutralHi, 1, {rough: 0.8});
    if (split < 0.3) W.rod(pa, pb, 4, '#9AA49A', 1 - split * 3);
    if (i === TAG_N) out.neutral = pa;
  }
  if (glow > 0.02) {
    for (let i = 0; i < 26; i++) {   // 이온(빛나는 보라 공)
      const p = W.V(cx + (rnd(i + 51) - 0.5) * R * 1.3 + 16 * Math.sin(t * 1.6 + i), lerp(eTop + 50, eBot - 60, rnd(i + 52)) + 12 * Math.sin(t * 1.9 + i), (rnd(i + 53) - 0.5) * R);
      W.gball(p, 8, PAL.ion, glow); if (i === TAG_I) out.ion = p;
    }
    for (let i = 0; i < 40; i++) {   // 전자(작고 빠름)
      const p = W.V(cx + (rnd(i + 71) - 0.5) * R * 1.4 + 30 * Math.sin(t * 6.3 + i * 1.7), lerp(eTop + 40, eBot - 40, rnd(i + 72)) + 22 * Math.sin(t * 7.1 + i), (rnd(i + 73) - 0.5) * R);
      W.gball(p, 3.6, PAL.elec, glow); if (i === TAG_E) out.elec = p;
    }
  }
  return out;
}
function plasma(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.p11 - 0.2, '1970년대부터', '건식 플라스마 식각'], [pl.p12 - 0.2, '식각 장비', '진공 통 속 플라스마'], [pl.p13 - 0.2, '플라스마 속', '전자 · 이온 · 중성 입자']]);
  const gasK = lin(t, pl.gasIn[0], pl.gasIn[1] + 0.8), split = prog(t, pl.p12Split - 0.1, pl.p12Split + 0.7), glow = prog(t, pl.glowOn[0], pl.glowOn[1]);
  const cam = [-12 + sway(t, 2), 16, [540, 860]];
  W.aim(...cam);
  { // 플라스마 빛: 두 전극 사이(2D lit 타원, 3D 앞에 — 관·전극이 그 위에 그려진다)
    const c0 = W.px(CH.cx, (CH.eTop + CH.eBot) / 2, 0), r = W.px(CH.cx + CH.R * 0.8, (CH.eTop + CH.eBot) / 2, 0), tp = W.px(CH.cx, CH.eTop + 20, 0);
    glow2D(stage, c0[0], c0[1], r[0] - c0[0], c0[1] - tp[1] + 20, PAL.plasma, PAL.plasmaHi, glow * (0.9 + 0.1 * Math.sin(t * 3)), 0.7);
  }
  W.reset();
  chamber(t, pl);
  const got = chamberParticles(t, pl, gasK, split, glow);
  three(stage, cam);
  W.aim(...cam);
  K.tagBox(stage, '약품 대신 기체', 540, 470, {size: 28, alpha: fa(t, pl.p11Gas) * (1 - fa(t, pl.p12 - 0.3)), color: PAL.neutralHi});
  K.tagBox(stage, '진공 통', 160, 560, {size: 26, alpha: fa(t, pl.p12Vac), color: PAL.muted});
  K.tagBox(stage, '플루오린 기체', 930, 560, {size: 26, alpha: fa(t, pl.p12F) * (1 - fa(t, pl.p13 - 0.3)), color: PAL.neutralHi});
  const rf = W.px(CH.cx + 100, CH.y1 + 95, 0);
  K.tagBox(stage, '고주파 13.56 MHz', Math.min(930, rf[0] + 150), Math.min(1210, rf[1]), {size: 26, alpha: fa(t, pl.p12Rf), color: PAL.warmHi});
  const we = W.px(CH.cx - CH.R * 0.7, CH.eBot - 10, 0);
  K.tagBox(stage, '웨이퍼', Math.max(110, we[0] - 40), we[1] + 70, {size: 26, alpha: fa(t, pl.p11Dry), color: PAL.oxideHi});
  K.tagBox(stage, '플라스마', 930, 820, {size: 28, alpha: fa(t, pl.p12Glow) * (1 - fa(t, pl.p13 - 0.3)), color: PAL.plasmaHi});
  // s13: 같은 입자 하나씩을 이름표가 짚는다(번호는 위에서 한 번 정함)
  const pt = v => v ? W.project(v) : null;
  callout(stage, '전자 (−)', 120, 690, pt(got.elec), PAL.elec, fa(t, pl.p13E, 0.3), 28);
  callout(stage, '이온 (+)', 965, 790, pt(got.ion), PAL.ion, fa(t, pl.p13Ion, 0.3), 28);
  callout(stage, '중성 입자', 955, 960, pt(got.neutral), PAL.neutralHi, fa(t, pl.p13N, 0.3), 28);
}

// ---------------------------------------------------------------------------------------------------
// sheath — 확대(BIG): 위쪽 플라스마(빛), 그 아래 어두운 층(시스), 웨이퍼 단면 덩어리, 아래 전극.
// s14: 빠른 전자가 먼저 전극 쪽에 쌓여(−) 음전하 → 이온이 수직으로 끌려 내려옴. s15: 바닥만 빨리 깎임(따라가는 이온 하나 — 번호 고정),
// s16: 옆벽 보호막이 쌓이고 바닥 막은 이온이 걷어 냄. s17: 습식 잔상(점선)과 겹쳐 보는 곧은 벽 — 이방성.
// ---------------------------------------------------------------------------------------------------
const SH = {p0: 470, p1: 610};   // 플라스마 띠(세계 y) — 아래 끝 610 이 시스 위 끝, 시스 = 610 → 감광액 윗면(BIG.top 720)
const TRACK_OP = 1;              // 따라가는 이온이 드는 홈(번호 고정)
function sheathTrack(t, pl, d) {
  const G = BIG, o = PAT.big.openings[TRACK_OP], x = (o[0] + o[1]) / 2 + 10, z = G.D / 2 - 30;
  const h = pl.trackHits.find(h => t <= h + 0.05 && t >= h - pl.trackFall);   // 바닥에 닿는 시각 = plan 의 trackHits(소리와 같은 값)
  if (h === undefined) return null;
  const s = clamp((t - (h - pl.trackFall)) / pl.trackFall), yB = G.ox + Math.min(G.OXH, d), y = lerp(SH.p1, yB, s * s);
  return {p: W.V(x, y, z), x, z, y};
}
const ROW = 655;   // 이름표 줄(화면 y): 시스 높이 — 덩어리와 플라스마 사이
function sheath(stage, t, p, ctx) {
  const pl = P(ctx), G = BIG, pat = PAT.big;
  K.headList(stage, t, [[pl.s14 - 0.2, '시스(sheath)', '전자가 먼저, 이온은 수직으로'], [pl.s15 - 0.2, '이온 + 중성 입자', '바닥만 빨리 깎임'], [pl.s16 - 0.2, '옆벽 보호막', '옆은 막고 바닥은 걷어 냄'], [pl.s17 - 0.2, '이방성', '홈의 벽이 곧게']]);
  const cam = CAM(t, -12, 14);
  const d = G.OXH * pl.dryDmax * lin(t, pl.dryEtch[0], pl.dryEtch[1]);
  const ionK = fa(t, pl.ionOn, 0.4), pas = 6 * prog(t, pl.passiv[0], pl.passiv[1]);
  const floor = fa(t, pl.s16Floor - 0.2, 0.3) * (1 - fa(t, pl.s16Clear + 0.2, 0.6));
  const ghost = fa(t, pl.s17Dir - 0.1, 0.4);
  plasmaBand(stage, cam, G, SH.p0, SH.p1, PAL.plasma, PAL.plasmaHi, 1, 0.7);
  W.reset();
  block({G, pat, d, mode: 'aniso', passiv: pas, floorFilm: floor, electrode: 1});
  electrons(t, G, SH.p0 + 10, SH.p1 - 10, 1, 26);
  // s14: 빠른 전자가 시스를 지나 전극 쪽으로(음전하가 쌓이기 전까지만 많이)
  const eDown = fa(t, pl.negBuild[0], 0.3) * (1 - fa(t, pl.negBuild[1], 0.6));
  if (eDown > 0.02) for (let i = 0; i < 16; i++) {
    const x = lerp(G.xa, G.xb, rnd(i + 301)), z = (rnd(i + 302) - 0.5) * G.D * 0.8, span = G.top - SH.p1;
    const y = SH.p1 + ((t * 900 + rnd(i + 303) * span * 2) % (span * 2));
    if (y < G.top) W.gball(W.V(x, y, z), 3.6, PAL.elec, eDown);
  }
  neutrals(t, G, pat, d, SH.p0 + 10, SH.p1 - 10, fa(t, pl.s14 - 0.3), 24);
  ionRain(t, G, pat, d, SH.p1, ionK, 44);
  const tr = sheathTrack(t, pl, d);
  if (tr && ionK > 0.05) W.rod(W.V(tr.x, Math.max(SH.p1, tr.y - 40), tr.z), tr.p, 7, PAL.ionHi, 1, {glow: true});
  ghostIso(G, pat.openings[0], d, PAL.warmHi, ghost * 0.95);
  three(stage, cam);
  W.aim(...cam);
  // 계기: 전극의 음전하(−) — 전극 앞면을 따라 하나씩 늘어남(s16 에서 거둠)
  const nNeg = Math.round(12 * prog(t, pl.negBuild[0], pl.negBuild[1])), aNeg = 1 - fa(t, pl.s16 - 0.2, 0.4);
  for (let i = 0; i < nNeg && aNeg > 0.01; i++) {
    const q = W.px(G.xa - 20 + (G.xb - G.xa + 40) * (i + 0.5) / 12, G.si + G.SIH + 17, G.D / 2 + 30);
    K.uText(stage, '−', q[0], q[1], {size: 40, weight: 700, color: PAL.elec, align: 'center', alpha: aNeg, ...K.so});
  }
  const pe = W.px(G.xa - 40, G.si + G.SIH + 17, G.D / 2 + 30);
  K.tagBox(stage, '전극 (−)', Math.max(110, pe[0] + 70), Math.min(1215, pe[1] + 46), {size: 26, alpha: fa(t, pl.s14Elec) * aNeg, color: PAL.elec});
  const a14 = 1 - fa(t, pl.s15 - 0.3, 0.3);
  K.tagBox(stage, '플라스마', 930, 440, {size: 26, alpha: fa(t, pl.s14), color: PAL.plasmaHi});
  K.tagBox(stage, '시스', 975, ROW, {size: 26, alpha: fa(t, pl.s14 + 0.2) * a14, color: PAL.muted});
  K.tagBox(stage, '이온 (+) · 수직으로', 230, ROW, {size: 26, alpha: ionK * fa(t, pl.s14Vert) * a14, color: PAL.ion});
  // s15: 바닥 / 옆벽, s16: 보호막 / 바닥 막, s17: 습식 잔상 · 이방성
  const o0 = pat.openings[0], o1 = pat.openings[TRACK_OP];
  const pFloor = fp((o1[0] + o1[1]) / 2, G.ox + d - 4, G), pWall = fp(o0[0] + 3, G.ox + d * 0.5, G);
  const a15 = fa(t, pl.s15Hit) * (1 - fa(t, pl.s16 - 0.3)), a15w = fa(t, pl.s15Wall) * (1 - fa(t, pl.s16 - 0.3));
  callout(stage, '바닥: 빨리 깎임', 790, ROW, pFloor, PAL.oxideHi, a15, 26);
  callout(stage, '옆벽: 거의 그대로', 250, ROW, pWall, PAL.ink, a15w, 26);
  const a16 = fa(t, pl.s16Film) * (1 - fa(t, pl.s17 - 0.3)), a16f = fa(t, pl.s16Floor) * (1 - fa(t, pl.s17 - 0.3));
  callout(stage, '옆벽 보호막', 250, ROW, pWall, PAL.ink, a16, 26);
  callout(stage, '바닥 막: 이온이 걷어 냄', 770, ROW, pFloor, PAL.ink, a16f, 26);
  const gl = fp(o0[0] - d * 0.7, G.ox + d * 0.7, G);
  callout(stage, '습식이라면', 230, ROW, gl, PAL.warmHi, ghost * (1 - fa(t, pl.s17End, 0.4)), 26);
  K.tagBox(stage, '이방성', 790, ROW, {size: 34, alpha: fa(t, pl.s17Name), color: PAL.coolHi, role: 'display'});
}

// ---------------------------------------------------------------------------------------------------
// finish — s18 식각 빠르기 막대(산화막 빨리 · 감광액 · 규소 느리게) → s19 홈이 규소에 닿음 → 플라스마 빛의 한 가지 색(그래프)이 약해짐 →
// 끝점에서 플라스마 꺼짐 → s20 산소 플라스마로 감광액이 타 날아감(작은 기체 방울) → 산화막 무늬만.
// ---------------------------------------------------------------------------------------------------
function finish(stage, t, p, ctx) {
  const pl = P(ctx), G = BIG, pat = PAT.big;
  K.headList(stage, t, [[pl.f18 - 0.2, '선택비', '산화막만 빨리 깎는 기체'], [pl.f19 - 0.2, '끝점', '플라스마 빛으로 안다'], [pl.f20 - 0.2, '감광액 제거', '산소 플라스마로 태움']]);
  const cam = CAM(t, -12, 14);
  const d = G.OXH * lerp(pl.dryDmax, 1.0, lin(t, pl.finEtch[0], pl.finEtch[1]));
  const on = 1 - prog(t, pl.plasmaOff[0], pl.plasmaOff[1]), oxy = prog(t, pl.oxyOn[0], pl.oxyOn[1]) * (1 - prog(t, pl.oxyOff[0], pl.oxyOff[1]));
  const ash = prog(t, pl.ash[0], pl.ash[1]), drop = prog(t, pl.endDrop[0], pl.endDrop[1]);
  plasmaBand(stage, cam, G, SH.p0 + 40, SH.p1, mix(PAL.plasma, '#4E5FC8', 0.6 * drop), PAL.plasmaHi, on * (1 - 0.35 * drop), 0.7);
  plasmaBand(stage, cam, G, SH.p0 + 40, SH.p1, PAL.oxy, '#E4F0FF', oxy * 0.85, 0.6);
  W.reset();
  block({G, pat, d, mode: 'aniso', rs: 1 - ash, passiv: 6 * (1 - fa(t, pl.oxyOn[0], 0.6)), electrode: 1});
  ionRain(t, G, pat, d, SH.p1, on, 40);
  // 감광액이 타며 나오는 기체(무광 작은 방울, 위로)
  const bub = fa(t, pl.ash[0], 0.3) * (1 - fa(t, pl.ash[1] + 0.2, 0.5));
  if (bub > 0.02) for (let i = 0; i < 30; i++) {
    const L = pat.lines[i % pat.lines.length], x = lerp(L[0] + 10, L[1] - 10, rnd(i + 401)), z = (rnd(i + 402) - 0.5) * G.D * 0.8;
    const y = G.ox - G.RH * (1 - ash) - ((t * 140 + rnd(i + 403) * 150) % 150);
    W.ball(W.V(x, y, z), 5, '#B9BDC4', bub * 0.9, {rough: 0.8});
  }
  three(stage, cam);
  W.aim(...cam);
  // s18: 식각 빠르기 막대(계기 — 같은 기체에서 세 물질, 모형 값)
  const aB = fa(t, pl.f18Ox - 0.2) * (1 - fa(t, pl.f19 - 0.2));
  [['산화막', 1.0, PAL.oxideHi, pl.f18Ox], ['감광액', 0.2, PAL.resist, pl.f18Res], ['규소', 0.12, PAL.siTop, pl.f18Si]].forEach(([s, v, col, t0], i) => {
    const a = aB * fa(t, t0 - 0.1, 0.3), y = 446 + i * 50, x0 = 330, x1 = 760;
    if (a <= 0.01) return;
    K.unlitRect(stage, 120, y - 25, 840, 50, 1);
    withAlpha(stage.ctx, a, () => { stage.ctx.fillStyle = rgba('#141416', 0.85); stage.ctx.fillRect(140, y - 22, 800, 44); stage.ctx.fillStyle = col; stage.ctx.fillRect(x0, y - 10, (x1 - x0) * v * lin(t, t0 - 0.1, t0 + 0.4), 20); });
    K.uText(stage, s, x0 - 20, y, {size: 28, weight: 700, color: PAL.ink, align: 'right', alpha: a, ...K.so});
    K.uText(stage, i === 0 ? '빨리' : '느리게', x1 + 20, y, {size: 28, weight: 700, color: col, align: 'left', alpha: a, ...K.so});
  });
  K.note(stage, '같은 기체에서 깎이는 빠르기 — 모형 값', 540, 1226, {alpha: aB * 0.9, size: 24});
  // s19: 빛 세기 그래프(계기) — 그 색의 세기가 끝점에서 떨어짐. 같은 시계: 지금 시각까지만 그린다.
  const aG = fa(t, pl.f19 - 0.2) * (1 - fa(t, pl.f20 - 0.2));
  if (aG > 0.01) {
    const gx0 = 200, gx1 = 900, gy0 = 440, gy1 = 560, ta = pl.f18, tb = pl.f19End;
    K.unlitRect(stage, gx0 - 40, gy0 - 40, gx1 - gx0 + 80, gy1 - gy0 + 60, 1);
    withAlpha(stage.ctx, aG, () => {
      const c = stage.ctx; c.fillStyle = rgba('#141416', 0.85); c.fillRect(gx0 - 30, gy0 - 34, gx1 - gx0 + 60, gy1 - gy0 + 50);
      line(c, [[gx0, gy0], [gx0, gy1], [gx1, gy1]], PAL.muted, 2);
      const pts = [];
      for (let s = ta; s <= Math.min(t, tb); s += 0.05) {
        const v = 0.85 - 0.6 * prog(s, pl.endDrop[0], pl.endDrop[1]) + 0.02 * Math.sin(s * 9);
        pts.push([lerp(gx0, gx1, (s - ta) / (tb - ta)), lerp(gy1, gy0, v)]);
      }
      if (pts.length > 1) line(c, pts, PAL.plasmaHi, 4);
      const xe = lerp(gx0, gx1, (pl.f19Weak - ta) / (tb - ta)), ae = fa(t, pl.f19Weak, 0.3);
      if (ae > 0.01) withAlpha(c, ae, () => line(c, [[xe, gy0 - 6], [xe, gy1]], PAL.warmHi, 3));
    });
    K.uText(stage, '그 색의 세기', gx0 + 14, gy0 - 12, {size: 26, weight: 700, color: PAL.plasmaHi, align: 'left', alpha: aG, ...K.so});
    K.uText(stage, '끝점', lerp(gx0, gx1, (pl.f19Weak - pl.f18) / (pl.f19End - pl.f18)) + 12, gy0 + 18, {size: 28, weight: 700, color: PAL.warmHi, align: 'left', alpha: aG * fa(t, pl.f19Weak, 0.3), ...K.so});
  }
  const o1 = pat.openings[1], pT = fp((o1[0] + o1[1]) / 2, G.si - 4, G);
  callout(stage, '규소에 닿음', 790, ROW, pT, PAL.siTop, fa(t, pl.f19Through) * (1 - fa(t, pl.f20 - 0.3)), 26);
  K.tagBox(stage, '산소 플라스마', 230, ROW, {size: 26, alpha: oxy, color: PAL.oxy});
  const pR = fp((pat.lines[2][0] + pat.lines[2][1]) / 2, G.ox - 10, G);
  callout(stage, '감광액 → 기체', 800, ROW, pR, PAL.resist, fa(t, pl.f20Burn) * (1 - fa(t, pl.f20Left + 0.2)), 26);
  K.tagBox(stage, '산화막 무늬만', 540, 1214, {size: 30, alpha: fa(t, pl.f20Left), color: PAL.oxideHi});
}

// ---------------------------------------------------------------------------------------------------
// scale — s21: 층을 쌓은 높은 덩어리에 구멍 여섯 개(폭 10 px, 깊이 560 px — 56 : 1)가 이온으로 곧게 내려감(3차원 메모리 칩의 구멍 그림).
//         s22: 단면 덩어리 위에서 증착 → 포토 → 식각 → 이온 주입을 되풀이하며 층이 쌓임.
// ---------------------------------------------------------------------------------------------------
const DP = {xa: 330, xb: 750, top: 560, n: 20, lh: 28, D: 200, hw: 10};
DP.holes = Array.from({length: 6}, (_, i) => { const x = DP.xa + 50 + i * ((DP.xb - DP.xa - 100) / 5); return [x - DP.hw / 2, x + DP.hw / 2]; });
function deepStack(t, depth, a) {
  for (let i = 0; i < DP.n; i++) {
    const y0 = DP.top + i * DP.lh, dd = clamp(depth - i * DP.lh, 0, DP.lh);
    W.slab({y0, h: DP.lh, xa: DP.xa, xb: DP.xb, openings: DP.holes, d: dd, mode: 'aniso', D: DP.D, color: i % 2 ? PAL.layerB : PAL.layerA, a, rough: 0.65});
  }
  W.box(DP.xa, DP.top + DP.n * DP.lh, DP.xb - DP.xa, 60, DP.D, PAL.siC, a, {rough: 0.7});
}
const CYC = {lh: 34, n: 3};
function cycleBlock(t, pl) {
  // 되풀이: 바퀴 c 마다 새 막(층)을 쌓고(증착) → 감광액 줄(포토) → 홈(식각) → 빛나는 점이 홈 바닥에 박힘(이온 주입) → 감광액 제거
  const ev = pl.cycle, base = BLK.si;   // 규소 위부터 층을 쌓는다(산화막 대신 되풀이 층)
  W.box(BLK.xa, base, BLK.xb - BLK.xa, BLK.SIH, BLK.D, PAL.siC, 1, {rough: 0.7});
  const cur = ev.filter(e => t >= e.t - 0.05);
  const maxC = cur.length ? Math.max(...cur.map(e => e.c)) : 0;
  for (let c = 0; c <= Math.min(maxC, CYC.n - 1); c++) {
    const evs = ev.filter(e => e.c === c), at = k => (evs.find(e => e.k === k) || {t: 1e9}).t;
    const dep = lin(t, at(0) - 0.05, at(0) + 0.3), pho = fa(t, at(1) - 0.05, 0.2), etc = lin(t, at(2) - 0.05, at(2) + 0.35), imp = fa(t, at(3) - 0.05, 0.25);
    const next = c + 1 <= maxC ? 1 : 0;
    if (dep <= 0.01) continue;
    const y0 = base - (c + 1) * CYC.lh, h = CYC.lh * dep;
    W.slab({y0: base - c * CYC.lh - h, h, xa: BLK.xa, xb: BLK.xb, openings: PAT.dry.openings, d: h * etc, mode: 'aniso', D: BLK.D, color: c % 2 ? PAL.layerB : PAL.oxide, rough: 0.6});
    const resist = pho * (1 - Math.max(next, fa(t, at(3) + 0.35, 0.2)));
    if (resist > 0.01) PAT.dry.lines.forEach(L => W.box(L[0], y0 - BLK.RH * 0.8, L[1] - L[0], BLK.RH * 0.8, BLK.D, PAL.resist, resist, {rough: 0.8}));
    const glow = imp * (1 - fa(t, at(3) + 0.5, 0.4));
    if (glow > 0.01) PAT.dry.openings.forEach(([o0, o1], j) => { for (let k = 0; k < 3; k++) W.gball(W.V((o0 + o1) / 2, y0 + CYC.lh - 4, (k - 1) * 70), 6, PAL.ionHi, glow); });
  }
}
function scale(stage, t, p, ctx) {
  const pl = P(ctx), sw = prog(t, pl.r22 - 0.4, pl.r22 + 0.2);
  K.headList(stage, t, [[pl.d21 - 0.2, '3차원 메모리 칩', '폭보다 50배 넘게 깊은 구멍'], [pl.r22 - 0.2, '실제 공장', '수십 번 되풀이']]);
  const depth = DP.n * DP.lh * prog(t, pl.deep[0], pl.deep[1]);
  if (sw < 0.99) {
    const cam = [-20 + sway(t, 2), 14, [540, 840]];
    // 위에서 내려오는 이온(빛) — 구멍 위로만. 그 위의 플라스마는 2D 빛(덩어리 뒤)
    const k = fa(t, pl.deep[0], 0.3) * (1 - fa(t, pl.deep[1], 0.4));
    if (k > 0.02) { W.aim(...cam); const c0 = W.px((DP.xa + DP.xb) / 2, DP.top - 90, 0); glow2D(stage, c0[0], c0[1], 330, 70, PAL.plasma, PAL.plasmaHi, k * (1 - sw), 0.7); }
    W.reset();
    deepStack(t, depth, 1);
    if (k > 0.02) for (let i = 0; i < 30; i++) {
      const hl = DP.holes[i % 6], x = (hl[0] + hl[1]) / 2, z = (rnd(i + 501) - 0.5) * DP.D * 0.7, span = depth + 140;
      const y = DP.top - 120 + ((t * 700 + rnd(i + 502) * span) % span);
      if (y < DP.top + depth) W.rod(W.V(x, Math.max(DP.top - 120, y - 24), z), W.V(x, y, z), 3.5, PAL.ionHi, k, {glow: true});
    }
    three(stage, cam, 1 - sw, [0, 420, 1080, 830]);
    W.aim(...cam);
    // 자(계기): 구멍 폭 1 · 깊이 50 넘게
    const hl = DP.holes[5], q0 = W.px(hl[1] + 20, DP.top, DP.D / 2), q1 = W.px(hl[1] + 20, DP.top + depth, DP.D / 2);
    const aW = (1 - sw) * fa(t, pl.d21Width, 0.3), aF = (1 - sw) * fa(t, pl.d21Fifty, 0.3);
    if (aW > 0.01) {
      const a = W.px(hl[0], DP.top - 14, DP.D / 2), b = W.px(hl[1], DP.top - 14, DP.D / 2);
      withAlpha(stage.ctx, aW, () => line(stage.ctx, [[a[0], a[1] - 8], [a[0], a[1]], [b[0], b[1]], [b[0], b[1] - 8]], PAL.warmHi, 3, {cap: 'butt'}));
      K.uText(stage, '폭 1', b[0] + 14, b[1] - 24, {size: 28, weight: 700, color: PAL.warmHi, align: 'left', alpha: aW, ...K.so});
    }
    if (aF > 0.01 && depth > 5) {
      withAlpha(stage.ctx, aF, () => line(stage.ctx, [[q0[0] + 40, q0[1]], [q0[0] + 50, q0[1]], [q1[0] + 50, q1[1]], [q1[0] + 40, q1[1]]], PAL.coolHi, 3, {cap: 'butt'}));
      K.uText(stage, '깊이 50배 넘게', q0[0] + 64, (q0[1] + q1[1]) / 2, {size: 28, weight: 700, color: PAL.coolHi, align: 'left', alpha: aF, ...K.so});
    }
    K.note(stage, '구멍 폭과 깊이 비만 실제와 같게(56 : 1) — 층 수는 그림용', 540, NOTE_Y, {alpha: (1 - sw) * fa(t, pl.d21Hole), size: 24});
  }
  if (sw > 0.01) {
    const cam = CAM(t, -16, 20);
    W.reset(); cycleBlock(t, pl);
    three(stage, cam, sw, [0, 420, 1080, 830]);
    // 단계 이름 줄(계기): 지금 단계가 밝음, 바퀴 수
    const names = ['증착', '포토', '식각', '이온 주입'], cur = [...pl.cycle].reverse().find(e => t >= e.t - 0.05);
    names.forEach((s, i) => {
      const on = cur && cur.k === i;
      K.uText(stage, s, 180 + i * 240, 520, {size: 34, weight: 700, color: on ? PAL.warmHi : PAL.muted, align: 'center', alpha: sw * fa(t, pl.cycle[i].t - 0.1, 0.25), ...K.so});
    });
    K.uText(stage, '× 수십 번', 540, 1196, {size: 32, weight: 700, color: PAL.ink, align: 'center', alpha: sw * fa(t, pl.r22Again, 0.3), ...K.so});
    K.note(stage, '층마다 다른 무늬 — 그림은 세 바퀴만', 540, NOTE_Y + 14, {alpha: sw * fa(t, pl.r22Layer, 0.3), size: 24});
  }
}

// ---------------------------------------------------------------------------------------------------
// close — 맺음: hook 과 같은 덩어리. 이온이 위에서 아래로만 내려와(아래로만) 곧은 홈 → 감광액이 사라지며 무늬가 막에 남음(옮깁니다).
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), G = HG, pat = PAT.big, a = fa(t, pl.z23 - 0.2, 0.5);
  const e = lin(t, pl.z23Ion - 0.2, pl.z23Keep), rm = prog(t, pl.z23Move - 0.4, pl.z23Move + 0.4);
  const on = fa(t, pl.z23 - 0.3, 0.4) * (1 - fa(t, pl.z23Keep + 0.3, 0.5)), cam = CAM(t, -14, 36);
  plasmaBand(stage, cam, G, G.top - 170, G.top - 20, PAL.plasma, PAL.plasmaHi, on, 0.7);
  W.reset();
  block({G, pat, d: G.OXH * e, mode: 'aniso', rs: 1 - rm, passiv: 4 * e * (1 - rm)});
  ionRain(t, G, pat, G.OXH * e, G.top - 120, fa(t, pl.z23Ion - 0.2, 0.3) * (1 - fa(t, pl.z23Keep + 0.3, 0.5)), 40);
  three(stage, cam);
  K.closing(stage, a, fa(t, pl.z23 + 0.4, 0.5));
  K.tagBox(stage, '아래로만', 220, 1214, {size: 28, alpha: fa(t, pl.z23Down) * (1 - fa(t, pl.z23Move, 0.4)), color: PAL.coolHi});
  K.tagBox(stage, '무늬가 막에', 860, 1214, {size: 28, alpha: fa(t, pl.z23Move), color: PAL.oxideHi});
}

export const scenes = {hook, origin, wet, plasma, sheath, finish, scale, close};
