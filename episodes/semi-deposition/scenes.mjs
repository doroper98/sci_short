// 105 반도체 공정 5 증착 — 장면. 시각은 모두 plan.mjs(같은 시계)에서 온다.
// 영상미 문법: 같은 홈 단면(규소 위 산화막 줄, plan.mjs TR · ZT — 104 의 결과물)이 name · sputter · cvd · ald · count · close 를 잇는다.
// 조건 하나만 바꾼다: 같은 좁고 깊은 홈(ZT)에 스퍼터링(곧게 날아와 입구가 두껍고 벽·바닥이 얇음) ↔ 화학 기상 증착(기체라 더 고르지만
// 입구에 먼저) ↔ 원자층 증착(스스로 멈추는 반응 — 어디나 같은 두께).
// 순서: 결과(웨이퍼 전체가 바퀴마다 한 겹씩 고르게 덮임, 빨리 감기 · 머리카락과 막의 두께 자) → 되감기 → 식각으로 무늬를 새긴 웨이퍼
//       → 蒸着(증기 + 붙음) · 날아온 원자가 붙어 막 → 산화(규소가 바뀜, 경계가 내려감) ↔ 증착(위에 얹음) → 스퍼터링 통(아르곤 이온이 타깃을
//       때리고 원자가 곧게 날아 쌓임) → 깊은 홈의 그늘 → 화학 기상 증착(달군 웨이퍼 위에서 실레인이 쪼개져 규소만 남음) → 입구에 먼저
//       → 게이트 단면(하프늄이 든 산화막 약 2 nm · 아래의 얇은 산화규소) → 굴곡진 면의 얇은 곳으로 전자가 샘 → 1974 핀란드의 얇은 화면
//       → 원자층 증착 한 바퀴(원료가 빈자리에만 붙고 다 차면 멈춤 → 빼기 → 수증기가 산화막으로 바꾸고 새 빈자리 → 빼기)
//       → 어디나 같은 두께 → 바퀴 수 계기(0.1 nm 이하 / 바퀴, 수십 바퀴로 약 2 nm) → 쓰임 나누기 → 수십 번 되풀이 → 맺음.
// 빛나는 것(glowMat · gball · lit): 아르곤 플라스마와 이온, 달군 가열판, 새는 전자, 화면의 빛. 나머지(웨이퍼·막·원자·분자·장치)는 무광.
// 2026-12-14 규칙(three.js 정식 도구): 물체는 모두 world3d.mjs(three.js, drawThree)로 그리고, 2D 는 글·계기(자·막대·화살표)·이름표뿐.
import * as K from './kit.mjs';
import * as W from './world3d.mjs';
import {plan, HOOK, TR, ZT, SM, FIN, PROF, sitesOf, siteTimes, SPUT} from './plan.mjs';
import {clamp, lerp, smooth, easeInOut, line, withAlpha, rgba, arrow, mix, lit} from '../../pipeline/render/index.mjs';
const {PAL} = K;

export const theme = 'film';
export const look = {background: {cx: 0.5, cy: 0.52}};
export const events = [];

const P = ctx => plan(ctx.tl);
const prog = (t, a, b) => easeInOut(clamp((t - a) / Math.max(1e-6, b - a)));
const lin = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const fa = (t, t0, d = 0.4) => smooth((t - t0) / d);
const rnd = i => { const a = Math.sin(i * 91.3 + 17.1) * 43758.5453; return a - Math.floor(a); };
const NOTE_Y = 1222, R3 = [0, 420, 1080, 830];
const sway = (t, a = 3, w = 0.35) => Math.sin(t * w) * a;
const CAM = (t, yaw = -16, pitch = 20, pivot = [540, 930]) => [yaw + sway(t, 2), pitch, pivot];

/** 3D 한 번 그리기: 앞에서 채운 풀을 카메라 [yaw, pitch, pivot] 로 그린다. */
function three(stage, cam, alpha = 1, rect = R3) {
  if (alpha <= 0.01) return;
  W.aim(...cam); W.draw(stage, {alpha, rect});
}
function arrow2(stage, x0, y0, x1, y1, col, a = 1, w = 5, head = 16) {
  if (a <= 0.01) return;
  withAlpha(stage.ctx, a, () => arrow(stage.ctx, [x0, y0], [x1, y1], col, w, {head}));
}
/** 이름표 + 끌어내는 선(선 끝 = 화면 점 p). */
function callout(stage, s, x, y, p, col, a, size = 26, o = {}) {
  if (a <= 0.01) return;
  if (p) withAlpha(stage.ctx, a, () => line(stage.ctx, [[x, y + (p[1] > y ? size * 0.7 : -size * 0.7)], [p[0], p[1]]], col, 3));
  K.tagBox(stage, s, x, y, {size, alpha: a, color: col, ...o});
}
/** 빛(에너지, 2D lit): 화면 타원 (cx, cy, rx, ry), 세기 k. */
function glow2D(stage, cx, cy, rx, ry, col, hi, k, gain = 0.7) {
  if (k <= 0.02) return;
  lit(stage, c => {
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(hi, 0.5 * k)); g.addColorStop(0.45, rgba(col, 0.36 * k)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
  }, {gain});
}
/** 세로 막대 계기(2D): items = [{s, v(0..1), col}], 왼쪽 아래 (x, y), 막대 높이 H. */
function bars(stage, x, y, items, a, H = 220, o = {}) {
  if (a <= 0.01) return;
  const c = stage.ctx, bw = o.bw || 34, gap = o.gap || 52;
  K.unlitRect(stage, x - 26, y - H - 70, items.length * gap + 30, H + 130, 1);
  withAlpha(c, a, () => {
    c.fillStyle = 'rgba(12,12,14,0.72)'; c.fillRect(x - 22, y - H - 64, items.length * gap + 22, H + 120);
    if (o.title) stage.text(o.title, x - 22 + (items.length * gap + 22) / 2, y - H - 34, {size: 24, weight: 700, color: PAL.muted, align: 'center'});
    items.forEach((it, i) => {
      const bx = x + i * gap, h = H * clamp(it.v);
      c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(bx, y - H, bw, H);
      c.fillStyle = it.col || PAL.film; c.fillRect(bx, y - h, bw, h);
      stage.text(it.s, bx + bw / 2, y + 34, {size: 24, weight: 700, color: PAL.ink, align: 'center'});
    });
  });
}

// ---------------------------------------------------------------------------------------------------
// 홈 덩어리와 막
// ---------------------------------------------------------------------------------------------------
const SI = '#666B74';   // 규소(막과 구별되게 104 보다 어둡게)
const ridgesOf = G => { const r = []; let x = G.xa; for (const [o0, o1] of G.ops) { r.push([x, o0]); x = o1; } r.push([x, G.xb]); return r; };
/** 홈 덩어리: 규소 바탕 + 줄(산화막, o.ridge 로 색을 바꿈 — 핀이면 규소). */
function block(G, o = {}) {
  const a = o.a ?? 1, {xa, xb, top, dep, SIH, D} = G;
  W.box(xa, top + dep, xb - xa, SIH, D, SI, a, {rough: 0.7, metal: 0.1});
  for (const [r0, r1] of ridgesOf(G)) W.box(r0, top, r1 - r0, dep, D, o.ridge || PAL.oxide, a, {rough: 0.62});
}
/** 막: 모양 pr(PROF 의 결과) 대로 윗면 · 옆벽(nseg 토막) · 바닥 · 처마. 막은 겉면에서 바깥(위·홈 안쪽)으로 자란다. o.thin = [줄 번호, x0, x1, 두께] */
function film(G, pr, color, a = 1, o = {}) {
  if (a <= 0.02) return;
  const {xa, xb, top, dep, D} = G, bot = top + dep, N = o.nseg || 10, w0 = pr.wall(0), ro = {rough: o.rough ?? 0.55, metal: o.metal ?? 0.05};
  const T = pr.top;
  if (T > 0.3) ridgesOf(G).forEach(([r0, r1], i) => {
    const x0 = r0 === xa ? r0 : r0 - w0, x1 = r1 === xb ? r1 : r1 + w0;
    if (o.thin && o.thin[0] === i) {
      const [, t0, t1, th] = o.thin;
      W.box(x0, top - T, t0 - x0, T, D, color, a, ro); W.box(t1, top - T, x1 - t1, T, D, color, a, ro);
      if (th > 0.3) W.box(t0, top - th, t1 - t0, th, D, color, a, ro);
    } else W.box(x0, top - T, x1 - x0, T, D, color, a, ro);
  });
  for (const [o0, o1] of G.ops) {
    for (let i = 0; i < N; i++) {
      const f = (i + 0.5) / N, th = pr.wall(f), y = top + i * dep / N;
      if (th <= 0.3) continue;
      W.box(o0, y, th, dep / N + 0.6, D, color, a, ro); W.box(o1 - th, y, th, dep / N + 0.6, D, color, a, ro);
    }
    const tb = pr.bot, wb = pr.wall(1);
    if (tb > 0.3) W.box(o0 + wb, bot - tb, o1 - o0 - 2 * wb, tb, D, color, a, ro);
    if (pr.ov > 0.3) {
      const h = pr.ovh + T * 0.5;
      W.box(o0, top - T * 0.5, w0 + pr.ov, h, D, color, a, ro); W.box(o1 - w0 - pr.ov, top - T * 0.5, w0 + pr.ov, h, D, color, a, ro);
    }
  }
}
const fp = (G, x, y) => W.px(x, y, G.D / 2);   // 덩어리 앞면의 화면 점(aim 뒤에)

// ---------------------------------------------------------------------------------------------------
// hook — 결과 먼저(2026-11-16 규칙): 0.06~1.6초 원자층 증착의 기체 두 가지가 번갈아 들어와(빨리 감기) 웨이퍼 전체가 바퀴마다 한 겹씩
// 고르게 덮이며 색이 바뀐다(16 바퀴). 1.6초부터 머리카락과 막의 두께 자. s01 끝에 막이 없는 처음 웨이퍼로 되감고, s02 끝에 포스터가 접힌다.
// ---------------------------------------------------------------------------------------------------
const WF = {x: 572, y: 950, r: 495, th: 16};
const HAIR = {x: 78, y: 960, r: 34, h: 700, z: 240};
function wafer(t, n, nMax, o = {}) {
  W.disc(W.V(WF.x, WF.y, 0), WF.r, WF.th, '#3C434E', 1, [0, 0, 0], {rough: 0.42, metal: 0.35});
  if (n > 0) {
    const k = n / nMax, th = 1.5 + 4 * k;
    W.disc(W.V(WF.x, WF.y - WF.th / 2 - th / 2, 0), WF.r - 2, th, mix('#46505C', PAL.film, k), 1, [0, 0, 0], {rough: 0.55, metal: 0.05});
  }
}
function hook(stage, t, p, ctx) {
  const pl = P(ctx), q = prog(t, pl.morph[0], pl.morph[1]), back = prog(t, pl.rewind[0], pl.rewind[1]);
  const per = (HOOK.coat[1] - HOOK.coat[0]) / HOOK.cycles;
  const nUp = clamp(Math.floor((t - HOOK.coat[0]) / per), 0, HOOK.cycles), n = Math.round(nUp * (1 - back));
  const cam = [-8 + sway(t, 2), 36, [WF.x, WF.y]];
  W.reset();
  wafer(t, n, HOOK.cycles);
  W.disc(W.V(HAIR.x, HAIR.y, HAIR.z), HAIR.r, HAIR.h, PAL.hair, 1, [0, 0, 0], {rough: 0.8, metal: 0});
  // 기체(빨리 감기): 바퀴마다 원료(난색) ↔ 수증기(한색)가 웨이퍼 위로 쏟아져 겉에 닿는다 — 덮는 동안만
  const gas = (t > HOOK.coat[0] - 0.05 && t < HOOK.coat[1] + 0.12) ? 1 : 0;
  if (gas) for (let i = 0; i < 70; i++) {
    const life = 0.42, ph = (t - HOOK.coat[0] + rnd(i + 11) * life) % life, u = ph / life;
    const born = t - ph; if (born < HOOK.coat[0] - 0.01 || born > HOOK.coat[1] - 0.2) continue;
    const cyc = Math.floor((born - HOOK.coat[0]) / (per / 2)), warm = cyc % 2 === 0;
    const ang = rnd(i + 3) * Math.PI * 2, rr = Math.sqrt(rnd(i + 5)) * WF.r * 0.92;
    const gx = WF.x + Math.cos(ang) * rr, gz = Math.sin(ang) * rr;
    W.ball(W.V(gx, lerp(WF.y - 330, WF.y - WF.th, u * u), gz), warm ? 9 : 6, warm ? PAL.film : PAL.vapor, 0.95 * (1 - smooth((u - 0.85) / 0.15)), {rough: 0.6});
  }
  three(stage, cam, 1, [0, 420, 1080, 900]);
  // 두께 자: 머리카락 약 0.1 mm ↔ 막 약 2 nm → 약 5만 배(s01 '수만')
  const aR = fa(t, HOOK.ruler, 0.35) * (1 - fa(t, pl.rewind[0], 0.3));
  W.aim(...cam);
  const ph = W.px(HAIR.x, HAIR.y + 120, HAIR.z), pw = W.px(WF.x + WF.r * 0.62, WF.y - WF.th / 2, WF.r * 0.55);
  callout(stage, '머리카락 약 0.1 mm', 250, 1180, ph, PAL.hairHi, aR, 28);
  callout(stage, '막 약 2 nm', 880, 1180, pw, PAL.filmHi, aR, 28);
  K.tagBox(stage, '약 5만 배', 575, 1090, {size: 34, alpha: aR * fa(t, pl.h1Many - 0.1, 0.3), color: PAL.warm, ink: PAL.warmHi});
  K.uText(stage, back > 0.05 ? '되감기' : `빨리 감기 · ${Math.max(1, nUp)} 바퀴`, 1020, 1244, {size: 26, weight: 500, color: PAL.muted, align: 'right', alpha: fa(t, 0.2, 0.3) * (1 - fa(t, pl.h2, 0.4)), ...K.so});
  // s02: 웨이퍼 한가운데를 짚음(다음 장면에서 확대)
  const aZ = fa(t, pl.h2Even, 0.4);
  if (aZ > 0.01) { const c0 = W.px(WF.x, WF.y - WF.th / 2, 0); K.tracer(stage.ctx, c0[0], c0[1], 46, aZ); K.tagBox(stage, '여기를 확대', c0[0], c0[1] + 96, {size: 26, alpha: aZ, color: PAL.warm}); }
  K.posterTitle(stage, q, 1 - smooth((t - (ctx.scene.end - 0.35)) / 0.35));
}

// ---------------------------------------------------------------------------------------------------
// name — ① 식각으로 무늬를 새긴 웨이퍼(홈 셋) · 다음 층(점선) ② 蒸着: 기체로 날아온 원자가 겉에 붙어 막이 됨
//        ③ 산화(규소를 바꿈 — 경계가 규소 속으로) ↔ 증착(그 위에 금속이든 절연막이든 얹음)
// ---------------------------------------------------------------------------------------------------
const TRS = sitesOf(TR, 26);
function name(stage, t, p, ctx) {
  const pl = P(ctx), sB = pl.n5 - 0.35, aA = 1 - fa(t, sB, 0.4), aB = fa(t, sB + 0.05, 0.4);
  K.headList(stage, t, [[pl.n3 - 0.2, '반도체 공정 5 of 8', '무늬를 새긴 웨이퍼 위에'], [pl.n4 - 0.2, '이름의 뜻', '증착(蒸着)'], [pl.n5 - 0.2, '바꾸는 것과 얹는 것', '산화 ↔ 증착']]);
  if (aA > 0.01) {
    const cam = CAM(t, -16, 26, [540, 960]);
    const T = 22 * lin(t, pl.vapor[0] + 0.3, pl.vapor[1]);
    W.reset();
    block(TR);
    film(TR, PROF.ald(T), PAL.film, 1);
    // 다음 층(옅은 윤곽): 겉면에서 22 px 바깥 — '다음' 에 켜지고 막이 차면 사라짐
    const aG = fa(t, pl.n3Next, 0.4) * (1 - fa(t, pl.vapor[1] - 0.2, 0.4));
    if (aG > 0.01) film(TR, PROF.ald(22), PAL.filmHi, 0.28 * aG);
    // 증기로 날아와 붙는 원자(s04): 원자 i 는 위에서 곧장 겉면의 자리로 날아가 닿고, 닿은 뒤 막에 섞여 사라진다
    const [va, vb] = pl.vapor;
    if (t > va - 0.1 && t < vb + 0.6) TRS.forEach(([x, y, nx, ny], i) => {
      const tl = va + 0.3 + (vb - va - 0.5) * rnd(i + 51), dur = 0.7, u = (t - (tl - dur)) / dur;
      if (u < 0 || u > 1.6) return;
      const sx = x + (rnd(i + 61) - 0.5) * 160, sy = 470, ex = x + nx * (T + 7), ey = y + ny * (T + 7);
      const inTrench = y > TR.top + 2, mx = inTrench ? x - nx * 0 : ex;
      let X, Y;
      if (u <= 1) {
        if (inTrench) { const o = TR.ops.find(([o0, o1]) => x >= o0 - 1 && x <= o1 + 1) || TR.ops[0], cx = (o[0] + o[1]) / 2; const v = u < 0.6 ? u / 0.6 : 1; const w2 = u < 0.6 ? 0 : (u - 0.6) / 0.4;
          X = lerp(lerp(sx, cx, v), ex, w2); Y = lerp(lerp(sy, TR.top - 10, v), ey, w2); }
        else { X = lerp(sx, mx, u); Y = lerp(sy, ey, u); }
      } else { X = ex; Y = ey; }
      W.ball(W.V(X, Y, TR.D / 2 - 18 - (i % 3) * 70), 8, PAL.film, u <= 1 ? 1 : 1 - (u - 1) / 0.6, {rough: 0.6});
    });
    three(stage, cam, aA);
    W.aim(...cam);
    const aT = fa(t, pl.n3Wafer, 0.4) * (1 - fa(t, pl.n4 - 0.2, 0.4));
    const pr = fp(TR, (TR.ops[0][1] + TR.ops[1][0]) / 2, TR.top + 60), po = fp(TR, (TR.ops[1][0] + TR.ops[1][1]) / 2, TR.top + 120), ps = fp(TR, 860, TR.top + TR.dep + 60);
    callout(stage, '산화막 줄', pr[0] - 40, 640, pr, PAL.oxideHi, aT, 26);
    callout(stage, '식각한 홈', po[0] + 170, 640, po, PAL.coolHi, aT, 26);
    callout(stage, '규소', 960, 1190, ps, PAL.siTop, aT, 26);
    K.tagBox(stage, '다음 층', 540, 1190, {size: 28, alpha: fa(t, pl.n3Next, 0.4) * (1 - fa(t, pl.n4, 0.4)), color: PAL.filmHi});
    // 蒸 · 着
    [['蒸', '증기', pl.n4Steam, PAL.coolHi], ['着', '붙음', pl.n4Stick, PAL.warmHi]].forEach(([g, k, t0, col], i) => {
      const x = 380 + i * 320, al = aA * fa(t, t0 - 0.1, 0.3) * (1 - fa(t, pl.n4End + 0.3, 0.4));
      if (al < 0.01) return;
      withAlpha(stage.ctx, al, () => {
        K.uText(stage, g, x, 530, {weight: 700, size: 96, color: col, align: 'center', ...K.so});
        K.uText(stage, k, x, 610, {size: 34, weight: 700, color: PAL.ink, align: 'center', ...K.so});
      });
    });
    K.tagBox(stage, '날아온 원자가 붙어 막이 됨', 540, 1190, {size: 28, alpha: aA * fa(t, pl.n4Land, 0.4), color: PAL.filmHi});
  }
  if (aB > 0.01) {
    // 두 덩어리: 왼쪽 산화(규소가 바뀌어 경계가 내려감 — 두께의 약 44% 가 원래 규소 자리), 오른쪽 증착(규소는 그대로, 위에 얹힘)
    const cam = CAM(t, -14, 24, [540, 960]), top = 870, D = 280, L = [110, 500], R = [580, 970];
    const ox = 96 * prog(t, pl.oxGrow[0], pl.oxGrow[1]), met = 44 * prog(t, pl.metal[0], pl.metal[1]), ins = 44 * prog(t, pl.ins[0], pl.ins[1]);
    W.reset();
    W.box(L[0], top + 0.44 * ox, L[1] - L[0], 240 - 0.44 * ox, D, SI, 1, {rough: 0.7, metal: 0.1});
    if (ox > 0.5) W.box(L[0], top - 0.56 * ox, L[1] - L[0], ox, D, PAL.oxide, 1, {rough: 0.62});
    W.box(R[0], top, R[1] - R[0], 240, D, SI, 1, {rough: 0.7, metal: 0.1});
    if (met > 0.5) W.box(R[0], top - met, R[1] - R[0], met, D, PAL.metal, 1, {rough: 0.45, metal: 0.35});
    if (ins > 0.5) W.box(R[0], top - met - ins, R[1] - R[0], ins, D, PAL.film, 1, {rough: 0.55});
    // 원래 겉면(점선) — 두 덩어리에 같은 높이
    for (const [x0, x1] of [L, R]) W.dashed(W.V(x0 - 20, top, D / 2 + 2), W.V(x1 + 20, top, D / 2 + 2), 4, PAL.ink, 0.8 * fa(t, pl.n5 + 0.2, 0.4), 14, 10, {flat: true});
    three(stage, cam, aB);
    W.aim(...cam);
    K.uText(stage, '산화', (L[0] + L[1]) / 2, 560, {role: 'display', size: 48, weight: 700, color: PAL.oxideHi, align: 'center', alpha: aB * fa(t, pl.n5Ox, 0.3), ...K.so});
    K.uText(stage, '증착', (R[0] + R[1]) / 2, 560, {role: 'display', size: 48, weight: 700, color: PAL.warmHi, align: 'center', alpha: aB * fa(t, pl.n5Dep, 0.3), ...K.so});
    K.note(stage, '원래 겉면', 540, W.px(540, top, D / 2)[1] - 12, {alpha: aB * fa(t, pl.n5 + 0.3), size: 24});
    const pO = W.px((L[0] + L[1]) / 2, top + 0.1 * ox, D / 2), pM = W.px(R[1] - 60, top - met / 2, D / 2), pI = W.px(R[1] - 120, top - met - ins / 2, D / 2), pS = W.px((R[0] + R[1]) / 2, top + 120, D / 2);
    callout(stage, '규소가 산화막으로', 300, 1150, pO, PAL.oxideHi, aB * fa(t, pl.n5Change, 0.4), 26);
    callout(stage, '금속', 960, 660, pM, PAL.metalHi, aB * fa(t, pl.n5Metal + 0.2, 0.4), 26);
    callout(stage, '절연막', 760, 660, pI, PAL.filmHi, aB * fa(t, pl.n5Ins + 0.2, 0.4), 26);
    callout(stage, '규소는 그대로', 800, 1150, pS, PAL.siTop, aB * fa(t, pl.n5Put, 0.4), 26);
  }
}

// ---------------------------------------------------------------------------------------------------
// sputter — 진공 통: 위 타깃(금속판, 음전압) · 아래 웨이퍼. 아르곤이 들어오고 전압이 걸리면 플라스마가 켜지고, 아르곤 이온(빛)이 타깃으로
// 끌려 올라가 때리면(plan SPUT — 소리 p_hit 와 같은 식) 같은 번호의 금속 원자가 튕겨 나와 곧게 날아 웨이퍼에 쌓인다.
// s10 은 같은 홈(ZT)으로 확대: 곧게 오는 원자는 입구에 두껍게, 옆벽 · 바닥에 얇게(그늘).
// ---------------------------------------------------------------------------------------------------
const CH = {x0: 140, x1: 940, tgtY: 500, tgtH: 44, wfY: 1080, wfH: 54, D: 300, plY: [560, 690]};
function sputTracks(t, pl, fn) {
  const t0 = pl.sputOn, t1 = pl.zoomPvd[0] + 0.3;
  for (let i = 0; i < SPUT.n; i++) {
    const off = rnd(i + 301) * SPUT.per, x = lerp(CH.x0 + 90, CH.x1 - 90, rnd(i + 311)), z = (rnd(i + 321) - 0.5) * CH.D * 0.7;
    const k = Math.floor((t - t0 - off) / SPUT.per);
    for (const kk of [k, k - 1]) {
      if (kk < 0) continue;
      const s = t0 + off + kk * SPUT.per; if (s + SPUT.rise >= pl.zoomPvd[0]) continue;
      fn(i, x, z, t - s, s);
    }
  }
}
function sputter(stage, t, p, ctx) {
  const pl = P(ctx), zoom = prog(t, pl.zoomPvd[0], pl.zoomPvd[1]);
  K.headList(stage, t, [[pl.p6 - 0.2, '첫째 방법', '스퍼터링'], [pl.p9 - 0.2, '첫째 방법', '물리 기상 증착(PVD)'], [pl.p10 - 0.2, '좁고 깊은 홈에서는', '스퍼터링의 그늘']]);
  if (zoom < 0.99) {
    const cam = CAM(t, -18, 16, [540, 900]), aC = 1 - zoom;
    const ar = prog(t, pl.arIn[0], pl.arIn[1]), on = fa(t, pl.plasmaOn[0], pl.plasmaOn[1] - pl.plasmaOn[0]);
    const filmK = prog(t, pl.sputFilm[0], pl.sputFilm[1]);
    // 플라스마(에너지 — 2D lit, 덩어리 뒤): 타깃 바로 아래 띠
    W.aim(...cam);
    const g0 = W.px(540, (CH.plY[0] + CH.plY[1]) / 2, 0);
    glow2D(stage, g0[0], g0[1], 420, 90, PAL.ar, PAL.arHi, on * aC * 0.9, 0.7);
    W.reset();
    // 통의 테두리(가는 회색 막대)
    const fr = [[CH.x0, 450], [CH.x1, 450], [CH.x1, 1160], [CH.x0, 1160]];
    for (const zz of [-CH.D / 2 - 30, CH.D / 2 + 30]) for (let i = 0; i < 4; i++) W.rod(W.V(...fr[i], zz), W.V(...fr[(i + 1) % 4], zz), 3, PAL.grey, 0.7, {flat: true});
    for (const q of fr) W.rod(W.V(...q, -CH.D / 2 - 30), W.V(...q, CH.D / 2 + 30), 3, PAL.grey, 0.7, {flat: true});
    W.box(CH.x0 + 40, CH.tgtY, CH.x1 - CH.x0 - 80, CH.tgtH, CH.D, PAL.metalHi, 1, {rough: 0.4, metal: 0.45});   // 타깃
    W.box(CH.x0 + 80, CH.wfY, CH.x1 - CH.x0 - 160, CH.wfH, CH.D - 40, '#4C5562', 1, {rough: 0.45, metal: 0.3});   // 웨이퍼
    W.box(CH.x0 + 60, CH.wfY + CH.wfH, CH.x1 - CH.x0 - 120, 26, CH.D, '#3A3C42', 1, {rough: 0.6, metal: 0.4});      // 받침
    const fth = 16 * filmK;
    if (fth > 0.4) W.box(CH.x0 + 80, CH.wfY - fth, CH.x1 - CH.x0 - 160, fth, CH.D - 40, PAL.metalHi, 1, {rough: 0.5, metal: 0.3});
    // 아르곤 기체(무광 한색 공): 들어와 통 안을 떠다님 — 이온이 된 것은 따로(빛)
    if (ar > 0.01) for (let i = 0; i < 26; i++) {
      const xx = lerp(CH.x0 - 60, lerp(CH.x0 + 40, CH.x1 - 40, rnd(i + 201)), ar) + 18 * Math.sin(t * 0.8 + i), yy = lerp(560, 1000, rnd(i + 211)) + 12 * Math.sin(t * 1.1 + i * 2);
      W.ball(W.V(xx, yy, (rnd(i + 221) - 0.5) * CH.D * 0.8), 8, PAL.h2, ar * 0.9, {rough: 0.7});
    }
    // 이온(빛) → 타깃 → 원자(무광, 곧게) — 같은 번호
    if (t > pl.sputOn) sputTracks(t, pl, (i, x, z, dt) => {
      if (dt < SPUT.rise) { const u = dt / SPUT.rise, y = lerp(CH.plY[1], CH.tgtY + CH.tgtH, u * u); W.gball(W.V(x, y, z), 9, PAL.arHi, 1); W.rod(W.V(x, y + 34, z), W.V(x, y, z), 4, PAL.ar, 0.7, {glow: true}); }
      else if (dt < SPUT.rise + SPUT.fly) {
        const u = (dt - SPUT.rise) / SPUT.fly, ex = x + (rnd(i + 331) - 0.5) * 260, ey = CH.wfY - fth - 6;
        const X = lerp(x, ex, u), Y = lerp(CH.tgtY + CH.tgtH + 6, ey, u), tx = lerp(x, ex, Math.max(0, u - 0.12)), ty = lerp(CH.tgtY + CH.tgtH + 6, ey, Math.max(0, u - 0.12));
        W.ball(W.V(X, Y, z), 12, PAL.metalHi, 1, {rough: 0.5, metal: 0.3});
        W.rod(W.V(tx, ty, z), W.V(X, Y, z), 3, PAL.metal, 0.5, {flat: true});
      }
    });
    three(stage, cam, aC, [0, 420, 1080, 830]);
    W.aim(...cam);
    const pT = W.px(CH.x1 - 120, CH.tgtY + CH.tgtH / 2, CH.D / 2), pW = W.px(CH.x1 - 140, CH.wfY + CH.wfH / 2, CH.D / 2);
    callout(stage, '타깃(금속판)', 870, 440, pT, PAL.metalHi, aC * fa(t, pl.p7Target - 0.1, 0.4), 26);
    K.tagBox(stage, '전압 −', 230, 440, {size: 26, alpha: aC * fa(t, pl.p7V, 0.4), color: PAL.coolHi});
    callout(stage, '웨이퍼', 880, 1180, pW, PAL.siTop, aC * fa(t, pl.p6 + 0.2, 0.4), 26);
    K.tagBox(stage, '아르곤 이온 +', 250, g0[1] + 120, {size: 26, alpha: aC * fa(t, pl.p7Ion, 0.4), color: PAL.arHi});
    K.tagBox(stage, '진공 통', 200, 1180, {size: 26, alpha: aC * fa(t, pl.p7Vac, 0.4) * (1 - fa(t, pl.p9 - 0.3, 0.4)), color: PAL.grey});
    K.tagBox(stage, '화학 반응 없이 옮김', 540, 1180, {size: 28, alpha: aC * fa(t, pl.p9Chem, 0.4), color: PAL.metalHi});
    K.note(stage, '기상(氣相) = 기체 상태', 540, NOTE_Y + 6, {alpha: aC * fa(t, pl.p9Name, 0.4), size: 24});
    K.note(stage, '원자 크기와 수는 그림용', 830, 1000, {alpha: aC * fa(t, pl.p8, 0.4) * (1 - fa(t, pl.p9, 0.4)), size: 24});
  }
  if (zoom > 0.01) {
    const cam = CAM(t, -12, 14, [540, 900]), k = prog(t, pl.pvdGrow[0], pl.pvdGrow[1]), pr = PROF.pvd(k);
    const G = ZT, [o0, o1] = G.ops[0], wd = o1 - o0, bot = G.top + G.dep;
    W.reset();
    block(G);
    film(G, pr, PAL.metalHi, 1, {metal: 0.3});
    // 곧게 날아오는 원자: 목표 자리(윗면 · 입구 모서리 · 옆벽 · 바닥)에 따라 들어올 수 있는 기울기로(그늘)
    for (let i = 0; i < 16; i++) {
      const life = 0.7, ph = (t - pl.pvdGrow[0] + rnd(i + 401) * life) % life, u = ph / life;
      if (t - ph < pl.pvdGrow[0] - 0.05) continue;
      const r = rnd(i + 411 + Math.floor((t - pl.pvdGrow[0] + rnd(i + 401) * life) / life) * 7);
      let ex, ey, sx;
      if (r < 0.5) { ex = rnd(i + 421) < 0.5 ? lerp(G.xa + 30, o0 - 20, rnd(i + 431)) : lerp(o1 + 20, G.xb - 30, rnd(i + 431)); ey = G.top - pr.top; sx = ex + (rnd(i + 441) - 0.5) * 300; }
      else if (r < 0.72) { const left = rnd(i + 451) < 0.5; ex = left ? o0 + pr.wall(0) + pr.ov * 0.6 : o1 - pr.wall(0) - pr.ov * 0.6; ey = G.top + 6; sx = ex + (left ? 1 : -1) * (40 + 160 * rnd(i + 461)); }
      else if (r < 0.92) { const left = rnd(i + 471) < 0.5, d = 40 + 260 * rnd(i + 481), s = wd / d * (0.3 + 0.6 * rnd(i + 491)); ex = left ? o0 + pr.wall(d / G.dep) : o1 - pr.wall(d / G.dep); ey = G.top + d; sx = ex + (left ? 1 : -1) * s * (ey - 430); }
      else { ex = lerp(o0 + 30, o1 - 30, rnd(i + 501)); ey = bot - pr.bot; sx = ex + (rnd(i + 511) - 0.5) * wd * 0.6; }
      const X = lerp(sx, ex, u), Y = lerp(430, ey, u), z = G.D / 2 - 20;
      W.ball(W.V(X, Y, z), 8, PAL.metalHi, 1, {rough: 0.5, metal: 0.3});
      W.rod(W.V(lerp(sx, ex, Math.max(0, u - 0.25)), lerp(430, ey, Math.max(0, u - 0.25)), z), W.V(X, Y, z), 2.5, PAL.metal, 0.55, {flat: true});
    }
    three(stage, cam, zoom, [0, 420, 1080, 830]);
    W.aim(...cam);
    const pM = fp(G, o0 + 10, G.top - 10), pWl = fp(G, o0 + pr.wall(0.6) / 2, G.top + G.dep * 0.62), pB = fp(G, (o0 + o1) / 2, bot - 6);
    callout(stage, '입구 — 두껍게', 290, 600, pM, PAL.warmHi, zoom * fa(t, pl.p10Mouth, 0.4), 26);
    callout(stage, '옆벽 — 얇게', 250, 1010, pWl, PAL.metalHi, zoom * fa(t, pl.p10Wall, 0.4), 26);
    callout(stage, '바닥 — 얇게', 760, 1190, pB, PAL.metalHi, zoom * fa(t, pl.p10Bot, 0.4), 26);
    bars(stage, 905, 1040, [{s: '윗면', v: pr.top / 54, col: PAL.metalHi}, {s: '옆벽', v: pr.wall(0.5) / 54, col: PAL.metalHi}, {s: '바닥', v: pr.bot / 54, col: PAL.metalHi}], zoom * fa(t, pl.pvdGrow[0] + 0.3, 0.4), 220, {bw: 34, gap: 62, title: '두께'});
    K.note(stage, '막 두께는 크게 과장', 540, NOTE_Y + 6, {alpha: zoom, size: 24});
  }
}

// ---------------------------------------------------------------------------------------------------
// cvd — 달군 가열판 위 웨이퍼. 실레인(규소 1 + 수소 4) 기체가 흘러 들어와 뜨거운 겉에 닿으면 쪼개져 규소는 막으로 남고 수소(짝)는 떠난다.
// s13 은 같은 홈(ZT)으로 확대: 기체는 홈 안까지 들어가지만 입구에 먼저 쌓여 아래로 갈수록 얇다.
// ---------------------------------------------------------------------------------------------------
const CV = {x0: 170, x1: 910, wfY: 1020, wfH: 50, plY: 1070, plH: 48, D: 300};
const TET = [[0, -1, 0], [0.94, 0.33, 0], [-0.47, 0.33, 0.82], [-0.47, 0.33, -0.82]];
function silane(X, Y, Z, s, a = 1, split = 0, hid = 0) {
  W.ball(W.V(X, Y, Z), 12 * s, PAL.film, a, {rough: 0.6});
  TET.forEach(([dx, dy, dz], j) => {
    const pair = j < 2 ? 0 : 1, fly = split * (90 + 30 * pair) * s;
    const hx = X + dx * 19 * s + (pair ? 30 : -30) * split * s, hy = Y + dy * 19 * s - fly, hz = Z + dz * 19 * s;
    W.ball(W.V(hx, hy, hz), 7 * s, PAL.h2, a * (1 - smooth((split - 0.7) / 0.3)), {rough: 0.6});
  });
}
function cvd(stage, t, p, ctx) {
  const pl = P(ctx), zoom = prog(t, pl.zoomCvd[0], pl.zoomCvd[1]);
  K.headList(stage, t, [[pl.c11 - 0.2, '둘째 방법', '화학 기상 증착(CVD)'], [pl.c13 - 0.2, '좁고 깊은 홈에서는', '입구에 먼저']]);
  if (zoom < 0.99) {
    const cam = CAM(t, -16, 18, [540, 900]), aC = 1 - zoom, heat = prog(t, pl.heatOn[0], pl.heatOn[1]), fk = prog(t, pl.cvdFilm[0], pl.cvdFilm[1]);
    W.aim(...cam);
    const h0 = W.px(540, CV.plY + 4, 0);
    glow2D(stage, h0[0], h0[1], 430, 70, PAL.hot, PAL.hotHi, heat * aC * 0.8, 0.6);
    W.reset();
    W.box(CV.x0, CV.plY, CV.x1 - CV.x0, CV.plH, CV.D + 40, mix('#3A3C42', '#6A3A22', heat), 1, {rough: 0.6, metal: 0.3});
    W.box(CV.x0 + 40, CV.wfY, CV.x1 - CV.x0 - 80, CV.wfH, CV.D, '#4C5562', 1, {rough: 0.45, metal: 0.3});
    const fth = 14 * fk;
    if (fth > 0.4) W.box(CV.x0 + 40, CV.wfY - fth, CV.x1 - CV.x0 - 80, fth, CV.D, PAL.film, 1, {rough: 0.55});
    // 흐르는 실레인: 왼쪽에서 들어와 오른쪽으로. 셋 중 하나는 겉에 내려앉아 쪼개짐(규소는 남고 수소는 위로)
    const gIn = fa(t, pl.c11Gas - 0.3, 0.6);
    if (gIn > 0.01) for (let i = 0; i < 16; i++) {
      const per = 4.2, ph = (t - pl.c11Gas + rnd(i + 601) * per) % per, u = ph / per, z = (rnd(i + 611) - 0.5) * CV.D * 0.7;
      if (t - ph < pl.c11Gas - 0.3) continue;
      const land = i % 3 === 0 && t > pl.c11React - 0.5;
      let X = lerp(60, 1020, u), Y = lerp(620, 900, rnd(i + 621)) + 20 * Math.sin(u * 9 + i), sp = 0;
      if (land) { const ul = clamp((u - 0.25) / 0.3); Y = lerp(Y, CV.wfY - fth - 12, smooth(ul)); X = lerp(60, 1020, Math.min(u, 0.25 + 0.3 * ul) ); sp = clamp((u - 0.55) / 0.3); }
      if (land && sp >= 1) continue;
      silane(X, Y, z, 0.9, gIn * (land && sp > 0.6 ? 1 - (sp - 0.6) / 0.4 : 1), sp);
    }
    // 크게 보는 한 분자(s12): 가운데로 내려와 '쪼개져' 에 갈라짐 — 규소만 남음
    const aHi = fa(t, pl.splitHi[0] - 0.6, 0.4) * aC;
    if (aHi > 0.01) {
      const d = prog(t, pl.splitHi[0] - 0.6, pl.c12Split), sp = prog(t, pl.c12Split, pl.c12Split + 0.9);
      silane(540, lerp(700, CV.wfY - fth - 24, d), CV.D / 2 - 30, 1.8, aHi, sp);
    }
    three(stage, cam, aC, [0, 420, 1080, 830]);
    W.aim(...cam);
    const pS = W.px(540, CV.wfY - 24 - lerp(0, 0, 0), CV.D / 2 - 30);
    K.tagBox(stage, '실레인 SiH₄', 300, 600, {size: 26, alpha: aC * fa(t, pl.c12Silane, 0.4), color: PAL.filmHi});
    const aSp = aC * fa(t, pl.c12Split + 0.2, 0.4);
    callout(stage, '규소 → 막', 360, 1180, pS, PAL.filmHi, aC * fa(t, pl.c12Only, 0.4), 26);
    K.tagBox(stage, '수소는 날아감', 780, 600, {size: 26, alpha: aSp, color: PAL.h2});
    K.tagBox(stage, '약 600 °C', 860, 1180, {size: 28, alpha: aC * fa(t, pl.c12Temp, 0.4), color: PAL.hot, ink: PAL.hotHi});
    K.tagBox(stage, '뜨거운 웨이퍼', 860, 1180, {size: 26, alpha: aC * fa(t, pl.c11Hot, 0.4) * (1 - fa(t, pl.c12Temp - 0.3, 0.3)), color: PAL.hot});
    K.note(stage, '분자 크기는 그림용 — 실제 600~650 °C, 저압', 540, NOTE_Y + 6, {alpha: aC * fa(t, pl.c12Temp, 0.4), size: 24});
  }
  if (zoom > 0.01) {
    const cam = CAM(t, -12, 14, [540, 900]), k = prog(t, pl.cvdGrow[0], pl.cvdGrow[1]), pr = PROF.cvd(k);
    const G = ZT, [o0, o1] = G.ops[0], bot = G.top + G.dep;
    W.reset();
    block(G);
    film(G, pr, PAL.film, 1);
    // 홈 안까지 들어가는 분자(제멋대로 걸음): 많이는 입구 근처에서 붙고, 일부만 바닥까지
    for (let i = 0; i < 14; i++) {
      const life = 1.4, ph = (t - pl.cvdGrow[0] + rnd(i + 701) * life) % life, u = ph / life;
      if (t - ph < pl.cvdGrow[0] - 0.05) continue;
      const depth = Math.pow(rnd(i + 711 + Math.floor((t - pl.cvdGrow[0] + rnd(i + 701) * life) / life) * 3), 2.2);   // 얕은 곳이 많다
      const tx = lerp(o0 + 20, o1 - 20, rnd(i + 721)), yEnd = G.top + depth * (G.dep - 30);
      const X = tx + 26 * Math.sin(u * 14 + i * 2) * (1 - u), Y = lerp(470, yEnd, u);
      W.ball(W.V(X, Y, G.D / 2 - 20 - (i % 3) * 60), 9, PAL.film, 1 - smooth((u - 0.85) / 0.15), {rough: 0.6});
    }
    three(stage, cam, zoom, [0, 420, 1080, 830]);
    W.aim(...cam);
    const pM = fp(G, o0 + pr.wall(0.05), G.top + 20), pB = fp(G, (o0 + o1) / 2, bot - pr.bot / 2);
    callout(stage, '입구에 먼저', 290, 600, pM, PAL.warmHi, zoom * fa(t, pl.c13Mouth, 0.4), 26);
    callout(stage, '바닥은 얇게', 760, 1190, pB, PAL.filmHi, zoom * fa(t, pl.c13Bot, 0.4), 26);
    K.tagBox(stage, '홈 안까지 들어감', 260, 1010, {size: 26, alpha: zoom * fa(t, pl.c13In, 0.4), color: PAL.filmHi});
    bars(stage, 905, 1040, [{s: '윗면', v: pr.top / 54}, {s: '옆벽', v: pr.wall(0.5) / 54}, {s: '바닥', v: pr.bot / 54}], zoom * fa(t, pl.cvdGrow[0] + 0.3, 0.4), 220, {bw: 34, gap: 62, title: '두께'});
    K.note(stage, '막 두께는 크게 과장', 540, NOTE_Y + 6, {alpha: zoom, size: 24});
  }
}

// ---------------------------------------------------------------------------------------------------
// gate — ① 트랜지스터 게이트 단면: 규소 · 아주 얇은 산화규소 · 하프늄이 든 산화막(약 2 nm) · 금속 게이트
//        ② 굴곡진 면(규소 핀 셋)을 감싼 막: 한 곳만 더 얇으면 그리로 전자가 샘(빛) → 같은 두께가 되면 멈춤
//        ③ 1974 핀란드: 얇은 발광 화면(층층이 쌓은 얇은 막, 빛)
// ---------------------------------------------------------------------------------------------------
function gate(stage, t, p, ctx) {
  const pl = P(ctx), s2 = pl.finSwap[0], s3 = pl.screen[0];
  const aA = 1 - fa(t, s2, 0.4), aB = fa(t, s2 + 0.05, 0.4) * (1 - fa(t, s3, 0.4)), aC = fa(t, s3 + 0.05, 0.4);
  K.headList(stage, t, [[pl.g14 - 0.2, '쓰임 — 게이트 절연막', '하프늄이 든 산화막'], [pl.g15 - 0.2, '한 곳만 얇아도', '그리로 전자가 샘'], [pl.g16 - 0.2, '원자층 증착(ALD)', '1974년 · 핀란드']]);
  if (aA > 0.01) {
    const cam = CAM(t, -20, 18, [540, 900]), D = 300;
    W.reset();
    W.box(150, 900, 780, 250, D, SI, 1, {rough: 0.7, metal: 0.1});
    W.box(150, 900, 210, 70, D + 2, PAL.layerB, 1, {rough: 0.7}); W.box(720, 900, 210, 70, D + 2, PAL.layerB, 1, {rough: 0.7});
    W.box(380, 888, 320, 12, D, PAL.oxideHi, 1, {rough: 0.6});
    W.box(380, 846, 320, 42, D, PAL.film, fa(t, pl.g14Hf - 0.3, 0.4), {rough: 0.55});
    W.box(380, 650, 320, 196, D, '#8E9096', fa(t, pl.g14Gate - 0.3, 0.4), {rough: 0.45, metal: 0.5});
    three(stage, cam, aA, [0, 420, 1080, 830]);
    W.aim(...cam);
    const pG = W.px(700, 740, D / 2), pH = W.px(700, 867, D / 2), pO = W.px(690, 894, D / 2), pS = W.px(860, 1060, D / 2);
    callout(stage, '금속 게이트', 880, 560, pG, '#B8BAC0', aA * fa(t, pl.g14Gate, 0.4), 26);
    callout(stage, '하프늄이 든 산화막', 860, 760, pH, PAL.filmHi, aA * fa(t, pl.g14Hf, 0.4), 26);
    callout(stage, '아주 얇은 산화규소', 230, 1180, pO, PAL.oxideHi, aA * fa(t, pl.g14Ins, 0.4), 26);
    callout(stage, '규소', 880, 1180, pS, PAL.siTop, aA * fa(t, pl.g14Ins + 0.2, 0.4), 26);
    // 자: 하프늄 막 두께
    const aN = aA * fa(t, pl.g14Nm, 0.3);
    if (aN > 0.01) {
      const a = W.px(370, 846, D / 2), b = W.px(370, 888, D / 2);
      withAlpha(stage.ctx, aN, () => line(stage.ctx, [[a[0] - 6, a[1]], [a[0] - 16, a[1]], [b[0] - 16, b[1]], [b[0] - 6, b[1]]], PAL.warmHi, 3, {cap: 'butt'}));
      K.uText(stage, '약 2 nm', a[0] - 26, (a[1] + b[1]) / 2 + 10, {size: 30, weight: 700, color: PAL.warmHi, align: 'right', alpha: aN, ...K.so});
    }
    K.note(stage, '두께는 크게 과장 — 층의 차례만 실제와 같음', 540, NOTE_Y + 6, {alpha: aA * fa(t, pl.g14Hf), size: 24});
  }
  if (aB > 0.01) {
    const cam = CAM(t, -16, 24, [540, 950]), fix = prog(t, pl.fix[0], pl.fix[1]), T = 18, th = lerp(4, T, fix);
    const ri = 2, [r0, r1] = [FIN.ops[1][1], FIN.ops[2][0]], sx0 = r0 + 20, sx1 = r0 + 70;
    W.reset();
    block(FIN, {ridge: SI});
    film(FIN, PROF.ald(T), PAL.film, 1, {thin: [ri, sx0, sx1, th]});
    // 새는 전자(빛): 얇은 곳에서 핀 속 → 막 위로
    const k = fa(t, pl.leak[0], 0.3) * (1 - fix);
    if (k > 0.02) for (let i = 0; i < 12; i++) {
      const per = 0.9, u = ((t + rnd(i + 801) * per) % per) / per, x = lerp(sx0 + 6, sx1 - 6, rnd(i + 811)), z = (rnd(i + 821) - 0.5) * FIN.D * 0.8;
      W.gball(W.V(x, lerp(FIN.top + 50, FIN.top - 110, u), z), 4.5, PAL.coolHi, k * (1 - smooth((u - 0.75) / 0.25)));
    }
    three(stage, cam, aB, [0, 420, 1080, 830]);
    W.aim(...cam);
    const pT = fp(FIN, (sx0 + sx1) / 2, FIN.top - th);
    callout(stage, '여기만 더 얇음', 330, 600, pT, PAL.coolHi, aB * fa(t, pl.g15One, 0.4) * (1 - fix), 26);
    K.tagBox(stage, '전자가 샘', 800, 600, {size: 26, alpha: aB * k, color: PAL.coolHi});
    K.tagBox(stage, '굴곡진 면', 220, 1190, {size: 26, alpha: aB * fa(t, pl.g15Curve, 0.4), color: PAL.siTop});
    K.tagBox(stage, '어디서나 같은 두께', 760, 1190, {size: 28, alpha: aB * fa(t, pl.g15Same, 0.4), color: PAL.filmHi});
  }
  if (aC > 0.01) {
    // 얇은 발광 화면: 판 앞면에 빛나는 줄(에너지), 옆 단면에 얇은 막이 층층이
    const cam = [-30 + sway(t, 2), 10, [540, 880]], on = fa(t, pl.g16Screen, 0.5);
    W.reset();
    const x0 = 250, y0 = 640, w = 580, h = 400, d = 30;
    W.box(x0, y0, w, h, d, '#1C1D22', 1, {rough: 0.5, metal: 0.2});
    ['#3F5FA8', PAL.film, PAL.metal, PAL.film, '#2A2B30'].forEach((c, i) => W.box(x0 + w - 2, y0, 6, h, d * 0.96 * (1 - i * 0.16), c, 1, {rough: 0.6, z: d * (0.48 - 0.12 * i) - d * 0.48 + d * 0.0}));
    if (on > 0.02) for (let r = 0; r < 5; r++) for (let s = 0; s < 4; s++) {
      const xa = x0 + 60 + s * 125, ya = y0 + 70 + r * 66, L = 60 + 40 * rnd(r * 7 + s);
      W.rod(W.V(xa, ya, d / 2 + 1), W.V(xa + L, ya, d / 2 + 1), 7, PAL.warmHi, on * (r === 2 ? 1 : 0.75), {glow: true});
    }
    three(stage, cam, aC, [0, 420, 1080, 830]);
    K.bigNumber(stage, '1974', 540, 1150, {size: 72, alpha: aC * fa(t, pl.g16Year, 0.4), sub: '핀란드 · 얇은 발광 화면용으로 고안', color: PAL.warmHi});
    K.tagBox(stage, '얇은 막을 층층이', 860, 600, {size: 26, alpha: aC * fa(t, pl.g16Screen + 0.3, 0.4), color: PAL.filmHi});
  }
}

// ---------------------------------------------------------------------------------------------------
// ald — 같은 좁고 깊은 홈(ZT)의 원자층 증착 한 바퀴. 겉의 빈자리(한색 점)에 하프늄 원료 분자(난색 큰 공 + 곁가지)가 하나씩 붙고,
// 자리가 다 차면 더 오는 분자는 튕겨 나간다(쌓이지 않음) → 남은 기체를 빼냄 → 수증기(한색 작은 공)가 붙은 분자를 산화막 한 겹으로 바꾸고
// 곁가지는 떠나며 그 위에 새 빈자리 → 빼냄. s19 는 바퀴를 몇 번 더 빨리 돌려 어디서나 같은 두께로 자람.
// ---------------------------------------------------------------------------------------------------
const ZS = sitesOf(ZT, 30), LAYER = 7;
function precursorAt(X, Y, Z, nx, ny, a, s = 1) {
  W.ball(W.V(X, Y, Z), 11 * s, PAL.hf, a, {rough: 0.6});
  for (let j = 0; j < 3; j++) { const an = j * 2.09 + 0.6; W.ball(W.V(X + Math.cos(an) * 14 * s - nx * 0, Y + Math.sin(an) * 14 * s, Z + 9), 6 * s, PAL.lig, a, {rough: 0.7}); }
}
/** 원자층 증착 한 바퀴의 상태(자리 i): 원료가 붙는 시각 ta, 물로 바뀌는 시각 tw. */
function aldTimes(pl) {
  const ta = ZS.map((_, i) => siteTimes(ZS, pl.preIn, i)), tw = ZS.map((_, i) => siteTimes(ZS, pl.waterIn, i));
  return {ta, tw};
}
function inTrenchPath(G, x, y, u) {
  // 위(이 자리 위쪽의 기체 속) → 홈 입구 → 자리 : u 0..1. 윗면 자리는 곧장.
  const [o0, o1] = G.ops[0], cx = (o0 + o1) / 2, deep = y > G.top + 2;
  const sx = (deep ? cx : x) + 0, sy = 470;
  if (!deep) return [lerp(sx, x, u), lerp(sy, y, u)];
  const v = clamp(u / 0.45), w2 = clamp((u - 0.45) / 0.55);
  return [lerp(lerp(sx, cx, v), x, w2), lerp(lerp(sy, G.top - 10, v), y, w2)];
}
function ald(stage, t, p, ctx) {
  const pl = P(ctx), G = ZT, {ta, tw} = aldTimes(pl), z0 = G.D / 2 - 16;
  K.headList(stage, t, [[pl.a17 - 0.2, '셋째 방법', '원자층 증착(ALD)'], [pl.a19 - 0.2, '스스로 멈추는 반응', '어디서나 같은 두께']]);
  const cam = CAM(t, -12, 14, [540, 900]);
  const extra = Math.floor(4 * lin(t, pl.cyc2[0], pl.cyc2[1]));     // s19: 빨리 도는 바퀴(0 → 4)
  const doneCycle = t > pl.purge2[1] ? 1 : 0;
  const base = LAYER * (doneCycle + extra);
  W.reset();
  block(G);
  if (base > 0.3) film(G, PROF.ald(base), PAL.film, 1);
  // 이번 바퀴의 자리별 상태 — s19 앞까지(첫 바퀴만 자세히)
  if (t < pl.purge2[1] + 0.2) ZS.forEach(([x, y, nx, ny], i) => {
    const zz = z0 - (i % 2) * 40;
    const arrive = ta[i], conv = tw[i], dur = 0.55;
    const conv0 = t >= conv;            // 물로 바뀜 → 산화막 조각 + 새 빈자리
    if (conv0) {
      const sl = 30;   // 조각 길이(자리 간격)
      if (nx === 0) W.box(x - sl / 2, ny < 0 ? y - LAYER : y, sl, LAYER, 70, PAL.film, 1, {rough: 0.55, z: zz});
      else W.box(nx > 0 ? x : x - LAYER, y - sl / 2, LAYER, sl, 70, PAL.film, 1, {rough: 0.55, z: zz});
      W.ball(W.V(x + nx * (LAYER + 5), y + ny * (LAYER + 5), zz), 5.5, PAL.site, fa(t, conv + 0.1, 0.3), {rough: 0.6});
      // 곁가지(부산물)가 떠남
      const u = (t - conv) / 0.8;
      if (u < 1) for (let j = 0; j < 3; j++) W.ball(W.V(x + nx * 20 + (j - 1) * 14, y + ny * 20 - 160 * u, zz + 9), 5.5, PAL.lig, 1 - u, {rough: 0.7});
    } else {
      if (t < arrive - dur || t < pl.preIn[0]) W.ball(W.V(x + nx * 5, y + ny * 5, zz), 5.5, PAL.site, 1, {rough: 0.6});   // 빈자리
      if (t >= arrive - dur) {
        const u = clamp((t - (arrive - dur)) / dur), [X, Y] = u < 1 ? inTrenchPath(G, x + nx * 16, y + ny * 16, u) : [x + nx * 16, y + ny * 16];
        precursorAt(X, Y, zz, nx, ny, 1, 0.9);
      }
      // 물 분자가 날아옴
      if (t >= conv - dur && t < conv) { const u = clamp((t - (conv - dur)) / dur), [X, Y] = inTrenchPath(G, x + nx * 26, y + ny * 26, u); W.ball(W.V(X, Y, zz + 18), 6, PAL.vapor, 1, {rough: 0.6}); }
    }
  });
  // 튕겨 나가는 원료(자리가 다 찬 뒤): 겉 가까이 왔다가 되돌아감 — 위에 쌓이지 않음
  if (t > pl.a17Full - 0.2 && t < pl.purge1[1]) for (let i = 0; i < 8; i++) {
    const per = 1.2, ph = (t - pl.a17Full + rnd(i + 901) * per) % per, u = ph / per, s = ZS[(i * 5 + 3) % ZS.length];
    if (t - ph < pl.a17Full - 0.2) continue;
    const v = u < 0.5 ? u / 0.5 : (1 - u) / 0.5, ex = s[0] + s[2] * 44, ey = s[1] + s[3] * 44;
    const [X, Y] = inTrenchPath(G, ex, ey, v * (s[1] > G.top + 2 ? 0.5 : 0.92));
    precursorAt(X, Y, z0 - 60, 0, 0, 1 - smooth((u - 0.8) / 0.2), 0.9);
  }
  // 기체 구름(원료 · 수증기): 홈 위를 떠다니다 빼낼 때 위로 빠짐
  const cloud = (ab, pg, n, warm, seed) => {
    const on = fa(t, ab[0], 0.4) * (1 - fa(t, pg[1] - 0.2, 0.2)), up = prog(t, pg[0], pg[1]);
    if (on <= 0.01) return;
    for (let i = 0; i < n; i++) {
      const X = lerp(G.xa, G.xb, rnd(i + seed)) + 30 * Math.sin(t * 0.9 + i), Y = lerp(470, 620, rnd(i + seed + 1)) + 10 * Math.sin(t * 1.3 + i) - up * 260;
      if (warm) precursorAt(X, Y, (rnd(i + seed + 2) - 0.5) * G.D * 0.8, 0, 0, on * 0.9, 0.8);
      else W.ball(W.V(X, Y, (rnd(i + seed + 2) - 0.5) * G.D * 0.8), 6, PAL.vapor, on * 0.9, {rough: 0.6});
    }
  };
  cloud(pl.preIn, pl.purge1, 12, true, 1001);
  cloud(pl.waterIn, pl.purge2, 18, false, 1101);
  // s19 빠른 바퀴의 기체(번갈아)
  if (t > pl.cyc2[0] && t < pl.cyc2[1]) {
    const cyc = (t - pl.cyc2[0]) / ((pl.cyc2[1] - pl.cyc2[0]) / 4), half = (cyc % 1) < 0.5;
    for (let i = 0; i < 14; i++) { const X = lerp(G.xa, G.xb, rnd(i + 1201)), Y = lerp(470, 620, rnd(i + 1202)) + 10 * Math.sin(t * 2 + i); half ? precursorAt(X, Y, (rnd(i + 1203) - 0.5) * G.D * 0.8, 0, 0, 0.8, 0.8) : W.ball(W.V(X, Y, (rnd(i + 1203) - 0.5) * G.D * 0.8), 6, PAL.vapor, 0.8); }
  }
  three(stage, cam, 1, [0, 420, 1080, 830]);
  W.aim(...cam);
  // 단계 줄(계기): 원료 → 빼기 → 수증기 → 빼기
  const steps = [['원료', pl.preIn[0]], ['빼기', pl.purge1[0]], ['수증기', pl.waterIn[0]], ['빼기', pl.purge2[0]]];
  const cur = t < pl.cyc2[0] ? steps.reduce((k, s, i) => (t >= s[1] - 0.05 ? i : k), -1) : -1;
  steps.forEach(([s], i) => K.uText(stage, (i ? '→ ' : '') + s, 250 + i * 190, 455, {size: 30, weight: 700, color: i === cur ? PAL.warmHi : PAL.muted, align: 'center', alpha: fa(t, pl.a17 - 0.1, 0.3) * (1 - fa(t, pl.cyc2[0], 0.3)), ...K.so}));
  // 자리 찬 비율(계기): 원료가 붙은 자리 수 / 전체 — 100% 에서 멈춤
  const filled = ta.filter(x => t >= x).length / ZS.length;
  bars(stage, 960, 1040, [{s: '찬 자리', v: t < pl.waterIn[0] ? filled : 1, col: PAL.hf}], fa(t, pl.a17Mol, 0.4) * (1 - fa(t, pl.purge2[1], 0.3)), 220, {bw: 40, gap: 56, title: ''});
  K.uText(stage, `${Math.round(100 * (t < pl.waterIn[0] ? filled : 1))}%`, 980, 790, {size: 28, weight: 700, color: PAL.warmHi, align: 'center', alpha: fa(t, pl.a17Mol, 0.4) * (1 - fa(t, pl.purge2[1], 0.3)), ...K.so});
  K.tagBox(stage, '빈자리', 250, 1190, {size: 26, alpha: fa(t, pl.a17Site, 0.3) * (1 - fa(t, pl.a17Full, 0.4)), color: PAL.site});
  K.tagBox(stage, '더는 붙지 않음', 300, 1190, {size: 26, alpha: fa(t, pl.a17No, 0.3) * (1 - fa(t, pl.purge1[0], 0.3)), color: PAL.warmHi});
  K.tagBox(stage, '산화막 한 겹 + 새 빈자리', 380, 1190, {size: 26, alpha: fa(t, pl.a18Ox, 0.3) * (1 - fa(t, pl.a19 - 0.2, 0.3)), color: PAL.filmHi});
  const aU = fa(t, pl.a19Mouth, 0.4);
  if (aU > 0.01) {
    const pM = fp(G, G.ops[0][0], G.top - base / 2), pB = fp(G, (G.ops[0][0] + G.ops[0][1]) / 2, G.top + G.dep - base / 2);
    callout(stage, '입구에도 더 쌓이지 않음', 300, 600, pM, PAL.warmHi, aU, 26);
    callout(stage, '바닥까지 같은 두께', 770, 1190, pB, PAL.filmHi, fa(t, pl.a19Bot, 0.4), 26);
    bars(stage, 905, 1040, [{s: '윗면', v: base / 54}, {s: '옆벽', v: base / 54}, {s: '바닥', v: base / 54}], fa(t, pl.a19Same, 0.4), 220, {bw: 34, gap: 62, title: '두께'});
  }
  K.note(stage, '분자 크기와 막 두께는 그림용 — 실제 한 겹은 0.1 nm 이하', 540, NOTE_Y + 6, {alpha: fa(t, pl.a18, 0.4), size: 24});
}

// ---------------------------------------------------------------------------------------------------
// count — 바퀴 수 계기: 한 바퀴(원료 → 빼기 → 수증기 → 빼기)마다 같은 두께가 한 겹. 0.1 nm 이하라 원자 하나보다 얇다.
// '수십' 부터 20 바퀴까지 빨리 — 두께 약 2 nm. 덩어리는 더 멀리서 본 홈 셋(TR), 한 겹은 2.4 px 로 그림.
// ---------------------------------------------------------------------------------------------------
function cycleCount(t, pl) {
  if (t < pl.oneCycle[0]) return 4;
  if (t < pl.many[0]) return 4 + lin(t, pl.oneCycle[0], pl.oneCycle[1]);
  return 5 + 15 * Math.pow(lin(t, pl.many[0], pl.many[1]), 1.15);
}
function count(stage, t, p, ctx) {
  const pl = P(ctx), G = TR, nf = cycleCount(t, pl), n = Math.floor(nf + 1e-6), L = 1.6;
  K.headList(stage, t, [[pl.k20 - 0.2, '한 바퀴에', '0.1 nm 이하'], [pl.k21 - 0.2, '두께는', '바퀴 수로 정한다']]);
  const cam = CAM(t, -16, 26, [540, 960]);
  W.reset();
  block(G);
  film(G, PROF.ald(L * n), PAL.film, 1);
  // 원자 하나(견줌): 윗면 위에 놓인 공 — 한 겹보다 크다
  const aAt = fa(t, pl.k20Atom, 0.4) * (1 - fa(t, pl.k21, 0.4));
  if (aAt > 0.01) W.ball(W.V(180, G.top - L * n - 9, G.D / 2 - 30), 9, PAL.filmHi, aAt, {rough: 0.6});
  three(stage, cam, 1);
  W.aim(...cam);
  // 한 바퀴 단계 줄
  const steps = ['원료', '빼기', '수증기', '빼기'], st = t < pl.many[0] && t >= pl.oneCycle[0] ? Math.min(3, Math.floor(4 * lin(t, pl.oneCycle[0], pl.oneCycle[1]))) : -1;
  steps.forEach((s, i) => K.uText(stage, (i ? '→ ' : '') + s, 250 + i * 190, 470, {size: 30, weight: 700, color: i === st ? PAL.warmHi : PAL.muted, align: 'center', alpha: fa(t, pl.oneCycle[0] - 0.2, 0.3) * (1 - fa(t, pl.many[0], 0.3)), ...K.so}));
  K.bigNumber(stage, `${n} 바퀴`, 300, 610, {size: 64, color: PAL.ink, sub: '바퀴 수', alpha: fa(t, pl.k20 - 0.1, 0.3)});
  K.bigNumber(stage, `약 ${(0.1 * n).toFixed(1)} nm`, 780, 610, {size: 64, color: PAL.warmHi, sub: '두께(0.1 nm/바퀴로 셈)', alpha: fa(t, pl.k20Num - 0.1, 0.3)});
  const pA = W.px(180, G.top - L * n - 9, G.D / 2 - 30);
  callout(stage, '원자 하나보다 얇은 한 겹', 330, 1190, pA, PAL.filmHi, aAt, 26);
  K.tagBox(stage, '두께 = 바퀴 수 × 한 겹', 540, 1190, {size: 28, alpha: fa(t, pl.k21By, 0.4), color: PAL.warm, ink: PAL.warmHi});
  K.note(stage, '막 두께는 크게 과장', 860, NOTE_Y + 6, {alpha: 1, size: 24});
}

// ---------------------------------------------------------------------------------------------------
// fab — ① 세 방법의 막(같은 홈): 스퍼터링 · 화학 기상 증착 · 원자층 증착 — 느린 원자층 증착은 얇고 고르게, 두꺼운 막은 앞의 두 방법
//       ② 실제 공장: 증착 → 포토 → 식각 → 이온 주입을 수십 번(104 의 틀)
// ---------------------------------------------------------------------------------------------------
const CYC = {base: 1060, lh: 46, n: 3, xa: 160, xb: 920, D: 300, lines: [[160, 300], [380, 520], [600, 740], [820, 920]]};
function cycleBlock(t, pl) {
  const ev = pl.cycle, base = CYC.base;
  W.box(CYC.xa, base, CYC.xb - CYC.xa, 90, CYC.D, SI, 1, {rough: 0.7, metal: 0.1});
  const cur = ev.filter(e => t >= e.t - 0.05), maxC = cur.length ? Math.max(...cur.map(e => e.c)) : 0;
  for (let c = 0; c <= Math.min(maxC, CYC.n - 1); c++) {
    const evs = ev.filter(e => e.c === c), at = k => (evs.find(e => e.k === k) || {t: 1e9}).t;
    const dep = lin(t, at(0) - 0.05, at(0) + 0.3), pho = fa(t, at(1) - 0.05, 0.2), etc = lin(t, at(2) - 0.05, at(2) + 0.35), imp = fa(t, at(3) - 0.05, 0.25);
    const next = c + 1 <= maxC ? 1 : 0;
    if (dep <= 0.01) continue;
    const y0 = base - (c + 1) * CYC.lh, h = CYC.lh * dep, col = c % 2 ? PAL.metal : PAL.film;
    // 막(증착): 아래에서 위로 자람. 식각되면 줄 사이가 깎여 줄만 남음
    CYC.lines.forEach(([a, b], j) => W.box(a, base - c * CYC.lh - h, b - a, h, CYC.D, col, 1, {rough: 0.55}));
    for (let j = 1; j < CYC.lines.length; j++) { const a = CYC.lines[j - 1][1], b = CYC.lines[j][0], hh = h * (1 - etc); if (hh > 0.4) W.box(a, base - c * CYC.lh - h, b - a, hh, CYC.D, col, 1, {rough: 0.55}); }
    const resist = pho * (1 - Math.max(next, fa(t, at(3) + 0.35, 0.2)));
    if (resist > 0.01) CYC.lines.forEach(([a, b]) => W.box(a, y0 - 26, b - a, 26, CYC.D, PAL.resist, resist, {rough: 0.8}));
    const glow = imp * (1 - fa(t, at(3) + 0.5, 0.4));
    if (glow > 0.01) for (let j = 1; j < CYC.lines.length; j++) { const x = (CYC.lines[j - 1][1] + CYC.lines[j][0]) / 2; for (let k = 0; k < 3; k++) W.gball(W.V(x, base - c * CYC.lh - 6, (k - 1) * 80), 6, PAL.coolHi, glow); }
  }
}
function fab(stage, t, p, ctx) {
  const pl = P(ctx), sw = prog(t, pl.r23 - 0.4, pl.r23 + 0.2);
  K.headList(stage, t, [[pl.f22 - 0.2, '쓰임 나누기', '얇고 고르게 ↔ 두껍게'], [pl.r23 - 0.2, '실제 공장', '수십 번 되풀이']]);
  if (sw < 0.99) {
    const cam = CAM(t, -6, 20, [540, 930]), aS = fa(t, pl.f22Slow, 0.4), aT = fa(t, pl.f22Thick, 0.4);
    const sc = 0.62, prs = [PROF.pvd(1), PROF.cvd(1), PROF.ald(14)].map((q, i) => i === 2 ? q : {top: q.top * sc, wall: f => q.wall(f) * sc, bot: q.bot * sc, ov: q.ov * sc, ovh: q.ovh * sc});
    W.reset();
    SM.forEach((G, i) => { block(G); film(G, prs[i], i === 0 ? PAL.metalHi : PAL.film, 1, {nseg: 8, metal: i === 0 ? 0.3 : 0.05}); });
    three(stage, cam, 1 - sw, [0, 420, 1080, 830]);
    W.aim(...cam);
    ['스퍼터링', '화학 기상 증착', '원자층 증착'].forEach((s, i) => {
      const G = SM[i], dim = i === 2 ? 1 - 0.5 * aT : 1 - 0.5 * aS * (1 - aT);
      K.uText(stage, s, (G.xa + G.xb) / 2, 600, {size: 30, weight: 700, color: i === 2 ? PAL.warmHi : PAL.ink, align: 'center', alpha: (1 - sw) * fa(t, pl.f22 - 0.1, 0.3) * dim, ...K.so});
    });
    K.tagBox(stage, '느림 · 얇고 고르게', (SM[2].xa + SM[2].xb) / 2, 1150, {size: 26, alpha: (1 - sw) * aS, color: PAL.warm, ink: PAL.warmHi});
    K.tagBox(stage, '빠름 · 두꺼운 막', (SM[0].xb + SM[1].xa) / 2, 1150, {size: 26, alpha: (1 - sw) * aT, color: PAL.metalHi});
  }
  if (sw > 0.01) {
    const cam = CAM(t, -16, 20, [540, 930]);
    W.reset(); cycleBlock(t, pl);
    three(stage, cam, sw, [0, 420, 1080, 830]);
    const names = ['증착', '포토', '식각', '이온 주입'], cur = [...pl.cycle].reverse().find(e => t >= e.t - 0.05);
    names.forEach((s, i) => K.uText(stage, s, 180 + i * 240, 520, {size: 34, weight: 700, color: cur && cur.k === i ? PAL.warmHi : PAL.muted, align: 'center', alpha: sw * fa(t, pl.cycle[i].t - 0.1, 0.25), ...K.so}));
    K.uText(stage, '× 수십 번', 540, 1196, {size: 32, weight: 700, color: PAL.ink, align: 'center', alpha: sw * fa(t, pl.r23Again, 0.3), ...K.so});
    K.note(stage, '층마다 다른 무늬 — 그림은 세 바퀴만', 540, NOTE_Y + 14, {alpha: sw * fa(t, pl.r23Layer, 0.3), size: 24});
  }
}

// ---------------------------------------------------------------------------------------------------
// close — 맺음: 홈 셋(TR)에 원자층 증착이 바퀴마다 같은 두께로 쌓임(원료 ↔ 수증기 번갈아) — 결론 글 + 끝 한 줄.
// ---------------------------------------------------------------------------------------------------
function close(stage, t, p, ctx) {
  const pl = P(ctx), G = TR, a = fa(t, pl.z24 - 0.2, 0.5), nC = 8, per = (pl.closeCoat[1] - pl.closeCoat[0]) / nC;
  const n = clamp(Math.floor((t - pl.closeCoat[0]) / per), 0, nC), cam = CAM(t, -16, 26, [540, 980]);
  W.reset();
  block(G);
  film(G, PROF.ald(2.8 * n), PAL.film, 1);
  if (t > pl.closeCoat[0] && t < pl.closeCoat[1]) {
    const half = (((t - pl.closeCoat[0]) / per) % 1) < 0.5;
    for (let i = 0; i < 16; i++) { const X = lerp(G.xa, G.xb, rnd(i + 1301)), Y = lerp(560, 700, rnd(i + 1302)) + 10 * Math.sin(t * 2 + i); half ? precursorAt(X, Y, (rnd(i + 1303) - 0.5) * G.D * 0.8, 0, 0, 0.8, 0.8) : W.ball(W.V(X, Y, (rnd(i + 1303) - 0.5) * G.D * 0.8), 6, PAL.vapor, 0.8); }
  }
  three(stage, cam);
  K.closing(stage, a, fa(t, pl.z24 + 0.4, 0.5));
  K.tagBox(stage, '스스로 멈춤', 220, 1190, {size: 28, alpha: fa(t, pl.z24Self), color: PAL.warm, ink: PAL.warmHi});
  K.tagBox(stage, '닿는 곳마다 같은 두께', 760, 1190, {size: 28, alpha: fa(t, pl.z24Same), color: PAL.filmHi});
}

export const scenes = {hook, name, sputter, cvd, gate, ald, count, fab, close};
