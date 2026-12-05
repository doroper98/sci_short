// 81 세차운동 — 작업자 A 의 장면: hook · sky · origin · poles · zodiac · close (PLAN.md 4절).
// 무대 하나: 하늘 창 + 시간 자 + 큰 숫자(sky.mjs). 같은 시계: plan.mjs 의 state(P, t, id) → years·hours·카메라 —
//   별·선·극 표식·세차의 길·창의 시대 색·자·큰 숫자·소리가 모두 그 값을 읽는다.
// 색: 난색 = 주인공(하늘의 북극·지나온 길·기준점·날짜 칸)·과거 쪽, 한색 = 견주는 것(옛 자리의 점선)·미래 쪽.
// 빛나는 것(lit)은 별과 태양뿐. 이름표는 한 화면에 셋까지(낱말이 말해질 때). 그림·계기·이름표는 y 1240 위.
import * as M from './model.mjs';
import * as PR from './prec.mjs';
import {PAL, so, tag, note, uText, rgba, mix, clamp, lerp, smooth, line, circle, withAlpha, fadeIn, fadeOut, win} from './kit.mjs';
import {ensureGain} from '../../pipeline/render/index.mjs';
import {
  WIN, DATA, HIP, CAMS, skyXY, starXY, poleXY, skyWindow, endWindow, drawStarsAt, drawStars, dayTrails, figure, tone,
  poleMark, dayRings, precPath, poleTrail, eclipticLine, equatorLine, equinoxMark, equinoxLon, degRuler, sunDisc,
  timeGauge, readout, eraColor, fmtYears, fmtEra, ringAt,
} from './sky.mjs';
import {plan, state, swapK, keyAt, DAY, spicaGap} from './plan.mjs';

let PP = null, PP_TL = null;
export const planOf = tl => { if (PP_TL !== tl) { PP = plan(tl); PP_TL = tl; } return PP; };
const D2R = Math.PI / 180;

/** 빛 지도에서 원 하나를 끈다(무광 덩어리가 별 위를 덮을 때). */
function unlitDisc(stage, x, y, r) {
  const g = ensureGain(stage); if (!g.dirty) return;
  const gc = g.ctx; gc.save(); gc.setTransform(g.scale, 0, 0, g.scale, 0, 0); gc.beginPath(); gc.arc(x, y, r, 0, 2 * Math.PI); gc.fillStyle = '#000'; gc.fill(); gc.restore();
}
/** 극에서 별까지의 각을 화면 글로: 3° 넘으면 정수, 아니면 소수 한 자리. */
const sepText = (hip, years) => { const s = PR.poleSep(DATA.byHip.get(hip), years); return `극에서 ${s >= 3 ? Math.round(s) : s.toFixed(1)}°`; };

// ---------------------------------------------------------------- 자(시간)
const G_POLE = {range: [-6000, 14000], ticks: [[-5000, '5천 년 전'], [0, '지금'], [5000, '5천 년 뒤'], [10000, '1만 년 뒤']]};
const G_DAY = {range: [0, 24], unit: 'h', ticks: [[0, '0시간'], [6, '6'], [12, '12'], [18, '18'], [24, '24시간']]};
const G_ORIGIN = {range: [-2400, 100], ticks: [[-2280, ''], [-2129, '기원전 129년'], [-1000, '서기 1000년'], [0, '지금']], minor: 100};
const G_ZOD = {range: [-2200, 200], ticks: [[-2000, '2천 년 전'], [-1000, '1천 년 전'], [0, '지금']], minor: 100};
const G_CLOSE = {range: [0, 27000], ticks: [[0, '지금'], [10000, '1만 년 뒤'], [20000, '2만 년 뒤'], [PR.PERIOD_YR, '한 바퀴']]};
/** 자를 바꿀 때: 옛 자가 0.3초에 걷히고 새 자가 다음 0.3초에 나타난다(눈금 글자가 겹치지 않게). → [옛 자, 새 자] */
const gaugeSwap = (t, t0) => [1 - smooth((t - t0) / 0.3), smooth((t - t0 - 0.3) / 0.3)];
function yearGauge(stage, A, G, {alpha = 1, marks = [], text = null} = {}) {
  timeGauge(stage, A.years, {...G, marks, alpha});
  readout(stage, text ?? fmtYears(A.years, A.running), {alpha, color: eraColor(A.years)});
}

// ---------------------------------------------------------------- 북쪽 하늘 한 벌(세차의 길·별자리·자취·극·별)
const NORTH_FIGS = ['umi', 'dra', 'lyr', 'cep', 'big-dipper', 'cassiopeia'];
const BOOST = [HIP.polaris, HIP.thuban, HIP.vega];
function northSky(stage, A, cam, {alpha = 1, path = 1, trail = null, ghosts = [], pole = 1, rings = 1, pulse = 0, figA = 0.42, passRings = []} = {}) {
  if (alpha <= 0.01) return;
  const c = stage.ctx, y = A.years, h = A.hours;
  withAlpha(c, alpha, () => {
    precPath(stage, cam, {alpha: path, years: y, hours: h});
    for (const k of NORTH_FIGS) figure(stage, k, y, cam, {hours: h, alpha: figA});
    dayTrails(stage, y, A.hLag, h, cam);
    if (trail) poleTrail(stage, trail[0], trail[1], cam, {years: y, hours: h, alpha: trail[2] ?? 1});
    for (const [gy, ga] of ghosts) {   // 옛 극 자리(한색 점선 고리)
      if (ga <= 0.01) continue;
      const q = skyXY(PR.poleAt(gy).unit, cam, y, h);
      withAlpha(c, ga, () => { c.setLineDash([5, 5]); c.beginPath(); c.arc(q.x, q.y, 22, 0, 2 * Math.PI); c.strokeStyle = PAL.coolHi; c.lineWidth = 2.2; c.stroke(); c.setLineDash([]); });
    }
    for (const [hip, ra] of passRings) ringAt(stage, hip, y, cam, {hours: h, r: 18, color: PAL.muted, width: 2, alpha: ra});
    dayRings(stage, y, cam, {alpha: rings});
    poleMark(stage, y, cam, {alpha: pole, size: 16 * (1 + 0.6 * pulse)});
    drawStarsAt(stage, y, h, cam, {boost: BOOST, dim: 0.85});
  });
}

// ---------------------------------------------------------------- hook (s01)
function hook(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'hook'), E = A.sc.ev, cam = A.cam;
  skyWindow(stage, A.years);
  const aGhost = smooth((A.years - 300) / 1500);
  northSky(stage, A, cam, {trail: A.years > 30 ? [0, A.years] : null, ghosts: [[0, aGhost]]});
  endWindow(stage);
  const vg = starXY(HIP.vega, A.years, cam, A.hours), pl = starXY(HIP.polaris, A.years, cam, A.hours);
  tag(stage, '직녀성', vg.x - 8, vg.y, vg.x - 120, vg.y - 4, {alpha: win(t, E.arrive, ctx.tl.sentence('s01').end - 0.2, 0.35), align: 'right', color: PAL.coolHi});   // '직녀성으로'(4.8초)가 말해질 때까지 둔다
  tag(stage, '북극성', pl.x + 8, pl.y + 4, pl.x + 110, pl.y + 36, {alpha: win(t, E.arrive, ctx.tl.sentence('s01').end - 0.2, 0.35), align: 'left'});
  yearGauge(stage, A, G_POLE);
}

// ---------------------------------------------------------------- sky (s02~s03)
const EARTH = {x: 690, y: 985, r: 46};
/** 창 아래의 작은 지구(무광): 원반 + 옅은 음영 + 적도 + 자오선(돌아감) + 축. dir = 축의 화면 방향(단위), spin = 자전 위상(라디안). */
function smallEarth(stage, a, dir, spin) {
  if (a <= 0.01) return;
  const c = stage.ctx, {x, y, r} = EARTH, ang = Math.atan2(dir[1], dir[0]) + Math.PI / 2;   // ang = 축이 위로 서도록 돌린 각
  unlitDisc(stage, x, y, r + 3);
  withAlpha(c, a, () => {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.fillStyle = '#2E4A5C'; c.fill();
    c.save(); c.clip();
    const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
    for (let k = 0; k < 4; k++) {   // 자오선 넷(앞면만): 북극 위에서 보아 반시계 = 앞면의 무늬가 왼쪽 → 오른쪽
      const ph = spin + k * Math.PI / 2, s = Math.sin(ph); if (Math.cos(ph) < 0) continue;
      c.beginPath(); c.ellipse(0, 0, Math.abs(s) * r, r, 0, 0, 2 * Math.PI); c.strokeStyle = 'rgba(160,190,205,0.45)'; c.lineWidth = 1.6;
      c.save(); c.beginPath(); c.rect(s >= 0 ? 0 : -r, -r, r, 2 * r); c.clip(); c.beginPath(); c.ellipse(0, 0, Math.abs(s) * r, r, 0, 0, 2 * Math.PI); c.stroke(); c.restore();
    }
    c.restore();
    line(c, [[-r, 0], [r, 0]], rgba(PAL.warmHi, 0.8), 2);                                   // 적도
    c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.strokeStyle = rgba(PAL.border, 1); c.lineWidth = 2; c.stroke();
    line(c, [[0, r + 16], [0, -r - 16]], PAL.ink, 3);                                          // 자전축
    c.restore();
  });
}
function sky(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'sky'), E = A.sc.ev, cam = A.cam, c = stage.ctx, tl = ctx.tl;
  const s3 = tl.sentence('s03');
  skyWindow(stage, 0);
  const pulse = Math.sin(Math.PI * clamp((t - E.touch) / 0.6)) + 0.5 * Math.sin(Math.PI * clamp((t - E.point) / 0.6));
  northSky(stage, A, cam, {path: 1 - smooth((t - A.sc.t0) / 1.0), rings: 1, pulse});
  // s03: 작은 지구의 축을 하늘까지 늘인다(난색 가는 선이 극 표식에 닿는다)
  const aE = fadeIn(t, E.earth, 0.5), q = poleXY(0, cam), dx = q.x - EARTH.x, dy = q.y - EARTH.y, d = Math.hypot(dx, dy), dir = [dx / d, dy / d];
  smallEarth(stage, aE, dir, (t - E.earth) * 2.2);
  const g = smooth((t - E.grow) / Math.max(0.3, E.touch - E.grow));
  if (aE > 0.01 && g > 0.001) {
    const x0 = EARTH.x + dir[0] * (EARTH.r + 16), y0 = EARTH.y + dir[1] * (EARTH.r + 16), L = d - EARTH.r - 16 - 26;
    withAlpha(c, aE, () => line(c, [[x0, y0], [x0 + dir[0] * L * g, y0 + dir[1] * L * g]], PAL.warm, 3));
  }
  endWindow(stage);
  // 이름표: 북극성(글자 자리는 고정, 지시선이 도는 별을 따라감), 하늘의 북극
  const pl = starXY(HIP.polaris, 0, cam, A.hours);
  tag(stage, '북극성', pl.x, pl.y, 760, 470, {alpha: win(t, E.polaris, s3.start - 0.1, 0.35), align: 'left'});
  tag(stage, '하늘의 북극', q.x - 28, q.y - 6, 300, 520, {alpha: fadeIn(t, E.touch, 0.35) * fadeOut(t, A.sc.t1 - 0.4, 0.35), align: 'right', color: PAL.warmHi});
  if (aE > 0.01) note(stage, '지구', EARTH.x + 92, EARTH.y + 10, {alpha: aE * fadeOut(t, A.sc.t1 - 0.4, 0.35), align: 'left'});
  // 자: 해 자(hook) → 하루 자로 넘김. 큰 숫자 = 자가 가리키는 시각(0~23시간, 한 바퀴 돌면 0으로)
  const [kO, k] = gaugeSwap(t, A.sc.t0);
  if (kO > 0) timeGauge(stage, 0, {...G_POLE, alpha: kO});
  const h24 = ((A.hours % DAY) / DAY) * 24;
  timeGauge(stage, h24, {...G_DAY, alpha: k});
  readout(stage, `${Math.floor(h24)}시간`, {alpha: k});
}

// ---------------------------------------------------------------- origin (s04~s06)
const VIRGO_BRIGHT = DATA.stars.filter(s => s.con === 'Vir' && s.mag < 4.2).map(s => s.hip);
function origin(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'origin'), E = A.sc.ev, cam = A.cam, c = stage.ctx, tl = ctx.tl;
  const s5 = tl.sentence('s05'), k = swapK(A.sc, t), aOut = fadeOut(t, A.sc.t1 - 0.35, 0.33);
  withAlpha(c, aOut, () => {
    const B = state(P, t, 'sky');
    skyWindow(stage, A.years, {fill: mix(tone(0), tone(A.years), k)});
    if (k < 1) northSky(stage, B, B.cam, {alpha: 1 - k, path: 0});
    withAlpha(c, k, () => {
      eclipticLine(stage, cam, 150, 260, {alpha: 0.9});
      figure(stage, 'vir', A.years, cam, {alpha: 0.45});
      // s06: 그 해의 천구 적도(밀려온 기준) — 옛 적도는 한색 점선
      const aEq = fadeIn(t, E.ref6, 0.5);
      equatorLine(stage, -2129, cam, 150, 215, {alpha: 0.6 * aEq, color: PAL.coolHi, dash: [6, 8]});
      equatorLine(stage, A.years, cam, 150, 215, {alpha: aEq});
      // 옛 기준점(150년 전의 기록)
      equinoxMark(stage, -2280, cam, 'autumnal', {ghost: true, alpha: win(t, E.old, s5.start + 0.3, 0.4)});
      // '별이 아니라': 별들에 옅은 고리 — 그대로
      for (const h of VIRGO_BRIGHT) ringAt(stage, h, A.years, cam, {r: 15, color: PAL.muted, width: 2, alpha: aSt(t, E)});
      equinoxMark(stage, A.years, cam, 'autumnal');
      const sp = M.at(DATA.byHip.get(HIP.spica), A.years).unit, spLon = PR.eclOf(sp).lon, eqLon = equinoxLon(A.years, 'autumnal');
      // 자는 스피카(황위 −2.05°)보다 약 140 px 아래 — 카메라 축척이 바뀌어도 같은 자리. 기준점이 스피카를 지날 때(1° 안)는 옅게.
      const gap = Math.abs(spicaGap(A.years)), rLat = -2.05 - 140 / (cam.scale * D2R);
      degRuler(stage, cam, spLon, eqLon, {lat: rLat, alpha: fadeIn(t, E.ref, 0.5) * smooth((gap - 0.25) / 0.6), text: `${Math.round(gap)}°`, textSide: -1, tickEvery: 1});
      drawStars(stage, A.years, cam, {boost: [HIP.spica], dim: 0.85});
    });
    endWindow(stage);
    // 이름표(셋까지)
    const sp = starXY(HIP.spica, A.years, cam), eq = skyXY(PR.eclToUnit(equinoxLon(A.years, 'autumnal'), 0), cam), old = skyXY(PR.eclToUnit(equinoxLon(-2280, 'autumnal'), 0), cam);
    const ecl = skyXY(PR.eclToUnit(219, 0), cam);
    tag(stage, '태양이 지나는 길', ecl.x, ecl.y, ecl.x + 30, ecl.y - 90, {alpha: win(t, E.ecl, E.eclEnd, 0.35) * k, align: 'center', color: PAL.muted, size: 28});
    tag(stage, '스피카 · 처녀자리', sp.x - 6, sp.y + 8, sp.x - 30, sp.y + 74, {alpha: fadeIn(t, E.spica, 0.35) * k, align: 'right'});
    tag(stage, '기준점', eq.x, eq.y - 36, eq.x, eq.y - 120, {alpha: win(t, E.ref, E.ref6 - 0.45, 0.35) * k, align: 'center', color: PAL.warmHi, sub: '추분점'});
    tag(stage, '150년 전의 기록', old.x, old.y + 36, old.x - 20, old.y + 120, {alpha: win(t, E.old + 0.2, s5.start + 0.3, 0.35), align: 'center', color: PAL.coolHi});
    tag(stage, '움직인 것은 기준', eq.x, eq.y - 36, Math.min(eq.x, 780), eq.y - 120, {alpha: fadeIn(t, E.ref6, 0.4), align: 'center', color: PAL.warmHi});
    const aH = win(t, E.hanja, E.hanjaEnd, 0.35);
    if (aH > 0.01) withAlpha(c, aH, () => {
      uText(stage, '歲差 — 해 세 · 어긋날 차', 540, 372, {size: 40, weight: 700, color: PAL.ink, align: 'center', ...so});
      uText(stage, `해마다 약 50초각 · ${Math.round(1 / PR.RATE_DEG_PER_YR)}년에 1°`, 540, 418, {size: 27, weight: 500, color: PAL.muted, align: 'center', ...so});
    });
    if (aSt(t, E) > 0.01) note(stage, '별은 그대로', 540, 1010, {alpha: aSt(t, E), size: 28});
    // 자 + 큰 숫자(연대)
    const [kO, kG] = gaugeSwap(t, A.sc.t0);
    if (kO > 0) timeGauge(stage, 0, {...G_DAY, alpha: kO});
    timeGauge(stage, A.years, {...G_ORIGIN, alpha: kG});
    const era = Math.abs(A.years) < 30 ? '지금' : Math.abs(A.years + 2280) < 2 ? '기원전 280년경' : Math.abs(A.years + 2129) < 2 ? '기원전 129년' : fmtEra(A.years, 10);
    readout(stage, era, {alpha: kG, color: eraColor(A.years)});
  });
}
const aSt = (t, E) => win(t, E.still, E.run1 + 0.6, 0.4);

// ---------------------------------------------------------------- poles (s13~s15)
function poles(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'poles'), E = A.sc.ev, cam = A.cam, c = stage.ctx;
  const aIn = fadeIn(t, A.sc.t0 + 0.05, 0.5), aOut = fadeOut(t, A.sc.t1 + 0.5, 0.3);
  skyWindow(stage, A.years);
  // 처음 0.5초: 앞 장면의 고리(난색 실선)가 이 원이다 → 점선으로
  const kRing = smooth((t - E.glow - 0.35) / 0.5);
  if (kRing < 1) withAlpha(c, 1 - kRing, () => precPath(stage, cam, {ticks: false, color: PAL.warm, width: 3.5, dash: null, years: A.years, hours: A.hours}));
  const trail = t >= E.go ? [-4550, A.years] : [0, A.years];
  const ghosts = [[0, t >= E.leave ? 0.9 : 0], [-4550, t >= E.go + 0.1 ? 0.9 : 0]];
  const passRings = [[HIP.errai, E.errai ? win(t, E.errai - 0.35, E.errai + 0.35, 0.25) : 0], [HIP.alderamin, E.alderamin ? win(t, E.alderamin - 0.35, E.alderamin + 0.35, 0.25) : 0]];
  withAlpha(c, aIn, () => northSky(stage, A, cam, {path: kRing, trail, ghosts, passRings}));
  endWindow(stage);
  // 이름표: 투반(s14) → 폴라리스(s15 '폴라리스이고') → 직녀성(s15 '직녀성이')
  const th = starXY(HIP.thuban, A.years, cam, A.hours), pl = starXY(HIP.polaris, A.years, cam, A.hours), vg = starXY(HIP.vega, A.years, cam, A.hours);
  tag(stage, '투반 · 용자리', th.x - 8, th.y + 8, 700, 650, {alpha: win(t, E.thubanTag, E.s15 + 0.2, 0.35), align: 'right', color: PAL.warmHi, sub: sepText(HIP.thuban, -4550)});
  tag(stage, '폴라리스 · 작은곰자리', pl.x + 8, pl.y - 4, 620, 340, {alpha: win(t, E.polaris - 0.2, E.vega - 0.6, 0.35), align: 'left', sub: sepText(HIP.polaris, 0)});
  tag(stage, '직녀성 · 거문고자리', vg.x + 8, vg.y + 4, 600, 1000, {alpha: fadeIn(t, E.vega, 0.35) * aOut, align: 'left', color: PAL.coolHi, sub: sepText(HIP.vega, 11700)});
  const aG = fadeIn(t, A.sc.t0 + 0.1, 0.45);
  yearGauge(stage, A, G_POLE, {alpha: aG, marks: t >= E.thuban ? [[-4550, PAL.warmHi]] : []});
}

// ---------------------------------------------------------------- zodiac (s16)
const ARI = [HIP.hamal, HIP.sheratan, 8832, 13209], PSC = [HIP.alrescha, HIP.psc_eps, HIP.psc_gam, 118268, 7097];
const CELL_LAT = 10.5;
/** 날짜 칸 하나(황경 lon0 → lon0+30, 황위 ±CELL_LAT): 무광 테두리, hl 이면 난색 옅은 칠. ghost = 한색 점선. */
function cell(stage, cam, lon0, {alpha = 1, hl = false, ghost = false} = {}) {
  if (alpha <= 0.01) return;
  const c = stage.ctx, pts = [];
  for (let l = lon0; l <= lon0 + 30 + 1e-9; l += 1) pts.push(skyXY(PR.eclToUnit(l, CELL_LAT), cam));
  for (let l = lon0 + 30; l >= lon0 - 1e-9; l -= 1) pts.push(skyXY(PR.eclToUnit(l, -CELL_LAT), cam));
  withAlpha(c, alpha, () => {
    c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath();
    if (hl) { c.fillStyle = rgba(PAL.warm, 0.13); c.fill(); }
    if (ghost) c.setLineDash([8, 7]);
    c.strokeStyle = ghost ? PAL.coolHi : hl ? PAL.warm : rgba(PAL.muted, 0.6); c.lineWidth = hl || ghost ? 2.5 : 1.6; c.stroke(); c.setLineDash([]);
  });
}
function zodiac(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'zodiac'), E = A.sc.ev, cam = A.cam, c = stage.ctx;
  const k = swapK(A.sc, t), aOut = fadeOut(t, A.sc.t1 - 0.35, 0.33);
  withAlpha(c, aOut, () => {
    const B = state(P, t, 'poles');
    skyWindow(stage, A.years, {fill: mix(tone(B.years), tone(A.years), k)});
    if (k < 1) northSky(stage, B, B.cam, {alpha: 1 - k});
    const v = equinoxLon(A.years, 'vernal'), v0 = equinoxLon(-2000, 'vernal');
    const vv = v > 180 ? v - 360 : v;   // 지금의 춘분점은 J2000 황경 0(=360)
    withAlpha(c, k, () => {
      eclipticLine(stage, cam, -25, 75, {alpha: 0.9});
      for (const j of [-1, 1, 2]) cell(stage, cam, vv + 30 * j, {alpha: 0.8});
      cell(stage, cam, v0, {ghost: true, alpha: fadeIn(t, E.go + 0.3, 0.5)});
      cell(stage, cam, vv, {hl: true});
      equinoxMark(stage, A.years, cam, 'vernal', {tick: 0, size: 10});
      figure(stage, 'ari', A.years, cam, {alpha: 0.6});
      figure(stage, 'psc', A.years, cam, {alpha: 0.6});
      // 밀린 각과 한 칸(같은 자) — 도착한 뒤
      degRuler(stage, cam, 0, v0, {lat: -17, alpha: fadeIn(t, E.shift, 0.5), text: `밀린 각 ${Math.round(v0)}°`, textAt: 'east', color: PAL.warmHi});
      degRuler(stage, cam, 0, 30, {lat: -21.5, alpha: fadeIn(t, E.cell, 0.5), text: '한 칸 30°', textAt: 'east', color: PAL.ink});
      drawStars(stage, A.years, cam, {boost: [...ARI, ...PSC], dim: 0.85});
      const sun = skyXY(PR.eclToUnit(vv + 15, 0), cam);
      sunDisc(stage, sun.x, sun.y, {r: 17});
    });
    endWindow(stage);
    // 이름표(셋): 날짜 칸의 날짜 · 양자리 · 물고기자리
    const top = skyXY(PR.eclToUnit(vv + 15, CELL_LAT + 2.6), cam);
    withAlpha(c, k, () => uText(stage, '3월 21일 ~ 4월 19일', top.x, top.y, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', ...so}));
    const ari = skyXY(PR.eclToUnit(38, -13.5), cam), psc = skyXY(PR.eclToUnit(8, -13.5), cam);
    withAlpha(c, fadeIn(t, E.ari, 0.4) * k, () => uText(stage, '양자리', ari.x, ari.y, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so}));
    withAlpha(c, fadeIn(t, E.psc, 0.4) * k, () => uText(stage, '물고기자리', psc.x, psc.y, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so}));
    const [kO, kG] = gaugeSwap(t, A.sc.t0);
    if (kO > 0) timeGauge(stage, B.years, {...G_POLE, alpha: kO});
    timeGauge(stage, A.years, {...G_ZOD, alpha: kG});
    readout(stage, fmtYears(A.years, A.running), {alpha: kG, color: eraColor(A.years)});
  });
}

// ---------------------------------------------------------------- close (s18)
function close(stage, t, p, ctx) {
  const P = planOf(ctx.tl), A = state(P, t, 'close'), E = A.sc.ev, cam = A.cam;
  const aIn = fadeIn(t, A.sc.t0, 0.4);
  withAlpha(stage.ctx, aIn, () => {
    skyWindow(stage, A.years);
    northSky(stage, A, cam, {trail: A.years > 30 ? [0, A.years] : null});
    endWindow(stage);
    const done = t >= E.arrive;
    yearGauge(stage, A, G_CLOSE, {text: done ? '2만 6천 년 뒤 · 한 바퀴' : null});
  });
}

export const scenesA = {hook, sky, origin, poles, zodiac, close};

/** 머리글(PLAN 5절) — {장면: [[시각, 키커, 제목], …]} */
export function titlesA(tl) {
  const S = id => tl.sentence(id).start - 0.3;
  const K = {s: '북쪽 하늘 · 지금', o: '2천여 년 전의 발견', p: '축이 가리키는 곳', z: '같은 날, 태양이 있는 별자리'};
  return {
    hook: [[0, '실제 별의 자리와 세차 모형으로 계산', '1만 2천 년 뒤엔 왜 북극성이 바뀔까?']],
    sky: [[tl.scene('sky').start, K.s, '별들은 한 점을 중심으로 돈다'], [S('s03'), K.s, '그 점이 하늘의 북극']],
    origin: [[tl.scene('origin').start, K.o, '150년 사이에 2° 밀린 별'], [S('s05'), K.o, '세차 = 해마다 생기는 차이'], [S('s06'), K.o, '움직인 것은 기준']],
    poles: [[tl.scene('poles').start, K.p, '하늘의 북극이 옮겨 간다'], [S('s14'), K.p, '4천5백 년 전의 북극성, 투반'], [S('s15'), K.p, '지금 폴라리스, 다음은 직녀성']],
    zodiac: [[tl.scene('zodiac').start, K.z, '운세의 날짜 칸이 한 칸쯤 어긋났다']],
    close: [],
  };
}
