// 120 이중 슬릿 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 무대는 모두 three.js 3D(world3d.mjs, drawThree): 유리판·두 틈 난 판·물결 면·분자·빛·점·진공 관·나트륨 덩어리·야구공·확률 곡선.
// 2D 는 바탕·글(머리글·이름표·쪽지·숫자)·자막·계기뿐.
// 영상미 문법: 움직이는 것은 사슬의 고리 — 분자 하나의 물결이 두 틈을 함께 지나고(essence), 두 물결이 더해져 확률이 정해지고(sum),
// 분자는 한 점에 닿고, 점이 쌓여 줄무늬가 된다(hook·dots·close). 길의 정보가 바깥에 남으면 간섭 항이 사라져 무늬가 지워진다(which).
// 물결 면의 높이·줄무늬·확률 곡선·점의 분포는 모두 model.mjs 의 한 계산에서 나온다.
// 빛나는 것(glowMat → HDR 빛 지도): 영의 실험의 빛, 레이저, 레이저를 받아 빛나는 점, 달궈진 분자가 낸 빛 알갱이.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import * as M from './model.mjs';
import {plan, hookDots, minutes, visibility, arrived, KEEP, WT, SIDES, packetS, VP, S0, LAND, TFLY} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, rect, withAlpha, rgba, arrow, rng} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.vec;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.4) => fadeA(t, a, d) * (1 - fadeA(t, b, d));
const sway = (t, base, amp, per) => base + amp * Math.sin(2 * Math.PI * t / per);
const NOTE_Y = 1218;
const DOT = PAL.dot;

// ---- 공통 무대: 뒤 유리판, 앞 두 틈 난 판, 사이의 물결 면 --------------------------------------------------------------
const GHS = 4.1;                                                                  // 유리판 높이(공통)
function stageView(t, o = {}) { W.view(o.yaw ?? sway(t, -5, 3, 16), o.pitch ?? 28, V(0, 0, 0), o.at ?? [540, 900], o.zoom ?? 1); W.reset(); }
/** 점 i0..i1 을 유리판에 빛나는 점으로. k = 분포 번호, bright(i) = 밝기 배수, h = 유리판 높이 */
function dots(i0, i1, o = {}) {
  const c = o.color ?? DOT, r = o.r ?? 4.6, a = o.a ?? 1, k = o.k ?? 0, h = o.h ?? GHS, y0 = o.y0, steps = 24, cache = [];
  for (let q = 0; q <= steps; q++) cache.push(W.glowInk(c, 2 * q / steps));
  for (let i = Math.max(0, i0); i < i1; i++) {
    const kk = typeof k === 'function' ? k(i) : k, b = a * (0.55 + 0.35 * M.DR[i % M.N]) * (o.bright ? o.bright(i) : 1); if (b < 0.02) continue;
    const p = W.dotV(i % M.N, kk, y0, h); W.glows.add(p.x, p.y, p.z, r * (0.85 + 0.3 * M.DR[(i * 7) % M.N]), cache[Math.min(steps, Math.round(b / 2 * steps))]);
  }
}
/** 막 닿은 점의 번쩍임: 나이 age(초) */
function flash(p, age, k = 1) { if (age < 0 || age > 0.7) return; const q = 1 - age / 0.7; W.glows.add(p.x, p.y, p.z, 6 + 11 * q, W.glowInk(DOT, 2.2 * q * k)); W.ring(V(p.x, p.y, p.z + 0.05), 0.12 + 0.5 * (1 - q), 0.02, DOT, 1.2 * q * k, [0, 0, 0], true); }
/** 분자 하나의 비행: 앞쪽에서는 공·막대 모형, 판 가까이에서 물결 꾸러미가 되고, 닿으면 물결은 사라지고 한 점.
 *  → {u(x, d), s, molA, waveA}. 유리판에 닿은 뒤 물결은 0.15초에 걷힌다. */
function flight(t, t0) {
  const s = packetS(t, t0), end = M.L + LAND, on = t >= t0 && s <= end + 0.5;
  const waveA = on ? smooth((s + 2.1) / 0.9) * (1 - smooth((s - end) / 0.4)) : 0, molA = on ? smooth((s + S0) / 0.4) * (1 - smooth((s + 1.7) / 0.9)) : 0;
  return {s, on, waveA, molA, u: (x, d) => waveA * M.wavePacket(x, d, s, t)};
}
function flyingMol(t, f, kind = 'pcLo', scale = 0.062, heat = 0) { if (f.molA > 0.01) W.molecule(kind, V(0, 0.42, W.ZS - f.s), scale, [1.15 + 0.5 * Math.sin(t * 1.7), t * 1.3, t * 0.9], f.molA, heat); }
const FAR = {front: W.ZS + 1.9};                                                    // 물결 면의 앞 끝(판 앞쪽)
const packets = (t, list) => { let i = -1; for (let k = 0; k < list.length; k++) if (t >= list[k]) i = k; return i; };
const landed = (t, list) => list.filter(t0 => t >= t0 + TFLY).length;

/** 이름표 + 가리키는 선(2D): 글 상자 (x, y) → 3D 점 */
function callout(stage, s, x, y, v, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return; const q = Array.isArray(v) ? v : W.project(v), dy = y < q[1] ? 24 : -24;
  withAlpha(stage.ctx, a, () => { line(stage.ctx, [[x, y + dy], q], o.color || PAL.border, 3); stage.ctx.beginPath(); stage.ctx.arc(q[0], q[1], 6, 0, 7); stage.ctx.fillStyle = o.color || PAL.border; stage.ctx.fill(); });
  K.tagBox(stage, s, x, y, {size: o.size || 28, alpha: a, color: o.color});
}
/** 가로 막대 계기 */
function bar(stage, x, y, w, q, label, o = {}) {
  const c = stage.ctx, a = o.alpha ?? 1; if (a <= 0.01) return;
  withAlpha(c, a, () => { const h = o.h ?? 24; K.unlitRect(stage, x - 8, y - h, w + 16, h * 2, 1); rect(c, x, y - h / 2, w, h, h / 2.5, rgba('#0E0E10', 0.9), PAL.border, 2);
    if (q > 0.004) rect(c, x + 3, y - h / 2 + 3, Math.max(4, (w - 6) * clamp(q)), h - 6, h / 3.4, o.color || PAL.cool);
    if (label) K.uText(stage, label, x, y - h / 2 - 22, {size: 28, weight: 700, color: PAL.muted, align: 'left', ...K.so});
    if (o.value) K.uText(stage, o.value, x + w, y - h / 2 - 22, {size: 30, weight: 700, color: o.valueColor || PAL.ink, align: 'right', ...K.so}); });
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0~2.1초 점 수천 개가 줄줄이 찍혀 줄무늬 → 3.5초 지워지고 처음 상태(분자 하나가 두 틈으로 다가간다)
// ---------------------------------------------------------------------------------------------------
const HH = 5.9;
function hook(stage, t, p, ctx) {
  const pl = P(ctx), mv = prog(t, pl.hView[0], pl.hView[1]), wipe = prog(t, pl.hWipe[0], pl.hWipe[1]), h = lerp(HH, GHS, mv);
  stageView(t, {yaw: lerp(-3, sway(t, -5, 3, 16), mv), pitch: lerp(14, 28, mv), at: [540, lerp(1098, 900, mv)], zoom: lerp(1.13, 1, mv)});
  W.glass(1, {h}); W.slitPlate(1, {y0: lerp(-0.62, -1.15, mv)});
  const n = hookDots(t), live = 1 - smooth((t - pl.hWipe[0]) / 0.8);
  // 물결: 줄무늬와 함께 흐르다가 지워질 때 잦아든다. 그 뒤 분자 하나가 다가와 물결 꾸러미가 된다.
  const f = flight(t, pl.hOne);
  const gr = lerp(0.25, 0.95, smooth(t / 0.9));   // 물결도 점과 함께 자라난다
  W.waves((x, d) => (live > 0.01 ? live * gr * M.waveSteady(x, d, t) : 0) + (f.waveA > 0 ? f.u(x, d) : 0), 0.24, FAR);
  if (wipe < 1) dots(0, n, {h, r: 7.4, a: 1.15, bright: i => 1 - smooth((wipe * 1.35 - (M.DX[0][i % M.N] / M.HALF + 1) / 2 * 1.0) / 0.35)});
  if (t < 2.2) for (let q = Math.max(0, n - 26); q < n; q++) { const v = W.dotV(q, 0, undefined, h), k = (q - (n - 26)) / 26; W.glows.add(v.x, v.y, v.z, 9 + 8 * k, W.glowInk(DOT, 1.6 * k)); }
  // 날아가는 분자: 한 번에 하나씩(0.3초마다 다음 것)
  if (t < pl.hWipe[0]) { const T = 0.3, q = (t % T) / T, z = lerp(W.ZS + 2.2, W.ZS + 0.1, q), k = Math.floor(t / T); W.molecule('pcLo', V(0.5 * Math.sin(k * 2.4), 0.75, z), 0.115, [0.75, 0.5 + k + q, 0.4 * k], 1 - smooth((q - 0.8) / 0.2)); }
  flyingMol(t, f);
  W.draw(stage, {rect: [0, 420, 1080, 840], feather: [90, 30]});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (pl.hookEnd - 0.35)) / 0.35));
  K.notePlate(stage, '빨리 감기', 150, NOTE_Y - 2, {size: 28, alpha: win(t, 0.25, pl.hWipe[0] - 0.2, 0.25)});
}

// ---------------------------------------------------------------------------------------------------
// light — 1800년대 초 영: 두 틈을 지난 빛이 막에 줄무늬(빛) → 물결 면, 마루 + 마루 = 밝음, 마루 + 골 = 어두움(같은 시계의 계기)
// ---------------------------------------------------------------------------------------------------
const X1 = M.fringeX(1), X15 = M.fringeX(1.5);
const lightI = (x, d) => { const a = M.waveSteady(x, d, 0, 99), b = M.waveSteady(x, d, Math.PI / 2 / M.OMEGA, 99); return a * a + b * b; };
const probe = (t, x) => { const r1 = Math.hypot(x + M.D / 2, M.L), r2 = Math.hypot(x - M.D / 2, M.L); return [r1, r2].map(r => Math.cos(M.KW * r - M.OMEGA * 0.42 * t)); };
function light(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, fr = t < pl.lPass ? lerp(-1.95, -0.05, easeOut(clamp((t - pl.l0) / 1.8))) : 5.2 * (t - pl.lPass), open = prog(t, pl.lSlit - 0.15, pl.lSlit + 0.75), wv = prog(t, pl.lWave - 0.5, pl.lWave + 0.7), gA = fadeA(t, pl.lCrest - 0.5) * (1 - fadeA(t, pl.lightEnd - 0.3, 0.3)), dark = prog(t, pl.lTrough - 0.1, pl.lTrough + 0.8);
  K.headList(stage, t, [[0, '1800년대 초 토머스 영', '빛이 그린 줄무늬'], [pl.lMeet - 0.2, '두 틈에서 퍼진 파동', '더해지거나 지워진다']]);
  stageView(t, {at: [540, lerp(900, 842, wv)], zoom: lerp(1, 0.97, wv), pitch: lerp(28, 30, wv)});
  const gh = lerp(GHS, 3.55, wv); W.glass(1, {h: gh, color: '#26272C'}); W.slitPlate();
  // 막힌 판에 '슬릿'이 열린다: 틈을 막은 조각이 아래로 내려간다
  if (open < 1) for (const s of [-1, 1]) W.slab(V(s * M.D / 2, -1.15 + 0.785 * (1 - open), W.ZS), M.A, 1.57 * (1 - open) + 0.001, 0.15, '#8D9098', 1, {rough: 0.6});
  const tw = t * 0.42, reach = clamp((fr - M.L) / 1.6);
  // 바닥의 빛: 두 틈을 지난 빛이 퍼져 나가는 자리(시간 평균 밝기). 물결이 일어나면 옅어진다.
  W.waves((x, d) => wv * 0.95 * M.waveSteady(x, d, tw), 0.24, FAR);
  if (wv < 0.98) W.lightSheet.set(-M.HALF, M.HALF, W.ZG + 0.03, W.ZS + 1.9, 0.03, W.glowInk(PAL.light, 0.75 * (1 - wv)), (x, z) => { const d = W.ZS - z; return d < 0 ? (0.42 + 0.14 * Math.sin(2 * Math.PI * (d - 1.6 * t) / 0.8)) * Math.exp(-Math.pow(x / 3, 6)) * smooth((fr - d) / 0.5) : lightI(x, d) * 1.25 * smooth((fr - Math.hypot(x, d) + 0.9) / 0.6); });
  // 막의 빛 무늬
  const col = W.glowInk(PAL.light, 1.15);
  if (reach > 0) W.lightBands.set(W.ZG + 0.02, x => { const q = Math.pow(M.prob(x) / M.PMAX, 1.35) * smooth((fr - Math.hypot(Math.abs(x) - 1.2, M.L)) / 0.9); return [W.GY0 + 0.1, W.GY0 + gh - 0.1, col.map(v => v * q)]; });
  // 살피는 자리: 두 틈에서 그 자리까지의 길
  const x = lerp(X1, X15, dark), target = V(x, 0.95, W.ZG + 0.06);
  if (gA > 0.01) { for (const s of [-1, 1]) W.rod(V(s * M.D / 2, 0.42, W.ZS - 0.1), target, 5, PAL.ink, 0.85 * gA, 'mat'); W.ring(target, 0.24, 0.05, PAL.warm, gA); }
  W.draw(stage, {rect: [0, 420, 1080, wv > 0.9 ? 720 : 830]});
  const l = W.project(V(-M.D / 2, -0.35, W.ZS + 0.1)), r = W.project(V(M.D / 2, -0.35, W.ZS + 0.1)), sa = win(t, pl.lSlit, pl.lWave - 0.6);
  callout(stage, '좁은 틈 둘 = 이중 슬릿', 540, 1205, l, {alpha: sa, color: PAL.warm}); withAlpha(c, sa, () => { line(c, [[540, 1181], r], PAL.warm, 3); c.beginPath(); c.arc(r[0], r[1], 6, 0, 7); c.fillStyle = PAL.warm; c.fill(); });
  // 계기: 그 자리에 온 두 물결(왼쪽)과 합(오른쪽) — 화면의 물결과 같은 시계
  if (gA > 0.01) withAlpha(c, gA, () => {
    const box = (x0, w) => rect(c, x0, 1112, w, 122, 12, rgba('#101013', 0.92), PAL.border, 2); const y0 = 1173;
    K.unlitRect(stage, 60, 1100, 960, 140, 1); box(76, 420); box(556, 420);
    const trace = (x0, w, f, colr, lw, y0 = 1173, H = 24) => { const pts = []; for (let k = 0; k <= 90; k++) { const q = k / 90; pts.push([x0 + 14 + q * (w - 28), y0 - H * f(t - (1 - q) * 1.9)]); } line(c, pts, colr, lw); };
    trace(76, 420, s => probe(s, x)[0], PAL.coolHi, 5, 1145, 17); trace(76, 420, s => probe(s, x)[1], PAL.cool, 5, 1201, 17);
    trace(556, 420, s => { const [a, b] = probe(s, x); return a + b; }, PAL.warmHi, 6);
    stage.text('=', 526, y0, {size: 40, weight: 700, color: PAL.ink, align: 'center'});
  });
  K.tagBox(stage, '마루 + 마루 → 밝다', 540, 1062, {size: 32, alpha: gA * win(t, pl.lCrest, pl.lTrough - 0.2, 0.3), color: PAL.warm});
  K.tagBox(stage, '마루 + 골 → 어둡다', 540, 1062, {size: 32, alpha: gA * fadeA(t, pl.lTrough + 0.3, 0.3), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// wave — 1924 드브로이: 날아가는 알갱이에 물결 꾸러미가 함께 간다 → 무겁고 빠를수록 파장 ↓ → 큰 분자의 파장은 분자의 약 300분의 1(확대)
// ---------------------------------------------------------------------------------------------------
const MS = 0.46, ZMAX = 44, EDGE = [7.43 + 0.25 * Math.cos(0.9), 1.24 + 0.25 * Math.sin(0.9)];       // 확대할 자리: 맨 끝 수소 원자의 가장자리(옹스트롬)
function wave(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, mol = fadeA(t, pl.vMol - 0.35, 0.5);
  K.headList(stage, t, [[0, '1924 드브로이', '알갱이도 파동의 성질을'], [pl.v5 - 0.2, '무겁고 빠를수록', '파장이 짧다'], [pl.vMol - 0.2, '큰 분자의 파장', '분자 크기의 약 300분의 1']]);
  if (mol < 0.99) {
    const wv = prog(t, pl.vWave - 0.4, pl.vWave + 0.7), ma = prog(t, pl.vMass - 0.1, pl.vMass + 0.6), sp = prog(t, pl.vFast - 0.1, pl.vFast + 0.6), a = 1 - mol;
    const lam = 1.7 / ((1 + 0.9 * ma) * (1 + 1.1 * sp)), k = 2 * Math.PI / lam, inn = easeOut(clamp((t - pl.v0) / 1.6));
    const xc = lerp(-6.5, 0, inn) + 0.35 * Math.sin(1.1 * (t - pl.v0)) * inn, R = 0.85 * (1 + 0.3 * ma);
    W.view(sway(t, -14, 5, 13), 32, V(0, 0, 0), [540, 790], 1.02); W.reset();
    // 물결 꾸러미(수평면) + 그 위를 함께 가는 알갱이(물결이 커지면 옅어진다 — 같은 하나를 두 모습으로)
    const ph = 5.2 * (t - pl.v0) * (1 + 0.8 * sp);
    W.sheet.set(-4.7, 4.7, -2.5, 2.5, -0.75, 0.85 * Math.pow(lam / 1.7, 0.6), (x, z) => { const X = x - xc; return wv * Math.exp(-X * X / 5.2 - z * z / 1.9) * Math.cos(k * X - ph); }, {a: 1, gain: 1.15});
    W.ball(V(xc, 1.45 + 0.35 * (1 - wv), 0), R, '#9A9DA6', 1 - 0.55 * wv, {rough: 0.5, hi: true});
    // 파장 자: 마루에서 다음 마루까지
    const ra = fadeA(t, pl.v5 - 0.1) * wv, x0 = xc + (ph / k) % lam - lam * Math.round(((ph / k) % lam) / lam);
    const zz = 1.95, yy = 0.1; W.rod(V(x0, yy, zz), V(x0 + lam, yy, zz), 7, PAL.warm, ra); for (const q of [x0, x0 + lam]) W.rod(V(q, yy - 0.2, zz), V(q, yy + 0.2, zz), 7, PAL.warm, ra);
    W.draw(stage, {rect: [0, 440, 1080, 640], alpha: a});
    const m = W.project(V(x0 + lam / 2, yy, zz)); K.tagBox(stage, '파장', m[0], m[1] + 52, {size: 30, alpha: ra * a, color: PAL.warm});
    const ba = fadeA(t, pl.v5 - 0.2) * a;
    bar(stage, 130, 1140, 370, 0.4 * (1 + 0.9 * ma), '무게', {alpha: ba, color: PAL.grey}); bar(stage, 580, 1140, 370, 0.38 * (1 + 1.1 * sp), '빠르기', {alpha: ba, color: PAL.grey});
    K.note(stage, '물결은 확률의 파동 — 설명용 모형', 540, NOTE_Y, {alpha: fadeA(t, pl.vWave + 0.4) * a});
  }
  if (mol > 0.01) {
    // 분자에서 그 파장까지: 끝에 있는 수소 원자의 가장자리로 40배 확대. 같은 자 — 물결의 파장 = 0.0517 옹스트롬.
    const zq = prog(t, pl.vZoom - 0.1, pl.vHund + 0.9), Z = Math.exp(Math.log(ZMAX) * zq), s = MS * Z, F = lerp(0, 1, smooth(zq * 2.2));
    W.view(lerp(-14, 0, zq), lerp(10, 16, zq), V(0, 0, 0), [540, 795], 1); W.reset();
    const ox = -EDGE[0] * s * F, oy = -EDGE[1] * s * F, zb = -0.3 * s - 0.4;
    if (Z < 18) W.molecule('pc', V(ox, oy, zb), s, [0, 0, 0], 1);
    if (Z > 5) W.ball(V(ox + 7.43 * s, oy + 1.24 * s, zb), 0.2512 * s, '#D9D5CC', 1, {rough: 0.5, hi: true});
    const lam = M.PC_LAMBDA * 1e10 * s, vis = smooth((lam - 0.2) / 0.5), k = 2 * Math.PI / lam;
    if (vis > 0.01) W.strip.set(-5.6, 5.6, -0.28, 0.28, 0, 0.22 * vis, x => Math.cos(k * x - 5 * t), {gain: 1.0, a: 0.99});
    if (vis < 0.99) W.rod(V(-5.6, 0, 0.05), V(5.6, 0, 0.05), 3.2, PAL.cool, 1 - vis);
    if (vis > 0.5) { const x0 = Math.round(0 / lam) * lam, y = 0.62; W.rod(V(x0, y, 0.3), V(x0 + lam, y, 0.3), 7, PAL.warm, vis); for (const q of [x0, x0 + lam]) W.rod(V(q, y - 0.2, 0.3), V(q, y + 0.2, 0.3), 7, PAL.warm, vis); }
    W.draw(stage, {rect: [0, 440, 1080, 730], alpha: mol});
    const big = mol * (1 - smooth(zq * 5));
    withAlpha(c, big, () => { const a = W.project(V(ox - 7.6 * s, oy - 7.6 * s, zb)), b = W.project(V(ox + 7.6 * s, oy - 7.6 * s, zb)), y = 1140; arrow(c, [540, y], [a[0], y], PAL.muted, 4); arrow(c, [540, y], [b[0], y], PAL.muted, 4); });
    K.tagBox(stage, '분자 크기 약 1.5나노미터', 540, 1140, {size: 32, alpha: big});
    K.tagBox(stage, '파장 약 0.005나노미터', 594, 700 - 40, {size: 32, alpha: mol * smooth((zq - 0.8) / 0.2), color: PAL.warm});
    K.tagBox(stage, '분자 끝의 수소 원자', 330, 1090, {size: 28, alpha: mol * smooth((zq - 0.6) / 0.25)});
    K.uText(stage, `확대 ${Math.round(Z)}배`, 540, NOTE_Y - 4, {size: 34, weight: 700, color: PAL.ink, align: 'center', alpha: mol * smooth(zq * 6), ...K.so});
  }
}

// ---------------------------------------------------------------------------------------------------
// setup — 2012 빈 대학: 원자 58개 색소 분자 → 진공 관 속을 날아감 → 아주 얇은 판의 나란한 틈(50 nm) → 둘만 남겨 설명
// ---------------------------------------------------------------------------------------------------
const NS = 7;                                                                     // 화면에 보이는 틈 수(간격 1 = 100 nm, 너비 0.5 = 50 nm)
function grating(a, close) {
  const h = 3.4, y0 = -1.7, d = 0.1, col = '#8D9098';
  for (let i = 0; i <= NS; i++) { const x = (i - NS / 2), w = i === 0 || i === NS ? 1.05 : 0.5; W.slab(V(x + (i === 0 ? -0.275 : i === NS ? 0.275 : 0), 0, 0), w, h - 0.7, d, col, a, {rough: 0.55}); }
  for (const s of [-1, 1]) W.slab(V(0, s * (h / 2 - 0.175), 0), NS + 1.6, 0.35, d, col, a, {rough: 0.55});
  // 닫는 판: 가운데 둘(번호 3·4 의 사이)만 남기고 아래에서 올라온다
  for (let i = 0; i < NS; i++) { if (i === 2 || i === 4) continue; const q = close(i); if (q > 0.01) W.slab(V(i - NS / 2 + 0.5, y0 + 0.35 + (h - 0.7) * q / 2, -0.09), 0.62, (h - 0.7) * q, 0.06, '#5A5D66', a, {rough: 0.7}); }
}
function setup(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, pA = fadeA(t, pl.u7 - 0.35, 0.5), two = fadeA(t, pl.uTwo - 0.3, 0.5);
  K.headList(stage, t, [[0, '2012 빈 대학 실험', '원자 58개짜리 색소 분자'], [pl.u7 - 0.2, '분자가 지나는 판', '두께 10나노미터'], [pl.u8 - 0.2, '실제 판의 틈은 여럿', '원리는 틈 둘과 같다']]);
  if (pA < 0.99) {
    const go = prog(t, pl.uVac - 0.3, pl.uFly + 0.2), a = 1 - pA;
    W.view(sway(t, -10, 8, 11), 14, V(0, 0, 0), [540, 805], 1); W.reset();
    // 분자: 크게 돌며 보이다가 작아져 진공 관 속으로, 왼쪽에서 오른쪽으로 되풀이해 날아간다(한 번에 하나)
    const s = lerp(0.43, 0.16, go), fly = Math.max(0, t - pl.uFly), x = go < 1 ? lerp(0, -3.6, go) : -3.6 + fly * 3.1;
    const T = 8.6 / 3.1, xx = x > 5 ? -4.6 + ((fly - T) * 3.1) % 9.6 : x;
    W.molecule('pc', V(xx, 0, 0), s, [lerp(-0.45, -1.0, go) + 0.35 * Math.sin(t * 0.9), 0.5 * Math.sin(t * 0.7) + go * t * 1.1, 0.35 * (t - pl.u0)], 1);
    if (go > 0.02) {
      W.tube(V(0, 0, 0), 11.5, 1.75, go);
      for (let k = -1; k <= 1; k++) { W.ring(V(k * 3.6, 0, 0), 1.8, 0.16, '#8A8D95', go, [0, 90, 0]); W.ring(V(k * 3.6 + 0.16, 0, 0), 1.8, 0.16, '#6E7178', go, [0, 90, 0]); }
    }
    W.draw(stage, {rect: [0, 440, 1080, 740], alpha: a});
    K.tagBox(stage, '프탈로시아닌 — 파란 색소', 540, 1175, {size: 30, alpha: a * win(t, pl.u58 - 0.2, pl.uVac - 0.4), color: PAL.cool});
    K.tagBox(stage, '공기를 뺀 관(진공)', 540, 1060, {size: 32, alpha: a * go});
    K.note(stage, '분자를 크게 그림', 540, NOTE_Y - 30, {alpha: a * go});
  }
  if (pA > 0.01) {
    const turn = prog(t, pl.u7 - 0.3, pl.uRow + 1.2);
    W.view(lerp(-52, -20, turn) + sway(t, 0, 3, 9), 17, V(0, 0, 0), [540, 775], 1.14); W.reset();
    const many = win(t, pl.u8 - 0.1, pl.uTwo - 0.4);
    grating(1, i => prog(t, pl.uTwo - 0.3 + 0.1 * (i > 2 ? i - 2 : i), pl.uTwo + 0.4 + 0.1 * (i > 2 ? i - 2 : i)));
    // 틈 너비 표시: 가운데 틈의 두 가장자리(3D 막대)
    const na = fadeA(t, pl.u50 - 0.1) * (1 - fadeA(t, pl.u8 - 0.3, 0.3)), yb = -0.35; if (na > 0.01) { W.rod(V(-0.25, yb, 0.12), V(0.25, yb, 0.12), 8, PAL.warm, na); for (const q of [-0.25, 0.25]) W.rod(V(q, yb - 0.24, 0.12), V(q, yb + 0.24, 0.12), 8, PAL.warm, na); }
    // 세는 빛깔: 틈 하나씩 테를 두른다
    for (let i = 0; i < NS; i++) { const x = i - NS / 2 + 0.5, a1 = many * smooth((t - pl.u8 - 0.16 * i) / 0.2), a2 = i === 2 || i === 4 ? two : 0, a = Math.max(a1 * (1 - two), a2); if (a > 0.02) for (const q of [-0.27, 0.27]) W.rod(V(x + q, -1.35, 0.1), V(x + q, 1.35, 0.1), 7, PAL.cool, a, 'mat'); }
    // 다가오는 분자(크게 그림): 판 앞에서 흐려진다 — 어느 틈인지는 말하지 않는다
    for (const t0 of [...pl.uFlyPk, pl.u8 - 0.4, pl.uTwo + 1.0]) { const q = (t - t0) / 1.5; if (q > 0 && q < 1) W.molecule('pcLo', V(lerp(-3.4, -1, q), lerp(-0.2, 0.7, q), lerp(9, 0.5, q)), 0.08, [1 + q, 2 * q, q], smooth(q * 6) * (1 - smooth((q - 0.8) / 0.2))); }
    W.draw(stage, {rect: [0, 440, 1080, 740], alpha: pA});
    const m = W.project(V(0, yb, 0.12)); callout(stage, '틈 너비 50나노미터', 540, 1120, [m[0], m[1] + 20], {size: 34, alpha: na, color: PAL.warm});
    const l = W.project(V(-1, -1.3, 0.1)), r = W.project(V(1, -1.3, 0.1));
    callout(stage, '둘만 남겨 살펴본다', 540, 1120, l, {size: 34, alpha: two, color: PAL.cool}); withAlpha(c, two, () => { line(c, [[540, 1096], r], PAL.cool, 3); c.beginPath(); c.arc(r[0], r[1], 6, 0, 7); c.fillStyle = PAL.cool; c.fill(); });
    K.tagBox(stage, '실제 판에는 틈이 아주 많다', 540, 1120, {size: 34, alpha: many * (1 - two) * fadeA(t, pl.u8)});
    K.note(stage, '분자는 크게 그림 — 실제로는 틈 너비의 약 30분의 1', 540, NOTE_Y - 20, {alpha: pA});
  }
}

// ---------------------------------------------------------------------------------------------------
// dots — 분자가 유리창에 하나씩 붙고, 레이저를 비추면 점으로 빛난다 → 실험 시계 2·20·40·90분 → 줄무늬
// ---------------------------------------------------------------------------------------------------
const DH = 5.2, DY = -2.6, D9 = [11, 25, 38, 7];                                    // 처음 붙는 분자 넷의 점 번호
function dotsScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, m = minutes(t, pl), clockA = fadeA(t, pl.d10 - 0.6), lz = win(t, pl.dLaser - 0.1, pl.d10 - 0.5, 0.35), lit = fadeA(t, pl.dGlow - 0.15, 0.35);
  K.headList(stage, t, [[0, '유리창에 하나씩', '레이저를 비추면 점으로 빛난다'], [pl.d10 - 0.3, '처음 몇 분', '흩어진 점들'], [pl.d11 - 0.2, '90분 동안 쌓이자', '줄무늬가 드러난다']]);
  const q = prog(t, pl.d10 - 1.0, pl.d10 + 0.4);
  // 처음에는 유리 가까이(붙는 분자가 크게 보임), 그 뒤 유리판 전체
  W.view(lerp(-24, sway(t, -4, 5, 15), q), lerp(12, 7, q), V(lerp(0.4, 0, q), lerp(0.2, 0, q), W.ZG), [540, 780], lerp(1.5, 1.07, q)); W.reset();
  W.glass(1, {h: DH, y0: DY});
  const at = i => W.dotV(i, 0, DY, DH);
  const near = i => { const v = at(i); return V([-1.1, 0.55, -0.45, 1.75][D9.indexOf(i)], [0.85, 0.15, -0.95, -0.7][D9.indexOf(i)], v.z); };
  pl.d9Pk.forEach((t0, k) => {
    const u = clamp((t - t0) / 1.0), v = near(D9[k]); if (t < t0) return;
    const z = lerp(7, 0.05, u), fin = 1 - fadeA(t, pl.d10 - 0.9, 0.4);
    if (fin > 0.01) W.molecule('pcLo', V(v.x + (1 - u) * -0.6, v.y + (1 - u) * -0.5, v.z + z), 0.058, u < 1 ? [0.6 + 2 * (1 - u), 2.4 * (1 - u), k] : [0, 0, k], fin * smooth(u * 5));
    if (lit > 0.01) { const f = fin * lit * (0.92 + 0.08 * Math.sin(t * 9 + k)); W.glows.add(v.x, v.y, v.z + 0.12, 34, W.glowInk(DOT, 1.35 * f)); flash(V(v.x, v.y, v.z + 0.12), t - pl.dGlow - 0.05 * k, 0.8); }
  });
  // 레이저: 오른쪽 아래 뒤에서 비스듬히 — 붙은 분자들을 비춘다
  if (lz > 0.01) { const s = V(5.2, -3.4, W.ZG + 2.6), e = V(0.35, 0.3, W.ZG + 0.02); W.rod(s, e, 14, PAL.light, 0.5 * lz, 'glow'); W.rod(s, e, 5, PAL.light, 1.3 * lz, 'glow'); W.lightPool(e.x, e.y, e.z + 0.02, 2.6, W.glowInk(PAL.light, 0.2 * lz)); }
  const n = M.dotsAt(m); if (m > 0) dots(0, n, {h: DH, y0: DY, r: lerp(7.5, 5.0, smooth(n / 900)), a: clockA, bright: i => 1 + 0.9 * (1 - smooth((n - i) / Math.max(3, n * 0.03)))});
  if (m > 0 && n < 130) flash(at(n - 1), (m - (n - 1) * 90 / M.N90) / 2.6 * 5, 0.7);
  W.draw(stage, {rect: [0, 440, 1080, 640]});
  K.tagBox(stage, '레이저', 860, 1010, {size: 30, alpha: lz, color: PAL.warm});
  K.tagBox(stage, '달라붙은 분자', 260, 1010, {size: 30, alpha: win(t, pl.dStick + 0.5, pl.d10 - 0.9)});
  // 실험 시계
  if (clockA > 0.01) withAlpha(c, clockA, () => {
    const x0 = 150, w = 780, y = 1172; K.unlitRect(stage, 100, 1090, 880, 150, 1);
    rect(c, x0, y - 10, w, 20, 8, rgba('#0E0E10', 0.9), PAL.border, 2); rect(c, x0 + 3, y - 7, Math.max(6, (w - 6) * m / 90), 14, 5, PAL.warm);
    [2, 20, 40, 90].forEach(v => { const x = x0 + w * v / 90, on = m >= v - 0.05; line(c, [[x, y + 12], [x, y + 22]], on ? PAL.warmHi : PAL.grey, 3); K.uText(stage, `${v}분`, x, y + 42, {size: 28, weight: 700, color: on ? PAL.ink : PAL.grey, align: 'center', ...K.so}); });
    K.uText(stage, `${Math.floor(m)}분`, 540, y - 50, {role: 'display', size: 60, weight: 700, color: PAL.ink, align: 'center', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// essence — 분자 하나의 물결이 두 틈을 함께 지나고, 닿을 때는 한 점(한 번에 한 분자만)
// ---------------------------------------------------------------------------------------------------
const LANDS = (() => { const o = [], z = [0, 1, -1, 2, 0, -2, 1, 0]; for (const m of z) { const x = M.fringeX(m); for (let i = 0; i < 900; i++) if (!o.includes(i) && Math.abs(M.DX[0][i] - x) < 0.25 && M.DY[i] > 0.45 && M.DY[i] < 0.8) { o.push(i); break; } } return o; })();   // 닿는 자리: 줄마다 하나씩(같은 분포에서 뽑힌 점)
function essence(stage, t, p, ctx) {
  const pl = P(ctx), i = packets(t, pl.ePk), f = i >= 0 ? flight(t, pl.ePk[i]) : flight(t, 1e9), nL = landed(t, pl.ePk);
  K.head(stage, '한 번에 분자 하나만', '그 하나의 파동이 두 틈을 함께', fadeA(t, pl.e0), fadeA(t, pl.e0));
  stageView(t, {pitch: 31, at: [540, 868]}); W.glass(1, {h: GHS}); W.slitPlate();
  W.waves((x, d) => f.waveA > 0 ? f.u(x, d) : 0, 0.3, FAR);
  dots(0, 2600, {a: 0.42, r: 4.2});
  for (let k = 0; k < nL; k++) { const v = W.dotV(LANDS[k], 0, undefined, GHS); W.glows.add(v.x, v.y, v.z, 9, W.glowInk(DOT, 1.6)); flash(v, t - pl.ePk[k] - TFLY); }
  flyingMol(t, f);
  W.draw(stage, {rect: [0, 420, 1080, 830]});
  const both = clamp((f.s + 0.5) / 0.5) * (1 - clamp((f.s - 2.4) / 0.5)) * (f.on ? 1 : 0);
  if (both > 0.01) for (const s of [-1, 1]) { const q = W.project(V(s * M.D / 2, 0.55, W.ZS)); K.tracer(stage.ctx, q[0], q[1] + 8, 46, both); }
  K.tagBox(stage, `지금 날아가는 분자 ${f.on && f.s < M.L + LAND ? 1 : 0}개`, 540, 1160, {size: 32, alpha: fadeA(t, pl.e12)});
  K.note(stage, '물결은 확률의 파동 — 설명용 모형', 540, NOTE_Y, {alpha: fadeA(t, pl.e12 + 0.4)});
}

// ---------------------------------------------------------------------------------------------------
// sum — 두 길의 물결이 더해져 확률 곡선이 생기고(닿기 쉬운 자리 · 거의 닿지 않는 자리), 곡선이 높은 곳에 점이 많이 찍힌다
// ---------------------------------------------------------------------------------------------------
function sum(stage, t, p, ctx) {
  const pl = P(ctx), w2 = prog(t, pl.sTwo + 0.2, pl.sOver + 0.3), ca = prog(t, pl.sOver + 0.1, pl.sEasy + 0.3);
  K.headList(stage, t, [[0, '두 길로 온 파동이 겹치면', '닿기 쉬운 자리가 정해진다'], [pl.s14 - 0.2, '분자는 언제나 한 점', '모이면 파동의 무늬']]);
  stageView(t, {pitch: 27, at: [540, 905]}); W.glass(1, {h: GHS}); W.slitPlate();
  W.waves((x, d) => 0.95 * M.waveSteady(x, d, t * 0.6, 99, 1, w2), 0.24);
  // 확률 곡선: 유리판 면 위의 산(무광 한색). 두 번째 물결이 더해지며 한 봉우리 → 여러 봉우리(같은 계산, 간섭 항의 몫 w2)
  const y0 = 0.32, hC = 2.5, cv = x => y0 + hC * ca * M.prob(x, w2) / M.PMAX, dim = 1 - 0.35 * fadeA(t, pl.sPile, 0.8);
  W.curveFill.set(W.ZG + 0.03, x => [y0 - 0.5, cv(x), W.ink('#24507C'), W.ink('#4E93D6')], 0.62 * ca * dim);
  const pts = []; for (let k = 0; k <= 150; k++) { const x = -M.HALF + 0.05 + (2 * M.HALF - 0.1) * k / 150; pts.push(V(x, cv(x), W.ZG + 0.05)); } W.polyline(pts, 6, PAL.coolHi, ca);
  const n = t < pl.sPile ? 0 : Math.round(3600 * Math.pow(clamp((t - pl.sPile) / (pl.sReveal + 0.4 - pl.sPile)), 1.4));
  if (n > 0) dots(0, n, {bright: i => 1 + 0.8 * (1 - smooth((n - i) / 60)), r: 4.8});
  const v = V(M.fringeX(1) + 0.05, 2.9, W.ZG); if (t > pl.sPoint) { W.glows.add(v.x, v.y, v.z, 12, W.glowInk(DOT, 1.8)); flash(v, t - pl.sPoint); }
  W.draw(stage, {rect: [0, 420, 1080, 830]});
  const e = win(t, pl.sEasy - 0.1, pl.s14 - 0.3), h = win(t, pl.sHard - 0.1, pl.s14 - 0.3), xh = M.fringeX(-1.5);
  callout(stage, '닿기 쉬운 자리', 700, 520, V(0, cv(0) + 0.05, W.ZG), {alpha: e, color: PAL.warm, size: 30});
  callout(stage, '거의 닿지 않는 자리', 262, 600, V(xh, cv(xh) + 0.05, W.ZG), {alpha: h, color: PAL.cool, size: 30});
  K.note(stage, '곡선의 높이 = 분자가 닿을 확률', 540, NOTE_Y, {alpha: ca});
}

// ---------------------------------------------------------------------------------------------------
// which — 어느 틈인지 표시가 남으면 줄무늬가 사라진다 → 2004 달궈진 C70 이 빛을 내보낸다 → 그 빛이 길의 정보를 싣고 나가 무늬가 지워진다
// ---------------------------------------------------------------------------------------------------
/** 흐르는 점: 도착한 순서대로 밝고, 오래된 점은 옅어진다. 점마다 도착한 때의 또렷함 V 로 자리가 정해진다. */
function flowing(t, t0, pl, h = GHS) {
  const nn = arrived(t, t0), vk = i => { const ti = i < KEEP ? t0 : t0 + (i - KEEP) / 1500, v = visibility(ti, pl); return clamp(Math.round((1 - v) * 4), 0, 4); };
  dots(Math.floor(nn - KEEP), Math.floor(nn), {k: vk, h, r: 4.8, bright: i => 1.1 * (1 - smooth(((nn - i) / KEEP - 0.55) / 0.45)) + 0.8 * (1 - smooth((nn - i) / 40))});
}
/** 빛 알갱이(물결 토막) — 출발 a, 방향 d(단위), 나아간 거리 s */
function photon(a, d, s, k = 1, len = 1.1, amp = 0.16, w = 6) {
  const n = 34, up = W.viewDir().cross(d).normalize(), pts = []; for (let i = 0; i <= n; i++) { const q = i / n, e = Math.sin(Math.PI * q); pts.push(a.clone().addScaledVector(d, s - len * (1 - q)).addScaledVector(up, amp * e * Math.sin(q * 6 * Math.PI))); }
  W.polyline(pts, w, PAL.light, 1.5 * k, 'glow');
}
const PHD = [[-0.8, 0.5], [0.75, 0.62], [0.3, 0.95], [-0.6, -0.55], [0.9, -0.3], [-0.95, 0.1], [0.55, -0.8], [-0.3, 0.95]].map(([x, y]) => V(x, y, 0.25).normalize());
function which(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, a16 = fadeA(t, pl.w16 - 0.45, 0.5), a17 = fadeA(t, pl.w17 - 0.4, 0.5);
  K.headList(stage, t, [[0, '어느 틈으로 지났는지', '알 수 있게 되면'], [pl.wGone - 0.2, '길의 정보가 남으면', '줄무늬가 사라진다'], [pl.w16 - 0.2, '2004 빈 대학 실험', '달군 탄소 분자 C₇₀'], [pl.w17 - 0.2, '빛에 실려 나간 길의 정보', '무늬가 지워진다']]);
  const vis = visibility(t, pl);
  if (a16 < 0.99) {
    // 표시기: 분자마다 지나간 쪽의 등이 켜진다(빛). 표시되면 그 틈에서만 물결이 퍼진다.
    const mk = fadeA(t, pl.wKnow - 0.15, 0.4), n = Math.floor(t / WT), q = (t / WT) % 1, side = SIDES[n % SIDES.length], prev = SIDES[(n + SIDES.length - 1) % SIDES.length], sw = smooth(q / 0.25), R = lerp(prev, side, sw), w1 = lerp(1, 1 - R, mk), w2 = lerp(1, R, mk);
    stageView(t, {pitch: 28}); W.glass(1, {h: GHS}); W.slitPlate();
    W.waves((x, d) => 0.95 * M.waveSteady(x, d, t * 0.7, 99, w1, w2), 0.24);
    flowing(t, pl.w0, pl);
    for (const s of [-1, 1]) { const x = s * M.D / 2, on = mk * (s < 0 ? w1 : w2) * (1 - 0.5 * q), y = 0.42 + 0.75; W.rod(V(x + 0.42, 0.42, W.ZS), V(x + 0.42, y, W.ZS), 9, '#6E7178', mk, 'mat'); W.ball(V(x + 0.42, y + 0.12, W.ZS), 0.17 * mk, '#5A5D66', 1); if (on > 0.05) { const e = V(x + 0.42, y + 0.12, W.ZS + 0.2); W.glows.add(e.x, e.y, e.z, 34, W.glowInk(PAL.light, 1.5 * on)); } }
    W.draw(stage, {rect: [0, 420, 1080, 830], alpha: 1 - a16});
    K.tagBox(stage, side ? '오른쪽 틈으로 지남' : '왼쪽 틈으로 지남', side ? 720 : 360, 1165, {size: 30, alpha: mk * (1 - a16), color: PAL.warm});
    K.note(stage, '사람이 보아서가 아니라, 길의 정보가 바깥에 남아서', 540, NOTE_Y, {alpha: (1 - a16) * fadeA(t, pl.wGone)});
  }
  if (a16 > 0.01 && a17 < 0.99) {
    // 달궈진 C70: 관의 고리가 뒤로 지나가 '날아가면서'가 보인다. 온도 계기 → 빛 알갱이가 사방으로.
    const heat = prog(t, pl.wHeat - 0.1, pl.wEmit + 0.2), a = a16 * (1 - a17);
    W.view(sway(t, -16, 5, 12), 12, V(0, 0, 0), [560, 772], 1); W.reset();
    for (let k = 0; k < 4; k++) { const x = 7 - ((t * 2.6 + k * 3.6) % 14.4); W.ring(V(x, 0, 0), 2.8, 0.16, '#5E6169', 1, [0, 90, 0]); }
    W.molecule('c70', V(0, 0, 0), 0.42, [0.35 * Math.sin(t * 0.6), t * 0.7, 1.15 + 0.2 * Math.sin(t * 0.5)], 1, heat);
    if (t > pl.wEmit - 0.1) for (let k = 0; k < 14; k++) { const t0 = pl.wEmit - 0.1 + k * 0.6, s = (t - t0) * 3.4; if (s < 0 || s > 6.5) continue; const d = PHD[(k * 3) % 8]; photon(d.clone().multiplyScalar(1.9), d, s, smooth(s / 0.6) * (1 - smooth((s - 4.8) / 1.6)), 1.6, 0.2, 9); }
    W.draw(stage, {rect: [0, 430, 1080, 685], alpha: a});
    const T = lerp(600, 2700, heat); bar(stage, 200, 1168, 640, T / 3000, '분자의 온도', {alpha: a, color: PAL.warm, value: `약 ${K.fmt(Math.round(T / 100) * 100)}℃`, valueColor: PAL.warmHi});
    K.tagBox(stage, '분자가 낸 빛', 800, 520, {size: 30, alpha: a * fadeA(t, pl.wEmit + 0.4), color: PAL.warm});
    K.note(stage, '빛의 색과 크기는 그림용', 540, NOTE_Y + 2, {alpha: a * fadeA(t, pl.wEmit)});
  }
  if (a17 > 0.01) {
    const lk = 1 - vis;
    stageView(t, {pitch: 28, at: [540, 862]}); W.glass(1, {h: 3.7}); W.slitPlate();
    // 길의 정보가 나갈수록 두 물결이 함께 가지 못한다 — 분자마다 빛이 나온 쪽의 길만 남는 것으로 그린다(고정 순서)
    const n = Math.floor(t / WT), q = (t / WT) % 1, R = lerp(SIDES[(n + 11) % 12], SIDES[n % 12], smooth(q / 0.25));
    W.waves((x, d) => 0.95 * M.waveSteady(x, d, t * 0.7, 99, lerp(1, 1 - R, lk), lerp(1, R, lk)), 0.24);
    flowing(t, pl.w17 - 0.4, pl, 3.7);
    // 빛 알갱이: 그 길 위에서 나와 바깥으로 나간다
    for (let k = n - 3; k <= n; k++) { const s = (t - k * WT) * 3.6; if (k * WT < pl.w17 - 0.5 || s > 6.5) continue; const sd = SIDES[((k % 12) + 12) % 12] ? 1 : -1, d = V(sd * 0.62, 0.72, 0.3).normalize(), o = V(sd * M.D / 2, 0.4, W.ZS - 0.9); photon(o, d, s, 1.2 * smooth(s / 0.4) * (1 - smooth((s - 4.4) / 2)), 1.9, 0.2, 9); if (s < 2.2) W.glows.add(o.x, o.y, o.z, 40, W.glowInk(PAL.light, 1.4 * (1 - s / 2.2))); }
    W.draw(stage, {rect: [0, 420, 1080, 760], alpha: a17});
    bar(stage, 200, 1206, 640, vis, '줄무늬의 또렷함', {alpha: a17, color: PAL.warm, value: vis > 0.66 ? '또렷함' : vis > 0.12 ? '옅어짐' : '사라짐', valueColor: PAL.warmHi});
  }
}

// ---------------------------------------------------------------------------------------------------
// big — 2026 나트륨 5천 개 넘는 덩어리도 간섭 ↔ 야구공: 파장이 너무나 짧고, 공기·빛에 끊임없이 부딪힌다
// ---------------------------------------------------------------------------------------------------
const AIR = (() => { const R = rng(120_19), o = []; for (let i = 0; i < 46; i++) { const u = 1 - 2 * (((i * 17) % 46) + 0.5) / 46, ph = i * 2.39996, s = Math.sqrt(1 - u * u); const n = V(s * Math.cos(ph), u, Math.abs(s * Math.sin(ph)) * 0.9 + 0.1).normalize(), o1 = V(2 * R() - 1, 2 * R() - 1, 2 * R() - 1).multiplyScalar(0.7); o.push({n, in: n.clone().add(o1).normalize(), T: 1.3 + 0.9 * R(), ph: R()}); } return o; })();
function bigScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, bb = fadeA(t, pl.b19 - 0.45, 0.5), go = prog(t, pl.bWave - 0.9, pl.bWave + 0.5);
  K.headList(stage, t, [[0, '2026 빈 대학 실험', '나트륨 원자 5천 개 넘는 덩어리'], [pl.b19 - 0.2, '하지만 야구공은', '무늬를 볼 수 없다']]);
  if (bb < 0.99) {
    const sA = go, f0 = pl.bWave - 0.1, f = flight(t, f0), f2 = flight(t, f0 + TFLY + 0.2), n = Math.round(2400 * Math.pow(clamp((t - pl.bWave) / 2.6), 1.2));
    stageView(t, {pitch: lerp(14, 28, go)});
    if (sA > 0.01) { W.glass(sA, {h: GHS}); W.slitPlate(sA); W.waves((x, d) => (f.waveA > 0 ? f.u(x, d) : 0) + (f2.waveA > 0 ? f2.u(x, d) : 0), 0.3, {...FAR, a: sA}); if (n > 0) dots(0, n, {}); }
    // 덩어리: 크게 돌다가 작아져 두 틈 앞으로 — 판 가까이에서 물결이 된다
    const z = lerp(0, W.ZS + 2.7, go), zz = t > f0 && go >= 1 ? W.ZS - f.s : z, r = lerp(2.35, 0.42, go), aM = go < 1 ? 1 : f.s < M.L ? f.molA : 0;
    const y = lerp(1.0, 0.45, go); W.molecule('na', V(0, y, go < 1 ? z : zz), r, [0.3, t * 0.5, 0.2], go < 1 ? 1 : aM);
    if (f2.molA > 0.01) W.molecule('na', V(0, 0.45, W.ZS - f2.s), 0.42, [0.3, t * 0.5, 0.2], f2.molA);
    W.draw(stage, {rect: [0, 420, 1080, 830], alpha: 1 - bb});
    const a = (1 - go) * (1 - bb); K.tagBox(stage, '지름 약 8나노미터', 540, 1130, {size: 32, alpha: a * fadeA(t, pl.bNa)});
    K.note(stage, '여기서도 틈 둘로 줄여 그린 모형', 540, NOTE_Y, {alpha: go * (1 - bb)});
  }
  if (bb > 0.01) {
    const sh = clamp((t - pl.bShort + 0.2) / 1.5), lam = 1.5 * Math.pow(0.03, sh), vis = smooth((lam - 0.07) / 0.12);
    W.view(sway(t, -6, 4, 12), 10, V(0, 0, 0), [540, 790], 1); W.reset();
    const C = V(0, 0.75, 0), R = 1.65; W.baseball(C, R, [0.5 + 0.25 * t, 0.3, 0.6 + 0.35 * t]);
    // 공기 분자: 날아와 부딪히고 튕겨 나간다(언제나 — '공기와'부터 더 많이 보인다)
    const all = fadeA(t, pl.bAir - 0.3, 0.8);
    AIR.forEach((m, i) => { const a = i < 14 ? 1 : all; if (a < 0.02) return; const u = (t / m.T + m.ph) % 1, s = Math.abs(u - 0.45) * 6.2, dir = u < 0.45 ? m.in : m.n.clone().multiplyScalar(2 * m.n.dot(m.in)).sub(m.in), q = C.clone().addScaledVector(m.n, R + 0.09).addScaledVector(dir, s), k = a * smooth(u / 0.12) * (1 - smooth((u - 0.8) / 0.2)); W.ball(q, 0.1, '#7FA3C7', k, {rough: 0.5}); });
    if (all > 0.02) for (let k = 0; k < 6; k++) { const T = 1.25, u = (t / T + k / 6) % 1, m = AIR[20 + ((k + 6 * Math.floor(t / T + k / 6)) % 24)], s = (u - 0.5) * 7; photon(C.clone().addScaledVector(m.n, R), u < 0.5 ? m.in.clone().negate() : m.n.clone().multiplyScalar(2 * m.n.dot(m.in)).sub(m.in), u < 0.5 ? s : s + 1.0, 1.1 * all * Math.sin(Math.PI * u), 1.3, 0.14, 8); }
    // 파장 자: 물결 띠의 파장이 줄어 선이 된다
    W.strip.set(-4.2, 4.2, 0.6, 1.1, -2.35, 0.2 * vis, x => Math.cos(2 * Math.PI * x / lam - 5 * t), {}); if (vis < 0.99) W.rod(V(-4.2, -2.35, 1.1), V(4.2, -2.35, 1.1), 4, PAL.cool, 1 - vis);
    W.draw(stage, {rect: [0, 430, 1080, 690], alpha: bb});
    K.tagBox(stage, '공기 분자', 170, 560, {size: 28, alpha: bb * all, color: PAL.cool}); K.tagBox(stage, '빛', 880, 560, {size: 28, alpha: bb * all, color: PAL.warm});
    K.uText(stage, '파장 약 10⁻³⁴미터', 540, 1140, {role: 'display', size: 50, weight: 700, color: PAL.ink, align: 'center', alpha: bb * fadeA(t, pl.bShort + 0.2), ...K.so});
    K.note(stage, '양성자 크기보다도 훨씬 짧다 · 공기 분자는 크게 그림', 540, NOTE_Y - 16, {alpha: bb * fadeA(t, pl.bShort + 0.8)});
  }
}

// ---------------------------------------------------------------------------------------------------
// close — 점이 쌓여 줄무늬가 된 유리판과, 두 틈을 함께 지나는 물결. 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), i = packets(t, pl.zPk), f = i >= 0 ? flight(t, pl.zPk[i]) : flight(t, 1e9), nL = landed(t, pl.zPk), q = clamp((t - pl.z0) / (pl.end - pl.z0));
  stageView(t, {yaw: lerp(-9, 7, q), pitch: lerp(24, 30, q), at: [540, 958], zoom: 1.02}); W.glass(1, {h: 3.75}); W.slitPlate();
  W.waves((x, d) => f.waveA > 0 ? f.u(x, d) : 0, 0.3, {front: W.ZS + 1.5});
  const n = Math.round(lerp(1500, 4600, smooth(q * 1.2))); dots(0, n, {h: 3.75, bright: k => 1 + 0.7 * (1 - smooth((n - k) / 50))});
  for (let k = 0; k < nL; k++) { const v = W.dotV(LANDS[k], 0, undefined, 3.75); W.glows.add(v.x, v.y, v.z, 9, W.glowInk(DOT, 1.6)); flash(v, t - pl.zPk[k] - TFLY); }
  flyingMol(t, f);
  W.draw(stage, {rect: [0, 480, 1080, 780], feather: [60, 30]});
  K.closing(stage, K.fadeIn(t, pl.z20, 0.5), K.fadeIn(t, pl.z20 + 0.6, 0.5));
}

export const scenes = {hook, light, wave, setup, dots: dotsScene, essence, sum, which, big: bigScene, close};
