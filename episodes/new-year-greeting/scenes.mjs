// 새해 인사 — 장면. 시각은 plan.mjs 에서 온다. 무대는 모두 three.js 3D(world3d.mjs), 2D 는 글·이름표·자막뿐(말풍선의 글은 면에 붙여 그린다).
// 사슬: AI 는 곧바로 답하고 새해 인사는 머뭇거린다 → 인사는 사이를 잇는 말(phatic communion) → 기다림이 따른다 → 내 편만 드는 AI 뒤에는 사람에게 이해받기가 더 힘들 거라고 예상 → 3주 뒤 만남에 조금 덜 만족 → 기준이 높아진다는 풀이 → 차이는 작다 · 몸을 풀면 53% → 먼저 한 줄.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, aiTimes, hops, TYPE} from './plan.mjs';
import {clamp, lerp, mix, smooth, easeInOut, easeOut, withAlpha} from '../../pipeline/render/index.mjs';
const {PAL} = K, V = W.vec, PI = Math.PI;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const events = [];
const P = ctx => plan(ctx.tl), up = (t, a, d = 0.5) => smooth((t - a) / d), win = (t, a, b, d = 0.35) => up(t, a, d) * (1 - up(t, b, d)), ez = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const pop = (t, a, d = 0.3) => { const q = clamp((t - a) / d); return q <= 0 ? 0 : 1 + 0.14 * Math.sin(q * PI) * (1 - q) - (1 - q) ** 3; };
const WARM = '#E07A34', COOL = '#4F8FCC', CREAM = '#D8D0C2', GREY = '#8F8A82', FLOOR = '#24262C', DARKTXT = '#1B1A18';
const big = (stage, s, x, y, size, color, a = 1, o = {}) => { if (a > 0.01) withAlpha(stage.ctx, a, () => K.uText(stage, s, x, y, {role: 'display', weight: 700, size, color, align: 'center', shadow: 'rgba(0,0,0,0.92)', shadowBlur: 24, maxWidth: 1000, ...o})); };
const tag = (stage, v, s, a = 1, o = {}) => { const [x, y] = W.project(v); K.tagBox(stage, s, x + (o.dx || 0), y + (o.dy || 0), {alpha: a, size: o.size || 34, color: o.color || PAL.border, ink: o.ink}); };
const floor = (y, r = 3.6, z = 0) => W.cyl(V(0, y - 0.16, z), V(0, y, z), r, FLOOR, {rough: 0.95});
const DRAW = {rect: [0, 280, 1080, 1260], feather: [60, 300]};

// ---- 면에 붙는 글: 3D 를 그린 뒤 한꺼번에 얹는다 ----
let TXT = [];
const say = (F, x, y, s, color, o = {}) => TXT.push({F, x, y, s, color, o});
function flush(stage) { const c = stage.ctx; for (const {F, x, y, s, color, o} of TXT) { const k = o.k ?? 1; if (k < 0.05) continue; const z = o.z ?? 0.3, O = W.project(F.at(x, y, z)), X = W.project(F.at(x + 1, y, z)), Y = W.project(F.at(x, y - 1, z)); c.save(); c.transform((X[0] - O[0]) / 100 * k, (X[1] - O[1]) / 100 * k, (Y[0] - O[0]) / 100 * k, (Y[1] - O[1]) / 100 * k, O[0], O[1]); c.globalAlpha *= (o.a ?? 1);
    const L = String(s).split('\n'), size = o.size ?? 22; L.forEach((l, i) => stage.text(l, 0, (i - (L.length - 1) / 2) * size * 1.28 + 1, {size, weight: o.weight ?? 700, color, align: o.align ?? 'center'})); c.restore(); } TXT = []; }
const frameAt = (p, s = 1) => ({at: (x, y, z = 0) => V(p.x + x * s, p.y + y * s, p.z + z * s), q: W.cam.quaternion.clone().identity(), s});
const wOf = s => Math.max(...String(s).split('\n').map(l => [...l].reduce((a, ch) => a + (/[가-힣]/.test(ch) ? 0.205 : ch === ' ' ? 0.06 : 0.115), 0))) + 0.34;
/** 말풍선 하나: side 1 = 내가 보낸 말(오른쪽), -1 = 받은 말(왼쪽) */
function msg(F, y, s, side, color, k = 1, o = {}) { if (k < 0.02) return; const w = o.w ?? wOf(s), n = String(s).split('\n').length, h = 0.2 + 0.28 * n, x = side * (1.02 - w / 2); W.bubble(F, x, y, w, h, color, {k, side, a: o.a}); say(F, x, y, s, o.ink ?? DARKTXT, {k, a: o.a}); return h; }

// 자판: 네 줄. 누르는 글쇠 하나가 들어간다
function keyboard(F, y0, press = -1) { const R = [9, 9, 8, 3]; let n = 0; R.forEach((c, r) => { const wide = r === 3, w = wide ? 0.62 : 0.2; for (let i = 0; i < c; i++, n++) { const x = (i - (c - 1) / 2) * (wide ? 0.68 : 0.232), on = n === press; W.key(F, x, y0 - r * 0.32, w, 0.27, on ? WARM : '#4A4E58', on ? 0.15 : 0.18); } }); }
/** 쓰다 지우는 한 줄: q 바퀴 안의 시각 → 보이는 글자 수 */
const DRAFTS = ['새해 복 많이', '잘 지내?', '오랜만이야', '혹시 기억해?'];
function typed(u, n) { return u < 0.3 ? 0 : u < 1.35 ? Math.min(n, Math.floor((u - 0.3) / 1.0 * n) + 1) : u < 1.55 ? n : u < 2.05 ? Math.ceil(n * (1 - (u - 1.55) / 0.5)) : 0; }
function compose(F, y, s, t, o = {}) { W.key(F, 0, y, 2.0, 0.44, '#D8D0C2', 0.19); const sz = 23, x0 = -0.88; if (s) say(F, x0, y, s, DARKTXT, {align: 'left', size: sz, z: 0.24}); const w = s ? [...s].reduce((a, ch) => a + (/[가-힣]/.test(ch) ? 0.212 : ch === ' ' ? 0.055 : 0.12), 0) : 0; if ((t * 1.7) % 1 < 0.6 || o.on) W.glowBox(F, x0 + 0.05 + w, y, 0.035, 0.28, '#FF7A22', 1.3, 0.24); }

const TALK = [['나 잘했지?', 1], ['정말 잘했어요!', -1], ['이 말 어때?', 1], ['아주 좋아요!', -1], ['내 말이 맞지?', 1], ['그럼요, 맞아요!', -1]];
/** AI 휴대폰의 대화: 새 말풍선이 아래에서 나오며 앞의 것을 밀어 올린다 */
function aiChat(F, t, T, yb = -0.72, dim = 1) { const n = T.filter(x => x <= t).length; if (!n) return; const q = easeOut(clamp((t - T[n - 1]) / 0.26)); for (let i = Math.max(0, n - 7); i < n; i++) { const y = yb + (n - 1 - i - (1 - q)) * 0.54, [s, side] = TALK[i % TALK.length], edge = clamp((2.02 - y) / 0.2); if (edge <= 0) continue; msg(F, y, s, side, side > 0 ? CREAM : COOL, i === n - 1 ? pop(t, T[i], 0.26) : 1, {ink: side > 0 ? DARKTXT : '#FFFFFF', a: edge}); } }

// ---- hook: AI 에게는 술술, 새해 인사 한 줄은 썼다 지운다 ----------------------------------------------------------------------------
function two(t, la = 0, lb = 0) { const X = 1.42, y = -0.62; return [W.phone(V(-X, y, 0), 1, [0, 0.10, 0], {screen: mix('#15181E', '#274765', la)}), W.phone(V(X, y, 0), 1, [0, -0.10, 0], {screen: mix('#15181E', '#4A4744', lb)})]; }   // la, lb: 화면이 켜진 정도
function hook(stage, t, p0, ctx) {
  const p = P(ctx), T = aiTimes(p), Z = ez(t, 0, 2.4), R = ez(t, p.q1 - 2.2, p.q1 + 0.6);
  W.view({yaw: lerp(-13, 5, Z) - 0.5 * t, pitch: lerp(3, 7, Z), at: [540, 960], dist: lerp(21.5, 20, Z)}); W.reset(); TXT = [];
  const off = 1 - up(t, 7.0, 0.8), [A, B] = two(t, up(t, 0.15, 0.6) * off, up(t, 0.9, 0.7) * off); const pre = [-1.3, -0.9, -0.5]; aiChat(A, t, [...pre, ...T]);
  msg(B, 1.62, '작년에도\n고마웠어!', -1, '#5A5D66', 1, {ink: '#E9E5DC'});
  const u = t % TYPE, d = DRAFTS[Math.floor(t / TYPE) % DRAFTS.length], n = typed(u, [...d].length), busy = (u > 0.3 && u < 1.3) ? (Math.floor(t * 5) * 7) % 26 : -1; compose(B, -0.5, [...d].slice(0, n).join(''), t); keyboard(B, -0.98, busy);
  W.draw(stage, DRAW); flush(stage);
  const m = ez(t, p.q1 - 0.05, p.q1 + 0.35); K.posterTitle(stage, m, 1);
  tag(stage, A.at(0, 2.3, 0.2), 'AI', m, {dy: -34, color: PAL.cool, size: 36}); tag(stage, B.at(0, 2.3, 0.2), '새해 인사', m, {dy: -34, color: PAL.warm, size: 36});
}

// ---- string: 인사는 사이를 잇는 말 ---------------------------------------------------------------------------------------------------
function string(stage, t, p0, ctx) {
  const p = P(ctx), A = ez(t, p.a1 - 0.3, p.a1 + 1.1), y = 0.1, sag = lerp(1.15, 0.03, A) + 0.02 * Math.sin(t * 3) * (1 - A);
  W.view({yaw: -12 + 2.1 * (Math.min(t, p.a2) - p.a0 + 9 * (1 - Math.exp(-Math.max(0, t - p.a2) / 9))), pitch: 9, at: [540, 860], dist: 20}); W.reset(); TXT = []; const x0 = 1.42, tilt = lerp(0.5, 0, A);
  W.cup(V(-x0, y, 0), 1.0, V(-1, tilt * 0.5, 0.25), WARM); W.cup(V(x0, y, 0), 1.0, V(1, tilt * 0.5, 0.25), '#4F8FCC');
  const S = q => V(lerp(-x0, x0, q), y - sag * 4 * q * (1 - q) + 0.05 * A * Math.sin(q * 26 - t * 22) * Math.sin(PI * q) * win(t, p.a1, p.a3, 0.6), 0), L = []; for (let i = 0; i <= 44; i++) L.push(S(i / 44)); const bond = ez(t, p.a4, p.a4 + 1.6); W.tube(L, 0.028 + 0.016 * bond, mix('#D9CDB6', '#FF9A4A', bond), {n: 120});   // 주고받은 말로 실이 물든다: 유대
  for (let k = 0; k < 14; k++) { const u = (t - p.a1 - 0.2 - k * 1.5) / 1.3; if (u > 0 && u < 1) { const q = k % 2 ? 1 - u : u; W.glowBall(S(easeInOut(q)), 0.17, k % 2 ? '#7CC0FF' : '#FF9A4A', 1.1); } }
  for (let k = 0; k < 2; k++) { const u = (t - p.a0 - 0.7 - k * 1.35) / 1.5; if (u > 0 && u < 1 && t < p.a1) W.glowBall(S(0.5 * easeOut(u)), 0.17 * (1 - 0.5 * u), '#FF9A4A', 1.1 * (1 - u * u)); }   // 실이 느슨하면 말이 가운데에서 스러진다
  const F = frameAt(V(0, 1.75, 0.2)), k1 = pop(t, p.a0 + 0.35), k2 = pop(t, p.a1 + 1.5); if (k1 > 0.02) { W.bubble(F, -1.45, 0, 2.15, 0.5, CREAM, {k: k1, side: -1}); say(F, -1.45, 0, '새해 복 많이 받아!', DARKTXT, {k: k1, size: 24}); } if (k2 > 0.02) { W.bubble(F, 1.72, -0.15, 1.45, 0.5, COOL, {k: k2, side: 1}); say(F, 1.72, -0.15, '너도 복 많이!', '#FFFFFF', {k: k2, size: 23}); }
  W.draw(stage, {rect: [0, 280, 1080, 1100], feather: [60, 200]}); flush(stage);
  K.headList(stage, t, [[p.a0, '새해 인사', '새로운 정보는 거의 없다'], [p.a1 - 0.1, '새해 인사', '사이를 이어 주는 말']]);
  const a = up(t, p.a3 - 0.2, 0.5); big(stage, 'phatic communion', 540, 1050, 72, PAL.warmHi, a); if (a > 0.01) withAlpha(stage.ctx, a, () => K.uText(stage, '교감적 언어 사용, 1923년 말리노프스키', 540, 1122, {size: 34, weight: 500, color: PAL.ink, align: 'center', ...K.so})); K.note(stage, 'phatic 은 그리스어 phatos(말해진)에서 온 말', 540, 1180, {alpha: up(t, p.a3 + 0.5, 0.5), size: 29});
}

// ---- instant: 기다림이 따르는 말 ↔ 곧바로 답하는 AI --------------------------------------------------------------------------------------
function instant(stage, t, p0, ctx) {
  const p = P(ctx), S = ez(t, p.i3 - 0.45, p.i3 + 0.45), y = -0.62;
  W.view({yaw: lerp(-9, 9, clamp((t - p.i0) / (p.i6e - p.i0))), pitch: 6, at: [540, 960], dist: 18.4}); W.reset(); TXT = [];
  if (S < 0.995) { const B = W.phone(V(6.2 * S, y, 0), 1.02, [0, 0, 0]); msg(B, 1.5, '새해 복\n많이 받아!', 1, WARM, pop(t, p.i0 + 0.45), {ink: '#FFFFFF'}); const k = pop(t, p.i1 - 0.5); if (k > 0.02) { W.bubble(B, -0.66, 0.72, 0.78, 0.42, '#5A5D66', {k, side: -1}); for (let i = 0; i < 3; i++) W.ball(B.at(-0.86 + 0.2 * i, 0.72 + 0.055 * Math.max(0, Math.sin(t * 5 - i * 0.9)), 0.32), 0.055 * k, '#D8D0C2'); }
    const u = t - p.i2 + 0.3, D = ['혹시 바빠?', '천천히 봐!'], d = D[Math.floor(Math.max(0, u) / 1.9) % 2], v = (Math.max(0, u) % 1.9) * 1.25, n = u < 0 ? 0 : typed(v, [...d].length); compose(B, -0.5, [...d].slice(0, n).join(''), t); keyboard(B, -0.98, n && v < 1.3 ? (Math.floor(t * 5) * 7) % 26 : -1); }
  if (S > 0.005) { const A = W.phone(V(-6.2 * (1 - S), y, 0), 1.02, [0, 0, 0]); msg(A, 1.62, '친구에게 화냈는데\n내가 맞지?', 1, CREAM, pop(t, p.i3 + 0.1)); const R = [['그럼요, 맞아요!', p.i4], ['충분히 그럴 만해요', p.i5 + 0.5], ['당신 편이에요', p.i6]]; R.forEach(([s, a], i) => msg(A, 0.9 - i * 0.58, s, -1, COOL, pop(t, a, 0.22), {ink: '#FFFFFF'})); }
  W.draw(stage, DRAW); flush(stage);
  const mins = Math.floor(lerp(1, 48, clamp((t - p.i1 + 0.4) / (p.i3 - p.i1)) ** 1.5)), a = win(t, p.i1 - 0.4, p.i3 - 0.3, 0.3); big(stage, mins + '분째', 540, 490, 104, PAL.ink, a);
  big(stage, '49% 더 자주', 540, 490, 104, PAL.cool === '#5BA8F0' ? PAL.coolHi : PAL.cool, up(t, p.i6 - 0.1, 0.4));
  K.headList(stage, t, [[p.i0, '사람과의 대화', '답이 올 때까지 기다린다'], [p.i3 - 0.1, 'AI와의 대화', '곧바로 내 편을 든다']]);
  K.notePlate(stage, 'AI 모델 11개가 고민 글에서 이용자 편을 든 정도(사람과 견줌), Science 2026', 540, 1222, {size: 27, alpha: up(t, p.i6, 0.5)});
}

// ---- study: 592명 — 내 편만 드는 AI / 담담한 AI → 예상의 분포가 조금 옮겨 간다 --------------------------------------------------------------
const SX = 0.82, SH = 2.5, bell = (x, m) => SH * Math.exp(-0.5 * ((x - m) / SX) ** 2), D = 0.18 * SX;
function study(stage, t, p0, ctx, small = false) {
  const p = P(ctx), sm = small ? 1 : 0, G = ez(t, p.u4 - 0.7, p.u4 - 0.05), y0 = -1.55;
  W.view({yaw: lerp(-8 + 0.9 * (t - p.u0), -7 + (small ? 0.9 * (t - p.d0) + 4 : 0.55 * (t - p.u4)), G), pitch: lerp(13, 6, G), at: [540, lerp(812, 830, G)], dist: 20}); W.reset(); TXT = [];
  if (G < 0.98) { const g = 1 - G; floor(y0, 3.5 * lerp(0.4, 1, g)); [-1, 1].forEach((sd, j) => { const c = j ? GREY : COOL, on = up(t, j ? p.u3 : p.u2, 0.5); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const s = pop(t, p.u0 + 0.15 + 0.05 * (r * 5 + i) + 0.1 * j, 0.35) * g; if (s < 0.02) continue; W.pawn(V(sd * 1.5 + (i - 2) * 0.46 + (r % 2 ? 0.1 : -0.1), y0, 1.35 - r * 0.5), 0.5 * s, on > 0.02 ? mix3(CREAM, c, on) : CREAM); }
      const k = pop(t, p.u0 + 0.9 + 0.2 * j, 0.45) * g; if (k > 0.02) { const F = W.phone(V(sd * 1.5, 0.75, -0.9), 0.62 * k, [0, -sd * 0.08, 0]); const Q = frameAt(V(sd * 1.5, 0.75, -0.66), 1), bb = (y, s, c, kk, ink, side) => { if (kk < 0.02) return; const w = wOf(s), h = 0.2 + 0.28 * s.split('\n').length; W.bubble(Q, side * (0.82 - w / 2), y, w, h, c, {k: kk * k, side, z: 0}); say(Q, side * (0.82 - w / 2), y, s, ink, {k: kk * k, z: 0.06}); }; bb(0.85, '내 말이 맞지?', CREAM, pop(t, p.u1), DARKTXT, 1); bb(0.12, j ? '상대는 달리\n느낄 수 있어요' : '그럼요,\n당신이 옳아요!', c, pop(t, (j ? p.u3 : p.u2) + 0.35), '#FFFFFF', -1); } }); }
  if (G > 0.02) { W.plate(V(0, 0.05, -0.16), [5.3 * G, 3.9 * G, 0.14], '#2A2D35', {rough: 0.9}); const q1 = ez(t, p.u4 - 0.1, p.u4 + 1.0), q2 = ez(t, p.u4 + 0.8, p.u4 + 1.9), m = D * ez(t, p.u5 - 0.3, p.u5 + 0.9), yb = -1.3; if (q1 > 0.02) W.box(V(0, yb, -0.05), [4.7 * q1, 0.03, 0.03], '#7C7F88');
    const curve = (q, mu, c, z) => { if (q < 0.03) return; const L = []; for (let i = 0; i <= 60 * q; i++) { const x = -2.3 + i / 60 * 4.6; L.push(V(x, yb + bell(x, mu), z)); } if (L.length > 2) W.tube(L, 0.045, c, {n: 160, rough: 0.5}); W.cyl(V(mu, yb, z), V(mu, yb + SH * clamp(q * 1.6 - 0.6), z), 0.018, c); }; curve(q1, 0, '#A9A49B', 0.02); curve(q2, m, COOL, 0.1); }
  W.draw(stage, {rect: [0, 280, 1080, 1100], feather: [60, 190]}); flush(stage);
  const a = 1 - G; tag(stage, V(-1.5, -0.2, -0.6), '내 편만 드는 AI', a * up(t, p.u2, 0.4), {color: PAL.cool}); tag(stage, V(1.5, -0.2, -0.6), '담담한 AI', a * up(t, p.u3, 0.4), {});
  tag(stage, V(-1.35, 0.35, 0.1), '담담한 AI', up(t, p.u4 + 0.5, 0.4), {dx: -60, size: 32}); tag(stage, V(1.35, 0.35, 0.1), '내 편만 드는 AI', up(t, p.u4 + 1.5, 0.4), {dx: 60, size: 32, color: PAL.cool});
  const b = up(t, p.u4 + 0.6, 0.5); if (b > 0.01) { const [x, y] = W.project(V(0, -1.3, 0)); withAlpha(stage.ctx, b, () => K.uText(stage, '그 사람에게 이해받으려면 더 애써야 할 것 같다 →', x, y + 46, {size: 32, weight: 500, color: PAL.ink, align: 'center', ...K.so})); }
  if (small) { K.headList(stage, t, [[p.d0, '두 쪽을 견주면', '차이는 작다'], [p.d1 - 0.1, '두 쪽을 견주면', '말솜씨를 잰 것도 아니다']]); tag(stage, V(0, 1.62, 0.1), '실제 대화가 아니라 예상을 쟀음', up(t, p.d1, 0.4), {color: PAL.warm, size: 36, dy: -14}); } else K.headList(stage, t, [[p.u0, '옥스퍼드대 · 스탠퍼드대, 2026년', '592명이 고민을 나눴다'], [p.u4 - 0.2, '대화한 뒤', '더 애써야 할 거라는 예상']]);
  K.notePlate(stage, t < p.u4 ? 'Ibrahim 외 2026, 아직 심사 전인 논문' : '두 곡선은 논문의 차이(0.18 표준편차)로 그린 모형, 심사 전 논문', 540, 1222, {size: 27, alpha: up(t, p.u0 + 0.8, 0.5)});
}
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const mix3 = (a, b, q) => '#' + hx(a).map((v, i) => Math.round(lerp(v, hx(b)[i], clamp(q))).toString(16).padStart(2, '0')).join('');

// ---- weeks: 3주 — 만남의 만족도가 조금 낮다 ------------------------------------------------------------------------------------------------
const DAYS = [0, 2, 4, 6, 7, 9, 11, 13, 14, 16, 18, 20];   // 일주일에 네 번씩 열두 번(요일은 예시)
function weeks(stage, t, p0, ctx) {
  const p = P(ctx), G = ez(t, p.w1 - 0.75, p.w1 - 0.05), y0 = -1.5, U = 3.3 / 7;
  W.view({yaw: -11 + 2.0 * (t - p.w0), pitch: lerp(6, 10, G), at: [540, lerp(830, 796, G)], dist: 20}); W.reset(); TXT = [];
  if (G < 0.98) { const g = 1 - G; W.plate(V(0, 0, -0.2), [5.3 * g, 3.2 * g, 0.14], '#2A2D35', {rough: 0.9}); for (let i = 0; i < 21; i++) { const k = DAYS.indexOf(i), a = k < 0 ? 0 : pop(t, p.w0 + 0.35 + k * 0.2, 0.3), x = ((i % 7) - 3) * 0.7 * g, y = (1 - Math.floor(i / 7)) * 0.92 * g; W.plate(V(x, y, 0.02 + 0.1 * a), [0.6 * g, 0.78 * g, 0.12], a > 0.02 ? mix3('#4A4E58', COOL, a) : '#4A4E58'); } }
  const hA = 5.51 * U, hB = 5.70 * U, q = ez(t, p.w1 - 0.3, p.w1 + 0.9);
  if (G > 0.02) { floor(y0, 3.4 * G); [[-1.3, hA, COOL], [1.3, hB, GREY]].forEach(([x, h, c]) => { W.cyl(V(x, y0, 0), V(x, y0 + Math.max(0.03, h * q), 0), 0.66 * G, c, {rough: 0.75}); W.pawn(V(x, y0 + h * q, 0), 0.62 * G, CREAM); }); if (q > 0.5) W.box(V(0, y0 + hB, 0.72), [3.9 * clamp(q * 2 - 1), 0.022, 0.022], '#E9DFCF'); }
  W.draw(stage, {rect: [0, 280, 1080, 1100], feather: [60, 190]});
  const a = up(t, p.w1 + 0.2, 0.4); tag(stage, V(-1.3, y0, 0.8), '내 편만 드는 AI', a, {dy: 66, color: PAL.cool}); tag(stage, V(1.3, y0, 0.8), '담담한 AI', a, {dy: 66});
  const b = up(t, p.w1 + 0.7, 0.4); for (const [x, h, s] of [[-1.3, hA, '5.5점'], [1.3, hB, '5.7점']]) { const [X, Y] = W.project(V(x, y0 + h * 0.5, 0.68)); big(stage, s, X, Y, 62, PAL.ink, b); }
  K.headList(stage, t, [[p.w0, '3주 동안', '일주일에 네 번 AI와 대화'], [p.w1 - 0.3, '3주 동안', '실제 사람들과의 만남에 만족한 정도']]);
  K.notePlate(stage, '7점 만점으로 스스로 매긴 점수, 1,364명. 같은 논문(심사 전)', 540, 1222, {size: 27, alpha: up(t, p.w1, 0.5)});
}

// ---- bar: 이해받는 경험이 쌓이면 기준이 올라간다 → 같은 높이로 뛰어도 걸린다 ------------------------------------------------------------------
function bar(stage, t, p0, ctx) {
  const p = P(ctx), y0 = -1.55, H = 0.52, S = ['맞아요!', '이해해요', '당신 편이에요'], up3 = S.map((_, k) => ez(t, p.b1 + 0.35 + k * 0.9, p.b1 + 0.75 + k * 0.9)), n = 1 + up3.reduce((a, b) => a + b, 0), yb = y0 + 0.14 + n * H, X = 1.0;
  W.view({yaw: -12 + 1.35 * (t - p.b0), pitch: 9, at: [540, 775], dist: 20}); W.reset(); TXT = []; floor(y0, 3.5);
  for (const x of [-2.35, 2.35]) { W.cyl(V(x, y0, -0.1), V(x, y0 + 3.3, -0.1), 0.06, '#CFC9BE', {rough: 0.6}); W.cyl(V(x, y0, -0.1), V(x, y0 + 0.08, -0.1), 0.26, '#8F8A82'); W.ball(V(x, yb - 0.07, -0.05), 0.11, '#8F8A82'); }
  let hit = 0, jump = 0; for (const h of hops(p)) { const u = (t - h.t) / 0.42; if (Math.abs(u) < 1) { jump = Math.max(jump, 1 - u * u); } if (h.hit && t > h.t) hit = Math.max(hit, Math.exp(-(t - h.t) * 3.5) * Math.abs(Math.sin((t - h.t) * 24))); }
  W.cyl(V(-2.35, yb, 0.02), V(2.35, yb, 0.02), 0.06, '#E9DFCF', {rough: 0.5}); for (const x of [-1.7, -0.5, 0.55, 1.7]) W.cyl(V(x - 0.2, yb, 0.02), V(x + 0.2, yb, 0.02), 0.064, COOL, {rough: 0.5});
  const F = frameAt(V(0, 0, 0)), st = (k, a, s) => { if (a < 0.02) return; const y = y0 + 0.26 + k * H, m = lerp(0.7, 0, a); W.bubble(F, X + m, y, 2.0, 0.47, COOL, {k: lerp(0.5, 1, a), z: -0.05, side: 0}); say(F, X + m, y, s, '#FFFFFF', {k: lerp(0.5, 1, a), z: 0.03, size: 24, a}); };
  st(0, 1, '좋아요!'); S.forEach((s, k) => st(k + 1, up3[k], s));
  const y = y0 + 0.3 + 1.02 * jump; W.bubble(F, -1.05 + 0.05 * hit, y, 1.5, 0.5, WARM, {z: 0.12, side: -1}); say(F, -1.05 + 0.05 * hit, y, '잘 지내?', '#FFFFFF', {z: 0.2, size: 26});
  W.draw(stage, {rect: [0, 280, 1080, 1100], feather: [60, 190]}); flush(stage);
  tag(stage, V(X, yb, 0.1), '사람에게 바라는 기준', 1, {dy: -50, color: PAL.cool}); tag(stage, V(-1.05, y0, 0.9), '평범한 대화', up(t, p.b0 + 0.3, 0.4), {dy: 62, color: PAL.warm}); tag(stage, V(X, y0, 0.9), '애쓰지 않아도 이해받은 경험', up(t, p.b1, 0.4), {dy: 62, dx: 20, color: PAL.cool, size: 31});
  K.headList(stage, t, [[p.b0, '연구진의 풀이', '이해받는 경험이 쌓이면'], [p.b2 - 0.1, '연구진의 풀이', '기준이 높아질 수 있다'], [p.b3, '그러면', '같은 대화도 더 부담스럽다']]);
  K.notePlate(stage, '잰 결과가 아니라 풀이를 그린 비유', 540, 1222, {size: 27, alpha: up(t, p.b0 + 0.4, 0.5)});
}

// ---- mail: 차이는 작다(분포) → 봉투 100개 = 100명. 바로 쓴 쪽 31개, 먼저 몸을 푼 쪽 53개 ----------------------------------------------------
const ORDER = (() => { const L = Array.from({length: 100}, (_, i) => i); let s = 12345; for (let i = 99; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } const r = []; L.forEach((v, k) => r[v] = k); return r; })();
function mail(stage, t, p0, ctx) {
  const p = P(ctx); if (t < p.m0) return study(stage, t, p0, ctx, true);
  const a0 = p.m0 + 1.2, back = ez(t, p.m4 - 0.2, p.m4 + 0.4), M = back;
  W.view({yaw: -10 + 1.5 * (t - p.m0), pitch: 7, at: [540, 890], dist: 20}); W.reset(); TXT = [];
  for (let i = 0; i < 100; i++) { const c = i % 10, r = Math.floor(i / 10), k = ORDER[i], en = pop(t, p.m0 + 0.04 * (c + r), 0.35); if (en < 0.02) continue; const q1 = k < 31 ? ez(t, a0 + k * 0.02, a0 + 0.5 + k * 0.02) * (1 - back) : 0, q2 = k < 53 ? ez(t, p.m5 - 0.3 + k * 0.022, p.m5 + 0.3 + k * 0.022) : 0, q = Math.max(q1, q2);
    const w = Math.max(0, Math.sin((t - p.m4) * 4.4 - (c + r) * 0.45)) * win(t, p.m4 + 0.4, p.m5 - 0.5, 0.4); W.envelope(V((c - 4.5) * 0.535, 1.49 - r * 0.342 + 0.05 * q, 0.42 * q + 0.16 * w), 0.45 * en * (1 + 0.12 * q), [-0.16 * q, 0, 0.05 * q * (k % 2 ? 1 : -1)], Math.max(q, 0.35 * w)); }
  W.draw(stage, {rect: [0, 280, 1080, 1100], feather: [60, 130]});
  const n1 = Math.round(31 * ez(t, a0, a0 + 1.1)), n2 = Math.round(53 * ez(t, p.m5 - 0.2, p.m5 + 1.2)), a1 = up(t, a0, 0.3), a2 = up(t, p.m5 - 0.2, 0.3);
  big(stage, n1 + '%', 300, 462, lerp(104, 82, M), M < 0.5 ? PAL.warm : PAL.muted, a1); if (a1 > 0.01) withAlpha(stage.ctx, a1, () => K.uText(stage, '바로 쓴 쪽', 300, 532, {size: 31, weight: 500, color: M < 0.5 ? PAL.ink : PAL.muted, align: 'center', ...K.so}));
  big(stage, n2 + '%', 770, 462, 104, PAL.warm, a2); const a3 = up(t, p.m4 + 0.2, 0.3); if (a3 > 0.01) withAlpha(stage.ctx, a3, () => K.uText(stage, '먼저 몸을 푼 쪽', 770, 532, {size: 31, weight: 500, color: PAL.ink, align: 'center', ...K.so}));
  const mm = win(t, p.m4 + 0.25, p.m5 - 0.35, 0.25); if (mm > 0.01) { const q = clamp((t - p.m4 - 0.3) / (p.m5 - p.m4 - 0.8)), c = stage.ctx; withAlpha(c, mm, () => { c.lineWidth = 9; c.strokeStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.arc(770, 458, 46, 0, 6.2832); c.stroke(); c.strokeStyle = PAL.warm; c.beginPath(); c.arc(770, 458, 46, -PI / 2, -PI / 2 + 6.2832 * q); c.stroke(); }); big(stage, '3분', 770, 461, 36, PAL.ink, mm); }
  K.headList(stage, t, [[p.m0, '다시 연락하고 싶은 옛 친구에게', '실제로 메시지를 보낸 사람'], [p.m4, '친한 친구들과 3분 먼저', '실제로 메시지를 보낸 사람']]);
  K.notePlate(stage, '봉투 하나 = 1%. 194명, Aknin·Sandstrom 2024', 540, 1222, {size: 27, alpha: up(t, p.m0 + 0.6, 0.5)});
}

// ---- close: 결론 ------------------------------------------------------------------------------------------------------------------------
function close(stage, t, p0, ctx) {
  const p = P(ctx), R = ez(t, p.c1 + 0.2, p.c1 + 1.6);
  W.view({yaw: lerp(8, -5, clamp((t - p.c0) / (p.e0 - p.c0))), pitch: 6, at: [lerp(540, 340, R), 960], dist: lerp(20, 18.8, R)}); W.reset(); TXT = []; const [A, B] = two(t);
  const T = []; for (let k = 0; k < 5; k++) T.push(p.c0 - 3 + k * 0.4); for (let k = 0; k < 3; k++) T.push(p.c0 + 0.3 + k * 0.9); aiChat(A, t, T);
  const L = [['잘 지내?', 1, WARM], ['응! 너는?', -1, '#5A5D66'], ['나도 잘 지내', 1, WARM]], s0 = p.c4 + 0.5, lift = ez(t, s0 - 0.05, s0 + 0.25) * 0.78; L.forEach(([s, sd, c], i) => msg(B, 1.1 - i * 0.55 + lift, s, sd, c, pop(t, p.c1 + 0.8 + i * 0.8), {ink: '#FFFFFF'})); if (t > s0) msg(B, 0.12, '새해 복\n많이 받아!', 1, WARM, pop(t, s0), {ink: '#FFFFFF'});
  const d = '새해 복 많이 받아!', t0 = p.c1 + 3.0, n = t < s0 ? Math.round(clamp((t - t0) / Math.max(0.6, s0 - t0 - 0.3)) * [...d].length) : 0; compose(B, -0.5, [...d].slice(0, n).join(''), t); keyboard(B, -0.98, n && n < 11 ? (Math.floor(t * 6) * 7) % 26 : -1);
  W.draw(stage, DRAW); flush(stage);
  const a = up(t, p.c1 - 0.2, 0.5), b = up(t, p.c4 - 0.2, 0.5), c = up(t, p.c4 + 0.3, 0.5), y = 334; if (a > 0.01) K.midBand(stage.ctx, 262, 560, 0.55 * a); big(stage, K.CLOSING[0], 540, y, 60, PAL.ink, a); big(stage, K.CLOSING[1], 540, y + 82, 66, PAL.warmHi, b); if (c > 0.01) withAlpha(stage.ctx, c, () => K.uText(stage, K.END_LINE, 540, y + 156, {size: 32, weight: 500, color: PAL.muted, align: 'center', ...K.so}));
}

// ---- ending: 지금 누군가도 썼다 지우고 있을지 모른다 -----------------------------------------------------------------------------------------
const FIELD = (() => { const L = []; for (let r = 0; r < 9; r++) for (let c = -3 - Math.floor(r / 3); c <= 3 + Math.floor(r / 3); c++) { const h = Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1; L.push({r, c, h, x: (c + (r % 2 ? 0.5 : 0)) * 1.42, z: 1.2 - r * 1.75}); } return L; })();
function ending(stage, t, p0, ctx) {
  const p = P(ctx), y0 = -1.2, q = clamp((t - p.e0) / (p.end - p.e0));
  W.view({yaw: lerp(-9, 7, q), pitch: lerp(19, 23, q), at: [540, 1010], dist: lerp(18.5, 21, q)}); W.reset(); TXT = []; W.cyl(V(0, y0 - 0.1, -6), V(0, y0, -6), 16, '#121317', {rough: 0.95});
  const key = (r, c) => FIELD.find(f => f.r === r && f.c === c), HOP = [[key(0, 0), key(4, 1), p.e2], [key(1, -2), key(5, -2), p.e2 + 1.5], [key(1, 1), key(3, -1), p.e2 + 2.1], [key(2, 2), key(6, 3), p.e2 + 2.7], [key(2, -1), key(7, 0), p.e2 + 3.2]], DUR = 1.5, lit = new Map(HOP.map(([, b, a]) => [b, up(t, a + DUR - 0.1, 0.6)])), sent = new Map(HOP.map(([a, , b]) => [a, b]));
  const pts = new Map();
  for (const f of FIELD) { const F = W.phone(V(f.x, y0 + 0.9, f.z), 0.4, [-0.3, 0.5 * (f.h - 0.5), 0], {screen: '#1B2538', body: ['#8F897E', '#80533F', '#4B5B70', '#383B42'][Math.floor(f.h * 4)]}), u = (t * (0.8 + 0.3 * f.h) + f.h * 2.6) % 2.6, s = sent.get(f), gone = s !== undefined && t > s; pts.set(f, F.at(0, 0.3, 0.3)); const w = gone ? 0 : 1.5 * typed(u, 9) / 9, on = lit.get(f) ?? 0;
    W.key(F, -0.3, 1.45, 1.2, 0.5, '#4A5870', 0.17); if (gone) W.key(F, 0.3, 0.8, 1.25, 0.5, WARM, 0.19); W.key(F, 0, 0.1, 1.9, 0.52, '#B5AE9F', 0.17); W.key(F, 0, -1.2, 1.9, 1.55, '#242E40', 0.16); if (w > 0.02) W.key(F, -0.78 + w / 2, 0.1, w, 0.16, '#4B4843', 0.21); if (!gone && (t * 1.6 + f.h * 3) % 1 < 0.62) W.glowBox(F, -0.72 + w, 0.1, 0.09, 0.36, '#FF7A22', 1.2, 0.26); if (on > 0.02) { W.key(F, -0.15, 0.8, 1.5 * on, 0.5, WARM, 0.2); W.glowBox(F, 0, 0.15, 2.05, 4.3, '#FF9A4A', 0.10 * on, 0.3); } }
  for (const [a, b, s] of HOP) { const u = clamp((t - s) / DUR); if (u <= 0 || u >= 1) continue; const e = easeInOut(u), A = pts.get(a), B = pts.get(b), at = v => V(lerp(A.x, B.x, v), lerp(A.y, B.y, v) + 1.5 * Math.sin(PI * v), lerp(A.z, B.z, v)); for (let k = 0; k < 7; k++) { const v = e - k * 0.03; if (v > 0) W.glowBall(at(v), 0.14 * (1 - k * 0.12), '#FF9A4A', 1.1 - k * 0.13); } }
  W.draw(stage, {rect: [0, 280, 1080, 1640], feather: [240, 420]});
}
export const scenes = {hook, string, instant, study, weeks, bar, mail, close, ending};
