// 52 네이버 지도 내 위치 — GPS가 시간으로 거리를 재는 법
// Look grammar (2026-11-10): every moving thing is a link of one chain — a satellite broadcasts time-stamped fronts → a front
// reaches the phone → the phone turns the travel time into a distance → each distance cuts down "where I can be"
// (sphere surface → circle → two points → one point) → a wrong phone clock shifts every distance → a fourth satellite solves it.
// One clock: fronts, arrivals, region, gauges and sounds all read model.mjs (phase/arrivals/plan). No fixed-count loops.
// Warm = what the phone computes (distances, where-I-can-be, the fix). Cool = what comes from outside (satellite fronts, Wi-Fi, towers).
// Matte bodies: Earth, satellites, phone, buildings, AP boxes, robot, the translucent "where I can be" region and spheres (states, not light).
// lit(): satellite fronts, rays, AP/tower rings, the fix dot, reflected path, uplink — energy/signal only.
// Honest scale: Earth and orbit height on one ruler (satellite and phone drawn big). Honest time: fronts are SLOW× slower (kicker).
// Company statement (s20·s21) is labelled "네이버 발표(2025)" and drawn as our own diagram — no logos, app screens or map images.
import {createRequire} from 'node:module';
import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, ring, rect, withAlpha, lit, ensureGain, progressBar, poly, arrow} from '../../pipeline/render/index.mjs';
import * as M from './model.mjs';
const {createCanvas} = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../pipeline/render/package.json'))('@napi-rs/canvas');

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const events = [];
export const captionLayout = {};

const W = 1080, TAU = Math.PI * 2;
const PAL = {
  ink: '#F1EDE6', muted: '#A3A19B', border: '#3A3B40', plate: '#1E1E22',
  warm: '#FF8A2A', warmHi: '#F5A866', cool: '#5BA8F0', coolHi: '#A9D2FA',
  earth: '#33404A', earthHi: '#46555F', earthLo: '#1D252C', region: '#7A5233', regionHi: '#9A6A42',
  satBody: '#9A958D', satSide: '#6E6A64', panel: '#3E4E63', panelHi: '#53657C',
  phone: '#C9C2B8', screen: '#16171A', bld: '#3B393F', bldHi: '#48464C', ground: '#2A292E',
};
const CORE = c => mix(c, '#FFFFFF', 0.5);
const so = {shadow: 'rgba(0,0,0,0.9)', shadowBlur: 16};
const fadeIn = (t, t0, d = 0.4) => smooth((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => 1 - smooth((t - t1) / d);
const fmt = (x, n) => x.toLocaleString('en-US', {minimumFractionDigits: n, maximumFractionDigits: n});
const AVG_T = (M.travel(1) + M.travel(2)) / 2;
const SLOWTXT = `신호 · 실제 ${fmt(AVG_T, 2)}초를 ${M.SLOW}배 느리게`;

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
const label = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so, ...o});
const note = (stage, s, x, y, o = {}) => uText(stage, s, x, y, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so, ...o});
function foot(stage, s, a = 1, y = 300) { if (a > 0 && s) withAlpha(stage.ctx, a, () => uText(stage, s, 540, y, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...so, maxWidth: 1000})); }
/** 계기(머리글 아래 한 줄): items = [[이름, 값, 색]] */
function gauge(stage, items, a = 1, y = 362) {
  if (a <= 0) return; const c = stage.ctx, n = items.length;
  withAlpha(c, a, () => items.forEach((it, i) => {
    const x = n === 1 ? 540 : n === 2 ? (i ? 790 : 290) : 200 + i * 340;
    note(stage, it[0], x, y - 26, {size: 24});
    uText(stage, it[1], x, y + 16, {role: 'display', size: 42, weight: 700, color: it[2] || PAL.ink, align: 'center', ...so});
  }));
}

// =====================================================================================================
// 세계(지구·위성·휴대전화) — 같은 자
// =====================================================================================================
function earth(stage, cam) {
  const c = stage.ctx, [x, y] = M.toS(cam, 0, 0), r = M.RE * cam.s;
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.55, r * 0.1, x, y, r);
  g.addColorStop(0, PAL.earthHi); g.addColorStop(0.55, PAL.earth); g.addColorStop(1, PAL.earthLo);
  circle(c, x, y, r, g); ring(c, x, y, r, rgba(PAL.earthHi, 0.9), 2);
}
function orbit(stage, cam, a = 1) { if (a <= 0) return; const [x, y] = M.toS(cam, 0, 0); withAlpha(stage.ctx, a, () => ring(stage.ctx, x, y, M.RO * cam.s, rgba(PAL.muted, 0.35), 2)); }
function satellite(c, x, y, k, sc = 1, a = 1) {
  withAlpha(c, a, () => {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    const ang = Math.atan2(-y + 0, 0) ; void ang;
    for (const s of [-1, 1]) { rect(c, s * 22 - (s < 0 ? 40 : 0), -8, 40, 16, 2, PAL.panel); for (let i = 1; i < 4; i++) line(c, [[s * 22 - (s < 0 ? 40 : 0) + i * 10, -8], [s * 22 - (s < 0 ? 40 : 0) + i * 10, 8]], rgba(PAL.panelHi, 0.9), 1.5); line(c, [[s * 12, 0], [s * 22, 0]], PAL.satSide, 3); }
    rect(c, -12, -13, 24, 26, 3, PAL.satBody); rect(c, 4, -13, 8, 26, 2, PAL.satSide);
    c.restore();
  });
}
function sats(stage, cam, a = 1, which = [0, 1, 2, 3], sc = 1) { for (const k of which) { const s = M.SATS[k], [x, y] = M.toS(cam, s.x, s.y); satellite(stage.ctx, x, y, k, sc, a); } }
function phone(c, x, y, sc = 1, a = 1, screenCol = PAL.screen) {
  withAlpha(c, a, () => { c.save(); c.translate(x, y); c.scale(sc, sc); rect(c, -12, -40, 24, 40, 5, PAL.phone); rect(c, -8.5, -35, 17, 28, 2, screenCol); rect(c, 7, -40, 5, 40, 3, rgba('#000', 0.18)); c.restore(); });
}
/** 신호 앞면(빛): 위성 k 에서 지구 쪽으로 퍼지는 호. 지구를 덮는 각도만(위성 안테나는 지구를 향한다) */
function frontsOf(stage, cam, t, k, a = 1) {
  if (a <= 0) return; const s = M.SATS[k], [sx, sy] = M.toS(cam, s.x, s.y), nadir = Math.atan2(-s.y * -1, -s.x) ; void nadir;
  const [ex, ey] = M.toS(cam, 0, 0), dir = Math.atan2(ey - sy, ex - sx), half = Math.asin(M.RE / M.RO) * 1.15;
  const fr = M.fronts(k, t);
  lit(stage, cc => withAlpha(cc, a, () => { for (const f of fr) {
    if (f.r <= Math.abs(s.z)) continue;   // 공 모양 앞면을 휴대전화가 있는 단면(z = 0)으로 자른 원
    const r = Math.sqrt(f.r * f.r - s.z * s.z) * cam.s, fade = f.r <= M.dist(k) ? 1 : clamp(1 - (f.r - M.dist(k)) / 1200);
    if (fade <= 0) continue;
    ring(cc, sx, sy, r, rgba(PAL.cool, 0.85 * fade), 4, dir - half, dir + half); ring(cc, sx, sy, r, rgba(CORE(PAL.cool), 0.9 * fade), 1.6, dir - half, dir + half);
  } }));
}
function allFronts(stage, cam, t, a = 1, which = [0, 1, 2, 3]) { for (const k of which) frontsOf(stage, cam, t, k, a); }
/** 앞면이 휴대전화에 닿을 때의 작은 고리(빛) */
function arrivalPulse(stage, cam, t, a = 1, which = [0, 1, 2, 3]) {
  if (a <= 0) return; const [x, y] = M.toS(cam, ...M.P);
  lit(stage, cc => withAlpha(cc, a, () => { for (const k of which) { const last = M.nextArrival(k, t - M.PERIOD + 1e-6), u = (t - last) / 0.35; if (u >= 0 && u < 1) ring(cc, x, y - 20, 14 + 26 * u, rgba(PAL.cool, 0.9 * (1 - u)), 3); } }));
}
function world(stage, cam, t, o = {}) {
  earth(stage, cam); orbit(stage, cam, o.orbit ?? 0.8);
  if (o.fronts !== false) allFronts(stage, cam, t, o.frontsA ?? 1, o.which);
  sats(stage, cam, o.satA ?? 1, o.satWhich);
  const [x, y] = M.toS(cam, ...M.P); phone(stage.ctx, x, y, o.phoneSc ?? 1.3);
  if (o.pulses) arrivalPulse(stage, cam, t, 1, o.which);
}
function scaleRuler(stage, cam, a = 1) {   // 땅에서 위성 높이까지의 자(같은 자)
  if (a <= 0) return; const c = stage.ctx, x = 70, [, y0] = M.toS(cam, 0, M.RE), y1 = y0 - M.ALT * cam.s;
  withAlpha(c, a, () => { line(c, [[x, y0], [x, y1]], PAL.ink, 3, {cap: 'butt'}); line(c, [[x - 9, y0], [x + 9, y0]], PAL.ink, 3); line(c, [[x - 9, y1], [x + 9, y1]], PAL.ink, 3);
    c.save(); c.translate(x - 22, (y0 + y1) / 2); c.rotate(-Math.PI / 2); stage.text('약 2만 km', 0, 0, {size: 26, weight: 700, color: PAL.ink, align: 'center', ...so}); c.restore(); });
}

// '있을 수 있는 곳'(무광 반투명 면): 큰 원에서 시작해, 잡은 위성마다 그 거리의 띠로 잘라 낸다(겹친 곳만 남음)
const RG = {canvas: null, ctx: null, s: 0.5};
function region(stage, cam, qs, a = 1, R0 = 640, bw = 16) {
  if (a <= 0) return;
  if (!RG.canvas) { RG.canvas = createCanvas(W * RG.s, 1920 * RG.s); RG.ctx = RG.canvas.getContext('2d'); }
  const f = RG.ctx, [px, py] = M.toS(cam, ...M.P);
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W * RG.s, 1920 * RG.s);
  f.setTransform(RG.s, 0, 0, RG.s, 0, 0);
  f.fillStyle = PAL.region; f.beginPath(); f.arc(px, py - 60, R0, 0, TAU); f.fill();
  f.globalCompositeOperation = 'destination-in';
  qs.forEach((q, k) => {
    if (q <= 0) return; const s = M.SATS[k], [sx, sy] = M.toS(cam, s.x, s.y);
    f.lineWidth = lerp(4000, 2 * bw, easeInOut(q)); f.strokeStyle = '#000'; f.beginPath(); f.arc(sx, sy, M.planeR(k) * cam.s, 0, TAU); f.stroke();
  });
  f.globalCompositeOperation = 'source-over';
  withAlpha(stage.ctx, a * 0.82, () => stage.ctx.drawImage(RG.canvas, 0, 0, W, 1920));
  // 잡은 위성의 거리 원(무광 난색 선)
  withAlpha(stage.ctx, a, () => qs.forEach((q, k) => { if (q <= 0) return; const s = M.SATS[k], [sx, sy] = M.toS(cam, s.x, s.y); ring(stage.ctx, sx, sy, M.planeR(k) * cam.s, rgba(PAL.warmHi, 0.55 * smooth(q * 2)), 2); }));
}
const acqQ = (acq, t, d = 0.35) => acq.map(a => smooth((t - a) / d));
function fixDot(stage, cam, t, t0, a = 1, errPx = 10) {
  const u = fadeIn(t, t0, 0.25) * a; if (u <= 0) return; const [x, y] = M.toS(cam, ...M.P);
  withAlpha(stage.ctx, u, () => { ring(stage.ctx, x, y - 20, errPx + 14, rgba(PAL.warmHi, 0.8), 3); });
  lit(stage, cc => withAlpha(cc, u, () => { circle(cc, x, y - 20, 9, PAL.warm); circle(cc, x, y - 20, 4.5, CORE(PAL.warm)); }));
}

// =====================================================================================================
// 포스터(0초 = 썸네일): 흰 물음 위, 주제어(GPS)가 가장 크게. 답은 쓰지 않는다.
// =====================================================================================================
const POSTER = {q: ['2만 km 위의 위성으로', '내 위치를 어떻게 알까?'], a: 'GPS', qy: 150, ay: 352, QS: 64, AS: 172};
function posterTitle(stage, q) {
  const c = stage.ctx, yTop = POSTER.qy - 90, yBot = POSTER.ay + POSTER.AS * 0.45 + 30;
  if (q < 1) unlitRect(stage, 0, 50, W, yBot - 50, 1);
  if (q < 1) withAlpha(c, 1 - q, () => {
    const g = c.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.2, 'rgba(9,9,11,0.55)'); g.addColorStop(0.85, 'rgba(9,9,11,0.55)'); g.addColorStop(1, 'rgba(9,9,11,0)');
    c.fillStyle = g; c.fillRect(0, yTop, W, yBot - yTop);
  });
  const sh = 'rgba(0,0,0,0.92)', s1 = lerp(POSTER.QS, 46, q), LH = POSTER.QS * 1.3 * (1 - smooth((q - 0.3) / 0.7));
  if (q <= 0.55) POSTER.q.forEach((s, i) => stage.text(s, 540, lerp(POSTER.qy + i * LH, 228, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000}));
  else withAlpha(c, 1 - smooth((q - 0.55) / 0.45), () => stage.text(POSTER.q.join(' '), 540, lerp(POSTER.qy, 228, q), {role: 'display', weight: 700, size: s1, color: '#FFFFFF', align: 'center', shadow: sh, shadowBlur: 22, maxWidth: 1000}));
  const sa = lerp(POSTER.AS, 40, q);
  withAlpha(c, 1 - smooth(q / 0.6), () => stage.text(POSTER.a, 540, lerp(POSTER.ay, 300, q), {role: 'display', weight: 700, size: sa, color: PAL.warm, align: 'center', shadow: sh, shadowBlur: 28, tracking: -0.01 * sa}));
}
const MORPH = tl => [tl.sentence('s01').end + 0.1, tl.sentence('s01').end + 0.9];

// =====================================================================================================
// 머리글
// =====================================================================================================
function head(stage, kicker, title, aK = 1, aT = 1) {
  const c = stage.ctx;
  if (Math.max(kicker ? aK : 0, title ? aT : 0) > 0.01) unlitRect(stage, 0, 112, W, 160, 1);
  if (kicker && aK > 0) withAlpha(c, aK, () => { stage.text(kicker, 540, 146, {role: 'display', weight: 500, size: 29, color: PAL.warmHi, align: 'center', tracking: 1, maxWidth: 980, ...so}); line(c, [[505, 174], [575, 174]], PAL.warm, 3, {cap: 'butt'}); });
  if (title && aT > 0) withAlpha(c, aT, () => stage.text(title, 540, 228, {role: 'display', weight: 700, size: 52, color: PAL.ink, align: 'center', maxWidth: 980, ...so}));
}
function headList(stage, t, L, a = 1) {
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const out = k > 0 ? smooth((t - L[k][0]) / 0.3) : 1, inn = k > 0 ? smooth((t - L[k][0] - 0.3) / 0.35) : 1, prev = L[Math.max(0, k - 1)], cur = L[k];
  if (k > 0 && out < 1) head(stage, prev[1] === cur[1] ? '' : prev[1], prev[2] === cur[2] ? '' : prev[2], a * (1 - out), a * (1 - out));
  head(stage, cur[1], cur[2], k > 0 && prev[1] !== cur[1] ? a * inn : a, k > 0 && prev[2] !== cur[2] ? a * inn : a);
}
let PLAN = null, PLAN_TL = null;
export function runs(tl) { if (PLAN_TL !== tl) { PLAN = M.plan(tl); PLAN_TL = tl; } return PLAN; }
function titleList(id, ctx) {
  const R = runs(ctx.tl), a = (s, o = -0.4) => ctx.tl.at(s) + o;
  switch (id) {
    case 'hook': return [[-Infinity, `결과 먼저 · ${SLOWTXT}`], [R.hook.rw0, '되감기'], [3.1, '', ''], [MORPH(ctx.tl)[1], `지구와 위성 높이는 같은 자 · ${SLOWTXT}`, '켜고 밖에 서면, 점 하나']];
    case 'origin': return [[-Infinity, 'Global Positioning System', 'GPS = 전 지구 위치 결정 시스템'], [a('s04'), '1983년 9월 · 대한항공 007편', '항로를 잃은 여객기'], [R.civ - 0.3, '1983년 9월 · 미국 발표', '민간에 열기로']];
    case 'essence': return [[-Infinity, '지구와 위성 높이는 같은 자 · 위성은 크게 그림', '위성은 시각과 위치를 방송'], [a('s06'), SLOWTXT, '걸린 시간 × 전파의 빠르기 = 거리'], [a('s07'), '위성은 알려 주지 않는다', '휴대전화가 계산한다']];
    case 'spheres': return [[-Infinity, '지구와 위성 높이는 같은 자', '거리 하나 = 공의 겉면'], [a('s09'), '지구와 위성 높이는 같은 자', '둘이면 원, 셋이면 두 점'], [a('s10'), '지구와 위성 높이는 같은 자', '땅 위의 점이 내 위치']];
    case 'clock': return [[-Infinity, '위성 시계 = 원자시계', '두 시계가 맞아야 한다'], [a('s12'), SLOWTXT, '초속 30만 km'], [R.zoom0, '휴대전화 둘레 확대 · 평면으로 그린 설명 모형', '100만분의 1초 = 300 m'], [a('s14'), '휴대전화 둘레 확대 · 평면으로 그린 설명 모형', '넷째 위성으로 시계 오차까지']];
    case 'city': return [[-Infinity, '거리 단면 · 사람 키 높이에서', '탁 트인 하늘'], [R.rise0, '거리 단면 · 사람 키 높이에서', '건물 사이'], [a('s17'), '위치가 알려진 공유기 · 기지국', '와이파이와 기지국 신호'], [a('s18'), '움직임 센서 · 걸음과 방향', '신호가 끊기면'], [a('s19'), '지도 앱은 받아서 그린다', '좌표와 오차 범위']];
    case 'indoor': return [[-Infinity, '네이버 발표(2025) · 실내 AR 길안내', '위성 신호가 없는 실내'], [a('s21'), '네이버 발표(2025) · 직접 그린 도식', '3차원 지도와 카메라 화면을 견준다']];
    case 'myth': return [[-Infinity, '위성은 방송만 한다', '위성은 나를 보지 않는다'], [a('s23'), '위성은 방송만 한다', '휴대전화가 스스로 계산']];
    case 'close': return [[-Infinity, '', '']];
  }
  return [[-Infinity, '', '']];
}
function captionBand(c) { const g = c.createLinearGradient(0, 1236, 0, 1920); g.addColorStop(0, 'rgba(8,8,10,0)'); g.addColorStop(0.1, 'rgba(8,8,10,0.45)'); g.addColorStop(0.4, 'rgba(8,8,10,0.35)'); g.addColorStop(0.65, 'rgba(8,8,10,0.12)'); g.addColorStop(1, 'rgba(8,8,10,0.12)'); c.fillStyle = g; c.fillRect(0, 1236, W, 684); }
function topBand(c) { const g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, 'rgba(8,8,10,0.75)'); g.addColorStop(0.7, 'rgba(8,8,10,0.4)'); g.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 290); }

// =====================================================================================================
// 장면
// =====================================================================================================
function hookQs(R, t) {
  if (t < R.hook.rw0) return acqQ(R.hook.acq, t);
  if (t < R.hook.rw1) { const back = 1 - easeInOut((t - R.hook.rw0) / (R.hook.rw1 - R.hook.rw0)); return acqQ(R.hook.acq, R.hook.rw0).map(q => q * back); }
  return acqQ(R.replay.acq, t);
}
const nAcq = qs => qs.filter(q => q > 0.5).length;
const CLOSE_CAM = {s: 0.029, px: 540, py: 1190};
const SPH_YAW = 20 * Math.PI / 180;   // 공 장면에서 카메라가 세로축 둘레로 도는 각도

export const scenes = {
  hook(stage, t, p, ctx) {
    const R = runs(ctx.tl), cam = M.CAM.full, qs = hookQs(R, t);
    world(stage, cam, t, {pulses: true});
    region(stage, cam, qs, t < R.hook.rw1 ? 0.9 : 0.5);
    const fixA = t < R.hook.rw0 ? 1 : t < R.hook.rw1 ? 1 - smooth((t - R.hook.rw0) / 0.3) : 1;
    if (t < R.hook.rw1) fixDot(stage, cam, t, R.hook.fix, fixA); else fixDot(stage, cam, t, R.replay.fix, 1);
    const ga = t < 3.0 ? fadeIn(t, 0.05, 0.2) * fadeOut(t, 2.6, 0.3) : fadeIn(t, MORPH(ctx.tl)[1], 0.4);
    if (ga > 0 && t > 3.0) gauge(stage, [['잡은 위성', `${nAcq(qs)}개`, PAL.warmHi]], ga);
    if (t > MORPH(ctx.tl)[1]) scaleRuler(stage, cam, fadeIn(t, MORPH(ctx.tl)[1], 0.4));
  },

  origin(stage, t, p, ctx) {
    const R = runs(ctx.tl), cam = M.CAM.full, c = stage.ctx;
    const pa = fadeIn(t, ctx.tl.at('s04') - 0.3, 0.4) * fadeOut(t, R.civ - 0.4, 0.4);   // 위에서 본 항로 그림
    world(stage, cam, t, {});
    // 땅 위의 수신기: 군용(먼저) · 민간(1983 발표 뒤)
    const RX = [[-30, '군용', R.mil], [-14, '군용', R.mil + 0.3], [14, '민간', R.civ], [30, '민간', R.civ + 0.3]];
    const [ex, ey] = M.toS(cam, 0, 0), r = M.RE * cam.s;
    for (const [deg, kind, t0] of RX) {
      const th = deg * Math.PI / 180, x = ex + r * Math.sin(th), y = ey - r * Math.cos(th), on = fadeIn(t, t0, 0.4);
      withAlpha(c, 0.35 + 0.65 * on, () => { if (kind === '군용') { rect(c, x - 14, y - 24, 28, 24, 4, '#7D7A70'); line(c, [[x, y - 24], [x, y - 36]], '#7D7A70', 3); } else phone(c, x, y, 0.8); });
      if (on > 0) { const k = deg < 0 ? 0 : 3, last = M.nextArrival(k, t - M.PERIOD + 1e-6), u = (t - last) / 0.35; if (u >= 0 && u < 1) lit(stage, cc => withAlpha(cc, on, () => ring(cc, x, y - 9, 10 + 18 * u, rgba(PAL.cool, 0.9 * (1 - u)), 2.5))); }
    }
    const l1 = fadeIn(t, R.mil, 0.4), l2 = fadeIn(t, R.civ, 0.4);
    note(stage, '군용 수신기', ex - 150, ey - r - 70, {alpha: l1 * (1 - pa), size: 28, color: PAL.ink});
    note(stage, '민간 수신기', ex + 150, ey - r - 70, {alpha: l2, size: 28, color: PAL.ink});
    if (pa > 0) originPanel(stage, t, R, pa);
    const ya = fadeIn(t, R.year, 0.3) * fadeOut(t, ctx.scene.end - 0.4, 0.3);
    if (ya > 0) gauge(stage, [['', '1983']], ya);
  },

  essence(stage, t, p, ctx) {
    const R = runs(ctx.tl), cam = M.CAM.full, c = stage.ctx, tl = ctx.tl;
    const one = t >= tl.at('s06') - 0.3 && t < tl.at('s07') - 0.2;
    world(stage, cam, t, {which: one ? [1] : [0, 1, 2, 3], frontsA: 1, pulses: !one});
    scaleRuler(stage, cam, fadeOut(t, tl.at('s06') - 0.5, 0.4));
    // 위성 B 의 말풍선 대신 계기: 위성 시계(실제 시각, SLOW 배 느리게 흐름)
    const sB = M.SATS[1], [bx, by] = M.toS(cam, sB.x, sB.y), [px, py] = M.toS(cam, ...M.P);
    const real = tt => (tt - R.measEmit) / M.SLOW;   // 이 앞면을 낸 순간을 0 으로
    if (t < tl.at('s06') - 0.3) {
      gauge(stage, [['위성이 방송하는 것', '지금 시각 · 자기 위치', PAL.coolHi]], fadeIn(t, R.cast, 0.4));
    } else if (one) {
      const sent = fadeIn(t, R.measEmit, 0.2), got = fadeIn(t, R.meas, 0.2);
      gauge(stage, [['보낸 시각', '0.0000초', PAL.coolHi], ['받은 시각', got > 0 ? `${fmt(M.travel(1), 4)}초` : `${fmt(Math.max(0, real(t)), 4)}초`, PAL.coolHi], ['거리', got > 0 ? `${fmt(M.dist(1), 0)} km` : '—', PAL.warmHi]], sent);
      if (got > 0) withAlpha(c, got, () => { line(c, [[bx, by + 16], [px, py - 44]], rgba(PAL.warmHi, 0.9), 3); note(stage, `${fmt(M.travel(1), 4)}초 × 초속 ${fmt(M.C, 0)} km`, (bx + px) / 2 + 150, (by + py) / 2, {alpha: got, size: 26, color: PAL.warmHi}); });
      arrivalPulse(stage, cam, t, 1, [1]);
    } else {
      const items = M.SATS.map((s, k) => { const ta = M.nextArrival(k, R.allD) ; return [k, ta]; });
      for (const [k, ta] of items) { const u = fadeIn(t, ta, 0.3); if (u <= 0) continue; const s = M.SATS[k], [sx, sy] = M.toS(cam, s.x, s.y); withAlpha(c, u, () => line(c, [[sx, sy + 16], [px, py - 44]], rgba(PAL.warmHi, 0.85), 3)); note(stage, `${fmt(M.dist(k), 0)} km`, lerp(sx, px, 0.42) + (k < 2 ? -40 : 40), lerp(sy, py, 0.42), {alpha: u, size: 26, color: PAL.warmHi, align: k < 2 ? 'right' : 'left'}); }
      gauge(stage, [['거리를 계산하는 곳', '휴대전화', PAL.warmHi]], fadeIn(t, tl.at('s07'), 0.4));
    }
  },

  spheres(stage, t, p, ctx) {
    // 3차원: 카메라가 물러나며 세로축 둘레로 YAW 만큼 돈다(정사영). 공·원·두 점은 model.mjs 의 trilat() 이 계산한 값을 같은 투영으로 그린다.
    const R = runs(ctx.tl), c = stage.ctx, q0 = easeInOut((t - ctx.scene.start) / 1.0), cam = M.camMix(M.CAM.full, M.CAM.wide, q0), yaw = SPH_YAW * q0;
    const pr = pt => M.proj3(cam, pt, yaw), T = M.TRI;
    earth(stage, cam); orbit(stage, cam, 0.5 * (1 - q0));
    const [px, py] = pr(M.P3);
    const ball = (k, a, edge) => {   // 공(반투명 무광, 반지름 = 휴대전화까지의 실제 거리) + 겉면(난색 — '있을 수 있는 곳')
      if (a <= 0) return; const [sx, sy] = pr(M.sat3(k)), r = M.dist(k) * cam.s;
      withAlpha(c, a, () => {
        const g = c.createRadialGradient(sx - r * 0.3, sy - r * 0.35, r * 0.1, sx, sy, r);
        g.addColorStop(0, rgba(PAL.coolHi, 0.10)); g.addColorStop(0.8, rgba(PAL.cool, 0.07)); g.addColorStop(1, rgba(PAL.cool, 0.16));
        circle(c, sx, sy, r, g);
        ring(c, sx, sy, r, rgba(PAL.warmHi, 0.9 * edge), 4); ring(c, sx, sy, r, rgba(PAL.warmHi, 0.35 * (1 - edge)), 2);
      });
    };
    const a1 = fadeIn(t, R.sp1, 0.5), a2 = fadeIn(t, R.sp2, 0.5), a3 = fadeIn(t, R.sp3, 0.5);
    ball(0, a1, 1 - fadeIn(t, R.ell, 0.5)); ball(3, a2, 1 - fadeIn(t, R.ell, 0.5)); ball(1, a3, 0);
    for (let k = 0; k < 4; k++) { const [x, y] = pr(M.sat3(k)); satellite(c, x, y, k, 0.8, k === 2 ? 0.45 : 1); }
    for (const [k, name] of [[0, '위성 1'], [3, '위성 4'], [1, '위성 2']]) { const [x, y] = pr(M.sat3(k)), on = fadeIn(t, k === 0 ? R.sp1 : k === 3 ? R.sp2 : R.sp3, 0.4); note(stage, name, x, y + 34, {alpha: on, size: 24, color: PAL.ink}); }
    phone(c, px, py, 0.9);
    // 공 1·2 의 겉면이 만나는 원(계산한 원을 같은 투영으로)
    const ea = fadeIn(t, R.ell, 0.5);
    if (ea > 0) { const pts = []; for (let i = 0; i <= 96; i++) pts.push(pr(T.at(i / 96 * TAU))); withAlpha(c, ea * (1 - 0.6 * fadeIn(t, R.one, 0.5)), () => line(c, pts, PAL.warm, 4)); }
    const Q = pr(T.Q), ta = fadeIn(t, R.two, 0.3), qa = ta * (1 - 0.65 * fadeIn(t, R.drop, 0.5));
    if (ta > 0) { withAlpha(c, qa, () => { circle(c, Q[0], Q[1], 11, PAL.warmHi); ring(c, Q[0], Q[1], 17, rgba(PAL.warmHi, 0.6), 2); });
      note(stage, '다른 한 점 · 땅에서 먼 곳', Q[0] + 30, Q[1], {alpha: qa, align: 'left', color: PAL.ink});
      withAlpha(c, ta, () => circle(c, px, py - 20, 11, PAL.warmHi)); }
    const dropA = fadeIn(t, R.drop, 0.4) * fadeOut(t, ctx.scene.end - 0.5, 0.4);
    note(stage, `높이 약 ${fmt(T.altQ / 10000, 1)}만 km — 버림`, Q[0] + 30, Q[1] + 38, {alpha: dropA * 0.9, align: 'left', size: 24});
    if (t > R.one) fixDot(stage, cam, t, R.one, 1, 6);
    note(stage, '내 위치', px + 70, py - 30, {alpha: fadeIn(t, R.one, 0.4), align: 'left', color: PAL.warmHi, weight: 700});
    const n = (t >= R.sp3 ? 3 : t >= R.sp2 ? 2 : t >= R.sp1 ? 1 : 0), left = ['—', '공의 겉면', '원', '두 점'][n];
    gauge(stage, [['잡은 위성', `${n}개`, PAL.coolHi], ['남은 곳', t >= R.one ? '한 점' : left, PAL.warmHi]], fadeIn(t, R.sp1 - 0.3, 0.4));
    foot(stage, '공 셋의 교점 · 실제 계산은 넷 이상 동시에 · 설명 모형', fadeIn(t, R.sp1, 0.4) * fadeOut(t, ctx.scene.end - 0.4, 0.3), 440);
  },

  clock(stage, t, p, ctx) {
    const R = runs(ctx.tl), cam = M.CAM.full, c = stage.ctx, tl = ctx.tl, zq = smooth((t - R.zoom0) / (R.zoom1 - R.zoom0));
    const one = t >= tl.at('s12') - 0.3 && t < R.zoom0;
    world(stage, cam, t, {which: one ? [1] : [0, 1, 2, 3], pulses: !one, frontsA: 1 - 0.7 * zq});
    const [px, py] = M.toS(cam, ...M.P);
    if (t < tl.at('s12') - 0.3) {   // 두 시계: 같은 시각(SLOW 배 느리게 흐름)
      const real = (t - ctx.scene.start) / M.SLOW, s = `${fmt(real, 6)}초`;
      gauge(stage, [['위성 시계 (원자시계)', s, PAL.coolHi], ['휴대전화 시계', s, PAL.warmHi]], fadeIn(t, R.clk0, 0.4));
      for (let k = 0; k < 4; k++) { const sk = M.SATS[k], [sx, sy] = M.toS(cam, sk.x, sk.y); withAlpha(c, fadeIn(t, R.clk0 + 0.6, 0.5), () => line(c, [[sx, sy + 16], [px, py - 44]], rgba(PAL.warmHi, 0.6), 2)); }
    } else if (one) {
      const got = fadeIn(t, R.c12, 0.2), run = clamp((t - R.c12Emit) / M.SLOW, 0, M.travel(1));
      gauge(stage, [['전파의 빠르기', '초속 30만 km', PAL.coolHi], ['걸린 시간', `${fmt(run, 4)}초`, got > 0 ? PAL.warmHi : PAL.ink]], 1);
      arrivalPulse(stage, cam, t, 1, [1]);
    }
    if (zq > 0) clockInset(stage, t, R, zq, ctx);
  },

  city(stage, t, p, ctx) { cityScene(stage, t, runs(ctx.tl), ctx); },
  indoor(stage, t, p, ctx) { indoorScene(stage, t, runs(ctx.tl), ctx); },

  myth(stage, t, p, ctx) {
    const R = runs(ctx.tl), cam = M.CAM.full, c = stage.ctx, tl = ctx.tl;
    world(stage, cam, t, {pulses: true});
    // 관제소 → 위성 A (궤도·시계 정보를 올려 보냄) — 위성이 받는 것은 이것뿐(우리 쪽 신호가 아님)
    const [ex, ey] = M.toS(cam, 0, 0), r = M.RE * cam.s, th = -40 * Math.PI / 180, gx = ex + r * Math.sin(th), gy = ey - r * Math.cos(th);
    const s0 = M.SATS[0], [ax, ay] = M.toS(cam, s0.x, s0.y), ua = fadeIn(t, R.uplink, 0.4);
    if (ua > 0) { withAlpha(c, ua, () => { poly(c, [[gx - 12, gy], [gx + 12, gy], [gx, gy - 22]], '#7D7A70'); line(c, [[gx, gy - 22], [ax, ay + 14]], rgba(PAL.coolHi, 0.55), 2.5, {dash: [8, 10]}); });
      note(stage, '관제소', gx - 40, gy - 40, {alpha: ua, align: 'right', size: 24}); }
    const qs = t < tl.at('s23') ? [0, 0, 0, 0] : acqQ(R.mAcq, t);
    region(stage, cam, qs, 0.55 * fadeIn(t, tl.at('s23') - 0.3, 0.3));
    fixDot(stage, cam, t, R.mFix);
    gauge(stage, [['휴대전화가 받는 신호', '위성 넷', PAL.coolHi], ['휴대전화가 위성에 보낸 신호', '0번', PAL.warmHi]], fadeIn(t, ctx.scene.start + 0.3, 0.4));
  },

  close(stage, t, p, ctx) {
    const R = runs(ctx.tl), c = stage.ctx, last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
    const cam = M.camMix(M.CAM.full, CLOSE_CAM, easeInOut((t - ctx.scene.start) / 1.0));
    world(stage, cam, t, {pulses: true});
    region(stage, cam, acqQ(R.cAcq, t), 0.55 * fadeIn(t, ctx.scene.start, 0.3), 560);
    fixDot(stage, cam, t, R.cFix);
    const ea = fadeIn(t, ctx.scene.start + 0.5, 0.6);
    if (ea > 0) {
      unlitRect(stage, 0, 250, W, 270, 1);
      withAlpha(c, ea, () => {
        const g = c.createLinearGradient(0, 250, 0, 520); g.addColorStop(0, 'rgba(9,9,11,0)'); g.addColorStop(0.15, 'rgba(9,9,11,0.8)'); g.addColorStop(0.85, 'rgba(9,9,11,0.8)'); g.addColorStop(1, 'rgba(9,9,11,0)');
        c.fillStyle = g; c.fillRect(0, 250, W, 270);
        ['내 위치는 위성이 알려 주는 것이 아니라,', '휴대전화가 신호가 오는 데 걸린 시간으로 계산'].forEach((s, i) => stage.text(s, 540, 316 + i * 62, {role: 'display', weight: 700, size: 44, color: i === 1 ? PAL.warmHi : PAL.ink, align: 'center', maxWidth: 1000, ...so}));
        stage.text('다음 원리도 이어서 — 과학쑛츠', 540, 458, {size: 32, weight: 500, color: PAL.muted, align: 'center', alpha: fadeIn(t, last.start, 0.5)});
      });
    }
  },
};

// ---------- origin: 위에서 본 항로(설명 그림)
function originPanel(stage, t, R, a) {
  const c = stage.ctx, x0 = 130, y0 = 520, w = 820, h = 520;
  unlitRect(stage, x0, y0, w, h, a);
  withAlpha(c, a, () => {
    rect(c, x0, y0, w, h, 18, 'rgba(18,18,21,0.92)', rgba(PAL.border, 1), 2);
    const A = [x0 + 90, y0 + h - 90], B = [x0 + w - 90, y0 + 130];
    line(c, [A, B], rgba(PAL.muted, 0.9), 3, {dash: [14, 12]});
    const u = clamp((t - R.plane0) / (R.plane1 - R.plane0)), drift = th => [lerp(A[0], B[0], th) - 120 * th * th, lerp(A[1], B[1], th) - 160 * th * th];
    const pts = []; for (let i = 0; i <= 40; i++) pts.push(drift(0.82 * u * i / 40));
    if (u > 0) line(c, pts, PAL.ink, 4);
    const pp = drift(0.82 * u), pa = 1 - 0.75 * fadeIn(t, R.plane1, 0.4);
    withAlpha(c, pa, () => { c.save(); c.translate(pp[0], pp[1]); const d = drift(0.82 * u + 0.01); c.rotate(Math.atan2(d[1] - pp[1], d[0] - pp[0])); poly(c, [[16, 0], [-12, -10], [-6, 0], [-12, 10]], PAL.ink); poly(c, [[2, 0], [-6, -18], [-10, -18], [-4, 0], [-10, 18], [-6, 18]], PAL.ink); c.restore(); });
  });
  note(stage, '계획한 항로', x0 + w - 150, y0 + 200, {alpha: a, color: PAL.muted});
  note(stage, '실제로 날아간 길', x0 + 230, y0 + 150, {alpha: a * fadeIn(t, R.plane0 + 1.0, 0.4), color: PAL.ink});
  note(stage, '위에서 본 그림 · 설명 그림', x0 + w / 2, y0 + h - 34, {alpha: a, size: 24});
}

// ---------- clock: 휴대전화 둘레 확대(1 km = INSET.s px)
/** 모든 거리가 off(px)만큼 길 때, 선들(위성 1~3, w4 만큼 위성 4)에 가장 가까운 점 — 최소 제곱. 화면 좌표 */
function fixFrom(off, w4 = 0) {
  let a = 0, b = 0, d = 0, e = 0, f = 0;
  for (let k = 0; k < 4; k++) { const w = k === 3 ? w4 : 1; if (w <= 0) continue; const [ux, uy] = M.losUnit(k), nx = ux, ny = -uy;   // 화면에서의 시선 방향
    a += w * nx * nx; b += w * nx * ny; d += w * ny * ny; e += w * nx * off; f += w * ny * off; }
  const det = a * d - b * b; return [M.INSET.cx + (d * e - b * f) / det, M.INSET.cy + (a * f - b * e) / det];
}
function clockInset(stage, t, R, zq, ctx) {
  const c = stage.ctx, I = M.INSET, [px, py] = M.toS(M.CAM.full, ...M.P);
  unlitRect(stage, I.x0, I.y0, I.w, I.h, zq);
  withAlpha(c, zq, () => {
    line(c, [[px, py - 30], [I.x0 + 40, I.y0 + I.h]], rgba(PAL.muted, 0.6), 2); line(c, [[px, py - 30], [I.x0 + I.w - 40, I.y0 + I.h]], rgba(PAL.muted, 0.6), 2);
    rect(c, I.x0, I.y0, I.w, I.h, 16, 'rgba(18,18,21,0.95)', rgba(PAL.border, 1), 2);
    c.save(); c.beginPath(); c.roundRect(I.x0, I.y0, I.w, I.h, 16); c.clip();
    const bias = smooth((t - R.bias0) / (R.bias1 - R.bias0)), solved = smooth((t - R.solve0) / (R.solve1 - R.solve0)), off = (bias - solved) * M.US_TO_M / 1000 * I.s;
    const four = fadeIn(t, R.fourth, 0.4);
    for (let k = 0; k < 4; k++) {
      const a = k === 3 ? four : 1; if (a <= 0) continue;
      const [ux, uy] = M.losUnit(k), cx = I.cx + ux * off, cy = I.cy - uy * off, nx = -uy, ny = -ux;   // 화면 y 는 아래로
      withAlpha(c, a, () => { line(c, [[cx - nx * 700, cy - ny * 700], [cx + nx * 700, cy + ny * 700]], PAL.warmHi, 4); });
      const lx = cx + nx * 330, ly = cy + ny * 330; note(stage, ['위성 1', '위성 2', '위성 3', '위성 4'][k], lx, ly - 24, {alpha: zq * a, size: 24, color: PAL.ink});
    }
    line(c, [[I.x0, I.cy + 2], [I.x0 + I.w, I.cy + 2]], rgba(PAL.earthHi, 1), 4);
    note(stage, '땅', I.x0 + 60, I.cy + 30, {alpha: zq, size: 24});
    phone(c, I.cx, I.cy, 1.4);
    const fx = fixFrom(off, four), fa = fadeIn(t, R.bias0 + 0.3, 0.4);
    if (fa > 0) { withAlpha(c, fa, () => { line(c, [[I.cx, I.cy - 30], [fx[0], fx[1]]], rgba(PAL.warmHi, 0.6), 2, {dash: [6, 8]}); });
      lit(stage, cc => withAlpha(cc, fa, () => { circle(cc, fx[0], fx[1], 10, PAL.warm); circle(cc, fx[0], fx[1], 5, CORE(PAL.warm)); }));
      note(stage, '계산한 자리', fx[0] + 24, fx[1] + 4, {alpha: fa * zq, align: 'left', size: 26, color: PAL.warmHi, weight: 700}); }
    c.restore();
    // 1 km 자
    const L = I.s, x = I.x0 + 40, y = I.y0 + I.h - 40;
    line(c, [[x, y], [x + L * 0.5, y]], PAL.ink, 3, {cap: 'butt'}); line(c, [[x, y - 8], [x, y + 8]], PAL.ink, 3); line(c, [[x + L * 0.5, y - 8], [x + L * 0.5, y + 8]], PAL.ink, 3);
  });
  note(stage, '500 m', I.x0 + 40 + I.s * 0.25, I.y0 + I.h - 66, {alpha: zq, size: 24, color: PAL.ink});
  const bias = smooth((t - R.bias0) / (R.bias1 - R.bias0)), solved = smooth((t - R.solve0) / (R.solve1 - R.solve0));
  const offM = (bias - solved) * M.US_TO_M, fxp = fixFrom(offM / 1000 * M.INSET.s, fadeIn(t, R.fourth, 0.4)), errM = Math.hypot(fxp[0] - M.INSET.cx, fxp[1] - M.INSET.cy) / M.INSET.s * 1000;
  const items = [['휴대전화 시계 오차', `${fmt(bias, 2)} µs`, PAL.coolHi], ['거리마다', `+${fmt(offM, 0)} m`, PAL.warmHi], ['계산한 자리 어긋남', `${fmt(errM, 0)} m`, PAL.warmHi]];
  if (t >= R.solve0 - 0.3) items[0] = ['구한 시계 오차', `${fmt(solved, 2)} µs`, PAL.warmHi];
  gauge(stage, items, zq);
}

// ---------- city: 거리 단면(1 m = CITY.s px)
const CX = m => M.CITY.x0 + m * M.CITY.s, CY = m => M.CITY.gy - m * M.CITY.s;
function cityScene(stage, t, R, ctx) {
  const c = stage.ctx, tl = ctx.tl, sIn = fadeIn(t, ctx.scene.start, 0.5);
  const rise = easeInOut((t - R.rise0) / (R.rise1 - R.rise0)), cut = fadeIn(t, R.cut, 0.5);
  // 걸음: walk0 ~ walk1 사이에 걸음마다 0.7 m 씩(2걸음/초 — 실제 빠르기)
  const steps = Math.max(0, Math.min(Math.floor((Math.min(t, R.walk1) - R.walk0) * 2) + 1, Math.floor((R.walk1 - R.walk0) * 2) + 1)) * (t >= R.walk0 ? 1 : 0);
  const stepPh = t >= R.walk0 && t < R.walk1 ? ((t - R.walk0) * 2) % 1 : 0;
  const xm = (steps - 1 + smooth(stepPh * 2)) * 0.7 * (steps > 0 ? 1 : 0);
  withAlpha(c, sIn, () => {
    rect(c, 0, M.CITY.gy, W, 160, 0, PAL.ground); line(c, [[0, M.CITY.gy], [W, M.CITY.gy]], rgba(PAL.bldHi, 1), 3);
    // 건물(무광 덩어리)
    for (const b of [M.BLD.left, M.BLD.right]) { const h = b.h * rise; if (h <= 0) continue; rect(c, CX(b.x0), CY(h), (b.x1 - b.x0) * M.CITY.s, h * M.CITY.s, 0, PAL.bld); rect(c, CX(b === M.BLD.left ? b.x1 : b.x0) - (b === M.BLD.left ? 10 : 0), CY(h), 10, h * M.CITY.s, 0, PAL.bldHi);
      for (let fy = 4; fy < h - 2; fy += 4) for (let fx = b.x0 + 3; fx < b.x1 - 3; fx += 6) rect(c, CX(fx), CY(fy + 2.4), 2.4 * M.CITY.s, 1.6 * M.CITY.s, 1, rgba('#26252A', 0.9)); }
  });
  // 위성 신호(평면파, 빛): 닿는 길만. 가려지면 벽에서 멈춘다
  const sigA = sIn * (1 - cut);
  if (sigA > 0) lit(stage, cc => withAlpha(cc, sigA, () => {
    for (let k = 0; k < 4; k++) {
      const a = M.elev(k), ux = Math.cos(a), uy = Math.sin(a), L = 140;   // 휴대전화에서 위성 쪽으로
      const end = [CX(xm + ux * L), CY(1.2 + uy * L)]; let stop = null;
      if (rise > 0.6) for (const b of [M.BLD.left, M.BLD.right]) { const xw = ux < 0 ? b.x1 : b.x0; if ((ux < 0 && xw < xm) || (ux > 0 && xw > xm)) { const s = (xw - xm) / ux, h = 1.2 + uy * s; if (s > 0 && h < b.h * rise) stop = s; } }
      const from = stop ? [CX(xm + ux * stop), CY(1.2 + uy * stop)] : [CX(xm), CY(1.2)];
      line(cc, [end, from], rgba(PAL.cool, stop ? 0.55 : 0.8), stop ? 3 : 4, {dash: stop ? [10, 10] : null}); if (!stop) line(cc, [end, from], CORE(PAL.cool), 1.4);
    }
    // 반사(위성 4): 왼쪽 벽에 튕겨 오는 길
    const ba = fadeIn(t, R.bounce, 0.4);
    if (ba > 0) { const a = M.elev(3), ux = Math.cos(a), uy = Math.sin(a), dW = xm - M.BLD.left.x1, hw = 1.2 + dW * Math.tan(a), P1 = [CX(M.BLD.left.x1), CY(hw)], top = [CX(M.BLD.left.x1 + ux * 110), CY(hw + uy * 110)];
      withAlpha(cc, ba, () => { line(cc, [top, P1, [CX(xm), CY(1.2)]], rgba(PAL.cool, 0.9), 4); line(cc, [top, P1, [CX(xm), CY(1.2)]], CORE(PAL.cool), 1.4); }); }
  }));
  // 와이파이 공유기·기지국(위치가 알려진 무광 표지 + 신호 고리(빛))
  const wa = fadeIn(t, R.wifi, 0.4), ta = fadeIn(t, R.tower, 0.4);
  const AP = [[M.BLD.left.x1, 6, wa, R.wifi], [M.BLD.right.x0, 9, wa, R.wifi + 0.25], [M.BLD.right.x0 + 30, M.BLD.right.h + 9, ta, R.tower]];
  for (const [x, y, a, t0] of AP) {
    if (a <= 0) continue; const X = CX(x), Y = CY(y), tower = y > 40;
    withAlpha(c, a, () => { if (tower) { line(c, [[X, CY(M.BLD.right.h * rise)], [X, Y]], '#8A867E', 5); rect(c, X - 8, Y - 18, 16, 18, 2, '#8A867E'); } else rect(c, X - (x < 0 ? 0 : 22), Y - 8, 22, 16, 3, '#8A867E'); });
    const per = 1.1, u = (((t - t0) % per) + per) % per / per;
    if (t > t0 && cut < 1) lit(stage, cc => withAlpha(cc, a * (1 - u) * (1 - cut * 0.7), () => ring(cc, X, Y, 20 + 160 * u, rgba(PAL.cool, 0.8), 2.5)));
  }
  note(stage, '위치를 아는 공유기', CX(M.BLD.left.x1) - 20, CY(6) - 40, {alpha: wa * fadeOut(t, R.cut, 0.4), align: 'right', size: 24, color: PAL.ink});
  note(stage, '기지국', CX(M.BLD.right.x0 + 30), CY(M.BLD.right.h + 9) - 44, {alpha: ta * fadeOut(t, R.cut, 0.4), size: 24, color: PAL.ink});
  // 오차 원(땅 위의 타원, 무광 난색) — 반지름(m)은 모형 값
  const grow = smooth((t - R.bounce) / (R.grow1 - R.bounce)), shrink = smooth((t - R.wifi) / (R.wifiDone - R.wifi));
  let err = lerp(lerp(M.ERR.open, M.ERR.city, grow), M.ERR.wifi, shrink);
  if (steps > 0) err += (steps - 1 + stepPh) * M.ERR.step;
  const er = err * M.CITY.s, ex = CX(xm), ey = M.CITY.gy + 4;
  withAlpha(c, sIn, () => { c.beginPath(); c.ellipse(ex, ey, er, er * 0.22, 0, 0, TAU); c.fillStyle = rgba(PAL.region, 0.55); c.fill(); c.strokeStyle = rgba(PAL.warmHi, 0.9); c.lineWidth = 3; c.stroke(); });
  // 걸음 자국과 휴대전화(크게 그림)
  for (let i = 0; i < steps; i++) withAlpha(c, 0.7, () => rect(c, CX(i * 0.7) - 6, M.CITY.gy + 14, 12, 6, 3, PAL.warmHi));
  phone(c, ex, CY(1.2) + 20, 1.6);
  if (t < R.app0 + 0.5) lit(stage, cc => withAlpha(cc, sIn, () => { circle(cc, ex, CY(1.2) - 40, 7, PAL.warm); circle(cc, ex, CY(1.2) - 40, 3.5, CORE(PAL.warm)); }));
  // 지도 앱(직접 그린 도식): 좌표 + 오차 범위를 받아 점과 원으로
  const aa = fadeIn(t, R.app0, 0.5);
  if (aa > 0) {
    const bx = 150, by = 480, bw = 330, bh = 250;
    unlitRect(stage, bx, by, bw, bh, aa);
    withAlpha(c, aa, () => { rect(c, bx, by, bw, bh, 22, 'rgba(20,20,24,0.96)', rgba(PAL.border, 1), 2); const u = fadeIn(t, R.app0 + 1.2, 0.4);
      arrow(c, [ex - 30, CY(1.2) - 60], [bx + bw - 10, by + bh + 10], rgba(PAL.warmHi, 0.8), 3);
      withAlpha(c, u, () => { c.beginPath(); c.ellipse(bx + bw / 2, by + bh / 2 + 20, err * 3, err * 3, 0, 0, TAU); c.fillStyle = rgba(PAL.region, 0.5); c.fill(); c.strokeStyle = PAL.warmHi; c.lineWidth = 2.5; c.stroke(); }); });
    lit(stage, cc => withAlpha(cc, aa * fadeIn(t, R.app0 + 1.2, 0.4), () => { circle(cc, bx + bw / 2, by + bh / 2 + 20, 9, PAL.warm); circle(cc, bx + bw / 2, by + bh / 2 + 20, 4.5, CORE(PAL.warm)); }));
    note(stage, '지도 앱', bx + bw / 2, by + 36, {alpha: aa, size: 26, color: PAL.ink, weight: 700});
    note(stage, '좌표 + 오차 범위', bx + bw + 120, by + bh - 10, {alpha: aa, size: 24, color: PAL.warmHi});
  }
  // 자와 계기
  withAlpha(c, sIn, () => { const x = 70, y = 1210; line(c, [[x, y], [x + 10 * M.CITY.s, y]], PAL.ink, 3, {cap: 'butt'}); line(c, [[x, y - 8], [x, y + 8]], PAL.ink, 3); line(c, [[x + 10 * M.CITY.s, y - 8], [x + 10 * M.CITY.s, y + 8]], PAL.ink, 3); });
  note(stage, '10 m', 70 + 5 * M.CITY.s, 1184, {alpha: sIn, size: 24, color: PAL.ink});
  const items = [['오차 원 반지름', `${fmt(err, err < 10 ? 1 : 0)} m`, PAL.warmHi]];
  if (t >= R.bounce && t < R.wifi) items.push(['반사로 늘어난 길', `+${fmt(M.bounceExtra(), 0)} m`, PAL.coolHi]);
  if (t >= R.walk0 - 0.2 && t < R.app0) items.push(['걸음', `${steps}걸음 · 동쪽`, PAL.warmHi]);
  if (t < R.app0) gauge(stage, items, sIn);
  foot(stage, t < R.rise0 ? '탁 트인 하늘 · 스마트폰 약 4.9 m (gps.gov)' : t < R.app0 ? '오차 원의 크기는 설명용 모형 값 · 휴대전화는 크게 그림' : '직접 그린 도식 · 실제 앱 화면이 아님', sIn * (t < R.app0 ? 1 : 0.9), 440);
}

// ---------- indoor: 건물 단면 · 미리 만든 3차원 지도 · 카메라 화면(네이버 발표의 원리를 직접 그린 도식)
function indoorScene(stage, t, R, ctx) {
  const c = stage.ctx, sIn = fadeIn(t, ctx.scene.start, 0.5), x0 = 110, x1 = 970, yR = 520, yF = 1140;
  // 실내: 뒷벽(원근) + 바닥 + 지붕 판
  withAlpha(c, sIn, () => {
    poly(c, [[x0, yR + 30], [x1, yR + 30], [x1 - 150, yR + 130], [x0 + 150, yR + 130]], '#2F2E33');
    rect(c, x0 + 150, yR + 130, x1 - x0 - 300, yF - yR - 260, 0, '#38363C');
    poly(c, [[x0 + 150, yF - 130], [x1 - 150, yF - 130], [x1, yF], [x0, yF]], '#2C2B30');
    poly(c, [[x0, yR + 30], [x0 + 150, yR + 130], [x0 + 150, yF - 130], [x0, yF]], '#333238');
    poly(c, [[x1, yR + 30], [x1 - 150, yR + 130], [x1 - 150, yF - 130], [x1, yF]], '#333238');
    rect(c, x0 - 20, yR, x1 - x0 + 40, 34, 0, PAL.bldHi);
  });
  // 위성 신호는 지붕에서 멈춘다(빛)
  lit(stage, cc => withAlpha(cc, sIn * 0.9, () => { for (let k = 0; k < 4; k++) { const a = M.elev(k), ux = Math.cos(a), uy = Math.sin(a), bx = 540 + (k - 1.5) * 150; line(cc, [[bx + ux * 260, yR - uy * 260], [bx, yR]], rgba(PAL.cool, 0.7), 3); } }));
  // 3차원 지도: 로봇이 지나가며 뒷벽의 특징점을 모음
  const wx = (u, v) => [lerp(x0 + 160, x1 - 160, (u + 1) / 2), lerp(yF - 150, yR + 150, (v + 1) / 2)];
  const rq = clamp((t - R.map3) / (R.cam - R.map3)), robX = lerp(x0 + 180, x1 - 180, easeInOut(rq));
  if (t > R.map3 - 0.3) {
    withAlpha(c, fadeIn(t, R.map3 - 0.3, 0.3) * fadeOut(t, R.cam + 0.5, 0.5), () => { rect(c, robX - 34, yF - 120, 68, 54, 8, '#8A867E'); rect(c, robX - 10, yF - 146, 20, 26, 4, '#6E6A64'); circle(c, robX - 20, yF - 62, 10, '#4A4844'); circle(c, robX + 20, yF - 62, 10, '#4A4844'); });
    note(stage, '매핑 로봇', robX, yF - 175, {alpha: fadeIn(t, R.map3 - 0.3, 0.3) * fadeOut(t, R.cam + 0.5, 0.5), size: 24, color: PAL.ink});
  }
  M.FEATS.forEach(([u, v], i) => { const [fx, fy] = wx(u, v), on = t > R.map3 && fx < robX + 40 ? 1 : 0; if (on) withAlpha(c, sIn, () => { circle(c, fx, fy, 8, PAL.ink); ring(c, fx, fy, 13, rgba(PAL.ink, 0.5), 2); }); });
  if (t > R.map3) note(stage, '미리 만든 3차원 지도', 540, yR + 90, {alpha: fadeIn(t, R.map3, 0.4), size: 26, color: PAL.ink, weight: 700});
  // 휴대전화와 카메라 화면
  const phx = 360, phy = yF - 40, ca = fadeIn(t, R.cam, 0.4);
  phone(c, phx, phy, 2.0, sIn, ca > 0.5 ? '#232328' : PAL.screen);
  if (ca > 0) {
    const sx = 640, sy = 650, sw = 300, sh = 380;
    unlitRect(stage, sx - 10, sy - 50, sw + 20, sh + 60, ca);
    withAlpha(c, ca, () => { rect(c, sx, sy, sw, sh, 18, '#232328', rgba(PAL.phone, 1), 4);
      poly(c, [[sx + 30, sy + 50], [sx + sw - 30, sy + 70], [sx + sw - 30, sy + sh - 60], [sx + 30, sy + sh - 40]], '#38363C'); });
    note(stage, '카메라 화면', sx + sw / 2, sy - 26, {alpha: ca, size: 24, color: PAL.ink});
    const cp = (u, v) => [sx + sw / 2 + u * 110 + v * 12, sy + sh / 2 - v * 120 + u * 8];
    M.FEATS.forEach(([u, v], i) => { const [qx, qy] = cp(u, v); withAlpha(c, ca, () => circle(c, qx, qy, 6, PAL.coolHi)); });
    const nm = Math.max(0, Math.min(M.FEATS.length, Math.floor((t - R.match0) / ((R.match1 - R.match0) / M.FEATS.length)) + 1));
    for (let i = 0; i < nm; i++) { const [u, v] = M.FEATS[i], a = cp(u, v), b = wx(u, v); withAlpha(c, 0.75, () => line(c, [a, b], rgba(PAL.warmHi, 0.8), 2)); }
    // 선 자리와 방향(난색)
    const pa = fadeIn(t, R.pose, 0.4);
    if (pa > 0) { withAlpha(c, pa, () => { poly(c, [[phx, phy - 110], [phx - 70, phy - 300], [phx + 70, phy - 300]], rgba(PAL.region, 0.6)); arrow(c, [phx, phy - 110], [phx, phy - 300], PAL.warmHi, 4); });
      lit(stage, cc => withAlpha(cc, pa, () => { circle(cc, phx, phy - 100, 10, PAL.warm); circle(cc, phx, phy - 100, 5, CORE(PAL.warm)); })); }
    gauge(stage, [['맞춘 점', `${nm}개`, PAL.warmHi], ['찾은 것', pa > 0.5 ? '선 자리 · 방향' : '—', PAL.warmHi]], ca);
  } else gauge(stage, [['잡은 위성', '0개', PAL.coolHi]], sIn);
}

export function overlays(stage, t, ctx) {
  const id = ctx.scene.id, MO = MORPH(ctx.tl), last = ctx.tl.sentences[ctx.tl.sentences.length - 1];
  if (id === 'hook' && t < MO[1]) { captionBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); posterTitle(stage, easeInOut((t - MO[0]) / (MO[1] - MO[0]))); hookKicker(stage, t, ctx); return; }
  captionBand(stage.ctx); topBand(stage.ctx); unlitRect(stage, 0, 1236, W, 684, 1); unlitRect(stage, 0, 0, W, 112, 1);
  if (id === 'close' && t > last.start - 0.6) { progressBar(stage, t, ctx.tl.duration); return; }
  const L = titleList(id, ctx), a = (id === 'hook' ? 1 : smooth(ctx.scene.p / 0.04)) * fadeOut(t, ctx.scene.end - 0.3, 0.28);
  if (id === 'hook') { headList(stage, t, L, 1); withAlpha(stage.ctx, fadeIn(t, MO[1], 0.4), () => progressBar(stage, t, ctx.tl.duration)); return; }
  headList(stage, t, L, a);
  progressBar(stage, t, ctx.tl.duration);
}
function hookKicker(stage, t, ctx) {
  const L = titleList('hook', ctx);
  let k = 0; while (k + 1 < L.length && t >= L[k + 1][0]) k++;
  const s = L[k][1];
  if (s) { unlitRect(stage, 0, 40, W, 60, 1); stage.text(s, 540, 66, {role: 'display', weight: 500, size: 28, color: PAL.warmHi, align: 'center', ...so}); }
}
