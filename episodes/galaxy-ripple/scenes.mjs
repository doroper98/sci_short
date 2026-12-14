// 100 우리은하 원반의 출렁임 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 움직이는 것은 별. 원반 옆모습에서 별이 위아래로 오르내리고, 같은 별이 '높이-위아래 속도' 그림에서 고리를 돈다.
// 떠밀린 무더기가 안쪽 별의 앞지름으로 나선으로 감기는 것을 한 모형(model.mjs)으로 보여 준다 — 별의 점은 모두 같은 식에서 온다.
// 빛나는 것(lit)은 은하 중심의 빛과 나선의 밝은 심(별빛)뿐. 위성·가스 구름·암흑물질 덩어리는 무광.
// 색: 난색 = 떠밀린 별·태양·주제어·떠밂, 한색 = 떠밀리지 않은 별·가운데 면·가이아. 궁수자리 왜소은하는 따로 주황빛 갈색.
// 모형 메모: 은하 그림·궤도·별 수(2,600개)는 그림용. 실제 위아래 주기는 수천만 년, 장면마다 시간은 실제보다 아주 빠르게 돌린다(화면 쪽지).
// 위치·높이는 과장한다(태양 70광년은 원반 지름 약 10만 광년에 비해 아주 작다 — 화면 쪽지 '높이 과장').
import * as K from './kit.mjs';
import {plan, PHASE_RATE, IN_A, OUT_A, SGR} from './plan.mjs';
import {makeStars, calm, kicked, heightOf, laps, force, omega, DV} from './model.mjs';
import {clamp, lerp, smooth, easeInOut, line, circle, rect, withAlpha, lit, rgba, mix, ring, arrow, poly} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.5}};
export const captionLayout = {hook: {plate: 'round'}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const fadeA = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const STARS = makeStars(2600);
const fmtMyr = m => m < 95 ? `${Math.max(1, Math.round(m / 10))}천만 년` : `${(Math.round(m / 50) * 50 / 100).toFixed(1).replace(/\.0$/, '')}억 년`;
const NOTE_Y = 1226;
// 높이-위아래 속도 그림의 무대 하나(essence·smooth·kick·snail·fade·close 가 같은 자리·같은 자). 나선의 바깥(A ≈ 1.4)이 y 564~1236 안에 든다.
const PS = {cx: 540, cy: 900, S: 240};

// ---------------------------------------------------------------------------------------------------
// 높이-위아래 속도 그림(위상 그림). 가로 = 높이(오른쪽이 위), 세로 = 위아래 속도(위쪽이 위로 가는 속도)
// ---------------------------------------------------------------------------------------------------
function axes(stage, o, a = 1, part = 'all') {
  if (a <= 0.01) return;
  const c = stage.ctx, {cx, cy, S} = o, L = S * 1.18;
  withAlpha(c, a, () => {
    if (part !== 'labels') { arrow(c, [cx - L, cy], [cx + L, cy], PAL.grey, 3); arrow(c, [cx, cy + L], [cx, cy - L], PAL.grey, 3); }
    if (part !== 'lines') {
      // 별 점이 빽빽한 곳에 걸려도 읽히도록 어두운 받침을 깐다(무광).
      const lab = (s, x, y, align) => {
        const w = stage.measure(s, {size: 28, weight: 700}), x0 = align === 'right' ? x - w : x;
        rect(c, x0 - 8, y - 26, w + 16, 38, 8, rgba('#0E0E10', 0.72));
        K.uText(stage, s, x, y, {size: 28, weight: 700, color: PAL.muted, align, ...K.so});
      };
      lab('높이', cx + L - 4, cy + 42, 'right');
      lab('위아래 속도', cx + 18, cy - L + 14, 'left');
    }
  });
}
/** 별 점들. pts = [[x, y], …] 정규화 좌표. 밝은 심은 lit(별빛). */
function dots(stage, o, pts, col, a = 1, r = 2.6, glow = 0) {
  if (a <= 0.01) return;
  const c = stage.ctx, {cx, cy, S} = o;
  withAlpha(c, a, () => {
    c.fillStyle = col;
    for (const [x, y] of pts) c.fillRect(cx + x * S - r, cy - y * S - r, r * 2, r * 2);
  });
  if (glow > 0.01) lit(stage, cx2 => {
    cx2.save(); cx2.globalAlpha *= clamp(glow) * a * 0.35; cx2.fillStyle = col;
    for (const [x, y] of pts) cx2.fillRect(cx + x * S - r * 0.7, cy - y * S - r * 0.7, r * 1.4, r * 1.4);
    cx2.restore();
  }, {gain: 0.5});
}
const kickedPts = (tau, blur = 0) => STARS.map(s => kicked(s, tau, blur));
const calmPts = tau => STARS.map(s => calm(s, tau));
/** 떠밀린 순간(tauK)의 고른 분포에서 출발한 별의 자리(kick 장면 전용). */
function fromCalm(s, tauK, dv, tau) {
  const [z, v] = calm(s, tauK), v1 = v + dv, A = Math.hypot(z, v1), th = Math.atan2(-v1, z) + omega(A) * tau;
  return [A * Math.cos(th), -A * Math.sin(th)];
}
function timeMeter(stage, m, x, y, a = 1, label = '흔들린 뒤') {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => {
    K.uText(stage, label, x, y, {size: 28, weight: 500, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, fmtMyr(m), x, y + 52, {role: 'display', size: 50, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
}

// ---------------------------------------------------------------------------------------------------
// 은하 그림 — 위에서 본 모습(나선팔 + 막대 + 밝은 중심), 옆모습(얇은 원반 + 불룩한 중심)
// ---------------------------------------------------------------------------------------------------
const FACE = (() => {
  const P = [];
  for (let i = 0; i < 1700; i++) {
    const arm = i % 2, u = rnd(i * 3 + 1), r = 0.12 + 0.88 * Math.pow(u, 0.8);
    const th = arm * Math.PI + Math.log(r / 0.12) / Math.tan(0.42) + (rnd(i * 5 + 2) - 0.5) * 0.55;
    const rr = r * (1 + (rnd(i * 7 + 3) - 0.5) * 0.12);
    P.push([rr * Math.cos(th), rr * Math.sin(th), rnd(i * 11 + 4)]);
  }
  for (let i = 0; i < 500; i++) { const r = Math.sqrt(rnd(i * 13 + 5)), th = rnd(i * 17 + 6) * 6.2832; P.push([r * Math.cos(th), r * Math.sin(th), rnd(i * 19 + 7) * 0.6]); }
  for (let i = 0; i < 160; i++) { const g1 = rnd(i * 23 + 8) + rnd(i * 47 + 1) - 1, g2 = rnd(i * 29 + 9) + rnd(i * 53 + 2) - 1; P.push([g1 * 0.26, g2 * 0.07, 0.75]); }
  return P;
})();
const SUN_FACE = {r: 0.54, th: 3.0};
function galaxyFace(stage, cx, cy, R, rot = 0, a = 1, tilt = 0.62) {
  if (a <= 0.01) return;
  const c = stage.ctx, cs = Math.cos(rot), sn = Math.sin(rot);
  withAlpha(c, a, () => {
    for (const [x, y, b] of FACE) {
      const X = x * cs - y * sn, Y = (x * sn + y * cs) * tilt;
      c.fillStyle = b > 0.7 ? PAL.star : PAL.starDim; c.globalAlpha = a * (0.35 + 0.5 * b);
      c.fillRect(cx + X * R - 1.6, cy + Y * R - 1.6, 3.2, 3.2);
    }
  });
  lit(stage, cx2 => {
    cx2.save(); cx2.globalAlpha *= a;
    const g = cx2.createRadialGradient(cx, cy, 0, cx, cy, R * 0.22);
    g.addColorStop(0, rgba(PAL.core, 0.95)); g.addColorStop(0.4, rgba(PAL.core, 0.35)); g.addColorStop(1, rgba(PAL.core, 0));
    cx2.fillStyle = g; cx2.beginPath(); cx2.ellipse(cx, cy, R * 0.22, R * 0.22 * tilt, 0, 0, 6.2832); cx2.fill();
    cx2.restore();
  }, {gain: 0.7});
  const sx = SUN_FACE.r * Math.cos(SUN_FACE.th + rot), sy = SUN_FACE.r * Math.sin(SUN_FACE.th + rot) * tilt;
  return {sun: [cx + sx * R, cy + sy * R]};
}
const EDGE = (() => { const P = []; for (let i = 0; i < 1400; i++) { const u = rnd(i * 31 + 1) * 2 - 1, x = Math.sign(u) * Math.pow(Math.abs(u), 1.3), z = (rnd(i * 37 + 2) + rnd(i * 41 + 3) - 1) * 0.035 * (1 - 0.5 * Math.abs(x)); P.push([x, z, rnd(i * 43 + 4)]); } return P; })();
function galaxyEdge(stage, cx, cy, Wd, a = 1, ripple = null) {
  if (a <= 0.01) return;
  const c = stage.ctx;
  withAlpha(c, a, () => {
    for (const [x, z, b] of EDGE) {
      const dz = ripple ? ripple(x) : 0;
      c.fillStyle = b > 0.6 ? PAL.star : PAL.starDim; c.globalAlpha = a * (0.3 + 0.55 * b);
      c.fillRect(cx + x * Wd / 2 - 1.5, cy - (z + dz) * Wd / 2 - 1.5, 3, 3);
    }
  });
  lit(stage, cx2 => {
    cx2.save(); cx2.globalAlpha *= a;
    const g = cx2.createRadialGradient(cx, cy, 0, cx, cy, Wd * 0.13);
    g.addColorStop(0, rgba(PAL.core, 0.9)); g.addColorStop(0.5, rgba(PAL.core, 0.3)); g.addColorStop(1, rgba(PAL.core, 0));
    cx2.fillStyle = g; cx2.beginPath(); cx2.ellipse(cx, cy, Wd * 0.13, Wd * 0.07, 0, 0, 6.2832); cx2.fill();
    cx2.restore();
  }, {gain: 0.7});
}

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저: 0초에 이미 감긴 나선(달팽이 껍질)이 돌고 있다. 포스터 글이 위, s01 끝에 머리글로 접힌다.
// ---------------------------------------------------------------------------------------------------
// 훅 전용 별 무리(같은 모형, 별을 더 많이·무리를 더 넓게): 첫 2초 동안 화면이 크게 바뀌어야 한다(첫 순간 점검).
const HP = {cx: 540, cy: 930, S: 400};
const HOOK_STARS = makeStars(8000, {seed: 2, sigma: 0.38, dv: 0.8});
export const hookTau = t => 150 + 135 * Math.min(t, 2) + 12 * Math.max(0, t - 2);   // 첫 2초는 빨리 감고(결과 먼저), 그 뒤는 천천히
function hook(stage, t, p, ctx) {
  const pl = P(ctx), tau = hookTau(t), pts = HOOK_STARS.map(s => kicked(s, tau));
  const y = ([, v]) => HP.cy - v * HP.S, lo = 1236;
  dots(stage, HP, pts.filter(q => y(q) <= lo), PAL.warm, 0.85, 4.6, 1);
  dots(stage, HP, pts.filter(q => y(q) > lo), PAL.warm, 0.22, 4.6, 0);       // 자막 자리 아래는 옅게
  K.notePlate(stage, '모형 · 별의 움직임은 실제보다 아주 빠르게', 540, 1212, {alpha: fadeA(t, 0.6)});
  K.posterTitle(stage, prog(t, pl.morph[0], pl.morph[1]), 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// where — 위에서 본 우리은하: 중심 → 태양까지 자 '약 2만 7천 광년' → 태양 둘레에 고리
function where(stage, t, p, ctx) {
  const pl = P(ctx);
  K.headList(stage, t, [[pl.w2 - 0.2, '출렁임이 확인된 곳', '은하 중심이 아니라 태양 근처']]);
  const G = galaxyFace(stage, 540, 870, 470, 0.1 - (t - pl.w2) * 0.008, fadeA(t, pl.w2 - 0.2, 0.5));
  const ac = fadeA(t, pl.w2Center), ad = prog(t, pl.w2Dist, pl.w2Dist + 0.8), as = fadeA(t, pl.w2Sun);
  K.tagBox(stage, '은하 중심', 650, 870 + 96, {size: 28, alpha: ac});
  if (ad > 0.01) {
    const [sx, sy] = G.sun, ex = lerp(540, sx, ad), ey = lerp(870, sy, ad);
    line(stage.ctx, [[540, 870], [ex, ey]], PAL.warmHi, 4, {dash: [14, 10]});
    K.uText(stage, '약 2만 7천 광년', (540 + sx) / 2, Math.min(870, sy) - 70, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: smooth((ad - 0.5) / 0.5), ...K.so});
  }
  if (as > 0.01) { K.tracer(stage.ctx, G.sun[0], G.sun[1], 44, as); circle(stage.ctx, G.sun[0], G.sun[1], 9, PAL.warm); K.tagBox(stage, '태양 · 출렁임이 보인 곳', G.sun[0] + 60, G.sun[1] + 96, {size: 28, alpha: as, color: PAL.warm}); }
  K.note(stage, '은하 모양은 그림 — 원반 지름은 약 10만 광년', 540, NOTE_Y, {alpha: ac});
}

// gaia — 위성이 별을 재고(점 하나하나에 표시), s04 에 '약 6백만 개'
function satellite(stage, x, y, s, a) {
  const c = stage.ctx;
  withAlpha(c, a, () => {
    c.fillStyle = '#25303A'; c.beginPath(); c.ellipse(x, y + 46 * s, 150 * s, 34 * s, 0, 0, 6.2832); c.fill();
    c.strokeStyle = '#5C7286'; c.lineWidth = 3; c.stroke();
    for (let k = 0; k < 12; k++) { const th = k / 12 * 6.2832; line(c, [[x, y + 46 * s], [x + Math.cos(th) * 150 * s, y + 46 * s + Math.sin(th) * 34 * s]], rgba('#5C7286', 0.5), 1.5); }
    rect(c, x - 46 * s, y - 70 * s, 92 * s, 112 * s, 10 * s, '#3B3D44', PAL.border, 2);
    rect(c, x - 40 * s, y - 64 * s, 26 * s, 100 * s, 6 * s, rgba('#6B6E78', 0.5));
    circle(c, x + 14 * s, y - 38 * s, 16 * s, '#1A1B1F'); ring(c, x + 14 * s, y - 38 * s, 16 * s, PAL.coolHi, 3);
  });
}
const FIELD = Array.from({length: 150}, (_, i) => [140 + rnd(i * 3 + 1) * 820, 540 + rnd(i * 5 + 2) * 400, rnd(i * 7 + 3)]);
function gaia(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.g3 - 0.2, '가이아 위성 · 2013년 발사', '별 하나하나의 자리와 움직임을 재다'], [pl.g4 - 0.2, '안토하 연구진 · 2018년', '태양 근처 별 약 6백만 개를 살피다']]);
  // 위성: s03 '쏘아 올린'에 아래에서 올라와 자리에 선다(발사). 이름표는 '가이아'에.
  const up = smooth((t - pl.g3Up + 0.2) / 1.1), as = fadeA(t, pl.g3Up - 0.3, 0.3), af = fadeA(t, pl.g3 - 0.2);
  const sx = 540, sy = lerp(1480, 1070, up) - 8 * Math.sin((t - pl.g3) * 1.2) * up;
  const scan = clamp((t - pl.g3Stars) / (pl.g4Count - pl.g3Stars));
  FIELD.forEach(([x, y, b], i) => {
    const m = scan > i / FIELD.length;
    circle(c, x, y, 2.5 + b * 2, rgba(m ? PAL.coolHi : PAL.starDim, af * (0.5 + 0.5 * b)));
    if (m) withAlpha(c, af * 0.9, () => { ring(c, x, y, 9, PAL.cool, 2); arrow(c, [x, y], [x + (rnd(i) - 0.5) * 36, y + (rnd(i + 9) - 0.5) * 36], rgba(PAL.cool, 0.8), 2, {head: 8}); });
  });
  if (scan > 0 && scan < 1) withAlpha(c, as * 0.35, () => { const i = Math.floor(scan * FIELD.length) % FIELD.length; poly(c, [[sx + 14, 1032], [FIELD[i][0] - 12, FIELD[i][1]], [FIELD[i][0] + 12, FIELD[i][1]]], rgba(PAL.cool, 0.4)); });
  satellite(stage, sx, sy, 0.9, as);
  K.tagBox(stage, '가이아', sx + 200, sy - 20, {size: 30, alpha: fadeA(t, pl.g3Sat) * up, color: PAL.cool});
  const n = 6e6 * smooth((t - pl.g4Count + 0.3) / 1.2);
  if (t > pl.g4Count - 0.3) K.bigNumber(stage, `약 ${n >= 5.995e6 ? '6백만' : Math.round(n / 1e4) + '만'} 개`, 540, 1210, {size: 64, alpha: fadeA(t, pl.g4Count - 0.3)});
  K.note(stage, '2025년 관측을 마치고 지금은 자료를 정리 중', 540, 500, {alpha: fadeA(t, pl.g3Stars) * (1 - fadeA(t, pl.g4 - 0.3))});
}

// bob — 원반 옆모습. 별들이 원반을 따라 돌며 위아래로 오르내린다 → 당기는 화살표 → 태양 +70광년
const BOB = {y: 860, H: 230};
const BOBS = Array.from({length: 16}, (_, i) => ({A: 0.25 + 0.75 * rnd(i * 3 + 7), th: rnd(i * 5 + 11) * 6.2832, x: 0.06 + i / 16 * 0.9 + rnd(i) * 0.03}));
function bob(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, tau = (t - pl.b5) * 22;
  K.headList(stage, t, [[pl.b5 - 0.2, '원반 옆모습', '별은 원반 위아래로도 오르내린다'], [pl.b6 - 0.2, '까닭', '원반의 중력이 가운데 면으로 당긴다'], [pl.b7 - 0.2, '태양도', '가운데 면보다 약 70광년 위']]);
  galaxyEdge(stage, 540, BOB.y, 1040, 0.55);
  line(c, [[40, BOB.y], [1040, BOB.y]], rgba(PAL.cool, 0.7), 2, {dash: [10, 10]});
  const au = fadeA(t, pl.b5Up), ap = fadeA(t, pl.b6Pull - 0.4), sunA = fadeA(t, pl.b7Sun);
  BOBS.forEach((s, i) => {
    const x = 40 + (((s.x + (t - pl.b5) * 0.012) % 1)) * 1000, z = heightOf(s.A, s.th, tau) * BOB.H * lerp(0.15, 1, au), y = BOB.y - z;
    const al = 1 - sunA * 0.55;
    withAlpha(c, al, () => { circle(c, x, y, 9, PAL.coolHi); ring(c, x, y, 13, rgba(PAL.cool, 0.5), 2); });
    if (ap > 0.01 && Math.abs(z) > 30 && i % 2 === 0) withAlpha(c, ap * al, () => arrow(c, [x, y + Math.sign(z) * 16], [x, y + Math.sign(z) * 16 + Math.sign(z) * 60 * Math.abs(force(z / BOB.H)) / 0.45], PAL.coolHi, 4, {head: 16}));
  });
  K.tagBox(stage, '가운데 면', 125, BOB.y + 38, {size: 26, color: PAL.cool, ink: PAL.coolHi});
  if (sunA > 0.01) withAlpha(c, sunA, () => {
    const x = 700, y = BOB.y - 150;
    circle(c, x, y, 15, PAL.warm); ring(c, x, y, 24, PAL.warmHi, 3);
    line(c, [[x + 50, BOB.y], [x + 50, y]], PAL.warmHi, 3); line(c, [[x + 40, BOB.y], [x + 60, BOB.y]], PAL.warmHi, 3); line(c, [[x + 40, y], [x + 60, y]], PAL.warmHi, 3);
    K.uText(stage, '태양', x - 36, y - 8, {size: 32, weight: 700, color: PAL.warmHi, align: 'right', ...K.so});
    K.uText(stage, '약 70광년', x + 74, (BOB.y + y) / 2 + 10, {size: 32, weight: 700, color: PAL.warmHi, ...K.so});
  });
  K.note(stage, sunA > 0.5 ? '높이는 크게 과장 — 원반 지름은 약 10만 광년' : '높이는 과장 · 시간은 실제보다 아주 빠르게', 540, NOTE_Y, {alpha: au});
}

// essence — 본질 한 줄: 작은 위상 그림에서 떠밂 → 나선 감김(뒤에서 자세히)
const EP = PS;
function essence(stage, t, p, ctx) {
  const pl = P(ctx);
  K.head(stage, '출렁임이 남는 까닭', '떠밀린 별들이 흔들림을 나선으로 감아 둔다', fadeA(t, pl.e8 - 0.2), fadeA(t, pl.e8 - 0.2));
  const k = prog(t, pl.e8Kick, pl.e8Kick + 0.5), tau = k < 1 ? 0 : lerp(0, 480, prog(t, pl.e8Speed, pl.e8Spiral + 1.2));
  const pts = k < 1 ? STARS.map((s, i) => { const a = calm(s, 0), b = kicked(s, 0); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }) : kickedPts(tau);
  axes(stage, EP, 0.6, 'lines');
  dots(stage, EP, pts, mix(PAL.cool, PAL.warm, k), 0.85, 2.6, smooth((tau - 200) / 200));
  axes(stage, EP, 0.6, 'labels');   // 이름은 별 점 위에
  K.tagBox(stage, '안쪽 별은 빠르게', 190, 1110, {size: 28, alpha: fadeA(t, pl.e8Speed), color: PAL.cool});
  K.tagBox(stage, '바깥 별은 느리게', 890, 1110, {size: 28, alpha: fadeA(t, pl.e8Speed + 0.4), color: PAL.warm});
  K.notePlate(stage, '모형 그림 · 다음 장면부터 차례로', 540, NOTE_Y, {alpha: fadeA(t, pl.e8)});
}

// phase — 위 띠: 원반 옆모습에 별 두 개(안쪽·바깥). 아래: 같은 두 별이 위상 그림에서 고리를 돈다 + 바퀴 수. s11: 힘 그래프
const STRIP = {y: 600, H: 60};
const PP = {cx: 540, cy: 960, S: 200};
const IN = {A: IN_A, th: 0}, OUT = {A: OUT_A, th: 0};
function phase(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, tau = pl.tauP(t);
  K.headList(stage, t, [[pl.p9 - 0.2, '별 하나를 그림에 옮기면', '높이와 위아래 속도'], [pl.p10 - 0.2, '한 바퀴 시간', '멀리 나가는 별일수록 오래 걸린다'], [pl.p11 - 0.2, '왜 오래 걸릴까', '멀어져도 당기는 힘이 덜 늘어난다']]);
  // 위 띠
  const sa = fadeA(t, pl.p9 - 0.2);
  withAlpha(c, sa, () => { line(c, [[120, STRIP.y], [960, STRIP.y]], rgba(PAL.cool, 0.7), 2, {dash: [10, 10]}); K.uText(stage, '원반 옆모습', 120, STRIP.y - STRIP.H - 26, {size: 26, weight: 700, color: PAL.muted, ...K.so}); });
  const twoA = fadeA(t, pl.p10In);
  const stars = [[IN, PAL.coolHi, 380, twoA], [OUT, PAL.warmHi, 700, 1]];
  for (const [s, col, x, a] of stars) {
    const z = heightOf(s.A, s.th, tau);
    withAlpha(c, sa * a, () => { circle(c, x, STRIP.y - z * STRIP.H, 11, col); });
  }
  // 위상 그림 / 힘 그래프
  const f = prog(t, pl.p11Force - 0.2, pl.p11Force + 0.5);
  const pa = fadeA(t, pl.p9X) * (1 - f);
  if (pa > 0.01) {
    withAlpha(c, pa, () => {
      axes(stage, PP, 1);
      for (const [s, col, , a] of stars) {
        const ra = fadeA(t, pl.p9Ring) * a;
        withAlpha(c, ra, () => { ring(c, PP.cx, PP.cy, s.A * PP.S, rgba(col, 0.55), 3); line(c, [[PP.cx + s.A * PP.S, PP.cy - 14], [PP.cx + s.A * PP.S, PP.cy + 14]], col, 4); });   // 출발점(바퀴를 세는 자리)
        const th = s.th + omega(s.A) * tau, x = PP.cx + s.A * Math.cos(th) * PP.S, y = PP.cy + s.A * Math.sin(th) * PP.S;
        withAlpha(c, a * fadeA(t, pl.p9Y), () => { circle(c, x, y, 12, col); });
      }
    });
    const lA = fadeA(t, pl.p10In) * pa;
    const lapI = pl.lapsFrom(IN.A, t), lapO = pl.lapsFrom(OUT.A, t);   // 출발점(오른쪽 끝)을 지난 횟수 — 째깍 소리와 같은 시각
    K.uText(stage, `안쪽 별 ${lapI}바퀴`, 200, 1200, {size: 34, weight: 700, color: PAL.coolHi, align: 'center', alpha: lA, ...K.so});
    K.uText(stage, `바깥 별 ${lapO}바퀴`, 880, 1200, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', alpha: lA, ...K.so});
  }
  if (f > 0.01) withAlpha(c, f, () => {
    const x0 = 170, x1 = 930, y0 = 1180, y1 = 800;
    arrow(c, [x0, y0], [x1 + 20, y0], PAL.grey, 3); arrow(c, [x0, y0], [x0, y1 - 40], PAL.grey, 3);
    K.uText(stage, '원반 가운데 면에서 떨어진 거리', x1, y0 + 40, {size: 26, weight: 700, color: PAL.muted, align: 'right', ...K.so});
    K.uText(stage, '끌어당기는 힘', x0 + 16, y1 - 30, {size: 26, weight: 700, color: PAL.muted, ...K.so});
    const g = prog(t, pl.p11Dist - 0.2, pl.p11Dist + 0.6);
    const lin = [], real = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40; lin.push([lerp(x0, x1, u), y0 - u * (y0 - y1) * 1.05]); real.push([lerp(x0, x1, u), y0 - force(u * 1.5) / 0.45 * (y0 - y1) * 0.62]); }
    withAlpha(c, g, () => { line(c, lin, PAL.grey, 3, {dash: [12, 10]}); K.uText(stage, '거리만큼 세진다면', x1 - 210, y1 + 10, {size: 26, weight: 500, color: PAL.muted, align: 'center', ...K.so}); });
    line(c, real, PAL.coolHi, 5);
    K.uText(stage, '원반의 당김', x1 - 80, y0 - (y0 - y1) * 0.62 + 40, {size: 28, weight: 700, color: PAL.coolHi, align: 'center', ...K.so});
  });
  K.note(stage, f > 0.5 ? '설명용 그림 — 힘의 모양만 나타냄' : '설명용 그림 — 높이·속도는 정규화 · 시간은 아주 빠르게', 540, 470, {alpha: fadeA(t, pl.p9X)});
}

// smooth — 흔들린 적 없는 원반: 고르게 퍼진 별(한색), 천천히 돈다
const SP = PS;
function smoothScene(stage, t, p, ctx) {
  const pl = P(ctx);
  K.head(stage, '흔들린 적이 없다면', '무늬 없이 매끈하게 퍼진다', fadeA(t, pl.m12 - 0.2), fadeA(t, pl.m12 - 0.2));
  axes(stage, SP, fadeA(t, pl.m12 - 0.3), 'lines');
  dots(stage, SP, calmPts((t - pl.m12) * 20), PAL.cool, fadeA(t, pl.m12 - 0.3), 2.6, 0);
  axes(stage, SP, fadeA(t, pl.m12 - 0.3), 'labels');   // 이름은 별 점 위에
  K.notePlate(stage, '별 2,600개 모형 · 점 하나가 별 하나', 540, NOTE_Y, {alpha: fadeA(t, pl.m12)});
}

// kick — 떠밂(난색 화살표) → 한쪽으로 치우친 무더기 → 안쪽이 앞질러 나선으로. 시간 계기
function kick(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.k13 - 0.2, '한꺼번에 떠밀리면', '한쪽으로 치우친 무더기가 된다'], [pl.k14 - 0.2, '안쪽 별이 바깥 별을 앞지른다', '무더기가 나선으로 감긴다']]);
  axes(stage, SP, 1, 'lines');
  const tauK = (pl.k13Push - pl.m12) * 20, k = prog(t, pl.k13Push, pl.k13Push + 0.6);
  const tau = lerp(0, 460, prog(t, pl.k14Pass, pl.k14End + 0.4));
  let pts;
  if (k < 1) pts = STARS.map(s => { const a = calm(s, Math.min((t - pl.m12) * 20, tauK)); return [a[0], a[1] + DV * k]; });
  else pts = STARS.map(s => fromCalm(s, tauK, DV, tau));
  dots(stage, SP, pts, mix(PAL.cool, PAL.warm, k), 0.88, 2.6, smooth((tau - 250) / 200));
  axes(stage, SP, 1, 'labels');   // 이름은 별 점 위에
  const ka = fadeA(t, pl.k13Push - 0.3) * (1 - fadeA(t, pl.k13Clump + 0.6));
  withAlpha(c, ka, () => { arrow(c, [140, 1060], [140, 760], PAL.warm, 12, {head: 40}); K.uText(stage, '떠밂', 140, 1110, {size: 34, weight: 700, color: PAL.warmHi, align: 'center', ...K.so}); });
  K.tagBox(stage, '한쪽으로 치우친 무더기', 250, 540, {size: 28, alpha: fadeA(t, pl.k13Clump) * (1 - fadeA(t, pl.k14Pass)), color: PAL.warm});
  if (t > pl.k14Pass - 0.3) {
    timeMeter(stage, tau, 880, 470, fadeA(t, pl.k14Pass - 0.3));
    const tr = fadeA(t, pl.k14Pass) * (1 - fadeA(t, pl.k14Wind + 0.6));
    const si = STARS.find(s => s.A1 < 0.4), so = STARS.find(s => s.A1 > 0.85);
    for (const s of [si, so]) { const [x, y] = fromCalm(s, tauK, DV, tau); K.tracer(c, SP.cx + x * SP.S, SP.cy - y * SP.S, 20, tr); }
  }
  K.notePlate(stage, '모형 · 시간은 실제보다 아주 빠르게', 540, NOTE_Y, {alpha: fadeA(t, pl.k13)});
}

// snail — 모형의 달팽이 껍질 → 거꾸로 감아 되돌림 → 시간 막대 '약 3억 ~ 9억 년 전'
const BAR = {x0: 200, x1: 880, y: 508};
const bx = m => lerp(BAR.x0, BAR.x1, m / 1000);
function snail(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.n15 - 0.2, '가이아 자료에서 실제로', '달팽이 껍질처럼 감긴 나선'], [pl.n16 - 0.2, '거꾸로 계산하면', '감긴 정도 = 흔들린 뒤 지난 시간'], [pl.n16Age - 0.2, '거꾸로 계산하면', '약 3억~9억 년 전에 흔들렸다']]);
  const back = prog(t, pl.n16Back, pl.n16Back + 1.4), fwd = prog(t, pl.n16Back + 1.6, pl.n16Age + 0.4);
  const tau = (460 + (t - pl.n15) * 6) * (1 - back) + 460 * fwd * back;
  const NP = PS;
  axes(stage, NP, 0.6, 'lines');
  dots(stage, NP, kickedPts(tau), PAL.warm, 0.88, 2.6, smooth((tau - 250) / 200));
  axes(stage, NP, 0.6, 'labels');   // 이름은 별 점 위에
  K.tagBox(stage, '달팽이 껍질 모양', 540, 508, {size: 30, alpha: fadeA(t, pl.n15Snail) * (1 - fadeA(t, pl.n16Back)), color: PAL.warm});
  if (back > 0.01 && fwd < 1) K.uText(stage, '거꾸로 감아 되돌리면', 540, 508, {size: 30, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeA(t, pl.n16Back) * (1 - fadeA(t, pl.n16Age - 0.5)), ...K.so});
  const ba = fadeA(t, pl.n16Age - 0.1);
  if (ba > 0.01) withAlpha(c, ba, () => {
    line(c, [[BAR.x0, BAR.y], [BAR.x1, BAR.y]], PAL.grey, 4);
    rect(c, bx(300), BAR.y - 14, bx(900) - bx(300), 28, 8, rgba(PAL.warm, 0.85));
    K.uText(stage, '지금', BAR.x0, BAR.y + 40, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, '10억 년 전', BAR.x1, BAR.y + 40, {size: 26, weight: 700, color: PAL.muted, align: 'center', ...K.so});
    K.uText(stage, '약 3억 ~ 9억 년 전', (bx(300) + bx(900)) / 2, BAR.y - 38, {size: 32, weight: 700, color: PAL.warmHi, align: 'center', ...K.so});
  });
  K.notePlate(stage, '가이아 자료의 나선을 본뜬 모형 그림 · 실제 나선은 훨씬 옅다', 540, NOTE_Y, {alpha: fadeA(t, pl.n15)});
}

// suspect — 옆모습 원반 + 수직 궤도를 도는 궁수자리 왜소은하(꼬리처럼 늘어난 별 줄기), 원반을 지날 때 번쩍
const SG = {cx: 540, cy: 900, rx: 170, ry: 330};
const sgrAt = ph => [SG.cx + SG.rx * Math.sin(ph), SG.cy - SG.ry * Math.cos(ph)];
function sgr(stage, t, t0, a, dim = 1) {
  const c = stage.ctx, ph = SGR.ph0 + (t - t0) * SGR.w;
  withAlpha(c, a * dim, () => {
    c.strokeStyle = rgba(PAL.sgr, 0.35); c.lineWidth = 2; c.setLineDash([8, 10]); c.beginPath(); c.ellipse(SG.cx, SG.cy, SG.rx, SG.ry, 0, 0, 6.2832); c.stroke(); c.setLineDash([]);
    for (let i = 1; i < 26; i++) { const [x, y] = sgrAt(ph - i * 0.06); circle(c, x + (rnd(i) - 0.5) * 10, y + (rnd(i + 5) - 0.5) * 10, 5 - i * 0.15, rgba(PAL.sgr, 0.75 - i * 0.025)); }
    const [x, y] = sgrAt(ph); c.fillStyle = PAL.sgr; c.beginPath(); c.ellipse(x, y, 22, 14, ph, 0, 6.2832); c.fill();
  });
  return sgrAt(ph);
}
// 왜소은하가 처음 원반 면을 지난 뒤부터 원반이 물결친다(지남 → 흔들림). doubt 의 첫 그림도 같은 물결을 잇는다.
const edgeRipple = (t, pl) => x => 0.02 * Math.sin(x * 9 - (t - pl.q17) * 2) * fadeA(t, pl.sgrCross[0] ?? pl.q17Cross, 0.8);
function suspect(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.head(stage, '처음 지목된 용의자', '궁수자리 왜소은하', fadeA(t, pl.q17 - 0.2), fadeA(t, pl.q17Sgr - 0.2));
  galaxyEdge(stage, 540, SG.cy, 980, 0.9, edgeRipple(t, pl));
  const [x, y] = sgr(stage, t, pl.q17, fadeA(t, ctx.scene.start, 0.5));
  // 원반 면을 지난 순간(plan 의 sgrCross — 쿵 소리와 같은 시각)부터 0.9초 동안 그 자리에 퍼지는 고리
  const last = pl.sgrCross.filter(tc => tc <= t).pop();
  if (last !== undefined && t - last < 0.9) {
    const dt = t - last, [xc] = sgrAt(SGR.ph0 + (last - pl.q17) * SGR.w);
    withAlpha(c, 1 - dt / 0.9, () => { ring(c, xc, SG.cy, 30 + 70 * dt, PAL.warm, 5); ring(c, xc, SG.cy, 50 + 110 * dt, rgba(PAL.warm, 0.4), 3); });
  }
  K.tagBox(stage, '궁수자리 왜소은하', Math.min(860, x + 190), y - 50, {size: 28, alpha: fadeA(t, pl.q17Sgr), color: PAL.sgr});
  K.note(stage, '궤도는 그림 — 실제로는 원반보다 훨씬 크게 돈다', 540, NOTE_Y, {alpha: fadeA(t, ctx.scene.start + 0.3)});
}

// doubt — '?'(범인 미확정) → 자리마다 다른 시기(작은 시간 막대) → 큰 한 번 vs 작은 당김 여러 번
const SPOTS = [[0.62, 2.4, 0.30], [0.55, 3.9, 0.72], [0.60, 0.2, 0.50]];
function doubt(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx;
  K.headList(stage, t, [[pl.d18 - 0.2, '아직 미해결', '범인은 확정되지 않았다'], [pl.d19 - 0.2, '2022년 가이아 3차 자료', '자리마다 흔들린 시기가 다르다'], [pl.d20 - 0.2, '다른 설명', '작은 당김이 여러 번 쌓였을 수도']]);
  const a1 = 1 - fadeA(t, pl.d19 - 0.1), a2 = fadeA(t, pl.d19) * (1 - fadeA(t, pl.d20 - 0.1)), a3 = fadeA(t, pl.d20);
  if (a1 > 0.01) withAlpha(c, a1, () => {
    galaxyEdge(stage, 540, SG.cy, 980, 0.5, edgeRipple(t, pl));
    sgr(stage, t, pl.q17, 1, 0.5);
    K.uText(stage, '?', 540, 690, {role: 'display', size: 200, weight: 700, color: PAL.warmHi, align: 'center', alpha: fadeA(t, pl.d18Who), ...K.so});
  });
  if (a2 > 0.01) withAlpha(c, a2, () => {
    const rot = 0.1 - (t - pl.d19) * 0.01;   // 원반은 천천히 돈다(where 장면과 같은 방향) — 표시한 자리도 함께
    galaxyFace(stage, 540, 860, 470, rot, 1);
    SPOTS.forEach(([r, th, m], i) => {
      const x = 540 + r * Math.cos(th + rot) * 470, y = 860 + r * Math.sin(th + rot) * 470 * 0.62, t0 = pl.d19Place + i * 0.3, at = fadeA(t, t0);
      withAlpha(c, at, () => { ring(c, x, y, 34, PAL.warmHi, 4); rect(c, x + 46, y - 8, 130, 16, 6, rgba('#141416', 0.9), PAL.border, 2); rect(c, x + 46, y - 8, Math.max(6, 130 * m * smooth((t - t0) / 0.9)), 16, 6, PAL.warm); });
    });
    K.note(stage, '막대 = 흔들린 뒤 지난 시간(설명용 그림, 값은 예시 아님)', 540, NOTE_Y, {alpha: fadeA(t, pl.d19Place)});
  });
  if (a3 > 0.01) withAlpha(c, a3, () => {
    const y = 960;
    for (const x0 of [70, 590]) line(c, [[x0, y], [x0 + 420, y]], PAL.star, 5);
    K.uText(stage, '큰 흔들림 한 번', 280, 640, {size: 32, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    K.uText(stage, '작은 당김 여러 번', 800, 640, {size: 32, weight: 700, color: PAL.ink, align: 'center', ...K.so});
    arrow(c, [280, 720], [280, y - 18], PAL.warm, 14, {head: 44});
    const d = fadeA(t, pl.d20Dark);
    for (let i = 0; i < 7; i++) {
      const x = 620 + i * 60, yy = y + (i % 2 ? -1 : 1) * (90 + rnd(i) * 80), pulse = 0.5 + 0.5 * Math.sin((t - pl.d20Many) * 5 + i * 1.3);
      withAlpha(c, d, () => {
        const g = c.createRadialGradient(x, yy, 0, x, yy, 34); g.addColorStop(0, rgba(PAL.dark, 0.95)); g.addColorStop(1, rgba(PAL.dark, 0));
        c.fillStyle = g; c.beginPath(); c.arc(x, yy, 34, 0, 6.2832); c.fill(); ring(c, x, yy, 20, rgba('#8A8A96', 0.6), 2);
        if (t > pl.d20Many) arrow(c, [x, y + Math.sign(yy - y) * 10], [x, y + Math.sign(yy - y) * (16 + 22 * pulse)], PAL.cool, 4, {head: 12});
      });
    }
    K.uText(stage, '암흑물질 덩어리', 800, 1160, {size: 28, weight: 700, color: PAL.muted, align: 'center', alpha: d, ...K.so});
    K.note(stage, '어느 쪽인지는 연구 중 — 은하 막대 같은 다른 후보도 있다', 540, NOTE_Y, {alpha: d});
  });
}

// fade — 나선이 가스 구름 등에 흩어져 지워진다(시간 계기 → 10억 년), s22 에 '지금'의 나선으로 돌아온다
const CLOUDS = Array.from({length: 5}, (_, i) => ({x: rnd(i * 3) * 2 - 1, y: rnd(i * 7) * 1.6 - 0.8, v: 0.06 + rnd(i * 11) * 0.06}));
function fade(stage, t, p, ctx) {
  const pl = P(ctx), c = stage.ctx, FP = PS;
  K.headList(stage, t, [[pl.f21 - 0.2, '나선의 수명', '길어야 10억 년쯤이면 지워진다'], [pl.f22 - 0.2, '그래서 지금도', '아직 지워지지 않은 흔들림']]);
  const run = prog(t, pl.f21Gas, pl.f21Gyr + 0.6), back = prog(t, pl.f22 - 0.1, pl.f22Left);
  const tau = lerp(lerp(460, 1000, run), 460, back), blur = lerp(lerp(0.15, 1.7, run), 0.15, back);
  axes(stage, FP, 0.6, 'lines');
  dots(stage, FP, kickedPts(tau, blur), PAL.warm, 0.85, 2.6, smooth((tau - 250) / 200) * (1 - run * (1 - back) * 0.8));
  axes(stage, FP, 0.6, 'labels');   // 이름은 별 점 위에
  const ga = fadeA(t, pl.f21Gas) * (1 - back);
  if (ga > 0.01) CLOUDS.forEach((g, i) => {
    const x = FP.cx + ((g.x + (t - pl.f21) * g.v + 1) % 2 - 1) * FP.S * 1.1, y = FP.cy - g.y * FP.S;
    withAlpha(c, ga * 0.8, () => { const gr = c.createRadialGradient(x, y, 0, x, y, 70); gr.addColorStop(0, rgba('#6E6A72', 0.55)); gr.addColorStop(1, rgba('#6E6A72', 0)); c.fillStyle = gr; c.beginPath(); c.arc(x, y, 70, 0, 6.2832); c.fill(); });
  });
  K.tagBox(stage, '거대한 가스 구름', 840, 500, {size: 28, alpha: ga, color: PAL.border});
  timeMeter(stage, tau, 220, 470, fadeA(t, pl.f21Gas) * (1 - back));
  K.tagBox(stage, '지금 남아 있는 나선', 540, 500, {size: 30, alpha: fadeA(t, pl.f22Left), color: PAL.warm});
  K.notePlate(stage, '모형 · 흩어짐은 별마다 작은 무작위 걸음으로 그림', 540, NOTE_Y, {alpha: fadeA(t, pl.f21)});
}

// close — 결론 두 줄 + 끝 한 줄, 아래에 '지금'의 나선이 천천히 감긴다
function close(stage, t, p, ctx) {
  const pl = P(ctx), CP = PS;
  dots(stage, CP, kickedPts(460 + (t - pl.z23) * 10), PAL.warm, 0.85, 2.6, 1);
  K.closing(stage, K.fadeIn(t, pl.z23, 0.5), K.fadeIn(t, pl.z23 + 0.6, 0.5));
}

export const scenes = {hook, where, gaia, bob, essence, phase, smooth: smoothScene, kick, snail, suspect, doubt, fade, close};
