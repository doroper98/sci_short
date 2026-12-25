// 118 양성자의 질량 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 무대는 모두 three.js 3D(world3d.mjs, drawThree). 2D 는 바탕 · 글(머리글 · 이름표 · 쪽지 · 숫자) · 자막만.
// 색: 난색 = 갇힌 에너지 · 양성자 · 주제어, 한색 = 쿼크 · 전자 · 파동.
// 빛나는 것(glowMat → HDR 빛 지도): 갇힌 에너지의 밝은 점 · 글루온 끈 · 거울 상자 속 빛.
// 모형 메모: 쿼크의 크기와 길, 글루온 끈의 모양, 에너지 점은 설명용이다. 몫의 숫자(32 · 36 · 32)는 2018 격자 계산 값.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, stretch, beamT} from './plan.mjs';
import {SHARE, BEAM, light, quarkAt} from './model.mjs';
import {THREE} from '../../pipeline/render/three3d.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, rgba, rng} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const sway = (t, base, amp, per) => base + amp * Math.sin(2 * Math.PI * t / per);
const NOTE_Y = 458, RECT = [0, 420, 1080, 830];
const WARM = '#E8763A', COOL = '#5FA6EA', TEAL = '#3FC0B4', GREY = '#8E8A84';
const PROTON = ['balls', 'dots', 'glow', 'rods'];
function three(stage, names, o = {}) { W.show(...names); return W.draw(stage, {rect: RECT, ...o}); }
function leader(stage, a, b, al, col = PAL.muted) { if (al > 0.01) withAlpha(stage.ctx, al, () => { line(stage.ctx, [a, b], rgba('#0A0A0C', 0.7), 6); line(stage.ctx, [a, b], col, 2.5); }); }

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 껍질 속에 쿼크 셋이 비치는 양성자(썸네일) → 껍질이 걷히며 갇힌 에너지가 부풀어 화면을 채움 → 4.3~5.9초 처음 상태
// ---------------------------------------------------------------------------------------------------
const HC = [540, 932];
function hook(stage, t, p, ctx) {
  const pl = P(ctx), o = 1 - Math.pow(1 - clamp((t - pl.hOpen[0]) / (pl.hOpen[1] - pl.hOpen[0])), 2.0), b = prog(t, pl.hBack[0], pl.hBack[1]), m = o * (1 - b);
  const R = lerp(250, 384, m) + 10 * Math.sin(t * 2.2) * m;
  W.aim(sway(t, -4, 12, 9), sway(t + 1, 8, 4, 7), HC); W.reset();
  W.proton(HC, R, t, {open: lerp(0.42, 1, m), e: lerp(0.5, 1, m), n: Math.round(lerp(3600, 9000, m)), r: lerp(3, 5.2, m), glassA: lerp(0.13, 0.26, m), qr: lerp(0.16, 0.085, m), g: m, speed: 1.1});
  three(stage, PROTON, {rect: [0, 470, 1080, 870]});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (pl.hookEnd - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 원자 → 한가운데의 핵(s02) → 사람 몸무게는 거의 다 양성자 · 중성자(s03)
// ---------------------------------------------------------------------------------------------------
const CL = (() => { const R = rng(1181), a = []; for (let i = 0; i < 2600; i++) { const r = 0.25 + 0.75 * Math.pow(R(), 0.6), z = 2 * R() - 1, h = R() * 6.2832, s = Math.sqrt(1 - z * z); a.push([r * s * Math.cos(h), r * z, r * s * Math.sin(h)]); } return a; })();
function atomCloud(c, R, t, a) { if (a <= 0.03) return; const q = [0.25, 0.45, 0.7].map(k => W.ink('#7FC0FA', Math.min(1, k * 1.35) * a)); CL.forEach(([x, y, z], i) => { const w = t * 0.25, X = x * Math.cos(w) + z * Math.sin(w), Z = z * Math.cos(w) - x * Math.sin(w), px = c[0] + X * R, py = c[1] - y * R; if (px < -40 || px > 1120 || py < 440 || py > 1240) return; const v = W.V(px, py, Z * R); if (Math.abs(v.z) > 7) return; W.dots.add(v.x, v.y, v.z, 4.3, q[Z > 0.3 ? 2 : Z > -0.3 ? 1 : 0]); }); }
function origin(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, c = [540, 840];
  K.headList(stage, t, [[0, '이름의 뜻', '첫째 입자, 양성자'], [pl.o3 - 0.2, '몸무게의 정체', '거의 다 양성자와 중성자']]);
  const a3 = fadeA(t, pl.o3 - 0.35, 0.4), a2 = 1 - a3;
  if (a2 > 0.01) {
    const z = prog(t, pl.o2Nuc - 1.3, pl.o2Nuc + 0.6), in0 = fadeA(t, st, 0.4) * a2, z2 = prog(t, pl.o2First - 0.9, pl.o2First + 0.3);
    W.aim(sway(t, -6, 10, 12), 9, c); W.reset();
    atomCloud(c, lerp(330, 1500, z), t, in0 * (1 - z * 0.75));
    W.nucleus(W.V(...c, 0), lerp(26, 175, z), 12, in0);
    const pp = [lerp(620, 800, z2), lerp(800, 620, z2)];
    if (z2 > 0.01) W.ball(W.V(pp[0], pp[1], 220 * z2), lerp(60, 92, z2), '#D2632C', in0 * smooth(z2 / 0.2), {rough: 0.55});
    three(stage, ['balls', 'dots']);
    K.tagBox(stage, '원자핵', 540, 1120, {size: 30, alpha: a2 * fadeA(t, pl.o2Nuc + 0.2), color: PAL.border});
    K.tagBox(stage, '프로톤 = 첫째', 780, 500, {size: 32, alpha: a2 * fadeA(t, pl.o2First), color: PAL.warm});
  }
  if (a3 > 0.01) {
    W.aim(sway(t, 0, 14, 10), 5, [540, 850]); W.reset();
    const f = prog(t, pl.o3 + 0.2, pl.o3All + 1.2);
    // 사람 하나: 무광 몸이 옅어지며 속의 핵자(난색 = 양성자, 회색 = 중성자)가 드러난다
    W.person(540, 1190, 730, t, {solid: a3 * (1 - f)}); nucleonBody(540, 1190, 730, t, a3 * f, fadeA(t, pl.o3P - 0.1, 0.5), fadeA(t, pl.o3N - 0.1, 0.5));
    three(stage, ['cyls', 'balls', 'dots']);
    K.tagBox(stage, '양성자', 235, 760, {size: 34, alpha: a3 * fadeA(t, pl.o3P), color: PAL.warm}); K.tagBox(stage, '중성자', 845, 760, {size: 34, alpha: a3 * fadeA(t, pl.o3N), color: PAL.border});
  }
}
import {BODY, NB} from './model.mjs';
function nucleonBody(x, y, H, t, a, hp, hn) {
  if (a <= 0.03) return; const cw = W.ink('#E8763A', lerp(0.55, 1, hp) * a), cg = W.ink('#B4AFA8', lerp(0.55, 1, hn) * a);
  for (let i = 0; i < NB; i++) { const w = 0.004 * Math.sin(t * 4 + i), v = W.V(x + (BODY[i * 3] + w) * H, y - (BODY[i * 3 + 1] + 0.004 * Math.cos(t * 3.4 + i * 1.7)) * H, BODY[i * 3 + 2] * H); W.dots.add(v.x, v.y, v.z, 5.6 * smooth(a), i % 9 < 5 ? cw : cg); }
}

// ---------------------------------------------------------------------------------------------------
// inside — 빠른 전자를 쏘자 일부가 크게 꺾임(s04) → 업 · 업 · 다운(s05)
// ---------------------------------------------------------------------------------------------------
function inside(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, z = prog(t, pl.i5 - 0.5, pl.i5 + 0.6), c = [lerp(600, 540, z), lerp(840, 830, z)], R = lerp(215, 300, z), a = fadeA(t, st, 0.4);
  K.headList(stage, t, [[0, '1960년대 말 실험', '전자를 쏘아 속을 보다'], [pl.i5 - 0.2, '부딪힌 알갱이', '쿼크 셋']]);
  W.aim(sway(t, lerp(10, 0, z), lerp(6, 14, z), 11), 8, c); W.reset();
  const qa = Math.max(0.0, fadeA(t, pl.i4Hit - 0.3, 0.8));
  W.ball(W.V(c[0], c[1], 0), R, '#C9683A', a * lerp(lerp(0.75, 0.42, qa), 0.2, z), {rough: 0.55, bias: 3});
  const T = t * 0.55, Q = [0, 1, 2].map(k => { const q = quarkAt(k, T), v = W.V(c[0] + q[0] * R, c[1] - q[1] * R, q[2] * R), hi = k < 2 ? fadeA(t, pl.i5Up - 0.1 + k * 0.3) : fadeA(t, pl.i5Down - 0.1); W.ball(v, lerp(20, lerp(34, 46, hi), z), W.QCOL[k], a * qa, {rough: 0.42, bias: -4}); return v; });
  // 전자 빔: 왼쪽에서 오른쪽으로. 표시된 것은 양성자 속에서 크게 꺾인다
  BEAM.forEach(([h, d], k) => { const u = (t - beamT(pl, k)) / 0.62; if (u < 0 || u > 2.4 || z > 0.95) return; const x0 = -40, xh = c[0] - 20, y0 = c[1] + h * R * 0.95, al = a * (1 - z);
    const at = u => { if (u < 1 || !d) return [lerp(x0, xh, u), y0]; const f = (u - 1) * 640; return [xh + f * (d ? 0.1 : 1), y0 + d * f * 0.99]; };
    for (let j = 0; j < 9; j++) { const [x, y] = at(u - j * 0.035); if (u - j * 0.035 < 0) continue; W.ball(W.V(x, y, 0), j ? 9 - j * 0.8 : 13, d && u > 1 ? '#DCEBFB' : COOL, al * (j ? 0.5 - j * 0.05 : 0.998), {bias: -8}); } });
  three(stage, ['balls']);
  const la = a * (1 - fadeA(t, pl.i5 - 0.4));
  K.tagBox(stage, '빠른 전자', 165, 560, {size: 30, alpha: la * fadeA(t, pl.i4Fire - 0.2), color: PAL.cool});
  K.tagBox(stage, '크게 꺾임', 850, 1165, {size: 30, alpha: la * fadeA(t, pl.i4Out - 0.4), color: PAL.warm});
  ['업', '업', '다운'].forEach((s, k) => { const [x, y] = W.project(Q[k]); K.tagBox(stage, s, x, y - 78, {size: 32, alpha: a * (k < 2 ? fadeA(t, pl.i5Up + k * 0.3) : fadeA(t, pl.i5Down)), color: k < 2 ? COOL : TEAL}); });
  K.notePlate(stage, '설명용 모형 · 쿼크는 크게 그림', 540, 1200, {alpha: fadeA(t, pl.i5 + 0.6)});
}

// ---------------------------------------------------------------------------------------------------
// scale — 양성자의 질량을 블록 100개로. 하나만 쿼크의 질량  /  essence — 나머지 99개가 갇힌 에너지로 녹아든다
// ---------------------------------------------------------------------------------------------------
const WALL = {x: 540, y: 815, g: 66, s: 58}, ONE = 44;   // 네 번째 줄 다섯째 칸
const cell = i => [WALL.x + (i % 10 - 4.5) * WALL.g, WALL.y + (Math.floor(i / 10) - 4.5) * WALL.g];
function scale(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start;
  K.head(stage, '양성자의 질량 = 100', '쿼크 셋은 1쯤', fadeA(t, st), fadeA(t, pl.c6Q));
  W.aim(sway(t, -10, 12, 11), 8, [540, 815]); W.reset();
  const one = prog(t, pl.c6One - 0.5, pl.c6One + 0.4), qq = fadeA(t, pl.c6Q - 0.1, 0.5);
  for (let i = 0; i < 100; i++) { const row = 9 - Math.floor(i / 10), d = st + 0.05 + row * 0.13 + (i % 10) * 0.03, g = smooth((t - d) / 0.4); if (g <= 0) continue; const [x, y] = cell(i), me = i === ONE;
    W.block(W.V(x, y - 260 * (1 - g) * (1 - g), me ? 190 * one : 6 * Math.sin(t * 2 + i)), WALL.s * (me ? 1 + 0.65 * one : 1), me && qq > 0.5 ? COOL : one > 0.02 && !me ? '#8A4A2C' : '#D2632C', 1, me ? one * (t - pl.c6One) * 0.8 : 0); }
  three(stage, ['blocks'], {rect: RECT});
  const [x, y] = W.project(W.V(...cell(ONE), 190 * one));
  K.tagBox(stage, '쿼크 셋의 질량', x, y - 92, {size: 32, alpha: one, color: PAL.cool});
}
const H3 = (() => { const R = rng(9911); return Array.from({length: 100}, () => [R(), R(), R()]); })();
function essence(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, c = [540, 815], q0 = pl.e7 + 0.2, q1 = pl.e7En + 0.2;
  K.head(stage, '핵심', '나머지 99는 갇힌 에너지', fadeA(t, st), fadeA(t, pl.e7En - 0.4));
  W.aim(sway(t, 4, 12, 11), 8, c); W.reset(); const all = prog(t, q0, q1), R = 300;
  for (let i = 0; i < 100; i++) { if (i === ONE) continue; const [x, y] = cell(i), h = H3[i], u = smooth((t - q0 - h[0] * 1.5) / 1.1); if (u >= 0.999) continue; const th = h[1] * 6.28 + u * 3, rr = R * 0.8 * Math.cbrt(h[2]);
    W.block(W.V(lerp(x, c[0] + rr * Math.cos(th), u), lerp(y, c[1] + rr * Math.sin(th), u), 200 * Math.sin(Math.PI * u) * (h[2] - 0.3)), WALL.s * (1 - u), u > 0.3 ? '#F08A48' : '#B4562C', 1, u * 4 * h[1], u * 3); }
  const [ox, oy] = cell(ONE), s = smooth((t - q0) / 1.2); if (s < 0.99) W.block(W.V(lerp(ox, c[0], s), lerp(oy, c[1], s), 190), WALL.s * 1.65 * (1 - s), COOL, 1, t);
  W.proton(c, R + 10 * Math.sin(t * 2.2), t, {open: 1, a: smooth((all - 0.15) / 0.6), n: Math.round(7600 * clamp(all * 1.1)), r: 4.2, qr: 0.085, g: fadeA(t, pl.e7En - 0.5)});
  three(stage, ['blocks', ...PROTON]);
  K.notePlate(stage, '설명용 모형', 540, 1200, {alpha: fadeA(t, pl.e7En)});
}

// ---------------------------------------------------------------------------------------------------
// box — 빈 거울 상자와 빛을 가둔 거울 상자를 저울에 올려 견준다
// ---------------------------------------------------------------------------------------------------
function box(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, a = fadeA(t, st, 0.4), S = 300, X = [282, 798];
  K.headList(stage, t, [[0, '가두면 무거워진다', '거울 상자 속의 빛'], [pl.b9 - 0.2, '빛은 질량이 없는데도', '상자는 무거워진다']]);
  const d1 = prog(t, pl.b8Heavy - 0.3, pl.b8Heavy + 0.8), d2 = prog(t, pl.b9Mass, pl.b9Mass + 1.4), dy = 26 * d1 + 34 * d2, lid = 1 - prog(t, pl.b8In - 0.9, pl.b8In - 0.4) + prog(t, pl.b8In + 0.6, pl.b8In + 1.1), n = Math.round(4 + 6 * d2);
  W.aim(sway(t, -8, 7, 12), 12, [540, 860]); W.reset();
  [0, 1].forEach(k => { const y = 1000 + (k ? dy : 0); W.springScale(X[k], y, 1165, 150, a); W.mirrorBox(X[k], y - S / 2 - 6, S, a, k ? lid : 1); });
  const yb = 1000 + dy - S / 2 - 6, h = S / 2 - 16;
  for (let j = 0; j < n; j++) { const born = j < 4 ? pl.b8In - 0.3 + j * 0.2 : pl.b9Mass + (j - 4) * 0.2, u = t - born; if (u < 0) continue;
    const tr = []; for (let i = 0; i < 22; i++) { const v = u - i * 0.011; if (v < 0) break; const e = light(j, v + 0.5), en = smooth(v / 0.45), e0 = [0.1 * (j - 2), 1.9, 0]; tr.push(W.V(X[1] + h * lerp(e0[0], e[0], en), yb - h * lerp(e0[1], e[1], en), h * lerp(e0[2], e[2], en))); } W.photon(tr, 7.5, a); }
  three(stage, ['cyls', 'bars', 'slabs', 'glow']);
  K.tagBox(stage, '빈 상자', X[0], 575, {size: 30, alpha: a * fadeA(t, st + 0.3), color: PAL.border}); K.tagBox(stage, '빛을 가둔 상자', X[1], 575, {size: 30, alpha: a * fadeA(t, pl.b8In + 0.9), color: PAL.warm});
  // 접시 높이 비교선
  const l = fadeA(t, pl.b8Heavy); withAlpha(stage.ctx, l * 0.9, () => line(stage.ctx, [[440, 1010], [965, 1010]], PAL.muted, 2.5, {dash: [12, 10]}));
  K.tagBox(stage, '아주 조금 더 무겁다', X[1], 1205, {size: 30, alpha: l * (1 - fadeA(t, pl.b9 - 0.3)), color: PAL.warm});
  K.bigNumber(stage, 'E = mc²', 540, 500, {size: 72, alpha: fadeA(t, pl.b9E - 0.1)});
  K.notePlate(stage, '저울의 차이는 크게 부풀려 그림', 540, 1226, {alpha: fadeA(t, pl.b9)});
}

// ---------------------------------------------------------------------------------------------------
// glue — 글루온 끈으로 묶인 쿼크(s10) → 떼어 놓을수록 쌓이는 에너지(s11) → 끌려 돌아옴 · 지름 1.7조분의 1 mm(s12)
// ---------------------------------------------------------------------------------------------------
function glue(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, a = fadeA(t, st, 0.4), s = stretch(t, pl), side = fadeA(t, pl.g11 - 0.4, 0.6) * (1 - fadeA(t, pl.g12Size - 0.6, 0.6)), c = [540, lerp(820, 830, side)], R = 235;
  K.headList(stage, t, [[0, '쿼크를 묶는 힘', '글루온'], [pl.g11 - 0.2, '고무줄처럼', '당길수록 에너지가 쌓인다'], [pl.g12 - 0.2, '빠져나오지 못한다', '아주 좁은 곳에 갇힌 쿼크']]);
  W.aim(sway(t, 0, 10 * (1 - 0.6 * side), 10), 8, c); W.reset();
  const q = [0, 1, 2].map(k => { const v = quarkAt(k, t * 0.8), b = [[-0.62, 0.42, 0], [-0.62, -0.42, 0], [0.5, 0, 0]][k], j = 0.06; return [0, 1, 2].map(i => lerp(v[i], b[i] + j * v[i], side) + (i === 0 ? (k === 2 ? 1.05 : -0.28) * s : 0)); });
  const Q = q.map(v => W.V(c[0] + v[0] * R, c[1] - v[1] * R, v[2] * R)), J = Q[0].clone().add(Q[1]).multiplyScalar(0.5).lerp(Q[2], lerp(0.33, 0.12, side));
  const on = fadeA(t, st + 0.3, 0.8), hot = fadeA(t, pl.g10Glue - 0.2);
  Q.forEach((v, k) => { W.gluon(v, J, t, {a: a * on, amp: lerp(20, 11, s), w: lerp(7, 9, hot) + 5 * s * (k === 2), ph: k * 2.1, turns: k === 2 ? 5 + 5 * s : 4}); W.ball(v, 38, W.QCOL[k], a, {rough: 0.42, bias: -6}); });
  const g = a * fadeA(t, pl.g12Back - 0.1, 0.6); W.ball(W.V(...c, 0), R * 1.12, '#F0A070', a * lerp(0.13, 0.17, g) * (1 - s), {rough: 0.4, bias: 3});
  W.energy(c, R * 1.05, t, {a: a * (1 - side * 0.999), n: 2600, r: 3, lit: 0.6});
  // 당기는 만큼 끈을 따라 쌓이는 에너지 점
  if (s > 0.02) { const d = Q[2].clone().sub(J); for (let i = 0; i < 260 * s; i++) { const u = (i * 0.61803) % 1, th = i * 2.4 + t * 4, r = (0.1 + 0.32 * ((i * 0.37) % 1)) * Math.sin(Math.PI * u); W.glows.add(J.x + d.x * u, J.y + d.y * u + r * Math.cos(th), J.z + d.z * u + r * Math.sin(th), 5.5, W.glowInk('#FF9A4E', 0.45)); } }
  if (side > 0.02) W.tube(540, 1085, 1185, 0, 0, 30);
  three(stage, PROTON);
  if (side > 0.02) { const y = 1165, x0 = 250, w = 580, c2 = stage.ctx; withAlpha(c2, side, () => { line(c2, [[x0, y], [x0 + w, y]], '#33343A', 26, {cap: 'round'}); if (s > 0.01) line(c2, [[x0, y], [x0 + w * (0.08 + 0.9 * s), y]], WARM, 26, {cap: 'round'}); K.uText(stage, '쌓인 에너지', 540, y - 48, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', ...K.so}); }); }
  K.tagBox(stage, '글루온 = 풀', 800, 560, {size: 32, alpha: a * fadeA(t, pl.g10Glue) * (1 - fadeA(t, pl.g11 - 0.3)), color: PAL.warm});
  const sz = fadeA(t, pl.g12Size - 0.2); withAlpha(stage.ctx, sz, () => { const y = 1125, x0 = 540 - R, x1 = 540 + R; line(stage.ctx, [[x0, y], [x1, y]], PAL.ink, 3); [x0, x1].forEach(x => line(stage.ctx, [[x, y - 14], [x, y + 14]], PAL.ink, 3)); });
  K.tagBox(stage, '지름 약 1조분의 1.7 mm', 540, 1185, {size: 32, alpha: sz, color: PAL.border});
}

// ---------------------------------------------------------------------------------------------------
// confine — 좁은 곳에 갇힌 파동은 촘촘해지고 빨리 떨린다(s13) → 쿼크의 운동 에너지 몫 약 1/3(s14)
// ---------------------------------------------------------------------------------------------------
function confine(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, b = fadeA(t, pl.f14 - 0.35, 0.45), a1 = fadeA(t, st, 0.4) * (1 - b);
  K.headList(stage, t, [[0, '갇힌 파동', '좁을수록 거세진다'], [pl.f14 - 0.2, '첫 번째 몫', '쿼크의 운동 에너지']]);
  if (a1 > 0.01) {
    const q = prog(t, pl.f13In - 0.4, pl.f13Dense + 1.0), L = lerp(820, 290, q), c = [540, 860];
    W.aim(sway(t, -14, 5, 11), 20, c); W.reset();
    // 위상: 떨림수는 폭의 제곱에 반비례해 빨라진다(적분은 닫힌 꼴 대신 짧게 더한다)
    let ph = 0; for (let s = st; s < t; s += 1 / 60) { const l = lerp(820, 290, prog(s, pl.f13In - 0.4, pl.f13Dense + 1.0)); ph += (1 / 60) * Math.min(15, 2.4 * Math.pow(820 / l, 1.75)); }
    W.ribbon(0, c[0], c[1], L, 210, 4, lerp(62, 135, q), Math.cos(ph), a1, ['#2E6AA8', '#A9D6FF']);
    [-1, 1].forEach(s => W.slab(W.V(c[0] + s * (L / 2 + 14), c[1], 0), 24, 380, 260, '#8D93A0', a1, {rough: 0.6}));
    three(stage, ['ribbon', 'slabs']);
    K.tagBox(stage, '넓은 곳: 느슨하고 느리다', 540, 1185, {size: 30, alpha: a1 * fadeA(t, st + 0.3) * (1 - fadeA(t, pl.f13In)), color: PAL.border});
    K.tagBox(stage, '좁은 곳: 촘촘하고 빠르다', 540, 1185, {size: 30, alpha: a1 * fadeA(t, pl.f13Dense), color: PAL.cool});
  }
  if (b > 0.01) {
    const c = [540, 800], R = 270; W.aim(sway(t, 0, 14, 10), 9, c); W.reset();
    W.ball(W.V(...c, 0), R * 1.05, '#F0A070', 0.15 * b, {rough: 0.4, bias: 3});
    // 빠르게 움직이는 쿼크: 자취(한색)로 운동 에너지를 보인다
    for (let k = 0; k < 3; k++) { for (let j = 34; j >= 0; j--) { const q = quarkAt(k, t * 1.9 - j * 0.028); W.ball(W.V(c[0] + q[0] * R * 1.2, c[1] - q[1] * R * 1.2, q[2] * R), j ? 26 * (1 - j / 38) : 38, W.QCOL[k], b * (j ? 0.34 * (1 - j / 35) : 0.998), {rough: 0.45, bias: j ? 0 : -5}); } }
    three(stage, ['balls']);
    K.bigNumber(stage, '약 3분의 1', 540, 1130, {size: 78, sub: '양성자 질량에서 쿼크 운동 에너지의 몫', alpha: b * fadeA(t, pl.f14Third - 0.15)});
  }
}

// ---------------------------------------------------------------------------------------------------
// share — 몫의 기둥(왼쪽) + 그 몫의 모습(오른쪽): 글루온 36 → 양자 효과 · 잠깐 생기는 쿼크 32 → 2018 격자 계산
// ---------------------------------------------------------------------------------------------------
const COL = {x: 175, y0: 520, y1: 1150, r: 74};
function share(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, a = fadeA(t, st, 0.4), c = [745, 830], R = 220;
  K.headList(stage, t, [[0, '두 번째 몫', '글루온의 에너지'], [pl.h16 - 0.2, '나머지 몫', '글루온 장의 양자 효과'], [pl.h17 - 0.2, '2018년', '격자로 계산한 몫']]);
  W.aim(sway(t, 0, 5, 12), 10, [175, 860]); W.reset();
  const H = COL.y1 - COL.y0, f = [1, prog(t, pl.h15Third - 0.6, pl.h15Third + 0.5), prog(t, pl.h16Q - 0.2, pl.h16Q + 1.2)], v = [SHARE.quark, SHARE.gluon, SHARE.rest], col = ['#4F97DD', '#E8763A', '#C9A24E'];
  let y = COL.y1; v.forEach((s, k) => { const h = H * s / 100 * f[k]; if (h > 1) W.cyl(W.V(COL.x, y, 0), W.V(COL.x, y - h + 4, 0), COL.r, col[k], a, {rough: 0.55}); y -= H * s / 100; });
  W.cyl(W.V(COL.x, COL.y1 + 20, 0), W.V(COL.x, COL.y1 + 2, 0), COL.r + 16, '#54565F', a, {rough: 0.7});
  W.cyl(W.V(COL.x, COL.y1, 0), W.V(COL.x, COL.y0, 0), COL.r + 6, '#B9C6D6', 0.13 * a, {rough: 0.35, bias: 2});
  three(stage, ['cyls'], {rect: [40, 420, 300, 800]});
  const mid = k => COL.y1 - H * (v.slice(0, k).reduce((x, z) => x + z, 0) + v[k] / 2) / 100;
  [['쿼크 운동', '약 32%', PAL.coolHi, a], ['글루온', '약 36%', PAL.warmHi, a * fadeA(t, pl.h15Third)], ['양자 효과 등', '약 32%', '#E3C27A', a * fadeA(t, pl.h16Q + 0.7)]].forEach(([s, n, cc, al], k) => { K.uText(stage, n, COL.x + 104, mid(k) - 4, {size: 42, weight: 700, color: cc, alpha: al, ...K.so}); K.uText(stage, s, COL.x + 104, mid(k) + 38, {size: 27, weight: 700, color: PAL.muted, alpha: al, ...K.so}); });
  // 오른쪽: 양성자
  const sea = fadeA(t, pl.h16 - 0.2, 0.6) * (1 - fadeA(t, pl.h17 + 0.8, 0.6)), lat = fadeA(t, pl.h17Grid - 0.6, 0.7), third = 1 - fadeA(t, pl.h16 - 0.2);
  W.aim(sway(t, 0, 16, 12), 10, c); W.reset();
  W.proton(c, R, t, {open: 1, a, n: 5200, r: 3.4, qr: 0.1, q: 1, g: lerp(0.7, 1.15, third), e: lerp(0.85, 1, third)});
  if (sea > 0.01) for (let k = 0; k < 9; k++) { const T = 1.05, u0 = t * 1.0 + k / 9 * T, n = Math.floor(u0 / T), u = u0 / T - n, h = H3[(n * 7 + k * 13) % 100], h2 = H3[(n * 11 + k * 5 + 3) % 100], s = Math.sin(Math.PI * u), th = h[0] * 6.28, rr = R * (0.35 + 0.5 * h[1]), px = c[0] + rr * Math.cos(th), py = c[1] + rr * Math.sin(th), d = 34 * s, ph = h2[0] * 6.28 + u * 2; [-1, 1].forEach(g => W.ball(W.V(px + g * d * Math.cos(ph), py + g * d * Math.sin(ph), 120 * (h[2] - 0.2)), 19 * s, g > 0 ? '#E3C27A' : '#A9D2FA', sea * a, {rough: 0.45, bias: -7})); }
  if (lat > 0.01) W.lattice(c[0], c[1], 7, 74, a * lat);
  three(stage, PROTON, {rect: [470, 420, 610, 800]});
  K.tagBox(stage, '잠깐 생겼다 사라지는 쿼크', 770, 1120, {size: 27, alpha: a * sea * fadeA(t, pl.h16Sea - 0.2), color: '#C9A24E'});
  K.tagBox(stage, '시공간을 격자로 나눠 계산', 770, 1150, {size: 28, alpha: a * lat, color: PAL.border});
  K.notePlate(stage, 'Yang 외 2018 · 반올림한 값', 770, NOTE_Y + 20, {alpha: a * lat});
}

// ---------------------------------------------------------------------------------------------------
// body — 60 kg 인 사람: 쿼크 본래의 질량 600 g(s18) · 나머지 59 kg 남짓은 갇힌 에너지(s19)
// ---------------------------------------------------------------------------------------------------
function body(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, a = fadeA(t, st, 0.4), f = prog(t, pl.d19 + 0.1, pl.d19 + 2.7), px = lerp(540, 360, prog(t, pl.d18Q - 1.5, pl.d18Q - 0.5));
  K.headList(stage, t, [[0, '60킬로그램인 사람', '쿼크 본래의 질량은 600 g'], [pl.d19 - 0.2, '나머지 59킬로그램', '갇힌 에너지의 무게']]);
  W.aim(sway(t, 4, 12, 11), 7, [px, 860]); W.reset();
  const step = prog(t, pl.d18Kg - 0.5, pl.d18Kg + 0.3), y = 1130 + 10 * step;
  W.person(px, y, 640, t, {a, solid: 1 - f * 0.86, fill: f, ry: 0.25 * Math.sin(t * 0.5)});
  three(stage, ['cyls', 'balls', 'dots', 'glow'], {rect: [0, 420, lerp(1080, 660, prog(t, pl.d18Q - 1.5, pl.d18Q - 0.5)), 770]});
  W.aim(sway(t, 0, 10, 9), 12, [800, 860]); W.reset();
  W.cyl(W.V(px, y + 34, 0), W.V(px, y + 6, 0), 190, '#7F848F', 0, {});
  // 오른쪽 저울 둘: 위 = 쿼크 본래의 질량, 아래 = 갇힌 에너지
  const q = fadeA(t, pl.d18Q - 0.5, 0.6);
  for (let i = 0; i < 3; i++) { const th = t * 0.9 + i * 2.094; W.ball(W.V(800 + 38 * Math.cos(th), 640 + 14 * Math.sin(th * 1.3), 38 * Math.sin(th)), 30 * q, W.QCOL[i], a * q, {rough: 0.42}); }
  if (f > 0.02) W.energy([800, 985], 150 * smooth(f * 1.2), t, {a: a * f, n: 4200, r: 3.6});
  three(stage, PROTON, {rect: [620, 420, 460, 830]});
  K.tagBox(stage, '60 kg', px, 1210, {size: 38, alpha: a * step, color: PAL.border});
  K.bigNumber(stage, '600 g', 800, 550, {size: 74, color: PAL.coolHi, alpha: a * fadeA(t, pl.d18Q - 0.1)});
  K.uText(stage, '쿼크 본래의 질량', 800, 740, {size: 29, weight: 700, color: PAL.muted, align: 'center', alpha: a * fadeA(t, pl.d18Q), ...K.so});
  K.bigNumber(stage, '59 kg 남짓', 800, 1185, {size: 62, alpha: a * fadeA(t, pl.d19 + 0.5)});
  K.uText(stage, '갇힌 에너지', 800, 815, {size: 29, weight: 700, color: PAL.muted, align: 'center', alpha: a * fadeA(t, pl.d19In - 0.2), ...K.so});
}

// ---------------------------------------------------------------------------------------------------
// myth — 힉스 장(온 공간에 깔린 점)이 질량을 주는 것은 쿼크 · 전자 같은 기본 입자
// ---------------------------------------------------------------------------------------------------
function myth(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, a = fadeA(t, st, 0.4), c = [540, 840];
  K.head(stage, '힉스 장이 주는 질량', '쿼크와 전자의 몫', a, fadeA(t, pl.y20Q - 0.2));
  W.aim(sway(t, 8, 10, 12), 16, c); W.reset();
  const pt = k => [540 + (k - 1.5) * 235 + 22 * Math.sin(t * 0.9 + k * 2), 830 + 46 * Math.sin(t * 1.1 + k * 1.6), 60 * Math.sin(t * 0.8 + k)], B = [0, 1, 2, 3].map(pt), g = [0, 1, 2].map(() => fadeA(t, pl.y20Q - 0.3)); g.push(fadeA(t, pl.y20E - 0.2));
  const L = Array.from({length: 9}, (_, i) => W.ink('#8FA9C6', a * (0.2 + 0.1 * i)));
  // 힉스 장: 고르게 깔린 점. 입자 둘레에서 점이 끌려 모인다
  for (let i = 0; i < 25; i++) for (let j = 0; j < 17; j++) for (let k = 0; k < 5; k++) { let x = 540 + (i - 12) * 47, y = 835 + (j - 8) * 47, z = (k - 2) * 90, e = 0; B.forEach((b, n) => { const dx = b[0] - x, dy = b[1] - y, dz = b[2] - z, d2 = dx * dx + dy * dy + dz * dz, w = g[n] * Math.exp(-d2 / 11000); x += dx * w * 0.42; y += dy * w * 0.42; z += dz * w * 0.42; e = Math.max(e, w); }); const v = W.V(x, y + 5 * Math.sin(t * 1.6 + i * 0.6 + j * 0.5), z); W.dots.add(v.x, v.y, v.z, 3.4 + 3 * e, L[Math.min(8, Math.round((k / 4) * 3 + e * 7))]); }
  const cs = [...W.QCOL, '#C7DDF5']; B.forEach((b, k) => W.ball(W.V(...b), (k === 3 ? 30 : 44) * (0.75 + 0.25 * g[k]), cs[k], a, {rough: 0.42, bias: -6}));
  three(stage, ['balls', 'dots']);
  K.tagBox(stage, '쿼크', 423, 1165, {size: 34, alpha: a * g[0], color: PAL.cool}); K.tagBox(stage, '전자', 892, 1165, {size: 34, alpha: a * g[3], color: PAL.border});
  K.notePlate(stage, '점 = 온 공간에 퍼진 힉스 장(설명용)', 540, NOTE_Y, {alpha: a * fadeA(t, st + 0.4)});
}

// ---------------------------------------------------------------------------------------------------
// close — 갇힌 에너지로 가득한 양성자로 돌아와 맺음
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), st = ctx.scene.start, q = prog(t, pl.z21En - 1.4, pl.z21En + 0.8), C = [540, 890], R = lerp(330, 270, q), a = fadeA(t, st, 0.4);
  W.aim(lerp(-10, 16, smooth((t - st) / 9)), 9, C); W.reset();
  W.proton(C, R + 9 * Math.sin(t * 2.4), t, {open: 1, a, n: 8200, r: lerp(3.6, 4.4, q), qr: 0.09, g: 1, speed: lerp(0.9, 1.25, q)});
  three(stage, PROTON, {rect: [0, 505, 1080, 745]});
  K.closing(stage, K.fadeIn(t, pl.z21, 0.5), K.fadeIn(t, pl.z21 + 0.6, 0.5));
}

export const scenes = {hook, origin, inside, scale, essence, box, glue, confine, share, body, myth, close};
