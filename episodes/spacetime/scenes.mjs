// 123 시공간 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다. 무대는 모두 three.js 3D(world3d.mjs, drawThree), 2D 는 글·계기·자막뿐.
// 사슬: 지구가 시공간을 휜다 → 땅에 가까운 시계가 느리다 → 시간 속으로 나아가는 길이 느린 쪽으로 기운다 → 사과가 떨어진다(함께 떨어지는 격자와 나란히)
//       → 땅이 떠받치면 그 길에서 벗어나며 무게를 느낀다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import * as M from './model.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, rect, withAlpha, rgba, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.vec;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];
const P = ctx => plan(ctx.tl), up = (t, a, d = 0.5) => smooth((t - a) / d), win = (t, a, b, d = 0.4) => up(t, a, d) * (1 - up(t, b, d)), ez = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const RECT = [0, 300, 1080, 960], FULL = [0, 0, 1080, 1920];
const NOTE_Y = 1222;

// ---- 떨어지는 격자: 세대마다 T 초. 앞 세대가 스러지는 동안 다음 세대가 나타난다 ------------------------------------------------
/** GM 은 화면에서 보기 좋은 빠르기로 고른 값. gen(t) → [[나이, 진하기], …] */
function gens(t, t0, T, X = 0.8) { const o = []; for (let k = Math.floor((t - t0) / T) - 1; k <= Math.floor((t - t0) / T); k++) { const age = t - t0 - k * T; const a = smooth(age / X) * (1 - smooth((age - T) / X)); if (a > 0.02) o.push([age, a, k]); } return o; }
const sees = {n: [4, 6, 3], far: 9.6, sub: 14, w: 2.4}, H = W.S0 / 2;
/** 자막 자리와 머리글 자리는 격자를 눌러 글이 읽히게(투명해지는 띠) */
function scrim(stage, top = 1, bot = 1) { const c = stage.ctx, band = (y0, y1, y2, y3, a) => { if (a < 0.01) return; const g = c.createLinearGradient(0, y0, 0, y3), L = y3 - y0; for (const [y, k] of [[y0, 0], [(y0 + y1) / 2, 0.42], [y1, 0.84], [y2, 0.84], [(y2 + y3) / 2, 0.42], [y3, 0]]) g.addColorStop((y - y0) / L, `rgba(24,23,27,${k * a})`); c.fillStyle = g; c.fillRect(0, y0, 1080, L); }; band(130, 285, 395, 470, top); band(1080, 1275, 1400, 1640, bot); }

/** hook·close: 지구 한가운데, 격자가 떨어지고 사과가 한 격자점과 함께 떨어진다 */
const HA = [-3 * H, 3 * H, H], HR0 = Math.hypot(...HA), HRa = 0.36, HR1 = 1 + HRa * 0.86;
function fallingStage(stage, t, o) {
  const {age, GM, a = 1, yaw, pitch, dist = 22, at = [540, 860], lon = 127, rectY = FULL, sideA = 1} = o;
  W.view({yaw, pitch, dist, at, fov: 36}); W.reset(); W.earth(V(0, 0, 0), 1, lon, 16);
  const tHit = M.fallTime(HR0, HR1, GM), ta = Math.min(age, tHit), pos = V(...M.fall(...HA, Math.max(0, ta), GM));
  // 사과가 탄 두 줄은 난색으로 — 격자와 사과가 함께 움직이는 것이 보이게
  const hot = (ax, i, j) => ax === 0 && i === 1 && j === 0 ? X => 0.9 * Math.exp(-(((X[0] - HA[0]) / 1.7) ** 2)) * sideA : ax === 1 && i === -2 && j === 0 ? X => 0.9 * Math.exp(-(((X[1] - HA[1]) / 1.7) ** 2)) * sideA : null;
  W.lattice((x, y, z) => M.fall(x, y, z, Math.max(0, age), GM), {...sees, a, hot, mask: [[V(0, 0, 0), 1], ...(sideA > 0.02 ? [[pos, HRa]] : [])]});
  if (sideA > 0.02) { W.apple(pos, HRa, 40, pos); const tr = []; for (let i = 0; i <= 30; i++) tr.push(V(...M.fall(...HA, ta * i / 30, GM))); if (ta > 0.05) W.glowline(tr, 7, '#FF9A4A', q => 0.75 * q * sideA); }
  const v = W.draw(stage, {rect: rectY}); return {pos, tHit};
}

function hook(stage, t, p0, ctx) {
  const p = P(ctx), GM = 2.6, a0 = 1.55; // 0초에 이미 휘어 떨어지는 중 → 사과가 2초 안에 땅에 닿는다 → 처음으로 돌아가 다시
  const t1 = 3.3, first = t < t1, age = first ? a0 + t : (t - t1 - 0.4) * 0.8;
  fallingStage(stage, t, {age, GM, a: first ? 1 - smooth((t - t1 + 0.4) / 0.4) : smooth((t - t1) / 0.6), yaw: -24 + 5.5 * t, pitch: 12 + 1.2 * t, dist: 21, at: [540, 1010], lon: 127});
  scrim(stage, ez(t, ...p.morph), 1); K.posterTitle(stage, ez(t, ...p.morph), 1);
}

// ---- axes: 세 방향의 자 + 시각 → 시간을 따라 늘어선 상자 -----------------------------------------------------------------------
const AX = [['가로', PAL.coolHi], ['세로', PAL.coolHi], ['높이', PAL.coolHi]];
function cube(c, s, a, w = 2.4, mask = []) { const n = 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = (i / n - 0.5) * s, v = (j / n - 0.5) * s, h = s / 2; for (const [A, B] of [[V(-h, u, v), V(h, u, v)], [V(u, -h, v), V(u, h, v)], [V(u, v, -h), V(u, v, h)]]) W.maskedLine(A.add(c), B.add(c), w, W.GRID, a * ((i % n === 0 && j % n === 0) ? 0.95 : 0.38), mask); } }
function axes(stage, t, p0, ctx) {
  const p = P(ctx), q = ez(t, p.aRow - 0.6, p.aRow + 1.2), one = ez(t, p.aOne - 0.8, p.aOne + 0.6), s = 3;
  W.view({yaw: lerp(-32, -40, q) + 3 * Math.sin(t * 0.35), pitch: lerp(20, 24, q), dist: lerp(19, 40, q), at: [540, lerp(800, 830, q)], fov: 30, target: V(lerp(0, 0, q), 0, 0)}); W.reset();
  const h = s / 2, O = V(-h, -h, h), T = V(0.5, 0.5, 0.5), kx = ez(t, p.aW, p.aW + 0.6), kz = ez(t, p.aD, p.aD + 0.6), ky = ez(t, p.aH, p.aH + 0.7), pin = up(t, p.aH + 0.5, 0.3);
  const gap = lerp(0, 4.3, q) * (1 - 0.0 * one);
  const clk = k => { const m = k === 0 ? up(t, p.aT - 0.1, 0.4) : q; return [T.clone().add(V(k * gap, lerp(0.75, 0.95, q), 0)), 0.42 * m]; };
  const mask = [-1, 0, 1].flatMap(k => { const a = k === 0 ? 1 : q, [c, r] = clk(k); return a < 0.03 ? [] : [[c, r * 1.16], [T.clone().add(V(k * gap, 0, 0)), 0.17 * pin]]; }).filter(m => m[1] > 0.01);
  for (let k = -1; k <= 1; k++) { const c = V(k * gap, 0, 0), a = k === 0 ? 1 : q; if (a < 0.03) continue; cube(c, s, a * (k === 0 ? 1 : 0.85), 2.4, mask);
    // 만나는 자리: 사과색 핀
    if (pin > 0.02) { W.ball(T.clone().add(c), 0.16 * pin, '#E07A34', {a: 1}); }
    const [cc, cr] = clk(k); if (cr > 0.01) W.clock(cc, cr, 0.125 + (k + 1) * 0.25 * q + (k === 0 ? 0.0 : 0) + 0.02 * (t - p.a0), {tick: 0}); }
  if (q < 0.98) { const f = 1 - q, r = 0.035; const P1 = V(lerp(-h, T.x, kx), -h, h), P2 = V(T.x, -h, lerp(h, T.z, kz)), P3 = V(T.x, lerp(-h, T.y, ky), T.z); if (kx > 0.01) W.cyl(O, P1, r, '#E07A34', {a: f}); if (kz > 0.01) W.cyl(V(T.x, -h, h), P2, r, '#E07A34', {a: f}); if (ky > 0.01) W.cyl(V(T.x, -h, T.z), P3, r, '#E07A34', {a: f}); }
  if (q > 0.05) { const x0 = -gap - 2.2, x1 = lerp(x0, gap + 2.6, q), y = -h - 0.75; W.arrow3(V(x0, y, h), V(x1, y, h), 0.06, '#E07A34'); }
  W.draw(stage, {rect: RECT, feather: [40, 40], dof: 0.15});
  const lab = (v, s, a, o = {}) => { const [x, y] = W.project(v); K.tagBox(stage, s, x + (o.dx || 0), y + (o.dy || 0), {alpha: a, size: 32, color: PAL.warm}); };
  const f = 1 - smooth(q / 0.4);
  lab(V((-h + T.x) / 2, -h, h), '가로', kx * f, {dy: 44}); lab(V(T.x, -h, (h + T.z) / 2), '세로', kz * f, {dx: 78, dy: 20}); lab(V(T.x, (-h + T.y) / 2, T.z), '높이', ky * f, {dx: 72}); lab(T.clone().add(V(0, 1.3, 0)), '시각', up(t, p.aT, 0.4) * f, {dy: -44});
  if (q > 0.6) lab(V(gap + 1.2, -h - 0.75, h), '시간', smooth((q - 0.6) / 0.3), {dy: 56, dx: -20});
  K.headList(stage, t, [[p.a0, '', '시공간'], [p.a3 - 0.2, '', '공간의 세 방향 + 시간'], [p.a4 - 0.2, '1908년 민코프스키', '공간과 시간은 하나']]);
}

// ---- clocks: 반듯한 격자와 똑같이 가는 시계 → 지구를 놓으면 휘고, 가까운 시계가 느려진다 ------------------------------------------------------
const CLOCKS = [[-3, 1, 1], [3, 1, 1], [-3, -1, 1], [3, -1, 1], [-1, 3, 1], [1, 3, 1], [-3, 3, 1], [3, 3, 1], [-3, -3, 1], [3, -3, 1]].map(c => c.map(v => v * H));
function clocks(stage, t, p0, ctx) {
  const p = P(ctx), e = ez(t, p.cEarth, p.cEarth + 0.9), s = easeInOut(clamp((t - p.cEarth - 0.5) / 1.8));
  W.view({yaw: -18 + 8 * Math.sin((t - p.c0) * 0.12), pitch: 9, dist: 22, at: [540, 830], fov: 36}); W.reset();
  if (e > 0.01) W.earth(V(0, 0, 0), e, 127, 16);
  const f = (x, y, z) => M.warp(x, y, z, s), CK = CLOCKS.map(c => V(...f(...c))); W.lattice(f, {...sees, mask: [...(e > 0.01 ? [[V(0, 0, 0), e]] : []), ...CK.map(q => [q, 0.46])]});
  // 바늘: 지구를 놓는 순간 모두 12시. 그 뒤에는 자리마다 다른 빠르기(과장)로 돌고, 난색 호가 그 시계에서 흐른 시간을 보인다
  const w0 = 1 / 13.5, tw = p.cEarth + 0.6;
  for (const q of CK) { const n = t < tw ? w0 * (t - tw) : w0 * (t - tw) * M.rate(q.length()); W.clock(q, 0.42, n, {tick: 0, arc: t < tw ? 0 : n}); }
  W.draw(stage, {rect: FULL}); scrim(stage);
  K.headList(stage, t, [[p.c0, '', '반듯한 시공간'], [p.c6 - 0.2, '1915년 아인슈타인', '무거운 물체는 시공간을 휜다'], [p.c8 - 0.2, '땅 위의 시계', '1년에 0.02초 느리다']]);
  K.notePlate(stage, '휘어짐과 시계의 차이는 크게 과장', 540, NOTE_Y, {alpha: up(t, p.cWarp, 0.5), size: 27});
}

// ---- path: 시간(→) × 높이(↑) 판. 아래쪽(땅)일수록 시간이 느리다. 수레 → 사과 --------------------------------------------------------
const BX = 6.6, BY = 6.4, X0 = -3.3, Yg = -3.2;                                    // 판: x = 시간, 세계 z = −높이(판은 누워 있다)
const B3 = (x, y, z = 0) => V(X0 + x, z, -(Yg + y));
function board(t, a, tick) {
  W.box(V(0, -0.09, 0), [BX + 0.5, 0.14, BY + 0.5], '#101116', {rough: 0.95});
  for (let i = 0; i <= 6; i++) W.polyline([B3(0, i), B3(BX, i)], 2, W.GRID, i ? 0.32 : 0.0);
  // 같은 간격의 똑딱임: 낮은 곳은 느려서 칸이 넓다
  for (let k = 0; k <= 14; k++) { const L = []; for (let j = 0; j <= 20; j++) { const y = BY * j / 20, x = k * 0.62 / (0.62 + 0.38 * y / BY) * 1.0; if (x <= BX) L.push(B3(x, y, 0.01)); } if (L.length > 1) W.polyline(L, 2.4, W.GRID, 0.6); }
  // 땅(지구의 겉면) 띠
  W.box(V(0, 0.02, -(Yg - 0.32)), [BX + 0.5, 0.36, 0.62], '#2F4220', {rough: 0.5}); W.box(V(0, -0.12, -(Yg - 0.32) + 0.02), [BX + 0.5, 0.3, 0.62], '#4A3826', {rough: 0.5});
}
function path(stage, t, p0, ctx) {
  const p = P(ctx), cartA = win(t, p.pCart - 0.5, p.p11 - 0.3, 0.5), appA = up(t, p.p11 - 0.1, 0.5);
  W.view({yaw: -9 + 3 * Math.sin(t * 0.25), pitch: 50, dist: 27.5, at: [555, 815], fov: 32, target: V(0, 0, 0)}); W.reset(); board(t);
  const w0 = 1 / 2.4; for (const [y, r] of [[5.9, 1], [0.45, 0.42]]) W.clock(B3(0.1, y, 0.7), 0.5, w0 * r * (t - p.p0));
  const y0 = 4.5, kk = 0.17;
  if (cartA > 0.02) { // 수레: 바퀴 자국 두 줄이 느린 쪽으로 굽는다
    const x = 0.9 + clamp((t - p.pCart) / (p.p11 - 0.4 - p.pCart)) * 4.7, half = 0.6, pt = (X, s) => { const sl = -kk * (X - 0.9), n = Math.hypot(1, sl); return [X - s * half * (sl / n) * 1, M.pathY(X - 0.9, y0, kk) + s * half / n, sl]; };
    for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 60; i++) { const X = lerp(0.9, x, i / 60), [a, b] = pt(X, s); L.push(B3(a, b, 0.02)); } W.polyline(L, 7, s > 0 ? '#F0EAE0' : '#E07A34', q => cartA * (0.35 + 0.6 * q)); }
    const [ax, ay, sl] = pt(x, 1), [bx, by] = pt(x, -1), d = V(1, 0, -sl), sd = V(0, 0, 1).add(V(-sl * 0, 0, 0)), side = V(-(-sl) * 0, 0, 1), dir = V(1, 0, -sl).normalize(), sid = V(-dir.z, 0, dir.x);
    const R = 0.42 * Math.min(1, cartA * 1.2), pa = B3(ax, ay, R + 0.02), pb = B3(bx, by, R + 0.02); W.cyl(pa, pb, 0.05, '#B9B4A8'); W.box(pa.clone().add(pb).multiplyScalar(0.5).add(V(0, 0.12, 0)), [0.62, 0.12, 0.62], '#7F8C9A', {q: qLook(dir, sid)}); W.wheel(pa, R, dir, sid, 1.25 * x / R); W.wheel(pb, R, dir, sid, 0.8 * x / R);
  }
  if (appA > 0.02) { const x = clamp((t - p.pTime + 0.2) / (p.pathEnd - 1.4 - p.pTime)) * 5.7, y = M.pathY(x, y0 + 0.4, 0.17), g = [], s = []; for (let i = 0; i <= 80; i++) { const X = x * i / 80; g.push(B3(X + 0.35, M.pathY(X, y0 + 0.4, 0.17), 0.06)); }
    for (let i = 0; i < 22; i += 2) W.polyline([B3(0.35 + i * 0.28, y0 + 0.4, 0.05), B3(0.35 + (i + 1) * 0.28, y0 + 0.4, 0.05)], 3, '#D8D3C8', 0.5 * appA);
    if (x > 0.02) W.glowline(g, 11, '#FF9A4A', q => 0.35 + 0.5 * q); W.apple(B3(x + 0.35, y, 0.34), 0.34 * Math.min(1, appA * 1.3), 40); }
  W.draw(stage, {rect: RECT, feather: [40, 40], dof: 0.2});
  const lab = (v, s, a, o = {}) => { const [x, y] = W.project(v); K.tagBox(stage, s, x + (o.dx || 0), y + (o.dy || 0), {alpha: a, size: o.size || 30, color: o.color || PAL.border}); };
  lab(B3(1.15, 5.9, 0.7), '빠르다', 1, {dx: 30, dy: -18}); lab(B3(1.15, 0.45, 0.7), '느리다', 1, {dx: 34, dy: 0, color: PAL.warm}); lab(B3(BX - 0.9, -0.35, 0.3), '지구 쪽', 1);
  { const [x, y] = W.project(B3(BX - 1.2, BY + 0.55)); K.note(stage, '시간 →', x, y - 6, {size: 32, color: PAL.ink}); const [x2, y2] = W.project(B3(BX + 0.55, 2.5)); }
  K.headList(stage, t, [[p.p0, '', '높이마다 다른 시간'], [p.p10 - 0.2, '수레에 견주면', '느린 쪽으로 휜다'], [p.p11 - 0.2, '사과가 가는 길', '시간이 느린 쪽으로 기운다'], [p.p12 - 0.2, '끌려간 것이 아니라', '가장 곧은 길']]);
  K.notePlate(stage, '가로는 시간, 세로는 높이. 차이는 크게 과장', 540, NOTE_Y, {size: 27});
}
import {THREE} from '../../pipeline/render/three3d.mjs';
function qLook(dir, side) { const x = dir.clone().normalize(), z = side.clone().normalize(), y = z.clone().cross(x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }

// ---- sheet: 고무판 그림 — 공간의 한 면뿐 ----------------------------------------------------------------------------------------
function sheet(stage, t, p0, ctx) {
  const p = P(ctx), dip = r => -1.9 / Math.sqrt(1 + (r / 0.95) ** 2) * ez(t, p.h0 - 0.2, p.h0 + 1), n = 8, s = 0.62;
  W.view({yaw: -24 + 4 * (t - p.h0), pitch: 30, dist: 21, at: [540, 830], fov: 32}); W.reset();
  const f = (x, z) => V(x, dip(Math.hypot(x, z)) + 0.55, z), fade = (x, z) => 0.95 * (1 - smooth((Math.hypot(x, z) - 3.0) / 2.2));
  for (let i = -n; i <= n; i++) for (const ax of [0, 1]) { const L = [], A = []; for (let j = -48; j <= 48; j++) { const u = j / 48 * n * s, v = i * s; const [x, z] = ax ? [v, u] : [u, v]; L.push(f(x, z)); A.push(fade(x, z)); } W.polyline(L, 2.6, W.GRID, q => A[Math.round(q * 96)]); }
  W.earth(V(0, dip(0) + 0.55 + 0.62, 0), 0.72, 127, 16);
  W.draw(stage, {rect: RECT, feather: [40, 40], dof: 0.2});
  K.tagBox(stage, '공간만 그린 그림', 540, 1130, {alpha: up(t, p.hSpace, 0.3), size: 34}); K.headList(stage, t, [[p.h0, '흔히 보는 고무판 그림', t < p.hNo ? '' : ''], [p.hNo - 0.2, '흔히 보는 고무판 그림', '시간이 빠져 있다']]);
}

// ---- flow: 함께 떨어지는 격자와 사과 -------------------------------------------------------------------------------------------
function gauge(stage, v, a, cx = 540, cy = 1130) { // 사과에 붙인 가속도계 = 사과가 느끼는 무게(1 kg 마다): 0 ~ 9.8 m/s²
  if (a <= 0.01) return; const c = stage.ctx, w = 520, x0 = cx - w / 2, q = v / 12; withAlpha(c, a, () => { K.unlitRect(stage, x0 - 30, cy - 66, w + 60, 122, 1); rect(c, x0 - 30, cy - 66, w + 60, 122, 14, rgba('#141416', 0.86), rgba(PAL.border, 0.9), 2); stage.text('사과에 붙인 가속도계', x0, cy - 34, {size: 29, weight: 500, color: PAL.muted}); stage.text(v.toFixed(1) + ' m/s²', x0 + w, cy - 34, {role: 'display', size: 38, weight: 700, color: v > 0.05 ? PAL.warmHi : PAL.ink, align: 'right'}); rect(c, x0, cy + 8, w, 20, 8, '#2B2C31'); if (q > 0.005) rect(c, x0, cy + 8, w * q, 20, 8, PAL.warm); line(c, [[x0 + w * 9.8 / 12, cy + 2], [x0 + w * 9.8 / 12, cy + 34]], PAL.ink, 3); }); }
function flow(stage, t, p0, ctx) {
  const p = P(ctx), GM = 1.6, T = Math.min(M.fallTime(HR0, HR1, GM) + 0.5, p.flowEnd - p.f0), n = Math.max(1, Math.floor((p.flowEnd - p.f0) / T)), L = (p.flowEnd - p.f0) / n, k = Math.min(n - 1, Math.floor((t - p.f0) / L)), age = t - p.f0 - k * L;
  const a = smooth(age / 0.5) * (k < n - 1 ? 1 - smooth((age - L + 0.35) / 0.35) : 1);
  fallingStage(stage, t, {age: Math.max(0, age - 0.4), GM, a, yaw: 14 - 1.6 * (t - p.f0), pitch: 12, dist: 21, at: [600, 850], lon: 100});
  scrim(stage); gauge(stage, 0, up(t, p.f15 - 0.2, 0.4)); K.headList(stage, t, [[p.f0, '함께 떨어지는 점들로 그린 격자', '시간에 따른 움직임'], [p.f15 - 0.2, '사과는 격자와 함께', '떨어지는 동안 무게 0']]);
  K.notePlate(stage, '설명 모형: 공간이 흘러내린다는 뜻은 아님', 540, NOTE_Y, {alpha: up(t, p.fFall, 0.4), size: 27});
}

// ---- ground: 땅 위의 사과. 격자는 계속 떨어지고 땅이 떠받친다 -------------------------------------------------------------------------
function ground(stage, t, p0, ctx) {
  const p = P(ctx), hit = p.g16 + 0.25, g = 2.2, r = 0.62; W.view({yaw: -14 + 1.2 * (t - p.g0), pitch: 9, dist: 15, at: [540, 940], fov: 32, target: V(0, 0.2, 0)}); W.reset(); W.ground();
  const y = 0.92 * r + Math.max(0, 0.5 * g * (hit - t) * Math.abs(hit - t)) * (t < hit ? 1 : 0);
  for (const [age, a] of gens(t, p.g0 - 1.2, 2.6, 0.7)) { const d = 0.5 * g * 0.55 * age * age; W.lattice((x, y, z) => { const k = 1 - 0.02 * d; return [x * k, y - d, z * k]; }, {n: [4, 6, 3], s: 1.25, off: [0.62, 3.4, 0], c: [0, 2.2, 0], far: 7.5, a: a * 0.95, w: 2.3, sub: 8, near: 9, dref: 16, back: V(0, 0.6, -0.5)}); }
  W.apple(V(0, y, 0), r, 30);
  const push = up(t, p.gHold - 0.2, 0.6); if (push > 0.02) for (const s of [-1, 1]) W.arrow3(V(s * 1.05, 0.0, 0.5), V(s * 1.05, 0.05 + 1.75 * push, 0.5), 0.085, '#E07A34');
  W.draw(stage, {rect: FULL, dof: 0.25}); scrim(stage, 1, 0.55);
  gauge(stage, 9.8 * smooth((t - hit) / 0.25), 1, 540, 1160); if (push > 0.5) K.tagBox(stage, '땅이 밀어 올리는 힘', 540, 520, {alpha: up(t, p.gPush - 0.4, 0.4), size: 32, color: PAL.warm});
  K.headList(stage, t, [[p.g0, '격자는 계속 떨어지고', '사과는 땅이 떠받친다'], [p.g17 - 0.2, '우리가 느끼는 몸무게', '땅이 밀어 올리는 힘']]);
}

// ---- orbit: 우주정거장 ---------------------------------------------------------------------------------------------------------
function orbit(stage, t, p0, ctx) {
  const p = P(ctx), R = 2.0, th = 2.0 - 0.30 * (t - p.o0), pt = a => V(Math.cos(a) * R, Math.sin(a) * R * 0.78, -Math.sin(a) * R * 0.62); W.view({yaw: 0, pitch: 12, dist: 18.5, at: [540, 830], fov: 33}); W.reset(); W.earth(V(0, 0, 0), 1, 60 + 1.5 * (t - p.o0), 16);
  for (const [age, a] of gens(t, p.o0 - 2.2, 3.0, 0.9)) W.lattice((x, y, z) => M.fall(x, y, z, age, 2.0), {...sees, a: a * 0.8, mask: [[V(0, 0, 0), 1], [pt(th), 0.62]]});
  const L = [], n = 60; for (let i = 0; i <= n; i++) L.push(pt(th + 1.9 * (1 - i / n))); W.glowline(L.slice(0, -14), 6, '#FF9A4A', q => 0.8 * q * q); const q = pt(th), d = pt(th - 0.02).sub(q); W.station(q, 0.64, d, q.clone().normalize().add(V(0, 0, 1.4)));
  if (t > p.oSide - 0.2) { const k = up(t, p.oSide - 0.2, 0.5), dn = d.clone().normalize(); W.arrow3(q.clone().addScaledVector(dn, 0.6), q.clone().addScaledVector(dn, 0.6 + 0.85 * k), 0.05, '#E07A34'); }
  W.draw(stage, {rect: FULL}); scrim(stage); K.headList(stage, t, [[p.o0, '떨어지면서 옆으로 난다', '우주정거장']]); K.notePlate(stage, '우주정거장의 크기와 높이는 과장', 540, NOTE_Y, {size: 27});
}

// ---- proof: 높이 1 mm 의 원자 구름 --------------------------------------------------------------------------------------------
const AT = (() => { const o = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 15; k++) for (let i = 0; i < 26; i++) { const a = r() * 6.283, q = Math.sqrt(r()); o.push([k, Math.cos(a) * q * 0.95, (r() - 0.5) * 0.05, Math.sin(a) * q * 0.95, r()]); } return o; })();
function proof(stage, t, p0, ctx) {
  const p = P(ctx), H = 3.7; W.view({yaw: 18 + 2 * Math.sin(t * 0.4), pitch: 12, dist: 18, at: [490, 820], fov: 32}); W.reset();
  for (const [k, x, y, z, u] of AT) { const Y = (k / 14 - 0.5) * H, rt = 0.55 + 0.45 * k / 14, ph = (t - p.q0) * rt * 0.9 + 0.02 * u, b = Math.exp(-((((ph % 1) - 0.12) / 0.14) ** 2)); W.atom(V(x, Y + y, z), 0.045, '#7FC4FF', 0.45 + 1.7 * b); }
  const sx = 1.75, k = up(t, p.qMm - 0.2, 0.5); W.cyl(V(sx, -H / 2, 0), V(sx, H / 2, 0), 0.025, '#D8D3C8'); for (let i = 0; i <= 10; i++) W.box(V(sx + 0.1, (i / 10 - 0.5) * H, 0), [i % 5 ? 0.14 : 0.26, 0.022, 0.022], '#D8D3C8');
  W.clock(V(-1.9, H / 2 - 0.35, 0), 0.42, (t - p.q0) * 0.42); W.clock(V(-1.9, -H / 2 + 0.35, 0), 0.42, (t - p.q0) * 0.42 * 0.55);
  W.draw(stage, {rect: RECT, feather: [40, 40], dof: 0.15}); const [x, y] = W.project(V(sx + 0.3, 0, 0)); K.bigNumber(stage, '1 mm', x + 92, y, {alpha: k, size: 62}); K.headList(stage, t, [[p.q0, '2022년 원자시계', '1 mm 높이의 시간 차이']]); K.notePlate(stage, '원자 구름의 위와 아래. 차이는 크게 과장', 540, NOTE_Y, {size: 27});
}

function close(stage, t, p0, ctx) {
  const p = P(ctx), GM = 1, age = Math.max(0, t - p.z0 - 0.2), d = p.end - p.z0;
  fallingStage(stage, t, {age: age * M.fallTime(HR0, HR1, GM) / (d - 1.2), GM, yaw: -20 + 1.6 * age, pitch: 13, dist: 21, at: [560, 940], lon: 127});
  scrim(stage, 0, 1); K.closing(stage, up(t, p.z0 + 0.3, 0.6), up(t, p.zPath - 0.3, 0.5));
}
export const scenes = {hook, axes, clocks, path, sheet, flow, ground, orbit, proof, close};
