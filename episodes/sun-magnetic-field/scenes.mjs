// 125 태양 자기장 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다. 무대는 모두 three.js 3D(world3d.mjs, drawThree), 2D 는 글·계기·자막뿐.
// 사슬: 적도가 빨리 돈다 → 플라스마에 붙들린 자기력선이 끌려가 감긴다 → 세진 다발이 떠올라 흑점 짝이 된다 → 뒤쪽 극성이 극으로 간다
//       → 극의 자기장을 지우고 뒤바꾼다 → 다시 감긴다(한 차례 약 11년).
// 방향: 앞선 흑점의 극성 = 그 반구 극의 처음 극성, 뒤쪽 = 반대(적도가 앞서 눕힌 선이 떠오르면 그렇게 된다 — 헤일의 극성 법칙과 같다).
// 극성의 차례(실제와 맞춤): 감기 시작할 때 북극 S(POL0 = −1, 2010년대 초) → 뒤바뀌어 N → 다시 감김 → 2024년 무렵 S 로(양 → 음, arXiv 2606.15259) → 다시 N.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import * as M from './model.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, mix} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.vec, D = Math.PI / 180;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];
const P = ctx => plan(ctx.tl), up = (t, a, d = 0.5) => smooth((t - a) / d), win = (t, a, b, d = 0.4) => up(t, a, d) * (1 - up(t, b, d)), ez = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const POL0 = -1;
const FULL = [0, 0, 1080, 1920], NOTE_Y = 1222;

/** 자막 자리와 머리글 자리를 눌러 글이 읽히게(투명해지는 띠) */
function scrim(stage, top = 1, bot = 1) { const c = stage.ctx, band = (y0, y1, y2, y3, a) => { if (a < 0.01) return; const g = c.createLinearGradient(0, y0, 0, y3), L = y3 - y0; for (const [y, k] of [[y0, 0], [(y0 + y1) / 2, 0.42], [y1, 0.84], [y2, 0.84], [(y2 + y3) / 2, 0.42], [y3, 0]]) g.addColorStop((y - y0) / L, `rgba(24,23,27,${k * a})`); c.fillStyle = g; c.fillRect(0, y0, 1080, L); }; band(150, 285, 395, 450, top); band(1100, 1275, 1400, 1640, bot); }
const lab = (stage, v, s, a, o = {}) => { const [x, y] = W.project(v); K.tagBox(stage, s, x + (o.dx || 0), y + (o.dy || 0), {alpha: a, size: o.size || 32, color: o.color || PAL.border, ink: o.ink}); };
/** 극의 이름표: pol(+1 = 북쪽이 N). 뒤바뀌는 동안 약해졌다가 반대 이름으로 나온다 */
function poles(stage, pol, a = 1, o = {}) { const k = Math.abs(pol), s = pol >= 0, vis = a * smooth((k - 0.12) / 0.35), r = W.RS * (o.s ?? 1), c = o.c ?? V(0, 0, 0); for (const [y, n, dy] of [[1, s, -44], [-1, !s, 44]]) lab(stage, V(0, y * r, 0).add(c), n ? 'N극' : 'S극', vis, {dx: o.dx ?? 0, dy: dy + (y > 0 ? o.dyN ?? 0 : o.dyS ?? 0), size: o.size ?? 36, color: n ? W.NC : W.SC, ink: n ? '#FFC9A3' : '#BFE0FF'}); }
/** 속이 비쳐 보이는 태양과 그 속에 감기는 선 */
const FRONT = 1.25;
function glassStage(stage, T, pol, o = {}) { W.halo(stage, o.c, o.s); W.outerLines((o.out ?? 1) * Math.abs(pol), {cut: FRONT, rot: 0.2, c: o.c, s: o.s}); W.glassSun({cap: [pol, -pol], adv: {T, rate: o.rate ?? 0, rigid: o.rot ?? 0, rr: o.rr ?? 0, P: o.P ?? 30}, c: o.c, s: o.s, rl: o.rl, solid: o.solid}); const la = 1 - smooth((o.solid ?? 0) / 0.7); if (la > 0.01) W.windLines(o.Tl ?? T, {rf: o.rl, rot: o.rot ?? 0, c: o.c, s: o.s, a: la, w: o.w}); }
/** 거의 고른 빠르기로 a → b(처음과 끝 22% 만 부드럽게): 감김·자전이 한순간 너무 빨라 결이 흐려지지 않게 */
const ramp = (t, a, b) => { const x = clamp((t - a) / (b - a)), k = 0.22, v = 1 / (1 - k); return x < k ? v * x * x / (2 * k) : x > 1 - k ? 1 - v * (1 - x) ** 2 / (2 * k) : v * (x - k / 2); };
const DT = 1 / 30, rateOf = (f, t) => (f(t + DT / 2) - f(t - DT / 2));   // 한 프레임에 흐르는 날 수(잔무늬 흐림에 쓴다)
function meter(stage, rows, a, y0) { if (a < 0.01) return; const c = stage.ctx, h = 26 + rows.length * 52, x0 = 220, w = 640; withAlpha(c, a, () => { K.unlitRect(stage, x0, y0, w, h, 1); rect(c, x0, y0, w, h, 14, rgba('#141416', 0.86), rgba(PAL.border, 0.9), 2); rows.forEach(([name, val, color], i) => { const y = y0 + 40 + i * 52; stage.text(name, x0 + 32, y, {size: 32, weight: 500, color: PAL.muted}); stage.text(val, x0 + w - 32, y, {role: 'display', size: 38, weight: 700, color: color || PAL.ink, align: 'right'}); }); }); }

// ---- hook(결과 먼저): 선이 감긴다 → 겉이 닫히며 흑점이 솟는다 → 두 극이 뒤바뀐다(첫 2.3초) → 속을 다시 열면 곧은 선이 새로 감긴다. 나침반은 그대로 ---------
function hook(stage, t, p0, ctx) {
  const p = P(ctx), T1 = 115, t1 = 2.75, t2 = 3.35, Tf = t => t < t1 ? 45 + (T1 - 45) * ramp(t, -0.5, 1.25) : T1 + 190 * ramp(t, t2, p.hookEnd + 0.8), T = Tf(t);
  const sol = t < t1 ? ez(t, 0.35, 1.05) : 1 - ez(t, t1, t2 + 0.15), pol = 1 - 2 * smooth((t - 1.35) / 0.95), n = ez(t, 0, 1.9), rot = 0.3, po = t < t1 ? pol : -1;
  W.view({yaw: -4 + 1.6 * t, pitch: 7, dist: lerp(20.4, 18.5, n), at: [612, lerp(1072, 1112, n)], fov: 36}); W.reset();
  if (sol < 0.999) glassStage(stage, T, po, {rot, rate: rateOf(Tf, t), P: 60, solid: sol, Tl: t < t1 ? T : T - T1});   // 결은 이어서 흐르고, 선만 새로 시작한다
  else { const a = ez(t, 1.0, 1.4) * (1 - ez(t, 2.0, 2.7)), L = FP.map(b => ({q: b.q, a})).filter(x => x.a > 0.02); W.halo(stage); W.outerLines(Math.abs(po), {cut: FRONT, rot: 0.2}); W.sun({adv: {T, rate: rateOf(Tf, t), rigid: rot, P: 60}, spots: drawPairs(L, 0, {limb: 0.72, limbW: 0.14}), cap: [po, -po]}); }
  const c = W.atPx(150, 1010, 13); W.compass(c, 0.50, 0.42 * Math.exp(-t * 1.9) * Math.cos(t * 7.5));
  W.draw(stage, {rect: FULL, dof: 0.1}); scrim(stage, ez(t, ...p.morph), 0.62);
  poles(stage, po, 1, {dx: 330, dyN: 150, dyS: lerp(-190, -270, n)}); K.tagBox(stage, '태양 속', 214, 764, {size: 30, alpha: 1 - smooth(sol * 1.6)});
  { const [x, y] = [150, 1010 - 148]; K.tagBox(stage, '북쪽', x, y, {size: 28, alpha: 1}); }
  K.posterTitle(stage, ez(t, ...p.morph), 1);
}

// ---- spin: 적도 24.5일, 위도 80도 33.6일. 90일이면 적도가 꼭 한 바퀴를 더 돈다 -----------------------------------------------------------------
const EQC = '#E8722E', PLC = '#4E9BE8', L80 = 80 * D;
const SPOTS0 = [[16, -30, 4.2], [14, -20, 3.2], [-19, 12, 3.6], [-17, 21, 2.6], [22, 62, 3.4], [-12, -70, 3.8]].map(([a, b, c]) => ({lat: a * D, lon: b * D, r: c * D}));
function spin(stage, t, p0, ctx) {
  const p = P(ctx), d0 = p.aEq - 0.7, dayOf = t => t < p.a5 - 0.3 ? 36 * ramp(t, d0, p.a4e + 0.3) : lerp(36, M.lapDays, ramp(t, p.a5 - 0.3, p.a5e - 0.05)), days = dayOf(t);
  const spOf = t => 0.11 * (Math.min(t, d0) - d0) - Math.max(0, dayOf(t) - 36) * M.omega(L80) * D, sp = spOf(t), eq = days * M.omega(0) * D, pl = days * M.omega(L80) * D, w45 = M.omega(45 * D) * D, rate = rateOf(dayOf, t);
  const b = up(t, p.a4 + 0.2, 0.6);
  W.view({yaw: 0, pitch: lerp(12, 30, ez(t, p.a3 + 2, p.a4 + 1.2)), dist: 22, at: [540, 790], fov: 36}); W.reset(); W.halo(stage); W.sun({adv: {T: days, rate, rigid: sp + days * w45, rr: rateOf(spOf, t) + rate * w45, P: 24}, spots: SPOTS0.map(q => ({...q, lon: q.lon + sp + M.omega(q.lat) * days * D, a: 1 - b}))});
  if (b > 0.01) { for (const [la, c] of [[0, EQC], [L80, PLC]]) W.parallel(la, 0.55 * b, {color: c, w: 3.4});
    const cor = ez(t, p.a5 - 0.5, p.a5 + 0.2), trail = (la, ang, c) => { const L = lerp(Math.min(ang, 2 * Math.PI * 0.62), la ? 0 : eq - pl, cor), Q = []; for (let i = 0; i <= 60; i++) Q.push(W.onSun(la, sp + ang - L * (1 - i / 60), W.RS * 1.012)); W.polyline(Q, 9, c, q => 0.95 * q * b * (la ? 1 - cor : 1)); };
    if (days > 0.5) { trail(0, eq, EQC); trail(L80, pl, PLC); }
    // 두 표시를 잇는 선: 처음에는 남북으로 곧고, 적도가 앞서면 휜다
    const Q = []; for (let i = 0; i <= 120; i++) { const la = L80 * i / 120; Q.push(W.onSun(la, sp + days * M.omega(la) * D, W.RS * 1.008)); } W.polyline(Q, 4, W.FIELD, 0.9 * b);
    W.ball(W.onSun(0, sp + eq, W.RS * 1.03), 0.15 * b, EQC); W.ball(W.onSun(L80, sp + pl, W.RS * 1.03), 0.13 * b, PLC); }
  W.draw(stage, {rect: FULL, dof: 0.1}); scrim(stage);
    if (t < p.a5 - 0.2) { K.tagBox(stage, '적도 약 25일', 250, 1120, {alpha: win(t, p.aEq, p.a5 - 0.5), size: 34, color: EQC}); K.tagBox(stage, '극 가까이 약 34일', 780, 1120, {alpha: win(t, p.aPole, p.a5 - 0.5), size: 34, color: PLC}); K.notePlate(stage, Math.round(days) + '일째', 540, 1196, {alpha: win(t, d0, p.a5 - 0.5), size: 32}); }
  meter(stage, [['지난 날', Math.round(days) + '일'], ['적도가 앞선 만큼', ((eq - pl) / (2 * Math.PI)).toFixed(1) + '바퀴', '#FFB483']], up(t, p.a5 - 0.1, 0.4), 1094);
  K.headList(stage, t, [[p.a0, '', '태양 = 플라스마 덩어리'], [p.a4 - 0.2, '위도마다 다른 자전', '적도가 더 빨리 돈다'], [p.a5 - 0.2, Math.round(days) + '일째', '적도가 앞지른다']].map((x, i) => i === 2 ? [x[0], '극 가까이를 세워 놓고 보면', '적도가 한 바퀴 더'] : x));
}

// ---- freeze: 플라스마(알갱이)와 자기력선. 함께 움직이고, 가운데가 앞서면 선이 휘어 늘어난다 --------------------------------------------------
function freeze(stage, t, p0, ctx) {
  const p = P(ctx), sh = 0.9 * ez(t, p.bMove - 0.7, p.bMove + 1.1), g = 3.1 * ez(t, p.bGo - 0.1, p.freezeEnd - 0.5), env = y => Math.exp(-((y / 1.15) ** 2)), X = (x, y) => x + sh + g * env(y);
  W.view({yaw: -26 + 2.2 * (t - p.b0) * 0.5, pitch: 15, dist: 22, at: [540, 800], fov: 34}); W.reset();
  const ny = 13, dy = 0.46, dx = 0.92;
  for (const z of [-0.75, 0.55]) for (let i = -9; i <= 6; i++) { const x0 = i * dx + (z > 0 ? 0 : dx / 2), Q = []; for (let k = 0; k <= 90; k++) { const y = lerp(-3.25, 3.25, k / 90); Q.push(V(X(x0, y), y, z)); } W.polyline(Q, z > 0 ? 6 : 4, W.FIELD, q => (z > 0 ? 0.95 : 0.4) * smooth(q / 0.12) * smooth((1 - q) / 0.12));
    for (let j = 0; j < ny; j++) { const y = (j - (ny - 1) / 2) * dy, w = 0.03 * Math.sin(t * 1.7 + i * 2.1 + j * 1.3); W.ball(V(X(x0, y) + w, y + w * 0.7, z), z > 0 ? 0.125 : 0.105, z > 0 ? '#C98750' : '#7A5238'); } }
  if (g > 0.05) { const a = clamp(g / 0.6), l = 0.9 + 0.9 * clamp(g / 3); W.arrow3(V(-1.6, 0, 1.5), V(-1.6 + l * 1.5, 0, 1.5), 0.10 * a, '#F1EDE6'); }
  W.draw(stage, {rect: [0, 300, 1080, 980], feather: [60, 60], dof: 0.18}); scrim(stage);
  K.tagBox(stage, '자기력선', 806, 492, {alpha: win(t, p.b6 + 0.4, p.freezeEnd, 0.4), size: 32}); K.tagBox(stage, '플라스마', 250, 1130, {alpha: win(t, p.b6, p.freezeEnd, 0.4), size: 32, color: '#C98750'});
  K.headList(stage, t, [[p.b0, '전기가 잘 통하는 플라스마', '자기장이 붙들린 듯 함께'], [p.b7 - 0.2, '플라스마가 앞서 나가면', '자기력선도 끌려가 늘어난다']]);
}

// ---- wind: 비쳐 보이는 태양 속에서 감긴다 ----------------------------------------------------------------------------------------------
function wind(stage, t, p0, ctx) {
  const p = P(ctx), Tf = t => M.TW * clamp((t - p.cGo + 0.2) / (p.windEnd - 0.9 - p.cGo + 0.2)) ** 1.15, T = Tf(t);
  W.view({yaw: -7 + 14 * ez(t, p.c0, p.windEnd), pitch: 8 + 2 * Math.sin((t - p.c0) * 0.25), dist: 17.4, at: [540, 846], fov: 36}); W.reset(); glassStage(stage, T, POL0, {rot: 0.3 + 0.03 * (t - p.c0), rate: rateOf(Tf, t), rr: 0.001});
  W.draw(stage, {rect: FULL, dof: 0.1}); scrim(stage); poles(stage, POL0, 1, {dx: 350, dyN: 150, dyS: -190}); K.tagBox(stage, '태양 속', 168, 560, {size: 34, alpha: up(t, p.c0 + 0.3, 0.5)}); K.notePlate(stage, '단순하게 그린 모형', 540, NOTE_Y + 14, {alpha: up(t, p.c0 + 0.6, 0.5), size: 28});
  K.headList(stage, t, [[p.c0, '태양 속을 들여다보면', '남북으로 뻗은 자기력선'], [p.cGo - 0.3, '앞서가는 적도에 끌려', '여러 겹 감긴다'], [p.c9 - 0.2, '촘촘해질수록', '자기장이 세진다']]);
}

// ---- rise: 표면 덩어리. 다발이 떠올라 고리가 되고, 두 자리가 식어 흑점이 된다 ------------------------------------------------------------------------
const TB = {d: 2.05, H: 1.62, w: 1.62}, STR = [[0, 0], ...Array.from({length: 6}, (_, i) => [Math.cos(i * Math.PI / 3 + 0.26), Math.sin(i * Math.PI / 3 + 0.26)])];
function rise(stage, t, p0, ctx) {
  const p = P(ctx), r = ez(t, p.dUp - 0.3, p.d10e + 0.7), top = lerp(-TB.d, TB.H, r), cy = x => -TB.d + (top + TB.d) * Math.exp(-((x / TB.w) ** 2)), out = top > 0.02, x0 = out ? TB.w * Math.sqrt(Math.log((top + TB.d) / TB.d)) : 0;
  const cool = ez(t, p.dBlock - 0.2, p.dCool + 0.9), zf = 1.75 * ez(t, p.d12 - 0.9, p.d12 + 0.9), sa = out ? smooth(top / 0.7) * lerp(0.0, 1, ez(t, p.dBlock, p.dCool + 0.7)) : 0, spots = out ? [{x: x0, z: 0, r: 0.62, a: sa}, {x: -x0, z: 0, r: 0.62, a: sa}] : [];
  W.view({yaw: -13 + 11 * ez(t, p.d11, p.riseEnd), pitch: lerp(15, 30, ez(t, p.d12 - 0.9, p.d12 + 1.2)), dist: 23, at: [540, lerp(850, 880, ez(t, p.d12 - 0.9, p.d12 + 1))], fov: 34, target: V(0, -0.45, 0)}); W.reset(); W.block(zf, spots, cool, t - p.d0);
  // 다발: 표면 위에서는 부채처럼 벌어진다
  for (const [a, b] of STR) W.tube(u => { const x = lerp(-3.45, 3.45, u), y = cy(x), e = Math.max(0, y); return V(x + Math.tanh(x / 0.5) * a * 0.15 * Math.exp(-((y / 0.8) ** 2)), y >= 0 ? y * (1 + 0.30 * a) : y + a * 0.155 * smooth(-y / 0.7), 0.02 + b * (0.145 + 0.24 * e)); }, 0.052, a || b ? '#DCD0BE' : '#F1E7D6', {rough: 0.55});
  // 다발 속의 방향: 왼쪽(N)에서 나와 오른쪽(S, 앞선 쪽)으로 들어간다
  const da = up(t, p.dN - 0.5, 0.5); if (da > 0.02 && out) for (const q of [0.75, 0.25]) { const x = lerp(-x0, x0, q) * 1.02, f = X => V(X, cy(X), 0.42 + 0.17 * Math.max(0, cy(X))); W.arrow3(f(x - 0.22), f(x + 0.22), 0.07 * da, q > 0.5 ? W.SC : W.NC); }
  // 속에서 올라오는 열: 앞면의 빛 알갱이. 두 자리 아래에서는 막혀 사라진다
  const ha = up(t, p.d11 - 0.6, 0.6) * (1 - up(t, p.d12 - 1.2, 0.5)); if (ha > 0.02) for (let i = 0; i < 17; i++) for (let k = 0; k < 6; k++) { const x = -3.2 + i * 0.4, u = ((t * 0.34 + k / 6 + (i * 0.37) % 1) % 1), d = Math.min(Math.abs(x - x0), Math.abs(x + x0)), blk = out ? cool * (1 - smooth((d - 0.42) / 0.3)) : 0, yy = -3 + 2.95 * u, stop = lerp(0, -1.25, blk), f = smooth(u / 0.12) * (1 - smooth((yy - stop + 0.3) / 0.3)); for (let s = 0; s < 3; s++) W.spark(V(x, yy - s * 0.09, 0.05), 0.042 - 0.009 * s, '#FFB070', ha * f * (1.1 - 0.35 * s)); }
  W.draw(stage, {rect: FULL, dof: 0.12}); scrim(stage);
  lab(stage, V(-2.75, 0, zf), '표면', win(t, p.d0 + 0.4, p.d12 - 1), {dy: -44, size: 30}); lab(stage, V(-2.6, -TB.d, 0.2), '자기장 다발', win(t, p.d10 + 0.2, p.d11 - 0.2), {dy: 62, dx: 30, size: 30}); lab(stage, V(0, -2.55, 0.1), '막힌 열', win(t, p.dBlock + 0.3, p.d12 - 1), {size: 30, color: PAL.warm});
  if (out) { lab(stage, V(-x0, 0, 0.5), 'N극', up(t, p.dN - 0.1, 0.35), {dy: 78, dx: -26, size: 38, color: W.NC, ink: '#FFC9A3'}); lab(stage, V(x0, 0, 0.5), 'S극', up(t, p.dS - 0.1, 0.35), {dy: 78, dx: 26, size: 38, color: W.SC, ink: '#BFE0FF'}); }
  K.headList(stage, t, [[p.d0, '표면 아래에서', '센 자기장 다발이 떠오른다'], [p.d11 - 0.2, '올라오던 열이 막혀', '식고 어두워진 자리'], [p.d12 - 0.2, '이것이 흑점', 'N극과 S극의 짝']]);
}

// ---- belt: 흑점이 생기는 자리의 이동, 짝의 기울기 -------------------------------------------------------------------------------------
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** 짝 하나: 중심 위도·경도(라디안), 반구 h, 크기 r. 앞선 흑점(오른쪽)이 적도에 더 가깝다 */
const pairOf = (la, lo, h, r, tilt = 14 * D, gap = 2.5) => { const g = r * gap, dx = g * Math.cos(tilt) / 2, dy = g * Math.sin(tilt) / 2; return {lead: {lat: h * (la - dy), lon: lo + dx / Math.cos(la), r}, trail: {lat: h * (la + dy), lon: lo - dx / Math.cos(la), r: r * 0.86}, h}; };
function drawPairs(list, spin = 0, o = {}) { const spots = []; for (const {q, a, la} of list) { spots.push({...q.lead, a}, {...q.trail, a}); W.loops(q.lead.lat, q.lead.lon + spin, q.trail.lat, q.trail.lon + spin, q.lead.r * 1.7 * a, (la ?? 1) * smooth((a - 0.45) / 0.45) * 0.95, {n: 3, w: 2, ...o}); } return spots; }
const BELT = Array.from({length: 18}, (_, i) => { const u = (i + 0.5) / 18, h = i % 2 ? -1 : 1, la = (M.beltLat(u) + (rnd(i, 1) - 0.5) * 5) * D, lo = (-52 + 104 * ((i * 0.38 + 0.2) % 1)) * D; return {u, q: pairOf(la, lo, h, (3.1 + 1.6 * rnd(i, 3)) * D * (0.7 + 0.5 * M.spots(u)))}; });
function belt(stage, t, p0, ctx) {
  const p = P(ctx), u = clamp((t - p.e14 - 0.1) / (p.e14e - p.e14 + 0.2)) ** 2 /* '처음에 30도 둘레'를 말하는 동안은 천천히 내려온다 */, z = ez(t, p.e14e + 0.1, p.e15 + 1.2), one = pairOf(20 * D, 2 * D, 1, 6.4 * D, 17 * D, 2.9), tgt = W.onSun(20 * D, 2 * D).multiplyScalar(z);
  W.view({yaw: lerp(-5 + 1.2 * (t - p.e0), 4, z), pitch: lerp(7, 17, z), dist: lerp(22, 11.2, z), at: [540, lerp(790, 800, z)], fov: 36, target: tgt}); W.reset(); W.halo(stage, undefined, 1, 1 - z);
  const L = BELT.map(b => { const d = u - b.u; return {q: b.q, a: smooth((d + 0.05) / 0.05) * (1 - smooth((d - 0.16) / 0.1)) * (1 - z)}; }).filter(x => x.a > 0.02); if (z > 0.02) L.push({q: one, a: ez(t, p.e14e, p.e15 + 0.7)});
  W.sun({spots: drawPairs(L, 0, {n: z > 0.3 ? 5 : 3, w: lerp(2, 5, z), limb: lerp(0.72, 0.22, z), limbW: 0.14})}); const bl = M.beltLat(u) * D, ba = up(t, p.e0 + 0.2, 0.5) * (1 - z); if (ba > 0.02) { for (const h of [1, -1]) W.parallel(h * bl, 0.9 * ba, {w: 5}); W.parallel(0, 0.6 * ba, {w: 2.6, color: W.FIELD}); }
  const lk = up(t, p.e15 + 0.6, 0.6); if (lk > 0.02) { const mid = one, A = mid.trail, B = mid.lead, on = (la, lo) => W.onSun(la, lo, W.RS * 1.012), Q1 = [], Q2 = []; for (let i = 0; i <= 40; i++) { const q = i / 40 * 1.5 - 0.25; Q1.push(on(lerp(A.lat, B.lat, q), lerp(A.lon, B.lon, q))); } for (let i = 0; i < 16; i += 1) if (i % 2 === 0) W.polyline([on(20 * D, (2 - 17 + i * 34 / 16) * D), on(20 * D, (2 - 17 + (i + 1) * 34 / 16) * D)], 4, W.FIELD, 0.8 * lk); W.polyline(Q1, 6, W.NC, lk);
    W.arcArrow(Array.from({length: 26}, (_, i) => W.onSun(5 * D, (-19 + i * 0.95) * D, W.RS * 1.03)), 0.036 * lk, '#4A2A1A'); }
  W.draw(stage, {rect: FULL, dof: 0.08}); scrim(stage);
  if (ba > 0.02) { lab(stage, W.onSun(bl, 46 * D), '위도 ' + Math.round(M.beltLat(u)) + '도', ba, {dy: -48, dx: 60, color: W.NC, size: 32}); lab(stage, W.onSun(0, 50 * D), '적도', ba, {dx: 70, size: 28}); K.notePlate(stage, '주기 시작 뒤 ' + (u * 11).toFixed(0) + '년째', 540, 1196, {alpha: ba, size: 32}); }
  if (z > 0.6) { const f = (s, a, txt, dy, dx, c) => lab(stage, W.onSun(s.lat, s.lon), txt, a, {dy, dx, color: c, size: 32}); f(one.lead, win(t, p.eLead - 0.1, p.beltEnd + 1), '앞서 도는 흑점', 126, 40, PAL.border); f(one.trail, win(t, p.eTrail - 0.1, p.beltEnd + 1), '뒤따르는 흑점', -132, -60, PAL.border); lab(stage, W.onSun(5 * D, -8 * D), '도는 방향', lk, {dx: 0, dy: 52, size: 28}); K.notePlate(stage, '기울기는 조금 크게 그림', 540, NOTE_Y, {alpha: lk, size: 27}); }
  K.headList(stage, t, [[p.e0, '흑점이 생기는 자리', '적도 쪽으로 내려온다'], [p.e15 - 0.2, '조금 기운 흑점 짝', '뒤쪽이 극에 더 가깝다']]);
}

// ---- flip: 흩어진 뒤쪽 극성이 극으로 가서 지운다 -------------------------------------------------------------------------------------
const FP = Array.from({length: 16}, (_, i) => { const h = i % 2 ? -1 : 1, k = i >> 1; return {q: pairOf((19 + 5 * (rnd(i, 5) - 0.5)) * D, (-150 + k * 45 + (h > 0 ? 0 : 20) + 8 * rnd(i, 6)) * D, h, (4.2 + 1.2 * rnd(i, 7)) * D), d: 0.14 * rnd(i, 8)}; });
/** 극성 얼룩: q 0 → 1 이면 뒤쪽 극성이 위도 22도에서 극까지 간다 */
function patches(q, pol, kk = 1) { const o = []; for (const {q: b, d} of FP) { const x = clamp((q - d) / (1 - 0.14)), la = lerp(Math.abs(b.trail.lat) / D, 80, x), k = kk; o.push({lat: b.h * la * D, lon: b.trail.lon - 0.55 * x, sa: lerp(3.6, 6, x) * D, so: lerp(4.2, 12, x) * D / Math.max(0.35, Math.cos(la * D)), sh: b.h * -1.2 * x, k: -b.h * pol * k * 1.5 * (1 - smooth((la - 72) / 9))}); o.push({lat: b.h * lerp(Math.abs(b.lead.lat) / D, 5, x) * D, lon: b.lead.lon + 0.12 * x, sa: lerp(3.6, 5, x) * D, so: lerp(4.2, 9, x) * D, k: b.h * pol * k * 1.5 * (1 - smooth((x - 0.35) / 0.4))}); } return o; }
/** 극으로 가는 얼룩과 같은 빠르기로 결도 끌고 간다: 위도 65도/q, 경도 −0.64/q(뒤처짐). 적도에서는 0 */
const flowAdv = (qf, t, c0 = 0, rigid = 0) => ({T: qf(t), rate: rateOf(qf, t), P: 0.3, c0, rigid, disp: (la, s) => { const k = smooth(Math.abs(la) / D / 16); return [Math.sign(la) * 65 * D * k * (1 - smooth((Math.abs(la) / D - 72) / 14)) * s, -0.64 * k * s]; }});
function flip(stage, t, p0, ctx) {
  const p = P(ctx), qf = t => clamp((t - p.f16 - 1.0) / (p.f17e + 0.5 - p.f16 - 1.0)) ** 0.85, q = qf(t), sp = 1 - ez(t, p.f16 + 0.2, p.f16 + 2.0), kk = ez(t, p.f0 + 0.3, p.f16 + 1.2);
  const pol = POL0 * (t < p.f17 + 0.5 ? 1 - 0.1 * ez(t, p.fGo + 1, p.f17 + 0.5) : t < p.fFlip - 0.1 ? lerp(0.9, 0.0, ez(t, p.f17 + 0.5, p.fFlip - 0.1)) : lerp(0.0, -1, ez(t, p.fFlip - 0.1, p.f17e + 0.5)));
  W.view({yaw: -8 + 1.1 * (t - p.f0), pitch: 4, dist: 23.4, at: [540, 768], fov: 36}); W.reset(); W.halo(stage); const L = FP.map(b => ({q: b.q, a: sp})).filter(x => x.a > 0.02);
  W.outerLines(0.8 * Math.abs(pol)); W.sun({adv: flowAdv(qf, t), spots: drawPairs(L, 0, {limb: 0.72, limbW: 0.14}), blobs: patches(q, POL0, kk), cap: [pol, -pol]});
  const fl = win(t, p.fGo - 0.4, p.f17 + 0.3, 0.6); if (fl > 0.02) for (const [i, lo] of [-52, -17, 18, 53].entries()) for (const g of [1]) { const u = (t * 0.2 + i * 0.27 + (g < 0 ? 0.5 : 0)) % 1, la = lerp(26, 50, u) * D * g; W.flow(la - 9 * D * g, la, lo * D, 0.9 * fl * smooth(u / 0.2) * (1 - smooth((u - 0.8) / 0.2))); }
  W.draw(stage, {rect: FULL, dof: 0.08}); scrim(stage); poles(stage, pol, 1, {dx: 250, dyN: 76, dyS: -76}); if (fl > 0.02) K.tagBox(stage, '표면의 느린 흐름', 176, 560, {alpha: fl, size: 28});
  { const a = up(t, p.f0 + 0.6, 0.5), x0 = 240, w = 600, y = 1144, c = stage.ctx; withAlpha(c, a, () => { K.unlitRect(stage, x0 - 30, y - 22, w + 60, 118, 1); rect(c, x0 - 30, y - 22, w + 60, 118, 14, rgba('#141416', 0.86), rgba(PAL.border, 0.9), 2); stage.text('북극의 자기장', 540, y + 10, {size: 30, weight: 500, color: PAL.muted, align: 'center'}); stage.text('S', x0 + 4, y + 62, {role: 'display', size: 34, weight: 700, color: '#A9D2FA', align: 'center'}); stage.text('N', x0 + w - 4, y + 62, {role: 'display', size: 34, weight: 700, color: '#FFB483', align: 'center'}); rect(c, x0 + 40, y + 52, w - 80, 20, 8, '#2B2C31'); const m = 540, d = pol * (w / 2 - 44); if (Math.abs(d) > 1) rect(c, Math.min(m, m + d), y + 52, Math.abs(d), 20, 6, pol > 0 ? W.NC : W.SC); line(c, [[m, y + 44], [m, y + 80]], PAL.ink, 3); }); }
  K.headList(stage, t, [[p.f0, '흑점이 흩어지면', '뒤따르던 자기장이 극으로'], [p.f17 - 0.2, '반대 방향의 자기장이', '극을 지우고 뒤바꾼다']]);
}

// ---- cycle: 다시 감긴다 → 흑점 수의 막대판과 극성의 띠 ----------------------------------------------------------------------------------
const NB = 24;
function cycle(stage, t, p0, ctx) {
  const p = P(ctx), g = ez(t, p.g18e + 0.05, p.g19 + 1.0), c = V(0, lerp(0, 1.12, g), 0), s = lerp(1, 0.50, g), sol = ez(t, p.g18e - 0.05, p.g19 + 0.4), Tf = t => 240 * ramp(t, p.g18 + 0.3, p.g18e + 0.2), span = 1 + ez(t, p.g21 - 0.3, p.g21 + 1.0);
  const u = t < p.g19 ? 0 : t < p.g21 ? M.uMax * ez(t, p.g19 + 0.2, p.gMax + 0.2) + 0.07 * ez(t, p.g24 - 0.5, p.g24 + 1.6) : lerp(M.uMax + 0.07, 2, ez(t, p.g21 + 0.3, p.cycleEnd - 0.5)), pol = sol < 0.999 ? 1 : M.polar(u);
  W.view({yaw: lerp(-6 + 1.2 * (t - p.g0), 0, g), pitch: lerp(8, 9, g), dist: 21.5, at: [540, 800], fov: 36}); W.reset();
  if (sol < 0.999) glassStage(stage, Tf(t), 1, {rot: 0.3, rate: rateOf(Tf, t), solid: sol, c, s, out: 1 - g * 0.4});
  else { const n = M.spots(u % 1), L = BELT.map((b, i) => ({q: {...b.q}, i})).map(({q, i}) => { const la = M.beltLat(u % 1) + (rnd(i, 4) - 0.5) * 16; return {q: pairOf(Math.max(5, la) * D, (-66 + 132 * ((i * 0.38 + 0.2) % 1)) * D, i % 2 ? -1 : 1, (3.0 + 1.6 * rnd(i, 3)) * D), a: smooth((n - (i + 0.4) / 18) / 0.07)}; }).filter(x => x.a > 0.02); W.halo(stage, c, s); W.outerLines(0.75 * Math.abs(pol), {c, s}); W.sun({c, s, adv: {T: 240, rigid: 0.3}, cap: [pol, -pol], spots: L.flatMap(({q, a}) => [{...q.lead, a}, {...q.trail, a}])}); }
  const X0 = -3.05, XW = 6.4, Y0 = -2.35, HB = 1.62; const gg = smooth((g - 0.60) / 0.40); if (gg > 0.02) { const N = NB * 2; W.box(V(X0 + XW / 2, Y0 - 0.06, 0), [XW + 0.35, 0.05 * gg, 0.9 * gg], '#26272C', {a: 1});
    for (let i = 0; i < N; i++) { const uu = (i + 0.5) / NB, x = X0 + uu / span * XW, bw = XW / NB / span * 0.74; if (x > X0 + XW + 0.01) continue; const h = Math.max(0.015, M.spots(uu % 1) * HB) * smooth(gg * 2.2 - (uu / span) * 1.2), past = uu <= u + 0.02; W.box(V(x, Y0 + h / 2, 0), [bw, h, 0.42], past ? '#D9CDB8' : '#6B6862'); const pv = M.polar(uu), cl = pv > 0 ? mix('#4A4A4E', W.NC, clamp(Math.abs(pv) * 1.2)) : mix('#4A4A4E', W.SC, clamp(Math.abs(pv) * 1.2)); W.box(V(x, Y0 - 0.30, 0.25), [XW / NB / span * 1.01, 0.20 * gg, 0.3 * gg], cl); }
    const xc = X0 + u / span * XW; if (gg > 0.9) { W.cyl(V(xc, Y0 - 0.5, 0.45), V(xc, Y0 + HB + 0.25, 0.45), 0.022, '#F1EDE6'); W.ball(V(xc, Y0 + HB + 0.25, 0.45), 0.075, '#F1EDE6'); } }
  W.draw(stage, {rect: FULL, dof: 0.08}); scrim(stage); poles(stage, pol, 1, {dx: lerp(235, 200, g), dyN: lerp(92, 74, g), dyS: lerp(-72, -66, g), c, s, size: 34});
  const ga = smooth((g - 0.9) / 0.1); if (ga > 0.02) { const xAt = q => W.project(V(X0 + q / span * XW, Y0 + HB, 0))[0]; lab(stage, V(X0, Y0 + HB, 0), '흑점 수(대략)', ga, {dx: 120, dy: -6, size: 28}); const m1 = win(t, p.gMax - 0.1, p.g20 - 0.2), m2 = win(t, p.g24 - 0.2, p.g21 - 0.2); lab(stage, V(X0 + M.uMax * XW, Y0 + HB, 0), '가장 많은 무렵', m1, {dx: 214, dy: -42, size: 30, color: W.NC}); lab(stage, V(X0 + M.uMax * XW, Y0 + HB, 0), '2024년 무렵', m2, {dx: 214, dy: -42, size: 32, color: W.NC}); const y = W.project(V(0, Y0 - 0.62, 0.4))[1]; K.uText(stage, span < 1.5 ? '한 차례 약 11년' : '온전한 한 주기 약 22년', 540, y + 26, {size: 32, weight: 700, color: PAL.ink, align: 'center', ...K.so, alpha: 1}); const sy = W.project(V(0, Y0 - 0.30, 0.42))[1]; for (const [q, n] of [[0.2, 'N'], [0.72, 'S'], [1.2, 'S'], [1.75, 'N']]) { const x = xAt(q); if (q < span - 0.1) stage.text(n, x, sy, {role: 'display', size: 26, weight: 700, color: '#FFFFFF', align: 'center'}); } K.uText(stage, '북극', xAt(0) - 6, sy, {size: 26, weight: 700, color: PAL.ink, align: 'right', ...K.so}); }
  K.headList(stage, t, [[p.g0, '뒤바뀐 자기장은', '다시 감기기 시작한다'], [p.g19 - 0.2, '흑점이 사라질 때가 아니라', '흑점이 가장 많을 때'], [p.g20 - 0.2, '가장 최근은', '2024년 무렵'], [p.g21 - 0.2, '두 번 뒤바뀌어 제자리로', '약 22년']]);
}

// ---- depth: 어디에서 감기는가 -------------------------------------------------------------------------------------------------------
function depth(stage, t, p0, ctx) {
  const p = P(ctx), k = ez(t, p.hDeep - 0.5, p.hDeep + 0.7), a0 = up(t, p.hDeep - 2.2, 0.6);
  W.view({yaw: -6 + 1.4 * (t - p.h0), pitch: 8, dist: 18.6, at: [540, 830], fov: 36}); W.reset(); glassStage(stage, 200, 1, {rl: lerp(0.70, 0.95, k), rot: 0.3 + 0.05 * (t - p.h0), rr: 0.0017, out: 0.8});
  W.draw(stage, {rect: FULL, dof: 0.1}); scrim(stage); K.tagBox(stage, '깊은 바닥 쪽?', 540, 1218, {alpha: a0 * (1 - smooth(k * 2)), size: 36, color: PAL.warm}); K.tagBox(stage, '겉면 가까이?', 540, 1218, {alpha: smooth(k * 2 - 1), size: 36, color: PAL.warm});
  K.headList(stage, t, [[p.h0, '단순하게 그린 모형', '어디에서 감길까? 아직 연구 중']]);
}

// ---- close: 감긴다 → 솟는다 → 극에 쌓여 뒤바뀐다 ------------------------------------------------------------------------------------
function close(stage, t, p0, ctx) {
  const p = P(ctx), sol = ez(t, p.zUp - 1.1, p.zUp - 0.1), Tf = t => 130 + 110 * ramp(t, p.z0 - 0.4, p.zUp - 0.8), T = Tf(t), qf = t => clamp((t - p.zUp - 1.0) / (p.zFlip + 3.0 - p.zUp - 1.0)) ** 0.85, q = qf(t), pol = lerp(1, -1, ez(t, p.zFlip + 0.6, p.zFlip + 2.6)), at = [540, 880];
  W.view({yaw: -5 + 1.0 * (t - p.z0), pitch: 9, dist: 22, at, fov: 36}); W.reset();
  if (sol < 0.999) glassStage(stage, T, 1, {rot: 0.3, rate: rateOf(Tf, t), solid: sol}); else { const sp = 1 - ez(t, p.zUp + 1.6, p.zFlip + 1.0), L = FP.map(b => ({q: b.q, a: sp * ez(t, p.zUp - 0.1, p.zUp + 0.5)})).filter(x => x.a > 0.02); W.halo(stage); W.outerLines(0.8 * Math.abs(pol)); W.sun({adv: flowAdv(qf, t, 8, 0.3), spots: drawPairs(L, 0, {limb: 0.72, limbW: 0.14}), blobs: patches(q, 1, ez(t, p.zUp + 0.8, p.zUp + 1.6)), cap: [pol, -pol]}); }
  W.draw(stage, {rect: FULL, dof: 0.08}); scrim(stage, 0, 1); poles(stage, pol, 1, {dx: 240, dyN: 92, dyS: -72}); K.closing(stage, up(t, p.z0 + 0.3, 0.6), up(t, p.zUp, 0.5));
}
export const scenes = {hook, spin, freeze, wind, rise, belt, flip, cycle, depth, close};
