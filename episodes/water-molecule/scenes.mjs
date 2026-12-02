// 78 물 분자 — 공과 막대가 아니라 전자 구름
// 영상미 문법(2026-11-10): 움직이는 것은 모두 한 사슬의 고리 — 공-막대(교과서의 그림) → 공도 막대도 없다 → 원자 확대: 핵은 2만 배 작고
// 크기는 전자가 정한다 → 측정 한 번 = 점 하나, 찍어 모으면 구름(짙을수록 찾을 가능성 큼) → 물 분자의 전자 10개 = 안쪽 1쌍 + 결합 2쌍 +
// 비공유 2쌍 → 서로 밀어 정사면체(109.5°, 잔상) → 비공유 쌍이 더 퍼져 더 밀어 104.5° → 네 갈래는 나눠 본 그림, 전체는 한 덩어리 →
// 산소 쪽으로 쏠림(δ−/δ+) → 이웃 분자와 끌림 → 한 방울 > 10²¹ 개.
// 같은 자: 분자 장면 2.75 px/pm(공-막대 4.0), 원자 확대 6 px/pm — 화면 구석의 자 막대가 그때의 축척을 말한다.
// 색: 한색 = 결합 전자쌍(공유), 난색 = 비공유 전자쌍. 극성에서는 난색 = 산소 쪽(δ−), 한색 = 수소 쪽(δ+)(같은 쪽이다).
// 무광: 공-막대의 공(빨강 O, 흰 H — 교과서 관례), 핵, 점 구름(깊이·방향 음영, 빛을 내지 않음).
// lit(): 측정의 순간(전자가 '찾아진' 신호)만. 전자 구름은 빛나는 것이 아니다.
// 점 구름은 model.mjs 가 모듈을 읽을 때 씨앗 고정 난수로 한 번 뽑는다 — 모든 프레임·두 번의 lit() 호출에서 같다.
import {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, ring, rect, arrow, withAlpha, lit, ensureGain, progressBar, sphere, rng} from '../../pipeline/render/index.mjs';
import * as M from './model.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.42}};
export const events = [];
export const captionLayout = {};

const W = 1080, TAU = Math.PI * 2, D2R = Math.PI / 180;
const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', bg: '#1C1C20',
  warm: '#FF8A2A', warmHi: '#F5A866', cool: '#5BA8F0', coolHi: '#A9D2FA', neu: '#C9C3B8',
  oBall: '#B5473C', hBall: '#DDD8CE', stick: '#77746E', stickHi: '#9A968E', nuc: '#EFE8DC', water: '#46525D',
};
const CORE = c => mix(c, '#FFFFFF', 0.5);
const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
const win = (t, a, b, d = 0.35) => fadeIn(t, a, d) * fadeOut(t, b, d);
const ramp = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fmt = (x, n = 0) => x.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});
const MCX = 540, MCY = 800;                       // 무대 중심(분자)
const MOLT = [0, -20, 0];                         // 분자 장면의 시점 중심(산소와 수소 사이)
const SC = {ball: 4.0, hook: 4.6, mol: 3.15, atom: 6.0, nb: 1.45};

// ---------- 빛 지도에서 글자 자리 지우기 ----------
function unlitRect(stage, x, y, w, h, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty) return;
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.fillRect(x, y, w, h); gc.restore();
}
function uText(stage, s, x, y, o = {}) {
  const size = o.size || 28, w = stage.measure(s, o) + 20, al = o.align || 'left';
  const x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x - 10;
  if ((o.alpha ?? 1) > 0) unlitRect(stage, x0, y - size * 0.8, w, size * 1.4, 1);
  return stage.text(s, x, y, o);
}
const note = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so, ...o});
/** 계기(머리글 아래 한 줄): items = [[이름, 값, 색, 크기]] */
function gauge(stage, items, a = 1, y = 340) {
  if (a <= 0) return; const c = stage.ctx, n = items.length;
  withAlpha(c, a, () => items.forEach((it, i) => {
    const x = n === 1 ? 540 : n === 2 ? (i ? 760 : 320) : 230 + i * 310;
    note(stage, it[0], x, y - 30, {size: 24});
    uText(stage, it[1], x, y + 14, {role: 'display', size: it[3] || 42, weight: 700, color: it[2] || PAL.ink, align: 'center', ...so});
  }));
}
/** 자 막대(화면 왼쪽 아래, 자막 위): 그때의 축척 */
function ruler(stage, scale, a = 1) {
  if (a <= 0) return;
  const target = 160 / scale, e = Math.pow(10, Math.floor(Math.log10(target))), m = target / e;
  const nice = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e, px = nice * scale;
  const lab = nice >= 1e9 ? `${fmt(nice / 1e9)} mm` : nice >= 1e6 ? `${fmt(nice / 1e6)} μm` : nice >= 1e3 ? `${fmt(nice / 1e3)} nm` : `${fmt(nice)} pm`;
  const c = stage.ctx, x = 90, y = 1200;
  withAlpha(c, a, () => {
    line(c, [[x, y], [x + px, y]], PAL.muted, 2.5); line(c, [[x, y - 8], [x, y + 8]], PAL.muted, 2.5); line(c, [[x + px, y - 8], [x + px, y + 8]], PAL.muted, 2.5);
    stage.text(lab, x + px / 2, y - 22, {size: 22, weight: 500, color: PAL.muted, align: 'center', ...so});
  });
}

// ---------- 카메라 ----------
function camera(o) {
  const a = (o.yaw || 0) * D2R, b = (o.tilt || 0) * D2R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const T = o.target || [0, 0, 0], f = o.focal || 700, S = o.scale, cx = o.cx ?? MCX, cy = o.cy ?? MCY;
  const P = p => {
    const x = p[0] - T[0], y = p[1] - T[1], z = p[2] - T[2];
    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb, k = f / (f - z2);
    return [cx + x1 * k * S, cy - y2 * k * S, z2, k];
  };
  return {P, S, f, cx, cy, T, ca, sa, cb, sb};
}

// ---------- 점 구름 그리기(무광 점: 깊이 + 방향 음영) ----------
const NS = 7, LC = (() => { const v = [-0.45, 0.55, 0.7], l = Math.hypot(...v); return v.map(x => x / l); })();
const STYLE_CACHE = new Map();
function dotStyle(hex, a, s) {
  const k = `${hex}|${a.toFixed(3)}|${s}`;
  let v = STYLE_CACHE.get(k);
  if (!v) { const q = (s + 0.5) / NS; v = rgba(mix(mix(PAL.bg, hex, 0.42 + 0.58 * q), '#FFFFFF', 0.12 * q * q), a); if (STYLE_CACHE.size > 6000) STYLE_CACHE.clear(); STYLE_CACHE.set(k, v); }
  return v;
}
/**
 * pos: Float32Array(3n) 세계 좌표(pm), pick(i) → 팔레트 번호(-1 이면 그리지 않음), pal: [[색, 투명도]], cen(i) → 그 점이 속한 덩어리의 중심(음영용, 세계 좌표)
 * o: {size(px, 축척 1 기준이 아닌 화면 px), depth(pm, 깊이 음영 폭)}
 */
function drawDots(c, cam, pos, n, pick, pal, cen, o = {}) {
  const K = pal.length, B = new Array(K * NS); for (let i = 0; i < B.length; i++) B[i] = [];
  const {T, ca, sa, cb, sb, f, S, cx, cy} = cam, size = o.size || 3.0, dep = o.depth || 120, step = o.step || 1;
  for (let i = 0; i < n; i += step) {
    const id = pick(i); if (id < 0) continue;
    const x = pos[3 * i] - T[0], y = pos[3 * i + 1] - T[1], z = pos[3 * i + 2] - T[2];
    const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y2 = y * cb - z1 * sb, z2 = y * sb + z1 * cb, k = f / (f - z2);
    if (k <= 0) continue;
    const sx = cx + x1 * k * S, sy = cy - y2 * k * S;
    if (sx < -10 || sx > W + 10 || sy < -10 || sy > 1930) continue;
    const C = cen(i);
    const vx = pos[3 * i] - C[0], vy = pos[3 * i + 1] - C[1], vz = pos[3 * i + 2] - C[2];
    const wx = vx * ca + vz * sa, wz1 = -vx * sa + vz * ca, wy = vy * cb - wz1 * sb, wz = vy * sb + wz1 * cb;
    const vl = Math.hypot(wx, wy, wz) || 1, lt = 0.5 + 0.5 * (wx * LC[0] + wy * LC[1] + wz * LC[2]) / vl;
    const sh = clamp(0.5 + z2 / dep) * 0.55 + lt * 0.45;
    const bin = Math.min(NS - 1, Math.floor(sh * NS)), s = size * k;
    B[id * NS + bin].push(sx - s / 2, sy - s / 2, s);
  }
  for (let s = 0; s < NS; s++) for (let id = 0; id < K; id++) {
    const arr = B[id * NS + s]; if (!arr.length || pal[id][1] <= 0.004) continue;
    c.beginPath();
    for (let j = 0; j < arr.length; j += 3) c.rect(arr[j], arr[j + 1], arr[j + 2], arr[j + 2]);
    c.fillStyle = dotStyle(pal[id][0], pal[id][1], s); c.fill();
  }
}

// ---------- 분자 구름(한 분자) ----------
const POS = new Float32Array(M.NPTS * 3), CEN = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
const cenOf = i => CEN[M.G[i]];
/**
 * st: {beta, lam, swell, same, wholeB, wholeL, polar, ball,      — 모양(model.positions)
 *      a: [안쪽, 결합, 비공유] 투명도, colB, colL(0 무채 → 1 한색/난색), tintN, tintP(극성 물들임), size}
 */
function molCloud(stage, cam, st) {
  const g = M.positions(st, POS, CEN);
  const a = (st.a || [0.6, 0.6, 0.6]).map(v => Math.min(1, v * 1.3)), tn = st.tintN || 0, tp = st.tintP || 0;
  const pal = [[PAL.neu, a[0]], [mix(PAL.neu, PAL.cool, st.colB ?? 1), a[1]], [mix(PAL.neu, PAL.warm, st.colL ?? 1), a[2]]];
  const tinted = tn > 0 || tp > 0;
  if (tinted) for (let l = -2; l <= 2; l++) pal.push([l > 0 ? mix(PAL.neu, PAL.warm, 0.8 * tn * l / 2) : l < 0 ? mix(PAL.neu, PAL.cool, 0.8 * tp * -l / 2) : PAL.neu, Math.max(a[1], a[2])]);
  const ballQ = st.ballQ;
  const pick = i => {
    if (ballQ && ballQ(i) <= 0.002) return -1;
    const gi = M.G[i];
    if (tinted && gi > 0) { const y = POS[3 * i + 1]; return 5 + Math.round(clamp((y + 18) / 42, -1, 1) * 2); }
    return gi === 0 ? 0 : gi <= 2 ? 1 : 2;
  };
  if ((st.body ?? 1) > 0) bodies(stage.ctx, cam, st, a, st.body ?? 1);
  drawDots(stage.ctx, cam, POS, M.NPTS, pick, pal, cenOf, {size: st.size || 3.0, depth: 130, step: st.step || 1});
  return g;
}
/**
 * 덩어리의 몸(무광, 낮은 투명도): 각 무리의 3차원 가우스 분포를 화면에 투영한 타원 그라디언트. 점이 성긴 바깥까지 '구름의 몸'이 보이게 한다.
 * 빛을 내지 않는다(lit 아님). 중심·폭은 model.positions 가 쓰는 값과 같다. Rm·T 가 있으면 이웃 분자(회전·이동).
 */
function bodies(c, cam, st, a, k = 1, Rm = null, T = null) {
  const D = M.dirs(st.beta, st.lam), sw = st.swell ?? 1, same = st.same ?? 0, lb = M.LOBE.bond, ll = M.LOBE.lone;
  const whB = st.wholeB ?? st.whole ?? 0, whL = st.wholeL ?? st.whole ?? 0, tn = st.tintN || 0, tp = st.tintP || 0;
  const items = [];
  for (let g = 0; g < 5; g++) {
    const isB = g === 1 || g === 2, wh = g === 0 ? 0 : isB ? whB : whL;
    let sL, sT, col, al;
    if (g === 0) { sL = sT = M.LOBE.inner; col = PAL.neu; al = a[0]; }
    else if (isB) { sL = lerp(lb.sL * 1.0, 23, wh); sT = lerp(lb.sT * 1.15, 23, wh); col = mix(mix(PAL.neu, PAL.cool, st.colB ?? 1), PAL.cool, 0.6 * tp); al = a[1]; }
    else { const L = x => x * sw; sL = lerp(L(ll.sL + (lb.sL - ll.sL) * same), 31, wh); sT = lerp(L(ll.sT + (lb.sT - ll.sT) * same) * 1.15, 31, wh); col = mix(mix(PAL.neu, PAL.warm, st.colL ?? 1), PAL.warm, 0.6 * tn); al = a[2]; }
    if (al <= 0.01) continue;
    let cen = CEN[g], d = g === 0 ? [0, 1, 0] : D[g - 1];
    if (Rm) { cen = M.add(mv(Rm, cen), T); d = mv(Rm, d); }
    const q = cam.P(cen), kS = q[3] * cam.S;
    const vx = d[0] * cam.ca + d[2] * cam.sa, vy = -(d[0] * cam.sa * cam.sb + d[1] * cam.cb - d[2] * cam.ca * cam.sb), v2 = vx * vx + vy * vy;
    const s1 = kS * Math.sqrt(sT * sT + (sL * sL - sT * sT) * v2), s2 = kS * sT, ang = Math.atan2(vy, vx);
    items.push({z: q[2], draw: () => {
      c.save(); c.translate(q[0], q[1]); c.rotate(ang); c.scale(s1, s2);
      const gr = c.createRadialGradient(-0.3, -0.25, 0, 0, 0, 2.9);
      const base = mix(PAL.bg, col, 0.8);
      gr.addColorStop(0, rgba(mix(base, '#FFFFFF', 0.08), 0.6 * al * k)); gr.addColorStop(0.4, rgba(base, 0.42 * al * k)); gr.addColorStop(0.75, rgba(base, 0.2 * al * k)); gr.addColorStop(1, rgba(base, 0));
      c.fillStyle = gr; c.fillRect(-3, -3, 6, 6); c.restore();
    }});
  }
  items.sort((x, y) => x.z - y.z).forEach(it => it.draw());
}

// ---------- 공-막대 모형(무광) ----------
function ballStick(stage, cam, o = {}) {
  const c = stage.ctx, H = M.hPos(o.beta ?? M.BETA_REAL), O = [0, 0, 0];
  const items = [];
  const sA = o.stick ?? 1, bA = o.solid ?? 1, oA = o.outline ?? 0;
  for (const h of H) items.push({z: cam.P(M.lerp3(O, h, 0.5))[2] - 5, draw: () => {
    if (sA <= 0) return; const u = M.norm(h), p0 = cam.P(M.mul(u, M.BALL.O * 0.8)), p1 = cam.P(M.sub(h, M.mul(u, M.BALL.H * 0.8))), w = 11 * cam.S * (p0[3] + p1[3]) / 2;   // 막대는 공 겉면에서 겉면까지(공 앞에 겹쳐 보이지 않게)
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, off = (nx * -0.45 + ny * -0.55) > 0 ? 1 : -1;
    withAlpha(c, sA, () => { line(c, [p0, p1], PAL.stick, w, {cap: 'butt'}); line(c, [[p0[0] + nx * w * 0.18 * off, p0[1] + ny * w * 0.18 * off], [p1[0] + nx * w * 0.18 * off, p1[1] + ny * w * 0.18 * off]], PAL.stickHi, w * 0.3, {cap: 'butt'}); });
  }});
  const balls = [[O, M.BALL.O, PAL.oBall], [H[0], M.BALL.H, PAL.hBall], [H[1], M.BALL.H, PAL.hBall]];
  for (const [p, r, col] of balls) items.push({z: cam.P(p)[2], draw: () => {
    const q = cam.P(p), R = r * cam.S * q[3];
    if (bA > 0) sphere(c, q[0], q[1], R, col, {alpha: bA, light: mix(col, '#FFFFFF', 0.2), shade: mix(col, '#000000', 0.62), lx: -0.32, ly: -0.38});
    if (oA > 0) withAlpha(c, oA, () => { c.save(); c.setLineDash([6, 8]); ring(c, q[0], q[1], R, rgba(col, 0.8), 2); c.restore(); });
  }});
  items.sort((a, b) => a.z - b.z).forEach(it => it.draw());
  if (o.labels) {
    const [lo, lh] = o.labels;
    const q = cam.P(O); if (lo > 0) note(stage, 'O', q[0], q[1] - M.BALL.O * cam.S * q[3] - 34, {size: 34, color: PAL.ink, alpha: lo, role: 'display', weight: 700});
    if (lh > 0) H.forEach(h => { const p = cam.P(h); note(stage, 'H', p[0], p[1] + M.BALL.H * cam.S * p[3] + 34, {size: 34, color: PAL.ink, alpha: lh, role: 'display', weight: 700}); });
  }
  return H;
}
/** 핵(무광 작은 점) */
function nuclei(stage, cam, beta, a = 1, labels = 0) {
  if (a <= 0) return; const c = stage.ctx, H = M.hPos(beta);
  withAlpha(c, a, () => {
    const pts = [[[0, 0, 0], 6.5, 'O'], [H[0], 4.5, 'H'], [H[1], 4.5, 'H']];
    for (const [p, r, lab] of pts) {
      const q = cam.P(p); circle(c, q[0], q[1], r + 1.5, 'rgba(10,10,12,0.8)'); circle(c, q[0], q[1], r, PAL.nuc); circle(c, q[0] - r * 0.25, q[1] - r * 0.25, r * 0.45, mix(PAL.nuc, '#FFFFFF', 0.35));
      if (labels > 0) withAlpha(c, labels, () => stage.text(lab, q[0] + (lab === 'O' ? 0 : p[0] < 0 ? -20 : 20), q[1] + (lab === 'O' ? -22 : 20), {size: 26, weight: 700, color: PAL.ink, align: 'center', ...so}));
    }
  });
}

// =====================================================================================================
// 시계
// =====================================================================================================
let P = null, PTL = null, MT = null;
function plan(tl) { if (PTL !== tl) { P = M.plan(tl); PTL = tl; MT = M.measTimes(P); } return P; }

// =====================================================================================================
// 포스터(0초 = 썸네일): 흰 물음 위, 주제어(물 분자)가 가장 크게. 답은 쓰지 않는다.
// =====================================================================================================
const POSTER = {q: ['공과 막대로 그리던 물 분자,', '실제로는?'], a: '물 분자', qy: 150, ay: 360, QS: 60, AS: 136};
function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 90, yBot = POSTER.ay + POSTER.AS * 0.45 + 30;
  if (q < 1) unlitRect(stage, 0, 40, W, yBot - 40, 1);
  if (q < 1) withAlpha(c, 1 - q, () => {
    const g = c.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.2, 'rgba(9,9,11,0.5)'); g.addColorStop(0.85, 'rgba(9,9,11,0.5)'); g.addColorStop(1, 'rgba(9,9,11,0)');
    c.fillStyle = g; c.fillRect(0, yTop, W, yBot - yTop);
  });
  const sh = 'rgba(0,0,0,0.92)', s1 = lerp(POSTER.QS, 46, q);
  withAlpha(c, 1 - smooth(q / 0.55), () => POSTER.q.forEach((s, i) => stage.text(s, 540, lerp(POSTER.qy + i * POSTER.QS * 1.3, 120 + i * 50, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000})));
  const sa = lerp(POSTER.AS, 52, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, 228, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.01 * sa, maxWidth: 1020}));
}
// 머리글
function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, 112, W, 160, 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, 146, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, 174], [575, 174]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, 228, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}
function titleList(id, ctx) {
  const R = plan(ctx.tl);
  switch (id) {
    case 'hook': return [[-Infinity, '교과서의 그림', '공-막대 모형']];
    case 'school': return [[-Infinity, '교과서의 그림', '공-막대 모형'], [R.solid0 - 0.3, '원자는 단단한 공이 아니고', '막대도 없다']];
    case 'nucleus': return [[-Infinity, '산소 원자 확대', '핵은 아주 작다'], [R.size - 0.3, '산소 원자 확대', '크기를 정하는 것은 전자']];
    case 'cloud': return [[-Infinity, '설명 모형 · 산소 원자', '정해진 길은 없다'], [R.meas[0] - 0.5, '측정 한 번 = 점 하나', '잴 때마다 다른 자리'], [R.fast0 - 0.2, '찾아낸 자리를 모으면', '전자 구름'], [R.near - 0.3, '같은 넓이 속 점의 수', '짙을수록 찾을 가능성이 크다']];
    case 'pairs': return [[-Infinity, '물 분자 · 핵 셋', '전자 10개'], [R.inner - 0.3, '물 분자 · 전자 10개', '둘씩 짝을 짓는다'], [R.bond0 - 0.3, '산소와 수소 사이', '결합 전자쌍'], [R.lone0 - 0.3, '산소에만 붙은 쌍', '비공유 전자쌍']];
    case 'angle': return [[-Infinity, '네 쌍 모두 음전하', '서로 밀어낸다'], [R.equal0 - 0.3, '네 쌍이 똑같다면', '정사면체'], [R.swell0 - 0.4, '비공유 쌍이 더 넓게 퍼져', '결합한 쌍을 더 민다'], [R.close0 - 0.3, '정사면체(잔상)보다 좁게', '두 수소 사이의 각']];
    case 'whole': return [[-Infinity, '네 갈래 구름', '쌍으로 나눠 본 그림'], [R.whole0 - 0.3, '전자 구름 전체', '한 덩어리']];
    case 'polar': return [[-Infinity, '산소가 전자를 더 세게 끈다', '구름이 산소 쪽으로'], [R.neg - 0.3, '산소 쪽 δ− · 수소 쪽 δ+', '살짝 갈린 전하'], [R.nb0, '이웃한 물 분자', '서로 끌린다']];
    case 'scale': return [[-Infinity, '멀어지기 · 중간 배율은 빠르게 건너뜀', '물 한 방울']];
    case 'ending': return [[-Infinity, '물 분자', '전자 구름']];
  }
  return [[-Infinity, '', '']];
}
function captionBand(c) { const g = c.createLinearGradient(0, 1236, 0, 1920); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.42)'); g.addColorStop(0.4, 'rgba(8,8,10,0.32)'); g.addColorStop(0.65, 'rgba(8,8,10,0.1)'); g.addColorStop(1, 'rgba(8,8,10,0.1)'); c.fillStyle = g; c.fillRect(0, 1236, W, 684); }
function topBand(c) { const g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, 'rgba(8,8,10,0.7)'); g.addColorStop(0.7, 'rgba(8,8,10,0.35)'); g.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 290); }

// =====================================================================================================
// 장면 상태
// =====================================================================================================
const REAL = {beta: M.BETA_REAL, lam: M.LAM_REAL, swell: 1, same: 0};
/** hook·school 의 카메라 */
function hookCam(t, R) {
  const out = ramp(t, R.break0 + 0.1, R.break1 + 0.1), back = ramp(t, R.rw0, R.rw1);
  const s = lerp(SC.ball, SC.hook, out * (1 - back));
  const yaw = 34 + 16 * smooth(t / 4.2);
  return camera({yaw, tilt: 12, scale: s, target: MOLT, cy: lerp(880, 915, out * (1 - back))});
}
/** 공이 점으로 부서져 구름으로 갔다가(앞으로) 되돌아오는(되감기) 정도 — 점마다 조금씩 어긋나게 */
function hookQ(t, R) {
  return i => {
    const f = easeInOut(clamp((t - R.break0 - 0.5 * M.U[i]) / 0.75));
    const b = easeInOut(clamp((t - R.rw0 - 0.45 * (1 - M.U[i])) / 0.7));
    return f * (1 - b);
  };
}

function schoolYaw(t, ctx) { const sc = ctx.tl.scenes.find(s => s.id === 'school'); return 42 - 70 * easeInOut(clamp((t - sc.start) / (sc.end - sc.start))); }

/** 원자(측정) 장면의 카메라 */
const atomCam = (yaw = -28) => camera({yaw, tilt: 0, scale: SC.atom, target: [0, 0, 0], cy: 790, focal: 4000});

function atomBoundary(stage, cam, a, hi = 0) {
  if (a <= 0) return; const c = stage.ctx, q = cam.P([0, 0, 0]), r = M.ATOM_R * cam.S;
  withAlpha(c, a, () => { c.save(); c.setLineDash([10, 10]); ring(c, q[0], q[1], r, rgba(PAL.ink, 0.45 + 0.4 * hi), 2 + 1.5 * hi); c.restore(); });
}
function haze(stage, cam, a) {
  if (a <= 0) return; const c = stage.ctx, q = cam.P([0, 0, 0]), r = 80 * cam.S;
  const g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
  g.addColorStop(0, rgba(PAL.neu, 0.34 * a)); g.addColorStop(0.3, rgba(PAL.neu, 0.2 * a)); g.addColorStop(0.7, rgba(PAL.neu, 0.05 * a)); g.addColorStop(1, rgba(PAL.neu, 0));
  c.fillStyle = g; c.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
}
function nucleusDot(stage, cam, a) {
  if (a <= 0) return; const c = stage.ctx, q = cam.P([0, 0, 0]);
  withAlpha(c, a, () => { circle(c, q[0], q[1], 6.5, 'rgba(10,10,12,0.85)'); circle(c, q[0], q[1], 5, PAL.nuc); });
}
const NUC_PX = 5, NUC_X = Math.round((NUC_PX / SC.atom) * 1000 / M.NUC_FM / 10) * 10;   // 화면의 핵 점(반지름 5 px)은 실제 핵의 몇 배인가

/** 측정한 점(구름 장면): t 까지 찍힌 점 + 막 찍힌 점의 섬광(lit) */
const MPOS = new Float32Array(M.NMEAS * 3);
function measured(stage, cam, t, a = 1, flash = true) {
  const R = P, n0 = R.meas.length;
  let N = 0; while (N < M.NMEAS && MT[N] <= t) N++;
  if (N === 0 || a <= 0) return N;
  for (let i = 0; i < N * 3; i++) MPOS[i] = M.MEAS[i];
  const zero = [0, 0, 0];
  drawDots(stage.ctx, cam, MPOS, N, () => 0, [[PAL.neu, 0.62 * a]], () => zero, {size: 3.4, depth: 200});
  if (!flash) return N;
  // 섬광: 막 찍힌 점(느린 7번은 크게, 빠른 구간은 작게)
  const fl = [];
  for (let i = Math.max(0, N - 400); i < N; i++) {
    const age = t - MT[i], dur = i < n0 ? 0.45 : 0.22;
    if (age < 0 || age > dur) continue;
    const q = cam.P([M.MEAS[3 * i], M.MEAS[3 * i + 1], M.MEAS[3 * i + 2]]);
    fl.push([q[0], q[1], 1 - age / dur, i < n0 ? 1 : 0.45]);
  }
  if (fl.length) lit(stage, c => withAlpha(c, a, () => {
    for (const [x, y, k, s] of fl) {
      circle(c, x, y, (5 + 9 * (1 - k)) * s + 2, rgba(PAL.cool, 0.55 * k));
      circle(c, x, y, (3.2 + 2 * k) * s + 1, rgba(CORE(PAL.cool), 0.95 * k));
    }
  }), {gain: 0.8});
  return N;
}
/** 같은 넓이의 두 창(가까운 곳 / 먼 곳)과 그 안의 점 수 */
const BOX = {pm: 16, near: [-14, -16], far: [-70, 30]};
function boxCount(cam, cxy, N) {
  const half = BOX.pm / 2 * cam.S, c0 = cam.P([cxy[0], cxy[1], 0]);
  let k = 0;
  for (let i = 0; i < N; i++) { const q = cam.P([M.MEAS[3 * i], M.MEAS[3 * i + 1], M.MEAS[3 * i + 2]]); if (Math.abs(q[0] - c0[0]) <= half && Math.abs(q[1] - c0[1]) <= half) k++; }
  return {k, x: c0[0], y: c0[1], half};
}
let BOXC = null;
function boxes(stage, cam, t, R) {
  if (!BOXC) BOXC = {near: boxCount(cam, BOX.near, M.NMEAS), far: boxCount(cam, BOX.far, M.NMEAS)};
  const c = stage.ctx;
  for (const [key, t0, col, side] of [['near', R.near, PAL.warmHi, 1], ['far', R.far, PAL.warmHi, -1]]) {
    const b = BOXC[key], a = fadeIn(t, t0, 0.35);
    if (a <= 0) continue;
    withAlpha(c, a, () => {
      rect(c, b.x - b.half, b.y - b.half, 2 * b.half, 2 * b.half, 0, null, col, 3);
      const lx = key === 'near' ? b.x + b.half + 170 : b.x - b.half - 30, ly = key === 'near' ? b.y - 210 : b.y + 150;
      line(c, [[key === 'near' ? b.x + b.half : b.x - b.half, b.y], [lx + (key === 'near' ? -150 : 0), ly]], rgba(PAL.ink, 0.6), 2);
      uText(stage, `점 ${fmt(b.k)}개`, lx + (key === 'near' ? -150 : 0), ly + (key === 'near' ? -26 : 30), {role: 'display', size: 40, weight: 700, color: col, align: 'center', ...so});
    });
  }
}

/** 분자 장면의 공통 그리기 */
function molecule(stage, t, st, cam, o = {}) {
  molCloud(stage, cam, st);
  nuclei(stage, cam, st.beta, o.nuc ?? 1, o.labels ?? 0);
}

// 전자 10개 계기(점 10개 → 안쪽 1쌍 + 네 쌍)
function electronGauge(stage, t, R, a = 1) {
  if (a <= 0) return; const c = stage.ctx, y = 350;
  const pair = ramp(t, R.pairUp, R.pairUp + 0.8), inn = ramp(t, R.inner, R.inner + 0.6);
  const cB = fadeIn(t, R.bond0, 0.8), cL = fadeIn(t, R.lone0, 0.8);
  withAlpha(c, a, () => {
    for (let i = 0; i < 10; i++) {
      const x0 = 540 + (i - 4.5) * 46;
      const grp = i < 2 ? 0 : 1 + Math.floor((i - 2) / 2), w = (i - 2) % 2;
      const x1 = i < 2 ? 220 + i * 26 : 380 + (grp - 1) * 150 + w * 26;
      const x = lerp(x0, i < 2 ? x1 : x0 + (x1 - x0) * pair, i < 2 ? inn : 1);
      const col = i < 2 ? PAL.neu : grp <= 2 ? mix(PAL.neu, PAL.cool, cB) : mix(PAL.neu, PAL.warm, cL);
      circle(c, x, y, 10, 'rgba(10,10,12,0.85)'); circle(c, x, y, 8.5, col);
    }
    note(stage, '전자 10개', 540, y - 44, {size: 24});
    if (inn > 0.5) note(stage, '안쪽 1쌍', 233, y + 40, {size: 22, alpha: smooth((inn - 0.5) * 2)});
    if (pair > 0.5) {
      const al = smooth((pair - 0.5) * 2);
      if (cB > 0) note(stage, '결합 2쌍', 468, y + 40, {size: 22, alpha: al * cB, color: PAL.coolHi});
      if (cL > 0) note(stage, '비공유 2쌍', 768, y + 40, {size: 22, alpha: al * cL, color: PAL.warmHi});
    }
  });
}
/** 각 계기: H–O–H 각 */
function angleGauge(stage, deg, a, sub = '') {
  if (a <= 0) return;
  withAlpha(stage.ctx, a, () => {
    note(stage, '두 수소 사이의 각', 540, 312, {size: 24});
    uText(stage, `${fmt(deg, 1)}°`, 540, 360, {role: 'display', size: 64, weight: 700, color: PAL.ink, align: 'center', ...so});
    if (sub) note(stage, sub, 540, 408, {size: 22});
  });
}
/** 3D 호(분자 평면 안, O 둘레) */
function arc3(stage, cam, beta, r, col, w, a = 1) {
  if (a <= 0) return; const pts = [];
  for (let k = 0; k <= 32; k++) { const th = (-beta + 2 * beta * k / 32) * D2R; const q = cam.P([Math.sin(th) * r, -Math.cos(th) * r, 0]); pts.push([q[0], q[1]]); }
  withAlpha(stage.ctx, a, () => line(stage.ctx, pts, col, w));
}
/** 정사면체(잔상): 네 꼭짓점 = 정사면체 방향 × O–H 길이 */
function tetra(stage, cam, a, edges = true) {
  if (a <= 0) return; const c = stage.ctx, D = M.dirs(M.BETA_TET, M.BETA_TET).map(d => cam.P(M.mul(d, M.R_OH))), O = cam.P([0, 0, 0]);
  withAlpha(c, a, () => {
    c.save(); c.setLineDash([7, 9]);
    if (edges) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) line(c, [D[i], D[j]], rgba(PAL.ink, 0.55), 2);
    for (let i = 0; i < 4; i++) line(c, [O, D[i]], rgba(PAL.ink, 0.65), 2.5);
    c.restore();
    for (let i = 0; i < 2; i++) ring(c, D[i][0], D[i][1], 7, rgba(PAL.ink, 0.6), 2);
  });
}
/** 밀어내는 화살표(무광) — 두 덩어리 중심 사이에서 바깥으로 */
function pushArrows(stage, cam, pairs, a, col = PAL.ink, len = 26) {
  if (a <= 0) return; const c = stage.ctx;
  withAlpha(c, a, () => pairs.forEach(([p, q]) => {
    const A = cam.P(p), B = cam.P(q), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    arrow(c, [mx - ux * 6, my - uy * 6], [mx - ux * (6 + len), my - uy * (6 + len)], rgba(col, 0.9), 4, {head: 15});
    arrow(c, [mx + ux * 6, my + uy * 6], [mx + ux * (6 + len), my + uy * (6 + len)], rgba(col, 0.9), 4, {head: 15});
  }));
}

// ---------- 이웃 분자(극성·크기 장면) ----------
function rodrigues(axis, ang) {
  const [x, y, z] = M.norm(axis), c = Math.cos(ang), s = Math.sin(ang), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}
const mv = (Mx, v) => [Mx[0][0] * v[0] + Mx[0][1] * v[1] + Mx[0][2] * v[2], Mx[1][0] * v[0] + Mx[1][1] * v[1] + Mx[1][2] * v[2], Mx[2][0] * v[0] + Mx[2][1] * v[1] + Mx[2][2] * v[2]];
const mm = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
function alignRot(from, to) { const f = M.norm(from), tt = M.norm(to), ax = M.cross(f, tt), s = Math.hypot(...ax), c = M.dot(f, tt); return s < 1e-6 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : rodrigues(ax, Math.atan2(s, c)); }
const NB = (() => {
  const H = M.hPos(M.BETA_REAL), D = M.dirs(M.BETA_REAL, M.LAM_REAL), HB = 190;
  const uA = M.norm(H[0]), uB = M.norm(H[1]);
  const OA = M.add(H[0], M.mul(uA, HB)), OB = M.add(H[1], M.mul(uB, HB));
  const uC = M.norm([0, 0.8, -0.6]), OC = M.mul(uC, M.R_OH + HB);
  return [
    {O: OA, R: alignRot([0, 1, 0], M.mul(uA, -1)), ax: [0.3, 0.2, 1], hb: [H[0], OA]},          // 받는 쪽: 산소(δ−)가 가운데 분자의 H 를 향함
    {O: OB, R: alignRot([0, 1, 0], M.mul(uB, -1)), ax: [-0.4, 0.5, 1], hb: [H[1], OB]},
    {O: OC, R: alignRot(D[0], M.mul(uC, -1)), ax: [1, 0.2, 0.3], hb: null, donor: true},          // 주는 쪽: 자기 H 가 가운데 산소를 향함
  ];
})();
const NBPOS = new Float32Array(M.NPTS * 3);
function nbState(nb, a) {   // a: 0(멀리, 아무렇게나) → 1(맞물림)
  const Rm = mm(rodrigues(nb.ax, 1.4 * (1 - a)), nb.R), T = M.mul(nb.O, 1 + 0.9 * (1 - a));
  return {Rm, T};
}
function nbCloud(stage, cam, st, nb, a, alpha) {
  const {Rm, T} = nbState(nb, a);
  for (let i = 0; i < M.NPTS; i++) { const v = mv(Rm, [POS[3 * i], POS[3 * i + 1], POS[3 * i + 2]]); NBPOS[3 * i] = v[0] + T[0]; NBPOS[3 * i + 1] = v[1] + T[1]; NBPOS[3 * i + 2] = v[2] + T[2]; }
  const tn = st.tintN || 0, tp = st.tintP || 0, pal = [[PAL.neu, 0.5 * alpha]];
  for (let l = -2; l <= 2; l++) pal.push([l > 0 ? mix(PAL.neu, PAL.warm, 0.8 * tn * l / 2) : l < 0 ? mix(PAL.neu, PAL.cool, 0.8 * tp * -l / 2) : PAL.neu, 0.5 * alpha]);
  const cen = CEN.map(cc => M.add(mv(Rm, cc), T));
  drawDots(stage.ctx, cam, NBPOS, M.NPTS, i => (M.G[i] === 0 ? 0 : 3 + Math.round(clamp((POS[3 * i + 1] + 18) / 42, -1, 1) * 2)), pal, i => cen[M.G[i]], {size: st.size || 2.4, depth: 300, step: 2});
  // 핵
  const c = stage.ctx, H = M.hPos(M.BETA_REAL);
  withAlpha(c, alpha, () => [[[0, 0, 0], 5], [H[0], 3.5], [H[1], 3.5]].forEach(([p, r]) => { const w = M.add(mv(Rm, p), T), q = cam.P(w); circle(c, q[0], q[1], r * q[3] + 1.2, 'rgba(10,10,12,0.8)'); circle(c, q[0], q[1], r * q[3], PAL.nuc); }));
  return {Rm, T};
}
function hbLines(stage, cam, a) {
  if (a <= 0) return; const c = stage.ctx;
  withAlpha(c, a, () => {
    c.save(); c.setLineDash([5, 8]);
    for (const nb of NB) {
      let p0, p1;
      if (nb.donor) { const {Rm, T} = nbState(nb, 1), H = M.hPos(M.BETA_REAL); p0 = M.add(mv(Rm, H[0]), T); p1 = [0, 0, 0]; }
      else { p0 = nb.hb[0]; p1 = nb.hb[1]; }
      const A = cam.P(M.lerp3(p0, p1, 0.12)), B = cam.P(M.lerp3(p0, p1, 0.85));
      line(c, [A, B], rgba(PAL.ink, 0.75), 3);
    }
    c.restore();
  });
}

// ---------- 크기 장면: 물 분자 사이의 거리 약 0.3 nm 로 뿌린 분자들(단면) → 물방울 ----------
const DROP_R = 2.29e9;                    // pm, 0.05 mL 방울의 반지름 약 2.3 mm
const DROP_C = [-0.28 * DROP_R, 0.18 * DROP_R];   // 방울 중심(분자 기준) — 분자는 방울 안 한 곳
const hash2 = (i, j, s) => { const a = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return a - Math.floor(a); };
function latticeField(stage, scale, cx, cy, tx, ty, a) {
  // tx,ty: 화면 중심이 가리키는 세계 좌표(pm). 간격 300 pm 의 흔들린 격자, 가운데 분자들 자리는 비운다.
  const sp = 300, c = stage.ctx, spx = sp * scale;
  if (spx < 7.5 || a <= 0) return;
  const i0 = Math.floor((tx - (cx + 40) / scale) / sp), i1 = Math.ceil((tx + (W - cx + 40) / scale) / sp);
  const j0 = Math.floor((ty - (1920 - cy + 40) / scale) / sp), j1 = Math.ceil((ty + (cy + 40) / scale) / sp);
  const r = Math.max(0.9, 95 * scale), arcs = [];
  c.beginPath();
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const x = (i + 0.5 * hash2(i, j, 1) - 0.25) * sp, y = (j + 0.5 * hash2(i, j, 2) - 0.25) * sp;
    if (Math.hypot(x, y + 40) < 520) continue;
    const sx = cx + (x - tx) * scale, sy = cy - (y - ty) * scale;
    if (r < 3) c.rect(sx - r, sy - r, 2 * r, 2 * r); else arcs.push(sx, sy);
  }
  c.fillStyle = rgba(PAL.neu, 0.26 * a); c.fill();
  for (let k = 0; k < arcs.length; k += 2) { c.beginPath(); c.arc(arcs[k], arcs[k + 1], r, 0, TAU); c.fill(); }   // 원을 한 경로에 많이 넣으면 매우 느리다
}

// =====================================================================================================
// 장면
// =====================================================================================================
export const scenes = {
  hook(stage, t, p, ctx) {
    const R = plan(ctx.tl), cam = hookCam(t, R), Q = hookQ(t, R);
    const solid = Math.max(1 - smooth((t - R.break0) / 0.85), smooth((t - R.rw0 - 0.55) / 0.6));
    const cl = Math.min(1, smooth((t - 0.05) / 0.5)) * (1 - smooth((t - R.rw1 + 0.15) / 0.3));
    const stick = Math.max(1 - smooth((t - R.break0) / 0.5), smooth((t - R.rw0 - 0.8) / 0.5));
    const body = 1.15 * easeInOut(clamp((t - R.break0 - 0.15) / 0.8)) * (1 - easeInOut(clamp((t - R.rw0) / 0.9)));
    if (cl > 0) molCloud(stage, cam, {...REAL, ballQ: Q, a: [0.66 * cl, 0.66 * cl, 0.66 * cl], size: 4.0, body});
    ballStick(stage, cam, {solid, stick});
    nuclei(stage, cam, M.BETA_REAL, cl * (1 - solid) * smooth((t - 0.6) / 0.5), 0);
    if (t > R.rw0 - 0.2 && t < R.rw1 + 0.4) { unlitRect(stage, 0, 40, W, 60, 1); withAlpha(stage.ctx, win(t, R.rw0, R.rw1, 0.25), () => stage.text('되감기', 540, 1180, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', ...so})); }
  },

  school(stage, t, p, ctx) {
    const R = plan(ctx.tl), yaw = schoolYaw(t, ctx), cam = camera({yaw, tilt: 12, scale: SC.ball, target: MOLT, cy: 880});
    const melt = ramp(t, R.solid0, R.solid1), stick = 1 - ramp(t, R.stickOff0, R.stickOff1);
    // 공이 단단한 면을 잃고 겉면의 점(옅은)과 점선 테두리만 남는다
    if (melt > 0) molCloud(stage, cam, {...REAL, ballQ: () => 0.003 + 0.0 * melt, a: [0.5 * melt, 0.5 * melt, 0.5 * melt], colB: 0, colL: 0, size: 2.2, step: 2, body: 0});
    ballStick(stage, cam, {solid: 1 - melt, stick, outline: melt * 0.9, labels: [fadeIn(t, R.labO, 0.35), fadeIn(t, R.labH, 0.35)]});
    if (t > R.stick - 0.1) withAlpha(stage.ctx, win(t, R.stick, R.stick + 1.4, 0.3), () => { const H = M.hPos(M.BETA_REAL), q = cam.P(M.lerp3([0, 0, 0], H[1], 0.55)); note(stage, '막대 = 결합', q[0] + 120, q[1] + 10, {size: 26, color: PAL.ink}); });
  },

  nucleus(stage, t, p, ctx) {
    const R = plan(ctx.tl), z = ramp(t, R.zoomA0, R.zoomA1);
    const cam = camera({yaw: lerp(schoolYaw(ctx.scene.start, ctx), -28, z), tilt: lerp(12, 0, z), scale: lerp(SC.ball, SC.atom, z), target: M.lerp3(MOLT, [0, 0, 0], z), cy: lerp(880, 790, z), focal: lerp(700, 4000, z)});
    const out = 1 - smooth((t - R.zoomA1 + 0.2) / 0.8);
    if (out > 0) ballStick(stage, cam, {solid: 0, stick: 0, outline: 0.9 * out});
    const size = fadeIn(t, R.size, 0.5);
    atomBoundary(stage, cam, fadeIn(t, R.zoomA1 - 0.3, 0.6), size);
    haze(stage, cam, fadeIn(t, R.spread, 0.9));
    nucleusDot(stage, cam, fadeIn(t, R.zoomA1 - 0.3, 0.3));
    const c = stage.ctx, q = cam.P([0, 0, 0]);
    withAlpha(c, fadeIn(t, R.nuc, 0.4), () => {
      line(c, [[q[0] + 10, q[1] - 8], [q[0] + 150, q[1] - 120]], rgba(PAL.ink, 0.7), 2);
      note(stage, '핵', q[0] + 160, q[1] - 160, {size: 30, color: PAL.ink, align: 'left'});
      note(stage, `실제 핵은 이 점의 약 1/${fmt(NUC_X)}`, q[0] + 160, q[1] - 124, {size: 22, align: 'left'});
    });
    const ra = fadeIn(t, R.whole, 0.4), rr = M.ATOM_R * cam.S;
    if (ra > 0) withAlpha(c, ra, () => {
      line(c, [[q[0], q[1] + 30], [q[0] - rr * 0.707, q[1] + rr * 0.707]], rgba(PAL.ink, 0.55), 2);
      note(stage, '원자 반지름 약 60 pm', q[0] - rr * 0.36 - 20, q[1] + rr * 0.36 + 50, {size: 24, color: PAL.ink, align: 'right'});
    });
    gauge(stage, [['원자 반지름', '약 60 pm', PAL.ink, 38], ['원자 ÷ 핵', '약 2만 배', PAL.warm, 56], ['핵 반지름', '약 3 fm', PAL.ink, 38]], fadeIn(t, R.ratio, 0.4) * fadeOut(t, R.size - 0.2, 0.4));
    if (size > 0) withAlpha(c, size, () => note(stage, '전자가 퍼진 범위 = 원자의 크기', q[0], q[1] - rr - 34, {size: 26, color: PAL.ink}));
    ruler(stage, cam.S, fadeIn(t, R.zoomA1 - 0.3, 0.5));
  },

  cloud(stage, t, p, ctx) {
    const R = plan(ctx.tl), cam = atomCam(), c = stage.ctx, q = cam.P([0, 0, 0]), rr = M.ATOM_R * cam.S;
    // 잘못된 그림: 정해진 길(궤도)을 도는 점 → 지움
    const oa = win(t, R.orbit0, R.haze + 0.6, 0.4), ro = 38 * cam.S;
    const hz = Math.max(1 - smooth((t - ctx.scene.start) / 0.5), fadeIn(t, R.haze, 0.6)) * (1 - 0.6 * ramp(t, R.meas[0] - 0.3, R.meas[0] + 0.5)) * (1 - ramp(t, R.fast0, R.fast1));
    haze(stage, cam, hz);
    atomBoundary(stage, cam, (1 - ramp(t, R.fast0, R.fast1 - 1)) * (1 - 0.8 * win(t, R.orbit0 - 0.3, R.haze + 0.3, 0.4)), 0);
    if (oa > 0) withAlpha(c, oa, () => {
      c.save(); c.setLineDash([10, 10]); ring(c, q[0], q[1], ro, rgba(PAL.ink, 0.7), 2.5); c.restore();
      const stop = Math.min(t, R.strike), th = (stop - R.orbit0) * TAU / 1.8 - Math.PI / 2;
      circle(c, q[0] + Math.cos(th) * ro, q[1] + Math.sin(th) * ro, 9, PAL.neu);
      const sk = ramp(t, R.strike, R.strike + 0.35);
      if (sk > 0) line(c, [[q[0] - ro * 1.25, q[1] + ro * 1.25], [lerp(q[0] - ro * 1.25, q[0] + ro * 1.25, sk), lerp(q[1] + ro * 1.25, q[1] - ro * 1.25, sk)]], PAL.warm, 6);
      if (sk > 0) note(stage, '정해진 길은 없다', q[0], q[1] + ro + 60, {size: 26, color: PAL.warmHi, alpha: sk});
    });
    nucleusDot(stage, cam, 1);
    const N = measured(stage, cam, t, 1, true);
    if (t > R.meas[0] - 0.4) gauge(stage, [['측정한 횟수 = 찍힌 점', `${fmt(N)}번`, PAL.coolHi, 48]], fadeIn(t, R.meas[0] - 0.4, 0.3));
    if (t > R.near - 0.2) boxes(stage, cam, t, R);
    ruler(stage, cam.S, 1);
  },

  pairs(stage, t, p, ctx) {
    const R = plan(ctx.tl), z = ramp(t, R.zoomB0, R.zoomB1);
    const yaw = lerp(-28, lerp(18, 46, ramp(t, R.zoomB1, ctx.scene.end)), z);
    const cam = camera({yaw, tilt: lerp(0, 14, z), scale: lerp(SC.atom, SC.mol, z), target: M.lerp3([0, 0, 0], MOLT, z), focal: lerp(4000, 700, z), cy: lerp(790, MCY, z)});
    if (z < 1) { const ac = atomCam(-28); measured(stage, camera({...{yaw: -28, tilt: 0, scale: lerp(SC.atom, SC.mol, z), target: [0, 0, 0], cy: lerp(790, MCY, z), focal: 4000}}), t, 1 - smooth(z / 0.6), false); void ac; }
    const fin = fadeIn(t, R.zoomB0 + 0.5, 0.9), inner = fadeIn(t, R.inner, 0.5);
    const wB = 1 - ramp(t, R.bond0, R.bond1), wL = 1 - ramp(t, R.lone0, R.lone1);
    const st = {...REAL, wholeB: wB, wholeL: wL, colB: 1 - wB, colL: 1 - wL,
      a: [fin * (0.4 + 0.35 * inner), fin * (0.38 + 0.24 * (1 - wB)), fin * (0.38 + 0.24 * (1 - wL))]};
    molecule(stage, t, st, cam, {nuc: fadeIn(t, R.zoomB1 - 0.5, 0.5), labels: fadeIn(t, R.zoomB1 - 0.3, 0.5) * (1 - fadeIn(t, R.bond0, 0.5))});
    electronGauge(stage, t, R, fadeIn(t, R.ten - 0.2, 0.4));
    // 이름표
    const c = stage.ctx, D = M.dirs(st.beta, st.lam);
    const lb = fadeIn(t, R.bondLab, 0.4), ll = fadeIn(t, R.loneLab, 0.4), li = win(t, R.inner, R.pairUp + 0.6, 0.4);
    if (li > 0) withAlpha(c, li, () => { const q = cam.P([0, 0, 0]); line(c, [[q[0] - 14, q[1] + 6], [q[0] - 210, q[1] + 60]], rgba(PAL.ink, 0.6), 2); note(stage, '안쪽 1쌍(산소 핵 곁)', q[0] - 220, q[1] + 90, {size: 24, color: PAL.ink, align: 'center'}); });
    if (lb > 0) withAlpha(c, lb, () => { const q = cam.P(M.mul(D[0], 70)); line(c, [[q[0] - 30, q[1] + 10], [q[0] - 120, q[1] + 140]], rgba(PAL.coolHi, 0.7), 2); note(stage, '결합 전자쌍', q[0] - 120, q[1] + 170, {size: 28, color: PAL.coolHi}); });
    if (ll > 0) withAlpha(c, ll, () => { const q = cam.P(M.mul(D[2], 70)); line(c, [[q[0] + 30, q[1] - 10], [q[0] + 170, q[1] - 90]], rgba(PAL.warmHi, 0.7), 2); note(stage, '비공유 전자쌍', q[0] + 190, q[1] - 120, {size: 28, color: PAL.warmHi}); });
    ruler(stage, cam.S, 1);
  },

  angle(stage, t, p, ctx) {
    const R = plan(ctx.tl), s0 = ctx.scene.start;
    // 시점: 돌면서 입체를 보이고(s14·s15) → 각이 바뀌는 동안 고정
    const yaw = t < R.hold ? lerp(46, -30, ramp(t, s0, R.ghost - 1.2)) + 48 * ramp(t, R.ghost - 1.2, R.hold) : 18;
    const cam = camera({yaw, tilt: 12, scale: SC.mol, target: MOLT});
    const eq = ramp(t, R.equal0, R.equal1), sw = ramp(t, R.swell0, R.swell1), cl = ramp(t, R.close0, R.close1);
    const beta = lerp(lerp(M.BETA_REAL, M.BETA_TET, eq), M.BETA_REAL, cl);
    const lam = lerp(lerp(M.LAM_REAL, M.BETA_TET, eq), M.LAM_REAL, sw);
    const swell = lerp(1, 1.16, sw), same = eq * (1 - sw);
    const st = {beta, lam, swell, same, a: [0.55, 0.6, 0.6]};
    const tetA = fadeIn(t, R.tet, 0.5) * (1 - 0.45 * fadeIn(t, R.ghost, 0.6)) * fadeOut(t, R.holdEnd, 0.6);
    molecule(stage, t, st, cam, {nuc: 1});
    tetra(stage, cam, tetA, true);   // 잔상은 구름 위에(가려지지 않게)
    const D = M.dirs(beta, lam), tip = (k, r = 62) => M.mul(D[k], r * (k >= 2 ? swell : 1));
    // 밀어냄(s14): 여섯 쌍 모두
    const pa = win(t, R.push, R.equal0, 0.35) * (0.75 + 0.25 * Math.sin((t - R.push) * 5));
    pushArrows(stage, cam, [[tip(0), tip(1)], [tip(2), tip(3)], [tip(0), tip(2)], [tip(1), tip(3)], [tip(0), tip(3)], [tip(1), tip(2)]], pa, PAL.ink, 26 + 14 * ramp(t, R.apart, R.apart + 1));
    // 비공유 쌍이 결합 쌍을 밀어냄(s16): 난색 화살표
    const sa = win(t, R.shove, R.close1 + 0.3, 0.35);
    pushArrows(stage, cam, [[tip(2), tip(0)], [tip(3), tip(1)], [tip(2), tip(1)], [tip(3), tip(0)]], sa, PAL.warmHi, 32);
    // 각 계기와 호
    const deg = 2 * beta, ga = fadeIn(t, R.a109 - 0.2, 0.4) * fadeOut(t, R.holdEnd + 0.2, 0.4);
    arc3(stage, cam, beta, 34, rgba(PAL.ink, 0.85), 3, ga);
    angleGauge(stage, deg, ga, t > R.close0 ? `정사면체(잔상) ${fmt(M.ANG_TET, 1)}° → ${fmt(M.ANG_REAL, 1)}°` : '');
    ruler(stage, cam.S, 1);
  },

  whole(stage, t, p, ctx) {
    const R = plan(ctx.tl), yaw = 18 + 26 * ramp(t, ctx.scene.start + 0.3, ctx.scene.end);
    const cam = camera({yaw, tilt: 12, scale: SC.mol, target: MOLT});
    const wq = ramp(t, R.whole0, R.whole1);
    const st = {...REAL, wholeB: wq, wholeL: wq, colB: 1 - wq, colL: 1 - wq, a: [0.55, lerp(0.6, 0.55, wq), lerp(0.6, 0.55, wq)]};
    molecule(stage, t, st, cam, {nuc: 1});
    const c = stage.ctx, D = M.dirs(st.beta, st.lam);
    // '나눠 본' 경계: 네 갈래를 가르는 점선(갈래 사이)
    const sa = win(t, R.split, R.whole0 + 0.2, 0.4);
    if (sa > 0) withAlpha(c, sa, () => { c.save(); c.setLineDash([6, 8]); for (let k = 0; k < 4; k++) { const A = cam.P([0, 0, 0]), B = cam.P(M.mul(M.norm(M.add(D[k], D[(k + 2) % 4])), 120)); line(c, [A, B], rgba(PAL.ink, 0.35), 2); } c.restore(); });
    const la = fadeIn(t, R.lump, 0.4);
    if (la > 0) withAlpha(c, la, () => { const q = cam.P([0, 30, 0]); note(stage, '산소 쪽이 두툼', q[0], q[1] - 140, {size: 26, color: PAL.ink}); });
    ruler(stage, cam.S, 1);
  },

  polar(stage, t, p, ctx) {
    const R = plan(ctx.tl), s0 = ctx.scene.start;
    const zo = ramp(t, R.nb0, R.nb1 - 0.3);
    const cam = camera({yaw: lerp(44, 6, ramp(t, s0, s0 + 1.6)), tilt: lerp(12, 6, ramp(t, s0, s0 + 1.6)), scale: lerp(SC.mol, SC.nb, zo), target: M.lerp3(MOLT, [0, -30, 0], zo), cy: lerp(MCY, 790, zo)});
    const sh = ramp(t, R.shift0, R.shift1), tn = fadeIn(t, R.neg, 0.7), tp = fadeIn(t, R.pos, 0.7);
    const st = {...REAL, whole: 1, polar: sh, colB: 0, colL: 0, tintN: tn, tintP: tp, a: [0.55, 0.55, 0.55], size: lerp(2.7, 2.2, zo)};
    const na = fadeIn(t, R.nb0, 0.5), nq = ramp(t, R.nb0, R.nb1);
    molCloud(stage, cam, st);   // POS 를 채운다(이웃도 같은 모양)
    if (na > 0) for (const nb of NB) nbCloud(stage, cam, st, nb, nq, na);
    nuclei(stage, cam, st.beta, 1, 0);
    hbLines(stage, cam, fadeIn(t, R.hb, 0.4));
    const c = stage.ctx, H = M.hPos(M.BETA_REAL);
    // 끌어당김: 수소 → 산소 쪽 화살표(결합을 따라)
    const pa = win(t, R.pull, R.shift1 + 0.4, 0.35);
    if (pa > 0) withAlpha(c, pa, () => H.forEach(h => { const A = cam.P(M.mul(h, 0.78)), B = cam.P(M.mul(h, 0.35)); arrow(c, A, B, rgba(PAL.ink, 0.9), 3.5, {head: 14}); }));
    // 부분 전하 이름표
    const dl = (s, p3, col, a) => { if (a <= 0) return; const q = cam.P(p3); note(stage, s, q[0], q[1], {size: 40, role: 'display', weight: 700, color: col, alpha: a}); };
    const lab = 1 - smooth((zo - 0.3) / 0.4);
    dl('δ−', [0, 92, 0], PAL.warmHi, tn * lab); H.forEach(h => dl('δ+', M.add(h, [h[0] < 0 ? -38 : 38, -34, 0]), PAL.coolHi, tp * lab));
    if (t > R.hb) withAlpha(c, fadeIn(t, R.hb + 0.3, 0.4), () => note(stage, '점선 = 서로 끌림(δ+ ··· δ−)', 540, 1160, {size: 24, color: PAL.ink}));
    ruler(stage, cam.S, 1);
  },

  scale(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx;
    const q = ramp(t, R.zoomOut0, R.zoomOut1), z0 = Math.log10(SC.nb), z1 = Math.log10(330 / DROP_R);
    // 분자가 화소보다 작아지는 구간(물만 고르게 보이는 중간 배율)은 빠르게 건너뛴다
    const K = [[0, z0], [0.42, z0 - 1.9], [0.6, -6.05], [1, z1]], qe = q;
    let zz = z1; for (let k = 0; k < K.length - 1; k++) if (qe <= K[k + 1][0]) { const u = (qe - K[k][0]) / (K[k + 1][0] - K[k][0]); zz = lerp(K[k][1], K[k + 1][1], k === 1 ? u : easeInOut(u)); break; }
    const scale = Math.pow(10, zz), cy = 790;
    const toDrop = smooth((q - 0.6) / 0.4), tx = DROP_C[0] * toDrop, ty = -30 + (DROP_C[1] + 30) * toDrop;
    const cam = camera({yaw: 6, tilt: 6, scale, target: [tx, ty, 0], cy});
    // 물(분자 하나하나가 화소보다 작아지면 고른 면): 방울 안
    const spx = 300 * scale, fillA = smooth((14 - spx) / 6);
    const dc = cam.P([DROP_C[0], DROP_C[1], 0]), dr = DROP_R * scale;
    if (fillA > 0) {
      // 방울이 화면을 다 덮을 만큼 크면(가장자리가 화면 밖) 자르지 않는다 — 아주 큰 원으로 자르면 매우 느리다
      const covers = dr > 4000 && Math.hypot(Math.max(Math.abs(dc[0]), Math.abs(W - dc[0])), Math.max(Math.abs(dc[1]), Math.abs(1920 - dc[1]))) < dr;
      c.save(); if (!covers) { c.beginPath(); c.arc(dc[0], dc[1], dr, 0, TAU); c.clip(); }
      const g = covers ? null : c.createRadialGradient(dc[0] - dr * 0.3, dc[1] - dr * 0.35, 0, dc[0], dc[1], dr);
      if (covers) { c.fillStyle = rgba(mix(PAL.water, '#FFFFFF', 0.04), 0.78 * fillA); c.fillRect(0, 0, W, 1920); c.restore(); }
      else {
      g.addColorStop(0, rgba(mix(PAL.water, '#FFFFFF', 0.06), 0.8 * fillA)); g.addColorStop(0.75, rgba(PAL.water, 0.75 * fillA)); g.addColorStop(1, rgba(mix(PAL.water, '#000000', 0.45), 0.85 * fillA));
      c.fillStyle = g; c.fillRect(0, 0, W, 1920); c.restore();
      if (dr < 3000) withAlpha(c, fillA, () => ring(c, dc[0], dc[1], dr, rgba(mix(PAL.water, '#000000', 0.6), 0.9), 3));
      }
    }
    // 분자 격자(단면) — 화소보다 작아지기 전까지
    const fa = (1 - smooth((12 - spx) / 4)) * fadeIn(t, R.zoomOut0, 0.4);
    latticeField(stage, scale, MCX, cy, tx, ty, fa * smooth((SC.nb * 1.05 - scale) / (SC.nb * 0.5)));
    // 가운데 분자와 이웃(처음에는 점 구름, 작아지면 원판)
    const ca = clamp((scale - 0.45) / 0.6), da = (1 - ca) * (1 - smooth((12 - spx) / 4));
    const st = {...REAL, whole: 1, polar: 1, colB: 0, colL: 0, tintN: 1, tintP: 1, a: [0.55 * ca, 0.55 * ca, 0.55 * ca], size: 2.2};
    if (ca > 0) { molCloud(stage, cam, st); for (const nb of NB) nbCloud(stage, cam, st, nb, 1, ca); nuclei(stage, cam, M.BETA_REAL, ca, 0); }
    else M.positions(st, POS, CEN);
    if (da > 0) { const r = Math.max(0.9, 140 * scale); withAlpha(c, da, () => [[0, -10, 0], ...NB.map(nb => nb.O)].forEach(o => { const qq = cam.P(o); circle(c, qq[0], qq[1], r, rgba(PAL.neu, 0.55)); })); }
    // 방울 크기와 분자 수
    const ka = fadeIn(t, R.count, 0.4);
    if (ka > 0) {
      gauge(stage, [['물 한 방울(약 0.05 mL) 속 물 분자', '10²¹ 개보다 많이', PAL.coolHi, 50]], ka);
      withAlpha(c, ka, () => note(stage, '10²¹ = 1조 × 10억', 540, 420, {size: 24}));
    }
    ruler(stage, scale, 1);
  },

  ending(stage, t, p, ctx) {
    const R = plan(ctx.tl), s0 = ctx.scene.start, c = stage.ctx, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
    const xf = smooth((t - s0) / 0.6);
    if (xf < 1) withAlpha(c, 1 - xf, () => scenes.scale(stage, s0 - 0.001, 1, ctx));
    const cam = camera({yaw: 4 + 36 * ramp(t, s0, ctx.scene.end), tilt: 12, scale: SC.mol, target: MOLT, cy: 860});
    withAlpha(c, xf, () => {
      const st = {...REAL, whole: 1, colB: 0, colL: 0, a: [0.6, 0.55, 0.55]};
      ballStick(stage, cam, {solid: 0, stick: 0, outline: 0.35});
      molCloud(stage, cam, st);
      nuclei(stage, cam, st.beta, 1, 0);
    });
    const ea = fadeIn(t, last.start - 0.3, 0.6);
    if (ea > 0) {
      unlitRect(stage, 0, 200, W, 260, 1);
      withAlpha(c, ea, () => {
        const g = c.createLinearGradient(0, 200, 0, 460); g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.15, 'rgba(9,9,11,0.8)'); g.addColorStop(0.85, 'rgba(9,9,11,0.8)'); g.addColorStop(1, 'rgba(9,9,11,0)');
        c.fillStyle = g; c.fillRect(0, 200, W, 260);
        stage.text('물 분자는 공과 막대가 아니라', 540, 262, {role: 'display', weight: 700, size: 42, color: PAL.ink, align: 'center', maxWidth: 1000, ...so});
        stage.text('작은 핵 셋을 감싼 전자 구름', 540, 326, {role: 'display', weight: 700, size: 46, color: PAL.warmHi, align: 'center', maxWidth: 1000, ...so});
        stage.text('다음 원리도 이어서 — 과학쑛츠', 540, 400, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: fadeIn(t, last.start, 0.5)});
      });
    }
  },
};

export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, R = plan(ctx.tl), MO = R.morph, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
  if (id === 'hook' && t < MO[1]) { captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); posterTitle(stage, easeInOut((t - MO[0]) / (MO[1] - MO[0]))); return; }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'ending' && t > last.start - 0.6) { progressBar(stage, t, ctx.tl.duration); return; }
  const L = titleList(id, ctx), a = (id === 'hook' ? 1 : smooth(ctx.scene.p / 0.04)) * fadeOut(t, ctx.scene.end - 0.3, 0.28);
  if (id === 'hook') { headList(stage, t, L, fadeIn(t, MO[1] - 0.2, 0.4)); withAlpha(stage.ctx, fadeIn(t, MO[1], 0.4), () => progressBar(stage, t, ctx.tl.duration)); return; }
  headList(stage, t, L, a);
  progressBar(stage, t, ctx.tl.duration);
}
