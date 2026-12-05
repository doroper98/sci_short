// 81 세차운동 — 하늘 무대(PLAN.md 2·3절). 80번 episodes/constellation-drift/sky.mjs 에서 시작해 북두칠성 전용 부품을 걷어 내고
// 세차·하루 회전·황도 부품을 더했다. 작업자 A 만 쓴다(B 는 kit.mjs 만 쓴다).
// 자리는 모두 계산값: 별 = model.at, 하늘의 북극 = prec.poleAt, 기준점 = prec.equinoxAt, 하루 회전 = prec.dailySky. 손으로 옮긴 별·극은 없다.
// 빛나는 것(lit): 별(밝은 심 + 색)과 태양(작은 원반)뿐. 극 표식·원·선·자·창 바탕·이름표는 무광(글자 자리는 kit.unlitRect).
// 시대 색: 창의 바탕 밝기가 '지금에서 돌아간 거리'를 따라간다(지금 가장 어둡고, 과거는 난색 쪽·미래는 한색 쪽, 한 바퀴 돌면 다시 어두움).
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs';
import * as PR from './prec.mjs';
import {FIGS} from './figures.mjs';
import {PAL, CORE, so, uText, unlitRect, rgba, mix, clamp, lerp, smooth, line, circle, withAlpha, lit} from './kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
export const DATA = M.load(JSON.parse(fs.readFileSync(path.join(HERE, 'stars.json'), 'utf8')));
export const FEAT = Object.fromEntries(DATA.featured.constellations.map(c => [c.id, c]));
export const HIP = {polaris: 11767, kochab: 72607, thuban: 68756, vega: 91262, errai: 116727, alderamin: 105199, deneb: 102098,
  spica: 65474, hamal: 9884, sheratan: 8903, alrescha: 9487, psc_eps: 4906, psc_gam: 114971, alkaid: 67301, schedar: 3179};

// ---------------------------------------------------------------- 자리
export const WIN = {x: 40, y: 290, w: 1000, h: 770, r: 28};
export const GAUGE = {x0: 130, x1: 950, y: 1168, labelY: 1206, readoutY: 1112};

// ---------------------------------------------------------------- 카메라 {center:{ra,dec}, scale(px/rad), cx, cy, rotate(도, 화면에서 반시계)}
const EP = M.radecOf(PR.K);
/** 황도가 화면에서 수평이 되는 rotate(도) — 중심 황경 lon 의 좌우 ±3° 두 점을 투영해 기울기를 잰다(동쪽 = 왼쪽 유지). */
function eclLevel(lon, lat, scale) {
  const c = M.radecOf(PR.eclToUnit(lon, lat));
  const a = M.proj(c, PR.eclToUnit(lon + 3, 0), {scale}), b = M.proj(c, PR.eclToUnit(lon - 3, 0), {scale});
  // a(동쪽)는 왼쪽, b(서쪽)는 오른쪽에 있어야 한다. a→b 가 수평이 되게 돌린다(화면 y 아래 → 수학 각은 −dy).
  const ang = Math.atan2(-(b.y - a.y), b.x - a.x) * R2D;
  return {center: c, rotate: -ang};
}
const SPT = eclLevel(207, -1, 3400), SPW = eclLevel(196, 0, 1250), ZOD = eclLevel(25, 3, 765);
export const CAMS = {
  ring: {center: EP, scale: 700, cx: 540, cy: 665, rotate: 0},              // 세차의 길 전체(반지름 ≈ 290 px), 지금의 극이 맨 위
  ringLow: {center: EP, scale: 550, cx: 540, cy: 762, rotate: 0},           // 포스터·맺음 글이 창 위쪽을 덮을 때
  north: {center: {ra: 270, dec: 90}, scale: 800, cx: 540, cy: 640, rotate: 0},   // 지금의 극(ra 270 = ring 에서 넘어올 때 별밭이 돌지 않는 방향)
  northTight: {center: {ra: 270, dec: 90}, scale: 4000, cx: 540, cy: 640, rotate: 0},
  spicaTight: {center: SPT.center, scale: 3400, cx: 540, cy: 660, rotate: SPT.rotate},
  spicaWide: {center: SPW.center, scale: 1250, cx: 540, cy: 660, rotate: SPW.rotate},
  zodiac: {center: ZOD.center, scale: 765, cx: 540, cy: 660, rotate: ZOD.rotate},
};
const slerp = (a, b, k) => {
  const om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
  if (om < 1e-9) return a.slice();
  const s = Math.sin(om), wa = Math.sin((1 - k) * om) / s, wb = Math.sin(k * om) / s;
  return [0, 1, 2].map(i => wa * a[i] + wb * b[i]);
};
/** 두 카메라 사이(중심은 구면 위에서, scale 은 로그로, 나머지는 선형). k 0 → a, 1 → b. */
export function camMix(a, b, k) {
  k = clamp(k);
  if (k <= 0) return a; if (k >= 1) return b;
  const c = M.radecOf(slerp(M.unitOf(a.center.ra, a.center.dec), M.unitOf(b.center.ra, b.center.dec), k));
  // 극(dec 90) 근처에서는 radecOf 의 적경이 정해지지 않는다 — 두 카메라의 적경이 같으면 그 값을 쓴다
  if (Math.abs(a.center.ra - b.center.ra) < 1e-9 && c.dec > 89.999) c.ra = a.center.ra;
  return {center: c, scale: Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), k)), cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k),
    rotate: lerp(a.rotate || 0, b.rotate || 0, k)};
}
export const camZoom = (cam, z) => ({...cam, scale: cam.scale * z});
/** 하늘의 방향(단위 벡터) → 화면 {x, y, front}. hours 를 주면 그 해의 극 둘레로 하루 회전한 자리. */
export function skyXY(unit, cam, years = 0, hours = 0) {
  const u = hours ? PR.dailySky(unit, years, hours) : unit;
  return M.proj(cam.center, u, {scale: cam.scale, cx: cam.cx, cy: cam.cy, rotate: cam.rotate || 0});
}
/** 별 하나의 years 년 뒤(+ hours 하루 회전) 화면 자리 → {x, y, front, mag} */
export function starXY(star, years, cam, hours = 0) {
  if (typeof star === 'number') star = DATA.byHip.get(star);
  const a = M.at(star, years), p = skyXY(a.unit, cam, years, hours);
  return {x: p.x, y: p.y, front: p.front, mag: a.mag};
}
/** 하늘의 북극(years)의 화면 자리 — 하루 회전의 중심이라 hours 와 상관없다. */
export const poleXY = (years, cam) => skyXY(PR.poleAt(years).unit, cam);
const inWin = (x, y, m = 0) => x > WIN.x - m && x < WIN.x + WIN.w + m && y > WIN.y - m && y < WIN.y + WIN.h + m;
export const winPath = c => { c.beginPath(); c.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); };

// ---------------------------------------------------------------- 시대 색
// reach 는 hook 의 1.0초(years ≈ +10,000)에 창의 회색조가 0초보다 20/255 넘게 밝아지게 고른 값(PLAN 3-2).
export const TONE = {now: '#15161B', future: '#2A3B52', past: '#4A3A2E', reach: 10000};
/** 지금에서의 '돌아간 거리'(년) — 한 바퀴(25,772년)를 돌면 다시 0. */
export function turnDist(years) {
  const m = Math.abs(years) % PR.PERIOD_YR;
  return Math.min(m, PR.PERIOD_YR - m);
}
/** years 의 시대 색(창의 바탕). */
export function tone(years) {
  const k = smooth(turnDist(years) / TONE.reach);
  return mix(TONE.now, years >= 0 ? TONE.future : TONE.past, k);
}
/** 창 바탕(시대 색) + 테두리를 그리고 창으로 자르기를 시작한다(ctx.save + clip). 끝에 endWindow(stage). */
export function skyWindow(stage, years, {alpha = 1, fill = null} = {}) {
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    winPath(c); c.fillStyle = fill || tone(years); c.fill();
    const g = c.createLinearGradient(0, WIN.y, 0, WIN.y + WIN.h);
    g.addColorStop(0, 'rgba(0,0,0,0.10)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    winPath(c); c.fillStyle = g; c.fill();
    winPath(c); c.strokeStyle = PAL.border; c.lineWidth = 2; c.stroke();
  });
  c.save(); winPath(c); c.clip();
}
export function endWindow(stage) { stage.ctx.restore(); }

// ---------------------------------------------------------------- 별
const CI = [[-0.2, '#CFE0FF'], [0.6, '#FFF4E6'], [1.6, '#FFC98A']];
export function starColor(ci) {
  if (ci == null || Number.isNaN(ci)) return CI[1][1];
  if (ci <= CI[0][0]) return CI[0][1]; if (ci >= CI[2][0]) return CI[2][1];
  const i = ci < CI[1][0] ? 0 : 1; return mix(CI[i][1], CI[i + 1][1], (ci - CI[i][0]) / (CI[i + 1][0] - CI[i][0]));
}
export function starRadius(mag, scale = 1400) {
  return clamp(7.4 - 1.3 * mag, 1.2, 9) * (scale > 1400 ? Math.min(1.6, Math.sqrt(scale / 1400)) : 1);
}
function dotStar(c, x, y, r, col, a, base) {
  c.globalAlpha = base * a;
  c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = col; c.fill();
  if (r >= 1.8) { c.beginPath(); c.arc(x, y, r * 0.5, 0, 2 * Math.PI); c.fillStyle = CORE(col); c.fill(); }
}
/** 별 하나(lit, 밝은 심 + 색). */
export function drawStar(stage, x, y, mag, {ci, scale = 1, alpha = 1, color} = {}) {
  if (alpha <= 0.01) return;
  const r = starRadius(mag) * scale, col = color || starColor(ci);
  lit(stage, c => { c.save(); dotStar(c, x, y, r, col, alpha, c.globalAlpha); c.restore(); });
}
/** 별 전부(창 안, lit) — hours 만큼 하루 회전(prec.dailySky)한 자리. boost = 조금 크게 그릴 별. */
export function drawStarsAt(stage, years, hours, cam, {minMag = 5.5, boost = [], dim = 1, alpha = 1} = {}) {
  if (alpha <= 0.01) return;
  const list = [], sc = cam.scale;
  for (const s of DATA.stars) {
    if (s.mag > minMag + 0.5) continue;
    const p = starXY(s, years, cam, hours);
    if (!p.front || p.mag > minMag) continue;
    const r = starRadius(p.mag, sc);
    if (!inWin(p.x, p.y, r + 2)) continue;
    const b = boost.includes(s.hip);
    list.push([p.x, p.y, b ? r * 1.25 + 1 : r, starColor(s.ci), alpha * (b ? 1 : dim * clamp(0.45 + 0.25 * (4.5 - p.mag), 0.45, 1))]);
  }
  lit(stage, c => { c.save(); const base = c.globalAlpha; winPath(c); c.clip(); for (const [x, y, r, col, a] of list) dotStar(c, x, y, r, col, a, base); c.restore(); });
}
export const drawStars = (stage, years, cam, opts = {}) => drawStarsAt(stage, years, 0, cam, opts);

/** 밝은 별의 하루 자취(호): hours − 길이 → hours. 몸통은 무광(옅게, 옛 끝이 더 옅다). 머리는 drawStarsAt 이 그리는 별 자신. */
const TRAIL_STARS = DATA.stars.filter(s => s.mag < 4.2);
export function dayTrails(stage, years, h0, h1, cam, {maxMag = 3.6, alpha = 0.7, width = 2.4} = {}) {
  const span = h1 - h0; if (alpha <= 0.01 || Math.abs(span) < 0.02) return;
  const c = stage.ctx, n = Math.max(3, Math.ceil(Math.abs(span) * 6));
  withAlpha(c, alpha, () => {
    for (const st of TRAIL_STARS) {
      if (st.mag > maxMag) continue;
      const u = M.at(st, years).unit, head = skyXY(u, cam, years, h1);
      if (!head.front || !inWin(head.x, head.y, 260)) continue;
      const w = clamp(width - 0.35 * st.mag, 1.2, width);
      let prev = head;
      for (let i = 1; i <= n; i++) {
        const q = skyXY(u, cam, years, h1 - span * i / n);
        line(c, [[prev.x, prev.y], [q.x, q.y]], rgba(PAL.muted, 0.75 * (1 - (i - 0.5) / n)), w, {cap: 'butt'});
        prev = q;
      }
    }
  });
}

// ---------------------------------------------------------------- 별자리의 선(무광)
const pairsOf = key => FIGS[key] || FEAT[key]?.lines || [];
/** 별자리 선(무광, 옅게). key = figures.mjs 의 FIGS(umi·dra·lyr·cep·vir·ari·psc) 또는 stars.json featured(big-dipper·cassiopeia). */
export function figure(stage, key, years, cam, {hours = 0, color = PAL.line, width = 2.4, alpha = 0.5, dash = null, gap = 8} = {}) {
  if (alpha <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    for (const [a, b] of pairsOf(key)) {
      if (!DATA.byHip.has(a) || !DATA.byHip.has(b)) continue;
      const A = starXY(a, years, cam, hours), B = starXY(b, years, cam, hours);
      if (!A.front || !B.front) continue;
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d < 2 * gap + 2) continue;
      const ux = dx / d, uy = dy / d;
      line(c, [[A.x + ux * gap, A.y + uy * gap], [B.x - ux * gap, B.y - uy * gap]], color, width, {dash});
    }
  });
}

// ---------------------------------------------------------------- 하늘의 북극 · 세차의 길
/** 하늘의 북극: 작은 십자 + 가는 고리(무광, 난색). size = 십자 반길이(px). */
export function poleMark(stage, years, cam, {alpha = 1, size = 16, color = PAL.warm, ring = true} = {}) {
  if (alpha <= 0.01) return;
  const q = poleXY(years, cam), c = stage.ctx;
  withAlpha(c, alpha, () => {
    const g = Math.min(6, size * 0.4);   // 가운데를 비워 극 곁의 별(폴라리스는 0.7°)이 십자에 묻히지 않게
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, [[q.x + dx * g, q.y + dy * g], [q.x + dx * size, q.y + dy * size]], color, 3, {cap: 'butt'});
    if (ring) { c.beginPath(); c.arc(q.x, q.y, size * 1.5, 0, 2 * Math.PI); c.strokeStyle = rgba(color, 0.75); c.lineWidth = 2; c.stroke(); }
  });
}
/** 극 둘레의 옅은 동심원(별이 하루에 도는 길, 무광). radii = px. */
export function dayRings(stage, years, cam, {alpha = 1, radii = [40, 66, 92], color = PAL.muted} = {}) {
  if (alpha <= 0.01) return;
  const q = poleXY(years, cam), c = stage.ctx;
  withAlpha(c, alpha, () => radii.forEach((r, i) => { c.beginPath(); c.arc(q.x, q.y, r, 0, 2 * Math.PI); c.strokeStyle = rgba(color, 0.42 - 0.08 * i); c.lineWidth = 1.6; c.setLineDash([3, 6]); c.stroke(); c.setLineDash([]); }));
}
/** 세차의 길: 옅은 점선 원(prec.polePath) + 1,000년마다 짧은 눈금(바깥쪽). hours 로 하늘과 함께 돌 수 있다. */
export function precPath(stage, cam, {alpha = 1, y0 = 0, y1 = PR.PERIOD_YR, ticks = true, hours = 0, years = 0, color = PAL.coolHi, width = 2, dash = [4, 9]} = {}) {
  if (alpha <= 0.01) return;
  const c = stage.ctx, pts = [];
  const n = Math.max(12, Math.ceil(Math.abs(y1 - y0) / 150));
  for (let i = 0; i <= n; i++) { const q = skyXY(PR.poleAt(y0 + (y1 - y0) * i / n).unit, cam, years, hours); pts.push([q.x, q.y]); }
  const k = skyXY(PR.K, cam, years, hours);
  withAlpha(c, alpha, () => {
    line(c, pts, rgba(color, 0.6), width, {dash});
    if (ticks) for (let y = Math.ceil(Math.min(y0, y1) / 1000) * 1000; y <= Math.max(y0, y1); y += 1000) {
      const q = skyXY(PR.poleAt(y).unit, cam, years, hours), dx = q.x - k.x, dy = q.y - k.y, d = Math.hypot(dx, dy) || 1;
      const L = y % 5000 === 0 ? 12 : 7;
      line(c, [[q.x, q.y], [q.x + dx / d * L, q.y + dy / d * L]], rgba(color, 0.65), 2, {cap: 'butt'});
    }
  });
}
/** 극이 지나온 길(y0 → y1)을 난색 실선으로(무광). */
export function poleTrail(stage, y0, y1, cam, {alpha = 1, hours = 0, years = 0, color = PAL.warm, width = 4} = {}) {
  if (alpha <= 0.01 || Math.abs(y1 - y0) < 20) return;
  const pts = [], n = Math.max(2, Math.ceil(Math.abs(y1 - y0) / 120));
  for (let i = 0; i <= n; i++) { const q = skyXY(PR.poleAt(y0 + (y1 - y0) * i / n).unit, cam, years, hours); pts.push([q.x, q.y]); }
  withAlpha(stage.ctx, alpha, () => line(stage.ctx, pts, color, width));
}

// ---------------------------------------------------------------- 황도 · 적도 · 기준점 · 각도 자
/** 황도(무광 가는 선): J2000 황경 lon0 → lon1. */
export function eclipticLine(stage, cam, lon0, lon1, {alpha = 1, color = PAL.muted, width = 2, dash = null} = {}) {
  if (alpha <= 0.01) return;
  const pts = []; for (let l = lon0; l <= lon1 + 1e-9; l += 0.5) { const q = skyXY(PR.eclToUnit(l, 0), cam); if (q.front) pts.push([q.x, q.y]); }
  withAlpha(stage.ctx, alpha, () => line(stage.ctx, pts, rgba(color, 0.8), width, {dash}));
}
/** 그 해의 천구 적도: 그 해 춘분점에서 적도를 따라 동쪽으로 deg0 → deg1 (prec.equatorPoint). */
export function equatorLine(stage, years, cam, deg0, deg1, {alpha = 1, dash = [10, 8], color = PAL.warmHi, width = 2} = {}) {
  if (alpha <= 0.01) return;
  const pts = []; for (let d = deg0; d <= deg1 + 1e-9; d += 0.5) { const q = skyXY(PR.equatorPoint(years, d), cam); if (q.front) pts.push([q.x, q.y]); }
  withAlpha(stage.ctx, alpha, () => line(stage.ctx, pts, color, width, {dash}));
}
/** J2000 황경으로 본 그 해의 춘분점(0~360). */
export const equinoxLon = (years, which = 'vernal') => PR.eclOf(PR.equinoxAt(years, which)).lon;
/** 기준점 표식(작은 마름모 + 황도에 수직인 짧은 눈금). ghost = 한색 점선(옛 자리). which = 'vernal' | 'autumnal'. */
export function equinoxMark(stage, years, cam, which = 'vernal', {alpha = 1, ghost = false, size = 11, tick = 34} = {}) {
  if (alpha <= 0.01) return;
  const lon = equinoxLon(years, which), q = skyXY(PR.eclToUnit(lon, 0), cam), n = skyXY(PR.eclToUnit(lon, 1), cam);
  const dx = n.x - q.x, dy = n.y - q.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const c = stage.ctx, col = ghost ? PAL.coolHi : PAL.warm;
  withAlpha(c, alpha, () => {
    line(c, [[q.x - ux * tick, q.y - uy * tick], [q.x + ux * tick, q.y + uy * tick]], col, ghost ? 2 : 3, {dash: ghost ? [6, 6] : null, cap: 'butt'});
    c.beginPath(); c.moveTo(q.x + ux * size, q.y + uy * size); c.lineTo(q.x - uy * size, q.y + ux * size); c.lineTo(q.x - ux * size, q.y - uy * size); c.lineTo(q.x + uy * size, q.y - ux * size); c.closePath();
    if (ghost) { c.setLineDash([4, 4]); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = col; c.fill(); c.strokeStyle = rgba('#000000', 0.5); c.lineWidth = 1.5; c.stroke(); }
  });
  return {x: q.x, y: q.y};
}
/** 황도를 따라 두 황경 사이의 각도 자(1° 눈금 + 가운데 'N°' 또는 text). lat = 자를 놓을 황위. 돌려주는 값 = 글자 자리. */
export function degRuler(stage, cam, lonA, lonB, {lat = -4, alpha = 1, color = PAL.ink, text = null, textSide = 1, textAt = 'mid', tickEvery = 1, size = 28} = {}) {
  if (alpha <= 0.01 || Math.abs(lonB - lonA) < 0.05) return null;
  const c = stage.ctx, lo = Math.min(lonA, lonB), hi = Math.max(lonA, lonB);
  const P = l => skyXY(PR.eclToUnit(l, lat), cam), N = l => skyXY(PR.eclToUnit(l, lat + 1), cam);
  const pts = []; for (let l = lo; l <= hi + 1e-9; l += Math.min(0.25, (hi - lo) / 4)) { const q = P(l); pts.push([q.x, q.y]); }
  const q = P(hi); pts.push([q.x, q.y]);
  const nrm = l => { const a = P(l), b = N(l), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [a, dx / d, dy / d]; };
  const deg = hi - lo, mid = nrm((lo + hi) / 2);
  withAlpha(c, alpha, () => {
    line(c, pts, color, 3, {cap: 'butt'});
    for (const l of [lo, hi]) { const [a, ux, uy] = nrm(l); line(c, [[a.x - ux * 14, a.y - uy * 14], [a.x + ux * 14, a.y + uy * 14]], color, 3, {cap: 'butt'}); }
    for (let l = Math.ceil(lo / tickEvery) * tickEvery; l < hi; l += tickEvery) { const [a, ux, uy] = nrm(l); line(c, [[a.x, a.y], [a.x + ux * 7, a.y + uy * 7]], rgba(color, 0.8), 2, {cap: 'butt'}); }
  });
  const s = text ?? `${Math.round(deg)}°`;
  let tx, ty, align = 'center';
  if (textAt === 'east') {   // 동쪽(화면 왼쪽) 끝 바깥에, 오른쪽 맞춤
    const e = P(hi + 1.0); tx = e.x; ty = e.y + size * 0.35; align = 'right';
  } else { const [m, ux, uy] = mid; tx = m.x - ux * 30 * textSide; ty = m.y - uy * 30 * textSide + size * 0.35; }
  withAlpha(c, alpha, () => uText(stage, s, tx, ty, {size, weight: 700, color, align, ...so}));
  return {x: tx, y: ty};
}

// ---------------------------------------------------------------- 태양(lit 작은 원반)
export function sunDisc(stage, x, y, {r = 16, alpha = 1} = {}) {
  if (alpha <= 0.01) return;
  lit(stage, c => { c.save(); c.globalAlpha *= alpha; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = '#FFC46B'; c.fill();
    c.beginPath(); c.arc(x, y, r * 0.55, 0, 2 * Math.PI); c.fillStyle = '#FFF1D6'; c.fill(); c.restore(); });
}

// ---------------------------------------------------------------- 시간 자 · 큰 숫자
/** 가로 자(해 또는 시간). range = [v0, v1], ticks = [[v, '글'], …], marks = [[v, 색], …](작은 표시).
 *  0 에서 표식까지 칠한다 — 해(unit 'yr')는 과거 난색·미래 한색, 시간(unit 'h')은 옅은 흰색. */
export function timeGauge(stage, value, {range = [-6000, 14000], ticks = [], marks = [], alpha = 1, unit = 'yr', minor = null, emph = 0} = {}) {
  if (alpha <= 0.01) return;
  const [v0, v1] = range, X = v => lerp(GAUGE.x0, GAUGE.x1, clamp((v - v0) / (v1 - v0)));
  const c = stage.ctx, y = GAUGE.y, base = clamp(0, v0, v1), x0 = X(base), xm = X(value);
  unlitRect(stage, GAUGE.x0 - 80, y - 28, GAUGE.x1 - GAUGE.x0 + 160, 66, alpha);
  const mstep = minor ?? (unit === 'h' ? 1 : (v1 - v0) > 12000 ? 1000 : 100);
  withAlpha(c, alpha, () => {
    line(c, [[GAUGE.x0, y], [GAUGE.x1, y]], rgba(PAL.muted, 0.7 + 0.3 * emph), 3 + emph, {cap: 'butt'});
    for (let v = Math.ceil(v0 / mstep) * mstep; v <= v1 + 1e-9; v += mstep) { const x = X(v); line(c, [[x, y - 5], [x, y + 5]], rgba(PAL.muted, 0.5), 1.6, {cap: 'butt'}); }
    for (const [v, s] of ticks) {
      const x = X(v), z = v === 0;
      line(c, [[x, y - 13], [x, y + 13]], z ? PAL.ink : PAL.muted, z ? 3 : 2, {cap: 'butt'});
      if (s) stage.text(s, x, GAUGE.labelY, {size: 24, weight: z ? 700 : 500, color: z ? PAL.ink : PAL.muted, align: 'center', ...so});
    }
    for (const [v, col] of marks) { const x = X(v); line(c, [[x, y - 18], [x, y - 6]], col, 4, {cap: 'butt'}); }
    const fill = unit === 'h' ? rgba(PAL.ink, 0.55) : value >= 0 ? PAL.cool : PAL.warm;
    if (Math.abs(xm - x0) > 0.5) line(c, [[x0, y], [xm, y]], fill, 7, {cap: 'butt'});
    const col = unit === 'h' ? PAL.ink : Math.abs(value) < 100 ? PAL.ink : value > 0 ? PAL.coolHi : PAL.warmHi;
    line(c, [[xm, y - 24], [xm, y + 4]], col, 3, {cap: 'butt'});
    c.beginPath(); c.moveTo(xm, y + 4); c.lineTo(xm - 10, y + 20); c.lineTo(xm + 10, y + 20); c.closePath(); c.fillStyle = col; c.fill();
  });
}
/** 큰 숫자 자리(y 1112)의 글. */
export function readout(stage, text, {alpha = 1, color = PAL.ink, size = 54} = {}) {
  if (alpha <= 0.01 || !text) return;
  withAlpha(stage.ctx, alpha, () => uText(stage, text, 540, GAUGE.readoutY, {role: 'display', weight: 700, size, color, align: 'center', ...so}));
}
/** years 의 큰 숫자 색(지금 흰색, 과거 난색, 미래 한색). */
export const eraColor = years => (Math.abs(years) < 50 ? PAL.ink : years > 0 ? PAL.coolHi : PAL.warmHi);
const KOR = a => {   // a = 100 단위로 반올림한 양수 → '1만 2천', '4천5백', '2천'
  const man = Math.floor(a / 10000), ch = Math.floor((a % 10000) / 1000), bk = Math.floor((a % 1000) / 100);
  return [man ? `${man}만` : '', (ch ? `${ch}천` : '') + (bk ? `${bk}백` : '')].filter(Boolean).join(' ');
};
/** '지금' · '4천5백 년 전' · '1만 2천 년 뒤' · 달리는 중 '+7,300년'. 멈춘 값은 1만 년 넘으면 천 단위, 그 아래는 5백 단위로 어림. */
export function fmtYears(years, running = false) {
  const a = Math.abs(years), sg = years >= 0 ? '+' : '−';
  if (a < 50) return '지금';
  if (running) return `${sg}${(Math.round(a / 100) * 100).toLocaleString('en-US')}년`;
  const r = a >= 10000 ? Math.round(a / 1000) * 1000 : a >= 1000 ? Math.round(a / 500) * 500 : Math.round(a / 50) * 50;
  return r < 1000 ? `${r}년 ${years > 0 ? '뒤' : '전'}` : `${KOR(r)} 년 ${years > 0 ? '뒤' : '전'}`;
}
/** 서기/기원전: 서기 Y = 2000 + years, Y ≤ 0 이면 기원전 (1 − Y). round = 어림 단위(년). */
export function fmtEra(years, round = 1) {
  const Y = Math.round((2000 + years) / round) * round;
  return Y <= 0 ? `기원전 ${(1 - Y).toLocaleString('en-US')}년` : `서기 ${Y}년`;
}

// ---------------------------------------------------------------- 보조
/** 별(hip) 둘레의 가는 고리(무광). */
export function ringAt(stage, hip, years, cam, {hours = 0, r = 22, color = PAL.ink, width = 2.5, alpha = 1, dash = null} = {}) {
  if (alpha <= 0.01) return;
  const p = starXY(hip, years, cam, hours), c = stage.ctx;
  withAlpha(c, alpha, () => { if (dash) c.setLineDash(dash); c.beginPath(); c.arc(p.x, p.y, r, 0, 2 * Math.PI); c.strokeStyle = color; c.lineWidth = width; c.stroke(); c.setLineDash([]); });
}
/** 화면의 두 점 사이 거리 — 극 표식과 별 사이의 틈 확인용. */
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export {WIN as WINDOW};
