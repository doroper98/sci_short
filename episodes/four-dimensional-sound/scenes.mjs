// 131 4차원의 소리 — 장면. 무대는 world3d.mjs(three.js), 물결은 waves.mjs(같은 식으로 계산), 글·계기·자막만 2D.
import {clamp, lerp, smooth, easeInOut, line, circle, rect, rgba, withAlpha} from '../../pipeline/render/index.mjs';
import * as K from './kit.mjs'; import * as W from './world3d.mjs'; import * as V from './waves.mjs'; import {plan, WAVE1, WAVE2} from './plan.mjs';
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
const P = ctx => plan(ctx.tl), {PAL} = K, v3 = W.vec, ez = (t, a, b) => smooth((t - a) / (b - a)), up = (t, a, d = 0.4) => smooth((t - a) / d), win = (t, a, b, d = 0.4) => up(t, a, d) * (1 - up(t, b - d, d)), NOTE_Y = 1226;
function scrim(stage, top = 1, bot = 1) { const c = stage.ctx, band = (y0, y1, y2, y3, a) => { if (a < 0.01) return; const g = c.createLinearGradient(0, y0, 0, y3), L = y3 - y0; for (const [y, k] of [[y0, 0], [(y0 + y1) / 2, 0.38], [y1, 0.76], [y2, 0.76], [(y2 + y3) / 2, 0.38], [y3, 0]]) g.addColorStop((y - y0) / L, `rgba(24,23,27,${k * a})`); c.fillStyle = g; c.fillRect(0, y0, 1080, L); K.unlitRect(stage, 0, y1, 1080, y2 - y1, a); }; band(150, 285, 395, 480, top); band(1085, 1275, 1400, 1640, bot); }
/** 3D 자리에 붙는 이름표 + 가는 이음선 */
function tag(stage, v, s, a, {dx = 0, dy = -60, color = PAL.border, size = 32, x0 = 40, x1 = 940, top = 0, lead = true} = {}) { if (a < 0.02) return; const [x, y] = W.project(v), w = stage.measure(s, {size, weight: 700}) / 2 + 18, X = clamp(x + dx, x0 + w, x1 - w), Y = Math.max(y + dy, top); if (lead && Math.hypot(X - x, Y - y) > 46) withAlpha(stage.ctx, a, () => { const q = 1 - Math.min(0.9, Math.min((size * 0.5 + 12) / Math.max(1, Math.abs(Y - y)), w / Math.max(1, Math.abs(X - x)))); line(stage.ctx, [[x, y], [lerp(x, X, q), lerp(y, Y, q)]], '#CFCAC2', 2.5); circle(stage.ctx, x, y, 5, '#CFCAC2'); }); K.tagBox(stage, s, X, Y, {alpha: a, color, size}); }

// ---- 계기: 들린 소리의 크기(가로 = 시간, 막대 색 = 어디서 온 소리인가) ------------------------------------------------------------------
/** 꼭대기가 매끈한 채운 그래프: 다각형으로 오려 낸 안을 색 띠로 칠한다 */
function area(c, n, px, ty, base, col) { n = Math.floor(n); if (n < 2) return; c.save(); c.beginPath(); c.moveTo(px(0), base); for (let i = 0; i < n; i++) c.lineTo(px(i), ty(i)); c.lineTo(px(n - 1), base); c.closePath(); c.clip(); const a = px(0), b = px(n - 1), g = c.createLinearGradient(a, 0, Math.max(a + 1, b), 0); for (let k = 0; k <= 40; k++) g.addColorStop(k / 40, col(Math.round((n - 1) * k / 40))); c.fillStyle = g; c.fillRect(a - 2, 0, b - a + 4, 1920); c.restore(); }
const GA = {x0: 96, x1: 936, y0: 1210, h: 112};
/** rec = [[크기 0..1, 늦음 0..1] …] (시간 0..T), now = 지금 시각 */
function gauge(stage, a, rec, T, now, o = {}) {
  if (a < 0.02) return; const c = stage.ctx, {x0, x1, y0, h} = {...GA, ...o}, n = rec.length, wd = x1 - x0;
  withAlpha(c, a, () => { K.unlitRect(stage, x0 - 30, y0 - h - 52, wd + 60, h + 74); rect(c, x0 - 28, y0 - h - 50, wd + 56, h + 70, 18, rgba('#101012', 0.80), rgba('#4A4B50', 0.7), 2);
    stage.text(o.label ?? '마이크에 들린 소리', x0 - 6, y0 - h - 24, {size: o.ls ?? 27, weight: 700, color: PAL.ink, align: 'left'}); if (!o.plain) stage.text('시간', x1 + 6, y0 - h - 24, {size: 24, weight: 500, color: PAL.muted, align: 'right'});
    const m = clamp(now / T) * n, top = v => y0 - 3 - v * (h - 16); area(c, Math.min(n, Math.ceil(m)), i => Math.min(x0 + wd * m / n, x0 + wd * (i + 0.5) / n), i => top(rec[i][0]), y0 - 3, i => V.css(rec[i][1], 1));
    line(c, [[x0, y0], [x1, y0]], '#6C6A66', 3); if (now > 0 && now < T) { const i = Math.min(n - 1, Math.floor(m)), [v] = rec[i], x = x0 + wd * m / n; line(c, [[x, y0], [x, y0 - h + 4]], rgba('#F1EDE6', 0.35), 2); circle(c, x, top(v), 7, '#F1EDE6'); } o.post?.(c, {x: s => x0 + wd * s / T, top}); });
}
const M = 420, recOf = (T, f) => Array.from({length: M}, (_, i) => f(T * (i + 0.5) / M));
const cache = new Map(), memo = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, v = f()); return v; };

// ---- hook: 번개는 순식간, 천둥은 길게 ------------------------------------------------------------------------------------------------
const FINE = W.along(W.BOLT, 60), SRC = W.along(W.BOLT, 26), DIST = SRC.map(s => s.distanceTo(W.MIC)), D0 = Math.min(...DIST), D1 = Math.max(...DIST), LATE = DIST.map(d => (d - D0) / (D1 - D0));
const strike = s => s < -0.01 ? 0 : s < 0.10 ? 1 : Math.max(Math.exp(-(s - 0.10) * 9), s > 0.26 ? 0.85 * Math.exp(-(s - 0.26) * 7) : 0);
/** 되풀이할 때 앞 물결을 한 장 만에 지우지 않고 마지막 0.35초 동안 거둔다(L = 이번 되풀이의 길이) */
const ebb = (s, L) => 1 - smooth((s - (L - 0.36)) / 0.33);
function boltWave(R, k, {q = () => 0, sig = 0.10} = {}) { k *= smooth((k - 0.0025) / 0.005); if (R <= 0.02 || k < 0.00005) return; const tb = V.shell(R, 0, sig, 1, 1.25); for (const S of FINE) V.volAdd(S, tb, k * 26 / FINE.length); }
/** 첫 번개의 물결: 첫 말(1.2초)보다 먼저 마이크에 닿게 빠르게 편다 — 천둥 소리(plan.mjs 의 THUNDER.h_th)와 같은 수 */

function hook(stage, t, p0, ctx) {
  const p = P(ctx), s1 = t, s2 = t - p.h2, fl = Math.max(strike(s1 + 0.02), strike(s2)), x = ez(t, 0, p.hookEnd);
  W.view({yaw: -20 + 7 * x, pitch: 15, dist: lerp(21.5, 20.3, x), at: [540, 1085], fov: 30, target: v3(0, 0.25, 0)}); W.reset(); W.diorama({flash: fl, win: 0.65}); W.bolt(fl);
  V.volBegin(); const k1 = 0.060 * Math.exp(-s1 * 0.42) * (1 - smooth((s1 - 0.9) / 1.7)), k2 = s2 > 0 ? 0.060 * Math.exp(-s2 * 0.36) : 0; boltWave(WAVE1[0] + WAVE1[1] * s1, k1); if (s2 > 0) boltWave(WAVE2[0] + WAVE2[1] * s2, k2);
  V.volEnd(stage, 1); W.draw(stage, {dof: 0.1}); V.volEnd(stage, 0.30, 0.25);
  scrim(stage, 0.55 * ez(t, ...p.morph), up(t, 0.8, 0.4)); K.posterTitle(stage, ez(t, ...p.morph), 1);
}

// ---- clean: 3차원 한 점의 소리는 얇은 껍질 하나 -----------------------------------------------------------------------------------------
const DB = W.BALLOON.distanceTo(W.MIC);
function clean(stage, t, p0, ctx) {
  const p = P(ctx), c = DB / (p.pass - p.pop), s = t - p.pop, R = c * s, z = ez(t, p.a4, p.a5 + 0.4);
  W.view({yaw: -9 + 5 * z, pitch: lerp(12, 15, z), dist: lerp(12.6, 20.5, z), at: [540, lerp(868, 905, z)], fov: 30, target: v3(0.06, 0.45, 0.4)}); W.reset(); W.diorama({cloud: false, win: 0.5}); W.balloon(t, s < 0 ? -1 : s * 0.9);
  const sg = 0.075; if (s > 0) { V.volBegin(); V.volAdd(W.BALLOON, V.shell(R + 0.06, 0, sg), 0.85 / (0.55 + 0.25 * R)); V.volEnd(stage, 1); }
  W.draw(stage, {dof: 0.14}); if (s > 0) V.volEnd(stage, 0.32, 0.25); scrim(stage);
  tag(stage, W.MIC.clone().add(v3(0, 0.1, 0)), '마이크', win(t, p.a0 + 0.3, p.pop + 1.6), {dy: -84, size: 30}); tag(stage, W.BALLOON.clone().add(v3(0, 0.2, 0)), '풍선', win(t, p.a0 + 0.3, p.pop + 0.1, 0.3), {dy: -96, size: 30});
  const aQ = up(t, p.a5 + 0.1, 0.4); tag(stage, W.BALLOON, '안쪽은 조용함', aQ, {dx: -60, dy: -120, size: 34, lead: false});
  const T = (p.cleanEnd - p.pop) * 1.02, rec = memo('clean', () => recOf(T, u => [V.show(Math.exp(-(((u - (p.pass - p.pop)) * c / sg) ** 2)) * 1), 0])); gauge(stage, up(t, p.a3 + 0.4, 0.5), rec, T, s);
  K.headList(stage, t, [[p.a0, '', '4차원의 소리'], [p.a3 - 0.1, '우리가 사는 3차원', '소리는 한 번에 지나간다']]);
}

// ---- thunder: 줄의 소리는 차례로 도착한다 -----------------------------------------------------------------------------------------------
const ORDER = [...DIST.keys()].filter(i => i % 2 === 1 || i === DIST.indexOf(D0) || i === DIST.indexOf(D1));
const SEG = W.BOLT.slice(1).map((C, i) => { const A = W.BOLT[i], d = C.clone().sub(A).normalize().multiplyScalar(0.016); return [A.clone().sub(d), C.clone().add(d), (A.clone().add(C).multiplyScalar(0.5).distanceTo(W.MIC) - D0) / (D1 - D0)]; });   // 이음새가 벌어지지 않게 마디를 조금씩 겹친다
const mixHex = (h, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(h.slice(i, i + 2), 16), 255, k)).toString(16).padStart(2, '0')).join('');
function colored(a, k, w = 1) { if (a < 0.01) return; HALO = [a, k]; for (const [A, C, q] of SEG) { const h = hexOf(clamp(q) * k); W.polyline([A, C], 6.5 * w, h, a); W.polyline([A, C].map(v => v.clone().addScaledVector(TOCAM, 0.02)), 2.6 * w, mixHex(h, 0.6), a); } }
let HALO = null;   // 둘레 빛: 모델을 그린 뒤 한 붓으로 겹쳐 칠해 마디 이음새가 보이지 않는다
function halo(stage, alpha = 1) { if (!HALO) return; const [a, k] = HALO; HALO = null; const c = stage.ctx, P = W.BOLT.filter((_, i) => i % 2 === 0).map(v => W.project(v)), ya = P[0][1], yb = P[P.length - 1][1]; c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = c.lineCap = 'round'; const g = c.createLinearGradient(0, ya, 0, yb); for (let i = 0; i <= 12; i++) { const B = W.BOLT[Math.round((W.BOLT.length - 1) * i / 12)]; g.addColorStop(clamp((W.project(B)[1] - ya) / (yb - ya)), hexOf(clamp((B.distanceTo(W.MIC) - D0) / (D1 - D0)) * k)); } c.strokeStyle = g; for (let w = 46; w > 6; w -= 4) { c.globalAlpha = 0.030 * a * alpha; c.lineWidth = w; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } c.restore(); }
const TOCAM = v3(0, 0.22, 1).normalize();
const hexOf = q => '#' + V.hue(q).map(v => Math.round(255 * clamp(Math.pow(v, 1 / 2.2))).toString(16).padStart(2, '0')).join('');
function thunder(stage, t, p0, ctx) {
  const p = P(ctx), c1 = D0 / Math.max(0.8, p.bNear - p.emit), T1 = D1 / c1 + 0.9, e2 = p.b8 + 0.1, c2 = D1 / Math.max(2, p.b9 - 0.5 - e2), T2 = D1 / c2 + 0.9, second = t >= e2 - 0.35, s = second ? t - e2 : t - p.emit, c = second ? c2 : c1, T = second ? T2 : T1, sg = 0.14;
  const fl = strike(t - p.b6 - 0.05), warm = ez(t, p.b9 - 0.2, p.bTail + 0.3);
  W.view({yaw: -15 + 5 * ez(t, p.b0, p.thunderEnd), pitch: 13, dist: 26.5, at: [540, 985], fov: 30, target: v3(0.1, 0.1, 0)}); W.reset(); W.diorama({flash: fl, win: 0.5}); W.bolt(fl); const on = Math.max(0.55 * up(t, p.b6 + 0.25, 0.4), strike(t - p.emit), strike(t - e2)); colored(on, Math.max(0.0001, up(t, p.emit + 0.1, 0.5)));
  V.volBegin(); if (s > 0) boltWave(c * s + 0.02, 0.034 * Math.exp(-s * 0.16) * (1 - warm) * (second ? 1 : ebb(s, e2 - 0.35 - p.emit)), {sig: 0.10}); V.volEnd(stage, 1);
  if (s > 0) for (const i of ORDER) { const d = DIST[i], q = c * s / d; if (q > 1.03) continue; const A = SRC[i], dir = W.MIC.clone().sub(A), h = clamp(q), tl0 = clamp(q - 0.55 / d); W.bead(A.clone().addScaledVector(dir, tl0), A.clone().addScaledVector(dir, h), hexOf(LATE[i]), (1 - smooth((q - 0.985) / 0.045)) * smooth(s / 0.15), 1.15); }
  W.draw(stage, {dof: 0.08}); halo(stage); V.volEnd(stage, 0.3, 0.2); scrim(stage);
  tag(stage, W.BOLT[Math.round(W.BOLT.length * 0.35)], '길이 몇 킬로미터', win(t, p.bLine, p.b7 + 0.3), {dx: -250, dy: 20, size: 32}); const iN = DIST.indexOf(D0), iF = DIST.indexOf(D1);
  tag(stage, SRC[iN], '가까운 곳', win(t, p.emit + 0.3, p.b8 - 0.1), {dx: 150, dy: -30, size: 30, color: '#6FB6FF'}); tag(stage, SRC[iF], '먼 곳', win(t, p.emit + 0.3, p.thunderEnd + 1), {dx: 190, dy: 70, size: 30, color: PAL.warm});
  const recA = memo('thA', () => recOf(T1, u => { let a = 0, q = 0; DIST.forEach((d, i) => { const g = Math.exp(-(((u * c1 - d) / sg) ** 2)) / d; a += g; q += g * LATE[i]; }); return [a, a > 1e-5 ? q / a : 0]; }).map((r, _, A) => [Math.pow(r[0] / Math.max(...A.map(x => x[0])), 0.75), r[1]]));
  const pk = ORDER.map(i => [DIST[i], LATE[i]]).sort((a, b) => a[0] - b[0]), recB = memo('thB', () => recOf(T2, u => { let b = [0, 0]; for (const [d, q] of pk) { const g = Math.exp(-(((u * c2 - d) / 0.045) ** 2)) * Math.pow(D0 / d, 0.8); if (g > b[0]) b = [g, q]; } return b; }));
  const a1 = up(t, p.emit - 0.6, 0.4) * (1 - up(t, e2 - 0.5, 0.25)), a2 = up(t, e2 - 0.25, 0.3); gauge(stage, a1, recA, T1, t - p.emit); const join = ez(t, p.b9 - 0.4, p.b9 + 0.3);
  gauge(stage, a2 * (1 - join), recB, T2, t - e2); gauge(stage, a2 * join, recA, T1, T1 * 2, {post: (c, g) => { const a = up(t, p.bTail, 0.4); if (a < 0.02) return; const x0 = g.x((D0 + 0.55) / c1), x1 = g.x(D1 / c1 + 0.25), y = GA.y0 - GA.h - 6; withAlpha(c, a, () => { line(c, [[x0, y + 12], [x0, y], [x1, y], [x1, y + 12]], PAL.warm, 4); rect(c, (x0 + x1) / 2 - 134, y - 42, 268, 42, 10, '#141416'); stage.text('늦게 도착한 꼬리', (x0 + x1) / 2, y - 20, {size: 29, weight: 700, color: PAL.warmHi, align: 'center'}); }); }});
  K.headList(stage, t, [[p.b0, '번개와 천둥', '번개는 아주 긴 줄'], [p.b7 - 0.1, '번개와 천둥', '가까운 소리 먼저, 먼 소리 나중'], [p.b9 - 0.1, '천둥이 긴 까닭', '꼬리 = 먼 곳의 소리']]);
}

// ---- line: 줄을 곧게, 끝없이 → 어느 높이에서 잘라도 같다 --------------------------------------------------------------------------------
const LO = v3(0.42, 2.25, -0.4), RUN = 2.9;   // 줄의 가운데(들판 좌표), 되풀이 간격(초)
const NY = Array.from({length: 125}, (_, i) => (i - 62) * 0.115);
/** 줄 둘레의 물결(둥근 기둥). 줄 위의 점마다 껍질 하나 */
function lineWave(O, R, k, sg = 0.10, span = 7.2) { if (R < 0.03 || k < 0.0005) return; const tb = V.shell(R, 0, sg, 1, 1.25); for (const y of NY) if (Math.abs(y) <= span) V.volAdd(v3(O.x, O.y + y, O.z), tb, k * 0.042); }
/** 2차원의 답으로 칠한 원판 */
const ZM = 3.4; function disk2(O, R, tau, a, {sig = 0.10, k = 0.85, sq = 0, y = 0.02, lim = 1} = {}) { if (tau <= 0 || a < 0.02) return; const key = `${tau.toFixed(4)}|${R}`, arr = memo('d2' + key, () => Array.from({length: 221}, (_, i) => { const r = R * i / 220, v = V.p2(r, tau, sig); return [V.show(v / 0.62), Math.sqrt(Math.max(0, tau * tau - r * r)) / ZM]; })); W.disc(O.clone().add(v3(0, y, 0)), R, (q, r) => { const [v, h] = arr[Math.min(220, Math.round(q * 220))], e = v * k * (1 - smooth((q - 0.9) / 0.1)) * lim; return e < 0.004 ? [0, 0, 0] : V.hue(h).map(c => c * e); }, {a, sq, bias: -0.2}); }
const phase = (t, t0, run = RUN) => { const n = Math.floor((t - t0) / run); return t < t0 ? [-1, 0] : [t - t0 - n * run, n]; };
function lineS(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.cStr - 0.5, p.cStr + 0.9), ext = ez(t, p.cInf - 0.2, p.cInf + 1.3), cut = p.cCut.map(q => ez(t, q - 0.15, q + 0.5)), one = ez(t, p.cOne - 0.2, p.cOne + 0.9), top = ez(t, p.cOne, p.lineEnd + 0.1), fade = 1 - ez(t, p.cStr - 0.2, p.cStr + 0.8);
  const V0 = {yaw: -10 + 8 * x, pitch: lerp(lerp(13, 15, x), 52, top), dist: lerp(lerp(26.5, 17, x), 14.4, top), at: [540, lerp(lerp(700, 800, x), 770, top)], fov: 30, target: LO}; W.view(V0);
  if (fade > 0.01) { W.reset(); W.diorama({win: 0.5}); W.draw(stage, {alpha: fade, dof: 0.08}); } W.reset();
  const L = lerp(2.2, 15, ext), P2 = W.BOLT.map((b, i) => { const u = i / (W.BOLT.length - 1), s = v3(LO.x, LO.y + lerp(L, -L, u), LO.z); return b.clone().lerp(s, x); });
  const la = 1 - 0.75 * ez(t, p.cDot - 0.2, p.cDot + 0.7); if (x < 0.999) { W.glowraw(P2, 10, '#8FB9E8', 0.3); W.glowraw(P2, 4, '#DCEBFF', 1); } else W.wire(v3(LO.x, LO.y + L, LO.z), v3(LO.x, LO.y - L, LO.z), la);
  const [s] = phase(t, p.c10e - 0.5), c = 0.95, R = c * s; V.volBegin(); if (s > 0) lineWave(LO, R, 0.95 * Math.exp(-s * 0.5) * (1 - 0.8 * Math.max(...cut)) * (1 - one) * ebb(s, RUN)); V.volEnd(stage, 1);
  const ys = [1.42, 0, -1.42]; [1, 0, 2].forEach((j, k) => { const a = (j === 1 ? cut[1] : j === 0 ? cut[0] : cut[2]) * (j === 1 ? 1 : 1 - one), O = LO.clone().add(v3(lerp(3.2, 0, a), ys[j], 0)); if (a < 0.02) return; W.pane(O, 1.55, a); disk2(LO.clone().add(v3(0, ys[j], 0)), 1.55, R, a * smooth((a - 0.7) / 0.3) * (t > p.lineEnd - 0.4 ? 1 : ebb(s, RUN)), {lim: Math.exp(-s * 0.12)}); });
  W.draw(stage, {dof: 0.05}); scrim(stage);
  tag(stage, v3(LO.x, LO.y + 1.0, LO.z), '위아래로 끝없는 줄', win(t, p.cInf + 0.5, p.c11 + 0.6), {dx: 220, dy: -40, size: 32}); if (one < 0.5) ys.forEach((y, j) => tag(stage, LO.clone().add(v3(-1.5, y, 1.5)), '같은 모습', win(t, p.cSame - 0.1 + 0.15 * j, p.cOne + 0.1, 0.3), {dy: 30, dx: 20, size: 27, lead: false}));
  tag(stage, LO, '점 하나', up(t, p.cDot, 0.4), {dx: -190, dy: -150, size: 34});
  K.headList(stage, t, [[p.c0, '번개를 곧게 펴면', '끝없이 긴 줄'], [p.c11 - 0.1, '가로로 자르면', '어느 높이나 똑같다'], [p.c12 - 0.1, '한 장만 떼어 내면', '점 하나가 울리는 2차원']]);
}

// ---- flat: 2차원의 꼬리 = 줄의 먼 곳에서 온 소리 ------------------------------------------------------------------------------------------
const PR = 1.28, PB = v3(LO.x + PR * Math.cos(0.5), LO.y + 0.05, LO.z + PR * Math.sin(0.5)), BY = [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.2, -2.2, 2.75, -2.75, 3.3, -3.3, 3.85, -3.85, 4.4, -4.4, 4.95, -4.95];
function probe(a = 1, p = PB) { W.ball(p, 0.085, '#F1EDE6', {a, rough: 0.35}); }
function beadsTo(target, O, dir, s, c, a, {zm = ZM, list = BY, w = 1} = {}) { for (const y of list) { const A = O.clone().addScaledVector(dir, y), d = A.distanceTo(target), q = c * s / d; if (q <= 0 || q > 1.03) continue; const D = target.clone().sub(A); W.bead(A.clone().addScaledVector(D, clamp(q - 0.5 / d)), A.clone().addScaledVector(D, clamp(q)), hexOf(Math.abs(y) / zm), a * (1 - smooth((q - 0.985) / 0.045)) * smooth(s / 0.15), w); } }
function flat(stage, t, p0, ctx) {
  const p = P(ctx), lo = ez(t, p.dLine - 0.3, p.d14 + 0.3), hi = ez(t, p.dDown - 0.9, p.dDown + 1.1), tilt = lo * (1 - hi);
  W.view({yaw: -2 - 14 * tilt + 2 * (t - p.d0) * 0.3, pitch: lerp(52, 17, tilt), dist: lerp(14.4, 15.5, tilt), at: [540, lerp(770, 760, tilt)], fov: 30, target: LO}); W.reset();
  const e1 = p.dDot - 0.1, e2 = p.d14 + 0.05, e3 = p.dDown - 0.2, c = 0.95, e = t < e2 - 0.3 ? e1 : t < e3 - 0.2 ? e2 : e3, s = t - e, T = 6.4; W.pane(LO, 1.75, 1); disk2(LO, 1.75, c * s, e === e1 ? ebb(s, e2 - 0.3 - e1) : e === e2 ? ebb(s, e3 - 0.2 - e2) : 1, {k: 0.95});
  const la = 0.25 + 0.75 * tilt; W.wire(LO.clone().add(v3(0, 15, 0)), LO.clone().add(v3(0, -15, 0)), la * (0.15 + 0.85 * tilt)); W.dot(LO.clone().add(v3(0, 0.04, 0)), 0.22 + 0.1 * strike(s), '#CFE3FA', 0.9); W.ball(LO.clone().add(v3(0, 0.02, 0)), 0.06, '#F4F8FF', {em: '#9FC8F5', emi: 0.8}); probe();
  if (e === e2) beadsTo(PB, LO, v3(0, 1, 0), s, c, tilt); W.draw(stage, {dof: 0.05}); scrim(stage);
  tag(stage, LO, '2차원의 점', win(t, p.d0 + 0.1, p.dLine + 0.3), {dx: -200, dy: -150, size: 32}); tag(stage, PB, '듣는 자리', win(t, p.d13 + 0.5, p.d15), {dx: 150, dy: 92, size: 30}); tag(stage, LO.clone().add(v3(0, 1.1, 0)), '끝없이 긴 줄', win(t, p.dLine + 0.5, p.dFar + 0.3), {dx: 210, dy: -30, size: 32});
  tag(stage, LO.clone().add(v3(0, 1.25, 0)), '줄의 먼 곳', win(t, p.dFar + 0.2, p.d15 - 0.2), {dx: 210, dy: -10, size: 32, color: PAL.warm}); tag(stage, LO.clone().add(v3(0, 1.1, 0)), '3차원에서 답을 찾고', win(t, p.d15 + 0.2, p.dDown + 0.2), {dx: 180, dy: -30, size: 32}); tag(stage, LO, '2차원으로 내려온다', up(t, p.dDown + 0.5, 0.4), {dx: -120, dy: -170, size: 32});
  const rec = memo('flat', () => { const v = V.trace(2, PR, T * c, {M, s: 0.10}); return Array.from(v, (q, i) => { const tt = T * c * (i + 0.5) / M; return [V.show(q), Math.sqrt(Math.max(0, tt * tt - PR * PR)) / ZM]; }); }); gauge(stage, up(t, p.d13 + 0.3, 0.5), rec, T, s, {label: '듣는 자리에 온 소리'});
  K.headList(stage, t, [[p.d0, '납작한 2차원 세계', '점 하나 = 줄을 자른 자리'], [p.d14 - 0.1, '납작한 2차원 세계', '먼 곳의 소리가 끝없이 온다'], [p.d15 - 0.1, '한 차원 위에서 내려오기', '아다마르의 하강법']]);
}

// ---- four: 5차원의 줄을 자르면 4차원의 점 -------------------------------------------------------------------------------------------------
const AX = v3(0.80, 0.30, -0.95).normalize(), FO = v3(0, 0, 0), R4 = 1.25, PQ = v3(0.80, -0.52, 0.35);
/** 앞 물결의 높이(반지름^-1.5 로 줄어듦). 밝기를 이것에 견줘, 앞 물결이 지나간 뒤 꼬리가 약해지는 것이 그대로 보인다 */
const front4 = (n, sig, f) => memo(`fr${n}${sig}${f}`, () => { const v = V.radial(n, 0.8, {R: 1.2, N: 300, s: sig, f}); let m = 0; for (let i = 90; i < 300; i++) m = Math.max(m, Math.abs(v[i])); return m * Math.pow(0.8, 1.5); });
/** 4차원의 답으로 만든 공(세 방향만 그린 모습) */
function ball4(O, tau, k, {R = R4, sig = 0.085, f = 0, zm = 2.3, n = 4, floor = 0} = {}) { if (tau < 0.02 || k < 0.01) return null; const tb = memo(`b4${n}|${tau.toFixed(4)}|${R}|${f}|${sig}`, () => { const N = 260, v = V.radial(n, tau, {R, N, s: sig, f}); const ref = front4(n, sig, f) * Math.pow(Math.max(tau, 0.16), -1.5); return V.table(r => { const i = Math.min(N - 1, Math.floor(r / R * N)), a = Math.abs(v[i]) / ref; return [V.show(a) * (1 - smooth((r / R - 0.88) / 0.12)), Math.sqrt(Math.max(0, tau * tau - r * r)) / zm]; }, R, 220, {zmax: 0.20}); }); V.volAdd(O, tb, k); return tb; }
function four(stage, t, p0, ctx, o = {}) {
  const p = P(ctx), z = o.z ?? ez(t, p.e16e - 0.3, p.e17 + 0.5), ln = o.z !== undefined ? 1 : ez(t, p.eLine - 0.2, p.eLine + 0.9), c = 0.62, run = 2.6, [sr] = phase(t, p.e0 + 0.15, run), e2 = o.e ?? p.e17 + 0.35, late = z > 0.5 || t > e2 - 0.3, s = late ? t - e2 : sr, eb = late ? (o.L ? ebb(s, o.L) : 1) : Math.min(ebb(s, run), ebb(t - p.e0, Math.min(e2 - 0.3, (p.e16e - 0.3 + p.e17 + 0.5) / 2) - p.e0));
  W.view({yaw: lerp(-6, -20, z) + 1.1 * (t - p.e0) * (o.z !== undefined ? 0.2 : 1), pitch: lerp(13, 11, z), dist: lerp(lerp(11.5, 23, ln), 11.2, z), at: [540, lerp(770, 735, z)], fov: 30, target: FO}); W.reset(); const S = 1.27;
  const al = o.a ?? 1, N = [-3, -2, -1, 0, 1, 2, 3].map(k => [k, FO.clone().addScaledVector(AX, k * 3.3)]); V.volBegin(); for (const [k, O] of N) { const a = k === 0 ? 1 : ln * (1 - z); if (a < 0.02) continue; ball4(O, c * s, 1.1 * a * eb); } V.volEnd(stage, 1);
  for (const [k, O] of N) { const a = k === 0 ? lerp(0.85, 0.5, z) : 0.6 * ln * (1 - z); W.frame3(O, S, a * al); W.dot(O, 0.14, '#CFE3FA', 0.9 * Math.min(1, a * 2)); W.ball(O, 0.045, '#F4F8FF', {em: '#9FC8F5', emi: 0.8, a: Math.min(1, a * 2)}); }
  if (ln > 0.02) W.wire(FO.clone().addScaledVector(AX, -16 * ln), FO.clone().addScaledVector(AX, 16 * ln), 0.9 * ln, 0.9); if (z > 0.4) { probe(smooth((z - 0.4) / 0.4), PQ); beadsTo(PQ, FO, AX, s, c, z, {zm: 2.6, list: [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3]}); }
  W.draw(stage, {dof: 0.04}); scrim(stage); if (o.bare) return;
  tag(stage, FO, '4차원의 점', win(t, p.ePt - 0.2, p.eLine + 0.5), {dx: -210, dy: -200, size: 32}); tag(stage, FO.clone().addScaledVector(AX, 3.3), '5차원의 줄', win(t, p.eLine + 0.5, p.e16e - 0.45), {dx: 40, dy: -150, size: 32, top: 456}); tag(stage, PQ, '듣는 자리', win(t, p.e17 + 0.6, p.fourEnd + 1), {dx: 20, dy: 96, size: 30}); tag(stage, FO.clone().addScaledVector(AX, 1.9), '줄의 먼 곳', win(t, p.e17 + 0.9, p.fourEnd + 1), {dx: 40, dy: -120, size: 30, color: PAL.warm});
  K.notePlate(stage, '4차원은 그릴 수 없어, 세 방향만 그린 모습', 540, NOTE_Y, {alpha: win(t, p.e16 + 0.6, p.e17), size: 27}); const d = PQ.length(), T = 5.0; const rec = memo('four', () => { const v = V.trace(4, d, T * c, {M, s: 0.085}); return Array.from(v, (q, i) => { const tt = T * c * (i + 0.5) / M; return [V.show(q), Math.sqrt(Math.max(0, tt * tt - d * d)) / 2.3]; }); }); gauge(stage, up(t, p.e17 + 0.1, 0.4), rec, T, t - e2, {label: '듣는 자리에 온 소리'});
  K.headList(stage, t, [[p.e0, '4차원도 같다', '점 하나 = 5차원 줄의 단면'], [p.e17 - 0.1, '4차원의 소리', '꼬리가 남는다']]);
}

// ---- rule: 홀수는 깨끗, 짝수는 꼬리 → 3차원은 정확히 지워진다 -------------------------------------------------------------------------------
const CELLS = [[3, -1, 0], [2, 1, 0], [5, -1, 1], [4, 1, 1], [7, -1, 2], [6, 1, 2]];
function cancel() { return memo('cancel', () => { // 4차원의 줄을 따라 더할 때, 가까운 곳의 몫과 먼 곳의 몫(3차원의 점, r = 1)
  const s = 0.10, r0 = 1, T = 3.6, n = 300, A = new Float64Array(n), B = new Float64Array(n), h = 0.008, dw = 0.03; for (let i = 0; i < n; i++) { const t = T * (i + 0.5) / n; for (let w = dw / 2; w < 4.2; w += dw) { const r = Math.hypot(r0, w); if (r > t + 0.45) break; const v = -(V.p2(r + h, t, s) - V.p2(r - h, t, s)) / (2 * h) / r * dw; if (t - r > 0.28) A[i] += v; else B[i] += v; } } let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(A[i] + B[i])); return {A: A.map(v => v / m), B: B.map(v => v / m), T, n}; }); }
function rule(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.f20 - 0.5, p.f20 + 0.3), run = 3.0, [s] = phase(t, p.f0 + 0.05, run), od = up(t, p.fOdd - 0.1, 0.4), ev = up(t, p.fEven - 0.1, 0.4), nm = ez(t, p.f19 - 0.1, p.f19 + 0.5);
  W.view({yaw: 0, pitch: 0, dist: 16, at: [540, 800], fov: 30}); W.reset(); const q = W.quat(33, 0, 0), R = 0.86, pos = ([, cx, r]) => v3(cx * 1.03 - 0.10, 1.03 - 1.08 * r, 0), tau = 0.10 + 0.36 * s;
  for (const C of CELLS) { const n = C[0], odd = n % 2 === 1, a = n === 3 ? 1 : 1 - x, O = pos(C).lerp(v3(-0.1, 1.03, 0), n === 3 ? x : 0), RR = R * (n === 3 ? lerp(1, 1.25, x) : 1), lit = odd ? 1 : 1 - 0.55 * nm; if (a < 0.02) continue; const arr = memo(`r${n}|${tau.toFixed(4)}`, () => { const N = 300, v = V.radial(n, tau, {R: 1, N, s: 0.045}); let mx = 1e-9; for (let i = 8; i < N; i++) mx = Math.max(mx, Math.abs(v[i])); return Array.from({length: 221}, (_, i) => { const r = i / 220, k = Math.min(N - 1, Math.floor((n % 2 || n < 4 ? r : Math.pow(r ** 4 + 0.15 ** 4, 0.25)) * N)); return [Math.pow(Math.min(1, Math.abs(v[k]) / mx), n >= 6 ? 0.42 : 0.5), n % 2 ? 0 : Math.sqrt(Math.max(0, tau * tau - r * r)) / 0.9]; }); });
    const rim = []; for (let i = 0; i <= 72; i++) { const g = i / 72 * 6.2832; rim.push(v3(Math.cos(g) * RR, 0, Math.sin(g) * RR).applyQuaternion(q).add(O)); } W.polyline(rim, 2.6, '#9FB6C8', 0.55 * a * lit); for (const k of [0.5]) W.polyline(rim.map(v => v.clone().sub(O).multiplyScalar(k).add(O)), 1.5, '#7F97AA', 0.2 * a * lit);
    W.disc(O, RR, k => { const [v, h] = arr[Math.round(k * 220)], e = v * 1.0 * (1 - smooth((k - 0.9) / 0.1)) * lit * ebb(s, run); return e < 0.004 ? [0, 0, 0] : V.hue(h).map(c => c * e); }, {a, q}); W.ball(O, 0.035, '#F4F8FF', {em: '#9FC8F5', emi: 0.8, a}); }
  if (x > 0.02) { const O = v3(-0.1, 1.03, 0), D = v3(0.94, 0.34, 0).normalize(); W.wire(O.clone().addScaledVector(D, -5 * x), O.clone().addScaledVector(D, 5 * x), 0.8 * x, 0.8); }
  W.draw(stage, {dof: 0}); scrim(stage);
  for (const C of CELLS) { const n = C[0], odd = n % 2 === 1, O = pos(C), [X, Y] = W.project(O.clone().add(v3(0, -0.545, 0))), a = clamp(1 - 2.2 * x) * up(t, p.f0 + 0.15 + 0.1 * C[2], 0.4) * (odd ? 1 : 1 - 0.5 * nm), on = odd ? od : ev; K.tagBox(stage, `${n}차원`, X, Y, {alpha: a, size: 27, color: on > 0.5 ? (odd ? '#6FB6FF' : PAL.warm) : PAL.border}); }
  const hY = 446; K.uText(stage, '홀수: 깨끗', W.project(pos(CELLS[0]))[0], hY, {size: 34, weight: 700, color: '#9CCBFF', align: 'center', alpha: od * clamp(1 - 2.2 * x), ...K.so}); K.uText(stage, '짝수: 꼬리', W.project(pos(CELLS[1]))[0], hY, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: ev * clamp(1 - 2.2 * x), ...K.so});
  if (x > 0.02) { const {A, B, n} = cancel(), c = stage.ctx, X0 = 110, X1 = 926, Y = 985, H = 150, k = ez(t, p.fZero - 0.3, p.fZero + 0.8), sh = ez(t, p.f20 + 0.3, p.fLate + 0.4); withAlpha(c, x, () => { K.unlitRect(stage, X0 - 30, 760, X1 - X0 + 60, 440); rect(c, X0 - 30, 770, X1 - X0 + 60, 428, 18, rgba('#101012', 0.82), rgba('#4A4B50', 0.7), 2); const m = n * sh, px = i => X0 + (X1 - X0) * i / n, f = v => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 0.45) * H, tl = i => Math.abs(A[i] + B[i]) < 0.003 && i / n > 0.25 ? 1 - k : 1;   // 꼬리(첫 물결 뒤)만 서로 만나 줄어든다
      area(c, m, i => px(i + 0.5), i => Y - f(B[i]) * tl(i), Y, i => B[i] > 0 && i / n > 0.345 ? PAL.warm : V.css(0, 1)); area(c, m, i => px(i + 0.5), i => Y - f(A[i]) * tl(i), Y, () => V.css(0, 1)); c.globalAlpha = x; line(c, [[X0, Y], [X1, Y]], '#6C6A66', 3);
      if (k > 0.01) { const L = []; for (let i = 0; i < n * k; i++) L.push([px(i), Y - f(Math.abs(A[i] + B[i]) < 0.0004 ? 0 : A[i] + B[i])]); if (L.length > 1) line(c, L, '#FFFFFF', 6); }
      const la = smooth((sh - 0.55) / 0.25) * (1 - smooth(k / 0.5)), tx = lerp(X0, X1, 0.70); stage.text('먼 곳에서 늦게 온 소리', tx, Y - 92, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', alpha: la}); stage.text('가까운 곳의 꼬리(반대 방향)', tx, Y + 96, {size: 32, weight: 700, color: '#9CCBFF', align: 'center', alpha: la}); stage.text('처음 온 소리', lerp(X0, X1, 0.277), Y - H - 26, {size: 28, weight: 700, color: '#9CCBFF', align: 'center', alpha: smooth((sh - 0.4) / 0.2)}); stage.text('더하면 0', tx, Y - 40, {size: 40, weight: 700, color: '#FFFFFF', align: 'center', alpha: up(t, p.fZero + 0.4, 0.4), shadow: 'rgba(0,0,0,0.95)', shadowBlur: 14}); }); tag(stage, v3(-0.1, 1.03, 0), '3차원의 점', smooth((x - 0.65) / 0.35), {dx: -250, dy: -96, size: 30}); tag(stage, v3(1.25, 1.03 + 1.35 * 0.3617, 0), '4차원의 줄', smooth((x - 0.65) / 0.35), {dx: 30, dy: 120, size: 30}); }
  K.headList(stage, t, [[p.f0, '계산해 보면', '홀수는 깨끗, 짝수는 꼬리'], [p.f19 - 0.1, '꼬리 없이 지나가는 성질', '강한 하위헌스 원리'], [p.f20 - 0.1, '3차원을 4차원의 줄로 보면', '늦은 소리가 지워진다']]);
}

// ---- limit: 꼬리는 금세 약해지고, 빠른 떨림에는 거의 없다 -----------------------------------------------------------------------------------
function limit(stage, t, p0, ctx) {
  const p = P(ctx), two = ez(t, p.gFast - 0.9, p.gFast), c = 0.50, e1 = p.g0 + 0.1, s = t - e1, e2 = p.gFast - 0.3, s2 = two > 0 ? t - e2 : s, sA = t > e2 - 0.1 ? s2 : s;
  W.view({yaw: 0, pitch: 6, dist: 13.5, at: [540, 745], fov: 30}); W.reset(); const Oa = v3(lerp(-0.05, -0.98, two), 0, 0), Ob = v3(0.86, 0, 0), sc = lerp(1, 0.72, two), g = lerp(1, 0.9, two); V.volBegin(); const R = 1.35;
  ball4(Oa, c * sA * 1, 1.15 * g * (t < e2 - 0.1 ? ebb(t - e1, e2 - 0.1 - e1) : 1), {R: lerp(1.35, 0.95, two), sig: 0.085}); if (two > 0.3) ball4(Ob, c * s2, 0.95 * two, {R: 0.95, sig: 0.17, f: 9}); V.volEnd(stage, 1);
  for (const [O, a] of [[Oa, 1], [Ob, two]]) { W.dot(O, 0.14, '#CFE3FA', 0.9 * a); W.ball(O, 0.045, '#F4F8FF', {em: '#9FC8F5', emi: 0.8, a}); } W.draw(stage, {dof: 0}); scrim(stage);
  const r = 0.55, T = 4.2, mk = (k, o, zm = 2.3) => memo(k, () => Array.from(V.trace(4, r, T * c, {M: 300, ...o}), (q, i) => { const tt = T * c * (i + 0.5) / 300; return [V.show(q), Math.sqrt(Math.max(0, tt * tt - r * r)) / zm]; })); const A = mk('lA', {s: 0.085}), B = mk('lB', {s: 0.17, f: 9}), pb = Oa.clone().add(v3(r * 0.8, -r * 0.6, 0));
  gauge(stage, up(t, p.g0 + 0.3, 0.4), A, T, sA, {x1: lerp(936, 480, two), label: two > 0.5 ? '짧은 소리' : '4차원의 짧은 소리', plain: two > 0.1}); gauge(stage, smooth((two - 0.7) / 0.3), B, T, s2, {x0: 566, x1: 936, label: '아주 빠른 떨림', plain: true});
  tag(stage, Oa.clone().add(v3(0.1, 0.1, 0)), '꼬리는 금세 약해진다', win(t, p.g22 - 0.1, p.gFast - 0.5), {dx: 0, dy: -212, size: 34, lead: false}); tag(stage, Oa, '짧은 소리', smooth((two - 0.72) / 0.28), {dy: -250, size: 32, lead: false}); tag(stage, Ob, '아주 빠르게 떨리는 파동', smooth((two - 0.72) / 0.28), {dy: -250, size: 28, lead: false, x1: 1000});
  K.headList(stage, t, [[p.g0, '4차원 세상', '온통 뭉개지지는 않는다']]);
}

// ---- close: 결론 → 고요한 들판 -----------------------------------------------------------------------------------------------------------
let LBL = null;
function close(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.z24 - 0.55, p.z24 + 0.05), calm = ez(t, p.z24e + 0.5, p.z25 + 0.6), e = p.z23 + 0.15;
  if (x < 0.99) { const n = Math.floor((t - e) / 4.6); four(stage, t, 0, ctx, {z: 1, e: e + Math.max(0, n) * 4.6, L: 4.6, bare: true}); if (x > 0) withAlpha(stage.ctx, x, () => rect(stage.ctx, 0, 0, 1080, 1920, 0, '#1C1B1F')); }
  if (x > 0.01) { const s = t - p.z24, c0 = D1 / 2.6; W.view({yaw: -14 + 1.2 * (t - p.z24) * 0.8, pitch: lerp(13, 12, calm), dist: lerp(27.5, 15.5, calm), at: [540, lerp(1120, 985, calm)], fov: 30, target: v3(lerp(0.1, -0.55, calm), 0.1, 0)}); W.reset(); W.diorama({win: lerp(0.5, 1.0, calm), lift: 5.5 * calm * calm, cloud: calm < 0.95}); colored((1 - calm) * 0.9, 1);
    if (calm < 0.5) for (const i of ORDER) { const d = DIST[i], q = (c0 * ((s + 0.4) % 3.4)) / d; if (q > 1.03 || q < 0) continue; const dir = W.MIC.clone().sub(SRC[i]); W.bead(SRC[i].clone().addScaledVector(dir, clamp(q - 0.55 / d)), SRC[i].clone().addScaledVector(dir, clamp(q)), hexOf(LATE[i]), (1 - smooth((q - 0.985) / 0.045)) * (1 - 2 * calm), 1.15); }
    LBL = [W.BOLT[3].clone(), 1 - up(t, p.z24e + 0.2, 0.4)]; const H = W.HOUSE.clone().add(v3(0.1, 0.2, 0.25)), dh = H.distanceTo(W.MIC), eh = p.z25 + 0.1, ch = dh / Math.max(0.8, p.zPass - eh), sh = t - eh; if (sh > 0) { V.volBegin(); V.volAdd(H, V.shell(ch * sh, 0, 0.065), 0.95 / (0.6 + 0.35 * ch * sh) * Math.exp(-sh * 0.10)); V.volEnd(stage, x); }
    W.draw(stage, {alpha: x, dof: 0.1}); halo(stage, x); if (sh > 0) V.volEnd(stage, 0.32, 0.25); scrim(stage, x, 1);
    const T = p.end - eh, rec = memo('close', () => recOf(T, u => [V.show(Math.exp(-(((u * ch - dh) / 0.065) ** 2))), 0])); gauge(stage, ez(t, p.z25 - 0.3, p.z25 + 0.3) * (1 - up(t, p.end - 0.9, 0.6)), rec, T, sh); }
  if (x > 0.01 && LBL) tag(stage, LBL[0], '먼 곳', x * LBL[1], {dx: 190, dy: 60, size: 30, color: PAL.warm}); const ac = up(t, p.z24 - 0.1, 0.5); K.headList(stage, t, [[p.z0, '4차원의 점 하나는', '끝없이 긴 줄의 단면처럼']], 1 - x); K.closing(stage, ac, up(t, p.z25e - 1.0, 0.5));
}
// 장면이 바뀌는 자리: 바탕으로 짧게 가라앉았다 떠오른다(천둥 → 줄 → 2차원은 같은 자리에서 이어져 그대로 둔다)
const SOFT = {clean: [1, 1], thunder: [1, 0], flat: [0, 1], four: [1, 1], rule: [1, 1], limit: [1, 1], close: [1, 0], hook: [0, 1]}; let BG = null;
function dip(stage, t, ctx, k) { const sc = ctx.tl.scenes.find(q => q.id === k), [i, o] = SOFT[k] || [0, 0], a = Math.max(i ? 1 - smooth((t - sc.start) / 0.28) : 0, o ? smooth((t - sc.end + 0.22) / 0.22) : 0); if (a < 0.01) return; if (!BG) { const s2 = ctx.kit.createStage({theme: ctx.theme}); ctx.kit.filmBackground(s2, ctx.kit.loadLook(look)); BG = s2.canvas; } K.unlitRect(stage, 0, 0, 1080, 1920, a); withAlpha(stage.ctx, a, () => stage.ctx.drawImage(BG, 0, 0)); }
const trim = k => f => (...a) => { if (cache.size > 900) cache.clear(); f(...a); dip(a[0], a[1], a[3], k); };
export const scenes = Object.fromEntries(Object.entries({hook, clean, thunder, line: lineS, flat, four: (s, t, p, c) => four(s, t, p, c), rule, limit, close}).map(([k, f]) => [k, trim(k)(f)]));
