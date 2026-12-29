// 127 초끈이론 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다. 무대는 모두 three.js 3D(world3d.mjs), 2D 는 글·계기·자막뿐.
// 사슬: 점을 크게 확대 → 떨리는 끈 → 떨리는 모양이 입자를 정함 → 찾지 않은 '중력' 모양이 자꾸 나옴 → 만나는 자리가 퍼져 무한대를 피함
//       → 대신 10차원(여섯은 말림) → 말리는 방법이 너무 많음 → 너무 작아 볼 수 없음 → 짝 입자도 없음 → 시험할 길을 찾는 중 → 가설.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, rect, circle, withAlpha, rgba} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.vec, Q = W.quat;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];
const P = ctx => plan(ctx.tl), up = (t, a, d = 0.5) => smooth((t - a) / d), win = (t, a, b, d = 0.4) => up(t, a, d) * (1 - up(t, b, d)), ez = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const FULL = [0, 0, 1080, 1920], ST = [0, 380, 1080, 890], NOTE_Y = 1222;
const tag = (stage, v, s, a, o = {}) => { if (a < 0.02) return; const [x, y] = W.project(v); K.tagBox(stage, s, clamp(x + (o.dx || 0), o.x0 ?? 130, o.x1 ?? 950), y + (o.dy || 0), {alpha: a, size: o.size ?? 32, color: o.color ?? PAL.warm, ink: o.ink}); };
/** 자막·머리글 자리를 눌러 글이 읽히게 */
function scrim(stage, top = 1, bot = 1) { const c = stage.ctx, band = (y0, y1, y2, y3, a) => { if (a < 0.01) return; const g = c.createLinearGradient(0, y0, 0, y3), L = y3 - y0; for (const [y, k] of [[y0, 0], [(y0 + y1) / 2, 0.42], [y1, 0.84], [y2, 0.84], [(y2 + y3) / 2, 0.42], [y3, 0]]) g.addColorStop((y - y0) / L, `rgba(24,23,27,${k * a})`); c.fillStyle = g; c.fillRect(0, y0, 1080, L); K.unlitRect(stage, 0, y1, 1080, y2 - y1, a); }; band(130, 285, 395, 470, top); band(1080, 1275, 1400, 1640, bot); }

// ---- 떨리는 모양(고리의 접힌 수·폭·빠르기) ----
const M2 = [[2, 0.20, 0, 5.2, 0, 0]], MIX = k => [[2 + k % 4, 0.13, 0.17, 5 + (k * 1.7) % 3, k, 0.25], [5 + k % 3, 0.045, 0.06, 8.5, k * 2, -0.2]];
const loop = (c, R, r, modes, t, q, o = {}) => W.string(W.loopPts(c, R, modes, t, q, o.n), r, o);
/** 떨림의 잔상: 조금 앞선 모습들을 옅은 선으로 */
function trail(c, R, modes, t, q, color, a, n = 7, dt = 0.045) { for (let i = 1; i <= n; i++) W.polyline(W.loopPts(c, R, modes, t - i * dt, q, 160), 3, color, a * 0.30 * (1 - i / (n + 1))); }

// ---- hook: 눈동자로 들어간다 → 동공 속은 별빛 → 별빛 하나하나가 떨리는 고리 → 고리 속으로. 끝에는 큰 제목이 머리글로 -----------------
const GLINT = Array.from({length: 46}, (_, i) => { const h = m => W.hash(i * 5 + m, 71), an = h(1) * 6.283, r = Math.sqrt(h(2)); return [0.34 * r * Math.cos(an) - 0.36, 0.24 * r * Math.sin(an) - 0.30, 0.6 + 2.2 * h(3) ** 3, 0.35 + 0.65 * h(4)]; });
function hook(stage, t, p0, ctx) {
  const p = P(ctx), e = ez(t, p.morph[0] - 0.2, p.hookEnd), tIn = p.hStr + 0.55, S = 850 * Math.exp(2.15 * Math.pow(clamp(t / tIn), 2.1)), inside = smooth((S - 2300) / 2600), un = ez(t, p.hStr - 0.25, p.hStr + 0.85), tz = Math.max(0, t - p.hStr + 0.6), z = 5.1 * tz, gapZ = 9.2;
  if (inside < 0.6) { const c = stage.ctx, g = c.createRadialGradient(540, 1040, 0, 540, 1040, S * 0.33); g.addColorStop(0, `rgba(7,7,10,${0.94 * (1 - inside / 0.6)})`); g.addColorStop(0.9, `rgba(7,7,10,${0.94 * (1 - inside / 0.6)})`); g.addColorStop(1, 'rgba(7,7,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); }
  W.view({yaw: 7 * Math.sin(t * 0.5 + 0.4) * un, pitch: 6 + 3 * Math.sin(t * 0.37) * un, dist: 13.5, at: [540, 1040], fov: 42}); W.reset();
  if (un > 0.02) { const k0 = Math.floor(z / gapZ) - 1;
    for (let k = k0 + 5; k >= k0; k--) { if (k < 0) continue; const d = -k * gapZ + z - 2.5; if (d > 11.5) continue; const far = clamp(-d / 30), near = smooth((11.5 - d) / 3.2), a = near * (1 - 0.78 * far) * smooth(un * 1.6 - 0.1 * (k - Math.max(0, k0))); if (a < 0.03) continue;
      const c = V(0.55 * Math.sin(k * 2.1), 0.35 * Math.cos(k * 1.7), d), R = (2.55 + 0.3 * Math.sin(k * 3.3)) * lerp(0.05, 1, un), q = Q(-14 + 22 * Math.sin(k * 1.9 + 1), 20 * Math.cos(k * 2.3), k * 40);
      if (a > 0.3 && k < k0 + 4) trail(c, R, MIX(k + 1), t, q, '#C9743A', a); loop(c, R, 0.105 * lerp(0.3, 1, un), MIX(k + 1), t, q, {a, em: 1 - 0.6 * far, core: 1 - 0.7 * far}); } }
  // 별빛: 멀리서는 점, 다가가면 떨리는 고리
  for (let i = 0; i < 210; i++) { const h = m => W.hash(i * 7 + m, 19), sp = 46, zz = ((h(1) * sp + z * 0.9 + 1.3 * Math.min(t, p.hStr)) % sp) - 38, a = smooth((zz + 38) / 5) * smooth((6 - zz) / 3); if (a < 0.05) continue; const an = h(2) * 6.283, rr = (i % 3 ? 0.6 + 5.5 * h(3) : 4.2 + 5 * h(3)) + 1.2 * un, c = V(rr * Math.cos(an), rr * Math.sin(an) * 1.25, zz), g = smooth(un * 1.7 - 0.7 * h(8)), R = 0.22 + 0.24 * h(4);
    if (g < 0.98) { const s = (0.045 + 0.17 * h(5) ** 5) * (1 + 0.020 * -zz), w = 0.8 + 0.2 * Math.sin(t * (3 + 4 * h(6)) + i); W.dot(c, s * 2.4, i % 4 ? '#FFD9A8' : '#CFE4FF', a * w * (1 - g)); W.dot(c, s * 0.7, '#FFF6EA', 2.2 * a * w * (1 - g)); }
    if (g > 0.02 && i % 3 === 0) loop(c, R * g, 0.026, MIX(i), t + h(5) * 9, Q(h(6) * 180, h(7) * 180, 0), {a: a * 0.85, core: 0.6, n: 110}); }
  W.draw(stage, {rect: FULL, dof: 0.25});
  // 눈동자와 눈 겉면에 비친 밤하늘(별빛)
  if (inside < 1) { const cx = 540 + 5 * Math.sin(t * 1.7) * 0, cy = 1040, b = 7 * smooth((S - 1500) / 3500); W.eye(stage.ctx, cx, cy, S, {rot: 1.2 * t, blur: b, a: 1 - smooth((inside - 0.75) / 0.25)});
    const c = stage.ctx, ga = 1 - smooth((S - 1300) / 1500), G = 850 + 0.55 * (S - 850); if (ga > 0.02) for (const [x, y, r, al] of GLINT) { const X = cx + x * G, Y = cy + y * G; K.glint(stage, X, Y, r * 2.2, al * ga); }
    if (ga > 0.02) K.glint(stage, cx - 0.13 * G, cy - 0.10 * G, 13, ga, true); }
  scrim(stage, 0.6 * ez(t, ...p.morph), up(t, p.hMe - 0.35, 0.4)); K.posterTitle(stage, ez(t, ...p.morph), 1);
}

// ---- point: 원자 → 원자핵 → 양성자 → 쿼크(아무리 확대해도 점) → 끈 --------------------------------------------------------------
const NUC = (() => { const L = [V(0, 0, 0)], dir = []; for (let i = 0; i < 12; i++) { const y = 1 - 2 * (i + 0.5) / 12, r = Math.sqrt(1 - y * y), a = i * 2.39996; dir.push(V(r * Math.cos(a), y, r * Math.sin(a))); } for (const d of dir) L.push(d.multiplyScalar(1.86)); return L; })();
const QK = [V(0, 0.46, 0.05), V(-0.42, -0.26, 0.12), V(0.42, -0.24, -0.1)];
/** 끝없이 다가가는 느낌: 틀과 먼지는 커지며 지나가는데 가운데 점은 그대로 점이다. hue 0 = 잿빛, 1 = 난색 */
function zoomFrames(stage, t, a, hue) {
  if (a < 0.02) return; const c = stage.ctx, cx = 540, cy = 840, n = 5, sp = 0.42;
  c.save(); for (let i = 0; i < 150; i++) { const h = m => W.hash(i * 5 + m, 907), u = (t * sp * 1.35 + h(1)) % 1, r = 26 * Math.exp(3.7 * u), an = h(2) * 6.283, x = cx + r * Math.cos(an), y = cy + r * Math.sin(an) * 1.15, q = a * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.25 + 0.5 * h(3)), l = 0.05 + 0.05 * u; c.strokeStyle = rgba(hue > 0.5 ? '#F0B07A' : '#A9B7C6', q); c.lineWidth = 0.8 + 2.4 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(cx + (x - cx) * (1 - l), cy + (y - cy) * (1 - l)); c.stroke(); }
  for (let i = 0; i < n; i++) { const u = (t * sp + i / n) % 1, h = 34 * Math.exp(3.35 * u), w = h * 0.92, q = a * smooth(u / 0.18) * smooth((1 - u) / 0.22), L = h * 0.34; c.strokeStyle = rgba(hue > 0.5 ? '#FF9A4A' : '#C9D3DE', 0.75 * q); c.lineWidth = 2 + 2.5 * u; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * w, cy + sy * (h - L)); c.lineTo(cx + sx * w, cy + sy * h); c.lineTo(cx + sx * (w - L), cy + sy * h); c.stroke(); }
    if (h > 90 && h < 420) K.uText(stage, '×10', cx + w - 6, cy + h + 26, {size: 24 + 14 * u, weight: 700, color: hue > 0.5 ? PAL.warmHi : PAL.muted, align: 'right', alpha: q}); }
  c.restore();
}
function point(stage, t, p0, ctx) {
  const p = P(ctx), Zs = [[p.a0, 0], [p.aE + 0.2, 0.25], [p.aQ - 0.1, 3.9], [p.aDot, 5.5], [p.a3e, 6.6], [p.a5, 7.3], [p.aStr, 10.5]]; let Z = Zs.at(-1)[1]; for (let i = 0; i + 1 < Zs.length; i++) if (t < Zs[i + 1][0]) { Z = lerp(Zs[i][1], Zs[i + 1][1], ez(t, Zs[i][0], Zs[i + 1][0])); break; }
  const S = 2.55 * Math.exp(Z), rn = 1 / 60, tq = QK[0].clone().multiplyScalar(rn), S0 = 55, w = Math.min(1, Math.pow(S0 / S, 1.6)), C = tq.clone().multiplyScalar(1 - w), pos = v => v.clone().sub(C).multiplyScalar(S), op = ez(t, p.aStr - 0.5, p.aStr + 0.6);
  W.view({yaw: 16 + 5 * (t - p.a0) * 0.6, pitch: 12, dist: 20, at: [540, 840], fov: 30}); W.reset();
  const cl = 1 - smooth((S - 9) / 40); if (cl > 0.02) W.atomCloud(pos(V(0, 0, 0)), S, cl, 0.2 * t);
  const rN = rn * S; if (rN < 0.03) W.dot(V(0, 0, 0), 0.05, '#FFD9A8', 1);
  const see = smooth((rN - 0.35) / 1.1), gone = smooth((rN - 6) / 5);
  if (rN >= 0.03 && gone < 0.98) NUC.forEach((n, i) => { const v = pos(n.clone().multiplyScalar(rn)); if (i && v.length() > 16) return; const a = i ? 1 - smooth((rN - 0.55) / 0.9) : lerp(1, 0.17, see) * (1 - gone); if (a > 0.02) W.ball(v, rN * 0.98, i % 2 ? '#8E8A84' : '#C0673F', {a, rough: 0.7, bias: i ? 0 : -3}); });
  const qa = smooth((rN - 0.3) / 0.6);
  if (qa > 0.02) { const vis = QK.map(q => pos(q.clone().multiplyScalar(rn))); const pa = qa * (1 - smooth((rN - 5) / 4)); if (pa > 0.02) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const A = vis[i], B = vis[j], L = []; for (let k = 0; k <= 40; k++) { const u = k / 40, m = Math.sin(Math.PI * u) * 0.10 * rN * Math.sin(u * 9 + t * 7 + i * 2); L.push(A.clone().lerp(B, u).add(V(m, m * 0.7, m * 0.5))); } W.polyline(L, 4, '#A9B7C6', 0.75 * pa); }
    vis.forEach((v, i) => { if (v.length() > 9) return; const r = 0.058, a = qa * (i ? 1 : 1 - op); if (a < 0.02) return; W.ball(v, r, '#F1EDE6', {a: 1, em: '#FFB070', emi: 0.8 * a}); W.dot(v, r * 3.2, '#FF9A4A', 0.20 * a); }); }
  if (op > 0.01) { const R = 2.0 * op, q = Q(-20, 24, 0); trail(V(0, 0, 0), R, MIX(1), t, q, '#C9743A', op); loop(V(0, 0, 0), R, 0.02 + 0.085 * op, MIX(1), t, q, {}); }
  // 전자 하나: 구름 속의 점
  const el = win(t, p.aE - 0.2, p.aQ - 0.5, 0.35), ev = V(1.35, 0.85, 0.7).multiplyScalar(S / 2.55); if (el > 0.02) { W.dot(ev, 0.12, '#8EC3F5', 0.7 * el); W.ball(ev, 0.055, '#D5EBFF', {em: '#8EC3F5', emi: 1.2 * el}); }
  W.draw(stage, {rect: FULL, dof: 0.12}); zoomFrames(stage, t, win(t, p.aDot + 0.1, p.aStr - 0.25, 0.5), smooth((t - p.a4) / 0.6)); scrim(stage, 1, 0.8);
  tag(stage, ev, '전자', el, {dx: 64, dy: -46, color: PAL.cool}); tag(stage, V(0, 0, 0), '쿼크', win(t, p.aQ + 0.1, p.aStr - 0.6), {dx: 86, dy: -50});
  K.note(stage, '아무리 확대해도 점', 540, 1190, {alpha: win(t, p.aDot + 0.3, p.a5 - 0.2), size: 34, color: PAL.ink}); K.notePlate(stage, '설명을 위한 그림, 실제 비율이 아님', 540, NOTE_Y, {alpha: win(t, p.aStr + 0.6, p.pointEnd - 0.3), size: 27});
  K.headList(stage, t, [[p.a0, '', '초끈이론'], [p.a3, '지금의 물리학', '입자는 크기가 없는 점'], [p.a4 - 0.1, '초끈이론의 주장', '점이 아니라 떨리는 끈']]);
}

// ---- notes: 기타 줄의 떨림 ↔ 끈의 떨림 ---------------------------------------------------------------------------------------
function notes(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.b7 - 0.75, p.b7 - 0.05), a = 1 - x;
  if (a > 0.01) {
    W.view({yaw: -26 + 6 * ez(t, p.b0, p.b7), pitch: 30, dist: lerp(15.2, 13.6, ez(t, p.b0, p.b7)), at: [540, 800], fov: 30, target: V(0, 0, 0.3)}); W.reset();
    const m = t < p.bDiff - 0.2 ? 1 : t < p.b6e ? 2 : 3, t0 = t < p.bDiff - 0.2 ? p.bPluck - 0.3 : t < p.b6e ? p.bDiff - 0.2 : p.b6e, amp = 0.26 * smooth((t - t0) / 0.12) * Math.exp(-Math.max(0, t - t0) * 0.35), ph = Math.cos((t - t0) * (13 + 5 * m));
    const L = 4.6, sh = u => { const xx = lerp(-W.GTR.L, W.GTR.L, u); return Math.abs(xx) < L ? Math.sin(m * Math.PI * (xx + L) / (2 * L)) : 0; };
    W.guitar({}, (k, u) => k === 2 ? amp * ph * sh(u) : 0);
    if (amp > 0.01) for (let i = 0; i < 9; i++) { const f = -1 + i / 4, C = []; for (let q = 0; q <= 120; q++) { const u = lerp(0.5 - L / (2 * W.GTR.L), 0.5 + L / (2 * W.GTR.L), q / 120), d = amp * f * sh(u); C.push(V(lerp(-W.GTR.L, W.GTR.L, u), W.GTR.y[2] + d, W.GTR.z + d * 0.25)); } W.polyline(C, Math.abs(f) === 1 ? 4 : 3, '#FFC58A', Math.abs(f) === 1 ? 0.8 : 0.20); }
    W.draw(stage, {rect: FULL, dof: 0.45}); if (x > 0) withAlpha(stage.ctx, x, () => { rect(stage.ctx, 0, 0, 1080, 1920, 0, '#1C1B1F'); });
  }
  if (x > 0.01) { W.view({yaw: 0, pitch: 8, dist: 20, at: [540, 830], fov: 30}); W.reset(); const L = [[V(-1.42, 1.32, 0), [[3, 0.17, 0.10, 6.4, 0, 0]], p.bEl, '전자'], [V(1.42, -0.72, 0), [[4, 0.12, 0.22, 8.2, 1, 0]], p.bPh, '빛 알갱이']];
    L.forEach(([c, m, w], i) => { const g = up(t, w - 0.35, 0.5) * 0.75 + 0.25, q = Q(-26, i ? -22 : 24, 6 * Math.sin(t * 0.5 + i)); if (g > 0.4) trail(c, 1.22, m, t, q, '#C9743A', g * x); loop(c, 1.22, 0.075, m, t, q, {em: g, core: g, a: x}); });
    W.draw(stage, {rect: FULL, dof: 0.1}); L.forEach(([c, , w, s]) => tag(stage, c, s, up(t, w - 0.1, 0.35) * x, {size: 38})); K.notePlate(stage, '떨리는 모양은 설명용 그림', 540, NOTE_Y, {alpha: up(t, p.bPh, 0.5) * (1 - up(t, p.notesEnd - 0.3, 0.3))}); }
  scrim(stage, 1, 1); K.headList(stage, t, [[p.b0, '', '떨리는 모양이 음을 정한다'], [p.b7 - 0.2, '초끈이론의 주장', '떨리는 모양이 입자를 정한다']]);
}

// ---- graviton: 원자핵을 묶는 힘 → 찾지 않은 떨림이 자꾸 나옴 → 중력 -------------------------------------------------------------------
// 천의 물결(비유): 고리의 떨림이 사방으로 퍼지고, 지구와 달은 천을 눌러 앉아 물결을 탄다
const GY = -1.35, EP = [1.92, 0.75], ripple = (t, t0, amp = 0.30) => (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), front = smooth((3.1 * (t - t0) - r) / 1.4); return front * amp * (0.45 + 0.55 * Math.cos(2 * a) ** 2) * Math.cos(2.35 * r - 5.2 * t) * Math.exp(-r * 0.13) * smooth(r / 0.9); };
function gravWorld(t, t0) { const w = ripple(t, t0), ma = 0.9 * t, mx = EP[0] + 0.95 * Math.cos(ma), mz = EP[1] + 0.95 * Math.sin(ma), dent = (x, z) => -0.62 * Math.exp(-((x - EP[0]) ** 2 + (z - EP[1]) ** 2) / 0.62) - 0.13 * Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / 0.09), H = (x, z) => w(x, z) + dent(x, z); return {H, E: V(EP[0], GY + H(EP[0], EP[1]) + 0.54, EP[1]), M: V(mx, GY + H(mx, mz) + 0.16, mz)}; }
function graviton(stage, t, p0, ctx) {
  const p = P(ctx), x1 = ez(t, p.c9 - 0.6, p.c9 + 0.1), x2 = ez(t, p.c10 - 0.35, p.c10 + 0.9);
  W.view({yaw: lerp(14, 0, x1) + 4 * Math.sin((t - p.c0) * 0.4) * (1 - x1) + x2 * (-10 + 3.2 * (t - p.c10)), pitch: lerp(10, 25, x2), dist: lerp(20, 18.5, x2), at: [540, lerp(830, 800, x2)], fov: 30}); W.reset();
  if (x1 < 0.99) { const s = 0.74 * (1 - 0.4 * x1), a = 1 - x1; NUC.slice(0, 13).forEach((n, i) => W.ball(n.clone().multiplyScalar(s * 1.04), s, i % 2 ? '#8E8A84' : '#C0673F', {a})); const g = up(t, p.cBind, 0.6) * a;
    if (g > 0.02) for (const [i, j] of [[1, 3], [3, 6], [6, 9], [9, 11], [2, 5], [5, 7], [7, 10], [4, 7], [2, 4], [8, 10], [3, 5], [6, 8], [1, 2], [11, 12], [10, 12]]) { const A = NUC[i], B = NUC[j], L = []; for (let k = 0; k <= 200; k++) { const u = k / 200, v = A.clone().lerp(B, u); v.normalize().multiplyScalar(1.86 * 1.04 * s + s * (0.80 + 0.16 * Math.sin(Math.PI * u)) + 0.05 * Math.sin(3 * Math.PI * u) * Math.sin(t * 9 + i)); L.push(v); } W.string(L, 0.035, {a: g}); } }
  // 계산 세 번: 줄마다 다른 떨림들, 그리고 늘 같은 떨림 하나
  const rows = [1.46, 0.02, -1.42], cx = [-1.62, 0, 1.62], cool = [2, 0, 1];
  if (x1 > 0.02) rows.forEach((y, r) => { const g = up(t, p.cR[r] - 0.35, 0.45) * x1; if (g < 0.02) return; for (let c = 0; c < 3; c++) { const isC = c === cool[r], hot = isC ? up(t, r === 0 ? p.cNot - 0.1 : p.cR[r] + 0.1, 0.4) : 0; if (isC && r === 1) continue; const a = g * (1 - smooth(x2 * 2.6)); if (a > 0.02) loop(V(cx[c], y, 0), 0.47 * (1 + 0.12 * hot), 0.038, isC ? M2 : MIX(r * 3 + c + 1), t, isC ? Q(-8, 0, 0) : Q(-24 + 10 * c, 18 - 16 * r, 0), {a, cool: hot, em: isC ? 1 : 0.75, core: isC ? 1 : 0.6}); } });
  { const g = up(t, p.cR[1] - 0.35, 0.45) * x1, hot = up(t, p.cR[1] + 0.1, 0.4); if (g > 0.02) { const c = V(cx[0], rows[1], 0).lerp(V(-0.25, 0.55, 0), x2), R = lerp(0.526, 1.14, x2), q = Q(-8, 0, 0); if (x2 > 0.2) trail(c, R, M2, t, q, '#4E86C0', x2); loop(c, R, lerp(0.045, 0.095, x2), M2, t, q, {a: g, cool: hot}); } }
  const x3 = smooth((x2 - 0.32) / 0.6); if (x3 > 0.02) { const {H, E, M} = gravWorld(t, p.cGrav - 0.9); W.sheet(H, {y: GY, a: x3, sh: (x, z) => 1 - 0.55 * Math.exp(-((x - EP[0] - 0.12) ** 2 + (z - EP[1] - 0.05) ** 2) / 0.30)}); W.earth(E, 0.56 * x3, 127 + 9 * (t - p.c10), 16); W.ball(M, 0.14 * x3, '#A9A59D', {rough: 0.9}); }
  W.draw(stage, {rect: FULL, dof: 0.12}); scrim(stage);
  rows.forEach((y, r) => { const a = up(t, p.cR[r] - 0.2, 0.4) * x1 * (1 - up(t, p.c10 - 0.4, 0.35)); const [, yy] = W.project(V(0, y, 0)); if (a > 0.02) K.uText(stage, `계산 ${r + 1}`, 78, yy - 96, {size: 28, weight: 700, color: PAL.muted, alpha: a}); });
  tag(stage, V(cx[2], rows[0], 0), '찾지 않은 입자', up(t, p.cNot, 0.35) * (1 - up(t, p.c10 - 0.4, 0.3)), {dy: 94, color: PAL.cool, size: 28, x1: 900});
  tag(stage, V(-0.25, 0.55, 0), '중력을 전한다고 예상되는 입자', up(t, p.cGrav + 0.3, 0.4), {dy: 0, color: PAL.cool, size: 34}); K.notePlate(stage, '천의 물결은 비유. 중력자는 아직 관측된 적 없음', 540, NOTE_Y, {alpha: up(t, p.cSame - 0.3, 0.5)});
  K.headList(stage, t, [[p.c0, '1968년 이후', '원자핵을 묶는 힘에서 출발'], [p.c9 - 0.2, '계산할 때마다', '찾지 않은 떨림 하나'], [p.c10 - 0.2, '1974년', '중력과 같은 성질']]);
}

// ---- smooth: 점의 만남(한 점에 몰림 → 무한대) ↔ 끈의 만남(매끈한 면) --------------------------------------------------------------
function meter(stage, a, v, inf) { if (a < 0.02) return; const c = stage.ctx, x = 962, y0 = 1130, y1 = 520, H = y0 - y1; withAlpha(c, a, () => { K.unlitRect(stage, x - 60, y1 - 90, 130, H + 150); rect(c, x - 14, y1, 28, H, 14, rgba('#0E0E10', 0.8), rgba('#6C6A66', 0.8), 2); const h = H * clamp(v); rect(c, x - 10, y0 - 4 - (h - 8), 20, Math.max(4, h - 8), 10, inf > 0 ? PAL.warm : PAL.coolHi); K.uText(stage, '계산한 값', x, y0 + 36, {size: 26, weight: 700, color: PAL.ink, align: 'center', ...K.so}); if (inf > 0.02) stage.text('∞', x, y1 - 52, {size: 84, weight: 700, color: PAL.warm, align: 'center', alpha: inf, ...K.so}); }); }
function smoothS(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.d12 - 0.5, p.d12 + 0.7), O = V(-0.3, -0.12, 0), s = 0.82, q = Q(0, 0, 0);
  W.view({yaw: lerp(8, 34, ez(t, p.d11e, p.smoothEnd)), pitch: lerp(6, 15, x), dist: 20, at: [540, 825], fov: 30}); W.reset();
  const J = 1.55 * s, Y = W.HH * s, cyc = 2.6, u = t < p.d12 ? clamp((t - p.d11 - 0.2) / Math.max(0.5, p.dInf - p.d11 - 0.2)) * 0.5 + 0.5 * clamp((t - p.dInf) / 2.2) : ((t - p.d12 - 0.3) / cyc % 1 + 1) % 1, h = lerp(-1, 1, u);
  if (x < 0.99) { const a = 1 - x, dst = v => v.clone().add(O); for (const sx of [-1, 1]) for (const sy of [-1, 1]) W.cyl(dst(V(sx * J, sy * Y, 0)), dst(V(0, 0, 0)), 0.035, '#CFCAC2', {a, rough: 0.6}); const hh = Math.abs(h); for (const sx of [-1, 1]) { const v = dst(V(sx * J * hh, h * Y, 0)); W.ball(v, 0.12, '#F1EDE6', {a, em: '#FFB070', emi: 0.5}); }
    const f = up(t, p.dInf - 0.25, 0.25) * a; if (f > 0.02) { const pl = 1 + 0.25 * Math.sin(t * 20); W.dot(dst(V(0, 0, 0)), 1.5 * pl, '#FF8A3A', 0.55 * f); W.dot(dst(V(0, 0, 0)), 0.6 * pl, '#FFD9A8', 1.3 * f); W.halo(dst(V(0, 0, 0)), 0.42 * pl, 5, '#FF9A4A', 0.8 * f); W.ball(dst(V(0, 0, 0)), 0.17 * pl, '#FFD9A8', {em: '#FF8A3A', emi: 2.2 * f, a: 1}); } }
  if (x > 0.01) { W.neck(O, s, {a: x, q}); for (const L of W.neckRings(h, O, s, q)) W.string(L, 0.062, {a: x}); for (const o of [-0.16, 0.16]) if (Math.abs(h + o) < 1) for (const L of W.neckRings(h + o, O, s * 1.004, q)) W.polyline(L, 2.5, '#FFC58A', 0.35 * x); }
  W.draw(stage, {rect: FULL, dof: 0.08}); scrim(stage);
  const v1 = 0.12 + 0.10 * clamp((t - p.d11) / 2) + 0.9 * Math.pow(clamp((t - p.dCalc) / Math.max(0.3, p.dInf - p.dCalc + 0.2)), 4), bump = 0.16 + 0.22 * Math.exp(-((h / 0.42) ** 2)); meter(stage, up(t, p.d11 + 0.2, 0.4), lerp(v1, bump, x), up(t, p.dInf, 0.25) * (1 - x));
  tag(stage, O, '한 점에 몰림', up(t, p.dInf - 0.1, 0.35) * (1 - x), {dx: -190, dy: 0, size: 30}); tag(stage, O.clone().add(V(0, 0, 0.6)), '만나는 자리가 퍼짐', up(t, p.dMeet + 0.2, 0.4), {dx: -232, dy: 0, size: 28, x0: 175});
  const lab = 1 - x; { const [, yb] = W.project(V(0, -Y, 0)), [, ym] = W.project(V(0, Y, 0)); K.uText(stage, '시간', 74, (yb + ym) / 2, {size: 26, weight: 700, color: PAL.muted, align: 'center'}); line(stage.ctx, [[74, (yb + ym) / 2 - 34], [74, ym + 60]], PAL.muted, 3); line(stage.ctx, [[62, ym + 78], [74, ym + 58], [86, ym + 78]], PAL.muted, 3); }
  K.headList(stage, t, [[p.d0, '중력을 양자역학으로 계산하면', '점은 답이 무한대로'], [p.d12 - 0.2, '끈으로 바꾸면', '무한대를 피할 방법']]);
}

// ---- dims: 10차원 = 우리가 아는 4 + 말린 6 → 빨대 비유 ------------------------------------------------------------------------------
/** n차원 정육면체를 평면에 옮긴 그림: 차원이 하나 늘 때마다 그 방향으로 한 벌 더 밀어 잇는다. g[k] = k번째 차원이 자란 정도(0..1). 흰 셋 = 공간, 파랑 = 시간, 난색 여섯 = 남은 차원 */
const HDIR = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), V(0.62, 0.52, -0.58), ...Array.from({length: 6}, (_, i) => { const y = 0.92 - 0.30 * i, q = Math.sqrt(1 - y * y), a = 0.7 + i * 2.39996; return V(q * Math.cos(a), y, q * Math.sin(a)); })], HCOL = ['#E6ECF3', '#E6ECF3', '#E6ECF3', '#5BA8F0', '#FF9A4A', '#F5A066', '#FF9A4A', '#F5A066', '#FF9A4A', '#F5A066'];
function hyperG(p, t) { const T = [p.e14 - 0.4, p.e14 + 0.25, p.e14 + 0.95, p.eTm, ...Array.from({length: 6}, (_, i) => lerp(p.eTm + 0.5, p.e10 - 0.05, i / 5))]; return T.map((a, k) => ez(t, a, a + (k < 4 ? 0.55 : 0.32)) * (k > 3 ? 1 - ez(t, p.eSp - 0.35, p.eSp + 0.75) : 1)); }
function hyper(t, g, R, a, right, upv) {
  const on = g.map((v, k) => [k, v]).filter(q => q[1] > 0.004), sum = g.reduce((u, v) => u + v, 0), n = on.length; if (!n || a < 0.02) return;
  // 차원이 많아질수록 방향들을 화면 위 부채꼴(페트리 투영)로 모아 별 무늬가 드러나게 한다
  const fan = smooth((sum - 4) / 5.2), S = lerp(R / (0.27 * sum + 0.42), R / (0.27 * sum + 0.42) * 0.92, fan), D = on.map(([k, v]) => { const d = HDIR[k].clone(), th = Math.PI * ((k * 3) % 10) / 10 + 0.10 * (t % 1000); d.lerp(right.clone().multiplyScalar(Math.cos(th)).addScaledVector(upv, Math.sin(th)), fan); return d.multiplyScalar(v * S / Math.max(0.6, d.length())); });
  const bits = 1 << n, P = Array.from({length: bits}, (_, m) => { const v = V(0, 0, 0); for (let k = 0; k < n; k++) v.addScaledVector(D[k], (m >> k & 1) - 0.5); return v; }), F = Array.from({length: bits}, (_, m) => { let f = 1; for (let k = 0; k < n; k++) if (m >> k & 1) f *= smooth(on[k][1] * 1.3); return f; });
  const thin = lerp(1, 0.13, Math.pow(clamp((sum - 3) / 7), 0.45)), w = lerp(6.5, 1.8, clamp((sum - 1) / 9)), E = new Map(), r = v => Math.round(v * 60);
  for (let k = 0; k < n; k++) for (let m = 0; m < bits; m++) if (!(m >> k & 1)) { const A = P[m], B = P[m | 1 << k], f = F[m] * smooth(on[k][1] * 2.5); if (f < 0.02) continue; const key = [k, r(A.dot(right)), r(A.dot(upv)), fan < 1 ? m : 0].join(); const e = E.get(key); if (e) e[3] += f; else E.set(key, [A, B, on[k][0], f, m]); }
  // 7차원을 넘으면 가운데가 선으로 메워지므로 안쪽 선은 일부만 남긴다(모서리마다 정해 둔 값이라 깜빡이지 않는다)
  const crowd = smooth((sum - 6.6) / 3), Rm = Math.max(...P.map(v => v.length())); for (const [A, B, k, f, m] of E.values()) { const rho = A.clone().add(B).length() / 2 / Rm, keep = lerp(1, lerp(0.045, 1, smooth((rho - 0.52) / 0.30)), crowd), q = smooth((keep - W.hash(m * 11 + k, 505)) / 0.05 + 1); if (q < 0.03) continue; W.polyline([A, B], w * lerp(1, 1.25, crowd), HCOL[k], Math.min(1, a * q * thin * lerp(1, 2.3, crowd) * lerp(1, k < 4 ? 0.75 : 1.2, fan) * Math.sqrt(f))); }
}
function dims(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.e16 - 0.6, p.e16 + 0.1), sh = up(t, p.eSix - 0.4, 1.0), lat = up(t, p.eSix - 0.75, 0.6), hA = up(t, p.e14 - 0.25, 0.4) * (1 - up(t, p.eSix - 0.6, 0.5)), z = ez(t, p.eSix - 0.3, p.e15e + 0.5), scale = V;
  if (x < 0.99) { W.view({yaw: 24 + 3.2 * (t - p.e0), pitch: lerp(24, 27, z), dist: lerp(25, 12.5, z), at: [540, lerp(880, 960, z)], fov: 32, target: V(0, lerp(0.2, 0, z), 0)}); W.reset(); const n = 3, g = 1.7;
    for (let i = -n; i <= n; i++) for (let j = -1; j <= 1; j++) { const a = (1 - Math.abs(i) / (n + 1.4)) * 0.75 * lat; for (const [A, B] of [[V(-n * g, j * g, i * g), V(n * g, j * g, i * g)], [V(i * g, j * g, -n * g), V(i * g, j * g, n * g)]]) { const L = []; for (let k = 0; k <= 24; k++) L.push(A.clone().lerp(B, k / 24)); W.polyline(L, 2.4, '#A9C4DE', u => a * Math.sin(Math.PI * (0.08 + 0.84 * u)) * (j ? 0.5 * (1 - z) : 1)); } if (Math.abs(j) < 1) for (let k = -n; k <= n; k++) { const b = (1 - Math.abs(i) / (n + 1.4)) * (1 - Math.abs(k) / (n + 1.4)) * 0.6 * lat; const L = []; for (let q = 0; q <= 12; q++) L.push(V(i * g, lerp(-g * 1.4, g * 1.4, q / 12), k * g)); W.polyline(L, 2.4, '#A9C4DE', u => b * Math.sin(Math.PI * (0.06 + 0.88 * u))); } }
    if (hA > 0.02) { const C = W.cam, m = C.matrixWorld.elements; C.updateMatrixWorld(true); hyper(t, hyperG(p, t), 2.8, hA, V(m[0], m[1], m[2]), V(m[4], m[5], m[6])); }
    if (sh > 0.01) for (let i = -n; i <= n; i++) for (let j = 0; j <= 0; j++) for (let k = -n; k <= n; k++) { const v = V(i * g, 0, k * g), c = i === 0 && k === 0, d = v.length(), a = smooth(sh * 1.8 - d * 0.10); if (a < 0.03) continue; W.cy(v, (c ? 0.62 : 0.34) * a, {n: 5, alpha: 0.8, res: c ? 24 : d < 3 ? 9 : 5, q: Q(20 + 25 * t + i * 30, 24 * t + k * 40, j * 50), dim: c ? 1 : 0.8}); }
    W.draw(stage, {rect: FULL, dof: 0.5, focus: lerp(25, 12.5, z)}); if (x > 0) withAlpha(stage.ctx, x, () => rect(stage.ctx, 0, 0, 1080, 1920, 0, '#1C1B1F')); }
  if (x > 0.01) { const n = ez(t, p.eNear - 0.5, p.eRound + 0.5), R = lerp(0.028, 1.12, Math.pow(n, 1.7)), q = Q(0, 0, lerp(80, 64, n)); W.view({yaw: 22, pitch: 12, dist: 20, at: [540, 830], fov: 30}); W.reset(); W.straw(V(0, 0, 0), Math.max(0.03, R), q);
    const ax = V(0, 1, 0).applyQuaternion(q), a = up(t, p.eRound - 0.5, 0.4); if (a > 0.02) { const th = (t - p.eRound) * 2.6, e1 = V(1, 0, 0).applyQuaternion(q), e2 = V(0, 0, 1).applyQuaternion(q), ring = []; for (let i = 0; i <= 90; i++) { const u = i / 90 * 6.2832; ring.push(e1.clone().multiplyScalar(Math.cos(u)).addScaledVector(e2, Math.sin(u)).multiplyScalar(R * 1.05)); } W.polyline(ring, 7, '#5BA8F0', 0.9 * a); const v = e1.clone().multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th)).multiplyScalar(R * 1.12); W.ball(v, 0.13 * a, '#5BA8F0', {rough: 0.4}); }
    W.draw(stage, {rect: FULL, dof: 0.15}); tag(stage, V(0, 1.9, 0), n < 0.4 ? '멀리서는 선' : '가까이 가면 둘레', x * (n < 0.4 ? 1 - smooth(n / 0.35) : smooth((n - 0.5) / 0.3)), {size: 34, dy: 0}); K.notePlate(stage, '말린 차원을 빗댄 그림', 540, NOTE_Y, {alpha: up(t, p.eRound, 0.5)}); }
  scrim(stage);
  const nA = up(t, p.e14 + 0.1, 0.3) * (1 - up(t, p.eSp - 0.45, 0.3)), nD = hyperG(p, t).filter(v => v > 0.5).length; K.bigNumber(stage, `${Math.max(1, nD)}차원`, 540, 520, {alpha: nA, size: 118, color: nD > 4 ? PAL.warmHi : PAL.ink});
  const L4 = up(t, p.eSp - 0.1, 0.35) * (1 - x), L6 = up(t, p.eSix - 0.1, 0.35) * (1 - x); if (L4 > 0.02) { K.midBand(stage.ctx, 400, 690, 0.8 * L4); K.bigNumber(stage, '4', 330, 520, {alpha: L4, size: 104, color: PAL.ink, sub: '공간 3 + 시간 1'}); } if (L6 > 0.02) { K.uText(stage, '+', 540, 520, {role: 'display', weight: 700, size: 70, color: PAL.muted, align: 'center', alpha: L6}); K.bigNumber(stage, '6', 750, 520, {alpha: L6, size: 104, sub: '아주 작게 말림'}); }
  K.notePlate(stage, '여섯 차원은 그릴 수 없어, 단면을 3차원으로 옮긴 그림', 540, NOTE_Y, {alpha: up(t, p.eCurl, 0.5) * (1 - x)}); K.notePlate(stage, 'n차원 정육면체를 평면에 옮긴 그림', 540, NOTE_Y, {alpha: win(t, p.eTm + 0.2, p.eSp - 0.3, 0.4)});
  K.headList(stage, t, [[p.e0, '치러야 할 값', '10차원이어야 맞는 식'], [p.e16 - 0.2, '', '안 보이는 까닭은 크기']]);
}

// ---- many: 말리는 방법마다 다른 우주 → 10의 500제곱 --------------------------------------------------------------------------------
const FIELD = (() => { const L = []; for (let k = 0; k < 9; k++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const id = L.length, h = m => W.hash(id * 5 + m, 41); L.push({v: V((i + (((j + k) % 2) ? 0.5 : 0)) * 2.45 + 0.35 * (h(1) - 0.5), (j + ((k % 2) ? 0.5 : 0)) * 2.45 + 0.35 * (h(2) - 0.5), -k * 3.6 - 1.0 * h(3)), n: 3 + Math.floor(h(4) * 4), al: 0.2 + 1.3 * h(5), y: 0.6 + 0.6 * h(6), r: [h(7) * 360, h(8) * 360], id}); } return L; })();
function many(stage, t, p0, ctx) {
  const p = P(ctx), x = ez(t, p.f18 - 0.7, p.f18 + 1.6), hop = t < p.fWhich ? -1 : Math.floor((t - p.fWhich) / 0.42), aS = 0.8 + 0.9 * Math.sin((t - p.fWay) * 1.1) * up(t, p.fWay - 0.2, 0.6);
  W.view({yaw: 10 * Math.sin((t - p.f0) * 0.25), pitch: 6, dist: lerp(9.2, 15.5, x), at: [540, 850], fov: 38, target: V(0, 0, 0)}); W.reset();
  const nn = 5; W.cy(V(0, 0, 0.0), lerp(0.98, 0.54, x), {n: nn, alpha: aS, y: 0.95, res: 20, q: Q(12 + 9 * t, 30 + 16 * t, 0), dim: 1 - 0.45 * x * (hop >= 0 ? 1 : 0)});
  const dz = 1.1 * Math.max(0, t - p.f18), hz = 1.1 * Math.max(0, p.fWhich + hop * 0.42 - p.f18), near = hop < 0 ? [] : FIELD.filter(f => { const z = f.v.z + hz; return z > -5.2 && z < 0.8 && Math.abs(f.v.x) < 2.0 && f.v.y > -0.9 && f.v.y < 1.5 && Math.hypot(f.v.x, f.v.y, z) > 1.7; }); let mark = null;
  if (x > 0.02) for (const f of FIELD) { let z = f.v.z + dz; if (z > 3.4) z -= 32.4; const v = V(f.v.x, f.v.y, z); if (Math.hypot(v.x, v.y, v.z) < 1.5) continue; const a = smooth(x * 1.6 - Math.abs(z) * 0.03) * smooth((3.4 - z) / 1.6); if (a < 0.03) continue; const far = clamp(-z / 26), hot = hop >= 0 && near.length && near[(hop * 11 + 5) % near.length].id === f.id; if (hot) mark = v; W.cy(v, 0.52 * a * (hot ? 1.12 : 1), {n: f.n, alpha: Math.round(f.al * 10) / 10, y: Math.round(f.y * 5) / 5, res: z > -4 ? 10 : z > -13 ? 6 : 3, q: Q(f.r[0] + 12 * t, f.r[1] + 15 * t, 0), dim: (hop >= 0 && !hot ? 0.34 : 1) * (1 - 0.82 * far)}); }
  W.draw(stage, {rect: FULL, dof: 0.35, focus: lerp(9.2, 15.5, x)}); scrim(stage);
  if (mark) { const [mx, my] = W.project(mark), [ex, ey] = W.project(mark.clone().add(V(0, 0.78, 0))), R = Math.hypot(ex - mx, ey - my), k = 1 + 0.35 * Math.pow(1 - clamp(((t - p.fWhich) / 0.42 - hop) / 0.5), 2), c = stage.ctx; c.save(); c.strokeStyle = 'rgba(10,10,12,0.7)'; c.lineWidth = 13; c.beginPath(); c.arc(mx, my, R * k, 0, 7); c.stroke(); c.strokeStyle = '#FF9A4A'; c.lineWidth = 7; c.beginPath(); c.arc(mx, my, R * k, 0, 7); c.stroke(); c.restore(); K.tagBox(stage, '우리 우주?', clamp(mx, 150, 930), my - R * k - 34, {size: 34, color: PAL.warm}); }
  const nb = up(t, p.fN - 0.1, 0.4) * (1 - up(t, p.f19 - 0.2, 0.4)); if (nb > 0.02) { withAlpha(stage.ctx, nb, () => K.midBand(stage.ctx, 660, 1010, 0.75)); K.unlitRect(stage, 200, 720, 700, 230, nb); withAlpha(stage.ctx, nb, () => { stage.text('10', 505, 832, {role: 'display', weight: 700, size: 190, color: PAL.warmHi, align: 'right', ...K.so}); stage.text('500', 520, 768, {role: 'display', weight: 700, size: 104, color: PAL.warmHi, align: 'left', ...K.so}); stage.text('가지라는 어림', 540, 955, {size: 36, weight: 700, color: PAL.ink, align: 'center', ...K.so}); }); }
  K.notePlate(stage, '우주의 원자를 모두 세어도 10의 80제곱 개 안팎', 540, NOTE_Y, {alpha: win(t, p.fN + 0.9, p.f19 - 0.1), size: 30, color: PAL.ink});
  K.headList(stage, t, [[p.f0, '', '말리는 방법마다 다른 우주'], [p.f18 - 0.2, '', '가능한 우주가 너무 많다'], [p.f19 - 0.2, '', '어느 것이 우리 우주일까']]);
}

// ---- scale: 끈 = 머리카락 굵기 → 원자 = 우리은하 ---------------------------------------------------------------------------------------
function span(stage, x0, x1, y, a, s, col) { if (a < 0.02) return; const c = stage.ctx; withAlpha(c, a, () => { line(c, [[x0, y], [x1, y]], col, 4); line(c, [[x0, y - 14], [x0, y + 14]], col, 4); line(c, [[x1, y - 14], [x1, y + 14]], col, 4); }); K.tagBox(stage, s, (x0 + x1) / 2, y, {alpha: a, size: 32, color: col}); }
function scaleS(stage, t, p0, ctx) {
  const p = P(ctx), g = ez(t, p.g21, p.gHair + 0.5), x = ez(t, p.gAtom - 1.0, p.gAtom + 0.3);
  if (x < 0.99) { const z = Math.exp(-3.2 * x); W.view({yaw: 8, pitch: 9, dist: 16 / z, at: [540, 850], fov: 30}); W.reset(); const ha = smooth((t - p.g21) / 0.8); if (ha > 0.02) W.hair(V(lerp(-7, -1.32, ez(t, p.g21, p.g21 + 1.1)), 0, 0), 0.92, {q: Q(0, 20, -7)});
    const sh = ez(t, p.g0 - 0.2, p.gHow + 0.7), R = g > 0 ? lerp(0.05, 0.86, g) : lerp(1.7, 0.05, sh), c = V(lerp(0, 1.32, g), 0, 0.5), q = Q(-10, 14, 0); if (g > 0.3 || sh < 0.7) trail(c, R, MIX(2), t, q, '#C9743A', Math.max(g, 1 - sh)); loop(c, R, Math.max(0.006, 0.072 * R), MIX(2), t, q, {}); W.draw(stage, {rect: FULL, dof: 0.15}); const la = up(t, p.gHair + 0.1, 0.35) * (1 - x); tag(stage, c, '끈', la, {dy: 0, size: 36}); const [hx, hy] = W.project(V(-1.32, 0, 0)); K.tagBox(stage, '머리카락', hx, hy, {alpha: la, size: 36, color: PAL.border}); K.notePlate(stage, '끈이 플랑크 길이쯤이라고 짐작할 때', 540, NOTE_Y, {alpha: la}); if (x > 0) withAlpha(stage.ctx, x, () => rect(stage.ctx, 0, 0, 1080, 1920, 0, '#1C1B1F')); }
  if (x > 0.01) { W.view({yaw: 0, pitch: 24, dist: 20 + 26 * (1 - ez(t, p.gAtom - 0.6, p.gAtom + 1.4)), at: [540, 830], fov: 30}); W.reset(); W.atomCloud(V(0, 1.12, 0), 1.62, x, 0.12 * t); const gg = up(t, p.gGal - 0.5, 0.8); if (gg > 0.01) W.galaxy(V(0, -1.36, 0), 1.72, Q(8, 10 + 3 * (t - p.gAtom), 0), gg); W.draw(stage, {rect: FULL, dof: 0});
    const la = up(t, p.gAtom + 0.2, 0.4), lg = up(t, p.gGal, 0.4), [, ay] = W.project(V(0, 1.12, 0)), [, gy] = W.project(V(0, -1.55, 0)); tag(stage, V(-2.05, 1.05, 0), '원자 하나', la, {dy: -150, color: PAL.cool, size: 34, x0: 150}); tag(stage, V(-2.05, -1.36, 0), '우리은하', lg, {dy: -110, color: PAL.warm, size: 34, x0: 150}); K.notePlate(stage, '끈을 머리카락 굵기로 키웠을 때의 크기 비교', 540, NOTE_Y, {alpha: up(t, p.gGal + 0.4, 0.5)}); }
  scrim(stage); K.headList(stage, t, [[p.g0, '', '끈은 얼마나 작을까'], [p.gAtom - 0.3, '끈이 머리카락 굵기라면', '원자는 우리은하만 하다']]);
}

// ---- collider: 가속기 터널. 빛 뭉치가 달려가고, 필요한 에너지는 천조 배 ------------------------------------------------------------------
function collider(stage, t, p0, ctx) {
  const p = P(ctx), s = 0.55 * (t - p.h0), th0 = s / 60; const eye = W.onRing(th0, -0.95, 0.55), look = W.onRing(th0 + 0.15, 0.05, -0.12), d = eye.clone().sub(look), L = d.length();
  W.view({yaw: Math.atan2(d.x, d.z) / W.D2R, pitch: Math.asin(d.y / L) / W.D2R, target: look, dist: L, at: [520, 850], fov: 50}); W.reset(); W.tunnel();
  for (let k = 0; k < 3; k++) { const u = ((t * 0.85 + k / 3) % 1), th = th0 + 0.0 + 0.62 * u; for (let i = 0; i < 16; i++) { const v = W.onRing(th - i * 0.0035, W.BEAM.x, W.BEAM.y + 0.66); W.dot(v, 0.09 * (1 - i / 18), '#FF9A4A', 0.55 * (1 - i / 16)); } }
  W.draw(stage, {rect: FULL, dof: 0.12, focus: 9}); scrim(stage);
  const a = up(t, p.hNow - 0.1, 0.35), b = up(t, p.hX - 0.2, 0.4); if (a > 0.02) withAlpha(stage.ctx, a, () => K.midBand(stage.ctx, 430, 780, 0.72)); K.uText(stage, '지금 가장 센 가속기', 540, 500, {size: 36, weight: 700, color: PAL.ink, align: 'center', alpha: a, ...K.so}); K.bigNumber(stage, '× 1,000,000,000,000,000', 540, 610, {alpha: b, size: 70}); K.uText(stage, '약 천조 배', 540, 700, {size: 46, weight: 700, color: PAL.warmHi, align: 'center', alpha: b, ...K.so});
  K.headList(stage, t, [[p.h0, '', '직접 볼 수 있을까']]);
}

// ---- partner: 짝 입자(빈자리) → 지금 가속기가 닿는 높이 위에 있을 수도 ----------------------------------------------------------------------
function partner(stage, t, p0, ctx) {
  const p = P(ctx), g = up(t, p.iPair - 0.3, 0.6), hv = ez(t, p.iHeavy - 0.6, p.iHeavy + 1.0), pl = up(t, p.i25 + 0.2, 0.8); const X = [-1.75, 0, 1.75], N = ['전자', '쿼크', '빛 알갱이'], C = ['#5BA8F0', '#C0673F', '#D9B25A'], y0 = -1.32;
  W.view({yaw: -20 + 2.5 * (t - p.i0), pitch: 12, dist: 20, at: [540, 850], fov: 30}); W.reset();
  X.forEach((x, i) => { W.ball(V(x, y0, 0), 0.56, C[i], {rough: 0.5}); const y = lerp(0.42, 1.88, hv) + 0.04 * Math.sin(t * 2 + i); if (g > 0.02) { W.ball(V(x, y, 0), 0.56 * g, '#CFCAC2', {a: 0.13 * g, rough: 0.9}); for (let k = 0; k < 14; k++) { const L = []; for (let q = 0; q <= 5; q++) { const u = (k + q / 9) / 14 * 6.2832 + t * 0.35; L.push([Math.cos(u) * 0.58, Math.sin(u) * 0.58]); } const f = L.map(([a, b]) => V(x + a * 0.985, y + b, a * 0.25)); W.polyline(f, 4, '#CFCAC2', 0.85 * g); } const D = []; for (let q = 0; q <= 20; q++) D.push(V(x, lerp(y0 + 0.72, y - 0.74, q / 20), 0)); W.polyline(D, 2.5, '#CFCAC2', 0.35 * g); } });
  if (pl > 0.02) { const yP = 0.68, a = pl; W.box(V(0, yP, 0), [6.6 * pl, 0.05, 3.0], '#4E77A8', {a: 0.42 * a, rough: 0.5}); }
  // 거울(초대칭): 아래 입자마다 위쪽에 짝이 비친다는 가정
  const mr = win(t, p.i23 + 0.5, p.i24 - 0.3, 0.6); if (mr > 0.02) { const yM = (y0 + 0.42) / 2, w = 2.9 * smooth((t - p.i23 - 0.4) / 0.9); W.glowline([V(-w, yM, 0), V(0, yM, 0), V(w, yM, 0)], 5, '#A9D2FA', 0.8 * mr); }
  // 빈자리를 훑는 탐색: 지나가도 아무것도 없다
  const sw = (t - (p.i24 - 0.1)) / 1.5, sa = win(t, p.i24 - 0.15, p.i25 - 0.35, 0.3); if (sa > 0.02) { const u = Math.abs(((sw + 1) % 2 + 2) % 2 - 1), xs = lerp(-2.75, 2.75, easeInOut(u)); for (const [w, a] of [[46, 0.10], [22, 0.18], [7, 0.9]]) W.glowline([V(xs, -0.42, 0.1), V(xs, 0.42, 0.1), V(xs, 1.26, 0.1)], w, '#5BA8F0', v => a * sa * Math.sin(Math.PI * (0.04 + 0.92 * v))); }
  W.draw(stage, {rect: FULL, dof: 0.08}); scrim(stage); tag(stage, V(2.0, (y0 + 0.42) / 2, 0), '초대칭', mr, {dy: 0, size: 30, color: PAL.cool, x1: 940});
  X.forEach((x, i) => { tag(stage, V(x, y0, 0), N[i], up(t, p.i23 + 0.4 + i * 0.15, 0.35), {dy: 0, size: 28, color: PAL.border, x0: 90, x1: 980}); const y = lerp(0.42, 1.88, hv) + 0.04 * Math.sin(t * 2 + i), [a, b] = W.project(V(x, y, 0)); if (g > 0.02) K.uText(stage, '?', a, b, {role: 'display', weight: 700, size: 78, color: PAL.ink, align: 'center', alpha: g * 0.9, ...K.so}); });
  tag(stage, V(0, 0.68, 1.5), '지금 가속기가 닿는 곳', pl, {dy: 34, size: 30, color: PAL.cool}); const nz = win(t, p.iNone - 0.2, p.i25 - 0.2, 0.3); K.bigNumber(stage, '발견 0', 540, 500, {alpha: nz, size: 104});
  K.headList(stage, t, [[p.i0, "'초'는 초대칭에서", '입자마다 짝이 있다는 가정'], [p.i24 - 0.2, '', '짝 입자는 아직 없다'], [p.i25 - 0.1, '', '너무 무거워서일 수도']]);
}

// ---- test: 검출기. 중간에 사라지는 자취 ------------------------------------------------------------------------------------------------
const TRK = [[200, 0.05, 3.0, 0.22], [238, -0.09, 3.0, -0.15], [276, 0.12, 3.0, 0.18], [318, -0.05, 3.0, -0.2], [352, 0.08, 3.0, 0.12], [20, -0.11, 3.0, -0.12]];
function test(stage, t, p0, ctx) {
  const p = P(ctx), z = ez(t, p.jFound - 1.0, p.jFound + 0.8), q = Q(16, -20 + 5 * Math.sin((t - p.j0) * 0.3), 0); W.view({yaw: 0, pitch: 0, dist: lerp(22, 17.5, z), at: [540, lerp(850, 905, z)], fov: 30, target: V(0, 0, 0)}); W.reset(); const f = W.detector(V(0, 0, 0), 0.98, q);
  const zf = 1.9, on = v => f(v.clone().add(V(0, 0, zf))), T = 1.9, n = Math.floor((t - p.j0) / T), age = (t - p.j0) - n * T;
  W.ball(on(V(0, 0, 0)), 0.07, '#FFD9A8', {em: '#FF8A3A', emi: 2}); const near = t > p.jFound - 0.3;
  TRK.forEach((k, i) => { const j = (i + n * 2) % TRK.length, a0 = k[0] + 17 * (W.hash(n, i) - 0.5), r = 3.0 * easeOut(clamp(age / 0.55)), al = smooth((T - age) / 0.5) * (near ? 0.35 : 0.85); if (r > 0.05 && al > 0.02) W.glowline(W.trackPts(a0, k[1] * (n % 2 ? 1 : -1), r, 0).map(on), 7, '#FF9A4A', al); });
  const dp = on(V(0, 0, 0)); let end = null; if (near) { const u = easeOut(clamp((t - p.jFound + 0.2) / 0.8)), pts = W.trackPts(112, 0.03, 1.36 * u, 0).map(on); W.glowline(pts, 12, '#8EC3F5', 1); end = pts.at(-1); if (u > 0.95) { const D = W.trackPts(112, 0.03, 2.75, 0).map(on).slice(30); for (let i = 0; i + 1 < D.length; i += 3) W.polyline([D[i], D[i + 1]], 5, '#A9D2FA', 0.7); W.halo(end, 0.16 + 0.03 * Math.sin(t * 5), 5, '#A9D2FA', 0.95); } }
  W.draw(stage, {rect: FULL, dof: 0.1}); scrim(stage); if (end) tag(stage, end, '중간에 사라지는 자취', up(t, p.jFound + 0.7, 0.4), {dy: 4, dx: 235, color: PAL.cool, size: 32, x1: 800});
  K.notePlate(stage, '다섯 입자 묶음, 지금 아는 끈 모형에는 없음', 540, NOTE_Y, {alpha: up(t, p.jShake - 0.2, 0.5)});
  K.headList(stage, t, [[p.j0, '비판하는 물리학자들', '시험할 수 없으면 과학일까'], [p.j27 - 0.2, '', '이론을 흔들 입자 찾기']]);
}

// ---- close: 찾지 않은 중력이 저절로 나온 떨림 → 확인되기 전까지는 가설 -----------------------------------------------------------------------
function close(stage, t, p0, ctx) {
  const p = P(ctx), g = ez(t, p.zHyp - 1.6, p.zHyp + 0.5) * 0.85, x = ez(t, p.z29 - 0.7, p.z29 + 0.35), q = Q(-6, 0, 0);
  W.view({yaw: 16 * x + 1.6 * (t - p.z0), pitch: lerp(6, 26, x), dist: lerp(13, 21, x), at: [540, lerp(860, 905, x)], fov: lerp(46, 30, x), target: V(0, 0, 0)}); W.reset();
  // 까닭 둘: 끈은 한없이 작고(고리가 점으로), 말리는 모양은 너무 많다
  if (x < 0.98) { const sh = ez(t, p.z0 - 0.1, p.zSmall + 0.35), R = lerp(1.5, 0.035, sh) * (1 - x), mny = ez(t, p.zMany - 1.3, p.zMany + 0.3); if (R > 0.03) { trail(V(0, 0, 0), R, MIX(1), t, Q(-20, 24, 0), '#C9743A', 1 - sh); loop(V(0, 0, 0), R, 0.016 + 0.07 * (1 - sh) * (1 - x), MIX(1), t, Q(-20, 24, 0), {}); } W.dot(V(0, 0, 0), 0.16, '#FF9A4A', 0.6 * sh * (1 - x));
    if (mny > 0.02) for (const f of FIELD) { if (f.id % 2) continue; const v = V(f.v.x, f.v.y, f.v.z * 0.8 + 0.6 * (t - p.z0) - 1), r = Math.hypot(v.x, v.y); if (r < 1.7 || v.z > 3) continue; const a = smooth(mny * 1.8 - r * 0.09 + v.z * 0.02) * (1 - x), far = clamp(-v.z / 24); if (a < 0.03) continue; W.cy(v, 0.50 * a, {n: f.n, alpha: Math.round(f.al * 10) / 10, y: Math.round(f.y * 5) / 5, res: v.z > -4 ? 9 : v.z > -12 ? 6 : 3, q: Q(f.r[0] + 12 * t, f.r[1] + 15 * t, 0), dim: 0.62 * (1 - 0.8 * far)}); } }
  if (x > 0.02) { const dn = ez(t, p.z30 - 0.7, p.z30 + 0.5), c = V(0, 0.75 - 0.27 * dn, 0), RR = (1.42 - 0.2 * dn) * x, H = ripple(t, p.zGrav - 0.9, 0.28); W.sheet(H, {y: -1.30, a: x}); trail(c, RR, M2, t, q, '#4E86C0', x * (1 - g)); loop(c, RR, 0.092, M2, t, q, {cool: 1, grey: g, a: x}); }
  W.draw(stage, {rect: FULL, dof: 0.1 + 0.15 * (1 - x)}); tag(stage, V(0, 0, 0), '끈', up(t, p.zSmall + 0.2, 0.3) * (1 - x), {dx: 62, dy: -44, size: 34}); const cl = up(t, p.z30 - 0.1, 0.6); scrim(stage, 1 - cl, 1);
  K.headList(stage, t, [[p.z0, '증거가 없는 까닭', '너무 작고, 너무 많다'], [p.z29 - 0.2, '놓지 못하는 까닭', '저절로 나온 중력']], 1 - cl); K.closing(stage, cl, up(t, p.z30 + 0.4, 0.5), 270);
}

export const scenes = {hook, point, notes, graviton, smooth: smoothS, dims, many, scale: scaleS, collider, partner, test, close};
