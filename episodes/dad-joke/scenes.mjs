// 아재개그 — 장면. 시각은 plan.mjs 에서 온다. 무대는 모두 three.js 3D(world3d.mjs), 2D 는 글·이름표·자막뿐.
// 사슬: 한 소리 → 뜻이 둘로 갈라진다 → 뇌에서 둘이 함께 켜진다 → 뜻을 고르는 자리와 보상 자리가 활발해진다 → 어떤 유머가 끌리는지는 나이대마다 조금씩 다르다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, SH} from './plan.mjs';
import {PHOTO, photo, RAIN, framed} from './photos.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, rect, withAlpha, rgba} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.vec, PI = Math.PI;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.46}};
export const events = [];
const P = ctx => plan(ctx.tl), up = (t, a, d = 0.5) => smooth((t - a) / d), win = (t, a, b, d = 0.35) => up(t, a, d) * (1 - up(t, b, d)), ez = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const pop = (t, a, d = 0.32) => { const q = clamp((t - a) / d); return q <= 0 ? 0 : 1 + 0.12 * Math.sin(q * PI) * (1 - q) - (1 - q) ** 3; };
const WARM = '#E07A34', COOL = '#5B9BD8', GREY = '#B9B2A4', FLOOR = '#24262C';
const big = (stage, s, x, y, size, color, a = 1, o = {}) => { if (a > 0.01) withAlpha(stage.ctx, a, () => K.uText(stage, s, x, y, {role: 'display', weight: 700, size, color, align: 'center', shadow: 'rgba(0,0,0,0.92)', shadowBlur: 24, maxWidth: 1000, ...o})); };
const tag = (stage, v, s, a = 1, o = {}) => { const [x, y] = W.project(v); K.tagBox(stage, s, x + (o.dx || 0), y + (o.dy || 0), {alpha: a, size: o.size || 34, color: o.color || PAL.border, ink: o.ink}); };
/** 3·2·1: 숫자 하나씩 커졌다 스러지고, 둘레의 고리가 남은 시간을 보인다 */
function countdown(stage, t, c, x, y, k = 1) { for (let i = 0; i < 3; i++) { const a = win(t, c[i] - 0.05, c[i + 1] - 0.03, 0.09); if (a < 0.01) continue; const q = clamp((t - c[i]) / (c[i + 1] - c[i])), cx = stage.ctx; big(stage, String(3 - i), x, y + 6, 190 * k * (1.12 - 0.12 * easeOut(q)), PAL.ink, a);
  withAlpha(cx, a, () => { cx.lineCap = 'round'; cx.lineWidth = 8; cx.strokeStyle = 'rgba(255,255,255,0.14)'; cx.beginPath(); cx.arc(x, y, 146 * k, 0, 6.2832); cx.stroke(); cx.strokeStyle = PAL.warm; cx.beginPath(); cx.arc(x, y, 146 * k, -PI / 2, -PI / 2 + 6.2832 * (1 - q)); cx.stroke(); }); } }
const floor = (y, r = 3.6, z = 0) => W.cyl(V(0, y - 0.16, z), V(0, y, z), r, FLOOR, {rough: 0.95});

// ---- hook: 반성문을 영어로 하면? → 글로 벌 --------------------------------------------------------------------------------------
function hook(stage, t, p0, ctx) {
  const p = P(ctx), A = ez(t, p.a1, p.a1 + 0.5), y0 = -1.72;
  W.view({yaw: -6 + 2.2 * t, pitch: 18, at: [540, 960], dist: 20}); W.reset(); floor(y0, 3.5);
  // 반성문은 한 장으로 끝나지 않는다: 다 쓴 장이 앞 바닥으로 떨어져 쌓이고 새 장이 올라온다. 지구본이 돈다. 답이 나오면 둘이 나란히 선다
  const G = ez(t, p.c1[0] - 0.15, p.c1[0] + 0.45); W.globe(V(1.35, lerp(-0.02, 0.28, G), lerp(-0.7, 0.1, G)), lerp(0.92, 1.15, G), 100 + 74 * t);   // 답을 세는 동안 지구본이 앞으로 나온다
  const last = Math.max(1, Math.floor((p.a1 - 0.35) / SH)), k = Math.min(last, Math.floor(t / SH)), u = t / SH - k, C0 = V(lerp(-0.95, -1.32, A), -0.02, 0.25), s0 = lerp(1.06, 0.94, A), R0 = [-0.2, 0.32, 0.03];
  const fall = i => { const q = clamp((t - i * SH) / 0.62), e = easeInOut(q), [x, z, rz] = [[-0.95, 1.5, 0.35], [0.75, 1.75, -0.4], [-0.05, 1.3, 0.12], [-1.2, 1.0, -0.2]][(i - 1) % 4]; return W.sheet(V(lerp(C0.x, x, e), lerp(C0.y, y0 + 0.03 + 0.035 * i, e * e) + 0.55 * Math.sin(PI * e), lerp(C0.z, z, e) + 1.6 * Math.sin(PI * e)), lerp(s0, 0.8, e), [lerp(R0[0], -PI / 2, e), lerp(R0[1], 0, e), lerp(R0[2], rz, e)], 1); };
  for (let i = 1; i <= k; i++) fall(i);
  const rise = k ? easeOut(clamp((t - k * SH - 0.1) / 0.45)) : 1, ink = k === last ? Math.min(0.9, 0.12 + 0.3 * u) : lerp(k ? 0.1 : 0.4, 1, clamp(u / 0.92));
  const e = W.sheet(V(C0.x, lerp(C0.y - 0.9, C0.y, rise), lerp(C0.z - 0.9, C0.z, rise)), s0 * lerp(0.7, 1, rise), R0, ink);
  const lift = k ? Math.sin(PI * clamp(u / 0.62)) : 0; e.add(V(1.0, 0.3, 1.5).multiplyScalar(lift));   // 장을 넘기는 동안 연필은 비켜 있다
  W.pencil(e, 0.98, V(1.0 + 0.05 * Math.sin(t * 23), 1, 0.62 + 0.05 * Math.sin(t * 17)));
  W.draw(stage, {rect: [0, 280, 1080, 1260], feather: [60, 300]});
  const m = ez(t, p.q1 - 0.15, p.q1 + 0.12);
  if (m < 1) { const c = stage.ctx, a = 1 - m, T = K.POSTER; big(stage, T.q[0], 540, T.qy, T.QS, '#FFFFFF', a); big(stage, T.a, 540, T.ay, T.AS, PAL.warm, a, {tracking: -4}); }
  countdown(stage, t, p.c1, 540, 470);
  const q = pop(t, p.a1), g = 26 * ez(t, p.a1 + 0.25, p.a1 + 0.7); if (q > 0) { big(stage, '글로', 540 - 118 - g, 460, 196 * q, PAL.warm); big(stage, '벌', 540 + 190 + g, 460, 196 * q, PAL.ink); }
}

// ---- rain: 비의 매니저는? → 비만 관리 --------------------------------------------------------------------------------------------
function rain(stage, t, p0, ctx) {
  const p = P(ctx), A = ez(t, p.a2, p.a2 + 0.45), X = RAIN ? lerp(6, 0, easeOut(clamp((t - p.a2 + 0.1) / 0.36))) : 0, y = -1.55, bob = 0.03 * Math.sin(t * 2.4);
  W.view({yaw: -10 + 2.5 * (t - p.r0), pitch: 14, at: [540, 960], dist: 20}); W.reset(); floor(y - 0.29, 3.3);
  // 사진이 있는 판(A): 물음과 초읽기 동안은 사진만 보이고, 사진이 완전히 사라진 뒤에 체중계와 구름이 옆에서 들어온다. 사진 속 사람과 체중계가 한 화면에 있지 않게 한다
  if (RAIN && t < p.a2 - 0.1) { W.draw(stage, {rect: [0, 280, 1080, 1260], feather: [60, 300]}); const f = 1 - up(t, p.a2 - 0.34, 0.2); framed(stage, RAIN, 540, 690, 850, f); big(stage, '비의 매니저는?', 540, 352, 100, PAL.ink, f); countdown(stage, t, p.c2, 540, 1094, 0.72); return; }
  W.weigh(V(X, y, 0), 1.02, lerp(0.22, 0.9, A) + 0.012 * Math.sin(t * 9) * (1 - A));
  // 사진이 없는 판(B): 비구름이 민무늬 검은 비니를 쓰고 있다(구름과 한 몸으로 움직인다)
  const cy = lerp(0.3, y + 0.62, A) + bob * (1 - A), s = 1.16, C = V(X, cy, -0.25); W.cloud(C, s); if (!RAIN) W.hat(C, s); if (A > 0.55) W.tape(C, s * lerp(1.35, 1, smooth((A - 0.55) / 0.45)));
  // 비: 구름 밑에서 떨어져 발판에 닿는다
  if (!RAIN && A < 0.9) for (let i = 0; i < 46; i++) { const u = (i * 0.618) % 1, v = (i * 0.381) % 1, f = ((t * 1.25 + i * 0.137) % 1), Y = lerp(cy - 0.45, y + 0.05, f * f * 0.55 + f * 0.45); if (Y > cy - 0.42) continue; W.drop(V((u - 0.5) * 2.7, Y, -0.2 + (v - 0.5) * 1.2), 0.095 * (1 - A)); }
  W.draw(stage, {rect: [0, 280, 1080, 1260], feather: [60, 300]});
  const qa = win(t, p.r0 - 0.2, p.c2[0] - 0.05, 0.2); if (!RAIN) { big(stage, '비의 매니저는?', 540, 400, 108, PAL.ink, qa); countdown(stage, t, p.c2, 540, 412, 0.76); } else if (t < p.c2[3]) countdown(stage, t, p.c2, 540, 1094, 0.72);
  const q = pop(t, p.a2), g = 20 * ez(t, p.a2 + 0.25, p.a2 + 0.7); if (q > 0) { big(stage, '비만', 540 - 170 - g, 460, 176 * q, PAL.warm); big(stage, '관리', 540 + 170 + g, 460, 176 * q, PAL.ink); }
}

// ---- sea: 새우 대 고래 → 새우는 깡, 고래는 밥 ----------------------------------------------------------------------------------------
// 답이 나오면 모형 둘은 위로 물러나고, 사용자가 준 두 제품 사진(원본 그대로)이 말에 맞춰 앞에 놓인다: "깡" → 새우깡, "밥" → 고래밥
function sea(stage, t, p0, ctx) {
  const p = P(ctx), A = ez(t, p.bb - 0.45, p.bb + 0.25), B = ez(t, p.a3, p.a3 + 0.5), D = ez(t, p.kk - 0.45, p.kk + 0.15), sway = Math.sin(t * 2.1);
  W.view({yaw: lerp(8, 0, B) - 0.4 * (t - p.w0), pitch: 11, at: [540, lerp(930, 640, D)], dist: lerp(20, 26, D)}); W.reset(); floor(lerp(-2.05, -3.95, D), lerp(3.5, 4.3, D));
  const push = 0.12 * Math.max(0, Math.sin(t * 5.2)) * (1 - B);
  W.shrimp(V(lerp(lerp(-1.42, -1.5, B), -1.95, D) + push, lerp(lerp(-0.35, 0.02, B), 0.06, D) + 0.05 * sway, 0.2), lerp(lerp(0.62, 0.82, B), 0.76, D), PI - 0.3, -0.05 * sway);
  if (A > 0.01) W.bowl(V(1.72, lerp(-2.6, -0.56, A), 0), 0.72 * lerp(0.6, 1, A));
  W.whale(V(lerp(lerp(1.2, 1.38, B), 1.72, D) - push, lerp(0.15 - 0.05 * sway, 0.33, A), 0), lerp(0.58, 0.44, A), 0.36, lerp(0.03 * sway, 0.1, A));
  W.draw(stage, {rect: [0, 280, 1080, 1260], feather: [60, 300]});
  const q = 1 - up(t, p.a3 - 0.3, 0.3); big(stage, '새우랑 고래랑 싸우면', 540, 372, 66, PAL.ink, q); big(stage, '누가 이길까?', 540, 486, 104, PAL.warm, q); big(stage, 'VS', 540, 640, 62, PAL.muted, q);
  big(stage, '새우 승', 540, 420, 120, PAL.warm, win(t, p.a3, p.kk - 0.3, 0.2)); const k = pop(t, p.kk), b = pop(t, p.bb);
  photo(stage, PHOTO.shrimp, 266, 1236, 440, k); photo(stage, PHOTO.whale, 772, 1236, 366, b);
  if (k > 0) big(stage, '깡', 266, 384, 158 * k, PAL.warm); if (b > 0) big(stage, '밥', 772, 384, 158 * b, PAL.ink);
}

// ---- 나이대 다섯 말과 마이크 ------------------------------------------------------------------------------------------------------
const AGES = ['10대', '20대', '30대', '40대', '50대+'], PX = i => (i - 2) * 1.12;
function crowd(stage, t, t0, only, lab) { // only(i) = 그 말에 불이 켜진 정도 0~1
  floor(-1.35, 3.5); W.mic(V(0.56, -1.35, 0.9), 0.52, 0.0, -0.1);
  for (let i = 0; i < 5; i++) { const o = only(i), z = -0.35 * Math.abs(i - 2) * -0.6 - 0.5, hop = 0.07 * o * Math.max(0, Math.sin(t * 7 + i)); W.pawn(V(PX(i), -1.35 + hop, z), 1.12, mix3('#77736B', WARM, o)); }
  const f = ((t - t0) * 0.55) % 1; for (let k = 0; k < 3; k++) { const q = (f + k / 3) % 1, R = 0.35 + 2.6 * q, a = Math.sin(PI * q) * 0.9, L = []; for (let j = 0; j <= 30; j++) { const th = lerp(0.16, 0.84, j / 30) * PI; L.push(V(0.56 * (1 - q) + Math.cos(th) * R, -0.18 + Math.sin(th) * R * 0.62, 1.2 - 1.2 * q)); } W.glowTube(L, 0.028, '#FF9A4A', a); }
}
const mix3 = (a, b, q) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], q)).toString(16).padStart(2, '0')).join(''); };
function ages(stage, t, p0, ctx) {
  const p = P(ctx); W.view({yaw: -9 + 2 * (t - p.k0), pitch: 16, at: [540, 960], dist: 20}); W.reset();
  const a = up(t, p.k1 - 0.3, 0.5); crowd(stage, t, p.k0, i => i > 2 ? 1 : 0); W.draw(stage, {rect: [0, 280, 1080, 1260], feather: [60, 300]});
  AGES.forEach((s, i) => tag(stage, V(PX(i), -1.35, 0.2), s, 1, {dy: 44, color: i > 2 ? PAL.warm : PAL.border}));
  big(stage, '아재개그에는 정말', 540, 372, 66, PAL.ink); big(stage, '아재만 웃을까?', 540, 486, 108, PAL.warm, a);
}
function close(stage, t, p0, ctx) {
  const p = P(ctx); W.view({yaw: 7 - 1.2 * (t - p.e0), pitch: 16, at: [540, 960], dist: 20}); W.reset();
  crowd(stage, t, p.e0, i => i > 2 ? 1 : up(t, p.e1 + 0.12 * (2 - i), 0.5)); W.draw(stage, {rect: [0, 280, 1080, 1260], feather: [60, 300]});
  AGES.forEach((s, i) => tag(stage, V(PX(i), -1.35, 0.2), s, 1, {dy: 44, color: PAL.warm})); K.closing(stage, up(t, p.e0 + 0.2, 0.5), up(t, p.e1, 0.6), 290);
}

// ---- split: 한 소리가 두 뜻으로 갈라진다 ------------------------------------------------------------------------------------------------
function split(stage, t, p0, ctx) {
  const p = P(ctx), A = ez(t, p.s8 + 1.2, p.s8 + 2.4), g = up(t, p.s9 - 0.1, 0.5), h = up(t, p.s9b - 0.1, 0.5);
  W.view({yaw: -8 + 0.9 * (t - p.s0), pitch: 9, at: [540, 800], dist: 20}); W.reset();
  const N = V(-0.75, 0, 0), amp = 0.17, wave = (a, b) => { const L = []; for (let i = 0; i <= 60; i++) { const q = i / 60, x = lerp(a, b, q); L.push(V(x, amp * Math.sin(x * 9 - t * 9) * Math.sin(PI * q) ** 0.6, 0)); } return L; };
  W.mic(V(-2.05, -1.02, 0), 0.62, -0.62); W.glowTube(wave(-2.0, N.x), 0.035, '#FF9A4A', 1);
  const br = (y, a, c) => { const L = [], q = A * a; for (let i = 0; i <= 40; i++) { const u = i / 40 * q; L.push(V(lerp(N.x, 0.62, u), y * smooth(u) + 0.10 * Math.sin(u * 16 - t * 9) * Math.sin(PI * u), 0)); } if (q > 0.03) W.glowTube(L, 0.032, c, 0.95); };
  br(1.2, 1, '#7CC0FF'); br(-1.25, 1, '#FF9A4A'); W.glowBall(N, 0.13, '#FFD9A8', 1);
  if (g > 0.02) W.globe(V(1.55, 1.25, 0), 0.76 * g, 127 + 14 * (t - p.s9)); if (h > 0.02) { const e = W.sheet(V(1.55, -1.32, 0), 0.6 * h, [-0.15, -0.28, 0.02], 0.3 + 0.12 * (t - p.s9b)); W.pencil(e, 0.72 * h, V(0.62 + 0.05 * Math.sin(t * 23), 1, 0.6)); }
  W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]});
  tag(stage, V(-1.45, 0.42, 0), '"글로벌"', 1, {dy: -26, size: 46, color: PAL.warm}); tag(stage, V(0.3, 1.35, 0), '세계적', g, {dx: -60, dy: -58, size: 38, color: PAL.cool}); tag(stage, V(0.3, -1.42, 0), '글로 받는 벌', h, {dx: -76, dy: 62, size: 38, color: PAL.warm});
  K.headList(stage, t, [[p.s0, '아재개그의 공통점', '한 소리, 두 뜻']]);
}

// ---- brain: 하나만 남는 보통 문장 ↔ 둘 다 살아 있는 말장난 → 왼쪽 앞부분 → 깊은 곳 -----------------------------------------------------------------
function brain(stage, t, p0, ctx) {
  const p = P(ctx), two = up(t, p.b11b - 0.3, 0.6), drop = up(t, p.b10b, 0.7) * (1 - two), f = 1 - up(t, p.b12 - 0.35, 0.5), hot = up(t, p.b12b - 0.2, 0.7) * (1 - 0.6 * up(t, p.b13b, 0.6)) * (0.88 + 0.12 * Math.sin(t * 5)), deep = up(t, p.b13b - 0.5, 0.9);
  const zoom = ez(t, p.b12 - 0.3, p.b12 + 0.8), s = lerp(1.18, 1.62, zoom); W.view({yaw: 0, pitch: 6, at: [540, lerp(960, 830, zoom)], dist: 20}); W.reset();
  const at = W.brain(V(0.1, 0, 0), s, lerp(0.62, 0.72, zoom) + 0.05 * Math.sin((t - p.b0) * 0.5), hot, lerp(1, 0.3, deep));
  const pulse = k => 0.85 + 0.15 * Math.sin(t * 6 + k);
  if (f > 0.02) [[-1.55, '#7CC0FF', 1, [-0.5, 0.7, 0.55]], [1.55, '#FF9A4A', 1 - drop * 0.94, [0.15, 0.85, 0.5]]].forEach(([x, c, a, to], k) => { const T = at(to), S0 = V(x, 2.0, 0.6), L = []; for (let i = 0; i <= 30; i++) { const q = i / 30; L.push(V(lerp(S0.x, T.x, q * q * (3 - 2 * q)), lerp(S0.y, T.y, q) + 0.03 * Math.sin(q * 20 - t * 9), lerp(S0.z, T.z, q))); } W.glowTube(L, 0.03, c, a * f * pulse(k)); W.glowBall(T, 0.24, c, a * f * pulse(k)); });
  if (deep > 0.02) { for (const [x, y, z, r] of [[-0.18, -0.02, 0.2, 0.2], [-0.18, -0.02, -0.2, 0.17], [-0.02, -0.24, 0.32, 0.13], [0.28, -0.3, 0, 0.15]]) W.glowBall(at([x, y, z]), r * s * 0.95, '#FF9A4A', deep * pulse(x * 9) * 0.62); }
  W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]});
  if (f > 0.02) { tag(stage, V(-1.55, 2.05, 0.6), '세계적', f, {dy: -44, size: 40, color: PAL.cool}); tag(stage, V(1.55, 2.05, 0.6), '글로 받는 벌', f * (1 - 0.7 * drop), {dy: -44, size: 40, color: PAL.warm}); }
  K.tagBox(stage, '뜻을 고르는 왼쪽 앞부분', 400, 1140, {alpha: up(t, p.b12b, 0.5) * (1 - deep), size: 38, color: PAL.warm}); K.tagBox(stage, '기쁨과 보상에 반응하는 깊은 곳', 460, 1140, {alpha: up(t, p.b13b, 0.5), size: 38, color: PAL.warm});
  K.headList(stage, t, [[p.b0, '보통 문장', '뜻 하나만 남는다'], [p.b11 - 0.1, '말장난', '두 뜻이 함께 살아 있다'], [p.b12 - 0.2, '2011년 영국, 뇌 촬영', '뜻을 고르는 곳이 더 활발'], [p.b13 - 0.1, '더 웃긴 농담일수록', '보상에 반응하는 곳도 활발']]);
  K.notePlate(stage, '뇌 속의 빛은 설명을 위한 그림', 540, 1222, {size: 27});
}

// ---- age: 독일 4,292명의 평균 점수(표 2의 값 그대로) ------------------------------------------------------------------------------------
const MID = [15, 18, 21, 24, 27, 30, 33.5, 38, 43, 48, 55], RES = [26.71, 25.56, 25.56, 26.04, 25.64, 26.33, 26.26, 26.27, 27.59, 27.70, 28.81], NON = [25.38, 25.63, 25.41, 25.26, 24.97, 24.36, 24.34, 24.18, 24.64, 22.74, 23.54];
function age(stage, t, p0, ctx) {
  const p = P(ctx), a1 = ez(t, p.g15 - 0.1, p.g15e - 0.6), a2 = ez(t, p.g16 - 0.1, p.g16e - 0.8), X = a => -2.15 + (a - 14) / 42 * 4.5, Y = v => -1.45 + (v - 22) / 8 * 3.3;
  W.view({yaw: -13 + 0.35 * (t - p.g0), pitch: 7, at: [555, 850], dist: 20}); W.reset(); W.plate(V(0.08, 0.1, -0.16), [5.2, 3.75, 0.14], '#2A2D35', {rough: 0.9});
  for (let v = 22; v <= 30; v += 2) W.box(V(0.1, Y(v), -0.07), [4.7, 0.014, 0.012], '#565B66'); for (const a of [20, 30, 40, 50]) W.box(V(X(a), 0.2, -0.07), [0.012, 3.3, 0.012], '#3D414B');
  const jump = win(t, p.g15b - 0.1, p.g16 - 0.1); if (jump > 0.02) W.box(V((X(38) + X(43)) / 2, 0.2, -0.075), [X(43) - X(38) + 0.2, 3.3, 0.02], '#5A3A26');
  // 조사에 답한 사람들: 나이 순서로 선 말 열한 개(나이대 열한 무리). 농담을 듣고 차례로 웃는다. 곡선이 그려지기 전에 물러난다
  const gone = 1 - ez(t, p.g15 - 0.6, p.g15 - 0.05); if (gone > 0.02) MID.forEach((a, i) => { const s = pop(t, p.g0 + 1.2 + i * 0.42, 0.4) * gone; if (s > 0.02) W.pawn(V(X(a), Y(22) + 0.02 + 0.22 * up(t, p.g14b + 1.6, 0.8) * Math.max(0, Math.sin(t * 6.2 - i * 0.75)) * (0.55 + 0.45 * ((i * 5) % 7) / 6), 0.34), (i < 7 ? 0.6 : 0.78) * s, mix3(COOL, WARM, i / 10)); });
  const curve = (D, q, c, z) => { if (q < 0.02) return; const n = q * (MID.length - 1), L = []; for (let i = 0; i <= n; i++) L.push(V(X(MID[i]), Y(D[i]), z)); const k = Math.floor(n), f = n - k; if (f > 0.02 && k < 10) L.push(V(lerp(X(MID[k]), X(MID[k + 1]), f), lerp(Y(D[k]), Y(D[k + 1]), f), z)); if (L.length > 1) for (let i = 1; i < L.length; i++) W.cyl(L[i - 1], L[i], 0.036, c, {rough: 0.5}); for (let i = 0; i <= n; i++) W.ball(L[i], 0.092, c, {rough: 0.4}); };
  curve(NON, a2, COOL, 0.1); curve(RES, a1, WARM, 0.16); W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]});
  for (const a of [20, 30, 40, 50]) { const [x, y] = W.project(V(X(a), Y(22), 0)); K.uText(stage, a + '세', x, y + 38, {size: 32, weight: 500, color: PAL.muted, align: 'center', ...K.so}); } for (const v of [24, 26, 28]) { const [x, y] = W.project(V(X(14), Y(v), 0)); K.uText(stage, String(v), x - 30, y, {size: 30, weight: 500, color: PAL.muted, align: 'right', ...K.so}); }
  { const [x, y] = W.project(V(X(14), Y(30), 0)); K.uText(stage, '웃김 점수', x - 6, y - 34, {size: 30, weight: 500, color: PAL.muted, align: 'left', ...K.so}); }
  tag(stage, V(X(26), Y(28.4), 0.2), '앞뒤가 딱 맞아떨어지는 유머', up(t, p.g15, 0.5), {dx: 20, color: PAL.warm, size: 34}); tag(stage, V(X(25), Y(23.2), 0.2), '끝까지 엉뚱한 유머', up(t, p.g16, 0.5), {color: PAL.cool, size: 34});
  K.headList(stage, t, [[p.g0, '1990년 독일', '14~66세, 4,292명'], [p.g15 - 0.1, '딱 맞아떨어지는 유머', '40대 초반에 크게 뛴다'], [p.g16 - 0.1, '엉뚱한 유머', '40대까지 낮아진다']]);
  K.notePlate(stage, '점수 축은 확대했음. 아재개그만 따로 잰 것은 아님', 540, 1222, {size: 27});
}

// ---- korea: 10대는 비언어, 40대 이상은 언어 유머 ----------------------------------------------------------------------------------------
function podium(x, z, h, r = 1.22, c = '#343841') { W.cyl(V(x, -1.95, z), V(x, -1.95 + h, z), r, c, {rough: 0.85}); W.cyl(V(x, -1.95 + h, z), V(x, -1.95 + h + 0.05, z), r * 0.95, '#434853', {rough: 0.85}); return -1.95 + h + 0.05; }
function korea(stage, t, p0, ctx) {
  const p = P(ctx), a = pop(t, p.h1 - 0.1, 0.5), b = pop(t, p.h2 - 0.1, 0.5); W.view({yaw: -7 + 1.3 * (t - p.h0), pitch: 13, at: [540, 835], dist: 20}); W.reset();
  const y = podium(-1.42, 0, 0.42); podium(1.42, 0, 0.42); W.pawn(V(-1.95, y, -0.2), 1.45, COOL); W.pawn(V(1.95, y, -0.2), 1.45, WARM);
  if (a > 0.02) W.peel(V(-1.02, y + 0.03, 0.42), 0.62 * a, 0.35 + 0.25 * Math.sin(t * 2)); if (b > 0.02) W.mic(V(0.72, y + 0.1, 0.42), 0.98 * b, 0.28 + 0.05 * Math.sin(t * 6), 0.1);
  if (b > 0.5) { const f = (t * 0.9) % 1; for (let k = 0; k < 2; k++) { const q = (f + k / 2) % 1, L = []; for (let j = 0; j <= 20; j++) { const th = lerp(0.25, 0.95, j / 20) * PI; L.push(V(0.36 + Math.cos(th) * (0.35 + 0.75 * q), y + 1.75 + Math.sin(th) * (0.3 + 0.6 * q), 0.4)); } W.glowTube(L, 0.024, '#FF9A4A', Math.sin(PI * q)); } }
  W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]});
  tag(stage, V(-1.42, -1.95, 1.1), '10대', 1, {dy: 0, size: 42, color: PAL.cool}); tag(stage, V(1.42, -1.95, 1.1), '40대 이상', 1, {dy: 0, size: 42, color: PAL.warm}); tag(stage, V(-1.42, 1.35, 0), '몸짓 같은 비언어 유머', a, {size: 38, dy: -30, color: PAL.cool}); tag(stage, V(1.42, 1.35, 0), '말로 웃기는 유머', b, {size: 38, dy: -30, color: PAL.warm});
  K.headList(stage, t, [[p.h0, '2005년 한국, 143명', '나이대마다 끌리는 유머']]);
}

// ---- dad: 미국 621명 ------------------------------------------------------------------------------------------------------------------
function dad(stage, t, p0, ctx) {
  const p = P(ctx), a = ez(t, p.d1 - 0.4, p.d1 + 0.4); W.view({yaw: -10 + 1.4 * (t - p.d0), pitch: 20, at: [540, 835], dist: 20}); W.reset(); floor(-1.7, 4.4, -0.8);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { const x = (c - 4) * 0.68 + (r % 2 ? 0.34 : 0), z = -1.1 - r * 0.62; W.pawn(V(x, -1.7, z), 0.56, (r * 9 + c) % 1 ? GREY : '#7E7A72'); }
  const h = 0.06 * a * Math.max(0, Math.sin(t * 7)); W.pawn(V(-0.52, -1.7 + h, 0.55), lerp(0.56, 1.75, a), mix3('#7E7A72', WARM, a)); W.pawn(V(0.72, -1.7, 0.75), lerp(0.4, 0.92, a), mix3('#7E7A72', COOL, a));
  W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]}); tag(stage, V(-0.52, -1.7, 1.2), '아빠', a, {dy: 34, size: 40, color: PAL.warm}); tag(stage, V(0.72, -1.7, 1.2), '아이', a, {dy: 34, size: 40, color: PAL.cool});
  K.headList(stage, t, [[p.d0, '2026년 미국, 621명', '아재개그 점수 매기기'], [p.d1 - 0.2, '아이가 있는 사람, 또 아빠들이', '더 웃기다고 답했다']]);
}

// ---- young: 직접 하는 쪽은 청년 ----------------------------------------------------------------------------------------------------------
function young(stage, t, p0, ctx) {
  const p = P(ctx), a = ez(t, p.y19b - 0.1, p.y2 + 0.5); W.view({yaw: 8 - 1.0 * (t - p.y0), pitch: 13, at: [540, 835], dist: 20}); W.reset();
  const y1 = podium(-1.42, 0, lerp(0.42, 1.15, a)), y2 = podium(1.42, 0, 0.42), k = 1 + 0; for (const [x, y, c, s] of [[-1.42, y1, COOL, 1], [1.42, y2, WARM, 1]]) { W.pawn(V(x - 0.38, y, -0.2), 1.42, c); W.mic(V(x + 0.62, y + 0.1, 0.35), 0.86, 0.42, 0.1); }
  const f = (t * 0.9) % 1; for (const [x, y, n] of [[-1.42, y1, 3], [1.42, y2, a > 0.5 ? 1 : 3]]) for (let q0 = 0; q0 < n; q0++) { const q = (f + q0 / n) % 1, L = []; for (let j = 0; j <= 20; j++) { const th = lerp(0.3, 0.95, j / 20) * PI; L.push(V(x + 0.05 + Math.cos(th) * (0.3 + 0.7 * q), y + 1.5 + Math.sin(th) * (0.3 + 0.55 * q), 0.4)); } W.glowTube(L, 0.024, '#FF9A4A', Math.sin(PI * q)); }
  W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]}); tag(stage, V(-1.42, -1.95, 1.1), '청년', 1, {dy: 0, size: 42, color: PAL.cool}); tag(stage, V(1.42, -1.95, 1.1), '노년', 1, {dy: 0, size: 42, color: PAL.warm});
  K.headList(stage, t, [[p.y0, '2026년 프랑스, 101명', '청년도 말장난을 좋아한다'], [p.y19b - 0.1, '말장난을 직접 한다는 점수', '오히려 청년이 높다']]); K.notePlate(stage, '받침대 높이는 순서만 보여 줌', 540, 1222, {size: 27, alpha: a});
}

// ---- slice: 한 시점에 잘라 본 것이라 나이와 세대를 가를 수 없다 -------------------------------------------------------------------------------
function slice(stage, t, p0, ctx) {
  const p = P(ctx), q = up(t, p.z0 + 0.3, 0.8); W.view({yaw: -38 + 1.1 * (t - p.z0), pitch: 27, at: [555, 850], dist: 23}); W.reset(); const y = -1.1; W.box(V(0, y - 0.09, 0), [5.0, 0.16, 5.0], '#262930', {rough: 0.95});
  for (let i = 0; i <= 6; i++) { W.box(V(-2.4 + i * 0.8, y + 0.0, 0), [0.012, 0.012, 4.8], '#454A55'); W.box(V(0, y, -2.4 + i * 0.8), [4.8, 0.012, 0.012], '#454A55'); }
  // 가로 = 나이, 안쪽으로 = 지난 시간. 한 사람은 비스듬한 길을 걷는다. 조사는 한 줄(지금)만 본다
  const C = ['#5B9BD8', '#B9B2A4', '#E07A34']; [-1.6, 0, 1.6].forEach((x, i) => { for (let k = 0; k < 14; k++) { const z0 = 2.35 - k * 0.34, z1 = z0 - 0.2, X = z => x + (z - 0.4) * 0.42; if (Math.abs(X(z0)) > 2.4 || z1 < -2.4) continue; W.cyl(V(X(z0), y + 0.03, z0), V(X(z1), y + 0.03, z1), 0.03, mix3('#454A55', C[i], 0.75), {rough: 0.6}); } W.pawn(V(x, y, 0.4), 1.05, C[i]); });
  W.plate(V(0, y + 0.92, 0.4), [4.9, 1.85, 0.05], '#8FC4F5', {a: 0.2 * q, rough: 0.3});
  W.draw(stage, {rect: [0, 330, 1080, 1130], feather: [50, 200]}); tag(stage, V(-2.45, y + 1.85, 0.4), '조사한 때', q, {dy: -34, dx: 60, size: 36, color: PAL.cool}); ['청년', '중년', '노년'].forEach((s, i) => tag(stage, V((i - 1) * 1.6, y, 0.4), s, 1, {dy: 42, size: 34, color: C[i]}));
  { const [x, yy] = W.project(V(0.9, y, 2.7)); K.note(stage, '나이 →', x, yy + 34, {size: 32, color: PAL.ink}); }
  K.headList(stage, t, [[p.z0, '한 시점에 여러 나이대를 견주면', '아직 가릴 수 없다']]); big(stage, '나이가 들어서?', 300, 470, 46, PAL.ink, up(t, p.z1, 0.4)); big(stage, '그 세대라서?', 790, 470, 46, PAL.ink, up(t, p.z2 - 0.2, 0.4));
}
export const scenes = {hook, rain, sea, ask: ages, split, brain, age, korea, dad, young, slice, close};
