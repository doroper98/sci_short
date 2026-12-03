// 30 데이터 센터 — 전기로 계산하고, 그 전기에서 생긴 열을 밖으로 내보내는 곳
// 영상미 문법(2026-11-10): 움직이는 것은 모두 한 사슬의 고리 — 전기가 들어옴(lit) → 서버가 계산(신호, lit) → 전기는 거의 모두 열(난색 무광)
// → 공기·물이 열을 실어 감(한색 → 난색) → 냉각기·지붕의 냉각탑이 밖으로 → 그 냉각에도 전기가 든다(PUE) → 그래서 자리를 고른다.
// 같은 자: 데이터 홀 단면(옆에서 본 모습, 미터) — 홀 134 px/m, 건물·에니악 44 px/m, 랙 330 px/m. 수·길이·비율은 모두 model.mjs.
// 색: 난색 = 에너지가 열이 된 것(더운 공기·열)과 그 앞의 전기(같은 사슬), 한색 = 찬 공기·냉각수. 데이터 신호는 옅은 흰빛.
// 무광: 건물·랙·서버·냉각기·칩·냉각판. lit(): 전기의 흐름(선·펄스), 칩 속 전류 펄스, 광케이블의 빛 신호 — 열(공기)은 빛이 아니다.
import {rgba, mix, clamp, lerp, smooth, easeInOut, easeOut, line, circle, ring, rect, poly, arrow, withAlpha, lit, ensureGain, progressBar, rand} from '../../pipeline/render/index.mjs';
import * as M from './model.mjs';

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.45}};
export const events = [];
export const captionLayout = {};

const W = 1080;
const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B',
  warm: '#FF8A2A', warmHi: '#F5A866', cool: '#5BA8F0', coolHi: '#A9D2FA', sig: '#ECE8DE',
  wall: '#3A3A41', wallHi: '#4A4A52', slab: '#2A2A30', plenum: '#232328',
  rack: '#4B4D55', rackHi: '#62656F', server: '#34363D', serverHi: '#484B54', front: '#6E7280',
  crah: '#56606B', crahHi: '#6C7884', chip: '#3C3E46', die: '#55585F', copper: '#8B7A66',
};
const CORE = c => mix(c, '#FFFFFF', 0.5);
const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
const win = (t, a, b, d = 0.35) => fadeIn(t, a, d) * fadeOut(t, b, d);
const ramp = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fmt = (x, n = 0) => x.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});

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
const label = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 28, weight: 700, color: PAL.ink, align: 'center', ...so, ...o});
/** 계기(머리글 아래 한 줄): items = [[이름, 값, 색, 크기]] */
function gauge(stage, items, a = 1, y = 345) {
  if (a <= 0) return; const c = stage.ctx, n = items.length;
  withAlpha(c, a, () => items.forEach((it, i) => {
    const x = n === 1 ? 540 : n === 2 ? (i ? 760 : 320) : 200 + i * 340;
    note(stage, it[0], x, y - 32, {size: 24});
    uText(stage, it[1], x, y + 14, {role: 'display', size: it[3] || 44, weight: 700, color: it[2] || PAL.ink, align: 'center', ...so});
  }));
}
/** 자 막대: 같은 자(px/m) */
function scaleBar(stage, x, y, px, txt, a = 1) {
  if (a <= 0) return; const c = stage.ctx;
  withAlpha(c, a, () => {
    line(c, [[x, y], [x + px, y]], PAL.muted, 3, {cap: 'butt'});
    line(c, [[x, y - 9], [x, y + 9]], PAL.muted, 3, {cap: 'butt'}); line(c, [[x + px, y - 9], [x + px, y + 9]], PAL.muted, 3, {cap: 'butt'});
    note(stage, txt, x + px / 2, y + 28, {size: 24});
  });
}

// ---------- 카메라: 세계(미터) → 화면 ----------
// 세계 점 (fx, fy) 가 화면 (sx, sy) 에, 1 m = s px.
const CAM = {
  hall: {s: 134, fx: 0, fy: 0, sx: 100, sy: 1060},
  hook: {s: 140, fx: 3.12, fy: 1.5, sx: 525, sy: 860},
  bldg: {s: 44, fx: 0, fy: 0, sx: 128, sy: 760},
  rack: {s: 300, fx: M.HALL.r1[0], fy: 0, sx: 600, sy: 1110},
};
function camLerp(a, b, q) {
  q = clamp(q);
  const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), q));
  // 같은 세계 점을 두 카메라가 놓는 화면 자리를 잇는다(확대·축소가 한 점을 향해 이어짐)
  const fx = b.fx, fy = b.fy, ax = a.sx + (fx - a.fx) * a.s, ay = a.sy - (fy - a.fy) * a.s;
  return {s, fx, fy, sx: lerp(ax, b.sx, q), sy: lerp(ay, b.sy, q)};
}
const X = (k, x) => k.sx + (x - k.fx) * k.s;
const Y = (k, y) => k.sy - (y - k.fy) * k.s;
const P = (k, p) => [X(k, p[0]), Y(k, p[1])];
function wrect(c, k, x0, y0, x1, y1, fill, stroke, lw = 1.5) { const a = X(k, x0), b = Y(k, y1); rect(c, a, b, X(k, x1) - a, Y(k, y0) - b, 0, fill, stroke, lw); }

// =====================================================================================================
// 시계
// =====================================================================================================
let PL = null, PTL = null;
function plan(tl) { if (PTL !== tl) { PL = M.plan(tl); PTL = tl; } return PL; }

// =====================================================================================================
// 공기 흐름(설명 모형): 길 = 세계 좌표 꺾은선, 입자는 일정한 빠르기로 길을 돈다. 온도(0 찬 → 1 더운)는 길의 구간마다.
// =====================================================================================================
const H = M.HALL, RH = M.RACK_H;
function pathOf(pts, temps) {           // temps: 꼭짓점마다 온도(0..1)
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return {pts, temps, L, len: L[L.length - 1]};
}
function along(pa, d) {
  d = ((d % pa.len) + pa.len) % pa.len;
  let i = 1; while (i < pa.L.length - 1 && pa.L[i] < d) i++;
  const q = (d - pa.L[i - 1]) / Math.max(1e-9, pa.L[i] - pa.L[i - 1]);
  const a = pa.pts[i - 1], b = pa.pts[i];
  return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(pa.temps[i - 1], pa.temps[i], q)];
}
const CRX = 0.45, PLY = -0.3, CPY = 3.3, cMid = (H.cold[0] + H.cold[1]) / 2;
const hAmid = (H.hotA[0] + H.hotA[1]) / 2, hBmid = (H.hotB[0] + H.hotB[1]) / 2;
// 나눔 배치: 두 줄 모두 찬 통로에서 마시고 뒤의 뜨거운 통로로 낸다
function sepPaths(h) {
  return [
    pathOf([[CRX, 1.0], [CRX, PLY], [cMid - 0.2, PLY], [cMid - 0.2, 0.05], [H.r1[1] + 0.05, h], [H.r1[0] - 0.05, h], [hAmid, h + 0.4], [hAmid, M.CEIL], [hAmid, CPY], [CRX, CPY], [CRX, H.crahH], [CRX, 1.0]],
      [0.05, 0, 0, 0, 0, 1, 1, 0.95, 0.95, 0.9, 0.85, 0.05]),
    pathOf([[CRX, 1.0], [CRX, PLY], [cMid + 0.2, PLY], [cMid + 0.2, 0.05], [H.r2[0] - 0.05, h], [H.r2[1] + 0.05, h], [hBmid, h + 0.4], [hBmid, M.CEIL], [hBmid, CPY], [CRX, CPY], [CRX, H.crahH], [CRX, 1.0]],
      [0.05, 0, 0, 0, 0, 1, 1, 0.95, 0.95, 0.9, 0.85, 0.05]),
  ];
}
// 섞임 배치(옛 서버실): 두 줄이 모두 오른쪽을 본다 — 뒤 줄의 더운 바람이 가운데 통로로 나와 앞 줄이 그것을 마신다, 찬 공기 일부는 서버를 거치지 않고 돌아감
function mixPaths(h) {
  const rIn = M.RECIRC_MIX * 1;           // 섞여 들어가는 몫(색에 반영)
  return [
    pathOf([[CRX, 1.0], [CRX, PLY], [cMid - 0.2, PLY], [cMid - 0.2, 0.05], [H.r1[1] + 0.05, h], [H.r1[0] - 0.05, h], [hAmid, h + 0.4], [hAmid, M.CEIL], [hAmid, CPY], [CRX, CPY], [CRX, H.crahH], [CRX, 1.0]],
      [0.05, 0, 0, 0, rIn, 1, 1, 0.95, 0.95, 0.9, 0.85, 0.05]),
    pathOf([[CRX, 1.0], [CRX, PLY], [hBmid, PLY], [hBmid, 0.05], [H.r2[1] + 0.05, h], [H.r2[0] - 0.05, h], [H.r1[1] + 0.05, h * 0.9 + 0.1], [H.r1[0] - 0.05, h * 0.9 + 0.1], [hAmid, h + 0.5], [hAmid, M.CEIL], [hAmid, CPY], [CRX, CPY], [CRX, H.crahH], [CRX, 1.0]],
      [0.05, 0, 0, 0, 0.15, 0.9, 0.9, 1, 1, 0.95, 0.95, 0.9, 0.85, 0.05]),
    pathOf([[CRX, 1.0], [CRX, PLY], [cMid, PLY], [cMid, 0.05], [cMid + 0.1, 1.5], [cMid, M.CEIL], [cMid, CPY], [CRX, CPY], [CRX, H.crahH], [CRX, 1.0]],
      [0.05, 0, 0, 0, 0.05, 0.25, 0.3, 0.3, 0.3, 0.05]),
  ];
}
const LANES = 8, PER = 13;
const SEP = [], MIX = [];
for (let i = 0; i < LANES; i++) { const h = 0.18 + (RH - 0.3) * i / (LANES - 1); SEP.push(sepPaths(h)); MIX.push(mixPaths(h)); }
const AIR_V = 0.75;                     // 입자의 빠르기(m/s, 설명용 — 실제 공기보다 느림)
function airParticles(stage, k, t, sysList, a = 1, wts = null) {
  if (a <= 0) return; const c = stage.ctx;
  withAlpha(c, a, () => {
    sysList.forEach((paths, li) => paths.forEach((pa, pi) => {
      const n = pi === 2 ? 3 : PER;
      for (let j = 0; j < n; j++) {
        const d = t * AIR_V + pa.len * (j + rand(li * 31 + pi * 7 + j) * 0.6) / n;
        const [x, y, T] = along(pa, d);
        const col = mix(PAL.cool, PAL.warm, clamp(T));
        circle(c, X(k, x), Y(k, y), Math.max(2.6, k.s * 0.026), rgba(col, 0.9));
      }
    }));
  });
}

// =====================================================================================================
// 데이터 홀 단면
// st = {heat 서버 온도 0..1, haze 홀 공기 0..1(냉각을 멈춘 모형), hotAisle 뜨거운 통로 0..1, power 0..1, flip 0(섞임: 둘째 줄이 오른쪽을 봄)..1(나눔),
//       signal 0..1, air 0..1, airMode 0(섞임)..1(나눔), crahOn 0..1, roof 0..1(지붕 냉각탑과 밖으로 나가는 열), labels 0..1}
// =====================================================================================================
function rackSide(stage, k, x0, front, st, heat, o = {}) {
  if (o.empty) { wrect(stage.ctx, k, x0, 0, x0 + M.RACK_D, RH + 0.02, '#1C1D21', null); wrect(stage.ctx, k, x0, 0, x0 + 0.02, RH + 0.02, PAL.rackHi, null); wrect(stage.ctx, k, x0 + M.RACK_D - 0.02, 0, x0 + M.RACK_D, RH + 0.02, '#3A3C43', null); return; }
  // front: +1 = 앞면이 오른쪽, −1 = 왼쪽. 옆에서 본 랙: 42칸, 서버 슬랩, 앞면에 숨구멍 띠.
  const c = stage.ctx, x1 = x0 + M.RACK_D, s = k.s;
  wrect(c, k, x0, 0, x1, RH + 0.02, '#1C1D21', null);
  const pad = 0.025, gap = Math.max(0.0015, 1.3 / s);          // 칸 사이 틈은 화면에서 1 px 넘게(서버 하나하나가 보이게)
  for (const sl of M.SLOTS) {
    const y0 = sl.u0 * M.U_M + gap / 2, y1 = (sl.u0 + sl.n) * M.U_M - gap / 2;
    const base = sl.kind === 'switch' ? '#4E6274' : PAL.serverHi;
    const col = mix(base, '#8A5A3A', clamp(heat) * (sl.kind === 'switch' ? 0.3 : 0.8));
    wrect(c, k, x0 + pad, y0, x1 - pad, y1, col, null);
    if (s * M.U_M > 5) wrect(c, k, x0 + pad, y1 - Math.min(0.008, (y1 - y0) * 0.25), x1 - pad, y1, rgba('#FFFFFF', 0.10), null);
    // 앞면(찬 공기를 빨아들이는 쪽) 숨구멍 띠 — 밝은 회색
    const fx0 = front > 0 ? x1 - pad - 0.06 : x0 + pad, fx1 = fx0 + 0.06;
    wrect(c, k, fx0, y0, fx1, y1, '#8A909C', null);
  }
  // 옆 기둥(무광 명암)
  wrect(c, k, x0, 0, x0 + 0.02, RH + 0.02, PAL.rackHi, null); wrect(c, k, x1 - 0.02, 0, x1, RH + 0.02, '#3A3C43', null);
  if (o.frontMark) withAlpha(c, o.frontMark, () => {
    const xf = front > 0 ? x1 + 0.08 : x0 - 0.08;
    arrow(c, [X(k, xf + front * 0.25), Y(k, RH * 0.5)], [X(k, xf), Y(k, RH * 0.5)], PAL.coolHi, Math.max(2, s * 0.02), {head: Math.max(10, s * 0.08)});
  });
}
function hall(stage, k, t, st) {
  const c = stage.ctx, s = k.s, x1 = H.x1;
  // 건물 껍데기(무광): 바닥판, 지붕판, 벽
  wrect(c, k, -0.12, -M.FLOOR_D - 0.18, x1 + 0.12, -M.FLOOR_D, PAL.wall, null);
  wrect(c, k, -0.12, M.CEIL + M.CEIL_D, x1 + 0.12, M.CEIL + M.CEIL_D + 0.16, PAL.wall, null);
  wrect(c, k, -0.12, -M.FLOOR_D, 0, M.CEIL + M.CEIL_D, PAL.wallHi, null);
  wrect(c, k, x1, -M.FLOOR_D, x1 + 0.12, M.CEIL + M.CEIL_D, PAL.wallHi, null);
  // 바닥 아래·천장 위 공기 길(어둡게)
  wrect(c, k, 0, -M.FLOOR_D, x1, 0, PAL.plenum, null);
  wrect(c, k, 0, M.CEIL, x1, M.CEIL + M.CEIL_D, PAL.plenum, null);
  // 홀 공기가 열로 차오름(냉각을 멈춘 모형) — 넓은 면이 난색으로
  if (st.haze > 0) withAlpha(c, st.haze, () => {
    const g = c.createLinearGradient(0, Y(k, M.CEIL + M.CEIL_D), 0, Y(k, -M.FLOOR_D));
    g.addColorStop(0, rgba(PAL.warm, 0.56)); g.addColorStop(0.6, rgba(PAL.warm, 0.42)); g.addColorStop(1, rgba(PAL.warm, 0.3));
    c.fillStyle = g; c.fillRect(X(k, 0), Y(k, M.CEIL + M.CEIL_D), x1 * s, (M.CEIL + M.CEIL_D + M.FLOOR_D) * s);
  });
  // 뜨거운 통로의 더운 공기: 서버 뒤에서 나와 천장 창살로 오르는 덩어리(난색 무광), 찬 통로: 바닥 타일에서 오르는 찬 공기(한색)
  const blobs = (a, b, y0, y1, col, amt, seed) => withAlpha(c, amt, () => {
    for (let i = 0; i < 12; i++) {
      const u = (t * AIR_V * 0.5 / (y1 - y0) + i / 12 + rand(seed + i) * 0.05) % 1, xx = lerp(a + 0.25, b - 0.25, rand(seed * 3 + i)), yy = lerp(y0, y1, u);
      const g = c.createRadialGradient(X(k, xx), Y(k, yy), 0, X(k, xx), Y(k, yy), 0.32 * s);
      const al = 0.22 * Math.sin(Math.PI * u);
      g.addColorStop(0, rgba(col, al)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(X(k, xx) - 0.32 * s, Y(k, yy) - 0.32 * s, 0.64 * s, 0.64 * s);
    }
  });
  if (st.hotAisle > 0) { blobs(H.hotA[0], H.hotA[1], 0.3, M.CEIL, PAL.warm, st.hotAisle, 11); blobs(H.hotB[0], H.hotB[1], 0.3, M.CEIL, PAL.warm, st.hotAisle, 37); }
  if (st.coldAisle > 0) blobs(H.cold[0], H.cold[1], 0.0, RH, PAL.cool, st.coldAisle * 0.8, 71);
  // 바닥판(타일) — 찬 통로는 구멍 난 타일
  line(c, [P(k, [0, 0]), P(k, [x1, 0])], '#5A5A62', Math.max(2, s * 0.025), {cap: 'butt'});
  for (let x = H.cold[0] + 0.1; x < H.cold[1] - 0.05; x += 0.12) line(c, [P(k, [x, 0]), P(k, [x + 0.06, 0])], PAL.plenum, Math.max(2, s * 0.025), {cap: 'butt'});
  // 천장(뜨거운 통로 위는 빨아들이는 창살)
  line(c, [P(k, [0, M.CEIL]), P(k, [x1, M.CEIL])], '#5A5A62', Math.max(2, s * 0.025), {cap: 'butt'});
  for (const [a, b] of [H.hotA, H.hotB]) for (let x = a + 0.1; x < b - 0.05; x += 0.12) line(c, [P(k, [x, M.CEIL]), P(k, [x + 0.06, M.CEIL])], PAL.plenum, Math.max(2, s * 0.025), {cap: 'butt'});
  // 냉각기(CRAH, 무광 덩어리) — 위로 더운 공기를 받아 코일로 식혀 바닥 아래로 내보냄
  wrect(c, k, H.crah[0] + 0.04, 0, H.crah[1] - 0.04, H.crahH, PAL.crah, null);
  wrect(c, k, H.crah[0] + 0.04, 0, H.crah[0] + 0.12, H.crahH, PAL.crahHi, null);
  wrect(c, k, CRX - 0.18, H.crahH, CRX + 0.18, M.CEIL, PAL.crah, null);           // 천장 위 길로 이어진 목
  for (let i = 0; i < 6; i++) { const y = 0.9 + i * 0.16; line(c, [P(k, [H.crah[0] + 0.15, y]), P(k, [H.crah[1] - 0.12, y])], mix(PAL.crah, PAL.cool, 0.35 + 0.4 * (st.crahOn ?? 1)), Math.max(1.5, s * 0.018)); }
  // 팬(돈다 — 냉각기가 일할 때만)
  { const [fx, fy] = P(k, [CRX + 0.02, 0.45]), r = 0.22 * s, ang = t * 6 * (st.crahOn ?? 1);
    circle(c, fx, fy, r, '#3A4048'); for (let b = 0; b < 3; b++) { const a0 = ang + b * 2.094; line(c, [[fx, fy], [fx + Math.cos(a0) * r * 0.85, fy + Math.sin(a0) * r * 0.85]], '#7C8894', Math.max(2, s * 0.03)); } }
  // 랙 두 줄
  const f2 = Math.cos(Math.PI * (1 - clamp(st.flip ?? 1)));   // 섞임 −1(오른쪽 봄) → 나눔 +1(왼쪽 봄) — 랙이 제자리에서 돈다
  rackSide(stage, k, H.r1[0], +1, st, st.heat, {frontMark: st.frontMark || 0, empty: st.emptyR1});
  {
    const cx = (H.r2[0] + H.r2[1]) / 2, sx = Math.abs(f2) < 0.02 ? 0.02 : f2;
    c.save(); c.translate(X(k, cx), 0); c.scale(Math.abs(sx), 1); c.translate(-X(k, cx), 0);
    rackSide(stage, k, H.r2[0], sx > 0 ? -1 : +1, st, st.heat, {frontMark: st.frontMark || 0});
    c.restore();
  }
  // 전기: 바깥에서 들어와 천장 아래 배선로를 따라 랙마다(lit — 에너지)
  const busY = 2.5, drops = [H.r1[0] + 0.15, H.r2[1] - 0.15];
  wrect(c, k, 0.9, busY - 0.04, H.r2[1], busY + 0.04, '#44464D', null);
  if (st.power > 0) {
    const pw = Math.max(2.5, s * 0.03), q = st.power, xs = st.feedX ?? -0.9, xEnd = lerp(xs, H.r2[1] + 0.8, clamp(q));
    lit(stage, cc => {
      const segs = [[[xs, busY], [Math.min(xEnd, H.r2[1]), busY]]];
      for (const dx of drops) if (xEnd > dx) segs.push([[dx, busY], [dx, lerp(busY, RH + 0.02, clamp((xEnd - dx) / 0.6))]]);
      for (const sg of segs) { const pts = sg.map(p => P(k, p)); line(cc, pts, rgba(PAL.warm, 0.9), pw); line(cc, pts, rgba(CORE(PAL.warm), 0.95), pw * 0.4); }
      // 흐름의 방향을 보이는 펄스(같은 빠르기)
      for (let i = 0; i < 9; i++) {
        const u = ((t * 0.8 + i / 9) % 1), x = lerp(xs, H.r2[1], u);
        if (x < xEnd) circle(cc, X(k, x), Y(k, busY), pw * 1.1, CORE(PAL.warm));
      }
    }, {gain: 0.8 * q});
  }
  // 광케이블: 랙 맨 위 통신 장비 → 위의 선반 → 벽 밖으로(빛 신호, lit)
  const trayY = 2.75;
  wrect(c, k, H.r1[0], trayY - 0.03, x1, trayY + 0.03, '#3E4047', null);
  if (st.signal > 0) {
    const sw = [H.r1[1] - 0.2, H.r2[0] + 0.2];
    lit(stage, cc => {
      for (const sx of sw) line(cc, [P(k, [sx, RH]), P(k, [sx, trayY])], rgba(PAL.sig, 0.6), Math.max(1.5, s * 0.012));
      const xo = st.fiberEnd ?? x1 + 1.2;
      line(cc, [P(k, [H.r1[1] - 0.2, trayY]), P(k, [xo, trayY])], rgba(PAL.sig, 0.6), Math.max(1.5, s * 0.012));
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.45 + i / 6) % 1, dir = i % 2 ? 1 : -1, x = dir > 0 ? lerp(H.r1[1] - 0.2, xo, u) : lerp(xo, H.r1[1] - 0.2, u);
        circle(cc, X(k, x), Y(k, trayY), Math.max(2.5, s * 0.022), PAL.sig);
      }
    }, {gain: 0.55 * st.signal});
  }
  // 공기
  if (st.air > 0) {
    const m = clamp(st.airMode ?? 1);
    if (m < 1) airParticles(stage, k, t, MIX, st.air * (1 - m));
    if (m > 0) airParticles(stage, k, t, SEP, st.air * m);
  }
}
/** 지붕 위 냉각탑: 냉각기의 열을 물로 받아 바깥 공기로 내보낸다(더운 공기가 위로 나감) */
function roofUnit(stage, k, t, a = 1, heatOut = 1, rise = 1.6) {
  if (a <= 0) return; const c = stage.ctx, s = k.s, top = M.CEIL + M.CEIL_D + 0.16;
  withAlpha(c, a, () => {
    // 물길: 냉각기 ↔ 지붕(찬 물 내려옴 · 데워진 물 올라감)
    const x0 = 0.16, x1 = 0.3;
    line(c, [P(k, [x0, H.crahH - 0.3]), P(k, [x0, top + 0.1])], PAL.cool, Math.max(3, s * 0.035), {cap: 'butt'});
    line(c, [P(k, [x1, H.crahH - 0.3]), P(k, [x1, top + 0.1])], mix(PAL.warm, '#7A5A44', 0.3), Math.max(3, s * 0.035), {cap: 'butt'});
    wrect(c, k, -0.05, top, 1.35, top + 0.85, PAL.crah, null);
    wrect(c, k, -0.05, top, 0.08, top + 0.85, PAL.crahHi, null);
    const [fx, fy] = P(k, [0.65, top + 0.85]);
    rect(c, fx - 0.42 * s, fy - 0.05 * s, 0.84 * s, 0.08 * s, 2, '#3A4048');
    // 밖으로 나가는 열(무광 난색 덩어리 — 공기가 열을 싣고 오름)
    for (let i = 0; i < 14; i++) {
      const u = (t * 0.35 + i / 14) % 1, xx = 0.65 + (rand(i) - 0.5) * 0.7 + Math.sin(u * 5 + i) * 0.08, yy = top + 0.9 + u * rise;
      circle(c, X(k, xx), Y(k, yy), s * (0.05 + 0.07 * u), rgba(PAL.warm, 0.5 * (1 - u) * heatOut));
    }
  });
}

// =====================================================================================================
// 포스터(0초 = 썸네일): 흰 물음 위, 주제어(데이터 센터)가 가장 크게. 답은 쓰지 않는다.
// =====================================================================================================
const POSTER = {q: ['들어간 전기가 거의 다 열이 되는 곳,', '그 전기로 무엇을 할까?'], a: '데이터 센터', qy: 150, ay: 370, QS: 56, AS: 132};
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
function titleList(id, R) {
  switch (id) {
    case 'hook': return [[-Infinity, '데이터 홀 단면 · 설명 모형', '전기가 들어오면']];
    case 'origin': return [[-Infinity, '서버를 모은 건물', '데이터 센터'], [R.eniac0 - 0.3, '1946년 · 같은 자', '에니악의 방']];
    case 'heat': return [[-Infinity, '칩 확대 · 설명 모형', '켜고 끌 때마다 전류'], [R.sig - 0.4, '들어간 만큼 나온다', '거의 모두 열'], [R.back0, '데이터 센터가 하는 일', '계산하고, 열을 내보낸다']];
    case 'rack': return [[-Infinity, '랙 · 옆에서 본 모습', '한 칸 44.45 mm'], [R.net - 0.3, '랙 안의 망', '통신 장비와 광케이블'], [R.sub - 0.3, '전기가 들어오는 길', '변전 → 배터리 → 랙'], [R.kwAvg - 0.2, '같은 자 · 킬로와트', '랙 하나가 쓰는 전기']];
    case 'air': return [[-Infinity, '설명 모형 · 공기 흐름은 느리게', '공기로 식히기'], [R.flip0 - 0.3, '랙의 방향을 바꾸면', '찬 통로와 뜨거운 통로'], [R.sep - 0.3, '섞이지 않으면', '데워진 공기만 냉각기로']];
    case 'liquid': return [[-Infinity, '같은 부피 · 같은 온도만큼', '물과 공기'], [R.plate0, '냉각판', '칩에 물을 붙인다']];
    case 'pue': return [[-Infinity, '전체 전력 ÷ IT 장비 전력', 'PUE'], [R.avg - 0.3, '세계 평균(조사)', '약 1.5']];
    case 'place': return [[-Infinity, '바깥 공기가 차면', '냉동기가 쉰다'], [R.far0, `멀면 늦다 · 실제 약 0.01초를 약 ${fmt(Math.round(M.SLOWDOWN / 10) * 10)}배 느리게`, '빛의 왕복']];
    case 'close': return [[-Infinity, '데이터 센터', '계산하고, 열을 내보낸다']];
  }
  return [[-Infinity, '', '']];
}
function captionBand(c) { const g = c.createLinearGradient(0, 1236, 0, 1920); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.42)'); g.addColorStop(0.4, 'rgba(8,8,10,0.32)'); g.addColorStop(0.65, 'rgba(8,8,10,0.1)'); g.addColorStop(1, 'rgba(8,8,10,0.1)'); c.fillStyle = g; c.fillRect(0, 1236, W, 684); }
function topBand(c) { const g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, 'rgba(8,8,10,0.7)'); g.addColorStop(0.7, 'rgba(8,8,10,0.35)'); g.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 290); }

// =====================================================================================================
// 장면
// =====================================================================================================
function hookState(t, R) {
  // 0초부터: 전기가 들어오고(0~0.6 s) 서버가 데워지며 홀 공기가 열로 차오른다(0.15~1.9 s, 냉각을 멈춘 모형) → 3.0~4.0 s 되감기
  const back = ramp(t, R.rw0, R.rw1);
  const fwd = q => q * (1 - back);
  return {power: fwd(ramp(t, R.on0, R.on1)), heat: fwd(ramp(t, R.heat0, R.heat1 * 0.8)), haze: fwd(ramp(t, R.heat0 + 0.1, R.heat1)), hotAisle: 0, signal: 0, air: 0, crahOn: 0, flip: 1};
}
function hallBase(t) { return {power: 1, heat: 0.55, haze: 0, hotAisle: 0.8, coldAisle: 0.6, signal: 1, air: 1, airMode: 1, crahOn: 1, flip: 1}; }

export const scenes = {
  hook(stage, t, p, ctx) {
    const R = plan(ctx.tl), st = hookState(t, R);
    hall(stage, CAM.hook, t, st);
    const c = stage.ctx;
    // 되감기 표시 · 모형 표시(0초 프레임에는 없음)
    withAlpha(c, win(t, 1.2, R.rw0 - 0.1, 0.3), () => note(stage, '설명 모형 · 냉각을 멈추면', 540, 1215, {size: 26}));
    withAlpha(c, win(t, R.rw0, R.rw1 + 0.3, 0.2), () => note(stage, '되감기', 540, 1215, {size: 28, color: PAL.ink}));
    withAlpha(c, fadeIn(t, R.rw1 + 0.3, 0.6) * fadeOut(t, ctx.scene.end - 0.4), () => {
      note(stage, '냉각기', X(CAM.hook, CRX), Y(CAM.hook, H.crahH) - 26, {size: 24});
      note(stage, '서버 랙', X(CAM.hook, (H.r1[0] + H.r1[1]) / 2), Y(CAM.hook, RH) - 26, {size: 24});
      note(stage, '서버 랙', X(CAM.hook, (H.r2[0] + H.r2[1]) / 2), Y(CAM.hook, RH) - 26, {size: 24});
    });
  },

  origin(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, q = ramp(t, R.out0, R.out1), k = camLerp(CAM.hook, CAM.bldg, q);
    // 같은 홀이 세 번 이어진 건물(설명 모형) — 확대에서 물러나며 이웃 칸이 보인다
    const mods = 3, mw = H.x1 + 0.12;
    for (let m = mods - 1; m >= 0; m--) {
      const km = {...k, fx: k.fx - m * mw};
      const st = {power: 1, heat: 0.4, haze: 0, hotAisle: 0, coldAisle: 0, signal: 1, air: 0, crahOn: 1, flip: 1, feedX: m === 0 ? -0.9 : -0.12, fiberEnd: m === mods - 1 ? H.x1 + 1.6 : H.x1 + 0.12};
      withAlpha(c, m === 0 ? 1 : fadeIn(t, R.out0 + 0.5, 0.8), () => hall(stage, km, t, st));
    }
    // 서버 이름표, 데이터가 오가는 일
    const kb = k;
    withAlpha(c, fadeIn(t, R.server, 0.4) * fadeOut(t, R.eniac0 - 0.2), () => {
      const [x, y] = P(kb, [(H.r1[0] + H.r1[1]) / 2, RH]);
      line(c, [[x, y - 4], [x, y - 70]], PAL.muted, 2);
      label(stage, '서버 = 컴퓨터', x + 6, y - 96, {size: 28});
    });
    // 바깥과 주고받는 데이터(광케이블의 빛 신호): 건물 오른쪽 벽 → 화면 오른쪽
    withAlpha(c, fadeIn(t, R.calc, 0.4) * fadeOut(t, R.eniac0 - 0.2), () => {
      const kinds = [['계산', R.calc], ['저장', R.store], ['주고받기', R.trade]];
      kinds.forEach(([s, t0], i) => withAlpha(c, lerp(0.35, 1, fadeIn(t, t0, 0.3)), () => note(stage, s, 300 + i * 240, 345, {role: 'display', size: 40, weight: 700, color: t >= t0 ? PAL.ink : PAL.muted})));
      withAlpha(c, fadeIn(t, R.trade, 0.4), () => {
        const yF = Y(kb, 2.75);
        note(stage, '광케이블로 바깥과', 790, yF - 74, {size: 24});
        note(stage, '영상 · 검색 · 인공지능', 790, yF - 42, {size: 26, color: PAL.ink});
      });
    });
    // 에니악(1946)의 방: 같은 자(44 px/m), 건물 아래
    const ea = fadeIn(t, R.eniac0, 0.8);
    if (ea > 0) withAlpha(c, ea, () => {
      const ke = {s: CAM.bldg.s, fx: 0, fy: 0, sx: 210, sy: 1070};
      const RW = 15.2, RHt = 3.2;                       // 30 × 50 피트 방(옆에서 본 긴 변), 천장 높이는 어림
      wrect(c, ke, -0.15, -0.2, RW + 0.15, 0, PAL.wall, null);
      wrect(c, ke, -0.15, RHt, RW + 0.15, RHt + 0.15, PAL.wall, null);
      wrect(c, ke, -0.15, 0, 0, RHt, PAL.wallHi, null); wrect(c, ke, RW, 0, RW + 0.15, RHt, PAL.wallHi, null);
      // 패널 줄(높이 약 2.4 m) — 무광
      for (let i = 0; i < 20; i++) { const x0 = 0.5 + i * 0.71; wrect(c, ke, x0, 0, x0 + 0.62, 2.44, i % 2 ? '#43454C' : '#4A4C54', null); for (let j = 0; j < 5; j++) wrect(c, ke, x0 + 0.08, 0.35 + j * 0.42, x0 + 0.54, 0.5 + j * 0.42, '#5A5C64', null); }
      // 전선(lit) — 150 kW 가 방으로
      const q2 = ramp(t, R.room, R.kw150);
      lit(stage, cc => { const a = P(ke, [-2.6, 2.9]), b = P(ke, [lerp(-2.6, RW - 0.5, q2), 2.9]); line(cc, [a, b], rgba(PAL.warm, 0.9), 4); line(cc, [a, b], CORE(PAL.warm), 1.6); }, {gain: 0.8});
      scaleBar(stage, 210, 1112, 10 * CAM.bldg.s, '10 m (건물과 같은 자)', 1);
      note(stage, '에니악(1946) · 방 하나', X(ke, RW / 2), Y(ke, RHt) - 26, {size: 26, color: PAL.ink});
    });
    gauge(stage, [['에니악이 쓴 전기', '150 kW', PAL.warmHi, 56]], fadeIn(t, R.kw150, 0.3), 345);
    withAlpha(c, fadeIn(t, R.kw150 + 0.2, 0.4), () => note(stage, '에니악 약 150 kW (자료에 따라 140 kW)', 540, 410, {size: 24}));
  },

  heat(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, s0 = ctx.scene.start;
    const back = ramp(t, R.back0, R.back1);
    // 배경: 홀(어둡게) — 확대한 곳은 첫 줄 랙의 서버 하나
    const kh = CAM.hall;
    withAlpha(c, lerp(0.18, 1, back), () => { hall(stage, kh, t, {...hallBase(t), air: back, signal: 1}); roofUnit(stage, kh, t, back, 1, 0.9); });
    const cz = 1 - back;
    if (cz <= 0) {
      withAlpha(c, fadeIn(t, R.compute, 0.4), () => label(stage, '전기 → 계산', 560, Y(kh, 2.5) - 36, {size: 30, color: PAL.warmHi}));
      withAlpha(c, fadeIn(t, R.vent - 0.3, 0.4), () => label(stage, '열 → 밖으로', 470, Y(kh, 4.4), {size: 30, color: PAL.warmHi}));
      return;
    }
    const open = ramp(t, R.zoomC0, R.zoomC1) * cz;
    // 확대 테두리 선(어디를 보는지)
    const srv = M.SLOTS[6], sy0 = Y(kh, srv.u0 * M.U_M), sx0 = X(kh, H.r1[0]), sx1 = X(kh, H.r1[1]);
    const box = {x: 110, y: 430, w: 860, h: 560};
    withAlpha(c, open, () => {
      rect(c, sx0, sy0 - srv.n * M.U_M * kh.s, sx1 - sx0, srv.n * M.U_M * kh.s, 0, null, PAL.coolHi, 2);
      line(c, [[sx0, sy0], [box.x, box.y + box.h]], rgba(PAL.coolHi, 0.5), 1.5); line(c, [[sx1, sy0], [box.x + box.w, box.y + box.h]], rgba(PAL.coolHi, 0.5), 1.5);
      rect(c, box.x, box.y, box.w, box.h, 6, '#202024', PAL.coolHi, 2);
      // 칩 패키지와 다이(무광)
      const cx = 540, cy = 720;
      rect(c, cx - 300, cy - 230, 600, 460, 10, PAL.chip);
      rect(c, cx - 300, cy - 230, 600, 16, 10, '#4A4C55');
      rect(c, cx - 250, cy - 190, 500, 380, 4, PAL.die);
      // 스위치 격자: 켜지고 꺼질 때마다 전하가 흐른다(펄스, lit) → 그 자리에서 열(난색 무광)이 퍼진다
      const NX = 10, NY = 7, gx = (500 - 60) / NX, gy = (380 - 60) / NY, x0 = cx - 250 + 30, y0 = cy - 190 + 30;
      const rate = 1.3, active = fadeIn(t, R.sw - 0.2, 0.4);
      const heatAge = clamp((t - R.cur) / 6);
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
        const id = i * NY + j, ph = rand(id * 3.1), per = 0.9 + rand(id * 1.7) * 0.9;
        const u = ((t - s0) * rate / per + ph) % 1, on = u < 0.5 ? 1 : 0, edge = Math.min(u, Math.abs(u - 0.5));
        const xx = x0 + i * gx, yy = y0 + j * gy;
        rect(c, xx + 6, yy + 6, gx - 12, gy - 12, 3, mix('#3A3C43', '#6E5A4C', on * 0.6 * active + heatAge * 0.25));
        // 전류 펄스(바뀐 직후 0.12 주기 동안 도선을 따라)
        if (active > 0 && edge < 0.12) lit(stage, cc => {
          const q = edge / 0.12, px = xx + 6 + (gx - 12) * q;
          line(cc, [[xx + 6, yy + gy - 9], [xx + gx - 6, yy + gy - 9]], rgba(PAL.warm, 0.5 * (1 - q)), 3);
          circle(cc, px, yy + gy - 9, 4.5, CORE(PAL.warm));
        }, {gain: 0.6 * active});
      }
      // 열: 다이에서 퍼져 나감(무광 난색 덩어리, 위로)
      const ha = fadeIn(t, R.hot - 0.2, 0.6);
      for (let i = 0; i < 26; i++) {
        const u = ((t - s0) * 0.45 + i / 26) % 1, xx = cx - 220 + rand(i * 9.3) * 440, yy = cy + 150 - u * 330;
        circle(c, xx + Math.sin(u * 6 + i) * 10, yy, 10 + 18 * u, rgba(PAL.warm, 0.34 * Math.sin(Math.PI * u) * ha));
      }
      // 계산 결과는 아주 약한 빛 신호로 나간다(옅은 흰빛, 가는 선 — lit)
      const sa = fadeIn(t, R.sig, 0.4);
      if (sa > 0) lit(stage, cc => {
        const a = [cx + 250, cy + 40], b = [box.x + box.w - 10, cy + 40];
        line(cc, [a, b], rgba(PAL.sig, 0.7 * sa), 1.6);
        for (let i = 0; i < 3; i++) { const u = ((t - R.sig) * 0.9 + i / 3) % 1; circle(cc, lerp(a[0], b[0], u), a[1], 3, PAL.sig); }
      }, {gain: 0.5 * sa});
      withAlpha(c, sa, () => note(stage, '빛 신호', box.x + box.w - 70, cy + 10, {size: 24}));
      // 전기가 들어오는 줄(왼쪽, lit)
      lit(stage, cc => { const a = [box.x + 10, cy - 60], b = [cx - 300, cy - 60]; line(cc, [a, b], rgba(PAL.warm, 0.9), 5); line(cc, [a, b], CORE(PAL.warm), 2); for (let i = 0; i < 3; i++) { const u = ((t - s0) * 0.8 + i / 3) % 1; circle(cc, lerp(a[0], b[0], u), a[1], 5, CORE(PAL.warm)); } }, {gain: 0.7});
      note(stage, '전기', box.x + 50, cy - 90, {size: 24});
      note(stage, '설명 모형 · 실제 칩의 스위치는 수십억 개', 540, box.y + box.h - 22, {size: 24});
    });
    // 계기: 들어간 전기와 나온 열(같은 자 — 같은 높이로 차오름), 신호는 가는 줄
    const ga = fadeIn(t, R.cur, 0.4) * cz;
    if (ga > 0) withAlpha(c, ga, () => {
      { const g = c.createLinearGradient(0, 1010, 0, 1215); g.addColorStop(0, 'rgba(20,20,23,0)'); g.addColorStop(0.15, 'rgba(20,20,23,0.92)'); g.addColorStop(0.9, 'rgba(20,20,23,0.92)'); g.addColorStop(1, 'rgba(20,20,23,0)'); c.fillStyle = g; c.fillRect(0, 1010, W, 205); unlitRect(stage, 0, 1010, W, 205, 1); }
      const e = clamp((t - R.cur) / Math.max(1, R.back0 - R.cur)), L = 560, x0 = 330;
      const rows = [['들어간 전기', PAL.warm, e], ['나온 열', mix(PAL.warm, '#8A5A3A', 0.35), e * 0.999]];
      rows.forEach(([nm, col, v], i) => {
        const y = 1060 + i * 62;
        note(stage, nm, x0 - 24, y, {size: 26, color: PAL.ink, align: 'right'});
        rect(c, x0, y - 16, L, 32, 4, '#2A2A30');
        rect(c, x0, y - 16, L * v, 32, 4, col);
      });
      const sa = fadeIn(t, R.sig, 0.4);
      withAlpha(c, sa, () => { note(stage, '나간 신호', x0 - 24, 1176, {size: 24, align: 'right'}); line(c, [[x0, 1176], [x0 + 2, 1176]], PAL.sig, 3); note(stage, '빛·신호·소리로 나가는 몫은 아주 작음', x0 + 300, 1176, {size: 24}); });
    });
  },

  rack(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, q = ramp(t, R.zoomR0, R.zoomR1), k = camLerp(CAM.hall, CAM.rack, q);
    const x0 = H.r1[0], x1 = H.r1[1];
    const ka = fadeIn(t, R.kwAvg, 0.4) * q;                 // s10: 킬로와트 막대가 나오면 랙은 뒤로 물러남(옅게)
    // 확대가 끝나면 랙 하나만(옆모습)
    withAlpha(c, 1 - q, () => hall(stage, k, t, {...hallBase(t), air: 0, hotAisle: 0, coldAisle: 0, emptyR1: true}));
    // 서버가 칸마다 꽂힘: fill0~fill1 사이에 위에서 아래로(채움은 모두 42칸 — model.mjs)
    const nSl = M.SLOTS.length, tIn = i => R.fill0 + (R.fill1 - R.fill0) * i / nSl;
    withAlpha(c, q * (1 - 0.75 * ka), () => {
      wrect(c, k, x0, 0, x1, RH + 0.02, '#1C1D21', null);
      wrect(c, k, x0, 0, x0 + 0.03, RH + 0.02, PAL.rackHi, null); wrect(c, k, x1 - 0.03, 0, x1, RH + 0.02, '#3A3C43', null);
      wrect(c, k, x0 - 0.1, -0.05, x1 + 0.1, 0, PAL.wall, null);
      const gap = 1.5 / k.s;
      M.SLOTS.forEach((sl, i) => {
        const shown = t >= tIn(i);                // 빈 선반(철제 랙)에서 시작해 '층층이'에 위에서부터 꽂힌다
        if (!shown) return;
        const age = t - tIn(i), dx = t < R.fill0 ? 0 : (1 - easeOut(clamp(age / 0.35))) * 0.4;
        const y0 = sl.u0 * M.U_M + gap / 2, y1 = (sl.u0 + sl.n) * M.U_M - gap / 2, isSw = sl.kind === 'switch';
        wrect(c, k, x0 + 0.03 + dx, y0, x1 - 0.03 + dx, y1, isSw ? '#4E6274' : PAL.serverHi, null);
        wrect(c, k, x0 + 0.03 + dx, y1 - 0.007, x1 - 0.03 + dx, y1, rgba('#FFFFFF', 0.12), null);
        wrect(c, k, x1 - 0.09 + dx, y0, x1 - 0.03 + dx, y1, '#8A909C', null);   // 앞면(오른쪽)
      });
    });
    withAlpha(c, q * (1 - ka), () => {
      // 칸 눈금(왼쪽): 1U 마다 짧은 금, 10U 마다 긴 금
      for (let u = 0; u <= M.RACK_U; u++) { const y = Y(k, u * M.U_M), L = u % 10 === 0 ? 16 : 8; line(c, [[X(k, x0) - 12 - L, y], [X(k, x0) - 12, y]], PAL.muted, 1.5, {cap: 'butt'}); }
      note(stage, `${M.RACK_U}칸`, X(k, x0) - 100, Y(k, RH / 2) - 22, {size: 28, color: PAL.ink});
      note(stage, `높이 ${fmt(RH, 2)} m`, X(k, x0) - 100, Y(k, RH / 2) + 16, {size: 24});
      note(stage, '뒤', X(k, x0) + 24, Y(k, 0) + 36, {size: 24}); note(stage, '앞', X(k, x1) - 24, Y(k, 0) + 36, {size: 24});
    });
    // 1칸 확대 표시(s07)
    const ua = win(t, R.slot - 0.2, R.net - 0.3, 0.3) * q;
    if (ua > 0) withAlpha(c, ua, () => {
      const sl = M.SLOTS[3], y0 = Y(k, sl.u0 * M.U_M), y1 = Y(k, (sl.u0 + 1) * M.U_M), bx = 90, by = 640, sc = 4.5, bh = (y0 - y1) * sc;
      rect(c, X(k, x0), y1, X(k, x1) - X(k, x0), y0 - y1, 0, null, PAL.coolHi, 2);
      line(c, [[X(k, x0), y1], [bx + 340, by]], rgba(PAL.coolHi, 0.5), 1.5);
      rect(c, bx, by, 340, bh, 4, PAL.serverHi); rect(c, bx + 340 - 34, by, 34, bh, 0, '#8A909C');
      rect(c, bx, by, 340, bh, 4, null, PAL.coolHi, 2);
      for (let i = 0; i < 6; i++) circle(c, bx + 315, by + 8 + i * (bh - 16) / 5, 2.5, '#3A3C43');
      note(stage, '1칸 = 44.45 mm', bx + 170, by + bh + 34, {size: 28, color: PAL.ink});
      note(stage, '1칸(1U) = 44.45 mm · 서버는 1칸~여러 칸', 540, 1205, {size: 24});
    });
    // 망(s08): 서버 뒤쪽에서 맨 위 통신 장비로, 통신 장비에서 광케이블로 위로(빛 신호, lit)
    const na = fadeIn(t, R.net, 0.4) * fadeOut(t, R.sub - 0.3) * q;
    if (na > 0) {
      const swY = Y(k, (M.RACK_U - 0.5) * M.U_M), xb = X(k, x0) + 16, xf = X(k, x1) - 40, yTop = 440;
      lit(stage, cc => {
        M.SLOTS.forEach((sl, i) => { if (sl.kind !== 'server' || i % 2) return; const y = Y(k, (sl.u0 + sl.n / 2) * M.U_M); line(cc, [[xb + 10, y], [xb, y], [xb, swY]], rgba(PAL.sig, 0.4), 1.5); });
        for (let i = 0; i < 5; i++) { const sl = M.SLOTS[1 + i * 5]; const u = (t * 0.6 + i / 5) % 1; circle(cc, xb, lerp(Y(k, (sl.u0 + sl.n / 2) * M.U_M), swY, u), 3.5, PAL.sig); }
        const fa = fadeIn(t, R.fiber, 0.3);
        if (fa > 0) { line(cc, [[xf, swY], [xf, lerp(swY, yTop, fa)]], rgba(PAL.sig, 0.75), 2.5); for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i / 4) % 1; circle(cc, xf, lerp(swY, yTop, i % 2 ? u : 1 - u), 4, PAL.sig); } }
      }, {gain: 0.5 * na});
      withAlpha(c, na, () => {
        line(c, [[X(k, x0) - 4, swY], [400, 500]], PAL.muted, 1.5);
        label(stage, '스위치(통신 장비)', 300, 478, {size: 26});
        withAlpha(c, fadeIn(t, R.fiber, 0.3), () => { note(stage, '광케이블', xf - 74, yTop + 40, {size: 26, color: PAL.ink}); note(stage, '→ 다른 랙들과 하나의 망으로', xf - 160, yTop - 30, {size: 24}); });
      });
    }
    // 전기가 들어오는 길(s09): 변전 → 배터리 → 랙 뒤쪽(lit), 왼쪽에 무광 덩어리 둘
    const pa = fadeIn(t, R.sub - 0.2, 0.4) * fadeOut(t, R.kwAvg - 0.3) * q;
    if (pa > 0) {
      const bx = 110, bw = 220, subY = 660, upsY = 900, rx = X(k, x0);
      const qs = ramp(t, R.sub - 0.2, R.volt), qd = ramp(t, R.volt, R.ups), qu = ramp(t, R.ups, R.inn + 0.3);
      withAlpha(c, pa, () => {
        rect(c, bx, subY - 60, bw, 120, 8, PAL.crah); rect(c, bx, subY - 60, bw, 14, 8, PAL.crahHi);
        for (let i = 0; i < 3; i++) circle(c, bx + 55 + i * 55, subY + 8, 22, '#3A4048');
        label(stage, '변전 설비', bx + bw / 2, subY - 90, {size: 26});
        withAlpha(c, fadeIn(t, R.volt, 0.3), () => note(stage, '전압을 낮춤', bx + bw + 90, subY + 30, {size: 24}));
        withAlpha(c, fadeIn(t, R.ups - 0.3, 0.4), () => {
          rect(c, bx, upsY - 70, bw, 140, 8, '#4A4C54'); for (let i = 0; i < 4; i++) rect(c, bx + 16 + i * 50, upsY - 52, 38, 104, 4, '#5E6068');
          label(stage, '배터리', bx + bw / 2, upsY - 100, {size: 26});
          note(stage, '정전에 대비', bx + bw / 2, upsY + 100, {size: 24});
        });
      });
      lit(stage, cc => {
        const segs = [[[0, subY], [bx, subY]], [[bx + bw / 2, subY + 60], [bx + bw / 2, upsY - 70]], [[bx + bw, upsY], [rx, upsY]]];
        [qs, qd, qu].forEach((qq, i) => { if (qq <= 0) return; const pts = partial(segs[i], qq); line(cc, pts, rgba(PAL.warm, 0.9 * pa), 5); line(cc, pts, CORE(PAL.warm), 2); });
        if (qu >= 1) for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; circle(cc, lerp(bx + bw, rx, u), upsY, 5, CORE(PAL.warm)); }
      }, {gain: 0.75 * pa});
    }
    // 같은 자의 킬로와트(s10): 보통 랙 · 인공지능 랙 · 에니악, 길이 = kW × 같은 px
    if (ka > 0) withAlpha(c, ka, () => {
      const x0b = 110, L = 400, pxkW = L / M.KW_MAX;
      const rows = [['보통 랙(평균, 조사)', M.AVG_RACK_KW, R.kwAvg, PAL.warmHi], ['인공지능용 랙', M.AI_RACK_KW, R.kwAi, PAL.warm], ['에니악(1946)', M.ENIAC_KW, R.kwEn, '#8C8A86']];
      rows.forEach(([nm, kw, t0, col], i) => {
        const y = 620 + i * 150, g = ramp(t, t0, t0 + 0.8);
        note(stage, nm, x0b, y - 42, {size: 26, color: PAL.ink, align: 'left'});
        rect(c, x0b, y - 16, L, 32, 4, '#3A3B42');
        if (g > 0) rect(c, x0b, y - 16, Math.max(3, kw * pxkW * g), 32, 4, col);
        withAlpha(c, fadeIn(t, t0 + 0.5, 0.3), () => uText(stage, `${fmt(kw, kw < 10 ? 1 : 0)} kW`, x0b + kw * pxkW + 16, y, {role: 'display', size: 34, weight: 700, color: PAL.ink, ...so}));
      });
      for (let v = 0; v <= M.KW_MAX; v += 40) { const x = x0b + v * pxkW; line(c, [[x, 1050], [x, 1062]], PAL.muted, 1.5); note(stage, `${v}`, x, 1086, {size: 24}); }
      note(stage, 'kW', x0b + L + 44, 1086, {size: 24});
      note(stage, '한 제품에 대해 제조사가 밝힌 값 · 보통 랙은 10 kW 안쪽', 540, 1205, {size: 24});
    });
  },

  air(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, q = ramp(t, R.hall0, R.hall1);
    const k = CAM.hall;
    const flip = ramp(t, R.flip0, R.flip1);                     // 0 = 섞임(옛 배치) → 1 = 나눔
    const st = {power: 1, heat: 0.55, haze: 0, hotAisle: 0.8 * flip, coldAisle: 0.6 * flip, signal: 0.6, air: q, airMode: flip, crahOn: 1, flip, frontMark: win(t, R.front - 0.2, R.flip1 + 0.8, 0.3)};
    hall(stage, k, t, st);
    // 이름표
    withAlpha(c, fadeIn(t, R.coldA, 0.4), () => { label(stage, '찬 통로', X(k, cMid), Y(k, RH) - 40, {size: 28, color: PAL.coolHi}); });
    withAlpha(c, fadeIn(t, R.hotA, 0.4), () => { label(stage, '뜨거운', X(k, hAmid), Y(k, 0.75), {size: 26, color: PAL.warmHi}); label(stage, '통로', X(k, hAmid), Y(k, 0.75) + 32, {size: 26, color: PAL.warmHi}); label(stage, '뜨거운', X(k, hBmid), Y(k, 0.75), {size: 26, color: PAL.warmHi}); label(stage, '통로', X(k, hBmid), Y(k, 0.75) + 32, {size: 26, color: PAL.warmHi}); });
    withAlpha(c, fadeIn(t, R.crah - 0.2, 0.4), () => label(stage, '냉각기', X(k, CRX) + 10, Y(k, M.CEIL + M.CEIL_D) - 30, {size: 26}));
    withAlpha(c, win(t, R.hall1, R.flip0 + 0.2, 0.4), () => note(stage, '옛 배치: 모두 한 방향', 540, 1205, {size: 26}));
    // 계기: 서버가 마시는 공기 · 냉각기로 돌아가는 공기(모형) — 옛 값은 잔상
    const A = M.airTemps(true), B = M.airTemps(false), fq = flip;
    const inlet = lerp(A.inlet, B.inlet, fq), ret = lerp(A.ret, B.ret, fq);
    const ga = fadeIn(t, R.front, 0.4);
    gauge(stage, [['서버가 마시는 공기', `${fmt(inlet, 1)} °C`, PAL.coolHi, 46], ['냉각기로 돌아가는 공기', `${fmt(ret, 1)} °C`, PAL.warmHi, 46]], ga, 345);
    withAlpha(c, ga * fadeIn(t, R.flip1, 0.4), () => { note(stage, `옛 배치 ${fmt(A.inlet, 1)} °C`, 320, 410, {size: 24}); note(stage, `옛 배치 ${fmt(A.ret, 1)} °C`, 760, 410, {size: 24}); });
    withAlpha(c, fadeIn(t, R.flip1, 0.5), () => note(stage, '설명 모형 · 특정 시설 아님', 540, 1205, {size: 24}));
  },

  liquid(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, s0 = ctx.scene.start;
    const pl = ramp(t, R.plate0, R.plate0 + 0.8);
    // 1부: 같은 부피를 같은 온도만큼 데울 때 담기는 열 — 물 한 칸 = 공기 3,509칸
    if (pl < 1) withAlpha(c, 1 - pl, () => {
      const cols = M.HEAT_COLS, rows = Math.ceil(M.HEAT_CELLS / cols), cell = 8, gx = 460, gy = 520, gw = cols * cell, gh = rows * cell;
      const g = ramp(t, R.pour0, R.ratio + 0.3), nFill = Math.round(M.HEAT_CELLS * g);    // '삼천배'에 3,509칸이 다 찬다(계기와 같은 시각)
      // 물 1칸(공기 칸과 같은 크기, 8 px) — 돋보기로 크게 보임. 같은 열이 들어가면 물 1칸이 같은 온도만큼 데워진다
      const wx = 225, wy = 900, mx = 225, my = 690, mr = 120;
      const wHeat = ramp(t, R.pour0, R.pour0 + 0.8);
      c.fillStyle = mix(PAL.cool, PAL.warm, wHeat); c.fillRect(wx - cell / 2, wy - cell / 2, cell, cell);
      line(c, [[wx - cell / 2, wy - cell / 2], [mx - mr * 0.7, my + mr * 0.7]], rgba(PAL.muted, 0.6), 1.2); line(c, [[wx + cell / 2, wy - cell / 2], [mx + mr * 0.7, my + mr * 0.7]], rgba(PAL.muted, 0.6), 1.2);
      circle(c, mx, my, mr, '#1E1F23'); ring(c, mx, my, mr, PAL.muted, 2);
      rect(c, mx - 70, my - 70, 140, 140, 4, mix(mix('#2A3E58', PAL.cool, 0.5), PAL.warm, wHeat * 0.85));
      note(stage, '물 1칸', mx, my - mr - 28, {size: 28, color: PAL.ink});
      note(stage, '(같은 크기)', wx, wy + 34, {size: 24});
      // 공기 칸 격자: 같은 열을 담으려면 3,509칸이 같은 온도만큼 데워져야 한다(칸 수 = model.mjs 계산값)
      for (let i = 0; i < M.HEAT_CELLS; i++) {
        const x = gx + (i % cols) * cell, y = gy + Math.floor(i / cols) * cell;
        c.fillStyle = i < nFill ? rgba(PAL.warm, 0.85) : '#3A3D44';
        c.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      }
      note(stage, '공기', gx + gw / 2, gy - 30, {size: 28, color: PAL.ink});
      uText(stage, `${fmt(nFill)}칸`, gx + gw / 2, gy + gh + 44, {role: 'display', size: 44, weight: 700, color: PAL.warmHi, align: 'center', ...so});
      note(stage, '같은 열을 넣으면 — 같은 온도만큼 데워지는 칸', 540, 450, {size: 26, color: PAL.ink});
      gauge(stage, [['같은 열을 담는 공기', `물의 ${fmt(M.HEAT_RATIO, 0)}배 부피`, PAL.warmHi, 50]], fadeIn(t, R.ratio, 0.3), 345);
      note(stage, '같은 부피를 같은 온도만큼 데울 때 · 약 3,500배(계산값)', 540, 1205, {size: 24});
    });
    // 2부: 냉각판 — 칩 위에 물이 흐르는 금속판, 찬물이 들어가 데워져 나옴
    if (pl > 0) withAlpha(c, pl, () => {
      const cx = 540, by = 900;
      rect(c, 130, by, 820, 46, 6, '#2C4A3A');                       // 기판
      const st = ramp(t, R.stick, R.stick + 0.6), py = lerp(560, by - 70 - 90, st);
      // 칩의 열 → (판이 붙기 전에는 위로 흩어짐) → 판에 붙으면 판으로(난색 무광 덩어리)
      const ha = fadeIn(t, R.plate0, 0.4);
      rect(c, 400, by - 70, 280, 70, 6, mix(PAL.chip, '#7A4E34', 0.5 * ha));
      for (let i = 0; i < 12; i++) {
        const u = ((t - s0) * 0.6 + i / 12) % 1, xx = 420 + rand(i * 5.1) * 240, yy = by - 70 - u * (st > 0.95 ? 40 : 160);
        circle(c, xx, yy, 7 + 10 * u, rgba(PAL.warm, 0.45 * (1 - u) * ha));
      }
      rect(c, 370, py, 340, 90, 8, PAL.copper); rect(c, 370, py, 340, 14, 8, mix(PAL.copper, '#FFFFFF', 0.2));
      rect(c, 380, py + 36, 320, 18, 4, '#3E3530');                 // 판 속 물길
      label(stage, '냉각판', cx, py - 34, {size: 28});
      note(stage, '칩', cx, by - 35, {size: 26, color: PAL.ink});
      // 물길: 왼쪽에서 찬물이 들어와 판을 지나 오른쪽으로 데워져 나감
      const wa = fadeIn(t, R.carry - 0.6, 0.4) * st;
      if (wa > 0) {
        const yIn = py + 45, pts = [[130, 520], [250, 520], [250, yIn], [370, yIn]], out = [[710, yIn], [830, yIn], [830, 520], [950, 520]];
        line(c, pts, rgba(PAL.cool, wa), 18); line(c, out, rgba(mix(PAL.warm, '#7A5A44', 0.25), wa), 18);
        for (let i = 0; i < 8; i++) {
          const u = ((t - s0) * 0.35 + i / 8) % 1;
          const p1 = alongPts([...pts, [710, yIn], ...out], u), T = clamp((u - 0.42) / 0.2);
          circle(c, p1[0], p1[1], 6, mix(PAL.coolHi, PAL.warmHi, T));
        }
        withAlpha(c, wa, () => { note(stage, '찬물 →', 200, 488, {size: 26, color: PAL.coolHi}); note(stage, '→ 데워진 물', 880, 488, {size: 26, color: PAL.warmHi}); });
      }
    });
  },

  pue(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, s0 = ctx.scene.start;
    // 들어온 전체 전기(lit 줄) → 한 막대에 IT 장비 · 냉각 · 변환 손실(무광, 모형 값, 합 = 조사 평균) → 전체 ÷ IT = PUE
    const parts = M.PUE_PARTS, tot = parts.reduce((a, b) => a + b.v, 0), unit = 440, x0 = 170, y0 = 560, bh = 84;
    const a0 = fadeIn(t, R.pue0, 0.5), at = ramp(t, R.total, R.total + 1.0), ai = fadeIn(t, R.it, 0.4), ad = ramp(t, R.div, R.div + 0.8);
    withAlpha(c, a0, () => {
      note(stage, '데이터 센터 전체가 쓴 전기', 540, y0 - 66, {size: 28, color: PAL.ink});
      // 들어오는 전기(lit): 왼쪽에서 막대로
      lit(stage, cc => { const a = [0, y0 + bh / 2], b = [x0, y0 + bh / 2]; line(cc, [a, b], rgba(PAL.warm, 0.9), 5); line(cc, [a, b], CORE(PAL.warm), 2); for (let i = 0; i < 3; i++) { const u = ((t - s0) * 0.8 + i / 3) % 1; circle(cc, lerp(a[0], b[0], u), a[1], 5, CORE(PAL.warm)); } }, {gain: 0.7});
      rect(c, x0, y0, tot * unit, bh, 6, '#2E2F35');
      // 막대가 왼쪽부터 찬다(전체) — 칸마다 색: IT(난색) · 냉각(한색) · 손실(회색)
      let x = x0;
      parts.forEach((pt, i) => {
        const w = pt.v * unit, fill = clamp((at * tot * unit - (x - x0)) / w), col = i === 0 ? PAL.warmHi : i === 1 ? PAL.cool : '#8C8A86';
        if (fill > 0) rect(c, x, y0, w * fill - (i < parts.length - 1 ? 3 : 0), bh, 4, col);
        const la = i === 0 ? ai : fadeIn(t, R.it + 0.5 + i * 0.35, 0.4);
        withAlpha(c, la, () => {
          if (w > 90) note(stage, fmt(pt.v, 2), x + w / 2, y0 + bh / 2, {size: 30, color: '#141416', shadow: null});
          note(stage, i === 0 ? '서버(IT 장비)' : i === 1 ? '냉각' : '손실', x + w / 2, y0 + bh + 32, {size: 26, color: PAL.ink});
          if (w <= 90) note(stage, fmt(pt.v, 2), x + w / 2, y0 + bh + 64, {size: 24});
        });
        x += w;
      });
      withAlpha(c, ai, () => { line(c, [[x0, y0 - 14], [x0 + unit - 3, y0 - 14]], PAL.warmHi, 3, {cap: 'butt'}); });
      withAlpha(c, fadeIn(t, R.it + 1.2, 0.4), () => note(stage, '냉각·손실 나눔은 모형 값 · 시설마다 다름', 540, y0 + bh + 104, {size: 24}));
      // 나눗셈: 전체 ÷ IT
      withAlpha(c, ad, () => {
        const yy = 900;
        uText(stage, `전체 ${fmt(tot, 2)}`, 470, yy - 50, {role: 'display', size: 42, weight: 700, color: PAL.ink, align: 'center', ...so});
        rect(c, 330, yy - 3, 280, 6, 3, PAL.ink);
        uText(stage, `IT 장비 ${fmt(parts[0].v, 2)}`, 470, yy + 46, {role: 'display', size: 42, weight: 700, color: PAL.warmHi, align: 'center', ...so});
        uText(stage, `= ${fmt(M.PUE, 2)}`, 760, yy, {role: 'display', size: 56, weight: 700, color: PAL.warm, align: 'center', ...so});
      });
      // 값 1(이상): IT 막대만 — 점선 잔상
      withAlpha(c, fadeIn(t, R.one, 0.4), () => {
        rect(c, x0, 1040, unit, 40, 4, null, PAL.warmHi, 2);
        note(stage, '값 1 = 전기가 모두 서버에', x0 + unit + 150, 1060, {size: 24, color: PAL.ink});
      });
      withAlpha(c, fadeIn(t, R.avg, 0.4), () => note(stage, '세계 평균 약 1.5 (조사)', 540, 1205, {size: 24}));
    });
    gauge(stage, [['PUE = 전체 전력 ÷ IT 장비 전력', fmt(lerp(1, M.PUE, ad), 2), PAL.warm, 56]], fadeIn(t, R.name, 0.3), 345);
  },

  place(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, s0 = ctx.scene.start;
    const fq = ramp(t, R.far0, R.far0 + 0.8);
    // 1부: 바깥 공기가 차면 — 바깥 온도가 내려가면 바깥 공기 문이 열리고, 냉동기(lit 전기)가 쉬며 냉각 막대가 줄어든다
    if (fq < 1) withAlpha(c, 1 - fq, () => {
      const k = {s: 100, fx: 0, fy: 0, sx: 230, sy: 980};
      const cold = ramp(t, R.cold - 0.3, R.cold + 1.0);
      const Tout = lerp(32, 8, cold);
      // 건물(무광) — 홀 하나를 작게
      hall(stage, {...k}, t, {power: 1, heat: 0.5, haze: 0, hotAisle: 0.6, coldAisle: 0.4, signal: 0.5, air: 0, crahOn: 1 - 0.7 * cold, flip: 1});
      // 바깥 공기(한색 입자) — 문이 열리면 냉각기 쪽으로 들어온다
      if (cold > 0.05) for (let i = 0; i < 16; i++) {
        const u = ((t - s0) * 0.5 + i / 16) % 1, x = lerp(-1.6, H.crah[1] - 0.2, u), y = 1.2 + Math.sin(i * 2.1) * 0.5;
        circle(c, X(k, x), Y(k, y), 5, rgba(PAL.cool, 0.8 * cold));
      }
      // 냉동기(지붕 위)와 그 전기(lit) — 바깥 공기로 식히면 쉼
      const kr = k, top = M.CEIL + M.CEIL_D + 0.16;
      line(c, [P(kr, [0.2, H.crahH]), P(kr, [0.2, top + 0.15]), P(kr, [3.2, top + 0.15])], PAL.cool, 5, {cap: 'butt'});
      line(c, [P(kr, [0.36, H.crahH]), P(kr, [0.36, top + 0.32]), P(kr, [3.2, top + 0.32])], mix(PAL.warm, '#7A5A44', 0.3), 5, {cap: 'butt'});
      wrect(c, kr, 3.2, top, 4.8, top + 0.8, PAL.crah, null); wrect(c, kr, 3.2, top, 3.3, top + 0.8, PAL.crahHi, null);
      label(stage, '냉동기', X(kr, 4.0), Y(kr, top + 0.8) - 26, {size: 26});
      lit(stage, cc => { const a = P(kr, [5.6, top + 0.4]), b = P(kr, [4.8, top + 0.4]); line(cc, [[1000, a[1]], b], rgba(PAL.warm, 0.9), 5); line(cc, [[1000, a[1]], b], CORE(PAL.warm), 2); }, {gain: 0.8 * (1 - 0.85 * cold)});
      // 바깥 온도계와 냉각에 드는 전기(PUE 막대의 냉각 몫, 모형 값)
      const coolV = lerp(0.40, 0.15, cold);
      gauge(stage, [['바깥 기온(예)', `${fmt(Tout, 0)} °C`, cold > 0.5 ? PAL.coolHi : PAL.warmHi, 50], ['냉각에 드는 전기(모형, IT = 1)', fmt(coolV, 2), PAL.coolHi, 50]], fadeIn(t, R.outside, 0.4), 345);
      withAlpha(c, fadeIn(t, R.outside, 0.4), () => { note(stage, '바깥 공기', X(k, -1.0), Y(k, 2.2), {size: 26, color: PAL.coolHi}); });
      withAlpha(c, fadeIn(t, R.feed, 0.4), () => {
        // 들어오는 전기(이미 lit 로 그려짐)와 물(냉각수 관, 한색 무광)
        const yW = Y(k, -0.3);
        line(c, [[1000, yW], [X(k, H.x1 + 0.12), yW]], PAL.cool, 10, {cap: 'butt'});
        note(stage, '물', 980, yW - 30, {size: 26, color: PAL.coolHi, align: 'right'});
        note(stage, '전기', 120, Y(k, 2.5) - 30, {size: 26, color: PAL.warmHi});
        note(stage, '전기와 물을 넉넉히 받는 곳', 540, 1205, {size: 26});
      });
    });
    // 2부: 빛의 왕복 — 1,000 km 떨어진 곳까지 광섬유로(빛 점, lit), 실제 RTT_S 를 TRIP_SEC 동안
    if (fq > 0) withAlpha(c, fq, () => {
      const xa = 150, xb = 900, y = 760, kmPx = (xb - xa) / M.DIST_KM;
      rect(c, xa - 70, y - 70, 110, 140, 6, PAL.crah); note(stage, '데이터 센터', xa - 15, y + 100, {size: 24, color: PAL.ink});
      rect(c, xb - 30, y - 40, 70, 80, 10, '#4A4C54'); note(stage, '쓰는 사람', xb + 5, y + 100, {size: 24, color: PAL.ink});
      line(c, [[xa + 40, y], [xb - 30, y]], '#3E4047', 8);
      // 거리 자(같은 자: 1,000 km)
      for (let v = 0; v <= M.DIST_KM; v += 250) { const x = xa + 40 + (xb - 30 - xa - 40) * v / M.DIST_KM; line(c, [[x, y + 30], [x, y + 42]], PAL.muted, 1.5); note(stage, `${v}`, x, y + 62, {size: 24}); }
      note(stage, 'km', xb + 20, y + 62, {size: 24});
      note(stage, '1,000 km 떨어진 곳 · 왕복 2,000 km', 540, 600, {size: 28, color: PAL.ink});
      // 요청마다 한 번씩 왕복(같은 시계): k 번째 왕복은 g0 + k·(TRIP_SEC + TRIP_GAP) 에 떠난다 — 소리(make_sound.mjs)도 같은 식
      const g0 = R.go - 0.2, per = M.TRIP_SEC + M.TRIP_GAP, kk = Math.max(0, Math.floor((t - g0) / per)), u = clamp((t - g0 - kk * per) / M.TRIP_SEC), real = u * M.RTT_S;
      const xs = xa + 40, xe = xb - 30, leg = u < 0.5 ? u * 2 : 2 - u * 2, xp = lerp(xs, xe, leg);
      if (t > g0) lit(stage, cc => {
        line(cc, [[xs, y], [u < 0.5 ? xp : xe, y]], rgba(PAL.sig, 0.5), 3);
        if (u >= 0.5) line(cc, [[xe, y - 14], [xp, y - 14]], rgba(PAL.sig, 0.5), 3);
        if (u < 1) circle(cc, xp, u < 0.5 ? y : y - 14, 7, PAL.sig);
      }, {gain: 0.7});
      gauge(stage, [['빛이 오간 시간', `${fmt(real * 1000, 1)} ms`, PAL.ink, 56]], fadeIn(t, g0, 0.3), 345);
      withAlpha(c, fadeIn(t, g0 + M.TRIP_SEC, 0.3), () => note(stage, `왕복 한 번 = 약 100분의 1초`, 540, 412, {size: 26, color: PAL.ink}));
      note(stage, '광섬유 속 빛 약 20만 km/s · 왕복 2,000 km · 장비 지연 제외(계산값)', 540, 1205, {size: 24});
    });
  },

  close(stage, t, p, ctx) {
    const R = plan(ctx.tl), c = stage.ctx, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
    const k = {s: 112, fx: 0, fy: 0, sx: 190, sy: 1120};
    hall(stage, k, t, {power: 1, heat: 0.55, haze: 0, hotAisle: 0.8, coldAisle: 0.6, signal: 1, air: 1, airMode: 1, crahOn: 1, flip: 1});
    roofUnit(stage, k, t, 1, 1);
    const ea = fadeIn(t, last.start - 0.3, 0.6);
    if (ea > 0) {
      unlitRect(stage, 0, 260, W, 240, 1);
      withAlpha(c, ea, () => {
        const g = c.createLinearGradient(0, 260, 0, 500); g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.15, 'rgba(9,9,11,0.8)'); g.addColorStop(0.85, 'rgba(9,9,11,0.8)'); g.addColorStop(1, 'rgba(9,9,11,0)');
        c.fillStyle = g; c.fillRect(0, 260, W, 240);
        stage.text('데이터 센터는 전기로 계산하고', 540, 318, {role: 'display', weight: 700, size: 44, color: PAL.ink, align: 'center', maxWidth: 1000, ...so});
        stage.text('생긴 열을 쉬지 않고 밖으로 내보낸다', 540, 382, {role: 'display', weight: 700, size: 44, color: PAL.warmHi, align: 'center', maxWidth: 1000, ...so});
        stage.text('다음 원리도 이어서 — 과학쑛츠', 540, 452, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: fadeIn(t, last.start, 0.5)});
      });
    }
  },
};

function partial(pts, q) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = L[L.length - 1] * clamp(q), out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { if (L[i] <= d) out.push(pts[i]); else { const f = (d - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break; } }
  return out;
}
function alongPts(pts, u) { const pa = pathOf(pts, pts.map(() => 0)); const r = along(pa, pa.len * u); return [r[0], r[1]]; }

export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, R = plan(ctx.tl), MO = R.morph, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
  if (id === 'hook' && t < MO[1]) { captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); posterTitle(stage, easeInOut((t - MO[0]) / (MO[1] - MO[0]))); return; }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'close' && t > last.start - 0.6) { progressBar(stage, t, ctx.tl.duration); return; }
  const L = titleList(id, R), a = (id === 'hook' ? 1 : smooth(ctx.scene.p / 0.04)) * fadeOut(t, ctx.scene.end - 0.3, 0.28);
  if (id === 'hook') { headList(stage, t, L, fadeIn(t, MO[1] - 0.2, 0.4)); withAlpha(stage.ctx, fadeIn(t, MO[1], 0.4), () => progressBar(stage, t, ctx.tl.duration)); return; }
  headList(stage, t, L, a);
  progressBar(stage, t, ctx.tl.duration);
}
