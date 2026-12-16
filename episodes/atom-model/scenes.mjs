// 93 원자 모형 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다 — 소리(make_sound.mjs)도 같은 시각표를 쓴다.
// 무대는 모두 three.js 3D(world3d.mjs, drawThree): 핵·전자·궤도 고리·돌턴의 공·톰슨의 덩어리·금박·알파 입자·구름의 점·
// 그래프 판(거리별 점 수, 에너지 곡선). 2D 는 바탕·글(머리글·이름표·쪽지·숫자)·자막·계기 눈금만.
// 영상미 문법: 움직이는 것은 사슬의 고리 — 궤도 그림이 점으로 풀려 구름이 되고(hook·wave), 도는 전자가 빛을 내며 나선으로
// 떨어지고(collapse), 잴 때마다 점 하나가 찍혀 구름과 거리 막대가 함께 쌓이고(cloud), 구름을 좁히면 에너지 곡선 위의 공이 오른다(stable).
// 빛나는 것(glowMat → HDR 빛 지도): 도는 전하가 내보내는 빛(퍼지는 고리·광자 줄기)과 잰 순간 발견된 자리의 번쩍임뿐.
// 색: 난색 = 핵·양전하·주제어·알파 입자, 한색 = 전자·전자 구름.
// 모형 메모: 구름의 점은 수소 1s·2p 확률 밀도에서 뽑은 점(model.mjs) — 점 하나 = 한 번 잰 자리. 핵은 크게 그렸다(실제는 원자의 수만분의 1).
// 나선은 고전 전자기학 계산의 모양(r³ ∝ 남은 시간)이고 화면은 아주 느리게 보인다(흐른 시간은 계기에 실제 값으로).
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, measured, spiralTau} from './plan.mjs';
import {N1, N2, P1, P2, R1, S1, S2, radialP, spiralR, spiralAngle, eKin, ePot, eTot, T_COLLAPSE} from './model.mjs';
import {THREE} from '../../pipeline/render/three3d.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha, rgba, arrow} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.44}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const sway = (t, base, amp, per) => base + amp * Math.sin(2 * Math.PI * t / per);
const NOTE_Y = 466;
const ORBIT_COL = '#B9C2CC';
const LOGO_ROT = [[72, 0, 0], [72, 0, 60], [72, 0, -60]];

/** 3D 한 번 그리기. */
function three(stage, names, o = {}) { W.show(...names); return W.draw(stage, o); }

// 고리 위 점의 자리(a0 단위, 원자 중심 기준) — 훅·맺음의 '궤도가 점으로 풀리는' 변형에 쓴다. 점 i 는 고리 i % 3, 각 2π·S1[i].
const RINGPOS = (() => {
  const out = new Float32Array(N1 * 3), o = new THREE.Vector3(0, 0, 0);
  for (let i = 0; i < N1; i++) {
    const rot = LOGO_ROT[i % 3], v = W.ringPoint(o, 300, rot, S1[i] * 2 * Math.PI);
    const j = ((i * 7919) % 1000) / 1000 - 0.5;
    out[i * 3] = v.x * (1 + 0.02 * j); out[i * 3 + 1] = v.y * (1 + 0.02 * j); out[i * 3 + 2] = v.z;   // 세계 1 = 100 px = 1 a0(A 100)
  }
  return out;
})();
/** 로고 원자(핵 + 궤도 고리 셋 + 전자 셋): 중심 c(px), 궤도 반지름 R, 진하기 a, 전자 각속도. */
function logoAtom(t, c, R, a, nuc = 1, eA = a) {
  const p = W.V(c[0], c[1], 0);
  if (nuc > 0.01) W.nucleus(p, 34 * R / 300, 12, nuc);
  LOGO_ROT.forEach((rot, k) => {
    W.ring(p, R, 4, ORBIT_COL, 0.85 * a, rot);
    if (eA > 0.01) W.ball(W.ringPoint(p, R, rot, t * 2.1 + k * 2.1), 15 * R / 300, PAL.electron, eA, {rough: 0.5});
  });
}
/** 구름(1s) 점 n 개와 안개: 중심 c, 배율 A, 진하기 a, 섞음 mix(0 = 고리 자리, 1 = 구름 자리), 점마다 지연. */
function cloud1s(c, A, a, n = 6500, hz = 1, mix = 1, ringA = 300, dr = 2.7, dup = false, band = null) {
  // band [y0, y1, d]: 화면 y0 위·y1 아래로 d px 에 걸쳐 점을 옅게(그림 칸의 가장자리를 자르지 않고 흐리게)
  const ao = band ? (i => { const y = c[1] - P1[i * 3 + 1] * A; return Math.min(smooth((y - band[0]) / band[2]), 1 - smooth((y - band[1] + band[2]) / band[2])); }) : null;
  const k = ringA / 300;
  const toRing = (i, out, sx) => {
    const u = smooth(clamp((mix - 0.35 * S1[(i * 13) % N1]) / 0.65));
    out[0] = lerp(RINGPOS[i * 3] * 100 / A * k, out[0], u) * sx; out[1] = lerp(RINGPOS[i * 3 + 1] * 100 / A * k, out[1], u); out[2] = lerp(RINGPOS[i * 3 + 2] * 100 / A * k, out[2], u) * sx;
  };
  W.cloudDots(P1, n, c[0], c[1], A, PAL.cloud, 0.88 * a, dr, mix >= 1 ? null : (i, out) => toRing(i, out, 1), ao);
  // dup: 같은 분포를 x·z 로 뒤집은 두 번째 표본(점 수 두 배 — 같은 1s 분포)
  if (dup) W.cloudDots(P1, n, c[0], c[1], A, PAL.cloud, 0.88 * a, dr, (i, out) => { if (mix >= 1) { out[0] = -out[0]; out[2] = -out[2]; } else toRing(i, out, -1); }, ao);
  if (hz > 0.01) W.haze(W.V(c[0], c[1], 0), 2.6 * A, hz * a);
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 로고 원자(썸네일) → 0.12~1.5초 고리가 점으로 풀려 핵 둘레의 구름(1s) → 3.6~5.0초 다시 고리(처음 상태)
// ---------------------------------------------------------------------------------------------------
const HOOK_C = [540, 915];
function hook(stage, t, p, ctx) {
  const pl = P(ctx);
  const un = prog(t, pl.hUnravel[0], pl.hUnravel[1]), back = prog(t, pl.hBack[0], pl.hBack[1]);
  const mix = un * (1 - back), ringA = 1 - smooth(clamp(mix / 0.35));
  W.aim(sway(t, 0, 8, 10), 10, HOOK_C); W.reset();
  logoAtom(t, HOOK_C, 300, ringA, 1, ringA);
  // 첫 순간: 구름은 크고 짙게(A 210, 점 18,000 개 — 고리 그림보다 넓은 자리를 채운다)
  if (mix > 0.001) cloud1s(HOOK_C, 210, smooth(clamp(mix / 0.15)), 9000, 1.6 * mix, mix, 300, 3.4, true, [600, 1250, 110]);
  three(stage, ['balls', 'rings', 'dots', 'haze'], {rect: [0, 570, 1080, 700]});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (pl.hookEnd - 0.35)) / 0.35));
}
const win = (t, a, b, d = 0.4) => fadeA(t, a, d) * (1 - fadeA(t, b, d));

// ---------------------------------------------------------------------------------------------------
// history — 돌턴의 공(1808) → 톰슨의 덩어리(1897·1904) → 금박과 알파 입자(1909) → 작은 핵(1911)
// ---------------------------------------------------------------------------------------------------
const HC = [540, 820];
// 돌턴: 두 종류의 공이 정해진 비율(1 : 1)로 붙는다 — 쌍 셋
const PAIRS = [[300, 700], [560, 980], [800, 760]];
// 톰슨: 덩어리 속 전자 자리(피보나치 구)
const PLUMS = Array.from({length: 13}, (_, i) => { const y = 1 - (i + 0.5) / 13 * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996; return [Math.cos(th) * r * 0.62, y * 0.62, Math.sin(th) * r * 0.62]; });
// 금박: 알파 입자 발사(가로 줄의 높이 · 발사 시각 차례). BOUNCE 번째는 뒤로 튕겨 나온다.
const FOIL = {x: 640, y0: 600, y1: 1110, src: 150, v: 720};
const LANES = [0.18, 0.62, 0.38, 0.84, 0.27, 0.52, 0.71, 0.45, 0.12, 0.9, 0.33, 0.58, 0.79, 0.22, 0.66, 0.41];
function history(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '원자의 이름', 'atom — 쪼갤 수 없는'], [pl.h2Dalton - 0.2, '1808 돌턴', '단단한 공'],
    [pl.h3 - 0.2, '1897 톰슨', '전자가 박힌 덩어리'], [pl.h4 - 0.2, '1909 가이거 · 마스든', '금박에 알파 입자를 쏘다'], [pl.h5 - 0.2, '1911 러더퍼드', '아주 작은 핵']]);
  const aD = 1 - fadeA(t, pl.h3 - 0.1), aT = fadeA(t, pl.h3 - 0.1) * (1 - fadeA(t, pl.h4 - 0.2)), aF = fadeA(t, pl.h4 - 0.2) * (1 - fadeA(t, pl.h5 - 0.2)), aR = fadeA(t, pl.h5 - 0.2);
  W.aim(sway(t, -6, 6, 14), 12, HC); W.reset();
  if (aD > 0.01) {
    // 하나의 단단한 공이 나타나고(아톰), 돌턴: 작아져 두 종류의 공이 짝을 짓는다
    const grow = fadeA(t, pl.h2Atom - 0.3, 0.6), split = prog(t, pl.h2Dalton - 0.2, pl.h2Dalton + 0.8), pair = prog(t, pl.h2Ball, pl.h2Ball + 1.0);
    const r0 = lerp(170, 70, split) * grow;
    W.ball(W.V(lerp(540, PAIRS[0][0], split), lerp(820, PAIRS[0][1], split), 0), r0, '#8C8F96', aD);
    PAIRS.forEach(([x, y], i) => {
      if (split < 0.02) return;
      const gx = lerp(x - 140, x, pair), sh = i === 0 ? 0 : 1;
      if (sh) W.ball(W.V(x, y, 0), 70, '#8C8F96', aD * split);
      W.ball(W.V(gx + 120, y + (i === 1 ? -10 : 10), 0), 52, '#5E7A99', aD * split);
    });
    three(stage, ['balls'], {alpha: 1});
    K.note(stage, '돌턴의 그림: 원자는 쪼개지지 않는 공, 원소마다 다른 공', 540, NOTE_Y, {alpha: aD * fadeA(t, pl.h2Dalton)});
  }
  if (aT > 0.01) {
    const plum = W.V(540, 820, 0), pin = prog(t, pl.h3Electron, pl.h3Electron + 1.2);
    W.ball(plum, 220, PAL.proton, 0.36 * aT, {rough: 0.9});
    PLUMS.forEach(([x, y, z], i) => {
      const d = 1 + 2.2 * (1 - smooth(clamp(pin * 1.6 - i * 0.05)));
      W.ball(W.V(540 + x * 220 * d, 820 - y * 220 * d, z * 220 * d), 20, PAL.electron, aT * fadeA(t, pl.h3Electron - 0.2 + i * 0.04, 0.3), {rough: 0.5});
    });
    three(stage, ['balls'], {alpha: 1});
    K.tagBox(stage, '양전하 덩어리', 300, 1130, {size: 28, alpha: aT * fadeA(t, pl.h3Pudding), color: PAL.warm});
    K.tagBox(stage, '전자', 800, 1130, {size: 28, alpha: aT * fadeA(t, pl.h3Electron + 0.4), color: PAL.cool});
    K.note(stage, '1904년 톰슨의 모형', 540, NOTE_Y, {alpha: aT * fadeA(t, pl.h3Pudding)});
  }
  if (aF > 0.01) {
    // 금박(무광 금색 얇은 판)과 왼쪽의 알파 입자 원천. 입자는 FOIL.v 로 오른쪽으로 날아가고, BOUNCE 하나만 판에서 뒤로 튕긴다.
    W.slab(W.V(FOIL.x, 855, 0), 10, FOIL.y1 - FOIL.y0, 300, PAL.gold, aF, {rough: 0.55, metal: 0.3});
    W.slab(W.V(FOIL.src - 30, 855, 0), 60, 90, 90, '#3A3A40', aF, {rough: 0.8});
    const hits = shots(pl), shown = [];
    let nFired = 0, nBack = 0;
    for (const s of hits) {
      if (t < s.t0) continue; nFired++;
      const y = lerp(FOIL.y0 + 30, FOIL.y1 - 30, s.lane), dt = t - s.t0, x = FOIL.src + FOIL.v * dt;
      if (s.back) {
        const tHit = (FOIL.x - FOIL.src) / FOIL.v;
        if (dt >= tHit) nBack++;
        const xx = dt < tHit ? x : FOIL.x - (dt - tHit) * FOIL.v * 0.8, yy = dt < tHit ? y : y - (dt - tHit) * 260;
        if (xx > 40) { W.ball(W.V(xx, yy, 0), 11, PAL.alpha, aF, {rough: 0.5}); shown.push([[FOIL.src, y], dt < tHit ? [xx, y] : [FOIL.x, y], dt < tHit ? null : [xx, yy]]); }
      } else if (x < 1100) { W.ball(W.V(x, y, 0), 11, PAL.alpha, aF, {rough: 0.5}); shown.push([[FOIL.src, y], [Math.min(x, 1080), y]]); }
    }
    for (const sgm of shown) { for (let k = 1; k < sgm.length; k++) if (sgm[k]) W.rod(W.V(...sgm[k - 1]), W.V(...sgm[k]), 2, PAL.alpha, 0.35 * aF); }
    three(stage, ['balls', 'slabs', 'rods'], {alpha: 1});
    K.tagBox(stage, '금박', FOIL.x + 50, 560, {size: 28, alpha: aF, color: PAL.gold});
    K.tagBox(stage, '알파 입자', 190, 560, {size: 28, alpha: aF, color: PAL.warm});
    withAlpha(c, aF, () => {
      K.uText(stage, `쏜 입자 ${nFired}`, 300, 1190, {size: 32, weight: 700, color: PAL.ink, align: 'center', ...K.so});
      K.uText(stage, `뒤로 튕긴 입자 ${nBack}`, 760, 1190, {size: 32, weight: 700, color: nBack ? PAL.warmHi : PAL.muted, align: 'center', ...K.so});
    });
    K.note(stage, '실제로는 수천 개에 하나꼴로 뒤로 튕겼다', 540, NOTE_Y, {alpha: aF * fadeA(t, pl.h4Back + 0.3)});
  }
  if (aR > 0.01) {
    // 금박을 가까이: 금 원자 셋(투명한 공) 속 작은 핵. 입자 대부분은 빈 곳을 지나고, 핵 가까이 온 하나만 크게 꺾인다. '수만'에 원자가 걷힌다.
    const thin = 1 - prog(t, pl.h5Small, pl.h5Nuc + 0.4), ys = [620, 840, 1060];
    ys.forEach(y => { W.ball(W.V(600, y, 0), 105, PAL.gold, 0.22 * aR * thin, {rough: 1}); W.ball(W.V(600, y, 0), 9, PAL.proton, aR, {rough: 0.55}); });
    const t0 = pl.h5 + 0.2;
    [[0.2, 720], [0.9, 935], [1.6, 845], [2.4, 520], [3.1, 1000]].forEach(([d, y], i) => {
      const dt = t - t0 - d; if (dt < 0) return;
      const near = i === 2, x = 120 + 640 * dt;
      let px = x, py = y;
      if (near && x > 600) { const s = (x - 600) / 640; px = 600 - s * 520; py = 845 - s * 380; }
      if (px > 40 && px < 1100 && py > 460) { W.ball(W.V(px, py, 0), 9, PAL.alpha, aR, {rough: 0.5}); W.rod(W.V(120, y, 0), near && x > 600 ? W.V(600, 845, 0) : W.V(px, py, 0), 2, PAL.alpha, 0.35 * aR); if (near && x > 600) W.rod(W.V(600, 845, 0), W.V(px, py, 0), 2, PAL.alpha, 0.35 * aR); }
    });
    three(stage, ['balls', 'rods'], {alpha: 1});
    K.tagBox(stage, '핵', 660, 840, {size: 28, alpha: aR * fadeA(t, pl.h5Nuc - 0.3), color: PAL.warm});
    K.note(stage, '핵은 크게 그림 — 실제 핵은 원자보다 수만 배 작다', 540, NOTE_Y, {alpha: aR * fadeA(t, pl.h5Small)});
    withAlpha(c, aR * fadeA(t, pl.h5Small), () => K.uText(stage, '질량과 양전하는 거의 다 핵에', 540, 1190, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', ...K.so}));
  }
}
let SHOTS = null;
function shots(pl) {
  if (SHOTS && SHOTS.pl === pl) return SHOTS.s;
  const s = [], tHit = (FOIL.x - FOIL.src) / FOIL.v;
  for (let k = 0; k < LANES.length; k++) s.push({t0: pl.h4Fire + k * 0.32, lane: LANES[k], back: false});
  s.push({t0: pl.h4Back - tHit, lane: 0.5, back: true});
  SHOTS = {pl, s}; return s;
}

// ---------------------------------------------------------------------------------------------------
// planet — 작은 핵 둘레를 전자가 행성처럼 도는 그림(1911 뒤에 퍼진 그림)
// ---------------------------------------------------------------------------------------------------
const AC = [540, 840];
function planet(stage, t, p, ctx) {
  const pl = P(ctx);
  K.head(stage, '러더퍼드의 원자', '행성처럼 도는 전자', fadeA(t, pl.p6 - 0.3), fadeA(t, pl.p6 - 0.3));
  W.aim(sway(t, 0, 6, 12), 12, AC); W.reset();
  logoAtom(t, AC, 300, fadeA(t, ctx.scene.start, 0.5));
  three(stage, ['balls', 'rings']);
  K.tagBox(stage, '핵', 540, 1180, {size: 28, alpha: fadeA(t, pl.p6 + 0.6), color: PAL.warm});
}

// ---------------------------------------------------------------------------------------------------
// collapse — 도는 전자가 빛을 내보내며(퍼지는 고리) 에너지를 잃고 나선으로 떨어진다. 계기: 반지름, 흐른 시간(실제 값).
// s09 — 실제 원자(구름)는 크기 그대로.
// ---------------------------------------------------------------------------------------------------
const COL_ROT = [70, 0, -10], R0 = 300;
function collapse(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, tau = spiralTau(t, pl), real = fadeA(t, pl.c9Real - 0.2, 0.6);
  K.headList(stage, t, [[0, '전자기학의 계산', '도는 전하는 빛을 낸다'], [pl.c8 - 0.2, '전자기학의 계산', '나선을 그리며 핵으로'], [pl.c9 - 0.2, '하지만 실제 원자는', '크기 그대로']]);
  W.aim(sway(t, 0, 5, 12), 14, AC); W.reset();
  const pc = W.V(AC[0], AC[1], 0), other = 1 - fadeA(t, ctx.scene.start, 0.8);
  W.nucleus(pc, 34, 12, 1);
  // 다른 두 고리는 장면 처음에 걷힌다(전자 하나만 따라간다)
  LOGO_ROT.slice(1).forEach(rot => W.ring(pc, 300, 4, ORBIT_COL, 0.85 * other, rot));
  const fade = 1 - real, th0 = 2.1 * pl.c7Light;
  const angAt = (q, tt) => q <= 0 ? 2.1 * tt : th0 + spiralAngle(q, 5);
  if (fade > 0.01) {
    W.ring(pc, 300, 4, ORBIT_COL, 0.85 * (1 - fadeA(t, pl.c7Light, 1.0)) * fade, COL_ROT);
    // 자취(잔상): 지나온 나선
    if (tau > 0.002) {
      const pts = [], n = 160; for (let k = 0; k <= n; k++) { const q = tau * k / n; pts.push(W.ringPoint(pc, R0 * spiralR(q), COL_ROT, angAt(Math.max(q, 1e-9), t))); }
      W.polyline(pts, 2.5, PAL.electron, 0.45 * fade);
    }
    if (tau < 0.999) W.ball(W.ringPoint(pc, Math.max(4, R0 * spiralR(tau)), COL_ROT, angAt(tau, t)), 15, PAL.electron, fade, {rough: 0.5});
    // 빛: 0.4초마다 전자 자리에서 퍼지는 고리(궤도 면에 누움). 세기는 반지름이 줄수록 세게(라모어: 반지름⁻⁴ — 화면에서는 눌러 그림).
    if (t > pl.c7Light) {
      for (let k = 0; k < 8; k++) {
        const t0 = pl.c7Light + Math.floor((t - pl.c7Light) / 0.4) * 0.4 - k * 0.4; if (t0 < pl.c7Light || t0 > pl.c8Time) continue;
        const age = t - t0, q = spiralTau(t0, pl), rr = R0 * spiralR(q), src = W.ringPoint(pc, rr, COL_ROT, angAt(Math.max(q, 1e-9), t0));
        const I = Math.min(1, 0.35 * Math.pow(R0 / Math.max(rr, 60), 1.2)) * (1 - age / 3.2) * fade;
        if (I > 0.02) W.ring(src, 20 + age * 260, 3, PAL.light, I, COL_ROT, true);
      }
    }
  }
  if (real > 0.01) cloud1s(AC, 100, real, 6500, 1);
  three(stage, ['balls', 'rings', 'grings', 'rods', 'dots', 'haze'], {rect: [0, 430, 1080, 830]});
  // 계기: 반지름 막대(같은 자 — 300 px = 처음 반지름) + 흐른 시간(계산)
  const am = fadeA(t, pl.c7, 0.5) * (1 - real);
  if (am > 0.01) withAlpha(c, am, () => {
    const x0 = 240, y = 1195, L = 600;
    K.unlitRect(stage, 60, y - 50, 900, 100, 1);
    rect(c, x0, y - 12, L, 24, 8, rgba('#0E0E10', 0.9), PAL.border, 2);
    rect(c, x0 + 3, y - 9, Math.max(0, (L - 6) * spiralR(tau)), 18, 5, PAL.cool);
    K.uText(stage, '반지름', x0 - 20, y + 2, {size: 28, weight: 700, color: PAL.muted, align: 'right', ...K.so});
    const tv = tau * T_COLLAPSE * 1e11;
    K.uText(stage, `흐른 시간 ${tv.toFixed(2)} × 10⁻¹¹ 초`, 540, y - 52, {size: 30, weight: 700, color: tau >= 0.999 ? PAL.warmHi : PAL.ink, align: 'center', ...K.so});
  });
  K.note(stage, '고전 전자기학의 계산 · 화면은 아주 느리게', 540, NOTE_Y, {alpha: fadeA(t, pl.c7Light) * (1 - real)});
  K.bigNumber(stage, '100억분의 1초도 안 걸림', 540, 560, {size: 52, alpha: fadeA(t, pl.c8Time) * (1 - real)});
  K.tagBox(stage, '실제 원자 — 수십억 년 뒤에도 그대로', 540, 1195, {size: 30, alpha: fadeA(t, pl.c9Years - 0.2), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// bohr — 1913: 띄엄띄엄 놓인 궤도(반지름 1 : 4 : 9)만 허락. 그 위에서는 빛이 없다. 바깥 → 안쪽으로 건너갈 때 정해진 색의 빛.
// ---------------------------------------------------------------------------------------------------
const B_ROT = [60, 0, 0], BA = 40;
function bohr(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '1913 보어', '띄엄띄엄 놓인 궤도'], [pl.b11 - 0.2, '1913 보어', '수소 빛의 색은 맞혔지만'], [pl.b11Why - 0.2, '1913 보어', '왜 이 궤도만일까']]);
  W.aim(sway(t, 0, 6, 12), 14, AC); W.reset();
  const pc = W.V(AC[0], AC[1], 0);
  W.nucleus(pc, 14, 1, 1);
  const why = t > pl.b11Why ? 0.55 + 0.45 * Math.cos((t - pl.b11Why) * 5) : 1;
  [1, 2, 3].forEach((n, k) => W.ring(pc, n * n * BA, 3.5, ORBIT_COL, 0.85 * fadeA(t, pl.b10Orbits + k * 0.3, 0.4) * why, B_ROT));
  // 전자: 셋째 궤도를 돌다가 '색을'에 둘째로 건너간다(0.25초). 각속도는 n⁻³(보어 모형 — 화면은 느리게).
  const jump = pl.b11Color, q = smooth(clamp((t - jump) / 0.25)), n = q < 1 ? lerp(3, 2, q) : 2;
  const ang = 1.2 + (t - ctx.scene.start) * 2.4 / Math.pow(n, 1.5);
  W.ball(W.ringPoint(pc, n * n * BA, B_ROT, ang), 13, PAL.electron, fadeA(t, ctx.scene.start, 0.5), {rough: 0.5});
  // 광자 줄기(빛, glow): 건너간 자리에서 오른쪽 위로 — 물결 모양 막대
  if (t > jump) {
    const src = W.ringPoint(pc, 4 * BA, B_ROT, 1.2 + (jump - ctx.scene.start) * 2.4 / Math.pow(2.5, 1.5)), age = t - jump, L = Math.min(560, age * 520), pts = [];
    const sp = W.project(src);
    for (let k = 0; k <= 70; k++) { const s = k / 70 * L, x = sp[0] + s * 0.8, y = sp[1] - s * 0.6, wv = 14 * Math.sin(s / 18 - age * 12); pts.push(W.V(x + wv * 0.6, y + wv * 0.8, 40)); }
    const I = 1 - fadeA(t, jump + 2.6, 0.8);
    if (I > 0.02) W.polyline(pts, 4, '#FF6A55', I, true);
  }
  three(stage, ['balls', 'rings', 'rods']);
  [1, 2, 3].forEach((n, k) => { const [x, y] = W.project(W.ringPoint(pc, n * n * BA, B_ROT, 0)); K.uText(stage, `n = ${n}`, x + 14, y + 10, {size: 26, weight: 700, color: PAL.muted, align: 'left', alpha: fadeA(t, pl.b10Orbits + k * 0.3), ...K.so}); });
  K.note(stage, '보어의 가정: 이 궤도 위에서는 빛을 내지 않는다', 540, NOTE_Y, {alpha: fadeA(t, pl.b10NoLight) * (1 - fadeA(t, pl.b11 - 0.2))});
  K.tagBox(stage, '수소의 붉은 빛 656 nm', 760, 600, {size: 26, alpha: fadeA(t, jump + 0.4) * (1 - fadeA(t, jump + 3.2)), color: PAL.warm});
  K.tagBox(stage, '왜 이 궤도만?', 540, 1190, {size: 32, alpha: fadeA(t, pl.b11Why), color: PAL.warm});
}

// ---------------------------------------------------------------------------------------------------
// wave — 1926: 궤도 위 알갱이 → 고리를 따라 떨리는 파동(정상파, 다섯 마디) → 핵 둘레의 구름(1s)으로 퍼짐
// ---------------------------------------------------------------------------------------------------
const WAVE_ROT = [56, 0, 0], WR = 260;
function wave(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[0, '1926 슈뢰딩거', '전자를 파동으로'], [pl.v13 - 0.2, '지금의 원자 모형', '확률로 퍼진 전자']]);
  W.aim(sway(t, 0, 8, 12), 14, AC); W.reset();
  const pc = W.V(AC[0], AC[1], 0), wv = fadeA(t, pl.v12Wave - 0.4, 0.8), spread = prog(t, pl.v13Spread - 0.5, pl.v13Spread + 1.6);
  W.nucleus(pc, 14, 1, 1);
  // 알갱이(전자 공)는 '파동으로'에 녹는다
  W.ball(W.ringPoint(pc, WR, WAVE_ROT, 1 + t * 1.4), 14, PAL.electron, 1 - wv, {rough: 0.5});
  W.ring(pc, WR, 2.5, ORBIT_COL, 0.4 * (1 - wv), WAVE_ROT);
  // 파동: 고리 둘레의 점 1,400 개, 반지름이 sin(5θ)·cos(ωt) 로 떨린다. 퍼질 때 점이 구름 자리(1s, A 100)로 옮겨 간다.
  if (wv > 0.01) {
    const n = 7000, amp = 0.17 * Math.cos((t - pl.v12) * 4);
    const A = 100, k = 0.01 * A;
    W.cloudDots(P1, n, AC[0], AC[1], A, PAL.cloud, 0.9 * wv, 2.7, (i, out) => {
      const th = S1[i] * 2 * Math.PI, rr = WR * (1 + amp * Math.sin(5 * th)) + ((i * 37) % 9 - 4) * 0.8;
      const v = W.ringPoint(new THREE.Vector3(0, 0, 0), rr, WAVE_ROT, th);
      const u = smooth(clamp((spread - 0.35 * S1[(i * 13) % N1]) / 0.65));
      out[0] = lerp(v.x / k, out[0], u); out[1] = lerp(v.y / k, out[1], u); out[2] = lerp(v.z / k, out[2], u);
    });
    if (spread > 0.01) W.haze(pc, 2.6 * A, spread);
  }
  three(stage, ['balls', 'rings', 'dots', 'haze']);
  K.note(stage, '고리 둘레에 딱 맞는 떨림만 남는다(그림)', 540, NOTE_Y, {alpha: fadeA(t, pl.v12Wave) * (1 - fadeA(t, pl.v13 - 0.2))});
  K.tagBox(stage, '발견될 확률로 퍼진 전자', 540, 1190, {size: 32, alpha: fadeA(t, pl.v13Prob), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// cloud — 잴 때마다 점 하나(번쩍) → 수없이 쌓으면 구름. 아래 판: 거리별 점 수(같은 자 — 핵 바로 아래가 0).
// 봉우리 = 1 a0 = 0.053 nm, 보어의 첫 궤도 반지름 고리와 겹친다.
// ---------------------------------------------------------------------------------------------------
const MC = [300, 750], MA = 88, HIST = {y: 1222, h: 170, dr: 0.2, nb: 30};
function cloudScene(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, n = measured(t, pl);
  K.headList(stage, t, [[0, '전자의 위치를 재면', '매번 한 점'], [pl.m15 - 0.2, '수없이 쌓으면', '확률의 구름'], [pl.m16 - 0.2, '거리별 점 수', '가장 많은 곳 0.053 nm']]);
  W.aim(0, 0, MC); W.reset();
  const pc = W.V(MC[0], MC[1], 0);
  W.ball(pc, 9, PAL.proton, 1, {rough: 0.55});
  const bA = fadeA(t, pl.m16Bohr - 0.2, 0.5), pk = fadeA(t, pl.m16Peak - 0.2, 0.5);
  W.cloudDots(P1, n, MC[0], MC[1], MA, PAL.cloud, 0.92 * (1 - 0.5 * Math.max(bA, 0.6 * pk)), n < 60 ? 5.5 : 2.6);
  // 방금 잰 자리의 번쩍임(빛): 하나씩 잴 때는 그 점, 빨리 쌓일 때는 새 점 몇 개
  const flash = (i, age) => { if (age < 0 || age > 0.45) return; const k = 1 - age / 0.45; W.glows.add(pc.x + P1[i * 3] * MA * 0.01, pc.y + P1[i * 3 + 1] * MA * 0.01, pc.z + P1[i * 3 + 2] * MA * 0.01, 9 * k + 4, W.glowInk(PAL.cloud, 2.2 * k)); };
  if (t < pl.mSlow) { for (let i = Math.max(0, n - 2); i < n; i++) flash(i, t - (pl.m0 + i * pl.mGap)); }
  else if (n < N1) { const step = Math.max(1, Math.floor((n - measured(t - 0.12, pl)) / 6)); for (let i = Math.max(0, n - 60); i < n; i += step) flash(i, 0.1 + 0.3 * ((n - i) / 60)); }
  // 거리별 점 수 막대(판 위) — x = 핵 자리 + 거리 · MA
  const ha = fadeA(t, pl.m15Stack, 0.6);
  W.slab(W.V(MC[0] + HIST.nb * HIST.dr * MA / 2, HIST.y - HIST.h / 2 - 6, -8), HIST.nb * HIST.dr * MA + 30, HIST.h + 30, 4, '#1C1C21', 0.92 * ha, {flat: true, bias: 5});
  const h = radialHistLocal(n), norm = Math.max(1, n) * HIST.dr * 0.541 * 1.12;
  for (let b = 0; b < HIST.nb; b++) {
    const x = MC[0] + (b + 0.5) * HIST.dr * MA, hh = Math.min(1, h[b] / norm) * HIST.h;
    if (hh > 0.5) W.rod(W.V(x, HIST.y, 0), W.V(x, HIST.y - hh, 0), HIST.dr * MA * 0.8, PAL.cloud, 0.85 * ha);
  }
  W.rod(W.V(MC[0] - 4, HIST.y, 1), W.V(MC[0] + HIST.nb * HIST.dr * MA + 10, HIST.y, 1), 3, PAL.grey, ha);
  // 보어의 첫 궤도(반지름 1 a0) 고리 + 봉우리에서 올라가는 선
  if (pk > 0.01) { const x = MC[0] + MA; for (let y = HIST.y - HIST.h - 10; y > MC[1] + 10; y -= 26) W.rod(W.V(x, y, 2), W.V(x, y - 13, 2), 3, PAL.warm, pk); }
  three(stage, ['balls', 'dots', 'glow', 'slabs', 'rods', 'rings'], {rect: [0, 430, 1080, 830]});
  // 보어의 첫 궤도 고리는 구름 위에 얹는 계기 표시(2D 점선) — 3D 고리는 앞쪽 점에 가려 보이지 않는다
  if (bA > 0.01) withAlpha(c, bA, () => { c.save(); c.setLineDash([14, 9]); c.lineWidth = 4; c.strokeStyle = PAL.warmHi; c.beginPath(); c.arc(MC[0], MC[1], MA, 0, 2 * Math.PI); c.stroke(); c.restore(); });
  // 2D 글: 눈금·이름·수
  withAlpha(c, ha, () => {
    K.uText(stage, '0', MC[0], HIST.y + 26, {size: 24, color: PAL.muted, align: 'center'});
    K.uText(stage, '핵에서의 거리 →', MC[0] + 420, HIST.y + 26, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    K.uText(stage, '거리별 점 수', MC[0] + 520, HIST.y - HIST.h + 4, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
  });
  K.uText(stage, '0.053 nm', MC[0] + MA, HIST.y + 26, {size: 26, weight: 700, color: PAL.warmHi, align: 'center', alpha: pk, ...K.so});
  K.tagBox(stage, '보어의 첫 궤도', MC[0] + 200, MC[1] - 150, {size: 26, alpha: bA, color: PAL.warm});
  const ca = 1 - fadeA(t, pl.m16Peak - 0.3);
  withAlpha(c, fadeA(t, pl.m0 - 0.3) * ca, () => {
    K.uText(stage, '잰 횟수', 800, 560, {size: 28, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, K.fmt(n), 800, 625, {role: 'display', size: 64, weight: 700, color: PAL.ink, align: 'center', ...K.so});
  });
  K.bigNumber(stage, '0.053 nm', 800, 600, {size: 70, sub: '가장 많이 발견되는 거리', alpha: pk});
  K.note(stage, '수소 원자 · 점 하나 = 한 번 잰 자리', 540, NOTE_Y, {alpha: fadeA(t, ctx.scene.start + 0.2) * (1 - fadeA(t, pl.m15Stack))});
}
function radialHistLocal(n) {
  const h = new Float32Array(HIST.nb), m = Math.min(N1, n);
  for (let i = 0; i < m; i++) { const b = Math.floor(R1[i] / HIST.dr); if (b < HIST.nb) h[b]++; }
  return h;
}

// ---------------------------------------------------------------------------------------------------
// stable — ① 구름은 모양이 그대로 → 빛 계기 0. ② 좁히면 운동 에너지 ↑(에너지 곡선 위 공이 오름). ③ 맞서는 곳(1 a0)이 가장 낮은 상태.
// ---------------------------------------------------------------------------------------------------
const SC = [540, 735], SA = 80, EG = {x0: 200, x1: 900, y0: 1222, y1: 1010, r0: 0.35, r1: 2.8, e0: -1.1, e1: 1.0};
const ex = r => lerp(EG.x0, EG.x1, (r - EG.r0) / (EG.r1 - EG.r0));
const ey = e => lerp(EG.y0, EG.y1, (e - EG.e0) / (EG.e1 - EG.e0));
function stable(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[0, '구름은 모양이 그대로', '빛을 내지 않는다'], [pl.t18 - 0.2, '좁게 가두면', '운동 에너지가 커진다'], [pl.t19 - 0.2, '맞서는 곳', '가장 낮은 상태']]);
  // 구름 크기 s(a0 배): 1 → '좁게'에서 0.42 로 → '핵이'부터 '가장'까지 1 로 돌아와 멈춘다
  const sq = prog(t, pl.t18Squeeze - 0.2, pl.t18Up + 0.2), rel = prog(t, pl.t19Pull, pl.t19Low + 0.3);
  const s = lerp(lerp(1, 0.42, sq), 1, rel);
  W.aim(sway(t, 0, 10, 14), 10, SC); W.reset();
  const pc = W.V(SC[0], SC[1], 0);
  W.ball(pc, 9, PAL.proton, 1, {rough: 0.55});
  cloud1s(SC, SA * s, 1, 7000, 1);
  three(stage, ['balls', 'dots', 'haze'], {rect: [0, 430, 1080, 830]});
  // 에너지 계기(2D — 화면에 붙은 그래프): 합(흰), 운동 에너지(난색), 당김(한색). 공 = 지금 구름 크기. 범위 밖은 그리지 않는다.
  const ga = fadeA(t, pl.t18 - 0.3, 0.6);
  if (ga > 0.01) withAlpha(c, ga, () => {
    K.unlitRect(stage, EG.x0 - 50, EG.y1 - 30, EG.x1 - EG.x0 + 100, EG.y0 - EG.y1 + 70, 1);
    rect(c, EG.x0 - 30, EG.y1 - 22, EG.x1 - EG.x0 + 60, EG.y0 - EG.y1 + 40, 10, rgba('#141418', 0.92), PAL.border, 2);
    const curve = (f, col, w) => { const pts = []; for (let k = 0; k <= 160; k++) { const r = lerp(EG.r0, EG.r1, k / 160), e = f(r); if (e < EG.e0 || e > EG.e1) { if (pts.length > 1) break; pts.length = 0; continue; } pts.push([ex(r), ey(e)]); } if (pts.length > 1) line(c, pts, col, w); };
    line(c, [[EG.x0, ey(0)], [EG.x1, ey(0)]], PAL.grey, 2);
    curve(eKin, PAL.warm, 3); curve(ePot, PAL.cool, 3); curve(eTot, PAL.ink, 5);
    const fl = fadeA(t, pl.t19Floor - 0.2, 0.4);
    if (fl > 0.01) withAlpha(c, fl, () => line(c, [[EG.x0, ey(-0.5) + 9], [EG.x1, ey(-0.5) + 9]], PAL.warmHi, 3, {dash: [14, 10]}));
    c.beginPath(); c.arc(ex(s), ey(eTot(s)) - 12, 12, 0, 2 * Math.PI); c.fillStyle = PAL.warmHi; c.fill();
  });
  // 빛 계기(①): 0
  const la = fadeA(t, pl.t17NoLight - 0.2) * (1 - fadeA(t, pl.t18 - 0.3));
  withAlpha(c, la, () => {
    const x0 = 300, y = 1150, L = 480; K.unlitRect(stage, 100, y - 60, 880, 110, 1);
    rect(c, x0, y - 12, L, 24, 8, rgba('#0E0E10', 0.9), PAL.border, 2);
    K.uText(stage, '내보내는 빛', x0 - 20, y + 2, {size: 28, weight: 700, color: PAL.muted, align: 'right', ...K.so});
    K.uText(stage, '0', x0 + L + 30, y + 2, {size: 32, weight: 700, color: PAL.warmHi, align: 'left', ...K.so});
  });
  K.note(stage, '구름은 도는 것이 아니라 그 자리에 머문다', 540, NOTE_Y, {alpha: fadeA(t, pl.t17Same) * (1 - fadeA(t, pl.t18 - 0.3))});
  withAlpha(c, ga, () => {
    K.uText(stage, '구름 크기 →', EG.x1 - 70, EG.y0 - 6, {size: 24, weight: 500, color: PAL.muted, align: 'center'});
    K.uText(stage, '운동 에너지', ex(0.75) + 16, ey(0.8), {size: 24, weight: 700, color: PAL.warmHi, align: 'left', ...K.so});
    K.uText(stage, '핵의 당김', ex(1.25), ey(ePot(1.25)) + 28, {size: 24, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
    K.uText(stage, '합', ex(2.3), ey(eTot(2.3)) - 18, {size: 24, weight: 700, color: PAL.ink, align: 'center', ...K.so});
  });
  K.tagBox(stage, '가장 낮은 상태 — 더 내려갈 곳이 없다', 540, NOTE_Y, {size: 28, alpha: fadeA(t, pl.t19Floor), color: PAL.warm});
  K.note(stage, '어림 그림: 에너지 = 운동 에너지 + 당김(크기의 함수)', 540, NOTE_Y, {alpha: fadeA(t, pl.t18 - 0.1) * (1 - fadeA(t, pl.t19Floor - 0.3))});
}

// ---------------------------------------------------------------------------------------------------
// shapes — 공 모양(s)과 아령 모양(p, 같은 자) → 이름 '오비탈'(1932) — 안의 길은 없다 → 두 원자의 구름이 겹쳐 수소 분자
// ---------------------------------------------------------------------------------------------------
const FA = 36, F1 = [290, 820], F2 = [760, 820];
function shapes(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[0, '에너지가 높은 상태', 's 오비탈과 p 오비탈'], [pl.f21 - 0.2, '1932 멀리컨', 'orbital ← orbit(궤도)'], [pl.f22 - 0.2, '구름이 겹치면', '분자']]);
  const bond = prog(t, pl.f22Bond - 0.4, pl.f22Bond + 1.4), pa = 1 - fadeA(t, pl.f22 - 0.3, 0.6);
  W.aim(sway(t, 18, 14, 16), 12, [540, 820]); W.reset();
  if (pa > 0.01) {
    W.ball(W.V(...F1, 0), 7, PAL.proton, pa, {rough: 0.55}); W.ball(W.V(...F2, 0), 7, PAL.proton, pa, {rough: 0.55});
    W.cloudDots(P1, 4500, F1[0], F1[1], FA, PAL.cloud, 0.9 * pa * fadeA(t, pl.f20S - 0.4), 2.4);
    W.haze(W.V(...F1, 0), 2.6 * FA, pa * fadeA(t, pl.f20S - 0.4));
    const pA = pa * fadeA(t, pl.f20P - 0.4, 0.6);
    W.cloudDots(P2, N2, F2[0], F2[1], FA, PAL.cloud, 0.9 * pA, 2.4);
    W.haze(W.V(F2[0], F2[1] - 4.4 * FA, 0), 3.3 * FA, pA, '#8EC3F5', 1.15); W.haze(W.V(F2[0], F2[1] + 4.4 * FA, 0), 3.3 * FA, pA, '#8EC3F5', 1.15);
    // 이름 '오비탈'(궤도에서 따옴) — 그러나 그 안에 도는 길은 없다: 고리 그림이 잠깐 겹쳤다 사라진다
    const gh = fadeA(t, pl.f21Name, 0.4) * (1 - fadeA(t, pl.f21NoPath - 0.3, 0.6));
    W.ring(W.V(...F2, 0), 3.4 * FA, 4.5, ORBIT_COL, 0.95 * gh * pa, [70, 0, 0]);
    W.ring(W.V(...F1, 0), 2.4 * FA, 4.5, ORBIT_COL, 0.95 * gh * pa, [70, 0, 0]);
  }
  if (bond > 0.01) {
    // 수소 원자 둘(1s)이 다가와 구름이 겹친다 — 핵 사이 1.4 a0(0.074 nm, 같은 자 FA 에서는 너무 붙어 보여 크게 그림: A = 70)
    const A = 70, d = lerp(5.5, 1.4, bond) * A / 2;
    const L = [540 - d, 820], R = [540 + d, 820], ba = fadeA(t, pl.f22 - 0.3, 0.6);
    W.ball(W.V(...L, 0), 8, PAL.proton, ba); W.ball(W.V(...R, 0), 8, PAL.proton, ba);
    W.cloudDots(P1, 3800, L[0], L[1], A, PAL.cloud, 0.85 * ba, 2.4); W.cloudDots(P1.subarray(3800 * 3), 3800, R[0], R[1], A, PAL.cloud, 0.85 * ba, 2.4);
    W.haze(W.V(...L, 0), 2.4 * A, ba); W.haze(W.V(...R, 0), 2.4 * A, ba);
  } else if (fadeA(t, pl.f22 - 0.3, 0.6) > 0.01) {
    const A = 70, d = 5.5 * A / 2, ba = fadeA(t, pl.f22 - 0.3, 0.6);
    W.cloudDots(P1, 3800, 540 - d, 820, A, PAL.cloud, 0.85 * ba, 2.4); W.cloudDots(P1.subarray(3800 * 3), 3800, 540 + d, 820, A, PAL.cloud, 0.85 * ba, 2.4);
  }
  three(stage, ['balls', 'dots', 'haze', 'rings'], {rect: [0, 430, 1080, 830]});
  K.tagBox(stage, 's 오비탈', F1[0], 1190, {size: 30, alpha: pa * fadeA(t, pl.f20S), color: PAL.cool});
  K.tagBox(stage, 'p 오비탈', F2[0], 1190, {size: 30, alpha: pa * fadeA(t, pl.f20P), color: PAL.cool});
  K.note(stage, '수소 원자의 1s · 2p 구름(같은 자)', 540, NOTE_Y, {alpha: pa * fadeA(t, pl.f20P)});
  K.tagBox(stage, '도는 길은 없다', F2[0], 520, {size: 28, alpha: pa * fadeA(t, pl.f21NoPath - 0.3), color: PAL.warm});
  K.tagBox(stage, '수소 분자', 540, 1190, {size: 30, alpha: fadeA(t, pl.f22Mol), color: PAL.cool});
  K.note(stage, '두 원자를 크게 그림', 540, NOTE_Y, {alpha: fadeA(t, pl.f22 + 0.2) });
}

// ---------------------------------------------------------------------------------------------------
// myth — 행성 그림(고리 셋)이 구름 위에 겹쳤다가 걷힌다: 핵의 발견을 담은 한 단계의 모형
// ---------------------------------------------------------------------------------------------------
function myth(stage, t, p, ctx) {
  const pl = P(ctx);
  K.head(stage, '행성 그림', '한 단계의 모형', fadeA(t, pl.y23 - 0.3), fadeA(t, pl.y23Step - 0.2));
  W.aim(sway(t, 0, 8, 12), 10, AC); W.reset();
  const g = fadeA(t, pl.y23 - 0.2, 0.5) * (1 - fadeA(t, pl.y23Step + 0.6, 0.8));
  W.ball(W.V(...AC, 0), 9, PAL.proton, 1, {rough: 0.55});
  cloud1s(AC, 100, 1, 7000, 1);
  logoAtom(t, AC, 300, g, 0, g);
  three(stage, ['balls', 'rings', 'dots', 'haze']);
  K.tagBox(stage, '1911년의 그림', 540, 1190, {size: 30, alpha: g, color: PAL.border});
}

// ---------------------------------------------------------------------------------------------------
// close — 구름(1s)을 천천히 돌아보는 카메라 + 결론 두 줄 + 끝 한 줄
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), q = smooth((t - pl.z24) / 8);
  W.aim(lerp(-8, 14, q), lerp(8, 16, q), [540, 900]); W.reset();
  W.ball(W.V(540, 900, 0), 9, PAL.proton, 1, {rough: 0.55});
  cloud1s([540, 900], 105, 1, 8000, 1);
  three(stage, ['balls', 'dots', 'haze'], {rect: [0, 520, 1080, 740]});
  K.closing(stage, K.fadeIn(t, pl.z24, 0.5), K.fadeIn(t, pl.z24 + 0.6, 0.5));
}

export const scenes = {hook, history, planet, collapse, bohr, wave, cloud: cloudScene, stable, shapes, myth, close};
