// 102 반도체 공정 2 산화 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 같은 원판(웨이퍼)이 처음과 끝을 잇고, 가운데 축은 '규소 단면 덩어리'(규소 + 산화막) 하나다 — 원자 그림 → 공장 →
// 경계 반응 → 빠르기 → 건식·습식 → 게이트 순으로 같은 덩어리를 다른 배율로 본다.
// 순서: 결과(가열로 속 웨이퍼에 막이 자라 색이 바뀜, 빨리 감기) → 상온 공기(몇 층에서 멈춤) → 1955 수증기 사고·가림막 → 아탈라(관측)·본질(설명 모형)
//       → 산화로(100장, 800~1,200 °C, 건식·습식) → 경계에서 반응·아래로 자람·부피 2.2배·44% → 빠르기(딜-그로브) → 1시간 두께·까닭·질 → 간섭색
//       → 게이트 산화막(전기장 통과·전류 막음 → 얇아짐 → 샘 → 하프늄 + 얇은 SiO₂) → 맺음.
// 빛나는 것(glowMat·gball): 가열 코일(열), 경계에서 반응하는 순간(작은 섬광), 흐르는 전자(전류·신호), 1955 수소 불꽃. 나머지는 무광.
// 색: 난색 = 열·반응·불순물(붕소)·주제어, 한색 = 산소·물 분자·전자, 청회색 = 규소, 우윳빛 = 산화막, 보라 = 하프늄 산화물.
// 모형 메모: 원자 배열은 단순한 정육면 격자(실제 규소는 다이아몬드 구조, 산화막은 비정질), 장치·크기 비율은 그림용(장면마다 화면 쪽지).
// 2026-12-14 규칙(three.js 정식 도구): 물체는 모두 world3d.mjs(three.js, drawThree)로 그리고, 2D 는 글·계기(자·온도계·그래프 눈금·두께 막대)·이름표뿐.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import * as M from './model.mjs';
import {plan, HOOK} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const lin = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const fa = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 1228, R3 = [0, 420, 1080, 830];
const sway = (t, a = 3, w = 0.35) => Math.sin(t * w) * a;
const nm = d => `${Math.round(d)} nm`;
const CHEM = {role: 'display'};   // 아래 첨자(₂)는 제목 글꼴에만 있다 — 화학식이 든 이름표는 제목 글꼴로

/** 3D 한 번 그리기: 앞에서 채운 풀을 카메라 [yaw, pitch, pivot] 로 그린다. */
function three(stage, cam, alpha = 1, rect = R3) {
  if (alpha <= 0.01) return;
  W.aim(...cam); W.draw(stage, {alpha, rect});
}
/** 분자: O₂(공 둘), H₂O(산소 하나 + 수소 둘). */
function o2(x, y, z, a = 1, ang = 0) {
  const dx = Math.cos(ang) * 8, dy = Math.sin(ang) * 8;
  W.ballPx(x - dx, y - dy, z, 9, PAL.o2, a); W.ballPx(x + dx, y + dy, z, 9, PAL.o2, a);
}
function h2o(x, y, z, a = 1, ang = 0) {
  W.ballPx(x, y, z, 10, PAL.h2o, a);
  for (const s of [-1, 1]) { const q = ang + Math.PI / 2 + s * 0.91; W.ballPx(x + Math.cos(q) * 12, y + Math.sin(q) * 12, z, 6, '#E6EAEE', a); }
}
/** 원자 격자(공 + 결합 막대). col(i, j, k) → 색 | null, bcol(a, b) → 막대 색 | null(a, b = [i, j, k]). */
function lat(o) {
  const {x0, y0, cols, rows, step} = o, layers = o.layers ?? 2, dz = o.dz ?? step, z0 = o.z ?? 0, a = o.a ?? 1;
  const at = (i, j, k) => W.V(x0 + i * step, y0 + j * step, z0 - k * dz);
  for (let k = 0; k < layers; k++) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const c = o.col(i, j, k); if (!c) continue;
    W.ball(at(i, j, k), o.r ?? 12, c, a);
    if (o.bonds === false) continue;
    for (const [di, dj, dk] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const I = i + di, J = j + dj, Kk = k + dk;
      if (I >= cols || J >= rows || Kk >= layers || !o.col(I, J, Kk)) continue;
      const bc = o.bcol ? o.bcol([i, j, k], [I, J, Kk]) : PAL.siDim;
      if (bc) W.rod(at(i, j, k), at(I, J, Kk), o.bw ?? 4, bc, a);
    }
  }
  return at;
}
/** 단면 덩어리: 규소(아래) + 산화막(위, 반투명). win = 산화막의 창 [x0, x1] 과 그 자리 막의 진하기. */
function slab(o) {
  const {x0, x1, top, iface, bot} = o, d = o.d ?? 280, z = o.z ?? 0, w = x1 - x0, oxA = o.oxA ?? 0.6;
  W.box(x0, iface, w, bot - iface, d, o.si || PAL.si, 1, {z});
  if (iface - top < 0.5) return;
  if (o.win) {
    const [a, b, k] = o.win;
    W.box(x0, top, a - x0, iface - top, d, PAL.ox, oxA, {z, bias: 1}); W.box(b, top, x1 - b, iface - top, d, PAL.ox, oxA, {z, bias: 1});
    W.box(a, top, b - a, iface - top, d, PAL.ox, oxA * k, {z, bias: 1});
  } else W.box(x0, top, w, iface - top, d, o.ox || PAL.ox, oxA, {z, bias: 1});
}
/** 반응 섬광(빛 = 반응 에너지): t0 에 켜져 dur 동안 꺼진다. */
function flash(x, y, z, t, t0, r = 14, dur = 0.45) {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return;
  W.gball(W.V(x, y, z), r * (0.6 + 0.6 * u), PAL.heatHi, 1.2 * (1 - u) ** 1.5);
}
/** 2D 세로 괄호 자(계기): x, y0 → y1, 글 s(오른쪽). */
function bracket(stage, x, y0, y1, s, col, a = 1, o = {}) {
  if (a <= 0.01 || y1 - y0 < 2) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    line(c, [[x - 10, y0], [x, y0], [x, y1], [x - 10, y1]], col, 3, {cap: 'butt'});
    K.uText(stage, s, x + 14, (y0 + y1) / 2 + 10, {size: o.size || 28, weight: 700, color: col, align: 'left', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(2026-11-16 규칙): 0초의 맨 웨이퍼(은회색)가 뜨거운 관 속에서 1.9초 동안 산화막 0 → 300 nm 로 자라며
// 간섭색이 갈색 → 보라 → 파랑 → 금빛 → 분홍 → 파랑으로 바뀐다(빨리 감기). 색은 model.mjs 의 얇은 막 간섭 계산값(s18 과 같은 자).
// s01 끝에서 맨 웨이퍼로 되감고 포스터가 머리글로 접힌다 — 설명은 '맨 규소'에서 다시 시작한다.
// ---------------------------------------------------------------------------------------------------
const hookD = t => HOOK.dMax * (1 - (1 - clamp(t / HOOK.grow)) ** 2);
function heaterRings(cx, cy, R, tilt, k, n = 3) {
  const th = tilt * Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const s = 6 + i * 11, p = W.V(cx, cy, 0); p.y -= Math.sin(th) * s * 0.01; p.z -= Math.cos(th) * s * 0.01;
    W.ring(p, R + i * 3, 5, PAL.heat, k * (1 - i * 0.18), [-tilt, 0, 0], true);
  }
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), q = prog(t, pl.morph[0], pl.morph[1]);
  const back = prog(t, pl.morph[0] - 0.2, pl.morph[0] + 0.7), d = hookD(t) * (1 - back);
  const tilt = lerp(63, 54, prog(t, 0, HOOK.grow)), heat = (0.3 + 0.7 * fa(t, 0, 0.7)) * (1 - 0.6 * back);
  W.reset();
  W.bigWafer({cx: 540, cy: 905, r: 485, tilt, spin: -20 + t * 3, color: M.filmColor(d), th: 16, sheen: 0.7});
  heaterRings(540, 905, 497, tilt, heat);
  three(stage, [sway(t, 2), 3, [540, 905]], 1, [0, 440, 1080, 820]);
  K.uText(stage, `산화막 ${nm(d)}`, 60, 1214, {size: 34, weight: 700, color: PAL.ink, align: 'left', alpha: fa(t, 0.3, 0.3), ...K.so});
  K.uText(stage, back > 0.05 ? '되감기' : '빨리 감기', 1020, 1214, {size: 26, weight: 500, color: PAL.muted, align: 'right', alpha: fa(t, 0.3, 0.3), ...K.so});
  K.tagBox(stage, '약 1,000 °C', 150, 1120, {size: 28, alpha: fa(t, pl.h1Hot) * (1 - back), color: PAL.warm});
  K.posterTitle(stage, q, 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 상온의 공기: 산소 분자가 내려앉아 겉 원자 한두 층만 산화규소로 바뀌고, 그 뒤로 오는 분자는 튕겨 나간다(거의 멈춤).
// ---------------------------------------------------------------------------------------------------
const OL = {x0: 188, y0: 830, cols: 12, rows: 5, step: 64};
function oxAtoms(at, conv, cols, rows, layers = 2) {
  for (let k = 0; k < layers; k++) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (!conv(i, j)) continue;
    if (i + 1 < cols && conv(i + 1, j)) W.ball(at(i, j, k).add(at(i + 1, j, k)).multiplyScalar(0.5), 8, PAL.o2);
    if (j + 1 < rows && conv(i, j + 1)) W.ball(at(i, j, k).add(at(i, j + 1, k)).multiplyScalar(0.5), 8, PAL.o2);
    if (j === 0) W.ball(at(i, j, k).add(W.V(540, 930, 0).sub(W.V(540, 960, 0))), 8, PAL.o2);   // 맨 위 원자에 붙은 산소
  }
}
function origin(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.o2 - 0.2, '공기 속에 둔 웨이퍼', '산화막이 원자 몇 층에서 멈춘다']]);
  const l1 = prog(t, pl.o2Ox - 0.5, pl.o2Ox + 0.9), l2 = 0.75 * prog(t, pl.o2Ox + 0.6, pl.o2Stop - 0.2);
  const conv = (i, j) => (j === 0 && rnd(i) < l1) || (j === 1 && rnd(i + 50) < l2);
  W.reset();
  const at = lat({...OL, r: 13, col: (i, j) => conv(i, j) ? PAL.ox : PAL.si, bcol: (a, b) => conv(a[0], a[1]) && conv(b[0], b[1]) ? null : PAL.siDim});
  oxAtoms(at, conv, OL.cols, OL.rows);
  // 산소 분자: 0.42초마다 하나 내려앉는다. '멈춥니다' 0.3초 전까지 닿은 것은 흡수, 그 뒤는 튕겨 나간다.
  for (let m = 0; m < 16; m++) {
    const ts = pl.o2Air - 0.4 + m * 0.42, u = (t - ts) / 1.1; if (u < 0) continue;
    const x = 230 + rnd(m + 7) * 620, ang = rnd(m + 3) * 3 + t * 1.5, land = ts + 1.1;
    if (u <= 1) { o2(x, lerp(470, 770, u), 40, fa(t, ts, 0.2), ang); continue; }
    if (land < pl.o2Stop - 0.3) { const f = 1 - (t - land) / 0.35; if (f > 0) o2(x, 770, 40, f, ang); continue; }
    const b = t - land; o2(x + b * 60 * (rnd(m) > 0.5 ? 1 : -1), 770 - 260 * b + 70 * b * b, 40, clamp(1 - b / 2.2), ang);
  }
  three(stage, [-16 + sway(t), 12, [540, 930]]);
  K.tagBox(stage, '산소 분자', 880, 520, {size: 26, alpha: fa(t, pl.o2Air), color: PAL.cool});
  K.tagBox(stage, '규소 원자', 950, 1150, {size: 26, alpha: fa(t, pl.o2 + 0.2)});
  const tA = fa(t, pl.o2Ox);
  K.tagBox(stage, '산화규소', 150, 690, {size: 26, alpha: tA, color: PAL.oxDim});
  bracket(stage, 125, 760, 900, '', PAL.ink, tA);
  bracket(stage, 935, 760, 900, '약 1 nm', PAL.warmHi, fa(t, pl.o2Stop - 0.3), {size: 26});
  K.note(stage, '상온의 공기 · 원자 배열은 단순화한 그림', 540, NOTE_Y, {alpha: fa(t, pl.o2 + 0.3)});
}

// ---------------------------------------------------------------------------------------------------
// history — ① 1955 가열로(가로 석영관)에 수소 불꽃 → 수증기가 섞여 듦 → 웨이퍼 겉이 막으로 덮여 색이 바뀜
//           ② 그 막에 창을 내면 붕소(불순물)가 창으로만 들어가 규소 속 영역을 만든다(가림막)
// ---------------------------------------------------------------------------------------------------
function furnace55(t, pl) {
  const heat = 0.25 + 0.75 * prog(t, pl.y3Fur - 0.3, pl.y3Fur + 0.8), dC = 120 * prog(t, pl.y3Cover - 0.5, pl.y3Cover + 1.4);
  W.tube(W.V(540, 850, 0), 150, 820, PAL.quartz, 0.2, [0, 0, 90]);
  W.box(250, 948, 580, 12, 110, '#8D8F94', 1);
  for (let i = 0; i < 9; i++) W.disc(W.V(290 + i * 62, 850, 0), 92, 5, M.filmColor(dC), 1, [0, 0, 90], {rough: 0.85, metal: 0});
  for (let i = 0; i < 13; i++) W.ring(W.V(170 + i * 62, 850, 0), 168, 5, PAL.heat, heat, [0, 90, 0], true);
  // 수소 불꽃(입구) → 수증기
  const fl = fa(t, pl.y3Steam - 0.5, 0.2) * (1 - fa(t, pl.y4 - 0.6));
  if (fl > 0.01) W.gball(W.V(118, 850, 0), 16 + 4 * Math.sin(t * 23), PAL.heatHi, fl);
  for (let k = 0; k < 40; k++) {
    const ts = pl.y3Steam - 0.3 + k * 0.16, u = (t - ts) / 3.2; if (u < 0 || u > 1) continue;
    h2o(130 + u * 800, 850 + (rnd(k) - 0.5) * 210, (rnd(k + 9) - 0.5) * 180, Math.min(1, u * 6, (1 - u) * 6) * fl, t * 2 + k);
  }
  return dC;
}
function window55(t, pl, ctx) {
  const open = prog(t, pl.y4Win - 0.1, pl.y4Win + 0.6), WIN = [470, 610], top = 820, ifc = 862;
  slab({x0: 150, x1: 930, top, iface: ifc, bot: 1100, d: 300, oxA: 0.8, win: [...WIN, 1 - open]});
  const hDop = 95 * prog(t, pl.y4In - 0.3, pl.y4End + 0.4);
  if (hDop > 0.5) W.box(WIN[0] - 18, ifc, WIN[1] - WIN[0] + 36, hDop, 304, PAL.dope, 0.85, {bias: 2});
  // 붕소: 0.11초마다 하나. 막 위에 닿으면 멈춰 쌓이고, 창이 열린 뒤 창 위에 닿은 것은 규소 속으로 들어간다.
  for (let k = 0; k < 70; k++) {
    const ts = pl.y4B - 0.3 + k * 0.11, fallT = 0.9; if (t < ts) continue;
    const x = 175 + rnd(k + 31) * 730, z = (rnd(k + 77) - 0.5) * 240, land = ts + fallT, inWin = x > WIN[0] + 8 && x < WIN[1] - 8;
    const passes = inWin && prog(land, pl.y4Win - 0.1, pl.y4Win + 0.6) > 0.6;
    if (t < land) { W.ballPx(x, lerp(470, top - 10, (t - ts) / fallT), z, 10, PAL.dope, fa(t, ts, 0.15)); continue; }
    if (passes) { const u = (t - land) / 0.8; if (u < 1) W.ballPx(x, lerp(top - 10, ifc + 50 + rnd(k) * 40, u), z, 10, PAL.dope, 1 - u * 0.6); continue; }
    if (!inWin || land < pl.y4Win) W.ballPx(x, top - 10 - (rnd(k + 5) * 6), z, 10, PAL.dope, inWin ? 1 - open : 1);
  }
  return {open, hDop};
}
function history(stage, t, p, ctx) {
  const pl = P(ctx), sw = pl.y4 - 0.3;
  K.headList(stage, t, [[pl.y3 - 0.2, '1955 · 벨 연구소', '가열로 속 수증기가 만든 막'], [pl.y4 - 0.2, '산화막의 첫 쓰임', '불순물을 막는 가림막']]);
  const a1 = 1 - fa(t, sw, 0.4), a2 = fa(t, sw + 0.1, 0.4);
  if (a1 > 0.01) {
    W.reset(); furnace55(t, pl);
    three(stage, [-22 + sway(t), 12, [540, 860]], a1);
    K.bigNumber(stage, '1955', 540, 560, {size: 88, alpha: a1 * fa(t, pl.y3), sub: '벨 연구소 · 프로시와 데릭'});
    K.tagBox(stage, '수소 불꽃 → 수증기', 230, 1090, {size: 26, alpha: a1 * fa(t, pl.y3Steam), color: PAL.cool});
    K.tagBox(stage, '가열 코일', 860, 1090, {size: 26, alpha: a1 * fa(t, pl.y3Fur), color: PAL.warm});
    K.note(stage, '장치 모양은 그림용 · 막의 색은 두께에 따른 간섭색', 540, NOTE_Y, {alpha: a1 * fa(t, pl.y3Cover)});
  }
  if (a2 > 0.01) {
    W.reset(); const {open} = window55(t, pl, ctx);
    three(stage, [-14 + sway(t), 16, [540, 930]], a2);
    K.tagBox(stage, '붕소(불순물)', 860, 500, {size: 26, alpha: a2 * fa(t, pl.y4B), color: PAL.warm});
    K.tagBox(stage, '산화막', 255, 750, {size: 26, alpha: a2 * fa(t, pl.y4 + 0.2), color: PAL.oxDim});
    K.tagBox(stage, '창', 540, 750, {size: 26, alpha: a2 * open, color: PAL.warm});
    K.tagBox(stage, '규소', 860, 1060, {size: 26, alpha: a2 * fa(t, pl.y4 + 0.2)});
    K.note(stage, '불순물 = 규소의 전기 성질을 바꾸는 원자', 540, NOTE_Y, {alpha: a2 * fa(t, pl.y4B)});
  }
}

// ---------------------------------------------------------------------------------------------------
// essence — ① 아탈라(관측): 맨 규소 겉면의 끊긴 결합(함정)이 지나가는 전자를 붙잡는다 → 열로 키운 산화막이 생기자 함정이 사라지고 전자가 흐른다.
//           ② 본질(설명 모형): 덧바른 막은 틈이 남고 끊긴 결합이 그대로, 규소를 바꾼 막은 결합이 이어진다.
// ---------------------------------------------------------------------------------------------------
const EL = {x0: 188, y0: 860, cols: 12, rows: 4, step: 64}, TRAPS = [3, 6, 9], EV = 300;
const relAt = (pl, i) => pl.e5Less - 0.2 + (i / 11) * 1.1;
function trapSim(pl) {
  if (trapSim.c && trapSim.c.pl === pl) return trapSim.c.els;
  const busy = new Set(), els = [];
  for (let ts = pl.e5 - 0.6; ts < pl.e6 - 0.5; ts += 0.42) {
    let t0 = ts, x0 = 150; const hold = [];
    for (const i of TRAPS) {
      const x = EL.x0 + i * EL.step, ta = t0 + (x - x0) / EV, r = relAt(pl, i);
      if (!busy.has(i) && ta < r) { busy.add(i); hold.push([ta, r, x]); t0 = r; x0 = x; }
    }
    els.push({ts, hold});
  }
  trapSim.c = {pl, els}; return els;
}
function electronAt(e, t) {
  let tp = e.ts, xp = 150;
  for (const [ta, r, x] of e.hold) { if (t < ta) break; if (t < r) return {x, held: true}; tp = r; xp = x; }
  return {x: xp + EV * (t - tp), held: false};
}
function atalla(t, pl) {
  const conv = i => clamp((t - relAt(pl, i)) / 0.5), yTop = EL.y0;
  lat({...EL, r: 13, col: () => PAL.si});
  for (let i = 0; i < EL.cols; i++) for (let k = 0; k < 2; k++) {
    const x = EL.x0 + i * EL.step, z = -k * EL.step, c = conv(i);
    if (c < 1) W.rod(W.V(x, yTop, z), W.V(x, yTop - 32, z), TRAPS.includes(i) ? 9 : 6, TRAPS.includes(i) ? PAL.warm : PAL.siHi, 1 - c);
    if (c > 0) { W.ballPx(x, yTop - 30, z, 9, PAL.o2, c); W.rod(W.V(x, yTop, z), W.V(x, yTop - 30, z), 4, PAL.oxDim, c); }
  }
  const ox = clamp((t - (pl.e5Less - 0.2)) / 1.6);
  if (ox > 0) W.box(EL.x0 - 40, yTop - 64, (EL.cols - 1) * EL.step + 80, 64 * ox, 150, PAL.ox, 0.45, {z: -32, bias: 1});
  let held = 0;
  for (const e of trapSim(pl)) {
    const {x, held: h} = electronAt(e, t); if (x > 930 || t < e.ts) continue;
    if (h) held++;
    W.gball(W.V(x, h ? yTop - 38 : yTop + 18, 40), 11, PAL.coolHi, Math.min(1, (t - e.ts) * 4, (930 - x) / 60));
  }
  return held;
}
function essence2(t, pl) {
  // 왼쪽: 덧바른 막(내려와 틈을 두고 멈춤, 끊긴 결합이 남음) / 오른쪽: 규소를 바꾼 막(맨 위 줄이 산화규소로, 결합이 이어짐)
  const L = {x0: 150, y0: 930, cols: 6, rows: 3, step: 64}, R = {...L, x0: 610};
  const drop = prog(t, pl.e6Coat - 0.3, pl.e6Coat + 0.7), cv = prog(t, pl.e6Conv - 0.3, pl.e6Conv + 0.7), join = prog(t, pl.e6Join - 0.3, pl.e6Join + 0.5);
  lat({...L, r: 12, col: () => PAL.si});
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) W.rod(W.V(150 + i * 64, 930, -k * 64), W.V(150 + i * 64, 904, -k * 64), 5, PAL.warm, 1);
  W.box(120, lerp(560, 820, drop), 380, 56, 150, PAL.ox, 0.7, {z: -32, bias: 1});
  const atR = lat({...R, r: 12, col: (i, j) => j === 0 && cv > rnd(i + 20) ? PAL.ox : PAL.si, bcol: (a, b) => (a[1] === 0 && b[1] === 0 && cv > rnd(a[0] + 20) && cv > rnd(b[0] + 20)) ? null : PAL.siDim});
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {
    const c = clamp(cv * 1.4 - rnd(i + 20) * 0.4);
    const top = atR(i, 0, k), up = W.V(610 + i * 64, 866, -k * 64);
    W.ball(up, 11, PAL.ox, c); W.rod(top, up, 4, PAL.oxDim, c * Math.max(0.35, join));
    if (i < 5) { W.ball(up.clone().add(W.V(572, 960).sub(W.V(540, 960))), 8, PAL.o2, c); W.rod(up, W.V(674 + i * 64, 866, -k * 64), 4, PAL.oxDim, c * join); }
  }
  return {drop, cv, join};
}
function essence(stage, t, p, ctx) {
  const pl = P(ctx), sw = pl.e6 - 0.35;
  K.headList(stage, t, [[pl.e5 - 0.2, '아탈라 · 벨 연구소', '겉면의 전자 함정이 줄었다'], [pl.e6 - 0.2, '본질 — 설명 모형', '규소를 바꿔 만든 막']]);
  const a1 = 1 - fa(t, sw, 0.4), a2 = fa(t, sw + 0.1, 0.4);
  if (a1 > 0.01) {
    W.reset(); const held = atalla(t, pl);
    three(stage, [-14 + sway(t), 14, [540, 900]], a1);
    K.tagBox(stage, '전자', 120, 980, {size: 26, alpha: a1 * fa(t, pl.e5 + 0.2), color: PAL.cool});
    K.tagBox(stage, '함정(끊긴 결합)', 380 + 0, 720, {size: 26, alpha: a1 * fa(t, pl.e5Trap) * (1 - fa(t, pl.e5Less + 0.3)), color: PAL.warm});
    K.tagBox(stage, '열로 키운 산화막', 540, 720, {size: 26, alpha: a1 * fa(t, pl.e5Less + 0.3), color: PAL.oxDim});
    K.uText(stage, `붙잡힌 전자 ${held}`, 540, 560, {size: 36, weight: 700, color: held ? PAL.warmHi : PAL.coolHi, align: 'center', alpha: a1 * fa(t, pl.e5 + 0.4), ...K.so});
    K.note(stage, '관측: 열산화막이 규소 겉면의 전자 함정을 크게 줄였다(1957~59 보고)', 540, NOTE_Y, {alpha: a1 * fa(t, pl.e5Who)});
  }
  if (a2 > 0.01) {
    W.reset(); const {join} = essence2(t, pl);
    three(stage, [-12 + sway(t), 12, [540, 920]], a2);
    K.uText(stage, '덧바른 막', 310, 540, {role: 'display', size: 40, weight: 700, color: PAL.ink, align: 'center', alpha: a2 * fa(t, pl.e6Coat - 0.2), ...K.so});
    K.uText(stage, '규소를 바꾼 막', 770, 540, {role: 'display', size: 40, weight: 700, color: PAL.warmHi, align: 'center', alpha: a2 * fa(t, pl.e6Conv - 0.2), ...K.so});
    K.tagBox(stage, '틈 · 끊긴 결합', 310, 1130, {size: 26, alpha: a2 * fa(t, pl.e6Coat + 0.6), color: PAL.warm});
    K.tagBox(stage, '결합이 이어짐', 770, 1130, {size: 26, alpha: a2 * join, color: PAL.cool});
    K.note(stage, '설명 모형 · 원자 배열은 단순화(실제 산화막은 비정질)', 540, NOTE_Y, {alpha: a2});
  }
}

// ---------------------------------------------------------------------------------------------------
// furnace — 세운 석영관(종형 산화로): 웨이퍼 받침이 아래에서 올라오고, 코일이 달궈지며 온도계가 800~1,200 °C 띠로,
//           가스가 위에서 흘러 든다(산소 → 수증기). 웨이퍼 색은 막 두께의 간섭색(같은 자).
// ---------------------------------------------------------------------------------------------------
function furnace(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.f7 - 0.2, '공장의 산화로', '웨이퍼 약 100장 · 석영관'], [pl.f8 - 0.2, '두 가지 산화', '건식과 습식']]);
  const load = 1 - prog(t, pl.f7Load - 0.4, pl.f7Load + 1.4), off = load * 520;
  const heat = 0.12 + 0.88 * prog(t, pl.f7Temp - 0.2, pl.f7Temp + 1.4), wet = prog(t, pl.f8H2o - 0.2, pl.f8H2o + 0.4);
  const dF = 45 * prog(t, pl.f8Dry - 0.4, pl.f8H2o) + 75 * prog(t, pl.f8H2o, pl.f8End + 1.5);
  W.reset();
  W.tube(W.V(540, 800, 0), 175, 680, PAL.quartz, 0.2);
  for (let i = 0; i < 19; i++) W.ring(W.V(540, 485 + i * 35, 0), 205, 5, PAL.heat, heat, [90, 0, 0], true);
  for (let i = 0; i < 40; i++) { const y = 540 + i * 14 + off; if (y < 1140) W.disc(W.V(540, y, 0), 140, 3, M.filmColor(dF), 1, [0, 0, 0], {rough: 0.85, metal: 0}); }
  for (const a of [0.6, 2.6, 4.5]) W.rod(W.V(540 + Math.cos(a) * 150, 525 + off, Math.sin(a) * 150), W.V(540 + Math.cos(a) * 150, Math.min(1140, 1110 + off), Math.sin(a) * 150), 7, PAL.quartz, 0.9);
  for (let k = 0; k < 60; k++) {
    const ts = pl.f8O2 - 0.6 + k * 0.1, u = (t - ts) / 2.6; if (u < 0 || u > 1) continue;
    const x = 540 + (rnd(k) - 0.5) * 230, y = 450 + u * 640, z = (rnd(k + 4) - 0.5) * 230, a = Math.min(1, u * 8, (1 - u) * 6);
    if (ts < pl.f8H2o - 0.3) o2(x, y, z, a, k + t * 2); else h2o(x, y, z, a, k + t * 2);
  }
  three(stage, [-10 + sway(t, 2), 14, [540, 800]]);
  // 온도계(2D 계기): 25 °C → 1,000 °C, 800~1,200 띠
  const aG = fa(t, pl.f7Temp - 0.3), gx = 950, gy0 = 1110, gy1 = 560, Tn = lerp(25, 1000, heat > 0.12 ? (heat - 0.12) / 0.88 : 0);
  const ty = T => lerp(gy0, gy1, T / 1300);
  if (aG > 0.01) withAlpha(c, aG, () => {
    rect(c, gx - 10, gy1, 20, gy0 - gy1, 10, rgba('#141416', 0.9), PAL.border, 2);
    rect(c, gx - 10, ty(1200), 20, ty(800) - ty(1200), 6, rgba(PAL.warm, 0.35), null);
    rect(c, gx - 6, ty(Tn), 12, gy0 - ty(Tn), 6, PAL.warm, null);
    for (const T of [0, 400, 800, 1000, 1200]) { line(c, [[gx - 20, ty(T)], [gx - 12, ty(T)]], PAL.bar, 2); K.uText(stage, T.toLocaleString('en-US'), gx - 28, ty(T) + 9, {size: 24, weight: 500, color: T >= 800 ? PAL.warmHi : PAL.muted, align: 'right', ...K.so}); }
    K.uText(stage, '°C', gx, gy1 - 18, {size: 26, weight: 700, color: PAL.ink, align: 'center', ...K.so});
  });
  K.tagBox(stage, '웨이퍼 약 100장', 160, 600, {size: 26, alpha: fa(t, pl.f7Load), color: PAL.border});
  K.tagBox(stage, '석영관', 160, 670, {size: 26, alpha: fa(t, pl.f7Tube), color: PAL.border});
  K.tagBox(stage, '건식: O₂', 160, 960, {size: 28, ...CHEM, alpha: fa(t, pl.f8Dry - 0.3), color: wet > 0.5 ? PAL.border : PAL.cool, ink: wet > 0.5 ? PAL.muted : PAL.ink});
  K.tagBox(stage, '습식: H₂O', 160, 1030, {size: 28, ...CHEM, alpha: fa(t, pl.f8Wet - 0.3), color: PAL.cool});
  K.note(stage, '세운 가열로(종형) · 그림은 40장 · 막의 색은 두께에 따른 간섭색', 540, NOTE_Y, {alpha: fa(t, pl.f7 + 0.4)});
}

// ---------------------------------------------------------------------------------------------------
// grow — 분자가 막을 뚫고 내려가 경계에서 반응(섬광) → 그때마다 막이 조금 두꺼워지고, 경계는 0.44 만큼 아래로, 윗면은 0.56 만큼 위로.
//        (막 두께 = 반응한 분자 수, 같은 시계.) 끝에 자: 100 nm 중 44 nm 는 처음 겉면(점선) 아래 = 원래 규소 자리.
// ---------------------------------------------------------------------------------------------------
const GS = {x0: 170, x1: 850, S0: 760, bot: 1110, X0: 50, X1: 250, NM: 0.4};   // X = 막 두께 px, 1 px = 0.4 nm(그림의 자)
function growX(t, pl) {
  const n = pl.react.length; let k = 0;
  for (const tr of pl.react) k += clamp((t - tr) / 0.3);
  return GS.X0 + (GS.X1 - GS.X0) * k / n;
}
function grow(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.g9 - 0.2, '산화가 일어나는 자리', '산화막과 규소의 경계'], [pl.g10 - 0.2, '메커니즘', '새 막은 맨 아래에서 생긴다'], [pl.g11 - 0.2, '메커니즘', '부피가 두 배 넘게 는다'], [pl.g12 - 0.2, '자로 재면', '100 nm 중 44 nm 는 규소 자리']]);
  const X = growX(t, pl), top = GS.S0 - (1 - M.SI_FRACTION) * X, ifc = GS.S0 + M.SI_FRACTION * X;
  const aR = fa(t, pl.g12Tot - 0.2), aS = fa(t, pl.g12Si - 0.2);
  W.reset();
  slab({x0: GS.x0, x1: GS.x1, top, iface: ifc, bot: GS.bot, d: 300, oxA: 0.55});
  if (aS > 0.01) W.box(GS.x0, GS.S0, GS.x1 - GS.x0, ifc - GS.S0, 304, PAL.warm, 0.35 * aS, {bias: 2});   // 원래 규소가 있던 자리
  W.dashed(W.V(GS.x0 - 20, GS.S0, 152), W.V(GS.x1 + 20, GS.S0, 152), 3, PAL.ink, 0.85 * fa(t, pl.g9 + 0.3), 16, 10, {flat: true});
  const eA = fa(t, pl.g9Edge - 0.2);
  if (eA > 0.01) W.rod(W.V(GS.x0, ifc, 151), W.V(GS.x1, ifc, 151), 5, PAL.warm, eA, {flat: true});
  for (let i = 0; i < pl.react.length; i++) {
    const tr = pl.react[i], x = 220 + rnd(i + 11) * 580, z = 100 + rnd(i + 2) * 40;
    const tl0 = tr - 1.7, tLand = tr - 1.15; if (t < tl0 || t > tr + 0.5) continue;
    if (t < tLand) { o2(x, lerp(470, top - 12, (t - tl0) / (tLand - tl0)), z, fa(t, tl0, 0.15), i + t * 2); continue; }
    if (t < tr) { const u = (t - tLand) / (tr - tLand), Xn = growX(tLand, pl), y0 = GS.S0 - (1 - M.SI_FRACTION) * Xn, y1 = GS.S0 + M.SI_FRACTION * growX(tr, pl);
      o2(x + Math.sin(u * 9 + i) * 14, lerp(y0 + 4, y1 - 8, u), z, 1, i + u * 4); continue; }
    flash(x, ifc, z, t, tr);
  }
  three(stage, [-18 + sway(t), 10, [540, 840]]);
  const pAt = (x, y) => W.px(x, y, 150);
  K.tagBox(stage, '약 1,000 °C', 160, 500, {size: 26, alpha: fa(t, pl.g9Hot), color: PAL.warm});
  K.tagBox(stage, '산화막', 960, (top + ifc) / 2, {size: 26, alpha: fa(t, pl.g9 + 0.2) * (1 - fa(t, pl.g12 - 0.3)), color: PAL.oxDim});
  K.tagBox(stage, '경계', 960, ifc + 34, {size: 26, alpha: eA * (1 - fa(t, pl.g12 - 0.3)), color: PAL.warm});
  K.tagBox(stage, '처음 겉면', 120, GS.S0 - 40, {size: 24, alpha: fa(t, pl.g9 + 0.5)});
  K.uText(stage, `산화막 ${nm(X * GS.NM)}`, 540, 530, {size: 34, weight: 700, color: PAL.ink, align: 'center', alpha: fa(t, pl.g10 - 0.2), ...K.so});
  const aD = fa(t, pl.g10Bot - 0.2) * (1 - fa(t, pl.g11 - 0.2));
  if (aD > 0.01) withAlpha(c, aD, () => { for (const xx of [330, 520, 710]) { const [ax, ay] = pAt(xx, ifc); arrow(c, [ax, ay - 20], [ax, ay + 70], PAL.warm, 8, {head: 22}); } });
  const aU = fa(t, pl.g11Up - 0.4) * (1 - fa(t, pl.g12 - 0.2));
  if (aU > 0.01) withAlpha(c, aU, () => { for (const xx of [330, 520, 710]) { const [ax, ay] = pAt(xx, top); arrow(c, [ax, ay + 20], [ax, ay - 70], PAL.cool, 8, {head: 22}); } });
  K.tagBox(stage, '부피 약 2.2배', 860, 520, {size: 26, alpha: fa(t, pl.g11Vol) * (1 - fa(t, pl.g12 - 0.2)), color: PAL.cool});
  // 자(s12): 전체 100 nm, 처음 겉면 위 56 / 아래 44
  const [, yT] = pAt(GS.x1, top), [, yS] = pAt(GS.x1, GS.S0), [, yI] = pAt(GS.x1, ifc);
  bracket(stage, 965, yT, yI, '', PAL.ink, aR);
  K.uText(stage, '100 nm', 1040, yT - 22, {size: 30, weight: 700, color: PAL.ink, align: 'right', alpha: aR, ...K.so});
  bracket(stage, 925, yS + 2, yI, '44 nm', PAL.warmHi, aS, {size: 28});
  bracket(stage, 925, yT, yS - 2, '56 nm', PAL.coolHi, aS, {size: 28});
  K.note(stage, '그림의 두께는 과장 · 1 nm = 원자 서너 개 폭', 540, NOTE_Y, {alpha: fa(t, pl.g9 + 0.5)});
}

// ---------------------------------------------------------------------------------------------------
// rate — 같은 시계: 왼쪽 단면의 막 두께 = 오른쪽 그래프의 점. 분자가 경계에 닿는 간격(두께가 Δ 만큼 느는 시각)이 처음엔 고르고
//        막이 두꺼워질수록 벌어진다 → 곧은 구간(일정한 빠르기)에서 휘는 구간(느려짐). 식: x² + A·x = B·t (딜-그로브).
// ---------------------------------------------------------------------------------------------------
const DG = {A: 1.5, B: 1, Tm: 5};
const dgX = tau => (-DG.A + Math.sqrt(DG.A * DG.A + 4 * DG.B * tau)) / 2, XM = dgX(DG.Tm);
const dgT = x => (x * x + DG.A * x) / DG.B;
const GR = {x0: 600, y0: 1000, w: 380, h: 400};
function rate(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.r13 - 0.2, '자라는 빠르기', '얇을 땐 일정, 두꺼우면 느려짐'], [pl.r14 - 0.2, '1965 · 딜과 그로브', '두 단계를 하나의 식으로']]);
  const t0 = pl.r13 - 0.3, t1 = pl.r14 - 0.3, tau = DG.Tm * clamp((t - t0) / (t1 - t0)), x = dgX(tau) / XM;
  const S0 = 830, X = 12 + 250 * x, top = S0 - (1 - M.SI_FRACTION) * X, ifc = S0 + M.SI_FRACTION * X;
  W.reset();
  slab({x0: 80, x1: 470, top, iface: ifc, bot: 1185, d: 240, oxA: 0.5});
  // 경계에 닿는 분자: 두께가 1/22 씩 느는 시각마다 하나(앞은 촘촘, 뒤는 듬성)
  for (let k = 1; k <= 22; k++) {
    const ta = t0 + dgT(XM * k / 22) / DG.Tm * (t1 - t0), x0 = 120 + rnd(k + 40) * 310, z = 50 + rnd(k) * 60;
    if (t < ta - 1.0 || t > ta + 0.5) continue;
    if (t < ta) { const u = (t - (ta - 1.0)), Xk = 12 + 250 * dgX(DG.Tm * clamp((ta - 1.0 - t0) / (t1 - t0))) / XM;
      o2(x0, lerp(S0 - (1 - M.SI_FRACTION) * Xk - 120, ifc - 8, u), z, fa(t, ta - 1.0, 0.2), k + t); continue; }
    flash(x0, ifc, z, t, ta, 12);
  }
  // 그래프 판(3D 판 위에 평평한 선)
  W.box(GR.x0 - 30, GR.y0 - GR.h - 30, GR.w + 60, GR.h + 60, 10, '#1A1B20', 1, {z: -10, flat: true});
  const G = (u, v) => W.V(GR.x0 + u * GR.w, GR.y0 - v * GR.h, 2);
  W.rod(G(0, 0), G(1.02, 0), 3, PAL.bar, 1, {flat: true}); W.rod(G(0, 0), G(0, 1.02), 3, PAL.bar, 1, {flat: true});
  const aL = fa(t, pl.r13Lin - 0.2);
  const ue = Math.min(0.62, 0.95 * XM * DG.A / (DG.B * DG.Tm));
  if (aL > 0.01) W.dashed(G(0, 0), G(ue, ue * DG.Tm * DG.B / DG.A / XM), 3, PAL.cool, aL, 12, 9, {flat: true});
  const pts = []; for (let i = 0; i <= 60; i++) { const tt = DG.Tm * i / 60; if (tt > tau) break; pts.push(G(tt / DG.Tm, dgX(tt) / XM)); }
  pts.push(G(tau / DG.Tm, x));
  W.polyline(pts, 6, PAL.warmHi, 1, {flat: true});
  W.ball(G(tau / DG.Tm, x), 11, PAL.warm);
  three(stage, [-8 + sway(t, 2), 6, [540, 840]]);
  const S = (u, v) => W.project(G(u, v));
  const [ax, ay] = S(1.02, 0), [bx, by] = S(0, 1.02);
  K.uText(stage, '시간 →', ax, ay + 40, {size: 26, weight: 500, color: PAL.muted, align: 'right', ...K.so});
  K.uText(stage, '막 두께', bx, by - 16, {size: 26, weight: 500, color: PAL.muted, align: 'left', ...K.so});
  const [lx, ly] = S(0.2, 0.86), [sx, sy] = S(0.72, 0.5);
  K.tagBox(stage, '일정한 빠르기', lx, ly, {size: 26, alpha: aL, color: PAL.cool});
  K.tagBox(stage, '느려짐', sx, sy, {size: 26, alpha: fa(t, pl.r13Slow - 0.2), color: PAL.warm});
  const aE = fa(t, pl.r14One - 0.3);
  if (aE > 0.01) {
    K.uText(stage, 'x² + A·x = B·t', 790, 1110, {role: 'display', size: 44, weight: 700, color: PAL.ink, align: 'center', alpha: aE, ...K.so});
    K.uText(stage, 'x 막 두께 · t 시간 · A, B 온도와 기체로 정해짐', 790, 1160, {size: 24, weight: 500, color: PAL.muted, align: 'center', alpha: aE, ...K.so});
  }
  K.note(stage, '딜-그로브 모형(1965) — 실험과 잘 맞는 설명 모형', 540, NOTE_Y, {alpha: fa(t, pl.r14Year)});
  K.tagBox(stage, '분자가 막을 지나는 길이 길어짐', 275, 520, {size: 24, alpha: fa(t, pl.r13Thick) * (1 - fa(t, pl.r14 - 0.2)), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// wetdry — ① 같은 시계 0 → 60분(1,000 °C): 건식 약 60 nm, 습식 약 400 nm(model.mjs 딜-그로브 계산, 같은 자)
//          ② 까닭: 막 속에 녹아든 분자 수(물 ≫ 산소) ③ 질: 습식 막은 덜 촘촘 ④ 간섭색: 두께 → 색(같은 계산)
// ---------------------------------------------------------------------------------------------------
const WD = {S0: 915, bot: 1130, px: 0.65, L: [110, 490], R: [590, 970]};
function wetdry(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, sw = pl.d18 - 0.35;
  K.headList(stage, t, [[pl.d15 - 0.2, '1,000 °C에서 1시간', '건식과 습식의 두께'], [pl.d16 - 0.2, '까닭', '물 분자가 막 속에 훨씬 많이 녹는다'], [pl.d17 - 0.2, '대신', '습식 막은 덜 촘촘하다'], [pl.d18 - 0.2, '두께가 보이는 색', '얇은 막의 빛 간섭']]);
  const a1 = 1 - fa(t, sw, 0.4), a2 = fa(t, sw + 0.1, 0.4);
  if (a1 > 0.01) {
    const hr = clamp((t - (pl.d15 - 0.2)) / (pl.d15Dry - 0.2 - (pl.d15 - 0.2))), dD = M.oxide('dry', 1000, hr), dW = M.oxide('wet', 1000, hr);
    const geo = (side, d) => { const X = d * WD.px, [x0, x1] = WD[side]; return {x0, x1, X, top: WD.S0 - (1 - M.SI_FRACTION) * X, ifc: WD.S0 + M.SI_FRACTION * X}; };
    const gD = geo('L', dD), gW = geo('R', dW), dens = fa(t, pl.d17Less - 0.4, 0.6);
    W.reset();
    for (const g of [gD, gW]) slab({x0: g.x0, x1: g.x1, top: g.top, iface: g.ifc, bot: WD.bot, d: 220, oxA: 0.45 * (1 - 0.5 * dens)});
    // 막 속 원자(촘촘함): 건식은 고르고 촘촘, 습식은 성기고 빈 곳
    if (dens > 0.01) for (const [g, st, holes] of [[gD, 20, 0], [gW, 30, 0.22]]) {
      for (let y = g.top + st / 2; y < g.ifc - 4; y += st) for (let x = g.x0 + st / 2; x < g.x1 - 4; x += st) {
        if (holes && rnd(x * 7 + y) < holes) continue;
        W.ballPx(x, y, 112, st * 0.28, PAL.oxEdge, dens, {rough: 0.8});
      }
    }
    // 막 속에 녹아든 분자: 건식 2개 / 습식 36개(개수는 그림용)
    const aM = fa(t, pl.d15 + 0.3) * (1 - dens * 0.7);
    for (let k = 0; k < 2; k++) { const u = rnd(k + 3); o2(gD.x0 + 60 + u * 260, lerp(gD.top + 8, gD.ifc - 8, rnd(k + 8)) + Math.sin(t * 2 + k) * 3, 100, aM, t + k); }
    for (let k = 0; k < 36; k++) h2o(gW.x0 + 25 + rnd(k + 1) * 330 + Math.sin(t * 1.3 + k) * 6, lerp(gW.top + 14, gW.ifc - 14, rnd(k + 60)), 100, aM, t + k);
    three(stage, [-10 + sway(t, 2), 8, [540, 910]], a1);
    K.uText(stage, `1,000 °C · ${Math.round(hr * 60)}분`, 540, 520, {size: 36, weight: 700, color: PAL.ink, align: 'center', alpha: a1 * fa(t, pl.d15 - 0.2), ...K.so});
    K.tagBox(stage, '건식 O₂', 300, 600, {size: 28, ...CHEM, alpha: a1, color: PAL.cool});
    K.tagBox(stage, '습식 H₂O', 780, 600, {size: 28, ...CHEM, alpha: a1, color: PAL.cool});
    K.bigNumber(stage, `약 ${Math.round(dD / 10) * 10} nm`, 300, 690, {size: 50, alpha: a1 * fa(t, pl.d15Dry - 0.2)});
    K.bigNumber(stage, `약 ${Math.round(dW / 100) * 100} nm`, 780, 690, {size: 50, alpha: a1 * fa(t, pl.d15Wet - 0.2)});
    K.tagBox(stage, '녹아든 물 분자 많음', 780, 1080, {size: 26, alpha: a1 * fa(t, pl.d16Many - 0.3) * (1 - dens), color: PAL.cool});
    K.tagBox(stage, '덜 촘촘', 780, 1080, {size: 26, alpha: a1 * dens, color: PAL.warm});
    K.tagBox(stage, '얇고 좋은 막 → 건식', 300, 1080, {size: 26, alpha: a1 * fa(t, pl.d17Dry - 0.3), color: PAL.cool});
    const nt = t < pl.d16 - 0.3 ? '딜-그로브 계산, (100) 규소' : t < pl.d17 - 0.3 ? '분자 개수는 그림용 — 실제 녹는 양의 차이는 수백 배' : '촘촘함은 그림으로 나타낸 것';
    K.note(stage, nt, 540, NOTE_Y, {alpha: a1});
  }
  if (a2 > 0.01) {
    const keys = [[pl.d18, 0], [pl.d18Int, 30], [pl.d18Brown, 75], [pl.d18Violet, 100], [pl.d18Blue, 130]];
    let d = 0; for (let i = 0; i < keys.length; i++) { const [tk, dk] = keys[i]; if (t >= tk - 0.3) d = i ? lerp(keys[i - 1][1], dk, prog(t, tk - 0.3, tk + 0.1)) : dk; }
    W.reset();
    W.bigWafer({cx: 540, cy: 800, r: 370, tilt: 50, spin: t * 3, color: M.filmColor(d), th: 14, sheen: 0.7});
    three(stage, [sway(t, 2), 3, [540, 800]], a2);
    // 두께 → 색 막대(2D 계기): 0 ~ 300 nm
    const bx0 = 140, bx1 = 940, by = 1120, D = 300;
    withAlpha(c, a2, () => {
      for (let i = 0; i < 160; i++) { const dd = D * (i + 0.5) / 160; c.fillStyle = M.filmColor(dd); c.fillRect(bx0 + (bx1 - bx0) * i / 160, by - 16, (bx1 - bx0) / 160 + 0.6, 32); }
      for (const v of [0, 100, 200, 300]) K.uText(stage, `${v}`, bx0 + (bx1 - bx0) * v / D, by + 50, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...K.so});
      K.uText(stage, 'nm', bx1 + 18, by + 8, {size: 24, weight: 500, color: PAL.muted, align: 'left', ...K.so});
      const nx = bx0 + (bx1 - bx0) * d / D; line(c, [[nx, by - 30], [nx, by + 30]], '#FFFFFF', 4);
      K.uText(stage, `막 ${nm(d)}`, nx, by - 44, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    });
    K.note(stage, '비눗방울의 무지갯빛과 같은 얇은 막 간섭 · 색은 위에서 볼 때의 계산값', 540, NOTE_Y, {alpha: a2});
  }
}

// ---------------------------------------------------------------------------------------------------
// gate — ① 트랜지스터 단면: 게이트를 켜면 전자가 소스 → 드레인으로 흐르고, 전기장 선은 산화막을 지나지만 전자는 막을 못 지난다.
//        ② 게이트 산화막이 얇아진다(로그 자: 1970년대 약 100 nm → 2003 1.2 nm, 원자 다섯 층)
//        ③ 원자 배율: 다섯 층을 뚫고 새는 전자 → 2007 하프늄 산화물 막(더 두껍게) → 새는 전자 멈춤, 맞닿는 자리의 얇은 SiO₂ 한 층은 남김
// ---------------------------------------------------------------------------------------------------
const toxPx = n => 6 + 34 * Math.log(n / 1.2) / Math.log(100 / 1.2);
function transistor(t, pl, tox) {
  const on = fa(t, pl.t19Gate - 0.2, 0.5), gy = 870;
  W.box(120, gy, 840, 1120 - gy, 280, PAL.si, 1);
  W.box(150, gy, 230, 80, 284, PAL.dope, 0.9, {bias: 2}); W.box(700, gy, 230, 80, 284, PAL.dope, 0.9, {bias: 2});
  W.box(390, gy - tox, 300, tox, 280, PAL.ox, 0.9, {bias: 1});
  W.box(390, gy - tox - 110, 300, 110, 280, PAL.gate, 1, {metal: 0.5, rough: 0.45});
  for (let k = 0; k < 24; k++) {
    const x = 260 + ((t * 230 + k * 47) % 560), z = 146 - (k % 3) * 2;
    W.gball(W.V(x, gy + 14 + (k % 3) * 9, z), 8, PAL.coolHi, on * Math.min(1, (x - 260) / 40, (820 - x) / 40));
  }
  const aF = fa(t, pl.t19Field - 0.2) * (1 - fa(t, pl.t20 - 0.3));
  for (let i = 0; i < 5; i++) W.dashed(W.V(420 + i * 60, gy - tox - 4, 141), W.V(420 + i * 60, gy + 34, 141), 3, PAL.cool, aF, 10, 7, {flat: true});
  // 막에 부딪쳐 되돌아가는 전자(전류는 막힘)
  const aB = fa(t, pl.t19Block - 0.3) * (1 - fa(t, pl.t20 - 0.3));
  for (let k = 0; k < 3; k++) { const u = ((t - pl.t19Block) * 1.4 + k / 3) % 1; if (aB > 0.01) W.gball(W.V(460 + k * 80, gy + 16 - 14 * Math.sin(u * Math.PI), 141), 8, PAL.coolHi, aB); }
  return on;
}
const GA = {x0: 240, cols: 17, st: 40, siY: 990};
function atomStack(t, pl) {
  const hf = prog(t, pl.t21Hf - 0.3, pl.t21Hf + 1.0), leakOn = fa(t, pl.t21Leak - 0.6, 0.4) * (1 - prog(t, pl.t21Hf, pl.t21Hf + 0.8));
  lat({x0: GA.x0, y0: GA.siY, cols: GA.cols, rows: 5, step: GA.st, layers: 2, r: 13, col: () => PAL.si, bonds: false});
  // 산화규소 다섯 층(맨 아래 한 층은 늘 남는다)
  for (let j = 0; j < 5; j++) {
    const a = j === 0 ? 1 : 1 - hf; if (a < 0.02) continue;
    for (let i = 0; i < 20; i++) for (let k = 0; k < 2; k++) W.ballPx(GA.x0 - 6 + i * 34, GA.siY - 34 - j * 28, -k * 40, 10, PAL.ox, a);
  }
  // 하프늄 산화물 여섯 층(아래에서부터 차오름)
  for (let j = 0; j < 6; j++) {
    const a = clamp(hf * 6 - j * 0.8); if (a < 0.02) continue;
    for (let i = 0; i < 18; i++) for (let k = 0; k < 2; k++) W.ballPx(GA.x0 + i * 38, GA.siY - 70 - j * 36, -k * 40, 13, PAL.hk, a);
  }
  const gBot = lerp(GA.siY - 34 - 4 * 28 - 22, GA.siY - 70 - 5 * 36 - 26, hf);
  W.box(GA.x0 - 50, gBot - 200, GA.cols * GA.st + 60, 200, 200, PAL.gate, 1, {metal: 0.5, rough: 0.45, z: -20});
  // 채널의 전자(가로) + 새는 전자(세로로 막을 뚫음)
  for (let k = 0; k < 14; k++) { const x = GA.x0 + ((t * 160 + k * 49) % 660); W.gball(W.V(x, GA.siY + 20, 60), 8, PAL.coolHi, Math.min(1, (x - GA.x0) / 40, (GA.x0 + 660 - x) / 40)); }
  let leaks = 0;
  for (let k = 0; k < 30; k++) {
    const ts = pl.t21Leak - 0.6 + k * 0.22, u = (t - ts) / 0.9; if (u < 0 || u > 1) continue;
    const ok = prog(ts, pl.t21Hf, pl.t21Hf + 0.8) < 0.5, x = GA.x0 + 40 + rnd(k + 3) * 580;
    if (ok && leakOn > 0.05) { leaks++; W.gball(W.V(x, lerp(GA.siY + 20, gBot - 30, u), 60), 8, PAL.coolHi, Math.min(1, (1 - u) * 4)); }
    else if (!ok) W.gball(W.V(x, GA.siY + 20 - 40 * Math.sin(u * Math.PI), 60), 8, PAL.coolHi, 0.8);
  }
  return {hf, gBot};
}
function gate(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, sw = pl.t20Five - 0.3;
  K.headList(stage, t, [[pl.t19 - 0.2, '가장 얇은 산화막', '게이트 산화막'], [pl.t20 - 0.2, '얇아진 게이트 산화막', '약 100 nm → 원자 다섯 층'], [pl.t21 - 0.2, '너무 얇으면', '전자가 막을 뚫고 샌다'], [pl.t22 - 0.2, '그래도', '규소와 맞닿는 곳은 산화규소']]);
  const yrs = prog(t, pl.t20Y70 - 0.2, pl.t20Five), nmNow = Math.exp(lerp(Math.log(100), Math.log(1.2), yrs));
  const a1 = 1 - fa(t, sw, 0.45), a2 = fa(t, sw + 0.1, 0.45);
  if (a1 > 0.01) {
    W.reset(); transistor(t, pl, t < pl.t20 - 0.3 ? 34 : toxPx(nmNow));
    three(stage, [-14 + sway(t), 12, [540, 900]], a1);
    K.tagBox(stage, '게이트', 540, 690, {size: 26, alpha: a1 * fa(t, pl.t19Gate - 0.2), color: PAL.border});
    K.tagBox(stage, '게이트 산화막', 230, 770, {size: 26, alpha: a1 * fa(t, pl.t19 + 0.2), color: PAL.oxDim});
    K.tagBox(stage, '전류(전자)', 860, 1050, {size: 26, alpha: a1 * fa(t, pl.t19Gate), color: PAL.cool});
    K.tagBox(stage, '전기장은 통과', 860, 770, {size: 26, alpha: a1 * fa(t, pl.t19Field) * (1 - fa(t, pl.t20 - 0.3)), color: PAL.cool});
    K.tagBox(stage, '전자는 못 지남', 230, 1050, {size: 26, alpha: a1 * fa(t, pl.t19Block - 0.2) * (1 - fa(t, pl.t20 - 0.3)), color: PAL.warm});
    K.note(stage, '단순화한 단면(크기 비율 아님)', 540, NOTE_Y, {alpha: a1 * fa(t, pl.t19 + 0.4) * (1 - fa(t, pl.t20 - 0.3))});
  }
  if (a2 > 0.01) {
    W.reset(); const {hf} = atomStack(t, pl);
    three(stage, [-10 + sway(t), 8, [540, 900]], a2);
    K.tagBox(stage, '원자 다섯 층 ≈ 1.2 nm', 830, 575, {size: 26, alpha: a2 * (1 - hf), color: PAL.oxDim});
    K.tagBox(stage, '하프늄 산화물(2007)', 830, 575, {size: 26, alpha: a2 * hf, color: PAL.hk});
    K.tagBox(stage, '얇은 산화규소 층', 160, GA.siY - 34 + 70, {size: 26, alpha: a2 * fa(t, pl.t22Thin - 0.3), color: PAL.warm});
    K.tagBox(stage, '새는 전자', 230, 575, {size: 26, alpha: a2 * fa(t, pl.t21Leak - 0.3) * (1 - hf), color: PAL.cool});
    K.note(stage, t < pl.t21Hf - 0.3 ? '2003 발표 1.2 nm · 원자 배열은 단순화' : '하프늄 산화물: 더 두껍게 깔아도 전기장을 잘 전한다', 540, NOTE_Y, {alpha: a2});
  }
  // 로그 자(2D 계기): 100 nm → 1 nm, 지금 두께 표시
  const aR = fa(t, pl.t20 - 0.3) * (1 - fa(t, pl.t21 - 0.3));
  if (aR > 0.01) withAlpha(c, aR, () => {
    const x0 = 150, x1 = 930, y = 500, X = n => lerp(x0, x1, Math.log(100 / n) / Math.log(100));
    line(c, [[x0, y], [x1, y]], PAL.bar, 3);
    for (const [n, s] of [[100, '100 nm'], [10, '10 nm'], [1, '1 nm']]) { line(c, [[X(n), y - 10], [X(n), y + 10]], PAL.bar, 3); K.uText(stage, s, X(n), y + 44, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...K.so}); }
    const nx = X(nmNow); c.fillStyle = PAL.warm; c.beginPath(); c.moveTo(nx, y - 6); c.lineTo(nx - 12, y - 26); c.lineTo(nx + 12, y - 26); c.fill();
    K.uText(stage, yrs < 0.5 ? '1970년대' : '2000년대 초', nx, y - 36, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// close — 처음의 웨이퍼(산화막을 키운 색) + 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), a = fa(t, pl.z23 - 0.2, 0.5);
  W.reset();
  W.bigWafer({cx: 540, cy: 930, r: 440, tilt: 50, spin: t * 3, color: M.filmColor(110), th: 16, sheen: 0.7});
  three(stage, [sway(t, 2), 3, [540, 930]], 1, [0, 540, 1080, 720]);
  K.closing(stage, a, fa(t, pl.z23 + 0.4, 0.5));
}

export const scenes = {hook, origin, history, essence, furnace, grow, rate, wetdry, gate, close};
