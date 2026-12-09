// 95 쌍둥이자리 유성우 — 공기의 단면 무대(작업자 C, PLAN.md 2-4절). entry(s14~s15)가 쓴다. sparse(s23)는 자가 달라 땅·자만 여기서 빌린다.
//
// 생김새(같은 무대는 어느 장면에서나 같다):
//  - 높이 자: x 150 의 세로선. yOf(h) = 450 + (125 − h)·13.42 (125 km = y 450, 68 km = y 1215). 눈금 120·100·80 km(28 px).
//  - 공기: 아래로 갈수록 짙은 무광 한색 층(알파 ∝ √(밀도 비)) + 무광 공기 점(밀도 ∝ 같은 값, 결정적 — M.rnd).
//  - 알갱이의 길: 고도 48°(복사점 고도와 같다). (860, 450)[125 km] → (316, 1054)[80 km]. xOf(h) = 860 − 0.90·(yOf(h) − 450).
//    화면 자는 가로·세로 모두 13.42 px/km(0.90 = 1/tan 48°) — 길 위 1 km 도 13.42 px 이다.
//  - 빛나는 것(lit): 자취와 머리, 알갱이 앞면의 달궈진 덮개, 증발한 기체. 알갱이·공기·자·계기·글자는 무광.
// 시간: 알갱이는 길을 따라 35 km/s → 고도는 35·sin48° = 26.01 km/s 로 내려온다(125 → 80 km 1.73 초, 실제 빠르기).
import * as M from './model.mjs';
import {PAL, CORE, rgba, clamp, lerp, line, circle, withAlpha, lit, uText, matteBall} from './kit.mjs';
import {ensureGain} from '../../pipeline/render/index.mjs';

const TAU = Math.PI * 2;
export const AIR = {hTop: 125, hBot: 68, y0: 450, k: 13.42, rulerX: 150, alt: 48};
export const SIN_ALT = Math.sin(AIR.alt * Math.PI / 180), COS_ALT = Math.cos(AIR.alt * Math.PI / 180);
/** 고도가 내려오는 빠르기(km/s, 실제) = 35·sin 48°. */
export const V_DOWN = M.ENTRY.speed * SIN_ALT;
export const yOf = h => AIR.y0 + (AIR.hTop - h) * AIR.k;
export const hOfY = y => AIR.hTop - (y - AIR.y0) / AIR.k;
export const xOf = h => 860 - 0.90 * (yOf(h) - AIR.y0);
/** 길의 방향(화면, 단위 벡터 — 아래 왼쪽으로). */
export const DIR = (() => { const dx = -0.90, dy = 1, L = Math.hypot(dx, dy); return [dx / L, dy / L]; })();
/** 길 위 높이 h 의 화면 점. */
export const ptOf = h => [xOf(h), yOf(h)];

/** 빛 지도의 원 하나를 끈다(무광 물체가 빛나는 것 위에 올라올 때 — kit.unlitRect 의 원 꼴). */
export function unlitDisc(stage, x, y, r, a = 1) {
  const g = ensureGain(stage), gc = g.ctx;
  if (a <= 0 || !g.dirty || r <= 0) return;
  const m = stage.ctx.getTransform();
  gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  gc.globalAlpha = clamp(a); gc.fillStyle = '#000'; gc.beginPath(); gc.arc(x, y, r, 0, TAU); gc.fill(); gc.restore();
}

// ---------------------------------------------------------------------------------------------------
// 공기 층과 공기 점
// ---------------------------------------------------------------------------------------------------
const rho = h => Math.sqrt(M.airDensity(h) / M.airDensity(AIR.hBot));   // 0..1(68 km = 1)
const AIR_DOTS = (() => {
  const out = [];
  for (let i = 0; i < 2600; i++) {
    const h = AIR.hBot - 6 + (AIR.hTop - AIR.hBot + 6) * M.rnd(i, 41);
    if (M.rnd(i, 42) < rho(h)) out.push({x: 6 + 1068 * M.rnd(i, 43), h, r: 1.1 + 0.9 * M.rnd(i, 44), a: 0.25 + 0.3 * M.rnd(i, 45)});
  }
  return out;
})();
/** 공기 층(무광). a = 무대의 나타남. 자막 띠 쪽으로는 투명해진다. */
export function drawAir(stage, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, y1 = 1420, g = c.createLinearGradient(0, AIR.y0 - 20, 0, y1);
  for (let k = 0; k <= 12; k++) {
    const y = lerp(AIR.y0 - 20, y1, k / 12), h = hOfY(Math.min(y, yOf(AIR.hBot)));
    const fade = y > 1240 ? 1 - (y - 1240) / (y1 - 1240) : 1;
    g.addColorStop(k / 12, rgba(PAL.air, clamp(0.62 * rho(h) * fade)));
  }
  withAlpha(c, a, () => {
    c.fillStyle = g; c.fillRect(0, AIR.y0 - 20, 1080, y1 - AIR.y0 + 20);
    for (const d of AIR_DOTS) { const y = yOf(d.h); if (y > 1250) continue; circle(c, d.x, y, d.r, rgba(PAL.coolHi, d.a)); }
  });
}

/** 높이 자(무광): x 150 의 세로선, 5 km 마다 작은 눈금, 120·100·80 km 글자. */
export function drawRuler(stage, a = 1) {
  if (a <= 0.01) return;
  const c = stage.ctx, x = AIR.rulerX;
  withAlpha(c, a, () => {
    line(c, [[x, yOf(AIR.hTop)], [x, yOf(AIR.hBot)]], rgba(PAL.line, 0.8), 2);
    for (let h = 70; h <= 125; h += 5) {
      const big = h % 20 === 0, y = yOf(h);
      line(c, [[x - (big ? 14 : 7), y], [x, y]], rgba(PAL.line, big ? 0.9 : 0.6), 2);
      if (big) uText(stage, `${h} km`, x - 22, y + 10, {size: 28, weight: 700, color: PAL.ink, align: 'right'});
    }
  });
}

/** 알갱이의 길(무광 가는 점선, 125 → 80 km). */
export function drawPath(stage, a = 1) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => line(stage.ctx, [ptOf(AIR.hTop), ptOf(M.ENTRY.hEnd)], rgba(PAL.line, 0.28), 2, {dash: [6, 10]}));
}

// ---------------------------------------------------------------------------------------------------
// 자취(빛나는 것): 길 위 높이 hHead 까지 온 머리 뒤로, 각 점이 머리가 지나간 뒤 life(실제 초) 동안 남는다.
// 점의 세기 = M.glowAt(그 높이) × (1 − 지난 시간/life). life 는 실제 초 — 느린 화면에서는 화면 시간이 그만큼 길어진다(같은 시계).
// posOf(h) → [x, y]. 104 km(빛나기 시작) 아래만. lit 안에서 c 로 부른다.
// ---------------------------------------------------------------------------------------------------
export function trail(c, posOf, hHead, {life = 0.5, w = 7, a = 1, step = 0.4} = {}) {
  if (a <= 0.01) return;
  const hStart = M.ENTRY.hGlow + 4, segs = [];
  for (let h = Math.max(hHead, M.ENTRY.hEnd); h < hStart; h += step) {
    const age = (h - hHead) / V_DOWN;                 // 머리가 이 높이를 지난 뒤의 실제 초
    const k = M.glowAt(h + step / 2) * (1 - age / life);
    if (k <= 0.01) { if (age > life) break; continue; }
    segs.push([h, Math.min(h + step, hStart), k]);
  }
  if (!segs.length) return;
  c.save(); c.lineCap = 'round';
  for (const [h0, h1, k] of segs) {
    const p0 = posOf(h0), p1 = posOf(h1);
    c.globalAlpha = clamp(a * k); c.strokeStyle = PAL.warm; c.lineWidth = w * (0.45 + 0.55 * k);
    c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
  }
  for (const [h0, h1, k] of segs) {
    if (k < 0.25) continue;
    const p0 = posOf(h0), p1 = posOf(h1);
    c.globalAlpha = clamp(a * (k - 0.2) / 0.8); c.strokeStyle = CORE(PAL.warm); c.lineWidth = Math.max(1.2, w * 0.38);
    c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
  }
  c.restore();
}
/** 머리(빛나는 것): 알갱이 앞쪽(길 방향)의 밝은 점. g = 세기 0..1. lit 안에서. */
export function headGlow(c, x, y, g, r = 7, dir = DIR) {
  if (g <= 0.01) return;
  c.save();
  c.globalAlpha = clamp(g); c.fillStyle = PAL.warm; c.beginPath(); c.arc(x + dir[0] * r * 0.35, y + dir[1] * r * 0.35, r * (0.7 + 0.5 * g), 0, TAU); c.fill();
  c.fillStyle = CORE(PAL.warm); c.beginPath(); c.arc(x + dir[0] * r * 0.45, y + dir[1] * r * 0.45, r * 0.45 * (0.6 + 0.5 * g), 0, TAU); c.fill();
  c.restore();
}
/** 무광 알갱이 한 점(빛은 앞쪽 = 길 방향에서). 빛 지도는 끈다(뒤의 자취가 알갱이를 뚫고 빛나지 않게). */
export function grainDot(stage, x, y, r, a = 1, dir = DIR) {
  if (a <= 0.01 || r <= 0.3) return;
  matteBall(stage.ctx, x, y, r, PAL.dust, PAL.dustLo, a, dir[0], dir[1]);
  unlitDisc(stage, x, y, r * 0.9, a);
}

// ---------------------------------------------------------------------------------------------------
// 돋보기: 반지름 R 의 원(테두리 PAL.line 3 px, 안은 조금 어두운 판) + 대상까지의 지시선과 작은 고리.
// parts = {matte(c, box), glow(c, box), after(c, box)} — matte·after 는 무광, glow 는 빛나는 것(원으로 잘라 lit 안에서 —
// lit 의 빛 지도는 주 화면의 clip 을 따르지 않으므로 콜백 안에서 다시 자른다). 순서: 판 → matte → glow → after → 테두리.
// ---------------------------------------------------------------------------------------------------
export function magnifier(stage, {cx, cy, R = 140, from = null, a = 1, ringR = 20}, parts = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, box = {cx, cy, R, stage};
  const clip = cc => { cc.beginPath(); cc.arc(cx, cy, R, 0, TAU); cc.clip(); };
  withAlpha(c, a, () => {
    if (from) {
      const dx = cx - from[0], dy = cy - from[1], d = Math.hypot(dx, dy);
      if (d > R + ringR + 6) {
        const ux = dx / d, uy = dy / d;
        line(c, [[from[0] + ux * ringR, from[1] + uy * ringR], [cx - ux * R, cy - uy * R]], rgba(PAL.line, 0.75), 2.5);
      }
      c.beginPath(); c.arc(from[0], from[1], ringR, 0, TAU); c.strokeStyle = rgba(PAL.line, 0.9); c.lineWidth = 2.5; c.stroke();
    }
    unlitDisc(stage, cx, cy, R + 3);
    c.save(); clip(c);
    c.fillStyle = 'rgba(14,14,17,0.92)'; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    parts.matte?.(c, box);
    c.restore();
    if (parts.glow) lit(stage, cc => { cc.save(); clip(cc); parts.glow(cc, box); cc.restore(); });
    if (parts.after) { c.save(); clip(c); parts.after(c, box); c.restore(); }
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.strokeStyle = PAL.line; c.lineWidth = 3; c.stroke();
  });
  return box;
}

/**
 * 돋보기 안의 알갱이(알갱이의 자리에서 본 모습): 공기 점이 길 방향 앞쪽에서 마주 와 부딪치고, 앞면이 달궈져 빛나고,
 * 증발한 기체가 뒤로 흐른다. h = 지금 높이, tau = 화면 시각(공기 점의 흐름), slow = 화면 1초에 실제 몇 초인가(느린 화면이면 1/6 쯤).
 * 반환: {matte(c, box), glow(c, box), after(c, box)} — magnifier 에 넘긴다. 알갱이는 glow 뒤에 그려야 하므로 after 로 둔다.
 */
export function grainCloseUp(h, tau, {slow = 1 / 5.65, rMax = 36, rMin = 10} = {}) {
  const left = M.grainLeft(h), g = M.glowAt(h), r = rMin + (rMax - rMin) * left, alive = h > M.ENTRY.hEnd;
  const d = DIR, n = [-d[1], d[0]];                                         // 길 방향(앞) · 옆
  const nAir = Math.round(70 * clamp(rho(h) / rho(M.ENTRY.hEnd)));           // 공기가 짙을수록 많이 부딪친다
  const vAir = 520;                                                          // 돋보기 안의 공기 점 흐름(px/화면초) — 과장
  return {
    matte(c, box) {
      const {cx, cy, R} = box, gx = cx + d[0] * 18, gy = cy + d[1] * 18;    // 알갱이는 조금 앞쪽에
      for (let i = 0; i < 70; i++) {
        if (i >= nAir) break;
        const u = (M.rnd(i, 51) * 2 - 1) * R, s0 = M.rnd(i, 52) * 2 * R;
        const s = R - ((s0 + vAir * tau) % (2 * R));                          // 앞(+R) → 뒤(−R)
        const px = gx + d[0] * (s + 0) + n[0] * u, py = gy + d[1] * s + n[1] * u;
        if (alive && Math.abs(u) < r && s < Math.sqrt(Math.max(0, r * r - u * u)) + 2) continue;   // 알갱이에 닿은 공기 점은 거기서 멈춘다(빛 속으로)
        circle(c, px, py, 2.4, rgba(PAL.coolHi, 0.75));
      }
    },
    glow(c, box) {
      if (!alive && g <= 0.01) return;
      const {cx, cy, R} = box, gx = cx + d[0] * 18, gy = cy + d[1] * 18, th = Math.atan2(d[1], d[0]);
      // 뒤로 흐르는 증발 기체(난색 점, 밝은 심) — 떨어져 나온 뒤 퍼지며 흐려진다
      const nV = Math.round(46 * g);
      for (let j = 0; j < nV; j++) {
        const life = R * 1.25, s = (M.rnd(j, 61) * life + 260 * tau) % life;   // 알갱이 뒷면에서 떨어진 뒤 간 거리
        const q = s / life, spread = (M.rnd(j, 62) * 2 - 1) * (r * 0.8 + 70 * q);
        const px = gx - d[0] * (r * 0.6 + s) + n[0] * spread, py = gy - d[1] * (r * 0.6 + s) + n[1] * spread;
        const al = g * (1 - q) * (0.5 + 0.5 * M.rnd(j, 63));
        c.globalAlpha = clamp(al); c.fillStyle = PAL.warm; c.beginPath(); c.arc(px, py, 4.2 - 1.6 * q, 0, TAU); c.fill();
        c.fillStyle = CORE(PAL.warm); c.beginPath(); c.arc(px, py, 1.8, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
      // 둘레의 빛나는 공기: 알갱이 앞·옆을 감싸는 얇은 띠(난색, 앞쪽이 짙다)
      if (alive && g > 0.01) {
        c.save(); c.globalAlpha = clamp(0.55 * g); c.strokeStyle = PAL.warm; c.lineWidth = 10 + 8 * g;
        c.beginPath(); c.arc(gx, gy, r + 9, th - 1.35, th + 1.35); c.stroke(); c.restore();
        // 앞면의 달궈진 덮개(밝은 심)
        c.save(); c.globalAlpha = clamp(0.35 + 0.65 * g); c.strokeStyle = CORE(PAL.warm); c.lineWidth = 5 + 4 * g;
        c.beginPath(); c.arc(gx, gy, r + 1.5, th - 1.0, th + 1.0); c.stroke(); c.restore();
      }
    },
    after(c, box) {   // 알갱이(무광) — 덮개 안쪽을 가린다
      if (!alive) return;
      const {cx, cy} = box, gx = cx + d[0] * 18, gy = cy + d[1] * 18;
      matteBall(c, gx, gy, r, PAL.dust, PAL.dustLo, 1, d[0], d[1]);
      unlitDisc(box.stage, gx, gy, r - 2);
    },
    r, g, left, alive,
  };
}

// ---------------------------------------------------------------------------------------------------
// sparse(s23) 의 땅: y 1200 의 무광 한색 가로띠(지구 반지름 6371 km 를 같은 자로 — 아주 조금 굽음).
// ---------------------------------------------------------------------------------------------------
export function groundY(x, px = 2.7, y0 = 1200) { const R = 6371 * px; return y0 + (x - 540) * (x - 540) / (2 * R); }
export function drawGround(stage, a = 1, px = 2.7, y0 = 1200) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    c.beginPath(); c.moveTo(-10, groundY(-10, px, y0));
    for (let x = 0; x <= 1090; x += 30) c.lineTo(x, groundY(x, px, y0));
    c.lineTo(1090, 1420); c.lineTo(-10, 1420); c.closePath();
    const g = c.createLinearGradient(0, y0 - 4, 0, 1420);
    g.addColorStop(0, rgba(PAL.coolLo, 0.85)); g.addColorStop(0.12, rgba(PAL.air, 0.8)); g.addColorStop(0.5, rgba(PAL.air, 0.45)); g.addColorStop(1, rgba(PAL.air, 0));
    c.fillStyle = g; c.fill();
    c.beginPath(); c.moveTo(-10, groundY(-10, px, y0));
    for (let x = 0; x <= 1090; x += 30) c.lineTo(x, groundY(x, px, y0));
    c.strokeStyle = rgba(PAL.cool, 0.9); c.lineWidth = 3; c.stroke();
  });
}
