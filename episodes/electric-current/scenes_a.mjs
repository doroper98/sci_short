// 88 전류 — 작업자 A 의 장면: hook · origin · push · race · close (PLAN.md 4절).
// 무대 하나: 회로 고리(circuit.mjs). 같은 시계: plan.mjs 의 plan(tl) → 사건 시각. 스위치·앞머리·전구·전자·계기·소리가 그 값을 읽는다.
// 색: 난색 = 힘·에너지·빛, 한색 = 전자와 그 계기, 무채색 = 통념(틀린 그림). 빛나는 것(lit)은 앞머리·힘 화살표·필라멘트·달궈진 원자뿐.
// 장면 함수는 t 만의 함수다(누적 상태·Math.random 없음).
import {PAL, CORE, so, tag, uText, unlitRect, chip, bigNumber, electronDot, tracerRing, atomBall, atomGlow,
  rgba, mix, clamp, lerp, smooth, line, circle, rect, withAlpha, lit, fadeIn, fadeOut, win, POSTER} from './kit.mjs';
import * as C from './circuit.mjs';
import {plan, fronts, coverage, V_HALFHOUR, V_12H, RACE_SHIFT, CHIP, SURGE, surge, surgeHot, T_CCW} from './plan.mjs';

let PP = null, PP_TL = null;
export const planOf = tl => { if (PP_TL !== tl) { PP = plan(tl); PP_TL = tl; } return PP; };
const TAU = Math.PI * 2;
const rnd = i => { const a = Math.sin(i * 127.1 + 311.7) * 43758.5453; return a - Math.floor(a); };
const easeOut = q => { q = clamp(q); return 1 - (1 - q) ** 3; };
const bump = q => (q <= 0 || q >= 1 ? 0 : Math.sin(Math.PI * q));
/** 스위치: 0 → 1 로 0.07초에 닫힘(또는 열림). */
const swTo = (t, t0, from, to, d = 0.07) => lerp(from, to, smooth((t - t0) / d));
const CHIP_IN = [610, 612], CHIP_ROW = [540, 318];

/** 칩 두 개를 겹쳐 넘김(바뀌는 시각 tc 에서 0.3초). */
function chipSwap(stage, t, list, xy = CHIP_ROW, a = 1) {
  let k = 0; while (k + 1 < list.length && t >= list[k + 1][0]) k++;
  const cur = list[k], q = k > 0 ? smooth((t - cur[0]) / 0.3) : 1;
  if (k > 0 && q < 1) chip(stage, list[k - 1][1], xy[0], xy[1], {alpha: a * (1 - q)});
  chip(stage, cur[1], xy[0], xy[1], {alpha: a * q});
}
/** 계기 막대(무광): (x, y) 왼쪽, 폭 w, 값 v 0..1. */
function meterBar(stage, x, y, w, v, col, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  unlitRect(stage, x - 4, y - 12, w + 8, 24, a);
  withAlpha(c, a, () => {
    rect(c, x, y - 8, w, 16, 8, 'rgba(14,14,17,0.85)', rgba(PAL.border, 1), 1.5);
    if (v > 0.002) rect(c, x, y - 8, Math.max(16, w * clamp(v)), 16, 8, col);
  });
}

// ===================================================================================== hook (s01~s02)
const MAG_H = {cx: 430, cy: 880, R: 256};   // PLAN 은 R 240 — 첫 순간 2.0초 23% 를 넘기려고 키움(고리 안쪽 587~1143 안)
function hookState(t, E) {
  // 스위치·전구(실제 빠르기): 닫자마자 켜진다. 앞머리는 그리지 않는다(한 프레임도 안 걸린다).
  let sw = smooth((t - E.close1) / (E.close1End - E.close1)), bulb = easeOut((t - E.on1) / (E.onEnd1 - E.on1)), pool = bulb;
  if (t >= E.off) { sw = swTo(t, E.off, 1, 0); bulb = 0; pool = 1 - smooth((t - E.off) / 0.25); }
  if (t >= E.on2Close) { sw = swTo(t, E.on2Close, 0, 1); bulb = easeOut((t - E.on2) / 0.15); pool = bulb; }
  if (t >= E.toRoad) { sw = swTo(t, E.toRoad, 1, 0); bulb = 0; pool = 1 - smooth((t - E.toRoad) / 0.25); }
  if (t >= E.go) { sw = swTo(t, E.go, 0, 1); bulb = easeOut((t - E.arrive) / 0.15); pool = bulb; }
  // 전자 무리가 흐른 시간(돋보기 안의 실제 빠르기 이동)
  const flow = Math.max(0, Math.min(t, E.off) - E.on1) + Math.max(0, t - E.on2);
  return {sw, bulb, pool, flow};
}
function magHookInside(stage, t, E, st) {
  return (c, b) => {
    const s = b.scale, cx = b.cx, cy = b.cy, R = b.R, Y = v => cy + v * s, X = v => cx + v * s;
    // 확대한 전선(가로 띠) — 무광 관
    rect(c, cx - R, Y(-90), 2 * R, 180 * s, 0, PAL.wireLo);
    rect(c, cx - R, Y(-84), 2 * R, 150 * s, 0, PAL.wire);
    rect(c, cx - R, Y(-80), 2 * R, 26 * s, 0, rgba(PAL.wireHi, 0.8));
    // 전자: 4줄, 실제 빠르기 0.0234 mm/s = 7 px/s 로 오른쪽(떨림은 그대로)
    const d = 7 * st.flow, span = 600, x0 = -290;
    let tr = null;
    for (let row = 0; row < 4; row++) for (let i = 0; i < 15; i++) {
      const id = row * 31 + i, isTr = row === 1 && i === 3, base = x0 + i * 40 + (row % 2) * 20 + (isTr ? 0 : (rnd(id) - 0.5) * 10);   // 추적 전자 = 자의 0(−150)
      const u = ((base + 300 + d) % span + span) % span - 300;   // 감아 넣기
      const jx = 3 * Math.sin(t * (5 + 4 * rnd(id + 0.3)) + rnd(id + 0.7) * TAU), jy = 3 * Math.sin(t * (7 + 3 * rnd(id + 0.5)) + rnd(id + 0.9) * TAU);
      const x = X(u + jx), y = Y(-60 + row * 40 + (isTr ? 0 : (rnd(id + 0.1) - 0.5) * 8) + jy);
      electronDot(c, x, y, 11 * s);
      if (isTr) tr = [x, y];
    }
    // mm 자: 0 = 추적 전자의 처음 자리(가운데 −150), 1 mm = 300 px, 0.1 mm 눈금
    const ry = Y(122);
    line(c, [[X(-150), ry], [X(150), ry]], PAL.line, 3);
    for (let k = 0; k <= 10; k++) line(c, [[X(-150 + k * 30), ry], [X(-150 + k * 30), ry - (k % 5 ? 8 : 16) * s]], PAL.line, k % 5 ? 1.5 : 3);
    // 추적 전자가 간 거리의 자취(한색 가는 선)
    if (d > 0.3) line(c, [[X(-150), ry - 6 * s], [X(-150 + d), ry - 6 * s]], PAL.coolHi, 5, {cap: 'butt'});
    if (tr) tracerRing(c, tr[0], tr[1], 20 * s, 1);
    if (b.k > 0.6) {
      uText(stage, '0', X(-150), Y(152), {size: 28, weight: 700, color: PAL.line, align: 'center'});
      uText(stage, '1 mm', X(158), Y(152), {size: 28, weight: 700, color: PAL.line, align: 'right'});
      const aT = fadeIn(t, E.hour, 0.35);
      if (aT > 0.01) {
        uText(stage, '1초에 0.02 mm', cx, Y(-160), {role: 'display', size: 44, weight: 700, color: PAL.coolHi, align: 'center', alpha: aT, ...so});
        uText(stage, '전자 무리의 흐름 · 한 시간에 약 8 cm', cx, Y(-118), {size: 28, weight: 500, color: PAL.ink, align: 'center', alpha: aT, maxWidth: 360 * s, ...so});
      }
    }
  };
}
/** 통념의 점(무채색, 점선 테두리) — 스위치 왼쪽에서 줄지어 달린다. */
function myDots(stage, t, sc, a) {
  if (a <= 0.01) return;
  const E = sc.ev, c = stage.ctx, run = Math.max(0, t - E.go) * sc.RUN;
  withAlpha(c, a, () => {
    for (let i = 0; i < 6; i++) {
      const s = sc.DOT0 - i * sc.DOTGAP + run;
      const hidden = ss => { const u = ((ss % C.G.L) + C.G.L) % C.G.L; return (u > 1880 && u < 2090) || (u > 697 && u < 813); };
      if (hidden(s)) continue;
      if (run > 0) {   // 짧은 꼬리
        const pts = []; for (let k = 0; k <= 6; k++) { if (hidden(s - k * 6)) break; const p = C.at(s - k * 6); pts.push([p.x, p.y]); }
        if (pts.length > 1) line(c, pts, rgba(PAL.grey, 0.7), 8);
      }
      const p = C.at(s);
      circle(c, p.x, p.y, 12, mix(PAL.grey, '#9A9893', 0.3));
      c.save(); c.setLineDash([4, 4]); c.beginPath(); c.arc(p.x, p.y, 15, 0, TAU); c.strokeStyle = 'rgba(220,218,212,0.8)'; c.lineWidth = 2; c.stroke(); c.restore();
    }
  });
}
function hook(stage, t, p, ctx) {
  const P = planOf(ctx.tl), sc = P.scenes.hook, E = sc.ev, st = hookState(t, E);
  const kRoad = smooth((t - E.toRoad) / 0.6), elec = 1 - kRoad;
  if (kRoad < 1) C.drawWire(stage, {alpha: 1 - kRoad});
  if (kRoad > 0) C.drawWire(stage, {mode: 'road', alpha: kRoad, lane: 0.4 + 0.6 * fadeIn(t, E.hwy, 0.4)});
  C.drawElectrons(stage, {t, alpha: elec, tracer: 1});
  C.drawBattery(stage);
  C.drawSwitch(stage, st.sw);
  myDots(stage, t, sc, fadeIn(t, E.hwy, 0.3));
  C.lightPool(stage, st.pool, {r: 560});   // 첫 순간: 넓이를 맡는 웅덩이(세기는 기본값 그대로, 반지름만 480 → 560)
  C.drawBulb(stage, st.bulb);
  C.drawLabels(stage, {sw: fadeIn(t, E.on2Close, 0.3), bulb: fadeIn(t, E.on2Close, 0.3)});
  // 돋보기: 추적 전자에서 커진다(실제 빠르기의 흐름)
  const kM = smooth((t - E.magOpen) / (E.magFull - E.magOpen)) * (1 - smooth((t - E.magClose) / 0.4));
  if (kM > 0.01) {
    const tr = C.tracerXY(0, C.LOOP, t);
    C.magnifier(stage, {...MAG_H, from: [tr.x, tr.y], k: kM}, magHookInside(stage, t, E, st));
  }
  chip(stage, CHIP.real, CHIP_IN[0], CHIP_IN[1], {alpha: fadeIn(t, 0.4, 0.3) * fadeOut(t, E.toRoad, 0.3)});
  chip(stage, '통념', CHIP_IN[0], CHIP_IN[1], {alpha: fadeIn(t, E.toRoad + 0.3, 0.3), color: PAL.grey});
}

// ===================================================================================== origin (s03~s04)
function origin(stage, t, p, ctx) {
  const P = planOf(ctx.tl), E = P.scenes.origin.ev, c = stage.ctx;
  const kPipe = smooth((t - E.pipe) / (E.pipeEnd - E.pipe)), kGrain = smooth((t - E.t1897) / 0.25);
  const sw = t < E.swOpen ? 1 : swTo(t, E.swOpen, 1, 0), bulb = t < E.swOpen ? 1 : 0, pool = t < E.swOpen ? 1 : 1 - smooth((t - E.swOpen) / 0.25);
  if (kPipe < 1) C.drawWire(stage, {mode: 'road', alpha: 1 - kPipe});
  if (kGrain < 1) C.drawWire(stage, {mode: 'pipe', alpha: kPipe * (1 - kGrain), flow: 60 * (t - E.pipe)});
  if (kGrain > 0) C.drawWire(stage, {alpha: kGrain});
  // 1897 에 닿는 프레임에 흐르는 것이 알갱이(전자)로 — 0.3초 동안 조금 크게 나타났다 제 크기로
  const pop = bump((t - E.t1897) / 0.3);
  C.drawElectrons(stage, {t, alpha: fadeIn(t, E.t1897, 0.12), r: 5.5 * (1 + 0.45 * pop), tracer: fadeIn(t, E.tlOut, 0.4)});
  C.drawBattery(stage); C.drawSwitch(stage, sw); C.lightPool(stage, pool, {r: 560}); C.drawBulb(stage, bulb);   // hook 과 같은 웅덩이
  // 한자 電 流 + 뜻풀이(대본은 한자를 읽지 않는다)
  const kBack = smooth((t - E.back) / 0.6), aH = fadeIn(t, E.hanja, 0.4) * lerp(1, 0.25, kBack) * fadeOut(t, E.tlOut, 0.4);
  if (aH > 0.01) {
    const sz = lerp(190, 120, kBack), y = lerp(830, 720, kBack);
    withAlpha(c, aH, () => {
      uText(stage, '電', 350, y, {role: 'body', size: sz, weight: 700, color: PAL.ink, align: 'center', ...so});
      uText(stage, '流', 590, y, {role: 'body', size: sz, weight: 700, color: PAL.ink, align: 'center', ...so});
      uText(stage, '번개 전', 350, y + sz * 0.72, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', ...so});
      uText(stage, '흐를 류', 590, y + sz * 0.72, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeIn(t, E.hun2, 0.35), ...so});
    });
  }
  // 연표(s04): 1700 · 1800 · 1900, 표식이 1750 → 1897
  const aT = fadeIn(t, E.back + 0.2, 0.4) * fadeOut(t, E.tlOut, 0.4);
  if (aT > 0.01) {
    const X = yr => 250 + (yr - 1700) * 2.3, ay = 1085;
    withAlpha(c, aT, () => {
      unlitRect(stage, 200, 990, 560, 140, 1);
      rect(c, X(1700), 1052, X(1800) - X(1700), 14, 7, rgba(PAL.grey, 0.9));
      uText(stage, '전기 = 흐르는 것', (X(1700) + X(1800)) / 2, 1030, {size: 28, weight: 700, color: PAL.muted, align: 'center', ...so});
      line(c, [[X(1690), ay], [X(1910), ay]], PAL.line, 3);
      for (const yr of [1700, 1800, 1900]) { line(c, [[X(yr), ay - 10], [X(yr), ay + 10]], PAL.line, 3); uText(stage, String(yr), X(yr), ay + 30, {size: 28, weight: 700, color: PAL.line, align: 'center'}); }
      const q = smooth((t - E.tl0) / Math.max(0.3, E.t1897 - E.tl0)), yr = lerp(1750, 1897, q), mx = X(yr);
      c.beginPath(); c.moveTo(mx, ay - 6); c.lineTo(mx - 11, ay - 26); c.lineTo(mx + 11, ay - 26); c.closePath(); c.fillStyle = PAL.coolHi; c.fill();
      const aL = fadeIn(t, E.t1897, 0.3);
      if (aL > 0.01) uText(stage, '1897 · 전자 발견', Math.min(mx, 650), 990, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: aL, ...so});
    });
  }
}

// ===================================================================================== push (s09~s13)
const MAG_F = {cx: 440, cy: 872, R: 235};
const FIL_V = 120, FIL_SPAN = 576, FIL_TOP = -62, FIL_BOT = 62, FIL_XS = 96;
/** 필라멘트 확대 안: 원자 두 줄(어긋남), 그 사이를 지그재그로 밀려가며 원자에 부딪히는 전자. */
function filElectrons(t, t0) {
  const out = [];
  for (let e = 0; e < 7; e++) {
    const x = -288 + ((e * 83 + 17 + FIL_V * Math.max(0, t - t0)) % FIL_SPAN);   // 왼쪽 → 오른쪽(감아 넣기)
    const ph = ((x + 288) % FIL_XS) / FIL_XS, tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;   // 위 원자(0) ↔ 아래 원자(1)
    out.push({x, y: lerp(FIL_TOP + 31, FIL_BOT - 31, tri), e});   // 위 원자(x ≡ 0) ↔ 아래 원자(x ≡ 48)에 차례로 부딪힘
  }
  return out;
}
/** 원자 (ax, row) 가 마지막으로 맞은 뒤 지난 시간(초). */
function sinceHit(t, t0, ax, row) {
  let best = 9;
  for (let e = 0; e < 7; e++) {
    const pos = (e * 83 + 17 + FIL_V * Math.max(0, t - t0)) % FIL_SPAN, target = ax + 288;
    const dt = (((pos - target) % FIL_SPAN) + FIL_SPAN) % FIL_SPAN / FIL_V;
    if (t - t0 >= dt) best = Math.min(best, dt);
  }
  return best;
}
function filInside(stage, t, E, heat) {
  return (c, b) => {
    const s = b.scale, X = v => b.cx + v * s, Y = v => b.cy + v * s;
    rect(c, b.cx - b.R, Y(-110), 2 * b.R, 220 * s, 0, rgba(PAL.wireLo, 0.55));
    const atoms = [];
    for (let row = 0; row < 2; row++) for (let k = -3; k <= 3; k++) {
      const ax = k * FIL_XS + (row ? 48 : 0), ay = row ? FIL_BOT : FIL_TOP;
      const dt = sinceHit(t, E.s12, ax, row), sh = dt < 0.3 ? 4 * Math.exp(-dt / 0.1) * Math.sin(dt * 70) : 0;
      atoms.push({x: X(ax + sh), y: Y(ay), h: clamp(heat + (dt < 0.3 ? 0.25 * (1 - dt / 0.3) : 0))});
    }
    for (const a of atoms) atomBall(c, a.x, a.y, 24 * s, a.h);
    lit(stage, cc => { cc.save(); b.clip(cc); for (const a of atoms) atomGlow(cc, a.x, a.y, 24 * s, a.h * 0.9);
      const ry = smooth((t - E.light) / 0.4);   // 빛을 낼 때: 통로에서 밖으로 짧은 빛살
      if (ry > 0.01) { cc.globalAlpha *= ry; for (const a of atoms) { const up = a.y < b.cy ? -1 : 1; line(cc, [[a.x, a.y + up * 30 * s], [a.x, a.y + up * 52 * s]], PAL.warm, 4); line(cc, [[a.x, a.y + up * 30 * s], [a.x, a.y + up * 52 * s]], CORE(PAL.warm), 1.5); } }
      cc.restore(); });
    const ring = fadeIn(t, E.fromStart, 0.35);
    for (const q of filElectrons(t, E.s12)) {
      electronDot(c, X(q.x), Y(q.y), 9 * s);
      if (ring > 0.01) withAlpha(c, ring, () => { c.beginPath(); c.arc(X(q.x), Y(q.y), 15 * s, 0, TAU); c.strokeStyle = PAL.coolHi; c.lineWidth = 2.5; c.stroke(); });
    }
    if (b.k > 0.6) {
      uText(stage, '필라멘트 속 · 확대', b.cx, Y(-170), {size: 28, weight: 500, color: PAL.muted, align: 'center', ...so});
      if (ring > 0.01) uText(stage, '처음부터 여기 있던 전자', b.cx, Y(160), {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: ring, maxWidth: 330 * s, ...so});
    }
  };
}
function push(stage, t, p, ctx) {
  const P = planOf(ctx.tl), sc = P.scenes.push, E = sc.ev, c = stage.ctx;
  let sw = 1, bulb = 1, pool = 1;
  if (t >= E.open) { sw = swTo(t, E.open, 1, 0); bulb = 0; pool = 1 - smooth((t - E.open) / 0.25); }
  if (t >= E.close) { sw = swTo(t, E.close, 0, 1); bulb = easeOut((t - E.bulbOn) / 0.5); pool = bulb; }
  if (t >= E.open2) { sw = swTo(t, E.open2, 1, 0); bulb = 0; pool = 1 - smooth((t - E.open2) / 0.25); }   // 한 번 열었다
  if (t >= E.close2) { sw = swTo(t, E.close2, 0, 1); bulb = easeOut((t - E.bulbOn2) / 0.5); pool = bulb; }   // 다시 닫는다
  const closed = (t >= E.close && t < E.open2) || t >= E.close2, tc = t >= E.close2 ? E.close2 : E.close;
  const F = closed ? fronts(t, tc) : null;
  const pulse = 0.78 + 0.22 * Math.sin(TAU * 0.8 * (t - E.ccwArrive2));
  // 전자: 앞머리가 닿는 곳마다 밀림(두 번) + 빨리 감기로 기어감
  const crawl = V_HALFHOUR * Math.max(0, Math.min(t, E.stop) - E.push);
  const shift = s0 => surge(s0, t - E.close) + surge(s0, t - E.close2) + crawl;
  const hot = s0 => Math.max(surgeHot(s0, t - E.close), surgeHot(s0, t - E.close2));
  C.drawWire(stage);
  C.drawElectrons(stage, {t, shift, hot});
  C.drawAdvance(stage, 14 + 2 * SURGE, 14 + 2 * SURGE + crawl, fadeIn(t, E.push, 0.3) * fadeOut(t, sc.t1 - 0.3, 0.3));
  if (F) {
    const whole = t >= tc + T_CCW + 0.3, second = tc === E.close2;
    C.drawFront(stage, whole ? {arrows: second ? pulse * (t >= E.s12 ? 0.7 : 1) : 1} : {cw: F.cw, ccw: F.ccw, arrows: 1,
      heads: [1 - smooth((t - (tc + 1.5)) / 0.2), 1 - smooth((t - (tc + T_CCW)) / 0.2)]});
  } else if (t >= E.open2 && t < E.close2) C.drawFront(stage, {arrows: 1 - smooth((t - E.open2) / 0.15)});   // 힘이 사라짐
  C.drawBattery(stage); C.drawSwitch(stage, sw); C.lightPool(stage, pool);
  C.drawBulb(stage, bulb, {rays: bulb * Math.min(1, fadeOut(t, E.s12, 0.4) + fadeIn(t, E.light, 0.4))});   // s12: 빛살을 거뒀다가 '빛을' 에 다시(열 → 빛의 단계)
  // 읽을거리 줄
  chipSwap(stage, t, [[sc.t0, CHIP.real], [E.s10, CHIP.slowX], [E.push, CHIP.ff30], [E.s12, CHIP.real]]);
  bigNumber(stage, '전자의 흐름 · 한 시간에 약 8 cm', 540, 408, {size: 46, color: PAL.coolHi, alpha: fadeIn(t, sc.t0 + 0.1, 0.4) * fadeOut(t, E.s10 - 0.3, 0.3)});
  const aClock = win(t, E.s10, E.push - 0.25, 0.3);
  if (aClock > 0.01) {
    const ns = closed ? Math.min(15, Math.floor((t - tc) * 10 + 1e-6)) : 0;   // 열려 있으면 0
    bigNumber(stage, `0.000 000 0${String(ns).padStart(2, '0')}초`, 540, 408, {size: 54, color: PAL.warmHi, alpha: aClock});
    uText(stage, '스위치를 닫은 뒤', 540, 462, {size: 28, weight: 500, color: PAL.muted, align: 'center', alpha: aClock, ...so});
  }
  // 안쪽 계기: 밀리기 시작한 전자
  const aG = win(t, E.close - 0.2, E.s12 - 0.1, 0.3);
  if (aG > 0.01) {
    const v = F ? coverage(F.cw, F.ccw) : 0;
    const txt = t < E.push ? `밀리기 시작한 전자 ${Math.round(v * 100)}%` : '밀리는 전자 100% · 회로 전체';
    uText(stage, txt, 230, 1000, {size: 30, weight: 700, color: PAL.coolHi, alpha: aG, ...so});
    meterBar(stage, 230, 1045, 500, v, PAL.cool, aG);
  }
  // 이름표 "전자를 미는 힘"(화살표 하나에)
  const ap = C.at(275), ax = ap.x + ap.nx * (C.ARROW_OFF - 14), ay = ap.y + ap.ny * (C.ARROW_OFF - 14);   // 화살표 바로 아래(전선 쪽)
  tag(stage, '전자를 미는 힘', ax, ay, 560, 660, {alpha: win(t, Math.max(E.force, E.close + 0.6), E.open2 - 0.15, 0.3), color: PAL.warmHi, align: 'center'});
  // s12~s13: 필라멘트 확대
  const kM = smooth((t - E.magOpen) / 0.5) * (1 - smooth((t - E.magClose) / 0.4));
  if (kM > 0.01) {
    const heat = 0.6 * smooth((t - E.magOpen - 0.3) / Math.max(0.5, E.heat - E.magOpen - 0.3)) + 0.4 * smooth((t - E.heat) / Math.max(0.3, E.light - E.heat));
    C.magnifier(stage, {...MAG_F, from: [C.FIL.x, C.FIL.y], k: kM}, filInside(stage, t, E, heat));
    // 온도 막대(무광 난색, heat 와 같은 값) — 돋보기 오른쪽
    const aB = kM, bx = 712, y0 = 760, y1 = 1000;
    unlitRect(stage, bx - 40, y0 - 50, 80, y1 - y0 + 60, aB);
    withAlpha(c, aB, () => {
      uText(stage, '온도', bx, y0 - 26, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', ...so});
      rect(c, bx - 10, y0, 20, y1 - y0, 10, 'rgba(14,14,17,0.85)', rgba(PAL.border, 1), 1.5);
      const hh = (y1 - y0) * clamp(heat);
      if (hh > 2) rect(c, bx - 10, y1 - hh, 20, hh, 10, mix(PAL.warmHi, PAL.warm, 0.4));
    });
  }
  // s13: 스위치 옆에 있던 전자 무리 — 아직 여기
  const aS = win(t, E.fromSwitch, sc.t1 - 0.3, 0.3);
  if (aS > 0.01) {
    const tr = C.tracerXY(shift, C.LOOP, t), pu = bump((t - E.fromSwitch) / 0.7);
    tracerRing(c, tr.x, tr.y, 13 + 12 * pu, 1);
    withAlpha(c, aS, () => {
      line(c, [[tr.x, tr.y - 18], [tr.x, 494]], rgba(PAL.coolHi, 0.8), 2);
      uText(stage, '스위치 옆에 있던 전자 무리 · 아직 여기', 540, 470, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', ...so});
    });
  }
}

// ===================================================================================== race (s14~s15)
const TRK = {x0: 340, x1: 720, y1: 770, y2: 900};
function race(stage, t, p, ctx) {
  const P = planOf(ctx.tl), sc = P.scenes.race, E = sc.ev, c = stage.ctx, prev = P.scenes.push.ev;
  const sw = t < E.close ? swTo(t, sc.t0 + 0.1, 1, 0) : swTo(t, E.close, 0, 1);
  const bulb = t < E.close ? 1 - smooth((t - sc.t0 - 0.1) / 0.07) : easeOut((t - E.bulbOn) / 0.5);
  const pool = t < E.close ? 1 - smooth((t - sc.t0 - 0.1) / 0.25) : bulb;
  const F = t >= E.close ? fronts(t, E.close) : null;
  const oldShift = V_HALFHOUR * Math.max(0, prev.stop - prev.push) + 2 * SURGE, kx = smooth((t - sc.t0) / 0.4);
  // 앞 장면(push)의 무리 자리(약 51 px)에서 출발점(0)으로 0.4초에 되감고, s15 에 1초에 12시간으로 간다
  const shift = t < E.go ? oldShift * (1 - kx) : Math.min(RACE_SHIFT, V_12H * (t - E.go));
  // 앞 장면(push)의 무리 자리에서 출발점으로: 0.4초 겹쳐 넘김
  C.drawWire(stage);
  C.drawElectrons(stage, {t, shift});
  if (t < sc.t0 + 0.5) C.drawFront(stage, {arrows: 0.7 * (1 - smooth((t - sc.t0) / 0.3))});
  if (F) {
    const whole = t >= E.ccwArrive + 0.3;
    C.drawFront(stage, whole ? {arrows: 0.8 + 0.2 * Math.sin(TAU * 0.8 * t)} : {cw: F.cw, ccw: F.ccw, arrows: 1, swell: 0.65, heads: [1 - smooth((t - E.bulbOn) / 0.2), 1 - smooth((t - E.ccwArrive) / 0.2)]});   // 재는 장면: 너울은 낮게(바깥의 자와 떨어지게)
  }
  C.drawBattery(stage); C.drawSwitch(stage, sw); C.lightPool(stage, pool); C.drawBulb(stage, bulb);
  C.drawRuler3m(stage, fadeIn(t, sc.t0 + 0.2, 0.4));
  // 도착 자리의 잔상(난색 가는 고리, 무광)
  const aR = fadeIn(t, E.bulbOn, 0.2);
  if (aR > 0.01) withAlpha(c, aR * 0.75, () => { c.beginPath(); c.arc(C.G.bulb.x, C.G.bulb.y, C.G.bulb.R + 14, 0, TAU); c.strokeStyle = PAL.warmHi; c.lineWidth = 2.5; c.stroke(); });
  chipSwap(stage, t, [[sc.t0, CHIP.slow], [E.s15, CHIP.ff12]]);
  // 안쪽 계기: 두 줄 경주
  const aG = fadeIn(t, sc.t0 + 0.3, 0.4);
  unlitRect(stage, 200, 700, 560, 320, aG);
  withAlpha(c, aG, () => {
    const row = (y, name, col, q, mk) => {
      uText(stage, name, TRK.x0 - 20, y, {size: 30, weight: 700, color: col, align: 'right', ...so});
      line(c, [[TRK.x0, y], [TRK.x1, y]], rgba(PAL.line, 0.6), 3);
      for (let m = 0; m <= 3; m++) line(c, [[TRK.x0 + m * (TRK.x1 - TRK.x0) / 3, y - 8], [TRK.x0 + m * (TRK.x1 - TRK.x0) / 3, y + 8]], rgba(PAL.line, 0.6), 2);
      const x = lerp(TRK.x0, TRK.x1, clamp(q));
      if (q > 0.002) line(c, [[TRK.x0, y], [x, y]], col, 6);
      mk(x, y);
    };
    row(TRK.y1, '미는 힘', PAL.warmHi, F ? F.cw / 755 : 0, (x, y) => { c.beginPath(); c.moveTo(x + 14, y); c.lineTo(x - 6, y - 12); c.lineTo(x - 6, y + 12); c.closePath(); c.fillStyle = PAL.warmHi; c.fill(); });
    row(TRK.y2, '전자 무리', PAL.coolHi, (14 + shift) / 755, (x, y) => { electronDot(c, x, y, 9); tracerRing(c, x, y, 15, 1); });
    uText(stage, '0', TRK.x0, TRK.y1 - 36, {size: 28, weight: 700, color: PAL.line, align: 'center'});
    uText(stage, '3 m', TRK.x1, TRK.y1 - 36, {size: 28, weight: 700, color: PAL.line, align: 'center'});
    uText(stage, '약 1억분의 1.5초', (TRK.x0 + TRK.x1) / 2, TRK.y1 + 44, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeIn(t, E.bulbOn, 0.2), ...so});
    const hrs = shift * 12 / V_12H, arr = fadeIn(t, E.arrive + 0.08, 0.25), clk = 1 - smooth((t - E.arrive) / 0.08);
    if (t >= E.go && clk > 0) {
      const h6 = Math.floor(hrs / 6 + 1e-6) * 6;
      uText(stage, h6 >= 6 ? `${h6}시간` : '0시간', (TRK.x0 + TRK.x1) / 2, TRK.y2 + 44, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: clk, ...so});
    }
    if (arr > 0.01) uText(stage, '3 m 까지 약 36시간 = 하루 반', (TRK.x0 + TRK.x1) / 2 - 60, TRK.y2 + 44, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: arr, ...so});
  });
}

// ===================================================================================== close (s23)
function close(stage, t, p, ctx) {
  const P = planOf(ctx.tl), sc = P.scenes.close, E = sc.ev;
  const sw = t < E.close ? 0 : swTo(t, E.close, 0, 1), bulb = t < E.close ? 0 : easeOut((t - E.bulbOn) / 0.5);
  const F = t >= E.close ? fronts(t, E.close) : null;
  const crawl = V_HALFHOUR * Math.max(0, t - E.push);
  const shift = s0 => surge(s0, t - E.close) + crawl, hot = s0 => surgeHot(s0, t - E.close);
  C.drawWire(stage);
  C.drawElectrons(stage, {t, shift, hot});
  C.drawAdvance(stage, 14 + SURGE, 14 + SURGE + crawl, fadeIn(t, E.push, 0.3));
  if (F) {
    const whole = t >= E.ccwArrive + 0.3;
    C.drawFront(stage, whole ? {arrows: 0.8 + 0.2 * Math.sin(TAU * 0.8 * t)} : {cw: F.cw, ccw: F.ccw, arrows: 1, heads: [1 - smooth((t - E.bulbOn) / 0.2), 1 - smooth((t - E.ccwArrive) / 0.2)]});
  }
  C.drawBattery(stage); C.drawSwitch(stage, sw); C.lightPool(stage, bulb); C.drawBulb(stage, bulb);
  chipSwap(stage, t, [[sc.t0, CHIP.slowX], [E.push, CHIP.ff30]], [520, 642],   // 칩 글이 길어져 고리 안쪽 가운데로(오른쪽 위 모서리 전선과 겹침)
    fadeIn(t, sc.t0 + 0.1, 0.3));
}

export const scenesA = {hook, origin, push, race, close};

// ===================================================================================== 머리글
export function titlesA(tl) {
  const P = planOf(tl), S = id => tl.sentence(id), h = P.scenes.hook.ev, o = P.scenes.origin.ev;
  return {
    hook: [[0, '지름 2 mm 구리선 · 전류 1 A 로 계산', POSTER.head], [S('s02').start, '흔한 생각', '전자가 달려가서 불을 켠다?']],
    origin: [[S('s03').start - 0.4, '18세기의 생각', '전기는 물처럼 흐른다고 여겼다'], [o.hanja, '18세기의 생각', '전류 = 전기의 흐름'], [o.back, '알갱이의 발견', '전자는 1897년에야 발견됐다']],
    push: [[S('s09').start - 0.4, '그렇다면', '흐름은 느린데 불은 왜 바로?'], [S('s10').start, '스위치를 닫으면', '미는 힘이 빛에 가깝게 퍼진다'],
      [S('s11').start, '스위치를 닫으면', '회로 전체가 함께 밀린다'], [S('s12').start, '필라멘트 속', '부딪혀서 달군다'], [S('s13').start, '필라멘트 속', '불을 켜는 것은 필라멘트 안의 전자']],
    race: [[S('s14').start - 0.4, '같은 3 m 경주', '미는 힘은 1억분의 1초 남짓'], [S('s15').start, '같은 3 m 경주', '미는 힘 1억분의 1초 · 전자 무리 하루 반']],
  };
}
