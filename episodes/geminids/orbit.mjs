// 95 쌍둥이자리 유성우 — 궤도 무대(작업자 B, PLAN.md 2-3절). 이름·인자 고정: CAM, orbitScene(stage, cam, J, opts).
// 작업자 C 가 parent 장면(s21~s22)에서 이 두 가지를 쓴다 — 이름과 인자를 바꾸지 않는다(더하는 것은 된다).
//
// 생김새(모든 장면에서 같다):
//  - 태양: kit.sunDisc r 16 — 빛나는 것(lit).
//  - 지구의 길: 한색 선 굵기 3. 지구: kit.earthBall(무광, 햇빛 쪽이 밝다). 다른 행성의 길: 무채색 가는 선(PAL.orbit, 굵기 2).
//  - 파에톤의 길: PAL.line 가는 선. 파에톤: kit.rockBody(무광 돌덩이). 먼지: kit.dustDot(무광 밝은 회색 점).
//  - 지구 위의 불빛(sparks): 먼지가 공기에 닿아 내는 빛 = 별똥별과 같은 것 — 빛나는 것(lit). 지구의 '앞쪽'은 복사점 쪽 면이다
//    (먼지가 지구에 대해 오는 쪽, 상대 속도의 반대 방향 — CAM.top 에서 오른쪽 아래 면). 방향은 아래에서 모형 값으로 계산한다.
// 단순화(README 로 옮길 것): 먼지 띠의 굵기·밀도는 그림용(model.dust — 실제 띠의 모습이 아님). 지구와 불빛의 크기는 과장.
import * as M from './model.mjs';
import {PAL, sunDisc, earthBall, rockBody, dustDot, rgba, clamp, lit, line, withAlpha} from './kit.mjs';

export const CAM = {
  top: M.orbitCam({az: 82, el: 58, scale: 250, cx: 620, cy: 700}),    // 위에서 비스듬히. 태양 (620,700), 스치는 자리 (622,906), 파에톤의 먼 끝 (306,1044)
  // 눕혀서 옆에서. PLAN 의 az 172 · el 24 에서는 22° 기울기 호(황경 355° 쪽, 면에 수직인 평면)가 눈의 방향과 거의 나란해 세로 선 하나로 접혀 보였다
  // (화면에서 잰 호의 각 3.6°). az 130 · el 22 에서는 호가 화면에서 약 22°로 보이고 면을 지나는 두 곳도 떨어져 보인다(2026-12-09 작업자 B 가 바꿈).
  // 태양 (780,880), 먼 끝 (135,776), 면을 지나는 두 곳 (811,868)·(603,947).
  tilt: M.orbitCam({az: 130, el: 22, scale: 280, cx: 780, cy: 880}),
  close: M.orbitCam({az: 82, el: 58, scale: 235, cx: 600, cy: 820}),  // 맺음(위 540 px 은 결론 글 자리)
};

// ---- 한 번만 만드는 것(모듈을 읽을 때)
export const DUST = M.dust(1400);
const NPHA = 480;
/** 파에톤의 길: 진근점 이각 순서로, 먼 끝(ν = 180°)에서 시작해 한 바퀴(drawPha 가 이 순서로 긋는다). */
export const PHA_PATH = Array.from({length: NPHA + 1}, (_, k) => M.posAtNu(M.PHAETHON, 180 + 360 * k / NPHA));
const PLANET = {earth: M.planetOrbit('earth', 180), mercury: M.planetOrbit('mercury', 120), mars: M.planetOrbit('mars', 180)};
const PLANE_R = 1.75;
const PLANE = Array.from({length: 121}, (_, k) => { const a = k / 120 * Math.PI * 2; return [PLANE_R * Math.cos(a), PLANE_R * Math.sin(a), 0]; });
// 지구에 대한 먼지의 상대 속도(극대 때, 스치는 자리) — 불빛은 그 반대쪽(복사점 쪽) 면에 켜진다.
const V_REL = (() => {
  const J = M.PEAK_JD, d = 0.01, e1 = M.earthPos(J + d), e0 = M.earthPos(J - d), vE = e1.map((v, i) => (v - e0[i]) / (2 * d));
  const p1 = M.posAtNu(M.PHAETHON, M.CROSS_NU + 0.01), p0 = M.posAtNu(M.PHAETHON, M.CROSS_NU - 0.01), dir = p1.map((v, i) => v - p0[i]), L = Math.hypot(...dir);
  const vmag = Math.sqrt(2 / M.distOf(M.CROSS) - 1 / M.PHAETHON.a) * 0.01720209895;   // 활력 방정식(AU/일)
  return dir.map((v, i) => v / L * vmag - vE[i]);
})();
export const RADIANT_DIR = V_REL.map(v => -v / Math.hypot(...V_REL));   // 지구에서 본 복사점 쪽(황도 좌표 단위 벡터)

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const optA = (o, d = 1) => (o == null ? d : typeof o === 'object' ? (o.a ?? 1) : +o);
const optR = (o, d) => (o && typeof o === 'object' && o.r != null ? o.r : d);

/**
 * 궤도 무대를 깊이 순서대로 한 번에 그린다. J = 날짜(율리우스일) — 지구·파에톤·먼지가 모두 이 날짜의 자리에 있다(같은 시계).
 * opts(모두 선택, 0..1 은 알파): PLAN.md 2-3절 그대로 —
 *   sun = 1, earthOrbit = 1, earth = 1 (또는 {a, r}), mercury = 0, mars = 0, phaOrbit = 0, phaethon = 0 (또는 {a, r}),
 *   dust = 1, dustFn = null ((el, i) => 평균 근점 이각°), plane = 0, drawPha = 1, sparks = 0
 * 더한 것(B):
 *   phaW = 2           파에톤의 길 굵기("같았습니다"의 한 번 밝아짐)
 *   dustR = 1          먼지 점 반지름 배율("띠처럼"의 한 번 커짐)
 *   sparkScale = 1     불빛 줄의 길이 배율(맺음에서 조금 크게)
 *   zoom = null        {ox, oy, k, x, y}: 화면 점 (ox, oy) 를 (x, y) 로 옮기며 k 배 확대(돋보기 안 — 선 굵기·점 크기는 그대로)
 *   clipOut = null     {x, y, r}: 이 원 안에는 그리지 않는다(확대 무대로 넘어갈 때)
 *   earthAt = null     지구의 자리를 이 날짜에서 잡는다(없으면 J)
 * 돌려주는 값: {sun, earth, phaethon, cross} — 화면 좌표 {x, y}
 */
export function orbitScene(stage, cam, J, opts = {}) {
  const c = stage.ctx;
  const o = {sun: 1, earthOrbit: 1, earth: 1, mercury: 0, mars: 0, phaOrbit: 0, phaethon: 0, dust: 1, dustFn: null, plane: 0, drawPha: 1, sparks: 0,
    phaW: 2, dustR: 1, sparkScale: 1, zoom: null, clipOut: null, earthAt: null, ...opts};
  const Z = o.zoom;
  const P = p => { const q = cam.proj(p); return Z ? {x: Z.x + (q.x - Z.ox) * Z.k, y: Z.y + (q.y - Z.oy) * Z.k, depth: q.depth} : q; };
  const deep = o.plane > 0.001, dimA = z => (deep && z < 0 ? 1 - 0.55 * clamp(o.plane) : 1);   // 면 아래(z < 0)는 ×0.45 까지 흐리게

  const sunP = P([0, 0, 0]), earth3 = M.earthPos(o.earthAt ?? J), earthP = P(earth3), pha3 = M.phaethonPos(J), phaP = P(pha3), crossP = P(M.CROSS);
  const out = {sun: {x: sunP.x, y: sunP.y}, earth: {x: earthP.x, y: earthP.y}, phaethon: {x: phaP.x, y: phaP.y}, cross: {x: crossP.x, y: crossP.y}};

  c.save();
  if (o.clipOut) { c.beginPath(); c.rect(-50, -50, 1180, 2020); c.arc(o.clipOut.x, o.clipOut.y, Math.max(0.1, o.clipOut.r), 0, Math.PI * 2, true); c.clip('evenodd'); }

  // 길(점 열) — 면 아래 구간은 흐리게. below = true 면 면 아래 구간만, false 면 위 구간만 그린다(deep 이 아닐 때는 전부).
  const path = (pts, col, w, a, below, upto = 1) => {
    if (a <= 0.01) return;
    const f = (pts.length - 1) * clamp(upto), n = Math.floor(f);
    if (f <= 0.001) return;
    const xy = k => { const q = P(pts[k]); return [q.x, q.y]; };
    let run = [];
    const flush = () => { if (run.length > 1) withAlpha(c, a * (below && deep ? dimA(-1) : 1), () => line(c, run, col, w)); run = []; };
    for (let k = 0; k < Math.ceil(f); k++) {
      const b = deep ? (pts[k][2] + pts[k + 1][2]) / 2 < 0 : below;   // 구간의 가운데 높이로 위·아래를 가른다
      if (b !== below) { flush(); continue; }
      if (!run.length) run.push(xy(k));
      if (k + 1 <= n) run.push(xy(k + 1));
      else { const a0 = xy(k), a1 = xy(k + 1), u = f - n; run.push([a0[0] + (a1[0] - a0[0]) * u, a0[1] + (a1[1] - a0[1]) * u]); }
    }
    flush();
  };
  const dustDraw = below => {
    if (o.dust <= 0.01) return;
    for (let i = 0; i < DUST.length; i++) {
      const el = DUST[i], p = o.dustFn ? M.posAtM(el, o.dustFn(el, i)) : M.posSmall(el, J);
      const b = deep ? p[2] < 0 : false;
      if (deep && b !== below) continue;
      const q = P(p);
      if (q.x < -20 || q.x > 1100 || q.y < -20 || q.y > 1940) continue;
      dustDot(c, q.x, q.y, (1.2 + 0.8 * el.size) * o.dustR, o.dust * dimA(p[2]) * 0.9);
    }
  };
  const layer = below => {
    path(PLANET.mercury, PAL.orbit, 2, o.mercury, below);
    path(PLANET.mars, PAL.orbit, 2, o.mars, below);
    path(PLANET.earth, PAL.cool, 3, o.earthOrbit * 0.85, below);
    path(PHA_PATH, PAL.line, o.phaW, o.phaOrbit, below, o.drawPha);
    dustDraw(below);
  };

  // 1) 면 원판(무광 한색) — 위에서 보면 면 아래의 것은 원판 뒤에 있다(흐리게 그려 원판이 덮은 것처럼)
  if (deep) {
    const pts = PLANE.map(p => { const q = P(p); return [q.x, q.y]; });
    withAlpha(c, clamp(o.plane), () => {
      c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
      c.fillStyle = rgba(PAL.cool, 0.10); c.fill();
      c.strokeStyle = rgba(PAL.cool, 0.45); c.lineWidth = 2; c.stroke();
    });
    layer(true);
  }
  // 2) 면 위(또는 깊이를 따지지 않을 때 전부): 길 → 먼지
  layer(false);
  // 3) 태양(빛나는 것)
  if (o.sun > 0.01) lit(stage, k => sunDisc(k, sunP.x, sunP.y, 16, o.sun));
  // 4) 파에톤 → 지구(무광). 햇빛은 태양 쪽에서 온다.
  const lightDir = q => { const dx = sunP.x - q.x, dy = sunP.y - q.y, L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
  const phA = optA(o.phaethon, 0);
  if (phA > 0.01) { const r = optR(o.phaethon, 9); withAlpha(c, dimA(pha3[2]), () => rockBody(c, phaP.x, phaP.y, r, phA, 0.4)); }
  const eA = optA(o.earth, 1), eR = optR(o.earth, 11);
  if (eA > 0.01) { const [lx, ly] = lightDir(earthP); earthBall(c, earthP.x, earthP.y, eR, eA, lx * 0.9, ly * 0.9); }
  // 5) 지구 위의 불빛(빛나는 것): 복사점 쪽 면(지구의 앞쪽)에 짧은 난색 점 3~5개, 결정적(J 로 깜빡임)
  if (o.sparks > 0.01 && eA > 0.01) {
    const q0 = P([0, 0, 0]), q1 = P(RADIANT_DIR);
    const k = o.sparkScale, big = Math.max(1, eR / 11);
    earthSparks(stage, earthP.x, earthP.y, eR, q1.x - q0.x, q1.y - q0.y, o.sparks, Math.floor(J * 24), {n: Math.round(5 * Math.sqrt(k)), len: 7 * big * k, width: Math.max(1.6, 1.5 * big) * Math.sqrt(k)});
  }
  c.restore();
  return out;
}

/**
 * 지구 위의 불빛(빛나는 것, lit): 지구 (x, y, r) 의 (dx, dy) 쪽 면(복사점 쪽 = 먼지가 오는 쪽)에 짧은 난색 줄 3~5개.
 * 줄은 바깥에서 지구 쪽으로 그어지고(먼지가 공기에 뛰어드는 방향), slot 이 바뀔 때마다 자리가 바뀐다(결정적). s = 세기 0..1.
 */
export function earthSparks(stage, x, y, r, dx, dy, s, slot, o = {}) {
  s = clamp(s); if (s <= 0.01) return;
  const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const n = 3 + Math.round(((o.n ?? 5) - 3) * s), big = Math.max(1, r / 11), L0 = o.len ?? 7 * big, W0 = o.width ?? Math.max(1.6, 1.5 * big);
  lit(stage, k => {
    for (let i = 0; i < n; i++) {
      const u = M.rnd(slot * 7 + i, 41), v = M.rnd(slot * 7 + i, 42);
      const ang = (u - 0.5) * 1.9, ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = dx * ca - dy * sa, ny = dx * sa + dy * ca;
      const r0 = r + 1.5, len = L0 * (0.43 + 0.57 * v) * (0.6 + 0.4 * s);
      const x0 = x + nx * (r0 + len), y0 = y + ny * (r0 + len), x1 = x + nx * r0, y1 = y + ny * r0;
      k.save(); k.globalAlpha *= s * (0.55 + 0.45 * v); k.lineCap = 'round';
      k.strokeStyle = PAL.warm; k.lineWidth = W0;
      k.beginPath(); k.moveTo(x0, y0); k.lineTo(x1, y1); k.stroke();
      k.strokeStyle = '#FFE2C4'; k.lineWidth = Math.max(1, 0.45 * W0); k.beginPath(); k.moveTo((x0 + x1) / 2, (y0 + y1) / 2); k.lineTo(x1, y1); k.stroke();
      k.restore();
    }
  });
}

/** 화면 → 3D 투영을 같은 확대(zoom)로 하는 도우미(장면이 고리·이름표를 붙일 때). */
export function projZ(cam, p, zoom = null) {
  const q = cam.proj(p);
  return zoom ? {x: zoom.x + (q.x - zoom.ox) * zoom.k, y: zoom.y + (q.y - zoom.oy) * zoom.k} : {x: q.x, y: q.y};
}
export const SUN_PT = [0, 0, 0];
export {dot3};
