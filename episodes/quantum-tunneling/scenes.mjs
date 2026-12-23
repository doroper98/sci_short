// 69 양자 터널링 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다. 무대는 모두 three.js 3D(world3d.mjs, drawThree).
// 사용자 결정(2026-11-22): 앞에는 3차원에서 도는 파동, 뒷벽에는 그 그림자(물결), 카메라가 둘을 함께 보이게 움직인다.
// 사용자(2026-12-23): 분자·원자·양성자 같은 입자의 양자역학 내용 — 태양 속 양성자(sun·fusion), 원자핵의 알파 입자(nucleus), 암모니아 분자(molecule).
// 나선·그림자·확률은 model.mjs 의 정확한 해(전자 1 eV, 벽 2 eV, 두께 0.4 nm / 0.8 nm)에서 나온다. 화면 1초 = 실제 2.2 fs.
// 빛나는 것(HDR): 파동, 합쳐질 때의 빛, 발견된 순간. 나머지는 무광.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import * as Q from './model.mjs';
import {plan, SHOTS_R} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, rect, withAlpha} from '../../pipeline/render/index.mjs';
const {PAL} = K;
export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.46}};
export const events = [];

const P = ctx => plan(ctx.tl), prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a))), fA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const win = (t, a, b, d = 0.35) => fA(t, a, d) * (1 - fA(t, b - d, d));
const NOTE_Y = 452, V = W.V;
// ---- 파동 무대의 자: 위치 0 nm = 화면 x 590, 1 nm = 108 px --------------------------------------------------------
const X0 = 590, S = 108, AY = 880, XS = Q.linspace(-5.4, 4.9, W.M), xOf = i => X0 + XS[i] * S, vis = x => smooth((x + 5) / 90) * (1 - smooth((x - 1010) / 100));
const PK = new Q.Packet({d: Q.D1, x0: -3.1, sig: 0.95, xs: XS}), CF = Q.coef(Q.K0, Q.D1), CF2 = Q.coef(Q.K0, Q.D2), BUF = new Float64Array(2 * W.M);
const FS = 2.2, W0 = Q.E0 / 0.6582, packet = fs => PK.at(fs, -W0 * fs, BUF), steady = (t, c = CF) => Q.steady(c, XS, -W0 * FS * t, BUF);
/** 파동 무대 한 장. o = {psi, R, cam: [yaw, pitch, zoom, pivot, at], d, wall, helix, amp} */
function waves(stage, o) {
  const C = o.cam || SIDE; W.aim(C[0], C[1], C[3], C[2], C[4]); W.reset();
  const d = (o.d ?? Q.D1) * S, h = o.helix ?? 1;
  W.wave(o.psi, xOf, AY, o.R ?? 105, {r: 6.5 * h, sr: 4.5, vis, amp: o.amp ?? 1});
  const H = o.H ?? 440; W.backWall(0, 1080, AY - H / 2, AY + H / 2, 90, o.back);
  W.rod(V(-10, AY, 0), V(1090, AY, 0), 3, '#8B8A86', 0.9);
  if ((o.wall ?? 1) > 0.01) W.barrier(X0, d, AY, H * (o.wall ?? 1), 0.4 * Math.min(1, (o.wall ?? 1) * 2), PAL.wall);
  const names = ['back', 'shadow', 'rods', 'slabs']; if (h > 0.02) names.push('helix', 'spokes');
  o.extra?.(names); W.show(...names); return W.draw(stage, {rect: o.rect});
}
const mixCam = (a, b, u) => a.map((x, i) => Array.isArray(x) ? x.map((y, j) => lerp(y, b[i][j], u)) : lerp(x, b[i], u));
const at3 = (x, y, z = 0) => W.projPx(x, y, z);

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초 벽 앞의 파동 묶음 → 부딪혀 대부분 되돌아가고 가는 나선이 벽 너머로(카메라가 정면 → 옆) → 3.4~4.6초 되감기
// ---------------------------------------------------------------------------------------------------
function hook(stage, t, p, ctx) {
  const pl = P(ctx), back = prog(t, pl.hBack[0], pl.hBack[1]);
  const go = 3.4 + 3.0 * Math.min(t, pl.hBack[0]), fs = t < pl.hBack[0] ? go : lerp(go, 1.2, back) + Math.max(0, t - pl.hBack[1]) * FS;
  const u = easeInOut(clamp(t / 1.7)), C0 = [-6, 5, 1.12, [560, AY, 0], [540, 910]], C1 = [-50, 21, 1.33, [600, AY, 0], [560, 900]];
  waves(stage, {psi: packet(fs), R: 126, H: 430, back: lerp(0.42, 0.7, u * (1 - back)), cam: mixCam(C0, C1, u * (1 - 0.35 * back)), rect: [0, 540, 1080, 740]});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (pl.hookEnd - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// sun — 태양 → 중심의 양성자들 → 둘 사이의 에너지 벽(언덕) → 평균 에너지는 수백분의 1 → 먼 곳에서 되밀림
// ---------------------------------------------------------------------------------------------------
const BOX = Array.from({length: 26}, (_, i) => { const a = i * 2.39996, r = 120 + 330 * ((i * 37 % 26) / 26); return [540 + Math.cos(a) * r, 850 + Math.sin(a) * r * 0.72, ((i * 53) % 26 - 13) * 18, i]; });
const HX = 540, onHill = (r, th, lift = 24, k = 1) => V(HX + Math.cos(th) * r, W.HILL.y - W.hillH(r, k) - lift, Math.sin(th) * r);
const HCAM = [22, 30, 0.94, [540, 1010, 0], [560, 890]];
function sun(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, t3 = pl.u3 - 0.25;
  K.headList(stage, t, [[0, '태양 중심', '양성자가 합쳐진다'], [t3, '둘 다 양전하', '밀어내는 에너지의 벽'], [pl.u4 - 0.2, '1,500만 도', '벽의 수백분의 1뿐'], [pl.u5 - 0.2, '평균 에너지로는', '먼 곳에서 되밀린다']]);
  if (t < t3) {
    const dive = prog(t, pl.uProton - 0.9, pl.uProton + 0.3);
    W.aim(6 * Math.sin(t * 0.5), 6, [540, 850, 0]); W.reset();
    if (dive < 0.5) { W.sun(V(540, 850, 0), lerp(270, 900, dive * dive * 4)); W.show('sun'); W.draw(stage, {alpha: 1 - smooth((dive - 0.25) / 0.25)}); }
    if (dive > 0.3) {
      const a = smooth((dive - 0.3) / 0.4), f = prog(t, pl.uFuse - 0.5, pl.uFuse + 0.25);
      BOX.forEach(([x, y, z, i]) => { if (i < 2) return; W.ball(V(x + 26 * Math.sin(t * 5 + i), y + 24 * Math.cos(t * 4.3 + i * 2), z), 26, PAL.proton, 1); });
      const g = lerp(150, 24, f); W.ball(V(540 - g, 850, 140), 34, PAL.proton); W.ball(V(540 + g, 850, 140), 34, PAL.proton);
      const ft = t - (pl.uFuse + 0.25); if (ft > 0) W.flash(V(540, 850, 140), 90 + 250 * (1 - Math.exp(-ft * 1.5)), 0.9 * Math.exp(-ft * 2.2));
      W.show('balls', 'flash'); W.draw(stage, {alpha: a});
      K.tagBox(stage, '양성자 = 수소의 원자핵', 540, 1200, {size: 30, alpha: a * fA(t, pl.uProton), color: PAL.warm});
    }
    return;
  }
  const k = prog(t, pl.uWall - 0.5, pl.uWall + 0.9), sway = 5 * Math.sin((t - t3) * 0.35), a = fA(t, t3, 0.35);
  W.aim(HCAM[0] + sway, HCAM[1], HCAM[3], HCAM[2], HCAM[4]); W.reset(); W.hill(HX, Math.max(0.004, k));
  // 가운데 양성자와, 왼쪽에서 다가오는 양성자
  W.ball(V(HX, W.HILL.y - 24, 0), 24, PAL.proton);
  let r;
  if (t < pl.u5 - 0.1) { const q = prog(t, t3, pl.uPush), s = prog(t, pl.uPush, pl.uPush + 0.7); r = lerp(lerp(440, 230, q), 430, s); }
  else { const q = clamp((t - (pl.u5 - 0.1)) / (pl.turn - pl.u5 + 0.1)), s = clamp((t - pl.turn) / 1.2); r = s > 0 ? 345 + 130 * s * s : lerp(430, 345, 1 - (1 - q) ** 2); }
  const th = Math.PI * 0.86, bp = onHill(r, th, 24, k); W.ball(bp, 24, PAL.proton);
  // 밀어내는 힘 화살(막대): 가까울수록 길다
  const names = ['hill', 'balls', 'rods'], push = win(t, pl.uPush - 0.5, pl.uWall + 0.6);
  W.show(...names); W.draw(stage, {alpha: a});
  if (push > 0.01) { const [x, y] = W.project(bp), [x2, y2] = W.project(V(HX, W.HILL.y - 24, 0)), n = 60; withAlpha(c, push, () => { arrowTo(c, x, y - 48, x - n, y - 48 + 6); arrowTo(c, x2, y2 - 48, x2 + n, y2 - 52); }); for (const [u, v] of [[x, y], [x2, y2]]) K.tagBox(stage, '+', u, v + 60, {size: 26, alpha: push, color: PAL.warm}); }
  const top = W.project(V(HX, W.HILL.y - W.HILL.h * k - 20, 0));
  K.tagBox(stage, '에너지의 벽', top[0], top[1] - 40, {size: 32, alpha: win(t, pl.uWall + 0.7, pl.u4 + 0.2), color: PAL.warm});
  // 계기: 벽 높이와 평균 에너지(같은 자)
  const g = win(t, pl.u4, pl.u5 + 0.1);
  if (g > 0.01) withAlpha(c, g, () => {
    const x = 62, y1 = 1090, h = 520 * prog(t, pl.u4, pl.u4 + 0.8); rect(c, x - 26, y1 - h, 52, h, 8, 'rgba(224,138,91,0.75)');
    K.uText(stage, '벽 약 1 MeV', x + 44, y1 - 505, {size: 32, weight: 700, color: PAL.warmHi, ...K.so});
    const b = fA(t, pl.uAvg); if (b > 0) withAlpha(c, b, () => { rect(c, x - 26, y1 - 1.5, 52, 3, 0, PAL.coolHi); line(c, [[x + 32, y1], [x + 92, y1 + 66]], PAL.cool, 3); K.uText(stage, '양성자 평균 약 2 keV', x + 98, y1 + 74, {size: 32, weight: 700, color: PAL.coolHi, ...K.so}); });
  });
  K.bigNumber(stage, '약 500분의 1', 700, 590, {size: 72, alpha: win(t, pl.uFrac, pl.u5 + 0.1)});
  const far = win(t, pl.uFar, pl.uEnd + 1);
  if (far > 0.01) { const q = W.project(onHill(345, th, 24)), q0 = W.project(V(HX, W.HILL.y, 0)); withAlpha(c, far, () => { line(c, [[q[0], q[1] + 60], [q0[0], q0[1] + 60]], PAL.cool, 4, {dash: [12, 9]}); }); K.tagBox(stage, '합쳐질 거리의 수백 배', (q[0] + q0[0]) / 2, Math.max(q[1], q0[1]) + 78, {size: 30, alpha: far, color: PAL.cool}); }
  K.note(stage, '언덕의 거리와 높이는 실제 비율이 아님', 540, NOTE_Y, {alpha: win(t, pl.uWall + 0.5, pl.uEnd)});
}
function arrowTo(c, x0, y0, x1, y1) { const a = Math.atan2(y1 - y0, x1 - x0); line(c, [[x0, y0], [x1, y1]], PAL.warmHi, 7); line(c, [[x1 - 20 * Math.cos(a - 0.5), y1 - 20 * Math.sin(a - 0.5)], [x1, y1], [x1 - 20 * Math.cos(a + 0.5), y1 - 20 * Math.sin(a + 0.5)]], PAL.warmHi, 7); }

// ---------------------------------------------------------------------------------------------------
// wave — 정면의 물결(벽의 그림자만) → 카메라가 옆으로 돌아 앞의 도는 나선이 드러남 → 굵은 곳 = 발견될 확률이 높은 곳
// ---------------------------------------------------------------------------------------------------
const FRONT = [0, 2, 1, [540, AY, 0], [540, AY]], SIDE = [-40, 20, 1.12, [560, AY, -60], [540, 890]];
const FREE = new Float64Array(2 * W.M);
/** 벽이 없는 자유 묶음(가운데 cx nm, 폭 sg): 같은 파장의 파동에 종 모양 굵기 — width 0 이면 고른 굵기. */
function free(t, w) { for (let i = 0; i < W.M; i++) { const x = XS[i], a = lerp(1, Math.exp(-(((x + 0.3) / 2.1) ** 2)), w), f = Q.K0 * x - W0 * FS * t; FREE[2 * i] = a * Math.cos(f); FREE[2 * i + 1] = a * Math.sin(f); } return FREE; }
function wave(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, turn = prog(t, pl.v7 - 0.1, pl.vHelix + 0.7), bulge = prog(t, pl.v8 - 0.3, pl.vThick + 0.3), amp = prog(t, pl.v6 - 0.3, pl.vWave + 0.2);
  K.headList(stage, t, [[0, '양자역학', '입자를 파동으로 계산한다'], [pl.v7 - 0.2, '앞은 나선, 뒤는 그림자', '도는 파동'], [pl.v8 - 0.2, '굵기의 제곱', '발견될 확률']]);
  const cam = mixCam(FRONT, SIDE, turn); cam[0] += 5 * Math.sin(Math.max(0, t - pl.vHelix) * 0.5) * turn;
  waves(stage, {psi: free(t, bulge), R: 120, cam, wall: 0, helix: prog(t, pl.v7 - 0.3, pl.v7 + 0.3), amp: Math.max(0.02, amp)});
  const sh = win(t, pl.vShadow - 0.2, pl.v8 + 0.1);
  if (turn > 0.5) { const a = at3(800, AY - 150, 0), b = at3(300, AY - 205, W.BACK); K.tagBox(stage, '나선', a[0], a[1] - 30, {size: 32, alpha: win(t, pl.vHelix, pl.v8), color: PAL.cool}); K.tagBox(stage, '뒷벽의 그림자', b[0] + 40, b[1], {size: 32, alpha: sh, color: PAL.cool}); }
  const th = win(t, pl.vThick, pl.b9);
  if (th > 0.01) { const a = at3(X0 - 0.3 * S, AY - 130, 0), b = at3(X0 + 3.6 * S, AY - 60, 0); K.tagBox(stage, '발견되기 쉬움', a[0], a[1] - 50, {size: 32, alpha: th, color: PAL.cool}); K.tagBox(stage, '드묾', b[0], b[1] - 30, {size: 32, alpha: th * fA(t, pl.vProb), color: PAL.border}); }
  K.note(stage, '실제보다 약 450조 배 느리게', 540, NOTE_Y, {alpha: win(t, pl.vHelix, pl.v8)});
}

// ---------------------------------------------------------------------------------------------------
// barrier — 묶음이 벽에 닿아 대부분 되돌아감 → 벽 안을 가까이(이어지는 파동): 꼬임이 풀리고 가늘어짐 → 벽 너머의 가는 나선
// ---------------------------------------------------------------------------------------------------
const CLOSE = [-26, 14, 2.15, [X0 + 15, AY, 0], [540, 850]], OVER = [-48, 18, 1.7, [X0 + 150, AY, 0], [540, 860]];
function barrier(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, t10 = pl.b10 - 0.35;
  K.headList(stage, t, [[0, '에너지가 모자란 파동', '벽에 닿으면'], [t10, '벽 안', '꼬임이 풀리고 가늘어진다'], [pl.b11 - 0.1, '벽 너머', '가느다란 나선']]);
  if (t < t10) {
    const fsHit = 5.2, fs = fsHit + (t - pl.bHit) * (t < pl.bHit ? 1.7 : 1.9);
    waves(stage, {psi: packet(Math.max(0.2, fs)), R: 120, cam: [-36 - 4 * Math.sin(t * 0.4), 18, 1.12, [560, AY, -60], [540, 890]]});
    const w = at3(X0 + 20, AY - 220, 0); K.tagBox(stage, '벽 2 eV', w[0], w[1] - 26, {size: 30, alpha: win(t, pl.b9 + 0.2, t10), color: PAL.warm});
    const e = at3(200, AY - 170, 0); K.tagBox(stage, '전자 1 eV', e[0], e[1], {size: 30, alpha: win(t, pl.b9 + 0.2, pl.bHit + 0.4), color: PAL.cool});
    return;
  }
  const u = prog(t, pl.b11 - 0.2, pl.bOut + 0.6), cam = mixCam(CLOSE, OVER, u);
  waves(stage, {psi: steady(t), R: 80, H: 250, cam});
  const lab = win(t, pl.b10, pl.b11); K.note(stage, '되돌아가는 파동은 벽 바로 앞에서만 그림', 540, NOTE_Y, {alpha: win(t, pl.b10, pl.bEnd)}); const xs = [[X0 - 60, '벽 앞'], [X0 + 21, '벽 안'], [X0 + 100, '벽 너머']];
  xs.forEach(([x, s], i) => { const q = at3(x, AY + 78, 0); K.tagBox(stage, s, [q[0] - 90, q[0], q[0] + 90][i], 1205, {size: 30, alpha: lab, color: i === 1 ? PAL.warm : PAL.cool}); });
  const o = win(t, pl.bOut + 0.3, pl.bEnd); if (o > 0.01) { const q = at3(X0 + 230, AY - 40, 0); K.tagBox(stage, '남은 굵기', q[0], q[1] - 60, {size: 32, alpha: o, color: PAL.cool}); }
}

// ---------------------------------------------------------------------------------------------------
// essence — 전체: 들어온 파동 · 벽 안에서 줄어듦 · 벽 너머에 조금(그림자도 함께)
// ---------------------------------------------------------------------------------------------------
function essence(stage, t, p, ctx) {
  const pl = P(ctx); K.head(stage, '양자 터널링', '끊기지 않고 줄어들 뿐');
  waves(stage, {psi: steady(t), R: 78, cam: [lerp(-14, -50, easeInOut(p)), lerp(10, 22, easeInOut(p)), 1.15, [570, AY, -60], [540, 890]]});
  const q = at3(X0 + 260, AY - 70, 0); K.tagBox(stage, '조금 남는다', q[0], q[1] - 34, {size: 32, alpha: fA(t, pl.eOver), color: PAL.cool});
}

// ---------------------------------------------------------------------------------------------------
// count — 전자를 하나씩 100번(여섯 번은 벽 너머) → 온전한 하나 → 벽을 두 배로: 1,000번에 한 번꼴
// ---------------------------------------------------------------------------------------------------
const CX = 640, cellL = k => [70 + (k % 10) * 44, 660 + Math.floor(k / 10) * 44], cellR = [[800, 720], [900, 800], [830, 930], [980, 700], [960, 990], [790, 1040]];
function count(stage, t, p, ctx) {
  const pl = P(ctx), t15 = pl.c15 - 0.1, thick = prog(t, pl.cThick - 0.2, pl.cThick + 0.6);
  K.headList(stage, t, [[0, '전자 1 eV, 벽 2 eV', '하나씩 100번 보내면'], [pl.c14 - 0.15, '잴 때마다', '언제나 온전한 하나'], [t15, '벽을 두 배로', '하나씩 1,000번 보내면']]);
  W.aim(-14 + 4 * Math.sin(t * 0.3), 12, [540, 870, 0], 0.97, [540, 865]); W.reset();
  const w = 48 * (1 + thick); W.slab(V(CX, 870, 0), w, 560, 320, PAL.wall, 0.42, {rough: 0.85});
  const fade2 = fA(t, t15, 0.5); let nL = 0, nR = 0, hi = null;
  if (fade2 < 1) {
    const ord = []; let L = 0; for (let k = 0; k < 100; k++) { const i = SHOTS_R.indexOf(k); ord.push(i >= 0 ? {R: cellR[i], i} : {L: cellL(L++)}); }
    ord.forEach((o, k) => {
      const dt = t - pl.shot(k); if (dt < 0) return; const u = clamp(dt / 0.25), v = easeInOut(clamp((dt - 0.25) / (o.R ? 0.2 : 0.3)));
      const [x1, y1] = o.R || o.L, x = dt < 0.25 ? lerp(-60, CX - 40, u) : lerp(CX - 40, x1, v), y = dt < 0.25 ? 870 : lerp(870, y1, v), q = V(x, y, 60);
      if (dt > 0.45) o.R ? nR++ : nL++;
      W.ball(q, (o.R ? 19 : 14) * (1 - fade2), PAL.electron); if (o.R && dt > 0.45) { W.flash(q, 70, 0.9 * Math.exp(-(dt - 0.45) * 3), '#CDEBFF'); if (o.i === 1) hi = q; }
    });
    const wh = win(t, pl.cWhole - 0.3, t15 + 0.2); if (hi && wh > 0.01) { W.ring(hi, 46, 5, PAL.ink, wh); }
  } else {
    let n = 0; for (let k = 0; k < 1000; k++) {
      const dt = t - pl.shot2(k); if (dt < 0) break; n = k + 1; const one = k === 620, u = clamp(dt / 0.2), j = k > 620 ? k - 1 : k;
      const x1 = one ? 880 : 34 + (j % 40) * 11.4, y1 = one ? 860 : 730 + Math.floor(j / 40) * 11.6, hitX = CX - w / 2 - 14;
      const x = dt < 0.2 ? lerp(-60, hitX, u) : lerp(hitX, x1, easeInOut(clamp((dt - 0.2) / 0.25))), y = dt < 0.2 ? 870 : lerp(870, y1, easeInOut(clamp((dt - 0.2) / 0.25))), q = V(x, y, 60);
      if (one) { W.ball(q, 20, PAL.electron); if (dt > 0.4) W.flash(q, 90, Math.exp(-(dt - 0.4) * 2.4), '#CDEBFF'); if (dt > 0.4) nR = 1; } else W.dots.add(q, 4.6, W.ink(PAL.electron, 0.95));
    } nL = n;
  }
  W.show('slabs', 'balls', 'dots', 'flash', 'rings'); W.draw(stage);
  const a1 = 1 - fA(t, pl.c14 + 0.1, 0.5) * 0 - fade2;
  if (a1 > 0.01) { K.uText(stage, `보낸 횟수 ${nL + nR}`, 290, 1190, {size: 36, weight: 700, color: PAL.ink, align: 'center', alpha: a1, ...K.so}); K.uText(stage, `벽 너머 ${nR}`, 830, 1190, {size: 42, weight: 700, color: nR ? PAL.coolHi : PAL.muted, align: 'center', alpha: a1, ...K.so}); }
  if (fade2 > 0.01) { const y = 1190; K.uText(stage, `보낸 횟수 ${K.fmt(nL)}`, 290, y, {size: 36, weight: 700, color: PAL.ink, align: 'center', alpha: fade2, ...K.so}); K.uText(stage, `벽 너머 ${nR}`, 830, y, {size: 42, weight: 700, color: nR ? PAL.coolHi : PAL.muted, align: 'center', alpha: fade2, ...K.so}); }
  const e = win(t, pl.cSix - 0.1, pl.c14 + 0.2); K.note(stage, '계산한 확률 6.4%', 830, 575, {size: 32, alpha: e, color: PAL.coolHi});
  K.note(stage, '계산한 확률 0.11%', 830, 575, {size: 32, alpha: win(t, pl.cOne, pl.cEnd), color: PAL.coolHi});
  const wd = at3(CX, 1150, 0); K.tagBox(stage, thick > 0.5 ? '0.8 nm' : '0.4 nm', wd[0], 1130, {size: 28, color: PAL.warm});
}

// ---------------------------------------------------------------------------------------------------
// myth — 꼬임 간격(파장)이 벽 앞뒤에서 같다 = 에너지가 같다
// ---------------------------------------------------------------------------------------------------
function myth(stage, t, p, ctx) {
  const pl = P(ctx), L = Q.LAMBDA * S; K.headList(stage, t, [[0, '꼬임 간격', '벽 앞과 벽 너머가 같다'], [pl.y17 - 0.15, '에너지', '잃지도 빌리지도 않았다']]);
  const g1 = prog(t, pl.yGap - 0.8, pl.yGap), g2 = prog(t, pl.ySame - 0.6, pl.ySame);
  // 자는 도는 나선과 함께 옮겨 간다(꼭대기에서 꼭대기까지) — 오른쪽 자는 왼쪽 자와 같은 길이
  const run = ((W0 * FS * t) / (2 * Math.PI) % 1) * L, bars = [[250 + run * 0 - L / 2 + 40, g1], [X0 + 43 + 130, g2]];
  waves(stage, {psi: steady(t), R: 92, cam: [-38, 17, 1.12, [540, AY, 0], [540, 880]], extra: n => bars.forEach(([x, a]) => { if (a < 0.02) return; W.rod(V(x, AY + 175, 60), V(x + L * a, AY + 175, 60), 7, PAL.ink); [x, x + L * a].forEach(q => W.rod(V(q, AY + 155, 60), V(q, AY + 195, 60), 6, PAL.ink)); })});
  bars.forEach(([x, a]) => { const q = at3(x + L / 2, AY + 230, 60); K.tagBox(stage, '1.23 nm', q[0], q[1] + 10, {size: 30, alpha: a, color: PAL.cool}); });
  [[260, '1 eV'], [X0 + 260, '1 eV']].forEach(([x, s], i) => { const q = at3(x, AY - 285, 0); K.bigNumber(stage, s, q[0], q[1] - 20, {size: 60, color: PAL.coolHi, alpha: fA(t, pl.y17 + i * 0.35)}); });
}

// ---------------------------------------------------------------------------------------------------
// fusion — 여럿이 되밀려나고 하나가 벽을 지나 합쳐짐(빛) → 양성자 하나가 중성자로 → 태양, 매초 약 6억 톤
// ---------------------------------------------------------------------------------------------------
const DIRS = [0.12, 0.3, 0.55, 0.78, 1.22, 1.5, 1.72].map(x => x * Math.PI);
function fusion(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, t19 = pl.f19 - 0.2, t20 = pl.f20 - 0.25;
  K.headList(stage, t, [[0, '태양의 양성자', '드물게 벽을 지난다'], [t19, '드문 일이 하나 더', '양성자 하나는 수십억 년'], [t20, '수가 워낙 많아', '수소가 헬륨으로']]);
  if (t < t19) {
    const ft = t - (pl.fPass + 0.35), see = 1 - 0.5 * fA(t, pl.fRare - 0.6, 0.6);
    W.aim(20 + 4 * Math.sin(t * 0.4), 26, HCAM[3], 0.94, [540, 890]); W.reset(); W.hill(HX, 1, 0, see); W.ball(V(HX, W.HILL.y - 24, 0), 24, PAL.proton);
    DIRS.forEach((th, i) => { const T = 1.7, u = (((t - pl.f18) / T + i * 0.37) % 1 + 1) % 1, r = 330 + 150 * (2 * u - 1) ** 2; W.ball(onHill(r, th), 20, PAL.proton); });
    // 하나는 언덕을 넘지 않고 그 높이 그대로 지나간다 — 길에 남는 가는 파동
    const go = prog(t, pl.fRare - 0.9, pl.fPass + 0.35), x = lerp(HX - 440, HX - 34, go), y = W.HILL.y - 44; W.ball(V(x, y, 0), 22, PAL.proton);
    W.cone(0, HX - 440, HX - 20, y, u => { const q = HX - 440 + 420 * u; return q > x + 8 ? 0.05 : lerp(9, 1.6, smooth(u)); });
    if (ft > 0) W.flash(V(HX - 10, y, 0), 90 + 170 * (1 - Math.exp(-ft * 1.8)), Math.exp(-ft * 2));
    W.show('hill', 'balls', 'cones', 'flash'); W.draw(stage); K.note(stage, '언덕의 거리와 높이는 실제 비율이 아님', 540, NOTE_Y); return;
  }
  if (t < t20) {
    const a = fA(t, t19), n = prog(t, pl.fNeut + 0.1, pl.fNeut + 0.9); W.aim(10 * Math.sin(t * 0.5), 10, [540, 820, 0]); W.reset();
    W.ball(V(462, 820, 0), 92, PAL.proton); W.ball(V(618, 820, 0), 92 , mixHex(PAL.proton, PAL.neutron, n)); if (n > 0 && n < 1) W.flash(V(618, 820, 60), 150, 0.35 * Math.sin(Math.PI * n));
    W.show('balls', 'flash'); W.draw(stage, {alpha: a}); K.tagBox(stage, '양성자', 430, 970, {size: 32, alpha: a, color: PAL.warm}); K.tagBox(stage, n > 0.5 ? '중성자' : '양성자', 650, 970, {size: 32, alpha: a, color: n > 0.5 ? PAL.neutron : PAL.warm});
    K.bigNumber(stage, '평균 수십억 년', 540, 1130, {size: 78, alpha: win(t, pl.fYears - 0.1, t20 + 0.3)}); return;
  }
  const a = fA(t, t20), he = prog(t, pl.fHe - 0.6, pl.fHe + 0.2); W.aim(4 * Math.sin(t * 0.5), 6, [540, 760, 0]); W.reset(); W.sun(V(540, 760, 0), 215);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j], k) => { const x = lerp(230 + k * 70, 800 + i * 20, he), y = lerp(1090, 1090 + j * 20, he); W.ball(V(x, y, 120), 30, k % 3 === 0 ? mixHex(PAL.proton, PAL.neutron, he) : PAL.proton); });
  W.show('sun', 'balls'); W.draw(stage, {alpha: a}); K.tagBox(stage, he > 0.6 ? '헬륨의 원자핵' : '수소의 원자핵 넷', lerp(335, 800, he), 1190, {size: 30, alpha: a, color: PAL.warm});
  K.uText(stage, '매초 약 6억 톤', 540, 760, {role: 'display', weight: 700, size: 56, color: '#3A1A06', align: 'center', alpha: fA(t, pl.fTon - 0.1)});
}
const mixHex = (a, b, u) => { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = f(a), B = f(b); return '#' + A.map((x, i) => Math.round(lerp(x, B[i], u)).toString(16).padStart(2, '0')).join(''); };

// ---------------------------------------------------------------------------------------------------
// nucleus — 무거운 원자핵: 알파 입자가 안에서 벽에 여러 번 부딪히다 빠져나온다
// ---------------------------------------------------------------------------------------------------
const NUCL = Array.from({length: 84}, (_, i) => { const y = 1 - (i + 0.5) / 84 * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996, s = i % 3 === 0 ? 0.62 : 1; return [Math.cos(th) * r * s, y * s, Math.sin(th) * r * s]; });
function nucleus(stage, t, p, ctx) {
  const pl = P(ctx); K.headList(stage, t, [[0, '1928 가모프', '원자핵을 빠져나오는 알파 입자']]);
  W.aim(12 * Math.sin(t * 0.35), 10, [470, 850, 0]); W.reset(); const C = [390, 850], R = 128, th = t * 0.3;
  NUCL.forEach(([x, y, z], i) => { const X = x * Math.cos(th) + z * Math.sin(th), Z = z * Math.cos(th) - x * Math.sin(th); if (X > 0.45 && Z > -0.2) return; W.ball(V(C[0] + X * R, C[1] - y * R, Z * R), 27, i % 5 < 2 ? PAL.proton : PAL.neutron); });
  const out = clamp((t - (pl.nOut - 0.35)) / 2.2), per = 0.45, bounce = Math.abs(((t - pl.nAlpha) / per + 1000) % 2 - 1); const x = out > 0 ? lerp(C[0] + 235, 960, 1 - (1 - out) ** 1.6) : lerp(C[0] + 178, C[0] + 236, bounce);
  W.nucleus(V(x, C[1], 60), 40, 4, 1, {p: '#FF8A4E', n: '#D9D5CC'}); W.ball(V(C[0], C[1], 0), 325, PAL.wall, 0.16, {rough: 1}); W.ball(V(C[0], C[1], 0), 275, PAL.wall, 0.16, {rough: 1});
  W.cone(0, C[0] + 100, 1060, C[1], u => { const q = C[0] + 100 + (960 - C[0]) * u; return out <= 0 ? 0.05 : q > x - 30 ? 0.05 : q < C[0] + 275 ? 7 : q < C[0] + 325 ? lerp(7, 2, (q - C[0] - 275) / 50) : 2; });
  W.show('balls', 'cones'); W.draw(stage);
  K.tagBox(stage, '알파 입자', Math.min(900, x + 20), C[1] - 90, {size: 32, alpha: fA(t, pl.nAlpha), color: PAL.warm});
  K.tagBox(stage, '벽 약 25 MeV', C[0] + 20, 505, {size: 32, alpha: fA(t, pl.nShort - 0.6), color: PAL.wall}); K.tagBox(stage, '알파 입자 4~9 MeV', 780, 1130, {size: 32, alpha: fA(t, pl.nShort), color: PAL.cool});
  K.note(stage, '같은 해 거니와 콘던도 따로 설명', 800, 1195, {size: 28, alpha: fA(t, pl.n21 + 0.8)});
}

// ---------------------------------------------------------------------------------------------------
// molecule — 암모니아: 질소가 수소 셋의 면을 지나 반대편으로. 아래에는 가운데가 솟은 에너지 곡선과 모자란 에너지
// ---------------------------------------------------------------------------------------------------
const side = (pl, t) => { let s = -1; for (const f of pl.flips) s = lerp(s, -s, smooth(clamp((t - f) / 0.3))); return s; };
const well = x => { const u = x / 100; return 150 * ((u * u - 1) ** 2) ; };       // 가운데 언덕 150 px, 바닥 ±100 px
function molecule(stage, t, p, ctx) {
  const pl = P(ctx), s = side(pl, t); K.headList(stage, t, [[0, '암모니아 분자', '수소 셋의 면을 지나는 질소'], [pl.m23 - 0.15, '넘을 에너지가 모자라도', '면을 지나 오간다']]);
  W.aim(-32 + 6 * Math.sin(t * 0.4), 14, [540, 740, 0]); W.reset(); const N = V(540 + 78 * s, 740, 0);
  [0, 1, 2].forEach(k => { const a = k * 2.0944 + 0.5, h = V(540, 740 - Math.cos(a) * 158, Math.sin(a) * 158); W.ball(h, 34, PAL.hydro); W.rod(N, h, 15, '#B9B5AC'); });
  W.ball(N, 56, PAL.nitro); W.slab(V(540, 740, 0), 5, 390, 390, PAL.wall, 0.2, {rough: 1});
  W.curve(0, u => { const x = lerp(-168, 168, u); return [540 + x * 1.7, 1165 - Math.min(170, well(x)), 0]; }, 5); W.curve(1, u => [lerp(540 - 210, 540 + 210, u), 1165 - 62, 0], 3.5);
  W.ball(V(540 + 100 * 1.7 * s, 1165 - 62, 10), 15, PAL.nitro);
  W.show('balls', 'rods', 'slabs', 'curve'); W.draw(stage);
  const n = W.project(N), a1 = win(t, pl.mN, pl.mGo + 0.1); K.tagBox(stage, '질소', n[0], n[1] - 84, {size: 32, alpha: a1, color: PAL.cool}); const h = at3(540, 560, 0); K.tagBox(stage, '수소 셋의 면', h[0] + 210, 600, {size: 32, alpha: win(t, pl.mH, pl.m23), color: PAL.border});
  K.note(stage, '넘어야 할 언덕', 540, 968, {size: 28, alpha: fA(t, pl.m23), color: PAL.ink}); K.note(stage, '질소의 에너지', 870, 1115, {size: 28, alpha: fA(t, pl.m23), color: PAL.coolHi});
  K.bigNumber(stage, '1초에 약 240억 번', 540, 478, {size: 58, color: PAL.coolHi, alpha: fA(t, pl.mFast - 0.1)});
}

// ---------------------------------------------------------------------------------------------------
// heavy — 같은 벽: 전자 · 양성자 · 사람
// ---------------------------------------------------------------------------------------------------
function heavy(stage, t, p, ctx) {
  const pl = P(ctx), t0 = pl.g24, ys = [640, 860, 1080]; K.head(stage, '같은 벽, 무게만 다르게', '무거울수록 빨리 줄어든다');
  W.aim(-18 + 4 * Math.sin(t * 0.4), 12, [540, 860, 0], 0.96); W.reset(); const xa = 470, xb = 610, a = -0.0;
  ys.forEach(y => W.slab(V((xa + xb) / 2, y, 0), xb - xa, 168, 200, PAL.wall, 0.42, {rough: 0.85}));
  const g = [prog(t, t0 - 0.2, t0 + 1.2), prog(t, pl.gFast - 0.8, pl.gFast + 0.2)], x0 = 210, x1 = 1000;
  const prof = decay => u => { const x = x0 + (x1 - x0) * u; return x < xa ? 24 : x < xb ? 24 * Math.exp(-(x - xa) / decay) : 24 * Math.exp(-(xb - xa) / decay); };
  [[0, 72], [1, 5]].forEach(([k, d]) => { const f = prof(d); W.cone(k, x0, x1, ys[k], u => u < g[k] ? f(u) : 0.05); });
  W.ball(V(150, ys[0], 0), 22, PAL.electron); W.ball(V(150, ys[1], 0), 32, PAL.proton);
  const m = prog(t, pl.gMan - 0.2, pl.gNone), X = lerp(170, xa - 34, m), Y = ys[2] + 10; W.ball(V(X, Y - 58, 0), 20, '#CFC8BB'); W.ball(V(X, Y, 0), 24, '#A9B3C4', 1, {sy: 1.65}); W.rod(V(X - 9, Y + 20, 0), V(X - 12 - 10 * Math.sin(t * 7) * (m > 0 && m < 1 ? 1 : 0), Y + 72, 0), 13, '#7F8AA0'); W.rod(V(X + 9, Y + 20, 0), V(X + 12 + 10 * Math.sin(t * 7) * (m > 0 && m < 1 ? 1 : 0), Y + 72, 0), 13, '#7F8AA0');
  W.show('slabs', 'cones', 'balls', 'rods'); W.draw(stage);
  [['전자', PAL.cool], ['양성자 — 전자의 약 1,800배', PAL.warm], ['사람', PAL.border]].forEach(([s, col], i) => { const q = at3(i === 1 ? 800 : 800, ys[i] - 62, 0); K.tagBox(stage, s.replace(' — ', ', '), q[0], q[1], {size: 28, alpha: fA(t, t0 + i * 0.25), color: col}); });
}

// ---------------------------------------------------------------------------------------------------
// close — 물결과 나선을 함께, 맺음 글
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), u = easeInOut(clamp(p * 1.1)); waves(stage, {psi: steady(t), R: 78, cam: mixCam([-10, 8, 1.05, [560, AY, -60], [540, 920]], [-46, 22, 1.25, [590, AY, -60], [540, 920]], u), rect: [0, 540, 1080, 720]});
  K.closing(stage, fA(t, pl.z25 + 0.1, 0.5), fA(t, pl.z25 + 1.2, 0.5));
}
export const scenes = {hook, sun, wave, barrier, essence, count, myth, fusion, nucleus, molecule, heavy, close};
