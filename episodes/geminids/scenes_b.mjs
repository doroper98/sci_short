// 95 쌍둥이자리 유성우 — 작업자 B 의 장면: history(s05~s07) · essence(s08) · path(s09~s11) · cross(s12~s13) · close(s24).
// PLAN.md 4절(각 장면)·3절(시간 배율)·5절(머리글)·7절(소리).
//
// 내보내는 것: scenesB = {history, essence, path, cross, close}, titlesB(tl), soundsB(tl).
// 장면은 y 430~1240 안의 그림·계기·칩·큰 숫자만 그린다(바탕·머리글·자막·진행 막대·맺음 글·질감 층은 scenes.mjs 의 overlays 와 render.mjs).
// 같은 시계: 모든 사건 시각은 sched(tl) 이 타임라인의 문장·낱말(tts 표기) 시각에서 한 번 계산하고, 화면과 소리(soundsB)가 같은 표를 읽는다.
// 궤도의 날짜 J(t) 도 sched 의 식 하나로만 정한다 — 지구·파에톤·먼지·계기·칩이 모두 같은 J 를 읽는다.
// 빛나는 것(lit): 태양, 지구 위의 불빛(먼지가 공기에 닿은 것), history 왼쪽 칸의 작은 별·별똥별. 나머지(먼지·지구·파에톤·길·면·고리·계기·글자)는 무광.
//
// 단순화(README 로 옮길 것):
//  - history s06 의 '위성 사진 두 장'은 모형이다(실제 IRAS 사진이 아니라 깜빡임 비교의 원리를 보인 그림). 별 14개·움직인 거리 60 px 는 그림용.
//  - essence·cross·close 의 지구 위 불빛은 띠를 지나는 동안의 세기를 보인다. 빨리 감기에서는 띠의 한가운데(반나절)가 한두 프레임이라
//    essence 는 세기를 √(ZHR/150) 로 그리고, cross s12·close(1초에 넉 달 안팎)는 스치는 순간 앞뒤 0.3초에 불빛을 켠다(세기의 시간 모양이 아니라 '스칠 때 켜진다').
//  - cross s13 의 확대 무대는 2D 도식이다: 가로 = 날짜(1일 = 45 px), 먼지 점의 날짜 분포 = model.zhrCurve, 지구 크기는 과장.
import * as M from './model.mjs';
import {
  PAL, so, fadeIn, fadeOut, win, unlitRect, uText, chip, bigNumber, panel,
  rgba, mix, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, starDot, meteorTrail, earthBall,
} from './kit.mjs';
import {CAM, orbitScene, projZ, earthSparks, RADIANT_DIR} from './orbit.mjs';

const CHIP_BL = [250, 1196], CHIP_TOP = [540, 452];
const YEAR_D = 365.256;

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
const KMONTH = {2: '두 달', 3: '석 달', 4: '넉 달', 5: '다섯 달', 6: '여섯 달'};
const monthsWord = daysPerSec => KMONTH[Math.round(daysPerSec / 30.44)] || `${Math.round(daysPerSec)}일`;

export function sched(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const S = id => tl.sentence(id), w = (id, word, f) => wordAt(tl, id, word, f), sc = id => tl.scene(id);
  // ---------------- history ----------------
  const h = {start: sc('history').start, end: sc('history').end, s05: S('s05'), s06: S('s06'), s07: S('s07')};
  h.sweep0 = w('s05', '백 년 넘께', 0.65); h.sweep1 = h.sweep0 + 2.2;
  h.blink0 = h.s06.start; h.photo = w('s06', '사진에서', 0.45); h.diam = w('s06', '지름', 0.6);
  h.orb0 = h.s07.start; h.orb1 = h.orb0 + 0.4;
  h.pha = w('s07', '파에톤이고', 0.2); h.draw0 = w('s07', '태양을', 0.45); h.draw1 = h.draw0 + 1.2; h.same = w('s07', '같았습니다', 0.85);
  h.J = t => M.PEAK_JD + 80 * (t - h.orb0);                                           // 2026-12-14 에서 1초 = 80일
  // ---------------- essence ----------------
  const e = {start: sc('essence').start, end: sc('essence').end, s08: S('s08')};
  e.tx = w('s08', '가로지를', 0.6);
  e.J = t => M.PEAK_JD + 8 * (t - e.tx);                                               // 1초 = 8일, '가로지를'에 극대
  e.enter = e.J(e.start) < M.ACTIVE.from ? e.start + (M.ACTIVE.from - e.J(e.start)) / 8 : e.start;   // 지구가 띠(활동 기간)에 들어서는 때
  // ---------------- path ----------------
  const p = {start: sc('path').start, end: sc('path').end, s09: S('s09'), s10: S('s10'), s11: S('s11')};
  p.J0 = 2461285.6164 - M.PHAETHON.period / 2;                                         // 파에톤이 먼 끝에 있는 날
  p.J = t => p.J0 + 80 * (t - p.start);                                                // 1초 = 80일
  p.lapDone = p.start + 524 / 80;                                                      // 한 바퀴(523.7일 → 524일)를 다 돈 때 — 숫자가 멈춤(6.55초)
  p.band = w('s09', '띠처럼', 0.3);
  p.merc = w('s10', '수성보다', 0.3); p.mars = w('s10', '화성', 0.3);
  p.tilt0 = p.s11.start + 0.2; p.tilt1 = p.tilt0 + 1.6;
  p.deg = w('s11', '이십이도', 0.4); p.two = w('s11', '두 곳', 0.5); p.one = w('s11', '한 곳만', 0.5);
  // ---------------- cross ----------------
  const c = {start: sc('cross').start, end: sc('cross').end, s12: S('s12'), s13: S('s13')};
  c.back0 = c.start; c.back1 = c.start + 1.0;                                           // 눕힌 눈 → 위에서
  c.T1 = w('s12', '십이월 십사일', 0.6); c.T2 = c.s12.end + 0.6;
  c.lap = clamp(c.T2 - c.T1, 2.2, 3.4); c.T2 = c.T1 + c.lap;
  c.J = t => M.PEAK_JD + YEAR_D * (t - c.T1) / c.lap;
  c.rate = YEAR_D / c.lap;                                                              // 하루/초
  c.z0 = c.s13.start - 0.25; c.z1 = c.z0 + 0.5;                                         // 고리가 화면 전체로
  c.D = c.s13.end + 0.9 - c.s13.start;
  c.d = t => -11 + 18 * (t - c.s13.start + 0.2) / c.D;                                  // 확대 무대의 날(극대에서)
  c.dRate = 18 / c.D;
  c.tPeak = c.s13.start - 0.2 + 11 * c.D / 18;                                          // d = 0
  c.half = w('s13', '보름 남짓', 0.3); c.core = w('s13', '하루의', 0.3);
  // ---------------- close ----------------
  const z = {start: sc('close').start, end: sc('close').end, s24: S('s24')};
  z.tx = w('s24', '가로지를', 0.6);
  z.J = t => M.PEAK_JD + 120 * (t - z.tx);                                              // 1초 = 120일
  z.passes = [];
  for (let k = -3; k <= 1; k++) { const tt = z.tx + k * YEAR_D / 120; if (tt > z.start - 0.2 && tt < z.end - 0.4) z.passes.push(tt); }
  const R = {h, e, p, c, z};
  CACHE.set(tl, R);
  return R;
}

// =====================================================================================================
// 작은 도구
// =====================================================================================================
const bump = (t, t0, d) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
const ringM = (c, x, y, r, w = 3, col = PAL.line, a = 1) => withAlpha(c, a, () => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = col; c.lineWidth = w; c.stroke(); });
/** 바뀌는 칩: list = [[시각, 글], …] 0.3초에 걸쳐 넘김 */
function chipList(stage, t, list, at, a = 1) {
  let k = -1; for (let i = 0; i < list.length; i++) if (t >= list[i][0]) k = i;
  if (k < 0) return;
  const q = smooth((t - list[k][0]) / 0.3);
  if (k > 0 && q < 1) chip(stage, list[k - 1][1], at[0], at[1], {alpha: a * (1 - q)});
  chip(stage, list[k][1], at[0], at[1], {alpha: a * (k > 0 ? q : 1)});
}
/**
 * 바탕 판이 있는 이름표(먼지 점 위에서도 읽히게). (ax, ay) = 대상, (lx, ly) = 글자 자리(align 기준점, 첫 줄 baseline).
 * 지시선은 대상의 점에서 글자 판의 가장자리(대상 쪽)까지만 긋는다 — 글자 위를 지나지 않는다.
 */
function btag(stage, s, ax, ay, lx, ly, a, o = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, size = o.size || 30, al = o.align || (lx >= ax ? 'left' : 'right'), col = o.color || PAL.ink, ss = Math.max(26, size - 5);
  const wd = Math.max(stage.measure(s, {size, weight: 700}), o.sub ? stage.measure(o.sub, {size: ss, weight: 500}) : 0) + 24;
  const x0 = al === 'left' ? lx - 12 : al === 'right' ? lx - wd + 12 : lx - wd / 2, y0 = ly - size * 0.75, hh = o.sub ? size * 1.9 + ss * 0.75 : size * 1.5;   // 글자 y 는 가운데(stage.text 의 baseline 'middle')
  const cx = x0 + wd / 2, cy = y0 + hh / 2;
  // 지시선: 대상 → 판 가장자리
  let ex = cx, ey = cy; {
    const dx = ax - cx, dy = ay - cy, kx = dx ? (wd / 2) / Math.abs(dx) : 1e9, ky = dy ? (hh / 2) / Math.abs(dy) : 1e9, k = Math.min(kx, ky);
    if (k < 1) { ex = cx + dx * k; ey = cy + dy * k; }
  }
  const inside = Math.abs(ax - cx) <= wd / 2 && Math.abs(ay - cy) <= hh / 2;
  withAlpha(c, a, () => {
    if (!inside) { line(c, [[ax, ay], [ex, ey]], rgba(col, 0.75), 2); circle(c, ax, ay, 4.5, col); }
    rect(c, x0, y0, wd, hh, 10, 'rgba(14,14,17,0.82)');
    const tx = al === 'left' ? lx : al === 'right' ? lx : lx;
    uText(stage, s, tx, ly, {size, weight: 700, color: col, align: al, ...so});
    if (o.sub) uText(stage, o.sub, tx, ly + size * 1.15, {size: ss, weight: 500, color: PAL.muted, align: al, ...so});
  });
}
/** 바탕 판 위의 글자(먼지 점 위에서도 읽히게). y = 글자 가운데. */
function plateText(stage, s, x, y, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const size = o.size || 30, al = o.align || 'center', wd = stage.measure(s, {size, weight: o.weight || 700}) + 24;
  const x0 = al === 'left' ? x - 12 : al === 'right' ? x - wd + 12 : x - wd / 2;
  withAlpha(stage.ctx, a, () => rect(stage.ctx, x0, y - size * 0.72, wd, size * 1.44, 10, 'rgba(14,14,17,0.8)'));
  uText(stage, s, x, y, {size, weight: o.weight || 700, color: o.color || PAL.ink, align: al, alpha: a, ...so});
}
/** 무광 세모 바늘(아래를 가리킴). (x, y) = 끝. */
function needle(c, x, y, col = PAL.ink, s = 14) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * 0.7, y - s * 1.2); c.lineTo(x + s * 0.7, y - s * 1.2); c.closePath(); c.fillStyle = col; c.fill();
}
const dateKo = J => { const d = M.dateOf(J, 9); return {y: d.y, m: d.m, d: d.d}; };
/** 바뀌는 무대 사이(같은 궤도 무대, 날짜가 바뀌는 곳): 앞 장면의 지구·파에톤·먼지가 (1 − q) 로 사라지고 새것이 q 로 나타난다. */
function bodiesOnly(stage, cam, J, a, extra = {}) {
  if (a <= 0.01) return;
  orbitScene(stage, cam, J, {sun: 0, earthOrbit: 0, phaOrbit: 0, mercury: 0, mars: 0, dust: a, earth: {a, r: 11}, phaethon: {a, r: 9}, ...extra});
}

// =====================================================================================================
// history — s05~s07
// =====================================================================================================
const TL = {x0: 110, x1: 970, y: 1150, y0: 1850, y1: 2000};
const xYear = y => TL.x0 + (y - TL.y0) * (TL.x1 - TL.x0) / (TL.y1 - TL.y0);
const CARD_L = {x: 60, y: 450, w: 460, h: 610}, CARD_R = {x: 560, y: 450, w: 460, h: 610};
const SKY_C = [290, 700];
const CARD_STARS = Array.from({length: 30}, (_, i) => ({x: 90 + 400 * M.rnd(i, 51), y: 520 + 360 * M.rnd(i, 52), mag: 1.5 + 4.5 * Math.pow(M.rnd(i, 53), 0.6)}));
const BLINK_STARS = Array.from({length: 14}, (_, i) => ({x: 600 + 380 * M.rnd(i, 61), y: 560 + 300 * M.rnd(i, 62), r: 1.8 + 2.2 * M.rnd(i, 63)}));
const MOVER = [[750, 740], [810, 740]];

function cardSky(stage, t, a) {
  if (a <= 0.01) return;
  const n0 = Math.floor(t / 1.2);
  lit(stage, k => {
    for (const s of CARD_STARS) starDot(k, s.x, s.y, s.mag, a * 0.8);
    for (let n = n0 - 1; n <= n0; n++) {
      const age = t - n * 1.2; if (age < 0 || age > 1.0) continue;
      const ang = 2 * Math.PI * M.rnd(n, 71), d0 = 30 + 50 * M.rnd(n, 72), len = 60 + 70 * M.rnd(n, 73);
      const head = d0 + len * smooth(age / 0.35), tail = d0 + len * smooth((age - 0.15) / 0.5);
      const fa = a * (1 - smooth((age - 0.5) / 0.45));
      const ux = Math.cos(ang), uy = Math.sin(ang);
      meteorTrail(k, SKY_C[0] + ux * Math.min(tail, head - 4), SKY_C[1] + uy * Math.min(tail, head - 4), SKY_C[0] + ux * head, SKY_C[1] + uy * head, 4, fa);
    }
  });
}
function dashedCard(stage, b, a, title) {
  const c = stage.ctx;
  unlitRect(stage, b.x, b.y, b.w, b.h, a);
  withAlpha(c, a, () => {
    rect(c, b.x, b.y, b.w, b.h, 16, rgba('#141416', 0.55));
    c.save(); c.setLineDash([12, 10]); rect(c, b.x, b.y, b.w, b.h, 16, null, rgba(PAL.muted, 0.8), 2); c.restore();
    stage.text(title, b.x + 24, b.y + 34, {size: 26, weight: 700, color: PAL.muted});
  });
}

function history(stage, t, pp, ctx) {
  const {h} = sched(ctx.tl), c = stage.ctx;
  const aIn = fadeIn(t, h.start, 0.35), aOut = 1 - smooth((t - h.orb0) / 0.4), A = aIn * aOut;
  // ---------- 연표 · 두 칸 (s05~s06) ----------
  if (A > 0.01) {
    // 왼쪽 칸: 유성우의 기록
    panel(stage, CARD_L.x, CARD_L.y, CARD_L.w, CARD_L.h, '유성우의 기록', A);
    cardSky(stage, t, A);
    unlitRect(stage, CARD_L.x, 940, CARD_L.w, 110, A);
    bigNumber(stage, '1862', SKY_C[0], 1020, {size: 76, alpha: A * fadeOut(t, h.diam, 0.4)});
    // 오른쪽 칸: 먼지를 남긴 천체(빈 칸) → 위성 사진 두 장의 깜빡임
    const qB = smooth((t - h.blink0) / 0.4);
    if (qB < 1) dashedCard(stage, CARD_R, A * (1 - qB), '먼지를 남긴 천체');
    if (qB > 0.01) {
      const b = panel(stage, CARD_R.x, CARD_R.y, CARD_R.w, CARD_R.h, '적외선 천문 위성의 사진', A * qB);
      const aa = A * qB, ph = Math.floor((t - h.blink0) / 0.5) % 2;
      withAlpha(c, aa, () => {
        uText(stage, '(모형)', b.x0, CARD_R.y + 70, {size: 26, weight: 500, color: PAL.muted});
        uText(stage, ph ? '사진 B' : '사진 A', CARD_R.x + CARD_R.w - 24, CARD_R.y + 70, {size: 26, weight: 700, color: PAL.muted, align: 'right'});
        for (const s of BLINK_STARS) circle(c, s.x, s.y, s.r, mix(PAL.ink, PAL.muted, 0.3));       // 무광 밝은 점 = 별(두 장에서 같은 자리)
        const [mx, my] = MOVER[ph];
        circle(c, mx, my, 3.6, PAL.ink);                                                       // 자리가 바뀌는 점
        const tA = fadeIn(t, h.photo, 0.35);
        ringM(c, mx, my, 15, 3, PAL.line, tA);
      });
      const [mx, my] = MOVER[ph];
      btag(stage, '움직인 점 = 가까운 천체', mx, my + 16, 790, 935, aa * fadeIn(t, h.photo, 0.35), {size: 28, align: 'center'});
      bigNumber(stage, '지름 약 6 km', 790, 1020, {size: 58, alpha: aa * fadeIn(t, h.diam, 0.4)});
    }
    // 연표
    withAlpha(c, A, () => {
      unlitRect(stage, TL.x0 - 30, 1080, TL.x1 - TL.x0 + 60, 150, 1);
      line(c, [[TL.x0, TL.y], [TL.x1, TL.y]], PAL.line, 3);
      for (let y = 1850; y <= 2000; y += 10) { const x = xYear(y), big = y % 50 === 0; line(c, [[x, TL.y], [x, TL.y + (big ? 14 : 8)]], PAL.line, big ? 3 : 2); }
      for (const y of [1850, 1900, 1950, 2000]) uText(stage, String(y), xYear(y), 1192, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
      const yr = lerp(1862, 1983, easeInOut((t - h.sweep0) / (h.sweep1 - h.sweep0))), x = xYear(yr);
      // 지나온 길의 꺾쇠 + 121년
      const bq = clamp((t - h.sweep0) / (h.sweep1 - h.sweep0));
      if (bq > 0.01) {
        const x0 = xYear(1862);
        line(c, [[x0, 1122], [x0, 1112], [x, 1112], [x, 1122]], rgba(PAL.line, 0.85), 2);
        uText(stage, `${Math.round(yr - 1862)}년`, (x0 + x) / 2, 1090, {size: 30, weight: 700, color: PAL.ink, align: 'center', alpha: smooth(bq / 0.2), ...so});
      }
      line(c, [[x, TL.y - 22], [x, TL.y + 18]], PAL.ink, 3);
      needle(c, x, TL.y - 20, PAL.ink, 14);
    });
  }
  // ---------- 궤도 무대(s07) ----------
  const oA = smooth((t - h.orb0) / 0.4);
  if (oA > 0.01) {
    const J = h.J(t), phA = fadeIn(t, h.pha, 0.35), drawn = t >= h.draw0;
    const R = orbitScene(stage, CAM.top, J, {
      sun: oA, earthOrbit: oA, earth: {a: oA, r: 11}, dust: oA, phaethon: {a: phA * oA, r: 11},
      phaOrbit: drawn ? 0.9 * oA : 0, drawPha: smooth((t - h.draw0) / (h.draw1 - h.draw0)), phaW: 2 + 2 * bump(t, h.same, 0.5),
    });
    const dA = oA * fadeIn(t, h.orb1, 0.35);
    btag(stage, '유성우의 먼지가 도는 길', 300, 1036, 150, 1112, dA, {align: 'left'});
    const px = R.phaethon.x, py = R.phaethon.y;
    ringM(stage.ctx, px, py, 17, 3, PAL.line, oA * phA);
    const lx = Math.min(px + 46, 640), ly = clamp(py - 76, 480, 1000);   // 이름표는 늘 파에톤의 오른쪽 위(글자 폭 약 360 px 가 화면 안에)
    btag(stage, '파에톤', px + 12, py - 12, lx, ly, oA * phA, {align: 'left', size: 31, sub: '태양신 헬리오스의 아들 이름'});
    chip(stage, '빨리 감기 · 1초에 80일', CHIP_BL[0], CHIP_BL[1], {alpha: oA});
  }
}

// =====================================================================================================
// essence — s08
// =====================================================================================================
const LENS = {x: 850, y: 1080, r: 130, k: 6};
function lensFrame(stage, cross, a) {
  const c = stage.ctx;
  withAlpha(c, a, () => {
    ringM(c, cross.x, cross.y, 22, 3, PAL.line);
    const dx = LENS.x - cross.x, dy = LENS.y - cross.y, L = Math.hypot(dx, dy);
    line(c, [[cross.x + dx / L * 22, cross.y + dy / L * 22], [LENS.x - dx / L * LENS.r, LENS.y - dy / L * LENS.r]], rgba(PAL.line, 0.8), 2);
  });
}
function lensBody(stage, cam, J, a, opts) {
  const c = stage.ctx;
  if (a <= 0.01) return;
  const cross = cam.proj(M.CROSS);
  c.save();
  c.beginPath(); c.arc(LENS.x, LENS.y, LENS.r, 0, Math.PI * 2); c.clip();
  withAlpha(c, a, () => { c.fillStyle = 'rgba(12,12,15,0.92)'; c.fillRect(LENS.x - LENS.r, LENS.y - LENS.r, LENS.r * 2, LENS.r * 2); });
  unlitRect(stage, LENS.x - LENS.r, LENS.y - LENS.r, LENS.r * 2, LENS.r * 2, a);
  withAlpha(c, a, () => orbitScene(stage, cam, J, {sun: 0, earthOrbit: 1, earth: {a: 1, r: 26}, phaOrbit: 0.5, phaethon: 1, dust: 1, dustR: 1.8,
    zoom: {ox: cross.x, oy: cross.y, k: LENS.k, x: LENS.x, y: LENS.y}, ...opts}));
  c.restore();
  withAlpha(c, a, () => ringM(c, LENS.x, LENS.y, LENS.r, 3, PAL.line));
}
const sparkEss = J => clamp(Math.sqrt(M.zhrAt(J) / 150));

function essence(stage, t, pp, ctx) {
  const {e, h} = sched(ctx.tl), c = stage.ctx, J = e.J(t);
  const q = smooth((t - e.start) / 0.4);                    // 앞 장면(같은 무대)의 날짜에서 넘어옴
  if (q < 1) bodiesOnly(stage, CAM.top, h.J(t), 1 - q, {phaOrbit: 0.9 * (1 - q)});
  const sp = sparkEss(J);
  const R = orbitScene(stage, CAM.top, J, {dust: q, earth: {a: q, r: 11}, phaOrbit: 0.5 + 0.4 * (1 - q), phaethon: q, sparks: sp});
  const lA = fadeIn(t, e.start + 0.2, 0.4);
  lensFrame(stage, R.cross, lA);
  lensBody(stage, CAM.top, J, lA, {sparks: sp});
  // 날짜 글자(지구가 띠 안에 있을 때만) — 지금 날짜(한국 시각)
  const inBand = J >= M.ACTIVE.from && J <= M.ACTIVE.to, d = dateKo(J);
  const dA = inBand ? Math.min(smooth((J - M.ACTIVE.from) / 2), smooth((M.ACTIVE.to - J) / 2)) : 0;
  if (dA > 0.01) uText(stage, `${d.m}월 ${d.d}일`, R.earth.x - 22, R.earth.y + 46, {size: 30, weight: 700, color: PAL.coolHi, align: 'right', alpha: dA, ...so});
  chip(stage, '빨리 감기 · 1초에 8일', CHIP_BL[0], CHIP_BL[1]);
}

// =====================================================================================================
// path — s09~s11
// =====================================================================================================
const DM = {x0: 110, x1: 970, y: 1158, max: 2.5};
const xDist = r => DM.x0 + (DM.x1 - DM.x0) * r / DM.max;
const ECL_HAT = [Math.cos(355.1 * M.D2R), Math.sin(355.1 * M.D2R), 0];
const arcPt = th => [1.3 * (Math.cos(th) * ECL_HAT[0]), 1.3 * (Math.cos(th) * ECL_HAT[1]), 1.3 * Math.sin(th)];

function pathCam(p, t) {
  const q = easeInOut((t - p.tilt0) / (p.tilt1 - p.tilt0));
  return {cam: q <= 0 ? CAM.top : q >= 1 ? CAM.tilt : M.mixCam(CAM.top, CAM.tilt, q), q};
}
function path(stage, t, pp, ctx) {
  const {p, e} = sched(ctx.tl), c = stage.ctx, J = p.J(t);
  const {cam, q: tq} = pathCam(p, t);
  const q0 = smooth((t - p.start) / 0.4);
  if (q0 < 1) bodiesOnly(stage, CAM.top, e.J(t), 1 - q0);
  const mercA = fadeIn(t, p.merc, 0.4), marsA = fadeIn(t, p.mars, 0.4);
  const R = orbitScene(stage, cam, J, {dust: q0, earth: {a: q0, r: 11}, phaOrbit: 0.6, phaethon: {a: q0, r: 9}, mercury: mercA, mars: marsA,
    plane: tq, dustR: 1 + 0.5 * bump(t, p.band, 0.5)});
  const P = x => cam.proj(x);
  ringM(c, R.phaethon.x, R.phaethon.y, 15, 2.5, PAL.line, 0.7 * q0 * fadeIn(t, p.start, 0.4));   // 파에톤을 먼지 속에서 찾게(무광 고리)
  // s10: 가장 가까운 점·먼 끝의 고리 + 행성 이름표
  const sA = fadeOut(t, p.s11.start, 0.4);
  {
    const pe = P(M.PERIHELION), ap = P(M.APHELION);
    ringM(c, pe.x, pe.y, 12, 3, PAL.line, mercA * sA);
    ringM(c, ap.x, ap.y, 16, 3, PAL.line, marsA * sA);
    // 이름표는 길 위에서 글자 자리에 가장 가까운 점에 붙인다(행성 자체는 그리지 않는다)
    const ML = [880, 560], RL = [1010, 1080];
    const mp = nearestOn(cam, PL_PTS.mercury, ML[0] - 60, ML[1]), rp = nearestOn(cam, PL_PTS.mars, RL[0] - 60, RL[1]);
    btag(stage, '수성의 길', mp.x, mp.y, ML[0], ML[1], mercA * sA, {align: 'left', size: 28});
    btag(stage, '화성의 길', rp.x, rp.y, RL[0], RL[1], marsA * sA, {align: 'right', size: 28});
  }
  // s09: 한 바퀴 날 수(큰 숫자)
  {
    const nA = fadeIn(t, p.s09.start, 0.4) * fadeOut(t, p.s10.start, 0.35);   // 거리 계기가 나오기 전에 다 사라진다(같은 자리)
    const days = Math.min(524, Math.max(0, Math.floor(80 * (t - p.start))));
    if (nA > 0.01) {
      uText(stage, '한 바퀴', 1010, 1140, {size: 28, weight: 500, color: PAL.muted, align: 'right', alpha: nA, ...so});
      bigNumber(stage, `${days}일`, 1010, 1205, {size: 64, align: 'right', alpha: nA});
    }
  }
  // s10: 거리 계기
  const mA = fadeIn(t, p.s10.start + 0.4, 0.4) * fadeOut(t, p.s11.start, 0.4);
  if (mA > 0.01) withAlpha(c, mA, () => {
    unlitRect(stage, DM.x0 - 30, 1090, DM.x1 - DM.x0 + 60, 145, 1);
    line(c, [[DM.x0, DM.y], [DM.x1, DM.y]], PAL.line, 3);
    for (const r of [0, 0.5, 1, 1.5, 2, 2.5]) line(c, [[xDist(r), DM.y], [xDist(r), DM.y + 8]], PAL.line, 2);
    for (const [r, s, col] of [[0.387, '수성 0.39', PAL.muted], [1, '지구 1', PAL.coolHi], [1.524, '화성 1.52', PAL.muted]]) {
      line(c, [[xDist(r), DM.y - 10], [xDist(r), DM.y + 14]], col, 3);
      uText(stage, s, xDist(r), DM.y + 34, {size: 26, weight: 700, color: col, align: 'center', ...so});
    }
    uText(stage, '태양에서의 거리 (지구 = 1)', DM.x1, DM.y + 66, {size: 26, weight: 500, color: PAL.muted, align: 'right', ...so});
    const r = M.distOf(M.phaethonPos(J)), x = xDist(r);
    needle(c, x, DM.y - 4, PAL.ink, 14);
    const lo = 1 - smooth((r - 0.16) / 0.12), hi = smooth((r - 2.2) / 0.15);
    if (lo > 0.01) uText(stage, '0.14', x, DM.y - 46, {size: 30, weight: 700, color: PAL.ink, align: 'center', alpha: lo, ...so});
    if (hi > 0.01) uText(stage, '2.4', x, DM.y - 46, {size: 30, weight: 700, color: PAL.ink, align: 'center', alpha: hi, ...so});
  });
  // s11: 지구가 도는 면 · 22° · 면을 지나는 두 곳
  if (t > p.s11.start - 0.1) {
    const pl = fadeIn(t, p.tilt1 - 0.3, 0.4);
    const PLX = [110, 1046], edge = nearestOn(cam, PLANE_PTS, PLX[0] + 160, PLX[1] - 40);   // 원판 가장자리에서 글자에 가까운 점
    btag(stage, '지구가 도는 면', edge.x, edge.y, PLX[0], PLX[1], pl, {align: 'left', size: 28, color: PAL.coolHi});
    // 기울기 호
    const aq = smooth((t - p.deg) / 0.6), aA = fadeIn(t, p.deg, 0.3);
    if (aA > 0.01) withAlpha(c, aA, () => {
      const sun = P([0, 0, 0]), i = M.PHAETHON.i * M.D2R, n = 24, pts = [];
      for (let k = 0; k <= n; k++) { const q = P(arcPt(i * aq * k / n)); pts.push([q.x, q.y]); }
      const a0 = P(arcPt(0)), a1 = P(arcPt(i * aq));
      line(c, [[sun.x, sun.y], [a0.x, a0.y]], rgba(PAL.coolHi, 0.9), 2);
      line(c, [[sun.x, sun.y], [a1.x, a1.y]], rgba(PAL.line, 0.9), 2);
      line(c, pts, PAL.line, 3);
      const m = P(arcPt(i * 0.5 * aq)), dx = m.x - sun.x, dy = m.y - sun.y, L = Math.hypot(dx, dy) || 1;
      uText(stage, '22°', m.x + dx / L * 44, m.y + dy / L * 44 + 12, {size: 34, weight: 700, color: PAL.ink, align: 'center', alpha: smooth((aq - 0.5) / 0.5), ...so});
    });
    // 두 곳
    const nA = fadeIn(t, p.two, 0.3), oneA = fadeIn(t, p.one, 0.3);
    if (nA > 0.01) {
      const up = P(M.NODE_UP), dn = P(M.NODE_DOWN);
      ringM(c, up.x, up.y, 14, 3, PAL.line, nA);
      ringM(c, dn.x, dn.y, 14 + 2 * oneA, 3 + 3 * oneA, PAL.line, nA);
      btag(stage, '지구의 길과 스치는 곳', dn.x, dn.y + 16, 110, 1150, oneA, {align: 'left', size: 30});
      btag(stage, '태양 가까이 — 지구의 길과 멀다', up.x, up.y + 14, 1010, 1210, oneA, {align: 'right', size: 26, color: PAL.muted});
    }
  }
  chip(stage, '빨리 감기 · 1초에 80일', CHIP_TOP[0], CHIP_TOP[1]);
}
const PLANE_PTS = Array.from({length: 181}, (_, k) => { const a = k / 180 * Math.PI * 2; return [1.75 * Math.cos(a), 1.75 * Math.sin(a), 0]; });
const PL_PTS = {mercury: M.planetOrbit('mercury', 240), mars: M.planetOrbit('mars', 360)};
/** 길(3D 점 열) 위에서 화면 점 (x, y) 에 가장 가까운 점의 화면 좌표 */
function nearestOn(cam, pts, x, y) {
  let best = null, bd = 1e12;
  for (const p of pts) { const q = cam.proj(p), d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = q; } }
  return best;
}

// =====================================================================================================
// cross — s12~s13
// =====================================================================================================
const CAL = {x0: 110, x1: 970, y: 1162};
const dayOfYear = J => { const d = M.dateOf(J, 9), j0 = M.jd(d.y, 1, 1, -9), j1 = M.jd(d.y + 1, 1, 1, -9); return (J - j0) / (j1 - j0); };
const xCal = f => CAL.x0 + (CAL.x1 - CAL.x0) * f;
const passPulse = (t, T) => Math.exp(-Math.pow((t - T) / 0.22, 2));

// ---- 확대 무대(s13): 날짜 = 가로축
const xOfD = d => 540 + 45 * d;
const ZY = 780;
const DUST_D = (() => {   // 먼지 점의 날짜 좌표: zhrCurve 의 분포에서 결정적으로 뽑는다(누적 분포 표 → 역변환)
  const d0 = -12, d1 = 9, st = 0.02, n = Math.round((d1 - d0) / st), cdf = [0];
  for (let k = 0; k < n; k++) cdf.push(cdf[k] + M.zhrCurve(d0 + (k + 0.5) * st) * st);
  const tot = cdf[n], out = [];
  for (let i = 0; i < 900; i++) {
    const u = M.rnd(i, 1) * tot; let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m; else hi = m; }
    const f = (u - cdf[lo]) / Math.max(1e-9, cdf[hi] - cdf[lo]);
    out.push({d: d0 + (lo + f) * st, s0: -330 + 660 * M.rnd(i, 2), r: 1.4 + 1.2 * M.rnd(i, 3)});
  }
  return out;
})();
const CORE_HALF = (() => { let d = 0; while (M.zhrCurve(d) >= 100) d += 0.001; return d; })();   // ZHR 100 이상의 반폭(일)
const FLOW = [0.56, -0.83];

function zoomStage(stage, t, c, a) {
  const g = stage.ctx, d = c.d(t), ex = xOfD(d);
  withAlpha(g, a, () => {
    // 먼지 띠(무광) — 오른쪽 위(태양 쪽)로 흐른다
    for (const p of DUST_D) {
      let s = p.s0 + 90 * (t - c.s13.start); s = ((s + 330) % 660 + 660) % 660 - 330;
      const fa = 1 - smooth((Math.abs(s) - 250) / 80);
      const x = xOfD(p.d) + FLOW[0] * s, y = ZY + FLOW[1] * s;
      if (y < 540 || y > 1030) continue;
      g.save(); g.globalAlpha *= 0.85 * fa * clamp((y - 540) / 40) * clamp((1030 - y) / 40); g.beginPath(); g.arc(x, y, p.r, 0, Math.PI * 2); g.fillStyle = PAL.dust; g.fill(); g.restore();
    }
    // 지구의 길
    line(g, [[0, ZY], [1080, ZY]], rgba(PAL.cool, 0.85), 3);
    // 지구 + 불빛(복사점 쪽 면 = 먼지가 지구에 대해 오는 쪽)
    const vx = FLOW[0] * 90 - 45 * c.dRate, vy = FLOW[1] * 90;
    earthBall(g, ex, ZY, 24, 1, FLOW[0] * 0.9, FLOW[1] * 0.9);
    earthSparks(stage, ex, ZY, 24, -vx, -vy, a * clamp(M.zhrCurve(d) / 150 * 1.3), Math.floor(t * 12), {n: 7, len: 26, width: 3.2});
    // 한 시간의 수 곡선
    unlitRect(stage, 0, 1030, 1080, 205, 1);
    line(g, [[0, 1185], [1000, 1185]], rgba(PAL.line, 0.35), 2);
    const pts = [];
    for (let dd = -12; dd <= d; dd += 0.02) pts.push([xOfD(dd), 1185 - 0.9 * M.zhrCurve(dd)]);
    if (d > -12) pts.push([ex, 1185 - 0.9 * M.zhrCurve(d)]);
    if (pts.length > 1) line(g, pts, PAL.warmHi, 3);
    const ny = 1185 - 0.9 * M.zhrCurve(d);
    circle(g, ex, ny, 6, PAL.warmHi);
    for (const [dd, s] of [[-10, '12월 4일'], [0, '14일'], [6, '20일']]) {
      line(g, [[xOfD(dd), 1185], [xOfD(dd), 1195]], rgba(PAL.line, 0.6), 2);
      uText(stage, s, xOfD(dd), 1222, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so});
    }
    plateText(stage, `한 시간에 ${Math.round(M.zhrCurve(d))}개`, clamp(ex, 130, 950), ny - 30, {size: 30});
    // 꺾쇠: 보름 남짓 · 한가운데 — 반나절
    const hA = fadeIn(t, c.half, 0.4);
    if (hA > 0.01) withAlpha(g, hA, () => {
      const x0 = xOfD(-10), x1 = xOfD(6);
      line(g, [[x0, 532], [x0, 520], [x1, 520], [x1, 532]], PAL.line, 3);
      plateText(stage, '보름 남짓', x1 + 16, 524, {size: 30, align: 'left'});   // 꺾쇠 오른쪽 끝(시간 칩·꺾쇠 선과 겹치지 않게)
    });
    const cA = fadeIn(t, c.core, 0.4);
    if (cA > 0.01) withAlpha(g, cA, () => {
      const x0 = xOfD(-CORE_HALF), x1 = xOfD(CORE_HALF);
      line(g, [[x0, 592], [x0, 580], [x1, 580], [x1, 592]], PAL.line, 3);
      line(g, [[540, 592], [540, ZY - 30]], rgba(PAL.line, 0.4), 2, {dash: [6, 8]});
      plateText(stage, '한가운데 — 반나절', x1 + 16, 584, {size: 30, align: 'left'});
    });
  });
}

function cross(stage, t, pp, ctx) {
  const {c, p} = sched(ctx.tl), g = stage.ctx, J = c.J(t);
  const bq = easeInOut((t - c.back0) / (c.back1 - c.back0));
  const cam = bq >= 1 ? CAM.top : M.mixCam(CAM.tilt, CAM.top, bq);
  const zq = easeInOut((t - c.z0) / (c.z1 - c.z0));
  const crossP = CAM.top.proj(M.CROSS), zr = lerp(22, 1160, zq);
  const orbA = 1;
  if (zq < 1) {
    const clipOut = zq > 0 ? {x: crossP.x, y: crossP.y, r: zr} : null;
    const q0 = smooth((t - c.start) / 0.4);
    if (q0 < 1) bodiesOnly(stage, cam, p.J(t), 1 - q0, {plane: 1 - bq});
    const pulse = Math.max(passPulse(t, c.T1), passPulse(t, c.T2));
    const sp = Math.max(clamp(M.zhrAt(J) / 150), pulse);
    const R = orbitScene(stage, cam, J, {dust: q0 * orbA, earth: {a: q0, r: 11}, phaOrbit: 0.5, phaethon: {a: q0, r: 9}, plane: 1 - bq, sparks: sp, sparkScale: 1.4, clipOut});
    // 스치는 자리의 고리(한 번 커진다)
    if (zq <= 0) ringM(g, R.cross.x, R.cross.y, 22 + 10 * pulse, 3, PAL.line, fadeIn(t, c.back1 - 0.2, 0.3));
    // 큰 날짜 글자(스치는 자리에 올 때만 0.9초)
    for (const T of [c.T1, c.T2]) {
      const a = win(t, T - 0.45, T + 0.45, 0.15) * (1 - zq);
      if (a > 0.01) { const d = dateKo(c.J(T)); uText(stage, `${d.y}년 12월 14일`, R.cross.x, R.cross.y + 62, {size: 34, weight: 700, color: PAL.coolHi, align: 'center', alpha: a, ...so}); }
    }
    // 달력 계기
    const mA = fadeIn(t, c.s12.start, 0.4) * (1 - smooth((t - c.z0) / 0.3));
    if (mA > 0.01) withAlpha(g, mA, () => {
      unlitRect(stage, CAL.x0 - 30, 1110, CAL.x1 - CAL.x0 + 60, 125, 1);
      line(g, [[CAL.x0, CAL.y], [CAL.x1, CAL.y]], PAL.line, 3);
      const md = [[1, '1월'], [91, '4월'], [182, '7월'], [274, '10월'], [335, '12월']];
      for (const [doy, s] of md) { const x = xCal((doy - 1) / 365); line(g, [[x, CAL.y], [x, CAL.y + 10]], PAL.line, 2); uText(stage, s, x, CAL.y + 42, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...so}); }
      const xd = xCal((347 + 0.5) / 365);
      line(g, [[xd, CAL.y - 16], [xd, CAL.y + 16]], PAL.ink, 4);
      needle(g, xCal(dayOfYear(J)), CAL.y - 6, PAL.coolHi, 14);
    });
    if (zq > 0) ringM(g, crossP.x, crossP.y, zr, 3, PAL.line, 1);
    chipList(stage, t, [[c.start, `빨리 감기 · 1초에 약 ${monthsWord(c.rate)}`]], CHIP_TOP, 1 - smooth((t - c.z0) / 0.3));
  }
  // 확대 무대
  if (zq > 0) {
    g.save();
    if (zq < 1) { g.beginPath(); g.arc(crossP.x, crossP.y, zr, 0, Math.PI * 2); g.clip(); }
    zoomStage(stage, t, c, 1);
    g.restore();
    const r = Math.round(c.dRate * 10) / 10;
    chip(stage, `빨리 감기 · 1초에 약 ${r}일`, CHIP_TOP[0], CHIP_TOP[1], {alpha: smooth((t - c.z1 + 0.1) / 0.3)});
  }
}

// =====================================================================================================
// close — s24
// =====================================================================================================
function close(stage, t, pp, ctx) {
  const {z} = sched(ctx.tl), g = stage.ctx, J = z.J(t);
  const A = fadeIn(t, z.start, 0.35);
  const pulse = Math.max(0, ...z.passes.map(T => passPulse(t, T)));
  const R = orbitScene(stage, CAM.close, J, {sun: A, earthOrbit: A, dust: A, earth: {a: A, r: 11}, phaOrbit: 0.5 * A, phaethon: {a: A, r: 9},
    sparks: A * Math.max(clamp(M.zhrAt(J) / 150), pulse), sparkScale: 1.6});
  ringM(g, R.cross.x, R.cross.y, 20 + 10 * pulse, 3, PAL.line, A * (0.5 + 0.5 * pulse));
  if (pulse > 0.02) uText(stage, '12월 14일', R.cross.x, R.cross.y + 58, {size: 30, weight: 700, color: PAL.coolHi, align: 'center', alpha: A * clamp(pulse * 1.6), ...so});
  chip(stage, `빨리 감기 · 1초에 약 ${monthsWord(120)}`, 780, 1196, {alpha: A});
}

export const scenesB = {history, essence, path, cross, close};

// =====================================================================================================
// 머리글(PLAN 5절)
// =====================================================================================================
export function titlesB(tl) {
  const {h, e, p, c} = sched(tl);
  return {
    history: [[h.start, '1862년', '처음 기록된 유성우'], [h.s06.start, '1983년', '먼지의 주인을 찾다'], [h.s07.start, '소행성 파에톤', '먼지와 같은 길을 돈다']],
    essence: [[e.start, '유성우가 일어나는 때', '지구가 먼지의 길을 가로지를 때']],
    path: [[p.start, '먼지의 길', '524일에 한 바퀴'], [p.s10.start, '먼지의 길', '수성 안쪽에서 화성 바깥까지'], [p.s11.start, '먼지의 길', '22도 기울어진 길']],
    cross: [[c.start, '해마다 같은 날', '12월 14일 무렵 그 자리에'], [c.s13.start, '띠를 지나는 동안', '보름 남짓, 한가운데는 반나절']],
  };
}

// =====================================================================================================
// 소리(PLAN 7절) — 화면의 사건과 같은 시각(sched). 기본음 700 Hz 아래, 대체로 −26 ~ −34 dB.
// =====================================================================================================
export function soundsB(tl) {
  const {h, e, p, c, z} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const add = (id, at, kind, params, means) => { if (Number.isFinite(at) && at >= 0 && at < tl.duration) E.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, means, freq = 520, gain = -28) => add(id, at, 'tick', {freq, decay: 0.05, gain_db: gain}, means);
  const swell = (id, at, means, gain = -26) => add(id, at, 'swell', {freqs: [220, 330], dur: 0.5, attack: 0.08, gain_db: gain}, means);
  const tone = (id, at, means, freq = 247, gain = -27) => add(id, at, 'tone', {freq, dur: 0.35, wave: 'sine', attack: 0.01, decay: 0.3, harmonics: [1, 0.25], gain_db: gain}, means);
  const chirp = (id, at, dur, f0, f1, means, gain = -29) => add(id, at, 'chirp', {points: [[0, f0, 0.0], [0.08, f0, 0.5], [r3(dur), f1, 0.5], [r3(dur + 0.05), f1, 0]], harmonics: [1, 0.3], gain_db: gain}, means);
  const hum = (id, at, dur, means, freq = 70, gain = -34) => add(id, at, 'chirp', {points: [[0, freq, 0], [0.3, freq, 0.6], [r3(Math.max(0.4, dur - 0.3)), freq, 0.6], [r3(dur), freq, 0]], harmonics: [1, 0.5, 0.2], gain_db: gain}, means);
  // history
  tick('b_h_go', h.sweep0, '연표의 표식이 1862년에서 출발', 440, -29);
  tick('b_h_1983', h.sweep1, '표식이 1983년에 닿음', 520, -27);
  tone('b_h_1983t', h.sweep1 + 0.02, '121년 만에 — 1983년', 247, -29);
  for (let k = 0, tt = h.blink0 + 0.5; tt < h.orb0 && k < 20; k++, tt += 0.5) tick(`b_h_blink${k + 1}`, tt, '위성 사진 A ↔ B 가 바뀜(움직인 점이 자리를 옮김)', 600, -34);
  tone('b_h_same', h.same, '파에톤의 길이 먼지의 길과 같음 — 길이 한 번 밝아짐', 294, -27);
  // essence
  swell('b_e_enter', e.enter, '지구가 먼지의 띠에 들어섬(불빛이 켜지기 시작)', -29);
  tone('b_e_peak', e.tx, '지구가 스치는 자리 — 불빛이 가장 셈', 330, -27);
  // path
  hum('b_p_lap', p.start + 0.2, Math.max(1, p.lapDone - p.start - 0.2), '먼지와 파에톤이 한 바퀴 돎(빨리 감기 1초에 80일)', 70, -35);
  tick('b_p_524', p.lapDone, '한 바퀴 524일 — 숫자가 멈춤', 520, -27);
  tick('b_p_merc', p.merc, '수성의 길과 가장 가까운 점의 고리', 480, -30);
  tick('b_p_mars', p.mars, '화성의 길과 먼 끝의 고리', 400, -30);
  chirp('b_p_tilt', p.tilt0, p.tilt1 - p.tilt0, 160, 110, '눈이 옆으로 눕는 동안(낮게 내려가는 음)', -31);
  tick('b_p_node1', p.two, '면을 지나는 두 곳의 고리 하나', 440, -29);
  tick('b_p_node2', p.two + 0.18, '면을 지나는 두 곳의 고리 둘', 440, -29);
  // cross
  swell('b_c_pass1', c.T1, '지구가 스치는 자리에 옴(2026년 12월 14일)', -27);
  swell('b_c_pass2', c.T2, '한 바퀴 뒤 다시 스치는 자리(2027년 12월 14일)', -28);
  {
    // s13: 곡선 값에 따라 촘촘해지는 tick(극대 근처 초당 6개까지, 양 끝 0) — 누적 수가 정수를 넘을 때마다
    let acc = 0, k = 0; const t0 = c.s13.start, t1 = c.s13.end + 0.9, dt = 1 / 120;
    for (let t = t0; t < t1; t += dt) {
      acc += 6 * M.zhrCurve(c.d(t)) / 150 * dt;
      if (acc >= 1) { acc -= 1; k++; if (Math.abs(t - c.tPeak) > 0.12) tick(`b_c_rate${k}`, t, '지구가 띠를 지나며 만나는 알갱이(곡선 값에 비례)', 560, -33); }
    }
  }
  tone('b_c_peak', c.tPeak, '띠의 한가운데(극대) — 한 시간에 150개', 330, -26);
  // close
  z.passes.forEach((T, k) => { swell(`b_z_pass${k + 1}`, T, '지구가 먼지의 길을 가로지름 — 불빛이 켜짐', Math.abs(T - z.tx) < 0.01 ? -26 : -30); });
  tone('b_z_end', z.tx + 0.05, '맺음 — "가로지를" 때 지구가 스치는 자리에서 켜지는 작은 불빛', 247, -27);
  return E.sort((a, b) => a.at - b.at);
}
