// 95 쌍둥이자리 유성우 — 작업자 C 의 장면: entry(s14~s15) · parent(s20~s22) · sparse(s23). PLAN.md 2-4·3·4·5·7절.
//
// 내보내는 것: scenesC = {entry, parent, sparse}, titlesC(tl), soundsC(tl). 장면은 무대 y 430~1240 안의 그림·계기·이름표만 그린다
// (바탕·머리글·자막·진행 막대·질감 층은 scenes.mjs 의 overlays 와 render.mjs).
// 같은 시계: 모든 사건 시각은 sched(tl) 이 타임라인의 문장·낱말(tts 표기) 시각에서 한 번 계산하고, 화면과 소리(soundsC)가 같은 표를 읽는다.
// 장면 함수는 t 만의 함수다(누적 변수 없음, 난수는 M.rnd). lit() 은 콜백을 두 번 부른다.
//
// PLAN 과 다르게 한 것(까닭은 보고에도):
//  · entry 의 빠르기 견주기 막대를 오른쪽 위(x 560~1010)가 아니라 왼쪽 위(x 190~610, y 490~690)에 둔다 — 오른쪽 위로는 알갱이의 길
//    (860,450)→(716,610)이 지나가 막대와 글자가 길·알갱이와 겹친다.
//  · entry 의 돋보기는 머리의 '오른쪽 위'가 아니라 '왼쪽 위'(길에 수직, 머리에서 200 px)를 따라간다 — 오른쪽 위는 머리가 지나온 곳이라
//    빛나는 자취를 돋보기가 가린다. 큰 숫자 '100 km'는 선 위 오른쪽(x 890 에 오른쪽 맞춤 — 밝기 계기 x 900~1010 왼쪽)에 둔다.
//  · entry·sparse 의 칩은 높이 자(x 150)와 겹치지 않게 자리를 옮긴다: entry (340, 1196), sparse 는 무대 위쪽 (540, 470)
//    (sparse 의 칩 '간격은 실제 비율 · 알갱이 크기는 과장'은 길어서 가운데 x 250 이면 화면 왼쪽 밖으로 나간다).
//  · sparse 의 세로 자(100 km)는 오른쪽(x 980)에 둔다 — 알갱이들이 왼쪽 아래로 내려오므로 왼쪽은 별똥별 자리다.
//    남은 세 알갱이는 같은 빠르기로 나란히 내려오고, 0.8초 간격으로 100 km 선에 닿도록 높이가 56 px 씩 다르다(가로 간격은 늘 270 px).
//  · parent s22 의 '2030년 무렵(예정)'은 시간 칩을 바꾸지 않고 돋보기 위에 따로 둔다 — 아래 칩(가설의 모형 · 1초에 약 300년)은
//    그 뒤에도 띠가 계속 퍼지므로 그대로 참이다.
import * as M from './model.mjs';
import {
  PAL, CORE, so, fadeIn, fadeOut, win, unlitRect, uText, label, note, tag, bigNumber, scaleBar, chip, sunDisc, matteBall, rockBody, dustDot, earthBall,
  rgba, clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit,
} from './kit.mjs';
import {AIR, V_DOWN, SIN_ALT, COS_ALT, DIR, yOf, xOf, ptOf, unlitDisc, drawAir, drawRuler, drawPath, trail, headGlow, grainDot, magnifier, grainCloseUp, drawGround, groundY} from './air.mjs';

// 궤도 무대(작업자 B) — 아직 없거나 읽지 못하면 parent 의 뒤쪽은 M.orbitCam 과 kit 의 그림으로 직접 그린다(fallbackOrbit).
let OB = null;
try { OB = await import('./orbit.mjs'); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') console.warn('[scenes_c] orbit.mjs 를 읽지 못함 — 궤도는 직접 그림:', e.message); }

const TAU = Math.PI * 2;
const CHIP_Y = 1196;
const CHIPS = {real: '실제 빠르기', slow: '약 6배 느리게', ff80: '빨리 감기 · 1초에 80일', hyp: '가설의 모형 · 1초에 약 300년', dense: '그림의 간격', sparse: '간격은 실제 비율 · 알갱이 크기는 과장'};
const SLOW_RATE = 4.6;                          // s15: 화면 1초에 4.6 km 내려옴(실제 26.01 km/s → 약 5.7배 느리게)

// =====================================================================================================
// 같은 시계
// =====================================================================================================
const CACHE = new WeakMap();
const warned = new Set();
function wordAt(tl, sid, word, frac = 0.5) {
  try { return tl.wordStart(sid, word); } catch {
    const key = sid + ':' + word;
    if (!warned.has(key)) { warned.add(key); console.warn(`[scenes_c] 낱말 '${word}' 을 ${sid} 에서 찾지 못함 — 문장의 ${Math.round(frac * 100)}% 자리로 대신`); }
    const s = tl.sentence(sid); return lerp(s.start, s.end, frac);
  }
}
export function sched(tl) {
  if (CACHE.has(tl)) return CACHE.get(tl);
  const S = id => tl.sentence(id), w = (id, word, f) => wordAt(tl, id, word, f), sc = id => tl.scene(id);
  // ---------------- entry ----------------
  const e = {start: sc('entry').start, end: sc('entry').end, s14: S('s14'), s15: S('s15')};
  e.PASS = (AIR.hTop - M.ENTRY.hEnd) / V_DOWN;    // 125 → 80 km 실제 시간(1.73 초)
  e.slow0 = e.s15.start - 0.2;                    // 느린 통과의 110 km 시각
  e.passes = [];
  for (let tp = e.s14.start + 0.3; tp + e.PASS + 0.3 < e.slow0; tp += 2.6) e.passes.push(tp);
  e.speed = w('s14', '초속', 0.2);                // 빠르기 막대가 자람(0.5초)
  e.x35 = w('s14', '수십', 0.6);                  // '약 35배'
  e.barsOut = e.s15.start;                        // 막대가 사라짐
  e.line100 = w('s15', '백킬로미터쯤부터', 0.1);  // 100 km 선 + 큰 숫자
  e.evap = w('s15', '증발하고', 0.55);            // 이름표 '달궈져 증발하는 알갱이'
  e.glowTag = w('s15', '빛납니다', 0.9);          // 이름표 '빛나는 기체와 공기'
  e.hOf = t => 110 - SLOW_RATE * (t - e.slow0);   // 느린 통과의 높이
  e.tAt = h => e.slow0 + (110 - h) / SLOW_RATE;
  e.gone = e.tAt(M.ENTRY.hEnd);                   // 다 증발(80 km)
  e.magIn = Math.max(e.slow0 + 0.15, e.barsOut + 0.45);   // 빠르기 막대가 물러난 뒤
  e.magOut = Math.min(e.gone + 0.9, e.end - 0.5);
  // ---------------- parent ----------------
  const p = {start: sc('parent').start, end: sc('parent').end, s20: S('s20'), s21: S('s21'), s22: S('s22')};
  p.perseid = w('s20', '페르세우스자리', 0.2);
  p.comet = w('s20', '혜성이', 0.45);
  p.rock = w('s20', '돌떵이', 0.85);
  p.toOrbit = p.s21.start;                        // 0.4초에 궤도 무대로
  p.J0 = M.PEAK_JD;                               // s21: 1초 = 80일, 12월 14일에서
  p.dustQ = w('s21', '먼지를', 0.5);
  p.col = w('s22', '충돌이나', 0.15);             // τ = 0
  p.rew0 = Math.min(p.s22.start, p.col - 0.6);    // 띠 → 뭉침으로 되감기(0.5초) + s21 그림에서 넘어감
  p.y2030 = w('s22', '이천삼십년', 0.6);
  p.japan = w('s22', '일본의', 0.75);
  p.probe0 = p.y2030 + 0.45;                      // 탐사선이 2.5초에 지나감
  p.probe1 = p.probe0 + 2.5;
  // ---------------- sparse ----------------
  const s = {start: sc('sparse').start, end: sc('sparse').end, s23: S('s23')};
  s.thin = w('s23', '실쩨로', 0.62);              // 0.8초에 셋만 남음
  s.thinEnd = s.thin + 0.8;
  s.hit0 = Math.min(s.end - 0.25 - 1.6 - 0.77 - 0.5, s.thinEnd + 1.0);   // 첫 알갱이가 100 km 선에 닿는 때
  s.hits = [s.hit0, s.hit0 + 0.8, s.hit0 + 1.6];
  s.ruler = s.thinEnd - 0.2;
  const out = {e, p, s};
  CACHE.set(tl, out);
  return out;
}

/** 무대가 나타나고(0.35초) 장면 끝에 물러남(0.25초). */
const stageA = (t, t0, t1) => smooth((t - t0) / 0.35) * (1 - smooth((t - (t1 - 0.25)) / 0.25));

/** 이름표: 대상 (ax, ay) 에서 글자 아래까지 지시선, 글자는 (lx, ly) 에 가운데·왼쪽·오른쪽 맞춤. */
function callout(stage, s, ax, ay, lx, ly, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0.01) return;
  const c = stage.ctx, col = o.color || PAL.ink, size = o.size || 30, al = o.align || 'center';
  withAlpha(c, a, () => {
    const ex = al === 'left' ? lx + 4 : al === 'right' ? lx - 4 : lx, ey = ly + (ay > ly ? 16 : -size - 6);
    line(c, [[ax, ay], [ex, ey]], rgba(col, 0.75), 2);
    circle(c, ax, ay, 4.5, col);
    uText(stage, s, lx, ly, {size, weight: 700, color: col, align: al, ...so});
    if (o.sub) uText(stage, o.sub, lx, ly + size * 1.15, {size: 26, weight: 500, color: PAL.muted, align: al, ...so});
  });
}

// =====================================================================================================
// entry — s14~s15 (공기의 단면)
// =====================================================================================================
function entry(stage, t, p, ctx) {
  const {e} = sched(ctx.tl), c = stage.ctx;
  const A = stageA(t, e.start, e.end);
  withAlpha(c, A, () => {
    drawAir(stage, 1);
    drawRuler(stage, 1);
    drawPath(stage, 1);
    note(stage, '지구의 공기 끝자락', 170, 460, {align: 'left'});

    // ---- s14: 실제 빠르기로 되풀이되는 통과
    for (const tp of e.passes) {
      const tau = t - tp;
      if (tau < 0 || tau > e.PASS + 0.7) continue;
      const h = AIR.hTop - V_DOWN * tau, [x, y] = ptOf(Math.max(h, M.ENTRY.hEnd));
      lit(stage, k => { trail(k, ptOf, h, {life: 0.5, w: 7}); if (h > M.ENTRY.hEnd) headGlow(k, x, y, M.glowAt(h), 8); });
      if (h > M.ENTRY.hEnd) grainDot(stage, x, y, 3 + 6 * M.grainLeft(h), smooth(tau / 0.08));
    }
    // ---- 빠르기 견주기(s14)
    const bA = fadeIn(t, e.speed - 0.1, 0.35) * fadeOut(t, e.barsOut, 0.4);
    if (bA > 0.01) withAlpha(c, bA, () => {
      const g = smooth((t - e.speed) / 0.5), X = 190;
      uText(stage, '소총 총알 — 초속 약 1 km', X, 512, {size: 28, weight: 700, color: PAL.ink, ...so});
      rect(c, X, 524, Math.max(2, 12 * g), 14, 3, PAL.grey);
      uText(stage, '알갱이 — 초속 35 km', X, 582, {size: 28, weight: 700, color: PAL.ink, ...so});
      rect(c, X, 594, Math.max(2, 420 * g), 14, 3, PAL.dust);
      bigNumber(stage, '약 35배', X, 680, {size: 60, align: 'left', alpha: fadeIn(t, e.x35, 0.35)});
    });

    // ---- s15: 한 번의 느린 통과(약 6배 느리게)
    if (t >= e.slow0 - 0.05) {
      const h = e.hOf(t), hc = Math.max(h, M.ENTRY.hEnd), [x, y] = ptOf(hc), alive = h > M.ENTRY.hEnd;
      // 100 km 선 + 큰 숫자, 80 km 선 + 글
      const a100 = fadeIn(t, e.line100, 0.35);
      if (a100 > 0.01) withAlpha(c, a100, () => {
        line(c, [[AIR.rulerX, yOf(100)], [1010, yOf(100)]], rgba(PAL.line, 0.7), 2, {dash: [10, 9]});
        bigNumber(stage, '100 km', 890, yOf(100) - 18, {size: 64, align: 'right'});
      });
      const a80 = fadeIn(t, e.gone, 0.35);
      if (a80 > 0.01) withAlpha(c, a80, () => {
        line(c, [[AIR.rulerX, yOf(80)], [1010, yOf(80)]], rgba(PAL.line, 0.55), 2, {dash: [10, 9]});
        uText(stage, '약 80 km — 다 증발', 885, yOf(80) - 14, {size: 28, weight: 700, color: PAL.ink, align: 'right', ...so});
      });
      // 밝기 계기(오른쪽 끝, 높이 자와 같은 y)
      drawGlowMeter(stage, h, fadeIn(t, e.slow0, 0.35));
      // 자취와 머리
      const gA = smooth((t - e.slow0) / 0.3);
      lit(stage, k => { trail(k, ptOf, h, {life: 0.5, w: 8, a: gA}); if (alive) headGlow(k, x, y, M.glowAt(h) * gA, 9); });
      if (alive) grainDot(stage, x, y, 3 + 6 * M.grainLeft(h), gA);
      // 돋보기: 머리의 왼쪽 위(길에 수직), 200 px
      const mA = fadeIn(t, e.magIn, 0.4) * fadeOut(t, e.magOut, 0.4);
      if (mA > 0.01) {
        const mx = clamp(x - 200 * 0.743, 220, 860), my = clamp(y - 200 * 0.669, 590, 1080);
        const part = grainCloseUp(h, t - e.slow0);
        magnifier(stage, {cx: mx, cy: my, R: 140, from: [x, y], a: mA, ringR: 18}, part);
        const gx = mx + DIR[0] * 18, gy = my + DIR[1] * 18;
        callout(stage, '달궈져 증발하는 알갱이', gx - 10, gy - part.r * 0.5, 190, 572, {align: 'left', alpha: fadeIn(t, e.evap, 0.35) * mA * (alive ? 1 : fadeOut(t, e.gone, 0.4))});
      }
      // '빛납니다'는 알갱이가 거의 다 증발한 뒤에 말해진다 — 이름표는 아직 남아 빛나는 자취(증발한 기체와 둘레 공기)를 가리킨다.
      // 자취의 점은 머리가 지나간 뒤 실제 0.5초(화면 약 2.8초) 남는다 — 이름표도 자취가 사라질 때 물러난다.
      const [tx, ty] = ptOf(90);
      callout(stage, '빛나는 기체와 공기', tx + 8, ty + 6, 560, 962, {align: 'left', alpha: fadeIn(t, e.glowTag, 0.35) * fadeOut(t, e.tAt(78), 0.5)});
    }
    // 시간 칩
    const isSlow = t >= e.s15.start - 0.35;
    chip(stage, isSlow ? CHIPS.slow : CHIPS.real, 340, CHIP_Y, {alpha: fadeIn(t, e.start + 0.35, 0.4)});
  });
}

/** 밝기 계기(모형): x 900(0) ~ 1010(1), 높이 자와 같은 y. 머리가 내려온 데까지만 + 지금 자리의 점. */
function drawGlowMeter(stage, h, a) {
  if (a <= 0.01) return;
  const c = stage.ctx, X0 = 900, X1 = 1010, xg = g => X0 + (X1 - X0) * g;
  withAlpha(c, a, () => {
    uText(stage, '밝기(모형)', 955, 462, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...so});
    line(c, [[X0, yOf(110)], [X0, yOf(72)]], rgba(PAL.line, 0.35), 2);
    const pts = [], hEnd = Math.max(h, 72);
    for (let hh = 110; hh >= hEnd; hh -= 0.25) pts.push([xg(M.glowAt(hh)), yOf(hh)]);
    pts.push([xg(M.glowAt(hEnd)), yOf(hEnd)]);
    if (pts.length > 1) line(c, pts, PAL.warmHi, 3);
    if (h > 72) circle(c, xg(M.glowAt(h)), yOf(h), 6, PAL.warmHi);
  });
  unlitRect(stage, 890, yOf(110) - 10, 130, yOf(72) - yOf(110) + 20, a);
}

// =====================================================================================================
// parent — s20~s22 (두 천체 → 궤도)
// =====================================================================================================
const SUN20 = [540, 500], COMET = [290, 800], ROCK = [790, 800];
const unit = (x, y) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
const TOSUN_C = unit(SUN20[0] - COMET[0], SUN20[1] - COMET[1]), TOSUN_R = unit(SUN20[0] - ROCK[0], SUN20[1] - ROCK[1]);
const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

/** 천체의 햇빛 쪽 면에서 떨어져 나와 해 반대쪽으로 밀려가는 먼지 점(무광). rate = 초당 개수, T0 = 첫 점, keep(te) = 그 때 나온 점의 남을 확률. */
function shedDust(c, t, [cx, cy], R, toSun, {T0, T1 = Infinity, rate = 40, life = 4, keep = () => 1, seed = 0, a = 1}) {
  const k1 = Math.floor((Math.min(t, T1) - T0) * rate);
  for (let k = Math.max(0, Math.floor((t - life - T0) * rate)); k <= k1; k++) {
    const te = T0 + k / rate, tau = t - te;
    if (tau < 0 || tau > life || te > T1) continue;
    if (M.rnd(k, 71 + seed) > keep(te)) continue;
    const d0 = rot(toSun, (M.rnd(k, 72 + seed) - 0.5) * 1.7), v0 = 24 + 24 * M.rnd(k, 73 + seed), acc = 60 + 34 * M.rnd(k, 74 + seed);
    const px = cx + d0[0] * R * 0.97 + d0[0] * v0 * tau - toSun[0] * 0.5 * acc * tau * tau;
    const py = cy + d0[1] * R * 0.97 + d0[1] * v0 * tau - toSun[1] * 0.5 * acc * tau * tau;
    const al = a * smooth(tau / 0.25) * (1 - smooth((tau - (life - 1.2)) / 1.2));
    dustDot(c, px, py, 2.0 + 1.8 * M.rnd(k, 75 + seed), al);
  }
}

function parentBodies(stage, t, P, a) {
  const c = stage.ctx;
  withAlpha(c, a, () => {
    lit(stage, k => sunDisc(k, SUN20[0], SUN20[1], 34));
    // 혜성 핵: 해 쪽 면에서 먼지가 떨어져 나와 해 반대쪽(아래 왼쪽)으로 흐른다. 처음엔 드문드문, '혜성이'부터 초당 40개쯤.
    shedDust(c, t, COMET, 70, TOSUN_C, {T0: P.start - 4, rate: 55, life: 3.3, keep: te => lerp(0.3, 1, smooth((te - P.comet + 0.3) / 0.6)), seed: 0});
    matteBall(c, COMET[0], COMET[1], 70, PAL.ice, PAL.iceLo, 1, TOSUN_C[0], TOSUN_C[1]);
    // 파에톤: 떨어져 나오는 것이 거의 없다(8초에 점 두엇)
    shedDust(c, t, ROCK, 70, TOSUN_R, {T0: P.start - 4, rate: 0.3, life: 5, seed: 9});
    rockBody(c, ROCK[0], ROCK[1], 70, 1, 0.4);
    const aC = fadeIn(t, P.comet, 0.35), aR = fadeIn(t, P.rock, 0.35);
    callout(stage, '혜성 — 얼음과 먼지', COMET[0], COMET[1] - 74, COMET[0], 668, {alpha: aC});
    note(stage, '8월 페르세우스자리 유성우', COMET[0], 1190, {alpha: fadeIn(t, P.perseid, 0.35)});
    callout(stage, '파에톤 — 돌덩이 소행성', ROCK[0], ROCK[1] - 74, ROCK[0], 668, {alpha: aR});
    note(stage, '12월 쌍둥이자리 유성우', ROCK[0], 1190, {alpha: aR});
  });
}

const J150 = M.PHAETHON.epoch + (150 - M.PHAETHON.M0) / M.PHAETHON.n;   // 파에톤이 평균 근점 이각 150° 에 있는 날(s22 — 멈춰 있음)
const gOf = i => (M.rnd(i, 31) + M.rnd(i, 32) + M.rnd(i, 33) - 1.5) / 0.5;
const G_TAB = Array.from({length: 1400}, (_, i) => gOf(i));
/** s22 의 흐른 해 τ. 되감기(띠 → 뭉침) → 충돌 때 0 → 1초에 300년. */
function tauOf(t, P) {
  if (t < P.rew0) return 1800;
  if (t < P.col) return 1800 * (1 - easeInOut((t - P.rew0) / 0.5));
  return Math.min(2000, 300 * (t - P.col));   // 약 2천 년에서 멈춘다(그 연구 모형의 전제 — brief.md '띠의 유래')
}

function drawOrbit(stage, cam, J, opts) {
  if (OB) return OB.orbitScene(stage, cam, J, opts);
  return fallbackOrbit(stage, cam, J, opts);
}

function parent(stage, t, p, ctx) {
  const {p: P} = sched(ctx.tl), c = stage.ctx;
  const A = stageA(t, P.start, P.end);
  const q = smooth((t - P.toOrbit) / 0.4);              // s20 → 궤도
  withAlpha(c, A, () => {
    if (q < 1) parentBodies(stage, t, P, 1 - q);
    if (q <= 0.001) return;
    const cam = OB ? OB.CAM.top : M.orbitCam({az: 82, el: 58, scale: 250, cx: 620, cy: 700});
    const h = smooth((t - P.rew0) / 0.3);                 // s21 그림 → 가설의 모형
    let pha = null;
    // ---- s21: 지금의 궤도(1초 = 80일)
    if (h < 1) {
      const J = P.J0 + 80 * (t - P.toOrbit);
      const r = drawOrbit(stage, cam, J, {dust: q * (1 - h), earth: q * (1 - h), earthOrbit: q, phaOrbit: 0.6 * q, phaethon: {a: q * (1 - h), r: 11}, sun: q * (1 - h)});
      pha = r.phaethon;
      const aT = fadeIn(t, P.s21.start + 0.2, 0.35) * (1 - h);
      if (aT > 0.01) {
        withAlpha(c, aT, () => { c.beginPath(); c.arc(pha.x, pha.y, 22, 0, TAU); c.strokeStyle = rgba(PAL.line, 0.9); c.lineWidth = 3; c.stroke(); });
        callout(stage, '파에톤(지름 약 6 km)', pha.x + 16, pha.y + 18, 640, 1150, {align: 'left', alpha: aT});
      }
      const bandPt = cam.proj(M.posAtNu(M.PHAETHON, 150));   // 띠의 왼쪽 위 팔 — 지구의 길(x 369~)과 떨어진 자리에 글자
      callout(stage, '이 많은 먼지는 어디서?', bandPt.x - 4, bandPt.y - 4, 64, 600, {align: 'left', alpha: fadeIn(t, P.dustQ, 0.35) * (1 - h)});
    }
    // ---- s22: 가설의 모형(한꺼번에 떨어져 나와 길을 따라 퍼짐)
    if (h > 0) {
      const tau = tauOf(t, P);
      const dustFn = (el, i) => 150 + G_TAB[i] * 0.11 * tau;
      const r = drawOrbit(stage, cam, J150, {dust: h, dustFn, earth: 0.5 * h, earthAt: M.PEAK_JD, earthOrbit: 1, phaOrbit: 0.6 * h, phaethon: {a: h, r: 11}, sun: h});
      pha = r.phaethon;
      // 충돌: 뭉침 + 무광 고리가 한 번 퍼짐
      const ca = t - P.col;
      if (ca > -0.05 && ca < 0.9) withAlpha(c, (1 - smooth(ca / 0.9)) * h, () => { c.beginPath(); c.arc(pha.x, pha.y, 14 + 70 * easeInOut(ca / 0.9), 0, TAU); c.strokeStyle = PAL.line; c.lineWidth = 3; c.stroke(); });
      // 흐른 해
      const yrs = Math.round(tau / 100) * 100;
      if (t >= P.col) bigNumber(stage, yrs <= 0 ? '충돌 직후' : `약 ${yrs}년 뒤`, 1010, 1205, {size: 56, align: 'right', alpha: fadeIn(t, P.col, 0.3)});
      // 2030년 무렵: 탐사선 돋보기
      const mA = fadeIn(t, P.y2030, 0.4);
      if (mA > 0.01) probeMag(stage, t, P, pha, mA);
    }
    // 시간 칩
    const hypA = smooth((t - P.rew0) / 0.3);
    if (hypA < 1) chip(stage, CHIPS.ff80, 250, CHIP_Y, {alpha: fadeIn(t, P.toOrbit + 0.2, 0.4) * (1 - hypA)});
    if (hypA > 0) chip(stage, CHIPS.hyp, 260, CHIP_Y, {alpha: hypA});
  });
}

const PMAG = {cx: 190, cy: 660, R: 120};
function probeMag(stage, t, P, pha, a) {
  const c = stage.ctx, {cx, cy, R} = PMAG;
  const u = (t - P.probe0) / (P.probe1 - P.probe0);
  magnifier(stage, {cx, cy, R, from: [pha.x, pha.y], a, ringR: 18}, {
    matte(k) {
      rockBody(k, cx + 10, cy + 22, 46, 1, 0.4);
      if (u > -0.05 && u < 1.05) {
        const px = lerp(cx - R - 50, cx + R + 50, clamp(u)), py = cy - 52 + 10 * u;
        drawProbe(k, px, py);
      }
    },
  });
  chip(stage, '2030년 무렵(예정)', cx + 40, cy - R - 82, {alpha: a});
  uText(stage, '탐사선 DESTINY+ (일본)', 64, cy - R - 22, {size: 30, weight: 700, color: PAL.ink, alpha: a * fadeIn(t, P.japan, 0.35), ...so});
}
/** 탐사선(무광): 몸통 사각 + 태양 전지판 둘, 길이 60 px. */
function drawProbe(c, x, y) {
  rect(c, x - 30, y - 4, 18, 8, 1, '#5E6670');
  rect(c, x + 12, y - 4, 18, 8, 1, '#5E6670');
  line(c, [[x - 12, y], [x + 12, y]], '#8A8F96', 2);
  rect(c, x - 9, y - 9, 18, 18, 3, '#B7B3AC', '#6F6B66', 1.5);
}

/** orbit.mjs 가 없을 때만 쓰는 대체 그림(같은 생김새를 흉내 낸다). */
function fallbackOrbit(stage, cam, J, o = {}) {
  const c = stage.ctx, P = p => cam.proj(p), aOf = (v, d) => (v == null ? d : typeof v === 'object' ? (v.a ?? 1) : +v);
  const pts = arr => arr.map(p => { const q = P(p); return [q.x, q.y]; });
  withAlpha(c, o.earthOrbit ?? 1, () => line(c, pts(M.planetOrbit('earth')), rgba(PAL.cool, 0.85), 3));
  withAlpha(c, o.phaOrbit ?? 0, () => line(c, pts(M.orbitPath(M.PHAETHON, 300)), PAL.line, 2));
  if (!fallbackOrbit.D) fallbackOrbit.D = M.dust(1400);
  const D = fallbackOrbit.D, da = o.dust ?? 1;
  if (da > 0.01) D.forEach((el, i) => { const q = P(o.dustFn ? M.posAtM(el, o.dustFn(el, i)) : M.posSmall(el, J)); dustDot(c, q.x, q.y, 1.2 + 0.8 * el.size, da * 0.9); });
  const s = P([0, 0, 0]); if ((o.sun ?? 1) > 0.01) lit(stage, k => sunDisc(k, s.x, s.y, 16, o.sun ?? 1));
  const ph = P(M.phaethonPos(J)); rockBody(c, ph.x, ph.y, (o.phaethon && o.phaethon.r) || 9, aOf(o.phaethon, 0));
  const e = P(M.earthPos(o.earthAt ?? J)); earthBall(c, e.x, e.y, 11, aOf(o.earth, 1));
  return {sun: s, earth: e, phaethon: ph, cross: P(M.CROSS)};
}

// =====================================================================================================
// sparse — s23 (공기의 단면, 실제 간격: 2.7 px/km)
// =====================================================================================================
const SP = {px: 2.7, ground: 1200, v: M.ENTRY.speed * 2.7};   // 길 위 94.5 px/s(실제 빠르기)
SP.line = SP.ground - 100 * SP.px;                               // 100 km 선 y 930
// 남은 세 알갱이: 0.8초 간격으로 100 km 선에 닿는다. 가로 간격이 늘 270 px(= 100 km)이 되도록 닿는 자리를 잡는다.
const HIT_DX = 100 * SP.px - 0.8 * SP.v * COS_ALT;
/** 알갱이 i 가 높이 h 에 있을 때의 화면 점. */
const spPos = (i, h, X0) => { const xh = X0 + i * HIT_DX, s = (100 - h) / SIN_ALT * SP.px; return [xh - COS_ALT * s, SP.line + (100 - h) * SP.px]; };
const spH = (t, tHit) => 100 - V_DOWN * (t - tHit);
// 빽빽한 먼지 점(그림의 간격): 길 방향으로 흐름, 결정적
const FIELD = Array.from({length: 300}, (_, i) => ({u: -40 + 1560 * M.rnd(i, 81), s0: 700 * M.rnd(i, 82), r: 1.8 + 1.2 * M.rnd(i, 83), off: M.rnd(i, 84)}));

function sparse(stage, t, p, ctx) {
  const {s: S} = sched(ctx.tl), c = stage.ctx;
  const A = stageA(t, S.start, S.end);
  // 남은 셋이 '실쩨로'가 끝날 때 가로 270·540·810 쯤에 오도록 첫 알갱이가 닿는 자리를 잡는다
  const X0 = 270 - COS_ALT * (V_DOWN * (S.hits[0] - S.thinEnd)) / SIN_ALT * SP.px;
  withAlpha(c, A, () => {
    drawGround(stage, 1, SP.px, SP.ground);
    // 100 km 선
    line(c, [[40, SP.line], [1040, SP.line]], rgba(PAL.line, 0.6), 2, {dash: [10, 9]});
    // 세로 자(땅 → 100 km 선) — 가로 자와 같은 270 px
    const RX = 980;
    line(c, [[RX - 8, SP.ground], [RX + 8, SP.ground]], PAL.ink, 3);
    line(c, [[RX, SP.ground], [RX, SP.line]], PAL.ink, 3);
    line(c, [[RX - 8, SP.line], [RX + 8, SP.line]], PAL.ink, 3);
    uText(stage, '100 km', RX - 16, (SP.ground + SP.line) / 2 + 10, {size: 28, weight: 700, color: PAL.ink, align: 'right', ...so});
    // 빽빽한 먼지 점 → '실쩨로'에서 0.8초에 사라짐
    const d = DIR;
    for (let i = 0; i < FIELD.length; i++) {
      const f = FIELD[i], tGone = S.thin + 0.65 * f.off;
      const fa = 1 - smooth((t - tGone) / 0.15);
      if (fa <= 0.01) continue;
      const s = (f.s0 + SP.v * (t - S.start)) % 700, x = f.u + d[0] * s, y = 440 + d[1] * s;
      const ea = smooth((y - 452) / 30) * (1 - smooth((y - (SP.line - 40)) / 36));
      if (ea > 0.01 && x > -10 && x < 1090) dustDot(c, x, y, f.r, fa * ea);
    }
    // 남은 세 알갱이와 별똥별
    const gr = lerp(2.4, 6.5, smooth((t - S.thin) / 0.8));
    for (let i = 0; i < 3; i++) {
      const tHit = S.hits[i], h = spH(t, tHit), alive = h > M.ENTRY.hEnd, [x, y] = spPos(i, Math.max(h, M.ENTRY.hEnd), X0);
      const vis = smooth((y - 452) / 30);
      lit(stage, k => { trail(k, hh => spPos(i, hh, X0), h, {life: 0.5, w: 6}); if (alive) headGlow(k, x, y, M.glowAt(h), 7); });
      if (alive) grainDot(stage, x, y, gr * (h > 100 ? 1 : 0.4 + 0.6 * M.grainLeft(h)), vis);
    }
    // 가로 자: 가운데 둘(1·2번) 사이 — 둘을 따라 내려온다
    const rA = fadeIn(t, S.ruler, 0.4) * fadeOut(t, S.hits[1] + 0.35, 0.3);
    if (rA > 0.01) {
      const p1 = spPos(1, spH(t, S.hits[1]), X0), p2 = spPos(2, spH(t, S.hits[2]), X0), ry = Math.min(p1[1], p2[1]) - 44;
      withAlpha(c, rA, () => {
        line(c, [[p1[0], p1[1] - 10], [p1[0], ry]], rgba(PAL.line, 0.55), 2, {dash: [5, 6]});
        line(c, [[p2[0], p2[1] - 10], [p2[0], ry]], rgba(PAL.line, 0.55), 2, {dash: [5, 6]});
        line(c, [[p1[0], ry + 9], [p1[0], ry], [p2[0], ry], [p2[0], ry + 9]], PAL.ink, 3);
        uText(stage, '알갱이 사이 약 100 km', (p1[0] + p2[0]) / 2, ry - 24, {size: 30, weight: 700, color: PAL.ink, align: 'center', ...so});
      });
    }
    // 칩(무대 위쪽)
    const k = smooth((t - S.thinEnd + 0.2) / 0.4);
    if (k < 1) chip(stage, CHIPS.dense, 540, 470, {alpha: fadeIn(t, S.start + 0.35, 0.4) * (1 - k)});
    if (k > 0) chip(stage, CHIPS.sparse, 540, 470, {alpha: k});
  });
}

export const scenesC = {entry, parent, sparse};
/** 확인용(도구·시험): 장면 수치. */
export const _test = {sched, spPos, HIT_DX, SP, tauOf};

// =====================================================================================================
// 머리글(PLAN 5절)
// =====================================================================================================
export function titlesC(tl) {
  const {e, p, s} = sched(tl);
  return {
    entry: [[e.start, '공기에 뛰어드는 알갱이', '초속 35킬로미터'], [e.s15.start, '땅 위 100킬로미터', '달궈져 증발하며 빛난다']],
    parent: [[p.start, '먼지를 남긴 천체', '혜성이 아니라 돌덩이'], [p.s21.start, '아직 수수께끼', '돌덩이가 남긴 이 많은 먼지'], [p.s22.start, '한 가지 가설', '한꺼번에 떨어져 나왔다']],
    sparse: [[s.start, '실제 간격', '알갱이 사이 약 100킬로미터']],
  };
}

// =====================================================================================================
// 소리(PLAN 7절) — sound.json events 에 그대로. 화면의 사건과 같은 시각(sched). 기본음 700 Hz 아래, 음악 없음.
// =====================================================================================================
export function soundsC(tl) {
  const {e, p, s} = sched(tl), E = [];
  const r3 = v => Math.round(v * 1000) / 1000;
  const ev = (id, at, kind, params, means) => { if (Number.isFinite(at) && at >= 0 && at < tl.duration) E.push({id, at: r3(at), kind, params, means}); };
  const tick = (id, at, freq, means, gain = -30) => ev(id, at, 'tick', {freq, decay: 0.05, gain_db: gain}, means);
  const tone = (id, at, freq, means, gain = -28, dur = 0.4) => ev(id, at, 'tone', {freq, dur, wave: 'sine', attack: 0.01, decay: dur - 0.05, harmonics: [1, 0.25], gain_db: gain}, means);
  const chirp = (id, at, dur, f0, f1, means, gain = -29) => ev(id, at, 'chirp', {points: [[0, f0, 0.0], [0.06, f0, 0.5], [r3(dur), f1, 0.4], [r3(dur + 0.06), f1, 0]], harmonics: [1, 0.3], gain_db: gain}, means);
  const hum = (id, at, dur, means, freq = 70, gain = -34) => ev(id, at, 'chirp', {points: [[0, freq, 0], [0.3, freq, 0.6], [r3(Math.max(0.4, dur - 0.3)), freq, 0.6], [r3(dur), freq, 0]], harmonics: [1, 0.5, 0.2], gain_db: gain}, means);
  // entry
  e.passes.forEach((tp, i) => chirp(`c_pass${i + 1}`, tp + (AIR.hTop - (M.ENTRY.hGlow + 4)) / V_DOWN, 0.8, 560, 180, `알갱이가 실제 빠르기로 104 km 아래로 들어서며 자취가 빛남(${i + 1}번째 통과)`));
  tick('c_speed', e.speed, 330, '빠르기 막대가 자라기 시작(소총 총알 · 알갱이)', -32);
  tone('c_35x', e.x35, 262, "큰 숫자 '약 35배'", -30);
  tick('c_100', e.line100, 392, "100 km 선과 큰 숫자 '100 km'가 나타남", -30);
  const t100 = e.tAt(M.ENTRY.hGlow), t88 = e.tAt(88);
  ev('c_glow', t100, 'swell', {freqs: [196, 294], dur: r3(e.gone - t100), attack: r3(t88 - t100), gain_db: -28}, '느린 통과: 100 km 에서 빛이 세지기 시작해 약 88 km 에서 가장 밝고 80 km 에서 다 증발');
  tick('c_gone', e.gone, 220, "'약 80 km — 다 증발'", -32);
  // parent
  hum('c_comet', p.comet - 0.2, p.s21.start - p.comet + 0.2, '혜성의 해 쪽 면에서 먼지가 떨어져 흘러감', 82, -35);
  tick('c_rock', p.rock, 247, "이름표 '파에톤 — 돌덩이 소행성'", -32);
  hum('c_orbit', p.toOrbit, p.rew0 - p.toOrbit, '궤도 무대 — 먼지와 파에톤이 1초에 80일로 돎', 65, -35);
  tick('c_col', p.col, 300, '가설의 모형: 먼지가 파에톤 자리에 뭉침(충돌) + 고리가 퍼짐', -28);
  chirp('c_spread', p.col + 0.1, 2.4, 180, 420, '뭉친 먼지가 길을 따라 앞뒤로 퍼져 띠가 됨', -32);
  tone('c_probe', (p.probe0 + p.probe1) / 2, 330, '돋보기 안에서 탐사선이 파에톤 옆을 지나감', -30, 0.6);
  // sparse
  chirp('c_thin', s.thin, 0.8, 440, 160, "빽빽한 먼지 점이 사라지고 세 알갱이만 남음('실제로')", -31);
  s.hits.forEach((th, i) => tick(`c_meteor${i + 1}`, th + (100 - (M.ENTRY.hGlow + 4)) / V_DOWN + 0.05, 520 - 60 * i, `남은 알갱이 ${i + 1}번이 100 km 선 아래에서 별똥별이 됨`, -31));
  return E;
}
