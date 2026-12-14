// 101 반도체 공정 1 웨이퍼 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 같은 원판(웨이퍼)이 처음과 끝을 잇고, 가운데는 원자 배열(격자)과 초크랄스키 장치 단면 하나가 축이다.
// 순서: 결과(웨이퍼가 거울면으로 닦임) → 이름·재료 → 역사 → 본질(씨앗 배열 그대로 굳음 / 순도 / 경계) → 1단계 순수하게(전기로 → 증류 → 지멘스 막대)
//       → 2단계 결정 키우기(도가니 · 씨앗 · 목 · 어깨 · 몸통) → 3단계 자르고 닦기(철사 톱 · 갈기 · 홈) → 크기 → 맺음.
// 빛나는 것(lit): 전기로 아크, 가열기, 녹은 규소, 뜨거운 지멘스 막대, 굳는 면의 빛, 전자(신호), 부싯돌 불똥. 웨이퍼·잉곳 겉면은 무광.
// 색: 난색 = 열·녹은 규소·불순물·주제어, 한색 = 굳은 결정의 원자·전자, 금속빛 회색 = 웨이퍼·잉곳.
// 모형 메모: 장치·크기 비율은 그림용(장면마다 화면 쪽지). 원자 격자는 2차원 정사각 배열로 그렸다(실제 규소는 다이아몬드 구조).
import * as K from './kit.mjs';
import {plan, FLINT, ELECTRON} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, rgba, mix, ring, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.52}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fa = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 1226, TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------
// 웨이퍼: 금속빛 원판. o.squash = 세로/가로(옆으로 눕힘), o.die = 칩 한 칸 px(0 이면 없음), o.mirror = 0 거친 면 → 1 거울,
// o.gleam = 반사 띠 위치(0..1), o.hi = 강조할 칩 칸 [i, j], o.notch = 아래쪽 홈.
// ---------------------------------------------------------------------------------------------------
function dieCells(r, die, margin = 0.97) {
  const out = [], n = Math.ceil(r / die) + 1, R = r * margin;
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x0 = i * die, y0 = j * die, x1 = x0 + die, y1 = y0 + die;
    if ([[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([x, y]) => x * x + y * y <= R * R)) out.push([x0, y0, i, j]);
  }
  return out;
}
function wafer(stage, cx, cy, r, o = {}) {
  const c = stage.ctx, a = o.alpha ?? 1; if (a <= 0.01 || r <= 1) return;
  const sq = o.squash ?? 1, mirror = o.mirror ?? 1, gl = o.gleam ?? 0.3;
  withAlpha(c, a, () => {
    c.save(); c.translate(cx, cy);
    if (sq < 0.999) {   // 옆모습: 두께 띠
      const th = Math.max(3, r * 0.022);
      c.fillStyle = PAL.siDim; c.beginPath(); c.ellipse(0, th, r, r * sq, 0, 0, TAU); c.fill();
    }
    c.scale(1, sq);
    const g = c.createLinearGradient(-r, -r, r, r);
    const base = mix(o.rough ? mix(PAL.siDim, '#2A2D33', 0.35) : PAL.siDim, PAL.si, mirror);
    g.addColorStop(0, mix(base, PAL.siHi, 0.25 * mirror)); g.addColorStop(clamp(gl - 0.12), base);
    g.addColorStop(clamp(gl), mix(base, '#F4F7FA', 0.75 * mirror)); g.addColorStop(clamp(gl + 0.12), base); g.addColorStop(1, mix(base, '#2A2E34', 0.5));
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = g; c.fill();
    if (mirror < 0.98) {   // 거친 면: 잔 점
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
      c.globalAlpha *= (1 - mirror) * 0.7; c.fillStyle = '#2C2F35';
      for (let i = 0; i < 520; i++) { const x = (rnd(i) * 2 - 1) * r, y = (rnd(i + 999) * 2 - 1) * r; c.fillRect(x, y, 3, 3); }
      c.restore();
    }
    if (o.die) {
      const cells = dieCells(r, o.die);
      c.lineWidth = 1.2; c.strokeStyle = rgba('#20242A', 0.55);
      for (const [x, y] of cells) c.strokeRect(x, y, o.die, o.die);
      if (o.hi) { const [hx, hy] = o.hi, ha = o.hiA ?? 1; withAlpha(c, ha, () => { c.lineWidth = 4; c.strokeStyle = PAL.warm; c.strokeRect(hx * o.die, hy * o.die, o.die, o.die); }); }
    }
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = rgba(PAL.siHi, 0.8); c.lineWidth = 2.5; c.stroke();
    if (o.notch !== false) {   // 홈: 아래쪽 작은 V
      const nw = Math.max(6, r * 0.035);
      c.fillStyle = '#0E0E10'; c.beginPath(); c.moveTo(-nw, r + 2); c.lineTo(0, r - nw * 1.3); c.lineTo(nw, r + 2); c.closePath(); c.fill();
    }
    c.restore();
  });
}
/** 모래 더미(알갱이 점). (x, y) = 바닥 가운데. */
function sandPile(c, x, y, w, h, a = 1, n = 260) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => {
    for (let i = 0; i < n; i++) {
      const u = rnd(i * 3) * 2 - 1, top = h * (1 - u * u), yy = y - rnd(i * 5 + 1) * top;
      c.fillStyle = rnd(i * 7) < 0.3 ? PAL.sandDim : PAL.sand;
      c.beginPath(); c.ellipse(x + u * w / 2, yy, 4 + rnd(i) * 3, 3 + rnd(i + 4) * 2, rnd(i) * 3, 0, TAU); c.fill();
    }
  });
}
/** 원자 격자: 중심 (x, y), cols × rows, 간격 step, 기울기 ang. 결합선 + 원자 점. */
function lattice(c, x, y, cols, rows, step, ang, col, a = 1, r = 5) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => {
    c.save(); c.translate(x, y); c.rotate(ang);
    const x0 = -(cols - 1) * step / 2, y0 = -(rows - 1) * step / 2;
    c.strokeStyle = rgba(col, 0.35); c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i < cols; i++) { c.moveTo(x0 + i * step, y0); c.lineTo(x0 + i * step, y0 + (rows - 1) * step); }
    for (let j = 0; j < rows; j++) { c.moveTo(x0, y0 + j * step); c.lineTo(x0 + (cols - 1) * step, y0 + j * step); }
    c.stroke();
    c.fillStyle = col;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { c.beginPath(); c.arc(x0 + i * step, y0 + j * step, r, 0, TAU); c.fill(); }
    c.restore();
  });
}
/** 사슬 칩(공정 단계 표시): names 를 가로로, k 번째를 밝게. */
function chain(stage, names, k, y, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, gap = 54, ws = names.map(s => stage.measure(s, {size: 26, weight: 700}) + 30), tot = ws.reduce((s, w) => s + w, 0) + gap * (names.length - 1);
  let x = 540 - tot / 2;
  withAlpha(c, a, () => names.forEach((s, i) => {
    const on = i === k, done = i < k, w = ws[i];
    K.tagBox(stage, s, x + w / 2, y, {size: 26, color: on ? PAL.warm : done ? PAL.cool : PAL.border, ink: on ? PAL.ink : done ? PAL.coolHi : PAL.muted});
    if (i < names.length - 1) arrow(c, [x + w + 8, y], [x + w + gap - 8, y], PAL.grey, 3, {head: 12});
    x += w + gap;
  }));
}

// ---------------------------------------------------------------------------------------------------
// 초크랄스키 장치 단면. 녹은 면 y = SURF. o.melt 0 = 덩어리, 1 = 녹음. o.hot = 가열 세기. o.cry = 결정 모양(없으면 그리지 않음):
// {tip: 결정 아래 끝 y, seed: 씨앗 길이, neck: 목 길이, neckW, shoulder: 어깨 높이, R: 몸통 반지름, body: 몸통 길이, spin: 돌림 위상}
// ---------------------------------------------------------------------------------------------------
const CZ = {cx: 540, surf: 1010, x0: 290, x1: 790, bot: 1150, top: 440};
function puller(stage, t, o) {
  const c = stage.ctx, a = o.alpha ?? 1; if (a <= 0.01) return;
  const {cx, surf, x0, x1, bot} = CZ, hot = o.hot ?? 0, melt = o.melt ?? 1;
  withAlpha(c, a, () => {
    // 흑연 받침 + 석영 도가니
    rect(c, x0 - 34, surf - 70, x1 - x0 + 68, bot - surf + 104, 22, rgba('#26262B', 0.95), rgba('#3A3B40', 1), 2);
    rect(c, x0, surf - 60, x1 - x0, bot - surf + 60, 18, rgba('#101013', 1), rgba(PAL.quartz, 0.85), 4);
    // 가열기(양옆)
    lit(stage, cc => {
      for (const hx of [x0 - 78, x1 + 54]) {
        const g = cc.createLinearGradient(hx, 0, hx + 24, 0); g.addColorStop(0, rgba(PAL.melt, 0.25 + 0.6 * hot)); g.addColorStop(1, rgba(PAL.meltHi, 0.2 + 0.7 * hot));
        cc.fillStyle = g; cc.fillRect(hx, surf - 90, 24, bot - surf + 120);
      }
    }, {gain: 0.35 + 0.5 * hot});
    // 녹은 규소(빛) / 덩어리
    if (melt > 0.01) lit(stage, cc => {
      cc.save(); cc.globalAlpha *= melt;
      const g = cc.createLinearGradient(0, surf, 0, bot); g.addColorStop(0, rgba(PAL.meltHi, 0.95)); g.addColorStop(1, rgba(PAL.melt, 0.85));
      cc.fillStyle = g; cc.fillRect(x0 + 4, surf, x1 - x0 - 8, bot - surf - 4);
      cc.restore();
    }, {gain: 0.55 * melt * (0.4 + 0.6 * hot)});
    if (melt < 0.99) withAlpha(c, 1 - melt, () => {
      for (let i = 0; i < 26; i++) {
        const px = x0 + 40 + rnd(i * 3) * (x1 - x0 - 80), py = bot - 30 - rnd(i * 5) * 110 * (1 - Math.abs(px - cx) / 300), s = 26 + rnd(i * 7) * 24;
        poly(c, [[px - s * 0.6, py], [px - s * 0.2, py - s * 0.7], [px + s * 0.5, py - s * 0.4], [px + s * 0.6, py + s * 0.2], [px - s * 0.1, py + s * 0.4]], mix(PAL.siDim, PAL.si, rnd(i)), rgba('#20242A', 0.8), 1.5);
      }
    });
    if (o.cry) crystal(stage, t, o.cry);
  });
}
function crystal(stage, t, k) {
  const c = stage.ctx, {cx} = CZ, tip = k.tip, nW = k.neckW ?? 10, R = k.R ?? nW / 2;
  const yBody = tip - (k.body ?? 0), yShoulder = yBody - (k.shoulder ?? 0), yNeck = yShoulder - (k.neck ?? 0), ySeed = yNeck - (k.seed ?? 70);
  // 줄(위로)
  line(c, [[cx, CZ.top], [cx, ySeed]], rgba('#8A8A90', 0.9), 3);
  rect(c, cx - 11, ySeed, 22, yNeck - ySeed, 3, PAL.si, rgba(PAL.siHi, 0.8), 1.5);   // 씨앗
  const shade = (xl, xr) => { const g = c.createLinearGradient(xl, 0, xr, 0); g.addColorStop(0, PAL.siDim); g.addColorStop(0.35, PAL.siHi); g.addColorStop(1, '#3E434A'); return g; };
  if (yShoulder > yNeck) { c.fillStyle = shade(cx - nW / 2, cx + nW / 2); c.fillRect(cx - nW / 2, yNeck, nW, yShoulder - yNeck); }
  c.fillStyle = shade(cx - R, cx + R);
  c.beginPath(); c.moveTo(cx - nW / 2, yShoulder); c.lineTo(cx + nW / 2, yShoulder); c.lineTo(cx + R, yBody); c.lineTo(cx + R, tip); c.lineTo(cx - R, tip); c.lineTo(cx - R, yBody); c.closePath(); c.fill();
  if (R > 20 && k.spin != null) {   // 돌림: 겉면 결이 옆으로 흐른다
    c.save(); c.beginPath(); c.rect(cx - R, yBody, 2 * R, tip - yBody); c.clip(); c.strokeStyle = rgba('#FFFFFF', 0.12); c.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const u = ((k.spin / TAU + i / 6) % 1), xx = cx + Math.sin((u - 0.5) * Math.PI) * R; c.beginPath(); c.moveTo(xx, yBody); c.lineTo(xx, tip); c.stroke(); }
    c.restore();
  }
  // 굳는 면(빛)
  if (k.touch) lit(stage, cc => { cc.fillStyle = rgba(PAL.meltHi, 0.9); cc.fillRect(cx - Math.max(R, nW / 2) - 6, tip - 3, 2 * Math.max(R, nW / 2) + 12, 6); }, {gain: 0.6});
}
function spinArrows(c, y, rx, a = 1, dir = 1) {
  if (a <= 0.01) return;
  withAlpha(c, a, () => {
    c.save(); c.strokeStyle = PAL.cool; c.lineWidth = 4; c.beginPath(); c.ellipse(CZ.cx, y, rx, rx * 0.22, 0, dir > 0 ? 0.3 : Math.PI + 0.3, dir > 0 ? Math.PI - 0.3 : TAU - 0.3); c.stroke(); c.restore();
    const ang = dir > 0 ? Math.PI - 0.3 : TAU - 0.3, ex = CZ.cx + rx * Math.cos(ang), ey = y + rx * 0.22 * Math.sin(ang);
    arrow(c, [ex + dir * 14, ey - 2], [ex, ey], PAL.cool, 4, {head: 16});
  });
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초의 갈아 낸 웨이퍼가 2초 안에 거울면으로 닦인다(빨리 감기). 왼쪽 아래에 출발점(모래). s01 끝에 머리글로 접힌다.
// ---------------------------------------------------------------------------------------------------
// 결과 먼저(2026-11-16 규칙): 0~POLISH 초에 갈아 낸 거친 웨이퍼가 닦는 앞면이 지나가며 거울면이 된다 — 3단계(s22 '거울처럼 닦습니다')의
// 마지막 고리를 빨리 감기로 먼저 보인다. 웨이퍼는 칩을 만들기 전의 맨 원판(칩 칸 없음), 아래 끝에 홈.
export const HOOK = {cx: 540, cy: 850, r: 400, polish: 1.8};
function hook(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, q = prog(t, pl.morph[0], pl.morph[1]), {cx, cy, r} = HOOK;
  const pol = clamp(t / HOOK.polish), gl = 0.2 + ((t * 0.12) % 1) * 0.6;
  // 닦는 앞면: 왼쪽 위 → 오른쪽 아래로 일정한 빠르기(빨리 감기). 앞면 뒤는 거울면, 앞은 갈아 낸 거친 면.
  const d = lerp(-r * 1.45, r * 1.45, pol), nx = Math.SQRT1_2, ny = Math.SQRT1_2;
  wafer(stage, cx, cy, r, {mirror: 0, gleam: gl, rough: true});
  if (pol > 0) {
    c.save(); c.beginPath();
    const L = 2000, ox = cx + nx * d, oy = cy + ny * d;   // 반평면 n·(x−o) < 0
    c.moveTo(ox - ny * L, oy + nx * L); c.lineTo(ox + ny * L, oy - nx * L); c.lineTo(ox + ny * L - nx * L, oy - nx * L - ny * L); c.lineTo(ox - ny * L - nx * L, oy + nx * L - ny * L); c.closePath(); c.clip();
    wafer(stage, cx, cy, r, {mirror: 1, gleam: gl});
    c.restore();
    if (pol < 1) {   // 앞면 표시(무광 선)
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
      line(c, [[cx + nx * d - ny * r * 1.2, cy + ny * d + nx * r * 1.2], [cx + nx * d + ny * r * 1.2, cy + ny * d - nx * r * 1.2]], rgba(PAL.siHi, 0.9), 5);
      c.restore();
    }
  }
  sandPile(c, 120, 1205, 180, 74, 1, 200);
  K.uText(stage, '모래', 120, 1105, {size: 30, weight: 700, color: PAL.sand, align: 'center', alpha: fa(t, 0.5), ...K.so});
  K.note(stage, '닦기 · 빨리 감기', 880, 1205, {alpha: fa(t, 0.4) * (1 - fa(t, HOOK.polish + 1.0))});
  K.tagBox(stage, '불순물: 원자 10억 개에 1개 이하', 540, 1185, {size: 28, alpha: fa(t, pl.h1Num), color: PAL.warm});
  K.posterTitle(stage, q, 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// origin — 칩이 놓이는 원판 → 옆으로 눕혀 얇음 → 지각의 원소 비율 → 이름(silex 부싯돌)
// ---------------------------------------------------------------------------------------------------
function origin(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.o2 - 0.2, K.SERIES, '칩은 얇은 원판 위에서 만든다'], [pl.o3 - 0.2, '이름', 'wafer = 얇은 과자'], [pl.o4 - 0.2, '재료', '규소는 지각에서 두 번째로 흔하다'], [pl.o5 - 0.2, '이름', 'silicon ← 라틴어 silex(부싯돌)']]);
  const aW = 1 - fa(t, pl.o4 - 0.3, 0.4), side = prog(t, pl.o3Name - 0.1, pl.o3Name + 0.9);
  if (aW > 0.01) {
    wafer(stage, 540, lerp(820, 860, side), 300, {die: 38, hi: [1, -2], hiA: fa(t, pl.o2Chip) * (1 - side), squash: lerp(1, 0.07, side), gleam: 0.5, alpha: aW});
    const ra = fa(t, pl.o2Ruler) * (1 - side) * aW;
    if (ra > 0.01) withAlpha(c, ra, () => {
      line(c, [[240, 1170], [840, 1170]], PAL.bar, 3);
      for (let i = 0; i <= 30; i++) line(c, [[240 + i * 20, 1170], [240 + i * 20, 1170 - (i % 10 ? 10 : 22)]], PAL.bar, 2);
      K.uText(stage, '지름 30 cm', 540, 1212, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    });
    K.tagBox(stage, '칩 한 개', 690, 610, {size: 26, alpha: fa(t, pl.o2Chip) * (1 - side) * aW, color: PAL.warm});
    K.bigNumber(stage, 'wafer', 540, 640, {size: 96, color: PAL.warmHi, sub: '얇은 과자(웨이퍼 과자)', alpha: fa(t, pl.o3Snack) * aW});
  }
  // 지각의 원소(무게 비율)
  const aC = fa(t, pl.o4 - 0.2) * (1 - fa(t, pl.o5 - 0.3));
  if (aC > 0.01) withAlpha(c, aC, () => {
    const x0 = 90, wTot = 900, y = 820, h = 90, seg = [['산소', 46, PAL.cool], ['규소', 28, PAL.warm], ['나머지', 26, PAL.grey]];
    let x = x0; const grow = prog(t, pl.o4Crust, pl.o4Crust + 1.2);
    seg.forEach(([name, v, col], i) => {
      const w = wTot * v / 100 * grow;
      rect(c, x, y, Math.max(0, w - 6), h, 10, rgba(col, i === 1 ? 0.95 : 0.6), null);
      if (grow > 0.6) { K.uText(stage, name, x + w / 2, y - 40, {size: 32, weight: 700, color: i === 1 ? PAL.warmHi : PAL.ink, align: 'center', ...K.so}); K.uText(stage, `약 ${v}%`, x + w / 2, y + h / 2, {size: 30, weight: 700, color: '#101012', align: 'center'}); }
      x += wTot * v / 100 * grow;
    });
    sandPile(c, 540, 1130, 300, 110, 1, 320);
    K.note(stage, '지각 무게 기준 · 모래의 주성분 이산화규소(SiO2)', 540, NOTE_Y);
  });
  // 이름: silex(부싯돌)
  const aN = fa(t, pl.o5 - 0.2);
  if (aN > 0.01) withAlpha(c, aN, () => {
    K.bigNumber(stage, 'silicon', 540, 620, {size: 92, color: PAL.ink});
    arrow(c, [540, 800], [540, 700], PAL.grey, 4, {head: 16});
    K.bigNumber(stage, 'silex', 540, 860, {size: 84, color: PAL.warmHi, sub: '라틴어 · 부싯돌', alpha: fa(t, pl.o5Silex)});
    const fx = 540, fy = 1080, fA = fa(t, pl.o5Flint);
    withAlpha(c, fA, () => poly(c, [[fx - 120, fy + 40], [fx - 80, fy - 50], [fx + 10, fy - 70], [fx + 110, fy - 20], [fx + 120, fy + 50], [fx - 20, fy + 70]], '#3B3A40', rgba('#77767E', 0.9), 2));
    const hit = pl.flintHits.filter(h => h <= t).pop(), sp = hit == null ? 1 : (t - hit) / FLINT.period;   // 친 순간부터 0.2초 불똥(plan 의 같은 시각)
    if (sp < 0.4) lit(stage, cc => { for (let i = 0; i < 7; i++) { const an = -0.6 - rnd(i) * 1.6, d = 40 + sp * 160; cc.fillStyle = rgba(PAL.meltHi, 1 - sp * 2.2); cc.beginPath(); cc.arc(fx + 110 + Math.cos(an) * d, fy - 30 + Math.sin(an) * d, 4, 0, TAU); cc.fill(); } }, {gain: 0.8});
  });
}

// ---------------------------------------------------------------------------------------------------
// history — 녹은 것에서 결정을 끌어올리는 작은 장치 + 연표(1916 → 1950)
// ---------------------------------------------------------------------------------------------------
function history(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.y6 - 0.2, '방법을 찾은 사람', '녹은 것에서 결정을 끌어올리다'], [pl.y7 - 0.2, '반도체에 쓰다', '1950년 무렵 미국 벨 연구소']]);
  const px = 540, py = 860, up = prog(t, pl.y6Pull, pl.y6Pull + 2.2), thick = prog(t, pl.y7Grow - 0.6, pl.y7Grow + 0.6);
  rect(c, px - 170, py, 340, 140, 18, rgba('#101013', 1), rgba(PAL.quartz, 0.8), 3);
  lit(stage, cc => { const g = cc.createLinearGradient(0, py, 0, py + 140); g.addColorStop(0, rgba(PAL.meltHi, 0.95)); g.addColorStop(1, rgba(PAL.melt, 0.8)); cc.fillStyle = g; cc.fillRect(px - 164, py + 8, 328, 126); }, {gain: 0.45});
  const len = lerp(20, 230, up), wR = lerp(16, 40, thick), tip = py + 8;
  line(c, [[px, 470], [px, tip - len - 40]], rgba('#8A8A90', 0.9), 3);
  rect(c, px - 6, tip - len - 40, 12, 40, 2, PAL.si, null);
  const g = c.createLinearGradient(px - wR, 0, px + wR, 0); g.addColorStop(0, PAL.siDim); g.addColorStop(0.35, PAL.siHi); g.addColorStop(1, '#3E434A');
  c.fillStyle = g; c.fillRect(px - wR, tip - len, 2 * wR, len);
  lit(stage, cc => { cc.fillStyle = rgba(PAL.meltHi, 0.9); cc.fillRect(px - wR - 4, tip - 3, 2 * wR + 8, 5); }, {gain: 0.5});
  arrow(c, [px + 90, tip - 40], [px + 90, tip - 170], PAL.cool, 4, {head: 16});
  K.uText(stage, '끌어올림', px + 112, tip - 110, {size: 28, weight: 700, color: PAL.coolHi, align: 'left', alpha: fa(t, pl.y6Pull), ...K.so});
  // 연표
  const ty = 1140, xa = 250, xb = 830;
  line(c, [[150, ty], [930, ty]], PAL.grey, 3);
  [[xa, '1916', '초크랄스키(폴란드 화학자)', pl.y6Year], [xb, '1950년 무렵', '벨 연구소 · 반도체 결정', pl.y7Year]].forEach(([x, yr, who, t0]) => {
    const a = fa(t, t0);
    withAlpha(c, a, () => { circle(c, x, ty, 11, PAL.warm); K.uText(stage, yr, x, ty - 44, {size: 36, weight: 700, color: PAL.warmHi, align: 'center', ...K.so}); K.uText(stage, who, x, ty + 46, {size: 26, weight: 500, color: PAL.ink, align: 'center', ...K.so}); });
  });
  K.note(stage, '1916년엔 녹은 금속(주석 등)으로 결정이 자라는 빠르기를 쟀다', 540, NOTE_Y, {alpha: fa(t, pl.y6Who) * (1 - fa(t, pl.y7 - 0.3))});
}

// ---------------------------------------------------------------------------------------------------
// essence — ① 녹은 원자가 씨앗 격자를 따라 줄을 선다(굳는 면이 내려감) ② 순도: 수백만 개에 1개 ③ 경계에서 전자가 흩어짐
// ---------------------------------------------------------------------------------------------------
const EG = {cols: 21, rows: 17, step: 38, x0: 160, y0: 500};
function essence(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.e8 - 0.2, '핵심', '원자 배열 그대로, 하나의 결정으로'], [pl.e9 - 0.2, '왜 순수해야 하나', '넣는 불순물보다 훨씬 적게'], [pl.e10 - 0.2, '왜 하나의 결정인가', '배열이 어긋난 경계에서 전자가 흩어진다']]);
  // ① 굳기
  const a1 = 1 - fa(t, pl.e9 - 0.3);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const seedRows = 3, front = lerp(EG.y0 + seedRows * EG.step, EG.y0 + EG.rows * EG.step + 20, prog(t, pl.e8Seed, pl.e8End + 0.8));
    const pts = [];
    for (let i = 0; i < EG.cols; i++) for (let j = 0; j < EG.rows; j++) {
      const gx = EG.x0 + i * EG.step, gy = EG.y0 + j * EG.step, k = i * 31 + j;
      const jx = Math.sin(t * 2.3 + rnd(k) * 9) * 13 + (rnd(k + 5) - 0.5) * 18, jy = Math.cos(t * 2.0 + rnd(k + 2) * 9) * 13 + (rnd(k + 9) - 0.5) * 18;
      const s = j < seedRows ? 1 : smooth((front - gy) / 40);
      pts.push([gx + jx * (1 - s), gy + jy * (1 - s), s]);
    }
    c.strokeStyle = rgba(PAL.cool, 0.35); c.lineWidth = 1.5;
    for (let i = 0; i < EG.cols; i++) for (let j = 0; j < EG.rows; j++) {
      const [x, y, s] = pts[i * EG.rows + j];
      if (s > 0.9 && i + 1 < EG.cols && pts[(i + 1) * EG.rows + j][2] > 0.9) { c.beginPath(); c.moveTo(x, y); c.lineTo(pts[(i + 1) * EG.rows + j][0], pts[(i + 1) * EG.rows + j][1]); c.stroke(); }
      if (s > 0.9 && j + 1 < EG.rows && pts[i * EG.rows + j + 1][2] > 0.9) { c.beginPath(); c.moveTo(x, y); c.lineTo(pts[i * EG.rows + j + 1][0], pts[i * EG.rows + j + 1][1]); c.stroke(); }
    }
    for (const [x, y, s] of pts) circle(c, x, y, 7, mix(PAL.warm, PAL.cool, s));
    if (front < EG.y0 + EG.rows * EG.step) lit(stage, cc => { cc.fillStyle = rgba(PAL.meltHi, 0.5); cc.fillRect(EG.x0 - 30, front - 2, EG.step * (EG.cols - 1) + 60, 4); }, {gain: 0.4});
    rect(c, EG.x0 - 26, EG.y0 - 26, EG.step * (EG.cols - 1) + 52, EG.step * (seedRows - 1) + 52, 10, null, rgba(PAL.cool, 0.9), 3);
    K.tagBox(stage, '씨앗 결정', 540, EG.y0 - 50, {size: 28, color: PAL.cool, alpha: fa(t, pl.e8Seed)});
    K.tagBox(stage, '녹은 규소 원자', 540, 1185, {size: 28, color: PAL.warm, alpha: 1 - fa(t, pl.e8One)});
    K.tagBox(stage, '하나의 결정: 배열이 끝까지 이어짐', 540, 1185, {size: 28, color: PAL.cool, alpha: fa(t, pl.e8One)});
  });
  // ② 순도
  const a2 = fa(t, pl.e9 - 0.2) * (1 - fa(t, pl.e10 - 0.3));
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const cols = 56, rows = 40, st = 13.5, x0 = 540 - (cols - 1) * st / 2, y0 = 560, ix = 31, iy = 22;
    c.fillStyle = rgba(PAL.cool, 0.8);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (!(i === ix && j === iy)) c.fillRect(x0 + i * st - 2.5, y0 + j * st - 2.5, 5, 5);
    const da = fa(t, pl.e9Dope);
    withAlpha(c, da, () => circle(c, x0 + ix * st, y0 + iy * st, 7, PAL.warm));
    K.tracer(c, x0 + ix * st, y0 + iy * st, 22, da);
    K.bigNumber(stage, '수백만 개에 1개', 540, 1110, {size: 64, color: PAL.warmHi, sub: '전기 성질을 맞추려 넣는 불순물', alpha: fa(t, pl.e9Many)});
    K.note(stage, `점 ${K.fmt(cols * rows)}개 — 실제 비율은 이런 화면 수백 장에 1개`, 540, NOTE_Y, {alpha: fa(t, pl.e9Many)});
    K.tagBox(stage, '원래 섞인 불순물은 이보다 훨씬 적게', 540, 520, {size: 28, color: PAL.warm, alpha: fa(t, pl.e9Less)});
  });
  // ③ 경계
  const a3 = fa(t, pl.e10 - 0.2);
  if (a3 > 0.01) withAlpha(c, a3, () => {
    lattice(c, 540, 650, 22, 6, 38, 0, PAL.cool, 1, 5);
    K.uText(stage, '하나의 결정', 150, 520, {size: 28, weight: 700, color: PAL.coolHi, align: 'left', ...K.so});
    c.save(); c.beginPath(); c.rect(130, 840, 410, 260); c.clip(); lattice(c, 335, 970, 14, 10, 38, 0, PAL.cool, 1, 5); c.restore();
    c.save(); c.beginPath(); c.rect(540, 840, 410, 260); c.clip(); lattice(c, 745, 970, 14, 10, 38, 0.5, PAL.cool, 1, 5); c.restore();
    line(c, [[540, 830], [540, 1110]], PAL.flaw, 4, {dash: [10, 8]});
    K.uText(stage, '배열이 어긋난 경계', 560, 812, {size: 28, weight: 700, color: PAL.flaw, align: 'left', ...K.so});
    const u = ((t - pl.e10El) / ELECTRON.period) % 1, on = t > pl.e10El;
    if (on) lit(stage, cc => {
      cc.fillStyle = PAL.coolHi;
      cc.beginPath(); cc.arc(140 + u * 800, 650, 10, 0, TAU); cc.fill();
      const bx = u < 0.5 ? 140 + u * 800 : 540 - (u - 0.5) * 300, by = u < 0.5 ? 970 : 970 + Math.sin((u - 0.5) * 40) * 30 - (u - 0.5) * 180;
      cc.beginPath(); cc.arc(bx, by, 10, 0, TAU); cc.fill();
    }, {gain: 0.8});
    K.uText(stage, '전자', 140, 700, {size: 26, weight: 700, color: PAL.coolHi, align: 'left', alpha: fa(t, pl.e10El), ...K.so});
    K.tagBox(stage, '전자가 흩어져 회로가 고르지 않다', 540, 1185, {size: 28, color: PAL.flaw, alpha: fa(t, pl.e10Bad)});
  });
}

// ---------------------------------------------------------------------------------------------------
// purify — 1단계 순수하게: 전기로(아크) → 98% → 염화수소와 반응해 액체, 증류 → 지멘스 막대(1,100 °C 넘게)에 쌓임 → 다결정
// ---------------------------------------------------------------------------------------------------
function purify(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.u11 - 0.2, '1단계 · 순수하게', '모래를 전기로에서 규소로'], [pl.u12 - 0.2, '1단계 · 순수하게', '액체로 바꿔 증류한다'], [pl.u13 - 0.2, '1단계 · 순수하게', '뜨거운 막대 위에 규소만 쌓는다'], [pl.u14 - 0.2, '1단계 · 순수하게', '아주 순수하지만 다결정']]);
  const k = t < pl.u11Pct ? 0 : t < pl.u12Liq ? 1 : t < pl.u13Gas ? 2 : 3;   // 지금 만들어진 것을 켠다
  chain(stage, ['모래', '규소 98%', '액체', '막대'], k, 470);
  // 전기로
  const a1 = 1 - fa(t, pl.u12 - 0.3);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    rect(c, 300, 720, 420, 400, 20, rgba('#2A2420', 1), rgba('#5A4A40', 1), 3);
    sandPile(c, 510, 1100, 360, 170, fa(t, pl.u11Sand - 0.3), 300);
    withAlpha(c, fa(t, pl.u11Sand), () => { for (let i = 0; i < 70; i++) circle(c, 350 + rnd(i * 13) * 320, 1095 - rnd(i * 17) * 140 * (1 - Math.abs(rnd(i * 13) - 0.5) * 1.6), 6, '#161618'); });
    for (const ex of [420, 510, 600]) rect(c, ex - 22, 560, 44, 360, 6, '#38383E', rgba('#55555C', 1), 2);
    const on = fa(t, pl.u11Arc, 0.2);
    if (on > 0.01) lit(stage, cc => { for (const [i, ex] of [420, 510, 600].entries()) { const f = 0.7 + 0.3 * Math.sin(t * 37 + i * 2.1); const g = cc.createRadialGradient(ex, 935, 0, ex, 935, 70 * f); g.addColorStop(0, rgba('#FFF4E0', on)); g.addColorStop(0.4, rgba(PAL.meltHi, 0.8 * on)); g.addColorStop(1, rgba(PAL.melt, 0)); cc.fillStyle = g; cc.beginPath(); cc.arc(ex, 935, 70 * f, 0, TAU); cc.fill(); } }, {gain: 0.9});
    K.tagBox(stage, '모래 + 탄소', 510, 1160, {size: 26, alpha: fa(t, pl.u11Sand), color: PAL.border});
    K.tagBox(stage, '전기로(아크)', 510, 640, {size: 26, alpha: fa(t, pl.u11Arc), color: PAL.warm});
    arrow(c, [730, 1050], [800, 1050], PAL.grey, 4, {head: 16});
    const aP = fa(t, pl.u11Pct);
    withAlpha(c, aP, () => { for (let i = 0; i < 7; i++) poly(c, [[830 + rnd(i) * 90, 1090 - rnd(i + 3) * 60], [860 + rnd(i) * 90, 1060 - rnd(i + 3) * 60], [890 + rnd(i) * 90, 1085 - rnd(i + 3) * 60], [870 + rnd(i) * 90, 1110 - rnd(i + 3) * 60]], PAL.siDim, rgba(PAL.si, 1), 1.5); });
    K.bigNumber(stage, '98%', 850, 900, {size: 84, sub: '규소 순도', alpha: aP});
  });
  // 증류
  const a2 = fa(t, pl.u12 - 0.2) * (1 - fa(t, pl.u13 - 0.3));
  if (a2 > 0.01) withAlpha(c, a2, () => {
    rect(c, 470, 580, 140, 560, 22, rgba('#18191C', 1), rgba(PAL.quartz, 0.8), 3);
    for (let j = 0; j < 7; j++) line(c, [[480, 640 + j * 72], [600, 640 + j * 72]], rgba(PAL.quartz, 0.5), 2);
    const run = fa(t, pl.u12Dist, 0.3);
    for (let i = 0; i < 14; i++) {   // 아래로 떨어지는 맑은 액체 / 위로 빠지는 불순물
      const u = ((t - pl.u12) * 0.35 + rnd(i)) % 1;
      circle(c, 490 + rnd(i * 3) * 100, 600 + u * 520, 6, rgba(PAL.coolHi, 0.85 * run + 0.15));
      if (i < 8 && t > pl.u12Off) { const v = ((t - pl.u12Off) * 0.5 + rnd(i * 7)) % 1; circle(c, 540 + (v > 0.7 ? (v - 0.7) * 900 : (rnd(i) - 0.5) * 80), v > 0.7 ? 600 : 1100 - v / 0.7 * 500, 7, PAL.warm); }
    }
    arrow(c, [230, 900], [460, 900], PAL.grey, 4, {head: 16});
    K.uText(stage, '규소 + 염화수소', 220, 860, {size: 26, weight: 700, color: PAL.ink, align: 'left', alpha: fa(t, pl.u12Hcl), ...K.so});
    K.tagBox(stage, '액체', 300, 960, {size: 28, alpha: fa(t, pl.u12Liq), color: PAL.cool});
    K.tagBox(stage, '여러 번 증류', 760, 760, {size: 28, alpha: run, color: PAL.cool});
    K.tagBox(stage, '불순물을 떼어 냄', 820, 560, {size: 26, alpha: fa(t, pl.u12Off), color: PAL.warm});
    K.note(stage, '액체 = 트리클로로실레인(SiHCl3), 끓는점 약 32 °C', 540, NOTE_Y, {alpha: fa(t, pl.u12Liq)});
  });
  // 지멘스 막대
  const a3 = fa(t, pl.u13 - 0.2) * (1 - fa(t, pl.u14 - 0.3));
  if (a3 > 0.01) withAlpha(c, a3, () => {
    const dome = 280, cyD = 880;
    c.save(); c.strokeStyle = rgba(PAL.quartz, 0.7); c.lineWidth = 3; c.beginPath(); c.moveTo(240, 1150); c.lineTo(240, cyD); c.arc(540, cyD, dome, Math.PI, 0); c.lineTo(840, 1150); c.stroke(); c.restore();
    line(c, [[220, 1150], [860, 1150]], PAL.grey, 4);
    const th = lerp(14, 52, prog(t, pl.u13Gas, pl.u14 + 0.5)), hot = fa(t, pl.u13Hot - 0.2);
    const rod = cc => { cc.fillStyle = mix(PAL.si, PAL.meltHi, 0.55); for (const x of [450, 630]) cc.fillRect(x - th / 2, 700, th, 450); cc.fillRect(450 - th / 2, 700, 180 + th, th); };
    rod(c); lit(stage, cc => { cc.save(); cc.globalAlpha *= 0.6 * hot; rod(cc); cc.restore(); }, {gain: 0.5 * hot});
    c.strokeStyle = rgba('#2A2E34', 0.6); c.lineWidth = 1.5;
    for (let k2 = 1; k2 < 5; k2++) { const w2 = th * k2 / 5; if (w2 > 6) for (const x of [450, 630]) { c.strokeRect(x - w2 / 2, 700 + th / 2, w2, 440); } }
    for (let i = 0; i < 10; i++) { const u = ((t - pl.u13) * 0.4 + rnd(i)) % 1, x = 300 + rnd(i * 5) * 480; arrow(c, [x, 1140 - u * 420], [x, 1110 - u * 420], rgba(PAL.cool, 0.7 * (1 - u)), 3, {head: 10}); }
    K.tagBox(stage, '증기', 330, 1080, {size: 26, alpha: fa(t, pl.u13Gas), color: PAL.cool});
    K.bigNumber(stage, '1,100 °C 넘게', 540, 560, {size: 60, alpha: fa(t, pl.u13Hot)});
    K.tagBox(stage, '규소만 겹겹이', 760, 900, {size: 26, alpha: fa(t, pl.u13Layer), color: PAL.warm});
    K.note(stage, '지멘스 공정 · 막대는 전기로 달군다', 540, NOTE_Y, {alpha: fa(t, pl.u13Gas)});
  });
  // 다결정 단면
  const a4 = fa(t, pl.u14 - 0.2);
  if (a4 > 0.01) withAlpha(c, a4, () => {
    const cx = 540, cy = 905, R = 240, n = 7, st = 2 * R / n, V = [];
    for (let i = 0; i <= n; i++) { V.push([]); for (let j = 0; j <= n; j++) { const edge = i === 0 || j === 0 || i === n || j === n; V[i].push([cx - R + i * st + (edge ? 0 : (rnd(i * 17 + j) - 0.5) * st * 0.7), cy - R + j * st + (edge ? 0 : (rnd(i * 23 + j * 3) - 0.5) * st * 0.7)]); } }
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
    c.fillStyle = PAL.siDim; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    const sep = prog(t, pl.u14Poly - 0.2, pl.u14Poly + 0.8);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const q = [V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]];
      c.save(); c.beginPath(); q.forEach(([x, y], m) => m ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
      c.fillStyle = mix(PAL.siDim, PAL.si, 0.3 + 0.5 * rnd(i * 7 + j)); c.fill(); c.clip();
      const an = rnd(i * 11 + j * 5) * Math.PI; c.strokeStyle = rgba(PAL.cool, 0.45 * sep); c.lineWidth = 2;
      for (let s = -6; s <= 6; s++) { const ox = q[0][0] + st / 2, oy = q[0][1] + st / 2; c.beginPath(); c.moveTo(ox + Math.cos(an) * -120 - Math.sin(an) * s * 12, oy + Math.sin(an) * -120 + Math.cos(an) * s * 12); c.lineTo(ox + Math.cos(an) * 120 - Math.sin(an) * s * 12, oy + Math.sin(an) * 120 + Math.cos(an) * s * 12); c.stroke(); }
      c.restore();
      c.strokeStyle = rgba(PAL.flaw, 0.7 * sep); c.lineWidth = 2.5; c.beginPath(); q.forEach(([x, y], m) => m ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.stroke();
    }
    c.restore();
    ring(c, cx, cy, R, rgba(PAL.siHi, 0.8), 3);
    K.bigNumber(stage, '10억 개에 1개 이하', 540, 560, {size: 60, sub: '불순물(원자 수 기준)', alpha: fa(t, pl.u14Num)});
    K.tagBox(stage, '다결정: 배열 방향이 다른 작은 결정들', 540, 1185, {size: 28, alpha: fa(t, pl.u14Poly), color: PAL.flaw});
    K.note(stage, '막대 단면 · 결정 알갱이 크기는 그림용', 540, NOTE_Y, {alpha: fa(t, pl.u14Poly)});
  });
}

// ---------------------------------------------------------------------------------------------------
// pull — 2단계 결정 키우기: 도가니에 다결정 덩어리 → 1,400 °C 넘게 녹임 → 씨앗을 담그고 돌리며 올림 → 씨앗 배열대로 굳음
// ---------------------------------------------------------------------------------------------------
function pull(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.c15 - 0.2, '2단계 · 결정 키우기', '석영 도가니에서 녹인다'], [pl.c16 - 0.2, '2단계 · 결정 키우기', '씨앗을 담그고 돌리며 올린다'], [pl.c17 - 0.2, '2단계 · 결정 키우기', '씨앗의 배열을 따라 굳는다']]);
  const melt = prog(t, pl.c15Melt - 0.4, pl.c15Melt + 1.0), hot = fa(t, pl.c15Hot - 0.3, 0.8);
  const down = prog(t, pl.c16Seed, pl.c16Dip), rise = Math.max(0, t - pl.c16Up), grow = Math.min(150, rise * 28);
  const tip = down < 1 ? lerp(620, CZ.surf, down) : CZ.surf;
  const cry = t > pl.c16 - 0.3 ? {tip, seed: 80, neck: down < 1 ? 0 : grow, neckW: 10, R: 5, spin: (t - pl.c16Spin) * 3, touch: down >= 1} : null;
  const aC = fa(t, pl.c16 - 0.3);
  puller(stage, t, {melt, hot, cry: aC > 0.01 ? cry : null});
  K.tagBox(stage, '석영 도가니', 200, 1190, {size: 26, alpha: fa(t, pl.c15Cru), color: PAL.border});
  K.tagBox(stage, '가열기', 880, 1190, {size: 26, alpha: fa(t, pl.c15Hot), color: PAL.warm});
  K.bigNumber(stage, '1,400 °C 넘게', 810, 560, {size: 58, sub: '규소가 녹는 온도 약 1,414 °C', alpha: fa(t, pl.c15Hot) * (1 - fa(t, pl.c16 - 0.3))});
  K.tagBox(stage, '씨앗 결정', 380, 600, {size: 26, alpha: fa(t, pl.c16Seed) * (1 - fa(t, pl.c17Lat - 0.2)), color: PAL.cool});
  spinArrows(c, CZ.surf - 140, 70, fa(t, pl.c16Spin), 1);
  spinArrows(c, CZ.bot + 42, 220, fa(t, pl.c16Spin) * 0.8, -1);
  withAlpha(c, fa(t, pl.c16Up), () => arrow(c, [640, 760], [640, 600], PAL.cool, 5, {head: 18}));
  // 굳는 면 확대(씨앗 배열 → 녹은 원자가 따라 줄 섬)
  const aI = fa(t, pl.c17Lat - 0.2);
  if (aI > 0.01) withAlpha(c, aI, () => {
    const ix = 820, iy = 690, R = 140;
    K.unlitRect(stage, ix - R, iy - R, 2 * R, 2 * R, 1);
    c.save(); c.beginPath(); c.arc(ix, iy, R, 0, TAU); c.fillStyle = '#0D0D10'; c.fill(); c.clip();
    const fr = iy + lerp(-40, 40, prog(t, pl.c17Lat, pl.c17End));
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const gx = ix + i * 32, gy = iy + j * 32, s = smooth((fr - gy) / 26), kk = i * 9 + j;
      circle(c, gx + Math.sin(t * 3 + kk) * 10 * (1 - s), gy + Math.cos(t * 2.6 + kk * 1.3) * 10 * (1 - s), 6, mix(PAL.warm, PAL.cool, s));
    }
    c.restore();
    ring(c, ix, iy, R, PAL.grey, 3);
    line(c, [[ix - R * 0.7, iy + R * 0.7], [CZ.cx + 12, CZ.surf - 6]], PAL.grey, 2, {dash: [6, 6]});
    K.uText(stage, '원자 배열', ix, iy - R - 22, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
  });
  K.tagBox(stage, '아래쪽 끝에서 계속 자란다', 330, 900, {size: 26, alpha: fa(t, pl.c17Grow), color: PAL.cool});
  K.note(stage, '장치 단면 · 실제로는 아르곤 기체 속, 결정과 도가니를 반대로 돌림', 540, NOTE_Y, {alpha: fa(t, pl.c16Spin)});
}

// ---------------------------------------------------------------------------------------------------
// neck — 목 확대(담글 때 생긴 흠이 목 옆으로 빠져나감) → 어깨를 넓혀 지름 30 cm → 사람 옆에 선 2 m 잉곳 → 하나의 결정
// ---------------------------------------------------------------------------------------------------
function neck(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.n18 - 0.2, '2단계 · 결정 키우기', '먼저 목을 가늘게 뽑는다'], [pl.n19 - 0.2, '2단계 · 결정 키우기', '지름 30 cm, 길이 2 m까지'], [pl.n20 - 0.2, '잉곳', '처음부터 끝까지 하나의 결정']]);
  // ① 목 확대
  const a1 = 1 - fa(t, pl.n19 - 0.3);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const sx0 = 360, sx1 = 720, sy0 = 470, sy1 = 640, nx0 = 505, nx1 = 575;
    const nl = lerp(20, 540, prog(t, pl.n18Neck - 0.3, pl.n19 - 0.2)), ny1 = sy1 + nl;
    rect(c, sx0, sy0, sx1 - sx0, sy1 - sy0, 6, rgba(PAL.si, 0.35), rgba(PAL.cool, 0.9), 3);
    c.save(); c.beginPath(); c.rect(sx0, sy0, sx1 - sx0, sy1 - sy0); c.rect(nx0, sy1, nx1 - nx0, nl); c.clip();
    lattice(c, 540, 820, 12, 26, 32, 0, PAL.cool, 0.9, 4); c.restore();
    rect(c, nx0, sy1, nx1 - nx0, nl, 0, null, rgba(PAL.cool, 0.9), 3);
    const fl = fa(t, pl.n18Flaw);
    if (fl > 0.01) withAlpha(c, fl, () => {
      for (let i = 0; i < 4; i++) {   // 흠(전위): 닿은 곳에서 비스듬히 내려가 목의 옆면에서 끝난다
        const x0 = nx0 + 8 + i * 18, dir = i % 2 ? 1 : -1, xe = dir > 0 ? nx1 : nx0, len = Math.abs(xe - x0) / Math.sin(0.62);
        const run = prog(t, pl.n18Flaw + i * 0.15, pl.n18Out + 0.6);
        const ex = x0 + (xe - x0) * run, ey = sy1 + len * Math.cos(0.62) * run;
        line(c, [[x0, sy1], [ex, ey]], PAL.flaw, 5);
        if (run > 0.98) arrow(c, [xe, ey], [xe + dir * 60, ey + 30], PAL.flaw, 4, {head: 14});
      }
    });
    K.tagBox(stage, '씨앗', 790, 555, {size: 26, color: PAL.cool});
    K.tagBox(stage, '담글 때 생긴 흠', 260, 720, {size: 26, color: PAL.flaw, alpha: fl});
    K.tagBox(stage, '목: 몇 mm', 720, 900, {size: 28, color: PAL.cool, alpha: fa(t, pl.n18Neck)});
    K.tagBox(stage, '흠 없는 결정', 760, Math.min(1150, ny1 - 40), {size: 26, color: PAL.cool, alpha: fa(t, pl.n18Out + 0.8)});
    K.note(stage, '확대 그림 · 흠 = 원자 배열이 어긋난 선(전위)', 540, NOTE_Y);
  });
  // ② 어깨·몸통(장치 단면) → 사람 옆 잉곳
  const toScale = prog(t, pl.n19Long - 0.2, pl.n19Long + 0.8), a2 = fa(t, pl.n19 - 0.2) * (1 - toScale);
  if (a2 > 0.01) {
    const wide = prog(t, pl.n19 - 0.1, pl.n19Wide + 0.5), R = lerp(5, 150, wide), body = lerp(0, 150, prog(t, pl.n19Wide, pl.n19Long + 0.6));
    withAlpha(c, a2, () => {
      puller(stage, t, {melt: 1, hot: 1, cry: {tip: CZ.surf, seed: 70, neck: 120, neckW: 10, shoulder: lerp(0, 130, wide), R, body, spin: t * 3, touch: true}});
      const ra = fa(t, pl.n19Wide);
      withAlpha(c, ra, () => { arrow(c, [CZ.cx, CZ.surf - 60], [CZ.cx - R, CZ.surf - 60], PAL.ink, 3, {head: 12}); arrow(c, [CZ.cx, CZ.surf - 60], [CZ.cx + R, CZ.surf - 60], PAL.ink, 3, {head: 12}); });
      K.tagBox(stage, '지름 30 cm', 540, CZ.surf - 110, {size: 28, alpha: ra, color: PAL.cool});
      K.tagBox(stage, '목', 610, CZ.surf - 130 - body - 60, {size: 24, alpha: 1 - ra, color: PAL.cool});
    });
  }
  const a3 = fa(t, pl.n19Long - 0.2);
  if (a3 > 0.01) withAlpha(c, a3, () => {
    const ground = 1170, pxm = 330, ix = 640, iw = 0.3 * pxm, ih = 2 * pxm, top = ground - ih;
    line(c, [[120, ground], [960, ground]], PAL.grey, 3);
    const g = c.createLinearGradient(ix - iw / 2, 0, ix + iw / 2, 0); g.addColorStop(0, PAL.siDim); g.addColorStop(0.35, PAL.siHi); g.addColorStop(1, '#3E434A');
    c.fillStyle = g; c.beginPath(); c.moveTo(ix - 4, top - 60); c.lineTo(ix + 4, top - 60); c.lineTo(ix + iw / 2, top); c.lineTo(ix + iw / 2, ground - 14); c.quadraticCurveTo(ix, ground + 6, ix - iw / 2, ground - 14); c.lineTo(ix - iw / 2, top); c.closePath(); c.fill();
    const la = fa(t, pl.n20One);
    if (la > 0.01) withAlpha(c, la * 0.8, () => { c.save(); c.beginPath(); c.rect(ix - iw / 2, top, iw, ih - 14); c.clip(); lattice(c, ix, (top + ground) / 2, 5, 30, 24, 0, PAL.cool, 1, 3); c.restore(); });
    if (t > pl.n20One) K.tracer(c, ix, lerp(top, ground - 30, prog(t, pl.n20One, pl.n20End)), 20, la);
    // 사람(키 1.7 m) 실루엣
    const hx = 360, hh = 1.7 * pxm, hy = ground - hh;
    withAlpha(c, 0.85, () => {
      circle(c, hx, hy + 34, 32, '#4A4A52');
      rect(c, hx - 46, hy + 76, 92, hh * 0.42, 22, '#4A4A52', null);
      rect(c, hx - 38, hy + 76 + hh * 0.38, 32, hh * 0.5, 12, '#4A4A52', null); rect(c, hx + 6, hy + 76 + hh * 0.38, 32, hh * 0.5, 12, '#4A4A52', null);
    });
    K.uText(stage, '사람 약 1.7 m', hx, ground + 36, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    arrow(c, [ix + 110, ground], [ix + 110, top], PAL.ink, 3, {head: 12}); arrow(c, [ix + 110, top], [ix + 110, ground], PAL.ink, 3, {head: 12});
    K.uText(stage, '약 2 m', ix + 130, (top + ground) / 2, {size: 34, weight: 700, color: PAL.ink, align: 'left', ...K.so});
    K.tagBox(stage, '잉곳', ix, ground + 40, {size: 30, alpha: fa(t, pl.n20Name), color: PAL.cool});
  });
}

// ---------------------------------------------------------------------------------------------------
// slice — 3단계 자르고 닦기: 철사 톱(다이아몬드 가루) → 0.8 mm 원판 → 갈기·약품·닦기(거친 면 → 거울) → 홈 = 배열 방향
// ---------------------------------------------------------------------------------------------------
function slice(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.l21 - 0.2, '3단계 · 자르고 닦기', '철사 톱으로 얇게 자른다'], [pl.l22 - 0.2, '3단계 · 자르고 닦기', '갈고, 녹이고, 닦는다'], [pl.l23 - 0.2, '3단계 · 자르고 닦기', '홈 = 원자 배열의 방향']]);
  const a1 = 1 - fa(t, pl.l22 - 0.3);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    const y = 820, h = 230, x0 = 170, x1 = 900, cut = prog(t, pl.l21Wire, pl.l21Cut + 0.3), spread = prog(t, pl.l21Cut + 0.2, pl.l21Cut + 1.4);
    const n = 15, step = (x1 - x0) / n, wy = lerp(y - h / 2 - 40, y + h / 2 + 24, cut);
    const cyl = (xa, xb) => { const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, PAL.siDim); g.addColorStop(0.3, PAL.siHi); g.addColorStop(1, '#3E434A'); c.fillStyle = g; c.fillRect(xa, y - h / 2, xb - xa, h); };
    if (spread <= 0) {   // 자르는 중: 한 덩어리 잉곳 + 철사가 지나간 홈(위에서 아래로)
      cyl(x0, x1);
      c.fillStyle = mix(PAL.si, PAL.siHi, 0.4); c.beginPath(); c.ellipse(x1, y, 22, h / 2, 0, 0, TAU); c.fill();
      const kd = clamp(wy - (y - h / 2), 0, h);
      for (let i = 1; i < n; i++) line(c, [[x0 + i * step, y - h / 2], [x0 + i * step, y - h / 2 + kd]], '#141417', 3);
      if (cut < 0.999) withAlpha(c, fa(t, pl.l21Wire), () => {   // 철사(화면 안쪽으로 뻗은 선 — 옆에서 보면 점)
        line(c, [[x0 - 60, wy], [x1 + 60, wy]], rgba('#9A9CA2', 0.5), 2, {dash: [4, 8]});
        for (let i = 1; i < n; i++) circle(c, x0 + i * step, wy, 5, '#E6E8EC');
      });
    } else {             // 다 잘림: 원판이 벌어진다(뒤에서 앞으로)
      for (let i = n - 1; i >= 0; i--) {
        const xs = x0 + i * step + spread * (i - n / 2) * 10;
        cyl(xs, xs + step - 3);
        c.fillStyle = mix(PAL.si, PAL.siHi, 0.4); c.beginPath(); c.ellipse(xs + step - 3, y, 20, h / 2, 0, 0, TAU); c.fill();
        c.strokeStyle = rgba('#20242A', 0.7); c.lineWidth = 1.5; c.stroke();
      }
    }
    K.tagBox(stage, '다이아몬드 가루를 입힌 철사', 540, 560, {size: 26, alpha: fa(t, pl.l21Wire) * (1 - cut), color: PAL.border});
    K.bigNumber(stage, '약 0.8 mm', 540, 1090, {size: 72, sub: '자른 원판 두께', alpha: fa(t, pl.l21Thick)});
    K.note(stage, '다 닦은 300 mm 웨이퍼는 약 0.775 mm', 540, NOTE_Y, {alpha: fa(t, pl.l21Thick)});
  });
  const a2 = fa(t, pl.l22 - 0.2) * (1 - fa(t, pl.l23 - 0.3));
  if (a2 > 0.01) {
    const st = t < pl.l22Etch ? 0 : t < pl.l22Mirror ? 1 : 2, mir = prog(t, pl.l22Lap, pl.l22Mirror + 1.0);
    withAlpha(c, a2, () => {
      chain(stage, ['갈기', '약품', '닦기'], st, 480);
      const py = 600;   // 겉면 높낮이(확대)
      c.strokeStyle = PAL.siHi; c.lineWidth = 3; c.beginPath();
      for (let x = 200; x <= 880; x += 6) { const rough = (1 - mir) * (Math.sin(x * 0.21) * 12 + Math.sin(x * 0.57 + 1) * 8 + (rnd(x) - 0.5) * 14); x === 200 ? c.moveTo(x, py + rough) : c.lineTo(x, py + rough); }
      c.stroke();
      K.uText(stage, '겉면 확대', 200, py - 44, {size: 24, weight: 700, color: PAL.muted, align: 'left', ...K.so});
      wafer(stage, 540, 920, 230, {mirror: mir, gleam: 0.2 + ((t * 0.25) % 1) * 0.6});
      K.tagBox(stage, '거울처럼', 540, 1195, {size: 28, alpha: fa(t, pl.l22Mirror), color: PAL.cool});
    });
  }
  const a3 = fa(t, pl.l23 - 0.2);
  if (a3 > 0.01) withAlpha(c, a3, () => {
    const cx = 360, cy = 800, R = 240;
    wafer(stage, cx, cy, R, {mirror: 1, gleam: 0.45});
    const nx = cx, ny = cy + R, mx = 800, my = 960, MR = 140, za = fa(t, pl.l23Notch);
    K.tracer(c, nx, ny - 6, 26, za);
    withAlpha(c, za, () => {
      line(c, [[nx + 24, ny - 12], [mx - MR * 0.8, my + MR * 0.5]], PAL.grey, 2, {dash: [6, 6]});
      c.save(); c.beginPath(); c.arc(mx, my, MR, 0, TAU); c.fillStyle = '#0D0D10'; c.fill(); c.clip();
      lattice(c, mx, my - 30, 11, 9, 30, Math.PI / 4, PAL.cool, 1, 4);
      c.fillStyle = mix(PAL.siDim, PAL.si, 0.5); c.fillRect(mx - MR, my + 70, 2 * MR, MR);
      c.fillStyle = '#0D0D10'; c.beginPath(); c.moveTo(mx - 40, my + 70); c.lineTo(mx, my + 20); c.lineTo(mx + 40, my + 70); c.closePath(); c.fill();
      c.restore(); ring(c, mx, my, MR, PAL.grey, 3);
      K.uText(stage, '홈 확대', mx, my - MR - 22, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    });
    withAlpha(c, fa(t, pl.l23Dir), () => { arrow(c, [mx, my + 20], [mx, my - 120], PAL.warm, 5, {head: 18}); });
    K.tagBox(stage, '원자 배열의 방향 표시', 760, 560, {size: 28, alpha: fa(t, pl.l23Dir), color: PAL.warm});
    K.note(stage, '200 mm 이상은 홈, 더 작은 웨이퍼는 평평하게 깎은 면으로 표시', 540, NOTE_Y, {alpha: fa(t, pl.l23Dir)});
  });
}

// ---------------------------------------------------------------------------------------------------
// scale — 같은 크기(10 mm) 칩을 20 cm 와 30 cm 웨이퍼에 깔고 센다. 수는 그림의 칸을 실제로 센 값.
// ---------------------------------------------------------------------------------------------------
const S20 = dieCells(100, 10).length, S30 = dieCells(150, 10).length;   // 반지름 mm, 칩 10 mm — 가장자리 3 % 여유
function scaleScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, pxmm = 1.45;
  K.headList(stage, t, [[pl.a24 - 0.2, '크기', '클수록 한 장에서 칩이 많다']]);
  const aS = fa(t, pl.a24 + 0.2), aB = fa(t, pl.a24Chip);
  wafer(stage, 270, 850, 100 * pxmm, {die: 10 * pxmm, alpha: aS, gleam: 0.4});
  wafer(stage, 690, 850, 150 * pxmm, {die: 10 * pxmm, alpha: aB, gleam: 0.4});
  K.uText(stage, '20 cm', 270, 590, {size: 34, weight: 700, color: PAL.ink, align: 'center', alpha: aS, ...K.so});
  K.uText(stage, '30 cm', 690, 590, {size: 34, weight: 700, color: PAL.ink, align: 'center', alpha: aB, ...K.so});
  K.bigNumber(stage, `칩 ${S20}개`, 270, 1110, {size: 52, alpha: fa(t, pl.a24Small), color: PAL.coolHi});
  K.bigNumber(stage, `칩 ${S30}개`, 690, 1110, {size: 52, alpha: fa(t, pl.a24Big)});
  K.note(stage, '10 mm 칩 기준 · 그림의 칸을 센 값 · 가장자리에 걸린 칩은 뺌', 540, NOTE_Y, {alpha: fa(t, pl.a24Big)});
}

// ---------------------------------------------------------------------------------------------------
// close — 결론 두 줄 + 끝 한 줄, 아래에 닦인 웨이퍼
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx);
  wafer(stage, 540, 930, 250, {die: 30, mirror: 1, gleam: 0.15 + ((t * 0.22) % 1) * 0.7});
  K.closing(stage, K.fadeIn(t, pl.z25, 0.5), K.fadeIn(t, pl.z25 + 0.6, 0.5));
}

export const scenes = {hook, origin, history, essence, purify, pull, neck, slice, scale: scaleScene, close};
