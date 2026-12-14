// 99 압전 점화기 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 버튼이 눌리고 용수철이 줄고, 걸쇠가 풀려 망치가 결정을 치면
// 결정 속 두 전하 중심이 어긋나고(계기의 전압이 같은 프레임에 치솟음), 틈의 공기가 무너져 불꽃이 튄다.
// 2026-12-14 3D 리메이크(사용자: "압전소자도 리메이크 하자"): 물체는 world3d.mjs(three.js), 글·계기·그래프는 2D.
// 빛나는 것(lit)은 전기 불꽃(전류가 데운 공기의 빛)과 가스 불꽃(연소)뿐. 몸통·결정·망치·이온은 무광 덩어리.
// 색: 난색 = 양전하·지금 보는 것, 한색 = 음전하·전자·전기 불꽃. 가스 불꽃은 실제처럼 푸르고 끝만 조금 누렇다.
// 모형 메모: 점화기 구조는 대표 구조 하나(축 방향 누름 버튼). 크기·틈 거리는 그림용. 전압 계기의 '만 V 넘음'은
// brief.md 출처 4(한 부품 자료 13~16 kV)에 기댄 어림이며 값을 숫자로 찍지 않는다. 이온 격자는 수정 같은 결정의 그림이다.
// 시간 배율: 망치·불꽃·가스 점화는 실제로 1초보다 훨씬 짧다 — 화면은 느리게 보이고 hook·spark 에 '실제보다 느리게'를 적는다.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, clickState, IGNITE_SEC} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, rgba, mix, ring, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.47}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const fadeA = (t, t0) => smooth((t - t0) / 0.4);
const NOTE_Y = 470;
function topNote(stage, s, a = 1) { if (a > 0.01) K.note(stage, s, 540, NOTE_Y, {alpha: a}); }

// ---------------------------------------------------------------------------------------------------
// 전압 계기 — 가로 막대(0 ~ 15 kV), 머리글 아래 고정 자리. 값은 숫자로 찍지 않고 '만 V' 줄만.
// ---------------------------------------------------------------------------------------------------
const MET = {x0: 260, x1: 860, y: 572, h: 26};
const mx = kv => lerp(MET.x0, MET.x1, clamp(kv / 15));
function meter(stage, v, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  K.unlitRect(stage, MET.x0 - 150, MET.y - 44, MET.x1 - MET.x0 + 190, 90, 1);
  withAlpha(c, a, () => {
    rect(c, MET.x0, MET.y, MET.x1 - MET.x0, MET.h, 8, rgba('#0E0E10', 0.92), PAL.border, 2);
    if (v > 0.05) rect(c, MET.x0 + 4, MET.y + 4, Math.max(0, mx(v) - MET.x0 - 8), MET.h - 8, 4, v >= 10 ? PAL.coolHi : PAL.cool);
    for (let k = 0; k <= 15; k += 5) line(c, [[mx(k), MET.y + MET.h], [mx(k), MET.y + MET.h + 8]], PAL.grey, 2);
    line(c, [[mx(10), MET.y - 6], [mx(10), MET.y + MET.h + 8]], PAL.warm, 3, {cap: 'butt'});
    K.uText(stage, '전압', MET.x0 - 22, MET.y + 22, {size: 28, weight: 700, color: PAL.muted, align: 'right', ...K.so});
    K.uText(stage, '0', MET.x0, MET.y - 14, {size: 24, color: PAL.muted, align: 'center'});
    K.uText(stage, '만 V', mx(10), MET.y - 16, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// 3D 무대(world3d.mjs): 점화기·버너·전선·불꽃·격자·수정·전극은 three.js 메시. 2D 는 그 위의 글·계기·그래프·이름표만.
// 카메라는 장면마다 조금 돌린 시점(CAM) — 물체 자리는 예전 2D 판의 px 를 그대로 쓴다.
// ---------------------------------------------------------------------------------------------------
const CAM = {stage: [-16, 11, [540, 960]], hammer: [-8, 9, [500, 800]], lattice: [-22, 13, [530, 930]], quartz: [-10, 10, [540, 860]],
  blocks: [-18, 10, [540, 880]], spark: [-14, 9, [530, 870]], vib: [-20, 10, [540, 800]]};
/** 3D 한 번 그리기: 보일 묶음, 카메라, 투명도. */
function three(stage, names, cam, alpha = 1) { if (alpha <= 0.01) return; W.show(...names); W.aim(...cam); W.draw(stage, {alpha}); }

const IG = {x: 60, y: 690};
const PUFF = {x0: 30, x1: 1050, top: 700};        // 고인 가스가 타는 덩어리의 자리(점화기 몸통 뒤까지)
const {B, portX, GAP} = W;
/** 점화기 결정 두 면의 전하(+ / −) — 3D 결정 면의 화면 자리에. */
function chargeText(stage, ig, a) {
  if (a <= 0.01) return;
  const [lx, ly] = ig.facePx(0), [rx, ry] = ig.facePx(1), d = 24 * ig.s;
  for (let k = 0; k < 3; k++) {
    K.uText(stage, '+', lx - 16, ly - 14 + (k - 1) * d + 10, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: a, ...K.so});
    K.uText(stage, '−', rx + 18, ry - 14 + (k - 1) * d + 10, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: a, ...K.so});
  }
}
/** 고인 가스가 한꺼번에 타는 덩어리(빛, 2D — 3D 점화기·버너가 그 앞을 가린다). puffFn(x) = 높이(px). */
function puffGlow(stage, t, puffFn, a = 1) {
  const puff = []; let any = false;
  for (let k = 0; k <= 64; k++) { const x = lerp(PUFF.x0, PUFF.x1, k / 64), h = puffFn(x); puff.push([x, h]); if (h > 2) any = true; }
  if (!any) return;
  W.aim(...CAM.stage); const by = W.project(W.V(540, B.y, 0))[1];
  lit(stage, cx => {
    cx.beginPath(); cx.moveTo(PUFF.x0, by + 4);
    for (const [x, h] of puff) cx.lineTo(x, by + 4 - h * (1 + 0.025 * Math.sin(t * 6 + x * 0.012)));
    cx.lineTo(PUFF.x1, by + 4); cx.closePath(); cx.fillStyle = rgba(PAL.flame, 0.24 * a); cx.fill();
  });
}
/** 고른 불꽃의 높이(가스를 연 뒤): t0 에 붙어 0.3초에 다 자란다. */
const steadyH = (t, t0, t1 = Infinity, H = 120) => H * smooth((t - t0) / 0.3) * (1 - smooth((t - t1) / 0.5));
/** 무대 한 벌(3D): 점화기 + 전선 + 버너 + 불꽃 + 틈의 전기 불꽃. cs = clickState, fl = 불꽃 높이 함수 */
function stageSet(stage, t, cs, o = {}) {
  const ig = W.setIgniter({...IG, press: cs.press, latch: cs.latch, hammer: cs.hammer, cut: o.cut ?? 0, hi: o.hi});
  W.setWire(ig.tip);
  if (o.puff) puffGlow(stage, t, o.puff, o.alpha ?? 1);
  W.setFlames(t, o.fl || (() => 0));
  W.setBolt(0, W.gapA(), W.gapB(), cs.spark, o.seed ?? 3, o.w ?? 11); W.setBolt(1, W.gapA(), W.gapB(), 0);
  three(stage, ['igniter', 'burner', 'wire', 'spark'], CAM.stage, o.alpha ?? 1);
  chargeText(stage, ig, (o.charge ?? 0) * (o.alpha ?? 1));
  return ig;
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초에 망치가 이미 결정을 쳐서 틈에 전기 불꽃(썸네일), 가스에 불이 붙어 버너를 따라 번지고 크게 탄 뒤
// 고른 불꽃 → 가스를 잠가 꺼짐 → 누르기 전 점화기(처음 상태). 포스터 글이 위.
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, p, ctx) {
  const pl = P(ctx), cs = clickState(t, pl.hook), [s0, s1] = pl.hSpread;
  const xs = GAP[1][0], far = Math.max(xs - PUFF.x0, PUFF.x1 - xs);
  const ign = x => s0 + Math.abs(x - xs) / far * (s1 - s0);            // 불은 틈(전선 끝 아래)에서 양옆으로 번진다
  const big = 1 - smooth((t - pl.hHold) / (pl.hSettle - pl.hHold)), off = 1 - smooth((t - pl.hOff) / (pl.hOut - pl.hOff));
  const fl = i => (110 + 120 * big) * smooth((t - ign(portX(i))) / 0.35) * off;
  const half = (PUFF.x1 - PUFF.x0) / 2, mid = (PUFF.x0 + PUFF.x1) / 2;
  const puff = x => { const u = Math.abs(x - mid) / half; return (B.y + 4 - PUFF.top) * Math.sqrt(Math.max(0, 1 - u ** 7)) * smooth((t - ign(x)) / 0.4) * big; };
  stageSet(stage, t, cs, {fl, puff, glow: smooth((t - 0.5) / 0.5) * big * off, w: 15, seed: 3});
  K.note(stage, '실제보다 느리게', 540, 608, {alpha: smooth((t - 0.3) / 0.3) * (1 - smooth((t - pl.hOut) / 0.4))});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// origin — 버너 손잡이·라이터 버튼 → 딸깍 → 불꽃 / 몸통을 열면 건전지 자리 없이 작은 결정
function origin(stage, t, p, ctx) {
  const pl = P(ctx), cs = clickState(t, pl.origin);
  K.headList(stage, t, [[0, '가스버너, 라이터', '딸깍 하면 불꽃'], [pl.o3 - 0.2, '그 속에는', '건전지 대신 작은 결정']]);
  const cut = prog(t, pl.o3Inside - 0.2, pl.o3Inside + 0.6);
  const ig = stageSet(stage, t, cs, {cut, hi: t > pl.o3Crystal - 0.1 ? 'crystal' : null, seed: 5,
    fl: () => steadyH(t, pl.origin.hit + IGNITE_SEC, pl.o3 - 0.3)});
  meter(stage, cs.v, fadeA(t, pl.o2));
  // 건전지 자리: 비어 있다(몸통 아래 쪽지)
  const nb = prog(t, pl.o3Battery, pl.o3Battery + 0.5);
  if (nb > 0.01) withAlpha(stage.ctx, nb, () => {
    const c = stage.ctx, bx0 = 190, by0 = 850;
    rect(c, bx0, by0, 170, 60, 10, null, PAL.grey, 2);
    K.uText(stage, '건전지', bx0 + 85, by0 + 40, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
    line(c, [[bx0 - 8, by0 - 8], [bx0 + 178, by0 + 68]], PAL.warm, 5);
    K.uText(stage, '없음', bx0 + 196, by0 + 40, {size: 28, weight: 700, color: PAL.warmHi});
  });
  if (t > pl.o3Crystal - 0.1) K.tagBox(stage, '누르면 전기가 생기는 결정', ig.crystalPx()[0], 980, {alpha: smooth((t - pl.o3Crystal + 0.1) / 0.4), color: PAL.warm});
}

// history — 1880 퀴리 형제: 수정을 누르면 면에 전하 / 이름표 piezein · 壓電
function history(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[0, '1880년, 퀴리 형제', '결정을 누르면 전기가'], [pl.h5 - 0.2, '이름의 뿌리', '누를 압, 압전']]);
  const c = stage.ctx, a1 = 1 - smooth((t - pl.h5 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const press = (0.5 - 0.5 * Math.cos(Math.max(0, t - pl.h4 - 0.6) * 2.6)) * smooth((t - pl.h4 - 0.6) / 0.3);
    const cx = 540, cyy = 860, hgt = 280 - press * 26, wd = 200;
    const Q = W.setQuartz({cx, cy: cyy, wd, hgt, spin: 20 + t * 6, plate: true});
    three(stage, ['quartz'], CAM.quartz, a1);
    arrow(c, [cx, 620], [cx, Q.top - 26], PAL.warm, 8);
    K.uText(stage, '누르는 힘', cx + 30, 660, {size: 28, weight: 700, color: PAL.warmHi, ...K.so});
    withAlpha(c, press, () => {
      for (let k = 0; k < 4; k++) {
        K.uText(stage, '+', Q.left - 34, cyy - 50 + k * 40, {size: 38, weight: 700, color: PAL.warmHi, align: 'center'});
        K.uText(stage, '−', Q.right + 34, cyy - 50 + k * 40, {size: 38, weight: 700, color: PAL.coolHi, align: 'center'});
      }
    });
    const ty = 1140, ya = smooth((t - pl.h4Year + 0.1) / 0.4);
    withAlpha(c, ya, () => {
      line(c, [[200, ty], [880, ty]], PAL.grey, 2);
      line(c, [[540, ty - 14], [540, ty + 14]], PAL.line, 3);
      K.uText(stage, '1880년', 540, ty + 46, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
    });
    K.tagBox(stage, '수정', cx, cyy + hgt / 2 + 44, {size: 28, alpha: smooth((t - pl.h4Quartz) / 0.4)});
    topNote(stage, '수정, 전기석, 로셸염 같은 결정', fadeA(t, pl.h4Curie));
  });
  const a2 = smooth((t - pl.h5 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    K.tagBox(stage, 'piezein (그리스어)', 540, 640, {size: 40, alpha: smooth((t - pl.h5Greek) / 0.4)});
    K.uText(stage, '= 누르다, 짜다', 540, 726, {size: 34, weight: 700, color: PAL.ink, align: 'center', ...K.so, alpha: smooth((t - pl.h5Piezein) / 0.4)});
    withAlpha(c, smooth((t - pl.h5Ap) / 0.5), () => {
      K.uText(stage, '壓  電', 540, 960, {role: 'display', size: 130, weight: 700, color: PAL.warm, align: 'center', ...K.so});
      K.uText(stage, '누를 압', 430, 1046, {size: 32, weight: 700, color: PAL.muted, align: 'center'});
      K.uText(stage, '전기 전', 650, 1046, {size: 32, weight: 700, color: PAL.muted, align: 'center'});
    });
    topNote(stage, '독일어 이름은 1881년 한켈이 붙였다', smooth((t - pl.h5Piezein) / 0.4));
  });
}

// ---------------------------------------------------------------------------------------------------
// 이온 격자 — 수정 같은 압전 결정의 그림(양이온 난색, 음이온 한색). press 0..1, sym = 대칭 결정(소금)
// 비대칭 결정: 누르면 양이온 묶음이 위로, 음이온 묶음이 아래로 조금 밀려 두 중심이 갈라진다(그림용 과장).
// ---------------------------------------------------------------------------------------------------
function lattice(stage, cx, cy, o = {}, alpha = 1) {
  const L = W.setLattice({cx, cy, ...o});
  three(stage, ['lattice'], o.cam ?? CAM.lattice, alpha);
  const pc = L.pc(), nc = L.nc();
  for (const f of L.front()) K.uText(stage, f.pos ? '+' : '−', f.p[0], f.p[1] + 9, {size: 24, weight: 700, color: '#F4EEE6', align: 'center', alpha});
  return {...L, pc, nc};
}
function centers(stage, L, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    ring(c, L.nc[0], L.nc[1], 30, 'rgba(8,8,10,0.8)', 10); ring(c, L.nc[0], L.nc[1], 30, PAL.coolHi, 5); circle(c, L.nc[0], L.nc[1], 7, PAL.coolHi);
    ring(c, L.pc[0], L.pc[1], 18, 'rgba(8,8,10,0.8)', 9); ring(c, L.pc[0], L.pc[1], 18, PAL.warmHi, 5); circle(c, L.pc[0], L.pc[1], 6, PAL.warmHi);
  });
}
const vFromPress = press => 11 * press;           // 그림의 계기: 어긋남(= press)에 비례(어림, 값은 찍지 않음)

// essence — 누르는 힘 → 전하 중심 어긋남 → 전압
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.head(stage, '압전 점화기의 원리', '힘 → 전하가 어긋남 → 전압');
  const press = prog(t, pl.e6Press, pl.e6Shift + 0.4);
  const L = lattice(stage, 540, 930, {press, cols: 5, rows: 4});
  arrow(c, [540, 640], [540, L.top - 50 + press * 8], PAL.warm, 6 + 4 * press);
  centers(stage, L, smooth((t - pl.e6Press) / 0.4));
  withAlpha(c, smooth((t - pl.e6Shift - 0.2) / 0.4), () => {
    K.uText(stage, '+     +     +     +', 540, L.top - 12, {size: 40, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
    K.uText(stage, '−     −     −     −', 540, L.bot + 36, {size: 40, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
  });
  meter(stage, vFromPress(press) * smooth((t - pl.e6Shift) / 0.5), 1);
}

// crystal — 이온 격자 누름 → 두 중심이 갈라짐 → 면 전하 → 전압(계기와 같은 프레임)
function crystal(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '결정 속', '양이온과 음이온이 줄지어'], [pl.c8 - 0.2, '누르기 전', '두 중심이 한 점에'], [pl.c9 - 0.2, '누르면', '두 중심이 어긋난다'], [pl.c10 - 0.2, '그 결과', '두 면 사이에 전압']]);
  const press = prog(t, pl.c9Press, pl.c9Shift + 0.3);
  const plateY = 690 + press * 22;
  const L = lattice(stage, 520, 940, {press, plate: {y: plateY, w: 620}});
  const plTop = W.project(W.V(520, plateY - 24, 0))[1];
  arrow(c, [520, 600], [520, plTop - 8], PAL.warm, 7 * smooth((t - pl.c9Press + 0.3) / 0.4));
  centers(stage, L, smooth((t - pl.c8Centers) / 0.4));
  topNote(stage, '양의 중심과 음의 중심이 겹치면, 밖에서는 전기가 드러나지 않는다', fadeA(t, pl.c8Centers) * (1 - smooth((t - pl.c9) / 0.4)));
  const sh = smooth((t - pl.c9Shift) / 0.5);
  if (sh > 0.01) withAlpha(c, sh, () => {
    const bx = Math.max(L.pc[0], L.nc[0]) + 330;
    line(c, [[L.pc[0] + 22, L.pc[1]], [bx, L.pc[1]]], rgba(PAL.warmHi, 0.8), 2, {dash: [6, 6]});
    line(c, [[L.nc[0] + 32, L.nc[1]], [bx, L.nc[1]]], rgba(PAL.coolHi, 0.8), 2, {dash: [6, 6]});
    line(c, [[bx, L.pc[1]], [bx, L.nc[1]]], PAL.line, 4);
    K.uText(stage, '어긋남', bx + 12, (L.pc[1] + L.nc[1]) / 2 + 10, {size: 28, weight: 700, color: PAL.line, ...K.so});
  });
  const fa = smooth((t - pl.c9Faces) / 0.5);
  if (fa > 0.01) withAlpha(c, fa, () => {
    for (let i = 0; i < 7; i++) {
      const [tx, ty] = L.topPx(230 + i * 96), [bx2, by2] = L.botPx(230 + i * 96);
      K.uText(stage, '+', tx, ty + 18, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
      K.uText(stage, '−', bx2, by2 + 20, {size: 34, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
    }
  });
  meter(stage, vFromPress(press) * smooth((t - pl.c9Faces) / 0.5), 1);
}

// symmetry — 소금(대칭): 눌러도 중심 그대로, 계기 0 / 수정 대 피지티: 같은 힘에 전하 수
function symmetry(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '예외', '완전히 대칭인 결정은 안 된다'], [pl.y12 - 0.2, '점화기 속 재료', '피지티 세라믹']]);
  const a1 = 1 - smooth((t - pl.y12 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const press = (0.5 - 0.5 * Math.cos(Math.max(0, t - pl.y11Press) * 2.4)) * smooth((t - pl.y11Press) / 0.3);
    const L = lattice(stage, 520, 930, {press, sym: true, cols: 7, rows: 5, dx: 92, dy: 86, plate: {w: 660, dy: 18 + press * 10}}, a1);
    arrow(c, [520, 620], [520, W.project(W.V(520, L.top - 8 + press * 10, 0))[1] - 8], PAL.warm, 7);
    centers(stage, L, smooth((t - pl.y11Salt) / 0.4));
    K.tagBox(stage, '소금(염화나트륨)', 520, 1200, {size: 28, alpha: smooth((t - pl.y11Salt) / 0.4)});
    topNote(stage, '눌러도 두 중심이 겹친 채', fadeA(t, pl.y11Press + 0.6));
    meter(stage, 0, 1);
  });
  const a2 = smooth((t - pl.y12 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const press = smooth((t - pl.y12Same) / 0.6);
    W.setBlocks(press); three(stage, ['blocks'], CAM.blocks, a2);
    [[300, '수정', 2], [780, '피지티', 24]].forEach(([x, nm, n], i) => {
      const top = 720 + press * 10;
      arrow(c, [x, 620], [x, W.project(W.V(x, top - 24, 0))[1] - 6], PAL.warm, 7);
      K.uText(stage, nm, x, 1110, {size: 34, weight: 700, color: i ? PAL.warmHi : PAL.ink, align: 'center', ...K.so});
      const shown = Math.round(n * smooth((t - (i ? pl.y12More : pl.y12Same + 0.2)) / 0.6));
      for (let k = 0; k < shown; k++) {
        const col = k % 6, row = Math.floor(k / 6);
        const [qx, qy] = W.project(W.V(x - 100 + col * 40, top + 70 + row * 44, 100));
        K.uText(stage, '+', qx, qy + 12, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
      }
    });
    topNote(stage, '같은 힘에 나오는 전하 — 그림의 개수는 비율을 줄여 나타냄', smooth((t - pl.y12More) / 0.4));
  });
}

// hammer — 버튼 → 용수철 압축 → 걸쇠 풀림 → 망치 → 충격 / 힘-시간 그래프: 천천히 누름 대 망치
const GRAPH = {x0: 150, x1: 880, y0: 1200, y1: 1010};
function hammer(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '엄지 힘만으로는', '약하고 느리다'], [pl.m14 - 0.2, '용수철, 걸쇠, 망치', '모았다가 한꺼번에'], [pl.m15 - 0.2, '아주 짧은 순간', '만 볼트가 넘는 전압']]);
  // 딸깍 두 번: s14 '딸깍'과 s15 '만'(만 볼트) — 두 번째는 '짧은 순간 큰 힘 → 만 볼트'를 다시 보인다
  const cyc = t >= pl.hammer2.p0 - 0.05 ? pl.hammer2 : pl.hammer, cs = clickState(t, cyc), hit = cyc.hit, hit1 = pl.hammer.hit;
  // s13 동안: 천천히 누르면(엄지) 결정에 힘이 조금씩만 — 계기 거의 그대로
  const slowP = t < pl.m14 ? 0.35 * (0.5 - 0.5 * Math.cos(Math.max(0, t - pl.m13Slow) * 1.6)) * smooth((t - pl.m13Slow) / 0.3) : 0;
  const ig = W.setIgniter({x: 40, y: 800, s: 1.12, z: 0, press: t < pl.m14 ? slowP : cs.press, latch: cs.latch, hammer: cs.hammer, cut: 1,
    hi: t < pl.m14 ? null : t < cs.free ? 'spring' : t < hit + 0.3 ? 'hammer' : 'crystal'});
  three(stage, ['igniter'], CAM.hammer);
  chargeText(stage, ig, t > hit ? Math.exp(-(t - hit) * 0.6) : 0);
  // 용수철에 모인 에너지(막대) — 누르는 동안 차고, 망치가 날아가는 동안 망치로 넘어가 치는 순간 비워진다
  const e = t < pl.m14 || t >= hit ? 0 : cs.press * (1 - cs.hammer);
  K.uText(stage, '용수철 에너지', 150, 700, {size: 26, weight: 700, color: PAL.muted, alpha: smooth((t - pl.m13Spring) / 0.4)});
  withAlpha(c, smooth((t - pl.m13Spring) / 0.4), () => {
    rect(c, 330, 680, 300, 24, 6, rgba('#0E0E10', 0.9), PAL.border, 2);
    if (e > 0.01) rect(c, 334, 684, 292 * e, 16, 4, PAL.warm);
  });
  line(c, [[GRAPH.x0, GRAPH.y0], [GRAPH.x1, GRAPH.y0]], PAL.grey, 2);
  line(c, [[GRAPH.x0, GRAPH.y0], [GRAPH.x0, GRAPH.y1 - 20]], PAL.grey, 2);
  K.uText(stage, '결정에 실린 힘', GRAPH.x0 + 14, GRAPH.y1 - 4, {size: 24, weight: 700, color: PAL.muted});
  K.uText(stage, '시간', GRAPH.x1, GRAPH.y0 + 32, {size: 24, weight: 700, color: PAL.muted, align: 'right'});
  const slowK = smooth((t - pl.m13Slow) / 1.2), hitK = t < hit1 ? 0 : t < hit ? 1 : smooth((t - hit) / 0.12);
  if (slowK > 0.01) {
    const slow = []; for (let i = 0; i <= 40; i++) { const q = i / 40; slow.push([lerp(GRAPH.x0, GRAPH.x0 + 460 * slowK, q), GRAPH.y0 - 30 * Math.sin(Math.PI * q) * slowK]); }
    line(c, slow, PAL.cool, 4); K.uText(stage, '천천히 누름', GRAPH.x0 + 230, GRAPH.y0 - 44, {size: 24, color: PAL.coolHi, align: 'center'});
  }
  if (hitK > 0.01) {
    const xs = GRAPH.x0 + 600;
    line(c, [[xs - 12, GRAPH.y0], [xs, GRAPH.y0 - 170 * hitK], [xs + 12, GRAPH.y0]], PAL.warm, 5);
    K.uText(stage, '망치 충격', xs + 26, GRAPH.y0 - 120, {size: 24, weight: 700, color: PAL.warmHi});
  }
  const v = t < pl.m14 ? vFromPress(slowP) * 0.08 : t > hit ? 13 * Math.exp(-(t - hit) * 0.6) : 0;
  meter(stage, v, 1);
  K.note(stage, '실제 망치 이동과 충격은 1초보다 훨씬 짧다 — 느리게', 540, NOTE_Y, {alpha: smooth((t - (hit1 - pl.hammer.travel) + 0.1) / 0.4)});
}

// spark — 전선 → 틈 → 전자 가속 → 공기 분자 이온화(사태) → 빛나는 통로 → 가스 점화
function spark(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '전선 끝과 금속 사이', '좁은 틈에 걸리는 전압'], [pl.k17 - 0.2, '공기의 한계', '1 mm 마다 약 3천 V'], [pl.k18 - 0.2, '전자 사태', '전자가 전자를 떼어 낸다'], [pl.k19 - 0.2, '불꽃', '데워진 공기가 빛난다']]);
  const gx0 = W.GX0, gx1 = W.GX1, gy = W.GY;
  const [a0, a1] = pl.avalanche, av = clamp((t - a0) / (a1 - a0));
  const ef = smooth((t - pl.k18Electron) / 0.3) * (1 - smooth((t - pl.k18Fast) / 0.3));
  W.setElectrons(av, ef > 0.5 ? gx0 + 14 : null);
  const ch = t >= pl.channel ? 1 - smooth((t - pl.gasLight - 0.4) / 0.5) : 0, fr = Math.floor((t - pl.channel) * 10);
  for (let k = 0; k < 2; k++) W.setBolt(k, W.V(gx0, gy + (k ? 10 : -6), 0), W.V(gx1, gy + (k ? -12 : 6), 0), ch * (k ? 0.6 : 1), 11 + k + fr, k ? 6 : 12);
  const gf = smooth((t - pl.gasLight) / 0.3);
  W.setSmallFlames(t, gf);
  three(stage, ['gap', 'spark', 'sgas'], CAM.spark);
  K.uText(stage, '전선 끝', 170, gy + 92, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
  K.uText(stage, '금속', 870, gy + 200, {size: 28, weight: 700, color: PAL.muted, align: 'center'});
  // + / − 가 두 쪽에 걸린다(s16)
  withAlpha(c, smooth((t - pl.k16Gap) / 0.4), () => {
    for (let k = 0; k < 3; k++) K.uText(stage, '−', 200 + k * 26, gy - 66, {size: 34, weight: 700, color: PAL.coolHi, align: 'center'});
    for (let k = 0; k < 3; k++) K.uText(stage, '+', 840 + k * 30, gy - 180, {size: 34, weight: 700, color: PAL.warmHi, align: 'center'});
  });
  withAlpha(c, smooth((t - pl.k17Mm) / 0.5), () => {
    const ry = gy + 250;
    line(c, [[gx0, ry], [gx1, ry]], PAL.line, 3);
    for (let k = 0; k <= 3; k++) { const x = lerp(gx0, gx1, k / 3); line(c, [[x, ry - 12], [x, ry + 12]], PAL.line, 3); }
    K.uText(stage, '1 mm', lerp(gx0, gx1, 1 / 6), ry - 22, {size: 26, weight: 700, color: PAL.muted, align: 'center'});
    withAlpha(c, smooth((t - pl.k17Kv) / 0.4), () => {
      for (let k = 0; k < 3; k++) K.uText(stage, '약 3천 V', lerp(gx0, gx1, (k + 0.5) / 3), ry + 46, {size: 26, weight: 700, color: PAL.warmHi, align: 'center'});
    });
  });
  // 공기 분자(3D, 무광): 전자 사태가 지나가면 떼어진 분자는 난색 테두리(양이온)
  const airP = W.airPx();
  for (let i = 0; i < 64; i++) {
    const x = lerp(gx0 + 16, gx1 - 16, rnd(i)), y = gy - 130 + rnd(i + 99) * 260;
    const hitAt = (x - gx0) / (gx1 - gx0), ion = av > hitAt && Math.abs(y - gy) < 40 + 110 * hitAt;
    if (ion) ring(c, airP[i][0], airP[i][1], 11, PAL.warmHi, 3);
  }
  const tt = t - pl.channel;
  const v = t < pl.k16Gap ? 0 : t < pl.channel ? 11 * smooth((t - pl.k16Gap) / 0.5) : 11 * Math.exp(-tt * 4);
  meter(stage, v, smooth((t - pl.k16) / 0.4));
  K.note(stage, '실제보다 느리게 — 실제로는 눈 깜빡할 새보다 짧다', 540, NOTE_Y, {alpha: smooth((t - pl.k18Fast) / 0.4)});
  if (gf > 0.01) K.uText(stage, '가스 불', 610, 1046, {size: 28, weight: 700, color: PAL.muted, align: 'right', alpha: gf});
}

// case — 건전지 없음(누를 때마다 불꽃) / 거꾸로: 전압 → 결정 떨림 → 시계, 초음파
function caseScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '건전지가 없으니', '누를 때마다 불꽃'], [pl.a21 - 0.2, '거꾸로 쓰면', '전압을 걸면 결정이 떨린다']]);
  const a1 = 1 - smooth((t - pl.a21 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    let cur = pl.repeat[0];
    for (const r of pl.repeat) if (t >= r.p0 - 0.05) cur = r;
    const cs = clickState(t, cur);
    stageSet(stage, t, cs, {seed: 20 + pl.repeat.indexOf(cur), alpha: a1});
    meter(stage, cs.v, 1);
  });
  const a2 = smooth((t - pl.a21 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const [v0, v1] = pl.vib, amp = smooth((t - pl.a21Volt) / 0.4) * (1 - smooth((t - v1) / 0.4)), vib = Math.sin(t * 34) * 9 * amp;
    W.setVib(vib); three(stage, ['vib'], CAM.vib, a2);
    K.uText(stage, '전압', 290, 812, {size: 34, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
    arrow(c, [340, 800], [415, 800], PAL.cool, 5);
    const pts = []; for (let i = 0; i <= 50; i++) pts.push([700 + i * 5, 800 + Math.sin(i * 0.55 - t * 10) * 34 * amp]);
    line(c, pts, PAL.warmHi, 4);
    K.uText(stage, '떨림', 825, 738, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', alpha: smooth((t - pl.a21Shake) / 0.4)});
    [['수정 시계', 300, pl.a21Clock], ['초음파 기계', 780, pl.a21Sono]].forEach(([s, x, at]) => K.tagBox(stage, s, x, 1060, {size: 32, alpha: smooth((t - at) / 0.4)}));
    K.note(stage, '설명용 그림 — 실제 떨림은 눈에 보이지 않을 만큼 작다', 540, 1180, {alpha: smooth((t - pl.a21Shake) / 0.4)});
  });
}

// close — 결론 두 줄 + 끝 한 줄, 아래에 딸깍 → 불꽃 → 가스 불 다시
function close(stage, t, p, ctx) {
  const pl = P(ctx), cs = clickState(t, pl.close);
  stageSet(stage, t, cs, {seed: 41, fl: () => steadyH(t, pl.close.hit + IGNITE_SEC)});
  K.closing(stage, K.fadeIn(t, pl.z22, 0.5), K.fadeIn(t, pl.z22 + 0.6, 0.5));
}

export const scenes = {hook, origin, history, essence, crystal, symmetry, hammer, spark, case: caseScene, close};
