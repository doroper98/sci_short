// 95 쌍둥이자리 유성우 — 무대 1: 땅에서 본 하늘(PLAN.md 2-2절). 작업자 A.
// 눈: 서울에서 복사점(적경 112°, 적위 +33°)을 따라가는 눈 — 화면 (540, 860) = 복사점, 위 = 천정 쪽, 지평선은 가로 직선(cam.horizonY).
// 별·별똥별은 M.camXY 로 찍는다(그노몬 투영 — 복사점을 지나는 큰 원이 곧은 선이 된다). 첫 2초 시안 tools/proto_hook.mjs 를 옮겨 다듬었다.
// 빛나는 것(별, 별똥별의 자취·머리)은 부르는 쪽이 lit(stage, k => …) 안에서 k 로 부른다. 하늘빛·산등성이·별자리 선·3D 길의 땅·높이 선은 무광.
// radiant 장면의 3D 길(나란한 길 → 원근, 4절 radiant): flight(q) 가 바늘구멍 눈을, flightDraw 가 그림을 맡는다.
// 모든 함수는 인자만의 함수다(누적 상태·Math.random 없음 — 목록은 모듈에서 한 번 만든다).
import fs from 'node:fs';
import * as M from './model.mjs';
import {PAL, CORE, starDot, meteorTrail, unlitRect, rgba, clamp, lerp, smooth, line, circle, withAlpha, lit} from './kit.mjs';
import {ensureGain} from '../../pipeline/render/index.mjs';

export const W = 1080, H = 1920;
export const STARS = JSON.parse(fs.readFileSync(new URL('./stars.json', import.meta.url), 'utf8')).stars.map(s => ({...s, u: M.unitOf(s.ra, s.dec)}));
/** KST 시각(12월 14일 기준, 24 를 넘으면 다음 날) → 율리우스일. */
export const kstJ = h => M.jd(2026, 12, 14, h - 9);
/** 하늘 시간의 원점: 12월 14일 20:30 KST(hook 의 시작). 별똥별 목록의 나타나는 때 T 는 이 원점에서 흐른 시간(h). */
export const SKY0 = kstJ(20.5);
export const hoursOf = J => (J - SKY0) * 24;
/** 복사점을 따라가는 눈(모든 하늘 장면이 같은 자·같은 자리). */
export const skyCam = J => M.horizonCam(J, M.RADIANT, {scale: 1000, cx: 540, cy: 860});

// ---------------------------------------------------------------------------------------------------
// 1. 지평선 가까운 하늘의 옅은 밝기(무광): cam.horizonY − 560 에서 0 → cam.horizonY 에서 #4C4A52. 땅이 화면 밖이어도 아래쪽이 조금 밝다.
// ---------------------------------------------------------------------------------------------------
export function skyGlow(stage, cam, a = 1) {
  const c = stage.ctx, y1 = cam.horizonY, y0 = y1 - 560;
  if (y0 > H || a <= 0.01) return;
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba('#4C4A52', 0)); g.addColorStop(1, rgba('#4C4A52', a));
  c.fillStyle = g; c.fillRect(0, y0, W, Math.min(H, y1 + 4) - y0);
}

// ---------------------------------------------------------------------------------------------------
// 2. 별(빛나는 것 — lit 안에서 k 로). 고도 8° 아래는 흐리게, 지평선 아래는 그리지 않는다. lm = 보이는 한계 등급.
// ---------------------------------------------------------------------------------------------------
export function skyStars(k, cam, {lm = 6.5, a = 1} = {}) {
  if (a <= 0.01) return;
  for (const s of STARS) {
    if (s.mag > lm) continue;
    const p = M.camXY(s.u, cam);
    if (!p.front || p.alt <= 0 || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
    starDot(k, p.x, p.y, s.mag, a * Math.min(1, p.alt / 8), lm);
  }
}

// ---------------------------------------------------------------------------------------------------
// 3. 별똥별(빛나는 것). 한 시간치 겹침: 하늘 시간 블록 b(h) 마다 M.meteors(150, b + 10), 나타나는 때 T = b + m.u(h).
//    그 시각에 보이는 수 M.seenRate(J_T, lm)/150 보다 keep(결정적 난수)이 작은 것만 보인다(복사점이 낮을수록·하늘이 밝을수록 적다).
// ---------------------------------------------------------------------------------------------------
const BLOCKS = [];
for (let b = -4; b < 9; b++) BLOCKS.push(...M.meteors(150, b + 10).map(m => ({...m, T: b + m.u, keep: M.rnd(m.i + b * 977, 9)})));
export const ALL_TRAILS = BLOCKS;
/** 별똥별 m 이 하늘 시간 T 에 보이는가(lm 등급까지 보이는 하늘). */
export const keptAt = (m, lm = 6.5) => m.keep <= M.seenRate(SKY0 + m.T / 24, lm) / 150;
/** 밝기 0.35..1 — lm 보다 얼마나 밝은가. */
export const brightOf = (m, lm = 6.5) => clamp((lm - m.mag) / 4 + 0.35, 0.35, 1);
/** 지금(J) 하늘에 떠 있는 겹친 자취의 목록: [{m, age(h), grow(0..1), fade}] — window 시간 안에 나타난 것. rate = 화면 1초에 흐르는 하늘 시간(h). */
export function visibleTrails(J, {lm = 6.5, window = 1, rate = 1} = {}) {
  const hrs = hoursOf(J), out = [];
  for (const m of ALL_TRAILS) {
    const age = hrs - m.T;
    if (age < 0 || age > window) continue;
    if (!keptAt(m, lm)) continue;
    const grow = rate > 0 ? Math.min(1, age / (rate * 3 / 30)) : 1;          // 나타난 뒤 3프레임에 걸쳐 그어진다
    out.push({m, age, grow, fade: Math.min(1, (window - age) / (0.25 * window))});   // 창의 마지막 25% 동안 사라진다
  }
  return out;
}
/** 별똥별 하나의 화면 자리: 시작(복사점 쪽) a, 머리 b(진행 grow). 하나라도 눈 뒤면 null. */
export function trailXY(m, cam, grow = 1) {
  const a = M.camXY(M.meteorDir(m, 0), cam), b = M.camXY(M.meteorDir(m, grow), cam);
  return a.front && b.front ? {a, b} : null;
}
/** 지평선 아래를 잘라 내는 clip(부르는 쪽이 restore). */
export function horizonClip(k, cam) { k.save(); k.beginPath(); k.rect(0, 0, W, Math.max(0, cam.horizonY - 4)); k.clip(); }
/** 겹친 자취를 그린다(lit 안에서 k 로). */
export function skyTrails(k, cam, J, {lm = 6.5, a = 1, window = 1, rate = 1} = {}) {
  if (a <= 0.01) return;
  horizonClip(k, cam);
  for (const v of visibleTrails(J, {lm, window, rate})) {
    const p = trailXY(v.m, cam, v.grow); if (!p) continue;
    const br = brightOf(v.m, lm);
    meteorTrail(k, p.a.x, p.a.y, p.b.x, p.b.y, 7 * (0.55 + 0.45 * br), a * br * v.fade);
  }
  k.restore();
}

// ---------------------------------------------------------------------------------------------------
// 4. 산등성이 그림자 두 겹(무광). 방위각의 함수라 하늘과 함께 옆으로 흐른다. 그 아래 빛 지도는 끈다.
// ---------------------------------------------------------------------------------------------------
const ridgeDeg = az => 1.5 + 1.0 * Math.sin(az * 0.21 + 1) + 0.55 * Math.sin(az * 0.57 + 2) + 0.3 * Math.sin(az * 1.31 + 0.4);
const ridge2Deg = az => 0.5 + 0.7 * Math.sin(az * 0.33 + 4) + 0.35 * Math.sin(az * 0.9 + 1);
function ridgePath(c, cam, fn) {
  const F = cam.F, pts = [];
  for (let d = -80; d <= 80; d += 1.5) {
    const az = (cam.az + d) * M.D2R, a = fn(cam.az + d) * M.D2R;
    const u = [0, 1, 2].map(k => Math.cos(a) * (Math.cos(az) * F.N[k] + Math.sin(az) * F.E[k]) + Math.sin(a) * F.Z[k]);
    const p = M.camXY(u, cam); if (p.front) pts.push([p.x, p.y]);
  }
  if (pts.length < 2) return false;
  c.beginPath(); c.moveTo(pts[0][0], 2400); pts.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(pts[pts.length - 1][0], 2400); c.closePath();
  return true;
}
/** 빛 지도에서 산등성이(앞 겹) 아래를 끈다 — 자취·별이 땅 뒤로 넘어가도 빛 지도에 남지 않게. */
function unlitRidge(stage, cam) {
  const g = ensureGain(stage); if (!g.dirty) return;
  const gc = g.ctx, m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  gc.globalAlpha = 1; gc.globalCompositeOperation = 'source-over';
  if (ridgePath(gc, cam, ridgeDeg)) { gc.fillStyle = '#000'; gc.fill(); }
  gc.restore();
}
/** 원 하나의 빛 지도를 끈다(돋보기 판 — 뒤의 별·자취가 빛 지도에 남지 않게). */
export function unlitCircle(stage, x, y, r, a = 1) {
  const g = ensureGain(stage); if (!g.dirty || a <= 0.01) return;
  const gc = g.ctx, m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  gc.globalAlpha = clamp(a); gc.globalCompositeOperation = 'source-over';
  gc.beginPath(); gc.arc(x, y, r, 0, 6.2832); gc.fillStyle = '#000'; gc.fill();
  gc.restore();
}
export function ridge(stage, cam, a = 1) {
  if (cam.horizonY - 80 > H || a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    if (ridgePath(c, cam, ridgeDeg)) { c.fillStyle = '#151518'; c.fill(); }
    if (ridgePath(c, cam, ridge2Deg)) { c.fillStyle = '#0B0B0D'; c.fill(); }
  });
  unlitRidge(stage, cam);
  if (cam.horizonY < H) unlitRect(stage, 0, cam.horizonY, W, H - cam.horizonY + 10, 1);
}

// ---------------------------------------------------------------------------------------------------
// 5. 쌍둥이자리 선(무광 PAL.line, 굵기 2, 알파 0.7). q 0..1 로 그어진다(마디 순서대로).
// ---------------------------------------------------------------------------------------------------
const GEM = Object.fromEntries(STARS.filter(s => s.con === 'Gem' && s.bayer).map(s => [s.bayer, s]));
export const GEM_LINKS = [['Alp', 'Tau'], ['Tau', 'Eps'], ['Eps', 'Mu'], ['Mu', 'Eta'], ['Eps', 'Nu'], ['Tau', 'The'],
  ['Bet', 'Ups'], ['Ups', 'Del'], ['Del', 'Zet'], ['Zet', 'Gam'], ['Del', 'Lam'], ['Lam', 'Xi'], ['Ups', 'Kap'],
  ['Tau', 'Iot'], ['Iot', 'Ups']];
export const CASTOR = GEM.Alp, POLLUX = GEM.Bet;
export const starXY = (s, cam) => M.camXY(s.u, cam);
export function gemini(stage, cam, q, a = 1) {
  if (q <= 0 || a <= 0.01) return;
  const c = stage.ctx, n = GEM_LINKS.length, f = clamp(q) * n;
  withAlpha(c, 0.7 * a, () => GEM_LINKS.forEach(([p, r], i) => {
    const s = clamp(f - i); if (s <= 0 || !GEM[p] || !GEM[r]) return;
    const A = starXY(GEM[p], cam), B = starXY(GEM[r], cam); if (!A.front || !B.front) return;
    line(c, [[A.x, A.y], [lerp(A.x, B.x, s), lerp(A.y, B.y, s)]], PAL.line, 2);
  }));
}

// ---------------------------------------------------------------------------------------------------
// 6. radiant 장면의 3D 길(PLAN 4절 radiant). 세계 좌표(km): 보는 사람 O = (0,0,0), x = 복사점 쪽 수평, z = 위, y = 왼쪽.
//    길 40개는 모두 나란하다(방향 −r̂, r̂ = 복사점 방향, 고도 48°). 눈만 바뀐다: 옆에서(q = 0) → 땅 위의 눈(q = 1).
// ---------------------------------------------------------------------------------------------------
const HR = 48 * M.D2R;
export const RHAT = [Math.cos(HR), 0, Math.sin(HR)];
export const PATH_KM = 20 / Math.sin(HR);   // 100 km → 80 km 까지의 길(26.9 km)
export const PATHS = Array.from({length: 40}, (_, k) => {
  const rr = 170 * Math.sqrt(M.rnd(k, 41)), th = 2 * Math.PI * M.rnd(k, 42);
  const S = [70 + rr * Math.cos(th), rr * Math.sin(th), 100];
  return {k, S, E: S.map((v, i) => v - PATH_KM * RHAT[i]), br: 0.55 + 0.45 * M.rnd(k, 43)};
});
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const L0 = [0, 1, 0], L1 = RHAT, C0 = [30, -3000, 60], C1 = [0, 0, 0];
/** 바늘구멍 눈(q 0..1, 부르는 쪽이 easeInOut 한 값). proj(P) → {x, y, w}(w = 보는 방향 깊이, km). */
export function flight(q) {
  q = clamp(q);
  const C = C0.map((v, i) => lerp(v, C1[i], q)), L = nrm(L0.map((v, i) => lerp(v, L1[i], q)));
  const z = [0, 0, 1], Up = nrm(z.map((v, i) => v - dot(z, L) * L[i])), R = crs(L, Up);
  const f = Math.exp(lerp(Math.log(6400), Math.log(1000), q)), cx = 540, cy = 860;
  const proj = P => { const d = sub(P, C), w = dot(d, L); return {x: cx + f * dot(d, R) / w, y: cy - f * dot(d, Up) / w, w}; };
  return {q, C, L, Up, R, f, cx, cy, proj};
}
/** 선분 A → B 를 눈 앞쪽(w ≥ wMin km)만 남겨 투영. 둘 다 뒤면 null. 돌려주는 값 [a, b](화면). */
export function projSeg(cam, A, B, wMin = 2) {
  const wa = dot(sub(A, cam.C), cam.L), wb = dot(sub(B, cam.C), cam.L);
  if (wa < wMin && wb < wMin) return null;
  let P = A, Q = B;
  if (wa < wMin) P = A.map((v, i) => lerp(v, B[i], (wMin - wa) / (wb - wa)));
  if (wb < wMin) Q = A.map((v, i) => lerp(v, B[i], (wMin - wa) / (wb - wa)));
  return [cam.proj(P), cam.proj(Q)];
}
const pointOn = (p, s) => p.S.map((v, i) => lerp(v, p.E[i], s));
/**
 * radiant 의 3D 그림. o:
 *   side      옆에서 본 것들(땅·보는 사람·높이 선)의 알파 0..1(무광)
 *   trailA    겹친 자취의 알파(lit, 기본 0.55)
 *   heads     [{k, s}] 달리는 머리 — 길 k 위의 진행 s 0..1(실제 빠르기)
 *   back      시작점 → 가운데 점선이 그어진 정도 0..1(무광) + 가운데 고리
 * 돌려주는 값: {ground: 땅 위 보는 사람의 화면 자리, sample: 이름표용 길 하나의 가운데 자리}
 */
export function flightDraw(stage, cam, o = {}) {
  const c = stage.ctx, side = o.side ?? 0, trailA = o.trailA ?? 0.55, back = o.back ?? 0;
  const out = {};
  // 옆에서 본 것들(무광): 땅(z = 0, x −260~300 의 띠), 보는 사람, 높이 선 80·100 km
  if (side > 0.01) withAlpha(c, side, () => {
    const g0 = projSeg(cam, [-260, 0, 0], [300, 0, 0]), g1 = projSeg(cam, [-260, 0, -14], [300, 0, -14]);
    if (g0 && g1) {
      c.beginPath(); c.moveTo(g0[0].x, g0[0].y); c.lineTo(g0[1].x, g0[1].y); c.lineTo(g1[1].x, g1[1].y); c.lineTo(g1[0].x, g1[0].y); c.closePath();
      c.fillStyle = '#18181B'; c.fill();
      line(c, [[g0[0].x, g0[0].y], [g0[1].x, g0[1].y]], rgba(PAL.cool, 0.8), 3);
    }
    const o0 = cam.proj([0, 0, 0]);
    if (o0.w > 1) {
      out.ground = o0;
      c.beginPath(); c.moveTo(o0.x - 9, o0.y); c.lineTo(o0.x + 9, o0.y); c.lineTo(o0.x, o0.y - 22); c.closePath(); c.fillStyle = PAL.ink; c.fill();
      circle(c, o0.x, o0.y - 27, 6, PAL.ink);
    }
    for (const z of [80, 100]) {
      const s = projSeg(cam, [-260, 0, z], [300, 0, z]);
      if (s) line(c, [[s[0].x, s[0].y], [s[1].x, s[1].y]], rgba(PAL.line, 0.45), 2, {dash: [8, 10]});
    }
  });
  // 겹친 자취(lit) + 달리는 머리(lit)
  const segs = PATHS.map(p => projSeg(cam, p.S, p.E));
  const mid = segs[7] || segs.find(Boolean);
  if (mid) out.sample = {x: (mid[0].x + mid[1].x) / 2, y: (mid[0].y + mid[1].y) / 2};
  const lw = lerp(4, 6, cam.q);
  lit(stage, c2 => {
    PATHS.forEach((p, i) => { const s = segs[i]; if (s) meteorTrail(c2, s[0].x, s[0].y, s[1].x, s[1].y, lw, trailA * p.br); });
    for (const h of o.heads || []) {
      const p = PATHS[h.k % PATHS.length], s1 = clamp(h.s), s0 = clamp(h.s - 0.35);
      const sg = projSeg(cam, pointOn(p, s0), pointOn(p, s1)); if (!sg) continue;
      meteorTrail(c2, sg[0].x, sg[0].y, sg[1].x, sg[1].y, lw + 2, 1);
      c2.save(); c2.beginPath(); c2.arc(sg[1].x, sg[1].y, lw * 0.6, 0, 6.2832); c2.fillStyle = CORE(PAL.warm); c2.fill(); c2.restore();
    }
  });
  // 되짚은 선(무광 점선): 각 자취의 시작점에서 가운데로 + 가운데 고리
  if (back > 0.01) withAlpha(c, 0.5 * smooth(back / 0.2), () => {
    segs.forEach(s => {
      if (!s) return;
      const x1 = lerp(s[0].x, cam.cx, back), y1 = lerp(s[0].y, cam.cy, back);
      line(c, [[s[0].x, s[0].y], [x1, y1]], PAL.line, 2, {dash: [6, 8]});
    });
  });
  return out;
}
