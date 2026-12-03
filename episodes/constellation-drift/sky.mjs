// 80 별자리는 수만 년 뒤 어떻게 변할까 — 하늘 무대(PLAN.md 2·3절). 작업자 A·B 가 함께 쓴다.
// 별의 자리는 전부 model.at(star, years) → model.proj 에서 나온다(손으로 옮긴 별 없음).
// 빛나는 것(lit): 별(밝은 심 + 색)과 자취의 머리뿐. 선·화살표·자·창 바탕·글자는 무광(글자 자리는 kit.unlitRect).
// 시대 색: 창의 바탕 밝기가 years 를 따라간다(지금 가장 어둡고, 과거는 난색 쪽·미래는 한색 쪽으로 밝아짐) — 시간 자의 둘째 눈금.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import * as M from './model.mjs';
import {PAL, CORE, so, uText, unlitRect, rgba, mix, clamp, lerp, smooth, line, circle, withAlpha, lit} from './kit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const D2R = Math.PI / 180;
export const DATA = M.load(JSON.parse(fs.readFileSync(path.join(HERE, 'stars.json'), 'utf8')));
export const FEAT = Object.fromEntries(DATA.featured.constellations.map(c => [c.id, c]));   // 'big-dipper', 'orion', …
export const HIP = {dubhe: 54061, merak: 53910, phecda: 58001, megrez: 59774, alioth: 62956, mizar: 65378, alkaid: 67301,
  arcturus: 69673, polaris: 11767, vega: 91262, betelgeuse: 27989, rigel: 24436, barnard: 87937};
export const GROUP = {five: [53910, 58001, 59774, 62956, 65378], two: [54061, 67301]};
export const DIPPER = FEAT['big-dipper'].stars.map(s => s.hip);
export const inFive = hip => GROUP.five.includes(hip);
/** 북두칠성 색 약속: 무리 다섯 = 난색, 둘 = 한색. */
export const groupColor = hip => (inFive(hip) ? PAL.warm : PAL.cool);

// ---------------------------------------------------------------- 자리
export const WIN = {x: 40, y: 290, w: 1000, h: 770, r: 28};
export const GAUGE = {x0: 130, x1: 950, y: 1168, labelY: 1206, readoutY: 1112, range: 100000};

// ---------------------------------------------------------------- 카메라 {center:{ra,dec}, scale(px/rad), cx, cy, rotate(도, 화면에서 반시계)}
const EP = M.radecOf(M.ECLIPTIC_POLE);
export const CAMS = {
  dipper: {center: {ra: 186, dec: 56.5}, scale: 1420, cx: 540, cy: 700, rotate: 0},
  dipperLow: {center: {ra: 186, dec: 56.5}, scale: 1420, cx: 540, cy: 790, rotate: 0},     // 포스터·맺음 글이 창 위쪽을 덮을 때
  dipperWide: {center: {ra: 186, dec: 56.5}, scale: 1000, cx: 540, cy: 700, rotate: 0},
  arc: {center: {ra: 199, dec: 40.5}, scale: 880, cx: 560, cy: 690, rotate: 0},             // 북두칠성 + 아르크투루스
  polar: {center: EP, scale: 600, cx: 500, cy: 640, rotate: -90},                           // 황도의 극 둘레(북두칠성이 아래, 직녀성 왼쪽)
  orion: {center: {ra: 83.8, dec: -1}, scale: 1500, cx: 540, cy: 690, rotate: 0},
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
  return {center: c, scale: Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), k)), cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k),
    rotate: lerp(a.rotate || 0, b.rotate || 0, k)};
}
/** 카메라를 배율 z 만큼 당긴다(중심 그대로). */
export const camZoom = (cam, z) => ({...cam, scale: cam.scale * z});
/** 하늘의 방향(단위 벡터) → 화면 {x, y, front} */
export function skyXY(unit, cam) {
  return M.proj(cam.center, unit, {scale: cam.scale, cx: cam.cx, cy: cam.cy, rotate: cam.rotate || 0});
}
/** 별 하나의 years 년 뒤 화면 자리 → {x, y, front, mag} */
export function starXY(star, years, cam) {
  if (typeof star === 'number') star = DATA.byHip.get(star);
  const a = M.at(star, years), p = skyXY(a.unit, cam);
  return {x: p.x, y: p.y, front: p.front, mag: a.mag};
}
const inWin = (x, y, m = 0) => x > WIN.x - m && x < WIN.x + WIN.w + m && y > WIN.y - m && y < WIN.y + WIN.h + m;
const winPath = c => { c.beginPath(); c.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); };

// ---------------------------------------------------------------- 시대 색
const TONE = {now: '#15161B', future: '#2A3B52', past: '#4A3A2E', reach: 70000};
/** years 의 시대 색(창의 바탕). 지금 회색조 ≈ 22, ±5만 년 ≈ 50, 끝 ≈ 56~61. */
export function tone(years) {
  const k = smooth(Math.abs(years) / TONE.reach);
  return mix(TONE.now, years >= 0 ? TONE.future : TONE.past, k);
}
/** 창 바탕(시대 색) + 테두리를 그리고 창으로 자르기를 시작한다(ctx.save + clip). 끝에 endWindow(stage). */
export function skyWindow(stage, years, {alpha = 1} = {}) {
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    winPath(c); c.fillStyle = tone(years); c.fill();
    // 위아래로 아주 옅은 명암(평평한 판처럼 보이지 않게 — 시대 색은 그대로 읽힌다)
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
  return clamp(7.4 - 1.3 * mag, 1.2, 9) * (scale > 1400 ? Math.sqrt(scale / 1400) : 1);
}
function dotStar(c, x, y, r, col, a, base) {
  c.globalAlpha = base * a;
  c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = col; c.fill();
  if (r >= 1.8) { c.beginPath(); c.arc(x, y, r * 0.5, 0, 2 * Math.PI); c.fillStyle = CORE(col); c.fill(); }
}
/** 별 하나(lit, 밝은 심 + 색). 창 밖에서도 쓸 수 있다(depth 장면). */
export function drawStar(stage, x, y, mag, {ci, scale = 1, alpha = 1, color} = {}) {
  if (alpha <= 0.01) return;
  const r = starRadius(mag) * scale, col = color || starColor(ci);
  lit(stage, c => { c.save(); dotStar(c, x, y, r, col, alpha, c.globalAlpha); c.restore(); });
}
/** 배경 별 전부(창 안, lit). boost = 북두칠성처럼 조금 더 크게 그릴 별, dim = 배경 별의 세기. 창 안에서 부른다. */
export function drawStars(stage, years, cam, {minMag = 5.5, boost = [], dim = 1, only = null, skip = null, alpha = 1} = {}) {
  if (alpha <= 0.01) return;
  const list = [], sc = cam.scale;
  for (const s of only ? only.map(h => DATA.byHip.get(h)) : DATA.stars) {
    if (s.mag > minMag + 0.5 || (skip && skip.includes(s.hip))) continue;
    const p = starXY(s, years, cam);
    if (!p.front || p.mag > minMag) continue;
    const r = starRadius(p.mag, sc);
    if (!inWin(p.x, p.y, r + 2)) continue;
    const b = boost.includes(s.hip);
    list.push([p.x, p.y, b ? r * 1.12 + 0.6 : r, starColor(s.ci), alpha * (b ? 1 : dim * clamp(0.45 + 0.25 * (4.5 - p.mag), 0.45, 1))]);
  }
  lit(stage, c => { c.save(); const base = c.globalAlpha; winPath(c); c.clip(); for (const [x, y, r, col, a] of list) dotStar(c, x, y, r, col, a, base); c.restore(); });
}

// ---------------------------------------------------------------- 별자리의 선(무광)
const pairsOf = key => FEAT[key].lines;
/** featured[key] 의 선(무광). 별 둘레를 조금 비워 별이 선에 묻히지 않게. */
export function figure(stage, key, years, cam, {color = PAL.line, width = 3, alpha = 1, dash = null, gap = 7} = {}) {
  if (alpha <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    for (const [a, b] of pairsOf(key)) {
      const A = starXY(a, years, cam), B = starXY(b, years, cam);
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d < 2 * gap + 2) continue;
      const ux = dx / d, uy = dy / d;
      line(c, [[A.x + ux * gap, A.y + uy * gap], [B.x - ux * gap, B.y - uy * gap]], color, width, {dash});
    }
  });
}
/** '지금'의 선을 한색 점선으로(잔상). */
export function ghost(stage, key, cam, {alpha = 0.5, years = 0, color = PAL.coolHi, width = 2.5} = {}) {
  figure(stage, key, years, cam, {color, width, alpha, dash: [10, 9], gap: 4});
}
/** y0 → y1 해 사이의 자취(2천 년 간격 꺾은선, 머리 쪽으로 진해짐, 머리 2천 년만 lit). */
export function trails(stage, hips, y0, y1, cam, {colorOf = groupColor, width = 3, alpha = 0.8} = {}) {
  if (alpha <= 0.01 || Math.abs(y1 - y0) < 50) return;
  const c = stage.ctx, step = 2000 * Math.sign(y1 - y0), n = Math.floor(Math.abs(y1 - y0) / 2000);
  const heads = [];
  for (const h of hips) {
    const pts = []; for (let i = 0; i <= n; i++) pts.push(starXY(h, y0 + i * step, cam)); pts.push(starXY(h, y1, cam));
    const col = colorOf(h), m = pts.length - 1;
    for (let i = 0; i < m - 1; i++) line(c, [[pts[i].x, pts[i].y], [pts[i + 1].x, pts[i + 1].y]], rgba(col, alpha * (0.25 + 0.65 * (i + 1) / m)), width, {cap: 'butt'});
    heads.push([pts[Math.max(0, m - 1)], pts[m], col]);
  }
  lit(stage, g => {
    g.save(); winPath(g); g.clip(); g.globalAlpha *= alpha; g.lineCap = 'round';
    for (const [p, q, col] of heads) {
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.strokeStyle = col; g.lineWidth = width; g.stroke();
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.strokeStyle = CORE(col); g.lineWidth = width * 0.4; g.stroke();
    }
    g.restore();
  }, {gain: 0.6});
}
/** 앞으로 span 해 동안 갈 길을 화살표로(무광). grow 0..1 = 자라는 정도. */
export function arrows(stage, hips, years, cam, {span = 30000, colorOf = groupColor, alpha = 1, grow = 1, width = 4, start = 9} = {}) {
  if (alpha <= 0.01 || grow <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    for (const h of hips) {
      const A = starXY(h, years, cam), B = starXY(h, years + span * grow, cam);
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d < start + 6) continue;
      const ux = dx / d, uy = dy / d, col = colorOf(h), head = Math.min(18, d * 0.45);
      const a = [A.x + ux * start, A.y + uy * start], b = [B.x, B.y], back = [b[0] - ux * head * 0.8, b[1] - uy * head * 0.8];
      line(c, [a, back], col, width);
      const th = Math.atan2(uy, ux);
      c.beginPath(); c.moveTo(b[0], b[1]);
      c.lineTo(b[0] - head * Math.cos(th - 0.42), b[1] - head * Math.sin(th - 0.42));
      c.lineTo(b[0] - head * Math.cos(th + 0.42), b[1] - head * Math.sin(th + 0.42)); c.closePath();
      c.fillStyle = col; c.fill();
    }
  });
}

// ---------------------------------------------------------------- 시간 자 · 큰 숫자
const TICKS = [[-100000, '10만 년 전'], [-50000, '5만 년 전'], [0, '지금'], [50000, '5만 년 뒤'], [100000, '10만 년 뒤']];
export const gaugeX = (years, range = GAUGE.range) => lerp(GAUGE.x0, GAUGE.x1, (clamp(years / range, -1, 1) + 1) / 2);
/** 시간 자 + 표식. 지금에서 표식까지 시대 쪽 색으로 칠한다(과거 난색, 미래 한색). */
export function timeGauge(stage, years, {alpha = 1, range = GAUGE.range, emph = 0} = {}) {
  if (alpha <= 0.01) return;
  const c = stage.ctx, y = GAUGE.y, x0 = gaugeX(0, range), xm = gaugeX(years, range);
  unlitRect(stage, GAUGE.x0 - 80, y - 26, GAUGE.x1 - GAUGE.x0 + 160, 64, alpha);
  withAlpha(c, alpha, () => {
    line(c, [[GAUGE.x0, y], [GAUGE.x1, y]], rgba(PAL.muted, 0.7 + 0.3 * emph), 3 + emph, {cap: 'butt'});
    for (let v = -range; v <= range + 1; v += range / 10) { const x = gaugeX(v, range); line(c, [[x, y - 6], [x, y + 6]], rgba(PAL.muted, 0.6), 2, {cap: 'butt'}); }
    for (const [v, s] of TICKS) {
      const x = gaugeX(v * range / 100000, range);
      line(c, [[x, y - 13], [x, y + 13]], v === 0 ? PAL.ink : PAL.muted, v === 0 ? 3 : 2, {cap: 'butt'});
      stage.text(s, x, GAUGE.labelY, {size: 24, weight: v === 0 ? 700 : 500, color: v === 0 ? PAL.ink : PAL.muted, align: 'center', ...so});
    }
    if (Math.abs(xm - x0) > 0.5) line(c, [[x0, y], [xm, y]], years >= 0 ? PAL.cool : PAL.warm, 7, {cap: 'butt'});
    const col = Math.abs(years) < 300 ? PAL.ink : years > 0 ? PAL.coolHi : PAL.warmHi;
    line(c, [[xm, y - 24], [xm, y + 4]], col, 3, {cap: 'butt'});
    c.beginPath(); c.moveTo(xm, y + 4); c.lineTo(xm - 10, y + 20); c.lineTo(xm + 10, y + 20); c.closePath(); c.fillStyle = col; c.fill();
  });
}
const KOR = n => {   // n = 천 단위 정수(양수) → '10만', '1만 2천', '2천'
  const man = Math.floor(n / 10), ch = n % 10;
  return [man ? `${man}만` : '', ch ? `${ch}천` : ''].filter(Boolean).join(' ');
};
/** '5만 년 뒤', '1만 2천 년 뒤', '1,850년 전', '지금'. running 이면 '+37,000년' 꼴. */
export function fmtYears(years, running = false) {
  const a = Math.abs(years), sg = years >= 0 ? '+' : '−';
  if (running) {
    if (a < 50) return '지금';
    const r = a >= 10000 ? Math.round(a / 1000) * 1000 : Math.round(a / 50) * 50;
    return `${sg}${r.toLocaleString('en-US')}년`;
  }
  if (a < 50) return '지금';
  const side = years > 0 ? '뒤' : '전';
  if (Math.abs(a / 1000 - Math.round(a / 1000)) < 0.02) return `${KOR(Math.round(a / 1000))} 년 ${side}`;
  return `${(Math.round(a / 50) * 50).toLocaleString('en-US')}년 ${side}`;
}
/** 큰 숫자(시간 자 위 가운데). 색은 시대 쪽(지금 흰색). */
export function yearReadout(stage, years, {alpha = 1, running = false, text = null} = {}) {
  if (alpha <= 0.01) return;
  const s = text ?? fmtYears(years, running), col = Math.abs(years) < 50 ? PAL.ink : years > 0 ? PAL.coolHi : PAL.warmHi;
  withAlpha(stage.ctx, alpha, () => uText(stage, s, 540, GAUGE.readoutY, {role: 'display', weight: 700, size: 54, color: col, align: 'center', ...so}));
}

// ---------------------------------------------------------------- 보조
/** 별(hip) 둘레의 가는 고리(무광, 고리·추적 표식). */
export function ringAt(stage, hip, years, cam, {r = 22, color = PAL.ink, width = 2.5, alpha = 1, dash = null} = {}) {
  if (alpha <= 0.01) return;
  const p = starXY(hip, years, cam), c = stage.ctx;
  withAlpha(c, alpha, () => { if (dash) c.setLineDash(dash); c.beginPath(); c.arc(p.x, p.y, r, 0, 2 * Math.PI); c.strokeStyle = color; c.lineWidth = width; c.stroke(); c.setLineDash([]); });
}
/** 손잡이 끝(미자르 → 알카이드)의 방향(도, 화면) */
export function handleAngle(years, cam) {
  const a = starXY(HIP.mizar, years, cam), b = starXY(HIP.alkaid, years, cam);
  return Math.atan2(b.y - a.y, b.x - a.x) / D2R;
}
export {WIN as WINDOW, winPath};
