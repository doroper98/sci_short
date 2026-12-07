// 88 전류 — 작업자 C 의 무대 부품: 변압기(두 고리의 길·철심·코일·자기장 선·에너지 흐름선), 무선 충전 판, ac 의 '1초 띠' 계기.
// PLAN.md 4절 ac·transformer. 모두 t 만의 함수(누적 변수·Math.random 없음).
//
// 무광(lit 밖): 철심(무채색 금속 두 톤 + 얇은 층 무늬), 코일(무광 구리색 줄), 무선 충전 판·휴대전화, 1초 띠 계기, 글자.
// 빛나는 것(lit 안, 밝은 심 + 난색, 큰 후광 없음): 자기장 선(철심 속을 도는 두 겹의 고리 — 교류 박자로 세기가 오르내리고
//   방향이 뒤집힌다), 무선 충전 판의 자기장 선, 에너지 흐름선(전선 밖 16 px 를 따라 콘센트 → 전구로만 흐르는 짧은 줄).
//
// 무대 좌표(PLAN 과 다르게 한 것 — scenes_c.mjs 머리말과 보고에 적음):
//   두 고리의 높이를 큰 고리(G: y 560~1170, 모서리 반지름 70)와 같게 두었다 — 스위치·건전지/콘센트·전구가 제자리에 있어
//   갈라짐·붙음이 끊기지 않는다. 안쪽 변은 철심 다리의 가운데(x 370 · 570)를 지난다(코일이 전선을 감은 것으로 보이게).
//   왼쪽 고리 x 130~370, 오른쪽 고리 x 570~810. 철심 바깥 x 345~595 · y 660~1070, 굵기 50. 두 코일 사이 x 408~532 가 빈 틈.
import {PAL, CORE, so, uText, unlitRect, rgba, mix, clamp, lerp, smooth, line, circle, rect, withAlpha, lit} from './kit.mjs';
import {LOOP} from './circuit.mjs';   // 큰 고리의 길(보완 1 — s22 의 에너지 흐름·전기장·자기장). circuit 은 trafo 를 읽지 않는다(순환 없음).
import {strand} from './wave.mjs';

const TAU = Math.PI * 2;

export const TF = {
  big: {x0: 130, x1: 810, y0: 560, y1: 1170, r: 70},
  L: {x0: 130, x1: 370, y0: 560, y1: 1170, r: 70},
  R: {x0: 570, x1: 810, y0: 560, y1: 1170, r: 70},
  core: {x0: 345, x1: 595, y0: 660, y1: 1070, w: 50},
  coil: {n: 7, y0: 748, y1: 982, half: 38, tilt: 7, w: 13},   // 앞쪽 가닥: (cx−half, yc+tilt) → (cx+half, yc−tilt)
  gap: {x: 470, x0: 408, x1: 532, y0: 722, y1: 1008},
  band: 54, out: 43,                                         // 전선 띠 폭, 에너지 흐름선의 자리(중심선에서 27 + 16)
  sw: {x0: 250, x1: 330, y: 560},
  bulb: {x: 810, y: 865},
  src: {x: 130, y: 865},
};

// =====================================================================================================
// 길: 둥근 사각 고리(시계 방향). s = 0 은 윗변의 x = sx (기본 330 = 스위치 오른쪽 접점 — 큰 고리의 s 와 같은 원점).
// circuit.mjs 의 makePath 와 같은 꼴 {L, at(s)} 이고, 어느 구간이 어디인지(seg) 를 함께 돌려준다(가릴 구간을 정확히 정하려고).
// at(s) → {x, y, tx, ty, nx, ny}: 접선(시계 방향), 바깥쪽 법선.
// =====================================================================================================
export function rrPath(x0, y0, x1, y1, r, sx = 330) {
  sx = clamp(sx, x0 + r, x1 - r);
  const a = r * Math.PI / 2, segs = [];
  const add = (name, len, f) => { const s0 = segs.length ? segs[segs.length - 1].s1 : 0; segs.push({name, s0, s1: s0 + len, f}); };
  const st = (xa, ya, xb, yb) => { const d = Math.hypot(xb - xa, yb - ya) || 1, tx = (xb - xa) / d, ty = (yb - ya) / d; return u => ({x: xa + tx * u, y: ya + ty * u, tx, ty}); };
  const ar = (cx, cy, a0) => u => { const th = a0 + u / r; return {x: cx + r * Math.cos(th), y: cy + r * Math.sin(th), tx: -Math.sin(th), ty: Math.cos(th)}; };
  add('top1', x1 - r - sx, st(sx, y0, x1 - r, y0));
  add('tr', a, ar(x1 - r, y0 + r, -Math.PI / 2));
  add('right', y1 - y0 - 2 * r, st(x1, y0 + r, x1, y1 - r));
  add('br', a, ar(x1 - r, y1 - r, 0));
  add('bottom', x1 - x0 - 2 * r, st(x1 - r, y1, x0 + r, y1));
  add('bl', a, ar(x0 + r, y1 - r, Math.PI / 2));
  add('left', y1 - y0 - 2 * r, st(x0, y1 - r, x0, y0 + r));
  add('tl', a, ar(x0 + r, y0 + r, Math.PI));
  add('top2', sx - x0 - r, st(x0 + r, y0, sx, y0));
  const L = segs[segs.length - 1].s1;
  const seg = Object.fromEntries(segs.map(g => [g.name, [g.s0, g.s1]]));
  function at(s) {
    s = ((s % L) + L) % L;
    let g = segs[0]; for (const q of segs) if (s >= q.s0 && s <= q.s1) { g = q; break; }
    const p = g.f(s - g.s0); return {...p, nx: p.ty, ny: -p.tx};
  }
  return {L, at, seg, box: {x0, y0, x1, y1, r}};
}
/** 길 위에서 pred(x, y) 가 참인 s 구간들(2 px 표본). 가릴 구간을 그림의 자리로 정할 때. */
export function sRanges(path, pred, step = 2) {
  const out = []; let cur = null;
  for (let s = 0; s <= path.L; s += step) {
    const p = path.at(Math.min(s, path.L - 1e-6)), on = pred(p.x, p.y);
    if (on && !cur) cur = [s, s]; else if (on) cur[1] = s; else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

// =====================================================================================================
// 철심: 무채색 금속의 네모 고리(무광). 위·왼쪽 가장자리가 밝고 아래·오른쪽이 어둡다 + 얇은 층(성층 철심) 무늬.
// =====================================================================================================
export function drawCore(stage, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, {x0, y0, x1, y1, w} = TF.core;
  withAlpha(c, a, () => {
    c.save();
    c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, 10); c.roundRect(x0 + w, y0 + w, x1 - x0 - 2 * w, y1 - y0 - 2 * w, 4);
    c.fillStyle = PAL.metalLo; c.fill('evenodd');
    c.clip('evenodd');
    // 면: 가운데 metal, 가장자리 쪽 명암
    c.beginPath(); c.roundRect(x0 + 3, y0 + 3, x1 - x0 - 8, y1 - y0 - 8, 8); c.roundRect(x0 + w - 3, y0 + w - 3, x1 - x0 - 2 * w + 8, y1 - y0 - 2 * w + 8, 4);
    c.fillStyle = PAL.metal; c.fill('evenodd');
    c.fillStyle = rgba(PAL.metalHi, 0.55);
    c.fillRect(x0, y0, x1 - x0, 7);                 // 바깥 윗면
    c.fillRect(x0, y0, 7, y1 - y0);                 // 바깥 왼면
    c.fillRect(x0 + w, y1 - w, x1 - x0 - 2 * w, 6); // 아래 멍에의 윗면(창 아래쪽)
    c.fillRect(x1 - w, y0 + w, 6, y1 - y0 - 2 * w);  // 오른 다리의 왼면(창 오른쪽)
    // 얇은 층 무늬: 멍에는 가로줄, 다리는 세로줄
    c.strokeStyle = rgba(PAL.metalLo, 0.45); c.lineWidth = 1.5;
    c.beginPath();
    for (let k = 1; k < 5; k++) {
      const d = k * w / 5;
      c.moveTo(x0 + d, y0 + d); c.lineTo(x1 - d, y0 + d);
      c.moveTo(x0 + d, y1 - d); c.lineTo(x1 - d, y1 - d);
      c.moveTo(x0 + d, y0 + d); c.lineTo(x0 + d, y1 - d);
      c.moveTo(x1 - d, y0 + d); c.lineTo(x1 - d, y1 - d);
    }
    c.stroke();
    c.restore();
  });
}

// =====================================================================================================
// 코일: 철심 다리(가운데 cx)를 7번 감은 무광 구리색 줄. 앞쪽 가닥만 보인다(뒤쪽은 다리에 가린다).
// grow 0..1: 위에서부터 감김이 하나씩 나타난다(갈라짐 동안).
// =====================================================================================================
const COPPER = mix(PAL.atom, PAL.wireHi, 0.35), COPPER_HI = mix(COPPER, '#FFFFFF', 0.22), COPPER_LO = PAL.wireLo;
export const coilY = i => lerp(TF.coil.y0, TF.coil.y1, i / (TF.coil.n - 1));
/** 감김 i 의 앞쪽 가닥이 x 에서 지나는 y. */
export const turnY = (i, cx, x) => coilY(i) + TF.coil.tilt - 2 * TF.coil.tilt * (x - (cx - TF.coil.half)) / (2 * TF.coil.half);
export function drawCoil(stage, cx, a = 1, grow = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, {n, half, tilt, w, y0, y1} = TF.coil;
  withAlpha(c, a, () => {
    // 감김을 잇는 뒤쪽 가닥의 끝(다리 양옆으로 살짝 보이는 부분)
    for (let i = 0; i < n; i++) {
      const q = clamp(grow * n - i); if (q <= 0) continue;
      const yc = coilY(i);
      withAlpha(c, q, () => {
        line(c, [[cx + half, yc - tilt], [cx + half - 4, yc - tilt + 20]], COPPER_LO, w - 3);
        line(c, [[cx - half, yc + tilt], [cx - half + 4, yc + tilt - 20]], COPPER_LO, w - 3);
      });
    }
    for (let i = 0; i < n; i++) {
      const q = clamp(grow * n - i); if (q <= 0) continue;
      const yc = coilY(i), A = [cx - half, yc + tilt], B = [cx + half, yc - tilt];
      withAlpha(c, q, () => {
        line(c, [A, B], COPPER_LO, w + 3);
        line(c, [A, B], COPPER, w - 1);
        line(c, [[A[0] + 3, A[1] - 3], [B[0] - 3, B[1] - 3]], COPPER_HI, 3);
      });
    }
    // 끌어낸 줄: 코일의 위·아래 끝이 전선으로 이어진다
    const top = TF.core.y0 - 10, bot = TF.core.y1 + 10;
    for (const [ya, yb] of [[top, y0 - 2], [y1 + 2, bot]]) { line(c, [[cx, ya], [cx, yb]], COPPER_LO, 12, {cap: 'butt'}); line(c, [[cx, ya], [cx, yb]], COPPER, 8, {cap: 'butt'}); }
  });
}

// =====================================================================================================
// 자기장 선(lit): 철심의 가운데 줄을 따라 도는 두 겹의 둥근 사각 고리. 흐르는 짧은 줄(점선)과 방향 꺾쇠.
//   B = 교류 박자의 세기(−1..1, 부호 = 방향). 줄의 밝기 ∝ |B|, 점선의 자리는 ∫B 로 앞뒤로 밀린다(disp), 꺾쇠는 B 의 부호.
//   reveal 0..1: 왼쪽 다리 가운데에서 시작해 양쪽으로 철심을 따라 번져 오른쪽 다리에서 만난다(한 번, 0.6초).
//   코일의 감김이 지나는 곳은 비운다(철심 속을 지나는 것으로 보이게).
// =====================================================================================================
const FIELD_PATHS = (() => {
  const {x0, y0, x1, y1, w} = TF.core, m = w / 2;
  return [-11, 11].map(d => rrPath(x0 + m + d, y0 + m + d, x1 - m - d, y1 - m - d, Math.max(6, 14 - d), (x0 + x1) / 2));
})();
function underCoil(x, y) {
  const {half} = TF.coil;
  for (const cx of [TF.L.x1, TF.R.x0]) {
    if (Math.abs(x - cx) > half + 2) continue;
    for (let i = 0; i < TF.coil.n; i++) if (Math.abs(y - turnY(i, cx, x)) < 10) return true;
  }
  return false;
}
/** 왼쪽 다리 가운데(y 865)의 s. */
const leftMidS = p => p.seg.left[0] + (p.box.y1 - p.box.r - 865);
export function drawField(stage, o = {}) {
  const B = o.B ?? 1, a = (o.a ?? 1), reveal = o.reveal ?? 1, disp = o.disp ?? 0;
  if (a <= 0.01 || reveal <= 0) return;
  const level = 0.28 + 0.72 * Math.abs(B);
  lit(stage, c => {
    c.save(); c.globalAlpha *= a * level; c.lineCap = 'round';
    for (const P of FIELD_PATHS) {
      const s0 = leftMidS(P), half = P.L / 2, per = 30, len = 16, step = 3;
      for (let k = -1; k < P.L / per + 1; k++) {
        const u0 = k * per + disp;
        for (let u = u0; u < u0 + len; u += step) {
          const s = ((u % P.L) + P.L) % P.L, dist = Math.min(Math.abs(s - s0), P.L - Math.abs(s - s0));
          if (dist > reveal * half) continue;
          const p = P.at(s), q = P.at(s + step);
          if (underCoil(p.x, p.y)) continue;
          for (const [col, lw] of [[PAL.warm, 3.2], [CORE(PAL.warm), 1.3]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
        }
      }
    }
    // 방향 꺾쇠: 위·아래 멍에 가운데와 두 다리의 틈 쪽(코일 밖) — |B| 로 나타났다 사라지며 반 주기마다 뒤집힌다
    const P = FIELD_PATHS[1], sgn = B >= 0 ? 1 : -1;
    for (const s of [P.seg.top1[0] + 5, P.seg.bottom[0] + (P.seg.bottom[1] - P.seg.bottom[0]) / 2, P.seg.right[0] + 30, P.seg.left[0] + 30]) {
      const p = P.at(s), s0 = leftMidS(P), dist = Math.min(Math.abs(s - s0), P.L - Math.abs(s - s0));
      if (dist > reveal * P.L / 2) continue;
      const tx = p.tx * sgn, ty = p.ty * sgn, h = 11;
      c.globalAlpha = a * Math.abs(B);
      const pts = [[p.x - tx * h - ty * h, p.y - ty * h + tx * h], [p.x, p.y], [p.x - tx * h + ty * h, p.y - ty * h - tx * h]];
      for (const [col, lw] of [[PAL.warm, 5], [CORE(PAL.warm), 2]]) line(c, pts, col, lw);
    }
    c.restore();
  });
}

// =====================================================================================================
// 에너지 흐름선(lit): 전선 바깥(띠 가장자리에서 16 px)을 따라 콘센트에서 전구로만 흐르는 짧은 줄. 화살촉 없음.
//   위 길: 콘센트 위 → 왼쪽 고리 윗변 바깥 → 왼쪽 코일 옆 → 틈을 건너 → 오른쪽 코일 옆 → 오른쪽 고리 윗변 바깥 → 전구 위.
//   아래 길: 위 길을 y 865 에 대해 뒤집은 것(아랫변).
//   세기 k(0..1)는 밝기에 곱한다(교류의 전력 ∝ cos² — 부르는 쪽이 정한다). 빠르기 70 px/s(t 만의 함수).
// =====================================================================================================
function polyPath(pieces) {
  const pts = [];
  for (const p of pieces) {
    if (p.arc) { const [cx, cy, r, a0, a1] = p.arc, n = 14; for (let i = 0; i <= n; i++) { const th = lerp(a0, a1, i / n); pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]); } }
    else pts.push(p);
  }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1];
  const at = s => {
    s = clamp(s, 0, L); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const q = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return [lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)];
  };
  return {L, at, pts};
}
const ENERGY = (() => {
  const o = TF.out, rr = TF.L.r, R = rr + o, H = Math.PI / 2, PI = Math.PI;
  const yT = TF.L.y0 - o, xA = TF.L.x0 - o, xB = TF.L.x1 + o, xC = TF.R.x0 - o, xD = TF.R.x1 + o;
  const top = polyPath([
    [xA, 795], [xA, TF.L.y0 + rr], {arc: [TF.L.x0 + rr, TF.L.y0 + rr, R, PI, PI + H]}, [TF.L.x1 - rr, yT], {arc: [TF.L.x1 - rr, TF.L.y0 + rr, R, -H, 0]},
    [xB, 762], [xC, 762], [xC, TF.R.y0 + rr], {arc: [TF.R.x0 + rr, TF.R.y0 + rr, R, PI, PI + H]}, [TF.R.x1 - rr, yT], {arc: [TF.R.x1 - rr, TF.R.y0 + rr, R, -H, 0]}, [xD, 800],
  ]);
  const flip = pp => polyPath(pp.pts.map(([x, y]) => [x, 1730 - y]));
  return [top, flip(top)];
})();
export const energyRoutes = () => ENERGY;
/**
 * 에너지의 흐름(lit). 길마다 흐린 실 한 줄(흐름의 길) + 그 위를 흐르는 빛줄(꼬리는 가늘고 흐리고 머리는 굵고 밝다 — 화살촉 없이
 * 흐르는 쪽이 읽힌다). 필치는 wave.mjs 의 실과 같다. o: {routes, a, k(세기 0..1), reveal(0..1, 출발점부터 번짐), per, len, v}
 */
export function drawEnergy(stage, t, o = {}) {
  const a = o.a ?? 1, k = o.k ?? 1, reveal = o.reveal ?? 1; if (a <= 0.01) return;
  const per = o.per ?? 132, len = o.len ?? 64, v = o.v ?? 70, N = 9, END = 36;
  lit(stage, c => {
    c.save(); const g0 = c.globalAlpha * a * (0.5 + 0.5 * k);
    for (const P of (o.routes || ENERGY)) {
      const lim = reveal * P.L; if (lim < 2) continue;
      const th = []; for (let u = 0; u < lim; u += 8) th.push(P.at(u)); th.push(P.at(lim));
      strand(c, th, 1.6, 0.3, g0);
      const off = ((t * v) % per + per) % per;
      for (let u = off - per; u < P.L; u += per) for (let i = 0; i < N; i++) {
        const u0 = Math.max(0, u + len * i / N), u1 = Math.min(P.L, u + len * (i + 1) / N, lim); if (u1 <= u0 + 0.5) continue;
        const q = (i + 1) / N, e = smooth(u1 / END) * smooth((P.L - u0) / END);          // 길의 두 끝에서는 스르르
        strand(c, [P.at(u0), P.at((u0 + u1) / 2), P.at(u1)], 1.3 + 3 * q, q * q * e, g0, i === N - 1 ? 'round' : 'butt');
      }
    }
    c.restore();
  });
}

// =====================================================================================================
// 보완 1(PLAN 8-C-3): s22 의 큰 고리 위 — 에너지 흐름 넷, 전기장 선(윗전선 ↔ 아랫전선), 자기장 고리(전선을 감쌈). 모두 lit.
// 방향: 전자가 시계 방향으로 밀릴 때 윗전선이 −, 아랫전선이 + 라 전기장은 아래 → 위. 두 전선 사이의 자기장은 화면 밖으로 나오는 쪽.
//   E × B 는 콘센트 → 전구(오른쪽). 교류에서는 E·B 가 함께 뒤집혀 에너지의 방향은 그대로다.
// =====================================================================================================
/** 큰 고리의 에너지 길 넷: 위쪽 반(콘센트 위 끝 s 2047 → 스위치 → 전구 위 끝 s 697)·아래쪽 반(콘센트 아래 끝 s 1923 → 아랫변 → 전구 아래 끝 s 813)
 *  × 전선 바깥·안쪽(±TF.out = ±43 px). LOOP.at 은 s 를 한 바퀴로 감아 준다(닫힌 길). */
export const LOOP_ENERGY = (() => {
  const out = [], U = 1110;
  for (const off of [TF.out, -TF.out]) for (const top of [true, false]) {
    const pts = [];
    for (let u = 0; u <= U + 1e-6; u += 6) { const p = LOOP.at(top ? 2047 + u : 1923 - u); pts.push([p.x + p.nx * off, p.y + p.ny * off]); }
    out.push(polyPath(pts));
  }
  return out;
})();

export const FV = {ex: [270, 370, 470, 570, 670], ey0: 612, ey1: 1118, rx: [420, 520, 620, 720], ring: {a: 13, b: 49, a2: 20, b2: 68}, wireY: [560, 1170]};
/** 작은 꺾쇠(끝 (x, y) 이 (dx, dy) 쪽을 가리킨다). */
function chevron(c, x, y, dx, dy, h, w, a, g0) { strand(c, [[x - dx * h - dy * h, y - dy * h + dx * h], [x, y], [x - dx * h + dy * h, y - dy * h - dx * h]], w, a, g0); }
/** 전기장 선(lit): 윗전선과 아랫전선을 잇는 가는 실 다섯 + 선마다 작은 꺾쇠 하나. 전선 가까이는 밝고 가운데는 흐리다(장은 전선 가까이에서 세다).
 *  E = 교류 박자(−1..1, + 면 위쪽을 가리킴). reveal: 콘센트 쪽부터 하나씩. */
export function drawELines(stage, o = {}) {
  const a = o.a ?? 1, E = o.E ?? 1, reveal = o.reveal ?? 1; if (a <= 0.01 || reveal <= 0) return;
  const lv = 0.3 + 0.7 * Math.abs(E), d = E >= 0 ? -1 : 1, ym = (FV.ey0 + FV.ey1) / 2, hh = (FV.ey1 - FV.ey0) / 2, M = 44;
  lit(stage, c => {
    c.save(); const g0 = c.globalAlpha;
    FV.ex.forEach((x0, i) => {
      const q = clamp(reveal * (FV.ex.length + 1) - i); if (q <= 0) return;
      const X = y => x0 + (x0 - 470) * 0.07 * (1 - ((y - ym) / hh) ** 2);          // 바깥 선일수록 조금 휜다
      const P = k => { const y = lerp(FV.ey0, FV.ey1, k / M); return [X(y), y]; };
      for (let k = 0; k < M; k += 2) {
        const u = Math.abs((k + 1) / M * 2 - 1);                                     // 0 = 가운데 … 1 = 전선
        strand(c, [P(k), P(k + 1), P(k + 2)], 1.9, a * q * lv * (0.3 + 0.7 * u ** 1.5), g0, 'butt');
      }
      const yc = ym + (i % 2 ? 160 : -160);
      chevron(c, X(yc), yc, 0, d, 8, 2.4, a * q * Math.abs(E), g0);
    });
    c.restore();
  });
}
/** 자기장 고리(lit): 윗전선·아랫전선을 감싸는 가는 타원 고리 넷씩(안쪽 고리 + 더 흐린 바깥 고리). 전선 뒤로 도는 쪽(왼쪽 반 가운데 전선 폭 안)은
 *  그리지 않고, 뒤쪽 반은 앞쪽보다 흐리다. B = 교류 박자(−1..1). 앞쪽(오른쪽 반) 가운데의 작은 꺾쇠: B ≥ 0 일 때 윗전선은 위, 아랫전선은 아래
 *  (전자가 시계 방향으로 갈 때의 오른손 법칙). */
export function drawRings(stage, o = {}) {
  const a = o.a ?? 1, B = o.B ?? 1, reveal = o.reveal ?? 1; if (a <= 0.01 || reveal <= 0) return;
  const lv = 0.3 + 0.7 * Math.abs(B), R = FV.ring, N = 56;
  lit(stage, c => {
    c.save(); const g0 = c.globalAlpha;
    FV.wireY.forEach((yw, wi) => FV.rx.forEach((xr, i) => {
      const q = clamp(reveal * (FV.rx.length + 1) - i); if (q <= 0) return;
      for (const [ra, rb, w, ka] of [[R.a2, R.b2, 1.5, 0.4], [R.a, R.b, 2.1, 1]]) for (const front of [false, true]) {
        let run = []; const flush = () => { strand(c, run, w, a * q * lv * ka * (front ? 1 : 0.5), g0); run = []; };
        for (let k = 0; k <= N; k++) {
          const th = TAU * k / N, dx = ra * Math.cos(th), dy = rb * Math.sin(th);
          if ((dx >= -1e-6) !== front || (!front && Math.abs(dy) < 31)) { flush(); continue; }
          run.push([xr + dx, yw + dy]);
        }
        flush();
      }
      const d = (wi === 0 ? -1 : 1) * (B >= 0 ? 1 : -1);
      chevron(c, xr + R.a, yw, 0, d, 6.5, 2.2, a * q * Math.abs(B), g0);
    }));
    c.restore();
  });
}

// =====================================================================================================
// 무선 충전 판(옆에서 본 도식): 아래 충전판(무광 납작한 판 + 코일 단면), 위 휴대전화(무광 둥근 사각 + 코일 단면), 사이의 틈,
//   두 코일을 잇는 같은 난색 자기장 선(lit, 교류 박자 B). box = {x0, y0, x1, y1}. 이름표는 부르는 쪽이.
// =====================================================================================================
export const WL = {x0: 290, y0: 352, x1: 790, y1: 512, phone: {x0: 470, x1: 742, y0: 392, y1: 424}, pad: {x0: 452, x1: 760, y0: 466, y1: 496}};
export function drawWireless(stage, o = {}) {
  const a = o.a ?? 1, B = o.B ?? 1, k = o.k ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, {phone: ph, pad} = WL, cx = (ph.x0 + ph.x1) / 2, yc = (ph.y1 + pad.y0) / 2;
  unlitRect(stage, WL.x0, WL.y0, WL.x1 - WL.x0, WL.y1 - WL.y0, a);
  withAlpha(c, a, () => rect(c, WL.x0, WL.y0, WL.x1 - WL.x0, WL.y1 - WL.y0, 16, rgba('#141416', 0.84), rgba(PAL.border, 0.9), 2));
  // 자기장 선: 두 코일을 함께 꿰는 고리(가운데를 위아래로 지나 양옆으로 돈다). 몸통이 그 위를 덮어 '속을 지나는' 것으로 보인다.
  const lv = 0.28 + 0.72 * Math.abs(B);
  if (k > 0.01) lit(stage, cc => {
    cc.save(); cc.globalAlpha *= a * lv * k; cc.lineCap = 'round';
    for (const [rx, ry] of [[40, 50], [74, 56], [108, 62]])
      for (const [col, lw] of [[PAL.warm, 4], [CORE(PAL.warm), 1.5]]) {
        cc.strokeStyle = col; cc.lineWidth = lw; cc.setLineDash([12, 9]); cc.lineDashOffset = -(o.disp ?? 0);
        cc.beginPath(); cc.ellipse(cx, yc, rx, ry, 0, 0, TAU); cc.stroke();
      }
    cc.setLineDash([]); cc.restore();
  });
  withAlpha(c, a, () => {
    rect(c, pad.x0, pad.y0, pad.x1 - pad.x0, pad.y1 - pad.y0, 12, PAL.metalLo);                     // 충전판
    rect(c, pad.x0 + 4, pad.y0 + 2, pad.x1 - pad.x0 - 8, 7, 4, rgba(PAL.metal, 0.9));
    rect(c, ph.x0, ph.y0, ph.x1 - ph.x0, ph.y1 - ph.y0, 10, mix(PAL.metalLo, '#000000', 0.25));    // 휴대전화(옆모습)
    rect(c, ph.x0 + 4, ph.y0 + 2, ph.x1 - ph.x0 - 8, 6, 3, rgba(PAL.metal, 0.75));
    // 코일 단면(납작하게 감은 줄을 옆에서 본 작은 덩어리, 양쪽 넷씩)
    for (const y of [pad.y0 + 12, ph.y1 - 9])
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
        const x = cx + sx * (34 + i * 16);
        circle(c, x, y, 6.5, COPPER_LO); circle(c, x - 1, y - 1, 4.8, COPPER);
      }
  });
  unlitRect(stage, pad.x0, pad.y0, pad.x1 - pad.x0, pad.y1 - pad.y0, a);
  unlitRect(stage, ph.x0, ph.y0, ph.x1 - ph.x0, ph.y1 - ph.y0, a);
}

// =====================================================================================================
// ac 의 '1초 띠' 계기: 0초 ─ 1초 사이에 사인 물결 60개(실제 1초 = 60번 왕복), 지금 자리를 가리키는 바늘,
//   지나온 물결은 한색, 앞은 흐린 회색. 위에 "왔다 갔다 N번". 화면은 60배 느리게 — 바늘 8 px/s = 물결 하나/초 = 고리의 떨림 1 Hz.
//   elapsed = 교류가 시작된 뒤의 화면 초(0 이하이면 바늘이 0초에 멈춤).
// =====================================================================================================
export const BAND = {x: 200, y: 618, w: 535, h: 172, wx0: 232, wx1: 712, wy: 708, amp: 18};   // 고리 안쪽 위(콘센트 이름표 y 865 와 겹치지 않게)
export function drawSecondBand(stage, elapsed, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, {x, y, w, h, wx0, wx1, wy, amp} = BAND, per = (wx1 - wx0) / 60;
  const e = Math.max(0, elapsed), nx = Math.min(wx1, wx0 + per * e), n = Math.min(60, Math.floor(e));
  unlitRect(stage, x, y, w, h, a);
  withAlpha(c, a, () => {
    rect(c, x, y, w, h, 16, rgba('#141416', 0.84), rgba(PAL.border, 0.9), 2);
    uText(stage, '왔다 갔다', x + 24, y + 34, {size: 28, weight: 700, color: PAL.muted});
    uText(stage, `${n}번`, x + 24 + stage.measure('왔다 갔다 ', {size: 28, weight: 700}), y + 34, {size: 28, weight: 700, color: PAL.coolHi});
    uText(stage, '실제 1초 = 60번', x + w - 24, y + 34, {size: 28, weight: 500, color: PAL.muted, align: 'right'});
    // 물결: 앞(아직)은 흐린 회색, 지나온 곳은 한색
    const wave = (xa, xb) => { const pts = []; for (let xx = xa; xx <= xb + 0.01; xx += 1) pts.push([xx, wy - amp * Math.sin(TAU * (xx - wx0) / per)]); return pts; };
    line(c, wave(wx0, wx1), rgba(PAL.grey, 0.9), 2);
    if (nx > wx0 + 0.5) line(c, wave(wx0, nx), PAL.cool, 3);
    const ya = wy + amp + 12;
    line(c, [[wx0, ya], [wx1, ya]], rgba(PAL.line, 0.6), 2);
    for (const xx of [wx0, wx1]) line(c, [[xx, ya - 6], [xx, ya + 6]], rgba(PAL.line, 0.8), 2);
    uText(stage, '0초', wx0, ya + 28, {size: 28, weight: 700, color: PAL.ink, align: 'center'});
    uText(stage, '1초', wx1, ya + 28, {size: 28, weight: 700, color: PAL.ink, align: 'center'});
    // 바늘
    line(c, [[nx, wy - amp - 12], [nx, wy + amp + 12]], PAL.coolHi, 3);
    circle(c, nx, wy - amp * Math.sin(TAU * (nx - wx0) / per), 6, PAL.coolHi);
  });
}
