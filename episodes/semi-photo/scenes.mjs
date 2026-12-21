// 103 반도체 공정 3 포토 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 같은 원판(웨이퍼)이 처음과 끝을 잇고, 가운데 축은 '빛 → 마스크 → 렌즈 → 감광액' 한 줄기다 — 회절 모형(essence)과
// 파장·물·비스듬한 조명 비교(wave)는 같은 장치(격자 → 렌즈 → 웨이퍼)를 같은 자로 본다.
// 순서: 결과(감광액 → 노광 → 현상, 빨리 감기) → 무늬 없는 산화막 웨이퍼 → 이름의 뜻·1822 니에프스·1950년대 → 회절과 렌즈(본질)
//       → 바르기 → 마스크·1/4 축소·훑기 → 바뀜·현상·가림막 → 파장·물·비스듬한 조명(193 nm → 40 nm) → 극자외선(흡수·진공·거울)
//       → 수십 번 되풀이 → 맺음.
// 빛나는 것(glowMat·gball·rod glow): 노광 빛(띠·광로·회절광), 햇빛, 극자외선과 그 광원, 이온 줄기. 나머지는 무광.
// 색: 난색 = 감광액(호박색)·햇빛·주제어, 한색 = 노광 빛(보라)·극자외선(청). 산화막 = 짙은 청(무광), 규소 = 청회색.
// 모형 메모: 회절은 0차·±1차만 그린 설명 모형(아베의 결상), 렌즈는 여러 장 묶음을 몇 장으로, 크기·빠르기 비율은 그림용(장면마다 쪽지).
// 2026-12-14 규칙(three.js 정식 도구): 물체는 모두 world3d.mjs(three.js, drawThree)로 그리고, 2D 는 글·계기(자·화살표·식)·이름표뿐.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, HOOK} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, rgba, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.47}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const lin = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const fa = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 1228, R3 = [0, 420, 1080, 830];
const sway = (t, a = 3, w = 0.35) => Math.sin(t * w) * a;

/** 3D 한 번 그리기: 앞에서 채운 풀을 카메라 [yaw, pitch, pivot] 로 그린다. */
function three(stage, cam, alpha = 1, rect = R3) {
  if (alpha <= 0.01) return;
  W.aim(...cam); W.draw(stage, {alpha, rect});
}
/** 빛줄기(빛 = 에너지): a → b, 굵기 w, 색, 세기 k. lam(px) 을 주면 마루(파면)가 lam 간격으로 흘러간다(빠르기 v px/s). */
function beam(a, b, w, col, k, t = 0, lam = 0, v = 120) {
  if (k <= 0.02) return;
  W.rod(a, b, w, col, 0.55 * k, {glow: true});
  if (!lam) return;
  const d = b.clone().sub(a), L = d.length() / 0.01; d.normalize();
  const off = ((t * v) % lam + lam) % lam;
  for (let s = off; s < L; s += lam) {
    const c = a.clone().addScaledVector(d, s * 0.01);
    W.rod(c.clone().addScaledVector(d, -0.03), c.clone().addScaledVector(d, 0.03), w * 1.9, PAL.lightHi, k, {glow: true});
  }
}
/** 2D 화살표(계기). */
function arrow2(stage, x0, y0, x1, y1, col, a = 1, w = 5) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => arrow(stage.ctx, [x0, y0], [x1, y1], col, w, {head: 18}));
}
/** 2D 가로 자(계기): x0 → x1, y, 글 s(아래). */
function hbar(stage, x0, x1, y, s, col, a = 1, size = 26) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    line(c, [[x0, y - 10], [x0, y], [x1, y], [x1, y - 10]], col, 3, {cap: 'butt'});
    K.uText(stage, s, (x0 + x1) / 2, y + 30, {size, weight: 700, color: col, align: 'center', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(2026-11-16 규칙): 0초의 산화막 웨이퍼(짙은 청)에 0~0.5초 감광액(호박색)이 가운데에서 퍼지고,
// 0.45~1.35초 노광 띠가 줄을 차례로 훑어 빛 받은 줄무늬가 바래고, 1.3~1.95초 현상액이 가운데에서 퍼지며 빛 받은 자리가 녹아
// 칸마다 산화막 줄무늬가 드러난다(포토 공정 한 바퀴의 빨리 감기). s01 끝에서 무늬 없는 웨이퍼로 되감고 포스터가 머리글로 접힌다.
// ---------------------------------------------------------------------------------------------------
const FS = 0.2, FIELDS = [];
for (let r = 0; r < 8; r++) for (let i = 0; i < 10; i++) {
  const u = -0.9 + i * FS, v = 0.7 - r * FS;
  if ((Math.abs(u) + FS / 2) ** 2 + (Math.abs(v) + FS / 2) ** 2 <= 0.93) FIELDS.push({u, v, r});
}
const LINES = 5, TRENCH = 0.4;   // 칸 하나의 줄 수, 줄무늬 가운데 빛 받는(녹아 나가는) 몫
function fieldTimes(f) {
  const rowT = (HOOK.scan[1] - HOOK.scan[0]) / HOOK.rows, dir = f.r % 2 ? -1 : 1;
  const te = HOOK.scan[0] + rowT * (f.r + (dir > 0 ? (f.u + 1) / 2 : (1 - f.u) / 2));
  const td = HOOK.dev[0] + (HOOK.dev[1] - HOOK.dev[0] - 0.1) * Math.hypot(f.u, f.v) / 1.0;
  return {te, td};
}
/** 무늬가 든 웨이퍼(hook·close). state(f) → {e: 0..1 노광, d: 0..1 현상}. */
function patternWafer(o, state) {
  W.bigWafer(o);
  const pitch = FS * 0.92 / LINES, tw = pitch * TRENCH;
  for (const f of FIELDS) {
    const {e, d} = state(f); if (e <= 0.01) continue;
    for (let k = 0; k < LINES; k++) {
      const u = f.u - FS * 0.46 + pitch * (k + 0.5);
      if (d < 0.99) W.onWafer(u, f.v, tw, FS * 0.86, 2.5, PAL.resistX, e * (1 - d));
      if (d > 0.01) W.onWafer(u, f.v, tw, FS * 0.86, 1.2, PAL.oxide, d, {bias: 2});
    }
  }
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), q = prog(t, pl.morph[0], pl.morph[1]);
  const back = prog(t, pl.morph[0] - 0.2, pl.morph[0] + 0.9);
  const front = 1.02 * easeInOut(lin(t, HOOK.coat[0], HOOK.coat[1])) * (1 - prog(t, pl.morph[0] + 0.3, pl.h2Ox));
  const tilt = lerp(50, 44, prog(t, 0, HOOK.dev[1]));
  W.reset();
  patternWafer({cx: 540, cy: 905, r: 490, tilt, spin: -6, color: PAL.oxide, color2: PAL.resist, front, th: 16, sheen: 0.5}, f => {
    const {te, td} = fieldTimes(f);
    return {e: fa(t, te, 0.08) * (1 - back), d: fa(t, td, 0.12) * (1 - back)};
  });
  // 노광 띠(빛): 지금 훑는 줄 위의 가는 띠 + 위에서 내려오는 빛줄기
  const rowT = (HOOK.scan[1] - HOOK.scan[0]) / HOOK.rows, rs = (t - HOOK.scan[0]) / rowT;
  if (rs >= 0 && rs < HOOK.rows) {
    const r = Math.floor(rs), s = rs - r, dir = r % 2 ? -1 : 1, u = dir > 0 ? lerp(-0.95, 0.95, s) : lerp(0.95, -0.95, s), v = 0.7 - r * FS;
    if (u * u + v * v < 0.95) {
      W.onWafer(u, v, 0.03, FS * 0.95, 3, PAL.light, 1, {glow: true});
    }
  }
  three(stage, [sway(t, 2), 3, [540, 905]], 1, [0, 400, 1080, 900]);
  K.uText(stage, back > 0.05 ? '되감기' : '빨리 감기', 1020, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'right', alpha: fa(t, 0.3, 0.3) * (1 - fa(t, pl.h2, 0.4)), ...K.so});
  K.tagBox(stage, '빛 193 nm', 190, 1170, {size: 28, alpha: fa(t, pl.h1Lam) * (1 - back), color: PAL.light});
  K.tagBox(stage, '선 40 nm', 890, 1170, {size: 28, alpha: fa(t, pl.h1Line) * (1 - back), color: PAL.warm});
  // s02: 산화막을 입힌 웨이퍼 — 아직 무늬 없음. 칸 자리를 점선 테두리로 한 번 짚는다(앞으로 무늬가 들어갈 자리).
  const a2 = fa(t, pl.h2Ox, 0.4);
  K.tagBox(stage, '산화막', 540, 1170, {size: 28, alpha: a2, color: PAL.oxideHi});
  if (t > pl.h2None - 0.2) {
    const g = fa(t, pl.h2None - 0.2, 0.4) * (1 - fa(t, pl.h2End + 0.3, 0.5));
    const pv = W.project(W.V(540, 905, 0));
    K.note(stage, '아직 회로 무늬 없음', pv[0], 1100, {alpha: g, color: PAL.ink, size: 28});
  }
  K.posterTitle(stage, q, 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — ① 낱말: 포토(빛)·리소(돌)·그래피(쓰기), 돌판 인쇄 ② 1822 니에프스: 금속판 + 아스팔트 → 그림을 덮고 햇빛 → 빛 받은 곳이 굳음
//          → 기름으로 씻자 빛 못 받은 곳(그림의 선 아래)만 녹아 나감 → 무늬가 남음 ③ 1950년대: 판 대신 규소 웨이퍼
// ---------------------------------------------------------------------------------------------------
const PL = {x0: 230, x1: 850, y: 900, th: 22, d: 330, n: 7};
const plW = (PL.x1 - PL.x0) / PL.n;
function stonePrint(t, pl) {
  // 돌판(석회암 덩어리) 위 기름 그림(어두운 줄) — 종이가 내려와 눌렀다 들리면 종이 밑면에 같은 무늬
  W.box(300, 880, 480, 120, 300, PAL.stone, 1, {rough: 0.95});
  for (let k = 0; k < 5; k++) W.box(340 + k * 86, 874, 40, 6, 180, '#2E2A26', 1);
  const press = prog(t, pl.o3Write - 0.4, pl.o3Write + 0.2) * (1 - prog(t, pl.o3Write + 0.6, pl.o3Print + 0.3));
  const py = lerp(700, 862, press), printed = fa(t, pl.o3Write + 0.15, 0.2);
  W.box(320, py - 6, 440, 6, 260, '#E9E3D6', 0.95);
  if (printed > 0.01) for (let k = 0; k < 5; k++) W.box(340 + k * 86, py, 40, 3, 180, '#2E2A26', printed);
  // 빛(포토): 위에서 내려오는 햇빛 줄기 몇 가닥
  const L = fa(t, pl.o3Photo - 0.1, 0.3) * (1 - fa(t, pl.o3Stone + 0.3, 0.5));
  for (let k = 0; k < 4; k++) beam(W.V(330 + k * 120, 470, -40), W.V(370 + k * 110, 860, 0), 6, PAL.sun, L);
}
function niepce(t, pl) {
  const coat = prog(t, pl.o4Coat - 0.4, pl.o4Coat + 0.5), cover = prog(t, pl.o4Cover - 0.3, pl.o4Cover + 0.5) * (1 - prog(t, pl.o5Oil - 0.6, pl.o5Oil));
  const sun = fa(t, pl.o4Sun - 0.1, 0.4) * (1 - fa(t, pl.o5Oil - 0.7, 0.4)), harden = lin(t, pl.o4Sun, pl.o4End + 0.6);
  const front = lerp(PL.x0 - 40, PL.x1 + 60, lin(t, pl.o5Oil, pl.o5Left));
  // 금속판
  W.box(PL.x0, PL.y, PL.x1 - PL.x0, PL.th, PL.d, PAL.plateM, 1, {rough: 0.6, metal: 0.3});
  // 아스팔트 띠(칸): 짝수 칸 = 그림의 선 아래(빛을 못 받음), 홀수 칸 = 빛을 받음
  for (let k = 0; k < PL.n; k++) {
    const x = PL.x0 + k * plW, shaded = k % 2 === 1, h = 16 * coat;
    let col = PAL.bitumen, hh = h;
    if (!shaded) col = harden > 0 ? mixHex(PAL.bitumen, PAL.bitumenHi, harden) : PAL.bitumen;
    if (shaded && t > pl.o5Oil) hh = h * (1 - prog(t, pl.o5Oil + (x - PL.x0) / (PL.x1 - PL.x0) * (pl.o5Left - pl.o5Oil) * 0.8, pl.o5Oil + (x - PL.x0) / (PL.x1 - PL.x0) * (pl.o5Left - pl.o5Oil) * 0.8 + 0.6));
    if (hh > 0.3) W.box(x, PL.y - hh, plW, hh, PL.d - 20, col, 1, {rough: 0.85});
  }
  // 그림(종이)을 덮음: 반투명 종이 + 어두운 선(짝수 칸 위)
  if (cover > 0.01) {
    const y = lerp(640, PL.y - 22, cover);
    W.box(PL.x0 - 20, y - 4, PL.x1 - PL.x0 + 40, 4, PL.d + 20, '#EDE6D6', 0.42 * cover, {bias: 2});
    for (let k = 1; k < PL.n; k += 2) W.box(PL.x0 + k * plW + 4, y - 7, plW - 8, 3, PL.d - 40, '#26221E', cover);
  }
  // 햇빛: 비스듬히 내려오는 줄기(빛 = 에너지). 종이의 선을 지난 줄기는 선 위에서 멈춘다.
  for (let k = 0; k < PL.n * 2; k++) {
    const x = PL.x0 + (k + 0.5) * plW / 2, onLine = Math.floor(k / 2) % 2 === 1;
    beam(W.V(x - 110, 660, -40), W.V(x, onLine ? PL.y - 30 : PL.y - 18, 0), 5, PAL.sun, sun * (onLine ? 0.6 : 1));
  }
  // 기름(씻는 액체): 왼쪽에서 오른쪽으로 덮는 얇은 층
  const oil = fa(t, pl.o5Oil - 0.1, 0.3) * (1 - fa(t, pl.o5Left + 0.4, 0.6));
  if (oil > 0.01 && front > PL.x0) W.box(PL.x0, PL.y - 26, Math.min(PL.x1, front) - PL.x0, 26, PL.d, '#C9B07A', 0.32 * oil, {bias: 3});
}
function mixHex(a, b, k) {
  const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('');
}
function origin(stage, t, p, ctx) {
  const pl = P(ctx), s1 = pl.o4 - 0.3, s3 = pl.o6 - 0.3;
  K.headList(stage, t, [[pl.o3 - 0.2, '이름의 뜻', '포토리소그래피'], [pl.o4 - 0.2, '1822 · 프랑스', '빛으로 무늬를 옮긴 판'], [pl.o6 - 0.2, '1950년대', '판 대신 규소 웨이퍼']]);
  const a1 = 1 - fa(t, s1, 0.4), a2 = fa(t, s1 + 0.1, 0.4) * (1 - fa(t, s3, 0.4)), a3 = fa(t, s3 + 0.1, 0.4);
  if (a1 > 0.01) {
    W.reset(); stonePrint(t, pl);
    three(stage, [-18 + sway(t), 16, [540, 900]], a1);
    const words = [['포토', '빛', pl.o3Photo, PAL.sun], ['리소', '돌', pl.o3Stone, PAL.stone], ['그래피', '쓰기', pl.o3Write, PAL.ink]];
    words.forEach(([g, k, t0, col], i) => {
      const x = 220 + i * 320, al = a1 * fa(t, t0 - 0.1, 0.3);
      if (al < 0.01) return;
      withAlpha(stage.ctx, al, () => {
        K.uText(stage, g, x, 530, {role: 'display', weight: 700, size: 58, color: col, align: 'center', ...K.so});
        K.uText(stage, k, x, 596, {size: 32, weight: 700, color: PAL.muted, align: 'center', ...K.so});
      });
    });
    K.note(stage, '그리스어 — 빛 · 돌 · 쓰기', 540, NOTE_Y, {alpha: a1 * fa(t, pl.o3Write + 0.3), size: 26});
    K.tagBox(stage, '돌판 인쇄술 · 1796', 540, 1110, {size: 28, alpha: a1 * fa(t, pl.o3Print), color: PAL.stone});
  }
  if (a2 > 0.01) {
    W.reset(); niepce(t, pl);
    three(stage, [-20 + sway(t), 22, [540, 880]], a2);
    K.bigNumber(stage, '1822', 540, 540, {size: 84, alpha: a2 * fa(t, pl.o4), sub: '니에프스 · 빛을 받으면 굳는 아스팔트'});
    K.tagBox(stage, '금속판', 160, 1010, {size: 26, alpha: a2 * fa(t, pl.o4Coat)});
    K.tagBox(stage, '그림(종이)', 920, 760, {size: 26, alpha: a2 * fa(t, pl.o4Cover) * (1 - fa(t, pl.o5Oil - 0.6)), color: PAL.stone});
    K.tagBox(stage, '햇빛', 250, 700, {size: 26, alpha: a2 * fa(t, pl.o4Sun) * (1 - fa(t, pl.o5Oil - 0.6)), color: PAL.sun});
    K.tagBox(stage, '기름으로 씻음', 820, 760, {size: 26, alpha: a2 * fa(t, pl.o5Oil) * (1 - fa(t, pl.o5Left + 0.6)), color: PAL.stone});
    K.tagBox(stage, '빛 받은 곳만 남음', 540, 1110, {size: 28, alpha: a2 * fa(t, pl.o5Left - 0.2), color: PAL.warm});
    K.note(stage, '설명 그림 · 실제 판은 판화를 그대로 옮겼다', 540, NOTE_Y, {alpha: a2 * fa(t, pl.o4 + 0.4)});
  }
  if (a3 > 0.01) {
    // 1950년대: 같은 일을 규소 웨이퍼 위에서 — 산화막 웨이퍼 위 감광액 무늬(줄)
    W.reset();
    const sl = prog(t, pl.o6Wafer - 0.3, pl.o6Move + 0.3), y = 930;
    W.disc(W.V(lerp(1300, 540, sl), y, 0), 330, 14, PAL.oxide, 1, [0, 0, 0], {rough: 0.6, metal: 0.2});
    for (let k = 0; k < 9; k++) W.box(lerp(1300, 540, sl) - 250 + k * 60, y - 13, 26, 6, 360 - Math.abs(k - 4) * 40, PAL.resist, fa(t, pl.o6Move, 0.5), {rough: 0.8});
    three(stage, [-14 + sway(t), 30, [540, y]], a3);
    K.bigNumber(stage, '1950년대', 540, 560, {size: 80, alpha: a3 * fa(t, pl.o6), sub: '규소 웨이퍼 위로'});
    K.tagBox(stage, '감광액 무늬', 540, 1150, {size: 26, alpha: a3 * fa(t, pl.o6Move + 0.2), color: PAL.warm});
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — 회절과 렌즈(설명 모형, 아베의 결상): 빛이 격자(틈)를 지나면 0차·±1차로 꺾여 퍼진다. 퍼짐 sin θ = λ ÷ 틈 간격.
// ±1차가 렌즈 안으로 들어와야 웨이퍼 위에 줄무늬가 맺힌다. 렌즈 반지름 = 렌즈가 빛을 받는 각도(개구수 NA)와 같은 자.
// 무대: 위에서 내려오는 빛 → 격자(y GY) → 퍼진 빛 → 렌즈(y LY) → 웨이퍼(y WY). 퍼진 빛이 렌즈 면에 닿는 자리 = 540 ± KS·sin θ.
// ---------------------------------------------------------------------------------------------------
const OPT = {GY: 625, LY: 870, WY: 1105, KS: 170, gx: 540};
/** 광학 한 벌. o: {lam(상대), pitch(상대 — sin θ = lam/pitch), na, tilt(비스듬한 조명 몫, 0..1), water(0..1), tir(0..1), t, k, fix(0..1)} → 맺힌 대비(0..1). */
function optics(o) {
  const {GY, LY, WY, KS, gx} = OPT, t = o.t, k = o.k ?? 1, s1 = o.lam / o.pitch, sh = (o.tilt ?? 0) * s1 / 2;
  const R = KS * o.na, lamPx = 16 + 24 * o.lam;
  // 렌즈(무광 유리) + 테
  W.ball(W.V(gx, LY, 0), R + 6, PAL.glass, 0.32, {sy: 0.16, rough: 0.35});
  W.ring(W.V(gx, LY, 0), R + 6, 4, PAL.mirror, 0.9, [90, 0, 0]);
  // 격자(마스크의 크롬 줄): 틈 간격을 그림 자로
  const gp = clamp(26 * o.pitch, 18, 90), nb = Math.floor(440 / gp);
  for (let i = 0; i <= nb; i++) {
    const x = gx - (nb * gp) / 2 + i * gp;
    W.box(x - gp * 0.28, GY - 6, gp * 0.56, 12, 220, PAL.cr, 1, {rough: 0.5, metal: 0.4});
    if (o.fix > 0.01) for (const zz of [-110, 110]) W.box(x - gp * 0.4, GY - 7, gp * 0.8, 14, 22, PAL.cr, o.fix, {z: zz * 0.95, rough: 0.5, metal: 0.4});
  }
  // 들어오는 빛(위): 비스듬히 비추면 기울어진다
  const inc = -sh * 120;
  for (let i = -2; i <= 2; i++) beam(W.V(gx + i * 60 + inc * 0.5, 565, 0), W.V(gx + i * 60, GY - 8, 0), 6, PAL.light, 0.8 * k, t, lamPx);
  // 회절 차수: 0, ±1 (비스듬한 조명이면 모두 sh 만큼 옮겨진다)
  let caught = 0, got = [];
  for (const m of [-1, 0, 1]) {
    const sn = m * s1 - sh, x = gx + KS * sn, inside = Math.abs(sn) <= o.na + 1e-6;
    if (inside) { caught += Math.abs(m) === 1 ? 1 : 0; got.push(m); }
    // 렌즈 밖으로 나가는 빛: 같은 방향으로, 가로 380 px 까지만 그린다(화면 밖으로 길게 뻗지 않게)
    const f = Math.min(1.25, 380 / Math.max(1, Math.abs(x - gx))), end = inside ? W.V(x, LY, 0) : W.V(gx + (x - gx) * f, GY + 6 + (LY - GY - 6) * f, 0);
    beam(W.V(gx, GY + 6, 0), end, 7, PAL.light, (inside ? 1 : 0.45) * k, t, lamPx);
    if (inside) beam(W.V(x, LY, 0), W.V(gx, WY - 12, 0), 7, PAL.light, k, t, lamPx);
  }
  // 물: 렌즈 아래와 웨이퍼 사이
  if ((o.water ?? 0) > 0.01) W.box(gx - 240, LY + 20, 480, (WY - LY - 32) * o.water, 300, PAL.water, 0.28, {z: 0, bias: 3});
  // 유리에서 공기로 못 나가고 되튕기는 빛(전반사 — 설명 모형): 렌즈 아랫면에서 V 자로 되돌아간다. 물이 차면 아래로 지나간다.
  if ((o.tir ?? 0) > 0.01) for (const sgn of [-1, 1]) {
    const a = W.V(gx + sgn * (R * 0.9), LY - 26, 0), b = W.V(gx + sgn * (R * 0.45), LY + 9, 0);
    beam(a, b, 6, PAL.lightHi, o.tir * k, t);
    const wt = o.water ?? 0;
    beam(b, W.V(gx + sgn * (R * 0.05), LY - 26, 0), 6, PAL.lightHi, o.tir * (1 - wt) * k, t);
    beam(b, W.V(gx + sgn * 30, WY - 12, 0), 6, PAL.lightHi, o.tir * wt * k, t);
  }
  // 웨이퍼(감광액 판)와 맺힌 줄무늬: 0차와 1차가 함께 들어와야 줄무늬(대비)가 생긴다
  const cnt = got.length, con = cnt >= 2 ? 1 : 0;
  W.box(gx - 260, WY, 520, 22, 300, PAL.resist, 1, {rough: 0.85});
  W.box(gx - 260, WY + 22, 520, 26, 300, PAL.oxide, 1, {rough: 0.7});
  return {con, R, s1, sh};
}
/** 맺힌 무늬(빛 = 에너지): 웨이퍼 윗면에 빛줄. con 0 이면 고른 빛. */
function image(con, a, k, pitchPx) {
  const {WY, gx} = OPT;
  if (a <= 0.01) return;
  if (con < 0.5) { W.box(gx - 200, WY - 3, 400, 3, 240, PAL.light, 0.35 * a * k, {glow: true}); return; }
  const n = Math.floor(400 / pitchPx);
  for (let i = 0; i < n; i++) W.box(gx - 200 + i * pitchPx + pitchPx * 0.25, WY - 3, pitchPx * 0.5, 3, 240, PAL.light, a * k, {glow: true});
}
function essence(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.e7 - 0.2, '빛은 파동', '좁은 틈을 지나면 퍼진다'], [pl.e8 - 0.2, '렌즈가 받아야', '무늬가 다시 맺힌다'], [pl.e9 - 0.2, '본질', '파장은 짧게 · 각도는 넓게']]);
  const pitch = lerp(3.2, 1.25, prog(t, pl.e7Narrow - 0.3, pl.e7More + 0.4)) * lerp(1, 0.78, prog(t, pl.e9Thin - 0.4, pl.e9End));
  const na = lerp(0.6, 0.95, prog(t, pl.e8Catch - 0.3, pl.e8Catch + 0.9)) * lerp(1, 1.12, prog(t, pl.e9Ang - 0.2, pl.e9Ang + 0.7));
  const lam = lerp(1, 0.62, prog(t, pl.e9Lam, pl.e9Lam + 0.9));
  const k = fa(t, pl.e7Wave - 0.6, 0.5), spread = fa(t, pl.e7Bend - 0.2, 0.5);
  W.reset();
  const o = optics({lam, pitch: spread > 0.99 ? pitch : lerp(40, pitch, spread), na, t, k});
  image(o.con, fa(t, pl.e7Bend), k, clamp(26 * pitch, 18, 90));
  three(stage, [-16 + sway(t, 2), 14, [540, 900]], 1, [0, 430, 1080, 820]);
  // 계기
  K.tagBox(stage, '틈(격자)', 170, OPT.GY - 30, {size: 26, alpha: fa(t, pl.e7Slit)});
  K.tagBox(stage, '렌즈', 175, OPT.LY, {size: 26, alpha: fa(t, pl.e8Lens), color: PAL.glass});
  const ok = o.con > 0.5;
  K.tagBox(stage, ok ? '무늬가 맺힘' : '무늬가 맺히지 않음', 540, 1200, {size: 28, alpha: fa(t, pl.e7More), color: ok ? PAL.light : PAL.border});
  const pv = W.px(540 + OPT.KS * o.s1, OPT.LY, 0);
  if (!ok) K.note(stage, '렌즈 밖으로', Math.min(940, pv[0] + 40), pv[1] + 70, {alpha: fa(t, pl.e7More) * (1 - fa(t, pl.e8Catch + 0.4)), color: PAL.lightHi, size: 26, align: 'left'});
  const fA = fa(t, pl.e9 - 0.1, 0.5);
  if (fA > 0.01) withAlpha(stage.ctx, fA, () => {
    K.uText(stage, '선 폭 ≈ k₁ × λ ÷ NA', 540, 476, {role: 'display', weight: 700, size: 46, color: PAL.ink, align: 'center', ...K.so});
    K.uText(stage, 'λ 파장 · NA 렌즈가 빛을 받는 각도(개구수)', 540, 530, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...K.so});
  });
  K.note(stage, '설명 모형 — 0차와 ±1차만 그림', 540, 470, {alpha: fa(t, pl.e7Bend + 0.4) * (1 - fA), size: 24});
}

// ---------------------------------------------------------------------------------------------------
// coat — 웨이퍼가 돌고(받침), 가운데 떨어진 감광액이 바깥으로 퍼지며 얇아진다. 남는 감광액은 가장자리에서 날아간다.
// ---------------------------------------------------------------------------------------------------
function coat(stage, t, p, ctx) {
  const pl = P(ctx), cy = 930;
  K.headList(stage, t, [[pl.c10 - 0.2, '① 바르기', '감광액을 얇고 고르게']]);
  const w = 1.2 + 5.0 * prog(t, pl.c10Spin - 0.4, pl.c10Spin + 1.0);           // 그림의 회전 빠르기(rad/s, 실제보다 느리게)
  const ang = (t - pl.c10) * w;                                                 // 근사: 각도는 빠르기 × 시간
  const drop = lin(t, pl.c10Resist - 0.6, pl.c10Resist), spread = prog(t, pl.c10Resist, pl.c10Spread + 0.8);
  W.reset();
  W.box(490, cy + 14, 100, 140, 100, '#4A4C52', 1, {rough: 0.6, metal: 0.3});   // 받침(돌림 축)
  W.disc(W.V(540, cy, 0), 330, 14, PAL.oxide, 1, [0, ang * 57.3, 0], {rough: 0.6, metal: 0.2});
  // 돌고 있음을 보이는 표식(웨이퍼 가장자리의 노치 자리)
  const nx = 540 + Math.cos(ang) * 300, nz = Math.sin(ang) * 300;
  W.ballPx(nx, cy - 9, nz, 10, PAL.siHi, 1);
  // 노즐과 떨어지는 방울
  W.rod(W.V(540, 460, 0), W.V(540, 600, 0), 22, '#6C6A66', 1);
  if (drop > 0 && drop < 1) W.ballPx(540, lerp(610, cy - 12, drop * drop), 0, 16, PAL.resist, 1);
  // 퍼지는 감광액(두께는 퍼질수록 얇아짐 — 그림의 자)
  const R = lerp(20, 332, spread), th = lerp(18, 3, spread);
  if (drop >= 1) W.disc(W.V(540, cy - 7 - th / 2, 0), R, th, PAL.resist, 1, [0, ang * 57.3, 0], {rough: 0.8, metal: 0});
  // 가장자리에서 날아가는 방울: 놓인 뒤에는 곧게(바깥·접선 방향)
  if (spread > 0.6) for (let i = 0; i < 14; i++) {
    const t0 = pl.c10Spread - 0.3 + i * 0.12, u = t - t0; if (u < 0 || u > 0.7) continue;
    const a0 = rnd(i) * 6.283, x0 = Math.cos(a0) * 335, z0 = Math.sin(a0) * 335, vx = Math.cos(a0) - Math.sin(a0), vz = Math.sin(a0) + Math.cos(a0);
    W.ballPx(540 + x0 + vx * u * 420, cy - 8, z0 + vz * u * 420, 6, PAL.resist, 1 - u / 0.7);
  }
  three(stage, [sway(t, 2), 32, [540, cy]], 1, [0, 430, 1080, 820]);
  K.tagBox(stage, '감광액', 820, 600, {size: 28, alpha: fa(t, pl.c10Resist), color: PAL.warm});
  K.tagBox(stage, '빠르게 회전', 220, 1160, {size: 26, alpha: fa(t, pl.c10Spin)});
  // 두께 계기: 막대가 퍼짐과 함께 줄어든다
  const bx = 880, by = 1060, bh = lerp(60, 10, spread), bA = fa(t, pl.c10Resist + 0.3);
  if (bA > 0.01) withAlpha(stage.ctx, bA, () => {
    stage.ctx.fillStyle = PAL.resist; stage.ctx.fillRect(bx, by + 60 - bh, 70, bh);
    K.uText(stage, '두께', bx + 35, by + 96, {size: 24, weight: 700, color: PAL.muted, align: 'center', ...K.so});
  });
  K.note(stage, '회전과 두께는 그림용 · 실제는 1분에 수천 번 돈다', 540, NOTE_Y, {alpha: fa(t, pl.c10Spin + 0.4)});
}

// ---------------------------------------------------------------------------------------------------
// expose — 투영 노광 장치(설명 그림): 빛(위, 가는 띠) → 마스크(석영 판 + 크롬 줄, 칩 무늬의 4배) → 렌즈 묶음 → 웨이퍼(감광액).
// 렌즈가 무늬를 1/4 로 줄이고 뒤집어 맺으므로, 띠가 칸을 훑는 동안 마스크는 웨이퍼의 4배 빠르기로 반대 방향으로 움직인다.
// 마스크 점 m(마스크 가운데 Xm 기준)은 웨이퍼 위 540 − (Xm + m − 540)/4 에 맺힌다 — 계기(화살표 4v · v)도 같은 식에서.
// ---------------------------------------------------------------------------------------------------
const EX = {MY: 560, MW: 640, ML: 512, LY0: 640, LY1: 930, WY: 1090, WR: 320, FL: 128, FP: 150};
const FIELD_X = [-EX.FP, 0, EX.FP];      // 웨이퍼 위 칸 세 개(웨이퍼 가운데 기준)
function scanState(t, pl) {
  // 웨이퍼 가운데 Xw, 마스크 가운데 Xm, 지금 훑는 칸 i, 칸 안 띠 자리(s), 방향 dir
  const S = pl.scans; let Xw = 540 - FIELD_X[0], Xm = 540, i = -1, s = 0, dir = 1, on = false;
  for (let j = 0; j < S.length; j++) {
    const [a, b] = S[j], d = j % 2 ? -1 : 1;
    const startOff = d * -EX.FL / 2, endOff = d * EX.FL / 2;
    if (t < a) {
      if (j === 0) { Xw = 540 - FIELD_X[0]; Xm = 540; }
      else { // 칸 사이: 다음 칸으로 옮김(스텝) — 마스크도 다음 훑기의 출발점으로
        const pa = S[j - 1][1], pd = (j - 1) % 2 ? -1 : 1, u = prog(t, pa, a);
        const from = 540 - FIELD_X[j - 1] + pd * EX.FL / 2, to = 540 - FIELD_X[j] + startOff;
        Xw = lerp(from, to, u); Xm = 540 - 4 * lerp(pd * EX.FL / 2, startOff, u);
      }
      break;
    }
    if (t <= b) { s = lin(t, a, b); const off = lerp(startOff, endOff, s); Xw = 540 - FIELD_X[j] + off; Xm = 540 - 4 * off; i = j; dir = d; on = true; break; }
    const off = endOff; Xw = 540 - FIELD_X[j] + off; Xm = 540 - 4 * off; i = j; dir = d;
  }
  // 첫 훑기 전에는 마스크가 출발점(+256)으로 미리 옮겨 간다
  if (t < S[0][0]) { const u = prog(t, S[0][0] - 1.0, S[0][0]); Xw = 540 - FIELD_X[0] + lerp(0, -EX.FL / 2, u); Xm = 540 + lerp(0, 4 * EX.FL / 2, u); }
  return {Xw, Xm, i, s, dir, on};
}
function expose(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.x11 - 0.2, '② 노광', '마스크 — 무늬를 4배로'], [pl.x12 - 0.2, '② 노광', '렌즈가 1/4 로 줄여 맺는다'], [pl.x13 - 0.2, '② 노광', '빛 띠가 한 칸을 훑는다']]);
  const st = scanState(t, pl), mIn = prog(t, pl.x11Mask - 0.6, pl.x11Mask + 0.4), crA = prog(t, pl.x11Cr - 0.2, pl.x11Cr + 0.8);
  const light = fa(t, pl.x12 - 0.1, 0.4), slit = prog(t, pl.x13Band - 0.5, pl.x13Band + 0.1);
  const Xm = lerp(-400, st.Xm, mIn);
  W.reset();
  // 광원(위)
  W.box(380, 452, 320, 16, 200, '#5C5E66', 1, {rough: 0.6, metal: 0.3});
  // 마스크: 석영 판 + 크롬 줄(칩 무늬, 4배)
  W.box(Xm - EX.MW / 2, EX.MY - 7, EX.MW, 14, 250, PAL.quartz, 0.5, {bias: 2, rough: 0.3});
  const nL = 8, mp = EX.ML / nL;
  // 크롬(빛을 막음)은 틈 사이: 틈 k(빛이 지나는 곳)는 [k·mp + 0.3mp, k·mp + 0.7mp] — 맺힌 빛줄·잠상은 이 틈의 상이다.
  // 크롬 조각 j = 0..nL: [j·mp − 0.3mp, j·mp + 0.3mp] 를 마스크 무늬 폭 [0, ML] 안으로 자른 것(양 끝은 0.3mp 폭).
  for (let j = 0; j <= nL; j++) {
    const show = clamp(crA * (nL + 1) - j), x0 = Math.max(0, j * mp - mp * 0.3), x1 = Math.min(EX.ML, j * mp + mp * 0.3);
    if (show > 0.01) W.box(Xm - EX.ML / 2 + x0, EX.MY - 12, x1 - x0, 5, 200, PAL.cr, show, {rough: 0.5, metal: 0.4, bias: 2});
  }
  // 렌즈 묶음(통 + 렌즈 넉 장)
  W.tube(W.V(540, (EX.LY0 + EX.LY1) / 2, 0), 150, EX.LY1 - EX.LY0, '#8A8F99', 0.22);
  [EX.LY0 + 30, EX.LY0 + 110, EX.LY0 + 190, EX.LY1 - 30].forEach((y, i) => W.ball(W.V(540, y, 0), [128, 140, 120, 96][i], PAL.glass, 0.34, {sy: 0.18, rough: 0.35}));
  // 웨이퍼(감광액) + 칸
  const Xw = st.Xw;
  W.disc(W.V(Xw, EX.WY + 10, 0), EX.WR, 14, PAL.oxide, 1, [0, 0, 0], {rough: 0.6, metal: 0.2});
  W.disc(W.V(Xw, EX.WY + 1, 0), EX.WR - 4, 4, PAL.resist, 1, [0, 0, 0], {rough: 0.85, metal: 0});
  for (let r = -1; r <= 1; r++) for (let c = -2; c <= 2; c++) {
    if (Math.hypot(Math.abs(c * EX.FP) + EX.FL / 2, Math.abs(r * EX.FP) + EX.FL / 2) > EX.WR - 8) continue;
    W.box(Xw + c * EX.FP - EX.FL / 2, EX.WY - 1.5, EX.FL, 1.2, EX.FL, '#B57424', 0.5, {z: r * EX.FP, bias: 1});
  }
  // 칸에 남은 잠상(빛 받은 줄 — 바랜 감광액): 다 훑은 칸은 전부, 훑는 칸은 띠가 지나간 만큼
  const wp = EX.FL / nL;
  for (let j = 0; j < FIELD_X.length; j++) {
    let lo = 0, hi = 0; const d = j % 2 ? -1 : 1, fx = Xw + FIELD_X[j];
    if (j < st.i || (j === st.i && !st.on)) { lo = -EX.FL / 2; hi = EX.FL / 2; }
    else if (j === st.i && st.on) { const u = 540 - fx; if (d > 0) { lo = u; hi = EX.FL / 2; } else { lo = -EX.FL / 2; hi = u; } }
    else continue;
    for (let k = 0; k < nL; k++) {
      // 칸 안 줄 k(웨이퍼 쪽 자리) — 마스크 줄을 뒤집어 1/4 로: 마스크 줄 k 는 웨이퍼에서 (nL−1−k) 자리
      const x0 = -EX.FL / 2 + (nL - 1 - k) * wp + wp * 0.3, x1 = x0 + wp * 0.4;
      const a = Math.max(x0, lo), b = Math.min(x1, hi); if (b - a < 0.5) continue;
      W.box(fx + a, EX.WY - 3, b - a, 2, EX.FL * 0.86, PAL.resistX, 1, {bias: 2});
    }
  }
  // 빛: 광원 → (s12) 마스크 전체 / (s13) 가는 띠 → 렌즈 → 웨이퍼 칸(1/4, 뒤집힘)
  const wide = 1 - slit, k = light;
  if (k > 0.01) {
    const band = lerp(EX.ML / 2, 14, slit);              // 마스크 위 빛 띠의 반폭
    // 광로는 마스크의 틈(크롬 사이) 자리로 그린다: 틈 0·2·5·7 의 가운데 = 마스크 가운데에서 ±224·±96 px(= ±0.875·±0.375 × 반폭 256).
    // 훑기에서는 띠가 좁아져(반폭 14) 광로가 띠 안으로 모인다.
    for (const f of [-0.875, -0.375, 0.375, 0.875]) {
      const xm = 540 + f * band, xw = 540 - (xm - 540) / 4;
      beam(W.V(xm, 470, 0), W.V(xm, EX.MY - 8, 0), 6, PAL.light, k * (wide > 0.5 ? 1 : 0.85), t);
      beam(W.V(xm, EX.MY + 12, 0), W.V(540 + (xm - 540) * 0.75, EX.LY0 + 30, 0), 6, PAL.light, k, t);
      beam(W.V(540 + (xm - 540) * 0.75, EX.LY0 + 30, 0), W.V(xw, EX.WY - 4, 0), 6, PAL.light, k, t);
    }
    // s12: 마스크 무늬 전체가 1/4 로 줄어 칸 위에 빛줄로 맺힘(잠깐) — 훑기에서는 띠 자리만
    const img = fa(t, pl.x12Quarter - 0.2, 0.4) * (1 - slit);
    if (img > 0.01) for (let kk = 0; kk < nL; kk++) {
      const xm = Xm - EX.ML / 2 + kk * mp + mp * 0.5, xw = 540 - (xm - 540) / 4;
      W.box(xw - wp * 0.2, EX.WY - 4, wp * 0.4, 2, EX.FL * 0.8, PAL.lightHi, img, {glow: true, bias: 3});
    }
    if (slit > 0.5 && st.on) W.box(540 - 3, EX.WY - 5, 6, 3, EX.FL * 0.9, PAL.lightHi, 1, {glow: true, bias: 3});
  }
  three(stage, [-22 + sway(t, 1.5), 13, [540, 860]], 1, [0, 430, 1080, 830]);
  // 계기
  const mp2 = W.px(Xm + EX.MW / 2, EX.MY, 0);
  K.tagBox(stage, '마스크', 150, EX.MY - 40, {size: 26, alpha: fa(t, pl.x11Mask)});
  K.tagBox(stage, '석영 판 + 크롬', 170, EX.MY + 50, {size: 24, alpha: fa(t, pl.x11Quartz) * (1 - fa(t, pl.x13Band - 0.4)), color: PAL.quartz});
  K.tagBox(stage, '렌즈', 160, (EX.LY0 + EX.LY1) / 2, {size: 26, alpha: fa(t, pl.x12Lens), color: PAL.glass});
  K.tagBox(stage, '웨이퍼 · 감광액', 170, EX.WY + 70, {size: 26, alpha: fa(t, pl.x11 + 0.3), color: PAL.warm});
  // 4배 자: 마스크 무늬 폭 ↔ 웨이퍼 칸 폭 (s11 '네' 부터, 훑기 전까지)
  const rA = fa(t, pl.x11Four - 0.1) * (1 - fa(t, pl.x13Band - 0.4));
  if (rA > 0.01) {
    const a0 = W.px(Xm - EX.ML / 2, EX.MY - 10, 120), a1 = W.px(Xm + EX.ML / 2, EX.MY - 10, 120);
    hbar(stage, a0[0], a1[0], a0[1] - 36, '×4', PAL.ink, rA, 28);
    const b0 = W.px(Xw + FIELD_X[0] - EX.FL / 2, EX.WY, 140), b1 = W.px(Xw + FIELD_X[0] + EX.FL / 2, EX.WY, 140);
    hbar(stage, b0[0], b1[0], b0[1] + 26, '×1', PAL.ink, rA * fa(t, pl.x12Quarter - 0.2), 26);
  }
  K.tagBox(stage, '1/4', 860, 1010, {size: 34, alpha: fa(t, pl.x12Quarter) * (1 - fa(t, pl.x13Band - 0.4)), color: PAL.light, role: 'display'});
  // 훑기 계기: 화살표 길이 4 : 1, 방향은 서로 반대(같은 식에서)
  const vA = fa(t, pl.x13Fast - 0.3), dir = st.dir;
  if (vA > 0.01) {
    const yM = 500, yW = 1200;
    arrow2(stage, 540 + dir * 120, yM, 540 - dir * 120, yM, PAL.lightHi, vA * (st.on ? 1 : 0.5));
    K.uText(stage, '마스크 4v', 540 - dir * 180, yM, {size: 26, weight: 700, color: PAL.lightHi, align: 'center', alpha: vA, ...K.so});
    arrow2(stage, 540 - dir * 30, yW, 540 + dir * 30, yW, PAL.warmHi, vA * (st.on ? 1 : 0.5));
    K.uText(stage, '웨이퍼 v', 540 + dir * 110, yW, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', alpha: vA, ...K.so});
  }
  const done = st.i < 0 ? 0 : st.i + (st.on ? 0 : 1);
  K.uText(stage, `노광한 칸 ${done}`, 1010, 1140, {size: 28, weight: 700, color: PAL.ink, align: 'right', alpha: fa(t, pl.x13Scan - 0.2), ...K.so});
  K.note(stage, '장치 모양·빠르기는 그림용 · 실제 렌즈는 수십 장', 540, NOTE_Y, {alpha: fa(t, pl.x12 + 0.3) * (1 - vA), size: 24});
}

// ---------------------------------------------------------------------------------------------------
// develop — 단면 덩어리: 규소 + 산화막 + 감광액(호박색). 빛 받은 기둥(바랜)은 분자가 바뀌고, 현상액이 왼쪽부터 덮으면
// 그 기둥만 녹아 나가 홈이 된다. 남은 감광액이 가림막 — 위에서 오는 알갱이는 감광액에 막히고 홈으로만 들어간다(다음 공정의 예고).
// ---------------------------------------------------------------------------------------------------
const DV = {x0: 170, x1: 910, top: 800, rs: 880, ox: 912, bot: 1120, d: 300, cols: [0.12, 0.31, 0.5, 0.69, 0.88], cw: 72};
function develop(stage, t, p, ctx) {
  const pl = P(ctx), Wd = DV.x1 - DV.x0;
  K.headList(stage, t, [[pl.d14 - 0.2, '③ 현상', '빛 받은 곳이 녹는 감광액'], [pl.d15 - 0.2, '③ 현상', '감광액에 무늬가 새겨진다'], [pl.d16 - 0.2, '③ 현상', '남은 감광액 = 가림막']]);
  const chg = lin(t, pl.d14Mol - 0.2, pl.d14Mol + 1.2), front = lerp(DV.x0 - 60, DV.x1 + 80, lin(t, pl.d15Pour - 0.2, pl.d15Out + 1.0));
  const liq = fa(t, pl.d15Pour - 0.3, 0.3) * (1 - fa(t, pl.d15Carve + 0.4, 0.6));
  W.reset();
  W.box(DV.x0, DV.ox, Wd, DV.bot - DV.ox, DV.d, PAL.si, 1, {rough: 0.7});
  W.box(DV.x0, DV.rs, Wd, DV.ox - DV.rs, DV.d, PAL.oxide, 1, {rough: 0.7});
  // 감광액: 기둥 사이(빛 못 받음)는 그대로, 기둥(빛 받음)은 분자가 바뀌어 바래고 현상액이 닿으면 녹는다
  const xs = DV.cols.map(c => DV.x0 + c * Wd), edges = [DV.x0];
  xs.forEach(x => edges.push(x - DV.cw / 2, x + DV.cw / 2)); edges.push(DV.x1);
  for (let i = 0; i < edges.length; i += 2) W.box(edges[i], DV.top, edges[i + 1] - edges[i], DV.rs - DV.top, DV.d, PAL.resist, 1, {rough: 0.85});
  xs.forEach((x, i) => {
    const ci = clamp(chg * 5 - i), t0 = pl.d15Pour + (x - DV.x0) / Wd * (pl.d15Out + 1.0 - pl.d15Pour) - 0.1;
    const h = (DV.rs - DV.top) * (1 - prog(t, t0, t0 + 0.7));
    if (h > 0.5) W.box(x - DV.cw / 2, DV.rs - h, DV.cw, h, DV.d, mixHex(PAL.resist, PAL.resistX, ci), 1, {rough: 0.85});
    // 바뀐 분자(작은 공) — 기둥 속에서 색이 바뀜
    if (h > 10) for (let m = 0; m < 6; m++) W.ballPx(x + (rnd(m + i * 7) - 0.5) * DV.cw * 0.7, DV.rs - h * (0.15 + 0.7 * rnd(m + 31 + i)), (rnd(m + 13 + i) - 0.5) * DV.d * 0.8, 7, ci > 0.5 ? '#F7EBD0' : '#A9671E', 1);
  });
  // 현상액: 왼쪽부터 덮는 반투명 층
  if (liq > 0.01 && front > DV.x0) W.box(DV.x0, DV.top - 34, Math.min(DV.x1, front) - DV.x0, 34 + (DV.rs - DV.top) * 0.5, DV.d + 10, PAL.dev, 0.3 * liq, {bias: 3});
  // 가림막 예고: 위에서 오는 알갱이(빛 아님, 무광) — 감광액에 막히고 홈으로만 들어간다
  const shA = fa(t, pl.d16Shield - 0.3, 0.4);
  if (shA > 0.01) for (let k = 0; k < 40; k++) {
    const ts = pl.d16Shield - 0.4 + k * 0.07, u = (t - ts) / 0.6; if (u < 0) continue;
    const x = DV.x0 + 20 + rnd(k + 5) * (Wd - 40), z = (rnd(k + 9) - 0.5) * DV.d * 0.8;
    const inHole = xs.some(c => Math.abs(x - c) < DV.cw / 2 - 6), yEnd = inHole ? DV.rs - 6 : DV.top - 6;
    W.ballPx(x, lerp(500, yEnd, Math.min(1, u)), z, 8, PAL.ion, shA * (u < 1 ? 1 : clamp(1.6 - u)));
  }
  three(stage, [-24 + sway(t), 20, [540, 960]], 1, [0, 430, 1080, 820]);
  // 계기·이름표
  K.tagBox(stage, '감광액', 160, 740, {size: 26, alpha: fa(t, pl.d14), color: PAL.warm});
  K.tagBox(stage, '산화막', 960, 920, {size: 24, alpha: fa(t, pl.d14 + 0.3), color: PAL.oxideHi});
  K.tagBox(stage, '규소', 960, 1060, {size: 24, alpha: fa(t, pl.d14 + 0.3)});
  K.tagBox(stage, '빛 받은 곳', 540, 640, {size: 26, alpha: fa(t, pl.d14Mol) * (1 - fa(t, pl.d15Out + 0.6)), color: PAL.light});
  K.tagBox(stage, '현상액', 260, 640, {size: 26, alpha: liq, color: PAL.dev});
  const cA = fa(t, pl.d16Cut - 0.1) * (1 - fa(t, pl.d16Shield - 0.4)), kA = fa(t, pl.d16Keep - 0.1) * (1 - fa(t, pl.d16Shield - 0.4));
  if (cA > 0.01) xs.forEach(x => { const q = W.px(x, DV.top - 30, DV.d / 2); arrow2(stage, q[0], q[1] - 90, q[0], q[1] - 10, PAL.warmHi, cA, 4); });
  K.tagBox(stage, '깎을 곳', 540, 600, {size: 26, alpha: cA, color: PAL.warm});
  K.tagBox(stage, '남길 곳', 820, 1190, {size: 26, alpha: kA, color: PAL.ink});
  K.tagBox(stage, '가림막', 540, 600, {size: 28, alpha: shA, color: PAL.warm});
  // 대조 쪽지(s14 '거꾸로'): 1822 아스팔트는 빛 받은 곳이 남았다
  K.note(stage, '1822 아스팔트: 빛 받은 곳이 남음  ↔  오늘의 감광액: 빛 받은 곳이 녹음', 540, NOTE_Y, {alpha: fa(t, pl.d14Rev - 0.1) * (1 - fa(t, pl.d15 - 0.2)), size: 24});
  K.note(stage, '단면 · 두께 비율은 그림용', 540, NOTE_Y, {alpha: fa(t, pl.d15) , size: 24});
}

// ---------------------------------------------------------------------------------------------------
// wave — 같은 장치(essence)로 조건 하나씩: 목표 무늬는 선 40 nm(주기 80 nm). 파장 365 → 248 → 193 nm(퍼짐 sin θ = λ/80 nm 가 줄어듦),
// 물(NA 0.93 → 1.35, 렌즈 원이 커짐 — 되튕기던 빛이 웨이퍼로), 비스듬한 조명(차수가 옆으로 옮겨 0차와 1차가 함께 렌즈 안) + 미리 고친 마스크.
// 계기의 선 폭 = k₁ × λ ÷ NA(같은 렌즈라면 k₁ 0.4): 157 → 107 → 83 → 57 → 40 nm(k₁ 0.28). 그림의 퍼짐 자는 sin θ 를 KS px 로.
// ---------------------------------------------------------------------------------------------------
const WV = {p: 80};
function waveState(t, pl) {
  let lam = 365; if (t >= pl.v17L248 - 0.1) lam = lerp(365, 248, prog(t, pl.v17L248 - 0.1, pl.v17L248 + 0.6));
  if (t >= pl.v18L193 - 0.2) lam = lerp(248, 193, prog(t, pl.v18L193 - 0.2, pl.v18L193 + 0.5));
  const water = prog(t, pl.v18Water - 0.1, pl.v18Water + 0.9), na = lerp(0.93, 1.35, water);
  const tilt = prog(t, pl.v19Tilt - 0.2, pl.v19Tilt + 0.7), fix = prog(t, pl.v19Fix - 0.2, pl.v19Fix + 0.6);
  const k1 = lerp(0.4, 0.31, tilt) - 0.03 * fix;   // 비스듬한 조명으로 0.31, 미리 고친 마스크까지 0.28
  return {lam, water, na, tilt, fix, k1, cd: k1 * lam / na};
}
function wave(stage, t, p, ctx) {
  const pl = P(ctx), s = waveState(t, pl);
  K.headList(stage, t, [[pl.v17 - 0.2, '파장을 짧게', '365 → 248 → 193 nm'], [pl.v18 - 0.2, '각도를 넓게', '렌즈와 웨이퍼 사이에 물'], [pl.v19 - 0.2, '비추는 법을 다듬어', '193 nm 빛으로 40 nm 선']]);
  W.reset();
  const o = optics({lam: s.lam / 193, pitch: WV.p / 193, na: s.na, tilt: s.tilt, water: s.water, fix: s.fix,
    tir: fa(t, pl.v18Water - 0.6, 0.4) * (1 - fa(t, pl.v19 - 0.3, 0.5)), t, k: 1});
  image(o.con, 1, 1, 22);
  three(stage, [-16, 14, [540, 900]], 1, [0, 430, 1080, 820]);
  // 계기: 식과 값(같은 시계)
  const c = stage.ctx, A = fa(t, pl.v17 + 0.1);
  withAlpha(c, A, () => {
    K.uText(stage, `λ ${Math.round(s.lam)} nm   NA ${s.na.toFixed(2)}   k₁ ${s.k1.toFixed(2)}`, 540, 476, {role: 'display', weight: 700, size: 38, color: PAL.ink, align: 'center', ...K.so});
    K.uText(stage, `선 폭 ≈ k₁ × λ ÷ NA ≈ ${Math.round(s.cd)} nm`, 540, 530, {size: 30, weight: 700, color: s.cd <= 41 ? PAL.warmHi : PAL.muted, align: 'center', ...K.so});
  });
  K.tagBox(stage, '수은등', 175, 600, {size: 24, alpha: fa(t, pl.v17L365) * (1 - fa(t, pl.v17L248 - 0.2)), color: PAL.light});
  K.tagBox(stage, '레이저', 175, 600, {size: 24, alpha: fa(t, pl.v17L248), color: PAL.light});
  K.tagBox(stage, '물', 880, 1030, {size: 26, alpha: s.water, color: PAL.water});
  K.tagBox(stage, '되튕기던 빛', 880, 870, {size: 24, alpha: fa(t, pl.v18Bounce - 0.2) * (1 - fa(t, pl.v19 - 0.3)), color: PAL.lightHi});
  K.tagBox(stage, '비스듬히 비춤', 880, 600, {size: 24, alpha: fa(t, pl.v19Tilt), color: PAL.light});
  K.tagBox(stage, '미리 고친 마스크', 200, 690, {size: 24, alpha: fa(t, pl.v19Fix)});
  const ok = o.con > 0.5, done = ok && s.cd <= 40.5;
  K.tagBox(stage, done ? '40 nm 선이 맺힘' : ok ? '줄무늬가 맺힘 — 모서리는 아직 무딤' : '목표 40 nm 선 — 아직 맺히지 않음', 540, 1200, {size: 26, alpha: A, color: done ? PAL.warm : ok ? PAL.light : PAL.border});
  K.bigNumber(stage, '193 ÷ 40 ≈ 5', 880, 760, {size: 40, alpha: fa(t, pl.v19Fifth) * (1 - fa(t, pl.v19End + 0.3)), color: PAL.warmHi});
}

// ---------------------------------------------------------------------------------------------------
// euv — ① 광원(주석 플라스마)에서 나온 13.5 nm 빛이 공기 상자를 지나며 곧 사라지고, 유리 덩어리에서도 사라진다(흡수)
//       ② 통의 공기를 빼고(진공) 다층막 거울 넉 장으로 반사해 웨이퍼에 모은다 — 거울마다 약 70% 만 반사(빛 세기 계기)
// ---------------------------------------------------------------------------------------------------
const UV = {src: [150, 860], path: [[150, 860], [330, 560], [790, 660], [380, 900], [800, 1000], [560, 1170]]};
function euv(stage, t, p, ctx) {
  const pl = P(ctx), sw = pl.u21 - 0.3;
  K.headList(stage, t, [[pl.u20 - 0.2, '극자외선 13.5 nm', '공기도 유리도 흡수한다'], [pl.u21 - 0.2, '극자외선 13.5 nm', '진공 속, 거울로 모은다']]);
  const a1 = 1 - fa(t, sw, 0.4), a2 = fa(t, sw + 0.1, 0.4);
  if (a1 > 0.01) {
    W.reset();
    const src = fa(t, pl.u20Euv - 0.3, 0.3);
    W.gball(W.V(200, 760, 0), 26 + 3 * Math.sin(t * 17), PAL.euv, src * 1.2);
    // 공기 상자: 빛이 들어가 짧게 가다 사라진다(세기가 거리에 따라 줄어듦)
    const airA = fa(t, pl.u20Air - 0.4, 0.3);
    W.box(300, 680, 300, 160, 220, '#9AA3AE', 0.16 * airA, {bias: 3});
    for (let i = 0; i < 26; i++) W.ballPx(310 + rnd(i) * 280, 690 + rnd(i + 3) * 140, (rnd(i + 7) - 0.5) * 200, 5, '#AEB6BF', 0.7 * airA);
    const reach = lin(t, pl.u20Euv, pl.u20Euv + 0.8);
    for (let x = 230; x < 230 + 760 * reach; x += 14) {
      const inAir = x > 300 && x < 600, inGlass = x > 700 && x < 860, dx = inAir ? x - 300 : x > 600 ? 300 : 0;
      let k = Math.exp(-dx / (airA > 0.5 ? 40 : 1e6));
      if (x > 700) k *= Math.exp(-(Math.min(x, 860) - 700) / (fa(t, pl.u20Glass - 0.3, 0.3) > 0.5 ? 12 : 1e6));
      if (k < 0.04) break;
      W.rod(W.V(x, 760, 0), W.V(x + 12, 760, 0), 9, PAL.euv, src * k, {glow: true});
    }
    const gA = fa(t, pl.u20Glass - 0.4, 0.3);
    W.box(700, 690, 160, 140, 200, PAL.glass, 0.45 * gA, {bias: 2, rough: 0.3});
    three(stage, [-14 + sway(t), 12, [540, 760]], a1);
    K.tagBox(stage, '광원(주석 플라스마)', 200, 900, {size: 24, alpha: a1 * src, color: PAL.euv});
    K.tagBox(stage, '공기', 450, 610, {size: 26, alpha: a1 * airA});
    K.tagBox(stage, '유리', 780, 610, {size: 26, alpha: a1 * gA, color: PAL.glass});
    K.bigNumber(stage, '13.5 nm', 540, 1080, {size: 72, alpha: a1 * fa(t, pl.u20Lam), color: PAL.coolHi, sub: '극자외선'});
  }
  if (a2 > 0.01) {
    W.reset();
    const vac = prog(t, pl.u21Vac - 0.2, pl.u21Vac + 1.0), mir = fa(t, pl.u21Mir - 0.4, 0.4);
    // 진공 통(무광 반투명) — 공기 알갱이가 빠져나간다
    W.box(120, 470, 840, 760, 360, '#7C838D', 0.1, {bias: 4});
    for (let i = 0; i < 30; i++) {
      const x0 = 150 + rnd(i) * 780, y0 = 500 + rnd(i + 3) * 700, dx = (x0 - 540) * 1.6 * vac;
      W.ballPx(x0 + dx, y0, (rnd(i + 7) - 0.5) * 300, 5, '#AEB6BF', 0.7 * (1 - vac));
    }
    // 거울 넉 장(다층막) + 반사형 마스크(둘째) — 빛은 거울에서 꺾이며 세기가 약 70% 씩
    const pts = UV.path;
    [1, 2, 3, 4].forEach(i => {
      const [x, y] = pts[i], n = i === 2 ? 0 : (i % 2 ? 25 : -25);
      W.disc(W.V(x, y, 0), i === 2 ? 110 : 90, 16, i === 2 ? PAL.cr : PAL.mirror, mir, [0, 0, n], {rough: 0.45, metal: 0.4});
    });
    W.gball(W.V(...pts[0], 0), 22 + 2 * Math.sin(t * 17), PAL.euv, 1.1 * fa(t, pl.u21, 0.3));
    // 광로의 진행(구간 수 0..5): 구간 경계 시각은 plan 의 u21Seg — 거울에 닿는 순간(u21MirHit)에 소리 u_mir 가 난다.
    const Sg = pl.u21Seg; let go = 0;
    for (let s = 0; s < 5; s++) go += lin(t, Sg[s], Sg[s + 1]);
    let k = 1;
    for (let s = 0; s < 5; s++) {
      const u = clamp(go - s); if (u <= 0) break;
      const a = W.V(...pts[s], 0), b = W.V(lerp(pts[s][0], pts[s + 1][0], u), lerp(pts[s][1], pts[s + 1][1], u), 0);
      W.rod(a, b, 9, PAL.euv, 0.75 * k * mir, {glow: true});
      if (s < 4 && u >= 1) k *= 0.7;   // 거울·마스크 넉 장에서 한 번씩(웨이퍼는 반사가 아님)
    }
    if (go >= 5) W.gball(W.V(...pts[5], 0), 14, PAL.euv, 0.8 * k);
    W.disc(W.V(560, 1190, 0), 160, 12, PAL.oxide, 1, [0, 0, 0], {rough: 0.6, metal: 0.2});
    // 다층막 확대(왼쪽 아래): 몰리브데넘·규소를 번갈아 쌓은 얇은 막
    const zA = fa(t, pl.u21Mir + 0.4, 0.5);
    for (let j = 0; j < 12; j++) W.box(150, 1040 + j * 12, 200, 6, 120, j % 2 ? PAL.si : PAL.mo, zA, {rough: 0.6});
    three(stage, [-12 + sway(t), 10, [540, 860]], a2);
    K.tagBox(stage, '진공', 880, 520, {size: 26, alpha: a2 * vac});
    K.tagBox(stage, '거울(다층막)', 300, 460 + 40, {size: 24, alpha: a2 * mir, color: PAL.mirror});
    K.tagBox(stage, '반사형 마스크', 820, 560, {size: 24, alpha: a2 * mir});
    K.tagBox(stage, '몰리브데넘·규소 40~50쌍', 250, 1215, {size: 22, alpha: a2 * zA});
    K.tagBox(stage, '웨이퍼', 760, 1200, {size: 24, alpha: a2 * fa(t, pl.u21Gather - 0.3), color: PAL.oxideHi});
    K.uText(stage, `빛 세기 ${Math.round(k * 100)}%`, 1010, 1130, {size: 26, weight: 700, color: PAL.coolHi, align: 'right', alpha: a2 * fa(t, pl.u21Mir + 0.2), ...K.so});
    K.note(stage, '거울 한 장이 약 70% 반사 · 배치는 그림용', 540, NOTE_Y + 0, {alpha: 0, size: 22});
  }
}

// ---------------------------------------------------------------------------------------------------
// repeat — 단면: 증착(새 막) → 포토(감광액·빛 받은 기둥) → 식각(막에 홈) → 이온 주입(알갱이가 홈으로). 층마다 홈 자리가 다르다.
// 첫 바퀴는 낱말 시각에, 그 뒤 두 바퀴는 빨리(빨리 감기). 계기: 네 단계 고리 + 바퀴 수.
// ---------------------------------------------------------------------------------------------------
const RP = {x0: 200, x1: 880, base: 1110, lh: 46, d: 300};
const HOLES = [[0.2, 0.55, 0.8], [0.35, 0.7], [0.15, 0.45, 0.65, 0.9]];
function repeat(stage, t, p, ctx) {
  const pl = P(ctx), Wd = RP.x1 - RP.x0, cyc = pl.cycle;
  K.headList(stage, t, [[pl.r22 - 0.2, '실제 공장', '수십 번 되풀이']]);
  // 각 단계의 진행: cyc 목록에서 c 바퀴 k 단계가 시작한 시각
  const tOf = (c, k) => { const e = cyc.find(x => x.c === c && x.k === k); return e ? e.t : Infinity; };
  W.reset();
  W.box(RP.x0, RP.base, Wd, 70, RP.d, PAL.si, 1, {rough: 0.7});
  let cur = -1, curK = -1;
  for (let c = 0; c < 3; c++) {
    const y1 = RP.base - c * RP.lh, y0 = y1 - RP.lh + 8;
    const dep = prog(t, tOf(c, 0), tOf(c, 0) + 0.35); if (dep <= 0) break;
    const ph = fa(t, tOf(c, 1), 0.2) * (1 - fa(t, tOf(c, 2) + 0.15, 0.2)), et = prog(t, tOf(c, 2), tOf(c, 2) + 0.35), im = fa(t, tOf(c, 3), 0.15);
    if (t >= tOf(c, 0)) { cur = c; curK = cyc.filter(x => x.c === c && t >= x.t).length - 1; }
    const hs = HOLES[c].map(h => RP.x0 + h * Wd), hw = 50;
    // 막(증착): 홈 자리는 식각되면 비어 있다
    const edges = [RP.x0]; hs.forEach(x => edges.push(x - hw / 2, x + hw / 2)); edges.push(RP.x1);
    const hgt = (y1 - y0) * dep, col = c % 2 ? '#8A93A0' : PAL.oxide;
    for (let i = 0; i < edges.length; i += 2) W.box(edges[i], y1 - hgt, edges[i + 1] - edges[i], hgt, RP.d, col, 1, {rough: 0.7});
    hs.forEach(x => { if (et < 1) W.box(x - hw / 2, y1 - hgt * (1 - et), hw, hgt * (1 - et), RP.d, col, 1, {rough: 0.7}); });
    // 감광액(포토): 기둥 자리는 빛 받아 바랜다
    if (ph > 0.01) {
      for (let i = 0; i < edges.length; i += 2) W.box(edges[i], y1 - hgt - 20, edges[i + 1] - edges[i], 20, RP.d, PAL.resist, ph, {rough: 0.85});
      hs.forEach(x => W.box(x - hw / 2, y1 - hgt - 20, hw, 20 * (1 - et), RP.d, PAL.resistX, ph, {rough: 0.85}));
    }
    // 이온 주입: 홈으로 들어가는 알갱이(무광)
    if (im > 0.01 && im < 1.5) hs.forEach((x, i) => { for (let m = 0; m < 3; m++) { const u = lin(t, tOf(c, 3) + m * 0.05, tOf(c, 3) + 0.3 + m * 0.05); if (u > 0 && u < 1) W.ballPx(x + (m - 1) * 12, lerp(y1 - 160, y1 - 4, u), (rnd(i + m) - 0.5) * 200, 7, PAL.ion, 1); } });
  }
  three(stage, [-22 + sway(t), 22, [540, 1050]], 1, [0, 430, 1080, 820]);
  // 계기: 네 단계 고리 + 바퀴 수
  const names = ['증착', '포토', '식각', '이온 주입'], cx = 540, cy = 650, rr = 175, gA = fa(t, pl.r22Dep - 0.3);
  if (gA > 0.01) withAlpha(stage.ctx, gA, () => {
    const c = stage.ctx; c.beginPath(); c.arc(cx, cy, rr, 0, 6.283); c.strokeStyle = rgba(PAL.border, 1); c.lineWidth = 3; c.stroke();
    names.forEach((n, i) => {
      const a = -Math.PI / 2 + i * Math.PI / 2, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, on = i === curK;
      K.tagBox(stage, n, x, y, {size: on ? 28 : 24, color: on ? PAL.warm : PAL.border, ink: on ? PAL.ink : PAL.muted});
    });
    K.uText(stage, `${Math.max(1, cur + 1)}바퀴`, cx, cy + 10, {role: 'display', weight: 700, size: 40, color: PAL.warmHi, align: 'center', ...K.so});
  });
  K.tagBox(stage, '실제는 수십 번', 880, 820, {size: 26, alpha: fa(t, pl.r22Again), color: PAL.warm});
  K.tagBox(stage, '층마다 다른 무늬', 220, 820, {size: 26, alpha: fa(t, pl.r22Layer), color: PAL.ink});
}

// ---------------------------------------------------------------------------------------------------
// close — 무늬가 든 웨이퍼(hook 의 결과)와 결론(식) + 끝 한 줄.
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), a = fa(t, pl.z23 - 0.2, 0.5);
  W.reset();
  patternWafer({cx: 540, cy: 925, r: 430, tilt: 50, spin: -6 + (t - pl.z23) * 2, color: PAL.oxide, color2: PAL.resist, front: 1.02, th: 16, sheen: 0.5}, () => ({e: 1, d: 1}));
  three(stage, [sway(t, 2), 3, [540, 925]], 1, [0, 540, 1080, 720]);
  K.closing(stage, a, fa(t, pl.z23 + 0.4, 0.5));
  // 맺음 식의 세 낱말을 말할 때 짚는다(파장 λ · 각도 NA · 비추는 법 k₁)
  [['λ', pl.z23Lam], ['NA', pl.z23Ang], ['k₁', pl.z23Way]].forEach(([s, t0], i) => {
    const g = fa(t, t0 - 0.1, 0.25) * (1 - fa(t, t0 + 1.2, 0.4));
    K.tagBox(stage, s, 300 + i * 240, 1215, {size: 30, alpha: g, color: PAL.warm, role: 'display'});
  });
}

export const scenes = {hook, origin, essence, coat, expose, develop, wave, euv, repeat, close};
