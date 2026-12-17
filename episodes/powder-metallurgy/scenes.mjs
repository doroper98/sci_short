// 60 분말야금 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 주인공은 '쇳가루 알갱이' 하나다 — 더미(가루) → 눌린 덩어리 → 달궈진 덩어리 → 목으로 이어진 부품을 같은 알갱이 크기로 본다.
// 순서: 결과(가루 더미가 눌리고 달궈져 톱니바퀴로 굳음, 빨리 감기) → 주조·녹는점(철과 텅스텐)·쿨리지(1909)·필라멘트
//       → 본질(원자가 빈자리로 뜀, 겉 원자가 맞닿은 자리로) → 물 분무·섞기 → 금형 누름(빈틈 62 → 10 %) → 소결로(1,120 °C, 418 °C 아래, 질소·수소)
//       → 목이 자람·틈이 줄어듦·경계 → 깎기와 견줌·톱니바퀴·기름 베어링 → 다시 누르고 다시 구움 → 맺음.
// 빛나는 것(glowMat·gball): 쇳물, 달궈진 알갱이·부품(열), 히터, 전류가 흐르는 막대·필라멘트. 나머지는 무광.
// 색: 난색 = 열·쇳물·경계·주제어, 한색 = 물줄기·질소·수소·기름, 쇳빛 회색 = 철가루·부품.
// 모형 메모: 알갱이·원자 크기는 과장(장면마다 쪽지), 알갱이 수는 설명용. 2026-12-14 규칙: 물체는 모두 world3d.mjs(three.js)로, 2D 는 글·계기뿐.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, HOOK} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, rect, withAlpha, rgba} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.46}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const lin = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const fa = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 1226, R3 = [0, 420, 1080, 830];
const sway = (t, a = 3, w = 0.35) => Math.sin(t * w) * a;
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const fmt = n => Math.round(n).toLocaleString('en-US');
const CHEM = {role: 'display'};   // 아래 첨자(₂)는 제목 글꼴에만 있다

/** 3D 한 번 그리기: 앞에서 채운 풀을 카메라 [yaw, pitch, pivot] 로 그린다. */
function three(stage, cam, alpha = 1, r = R3) {
  if (alpha <= 0.01) return;
  W.aim(...cam); W.draw(stage, {alpha, rect: r});
}
/** 울퉁불퉁한 쇳가루 알갱이(물 분무 가루는 모양이 고르지 않다): 세계 점 p, 반지름 r, 번호 i(모양), 색, 진하기, 눌림 sq(0..1). */
function grain(p, r, i, color = PAL.fe, a = 1, sq = 0) {
  const sx = (0.88 + 0.24 * rnd(i * 3 + 1)) * (1 + 0.12 * sq), sy = (0.82 + 0.22 * rnd(i * 3 + 2)) * (1 - 0.28 * sq), sz = (0.88 + 0.24 * rnd(i * 3 + 3)) * (1 + 0.12 * sq);
  return W.ball(p, r, color, a, {sx, sy, sz, rx: rnd(i + 7) * 3, ry: rnd(i + 11) * 3, rz: rnd(i + 13) * 3, rough: 0.7, metal: 0.25});
}
/** 달궈진 알갱이의 빛(열 에너지) — 무광 알갱이 위에 더해진다. */
function hotGrain(p, r, k) { if (k > 0.03) W.gball(p, r * 0.98, PAL.heat, 0.85 * k); }
/** 육각 격자 점(화면 px). */
function hexGrid(x0, y0, x1, y1, a) {
  const out = []; let row = 0;
  for (let y = y0; y <= y1; y += a * 0.866, row++) for (let x = x0 + (row % 2 ? a / 2 : 0); x <= x1; x += a) out.push([x, y]);
  return out;
}
/** 2D 온도계(세로): x, 아래 y0(0 °C) → 위 y1(Tmax), 지금 T, 표시 marks [[T, 글, 색]]. */
function thermoV(stage, x, y0, y1, Tmax, T, marks, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, Y = v => lerp(y0, y1, v / Tmax);
  withAlpha(c, a, () => {
    rect(c, x - 9, y1 - 6, 18, y0 - y1 + 12, 9, rgba('#141416', 0.85), rgba(PAL.border, 1), 2);
    rect(c, x - 5, Y(T), 10, y0 - Y(T), 5, PAL.warm, null);
    for (const [v, s, col] of marks) { line(c, [[x + 14, Y(v)], [x + 34, Y(v)]], col, 3, {cap: 'butt'}); K.uText(stage, s, x + 42, Y(v) + 9, {size: 26, weight: 700, color: col, align: 'left', ...K.so}); }
    K.uText(stage, `${fmt(T)} °C`, x, y0 + 46, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
}
/** 2D 가로 막대 계기: 글, 값 0..1, 자리. */
function meter(stage, s, v, x, y, w, col, a = 1, val = '') {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    K.uText(stage, s, x, y - 14, {size: 26, weight: 500, color: PAL.muted, align: 'left', ...K.so});
    rect(c, x, y, w, 16, 8, rgba('#141416', 0.85), rgba(PAL.border, 1), 2);
    rect(c, x + 2, y + 2, Math.max(0, (w - 4) * clamp(v)), 12, 6, col, null);
    if (val) K.uText(stage, val, x + w, y - 14, {size: 28, weight: 700, color: col, align: 'right', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(2026-11-16 규칙): 톱니바퀴 모양으로 부어 놓은 가루 더미를 위 펀치가 눌러(빈틈 62 → 10 %), 덩어리가 달궈지고
// (빛 = 열), 알갱이가 한 덩어리의 톱니바퀴로 굳는다(빨리 감기 — press·furnace·neck 의 결과). s01 끝에서 가루 더미로 되감고 포스터가 접힌다.
// ---------------------------------------------------------------------------------------------------
const GR = 390, GN = 18, HB = 905, GA = 46, GRR = 23, GL = 6;   // 톱니바퀴 반지름(px), 이 수, 밑면 화면 높이
function gearR(th) {   // 톱니바퀴 윤곽의 반지름(배율) — world3d.gearOutline 과 같은 모양
  const w = TAU / GN, f = (((th % w) + w) % w) / w, Rb = 0.84;
  if (f < 0.18 || f >= 0.82) return Rb; if (f < 0.3) return lerp(Rb, 1, (f - 0.18) / 0.12); if (f < 0.7) return 1; return lerp(1, Rb, (f - 0.7) / 0.12);
}
const HOOKG = (() => {
  const a = GA, out = [];
  for (const [x, z] of hexGrid(-GR, -GR, GR, GR, a)) {
    const r = Math.hypot(x, z), th = Math.atan2(z, x);
    if (r < 0.3 * GR + 16 || r > gearR(th) * GR - 20) continue;
    const L = r < 0.62 * GR ? GL : r < 0.82 * GR ? GL - 1 : GL - 2;   // 가운데가 조금 높은 더미(부어 놓은 가루 — 누르면 약 0.42 배로 낮아진다)
    for (let k = 0; k < L; k++) { const i = out.length, sh = k % 3; out.push({x: x + sh * a * 0.5 - (sh === 2 ? a * 0.5 : 0) + (rnd(i) - 0.5) * 14, z: z + sh * a * 0.29 + (rnd(i + 5) - 0.5) * 14, h: GRR + k * a * 0.82 + rnd(i + 9) * 10, top: k === L - 1, i}); }   // 층마다 엇갈려 쌓인다(기둥처럼 줄 서지 않게)
  }
  return out;
})();
function hookState(t, pl) {
  const back = prog(t, pl.morph[0] - 0.2, pl.morph[0] + 0.7), k = 1 - back;
  return {back, press: prog(t, ...HOOK.press) * k, heat: prog(t, ...HOOK.heat) * k * (1 - 0.7 * lin(t, 2.4, 4.8)), fuse: prog(t, ...HOOK.fuse) * k};
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), q = prog(t, pl.morph[0], pl.morph[1]), s = hookState(t, pl);
  const comp = lerp(1, 0.42, s.press), aG = 1 - smooth((s.fuse - 0.25) / 0.4), aS = smooth((s.fuse - 0.15) / 0.45);
  W.reset();
  // 가루 알갱이(무광) + 달궈진 빛
  if (aG > 0.01) for (const g of HOOKG) {
    const pt = W.V(540 + g.x, HB - g.h * comp, g.z);
    grain(pt, GRR, g.i, PAL.feDim, aG, s.press);   // 쇳가루는 어두운 회색(부품보다 어둡다)
    if (g.top) hotGrain(pt, GRR, s.heat * aG);
  }
  // 굳은 톱니바퀴(무광) + 달궈진 빛
  const thk = GL * GA * 0.82 * 0.42 + GRR;
  if (aS > 0.01) {
    W.gear(W.V(540, HB - thk / 2 + 10, 0), GR, thk, PAL.fe, aS, [-90, 0, 0], t * 4, {n: GN});
    if (s.heat > 0.03) W.gear(W.V(540, HB - thk / 2 + 10, 0), GR * 1.004, thk * 1.02, PAL.heat, aS * 0.5 * s.heat, [-90, 0, 0], t * 4, {n: GN, glow: true});
  }
  // 위 펀치(공구강): 내려와 누르고, 달궈질 때 올라가 빠진다
  const topH = (GRR + (GL - 1) * GA * 0.82 + GRR) * comp, up = prog(t, HOOK.press[1] + 0.05, HOOK.heat[1]) * (1 - s.back);
  const py = HB - topH - 34 - lerp(640, 0, prog(t, 0, HOOK.press[1] * 0.75)) * (1 - s.back) - 640 * up - 640 * s.back;
  W.cyl(W.V(540, py, 0), GR + 30, 60, PAL.tool, 1 - up * 0.9, [0, 0, 0], {metal: 0.4, rough: 0.5});
  // 아래 받침(아래 펀치)
  W.cyl(W.V(540, HB + 22, 0), GR + 30, 40, PAL.tool, 1 - 0.95 * aS, [0, 0, 0], {metal: 0.4, rough: 0.5});   // 굳은 부품은 금형을 떠나 가마로 — 받침이 빠진다
  three(stage, [sway(t, 2), 56, [540, 905]], 1, [0, 420, 1080, 830]);
  const void_ = lerp(62, 10, s.press);
  K.uText(stage, `빈틈 ${Math.round(void_)} %`, 60, 1214, {size: 34, weight: 700, color: PAL.ink, align: 'left', alpha: fa(t, 0.25, 0.3), ...K.so});
  K.uText(stage, s.back > 0.05 ? '되감기' : '빨리 감기', 1020, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'right', alpha: fa(t, 0.25, 0.3), ...K.so});
  K.tagBox(stage, '약 1,120 °C', 870, 1120, {size: 28, alpha: fa(t, HOOK.heat[0] + 0.3) * (1 - s.back), color: PAL.warm});
  K.posterTitle(stage, q, 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — ① 쇳물을 틀에 붓기(주조) ② 같은 불에 철과 텅스텐: 철은 1,538 °C 에서 녹아 내려앉고 텅스텐은 버팀(3,422 °C)
//          ③ 1909 쿨리지: 텅스텐 가루를 눌러 막대로, 전류로 달굼 ④ 두드리고 늘여 가는 줄 → 전구의 필라멘트
// ---------------------------------------------------------------------------------------------------
function pour(t, pl) {
  const tilt = 70 * prog(t, pl.o2Ore, pl.o2Melt + 0.4), th = tilt * D2R, flow = fa(t, pl.o2Melt, 0.3) * (1 - fa(t, pl.o2End - 0.6, 0.4)), fill = lin(t, pl.o2Melt + 0.3, pl.o2End - 0.4);
  const cx = 500, cy = 600;
  // 도가니(기울어 붓는다)와 그 윗면의 쇳물(빛 = 열)
  W.cyl(W.V(cx, cy, 0), 110, 170, PAL.tool, 1, [0, 0, -tilt], {metal: 0.3});
  W.cyl(W.V(cx + Math.sin(th) * 87, cy - Math.cos(th) * 87, 0), 96, 4, PAL.melt, 0.95 * (1 - 0.6 * fill), [0, 0, -tilt], {glow: true});
  const lip = [cx + Math.sin(th) * 85 + Math.cos(th) * 110, cy - Math.cos(th) * 85 + Math.sin(th) * 110];
  // 쇳물 줄기(빛 = 열): 입술에서 틀 속으로 떨어진다
  if (flow > 0.02) W.rod(W.V(lip[0], lip[1], 0), W.V(lip[0] + 14, 1100 - 220 * fill, 0), 22 * flow, PAL.melt, 1.1, {glow: true});
  // 틀(모래 틀 단면: 왼벽·오른벽·바닥·뒷벽 — 앞은 잘라 냄)
  W.box(540, 860, 50, 300, 220, '#6E6457', 1); W.box(790, 860, 50, 300, 220, '#6E6457', 1); W.box(540, 1110, 300, 50, 220, '#6E6457', 1); W.box(590, 860, 200, 250, 20, '#5A5248', 1, {z: -100});
  if (fill > 0.01) { const hgt = 230 * fill; W.box(592, 1110 - hgt, 196, hgt, 180, PAL.fe, 1); W.box(592, 1110 - hgt, 196, hgt, 182, PAL.melt, 0.9 * (1 - 0.4 * lin(t, pl.o2End - 0.6, pl.o3 + 0.6)), {glow: true}); }
}
const TMAX = 3600;
function meltPair(t, pl) {
  const tm = pl.o3 + 0.95, T = t < tm ? lerp(20, 1538, easeInOut(clamp((t - pl.o3 + 0.1) / 1.05))) : lerp(1538, 3300, prog(t, tm, pl.o3Hard)), m = smooth((t - tm) / 0.6), hot = T / 3422;   // 철은 o_femelt 소리(o3 + 0.95)에 1,538 °C 를 넘어 녹는다
  W.box(300, 1080, 720, 40, 300, PAL.tool, 1, {metal: 0.3});   // 달군 판
  // 철 덩어리: 1,538 °C 를 넘으면 녹아 내려앉는다
  const fh = lerp(190, 36, m), fw = lerp(190, 330, m);
  W.box(490 - fw / 2, 1080 - fh, fw, fh, lerp(190, 280, m), PAL.fe, 1);
  W.box(490 - fw / 2, 1080 - fh, fw, fh, lerp(190, 282, m), PAL.melt, clamp(hot * 1.1) * (0.4 + 0.6 * m), {glow: true});
  // 텅스텐 덩어리: 모양 그대로, 달궈지기만 한다
  W.box(720, 890, 190, 190, 190, PAL.wu, 1);
  W.box(720, 890, 190, 190, 192, PAL.heat, 0.6 * clamp(hot) ** 1.3, {glow: true});
  return {T, m};
}
const BAR = (() => { const out = []; for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) out.push({i, j, k, n: out.length}); return out; })();
function tungstenBar(t, pl) {
  const pr = prog(t, pl.o4Press, pl.o4Press + 0.8), amp = fa(t, pl.o4Amp, 0.5), hot = prog(t, pl.o4Amp + 0.2, pl.o4End - 0.2), a = 30 - 5 * pr;
  for (const g of BAR) grain(W.V(540 + (g.i - 8.5) * a, 820 + (g.j - 1) * a * (1 - 0.15 * pr), (g.k - 1) * a), 15, g.n + 300, PAL.wu, 1, pr);
  // 누르는 판(위·아래)
  const gapY = 3 * a * 0.5 + 18 + 260 * (1 - prog(t, pl.o4Powder, pl.o4Press));
  W.box(540 - 300, 820 - gapY - 40, 600, 40, 160, PAL.tool, 1 - fa(t, pl.o4Amp - 0.4, 0.4), {metal: 0.4});
  W.box(540 - 300, 820 + gapY, 600, 40, 160, PAL.tool, 1 - fa(t, pl.o4Amp - 0.4, 0.4), {metal: 0.4});
  // 전극(양 끝) + 달궈진 막대의 빛(전류가 흐르며 생긴 열)
  W.box(540 - 9 * a - 90, 760, 80, 120, 140, '#8C7A5A', amp, {metal: 0.5});
  W.box(540 + 9 * a + 10, 760, 80, 120, 140, '#8C7A5A', amp, {metal: 0.5});
  if (hot > 0.02) W.box(540 - 9 * a, 820 - 1.5 * a * 0.85, 18 * a, 3 * a * 0.85, 3 * a, PAL.heatHi, 0.9 * hot, {glow: true});
}
function filament(t, pl) {
  const draw = prog(t, pl.o5Hit, pl.o5Fil - 0.2), swap = prog(t, pl.o5Fil - 0.3, pl.o5Fil + 0.4);
  if (swap < 0.99) {
    const L = lerp(540, 860, draw), r = lerp(32, 8, draw), a = 1 - swap;
    W.cyl(W.V(540, 820, 0), r, L, PAL.wu, a, [0, 0, 90], {metal: 0.3});
    W.cyl(W.V(540, 820, 0), r * 1.03, L, PAL.heat, a * 0.6 * (1 - draw * 0.6), [0, 0, 90], {glow: true});
    // 두드리는 망치 두 개(위·아래) — 막대를 따라 옮겨 가며 친다
    const dh = t - pl.o5Hit, hk = clamp(dh / 0.24, 0, 4), hb = Math.floor(hk), hf = hk - hb;
    const hx = 540 - L / 2 + L * (0.1 + 0.2 * (hb + smooth((hf - 0.25) / 0.5)));   // 닿은 자리에서는 멈추고, 망치가 들린 동안 다음 자리로 옮긴다
    const hit = dh > -0.12 && dh < 1.08 ? 1 - Math.abs(Math.sin(dh * Math.PI / 0.24)) : 0, off = r + 50 * (1 - hit);   // 소리 o_hit(dh = 0, 0.24, …, 0.96)에 hit = 1 — 막대에 닿는다
    if (t > pl.o5Hit - 0.3) { W.box(hx - 40, 820 - off - 90, 80, 90, 120, PAL.tool, a, {metal: 0.4}); W.box(hx - 40, 820 + off, 80, 90, 120, PAL.tool, a, {metal: 0.4}); }
  }
  if (swap > 0.01) {
    // 전구: 유리(옅은 반투명) + 감은 필라멘트(빛) + 받침
    const cy = 780, glowK = swap * fa(t, pl.o5Fil, 0.6);
    W.ball(W.V(540, cy, 0), 190, '#C9D4DA', 0.13 * swap, {rough: 0.3});
    W.cyl(W.V(540, cy + 250, 0), 80, 110, '#8C7A5A', swap, [0, 0, 0], {metal: 0.5});
    W.rod(W.V(500, cy + 200, 0), W.V(500, cy + 30, 0), 6, '#9A9890', swap); W.rod(W.V(580, cy + 200, 0), W.V(580, cy + 30, 0), 6, '#9A9890', swap);
    const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160, an = u * TAU * 9; pts.push(W.V(lerp(500, 580, u), cy + 30 + Math.sin(an) * 14, Math.cos(an) * 14)); }
    W.polyline(pts, 5, PAL.wu, swap);
    if (glowK > 0.02) W.polyline(pts, 7, PAL.heatHi, 1.3 * glowK, {glow: true});
  }
}
function origin(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.o2 - 0.2, '야금', '녹여서 틀에 붓는다'], [pl.o3 - 0.2, '녹는점', '철과 텅스텐을 같은 불에'], [pl.o4 - 0.2, '1909 · 쿨리지', '텅스텐 가루를 눌러 굽다'], [pl.o5Pm - 0.3, '분말야금', '가루에서 시작하는 야금']]);
  const a1 = 1 - fa(t, pl.o3 - 0.35, 0.35), a2 = fa(t, pl.o3 - 0.2, 0.35) * (1 - fa(t, pl.o4 - 0.35, 0.35)), a3 = fa(t, pl.o4 - 0.2, 0.35) * (1 - fa(t, pl.o5 - 0.35, 0.35)), a4 = fa(t, pl.o5 - 0.2, 0.35);
  if (a1 > 0.01) {
    W.reset(); pour(t, pl); three(stage, [sway(t, 2) - 8, 14, [640, 880]], a1);
    K.tagBox(stage, '쇳물', 400, 840, {size: 28, alpha: a1 * fa(t, pl.o2Melt), color: PAL.warm});
    K.tagBox(stage, '틀', 930, 1000, {size: 28, alpha: a1 * fa(t, pl.o2Pour), color: PAL.border});
    K.note(stage, '주조 — 녹인 금속을 틀에 부어 굳힌다', 540, NOTE_Y, {alpha: a1 * fa(t, pl.o2Melt + 0.3)});
  }
  if (a2 > 0.01) {
    W.reset(); const {T, m} = meltPair(t, pl); three(stage, [sway(t, 2), 16, [640, 960]], a2);
    thermoV(stage, 105, 1160, 520, TMAX, T, [[1538, '철 1,538 °C', PAL.ink], [3422, '텅스텐 3,422 °C', PAL.warmHi]], a2);
    K.tagBox(stage, m > 0.5 ? '철 — 녹음' : '철', 470, 820, {size: 28, alpha: a2, color: PAL.border});
    K.tagBox(stage, '텅스텐 — 그대로', 790, 820, {size: 28, alpha: a2 * fa(t, pl.o3W - 0.2), color: PAL.warm});
  }
  if (a3 > 0.01) {
    W.reset(); tungstenBar(t, pl); three(stage, [sway(t, 2) - 10, 18, [540, 840]], a3);
    K.tagBox(stage, '텅스텐 가루', 540, 600, {size: 28, alpha: a3 * fa(t, pl.o4Powder - 0.3) * (1 - fa(t, pl.o4Amp - 0.3)), color: PAL.border});
    K.tagBox(stage, '전류 → 달궈짐', 540, 600, {size: 28, alpha: a3 * fa(t, pl.o4Amp), color: PAL.warm});
    K.note(stage, '미국의 전기 회사 연구소 · 알갱이 크기 과장', 540, NOTE_Y, {alpha: a3 * fa(t, pl.o4Year)});
  }
  if (a4 > 0.01) {
    W.reset(); filament(t, pl); three(stage, [sway(t, 2), 8, [540, 820]], a4);
    K.tagBox(stage, '두드리고 늘임', 540, 600, {size: 28, alpha: a4 * fa(t, pl.o5Hit - 0.3) * (1 - fa(t, pl.o5Fil - 0.4)), color: PAL.border});
    K.tagBox(stage, '전구의 필라멘트', 830, 700, {size: 28, alpha: a4 * fa(t, pl.o5Fil), color: PAL.warm});
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — 원자 확대(설명 모형): 맞닿은 두 알갱이의 원자. 차가우면 제자리에서 떨기만, 뜨거우면(녹는점 아래) 이웃한 빈자리로 뛴다(s06).
// 겉 원자는 이웃이 적다(이웃 막대 3~4개 대 6개, s07). 겉 원자가 하나씩 맞닿은 자리(목)로 옮겨 가 목이 채워진다(s07~s08).
// ---------------------------------------------------------------------------------------------------
const EA = 30, ER = 196, EC = [[540 - ER, 830], [540 + ER, 830]];
const ESS = (() => {
  const pts = hexGrid(540 - 2 * ER - EA, 830 - ER - EA, 540 + 2 * ER + EA, 830 + ER + EA, EA);
  const inD = ([x, y]) => EC.some(([cx, cy]) => Math.hypot(x - cx, y - cy) <= ER - 4);
  const sites = pts.map(([x, y], i) => ({x, y, i, inside: inD([x, y])}));
  const occ = sites.filter(s => s.inside);
  const nb = s => sites.filter(o => o !== s && Math.hypot(o.x - s.x, o.y - s.y) < EA * 1.1);
  for (const s of occ) s.n = nb(s).filter(o => o.inside).length;
  // 목 자리(두 알갱이 밖, 맞닿은 점 둘레의 잘록한 띠): neckProfile(xn 0.42) 안
  const prof = W.neckProfile(0.42, 1, 400), rAt = ax => { let best = prof[0]; for (const q of prof) if (Math.abs(q[1] - ax) < Math.abs(best[1] - ax)) best = q; return best[0]; };
  const neck = sites.filter(s => !s.inside && Math.abs(s.x - 540) < ER && Math.abs(s.y - 830) <= rAt((s.x - 540) / ER) * ER - 10)
    .sort((a, b) => Math.abs(a.y - 830) + Math.abs(a.x - 540) * 0.6 - Math.abs(b.y - 830) - Math.abs(b.x - 540) * 0.6);
  // 옮겨 갈 겉 원자: 이웃이 적은 겉 원자 가운데, 목에서 조금 떨어진 위·아래 겉(맞닿은 점에서 40~110°)
  const src = occ.filter(s => s.n <= 4).filter(s => { const c = s.x < 540 ? EC[0] : EC[1], an = Math.abs(Math.atan2(s.y - c[1], (s.x - c[0]) * (s.x < 540 ? 1 : -1))) / D2R; return an > 35 && an < 115; })
    .sort((a, b) => Math.abs(a.x - 540) - Math.abs(b.x - 540));
  // 빈자리: 알갱이마다 속의 자리 둘
  const vac = [occ.find(s => Math.hypot(s.x - EC[0][0] + 60, s.y - EC[0][1] + 30) < EA * 0.7), occ.find(s => Math.hypot(s.x - EC[1][0] - 50, s.y - EC[1][1] - 40) < EA * 0.7)].filter(Boolean);
  return {sites, occ, neck, src, vac, nb};
})();
let ESC = null;
/** 빈자리 뛰기의 차례(시각 → [원자 자리 → 빈자리]): 같은 계획이면 한 번만 계산. */
function hopSchedule(pl) {
  if (ESC && ESC.pl === pl) return ESC.list;
  const vac = ESS.vac.map(v => v), list = [];
  pl.hops.forEach((tt, k) => {
    const j = k % vac.length, v = vac[j], cand = ESS.nb(v).filter(o => o.inside && !vac.includes(o) && !list.some(h => h.from === o && h.t > tt - 0.01));
    const from = cand[Math.floor(rnd(k + 3) * cand.length)]; if (!from) return;
    list.push({t: tt, from, to: v}); vac[j] = from;
  });
  ESC = {pl, list}; return list;
}
function essence(stage, t, p, ctx) {
  const pl = P(ctx), hot = fa(t, pl.e6Hot - 0.2, 0.6), amp = lerp(1.2, 3.2, hot);
  K.headList(stage, t, [[pl.e6 - 0.2, '녹는점 아래에서도', '뜨거우면 원자가 옮겨 다닌다'], [pl.e7 - 0.2, '겉의 원자', '이웃이 적다 → 맞닿은 자리로'], [pl.e8 - 0.2, '분말야금', '녹이지 않고 원자가 잇는다']]);
  const hops = hopSchedule(pl), pos = new Map(), gone = new Set();
  for (const s of ESS.occ) pos.set(s, [s.x, s.y, 0]);
  for (const v of ESS.vac) gone.add(v);
  for (const h of hops) {   // 원자 하나가 이웃 빈자리로 뛴다(0.35초)
    if (t < h.t - 0.3) break;
    const u = smooth((t - h.t + 0.3) / 0.3),   // 소리 e_hop(h.t)에 빈자리에 닿는다
      from = [h.from.x, h.from.y], to = [h.to.x, h.to.y];
    pos.delete(h.from); gone.delete(h.to); gone.add(h.from);
    pos.set(h.to, [lerp(from[0], to[0], u), lerp(from[1], to[1], u), 14 * Math.sin(u * Math.PI)]);
  }
  for (const v of gone) pos.delete(v);
  // 겉 원자 → 목(s07~s08)
  const moved = [];
  pl.necks.forEach((tt, k) => {
    const s = ESS.src[k], d = ESS.neck[k]; if (!s || !d || t < tt) return;
    const u = smooth((t - tt) / 0.45), mx = (s.x + d.x) / 2, my = (s.y + d.y) / 2, c = s.x < 540 ? EC[0] : EC[1], ox = mx - c[0], oy = my - c[1], ol = Math.hypot(ox, oy) || 1;
    const bump = Math.sin(u * Math.PI) * 26;
    pos.set(s, [lerp(s.x, d.x, u) + ox / ol * bump, lerp(s.y, d.y, u) + oy / ol * bump, 10 * Math.sin(u * Math.PI)]);
    if (u >= 1) moved.push(k);
  });
  const surfA = fa(t, pl.e7Surf - 0.2) * (1 - fa(t, pl.e7Neck + 0.4)), nMoved = pl.necks.filter(tt => t >= tt + 0.45).length;
  W.reset();
  let k = 0;
  for (const [s, [x, y, z]] of pos) {
    const j = s.i, jx = Math.sin(t * 9.1 + j * 1.7) * amp, jy = Math.cos(t * 8.3 + j * 2.3) * amp;
    const surf = s.n <= 4 && surfA > 0.02;
    W.ball(W.V(x + jx, y + jy, z), 13, surf ? '#D4D7DC' : surfA > 0.02 ? PAL.feDim : PAL.fe, 1, {rough: 0.55, metal: 0.25});
    k++;
  }
  // 이웃 막대: 속 원자 하나(6개)와 겉 원자 하나(3~4개)
  if (surfA > 0.02) {
    const inner = ESS.occ.find(s => Math.hypot(s.x - EC[0][0], s.y - EC[0][1]) < EA * 0.6) || ESS.occ[0];
    const outer = ESS.occ.filter(s => s.n <= 4 && s.x < EC[0][0] && s.y < 830).sort((a, b) => a.y - b.y)[0];
    for (const s of [inner, outer]) if (s) for (const o of ESS.nb(s).filter(o => o.inside)) W.rod(W.V(s.x, s.y, 16), W.V(o.x, o.y, 16), 8, PAL.warm, surfA, {flat: true});
  }
  three(stage, [sway(t, 3), 10, [540, 830]], 1);
  for (const h of hops) { const a = fa(t, h.t - 0.55, 0.2) * (1 - fa(t, h.t + 0.3, 0.3)); if (a > 0.01) { const u = smooth((t - h.t + 0.3) / 0.3), q = W.project(W.V(lerp(h.from.x, h.to.x, u), lerp(h.from.y, h.to.y, u), 0)); K.tracer(stage.ctx, q[0], q[1], 22, a); } }
  // 2D: 상태 쪽지·셈
  K.tagBox(stage, hot > 0.5 ? '뜨거움 — 녹는점 아래' : '차가움 — 제자리에서 떨기만', 540, 560, {size: 28, alpha: 1 - fa(t, pl.e7 - 0.3), color: hot > 0.5 ? PAL.warm : PAL.border});
  K.tagBox(stage, '속 원자: 이웃 6', 250, 1110, {size: 26, alpha: surfA, color: PAL.border});
  K.tagBox(stage, '겉 원자: 이웃 3~4', 300, 560, {size: 26, alpha: surfA, color: PAL.warm});
  K.tagBox(stage, `맞닿은 자리로 옮겨 간 원자 ${nMoved}`, 740, 1110, {size: 28, alpha: fa(t, pl.e7Neck), color: PAL.warm});
  K.note(stage, '설명 모형 · 원자 크기를 크게 키움', 540, NOTE_Y, {alpha: fa(t, pl.e6 + 0.3)});
}

// ---------------------------------------------------------------------------------------------------
// powder — 물 분무: 쇳물 줄기에 양쪽 물줄기 → 방울(빛 = 열)이 흩어지며 식어 무광 알갱이가 되어 더미에 쌓인다. 머리카락 굵기 자.
// 그다음 흑연(검고 납작)·윤활제(옅은 작은 알)를 뿌려 섞는다.
// ---------------------------------------------------------------------------------------------------
const PILE = (() => {   // 더미 자리(아래부터 차는 언덕)
  const out = [], a = 30;
  for (let row = 0; row < 7; row++) { const half = 300 - row * 38; for (let x = -half; x <= half; x += a) for (const z of [-30, 0, 30]) out.push({x: 540 + x + (row % 2) * 12 + (rnd(out.length) - 0.5) * 8, y: 1150 - row * a * 0.8, z: z + (rnd(out.length + 3) - 0.5) * 10}); }
  return out.sort((p, q) => (q.y - p.y) || Math.abs(p.x - 540) - Math.abs(q.x - 540));
})();
const pileTop = x => 1150 - Math.max(0, Math.floor((300 - Math.abs(x - 540)) / 38)) * 24 - 12;
const ADD = Array.from({length: 46}, (_, i) => { const x = 540 + (rnd(i + 70) - 0.5) * 520; return {x, y: pileTop(x) - 4, z: 20 + rnd(i + 40) * 30, gr: i % 2 === 0}; });
function powder(stage, t, p, ctx) {
  const pl = P(ctx), on = fa(t, pl.p9Melt - 0.4, 0.4), jet = fa(t, pl.p9Jet - 0.2, 0.3) * (1 - fa(t, pl.p9End - 0.3, 0.4)), stream = on * (1 - fa(t, pl.p9End - 0.3, 0.4));
  K.headList(stage, t, [[pl.p9 - 0.2, '가루 만들기', '쇳물 줄기에 센 물줄기'], [pl.p10 - 0.2, '섞기', '흑연 가루 + 윤활제']]);
  W.reset();
  // 쇳물 통·줄기(빛 = 열)
  W.box(450, 430, 180, 80, 180, PAL.tool, 1 - fa(t, pl.p10 - 0.3), {metal: 0.3});
  if (stream > 0.02) W.rod(W.V(540, 510, 0), W.V(540, 690, 0), 22, PAL.melt, 1.1 * stream, {glow: true});
  // 물줄기(한색, 무광 반투명) 양쪽
  if (jet > 0.02) for (const s of [-1, 1]) {
    W.rod(W.V(540 + s * 280, 560, 0), W.V(540 + s * 14, 690, 0), 18, PAL.water, 0.55 * jet);
    for (let k = 0; k < 6; k++) { const u = (t * 1.6 + k / 6) % 1; W.ball(W.V(lerp(540 + s * 280, 540 + s * 14, u), lerp(560, 690, u), 0), 7, PAL.coolHi, 0.8 * jet); }
  }
  // 방울: 0.08초마다 하나 — 흩어져 날며 식고, 더미 자리에 내려앉는다
  const t0 = pl.p9Spray - 0.4, dt = Math.max(0.01, (pl.p9End - 1.6 - t0) / PILE.length), nOut = Math.min(PILE.length, Math.max(0, Math.floor((t - t0) / dt) + 1));
  for (let i = 0; i < nOut; i++) {
    const ts = t0 + i * dt, u = (t - ts) / 1.1, d = PILE[i];
    if (u >= 1 || ts > pl.p9End - 0.2) { if (ts <= pl.p9End - 0.2) grain(W.V(d.x, d.y, d.z), 14, i + 500); continue; }
    const s = rnd(i) < 0.5 ? -1 : 1, x = lerp(540, d.x, u) + s * 120 * Math.sin(u * Math.PI) * rnd(i + 2), y = 700 + (d.y - 700) * u * u * 0.6 + (d.y - 700) * 0.4 * u - 120 * Math.sin(u * Math.PI) * rnd(i + 4);
    const cool = clamp(u * 1.4);
    grain(W.V(x, y, d.z), 14, i + 500, PAL.fe, cool);
    if (cool < 0.98) W.gball(W.V(x, y, d.z), 13, PAL.melt, 1.1 * (1 - cool));
  }
  // 섞기(s10): 흑연(검고 납작)·윤활제(옅은 작은 알)가 내려앉고, 섞이며 더미가 조금 출렁인다
  const sp = prog(t, pl.p10C - 0.2, pl.p10Lube + 0.6);
  ADD.forEach((d, i) => {
    const ts = i / ADD.length, u = clamp((sp - ts * 0.6) / 0.4); if (u <= 0) return;
    const mixU = prog(t, pl.p10Mix - 0.2, pl.p10End), ang = mixU * TAU * 0.5 + i;
    const x = lerp(d.x, 540 + (d.x - 540) * Math.cos(mixU * 2) + Math.sin(ang) * 30 * mixU, mixU), y = lerp(560, d.y, smooth(u));
    if (d.gr && (i % 4 === 0 || i < 23)) W.ball(W.V(x, y, d.z), 13, PAL.graphite, 1, {sy: 0.35, rx: rnd(i) * 2, rough: 0.8});
    else W.ball(W.V(x, y, d.z), 8, PAL.lube, 1, {rough: 0.8});
  });
  // 머리카락(크기 자)
  const hair = fa(t, pl.p9Hair - 0.2) * (1 - fa(t, pl.p10 - 0.3));
  if (hair > 0.02) W.cyl(W.V(540, 1205, 60), 13, 760, '#4A3A2E', hair, [0, 0, 90], {rough: 0.7});
  three(stage, [sway(t, 2), 10, [540, 860]], 1);
  K.tagBox(stage, '쇳물', 690, 600, {size: 26, alpha: on * (1 - fa(t, pl.p10 - 0.3)), color: PAL.warm});
  K.tagBox(stage, '센 물줄기', 230, 520, {size: 26, alpha: jet, color: PAL.cool});
  K.tagBox(stage, '머리카락 굵기', 860, 1120, {size: 26, alpha: hair, color: PAL.border});
  K.tagBox(stage, '흑연', 260, 980, {size: 26, alpha: fa(t, pl.p10C), color: PAL.border});
  K.tagBox(stage, '윤활제', 820, 980, {size: 26, alpha: fa(t, pl.p10Lube), color: PAL.border});
  K.note(stage, t < pl.p10 - 0.3 ? '물 분무 · 알갱이 대부분 0.2 mm 아래 · 크기 과장' : '흑연 = 강철의 탄소 · 윤활제 = 금형에서 잘 빠지게', 540, NOTE_Y, {alpha: fa(t, pl.p9Spray)});
}

// ---------------------------------------------------------------------------------------------------
// press — 금형 단면(앞을 잘라 낸 그림): 가루를 붓고 위 펀치가 눌러 빈틈 62 → 10 %, 압력 0 → 600 MPa. 아래 펀치가 덩어리를 밀어 올린다.
// 덩어리는 알갱이가 맞물렸을 뿐이라, 모서리 몇 알이 떨어져 나간다.
// ---------------------------------------------------------------------------------------------------
const DX0 = 390, DX1 = 690, DYB = 1090, DA = 31;
const DIE = (() => { const out = []; for (let row = 0; row < 14; row++) for (let col = 0; col < 9; col++) for (const z of [-55, 0, 55]) out.push({col, row, z, x: DX0 + 18 + col * DA + (row % 2) * 6 + (rnd(out.length) - 0.5) * 6, h: 18 + row * DA * 0.92 + (rnd(out.length + 1) - 0.5) * 6, n: out.length}); return out; })();
function press(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.k11 - 0.2, '누르기', '금형에 붓고 위아래에서'], [pl.k12 - 0.2, '빈틈', '약 62 % → 약 10 %'], [pl.k13 - 0.2, '아직은', '맞물렸을 뿐 — 쉽게 부서진다']]);
  const fill = prog(t, pl.k11Die - 0.3, pl.k11Die + 0.9), pr = prog(t, pl.k11Press, pl.k12V10), comp = lerp(1, 0.42, pr);
  const lift = prog(t, pl.k12Shape - 0.2, pl.k12Shape + 1.0), up = prog(t, pl.k12V10 + 0.1, pl.k12Shape);
  const brk = t - pl.k13Break;
  W.reset();
  // 금형(공구강, 앞은 잘라 냄): 왼벽·오른벽·뒷벽
  W.box(DX0 - 140, 600, 140, 540, 240, PAL.tool, 1, {metal: 0.4, rough: 0.5});
  W.box(DX1, 600, 140, 540, 240, PAL.tool, 1, {metal: 0.4, rough: 0.5});
  W.box(DX0, 600, DX1 - DX0, 540, 20, '#3A3E46', 1, {z: -110});
  // 알갱이(아래부터 부어짐 → 눌림 → 밀려 올라감)
  const baseY = DYB - 340 * lift;
  for (const g of DIE) {
    const ts = g.row / 14, u = clamp((fill - ts * 0.7) / 0.3); if (u <= 0) continue;
    let x = g.x, y = baseY - g.h * comp - (1 - smooth(u)) * 400, z = g.z;
    const corner = g.row >= 12 && g.col >= 7 && g.z > 0;   // 모서리 몇 알
    if (corner && brk > 0) { const v = clamp(brk / 1.1); x += 40 * v; z += 260 * v; y += lerp(0, 330, v * v); }
    grain(W.V(x, y, z), 17, g.n + 900, PAL.fe, 1, pr);
  }
  // 아래 펀치(덩어리를 밀어 올린다), 위 펀치(내려와 누르고 빠진다)
  W.box(DX0 + 2, baseY, DX1 - DX0 - 4, 200, 220, PAL.toolHi, 1, {metal: 0.4, rough: 0.5});
  const topY = baseY - (18 + 13 * DA * 0.92 + 20) * comp - 20, punchY = lerp(lerp(420, topY, prog(t, pl.k11Press - 0.4, pl.k11Press + 0.1)), 300, up);
  W.box(DX0 + 2, Math.min(punchY, topY) - 220, DX1 - DX0 - 4, 220, 220, PAL.toolHi, 1 - 0.8 * up, {metal: 0.4, rough: 0.5});
  three(stage, [sway(t, 2) - 16, 12, [540, 860]], 1);
  // 계기: 압력, 빈틈
  const mpa = 600 * pr;
  meter(stage, '누르는 압력', mpa / 600, 70, 1196, 400, PAL.warm, fa(t, pl.k11Press - 0.3), `${Math.round(mpa)} MPa`);
  meter(stage, '빈틈(부피)', lerp(62, 10, pr) / 62, 610, 1196, 400, PAL.cool, fa(t, pl.k11Press - 0.3), `${Math.round(lerp(62, 10, pr))} %`);
  K.tagBox(stage, '손톱만 한 넓이에 약 6톤', 540, 536, {size: 28, alpha: fa(t, pl.k11Nail - 0.2) * (1 - fa(t, pl.k12 - 0.3)), color: PAL.warm});
  K.tagBox(stage, '위 펀치', 900, 600, {size: 26, alpha: fa(t, pl.k11Press - 0.3) * (1 - up), color: PAL.border});
  K.tagBox(stage, '아래 펀치', 900, Math.min(1060, baseY + 60), {size: 26, alpha: fa(t, pl.k11Die), color: PAL.border});
  K.tagBox(stage, '맞물렸을 뿐', 880, 640, {size: 28, alpha: fa(t, pl.k13Lock - 0.2), color: PAL.border});
  K.note(stage, '금형 단면(앞을 잘라 냄) · 알갱이 크기 과장', 540, 462, {alpha: fa(t, pl.k11Die)});
}

// ---------------------------------------------------------------------------------------------------
// furnace — 소결로 단면: 띠가 눌린 부품을 싣고 지나가며 가운데의 뜨거운 구간에서 달궈진다(빛 = 열). 질소·수소가 흐른다.
// 계기: 온도 자 0~1,600 °C — 지금 1,120 °C, 철의 녹는점 1,538 °C, 그 사이 418 °C.
// ---------------------------------------------------------------------------------------------------
const heatAt = x => x < 320 ? 0 : x < 430 ? smooth((x - 320) / 110) : x < 720 ? 1 : x < 900 ? 1 - smooth((x - 720) / 180) : 0;
function furnace(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.f14 - 0.2, '굽기(소결)', '1,120 °C 에서 30분쯤'], [pl.f15 - 0.2, '가마 속', '질소 + 수소 — 산소를 막는다']]);
  const heat = fa(t, pl.f14Kiln - 0.4, 0.8);
  W.reset();
  // 가마: 뒷벽·천장·바닥(앞은 잘라 냄)
  W.box(40, 600, 1000, 420, 20, '#2E3036', 1, {z: -160});
  W.box(40, 580, 1000, 30, 330, PAL.tool, 1, {metal: 0.2});
  W.box(40, 1010, 1000, 40, 330, PAL.tool, 1, {metal: 0.2});
  // 히터(빛 = 열)
  for (const y of [628, 990]) for (const z of [-110, 110]) W.rod(W.V(360, y, z), W.V(790, y, z), 14, PAL.heat, heat * 1.1, {glow: true});
  for (const y of [628, 990]) for (const z of [-110, 110]) W.rod(W.V(360, y, z), W.V(790, y, z), 12, '#6B4A35', 1);
  // 띠(오른쪽으로 감) + 눈금
  W.box(40, 952, 1000, 12, 240, '#55585F', 1, {metal: 0.4});
  for (let k = 0; k < 14; k++) { const x = 40 + ((k * 80 + t * 60) % 1000); W.box(x, 948, 8, 6, 240, '#7A7D84', 1); }
  // 부품: 작은 톱니바퀴(눌린 덩어리), 띠를 따라 흘러가며 뜨거운 구간에서 달궈진다
  for (let k = 0; k < 7; k++) {
    const x = 40 + ((k * 160 + t * 60) % 1120) - 60, h = heatAt(x);
    if (x < -40 || x > 1100) continue;
    W.gear(W.V(x, 925, 0), 58, 40, PAL.fe, 1, [-90, 0, 0], k * 20, {n: 12});
    if (h > 0.03) W.gear(W.V(x, 925, 0), 58.5, 41, PAL.heat, 0.8 * h * heat, [-90, 0, 0], k * 20, {n: 12, glow: true});
  }
  // 질소(N₂, 큰 짝)·수소(H₂, 작은 짝): 오른쪽에서 왼쪽으로 흐른다
  const gas = fa(t, pl.f15N2 - 0.3, 0.5);
  if (gas > 0.02) for (let k = 0; k < 26; k++) {
    const isH = k % 3 === 2, x = 1060 - ((k * 47 + t * (isH ? 120 : 80)) % 1060), y = 680 + rnd(k) * 240, z = (rnd(k + 9) - 0.5) * 240, an = t * 2 + k;
    const r = isH ? 7 : 11, dd = isH ? 7 : 11, col = isH ? PAL.h2 : PAL.n2, a = gas * (isH ? fa(t, pl.f15H2 - 0.2) : 1);
    W.ball(W.V(x - Math.cos(an) * dd, y - Math.sin(an) * dd, z), r, col, a); W.ball(W.V(x + Math.cos(an) * dd, y + Math.sin(an) * dd, z), r, col, a);
  }
  three(stage, [sway(t, 2) - 6, 16, [540, 820]], 1);
  // 온도 자(2D 계기)
  const aT = fa(t, pl.f14Temp - 0.3), x0 = 110, x1 = 930, y = 1150, X = v => lerp(x0, x1, v / 1600);
  if (aT > 0.01) withAlpha(c, aT, () => {
    line(c, [[x0, y], [x1, y]], PAL.bar, 3);
    for (const v of [0, 500, 1000, 1500]) { line(c, [[X(v), y - 8], [X(v), y + 8]], PAL.bar, 3); K.uText(stage, `${fmt(v)}`, X(v), y + 38, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...K.so}); }
    const now = 1120 * prog(t, pl.f14Temp - 0.3, pl.f14Temp + 0.6);
    rect(c, x0, y - 5, X(now) - x0, 10, 5, PAL.warm, null);
    K.uText(stage, `${fmt(now)} °C`, X(1120), y - 22, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
    const aM = fa(t, pl.f14Fe - 0.2);
    withAlpha(c, aM, () => { line(c, [[X(1538), y - 52], [X(1538), y + 12]], PAL.ink, 3, {cap: 'butt'}); K.uText(stage, '철 녹는점 1,538', X(1538) + 4, y - 62, {size: 24, weight: 700, color: PAL.ink, align: 'right', ...K.so}); });
    const aG = fa(t, pl.f14Gap - 0.2);
    withAlpha(c, aG, () => { line(c, [[X(1120), y + 54], [X(1538), y + 54]], PAL.warm, 3, {cap: 'butt'}); K.uText(stage, '418 °C 아래', X(1329), y + 86, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', ...K.so}); });
  });
  K.tagBox(stage, '히터', 230, 660, {size: 26, alpha: heat * (1 - fa(t, pl.f15 - 0.3)), color: PAL.warm});
  K.tagBox(stage, '질소 N₂', 250, 700, {size: 26, alpha: gas, color: PAL.cool, ...CHEM});
  K.tagBox(stage, '수소 H₂', 830, 700, {size: 26, alpha: gas * fa(t, pl.f15H2 - 0.2), color: PAL.cool, ...CHEM});
  K.tagBox(stage, '산소 없음 — 녹슬지 않게', 540, 520, {size: 28, alpha: fa(t, pl.f15O2 - 0.2), color: PAL.border});
  K.note(stage, '띠가 도는 소결로 단면 · 30분을 몇 초로 줄임', 540, 470, {alpha: fa(t, pl.f14 + 0.4)});
}

// ---------------------------------------------------------------------------------------------------
// neck — ① 맞닿은 두 알갱이: 원자가 모여들어 목이 자란다(목 지름 ÷ 알갱이 지름 0.04 → 0.42), 가마 속이라 은은히 달궈져 있다
//        ② 일곱 알갱이: 더 뜨겁게·오래 → 가운데가 가까워지며 틈이 둥글어지고 줄어든다 ③ 단면: 원자 줄의 방향이 다른 두 결정과 그 경계
// ---------------------------------------------------------------------------------------------------
const NR = 200, NC = [540, 820];
const NA = Array.from({length: 26}, (_, i) => ({side: i % 2 ? 1 : -1, up: i % 4 < 2 ? -1 : 1, an: 0.7 + rnd(i + 5) * 1.3}));
function neckScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.n16 - 0.2, '목', '맞닿은 점마다 원자가 모인다'], [pl.n17Hot - 0.3, '더 뜨겁게, 오래', '틈이 둥글어지며 줄어든다'], [pl.n18 - 0.2, '목 자리', '녹은 흔적 없이 경계만']]);
  const xn = lerp(0.04, 0.42, prog(t, pl.n16Touch - 0.2, pl.n17Hard)), sw = pl.n17Hot - 0.3, sw2 = pl.n18 - 0.3;
  const a1 = 1 - fa(t, sw, 0.45), a2 = fa(t, sw + 0.1, 0.45) * (1 - fa(t, sw2, 0.45)), a3 = fa(t, sw2 + 0.1, 0.45);
  if (a1 > 0.01) {
    W.reset();
    W.dumbbell(W.V(...NC, 0), NR, xn, 1, PAL.fe, 1, [0, 0, 90]);
    W.dumbbell(W.V(...NC, 0), NR * 1.003, xn, 1, PAL.heat, 0.1, [0, 0, 90], {glow: true});
    // 겉의 원자가 겉을 따라 목으로 모여든다(설명 모형)
    pl.gather.forEach((tt, i) => {
      const d = NA[i % NA.length], u = (t - tt) / 0.4; if (u < 0 || u > 1.15) return;   // 소리 n_atom(tt + 0.4)에 목에 닿는다
      const an0 = d.an, an = lerp(an0, 0.12, smooth(Math.min(1, u)));   // 맞닿은 점에서 잰 각(라디안)
      const cx = NC[0] + d.side * NR, x = cx - d.side * Math.cos(an) * (NR + 10), y = NC[1] + d.up * Math.sin(an) * (NR + 10);
      W.ball(W.V(x, y, 40), 15, '#E6E8EB', Math.min(1, (1.15 - u) * 6), {rough: 0.4});
    });
    three(stage, [sway(t, 4), 14, NC], a1);
    meter(stage, '목 지름 ÷ 알갱이 지름', xn / 0.6, 70, 1150, 420, PAL.warm, a1 * fa(t, pl.n16Neck - 0.3), xn.toFixed(2));
    K.tagBox(stage, '목', 540, 600, {size: 30, alpha: a1 * fa(t, pl.n16Neck - 0.2), color: PAL.warm});
    K.tagBox(stage, '모여드는 원자', 860, 560, {size: 26, alpha: a1 * fa(t, pl.n16Gather - 0.2) * (1 - fa(t, pl.n17 - 0.3)), color: PAL.border});
    K.note(stage, '설명 모형 · 실제 알갱이 지름 약 0.1 mm', 540, NOTE_Y, {alpha: a1 * fa(t, pl.n16 + 0.3)});
  }
  if (a2 > 0.01) {
    // 일곱 알갱이(가운데 하나 + 둘레 여섯): 가운데가 가까워지고(c 1 → 0.9) 목이 굵어지며 틈이 줄어든다
    const sh = prog(t, pl.n17Round - 0.4, pl.n17End), cc = lerp(1, 0.9, sh), r = 112, nk = lerp(0.42, 0.62, sh);
    const cen = [[0, 0], ...Array.from({length: 6}, (_, i) => [Math.cos(i * TAU / 6) * 2 * r * cc, Math.sin(i * TAU / 6) * 2 * r * cc])];
    W.reset();
    for (const [x, y] of cen) { W.ball(W.V(540 + x, 840 + y, 0), r, PAL.fe, 1, {rough: 0.6, metal: 0.2}); W.gball(W.V(540 + x, 840 + y, 0), r * 0.99, PAL.heat, 0.2 + 0.15 * sh); }
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
      const [ax, ay] = cen[i], [bx, by] = cen[j]; if (Math.hypot(ax - bx, ay - by) > 2.1 * r) continue;
      W.cyl(W.V(540 + (ax + bx) / 2, 840 + (ay + by) / 2, 0), nk * r, Math.hypot(ax - bx, ay - by) * 0.55, PAL.fe, 1, [0, 0, 90 - Math.atan2(by - ay, bx - ax) / D2R], {rough: 0.6, metal: 0.2});
    }
    three(stage, [sway(t, 3), 6, [540, 840]], a2);
    const pc = [540 + Math.cos(TAU / 12) * 2 * r * cc * 0.577, 840 + Math.sin(TAU / 12) * 2 * r * cc * 0.577];
    K.tagBox(stage, '틈', pc[0] + 150, pc[1] - 210, {size: 28, alpha: a2, color: PAL.cool});
    withAlpha(c, a2, () => line(c, [[pc[0] + 120, pc[1] - 190], [pc[0] + 8, pc[1] - 8]], PAL.cool, 3));
    K.note(stage, '설명 모형 · 고운 가루를 더 뜨겁게·오래 구울 때', 540, NOTE_Y, {alpha: a2});
  }
  if (a3 > 0.01) {
    W.reset();
    const R = 230, xs = 0.42, cc = 0.95, cx = 540, cy = 830, z0 = 40;
    W.dumbSlab(W.V(cx, cy, z0), R, xs, cc, PAL.feDim, 1, [0, 0, 0], {d: 80});
    // 원자 줄: 왼쪽 결정은 25°, 오른쪽 결정은 −20° — 같은 단면 위에 작은 공으로
    const prof = W.neckProfile(xs, cc, 300), half = ax => { let b = prof[0]; for (const q of prof) if (Math.abs(q[1] - ax) < Math.abs(b[1] - ax)) b = q; return b[0] * R; };
    const rowsA = prog(t, pl.n18Rows - 0.4, pl.n18Rows + 0.8);
    for (const [side, ang] of [[-1, 25], [1, -20]]) {
      const ca = Math.cos(ang * D2R), sa = Math.sin(ang * D2R);
      for (let k = -14; k <= 14; k++) for (let s = -26; s <= 26; s++) {
        const lx = s * 17 * ca - k * 22 * sa, ly = s * 17 * sa + k * 22 * ca, x = cx + side * (2 * R * cc) * 0.5 + lx, y = cy + ly;
        if ((x - cx) * side < 3) continue;
        if (Math.abs(y - cy) > half((x - cx) / R) - 6) continue;
        W.ball(W.V(x, y, z0 + 4), 6, side < 0 ? PAL.feHi : '#A9B0BA', rowsA, {rough: 0.5});
      }
    }
    const nh = half(0);
    W.rod(W.V(cx, cy - nh + 4, z0 + 8), W.V(cx, cy + nh - 4, z0 + 8), 7, PAL.gb, fa(t, pl.n18Gb - 0.3), {flat: true});
    three(stage, [sway(t, 2), 4, [cx, cy]], a3);
    K.tagBox(stage, '결정 경계', 540, 560, {size: 28, alpha: a3 * fa(t, pl.n18Gb - 0.2), color: PAL.warm});
    K.tagBox(stage, '원자 줄 방향이 다른 두 결정', 540, 1110, {size: 26, alpha: a3 * rowsA, color: PAL.border});
    K.note(stage, '설명 모형(단면) · 원자 크기 과장', 540, NOTE_Y, {alpha: a3});
  }
}

// ---------------------------------------------------------------------------------------------------
// uses — ① 깎아 만들기(덩어리 → 부품 + 부스러기) 대 분말야금(가루 → 부품) ② 맞물려 도는 톱니바퀴 ③ 기름을 머금은 베어링
// ---------------------------------------------------------------------------------------------------
const BEAR = (() => {
  const out = []; let n = 0;
  for (const [x, y] of hexGrid(-320, -320, 320, 320, 27)) { const r = Math.hypot(x, y); if (r < 168 || r > 300) continue; out.push({x, y, r, oil: rnd(n * 7 + 1) < 0.2, n: n++}); }
  return out;
})();
function uses(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.u19 - 0.2, '거의 완성된 모양으로', '재료를 거의 버리지 않는다'], [pl.u20 - 0.2, '쓰이는 곳', '자동차의 톱니바퀴 · 엔진 부품'], [pl.u21 - 0.2, '일부러 남긴 틈', '기름을 머금은 베어링']]);
  const a1 = 1 - fa(t, pl.u20 - 0.35, 0.35), a2 = fa(t, pl.u20 - 0.2, 0.35) * (1 - fa(t, pl.u21 - 0.35, 0.35)), a3 = fa(t, pl.u21 - 0.2, 0.35);
  if (a1 > 0.01) {
    W.reset();
    const cut = prog(t, pl.u19Cut - 0.2, pl.u19Most), form = prog(t, pl.u19Near - 0.4, pl.u19Most + 0.4);
    // 왼쪽: 통짜 덩어리를 깎는다 — 덩어리가 투명해지며 부스러기가 아래로 쌓인다
    W.cyl(W.V(300, 820, 0), 200, 150, PAL.fe, lerp(1, 0.12, cut), [0, 0, 0], {bias: 2});
    W.gear(W.V(300, 820, 0), 165, 70, PAL.fe, cut, [-90, 0, 0], 0, {n: 16});
    for (let k = 0; k < 40; k++) { const u = clamp((cut - k / 40 * 0.8) / 0.25); if (u <= 0) continue; W.box(300 + (rnd(k) - 0.5) * 300, lerp(820, 1120 - rnd(k + 2) * 30, u * u), 18, 7, 12, PAL.feHi, 1, {ry: rnd(k + 4) * 180, z: (rnd(k + 6) - 0.5) * 120}); }
    // 오른쪽: 가루 더미가 그대로 부품이 된다(부스러기 없음)
    for (let k = 0; k < 90; k++) { const an = k * 2.4, rr = 16 * Math.sqrt(k), u = 1 - smooth((form - 0.3) / 0.4); if (u <= 0.02) break; grain(W.V(780 + Math.cos(an) * rr, 860 - (1 - rr / 160) * 60, Math.sin(an) * rr), 14, k + 1300, PAL.fe, u); }
    W.gear(W.V(780, 820, 0), 165, 70, PAL.fe, smooth((form - 0.3) / 0.4), [-90, 0, 0], 0, {n: 16});
    three(stage, [sway(t, 2), 30, [540, 860]], a1);
    K.tagBox(stage, '깎아 만들기', 300, 580, {size: 28, alpha: a1, color: PAL.border});
    K.tagBox(stage, '분말야금', 780, 580, {size: 28, alpha: a1, color: PAL.warm});
    K.tagBox(stage, '부스러기', 300, 1170, {size: 26, alpha: a1 * cut, color: PAL.border});
  }
  if (a2 > 0.01) {
    W.reset();
    const sp = (t - pl.u20Gear) * 20 / 0.3 - 10;   // 이 하나(20°)가 0.3초마다 맞물림 자리(+x)를 지난다 — 소리 u_gear(u20Gear + 0.3k)에 이의 가운데가 그 자리
    W.gear(W.V(400, 830, 0), 200, 80, PAL.fe, 1, [-62, 0, 0], sp, {n: 18});
    W.gear(W.V(400 + 200 * 0.92 + 134 * 0.92, 830 - 0, 0), 134, 80, PAL.feHi, 1, [-62, 0, 0], -sp * 18 / 12 + 15, {n: 12});
    W.cyl(W.V(400, 830, 0), 40, 200, PAL.tool, 1, [-62 + 90, 0, 0], {metal: 0.4}); W.cyl(W.V(400 + 307, 830, 0), 32, 200, PAL.tool, 1, [-62 + 90, 0, 0], {metal: 0.4});
    three(stage, [sway(t, 2), 0, [540, 830]], a2);
    K.tagBox(stage, '맞물려 도는 톱니바퀴', 540, 1120, {size: 28, alpha: a2 * fa(t, pl.u20Gear - 0.2), color: PAL.border});
  }
  if (a3 > 0.01) {
    W.reset();
    const spin = fa(t, pl.u21Shaft - 0.3, 0.5), film = prog(t, pl.u21Shaft, pl.u21Self + 0.8);
    for (const g of BEAR) {
      if (g.oil) {   // 기름(한색): 틈에 머금었다가, 축이 돌면 안쪽 벽 쪽 것부터 배어 나와 축 둘레에 얇은 막을 만든다
        const go = clamp((film - (g.r - 168) / 140) / 0.4), an = Math.atan2(g.y, g.x) + go * (t - pl.u21Shaft) * 0.8, rr = lerp(g.r, 158, smooth(go));
        W.ball(W.V(540 + Math.cos(an) * rr, 830 + Math.sin(an) * rr, 6), 10, PAL.oil, fa(t, pl.u21Fifth - 0.3));
      } else grain(W.V(540 + g.x, 830 + g.y, 0), 13, g.n + 1500, '#A8865A', 1);
    }
    W.cyl(W.V(540, 830, -10), 148, 140, '#7C8088', 1, [90, 0, 0], {metal: 0.5, rough: 0.45});
    const ang = spin * (t - pl.u21Shaft) * 2.4;   // 축 앞면의 줄(돌아가는 것이 보이게)
    W.rod(W.V(540, 830, 72), W.V(540 + Math.cos(ang) * 130, 830 + Math.sin(ang) * 130, 72), 12, '#D9DCE0', spin);
    three(stage, [sway(t, 2), 4, [540, 830]], a3);
    K.tagBox(stage, '축', 540, 1110, {size: 28, alpha: a3 * fa(t, pl.u21Shaft - 0.2), color: PAL.border});
    K.tagBox(stage, '기름 ≈ 부피의 5분의 1', 540, 560, {size: 28, alpha: a3 * fa(t, pl.u21Fifth - 0.2), color: PAL.cool});
    K.note(stage, '소결 청동 베어링의 단면(설명 모형)', 540, NOTE_Y, {alpha: a3});
  }
}

// ---------------------------------------------------------------------------------------------------
// myth — 같은 단면 둘: 한 번 누르고 구운 것(빈틈 약 10 %) 대 다시 누르고 다시 구운 것(약 5 %, 통짜에 가까워짐)
// ---------------------------------------------------------------------------------------------------
function myth(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.m22 - 0.2, '가루라서 약할까?', '다시 누르고 다시 구우면']]);
  const pr = prog(t, pl.m22Again - 0.1, pl.m22Again + 0.5), bk = prog(t, pl.m22Bake - 0.2, pl.m22Bake + 0.9), hot = Math.sin(clamp((t - pl.m22Bake + 0.2) / 1.6) * Math.PI);
  W.reset();
  const cell = (cx, k, heat) => {
    const sp = lerp(52, 47, k), r = lerp(25.5, 26.5, k), sq = k;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x = cx + (i - 2.5) * sp + (j % 2) * sp * 0.5 - sp * 0.25, y = 1060 - j * sp * 0.9;
      W.cyl(W.V(x, y, 0), r, 60, PAL.fe, 1, [90, 0, 0], {sx: 1 + 0.08 * sq, sz: 1 - 0.06 * sq, metal: 0.25});
      if (heat > 0.03) W.cyl(W.V(x, y, 0), r * 1.01, 61, PAL.heat, 0.6 * heat, [90, 0, 0], {glow: true});
    }
  };
  cell(290, 0, 0); cell(790, 0.5 * pr + 0.5 * bk, hot);
  // 다시 누르는 펀치(오른쪽 위)
  const py = lerp(560, 1060 - 5 * 52 * 0.9 - 70, Math.sin(clamp((t - pl.m22Again + 0.55) / 1.1) * Math.PI));   // 소리 m_press 에 맞닿는다
  W.box(790 - 170, py - 120, 340, 120, 120, PAL.toolHi, fa(t, pl.m22Again - 0.6) * (1 - fa(t, pl.m22Bake + 0.4)), {metal: 0.4});
  three(stage, [sway(t, 2), 8, [540, 900]], 1);
  K.tagBox(stage, '한 번 누르고 굽기', 290, 1150, {size: 26, alpha: 1, color: PAL.border});
  K.tagBox(stage, '다시 누르고 다시 굽기', 790, 1150, {size: 26, alpha: 1, color: PAL.warm});
  K.uText(stage, '빈틈 약 10 %', 290, 610, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...K.so});
  K.uText(stage, `빈틈 약 ${Math.round(lerp(10, 5, 0.5 * pr + 0.5 * bk))} %`, 790, 610, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  K.note(stage, '단면 그림은 설명 모형 · 빈틈은 대표 철가루 자료의 어림', 540, NOTE_Y, {alpha: fa(t, pl.m22 + 0.4)});
}

// ---------------------------------------------------------------------------------------------------
// close — 처음의 톱니바퀴(가루에서 굳은 부품) + 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), a = fa(t, pl.z23 - 0.2, 0.5);
  W.reset();
  W.gear(W.V(540, 930, 0), 300, 80, PAL.fe, 1, [-52, 0, 0], t * 6, {n: GN});
  W.dumbbell(W.V(540, 930, 120), 60, 0.42, 1, PAL.feHi, fa(t, pl.z23Move - 0.2), [0, 0, 90]);
  three(stage, [sway(t, 2), 3, [540, 930]], 1, [0, 520, 1080, 740]);
  K.closing(stage, a, fa(t, pl.z23 + 0.4, 0.5));
}

export const scenes = {hook, origin, essence, powder, press, furnace, neck: neckScene, uses, myth, close};
