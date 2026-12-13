// 99 압전 점화기 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 버튼이 눌리고 용수철이 줄고, 걸쇠가 풀려 망치가 결정을 치면
// 결정 속 두 전하 중심이 어긋나고(계기의 전압이 같은 프레임에 치솟음), 틈의 공기가 무너져 불꽃이 튄다.
// 빛나는 것(lit)은 전기 불꽃(전류가 데운 공기의 빛)과 가스 불꽃(연소)뿐. 몸통·결정·망치·이온은 무광 덩어리.
// 색: 난색 = 양전하·지금 보는 것, 한색 = 음전하·전자·전기 불꽃. 가스 불꽃은 실제처럼 푸르고 끝만 조금 누렇다.
// 모형 메모: 점화기 구조는 대표 구조 하나(축 방향 누름 버튼). 크기·틈 거리는 그림용. 전압 계기의 '만 V 넘음'은
// brief.md 출처 4(한 부품 자료 13~16 kV)에 기댄 어림이며 값을 숫자로 찍지 않는다. 이온 격자는 수정 같은 결정의 그림이다.
// 시간 배율: 망치·불꽃·가스 점화는 실제로 1초보다 훨씬 짧다 — 화면은 느리게 보이고 hook·spark 에 '실제보다 느리게'를 적는다.
import * as K from './kit.mjs';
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
// 점화기(축 방향 누름 버튼): 왼쪽 버튼 → 용수철 → 걸쇠 → 망치 → 결정 → 오른쪽 금속 원통, 전선 한 가닥
// o: {x, y, s, press, latch, hammer(0 = 걸쇠에 걸림, 1 = 결정에 닿음), cut(속 보이기), hi(강조 부품), charge, noBattery}
// ---------------------------------------------------------------------------------------------------
function igniter(stage, o) {
  const c = stage.ctx, s = o.s ?? 1, x = o.x ?? 60, y = o.y ?? 720, cut = o.cut ?? 0, press = o.press ?? 0, hm = o.hammer ?? 0;
  const L = 560 * s, Hh = 128 * s, bx = x + 70 * s;
  const cylX = bx + L, cylW = 110 * s, cylH = 64 * s;
  const push = press * 46 * s;
  c.save();
  rect(c, x + push, y - 40 * s, 80 * s, 80 * s, 10 * s, '#2A2A2F', PAL.border, 2);
  rect(c, x + push + 6 * s, y - 32 * s, 12 * s, 64 * s, 4 * s, '#3A3A41');
  rect(c, bx, y - Hh / 2, L, Hh, 16 * s, PAL.body, PAL.border, 2);
  rect(c, bx + 8 * s, y - Hh / 2 + 6 * s, L - 16 * s, 18 * s, 8 * s, rgba('#3A3A40', 0.55 * (1 - cut)));          // 위 면의 밝은 띠(무광 명암)
  for (let i = 0; i < 6; i++) line(c, [[bx + 40 * s + i * 18 * s, y - Hh / 2 + 28 * s], [bx + 40 * s + i * 18 * s, y + Hh / 2 - 10 * s]], rgba('#000000', 0.35 * (1 - cut)), 3);
  rect(c, cylX - 6 * s, y - cylH / 2, cylW, cylH, 8 * s, PAL.metal, PAL.metalHi, 2);
  rect(c, cylX - 6 * s, y - cylH / 2, cylW, cylH * 0.3, 8 * s, rgba('#B9B5AE', 0.5));
  for (let i = 1; i < 5; i++) line(c, [[cylX - 6 * s + i * cylW / 5, y - cylH / 2 + 4], [cylX - 6 * s + i * cylW / 5, y + cylH / 2 - 4]], rgba('#5a5854', 0.8), 2);
  const crX = bx + L - 150 * s;
  if (cut > 0.01) withAlpha(c, cut, () => {
    const ix0 = bx + 18 * s, iy = y;
    rect(c, bx + 10 * s, y - Hh / 2 + 10 * s, L - 20 * s, Hh - 20 * s, 10 * s, '#121215', rgba(PAL.border, 0.9), 1.5);
    const rodX = ix0 + push, springL = (150 - press * 70) * s;
    rect(c, rodX, iy - 22 * s, 30 * s, 44 * s, 5 * s, '#3b3b42');
    // 망치는 걸쇠에 걸린 자리(줄어든 용수철 끝)에서 결정까지 — 모양(1 - cos)은 plan.mjs clickState. 용수철 끝은 망치를 따라 늘어난다
    const sp0 = rodX + 30 * s, hamX0 = sp0 + springL + 4 * s, hamX = lerp(hamX0, crX - 60 * s, hm), sp1 = hamX - 4 * s, n = 9, pts = [];
    for (let i = 0; i <= n * 2; i++) pts.push([lerp(sp0, sp1, i / (n * 2)), iy + (i === 0 || i === n * 2 ? 0 : (i % 2 ? -1 : 1) * 30 * s)]);
    line(c, pts, o.hi === 'spring' ? PAL.warmHi : PAL.metalHi, 4 * s);
    rect(c, hamX, iy - 34 * s, 56 * s, 68 * s, 8 * s, o.hi === 'hammer' ? '#6b5a48' : '#55534f', PAL.metalHi, 2);
    const ld = (o.latch ?? 0) * 22 * s, lx = bx + 268 * s;
    poly(c, [[lx, iy + 46 * s + ld], [lx + 26 * s, iy + 46 * s + ld], [lx + 13 * s, iy + 20 * s + ld]], o.hi === 'latch' ? PAL.warm : '#77746e');
    const hiC = o.hi === 'crystal';
    for (let k = 0; k < 2; k++) rect(c, crX + k * 50 * s, iy - 40 * s, 44 * s, 80 * s, 4 * s, hiC ? '#EAD9B4' : PAL.crystal, hiC ? PAL.warm : '#8a8170', hiC ? 4 : 2);
    rect(c, crX + 96 * s, iy - 26 * s, 30 * s, 52 * s, 4 * s, PAL.metal);
    if (o.charge > 0.01) withAlpha(c, o.charge, () => {
      for (let k = 0; k < 3; k++) {
        K.uText(stage, '+', crX - 14 * s, iy - 14 * s + k * 24 * s, {size: 28, weight: 700, color: PAL.warmHi, align: 'center'});
        K.uText(stage, '−', crX + 112 * s, iy - 14 * s + k * 24 * s, {size: 28, weight: 700, color: PAL.coolHi, align: 'center'});
      }
    });
  });
  c.restore();
  return {tip: [cylX + cylW - 6 * s, y], crX, bx, L, y, s, Hh};
}

// ---------------------------------------------------------------------------------------------------
// 무대: 점화기 + 전선 + 버너(가스가 나오는 곳 옆에 전선 끝, 전선 끝과 버너 금속 사이가 틈)
// ---------------------------------------------------------------------------------------------------
const IG = {x: 60, y: 690};
const B = {x0: 100, x1: 960, y: 1192, n: 30};
const PUFF = {x0: 30, x1: 1050, top: 700};        // 고인 가스가 타는 덩어리의 자리(점화기 몸통 뒤까지)
const WIRE_END = [770, 1004];
const GAP = [[770, 1076], [770, 1188]];          // 전선 끝의 금속 심 → 버너 윗면(가스 구멍 옆)
const portX = i => lerp(B.x0 + 22, B.x1 - 22, i / (B.n - 1));
function burner(stage) {
  const c = stage.ctx;
  rect(c, B.x0, B.y, B.x1 - B.x0, 52, 12, '#3a3936', PAL.metalHi, 2);
  rect(c, B.x0 + 6, B.y + 4, B.x1 - B.x0 - 12, 12, 6, rgba('#6A6761', 0.6));
  for (let i = 0; i < B.n; i++) circle(c, portX(i), B.y + 4, 5, '#141414');
}
function wire(stage, a) {
  const c = stage.ctx; c.beginPath(); c.moveTo(a[0], a[1]);
  c.bezierCurveTo(a[0] + 130, a[1] + 10, WIRE_END[0] + 40, WIRE_END[1] - 220, WIRE_END[0], WIRE_END[1]);
  c.strokeStyle = '#B8322A'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke();
  line(c, [WIRE_END, GAP[0]], PAL.metalHi, 8);        // 전선 끝의 금속 심
}
/** 전기 불꽃(빛): 틈을 잇는 꺾인 줄기 + 가는 갈래. 심은 흰빛을 섞어 밝게. */
function sparkBolt(stage, a, b, k, seed = 1, w = 6) {
  if (k <= 0.01) return;
  const n = 7, pts = [a];
  for (let i = 1; i < n; i++) { const q = i / n; pts.push([lerp(a[0], b[0], q) + (rnd(seed * 13 + i) - 0.5) * w * 2.2, lerp(a[1], b[1], q) + (rnd(seed * 7 + i) - 0.5) * w * 2.4]); }
  pts.push(b);
  const br = [pts[3], [pts[3][0] + (rnd(seed * 3) - 0.5) * w * 7, pts[3][1] - w * 3.5 - rnd(seed) * w * 2]];
  lit(stage, cx => {
    cx.save(); cx.globalAlpha *= clamp(k);
    circle(cx, a[0], a[1], w * 1.5, rgba(PAL.spark, 0.55)); circle(cx, b[0], b[1], w * 1.2, rgba(PAL.spark, 0.45));
    line(cx, pts, PAL.spark, w); line(cx, br, PAL.spark, w * 0.45);
    line(cx, pts, mix(PAL.spark, '#FFFFFF', 0.6), w * 0.42);
    cx.restore();
  });
}
/** 가스 불꽃(빛). hFn(i) = 구멍 i 의 불꽃 높이(px) — 바깥 불꽃은 옅은 파랑, 안쪽 짧은 심은 밝은 파랑.
 *  puffFn(x) 가 있으면 구멍 위에 고인 가스가 한꺼번에 타는 덩어리(옅은 파랑, 둥근 윤곽)를 먼저 그린다(hook 의 '확 퍼짐'). */
function flames(stage, t, hFn, puffFn = null) {
  const hs = []; let any = false;
  for (let i = 0; i < B.n; i++) { const h = hFn(i) * (0.8 + 0.2 * rnd(i + 7)); hs.push(h); if (h > 2) any = true; }
  const puff = []; let anyP = false;
  if (puffFn) for (let k = 0; k <= 64; k++) { const x = lerp(PUFF.x0, PUFF.x1, k / 64), h = puffFn(x); puff.push([x, h]); if (h > 2) anyP = true; }
  if (!any && !anyP) return;
  const dx = (B.x1 - B.x0 - 44) / (B.n - 1);
  lit(stage, cx => {
    if (anyP) {
      cx.beginPath(); cx.moveTo(PUFF.x0, B.y + 4);
      for (const [x, h] of puff) cx.lineTo(x, B.y + 4 - h * (1 + 0.025 * Math.sin(t * 6 + x * 0.012)));
      cx.lineTo(PUFF.x1, B.y + 4); cx.closePath(); cx.fillStyle = rgba(PAL.flame, 0.24); cx.fill();
    }
    for (let i = 0; i < B.n; i++) {
      const h = hs[i]; if (h <= 2) continue;
      const x = portX(i), hh = h * (1 + Math.sin(t * 11 + i * 1.9) * 0.06 + Math.sin(t * 17 + i * 0.7) * 0.04), lean = Math.sin(t * 5 + i) * 5;
      const cone = (w, hk, col) => { cx.beginPath(); cx.moveTo(x - w, B.y + 2); cx.quadraticCurveTo(x - w * 0.9, B.y - hh * hk * 0.6, x + lean * hk, B.y - hh * hk);
        cx.quadraticCurveTo(x + w * 0.9, B.y - hh * hk * 0.6, x + w, B.y + 2); cx.closePath(); cx.fillStyle = col; cx.fill(); };
      cone(dx * 0.95, 1, rgba(PAL.flame, 0.36));
      cone(dx * 0.42, 0.34, rgba(mix('#8CC4FF', '#FFFFFF', 0.45), 0.92));
    }
  });
}
/** 고른 불꽃의 높이(가스를 연 뒤): t0 에 붙어 0.3초에 다 자란다. */
const steadyH = (t, t0, t1 = Infinity, H = 120) => H * smooth((t - t0) / 0.3) * (1 - smooth((t - t1) / 0.5));
/** 무대 한 벌: 점화기 + 전선 + 버너 + 불꽃. cs = clickState, fl = 불꽃 높이 함수 */
function stageSet(stage, t, cs, o = {}) {
  burner(stage);
  if (o.fl || o.puff) flames(stage, t, o.fl || (() => 0), o.puff);
  // 점화기는 버너 앞에 든 것 — 불꽃 위에 그리고, 그 자리의 빛 지도는 지운다(몸통은 빛나지 않는다)
  const ig = igniter(stage, {...IG, press: cs.press, latch: cs.latch, hammer: cs.hammer, cut: o.cut ?? 0, hi: o.hi, charge: o.charge});
  if (o.puff) {
    K.unlitRect(stage, ig.bx, IG.y - ig.Hh / 2, ig.L, ig.Hh, 1); K.unlitRect(stage, ig.tip[0] - 110, IG.y - 32, 110, 64, 1);
    K.unlitRect(stage, IG.x + cs.press * 46, IG.y - 40, 80, 80, 1);
    if ((o.glow ?? 0) > 0.01) {          // 아래의 불꽃이 무광 몸통의 아랫면을 비춘다(반사광 — 몸통이 빛나는 것이 아님)
      const c = stage.ctx, g = c.createLinearGradient(0, IG.y + ig.Hh / 2, 0, IG.y - ig.Hh / 2);
      g.addColorStop(0, rgba(PAL.flame, 0.30 * o.glow)); g.addColorStop(1, rgba(PAL.flame, 0));
      c.fillStyle = g; c.fillRect(ig.bx + 4, IG.y - ig.Hh / 2 + 4, ig.L - 8, ig.Hh - 8);
    }
  }
  wire(stage, ig.tip);
  sparkBolt(stage, GAP[0], GAP[1], cs.spark, o.seed ?? 3, o.w ?? 11);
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
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]));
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
  if (t > pl.o3Crystal - 0.1) K.tagBox(stage, '누르면 전기가 생기는 결정', ig.crX + 40, 980, {alpha: smooth((t - pl.o3Crystal + 0.1) / 0.4), color: PAL.warm});
}

// history — 1880 퀴리 형제: 수정을 누르면 면에 전하 / 이름표 piezein · 壓電
function history(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[0, '1880년, 퀴리 형제', '결정을 누르면 전기가'], [pl.h5 - 0.2, '이름의 뿌리', '누를 압, 압전']]);
  const c = stage.ctx, a1 = 1 - smooth((t - pl.h5 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const press = (0.5 - 0.5 * Math.cos(Math.max(0, t - pl.h4 - 0.6) * 2.6)) * smooth((t - pl.h4 - 0.6) / 0.3);
    const cx = 540, cyy = 860, hgt = 280 - press * 26, wd = 200;
    poly(c, [[cx - wd / 2, cyy - hgt / 2 + 30], [cx, cyy - hgt / 2 - 10], [cx + wd / 2, cyy - hgt / 2 + 30], [cx + wd / 2, cyy + hgt / 2], [cx - wd / 2, cyy + hgt / 2]], '#9BA7AE', '#D5DEE3', 2);
    poly(c, [[cx, cyy - hgt / 2 - 10], [cx + wd / 2, cyy - hgt / 2 + 30], [cx + wd / 2, cyy + hgt / 2], [cx, cyy + hgt / 2]], rgba('#6E7980', 0.8));
    arrow(c, [cx, 620], [cx, cyy - hgt / 2 - 22], PAL.warm, 8);
    K.uText(stage, '누르는 힘', cx + 30, 660, {size: 28, weight: 700, color: PAL.warmHi, ...K.so});
    withAlpha(c, press, () => {
      for (let k = 0; k < 4; k++) {
        K.uText(stage, '+', cx - wd / 2 - 34, cyy - 50 + k * 40, {size: 38, weight: 700, color: PAL.warmHi, align: 'center'});
        K.uText(stage, '−', cx + wd / 2 + 34, cyy - 50 + k * 40, {size: 38, weight: 700, color: PAL.coolHi, align: 'center'});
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
function lattice(stage, cx, cy, o = {}) {
  const c = stage.ctx, cols = o.cols ?? 6, rows = o.rows ?? 5, dx = o.dx ?? 96, press = o.press ?? 0, sym = !!o.sym, r = o.r ?? 23;
  const dy = (o.dy ?? 88) * (1 - 0.14 * press), split = sym ? 0 : press * 14;
  const W0 = (cols - 1) * dx * (1 + 0.05 * press), H0 = (rows - 1) * dy;
  let px = 0, py = 0, nx = 0, ny = 0, np = 0, nn = 0;
  const atoms = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const pos = (i + j) % 2 === 0, x = cx - W0 / 2 + i * dx * (1 + 0.05 * press), y = cy - H0 / 2 + j * dy + (pos ? -split : split);
    atoms.push({x, y, pos});
    if (pos) { px += x; py += y; np++; } else { nx += x; ny += y; nn++; }
  }
  for (const a of atoms) for (const b of atoms) if (a.pos && !b.pos && Math.hypot(a.x - b.x, a.y - b.y) < dx * 1.25) line(c, [[a.x, a.y], [b.x, b.y]], rgba(PAL.grey, 0.5), 2);
  for (const a of atoms) {
    const rr = a.pos ? r * 0.9 : r * 1.15;
    circle(c, a.x, a.y, rr, a.pos ? '#B85A28' : '#35628F');
    circle(c, a.x - rr * 0.25, a.y - rr * 0.25, rr * 0.55, a.pos ? '#C8692F' : '#3D70A2');
    K.uText(stage, a.pos ? '+' : '−', a.x, a.y + 9, {size: 26, weight: 700, color: '#F4EEE6', align: 'center'});
  }
  const pc = sym ? [cx, cy] : [px / np, py / np], nc = sym ? [cx, cy] : [nx / nn, ny / nn];
  return {pc, nc, top: cy - H0 / 2 - 40, bot: cy + H0 / 2 + 40, left: cx - W0 / 2, right: cx + W0 / 2};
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
  rect(c, 210, plateY - 26, 620, 26, 6, '#4a4844', PAL.metalHi, 2);
  arrow(c, [520, 620], [520, plateY - 32], PAL.warm, 7 * smooth((t - pl.c9Press + 0.3) / 0.4));
  const L = lattice(stage, 520, 940, {press});
  centers(stage, L, smooth((t - pl.c8Centers) / 0.4));
  topNote(stage, '양의 중심과 음의 중심이 겹치면, 밖에서는 전기가 드러나지 않는다', fadeA(t, pl.c8Centers) * (1 - smooth((t - pl.c9) / 0.4)));
  const sh = smooth((t - pl.c9Shift) / 0.5);
  if (sh > 0.01) withAlpha(c, sh, () => {
    const bx = L.right + 44;
    line(c, [[L.pc[0] + 22, L.pc[1]], [bx, L.pc[1]]], rgba(PAL.warmHi, 0.8), 2, {dash: [6, 6]});
    line(c, [[L.nc[0] + 32, L.nc[1]], [bx, L.nc[1]]], rgba(PAL.coolHi, 0.8), 2, {dash: [6, 6]});
    line(c, [[bx, L.pc[1]], [bx, L.nc[1]]], PAL.line, 4);
    K.uText(stage, '어긋남', bx + 12, (L.pc[1] + L.nc[1]) / 2 + 10, {size: 28, weight: 700, color: PAL.line, ...K.so});
  });
  const fa = smooth((t - pl.c9Faces) / 0.5);
  if (fa > 0.01) withAlpha(c, fa, () => {
    for (let i = 0; i < 7; i++) {
      K.uText(stage, '+', 230 + i * 96, plateY + 30, {size: 34, weight: 700, color: PAL.warmHi, align: 'center'});
      K.uText(stage, '−', 230 + i * 96, L.bot + 30, {size: 34, weight: 700, color: PAL.coolHi, align: 'center'});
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
    const L = lattice(stage, 520, 930, {press, sym: true, cols: 7, rows: 5, dx: 92, dy: 86});
    rect(c, 190, L.top - 22 + press * 10, 660, 22, 6, '#4a4844', PAL.metalHi, 2);
    arrow(c, [520, 650], [520, L.top - 28 + press * 10], PAL.warm, 7);
    centers(stage, L, smooth((t - pl.y11Salt) / 0.4));
    K.tagBox(stage, '소금(염화나트륨)', 520, 1200, {size: 28, alpha: smooth((t - pl.y11Salt) / 0.4)});
    topNote(stage, '눌러도 두 중심이 겹친 채', fadeA(t, pl.y11Press + 0.6));
    meter(stage, 0, 1);
  });
  const a2 = smooth((t - pl.y12 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const press = smooth((t - pl.y12Same) / 0.6);
    [[300, '수정', 2], [780, '피지티', 24]].forEach(([x, nm, n], i) => {
      const top = 720 + press * 10;
      rect(c, x - 140, top, 280, 330, 10, i ? '#4A3F34' : '#9BA7AE', i ? '#8A7660' : '#D5DEE3', 3);
      rect(c, x - 140, top, 280, 40, 10, i ? '#5A4C3E' : '#B4BEC4');
      arrow(c, [x, 640], [x, top - 8], PAL.warm, 7);
      K.uText(stage, nm, x, 1110, {size: 34, weight: 700, color: i ? PAL.warmHi : PAL.ink, align: 'center', ...K.so});
      const shown = Math.round(n * smooth((t - (i ? pl.y12More : pl.y12Same + 0.2)) / 0.6));
      for (let k = 0; k < shown; k++) {
        const col = k % 6, row = Math.floor(k / 6);
        K.uText(stage, '+', x - 100 + col * 40, top + 90 + row * 44, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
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
  igniter(stage, {x: 40, y: 800, s: 1.12, press: t < pl.m14 ? slowP : cs.press, latch: cs.latch, hammer: cs.hammer, cut: 1,
    hi: t < pl.m14 ? null : t < cs.free ? 'spring' : t < hit + 0.3 ? 'hammer' : 'crystal', charge: t > hit ? Math.exp(-(t - hit) * 0.6) : 0});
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
  const gx0 = 260, gx1 = 800, gy = 860;
  rect(c, 80, gy - 46, gx0 - 80, 92, 22, '#B9B4AA', PAL.metalHi, 2);
  line(c, [[80, gy], [40, gy]], '#B8322A', 14);
  rect(c, gx1, gy - 160, 140, 320, 12, '#4a4844', PAL.metalHi, 2);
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
  // 공기 분자(회색, 무광): 전자 사태가 지나가면 떼어진 분자는 난색 테두리(양이온)
  const [a0, a1] = pl.avalanche, av = clamp((t - a0) / (a1 - a0));
  for (let i = 0; i < 64; i++) {
    const x = lerp(gx0 + 16, gx1 - 16, rnd(i)), y = gy - 130 + rnd(i + 99) * 260;
    const hitAt = (x - gx0) / (gx1 - gx0), ion = av > hitAt && Math.abs(y - gy) < 40 + 110 * hitAt;
    circle(c, x, y, 8, '#6E6E74');
    if (ion) ring(c, x, y, 11, PAL.warmHi, 3);
  }
  // 전자 사태: 세대 g 에 2^g 개, 틈을 가로질러 금속 쪽으로
  if (av > 0.001) for (let gI = 0; gI < 6; gI++) {
    const n = 2 ** gI, xq = clamp(av * 6 - gI);
    if (xq <= 0 || xq >= 1 && gI < 5) continue;
    for (let k = 0; k < n; k++) {
      const x = lerp(gx0 + gI * (gx1 - gx0) / 6, gx0 + (gI + 1) * (gx1 - gx0) / 6, xq), y = gy + (rnd(gI * 31 + k) - 0.5) * 26 * (gI + 1);
      circle(c, x, y, 7, PAL.coolHi);
    }
  }
  withAlpha(c, smooth((t - pl.k18Electron) / 0.3) * (1 - smooth((t - pl.k18Fast) / 0.3)), () => { circle(c, gx0 + 14, gy, 8, PAL.coolHi); });
  // 통로가 열리면(s19 '전류가') 빛나는 불꽃 — 한 번 크게, 그 뒤 잦아듦
  const ch = t >= pl.channel ? 1 - smooth((t - pl.gasLight - 0.4) / 0.5) : 0;
  if (ch > 0.01) for (let k = 0; k < 2; k++) sparkBolt(stage, [gx0, gy + (k ? 10 : -6)], [gx1, gy + (k ? -12 : 6)], ch * (k ? 0.6 : 1), 11 + k + Math.floor((t - pl.channel) * 10), k ? 6 : 12);
  const tt = t - pl.channel;
  const v = t < pl.k16Gap ? 0 : t < pl.channel ? 11 * smooth((t - pl.k16Gap) / 0.5) : 11 * Math.exp(-tt * 4);
  meter(stage, v, smooth((t - pl.k16) / 0.4));
  K.note(stage, '실제보다 느리게 — 실제로는 눈 깜빡할 새보다 짧다', 540, NOTE_Y, {alpha: smooth((t - pl.k18Fast) / 0.4)});
  // 가스에 불(s19 '가스에'): 금속 쪽 아래에서 푸른 불꽃
  const gf = smooth((t - pl.gasLight) / 0.3);
  if (gf > 0.01) lit(stage, cx => {
    for (let i = 0; i < 5; i++) {
      const x = 640 + i * 30, h = (70 + 14 * Math.sin(t * 10 + i)) * gf;
      poly(cx, [[x - 18, 1050], [x, 1050 - h], [x + 18, 1050]], rgba(PAL.flame, 0.5));
      poly(cx, [[x - 8, 1050], [x, 1050 - h * 0.55], [x + 8, 1050]], rgba('#8CC4FF', 0.9));
    }
  });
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
    stageSet(stage, t, cs, {seed: 20 + pl.repeat.indexOf(cur)});
    meter(stage, cs.v, 1);
  });
  const a2 = smooth((t - pl.a21 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const [v0, v1] = pl.vib, amp = smooth((t - pl.a21Volt) / 0.4) * (1 - smooth((t - v1) / 0.4)), vib = Math.sin(t * 34) * 9 * amp;
    rect(c, 440 - vib / 2, 680, 200 + vib, 240, 8, '#9BA7AE', '#D5DEE3', 3);
    rect(c, 425 - vib / 2, 670, 15, 260, 4, PAL.metal); rect(c, 640 + vib / 2, 670, 15, 260, 4, PAL.metal);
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
