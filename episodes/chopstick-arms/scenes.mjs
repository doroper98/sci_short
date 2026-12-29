// 126 메카질라 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다. 무대는 모두 three.js 3D(world3d.mjs), 2D 는 글·계기·힘 화살표·자막뿐.
// 사슬: 로켓이 공기와 엔진으로 느려진다 → 엔진을 줄여 미는 힘 ≈ 무게 → 거의 제자리 → 두 팔이 닫힌다 → 돌기가 받침대에 닿는다 → 엔진이 꺼진다 → 무게가 탑으로 옮겨 간다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, circle, withAlpha, rgba, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.V, D = Math.PI / 180, OPEN = W.P.phiOpen, RAIL = W.P.yRail, FULL = [0, 0, 1080, 1920];
export const theme = 'film';
export const look = {background: {cx: 0.55, cy: 0.42}};
export const events = [];
const P = ctx => plan(ctx.tl), up = (t, a, d = 0.5) => smooth((t - a) / d), win = (t, a, b, d = 0.35) => up(t, a, d) * (1 - up(t, b - d, d)), ez = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a))), out = (t, a, b, k = 2) => 1 - (1 - clamp((t - a) / (b - a))) ** k;
const FORCE = '#FF7A22', WEIGHT = '#5BA8F0';

/** 자막과 머리글 자리를 눌러 글이 읽히게(투명해지는 띠) */
function scrim(stage, top = 1, bot = 1) { const c = stage.ctx, band = (y0, y1, y2, y3, a) => { if (a < 0.01) return; const g = c.createLinearGradient(0, y0, 0, y3), L = y3 - y0; for (const [y, k] of [...Array(9).keys()].flatMap(i => { const q = i / 8, k = 0.74 * q * q * (3 - 2 * q); return [[lerp(y0, y1, q), k], [lerp(y3, y2, q), k]]; }).sort((m, n) => m[0] - n[0])) g.addColorStop((y - y0) / L, `rgba(14,14,16,${k * a})`); c.fillStyle = g; c.fillRect(0, y0, 1080, L); }; band(130, 292, 384, 540, top * 0.9); band(1130, 1300, 1400, 1580, bot * 0.92); }
const tag = (stage, v, s, a, o = {}) => { const [x, y] = W.project(v); K.tagBox(stage, s, x + (o.dx || 0), y + (o.dy || 0), {alpha: a, size: o.size || 32, color: o.color || PAL.border, ink: o.ink}); };
/** 이름표 + 가는 지시선 */
const lead = (stage, v, s, a, dx, dy, o = {}) => { if (a <= 0.01) return; const c = stage.ctx, [x, y] = W.project(v); withAlpha(c, a, () => { line(c, [[x, y], [x + dx, y + dy]], 'rgba(10,10,12,0.8)', 7); line(c, [[x, y], [x + dx, y + dy]], o.color || '#D9D3C8', 3); circle(c, x, y, 7, o.color || '#D9D3C8'); }); K.tagBox(stage, s, x + dx, y + dy, {alpha: a, size: o.size || 32, color: o.color || PAL.border, ink: o.ink}); };
/** 힘 화살표: (x, y) 에서 len px(위가 +). 어두운 테 + 색 */
function force(stage, x, y, len, col, a = 1, w = 22) { if (a <= 0.01 || Math.abs(len) < 8) return; const c = stage.ctx, b = [x, y - len], h = Math.min(54, Math.abs(len) * 0.62), lw = Math.min(w, Math.abs(len) * 0.32); K.unlitRect(stage, x - 40, Math.min(y, y - len) - 6, 80, Math.abs(len) + 12, 1); withAlpha(c, a, () => { arrow(c, [x, y], [x, y - len - Math.sign(len) * 5], 'rgba(8,8,10,0.85)', lw + 9, {head: h + 13, spread: 0.52}); arrow(c, [x, y], b, col, lw, {head: h, spread: 0.52}); }); }
/** 계기판: 켜진 엔진 수와 점화 뒤 시간 */
function panel(stage, eng, sec, a, x = 250, y = 1118) { if (a <= 0.01) return; const c = stage.ctx, w = 330, h = 116; withAlpha(c, a, () => { K.unlitRect(stage, x - w / 2, y - h / 2, w, h, 1); rect(c, x - w / 2, y - h / 2, w, h, 14, rgba('#141416', 0.88), rgba(PAL.border, 0.95), 2); stage.text('켜진 엔진', x - w / 2 + 24, y - 25, {size: 28, weight: 500, color: PAL.muted}); for (let i = 0; i < 3; i++) { const on = clamp(eng[i]); circle(c, x + 52 + i * 42, y - 25, 14, '#2A2A2D', '#66635E', 2); if (on > 0.02) circle(c, x + 52 + i * 42, y - 25, 14, rgba(FORCE, on)); } stage.text('점화 뒤', x - w / 2 + 24, y + 28, {size: 28, weight: 500, color: PAL.muted}); stage.text('약 ' + sec + '초', x + w / 2 - 24, y + 28, {role: 'display', weight: 700, size: 36, color: PAL.ink, align: 'right'}); }); }

/** 이름 카드: 작은 갈래말 위, 큰 이름, (있으면) 원어 */
function nameCard(stage, x, y, kind, name, a, col, sub) { if (a <= 0.01) return; const c = stage.ctx, w = 400, h = sub ? 190 : 146, y0 = y - 73; withAlpha(c, a, () => { K.unlitRect(stage, x - w / 2, y0, w, h, 1); rect(c, x - w / 2, y0, w, h, 14, rgba('#141416', 0.88), rgba(col, 0.95), 2.5); stage.text(kind, x, y0 + 38, {size: 30, weight: 500, color: PAL.muted, align: 'center'}); stage.text(name, x, y0 + 94, {role: 'display', weight: 700, size: 60, color: PAL.ink, align: 'center'}); if (sub) stage.text(sub, x, y0 + 155, {size: 32, weight: 500, color: PAL.muted, align: 'center'}); }); }
// ---- hook(결과 먼저): 내려와 멈추고, 팔이 닫히고, 불꽃이 꺼진다(약 2초) → 컷 → 물음: 높은 곳에서 떨어지는 로켓 ------------------------------------------------
function hook(stage, t, p0, ctx) {
  const p = P(ctx), a = t < p.cut, q = ez(t, ...p.morph); W.show({});
  if (a) { // 첫 컷: 한 번 내려와 받아 안기고 그대로 머문다(다시 올라가지 않는다)
    const off = 1 - up(t, 1.68, 0.35); W.pose({h: 21.5 * (1 - clamp(t / 1.62)) ** 1.8, phi: OPEN * (1 - ez(t, 0.75, 1.62)), dip: t > 1.62 ? 0.35 * Math.exp(-(t - 1.62) * 2.5) * Math.sin((t - 1.62) * 6) : 0, eng: [off, clamp(1 - up(t, 0.8, 0.3)), 0], t});
    W.view({yaw: 40 - 5.2 * Math.min(t, 2.6) - 1.4 * Math.max(0, t - 2.6), pitch: -6, target: V(-6, 88, 0), at: [540, 990], dist: lerp(392, 338, ez(t, 0, 2.1)), fov: 30});
  } else { // 둘째 컷(물음): 다른 자리에서 본, 아직 높은 곳에서 떨어지는 로켓. 두 팔은 벌어져 있다
    const u = clamp((t - p.cut) / (p.hookEnd - p.cut)); W.pose({h: lerp(33, 20, out(u, 0, 1, 1.35)), phi: OPEN, eng: [1, 1, 0], t}); W.view({yaw: 50 - 6 * u, pitch: -18, target: V(-3, 92, 0), at: [540, 1160], dist: 304, fov: 30});
  }
  W.draw(stage); scrim(stage, q, 0.8); K.posterTitle(stage, q, 1);
}
// ---- tower: 탑 전체 → 다리 없는 바닥 → 이름(두 로켓을 쌓는 탑) → 젓가락처럼 벌어지고 오므라드는 팔 ----------------------------------------------------------------------
function tower(stage, t, p0, ctx) {
  const p = P(ctx);
  if (t < p.t4) { const q = ez(t, p.t0, p.t4 + 0.6); W.show({}); W.pose({}); W.view({yaw: lerp(52, 30, q), pitch: lerp(9, 3, q), target: V(-9, 84, 0), at: [540, lerp(735, 760, q)], dist: lerp(500, 330, q), fov: 30}); W.draw(stage); scrim(stage);
    const a = up(t, p.t0 + 2.4, 0.5), c = stage.ctx, y0 = RAIL - W.P.pinY, A = W.project(V(10.5, y0, 0)), B = W.project(V(10.5, y0 + 52, 0)); if (a > 0.01) { withAlpha(c, a, () => { for (const [col, w] of [['rgba(8,8,10,0.85)', 9], ['#EDE7DB', 4]]) { line(c, [A, [lerp(A[0], B[0], up(t, p.t0 + 2.4, 0.9)), lerp(A[1], B[1], up(t, p.t0 + 2.4, 0.9))]], col, w); for (const q of [A, B]) line(c, [[q[0] - 16, q[1]], [q[0] + 16, q[1]]], col, w); } }); K.tagBox(stage, '52 m', (A[0] + B[0]) / 2 + 78, (A[1] + B[1]) / 2, {alpha: a, size: 38}); } }
  else if (t < p.tN) { const q = ez(t, p.t4, p.tN + 0.4); W.show({}); W.pose({}); W.view({yaw: lerp(52, 38, q), pitch: -22, target: V(0, 62, 0), at: [540, 850], dist: lerp(112, 98, q), fov: 30}); W.draw(stage); scrim(stage); lead(stage, V(4.2, RAIL - W.P.pinY + 0.2, 1.4), '착륙 다리 없음', up(t, p.tLeg, 0.4), 190, 150, {size: 36}); }
  else if (t < p.t5) { // 이름: 탑이 위쪽 로켓을 들어 아래쪽 로켓 위에 쌓는다
    const top = W.BOOST.base + W.BOOST.H + W.P.pinY, q = ez(t, p.tN, p.t5 + 0.3), k = ez(t, p.tDoc - 0.2, p.tStack + 0.35); W.show({booster: true}); W.pose({rail: top + 9.5 * (1 - k)}); W.view({yaw: lerp(40, 30, q), pitch: 5, target: V(-6, 76, 0), at: [430, 845], dist: lerp(632, 604, q), fov: 30}); W.draw(stage); scrim(stage);
    const T = V(W.P.towerX, 0, 0), a1 = up(t, p.tNick - 0.05, 0.35), a2 = up(t, p.tDoc + 0.1, 0.35); nameCard(stage, 800, 560, '별명', '메카질라', a1, PAL.warm); nameCard(stage, 800, 745, '미국 연방항공청 서류', '통합 타워', a2, PAL.border, 'Integration Tower'); }
  else { const s = t - p.t5, phi = OPEN * (0.5 - 0.5 * Math.cos(clamp(s / 3.4) * 2 * Math.PI)); W.show({}); W.pose({ship: false, phi}); W.view({yaw: 84 - s * 2.4, pitch: 44, target: V(-3, RAIL, 0), at: [540, 790], dist: 150, fov: 30}); W.draw(stage); scrim(stage); }
  K.headList(stage, t, [[p.t0, '2026년 11월 첫 성공', '탑이 받아 낸 로켓'], [p.t4, '무거운 다리를 없앤 대신', '내려앉는 일은 탑이 맡는다'], [p.tN, '별명과 서류 속 이름', '이 탑을 부르는 이름'], [p.t5, '두 개의 긴 팔', '별명은 젓가락']]);
}
// ---- force: 만약 떨어지는 로켓을 팔 힘으로 세운다면 ↔ 먼저 멈춘 로켓을 받는다면 -----------------------------------------------------------------
function forceScene(stage, t, p0, ctx) {
  const p = P(ctx), one = 66; let h, phi, dip = 0, e = [0, 0, 0], sup = 0; const hit = p.fHit + 0.35, stop = p.f8 - 0.75;   // 1 m 를 멈춰 서는 동안은 느린 그림: 그동안 내내 약 6배를 받는다
  if (t < p.f7) { const g = p.fGrab + 0.5; h = 42 - 42 * clamp((t - p.f0) / (g - p.f0)) ** 1.7; phi = OPEN * (1 - ez(t, g - 0.45, g)); }
  else if (t < p.f8) { const u = clamp((t - p.f7 - 0.5) / (hit - p.f7 - 0.5)); h = t < hit ? 34 * (1 - u) : 0; phi = OPEN * (1 - ez(t, hit - 1.1, hit - 0.1)); const s = clamp((t - hit) / (stop - hit)); dip = 1.0 * (2 * s - s * s); sup = t < hit ? 0 : lerp(6.1, 1, up(t, stop, 0.5)) * up(t, hit, 0.25); }
  else { const g = p.fTake + 0.7; h = lerp(26, 1.6, out(t, p.f8, p.fStop + 0.3, 2.2)) * (1 - ez(t, p.fTake - 0.2, g)); phi = OPEN * (1 - ez(t, p.fStop + 0.2, p.fTake - 0.1)); e = [1 - up(t, g + 0.05, 0.4), 0, 0]; sup = up(t, g, 0.4); }
  W.show({site: false}); W.pose({h, phi, dip, eng: e, t}); W.view({yaw: 26, pitch: 2, target: V(-3, 84, 0), at: [470, 780], dist: 262, fov: 30}); W.draw(stage); scrim(stage);
  const [x] = W.project(V(0, 0, 0)), [, y] = W.project(V(0, RAIL - dip + h - 14, 0)), X = x + 235, a7 = t > p.f7 + 0.3 ? 1 : 0;
  if (a7) { const Y = 900; force(stage, X, Y, -one, WEIGHT, up(t, p.f7 + 0.3, 0.4)); K.tagBox(stage, '무게', X, Y + one + 44, {alpha: up(t, p.f7 + 0.3, 0.4), size: 32, color: WEIGHT}); if (t < p.f8) force(stage, X, Y, one * sup, FORCE, sup > 0.02 ? 1 : 0); if (sup > 0.5) K.tagBox(stage, '팔이 받치는 힘', X, Y - one * (t < p.f8 ? sup : 1) - 40, {alpha: t < p.f8 ? 1 : 2 * sup - 1, size: 32, color: FORCE}); if (t >= p.f8) { const th = lerp(1.7, 1, ez(t, p.f8 + 0.2, p.fStop + 0.5)), b = up(t, p.f8, 0.3); force(stage, X, Y, one * th, FORCE, b); if (sup < 0.5) K.tagBox(stage, '엔진이 미는 힘', X, Y - one * th - 40, {alpha: b * (1 - 2 * sup), size: 32, color: FORCE}); } if (t < p.f8) K.bigNumber(stage, '약 6배', X + 165, Y - 170, {alpha: win(t, p.fSix, stop + 0.05, 0.25), size: 64}); }
  if (t > p.f7 && t < p.f8) K.notePlate(stage, '초속 10 m를 1 m 안에서 세운다고 가정한 계산', 540, 1178, {alpha: win(t, p.f7 + 0.4, p.f8, 0.4), size: 27});
  K.headList(stage, t, [[p.f0, '흔한 생각', '팔이 낚아챈다?'], [p.f7, '만약 팔 힘으로 세운다면', '무게의 약 6배를 버텨야 한다'], [p.f8, '실제 순서', '로켓이 먼저 멈춘다']]);
}
// ---- entry: 대기권에 들어서며 앞의 공기를 세게 누른다 → 눌린 공기가 달아올라 플라스마 → 타일을 두른 배가 막는다 ------------------------------------
function entry(stage, t, p0, ctx) {
  const p = P(ctx), s = t - p.e0, q = ez(t, p.e0, p.entryEnd), g = lerp(0.12, 1, up(t, p.e0 + 0.5, Math.max(0.8, p.ePla - p.e0)));
  W.show({tower: false, site: false, link: false, arms: false}); W.pose({h: 0.5 * Math.sin(s * 0.8), tz: (-37 + 1.2 * Math.sin(s * 0.7)) * D, fold: 0.08 + 0.05 * Math.sin(s * 1.9)});
  const c = W.body(V(0, 26, 0)); W.view({yaw: lerp(12, 30, q), pitch: -4, target: c, at: [lerp(600, 560, q), 800], dist: lerp(284, 226, q), fov: 30});
  W.M.earth.visible = true; W.M.earth.position.set(-60 - s * 2, W.S.position.y - 100, -300); W.glowPlasma(g * (0.96 + 0.04 * Math.sin(t * 21)), s); W.air(true, s, 0.85); W.draw(stage); scrim(stage);
  const pt = (y, x, z = 0) => W.body(V(W.hullR(y) + x, y, z));
  lead(stage, pt(24, 2.4), '눌린 공기', win(t, p.eAir - 0.2, p.e3 + 0.1, 0.35), 150, 150, {color: '#FF8FAE', size: 36});
  lead(stage, W.body(V(3.3, 13, 3.2)), '방열 타일', up(t, p.eTile - 0.1, 0.35), 230, 150, {size: 36});
  K.notePlate(stage, '플라스마: 전자가 떨어져 나온 뜨거운 기체', 540, 1190, {alpha: win(t, p.ePla, p.eAir - 0.1, 0.4), size: 30});
  K.headList(stage, t, [[p.e0, '대기권에 들어서면', '플라스마에 휩싸인다'], [p.e2, '빛나는 까닭', '앞에서 세게 눌린 공기'], [p.e3, '뜨거운 쪽은 배', '타일로 막아 낸다']]);
}
// ---- fall: 배로 떨어지며 공기를 민다 → 엔진 셋 → 몸을 세운다 --------------------------------------------------------------------------------
function fall(stage, t, p0, ctx) {
  const p = P(ctx);
  if (t < p.b10) { const s = t - p.b0, bob = 0.8 * Math.sin(s * 0.9); W.show({tower: false, site: false, link: false, arms: false}); W.pose({h: bob, tz: -90 * D + 0.03 * Math.sin(s * 1.1), fold: 0.12 + 0.08 * Math.sin(s * 1.7)}); const c = V(-W.P.pinY + 26, RAIL + bob, 0); W.view({yaw: lerp(34, 24, ez(t, p.b0, p.b10)), pitch: -16, target: c, at: [560, 790], dist: 205, fov: 30}); W.flow(true, c, s, lerp(0.7, 1, up(t, p.bAir, 0.5))); W.draw(stage); scrim(stage); tag(stage, V(8, RAIL - 15, 0), '밀려나는 공기', up(t, p.bAir + 0.15, 0.4), {color: '#7FA6BF', dy: 120}); }
  else { const lit = up(t, p.bLit, 0.35), r = ez(t, p.bUp - 0.35, p.bUp + 1.9), q = ez(t, p.b10, p.fallEnd + 0.5), x = lerp(54, 20, ez(t, p.b10, p.fallEnd + 0.3)); W.show({}); W.pose({h: lerp(66, 44, q), x, tz: -90 * D * (1 - r) + 0.07 * Math.sin(r * Math.PI), phi: OPEN, eng: [lit, lit, lit], fold: r, t}); W.view({yaw: 12, pitch: -4, target: V(16, 132, 0), at: [540, 800], dist: 400, fov: 30}); W.draw(stage); scrim(stage); panel(stage, [lit, lit, lit], Math.floor(lerp(0, 2.4, clamp((t - p.bLit) / (p.fallEnd - p.bLit)))), up(t, p.bLit - 0.1, 0.35), 830, 1118); }
  K.headList(stage, t, [[p.b0, '훨씬 느려진 뒤', '배로 공기를 민다'], [p.b10, '탑 가까이에서', '엔진 3개로 몸을 세운다']]);
}
// ---- burn: 엔진 3 → 2 → 1. 미는 힘이 무게와 같아진다 ------------------------------------------------------------------------------------------
const secAt = (t, p) => t < p.nTwo ? lerp(2, 10, clamp((t - p.n0) / (p.nTwo - p.n0))) : t < p.nOne ? lerp(10, 17, clamp((t - p.nTwo) / (p.nOne - p.nTwo))) : 17;
function burn(stage, t, p0, ctx) {
  const p = P(ctx), e3 = 1 - up(t, p.nTwo, 0.35), e2 = 1 - up(t, p.nOne, 0.35), eng = [1, e2, e3], F = lerp(1.03, 1.75, clamp((e2 + e3) / 2)) * (e2 > 0.5 && e3 < 0.5 ? 1.0 : 1), f = 1 + 0.45 * e2 + 0.55 * e3 * 1 + (1 - up(t, p.nEq, 0.8)) * 0.12;
  const u = clamp((t - p.n0) / (p.nHover + 0.4 - p.n0)), h = 1.8 + 46 * (1 - u) ** 2.1, zoom = ez(t, p.n12, p.n14 + 0.8);
  W.show({site: false}); W.pose({h, x: 9 * (1 - ez(t, p.n0, p.nIn + 1.6)), phi: OPEN, eng, t, tz: -0.03 * (1 - ez(t, p.n0, p.nIn + 1.4))}); W.view({yaw: 24, pitch: 0, target: V(-2, lerp(106, 80, zoom), 0), at: [450, 835], dist: lerp(318, 262, zoom), fov: 30}); W.draw(stage); scrim(stage);
  const one = 118, X = 838, Y = 800, a = up(t, p.n11 - 0.2, 0.4); force(stage, X, Y, -one, WEIGHT, a); force(stage, X, Y, one * f, FORCE, a); K.tagBox(stage, '엔진이 미는 힘', X, Y - one * f - 44, {alpha: a, size: 32, color: FORCE}); K.tagBox(stage, '무게', X, Y + one + 44, {alpha: a, size: 32, color: WEIGHT});
  { const b = up(t, p.nEq + 0.3, 0.5), c = stage.ctx; if (b > 0.01) withAlpha(c, b, () => { for (const s of [1, -1]) line(c, [[X - 70, Y - s * one], [X - 34, Y - s * one]], PAL.ink, 4); line(c, [[X - 70, Y - one], [X - 70, Y + one]], PAL.ink, 4); stage.text('=', X - 112, Y + 2, {role: 'display', weight: 700, size: 64, color: PAL.ink, align: 'center'}); }); }
  panel(stage, eng, Math.round(secAt(t, p)), 1, 830, 1118);
  K.headList(stage, t, [[p.n0, '미는 힘 > 무게', '내려오는 속도가 줄어든다'], [p.n12 - 0.2, '엔진 2개', '두 팔 사이로'], [p.n13 - 0.2, '엔진 1개', '미는 힘 ≈ 무게'], [p.n14 - 0.2, '두 힘이 같아지면', '거의 제자리에 멈춘다']]);
}
// ---- grip: 팔이 닫힌다(위에서) → 돌기가 받침대에 닿는다(가까이) → 불꽃이 꺼진다(아래에서) -------------------------------------------------------------
function grip(stage, t, p0, ctx) {
  const p = P(ctx), T = p.gTouch + 0.25, h = 1.8 * (1 - ez(t, p.g17 - 0.3, T)), phi = OPEN * (1 - ez(t, p.gClose - 0.1, p.gClose + 1.25)), dip = t > T ? 0.22 * (1 - Math.exp(-(t - T) * 5)) : 0, e = [1 - up(t, p.gOff - 0.05, 0.4), 0, 0];
  W.show({}); W.pose({h, phi, dip, eng: e, t});
  if (t < p.g16) { W.view({yaw: 90, pitch: lerp(58, 63, ez(t, p.g0, p.g16)), target: V(-1, RAIL, 0), at: [540, 760], dist: 132, fov: 30}); W.draw(stage); scrim(stage); const a = win(t, p.g0 + 0.2, p.g16, 0.3); for (const s of [1, -1]) { const L = 15, x = W.P.pivotX + L * Math.cos(phi), z = s * (W.P.pivotZ + 1.5 + L * Math.sin(phi)); tag(stage, V(x, RAIL, z), '팔', a, {size: 34, dx: 0, dy: 70}); } }
  else if (t < p.gCut) { const q = ez(t, p.g16, p.gCut), k = ez(t, p.g16 + 1.5, p.gPin + 0.9); W.view({yaw: lerp(lerp(78, 66, k), 60, q * k), pitch: lerp(lerp(8, 22, k), 17, q * k), target: V(0, lerp(RAIL + 4.6, RAIL + 0.6, k), lerp(-3.6, -5.2, k)), at: [lerp(520, 500, k), lerp(800, 830, k)], dist: lerp(92, lerp(46, 36, q), k), fov: 30}); W.draw(stage, {dof: 0.25 * k}); scrim(stage); lead(stage, V(-3.2, RAIL + h + 5.4, -6.0), '앞날개', win(t, p.g16 + 0.3, p.g16 + 1.9, 0.3), 170, -60, {size: 38}); lead(stage, V(0.3, RAIL - dip + h + 0.4, -5.7), '돌기', up(t, p.gPin - 0.1, 0.35), 150, -170, {color: FORCE, size: 38}); lead(stage, V(5.5, RAIL - dip, -5.4), '받침대', win(t, p.g17, p.gCut + 0.5, 0.35), 90, 190, {size: 36}); }
  else { W.view({yaw: 42, pitch: -24, target: V(0, 58, 0), at: [540, 760], dist: 104, fov: 30}); W.draw(stage); scrim(stage); panel(stage, e, 18, 1, 830, 1118); }
  K.headList(stage, t, [[p.g0, '거의 멈춘 순간', '두 팔이 닫힌다'], [p.g16, '받치는 자리', '앞날개 아래 돌기 두 개'], [p.gCut, '닿은 것을 알아차리면', '마지막 엔진을 끈다']]);
}
// ---- hand: 무게가 엔진 → 돌기 → 팔 → 탑으로 -------------------------------------------------------------------------------------------------
function hand(stage, t, p0, ctx) {
  const p = P(ctx), q = ez(t, p.h0, p.handEnd); W.show({}); W.pose({dip: 0.22}); W.view({yaw: lerp(24, 30, q), pitch: -3, target: V(-8, 84, 0), at: [540, 800], dist: 262, fov: 30}); W.draw(stage); scrim(stage);
  const c = stage.ctx, pr = v => W.project(v), y = RAIL, one = 118, a = 1 - up(t, p.h19, 0.4);
  { const [x, y0] = pr(V(0, y - W.P.pinY, 0)), k = 1 - up(t, p.hPin - 0.5, 0.7); force(stage, x, y0 + one + 24, one * k, FORCE, a * k); if (k > 0.05) K.tagBox(stage, '엔진', x + 100, y0 + one * 0.7, {alpha: a * k, size: 30, color: FORCE}); }
  const path = [V(0, y + 0.5, 5.2), V(-20.5, y + 0.5, 6.8), V(-22.5, y - 4, 6), V(-22.5, 56, 6)].map(pr), kk = [up(t, p.hPin, 0.5), ez(t, p.hArm - 0.1, p.hTower), ez(t, p.hTower, p.hTower + 1.0)];
  { const [x, y0] = pr(V(0, y + 0.6, 5.2)); force(stage, x, y0 + 8 + 80, 80 * kk[0], FORCE, a * kk[0], 18); lead(stage, V(0, y + 1.2, 5.4), '돌기', a * up(t, p.hPin, 0.35), 150, -120, {color: FORCE}); }
  if (a > 0.01) withAlpha(c, a, () => { const seg = (A, B, k) => { if (k <= 0.01) return; const e = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)]; line(c, [A, e], 'rgba(8,8,10,0.8)', 20, {cap: 'round'}); line(c, [A, e], WEIGHT, 11, {cap: 'round'}); }; seg(path[0], path[1], kk[1]); if (kk[1] > 0.98) { seg(path[1], path[2], clamp(kk[2] * 6)); if (kk[2] > 0.17) { const e = [lerp(path[2][0], path[3][0], kk[2]), lerp(path[2][1], path[3][1], kk[2])]; arrow(c, path[2], [e[0], e[1] + 6], 'rgba(8,8,10,0.8)', 20, {head: 58, spread: 0.5}); arrow(c, path[2], e, WEIGHT, 11, {head: 44, spread: 0.5}); } } });
  K.tagBox(stage, '무게가 지나는 길', 486, 1182, {alpha: a * up(t, p.hTower, 0.4), size: 32, color: WEIGHT});
  { const b = up(t, p.h19 + 0.2, 0.4), x0 = 170, x1 = 910, yy = 1130, X = s => lerp(x0, x1, s / 18), run = 18 * ez(t, p.h19 + 0.4, p.h18 + 1.2); if (b > 0.01) withAlpha(c, b, () => { K.unlitRect(stage, 90, 1020, 900, 190, 1); rect(c, 100, 1026, 880, 176, 16, rgba('#141416', 0.9), rgba(PAL.border, 0.95), 2); [[0, 10, 3], [10, 17, 2], [17, 18, 1]].forEach(([s, e, n]) => { line(c, [[X(s), yy], [X(e), yy]], '#3A3A3E', 16, {cap: 'butt'}); const m = Math.min(run, e); if (m > s) line(c, [[X(s), yy], [X(m), yy]], n === 3 ? '#F2560E' : n === 2 ? '#FF7A22' : '#FFB46A', 16, {cap: 'butt'}); if (n > 1) stage.text('엔진 ' + n + '개', (X(s) + X(e)) / 2, yy - 44, {size: 30, weight: 700, color: PAL.ink, align: 'center'}); }); stage.text('1개', X(17.5), yy - 44, {size: 30, weight: 700, color: PAL.ink, align: 'center'}); for (const s of [0, 10, 17, 18]) line(c, [[X(s), yy - 14], [X(s), yy + 14]], PAL.ink, 3); stage.text('점화', X(0), yy + 42, {size: 28, color: PAL.muted, align: 'center'}); stage.text('약 18초, 포획', X(18) + 24, yy + 42, {size: 28, color: PAL.ink, align: 'right'}); }); }
  K.headList(stage, t, [[p.h0, '엔진이 꺼진 뒤', '무게는 탑으로 넘어간다'], [p.h19, '2026년 12월 비행', '점화부터 포획까지 약 18초']]);
}
// ---- sea: 문제가 보이면 바다로 --------------------------------------------------------------------------------------------------------------
function sea(stage, t, p0, ctx) {
  const p = P(ctx), T = V(6, 150, 0), S0 = V(92, 199, 0), MID = V(84, 184, 0), SEA = V(150, 0, 0), bz = (a, b, c, d, u) => { const v = 1 - u; return V(a.x * v ** 3 + 3 * b.x * v * v * u + 3 * c.x * v * u * u + d.x * u ** 3, a.y * v ** 3 + 3 * b.y * v * v * u + 3 * c.y * v * u * u + d.y * u ** 3, 0); };
  const A = u => bz(MID, V(72, 160, 0), V(12, 196, 0), T, u), B = u => bz(MID, V(80, 166, 0), V(146, 120, 0), SEA, u), u = clamp((t - p.a0) / (p.aTurn - 0.2 - p.a0)), k = ez(t, p.aTurn - 0.2, p.seaEnd + 0.8) * 0.6, pos = t < p.aTurn - 0.2 ? S0.clone().lerp(MID, u) : B(k);
  W.show({sea: true}); W.pose({phi: OPEN, h: pos.y - RAIL, x: pos.x, tz: -90 * D, fold: 0.15}); W.view({yaw: 16, pitch: 9, target: V(62, 118, 0), at: [540, 785], dist: 900, fov: 30}); W.draw(stage); scrim(stage);
  const c = stage.ctx, bad = up(t, p.aBad, 0.4), dots = (f, col, a, u0 = 0) => { for (let i = 1; i < 26; i++) { const v = i / 26; if (v < u0) continue; const [x, y] = W.project(f(v)); circle(c, x, y, 5, rgba(col, a)); } };
  dots(A, '#D9D3C8', lerp(0.9, 0.22, bad)); dots(B, FORCE, lerp(0.15, 1, bad), k); if (bad > 0.01) { const [x, y] = W.project(A(0.55)); withAlpha(c, bad, () => { for (const [q, w] of [['rgba(8,8,10,0.85)', 16], ['#EDE7DB', 8]]) { line(c, [[x - 24, y - 24], [x + 24, y + 24]], q, w); line(c, [[x + 24, y - 24], [x - 24, y + 24]], q, w); } }); }
  tag(stage, V(-28, 156, 0), '탑', 1, {dy: -46}); tag(stage, V(150, 0, 0), '바다', 1, {color: '#4E86A8', dy: -78}); K.headList(stage, t, [[p.a0, '내려오는 길에', '문제가 보이면 바다로']]);
}
// ---- close: 두 팔에 안긴 로켓 ------------------------------------------------------------------------------------------------------------------
function close(stage, t, p0, ctx) { const p = P(ctx), s = t - p.z0; W.show({}); W.pose({dip: 0.22}); W.view({yaw: 40 - s * 2.4, pitch: lerp(-9, -4, ez(t, p.z0, p.end)), target: V(-5, 80, 0), at: [540, 915], dist: lerp(228, 246, ez(t, p.z0, p.end)), fov: 30}); W.draw(stage); scrim(stage, 1); K.closing(stage, up(t, p.z0 + 0.2, 0.5), up(t, p.z22, 0.5)); }
export const scenes = {hook, tower, force: forceScene, entry, fall, burn, grip, hand, sea, close};
