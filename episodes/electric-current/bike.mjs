// 88 전류 — 자전거 구동계(작업자 B, PLAN.md 4절 loop s16). 앞 톱니 + 크랭크·페달, 뒷바퀴(테·살 8개, 뒤 톱니), 두 톱니를 감는 체인.
// 무광 금속 두 톤(PAL.metal·metalLo·metalHi). 사람·안장·프레임은 그리지 않는다(구동계만). 윤곽선만으로 그리지 않는다.
// 같은 시계: 모든 회전은 체인이 간 거리 chainS(px) 하나에서 나온다 — 앞 톱니 각 = chainS / R1, 뒤 톱니·바퀴 각 = chainS / R2.
// 그래서 페달·체인·뒷바퀴는 언제나 같은 프레임에 함께 돈다. 체인은 시계 방향(위쪽 줄이 앞 톱니 → 뒤 톱니, 회로의 전자와 같은 쪽)으로 돈다.
// 자리: PLAN 은 앞 톱니 (320, 890)·바퀴 반지름 135 였으나 바퀴 오른쪽 끝(755)이 전구 유리(왼쪽 끝 752)에 닿아 조금 왼쪽·작게 옮겼다(BIKE).
import {PAL, rgba, mix, clamp, line, circle, withAlpha, tracerRing} from './kit.mjs';

const TAU = Math.PI * 2;
export const BIKE = {c1: [305, 880], R1: 76, c2: [605, 880], R2: 32, wheel: 128, crank: 86, pitch: 12.7};

/** 두 톱니를 감는 체인 길(시계 방향). → {L, at(s) → {x, y, tx, ty}} */
function beltPath(b = BIKE) {
  const [x1, y1] = b.c1, [x2, y2] = b.c2, d = x2 - x1, sb = (b.R1 - b.R2) / d, beta = Math.asin(sb), cb = Math.cos(beta);
  const nT = [sb, -cb], nB = [sb, cb];
  const P1t = [x1 + b.R1 * nT[0], y1 + b.R1 * nT[1]], P2t = [x2 + b.R2 * nT[0], y2 + b.R2 * nT[1]];
  const P2b = [x2 + b.R2 * nB[0], y2 + b.R2 * nB[1]], P1b = [x1 + b.R1 * nB[0], y1 + b.R1 * nB[1]];
  const aT = Math.atan2(nT[1], nT[0]), aB = Math.atan2(nB[1], nB[0]);
  const segs = [
    {k: 'l', a: P1t, b: P2t},
    {k: 'c', c: b.c2, r: b.R2, a0: aT, sw: aB - aT},
    {k: 'l', a: P2b, b: P1b},
    {k: 'c', c: b.c1, r: b.R1, a0: aB, sw: TAU - (aB - aT)},
  ];
  let L = 0; for (const g of segs) { g.s = L; g.len = g.k === 'l' ? Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) : g.r * g.sw; L += g.len; }
  const at = s => {
    const u = ((s % L) + L) % L; let g = segs[3]; for (const x of segs) if (u < x.s + x.len) { g = x; break; }
    const q = (u - g.s) / g.len;
    if (g.k === 'l') { const l = g.len; return {x: g.a[0] + (g.b[0] - g.a[0]) * q, y: g.a[1] + (g.b[1] - g.a[1]) * q, tx: (g.b[0] - g.a[0]) / l, ty: (g.b[1] - g.a[1]) / l}; }
    const a = g.a0 + g.sw * q; return {x: g.c[0] + g.r * Math.cos(a), y: g.c[1] + g.r * Math.sin(a), tx: -Math.sin(a), ty: Math.cos(a)};
  };
  return {L, at};
}
export const BELT = beltPath();
const N_LINK = Math.round(BELT.L / BIKE.pitch), PITCH = BELT.L / N_LINK;
export const LINK_PITCH = PITCH;

/** 톱니바퀴(무광): 몸통 + 톱니 n 개 + 구멍. ang = 돈 각(rad, 시계 방향 +) */
function sprocket(c, cx, cy, R, n, ang, o = {}) {
  const tooth = 6.5, inner = R - 4;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a0 = ang + (i / n) * TAU, h = TAU / n;
    const pts = [[a0 - h * 0.5, inner], [a0 - h * 0.2, R + tooth], [a0 + h * 0.2, R + tooth], [a0 + h * 0.5, inner]];
    pts.forEach(([a, r], k) => { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i === 0 && k === 0) c.moveTo(x, y); else c.lineTo(x, y); });
  }
  c.closePath(); c.fillStyle = PAL.metalLo; c.fill();
  circle(c, cx - 1.5, cy - 2, R - 6, PAL.metal);
  if (o.spokes) for (let k = 0; k < o.spokes; k++) {      // 앞 톱니의 큰 구멍(돌아가는 것이 보이게)
    const a = ang + k / o.spokes * TAU + 0.4;
    c.beginPath(); c.arc(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, R * 0.2, 0, TAU); c.fillStyle = 'rgba(16,16,19,0.9)'; c.fill();
  }
  circle(c, cx, cy, Math.max(6, R * 0.16), PAL.metalLo); circle(c, cx - 1, cy - 1, Math.max(3, R * 0.09), PAL.metalHi);
}

/**
 * 구동계 그리기. o: {chainS(px, 체인이 간 거리), alpha, mark(체인 마디 표식 알파), markLink(표식이 붙은 마디 번호)}
 * 돌려주는 값: {markXY: 표식 마디의 자리, pedal: 페달 자리, chainLow: 아래 체인 줄의 가운데, wheelTop: 바퀴 위 끝}
 */
export function drawBike(stage, o = {}) {
  const a = o.alpha ?? 1, c = stage.ctx, b = BIKE, S = o.chainS || 0;
  const a1 = S / b.R1, a2 = S / b.R2;
  const [x1, y1] = b.c1, [x2, y2] = b.c2;
  const crankA = a1 - Math.PI / 2 + 0.6, pedal = [x1 + Math.cos(crankA) * b.crank, y1 + Math.sin(crankA) * b.crank];
  const back = [x1 - Math.cos(crankA) * b.crank, y1 - Math.sin(crankA) * b.crank];
  const markLink = o.markLink ?? 3, mk = BELT.at(markLink * PITCH + S);
  if (a > 0.01) withAlpha(c, a, () => {
    // 뒤쪽 크랭크(어둡게)
    line(c, [[x1, y1], back], mix(PAL.metalLo, '#000000', 0.3), 14);
    c.fillStyle = mix(PAL.metalLo, '#000000', 0.35); c.fillRect(back[0] - 20, back[1] - 6, 40, 12);
    // 뒷바퀴: 타이어 + 테 + 살
    c.beginPath(); c.arc(x2, y2, b.wheel, 0, TAU); c.strokeStyle = '#2A2A2E'; c.lineWidth = 16; c.stroke();
    c.beginPath(); c.arc(x2, y2, b.wheel - 3, Math.PI * 1.05, Math.PI * 1.55); c.strokeStyle = '#3C3C42'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.arc(x2, y2, b.wheel - 12, 0, TAU); c.strokeStyle = PAL.metalLo; c.lineWidth = 7; c.stroke();
    c.beginPath(); c.arc(x2, y2, b.wheel - 13, Math.PI * 1.0, Math.PI * 1.6); c.strokeStyle = PAL.metal; c.lineWidth = 3; c.stroke();
    for (let k = 0; k < 8; k++) {
      const th = a2 + k / 8 * TAU;
      line(c, [[x2 + Math.cos(th) * 12, y2 + Math.sin(th) * 12], [x2 + Math.cos(th) * (b.wheel - 15), y2 + Math.sin(th) * (b.wheel - 15)]], k % 2 ? PAL.metalLo : PAL.metal, 3);
    }
    // 톱니
    const n1 = Math.round(TAU * b.R1 / PITCH), n2 = Math.round(TAU * b.R2 / PITCH);
    sprocket(c, x2, y2, b.R2, n2, a2);
    sprocket(c, x1, y1, b.R1, n1, a1, {spokes: 5});
    // 체인: 안팎 판(두 줄) + 마디의 핀
    const pts = []; for (let i = 0; i <= 240; i++) { const p = BELT.at(i / 240 * BELT.L); pts.push([p.x, p.y]); }
    line(c, pts, '#1C1C20', 9);
    line(c, pts, PAL.metalLo, 6);
    for (let i = 0; i < N_LINK; i++) {
      const p = BELT.at(i * PITCH + S);
      circle(c, p.x, p.y, 3.4, i % 2 ? PAL.metalHi : PAL.metal);
    }
    // 앞쪽 크랭크와 페달
    line(c, [[x1, y1], pedal], PAL.metalLo, 15);
    line(c, [[x1 - 2, y1 - 2], [pedal[0] - 2, pedal[1] - 2]], PAL.metal, 7);
    circle(c, x1, y1, 12, PAL.metalLo); circle(c, x1 - 2, y1 - 2, 7, PAL.metalHi);
    c.fillStyle = PAL.metalLo; c.fillRect(pedal[0] - 24, pedal[1] - 8, 48, 16);
    c.fillStyle = PAL.metal; c.fillRect(pedal[0] - 24, pedal[1] - 8, 48, 7);
    // 체인 마디 하나의 표식(추적 고리와 같은 모양, 작게)
    if ((o.mark ?? 0) > 0.01) tracerRing(c, mk.x, mk.y, 10, o.mark);
  });
  return {markXY: [mk.x, mk.y], pedal, lowMid: [(x1 + x2) / 2, y1 + (b.R1 + b.R2) / 2], wheelTop: [x2, y2 - b.wheel]};
}
