// 99 압전 점화기 — 장면. 시각은 모두 문장 시각(ctx.tl)에서 온다(같은 시계).
// 영상미 문법(2026-11-10): 움직이는 것은 사슬의 고리 — 버튼이 눌리고 용수철이 줄고, 걸쇠가 풀려 망치가 결정을 치면
// 결정 속 두 전하 중심이 어긋나고(계기의 전압이 같은 프레임에 치솟음), 틈의 공기가 무너져 불꽃이 튄다.
// 빛나는 것(lit)은 전기 불꽃(전류가 데운 공기의 빛)과 가스 불꽃(연소)뿐. 몸통·결정·망치·이온은 무광 덩어리.
// 색: 난색 = 양전하·가스 불꽃·지금 보는 것, 한색 = 음전하·전자·전기 불꽃.
// 모형 메모: 점화기 구조는 대표 구조 하나(축 방향 누름 버튼). 크기·틈 거리는 그림용. 전압 계기의 '만 V 넘음'은
// brief.md 출처 4(한 부품 자료 13~16 kV)에 기댄 어림이며 값을 숫자로 찍지 않는다. 이온 격자는 수정 같은 결정의 그림이다.
// 2026-12-13 미리 보기 판(스레드 세션): 음성 없이 어림 타임라인으로 스틸만 그렸다. 제작 때 실제 타임라인으로 시각을 다시 본다.
import * as K from './kit.mjs';
import {clamp, lerp, smooth, easeInOut, easeOut, line, circle, rect, withAlpha, lit, rgba, ring, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];

const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const S = (ctx, id, off = 0) => ctx.tl.at(id, off);
const rnd = i => { const a = Math.sin(i * 127.1 + 31.7) * 43758.5453; return a - Math.floor(a); };
const fadeA = (t, t0) => smooth((t - t0) / 0.4);
const NOTE_Y = 470;
function topNote(stage, s, a = 1) { if (a > 0.01) K.note(stage, s, 540, NOTE_Y, {alpha: a}); }

// ---------------------------------------------------------------------------------------------------
// 전압 계기(오른쪽 세로 막대, 0 ~ 15 kV, 눈금만 — 값은 찍지 않고 '만 V' 줄만 표시)
// ---------------------------------------------------------------------------------------------------
const MET = {x: 990, y0: 1150, y1: 600, w: 34};
function meter(stage, v, a = 1, label = '전압') {          // v = kV
  if (a <= 0.01) return;
  const c = stage.ctx, vy = kv => lerp(MET.y0, MET.y1, clamp(kv / 15));
  withAlpha(c, a, () => {
    rect(c, MET.x - MET.w / 2, MET.y1, MET.w, MET.y0 - MET.y1, 8, rgba('#0E0E10', 0.9), PAL.border, 2);
    const top = vy(v);
    if (v > 0.05) rect(c, MET.x - MET.w / 2 + 5, top, MET.w - 10, Math.max(0, MET.y0 - top - 5), 4, v > 9.5 ? PAL.coolHi : PAL.cool);
    for (let k = 0; k <= 15; k += 5) { const y = vy(k); line(c, [[MET.x - MET.w / 2 - 12, y], [MET.x - MET.w / 2, y]], PAL.grey, 2); }
    const y10 = vy(10);
    line(c, [[MET.x - MET.w / 2 - 22, y10], [MET.x + MET.w / 2 + 4, y10]], PAL.warm, 3, {cap: 'butt'});
    K.uText(stage, '만 V', MET.x - MET.w / 2 - 28, y10 + 9, {size: 24, weight: 700, color: PAL.warmHi, align: 'right', ...K.so});
    K.uText(stage, '0', MET.x - MET.w / 2 - 20, MET.y0 + 8, {size: 22, color: PAL.muted, align: 'right'});
    K.uText(stage, label, MET.x - 10, MET.y0 + 44, {size: 24, weight: 700, color: PAL.muted, align: 'center'});
  });
}

// ---------------------------------------------------------------------------------------------------
// 점화기(축 방향 누름 버튼): 왼쪽 버튼 → 용수철 → 걸쇠 → 망치 → 결정 → 오른쪽 금속 원통, 전선 한 가닥
// o: {x, y, s, press 0..1, latch 0..1, hammer 0..1(0 = 걸쇠에 걸림, 1 = 결정에 닿음), cut 0..1(속 보이기), hi(강조 부품)}
// ---------------------------------------------------------------------------------------------------
function igniter(stage, o) {
  const c = stage.ctx, s = o.s ?? 1, x = o.x ?? 60, y = o.y ?? 760, cut = o.cut ?? 0, press = o.press ?? 0, hm = o.hammer ?? 0;
  const L = 560 * s, Hh = 128 * s, bx = x + 70 * s;
  const cylX = bx + L, cylW = 110 * s, cylH = 64 * s;
  const push = press * 46 * s;
  c.save();
  rect(c, x + push, y - 40 * s, 80 * s, 80 * s, 10 * s, '#232327', PAL.border, 2);
  rect(c, x + push + 6 * s, y - 32 * s, 12 * s, 64 * s, 4 * s, '#34343a');
  rect(c, bx, y - Hh / 2, L, Hh, 16 * s, PAL.body, PAL.border, 2);
  for (let i = 0; i < 6; i++) line(c, [[bx + 40 * s + i * 18 * s, y - Hh / 2 + 10 * s], [bx + 40 * s + i * 18 * s, y + Hh / 2 - 10 * s]], rgba('#000000', 0.35 * (1 - cut)), 3);
  rect(c, cylX - 6 * s, y - cylH / 2, cylW, cylH, 8 * s, PAL.metal, PAL.metalHi, 2);
  for (let i = 1; i < 5; i++) line(c, [[cylX - 6 * s + i * cylW / 5, y - cylH / 2 + 4], [cylX - 6 * s + i * cylW / 5, y + cylH / 2 - 4]], rgba('#5a5854', 0.8), 2);
  const crX = bx + L - 150 * s;
  if (cut > 0.01) withAlpha(c, cut, () => {
    const ix0 = bx + 18 * s, iy = y;
    rect(c, bx + 10 * s, y - Hh / 2 + 10 * s, L - 20 * s, Hh - 20 * s, 10 * s, '#121215', rgba(PAL.border, 0.9), 1.5);
    const rodX = ix0 + push, springL = (150 - press * 70) * s;
    rect(c, rodX, iy - 22 * s, 30 * s, 44 * s, 5 * s, '#3b3b42');
    const sp0 = rodX + 30 * s, sp1 = sp0 + springL, n = 9, pts = [];
    for (let i = 0; i <= n * 2; i++) pts.push([lerp(sp0, sp1, i / (n * 2)), iy + (i === 0 || i === n * 2 ? 0 : (i % 2 ? -1 : 1) * 30 * s)]);
    line(c, pts, o.hi === 'spring' ? PAL.warmHi : PAL.metalHi, 4 * s);
    const hamX0 = sp1 + 4 * s, hamX = lerp(hamX0, crX - 60 * s, easeOut(hm));
    rect(c, hamX, iy - 34 * s, 56 * s, 68 * s, 8 * s, o.hi === 'hammer' ? '#6b5a48' : '#55534f', PAL.metalHi, 2);
    const ld = (o.latch ?? 0) * 22 * s, lx = bx + 268 * s;
    poly(c, [[lx, iy + 46 * s + ld], [lx + 26 * s, iy + 46 * s + ld], [lx + 13 * s, iy + 20 * s + ld]], o.hi === 'latch' ? PAL.warm : '#77746e');
    const hiC = o.hi === 'crystal';
    for (let k = 0; k < 2; k++) rect(c, crX + k * 50 * s, iy - 40 * s, 44 * s, 80 * s, 4 * s, hiC ? '#EAD9B4' : PAL.crystal, hiC ? PAL.warm : '#8a8170', hiC ? 4 : 2);
    rect(c, crX + 96 * s, iy - 26 * s, 30 * s, 52 * s, 4 * s, PAL.metal);
    if (o.charge > 0.01) withAlpha(c, o.charge, () => {
      for (let k = 0; k < 3; k++) {
        K.uText(stage, '+', crX - 12 * s, iy - 18 * s + k * 22 * s, {size: 26 * s, weight: 700, color: PAL.warmHi, align: 'center'});
        K.uText(stage, '−', crX + 136 * s, iy - 18 * s + k * 22 * s, {size: 26 * s, weight: 700, color: PAL.coolHi, align: 'center'});
      }
    });
    if (o.noBattery > 0.01) withAlpha(c, o.noBattery, () => {
      const bxx = bx + 150 * s, byy = iy + 90 * s;
      rect(c, bxx, byy, 140 * s, 50 * s, 8 * s, null, PAL.grey, 2);
      K.uText(stage, '건전지', bxx + 70 * s, byy + 34 * s, {size: 26 * s, weight: 700, color: PAL.muted, align: 'center'});
      line(c, [[bxx - 8, byy - 8], [bxx + 140 * s + 8, byy + 50 * s + 8]], PAL.warm, 5);
      K.uText(stage, '없음', bxx + 170 * s, byy + 34 * s, {size: 26 * s, weight: 700, color: PAL.warmHi});
    });
  });
  c.restore();
  return {tip: [cylX + cylW - 6 * s, y], crX, bx, L};
}

// 버너 머리와 전극(가스 나오는 곳 옆, 전극 끝과 금속 사이 틈)
function burner(stage, gx, gy, s = 1, gas = 0) {
  const c = stage.ctx;
  rect(c, gx - 120 * s, gy + 20 * s, 240 * s, 46 * s, 10 * s, '#3a3936', PAL.metalHi, 2);
  for (let i = 0; i < 9; i++) circle(c, gx - 96 * s + i * 24 * s, gy + 22 * s, 4 * s, '#141414');
  line(c, [[gx + 150 * s, gy + 160 * s], [gx + 150 * s, gy - 6 * s], [gx + 128 * s, gy - 6 * s]], '#B9B4AA', 7 * s);
  if (gas > 0.01) withAlpha(c, gas * 0.35, () => { for (let i = 0; i < 9; i++) circle(c, gx - 96 * s + i * 24 * s, gy + 6 * s - (i % 3) * 8 * s, 10 * s, rgba('#9fb4c8', 0.25)); });
  return {gap: [[gx + 128 * s, gy - 6 * s], [gx + 108 * s, gy + 18 * s]], wireIn: [gx + 150 * s, gy + 160 * s]};
}
function sparkBolt(stage, a, b, k, seed = 1, w = 5) {
  if (k <= 0.01) return;
  const pts = [a], n = 6;
  for (let i = 1; i < n; i++) { const q = i / n; pts.push([lerp(a[0], b[0], q) + (rnd(seed * 13 + i) - 0.5) * 14, lerp(a[1], b[1], q) + (rnd(seed * 7 + i) - 0.5) * 12]); }
  pts.push(b);
  lit(stage, cx => {
    cx.save(); cx.globalAlpha *= clamp(k);
    circle(cx, a[0], a[1], w * 2.2, rgba(PAL.spark, 0.45)); circle(cx, b[0], b[1], w * 1.6, rgba(PAL.spark, 0.35));
    line(cx, pts, PAL.spark, w); line(cx, pts, '#FFFFFF', w * 0.45); cx.restore();
  });
}
function flame(stage, gx, gy, s, k, t) {
  if (k <= 0.01) return;
  lit(stage, cx => {
    cx.save(); cx.globalAlpha *= clamp(k);
    for (let i = 0; i < 9; i++) {
      const x = gx - 96 * s + i * 24 * s, h = (46 + 18 * Math.sin(t * 9 + i * 1.7)) * s * k;
      poly(cx, [[x - 9 * s, gy + 16 * s], [x, gy + 16 * s - h], [x + 9 * s, gy + 16 * s]], rgba(PAL.flame, 0.85));
      poly(cx, [[x - 4 * s, gy + 16 * s], [x, gy + 16 * s - h * 0.55], [x + 4 * s, gy + 16 * s]], rgba('#FFD39A', 0.9));
    }
    cx.restore();
  });
}
function wire(stage, a, b) {
  const c = stage.ctx; c.beginPath(); c.moveTo(a[0], a[1]);
  c.bezierCurveTo(a[0] + 90, a[1], b[0], b[1] + 160, b[0], b[1]); c.strokeStyle = '#B8322A'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
}

// 딸깍 한 번: t0 부터 누름(dPress초) → 걸쇠 풀림 → 망치(0.08초) → 충격(전압·불꽃)
function clickCycle(t, t0, dPress = 0.5) {
  const press = clamp((t - t0) / dPress), tr = t0 + dPress, hammer = clamp((t - tr) / 0.08), hit = tr + 0.08;
  const after = t - hit, back = clamp((t - hit - 0.5) / 0.4);
  const v = after < 0 ? 0 : 13 * Math.exp(-after * 3.2);
  return {press: press * (1 - back), latch: t >= tr ? 1 - back : 0, hammer: hammer * (1 - back), hit, v, spark: after >= 0 && after < 0.4 ? 1 - after / 0.4 : 0};
}
function stageSet(stage, t, cy, o = {}) {        // 점화기 + 전선 + 버너 + 불꽃 한 벌
  const y = o.y ?? 760, by = o.by ?? 1040;
  const ig = igniter(stage, {x: 40, y, s: 1, press: cy.press, latch: cy.latch, hammer: cy.hammer, cut: o.cut ?? 0, hi: o.hi, noBattery: o.noBattery});
  const bn = burner(stage, 620, by, 1, o.gas ?? 0.5);
  wire(stage, ig.tip, bn.wireIn);
  sparkBolt(stage, bn.gap[0], bn.gap[1], cy.spark, o.seed ?? 3, o.w ?? 7);
  flame(stage, 620, by, 1, o.flame ?? 0, t);
  return ig;
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 딸깍 → 틈에 불꽃 → 가스 불, 계기 치솟음. 포스터 글이 위.
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, p, ctx) {
  const cy = clickCycle(t, -0.45, 0.35);   // 망치가 0초 직전에 친다 — 첫 프레임에 이미 불꽃(결과 먼저)
  stageSet(stage, t, cy, {y: 820, by: 1080, gas: 1, w: 9, flame: smooth((t - cy.hit - 0.05) / 0.25) * (1 - smooth((t - 3.4) / 0.6))});
  meter(stage, cy.v, 1);
  K.posterTitle(stage, smooth((t - 4.0) / 1.0));
}

// origin — 버너·라이터 버튼 → 딸깍 → 불꽃 / 몸통을 열면 건전지 자리 없이 작은 결정
function origin(stage, t, p, ctx) {
  const t2 = S(ctx, 's02'), t3 = S(ctx, 's03');
  K.head(stage, '건전지 없는 점화', '딸깍 하면 불꽃');
  const cy = clickCycle(t, t2 + 2.2, 0.4);
  const cut = prog(t, t3, t3 + 1.0);
  const ig = stageSet(stage, t, cy, {cut, hi: t > t3 + 2 ? 'crystal' : null, noBattery: prog(t, t3 + 0.8, t3 + 1.5), seed: 5,
    flame: smooth((t - cy.hit) / 0.25) * (1 - smooth((t - cy.hit - 1.6) / 0.6))});
  if (t > t3 + 2) K.tagBox(stage, '누르면 전기가 생기는 결정', ig.crX + 40, 640, {alpha: smooth((t - t3 - 2) / 0.4), color: PAL.warm});
  meter(stage, cy.v, 1);
}

// history — 1880 퀴리 형제: 수정을 누르면 면에 전하 / 이름표 piezein · 壓電
function history(stage, t, p, ctx) {
  const t4 = S(ctx, 's04'), t5 = S(ctx, 's05');
  K.headList(stage, t, [[0, '1880년, 퀴리 형제', '결정을 누르면 전기가'], [t5 - 0.2, '이름의 뿌리', '누를 압, 압전']]);
  const c = stage.ctx, a1 = 1 - smooth((t - t5 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const press = clamp(Math.sin(Math.max(0, t - t4 - 0.8) * 2.4) * 0.5 + 0.5) * smooth((t - t4 - 0.6) / 0.5);
    const cx = 540, cyy = 820, hgt = 260 - press * 26, wd = 200;
    poly(c, [[cx - wd / 2, cyy - hgt / 2 + 30], [cx, cyy - hgt / 2 - 10], [cx + wd / 2, cyy - hgt / 2 + 30], [cx + wd / 2, cyy + hgt / 2], [cx - wd / 2, cyy + hgt / 2]], rgba('#d9e6ee', 0.55), '#e8f2f8', 2);
    line(c, [[cx, cyy - hgt / 2 - 10], [cx, cyy + hgt / 2]], rgba('#ffffff', 0.35), 2);
    arrow(c, [cx, 540], [cx, cyy - hgt / 2 - 22], PAL.warm, 8);
    K.uText(stage, '누르는 힘', cx + 30, 580, {size: 28, weight: 700, color: PAL.warmHi, ...K.so});
    withAlpha(c, press, () => {
      for (let k = 0; k < 4; k++) {
        K.uText(stage, '+', cx - wd / 2 - 30, cyy - 50 + k * 40, {size: 36, weight: 700, color: PAL.warmHi, align: 'center'});
        K.uText(stage, '−', cx + wd / 2 + 30, cyy - 50 + k * 40, {size: 36, weight: 700, color: PAL.coolHi, align: 'center'});
      }
    });
    line(c, [[160, 1130], [920, 1130]], PAL.grey, 2);
    [[1880, '압전 발견'], [1881, '이름이 붙음']].forEach(([yr, lb], i) => {
      const x = 360 + i * 360; line(c, [[x, 1118], [x, 1142]], PAL.line, 3);
      K.uText(stage, String(yr), x, 1180, {size: 30, weight: 700, color: i === 0 ? PAL.warmHi : PAL.muted, align: 'center'});
      K.uText(stage, lb, x, 1100, {size: 24, color: PAL.muted, align: 'center'});
    });
    topNote(stage, '수정, 전기석, 로셸염 같은 결정', fadeA(t, t4 + 0.6));
  });
  const a2 = smooth((t - t5 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    K.tagBox(stage, 'piezein (그리스어)', 540, 640, {size: 40});
    K.uText(stage, '= 누르다, 짜다', 540, 724, {size: 34, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    withAlpha(c, smooth((t - t5 - 2.6) / 0.5), () => {
      K.uText(stage, '壓  電', 540, 930, {role: 'display', size: 120, weight: 700, color: PAL.warm, align: 'center', ...K.so});
      K.uText(stage, '누를 압', 430, 1010, {size: 32, weight: 700, color: PAL.muted, align: 'center'});
      K.uText(stage, '전기 전', 650, 1010, {size: 32, weight: 700, color: PAL.muted, align: 'center'});
    });
  });
}

// ---------------------------------------------------------------------------------------------------
// 이온 격자 — 수정 같은 압전 결정의 그림(양이온 난색, 음이온 한색). press 0..1, sym = 대칭 결정(소금)
// 비대칭 결정: 누르면 양이온 묶음이 위로, 음이온 묶음이 아래로 조금 밀려 두 중심이 갈라진다(그림용 과장).
// ---------------------------------------------------------------------------------------------------
function lattice(stage, cx, cy, o = {}) {
  const c = stage.ctx, cols = o.cols ?? 6, rows = o.rows ?? 5, dx = o.dx ?? 96, press = o.press ?? 0, sym = !!o.sym, r = o.r ?? 20;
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
    circle(c, a.x, a.y, a.pos ? r * 0.85 : r * 1.15, a.pos ? '#C8662E' : '#3D6E9E');
    K.uText(stage, a.pos ? '+' : '−', a.x, a.y + r * 0.42, {size: r * 1.1, weight: 700, color: '#F4EEE6', align: 'center'});
  }
  // 대칭 결정은 한 칸 더 둘러 중심이 정확히 가운데에 오도록(그림) — 평균 대신 가운데를 쓴다
  const pc = sym ? [cx, cy] : [px / np, py / np], nc = sym ? [cx, cy] : [nx / nn, ny / nn];
  return {pc, nc, top: cy - H0 / 2 - 40, bot: cy + H0 / 2 + 40, left: cx - W0 / 2, right: cx + W0 / 2};
}
function centers(stage, L, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    ring(c, L.nc[0], L.nc[1], 28, PAL.coolHi, 5); circle(c, L.nc[0], L.nc[1], 6, PAL.coolHi);
    ring(c, L.pc[0], L.pc[1], 18, PAL.warmHi, 5); circle(c, L.pc[0], L.pc[1], 6, PAL.warmHi);
  });
}

// essence — 누르는 힘 → 전하 중심 어긋남 → 전압
function essence(stage, t, p, ctx) {
  const t6 = S(ctx, 's06');
  K.head(stage, '압전 점화기의 원리', '힘 → 전하가 어긋남 → 전압');
  const press = prog(t, t6 + 1.2, t6 + 2.6);
  arrow(stage.ctx, [540, 500], [540, 600 + press * 8], PAL.warm, 6 + 4 * press);
  const L = lattice(stage, 540, 830, {press, cols: 5, rows: 4});
  centers(stage, L, smooth((t - t6 - 0.8) / 0.4));
  withAlpha(stage.ctx, press, () => {
    K.uText(stage, '+    +    +    +', 540, L.top - 4, {size: 40, weight: 700, color: PAL.warmHi, align: 'center'});
    K.uText(stage, '−    −    −    −', 540, L.bot + 34, {size: 40, weight: 700, color: PAL.coolHi, align: 'center'});
  });
  meter(stage, press * 11, 1);
}

// crystal — 이온 격자 누름 → 두 중심이 갈라짐 → 면 전하 → 전압(계기와 같은 프레임)
function crystal(stage, t, p, ctx) {
  const t8 = S(ctx, 's08'), t9 = S(ctx, 's09'), t10 = S(ctx, 's10');
  K.headList(stage, t, [[0, '결정 속', '양이온과 음이온이 줄지어'], [t8 - 0.2, '누르기 전', '두 중심이 한 점에'], [t9 - 0.2, '누르면', '두 중심이 어긋난다'], [t10 - 0.2, '그 결과', '두 면 사이에 전압']]);
  const press = prog(t, t9 + 0.3, t9 + 2.0), c = stage.ctx;
  const plateY = 580 + press * 26;
  rect(c, 210, plateY - 26, 620, 26, 6, '#4a4844', PAL.metalHi, 2);
  arrow(c, [520, 470 + press * 26], [520, plateY - 32], PAL.warm, 7 * smooth((t - t9) / 0.4));
  const L = lattice(stage, 520, 850, {press});
  centers(stage, L, smooth((t - t8) / 0.4));
  topNote(stage, '양의 중심과 음의 중심이 겹치면, 밖에서는 전기가 없다', fadeA(t, t8 + 0.3) * (1 - smooth((t - t9) / 0.4)));
  if (t > t9 + 1.4) withAlpha(c, smooth((t - t9 - 1.4) / 0.5), () => {
    line(c, [[L.pc[0] + 50, L.pc[1]], [L.nc[0] + 50, L.nc[1]]], PAL.line, 3);
    K.uText(stage, '어긋남', L.pc[0] + 64, (L.pc[1] + L.nc[1]) / 2 + 9, {size: 26, weight: 700, color: PAL.line, ...K.so});
    for (let i = 0; i < 7; i++) {
      K.uText(stage, '+', 230 + i * 96, plateY + 34, {size: 34, weight: 700, color: PAL.warmHi, align: 'center'});
      K.uText(stage, '−', 230 + i * 96, L.bot + 50, {size: 34, weight: 700, color: PAL.coolHi, align: 'center'});
    }
  });
  meter(stage, press * 11 * smooth((t - t9 - 1.0) / 0.6), 1);
}

// symmetry — 소금(대칭): 눌러도 중심 그대로, 계기 0 / PZT 대 수정: 같은 힘에 전하 수
function symmetry(stage, t, p, ctx) {
  const t11 = S(ctx, 's11'), t12 = S(ctx, 's12');
  K.headList(stage, t, [[0, '예외', '완전히 대칭인 결정은 안 된다'], [t12 - 0.2, '점화기 속 재료', '피지티 세라믹']]);
  const c = stage.ctx, a1 = 1 - smooth((t - t12 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const press = clamp(Math.sin(Math.max(0, t - t11 - 1.0) * 2.0) * 0.5 + 0.5) * smooth((t - t11 - 0.8) / 0.5);
    const L = lattice(stage, 520, 830, {press, sym: true, cols: 7, rows: 5, dx: 92, dy: 88});
    arrow(c, [520, 480], [520, L.top - 6], PAL.warm, 7);
    centers(stage, L, 1);
    K.tagBox(stage, '소금(염화나트륨)', 520, 1170, {size: 28});
    topNote(stage, '눌러도 두 중심이 겹친 채', fadeA(t, t11 + 1.4));
    meter(stage, 0, 1);
  });
  const a2 = smooth((t - t12 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const press = smooth((t - t12 - 1.4) / 0.6);
    [[290, '수정', 2], [760, '피지티', 24]].forEach(([x, nm, n], i) => {
      rect(c, x - 130, 640, 260, 360, 10, i ? '#3a3227' : rgba('#d9e6ee', 0.25), i ? PAL.warm : '#e8f2f8', 3);
      arrow(c, [x, 520], [x, 630], PAL.warm, 7);
      K.uText(stage, nm, x, 1060, {size: 34, weight: 700, color: i ? PAL.warmHi : PAL.ink, align: 'center', ...K.so});
      for (let k = 0; k < Math.round(n * press); k++) {
        const col = k % 6, row = Math.floor(k / 6);
        K.uText(stage, '+', x - 100 + col * 40, 700 + row * 40, {size: 30, weight: 700, color: PAL.warmHi, align: 'center'});
      }
    });
    topNote(stage, '같은 힘에 나오는 전하(그림은 비율을 줄여 나타냄)', press);
  });
}

// hammer — 버튼 → 용수철 압축 → 걸쇠 풀림 → 망치 → 충격 / 힘-시간 그래프: 천천히 누름 대 망치
const GRAPH = {x0: 130, x1: 850, y0: 1190, y1: 1000};
function hammer(stage, t, p, ctx) {
  const t13 = S(ctx, 's13'), t14 = S(ctx, 's14'), t15 = S(ctx, 's15');
  K.headList(stage, t, [[0, '엄지 힘만으로는', '약하고 느리다'], [t14 - 0.2, '용수철, 걸쇠, 망치', '모았다가 한꺼번에'], [t15 - 0.2, '아주 짧은 순간', '만 볼트가 넘는 전압']]);
  const cyc = clickCycle(t, t14 + 0.8, 2.6);
  igniter(stage, {x: 40, y: 720, s: 1.12, press: cyc.press, latch: cyc.latch, hammer: cyc.hammer, cut: 1,
    hi: t < cyc.hit - 0.3 ? 'spring' : t < cyc.hit + 0.3 ? 'latch' : 'crystal', charge: t > cyc.hit ? Math.exp(-(t - cyc.hit) * 0.5) : 0});
  const c = stage.ctx;
  line(c, [[GRAPH.x0, GRAPH.y0], [GRAPH.x1, GRAPH.y0]], PAL.grey, 2);
  line(c, [[GRAPH.x0, GRAPH.y0], [GRAPH.x0, GRAPH.y1 - 20]], PAL.grey, 2);
  K.uText(stage, '힘', GRAPH.x0 - 16, GRAPH.y1 - 4, {size: 24, weight: 700, color: PAL.muted, align: 'right'});
  K.uText(stage, '시간', GRAPH.x1, GRAPH.y0 + 32, {size: 24, weight: 700, color: PAL.muted, align: 'right'});
  const slowK = smooth((t - t13 - 0.5) / 1.2), hitK = smooth((t - cyc.hit) / 0.15);
  const slow = []; for (let i = 0; i <= 40; i++) { const q = i / 40; slow.push([lerp(GRAPH.x0, GRAPH.x0 + 520 * slowK, q), GRAPH.y0 - 34 * Math.sin(Math.PI * q) * slowK]); }
  if (slowK > 0.01) { line(c, slow, PAL.cool, 4); K.uText(stage, '천천히 누름', GRAPH.x0 + 260, GRAPH.y0 - 48, {size: 24, color: PAL.coolHi, align: 'center'}); }
  if (hitK > 0.01) {
    const xs = GRAPH.x0 + 640;
    line(c, [[xs - 14, GRAPH.y0], [xs, GRAPH.y0 - 175 * hitK], [xs + 14, GRAPH.y0]], PAL.warm, 5);
    K.uText(stage, '망치 충격', xs - 24, GRAPH.y1 + 4, {size: 24, weight: 700, color: PAL.warmHi, align: 'right'});
  }
  meter(stage, t > cyc.hit ? 11 * Math.exp(-(t - cyc.hit) * 0.25) : cyc.press * 0.4, 1);
}

// spark — 전선 → 틈 → 전자 가속 → 공기 분자 이온화(사태) → 빛나는 통로 → 가스 점화
function spark(stage, t, p, ctx) {
  const t16 = S(ctx, 's16'), t17 = S(ctx, 's17'), t18 = S(ctx, 's18'), t19 = S(ctx, 's19');
  K.headList(stage, t, [[0, '전선 끝과 금속 사이', '좁은 틈에 걸리는 전압'], [t17 - 0.2, '공기의 한계', '1 mm 마다 약 3천 V'], [t18 - 0.2, '전자 사태', '전자가 전자를 떼어 낸다'], [t19 - 0.2, '불꽃', '데워진 공기가 빛난다']]);
  const c = stage.ctx, gx0 = 290, gx1 = 770, gy = 800;
  rect(c, 70, gy - 60, gx0 - 70, 120, 18, '#B9B4AA', PAL.metalHi, 2);
  rect(c, gx1, gy - 150, 150, 300, 12, '#4a4844', PAL.metalHi, 2);
  K.uText(stage, '전선 끝', 180, gy + 100, {size: 26, weight: 700, color: PAL.muted, align: 'center'});
  K.uText(stage, '금속', 845, gy + 190, {size: 26, weight: 700, color: PAL.muted, align: 'center'});
  withAlpha(c, smooth((t - t17) / 0.5), () => {
    line(c, [[gx0, gy + 250], [gx1, gy + 250]], PAL.line, 3);
    for (let k = 0; k <= 3; k++) { const x = lerp(gx0, gx1, k / 3); line(c, [[x, gy + 238], [x, gy + 262]], PAL.line, 3); }
    K.uText(stage, '1 mm', lerp(gx0, gx1, 1 / 6), gy + 228, {size: 22, color: PAL.muted, align: 'center'});
    for (let k = 0; k < 3; k++) K.uText(stage, '약 3천 V', lerp(gx0, gx1, (k + 0.5) / 3), gy + 300, {size: 24, weight: 700, color: PAL.warmHi, align: 'center'});
  });
  for (let i = 0; i < 70; i++) circle(c, lerp(gx0 + 10, gx1 - 10, rnd(i)), gy - 140 + rnd(i + 99) * 280, 5, rgba('#8a8a90', 0.55));
  const av = prog(t, t18 + 0.6, t18 + 4.5);
  if (av > 0.001) for (let gI = 0; gI < 6; gI++) {
    const n = 2 ** gI, xq = clamp(av * 6 - gI);
    if (xq <= 0) continue;
    for (let k = 0; k < n; k++) {
      const x = lerp(gx0 + gI * (gx1 - gx0) / 6, gx0 + (gI + 1) * (gx1 - gx0) / 6, xq), y = gy + (rnd(gI * 31 + k) - 0.5) * 30 * (gI + 1);
      circle(c, x, y, 6, PAL.coolHi);
    }
  }
  const ch = smooth((t - t19) / 0.3), fl = (Math.sin((t - t19) * 16) * 0.3 + 0.7) * ch;
  if (ch > 0.01) for (let k = 0; k < 2; k++) sparkBolt(stage, [gx0, gy + (k ? 8 : -6)], [gx1, gy + (k ? -10 : 6)], fl * (k ? 0.6 : 1), 11 + k + Math.floor(t * 12), k ? 4 : 7);
  meter(stage, t < t19 ? 10.5 : 10.5 * Math.exp(-(t - t19) * 2.0), smooth((t - t16) / 0.4));
}

// case — 건전지 없음(누를 때마다 불꽃) / 거꾸로: 전압 → 결정 떨림 → 시계, 초음파
function caseScene(stage, t, p, ctx) {
  const t20 = S(ctx, 's20'), t21 = S(ctx, 's21');
  K.headList(stage, t, [[0, '건전지가 없으니', '누를 때마다 불꽃'], [t21 - 0.2, '거꾸로 쓰면', '전압을 걸면 결정이 떨린다']]);
  const c = stage.ctx, a1 = 1 - smooth((t - t21 + 0.3) / 0.4);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const k = Math.floor(Math.max(0, t - t20) / 1.1), cy = clickCycle(t, t20 + k * 1.1, 0.35);
    stageSet(stage, t, cy, {seed: 20 + k, flame: 0});
    meter(stage, cy.v, 1);
  });
  const a2 = smooth((t - t21 + 0.1) / 0.5);
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const amp = smooth((t - t21 - 0.6) / 0.4), vib = Math.sin(t * 28) * 8 * amp;
    rect(c, 440 - vib / 2, 640, 200 + vib, 240, 8, rgba('#d9e6ee', 0.35), '#e8f2f8', 3);
    K.uText(stage, '전압', 300, 770, {size: 34, weight: 700, color: PAL.coolHi, align: 'center'});
    arrow(c, [350, 760], [430, 760], PAL.cool, 5);
    const pts = []; for (let i = 0; i <= 60; i++) pts.push([680 + i * 5, 760 + Math.sin(i * 0.5 - t * 10) * 34 * amp]);
    line(c, pts, PAL.warmHi, 4);
    [['수정 시계', 300], ['초음파 기계', 780]].forEach(([s, x], i) => K.tagBox(stage, s, x, 1040, {size: 30, alpha: smooth((t - t21 - 2.2 - i * 0.8) / 0.4)}));
  });
}

// close — 결론 두 줄 + 끝 한 줄, 아래에 딸깍 → 불꽃 다시
function close(stage, t, p, ctx) {
  const t22 = S(ctx, 's22'), cy = clickCycle(t, t22 + 0.4, 0.4);
  stageSet(stage, t, cy, {y: 820, by: 1090, seed: 41, flame: smooth((t - cy.hit) / 0.25)});
  K.closing(stage, K.fadeIn(t, t22, 0.5), K.fadeIn(t, t22 + 0.6, 0.5));
}

export const scenes = {hook, origin, history, essence, crystal, symmetry, hammer, spark, case: caseScene, close};
