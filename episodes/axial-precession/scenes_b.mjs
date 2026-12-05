// 81 세차운동 — 작업자 B 의 장면: earth(s07~s12) · myth(s17). PLAN.md 4절(earth·myth)·5절(머리글)·6절(소리).
//
// 내보내는 것: scenesB = {earth, myth}, titlesB(tl), soundsB(tl). 장면은 y 280~1240 안의 그림과 계기만 그린다
// (바탕·머리글·자막·진행 막대·질감 층은 scenes.mjs 의 overlays 와 render.mjs).
// 같은 시계: 모든 사건 시각은 sched(tl) 이 타임라인의 문장·낱말(tts 표기) 시각에서 한 번 계산하고, 화면과 소리(soundsB)가 같은 표를 읽는다.
// 무대·좌표·부호는 earth.mjs 머리말. 요약:
//   지구의 세차 = φ 감소(축 끝: 오른쪽 → 앞(아래 호) → 왼쪽 → 뒤), 자전 = 북극에서 보아 반시계(앞면 무늬가 왼쪽 → 오른쪽),
//   달이 불룩한 곳을 당기는 짝힘 = 북극을 왼쪽(달에서 먼 쪽)으로 세우는 쪽, 팽이의 세차 = ψ 증가(오른쪽 → 뒤 → 왼쪽).
// 빛나는 것: 태양 원반 하나(earth.drawSun). 나머지는 무광. 난색 = 지금의 축·세우려는 힘·축이 실제로 가는 쪽·지나온 길,
//   한색 = 돌지 않는 지구·팽이의 잔상, 힘이 당기는 쪽의 점선, 틀린 그림. 지구의 불룩함(극 반지름 = 적도 × 0.88)은 과장.
// 자전과 세차의 빠르기 비는 실제(약 940만 대 1)와 다르다(도식). 화살표의 길이·당김 막대도 도식(가까운 쪽 160 : 먼 쪽 64).
import {
  PAL, so, fadeIn, fadeOut, win, unlitRect, uText, label, note, tag,
  rgba, clamp, lerp, smooth, easeInOut, line, circle, withAlpha,
} from './kit.mjs';
import * as G from './earth.mjs';

const {D2R, TAU, EPS, ST, TOP, P, axisDir, upright, add3, mul3} = G;
const PREC_YEARS = 25772;                      // 세차 한 바퀴(년) — brief 사실 1

// =====================================================================================================
// 같은 시계
// =====================================================================================================
const CACHE = new WeakMap();
const warned = new Set();
function wordAt(tl, sid, word, frac = 0.5) {
  try { return tl.wordStart(sid, word); } catch {
    const key = sid + ':' + word;
    if (!warned.has(key)) { warned.add(key); console.warn(`[scenes_b] 낱말 '${word}' 을 ${sid} 에서 찾지 못함 — 문장의 ${Math.round(frac * 100)}% 자리로 대신`); }
    const s = tl.sentence(sid); return lerp(s.start, s.end, frac);
  }
}

export function sched(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const S = id => tl.sentence(id), w = (id, word, f) => wordAt(tl, id, word, f), sc = id => tl.scene(id);
  // ---------------- earth ----------------
  const e = {start: sc('earth').start, end: sc('earth').end};
  for (const id of ['s07', 's08', 's09', 's10', 's11', 's12']) e[id] = S(id);
  {
    e.arc = w('s07', '이십삼', 0.02);                                  // 기울기 호와 '23.4°'
    e.c0 = e.s07.start + 0.15; e.c1 = Math.max(e.c0 + 4, e.s07.end - 0.05);   // 축이 원뿔을 한 바퀴(φ 0 → −360)
    e.flat0 = w('s08', '자전하는', 0.4);                               // 자전이 빨라지며 적도가 부풂
    e.km = w('s08', '이십일킬로미터쯤', 0.65);                          // 21 km 도착 낱말
    e.flat1 = e.km + 0.5;
    e.moon = w('s09', '달과', 0.0);                                     // 달·태양이 나타남
    e.arr0 = w('s09', '잡아당겨', 0.45); e.arr1 = e.arr0 + 0.6;          // 두 화살표가 자람
    e.sub0 = e.arr1 + 0.25; e.sub1 = e.sub0 + 0.9;                     // 공통 몫을 뺌 → 짝힘
    e.curl = e.sub1 - 0.1;                                             // 굽은 화살표(세우는 쪽)
    e.ghost0 = w('s09', '세우려', 0.85); e.ghost1 = e.ghost0 + 1.2;      // 돌지 않는 지구가 일어섬(23.4° → 0°)
    e.ghostOut = Math.max(e.ghost1 + 0.6, e.s09.end + 0.5);             // 잔상이 흐려지기 시작
    e.pull = w('s10', '힘이', 0.5);                                     // '힘이 당기는 쪽'(한색 점선)
    e.slide0 = w('s10', '옆으로', 0.85); e.slide1 = e.slide0 + 1.4;      // 축 끝이 앞쪽으로 φ 0 → −50
    e.toTop0 = e.s11.start - 0.5; e.toTop1 = e.s11.start;              // 지구 → 팽이(0.5초 겹쳐 넘김)
    e.grav = w('s11', '중력에', 0.5);
    e.fall0 = w('s11', '쓰러지는', 0.5); e.fall1 = e.fall0 + 1.0;        // 돌지 않는 팽이가 쓰러짐(20° → 90°)
    e.circ = w('s11', '축으로', 0.5);                                   // 이름표 '돌면 축이 원을 그린다'
    e.toEarth0 = e.s12.start - 0.5; e.toEarth1 = e.s12.start;          // 팽이 → 지구
    e.c2_0 = e.s12.start + 0.25; e.c2_1 = w('s12', '바퀴씩', 0.85) + 0.1;   // 한 바퀴(해 0 → 25,772)
    e.morph0 = e.end - 0.8; e.morph1 = e.end;                          // 고리 → 하늘 창의 세차의 길
  }
  // ---------------- myth ----------------
  const m = {start: sc('myth').start, end: sc('myth').end, s17: S('s17')};
  {
    m.not = w('s17', '아니라', 0.4);                                    // 틀린 그림이 잔상으로 + ✕
    m.fix1 = m.not + 0.55;                                             // 기울기가 23.4° 로 돌아와 고정
    m.rot1 = m.end - 0.35;                                             // 방향이 도는 끝
    m.tagTilt = w('s17', '기울어진', 0.5);
    m.tagDir = w('s17', '방향입니다', 0.5);
  }
  const R = {e, m};
  CACHE.set(tl, R);
  return R;
}

// =====================================================================================================
// 상태 — 화면·계기·소리가 같이 읽는다
// =====================================================================================================
/** 자전각(°): 기본 0.22 바퀴/초, s08 에서 0.47 바퀴/초까지 빨라짐(도식). 적분값이라 어느 시각에도 이어진다. */
function spinDeg(e, t) {
  const r0 = 0.22, dr = 0.25, t0 = e.flat0, t1 = e.flat1, D = t1 - t0;
  const u = clamp((t - t0) / D), Sx = u * u * u - u * u * u * u / 2;
  return 360 * (r0 * t + dr * (D * Sx + Math.max(0, t - t1)));
}
const spinRate = (e, t) => 0.22 + 0.25 * smooth((t - e.flat0) / (e.flat1 - e.flat0));   // 바퀴/초
/** 지구의 세차각 φ(°) */
function earthPhi(e, t) {
  if (t < e.s08.start) return -360 * smooth((t - e.c0) / (e.c1 - e.c0));
  if (t < e.toEarth0 + 0.25) return -50 * easeInOut((t - e.slide0) / (e.slide1 - e.slide0));
  return -360 * smooth((t - e.c2_0) / (e.c2_1 - e.c2_0));
}
const flatAt = (e, t) => ST.flatMax * easeInOut((t - e.flat0) / (e.flat1 - e.flat0));
/** 팽이: 세차각 ψ(°, 증가 = 위에서 보아 반시계). '쓰러지는' 순간에 ψ = 0(오른쪽으로 기움 — 돌지 않는 팽이와 같은 자세에서 갈라짐). */
const TOP_RATE = 46;   // °/s (도식)
const topPsi = (e, t) => TOP_RATE * (t - e.fall0);
const topSpin = (e, t) => 360 * 1.1 * t;
const ghostTilt = (e, t) => TOP.tilt + (TOP.rest - TOP.tilt) * Math.pow(clamp((t - e.fall0) / (e.fall1 - e.fall0)), 2);   // 옆면이 바닥에 닿을 때까지
/** 돌지 않는 지구(잔상)의 기울기 */
const ghostEps = (e, t) => EPS * (1 - easeInOut((t - e.ghost0) / (e.ghost1 - e.ghost0)));
/** myth: 틀린 그림(끄덕임) → 맞는 그림 */
const NOD = {amp: 11, period: 1.7};
function mythEps(m, t) {
  const nod = tt => EPS + NOD.amp * Math.sin(TAU * (tt - m.start) / NOD.period);
  if (t < m.not) return nod(t);
  return lerp(nod(m.not), EPS, easeInOut((t - m.not) / (m.fix1 - m.not)));
}
const mythPhi = (m, t) => -200 * clamp((t - m.fix1) / (m.rot1 - m.fix1));

// =====================================================================================================
// 공통 그림
// =====================================================================================================
const fmtInt = n => Math.round(n).toLocaleString('en-US');

/** 공전 궤도면(가는 수평선) */
function orbitPlane(stage, a, aLabel = 0) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => line(c, [[60, ST.cy], [1020, ST.cy]], rgba(PAL.muted, 0.55), 2));
  label(stage, '공전 궤도면', 70, ST.cy - 18, {alpha: a * aLabel, align: 'left', size: 28, color: PAL.muted});
}
/** 수직 점선(궤도면에 수직) + 축과의 사이 호 + 각도 글 */
function tiltMarks(stage, s, a, {aVert = a, aArc = a, aTxt = a, text = null, aVertLabel = 0} = {}) {
  const c = stage.ctx, Rp = ST.R * (1 - (s.flat || 0));
  if (aVert > 0.01) {
    const runs = G.visibleRuns(s, [0, 0, Rp], [0, 0, ST.axisLen], 40);
    withAlpha(c, aVert, () => runs.forEach(r => line(c, r, rgba(PAL.ink, 0.7), 2, {dash: [6, 7]})));
    label(stage, '궤도면에 수직', 520, 300, {alpha: aVert * aVertLabel, align: 'right', size: 28, color: PAL.muted});
  }
  if (aArc > 0.01) {
    const ax = axisDir(s.phi, s.eps), z = [0, 0, 1], R0 = 330, pts = [];
    const ang = Math.acos(clamp(ax[2], -1, 1));
    for (let i = 0; i <= 24; i++) {
      const k = i / 24, th = ang * k, sn = Math.sin(ang) || 1;
      const v = add3(mul3(z, Math.sin(ang - th) / sn), mul3(ax, Math.sin(th) / sn));   // slerp
      const q = P(mul3(v, R0)); pts.push([q[0], q[1]]);
    }
    withAlpha(c, aArc, () => line(c, pts, PAL.warmHi, 3));
    const mid = pts[12];
    const tipX = P(mul3(ax, R0))[0], side = tipX >= ST.cx ? 1 : -1;   // 축이 기운 쪽의 바깥에(수직 점선과 겹치지 않게)
    const endP = pts[24];   // 호의 축 쪽 끝 — 그 바깥에 글자
    uText(stage, text ?? `${(s.eps).toFixed(1)}°`, endP[0] + side * 20, endP[1] + 30, {alpha: aTxt, size: 32, weight: 700, color: PAL.warmHi, align: side > 0 ? 'left' : 'right', ...so});
  }
}
/** 축(가려지는 곳은 빼고) */
function drawAxis(stage, s, a, col = PAL.warm, {len = ST.axisLen, south = ST.southLen, w = 5} = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, ax = axisDir(s.phi, s.eps), Rp = ST.R * (1 - (s.flat || 0));
  const runs = [...G.visibleRuns(s, mul3(ax, Rp), mul3(ax, len), 60), ...G.visibleRuns(s, mul3(ax, -Rp), mul3(ax, -south), 40)];
  withAlpha(c, a, () => runs.forEach(r => { line(c, r, 'rgba(10,10,12,0.55)', w + 3, {cap: 'butt'}); line(c, r, col, w, {cap: 'butt'}); }));
  const tip = P(mul3(ax, len));
  withAlpha(c, a, () => { circle(c, tip[0], tip[1], 8, 'rgba(10,10,12,0.6)'); circle(c, tip[0], tip[1], 6, col); });
}
/** 지구 고리: 점선 + 지나온 길(난색 실선, φ0 → φ1) */
function earthRing(stage, a, trail = null, ring = G.EARTH_RING, L = ST.axisLen) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => G.ringEllipse(c, ring.cx, ring.cy, ring.rx, ring.ry, rgba(PAL.muted, 0.75), 2, [3, 7]));
  if (trail && Math.abs(trail[1] - trail[0]) > 0.3) {
    const n = Math.ceil(Math.abs(trail[1] - trail[0]) / 3) + 1, pts = [];
    for (let i = 0; i <= n; i++) { const q = G.ringPoint(lerp(trail[0], trail[1], i / n), L); pts.push([q[0], q[1]]); }
    withAlpha(c, a * (trail[2] ?? 1), () => line(c, pts, rgba(PAL.warm, 0.95), 4));
  }
}
/** 돌지 않는 지구(한색 윤곽 잔상): 실루엣 + 적도 + 축(점선) */
function ghostEarth(stage, s, a) {
  if (a <= 0.01) return;
  const c = stage.ctx, sil = G.earthSilhouette(s, 120);
  withAlpha(c, a, () => {
    c.beginPath(); sil.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    c.fillStyle = rgba(PAL.cool, 0.12); c.fill(); c.strokeStyle = rgba(PAL.coolHi, 0.95); c.lineWidth = 3; c.stroke();
  });
  G.earthEquator(stage, s, PAL.coolHi, 2.5, a);
  const ax = axisDir(s.phi, s.eps), A0 = P(mul3(ax, -ST.southLen)), A1 = P(mul3(ax, ST.axisLen));
  withAlpha(c, a, () => { line(c, [[A0[0], A0[1]], [A1[0], A1[1]]], rgba(PAL.coolHi, 0.95), 3.5, {dash: [10, 8]}); circle(c, A1[0], A1[1], 6, PAL.coolHi); });
}

// =====================================================================================================
// earth — s07~s12
// =====================================================================================================
function earth(stage, t, p, ctx) {
  const {e} = sched(ctx.tl), c = stage.ctx;
  const aScene = fadeIn(t, e.start, 0.3);
  const kTop = smooth((t - e.toTop0) / 0.5) * (1 - smooth((t - e.toEarth0) / 0.5));      // 0 = 지구, 1 = 팽이
  const kMorph = easeInOut((t - e.morph0) / (e.morph1 - e.morph0));
  const aOut = 1 - smooth((t - e.morph0) / 0.55);                                          // 끝의 쉼: 지구·계기가 흐려짐
  const aEarth = aScene * (1 - kTop) * aOut;
  const phi = earthPhi(e, t), flat = flatAt(e, t), theta = spinDeg(e, t);
  const band = smooth((t - e.flat0) / 1.2);
  const s = {phi, eps: EPS, theta, flat, band, lon0: 30};
  const inS07 = t < e.s08.start, inS12 = t >= e.toEarth0;

  // 0) 하늘 창(끝의 0.8초) — 다음 장면(poles)의 창과 같은 자리·같은 바탕
  if (kMorph > 0.001) {
    const W = G.WIN;
    withAlpha(c, smooth(kMorph / 0.85), () => {
      c.beginPath(); c.roundRect(W.x, W.y, W.w, W.h, W.r); c.fillStyle = '#15161B'; c.fill();
      c.strokeStyle = PAL.border; c.lineWidth = 2; c.stroke();
    });
  }
  // 1) 공전 궤도면(지구 뒤)
  orbitPlane(stage, aEarth * 0.9, inS07 ? win(t, e.start + 0.4, e.s08.start + 0.6, 0.4) : 0);
  // 2) s12: 쓸고 지나간 원뿔 면(옅게, 지구 뒤)
  if (inS12 && aEarth > 0.01 && phi < -0.5) {
    const n = Math.ceil(-phi / 3) + 1, pts = [[ST.cx, ST.cy]];
    for (let i = 0; i <= n; i++) { const q = G.ringPoint(lerp(0, phi, i / n)); pts.push([q[0], q[1]]); }
    withAlpha(c, aEarth, () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = rgba(PAL.warm, 0.1); c.fill(); });
  }
  // 3) 고리(지구 ↔ 팽이 사이에서 모양이 이어짐, 끝에서 하늘 창의 원으로 펼쳐짐)
  {
    const A = G.EARTH_RING, B = G.TOP_RING, S = G.SKYRING;
    const rr = {cx: 540, cy: lerp(A.cy, B.cy, kTop), rx: lerp(A.rx, B.rx, kTop), ry: lerp(A.ry, B.ry, kTop)};
    const aRing = aScene * (1 - kMorph);
    let trail = null;
    if (inS07) trail = [0, phi, 1 - smooth((t - e.c1 - 0.3) / 0.6)];
    else if (t < e.toTop1) trail = [0, phi, 1];
    else if (inS12) trail = [0, phi, 1];
    if (kTop < 0.5) earthRing(stage, aRing, trail, rr);
    else {
      withAlpha(c, aRing, () => G.ringEllipse(c, rr.cx, rr.cy, rr.rx, rr.ry, rgba(PAL.muted, 0.75), 2, [3, 7]));
    }
    // 끝: 난색 고리(한 바퀴를 다 그린 지나온 길)가 하늘 창의 원으로
    if (kMorph > 0.001) {
      const cx = 540, cy = lerp(A.cy, S.cy, kMorph), rx = lerp(A.rx, S.r, kMorph), ry = lerp(A.ry, S.r, kMorph);
      withAlpha(c, aScene, () => G.ringEllipse(c, cx, cy, rx, ry, rgba(PAL.warm, 0.95), lerp(4, 3, kMorph), null));
    }
  }
  // 4) 지구 · 축 · 표식
  if (aEarth > 0.01) {
    // 처음의 구 윤곽(한색 점선) — s08 에서 부풀기 시작하면 남김
    const aSphere = aEarth * smooth((t - e.flat0) / 0.4) * (1 - smooth((t - e.s09.start - 0.4) / 0.6));
    G.drawEarth(stage, {...s, alpha: aEarth});
    if (aSphere > 0.01) withAlpha(c, aSphere, () => { c.save(); c.beginPath(); c.arc(ST.cx, ST.cy, ST.R, 0, TAU); c.strokeStyle = rgba(PAL.coolHi, 0.9); c.lineWidth = 2.5; c.setLineDash([8, 8]); c.stroke(); c.restore(); });
    drawAxis(stage, s, aEarth);
    // 기울기 표시(s07: '이십삼' 에. s12 에서도 옅게 남김)
    const aMarks = aEarth * (inS07 ? fadeIn(t, e.arc, 0.4) : inS12 ? 0.55 * fadeIn(t, e.toEarth1, 0.5) : win(t, e.start, e.s08.start + 1.2, 0.5));
    tiltMarks(stage, s, aMarks, {text: '23.4°', aVertLabel: inS07 ? 1 : 0});
  }
  // 5) 달·태양(s09 '달과' 부터, 팽이 동안 걷힘)
  const aMoon = aScene * fadeIn(t, e.moon, 0.45) * (1 - kTop) * aOut;
  G.drawMoon(stage, aMoon); G.drawSun(stage, aMoon);
  const aMoonTag = aMoon * (1 - smooth((t - e.s10.start + 0.2) / 0.5));
  tag(stage, '달', G.MOON.x - G.MOON.r * 0.7, G.MOON.y - G.MOON.r * 0.7, 880, 650, {alpha: aMoonTag, align: 'right', size: 30});
  tag(stage, '태양 · 더 멀리', G.SUN.x - 14, G.SUN.y - 8, 930, 476, {alpha: aMoonTag * fadeIn(t, e.moon + 0.4, 0.4), align: 'right', size: 30});

  // 6) s09: 불룩한 곳을 당기는 두 화살표 → 공통 몫을 빼면 짝힘 → 굽은 화살표
  if (aEarth > 0.01 && t > e.arr0 - 0.05 && t < e.slide1 + 0.6) {
    const e0 = EPS * D2R, near = [ST.R * Math.cos(e0), 0, -ST.R * Math.sin(e0)], far = mul3(near, -1);
    const pn = P(near), pf = P(far);
    const grow = easeInOut((t - e.arr0) / (e.arr1 - e.arr0)), sub = easeInOut((t - e.sub0) / (e.sub1 - e.sub0));
    const LN = 160, LF = 64, COMMON = (LN + LF) / 2;   // 도식(가까운 쪽 > 먼 쪽)
    const ln = (LN - COMMON * sub) * grow, lf = (LF - COMMON * sub) * grow;
    const aArr = aEarth * smooth((t - e.arr0) / 0.2) * (1 - smooth((t - e.slide0) / 0.5));
    // 빼는 동안 공통 몫(줄어드는 만큼)을 옅은 점선으로 보인다
    if (sub > 0.01 && sub < 0.99) withAlpha(c, aArr * 0.6, () => {
      line(c, [[pn[0] + ln, pn[1] + 16], [pn[0] + LN * grow, pn[1] + 16]], rgba(PAL.muted, 0.8), 2, {dash: [4, 5]});
    });
    G.fatArrow(c, [pn[0] + (ln >= 0 ? 6 : -6), pn[1]], [pn[0] + ln, pn[1]], PAL.warm, {w: 7, alpha: aArr});
    G.fatArrow(c, [pf[0] + (lf >= 0 ? 6 : -6), pf[1]], [pf[0] + lf, pf[1]], PAL.warm, {w: 7, alpha: aArr * (Math.abs(lf) > 4 ? 1 : 0)});
    withAlpha(c, aArr, () => { circle(c, pn[0], pn[1], 7, PAL.warmHi); circle(c, pf[0], pf[1], 7, PAL.warmHi); });
    // 굽은 화살표(세우는 쪽 = 화면에서 반시계: 북극이 왼쪽으로)
    const aCurl = aEarth * smooth((t - e.curl) / 0.4) * (1 - smooth((t - e.slide0 - 0.2) / 0.5));
    if (aCurl > 0.01) {
      const grow2 = easeInOut((t - e.curl) / 0.7), r = ST.R + 46;
      for (const [a0, a1] of [[40, 102], [220, 282]]) {
        const pts = []; const a1g = lerp(a0 + 4, a1, grow2);
        for (let i = 0; i <= 24; i++) { const an = lerp(a0, a1g, i / 24) * D2R; pts.push([ST.cx + r * Math.cos(an), ST.cy - r * Math.sin(an)]); }
        G.pathArrow(c, pts, PAL.warm, {w: 7, alpha: aCurl});
      }
    }
  }
  // 7) s09: 돌지 않는 지구(잔상)가 일어섬
  {
    const aG = aEarth * smooth((t - e.ghost0 + 0.15) / 0.3) * (1 - smooth((t - e.ghostOut) / 0.6));
    if (aG > 0.01) {
      ghostEarth(stage, {phi: 0, eps: ghostEps(e, t), theta: 0, flat}, aG);
      tag(stage, '돌지 않는다면 일어선다', ST.cx - 2, ST.cy - 330, 380, 300, {alpha: aG * fadeIn(t, e.ghost0 + 0.3, 0.4), align: 'right', color: PAL.coolHi, size: 30});
    }
  }
  // 8) s10: 축 끝의 두 화살표 — 힘이 당기는 쪽(한색 점선) · 축이 가는 쪽(난색, 고리를 따라)
  if (aEarth > 0.01 && t > e.pull - 0.1 && t < e.toTop1) {
    const tipW = mul3(axisDir(phi), ST.axisLen), tip = P(tipW);
    const aPull = aEarth * fadeIn(t, e.pull, 0.4);
    const end = P(add3(tipW, mul3(upright(phi), 150)));
    G.fatArrow(c, [tip[0], tip[1]], [end[0], end[1]], PAL.coolHi, {w: 5, dash: [9, 7], alpha: aPull, edge: false});
    tag(stage, '힘이 당기는 쪽', lerp(tip[0], end[0], 0.75), lerp(tip[1], end[1], 0.75) - 4, 470, 288, {alpha: aPull, align: 'right', color: PAL.coolHi, size: 30});
    const aGo = aEarth * fadeIn(t, e.slide0 - 0.1, 0.35);
    if (aGo > 0.01) {
      const pts = []; for (let i = 0; i <= 24; i++) { const q = G.ringPoint(phi - 4 - 44 * i / 24); pts.push([q[0], q[1]]); }
      G.pathArrow(c, pts, PAL.warm, {w: 7, alpha: aGo, head: 24});
      const mid = pts[14];
      tag(stage, '축이 가는 쪽', mid[0], mid[1] + 6, mid[0] + 40, mid[1] + 74, {alpha: aGo * fadeIn(t, e.slide0 + 0.15, 0.4), align: 'left', color: PAL.warmHi, size: 30});
    }
  }

  // 9) s11: 팽이
  if (kTop > 0.01) {
    const aT = aScene * kTop, psi = topPsi(e, t), spin = topSpin(e, t);
    G.drawFloor(stage, aT);
    // 돌지 않는 팽이(한색 잔상) — '쓰러지는' 에 같은 자세에서 갈라져 오른쪽으로 쓰러짐
    const aGh = aT * smooth((t - e.fall0 + 0.25) / 0.25);
    const gTilt = ghostTilt(e, t);
    if (aGh > 0.01) {
      G.drawTop(stage, {psi: 0, tilt: gTilt, spin: 0, alpha: aGh * 0.95, ghost: true});
    }
    G.drawTop(stage, {psi, tilt: TOP.tilt, spin, alpha: aT});
    // 축(심대 위로 고리까지) — 난색
    const piv = G.topPivot(), bx = G.topAxis(psi);
    const A0 = P(add3(piv, mul3(bx, 0.97 * TOP.H))), A1 = P(add3(piv, mul3(bx, TOP.ringLen)));
    withAlpha(c, aT, () => { line(c, [[A0[0], A0[1]], [A1[0], A1[1]]], 'rgba(10,10,12,0.55)', 8, {cap: 'butt'}); line(c, [[A0[0], A0[1]], [A1[0], A1[1]]], PAL.warm, 5, {cap: 'butt'}); circle(c, A1[0], A1[1], 6, PAL.warm); });
    // 지나온 길(난색, '쓰러지는' 부터)
    if (t > e.fall0) {
      const n = Math.ceil(psi / 3) + 1, pts = [];
      for (let i = 0; i <= n; i++) { const q = P(add3(piv, mul3(G.topAxis(lerp(0, psi, i / n)), TOP.ringLen))); pts.push([q[0], q[1]]); }
      withAlpha(c, aT, () => line(c, pts, rgba(PAL.warm, 0.95), 4));
    }
    // 돌지 않는 팽이의 축(한색 점선)
    if (aGh > 0.01) {
      const gb = G.topAxis(0, gTilt), G1 = P(add3(piv, mul3(gb, TOP.H * 1.15))), G0 = P(piv);
      withAlpha(c, aGh, () => line(c, [[G0[0], G0[1]], [G1[0], G1[1]]], rgba(PAL.coolHi, 0.9), 3, {dash: [9, 7]}));
      const gm = P(add3(piv, mul3(gb, 0.5 * TOP.H)));
      tag(stage, '돌지 않으면 쓰러진다', gm[0], gm[1], 930, 620, {alpha: aGh * fadeIn(t, e.fall0 + 0.5, 0.4), align: 'right', color: PAL.coolHi, size: 30});
    }
    // 중력(무게중심에서 아래로)
    const aGr = aT * fadeIn(t, e.grav, 0.4);
    if (aGr > 0.01) {
      const cm = P(add3(piv, mul3(bx, 0.42 * TOP.H))), g1 = [cm[0], cm[1] + 175 * easeInOut((t - e.grav) / 0.5)];
      withAlpha(c, aGr, () => circle(c, cm[0], cm[1], 6, PAL.line));
      G.fatArrow(c, [cm[0], cm[1]], g1, PAL.line, {w: 6, alpha: aGr});
      label(stage, '중력', cm[0] - 22, cm[1] + 150, {alpha: aGr, align: 'right', size: 30});
    }
    tag(stage, '돌면 축이 원을 그린다', G.TOP_RING.cx - G.TOP_RING.rx * 0.55, G.TOP_RING.cy - G.TOP_RING.ry * 0.85, 300, 300,
      {alpha: aT * fadeIn(t, e.circ, 0.4), align: 'right', color: PAL.warmHi, size: 30});
  }

  // 10) 계기
  {
    const aP = aScene * aOut;
    const w08 = win(t, e.s08.start - 0.25, e.s09.start - 0.25, 0.4);
    const w09 = win(t, e.moon - 0.1, e.s10.start - 0.3, 0.4);
    const w11 = win(t, e.toTop0, e.toEarth0 + 0.3, 0.4);
    const aTilt = aP * (1 - w08) * (1 - w11);
    const aDir = aTilt * (1 - w09);
    // 기울기(지금 23.4° 그대로; s09 에서는 돌지 않는 지구의 바늘이 0° 로)
    const gAlpha = smooth((t - e.ghost0 + 0.15) / 0.3) * (1 - smooth((t - e.ghostOut) / 0.6));
    const needles = [{deg: EPS, col: PAL.warm}];
    if (gAlpha > 0.01) needles.push({deg: ghostEps(e, t), col: PAL.coolHi, dash: [6, 5], alpha: gAlpha, w: 4});
    G.tiltMeter(stage, needles, aTilt, {text: '23.4°'});
    // 축이 가리키는 방향(+ s12 의 해 숫자)
    let big = null, sub = null, bigCol = PAL.warmHi, bigSize = 50;
    if (inS12) {
      const yrs = PREC_YEARS * (-phi / 360), done = t >= e.c2_1;
      const aNum = fadeIn(t, e.c2_0 - 0.2, 0.3);
      if (aNum > 0.01) {
        if (done) { big = '약 2만 6천 년 · 한 바퀴'; bigSize = 36; }
        else big = `+${fmtInt(yrs)}년`;
      }
    }
    const dTrail = inS07 ? [0, phi] : t < e.toTop1 ? [0, phi] : inS12 ? [0, phi] : null;
    G.dirMeter(stage, phi, aDir, {trail: dTrail, big, bigCol, sub, bigSize});
    // s08: 적도 반지름 − 극 반지름
    if (w08 * aP > 0.01) {
      const diff = 21 * easeInOut((t - e.flat0) / (e.km - e.flat0));
      const pol = 6378 - diff;   // 그림과 같은 쪽: 점선 공(적도 반지름)에서 극 쪽이 눌린다(제작 세션 — 처음에는 적도 값이 6,357 → 6,378 로 자라 그림과 어긋났다)
      G.barMeter(stage, G.PANEL.Wd, '적도 반지름 − 극 반지름', [
        {name: '적도 반지름', value: 6378, max: 6400, col: PAL.warm, text: '6,378 km'},
        {name: '극 반지름', value: pol, max: 6400, col: PAL.grey, text: `${fmtInt(pol)} km`},
      ], w08 * aP, {barX: 170, barW: 320, right: () => {
        uText(stage, `${Math.round(diff)} km`, 820, 1170, {role: 'display', size: 64, weight: 700, color: PAL.warmHi, align: 'center', ...so});
        uText(stage, '차이', 820, 1102, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
      }});
    }
    // s09: 당기는 힘(도식)
    if (w09 * aP > 0.01) {
      const grow = easeInOut((t - e.arr0) / (e.arr1 - e.arr0));
      G.barMeter(stage, G.PANEL.R, '달이 당기는 힘 · 도식', [
        {name: '가까운 쪽 당김', value: 160 * grow, max: 170, col: PAL.warm},
        {name: '먼 쪽 당김', value: 64 * grow, max: 170, col: PAL.warmHi},
      ], w09 * aP * (1 - w08), {barX: 236, barW: 320});
    }
    // s11: 기울기 막대 둘(같은 자 0~90°)
    if (w11 * aScene > 0.01) {
      const gT = t > e.fall0 ? ghostTilt(e, t) : TOP.tilt;
      G.barMeter(stage, G.PANEL.Wd, '기울기', [
        {name: '돌지 않는 팽이', value: gT, max: 90, col: PAL.cool, text: t >= e.fall1 ? `${Math.round(gT)}° · 쓰러짐` : `${Math.round(gT)}°`, nameCol: PAL.coolHi},
        {name: '도는 팽이', value: TOP.tilt, max: 90, col: PAL.warm, text: `${TOP.tilt}°`, nameCol: PAL.warmHi},
      ], w11 * aScene, {barX: 250, barW: 480});
    }
  }
}

// =====================================================================================================
// myth — s17: 틀린 그림(기울기가 끄덕임) → 맞는 그림(기울기 그대로, 방향만 돈다)
// =====================================================================================================
function myth(stage, t, p, ctx) {
  const {m, e} = sched(ctx.tl), c = stage.ctx;
  const aS = fadeIn(t, m.start, 0.3) * fadeOut(t, m.end - 0.3, 0.3);
  const eps = mythEps(m, t), phi = mythPhi(m, t), theta = spinDeg(e, t);
  const s = {phi, eps, theta, flat: ST.flatMax, band: 0.75, lon0: 30};
  orbitPlane(stage, aS * 0.9, 0);
  earthRing(stage, aS, t > m.fix1 ? [0, phi, 1] : null);
  G.drawEarth(stage, {...s, alpha: aS});
  drawAxis(stage, s, aS);
  tiltMarks(stage, s, aS * 0.9, {aVert: aS * 0.9, text: `${eps.toFixed(1)}°`});
  G.drawMoon(stage, aS * 0.8); G.drawSun(stage, aS * 0.8);
  // 틀린 그림 → 한색 잔상(12° 와 34° 사이를 끄덕이는 축) + ✕
  const aW = aS * fadeIn(t, m.not, 0.35);
  if (aW > 0.01) {
    const tips = [];
    for (const ed of [EPS - NOD.amp, EPS + NOD.amp]) {
      const ax = axisDir(0, ed), A1 = P(mul3(ax, ST.axisLen)), A0 = P(mul3(ax, ST.R * 1.02));
      tips.push(A1);
      withAlpha(c, aW * 0.85, () => line(c, [[A0[0], A0[1]], [A1[0], A1[1]]], rgba(PAL.coolHi, 0.85), 3, {dash: [9, 7]}));
    }
    const arcPts = []; for (let i = 0; i <= 20; i++) { const q = P(mul3(axisDir(0, lerp(EPS - NOD.amp, EPS + NOD.amp, i / 20)), ST.axisLen + 18)); arcPts.push([q[0], q[1]]); }
    withAlpha(c, aW * 0.85, () => line(c, arcPts, rgba(PAL.coolHi, 0.85), 3));
    const xc = arcPts[10], k = 30 * easeInOut((t - m.not) / 0.35);
    withAlpha(c, aW, () => { line(c, [[xc[0] + 22 - k, xc[1] - k], [xc[0] + 22 + k, xc[1] + k]], PAL.coolHi, 7); line(c, [[xc[0] + 22 - k, xc[1] + k], [xc[0] + 22 + k, xc[1] - k]], PAL.coolHi, 7); });
  }
  // 이름표
  {
    const ax = axisDir(phi, eps), mid = P(mul3(norm(add3([0, 0, 1], ax)), 330));
    tag(stage, '기울기 23.4° 그대로', mid[0] - 4, mid[1], 330, 400, {alpha: aS * fadeIn(t, m.tagTilt, 0.4), align: 'right', color: PAL.warmHi, size: 30});
    const tip = G.ringPoint(phi);
    tag(stage, '방향만 돈다', tip[0], tip[1] + 6, 300, 300, {alpha: aS * fadeIn(t, m.tagDir, 0.4), align: 'right', color: PAL.warmHi, size: 30});
  }
  // 계기: 기울기(끄덕임 동안 바늘이 흔들림) · 방향(맞는 그림에서만 돈다)
  G.tiltMeter(stage, [{deg: eps, col: t < m.not ? PAL.coolHi : PAL.warm}], aS, {text: `${eps.toFixed(1)}°`});
  G.dirMeter(stage, phi, aS, {trail: t > m.fix1 ? [0, phi] : null});
}
const norm = G.norm3;

export const scenesB = {earth, myth};

// =====================================================================================================
// 머리글(PLAN 5절) — 장면 모음의 overlays 가 kit.headList 로 그린다. 문장이 시작될 때 제목이 바뀐다.
// =====================================================================================================
export function titlesB(tl) {
  const {e, m} = sched(tl);
  const K = '왜 축이 돌까 · 도식 · 불룩함은 과장';
  return {
    earth: [[e.start, K, '축이 팽이처럼 돈다'], [e.s08.start, K, '적도 쪽이 21 km 불룩하다'], [e.s09.start, K, '달과 태양이 세우려 한다'],
      [e.s10.start, K, '도는 물체는 옆으로 간다'], [e.s11.start, K, '팽이와 같은 이치'], [e.s12.start, K, '2만 6천 년에 한 바퀴']],
    myth: [[m.start, '흔한 오해', '기울기가 아니라 방향이 바뀐다']],
  };
}

// =====================================================================================================
// 소리(PLAN 6절) — sound.json events 에 그대로. 화면의 사건과 같은 시각(sched). 기본음 700 Hz 아래.
// 핵심 비교(s09 '세우려' ~ s10 '옆으로')에서는 다른 소리를 비운다: 잔상이 일어서는 낮은 음과 축이 옆으로 가는 음만.
// =====================================================================================================
export function soundsB(tl) {
  const {e, m} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const ev = (id, at, kind, params, means) => { if (Number.isFinite(at) && at >= 0 && at < tl.duration) E.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, freq, means, gain = -29) => ev(id, at, 'tick', {freq, decay: 0.06, gain_db: gain}, means);
  // 자전음: 높이 = 자전 빠르기(0.22 → 0.47 바퀴/초 → 110 → 165 Hz). 핵심 비교 구간과 팽이 동안은 비움.
  const hum = (id, t0, t1, means, fade = 0.4) => {
    if (!(t1 > t0 + 0.3)) return;
    const pts = [], N = Math.max(4, Math.ceil((t1 - t0) / 0.5));
    for (let i = 0; i <= N; i++) {
      const tt = lerp(t0, t1, i / N), f = Math.round(110 + (spinRate(e, tt) - 0.22) / 0.25 * 55);
      const amp = Math.min(1, (tt - t0) / fade, (t1 - tt) / fade) * 0.55;
      pts.push([r3(tt - t0), f, r3(Math.max(0, amp))]);
    }
    ev(id, t0, 'chirp', {points: pts, harmonics: [1, 0.35, 0.12], gain_db: -33}, means);
  };
  hum('e_spin1', e.start + 0.05, e.ghost0 - 0.15, '지구의 자전음(높이 = 자전 빠르기 — s08 에서 빨라지며 올라감)');
  hum('e_spin2', e.slide1 + 0.2, e.toTop0 + 0.3, '지구의 자전음(다시)');
  hum('e_spin3', e.toEarth0 + 0.2, e.end - 0.3, '지구의 자전음(s12)');
  // s07
  tick('e_arc', e.arc + 0.05, 330, "기울기 호와 '23.4°'");
  ev('e_cone1', e.c1, 'tone', {freq: 220, dur: 0.6, wave: 'sine', attack: 0.02, release: 0.5, harmonics: [1, 0.25], gain_db: -29}, '축이 원뿔을 한 바퀴 다 그림');
  // s08
  ev('e_bulge', e.flat0, 'tone', {freq: 147, dur: r3(e.km - e.flat0 + 0.3), wave: 'tri', attack: 0.3, release: 0.4, glide_to: 196, gain_db: -33}, '자전이 빨라지며 적도가 부풂(차 0 → 21 km)');
  ev('e_21km', e.km + 0.05, 'tone', {freq: 262, dur: 0.5, wave: 'sine', attack: 0.01, release: 0.45, harmonics: [1, 0.3], gain_db: -28}, "'21 km' 도착");
  // s09
  ev('e_moon', e.moon + 0.05, 'tone', {freq: 131, dur: 0.9, wave: 'sine', attack: 0.2, release: 0.6, gain_db: -31}, '달과 태양이 나타남');
  tick('e_arrN', e.arr0, 392, '가까운 쪽 불룩한 곳 → 달 쪽 화살표(길게)');
  tick('e_arrF', e.arr0 + 0.12, 294, '먼 쪽 불룩한 곳 → 달 쪽 화살표(짧게)', -31);
  {
    const pts = [], N = 10; for (let i = 0; i <= N; i++) { const q = i / N; pts.push([r3(q * (e.sub1 - e.sub0)), Math.round(lerp(330, 220, easeInOut(q))), r3(0.45 - 0.15 * q)]); }
    ev('e_sub', e.sub0, 'chirp', {points: pts, gain_db: -31}, '공통 몫을 뺌 — 두 화살표가 같은 만큼 줄어 짝힘이 남음');
  }
  ev('e_curl', e.curl, 'whoosh', {dur: 0.8, f_start: 160, f_end: 420, q: 1.4, gain_db: -31}, '굽은 화살표 — 북극을 왼쪽으로 세우려는 쪽');
  ev('e_stand', e.ghost0, 'tone', {freq: 196, dur: r3(e.ghost1 - e.ghost0 + 0.3), wave: 'sine', attack: 0.15, release: 0.4, glide_to: 147, gain_db: -29}, '돌지 않는 지구(잔상)가 일어섬 23.4° → 0°');
  // s10 — '옆으로' 까지 비움, 축이 옆으로 갈 때만
  ev('e_slide', e.slide0, 'tone', {freq: 220, dur: r3(e.slide1 - e.slide0 + 0.2), wave: 'tri', attack: 0.1, release: 0.4, glide_to: 262, gain_db: -29}, '축 끝이 고리를 따라 앞쪽으로(옆으로) 감');
  // s11
  ev('e_top', e.toTop0 + 0.1, 'chirp', {points: (() => { const L = e.toEarth0 + 0.3 - (e.toTop0 + 0.1), pts = []; for (let i = 0; i <= 8; i++) { const q = i / 8; pts.push([r3(q * L), 233 + (i % 2) * 4, r3(Math.min(1, q * L / 0.4, (1 - q) * L / 0.4) * 0.5)]); } return pts; })(), harmonics: [1, 0.3], gain_db: -34}, '팽이의 도는 음');
  tick('e_grav', e.grav, 262, '중력 화살표', -30);
  ev('e_fall', e.fall0, 'tone', {freq: 175, dur: r3(e.fall1 - e.fall0), wave: 'sine', attack: 0.05, release: 0.2, glide_to: 110, gain_db: -30}, '돌지 않는 팽이(잔상)가 쓰러짐 20° → 90°');
  ev('e_thud', e.fall1, 'noise', {dur: 0.18, low: 80, high: 400, attack: 0.003, release: 0.15, gain_db: -30}, '잔상 팽이가 바닥에 닿음');
  tick('e_circ', e.circ, 330, "도는 팽이 — '축으로 원을'", -31);
  // s12
  for (let y = 5000; y < PREC_YEARS; y += 5000) {
    // φ(t) = −360·smooth(q) 의 역: 해 y 에 닿는 시각
    const target = y / PREC_YEARS; let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (smooth(mid) < target) lo = mid; else hi = mid; }
    tick(`e_yr${y / 1000}k`, lerp(e.c2_0, e.c2_1, lo), 196, `해 숫자 ${fmtInt(y)}년`, -32);
  }
  ev('e_cone2', e.c2_1, 'tone', {freq: 262, dur: 0.8, wave: 'sine', attack: 0.01, release: 0.7, harmonics: [1, 0.3], gain_db: -27}, "한 바퀴 도착 — '약 2만 6천 년 · 한 바퀴'");
  ev('e_morph', e.morph0, 'whoosh', {dur: r3(e.morph1 - e.morph0), f_start: 220, f_end: 520, q: 1.5, gain_db: -32}, '축 고리가 하늘 창의 세차의 길로 펼쳐짐');
  // myth
  {
    const t0 = m.start + 0.1, t1 = m.not, pts = [], N = Math.ceil((t1 - t0) / 0.1);
    for (let i = 0; i <= N; i++) { const tt = lerp(t0, t1, i / N); pts.push([r3(tt - t0), Math.round(150 + 30 * Math.sin(TAU * (tt - m.start) / NOD.period)), r3(Math.min(1, (tt - t0) / 0.3, (t1 - tt) / 0.2) * 0.45)]); }
    ev('m_nod', t0, 'chirp', {points: pts, gain_db: -33}, '틀린 그림 — 축이 끄덕임(높이 = 기울기)');
  }
  ev('m_wrong', m.not, 'tone', {freq: 110, dur: 0.5, wave: 'tri', attack: 0.01, release: 0.4, harmonics: [1, 0.4], gain_db: -29}, "'아니라' — 틀린 그림에 ✕");
  ev('m_right', m.tagDir, 'tone', {freq: 262, dur: 0.6, wave: 'sine', attack: 0.02, release: 0.5, harmonics: [1, 0.25], gain_db: -29}, "'방향만 돈다'");
  return E;
}
