// 80 별자리는 수만 년 뒤 어떻게 변할까 — 작업자 A 의 장면: hook · origin · axis · future · close (PLAN.md 4절).
// 무대 하나: 하늘 창 + 시간 자 + 큰 숫자(sky.mjs). 같은 시계: plan.mjs 의 state(P, t) → years·카메라 — 별·선·자취·창의 시대 색·시간 자·큰 숫자·소리가 모두 그 값을 읽는다.
// 색: 난색 = 주인공·함께 가는 무리·과거 쪽, 한색 = 견주는 것(두베·알카이드, 지금 모양의 점선 잔상)·미래 쪽. 빛나는 것은 별과 자취의 머리뿐.
// 이름표는 한 화면에 셋까지(낱말이 말해질 때). 그림·계기·이름표는 y 1240 위.
import * as M from './model.mjs';
import {PAL, so, tag, note, uText, unlitRect, rgba, mix, clamp, lerp, smooth, line, circle, withAlpha, fadeIn, fadeOut, win} from './kit.mjs';
import {
  WIN, DATA, CAMS, HIP, GROUP, DIPPER, FEAT, camZoom, skyXY, starXY, skyWindow, endWindow, drawStars, drawStar, figure, ghost, trails, arrows,
  timeGauge, yearReadout, ringAt, handleAngle, groupColor, tone, winPath,
} from './sky.mjs';
import {plan, state, swapK} from './plan.mjs';

let PP = null, PP_TL = null;
export const planOf = tl => { if (PP_TL !== tl) { PP = plan(tl); PP_TL = tl; } return PP; };

const D2R = Math.PI / 180;
const ORION = FEAT.orion.stars.map(s => s.hip);
const warmOnly = () => PAL.warm, coolOnly = () => PAL.cool;

/** 북두칠성(또는 오리온) 한 벌: 별 → 자취 → 잔상 → 선. 창 안에서 부른다. */
function constellation(stage, key, years, cam, {alpha = 1, ghostA = null, trailA = 0.85, lineCol = PAL.line} = {}) {
  if (alpha <= 0.01) return;
  const hips = key === 'orion' ? ORION : DIPPER, colorOf = key === 'orion' ? coolOnly : groupColor;
  withAlpha(stage.ctx, alpha, () => {
    const ga = ghostA ?? 0.75 * smooth((Math.abs(years) - 1500) / 6000);
    ghost(stage, key, cam, {alpha: ga});
    trails(stage, hips, 0, years, cam, {colorOf, alpha: trailA, width: 5});
    figure(stage, key, years, cam, {color: lineCol, width: 3.2});
  });
}
/** 하늘(창 안의 별 전부) — 북두칠성·주인공 별은 조금 크게. */
function sky(stage, years, cam, {boost = DIPPER, alpha = 1} = {}) {
  drawStars(stage, years, cam, {boost, dim: 0.8, alpha});
}
/** 창 아래 계기: 시간 자 + 큰 숫자. */
function gauge(stage, A, {emph = 0, text = null} = {}) {
  timeGauge(stage, A.years, {emph});
  yearReadout(stage, A.years, {running: A.running, text});
}

// ---------------------------------------------------------------- hook (s01)
function hook(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'hook');
  skyWindow(stage, A.years);
  sky(stage, A.years, A.cam);
  constellation(stage, 'big-dipper', A.years, A.cam);
  endWindow(stage);
  gauge(stage, A);
}

// ---------------------------------------------------------------- origin (s02~s04)
const LOUPE = {x: 250, y: 610, r: 150, zoom: 6};
function loupe(stage, t, A, E, a) {
  if (a <= 0.01) return;
  const c = stage.ctx, ar = DATA.byHip.get(HIP.arcturus), cam = A.cam;
  const Pn = starXY(ar, A.years, cam);
  // 확대 카메라: 1,850년 자취의 가운데를 중심으로, 같은 투영·6배 축척(자를 같이 늘린다)
  const mid = M.radecOf([0, 1, 2].map(i => M.at(ar, -925).unit[i]));
  const lc = {center: mid, scale: cam.scale * LOUPE.zoom, cx: LOUPE.x, cy: LOUPE.y, rotate: cam.rotate || 0};
  const q0 = starXY(ar, -1850, lc), qn = starXY(ar, A.years, lc);
  withAlpha(c, a, () => {
    // 연결 표시: 하늘의 아르크투루스 둘레 작은 원 → 돋보기
    c.beginPath(); c.arc(Pn.x, Pn.y, 16, 0, 2 * Math.PI); c.strokeStyle = rgba(PAL.ink, 0.8); c.lineWidth = 2; c.stroke();
    const dx = LOUPE.x - Pn.x, dy = LOUPE.y - Pn.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
    line(c, [[Pn.x + ux * 16, Pn.y + uy * 16], [LOUPE.x - ux * LOUPE.r, LOUPE.y - uy * LOUPE.r]], rgba(PAL.ink, 0.5), 2, {dash: [6, 6]});
    // 돋보기 판
    c.save(); c.beginPath(); c.arc(LOUPE.x, LOUPE.y, LOUPE.r, 0, 2 * Math.PI); c.fillStyle = mix(tone(A.years), '#000000', 0.25); c.fill(); c.clip();
    // 보름달 지름 자(같은 축척): 31.1′
    const moon = 31.1 / 60 * D2R * lc.scale, my = LOUPE.y + 92, mx0 = LOUPE.x - moon / 2;
    line(c, [[mx0, my - 7], [mx0, my], [mx0 + moon, my], [mx0 + moon, my - 7]], PAL.muted, 2.5, {cap: 'butt'});
    // 1,850년 전 자리(점선 원) → 지금까지의 자취
    c.setLineDash([5, 5]); c.beginPath(); c.arc(q0.x, q0.y, 11, 0, 2 * Math.PI); c.strokeStyle = PAL.warmHi; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
    if (A.years > -1849) line(c, [[q0.x, q0.y], [qn.x, qn.y]], rgba(PAL.warm, 0.85), 4);
    c.restore();
    drawStar(stage, qn.x, qn.y, ar.mag, {ci: ar.ci, scale: 1.1});
    c.beginPath(); c.arc(LOUPE.x, LOUPE.y, LOUPE.r, 0, 2 * Math.PI); c.strokeStyle = PAL.border; c.lineWidth = 3; c.stroke();
    unlitRect(stage, LOUPE.x - 140, my + 12, 280, 34);
    stage.text('보름달 지름', LOUPE.x, my + 28, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...so});
  });
}
function origin(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'origin'), E = A.sc.ev, tl = ctx.tl, s3 = tl.sentence('s03'), s4 = tl.sentence('s04');
  const c = stage.ctx, cam = A.cam;
  skyWindow(stage, A.years);
  sky(stage, A.years, cam, {boost: [...DIPPER, HIP.arcturus]});
  // s02: 2천 년 전의 선(난색 옅게)이 지금의 선과 거의 겹친다
  const aOld = win(t, E.old, s3.start - 0.2, 0.5);
  figure(stage, 'big-dipper', -2000, cam, {color: PAL.warmHi, width: 7, alpha: 0.35 * aOld});
  figure(stage, 'big-dipper', A.years, cam, {color: PAL.line, width: 3});
  // s04: 별마다 제 길 — 밝은 별의 화살표(무채색, 앞으로 1만 년)
  const aEach = fadeIn(t, E.each, 0.8);
  if (aEach > 0.01) {
    const bright = DATA.stars.filter(s => s.mag < 3.2 && s.hip !== HIP.arcturus).map(s => s.hip)
      .filter(h => { const q = starXY(h, 0, cam); return q.front && q.x > WIN.x && q.x < WIN.x + WIN.w && q.y > WIN.y && q.y < WIN.y + WIN.h; });
    arrows(stage, bright, A.years, cam, {span: 30000, colorOf: () => PAL.grey, alpha: 0.9 * aEach, grow: smooth((t - E.each) / 1.2), width: 3});
  }
  arrows(stage, [HIP.arcturus], A.years, cam, {span: 10000, colorOf: warmOnly, grow: smooth((t - E.arrow) / 1.4), width: 4.5});
  endWindow(stage);
  // 돋보기(s03 의 '핼리는' 부터 s04 시작까지)
  loupe(stage, t, A, E, win(t, E.loupe, s4.start + 0.3, 0.45));
  // 이름표(셋까지): 아르크투루스, 핼리 · 18세기 초 / 고유 운동
  const ar = starXY(HIP.arcturus, A.years, cam);
  const aEnd = fadeOut(t, s4.end - 0.25, 0.35);   // 끝의 구도 이동(arc → dipper) 전에 이름표와 화살표를 걷는다 — 창 밖으로 끌려 나가지 않게
  tag(stage, '아르크투루스', ar.x + 8, ar.y - 8, ar.x + 70, ar.y - 70, {alpha: fadeIn(t, E.halley, 0.4) * aEnd, align: 'left'});
  const aH = win(t, E.halley + 0.4, s4.start, 0.4);
  if (aH > 0.01) withAlpha(c, aH, () => {
    uText(stage, '1718년 · 핼리', LOUPE.x + 20, 350, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so});
    uText(stage, '옛 기록의 자리에서 벗어났다고 발표', LOUPE.x + 20, 388, {size: 24, weight: 500, color: PAL.muted, align: 'center', ...so});
  });
  const aN = win(t, E.replayEnd - 0.2, s4.start + 0.3, 0.4);
  if (aN > 0.01) note(stage, '약 1,850년에 70′ — 보름달 지름의 두 배 남짓', LOUPE.x + 10, LOUPE.y + LOUPE.r + 36, {alpha: aN, size: 24, align: 'left'});
  const tip = starXY(HIP.arcturus, A.years + 10000 * smooth((t - E.arrow) / 1.4), cam);
  tag(stage, '고유 운동', tip.x + 4, tip.y, tip.x + 180, tip.y - 6, {alpha: fadeIn(t, E.proper, 0.4) * aEnd, color: PAL.warmHi, align: 'left', sub: 'proper motion — proprius(제 것)'});
  gauge(stage, A);
}

// ---------------------------------------------------------------- axis (s13~s14)
function poleCircle(stage, cam, years, a, aCircle = a) {
  if (a <= 0.01) return;
  const c = stage.ctx, pts = [];
  for (let y = 0; y <= M.PRECESSION_PERIOD_YR + 1; y += 300) { const q = skyXY(M.poleAt(y).unit, cam); pts.push([q.x, q.y]); }
  withAlpha(c, a, () => {
    if (aCircle > 0.01) line(c, pts, rgba(PAL.coolHi, 0.6 * aCircle), 2, {dash: [4, 9]});
    if (years > 50) { const tr = []; for (let y = 0; y <= years; y += 200) { const q = skyXY(M.poleAt(y).unit, cam); tr.push([q.x, q.y]); } const q = skyXY(M.poleAt(years).unit, cam); tr.push([q.x, q.y]); line(c, tr, PAL.cool, 4); }
    const q = skyXY(M.poleAt(years).unit, cam);
    line(c, [[q.x - 16, q.y], [q.x + 16, q.y]], PAL.ink, 3); line(c, [[q.x, q.y - 16], [q.x, q.y + 16]], PAL.ink, 3);
    c.beginPath(); c.arc(q.x, q.y, 24, 0, 2 * Math.PI); c.strokeStyle = rgba(PAL.ink, 0.6); c.lineWidth = 2; c.stroke();
  });
}
/** 밤하늘이 도는 중심(poleAt(years)) 둘레의 별 자취: 지금 자리에서 phi(도)만큼 거슬러 간 원호(무광, 옛 끝이 옅다). 하늘이 도는 쪽은 화면에서 반시계. */
const rotAbout = (u, k, th) => { const c = Math.cos(th), s = Math.sin(th), d = u[0] * k[0] + u[1] * k[1] + u[2] * k[2];
  const x = [k[1] * u[2] - k[2] * u[1], k[2] * u[0] - k[0] * u[2], k[0] * u[1] - k[1] * u[0]]; return [0, 1, 2].map(i => u[i] * c + x[i] * s + k[i] * d * (1 - c)); };
const TRAIL_STARS = DATA.stars.filter(s => s.mag < 4.3);
function diurnal(stage, years, cam, phi, a) {
  if (a <= 0.01 || phi < 0.3) return;
  const c = stage.ctx, k = M.poleAt(years).unit, n = Math.max(3, Math.ceil(phi / 2));
  withAlpha(c, a, () => {
    for (const st of TRAIL_STARS) {
      const u = M.at(st, years).unit, now = skyXY(u, cam);
      if (!now.front || now.x < WIN.x - 60 || now.x > WIN.x + WIN.w + 60 || now.y < WIN.y - 60 || now.y > WIN.y + WIN.h + 60) continue;
      let prev = now; const w = clamp(3.2 - 0.5 * st.mag, 1.2, 3);
      for (let i = 1; i <= n; i++) {
        const q = skyXY(rotAbout(u, k, phi * D2R * i / n), cam);
        line(c, [[prev.x, prev.y], [q.x, q.y]], rgba(PAL.muted, 0.6 * (1 - (i - 0.5) / n)), w, {cap: 'butt'});
        prev = q;
      }
    }
  });
}
function axis(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'axis'), E = A.sc.ev, cam = A.cam, c = stage.ctx;
  skyWindow(stage, A.years);
  sky(stage, A.years, cam, {boost: [...DIPPER, HIP.polaris, HIP.vega]});
  // s13: 2천 년 전·뒤의 선이 지금 선과 겹친다(수천 년에는 모양 그대로)
  const aG = win(t, E.ghosts, E.sky, 0.5);
  figure(stage, 'big-dipper', -2000, cam, {color: PAL.warmHi, width: 9, alpha: 0.45 * aG});
  figure(stage, 'big-dipper', 2000, cam, {color: PAL.coolHi, width: 9, alpha: 0.45 * aG});
  // 밤하늘이 도는 중심 둘레의 별 자취(2시간 = 30°), 중심 표식, 그 중심이 옮겨 가는 원(세차)
  diurnal(stage, A.years, cam, 30 * smooth((t - E.trails) / 1.6), fadeIn(t, E.trails, 0.4));
  figure(stage, 'big-dipper', A.years, cam, {color: PAL.line, width: 3});
  poleCircle(stage, cam, A.years, fadeIn(t, E.trails, 0.6), fadeIn(t, E.circle, 0.8));
  endWindow(stage);
  const pol = starXY(HIP.polaris, A.years, cam), vg = starXY(HIP.vega, A.years, cam), q = skyXY(M.poleAt(A.years).unit, cam);
  tag(stage, '북극성', pol.x + 6, pol.y + 6, pol.x + 60, pol.y + 70, {alpha: fadeIn(t, E.polaris, 0.4), align: 'left'});
  tag(stage, '밤하늘이 도는 중심', q.x + 18, q.y - 18, q.x + 60, q.y - 80, {alpha: fadeIn(t, E.center, 0.4), align: 'left', sub: '별 자취: 2시간 동안'});
  tag(stage, '직녀성', vg.x - 6, vg.y + 8, vg.x - 50, vg.y + 84, {alpha: fadeIn(t, E.vega, 0.4), align: 'center'});
  gauge(stage, A);
}

// ---------------------------------------------------------------- future (s15~s19)
function bentAngle(stage, years, cam, a) {
  if (a <= 0.01) return;
  const c = stage.ctx, m = starXY(HIP.mizar, years, cam), k0 = starXY(HIP.alkaid, 0, cam), m0 = starXY(HIP.mizar, 0, cam), k1 = starXY(HIP.alkaid, years, cam);
  const a0 = Math.atan2(k0.y - m0.y, k0.x - m0.x), a1 = Math.atan2(k1.y - m.y, k1.x - m.x), L = 170;
  withAlpha(c, a, () => {
    line(c, [[m.x, m.y], [m.x + L * Math.cos(a0), m.y + L * Math.sin(a0)]], PAL.coolHi, 2.5, {dash: [8, 7]});
    c.beginPath(); c.arc(m.x, m.y, 95, Math.min(a0, a1), Math.max(a0, a1)); c.strokeStyle = PAL.ink; c.lineWidth = 3; c.stroke();
  });
  const deg = Math.round(Math.abs(a1 - a0) / D2R / 5) * 5;
  const ax = m.x + 95 * Math.cos((a0 + a1) / 2), ay = m.y + 95 * Math.sin((a0 + a1) / 2);
  tag(stage, `손잡이 끝 약 ${deg}° 꺾임`, ax, ay, clamp(ax + 60, 240, 840), Math.min(ay + 120, 1010), {alpha: a, align: 'center', color: PAL.ink});
}
function dipperView(stage, t, A, E, cam, alpha) {
  const c = stage.ctx;
  withAlpha(c, alpha, () => {
    sky(stage, A.years, cam);
    const aAr = win(t, E.arrows, E.fifty - 0.4, 0.5);
    constellation(stage, 'big-dipper', A.years, cam);
    arrows(stage, DIPPER, A.years, cam, {span: 50000, alpha: 0.95 * aAr, grow: smooth((t - E.arrows) / 1.2), width: 4});
    const aF = win(t, E.five, E.fifty - 0.2, 0.4), aT = win(t, E.two, E.fifty - 0.2, 0.4);
    for (const h of GROUP.five) ringAt(stage, h, A.years, cam, {r: 20, color: PAL.warmHi, alpha: aF, width: 2.5});
    for (const h of GROUP.two) ringAt(stage, h, A.years, cam, {r: 20, color: PAL.coolHi, alpha: aT, width: 2.5});
  });
}
function future(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'future'), E = A.sc.ev, c = stage.ctx;
  const sw = swapK(A.sc, t), prev = sw.from ? state(P, sw.at - 1e-3, 'future') : null;
  skyWindow(stage, A.years);
  const draw = (view, cam, al) => {
    if (view === 'orion') {
      withAlpha(c, al, () => { sky(stage, A.years, cam, {boost: ORION}); constellation(stage, 'orion', A.years, cam, {ghostA: 0.7}); });
    } else dipperView(stage, t, A, E, cam, al);
  };
  if (prev) draw(prev.view === 'orion' ? 'orion' : sw.from, prev.cam, 1 - sw.k);
  draw(A.view, A.cam, prev ? sw.k : 1);
  endWindow(stage);
  const cam = A.cam;
  if (A.view !== 'orion') {
    const ab = win(t, E.fifty + 0.15, E.hold + 0.15, 0.35);
    bentAngle(stage, A.years, cam, ab);
    // 이름표(셋): 함께 가는 다섯 / 두베 / 알카이드
    const cen = starXY(HIP.alioth, A.years, cam);
    tag(stage, '함께 가는 다섯', cen.x, cen.y + 20, cen.x + 20, cen.y + 140, {alpha: win(t, E.five + 0.1, E.fifty - 0.3, 0.4), color: PAL.warmHi, align: 'center'});
    const du = starXY(HIP.dubhe, A.years, cam), al = starXY(HIP.alkaid, A.years, cam);
    const aT = win(t, E.two + 0.1, E.fifty - 0.3, 0.4);
    tag(stage, '두베', du.x + 14, du.y - 10, du.x + 60, du.y - 70, {alpha: aT, color: PAL.coolHi, align: 'left'});
    tag(stage, '알카이드', al.x - 14, al.y + 10, al.x - 40, al.y + 90, {alpha: aT, color: PAL.coolHi, align: 'center'});
  } else {
    const be = starXY(HIP.betelgeuse, A.years, cam);
    tag(stage, '오리온자리', be.x + 14, be.y - 10, be.x + 90, be.y - 80, {alpha: win(t, E.orionTag, E.dipper - 0.2, 0.4), align: 'left', sub: '별들이 250광년보다 멀다'});
  }
  gauge(stage, A, {emph: win(t, A.sc.t0 + 0.2, E.five, 0.5)});
}

// ---------------------------------------------------------------- close (s20)
function close(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'close');
  skyWindow(stage, A.years);
  sky(stage, A.years, A.cam);
  constellation(stage, 'big-dipper', A.years, A.cam);
  endWindow(stage);
  gauge(stage, A);
}

export const scenesA = {hook, origin, axis, future, close};

/** 머리글(PLAN 5절) — {장면: [[시각, 키커, 제목], …]} */
export function titlesA(tl) {
  const S = id => tl.sentence(id).start - 0.3;
  const K = {o: '옛 기록과 견주면', a: '수천 년 사이에는', f: '수만 년이 지나면'};
  return {
    hook: [[0, '실제 별의 자리와 움직임으로 계산', '10만 년 뒤에도 국자 모양일까?']],
    origin: [[tl.scene('origin').start, K.o, '2천 년으로는 거의 그대로'], [S('s03'), K.o, '그런데 움직인 별이 있다'], [S('s04'), K.o, '고유 운동']],
    axis: [[tl.scene('axis').start, K.a, '모양이 아니라 도는 중심이 바뀐다'], [S('s14'), K.a, '자전축이 팽이처럼 원을 그린다']],
    future: [[tl.scene('future').start, K.f, '고유 운동이 쌓이면'], [S('s16'), K.f, '다섯은 함께, 둘은 반대로'], [S('s17'), K.f, '5만 년 뒤, 10만 년 뒤'], [S('s18'), K.f, '먼 별들은 자리가 거의 그대로'], [S('s19'), K.f, '10만 년 전의 북두칠성']],
    close: [],
  };
}
