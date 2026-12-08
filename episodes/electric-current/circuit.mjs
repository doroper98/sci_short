// 88 전류 — 회로 무대(PLAN.md 2-2·2-3절). 작업자 A 가 쓰고 B·C 가 가져다 쓴다 — 내보내는 이름과 인자는 바꾸지 않는다(더하기만).
// 무대 하나: 회로 고리(건전지 — 스위치 — 전구)와 전선 속을 꽉 채운 전자 점. 카메라는 움직이지 않는다.
// 길의 좌표 s(px): 스위치 오른쪽 접점 (330, 560) 이 0, 시계 방향(전자가 가는 방향)으로 늘어난다. L = 2460 에서 한 바퀴.
// 방향: 건전지 위가 −, 아래가 +. 전자와 '전자를 미는 힘' 화살표는 시계 방향(dir = +1).
// 빛나는 것(lit): 앞머리·힘 화살표, 켜진 필라멘트, 빛살. 전자·전선·전지·스위치·빛 웅덩이·이름표는 무광.
// 모든 함수는 t 만의 함수(누적 상태·Math.random 없음). 흩음·위상은 kit 의 rand(i) 같은 결정적 난수로.
import {PAL, CORE, W, so, uText, unlitRect, electronDot, tracerRing, rgba, mix, clamp, lerp, smooth, line, circle, rect, withAlpha, lit} from './kit.mjs';
import {ensureGain} from '../../pipeline/render/index.mjs';
import {waveHead, fieldThreads} from './wave.mjs';

const TAU = Math.PI * 2;
const rnd = i => { const a = Math.sin(i * 127.1 + 311.7) * 43758.5453; return a - Math.floor(a); };
const ease = q => { q = clamp(q); return q * q * (3 - 2 * q); };

export const G = {x0: 130, x1: 810, y0: 560, y1: 1170, r: 70, band: 54, L: 2460,
  sw:   {x0: 250, x1: 330, y: 560},
  bulb: {x: 810, y: 865, R: 58},
  bat:  {x: 130, y: 865, w: 78, h: 210},
  PX_PER_M: 755 / 3};
/** 전구 속 필라멘트의 가운데(돋보기의 from 으로 쓴다). */
export const FIL = {x: 810, y: 872};
/** 고리의 기본 빈 구간(s): 스위치 틈, 건전지, 전구. */
export const GAPS = [[2380, 2460], [1880, 2090], [697, 813]];
export const S_BULB = 755, S_BAT = 1985, S_SW_L = 2380;

// ---------------------------------------------------------------------------------------------------
// 길
// ---------------------------------------------------------------------------------------------------
/**
 * 둥근 모서리 다각형 길 → {L, at(s), closed}. s = 0 은 pts[0] 모서리를 막 벗어난 곳(열린 길이면 pts[0]).
 * o.s0 를 주면 그만큼 출발점을 옮긴다(at(s) = 기본 길의 at(s + s0)).
 * 법선 n 은 닫힌 길이면 바깥쪽, 열린 길이면 진행 방향의 왼쪽(화면에서 (ty, −tx)).
 */
export function makePath(pts, {r = 50, closed = true, s0 = 0} = {}) {
  const n = pts.length, segs = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const orient = closed ? (area >= 0 ? 1 : -1) : 1;
  const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const corner = i => {   // 모서리 i 의 둥근 호: {A(들어오는 접점), B(나가는 접점), c, r, a0, sweep}
    const p = pts[i], pp = pts[(i - 1 + n) % n], pn = pts[(i + 1) % n];
    const d1 = unit(pp, p), d2 = unit(p, pn);
    const cr = d1[0] * d2[1] - d1[1] * d2[0], dt = clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1), phi = Math.acos(dt);
    if (phi < 1e-4) return {A: p, B: p, arc: null};
    const tl = r * Math.tan(phi / 2), A = [p[0] - d1[0] * tl, p[1] - d1[1] * tl], B = [p[0] + d2[0] * tl, p[1] + d2[1] * tl];
    const sg = cr > 0 ? 1 : -1, nrm = [-d1[1] * sg, d1[0] * sg], c = [A[0] + nrm[0] * r, A[1] + nrm[1] * r];
    return {A, B, arc: {c, r, a0: Math.atan2(A[1] - c[1], A[0] - c[0]), sweep: sg * phi, len: r * phi}};
  };
  if (closed) {
    const C = pts.map((_, i) => corner(i));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      segs.push({kind: 'line', a: C[i].B, b: C[j].A});
      if (C[j].arc) segs.push({kind: 'arc', ...C[j].arc});
    }
  } else {
    let prev = pts[0];
    for (let i = 1; i < n - 1; i++) { const c = corner(i); segs.push({kind: 'line', a: prev, b: c.A}); if (c.arc) segs.push({kind: 'arc', ...c.arc}); prev = c.B; }
    segs.push({kind: 'line', a: prev, b: pts[n - 1]});
  }
  let L = 0;
  for (const g of segs) { g.s = L; g.len = g.kind === 'line' ? Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) : g.len; L += g.len; }
  const at = s => {
    let u = s + s0;
    if (closed) u = ((u % L) + L) % L; else u = clamp(u, 0, L);
    let g = segs[segs.length - 1];
    for (const x of segs) if (u < x.s + x.len) { g = x; break; }
    const q = g.len > 0 ? (u - g.s) / g.len : 0;
    let x, y, tx, ty;
    if (g.kind === 'line') {
      x = lerp(g.a[0], g.b[0], q); y = lerp(g.a[1], g.b[1], q);
      const l = g.len || 1; tx = (g.b[0] - g.a[0]) / l; ty = (g.b[1] - g.a[1]) / l;
    } else {
      const a = g.a0 + g.sweep * q, sg = Math.sign(g.sweep);
      x = g.c[0] + g.r * Math.cos(a); y = g.c[1] + g.r * Math.sin(a); tx = -Math.sin(a) * sg; ty = Math.cos(a) * sg;
    }
    return {x, y, tx, ty, nx: ty * orient, ny: -tx * orient};
  };
  return {L, at, closed};
}

const BASE = makePath([[G.x0, G.y0], [G.x1, G.y0], [G.x1, G.y1], [G.x0, G.y1]], {r: G.r});
const K = BASE.L / G.L;   // 2459.8 / 2460 — 표의 s 값(정수)을 그대로 쓰도록 아주 조금 늘인다
/** 고리 길: {L: 2460, at(s), closed: true, gaps}. */
export const LOOP = {L: G.L, closed: true, gaps: GAPS, at: s => BASE.at(130 + s * K)};
/** 중심선의 점, 접선(시계 방향), 바깥쪽 법선. s 는 mod L. */
export function at(s) { return LOOP.at(s); }

const norm = (s, L) => ((s % L) + L) % L;
/** 빈 구간을 뺀 보이는 구간들 [[a, b], …] (0..L). */
function visible(L, gaps, closed = true) {
  const cut = [];
  for (const [a0, b0] of gaps || []) {
    if (b0 - a0 >= L) return [];
    if (!closed) { cut.push([Math.max(0, a0), Math.min(L, b0)]); continue; }
    const a = norm(a0, L), b = a + (b0 - a0);
    if (b <= L) cut.push([a, b]); else { cut.push([a, L]); cut.push([0, b - L]); }
  }
  cut.sort((p, q) => p[0] - q[0]);
  const out = []; let x = 0;
  for (const [a, b] of cut) { if (a > x) out.push([x, a]); x = Math.max(x, b); }
  if (x < L) out.push([x, L]);
  // 닫힌 길에서 끝과 처음이 이어지면 하나로
  if (closed && out.length > 1 && out[0][0] === 0 && out[out.length - 1][1] === L) { const f = out.shift(); out[out.length - 1] = [out[out.length - 1][0], L + f[1]]; }
  return out;
}
const inGaps = (s, L, gaps) => { const u = norm(s, L); for (const [a0, b0] of gaps) { const a = norm(a0, L), b = a + (b0 - a0); if ((u >= a && u <= b) || (u + L >= a && u + L <= b)) return true; } return false; };
/** 길 위 [a, b] 를 step px 간격의 점으로. off = 법선 쪽으로 옮긴 거리(함수면 (p) => px). */
function samplePts(path, a, b, step = 6, off = 0) {
  const n = Math.max(2, Math.ceil((b - a) / step) + 1), pts = [];
  for (let i = 0; i < n; i++) {
    const p = path.at(a + (b - a) * i / (n - 1)), o = typeof off === 'function' ? off(p) : off;
    pts.push([p.x + p.nx * o, p.y + p.ny * o]);
  }
  return pts;
}
const strokePts = (c, pts, col, w, cap = 'butt') => {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke();
};
const LIGHT = [-0.6, -0.8];   // 빛이 오는 쪽(왼쪽 위) — 관의 명암
const towardLight = k => p => k * (p.nx * LIGHT[0] + p.ny * LIGHT[1]);

// ---------------------------------------------------------------------------------------------------
// 전선
// ---------------------------------------------------------------------------------------------------
/** 전선 띠. o: {path(기본 = 고리), mode: 'wire'|'road'|'pipe', alpha, gaps, flow(pipe 의 흐름 위상 px), lane(road 차선의 알파 배수, 기본 1)} */
export function drawWire(stage, o = {}) {
  const path = o.path || LOOP, a = o.alpha ?? 1; if (a <= 0.01) return;
  const gaps = o.gaps || (path === LOOP ? GAPS : []), mode = o.mode || 'wire', c = stage.ctx, B = G.band;
  const runs = visible(path.L, gaps, path.closed !== false);
  withAlpha(c, a, () => {
    for (const [s0, s1] of runs) {
      const mid = samplePts(path, s0, s1, 6);
      if (mode === 'road') {
        strokePts(c, mid, mix(PAL.plate, PAL.grey, 0.4), B);   // PLAN 은 0.25 — 바탕과 거의 같아 길이 안 보여 0.4
        const lane = o.lane ?? 1;
        if (lane > 0.01) { c.save(); c.setLineDash([22, 18]); c.lineDashOffset = s0; strokePts(c, mid, `rgba(255,255,255,${0.5 * clamp(lane)})`, 3); c.restore(); }
      } else {
        strokePts(c, mid, PAL.wireLo, B);
        strokePts(c, samplePts(path, s0, s1, 6, towardLight(3)), PAL.wire, B - 10);
        strokePts(c, samplePts(path, s0, s1, 6, towardLight(14)), PAL.wireHi, 14);
        if (mode === 'pipe') {
          strokePts(c, mid, rgba(PAL.wireLo, 0.9), B - 12);
          strokePts(c, mid, rgba(mix(PAL.cool, PAL.grey, 0.45), 0.55), B - 14);
          c.save(); c.setLineDash([40, 60]); c.lineDashOffset = s0 - (o.flow || 0);
          strokePts(c, mid, rgba(PAL.coolHi, 0.3), 10, 'round'); c.restore();
        }
      }
    }
  });
}

// ---------------------------------------------------------------------------------------------------
// 전자
// ---------------------------------------------------------------------------------------------------
const ROWS = [-17, 0, 17], STEP = 15, TRACER_S0 = 14;
const elecCache = new Map();
/** 길 하나의 전자 목록(결정적): {s0, row, lat, ds, ph1, ph2, w1, w2, tracer} */
function electronsOf(path) {
  if (elecCache.has(path)) return elecCache.get(path);
  const L = path.L, n = Math.floor(L / STEP), out = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const id = r * 10007 + i, centre = r === 1;
    const s0 = centre ? TRACER_S0 + i * STEP : TRACER_S0 - STEP / 2 + i * STEP;
    const tracer = centre && i === 0;
    out.push({s0, lat: ROWS[r] + (tracer ? 0 : (rnd(id) - 0.5) * 6), ds: tracer ? 0 : (rnd(id + 0.31) - 0.5) * 6,
      ph1: rnd(id + 0.57) * TAU, ph2: rnd(id + 0.83) * TAU, ph3: rnd(id + 0.13) * TAU, w1: 5 + 4 * rnd(id + 0.71), w2: 7 + 5 * rnd(id + 0.92), tracer});
  }
  elecCache.set(path, out);
  return out;
}
const JIT = 3;
function elecPos(path, e, t, shift, jitter) {
  const sh = typeof shift === 'function' ? shift(e.s0) : shift;
  const s = e.s0 + e.ds + sh, p = path.at(s);
  const j = JIT * jitter, u = j * (0.6 * Math.sin(t * e.w1 + e.ph1) + 0.4 * Math.sin(t * e.w2 + e.ph2)), v = j * (0.6 * Math.sin(t * e.w2 * 0.83 + e.ph3) + 0.4 * Math.sin(t * e.w1 * 1.21 + e.ph1));
  return {s, x: p.x + p.tx * u + p.nx * (e.lat + v), y: p.y + p.ty * u + p.ny * (e.lat + v)};
}
/** 전자 점. o: {path, t, shift: 숫자 | (s0 => px), jitter: 0..1, alpha, hide, tracer: 0..1, r, col, hot: 숫자 | (s0 => 0..1)(방금 밀린 정도)} */
export function drawElectrons(stage, o = {}) {
  const path = o.path || LOOP, a = o.alpha ?? 1; if (a <= 0.01) return;
  const hide = o.hide || (path === LOOP ? GAPS : []), t = o.t ?? 0, shift = o.shift ?? 0, jit = o.jitter ?? 1, r = o.r ?? 5.5, c = stage.ctx, hot = o.hot ?? 0;
  let tr = null;
  for (const e of electronsOf(path)) {
    const q = elecPos(path, e, t, shift, jit);
    if (path.closed === false ? (q.s < 0 || q.s > path.L) : false) continue;
    if (e.tracer) tr = q;   // 추적 고리는 전구·전지 속(빈 구간)에 들어가도 그린다 — 점만 감춘다
    if (inGaps(q.s, path.L, hide)) continue;
    const h = hot ? clamp(typeof hot === 'function' ? hot(e.s0) : hot) : 0;   // 방금 밀린 전자: 조금 크고 밝은 한색(무광)
    if (h > 0.02) electronDot(c, q.x, q.y, r * (1 + 0.3 * h), a, mix(o.col || PAL.cool, PAL.coolHi, 0.85 * h));
    else electronDot(c, q.x, q.y, r, a, o.col);
  }
  if (tr && (o.tracer ?? 1) > 0.01) tracerRing(c, tr.x, tr.y, 13, a * (o.tracer ?? 1));
}
/** 추적 전자의 지금 자리 {x, y, s}. t 를 주면 떨림까지(drawElectrons 와 같은 자리), 없으면 떨림 없는 자리. */
export function tracerXY(shift = 0, path = LOOP, t = null) {
  const e = electronsOf(path || LOOP).find(x => x.tracer);
  return elecPos(path || LOOP, e, t ?? 0, shift, t == null ? 0 : 1);
}

// ---------------------------------------------------------------------------------------------------
// 건전지 · 콘센트 · 스위치 · 전구 · 빛 웅덩이
// ---------------------------------------------------------------------------------------------------
/** o: {kind: 'dc'|'ac', k(dc→ac 섞임 0..1), alpha, x, y} */
export function drawBattery(stage, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, x = o.x ?? G.bat.x, y = o.y ?? G.bat.y, w = G.bat.w, h = G.bat.h;
  const k = o.kind === 'ac' ? 1 : clamp(o.k ?? 0);
  const ink = (s, yy, al) => uText(stage, s, x, yy, {role: 'display', size: 34, weight: 700, color: PAL.ink, align: 'center', alpha: al});
  if (k < 0.99) withAlpha(c, a * (1 - k), () => {
    const x0 = x - w / 2, y0 = y - h / 2;
    rect(c, x - 13, y0 + h - 2, 26, 12, 3, PAL.metalLo);                     // + 쪽 꼭지(아래)
    rect(c, x0, y0, w, h, 12, PAL.metalLo);
    rect(c, x0, y0, w * 0.62, h, 12, PAL.metal);
    rect(c, x0 + 6, y0 + 8, 10, h - 16, 5, rgba(PAL.metalHi, 0.55));
    c.save(); c.beginPath(); c.roundRect(x0, y0, w, h, 12); c.clip();
    c.fillStyle = 'rgba(14,14,17,0.55)'; c.fillRect(x0, y0, w, h * 0.25);  // 위쪽 1/4 은 더 어두운 띠(− 쪽)
    c.restore();
    c.strokeStyle = rgba('#000000', 0.35); c.lineWidth = 2; c.beginPath(); c.roundRect(x0, y0, w, h, 12); c.stroke();
    ink('−', y0 + h * 0.125 + 2, 1);
    ink('+', y0 + h - 30, 1);
  });
  if (k > 0.01) withAlpha(c, a * k, () => {
    const R = 60;
    circle(c, x + 3, y + 4, R, rgba('#000000', 0.35));
    circle(c, x, y, R, mix(PAL.metal, PAL.plate, 0.35));
    circle(c, x - 6, y - 7, R * 0.86, mix(PAL.metalHi, PAL.plate, 0.45));
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.strokeStyle = rgba('#000000', 0.4); c.lineWidth = 2; c.stroke();
    for (const dx of [-20, 20]) {   // 둥근 구멍 둘(220 V 콘센트 꼴)
      circle(c, x + dx, y, 9, '#141416');
      c.beginPath(); c.arc(x + dx, y, 13, 0, TAU); c.strokeStyle = rgba('#000000', 0.35); c.lineWidth = 1.5; c.stroke();
    }
  });
}

/** k: 0 열림 … 1 닫힘 */
export function drawSwitch(stage, k, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, {x0, x1, y} = G.sw, ang = -32 * (1 - ease(k)) * Math.PI / 180, len = 86;
  const ex = x0 + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  withAlpha(c, a, () => {
    circle(c, x1, y, 11, PAL.metalLo); circle(c, x1 - 2, y - 2, 7, PAL.metalHi);
    line(c, [[x0, y + 3], [ex, ey + 3]], rgba('#000000', 0.4), 13);
    line(c, [[x0, y], [ex, ey]], PAL.metalLo, 12);
    line(c, [[x0 + Math.cos(ang - 1.57) * 3, y + Math.sin(ang - 1.57) * 3], [ex + Math.cos(ang - 1.57) * 3, ey + Math.sin(ang - 1.57) * 3]], PAL.metal, 6);
    circle(c, x0, y, 13, PAL.metalLo); circle(c, x0 - 2, y - 2, 9, PAL.metal);
  });
}

/** 전구 둘레가 밝아짐(무광 — lit 밖). level 0..1. o: {x, y, r(기본 480), a0(가운데 알파, 기본 0.30)} */
export function lightPool(stage, level, o = {}) {
  const lv = clamp(level); if (lv <= 0.005) return;
  const c = stage.ctx, x = o.x ?? G.bulb.x, y = o.y ?? G.bulb.y, r = o.r ?? 480, a0 = (o.a0 ?? 0.30) * lv;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,214,170,${a0})`); g.addColorStop(0.35, `rgba(255,214,170,${a0 * 0.567})`);
  g.addColorStop(0.69, `rgba(255,214,170,${a0 * 0.267})`); g.addColorStop(1, 'rgba(255,214,170,0)');
  c.save(); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
}

function filamentPts(x, y) {
  const pts = [[x - 26, y]];
  for (let i = 1; i <= 7; i++) pts.push([x - 26 + i * 52 / 8, y + (i % 2 ? -8 : 8)]);
  pts.push([x + 26, y]);
  return pts;
}
/** 전구. level 0..1. o: {x, y, rays: 0..1(기본 = level, 0.05 미만이면 없음), alpha} */
export function drawBulb(stage, level, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, x = o.x ?? G.bulb.x, y = o.y ?? G.bulb.y, R = G.bulb.R, lv = clamp(level), fy = y + (FIL.y - G.bulb.y);
  const fil = filamentPts(x, fy);
  withAlpha(c, a, () => {
    rect(c, x - 16, y - R - 9, 32, 16, 3, PAL.metalLo); rect(c, x - 16, y - R - 9, 20, 16, 3, PAL.metal);
    rect(c, x - 16, y + R - 7, 32, 16, 3, PAL.metalLo); rect(c, x - 16, y + R - 7, 20, 16, 3, PAL.metal);
    circle(c, x, y, R, 'rgba(20,20,24,0.85)');
    // 받침선: 위 꼭지 → 필라멘트 왼끝, 아래 꼭지 → 오른끝
    line(c, [[x - 6, y - R + 4], [x - 26, fy]], rgba(PAL.metalHi, 0.8), 2);
    line(c, [[x + 6, y + R - 4], [x + 26, fy]], rgba(PAL.metalHi, 0.8), 2);
    line(c, fil, PAL.metalLo, 3);
  });
  // 켜진 전구: 유리 안쪽이 빛난다(lit — 방사형, 유리 밖으로 후광은 그리지 않는다) + 밝은 심의 필라멘트
  if (lv > 0.005) lit(stage, cc => {
    cc.save(); cc.globalAlpha *= a;
    const g = cc.createRadialGradient(x, fy, 0, x, fy, R - 2);
    g.addColorStop(0, `rgba(255,232,200,${0.80 * lv})`); g.addColorStop(0.6, `rgba(255,170,90,${0.55 * lv})`); g.addColorStop(1, `rgba(255,122,34,${0.30 * lv})`);
    cc.beginPath(); cc.arc(x, y, R - 2, 0, TAU); cc.fillStyle = g; cc.fill();
    cc.globalAlpha *= lv;
    line(cc, fil, PAL.warm, 5); line(cc, fil, CORE(PAL.warm), 2);
    cc.restore();
  });
  withAlpha(c, a, () => {
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.strokeStyle = mix(PAL.glass, PAL.warmHi, 0.5 * lv); c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.arc(x, y, R - 9, -2.5, -1.7); c.strokeStyle = rgba(PAL.glass, 0.35); c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
  });
  const ry = clamp(o.rays ?? (lv < 0.05 ? 0 : lv));   // 기본: 켜진 전구엔 빛살(rays: 0 을 주면 꺼짐)
  if (ry > 0.01) lit(stage, cc => {
    cc.save(); cc.globalAlpha *= a * ry;
    for (let i = 0; i < 10; i++) {
      const th = i / 10 * TAU + 0.31; if (Math.abs(Math.cos(th)) < 0.25 && Math.abs(Math.sin(th)) > 0.9) continue;   // 위아래 꼭지 쪽은 비운다
      const p0 = [x + Math.cos(th) * (R + 12), y + Math.sin(th) * (R + 12)], p1 = [x + Math.cos(th) * (R + 34), y + Math.sin(th) * (R + 34)];
      line(cc, [p0, p1], PAL.warm, 4); line(cc, [p0, p1], CORE(PAL.warm), 1.5);
    }
    cc.restore();
  });
}

// ---------------------------------------------------------------------------------------------------
// 앞머리 · 힘 화살표 (lit)
// ---------------------------------------------------------------------------------------------------
const ARROW_GAP = 110;
function forceArrow(c, p, dir, len = 30) {
  const tx = p.tx * dir, ty = p.ty * dir, x = p.x, y = p.y;
  const a = [x - tx * len / 2, y - ty * len / 2], b = [x + tx * len / 2, y + ty * len / 2];
  const h1 = [b[0] - tx * 11 + ty * 8, b[1] - ty * 11 - tx * 8], h2 = [b[0] - tx * 11 - ty * 8, b[1] - ty * 11 + tx * 8];
  for (const [col, w] of [[PAL.warm, 4], [CORE(PAL.warm), 1.6]]) { line(c, [a, b], col, w); line(c, [h1, b, h2], col, w); }
}
/**
 * 앞머리와 힘 화살표. o: {path, cw, ccw, arrows: 0..1, dir: ±1, t, origin: [시계쪽 출발 s, 반시계쪽 출발 s],
 *   heads: [시계쪽 앞머리 알파, 반시계쪽 앞머리 알파](기본 [1, 1]), hide(화살표·앞머리를 그리지 않을 구간, 기본 = 고리의 빈 구간),
 *   edges: 0..1(가장자리의 실, 기본 1 — 알파는 arrows × edges), swell: 너울 높이의 배율(기본 1)}
 * cw·ccw = 출발점에서 간 거리(px, null 이면 그쪽 없음). 둘 다 null 이면 화살표는 길 전체에.
 * 생김새(보완 1): 앞머리 = 활 모양 마루, 그 뒤 = 전선 가장자리의 실이 부풀었다 가라앉는 너울(wave.mjs).
 * 힘 화살표는 실 바깥(중심선에서 ARROW_OFF)에 두고, 너울이 지나간 뒤(앞머리 뒤 ARROW_LAG px)부터 나타난다.
 */
export const ARROW_OFF = G.band / 2 + 29;
const ARROW_LAG = [190, 120];
export function drawFront(stage, o = {}) {
  const path = o.path || LOOP, L = path.L, dir = o.dir ?? 1, hide = o.hide || (path === LOOP ? GAPS : []);
  const [o0, o1] = o.origin || (path === LOOP ? [0, S_SW_L] : [0, L]);
  const cw = o.cw == null ? null : Math.max(0, o.cw), ccw = o.ccw == null ? null : Math.max(0, o.ccw);
  const all = cw == null && ccw == null, heads = o.heads || [1, 1], h0 = clamp(heads[0] ?? 1), h1 = clamp(heads[1] ?? 1);
  /** 그 자리에 힘이 닿았는가: {x: 살아 있는 앞머리보다 얼마나 뒤(px, 없으면 Infinity), h: 그 앞머리의 세기} 또는 null */
  const field = s => {
    if (all) return {x: Infinity, h: 0};
    const u = norm(s - o0, L), v = norm(o1 - s, L);
    const a = cw != null && u <= cw, b = ccw != null && v <= ccw;
    if (!a && !b) return null;
    const xa = a && h0 > 0.01 ? cw - u : Infinity, xb = b && h1 > 0.01 ? ccw - v : Infinity;
    return a && (!b || xa <= xb) ? {x: xa, h: h0} : {x: xb, h: h1};
  };
  const arA = clamp(o.arrows ?? 0), edA = arA * clamp(o.edges ?? 1);
  lit(stage, c => {
    fieldThreads(c, path, field, hide, edA, o.swell ?? 1);
    if (arA > 0.01) {
      const g0 = c.globalAlpha;
      for (let s = ARROW_GAP / 2; s < L; s += ARROW_GAP) {
        if (inGaps(s, L, hide) || inGaps(s - 20, L, hide) || inGaps(s + 20, L, hide)) continue;
        const f = field(s); if (!f) continue;
        const k = Number.isFinite(f.x) ? 1 - f.h * (1 - smooth((f.x - ARROW_LAG[0]) / ARROW_LAG[1])) : 1;   // 너울이 지나간 뒤에
        if (k <= 0.01) continue;
        const p = path.at(s);
        c.save(); c.globalAlpha = g0 * arA * k;
        forceArrow(c, {...p, x: p.x + p.nx * ARROW_OFF, y: p.y + p.ny * ARROW_OFF}, dir);
        c.restore();
      }
    }
    if (cw != null && cw > 0) waveHead(c, path, o0 + cw, -1, h0, hide);
    if (ccw != null && ccw > 0) waveHead(c, path, o1 - ccw, 1, h1, hide);
  });
}

/** 무리가 나아간 거리의 꺾쇠(무광): 고리 안쪽(중심선에서 −47 px)에 sA → sB 를 따라 한색 줄, 양 끝 눈금. */
export function drawAdvance(stage, sA, sB, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, tick = (s, col) => { const p = LOOP.at(s); line(c, [[p.x - p.nx * 39, p.y - p.ny * 39], [p.x - p.nx * 55, p.y - p.ny * 55]], col, 3); };
  withAlpha(c, a, () => {
    if (sB - sA >= 1) strokePts(c, samplePts(LOOP, sA, sB, 3, -47), PAL.coolHi, 3, 'butt');
    tick(sA, PAL.line);
    if (sB - sA >= 1) tick(sB, PAL.coolHi);
  });
}

// ---------------------------------------------------------------------------------------------------
// 이름표 · 자 · 돋보기 · 미니맵
// ---------------------------------------------------------------------------------------------------
/** o: {bat, sw, bulb: 0..1, batText} — 고리 안쪽에 30 px 이름표 */
export function drawLabels(stage, o = {}) {
  const lab = (s, x, y, a, al) => { if (a > 0.01) uText(stage, s, x, y, {size: 30, weight: 700, color: PAL.ink, align: al, alpha: a, ...so}); };
  const c = stage.ctx;
  withAlpha(c, clamp(o.bat ?? 0), () => lab(o.batText || '건전지', G.bat.x + (o.batText === '콘센트' ? 78 : 60), G.bat.y, 1, 'left'));
  withAlpha(c, clamp(o.sw ?? 0), () => lab('스위치', 290, 618, 1, 'center'));
  withAlpha(c, clamp(o.bulb ?? 0), () => lab('전구', G.bulb.x - 92, G.bulb.y, 1, 'right'));
}
/** 스위치 → 전구 길의 바깥쪽 자: 1 m 눈금과 "1 m" "2 m" "3 m" */
export function drawRuler3m(stage, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, off = G.band / 2 + 48, M = G.PX_PER_M;   // 힘 화살표 줄(바깥 41 px) 바깥에
  withAlpha(c, a, () => {
    const pts = samplePts(LOOP, 0, S_BULB, 5, off);
    strokePts(c, pts, rgba(PAL.line, 0.85), 2.5, 'round');
    for (let m = 0; m <= 3; m++) {
      const p = LOOP.at(m * M), q = [p.x + p.nx * off, p.y + p.ny * off];
      line(c, [[q[0] - p.nx * 2, q[1] - p.ny * 2], [q[0] + p.nx * 12, q[1] + p.ny * 12]], PAL.line, 3);
      for (let k = 1; k < 10 && m < 3; k++) {   // 10 cm 눈금
        const pk = LOOP.at((m + k / 10) * M);
        line(c, [[pk.x + pk.nx * off, pk.y + pk.ny * off], [pk.x + pk.nx * (off + 6), pk.y + pk.ny * (off + 6)]], rgba(PAL.line, 0.6), 1.5);
      }
      if (m > 0) {
        const lx = q[0] + p.nx * 34, ly = q[1] + p.ny * 30;
        uText(stage, `${m} m`, m === 3 ? 890 : lx, ly, {size: 28, weight: 700, color: PAL.line, align: m === 3 ? 'left' : 'center', ...so});
      }
    }
  });
}
/** 원 하나의 빛 지도를 끈다. */
export function unlitDisc(stage, x, y, r) {
  const g = ensureGain(stage); if (!g.dirty) return;
  const gc = g.ctx, m = stage.ctx.getTransform();   // 장면의 FIT 변환을 따른다(kit.mjs unlitRect 와 같다)
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f); gc.beginPath(); gc.arc(x, y, r, 0, TAU); gc.fillStyle = '#000'; gc.fill(); gc.restore();
}
/**
 * 돋보기 원. o: {cx, cy, R, from: [x, y], k: 0..1(열림), alpha}; inside(c, box) 가 원 안을 그린다(clip 됨).
 * box = {cx, cy, R, k, clip(ctx)} — inside 안에서 lit() 를 쓰면 lit 의 ctx 에도 box.clip(cc) 를 다시 건다(lit 은 바깥 clip 을 따르지 않는다).
 */
export function magnifier(stage, o, inside) {
  const k = clamp(o.k ?? 1), a = o.alpha ?? 1; if (k <= 0.01 || a <= 0.01) return;
  const c = stage.ctx, e = ease(k), fr = o.from || [o.cx, o.cy];
  const cx = lerp(fr[0], o.cx, e), cy = lerp(fr[1], o.cy, e), R = lerp(22, o.R, e);
  const box = {cx, cy, R, k: e, scale: R / o.R, clip: cc => { cc.beginPath(); cc.arc(cx, cy, R, 0, TAU); cc.clip(); }};
  unlitDisc(stage, cx, cy, R + 4);
  withAlpha(c, a, () => {
    // from 의 작은 원과 지시선
    const dx = cx - fr[0], dy = cy - fr[1], d = Math.hypot(dx, dy);
    if (d > R + 24) {
      const ux = dx / d, uy = dy / d;
      line(c, [[fr[0] + ux * 22, fr[1] + uy * 22], [cx - ux * R, cy - uy * R]], rgba(PAL.line, 0.8), 2.5);
      c.beginPath(); c.arc(fr[0], fr[1], 22, 0, TAU); c.strokeStyle = PAL.line; c.lineWidth = 3; c.stroke();
    }
    c.save(); box.clip(c);
    c.fillStyle = 'rgba(16,16,19,0.94)'; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    if (inside) inside(c, box);
    c.restore();
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.strokeStyle = PAL.line; c.lineWidth = 4; c.stroke();
  });
  return box;
}
/** 고리의 작은 그림. (x, y) = 왼쪽 위, w = 폭. o: {sw: 0..1, bulb: 0..1, mark: s(지금 보는 곳), alpha} */
export function miniMap(stage, x, y, w, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, sc = w / (G.x1 - G.x0 + 80), X = px => x + (px - G.x0 + 40) * sc, Y = py => y + (py - G.y0 + 40) * sc;
  const h = (G.y1 - G.y0 + 80) * sc;
  unlitRect(stage, x - 4, y - 4, w + 8, h + 8, a);
  withAlpha(c, a, () => {
    rect(c, x, y, w, h, 10, 'rgba(16,16,19,0.85)', rgba(PAL.border, 0.9), 1.5);
    const vis = visible(LOOP.L, [[2380, 2460]]);
    for (const [s0, s1] of vis) { const pts = samplePts(LOOP, s0, s1, 20).map(([px, py]) => [X(px), Y(py)]); strokePts(c, pts, rgba(PAL.muted, 0.9), 3, 'round'); }
    rect(c, X(G.bat.x) - 5, Y(G.bat.y) - 14, 10, 28, 2, PAL.metal);
    const k = clamp(o.sw ?? 0), ang = -32 * (1 - k) * Math.PI / 180;
    line(c, [[X(250), Y(560)], [X(250) + Math.cos(ang) * 80 * sc, Y(560) + Math.sin(ang) * 80 * sc]], PAL.metalHi, 3);
    const lv = clamp(o.bulb ?? 0);
    circle(c, X(G.bulb.x), Y(G.bulb.y), 9, mix('#2A2A30', PAL.warmHi, lv));
    c.beginPath(); c.arc(X(G.bulb.x), Y(G.bulb.y), 9, 0, TAU); c.strokeStyle = PAL.glass; c.lineWidth = 1.5; c.stroke();
    if (o.mark != null) { const p = LOOP.at(o.mark); tracerRing(c, X(p.x), Y(p.y), 7, 1); }
  });
}

// ---------------------------------------------------------------------------------------------------
// 한 번에
// ---------------------------------------------------------------------------------------------------
/**
 * st: {t, mode, sw, bulb, electrons, shift, jitter, front: {cw, ccw, heads?}|null, arrows, dir, source, sourceK, labels, ruler, tracer, pool, alpha,
 *      flow(pipe), lane(road), rays}
 * 순서: 전선 → 전자 → 앞머리·화살표 → 건전지 → 스위치 → 빛 웅덩이 → 전구 → 이름표 → 자.
 * (빛 웅덩이는 PLAN 2-3 '그리는 법'대로 전선·전자 '위', 전구 바로 앞에 얹는다.)
 */
export function drawCircuit(stage, st = {}) {
  const a = st.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, t = st.t ?? 0;
  withAlpha(c, a, () => {
    drawWire(stage, {mode: st.mode || 'wire', flow: st.flow, lane: st.lane});
    drawElectrons(stage, {t, shift: st.shift ?? 0, jitter: st.jitter ?? 1, alpha: st.electrons ?? 1, tracer: st.tracer ?? 1});
    if (st.front || (st.arrows ?? 0) > 0.01) drawFront(stage, {cw: st.front?.cw ?? null, ccw: st.front?.ccw ?? null, heads: st.front?.heads, arrows: st.arrows ?? 0, dir: st.dir ?? 1, t});
    const sk = st.source === 'ac' ? 1 : clamp(st.sourceK ?? 0);
    if (sk > 0.01) drawWire(stage, {mode: st.mode || 'wire', alpha: sk, gaps: [[2380, 2460], [697, 813], [1925, 2045]]});   // 콘센트는 건전지보다 작다 — 그 위아래의 빈 전선을 잇는다
    drawBattery(stage, {k: sk});
    drawSwitch(stage, st.sw ?? 0);
    if ((st.pool ?? 1) > 0.01) lightPool(stage, (st.bulb ?? 0) * (st.pool ?? 1));
    drawBulb(stage, st.bulb ?? 0, {rays: st.rays ?? 0});
    if (st.labels) drawLabels(stage, {...st.labels, batText: st.labels.batText || (sk > 0.5 ? '콘센트' : '건전지')});
    if ((st.ruler ?? 0) > 0.01) drawRuler3m(stage, st.ruler);
  });
}
